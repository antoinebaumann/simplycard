// EasyCards - vérification des achats (Supabase Edge Function, Deno)
// POST { platform: 'android', productId, token }  -> { active, expiry }
// POST { platform: 'ios', productId, transactionId } -> { active, expiry } (vérif App Store Server API)
// Secrets requis : GOOGLE_SA_JSON (compte de service Play Console),
//                  ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (clé In-App Purchase Apple)
const PKG = "fr.cartes.simples";
const BUNDLE = "fr.cartes.simples";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "content-type": "application/json" } });

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer);
  let s = ""; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const pemToDer = (pem: string) =>
  Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));

async function googleToken(): Promise<string> {
  const sa = JSON.parse(Deno.env.get("GOOGLE_SA_JSON") || "{}");
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  }));
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head + "." + body));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + body + "." + b64url(sig) }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("google auth");
  return j.access_token;
}

const isConsumable = (p: string) => p.startsWith("easycards_cadeau_vip_") || p.startsWith("easycards_tokens_") || /^easycards_parties_(5|10|20)$/.test(p);
async function verifyAndroid(productId: string, token: string) {
  const at = await googleToken();
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases`;
  const auth = { Authorization: "Bearer " + at };
  if (isConsumable(productId)) {
    // Achat consommable (10 parties, packs de jetons)
    const r = await fetch(`${base}/products/${productId}/tokens/${encodeURIComponent(token)}`, { headers: auth });
    const p = await r.json();
    const ok = r.ok && p.purchaseState === 0 && p.consumptionState !== 1; // jamais 2 fois le même achat
    if (ok && p.acknowledgementState === 0) {
      await fetch(`${base}/products/${productId}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: "POST", headers: auth });
    }
    return { active: ok, expiry: 0, consumable: true };
  }
  const r = await fetch(`${base}/subscriptionsv2/tokens/${encodeURIComponent(token)}`, { headers: auth });
  const s = await r.json();
  if (!r.ok) return { active: false, expiry: 0 };
  const item = (s.lineItems || []).find((l: { productId: string }) => l.productId === productId) || (s.lineItems || [])[0];
  const expiry = item?.expiryTime ? Date.parse(item.expiryTime) : 0;
  const active = ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_IN_GRACE_PERIOD"].includes(s.subscriptionState) && expiry > Date.now();
  if (active && s.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
    await fetch(`${base}/subscriptions/${productId}/tokens/${encodeURIComponent(token)}:acknowledge`, {
      method: "POST", headers: { ...auth, "content-type": "application/json" }, body: "{}",
    });
  }
  return { active, expiry };
}

async function appleJwt(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "ES256", kid: Deno.env.get("ASC_KEY_ID"), typ: "JWT" }));
  const body = b64url(JSON.stringify({ iss: Deno.env.get("ASC_ISSUER_ID"), iat: now, exp: now + 1200, aud: "appstoreconnect-v1", bid: BUNDLE }));
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(Deno.env.get("ASC_KEY_P8") || ""),
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head + "." + body));
  return head + "." + body + "." + b64url(sig);
}

async function verifyIos(productId: string, transactionId: string) {
  const jwt = await appleJwt();
  for (const host of ["https://api.storekit.itunes.apple.com", "https://api.storekit-sandbox.itunes.apple.com"]) {
    const r = await fetch(`${host}/inApps/v1/transactions/${encodeURIComponent(transactionId)}`, { headers: { Authorization: "Bearer " + jwt } });
    if (r.status === 404) continue;
    if (!r.ok) return { active: false, expiry: 0 };
    const { signedTransactionInfo } = await r.json();
    const t = JSON.parse(atob(signedTransactionInfo.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (t.bundleId !== BUNDLE || t.productId !== productId || t.revocationDate) return { active: false, expiry: 0 };
    const expiry = t.expiresDate || 0;
    return { active: isConsumable(productId) ? true : expiry > Date.now(), expiry };
  }
  return { active: false, expiry: 0 };
}

// Journal des achats verifies (pour le rapport du soir). Ne bloque jamais la reponse.
async function logPurchase(platform: string, productId: string, ref: string, r: { active: boolean }) {
  try {
    if (!r.active) return;
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return;
    await fetch(`${url}/rest/v1/ec_purchases?on_conflict=ref`, {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "content-type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ ref: platform + ":" + ref, platform, product_id: productId }),
    });
  } catch (_e) { /* rien */ }
}

// 21/12 : « Offrir EasyCards » : apres un achat cadeau verifie, cree (une seule fois par transaction) un code VIP a offrir
async function addGift(pid: string, r: { active: boolean }, b: Record<string, unknown>) {
  if (!pid.startsWith("easycards_cadeau_vip_") || !r.active) return r;
  try {
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return r;
    const tx = (b.platform === "ios" ? "ios:" + String(b.transactionId) : "android:" + String(b.token));
    const uid = typeof b.uid === "string" && /^[0-9a-f-]{36}$/i.test(b.uid) ? b.uid : null;
    const q = await fetch(`${url}/rest/v1/rpc/gift_create_srv`, {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({ p_tx: tx, p_product: pid, p_buyer: uid }),
    });
    const code = q.ok ? await q.json() : null;
    return { ...r, code };
  } catch (_e) { return r; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const b = await req.json();
    const pid = String(b.productId || "");
    if (!/^easycards_(vip_(monthly|yearly)|parties_(5|10|20)|tokens_(small|medium|large)|cadeau_vip_(1m|12m))$/.test(pid)) return json({ error: "produit" }, 400);
    if (b.platform === "android" && b.token) { const r = await verifyAndroid(pid, String(b.token)); await logPurchase("android", pid, String(b.token), r); return json(await addGift(pid, r, b)); }
    if (b.platform === "ios" && b.transactionId) { const r = await verifyIos(pid, String(b.transactionId)); await logPurchase("ios", pid, String(b.transactionId), r); return json(await addGift(pid, r, b)); }
    return json({ error: "parametres" }, 400);
  } catch (_e) {
    return json({ active: false, expiry: 0, error: "verification" }, 500);
  }
});
