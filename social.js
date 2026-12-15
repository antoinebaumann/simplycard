/* EasyCards (13/12/2026) : amis, messages, invitations, forum, alliances, VIP, notation des joueurs,
   récompenses (couronne), parties gratuites du jour, signaler / masquer un joueur. Serveur : supabase/2026-12-13_social.sql */
(function () {
  const C = () => window.SC_CORE, O = () => window.EC_ON;
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const today = () => new Date().toISOString().slice(0, 10);
  const DEV = () => { try { return !!C().dev(); } catch (e) { return false; } };
  const lvl = () => { try { return DEV() ? 99 : C().level().n; } catch (e) { return 1; } };
  const rpc = (fn, body) => O().rpc(fn, body);
  const get = async (path) => (await O().get(path)).json();
  const MODEN = { belote: "Belote", contree: "Contrée", whist: "Whist", barbu: "Barbu", tarot: "Tarot", president: "Président", cinqrois: "Rami Royal" };
  const ERRTXT = (e) => /function|schema cache|404|PGRST/i.test(String(e && e.message || e)) ? "Cette fonction arrive avec la prochaine mise à jour du serveur. Réessaie un peu plus tard 🙂" : "Connexion impossible : vérifie ton internet et réessaie.";

  /* ---------------- VIP ---------------- */
  window.EC_isVIP = () => { try { const P = C().P; return DEV() || !!P.vipSrv || (!!P.vipPay && (!P.vipPayExp || P.vipPayExp > Date.now())); } catch (e) { return false; } };
  /* appelé par payments.js (Google Play Billing / StoreKit) après vérification */
  window.EC_setVIP = (on, exp) => { try { const P = C().P; P.vipPay = !!on; P.vipPayExp = on ? (+exp || 0) : 0; C().save(); refreshHome(); } catch (e) {} };
  async function buyVIP(plan) {
    let r; try { r = await window.EC_buyVIP(plan === "year" ? "year" : undefined); } catch (e) { r = "erreur"; }
    if (r === "ok") { toast("Bienvenue dans le VIP ⭐ Merci !"); if (ov.classList.contains("on")) vipUI(); }
    else if (r === "annule") {}
    else if (r === "erreur") toast("Le paiement n'a pas abouti, réessaie dans un instant");
    else if (r !== undefined) toast("Bientôt disponible : l'abonnement VIP arrive très vite ⭐");
  }
  async function restoreVIP() {
    let r; try { r = await window.EC_restorePurchases(); } catch (e) { r = "erreur"; }
    toast(r === "ok" ? "Ton VIP est restauré ⭐" : r === "aucun" ? "Aucun achat à restaurer" : r === "indisponible" ? "Les achats se font depuis l'appli Android ou iPhone" : r === "erreur" ? "Restauration impossible, réessaie" : "Aucun achat à restaurer");
    if (r === "ok" && ov.classList.contains("on")) vipUI();
  }
  if (!window.EC_buyVIP) window.EC_buyVIP = () => toast("Bientôt disponible : l'abonnement VIP arrive très vite ⭐");
  if (!window.EC_restorePurchases) window.EC_restorePurchases = () => toast("Aucun achat à restaurer pour le moment");

  /* ---------------- parties gratuites du jour ---------------- */
  /* en ligne : 2 par jour (VIP 5), non cumulables. Contre l'ordinateur : gratuit et illimité depuis le 14/12. */
  const FREE = (k) => (k === "net" ? (window.EC_isVIP() ? 5 : 2) : 999); /* 14/12 : contre l'ordinateur illimité */
  const UKEY = (k) => (k === "net" ? "freeUsedN" : "freeUsed");
  function dayFix(P) { if (P.freeDay !== today()) { P.freeDay = today(); P.freeUsed = 0; P.freeUsedN = 0; } }
  window.EC_FREE = FREE;
  window.EC_freeDay = (k) => { const P = C() && C().P; if (!P) return 0; dayFix(P); return Math.max(0, FREE(k) - (P[UKEY(k)] || 0)); };
  window.EC_freeLeft = (k) => { const P = C() && C().P; if (!P) return 0; return window.EC_freeDay(k) + (P.freeBonus || 0) + (k === "net" ? P.netBonus || 0 : 0); };
  window.EC_freeGame = (k) => {
    const P = C() && C().P; if (!P) return false; dayFix(P); const u = UKEY(k);
    if ((P[u] || 0) < FREE(k)) { P[u] = (P[u] || 0) + 1; C().save(); const n = window.EC_freeLeft(k); toast(`🎁 Partie gratuite${k === "net" ? " en ligne" : ""} (${n} restante${n > 1 ? "s" : ""} aujourd'hui)`); return true; }
    if (k === "net" && (P.netBonus || 0) > 0) { P.netBonus--; C().save(); toast(`🎁 Partie en ligne offerte par le parrainage (${P.netBonus} restante${P.netBonus > 1 ? "s" : ""})`); return true; }
    if ((P.freeBonus || 0) > 0) { P.freeBonus--; C().save(); toast(`🎟️ Partie bonus utilisée (${P.freeBonus} restante${P.freeBonus > 1 ? "s" : ""})`); return true; }
    return false;
  };

  /* ---------------- packs 5 / 10 / 20 parties (consommables easycards_parties_5/10/20 : 1,99 / 2,99 / 4,99 €) ---------------- */
  /* payments.js appelle window.EC_addParties(n) UNIQUEMENT après un achat vérifié par le serveur */
  window.EC_addParties = (n) => {
    const P = C() && C().P; n = Math.floor(+n || 0); if (!P || n <= 0 || n > 100) return false;
    P.freeBonus = (P.freeBonus || 0) + n; P.packs = (P.packs || 0) + 1; C().save();
    toast(`🎟️ +${n} parties ajoutées, merci !`); try { refreshHome(); } catch (e) {}
    return true;
  };
  async function buyPack(n) {
    n = [5, 10, 20].includes(+n) ? +n : 10;
    if (!window.EC_buyParties) { toast("Bientôt disponible : les packs de parties arrivent très vite 🎟️"); return; }
    let r; try { r = await window.EC_buyParties(n); } catch (e) { r = "erreur"; }
    if (r === "ok") return;
    toast(r === "annule" ? "Achat annulé" : r === "indisponible" ? "Les achats se font depuis l'appli Android ou iPhone" : "Achat impossible pour le moment, réessaie");
  }
  window.EC_buyPack = buyPack;

  /* ---------------- défi du jour : bats le chat (niveau Chat, 1 essai par jour, victoire = 1 partie) ---------------- */
  const CAT_GIFT = 1;
  const catDone = () => { const P = C() && C().P; return !!P && P.catDay === today(); };
  function catUI() {
    const P = C().P;
    if (catDone()) { pop(`<h2>Défi du chat 😼</h2><p>${P.catWin === today() ? "Tu as battu le chat aujourd'hui, bravo ! 🏆" : "Le chat a gagné aujourd'hui. Il t'attend demain pour la revanche !"}</p>`, [["OK"]]); return; }
    const M = document.getElementById("modal"); const ms = M && M.querySelector("[data-m].sel"); const mode = ms ? ms.dataset.m : "";
    if (!ms || mode === "blackjack" || mode === "solitaire") { toast(mode === "solitaire" ? "Au solitaire, le chat ne peut pas jouer contre toi : choisis un autre jeu 😼" : "Choisis d'abord un jeu, puis relève le défi 😼"); return; }
    const nm = ((ms.querySelector("span") || ms).textContent || "").trim();
    pop(`<h2>Bats le chat ! 😼</h2><p>Une partie de <b>${esc(nm)}</b> contre <b>le Chat</b> en personne, assis à la table, au niveau maximal : il est plus fort que l'expert.</p><p class="big" style="font-size:20px">🎁 Gagne ${CAT_GIFT} partie gratuite en ligne</p><p style="font-size:13px;opacity:.85">Une seule tentative par jour. La partie du défi est offerte.</p>`,
      [["Relever le défi", () => { P.catDay = today(); C().save(); catIntro(() => { window.EC_catPending = true; const go = document.getElementById("m_go"); if (go) go.click(); }); }], ["Plus tard"]]);
  }
  /* petite scène d'intro : le chat aux lunettes sourit et lance « On verra bien » */
  function catIntro(done) {
    const el = document.createElement("div"); el.id = "ecintro";
    el.innerHTML = `<div class="ci"><img src="icon-512.png" alt="Le Chat"><span class="gl"></span><div class="bu">On verra bien… 😎</div></div>`;
    document.body.appendChild(el);
    let fin = false; const end = () => { if (fin) return; fin = true; el.classList.add("out"); setTimeout(() => { el.remove(); done(); }, 350); };
    el.onclick = end;
    try { if (window.speechSynthesis && C().G().snd !== false) { const u = new SpeechSynthesisUtterance("On verra bien."); u.lang = "fr-FR"; u.pitch = 0.8; u.rate = 0.9; setTimeout(() => speechSynthesis.speak(u), 900); } } catch (e) {}
    setTimeout(end, 3200);
  }
  window.EC_catIntro = catIntro;
  window.EC_catUI = catUI;
  function catEnd(win) {
    let G; try { G = C().G(); } catch (e) { return; }
    if (!G || !G.catRun) return;
    G.catRun = false; G.lvl = G.catPrev != null ? G.catPrev : 2;
    try { const N = C().net(); if (N && N.role !== "solo") return; } catch (e) {}
    const P = C().P;
    if (win) {
      P.freeBonus = (P.freeBonus || 0) + CAT_GIFT; P.catWin = today(); P.catWins = (P.catWins || 0) + 1; C().save();
      setTimeout(() => pop(`<h2>Tu as battu le chat ! 🏆</h2><p class="big" style="font-size:20px">+${CAT_GIFT} partie gratuite en ligne 🎁</p><p>Le chat n'en revient pas. Reviens demain pour un nouveau défi !</p>`, [["Super !"]]), 5200);
    } else setTimeout(() => pop(`<h2>Le chat a gagné 😼</h2><p>Il est coriace… Reviens demain pour ta revanche !</p>`, [["D'accord"]]), 5200);
  }
  window.EC_catEnd = catEnd;

  /* ---------------- joueurs masqués ---------------- */
  const blocked = () => LS("ec_blocked") || [];
  window.EC_blocked = (name) => !!name && blocked().some((b) => b.toLowerCase() === String(name).toLowerCase());
  function block(name) { const b = blocked(); if (!window.EC_blocked(name)) { b.push(String(name).slice(0, 20)); LS("ec_blocked", b); } toast(`${name} est masqué : tu ne verras plus ses messages`); }
  function unblock(name) { LS("ec_blocked", blocked().filter((b) => b.toLowerCase() !== String(name).toLowerCase())); }
  async function report(id, name, reason, ctx) {
    try { if (!id && name) id = await rpc("player_by_name", { p_name: name }); await rpc("report_player", { p_target: id || null, p_name: name || "", p_reason: reason, p_context: String(ctx || "").slice(0, 500) }); toast("Merci, ton signalement a été envoyé à l'équipe EasyCards"); }
    catch (e) { location.href = "mailto:a.baumann@hotmail.fr?subject=" + encodeURIComponent("Signalement EasyCards : " + (name || "")) + "&body=" + encodeURIComponent(reason + "\n" + (ctx || "")); }
  }

  /* ---------------- styles + fenêtre ---------------- */
  const css = document.createElement("style");
  css.textContent = `
#xsoc{position:fixed;inset:0;z-index:10010;display:none;background:rgba(6,20,48,.72);backdrop-filter:blur(3px);color:#fff;font-family:Sora,system-ui,sans-serif;overflow:auto;padding:calc(env(safe-area-inset-top) + 10px) 10px calc(env(safe-area-inset-bottom) + 14px)}
#xsoc.on{display:block}
#xsoc .bx{max-width:480px;margin:0 auto;background:linear-gradient(#1e4675,#163a66);border:1px solid rgba(243,210,122,.5);border-radius:20px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#xsoc h2{margin:2px 0 10px;color:#f3d27a;font-size:20px;text-align:center}
#xsoc h3{margin:14px 0 6px;font-size:15px;color:#ffe08a}
#xsoc .b{border:0;border-radius:12px;padding:11px 14px;font:600 14px Sora,system-ui,sans-serif;background:rgba(255,255,255,.15);color:#fff;cursor:pointer;width:100%;margin-top:8px}
#xsoc .b.m{background:linear-gradient(#ffd45c,#f2b52a);color:#2a1d00}
#xsoc .b.s{width:auto;margin:0;padding:7px 10px;font-size:13px}
#xsoc .b:disabled{opacity:.4}
#xsoc .note{font-size:12px;opacity:.8}
#xsoc input[type=text],#xsoc textarea{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.25);color:#fff;padding:10px;font:500 15px Sora,system-ui;margin-top:6px}
#xsoc .row{display:flex;gap:6px;align-items:center}
#xsoc .it{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.08);border-radius:14px;padding:8px 10px;margin-top:6px}
#xsoc .it .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#xsoc .av{width:38px;height:38px;border-radius:50%;object-fit:cover;background:#2b4a70;display:inline-flex;align-items:center;justify-content:center;font-weight:800;flex:none;border:2px solid rgba(255,255,255,.3)}
#xsoc .av.vip,.ecvip{border:3px solid transparent!important;background:linear-gradient(#2b4a70,#2b4a70) padding-box,linear-gradient(135deg,#fff3c4,#e8c66a 30%,#a87724 55%,#f6dc8e 80%,#b8862b) border-box!important;box-shadow:0 0 0 1px #6b4510,0 3px 8px rgba(0,0,0,.5),inset 0 2px 3px rgba(255,255,255,.4)}
#xsoc .vb{display:inline-block;font:800 10px Sora;color:#2a1d00;background:linear-gradient(135deg,#fff3c4,#e8c66a,#b8862b);border-radius:6px;padding:1px 5px;margin-left:4px;vertical-align:middle;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 1px 2px rgba(0,0,0,.5)}
#xsoc .dot{width:10px;height:10px;border-radius:50%;background:#6b7a90;display:inline-block;flex:none}#xsoc .dot.on{background:#3ddc84;box-shadow:0 0 8px #3ddc84}
#xsoc .msg{background:rgba(255,255,255,.1);border-radius:12px;padding:7px 10px;margin:6px 0;max-width:85%;word-wrap:break-word}
#xsoc .msg.me{margin-left:auto;background:rgba(243,210,122,.25)}
#xsoc .msg small{display:block;font-size:10px;opacity:.6}
#xsoc .post{background:rgba(255,255,255,.08);border-radius:12px;padding:8px 10px;margin-top:6px}
#xsoc .post .hd{display:flex;justify-content:space-between;font-size:12px;opacity:.75;gap:6px}
#xsoc .post .hd button{background:none;border:0;color:#fff;opacity:.8;cursor:pointer;font-size:13px}
#xsoc .tp{cursor:pointer}
#xsoc .tp.pin{background:rgba(243,210,122,.2);border:1px solid rgba(243,210,122,.5)}
#xsoc .photos{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}
#xsoc .photos img,#xsoc .photos .ph{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center}
#xsoc .warn{color:#ffb4a8;font-size:13px;min-height:16px;margin-top:4px}
#xsoc ul{margin:6px 0;padding-left:18px;line-height:1.55}
.ec-crown.ec-ref{right:auto;left:10px}.ec-crown.ec-medal{top:62px}
.ec-crown{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;font-size:24px;line-height:44px;padding:0;
 background:radial-gradient(circle at 35% 30%,#fff8dc,#e8c66a 45%,#8a5d16 100%);box-shadow:0 4px 12px rgba(0,0,0,.5),inset 0 -3px 4px rgba(0,0,0,.3),inset 0 2px 2px rgba(255,255,255,.7);z-index:3;animation:ecshine 2.4s ease-in-out infinite}
@keyframes ecshine{0%,100%{box-shadow:0 4px 12px rgba(0,0,0,.5),inset 0 -3px 4px rgba(0,0,0,.3),inset 0 2px 2px rgba(255,255,255,.7)}50%{box-shadow:0 0 18px rgba(255,212,92,.9),inset 0 -3px 4px rgba(0,0,0,.3),inset 0 2px 2px rgba(255,255,255,.7)}}
.ec-soc{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.ec-soc .btn{min-height:58px!important;padding:4px 2px!important;font-size:12px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;line-height:1.1}
.ec-soc .btn b{font-size:20px}
.ec-badge{position:absolute;top:2px;right:4px;min-width:18px;height:18px;border-radius:9px;background:#e0414b;color:#fff;font:800 11px/18px Sora;padding:0 4px;display:none}
.ec-badge.on{display:block}
 #ecintro{position:fixed;inset:0;z-index:100001;background:radial-gradient(circle at 50% 45%,rgba(40,30,10,.92),rgba(0,0,0,.96));display:flex;align-items:center;justify-content:center;transition:opacity .35s}#ecintro.out{opacity:0}
#ecintro .ci{position:relative;width:min(72vw,300px);animation:ciz 3.2s ease forwards}
#ecintro img{width:100%;border-radius:28px;box-shadow:0 0 0 3px #f3d27a,0 0 50px rgba(243,210,122,.6);animation:cib 1.1s ease-in-out .5s 2 alternate}
#ecintro .gl{position:absolute;top:27%;left:44%;width:16%;height:9%;border-radius:50%;background:radial-gradient(circle,#fff 0,rgba(255,255,255,.8) 20%,transparent 70%);opacity:0;animation:cig 1s ease 1.1s 2}
#ecintro .bu{position:absolute;left:50%;bottom:-62px;transform:translateX(-50%) scale(.3);opacity:0;white-space:nowrap;background:#fff;color:#1b2333;font:800 20px Sora,system-ui,sans-serif;padding:10px 18px;border-radius:18px;box-shadow:0 6px 20px rgba(0,0,0,.4);animation:cit .5s cubic-bezier(.2,1.6,.4,1) .9s forwards}
#ecintro .bu::before{content:"";position:absolute;top:-10px;left:50%;margin-left:-10px;border:10px solid transparent;border-top:0;border-bottom-color:#fff}
@keyframes ciz{0%{transform:scale(.4) rotate(-8deg);opacity:0}18%{transform:scale(1.04) rotate(2deg);opacity:1}26%{transform:scale(1) rotate(0)}100%{transform:scale(1.03)}}
@keyframes cib{to{transform:translateY(-6px) rotate(-2deg)}}
@keyframes cig{0%,100%{opacity:0;transform:translateX(-30%)}50%{opacity:1;transform:translateX(60%)}}
@keyframes cit{to{opacity:1;transform:translateX(-50%) scale(1)}}
.ec-cat{width:100%;margin-top:8px;display:flex;flex-direction:column;align-items:center;gap:2px;background:linear-gradient(135deg,#3b2a6e,#7a3fb0);color:#fff;border:1px solid #f3d27a}.ec-cat small{font-size:12px;opacity:.9;color:#ffe08a}.ec-cat.done{background:rgba(255,255,255,.08);border-color:transparent;opacity:.8}
.ec-daily{background:linear-gradient(135deg,#7a4a12,#c98a1e)!important;border-color:transparent!important}.ec-daily.live{box-shadow:0 0 0 2px #ffe08a,0 0 16px rgba(255,214,92,.7)!important}
#xsoc .dtop{width:100%;border-collapse:collapse;margin-top:6px}#xsoc .dtop td{padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.1)}#xsoc .dtop td:last-child{text-align:right;font-weight:800;color:#ffe08a}#xsoc .dtop tr.me td{background:rgba(243,210,122,.18)}
.ec-free{text-align:center;font-size:13px;font-weight:600;margin:6px 0 0;color:#ffe08a}
#ectoast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 90px);transform:translateX(-50%);z-index:100001;background:#163a66;color:#fff;border:1.5px solid #e8c66a;border-radius:14px;padding:9px 14px;font:600 14px Sora,system-ui;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:90vw;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s}
#ectoast.on{opacity:1}
#ecrate{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 10px);z-index:10020;max-width:440px;margin:0 auto;background:linear-gradient(#1e4675,#163a66);border:1.5px solid #e8c66a;border-radius:18px;padding:12px;color:#fff;font-family:Sora,system-ui;box-shadow:0 10px 30px rgba(0,0,0,.6)}
#ecrate .r{display:flex;align-items:center;gap:8px;margin-top:6px}#ecrate .r span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ecrate .st button{background:none;border:0;font-size:24px;padding:0 1px;cursor:pointer;filter:grayscale(1) brightness(.8)}#ecrate .st button.on{filter:none}
#ecrate .tm{height:5px;border-radius:4px;background:rgba(255,255,255,.2);overflow:hidden;margin-top:8px}#ecrate .tm b{display:block;height:100%;background:#ffd45c;width:100%;transition:width 10s linear}
.logo.ecvip img{border-radius:9px}
`;
  document.head.appendChild(css);
  const ov = document.createElement("div"); ov.id = "xsoc"; document.body.appendChild(ov);
  const tst = document.createElement("div"); tst.id = "ectoast"; document.body.appendChild(tst);
  function toast(t) { tst.textContent = t; tst.classList.add("on"); clearTimeout(tst._t); tst._t = setTimeout(() => tst.classList.remove("on"), 2600); }
  window.EC_toast = toast;
  let onClose = null;
  function close() { ov.classList.remove("on"); ov.innerHTML = ""; const f = onClose; onClose = null; if (f) f(); refreshHome(); }
  function show(html, back) {
    ov.innerHTML = `<div class="bx">${html}<button class="b" id="sc_x">${back ? "← Retour" : "Fermer"}</button></div>`;
    ov.classList.add("on"); ov.scrollTop = 0;
    ov.querySelector("#sc_x").onclick = back || close;
  }
  const $o = (s) => ov.querySelector(s);
  const on = (s, f) => { const e = $o(s); if (e) e.onclick = f; };
  const av = (p, cls = "") => p && p.avatar ? `<img class="av ${p.vip ? "vip" : ""} ${cls}" src="${esc(p.avatar)}" alt="">` : `<span class="av ${p && p.vip ? "vip" : ""} ${cls}">${esc(((p && p.name) || "?")[0].toUpperCase())}</span>`;
  const vb = (p) => p && p.vip ? `<span class="vb">VIP</span>` : "";
  const ensureName = () => { const P = C().P; if (!P.name) { toast("Choisis d'abord ton pseudo dans ton profil"); return false; } return true; };
  const when = (d) => { try { const x = new Date(d), n = Date.now() - x; if (n < 6e4) return "à l'instant"; if (n < 36e5) return `il y a ${Math.floor(n / 6e4)} min`; if (n < 864e5) return `il y a ${Math.floor(n / 36e5)} h`; return x.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); } catch (e) { return ""; } };

  /* ---------------- couronne : récompenses ---------------- */
  function rewardsUI() {
    const Cc = C(); const L = Cc.level(); const vip = window.EC_isVIP();
    const P = Cc.P; dayFix(P);
    show(`<h2>👑 Mes récompenses</h2>
      <div class="it"><img src="icon-192.png" style="width:46px;height:46px;border-radius:12px"><div style="flex:1"><b>${esc(L.name)}</b><div style="height:8px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden;margin-top:6px"><b style="display:block;height:100%;width:${Math.round(L.x / L.need * 100)}%;background:linear-gradient(90deg,#f2b52a,#ffd45c)"></b></div><div class="note">${L.x} / ${L.need} XP · +40 XP par victoire, −20 par défaite (un niveau gagné reste acquis). Les premiers niveaux vont vite, puis ça se mérite !</div></div></div>
      <h3>🎁 Aujourd'hui</h3><ul><li>Contre l'ordinateur : <b>gratuit et illimité ♾️</b> (pour s'entraîner : XP oui, jetons et ligues seulement en ligne)</li><li>En ligne : ${window.EC_freeDay("net")} partie${window.EC_freeDay("net") > 1 ? "s" : ""} gratuite${window.EC_freeDay("net") > 1 ? "s" : ""} restante${window.EC_freeDay("net") > 1 ? "s" : ""} (${FREE("net")} par jour${vip ? " avec le VIP" : ""})</li>${P.freeBonus ? `<li>🎟️ ${P.freeBonus} partie${P.freeBonus > 1 ? "s" : ""} en réserve (packs, défi, alliance)</li>` : ""}${P.netBonus ? `<li>🎁 ${P.netBonus} partie${P.netBonus > 1 ? "s" : ""} en ligne offerte${P.netBonus > 1 ? "s" : ""} par le parrainage</li>` : ""}<li class="note">Reviens chaque jour : les parties gratuites ne se cumulent pas d'un jour à l'autre.</li><li>30 jetons offerts chaque jour</li><li>Victoire en ligne : 20 jetons (18 en équipe)${vip ? " <b>+50 % VIP</b>" : ""}</li><li>🚀 1 chance sur 10 que le chat t'offre 10 jetons de plus</li></ul>
      ${window.SC_perksHTML ? window.SC_perksHTML().replace("<h2>", "<h3>").replace("</h2>", "</h3>") : ""}
      <h3>⭐ VIP ${vip ? "(actif)" : ""}</h3><p class="note">5 parties gratuites par jour en ligne (au lieu de 2), +50 % de récompenses, tous les décors, écrire aux joueurs qui l'acceptent, et un logo doré. 1,99 €/mois ou 19,99 €/an.</p><button class="b m" id="rw_vip">${vip ? "Mon VIP" : "Découvrir le VIP · 1,99 €/mois"}</button>`);
    on("#rw_vip", () => vipUI(rewardsUI));
  }
  window.EC_rewardsUI = rewardsUI;

  /* ---------------- parrainage : 5 parties en ligne offertes au parrain ET au filleul (serveur : supabase/2026-12-13_parrainage_ligues.sql) ---------------- */
  const REF_GIFT = 5;
  try { const q = new URLSearchParams(location.search).get("ref"); if (q && /^[\p{L}\p{N} _.'-]{2,12}$/u.test(q)) LS("ec_ref", q); } catch (e) {}
  const SITE = "https://antoinebaumann.github.io/simplycard/";
  function refGive(n, why) { const P = C().P; P.netBonus = (P.netBonus || 0) + n; C().save(); try { refreshHome(); } catch (e) {} pop(`<h2>🎁 Parrainage</h2><p>${why}</p><p class="big" style="font-size:20px">+${n} parties en ligne offertes</p>`, [["Super !", null]]); }
  async function refClaim(code, quiet) {
    const P = C().P; code = String(code || "").trim();
    if (!code) return;
    if (P.name && code.toLowerCase() === P.name.toLowerCase()) { if (!quiet) toast("C'est ton propre code 😄"); return; }
    let r; try { r = await rpc("referral_claim", { p_name: code }); } catch (e) { if (!quiet) toast(ERRTXT(e)); return; }
    if (r === "ok") { P.refBy = code; LS("ec_ref", null); refGive(REF_GIFT, `Bienvenue ! Tu as été parrainé par <b>${esc(code)}</b>. Vous gagnez tous les deux ${REF_GIFT} parties contre de vrais joueurs.`); return; }
    if (r === "deja" || r === "ancien" || r === "soi" || r === "boucle") LS("ec_ref", null);
    if (!quiet) toast({ deja: "Tu as déjà un parrain 🙂", inconnu: "Aucun joueur avec ce pseudo", soi: "C'est ton propre code 😄", ancien: "Le parrainage est réservé aux nouveaux joueurs", boucle: "Ce joueur est déjà ton filleul", plein: "Ce parrain a atteint le maximum de filleuls" }[r] || "Parrainage impossible pour le moment");
  }
  let refLast = 0;
  async function refPoll() {
    if (Date.now() - refLast < 3e5) return; refLast = Date.now();
    try { const n = await rpc("referral_rewards"); if (n > 0) refGive(REF_GIFT * n, n > 1 ? `${n} amis ont rejoint EasyCards grâce à toi !` : "Un ami a rejoint EasyCards grâce à toi !"); } catch (e) {}
    const pend = LS("ec_ref"); if (pend && !C().P.refBy) refClaim(pend, true);
  }
  async function refUI() {
    const P = C().P; const code = P.name || "";
    const link = SITE + "?ref=" + encodeURIComponent(code);
    show(`<h2>🎁 Parrainage</h2><p>Invite un ami sur EasyCards : vous gagnez <b>chacun ${REF_GIFT} parties en ligne</b> contre de vrais joueurs 🎉</p>
      ${code ? `<div class="it" style="justify-content:center;text-align:center"><div><div class="note">Ton code de parrainage</div><b style="font-size:22px;color:#ffe08a">${esc(code)}</b></div></div>
      <button class="b m" id="rf_share">📤 Envoyer mon invitation</button>
      <div style="margin-top:12px;padding:10px;border-radius:14px;background:rgba(255,255,255,.07)"><b>👵👴 Offre EasyCards à tes parents</b><p class="note" style="margin:4px 0 8px">Belote, tarot, manille, solitaire… en gros caractères avec le mode Grand confort, sans pub pendant les parties. Un message tout prêt à leur envoyer, avec ton code : ils gagnent ${REF_GIFT} parties en ligne pour jouer avec toi, et toi aussi.</p><button class="b" id="rf_parents">💌 Envoyer à mes parents</button></div>` : `<p class="note">Choisis d'abord ton pseudo dans ton profil : ce sera ton code de parrainage.</p>`}
      <p class="note" id="rf_st"></p>
      ${P.refBy ? `<p>✅ Tu as été parrainé par <b>${esc(P.refBy)}</b>.</p>` : `<h3>Un ami t'a invité ?</h3><input type="text" id="rf_code" maxlength="12" placeholder="Pseudo de ton parrain" value="${esc(LS("ec_ref") || "")}" style="width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;padding:10px;font:500 15px Sora,system-ui"><button class="b" id="rf_ok">Valider le code</button>`}
      <p class="note">Réservé aux nouveaux joueurs, une seule fois par compte. Les parties offertes servent aux tables en ligne et ne se perdent pas d'un jour à l'autre.</p>`);
    on("#rf_share", async () => {
      const txt = `Viens jouer aux cartes avec moi sur EasyCards (belote, tarot, président…) ! Mets mon code ${code} : on gagne chacun ${REF_GIFT} parties en ligne 🃏`;
      try { if (navigator.share) { await navigator.share({ title: "EasyCards", text: txt, url: link }); return; } } catch (e) { return; }
      try { await navigator.clipboard.writeText(txt + " " + link); toast("Invitation copiée, colle-la dans un message 📋"); } catch (e) { toast(link); }
    });
    on("#rf_parents", async () => {
      const txt = `Coucou ! Je t'ai trouvé un jeu de cartes tout simple, EasyCards : belote, tarot, manille, solitaire… Les cartes et les textes peuvent être en grand (bouton « Grand confort » sur l'accueil) et il n'y a pas de pub pendant les parties. Installe-le avec ce lien, mets mon code ${code} et on pourra jouer ensemble 😘`;
      try { if (navigator.share) { await navigator.share({ title: "EasyCards", text: txt, url: link }); return; } } catch (e) { return; }
      try { await navigator.clipboard.writeText(txt + " " + link); toast("Message copié, colle-le dans un SMS ou WhatsApp 📋"); } catch (e) { toast(link); }
    });
    on("#rf_ok", () => { const v = document.getElementById("rf_code"); refClaim(v && v.value, false).then(() => { if (C().P.refBy) refUI(); }); });
    try { const st = await rpc("referral_stats"); const el = document.getElementById("rf_st"); if (el && st) el.textContent = st.filleuls ? `👥 ${st.filleuls} filleul${st.filleuls > 1 ? "s" : ""} grâce à toi` : ""; } catch (e) {}
  }
  window.EC_refUI = refUI; window.EC_refPoll = refPoll;
  /* ---------------- 14/12 : la Donne du jour (19h-23h heure de Paris, un jeu différent chaque jour, même donne pour tous) ---------------- */
  const DAILY_GAMES = ["belote", "solitaire", "tarot", "manille", "contree", "president", "whist"];
  const DAILY_N = { belote: "Belote", solitaire: "Solitaire", tarot: "Tarot", manille: "Manille", contree: "Contrée", president: "Président", whist: "Whist" };
  function paris() {
    try {
      const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      const g = (t) => (f.find((x) => x.type === t) || {}).value;
      return { day: `${g("year")}-${g("month")}-${g("day")}`, h: +g("hour") % 24, m: +g("minute") };
    } catch (e) { const d = new Date(); return { day: d.toISOString().slice(0, 10), h: d.getHours(), m: d.getMinutes() }; }
  }
  function dailyInfo() {
    const t = paris(), n = Math.floor(Date.UTC(+t.day.slice(0, 4), +t.day.slice(5, 7) - 1, +t.day.slice(8, 10)) / 864e5);
    const mode = DAILY_GAMES[n % DAILY_GAMES.length];
    const P = C().P, played = P.dailyDay === t.day;
    return { day: t.day, mode, name: DAILY_N[mode], open: t.h >= 19 && t.h < 23, before: t.h < 19, after: t.h >= 23, played, score: played ? P.dailyScore : null, seed: "easycards-" + t.day + "-" + mode };
  }
  window.EC_dailyInfo = dailyInfo;
  function dailyBtn() {
    const el = document.getElementById("ec_daily"); if (!el) return;
    const d = dailyInfo();
    el.innerHTML = d.played ? `🃏 <b>Donne du jour : ${d.score} pts</b><small>${d.after ? "Résultats disponibles 🏆" : "Classement en direct, résultats à 23h"}</small>`
      : d.open ? `🃏 <b>Donne du jour : ${esc(d.name)}</b><small>Ouverte jusqu'à 23h · les mêmes cartes pour tout le monde</small>`
      : d.before ? `🃏 <b>Donne du jour : ${esc(d.name)}</b><small>Ouvre ce soir à 19h</small>` : `🏆 <b>Donne du jour : les résultats</b><small>Prochaine donne demain à 19h</small>`;
    el.classList.toggle("live", d.open && !d.played);
  }
  async function dailyTop(day) { try { return await rpc("daily_top", { p_day: day }); } catch (e) { return null; } }
  const topHTML = (t) => t && t.top && t.top.length ? `<table class="dtop">${t.top.map((x, i) => `<tr class="${x.me ? "me" : ""}"><td>${["🥇", "🥈", "🥉"][i] || i + 1 + "e"}</td><td>${esc(x.name)}</td><td>${x.score}</td></tr>`).join("")}</table>${t.me && t.me.rank > t.top.length ? `<p class="note">Toi : ${t.me.rank}e sur ${t.n} (${t.me.score} pts)</p>` : `<p class="note">${t.n} joueur${t.n > 1 ? "s" : ""} aujourd'hui</p>`}` : `<p class="note">Pas encore de score aujourd'hui : sois le premier !</p>`;
  /* 14/12 soir : medaille sous le cadeau = top 5 de la donne du jour */
  async function medalUI() {
    const d = dailyInfo();
    show(`<h2>🏅 Donne du jour : le top 5</h2><p style="text-align:center;font-weight:700;color:#ffe08a;margin:2px 0 8px">${esc(d.name)}</p><div id="md_top"><p class="note">Chargement…</p></div>
      <p class="note">${d.before ? "La donne du jour ouvre ce soir à 19h." : d.open ? "Classement en direct, résultats définitifs à 23h." : "Résultats définitifs. Prochaine donne demain à 19h."}</p>
      ${d.open && !d.played ? `<button class="b m" id="md_go">Jouer la donne du jour</button>` : ""}`);
    on("#md_go", () => { close(); dailyUI(); });
    const t = await dailyTop(d.day); const el = document.getElementById("md_top");
    if (el) el.innerHTML = topHTML(t && t.top ? Object.assign({}, t, { top: t.top.slice(0, 5) }) : t);
  }
  window.EC_medalUI = medalUI;
  async function dailyUI() {
    const d = dailyInfo();
    const rules = d.mode === "solitaire" ? "Un solitaire, le même pour tous : 10 points par carte rangée, et un bonus de vitesse si tu le termines." : `Une petite partie de 4 donnes de ${esc(d.name)} : tout le monde reçoit exactement les mêmes cartes, donne après donne, contre l'ordinateur expert. Ton score : les points que ${["belote", "contree", "manille"].includes(d.mode) ? "ton équipe marque" : "tu marques"} sur les 4 donnes. Le meilleur score du jour gagne !`;
    show(`<h2>🃏 Donne du jour</h2><p style="text-align:center;font-size:20px;font-weight:800;color:#ffe08a;margin:4px 0">${esc(d.name)}</p><p>${rules}</p><p class="note">Une seule tentative par jour, de 19h à 23h. Résultats à 23h. Demain, un autre jeu !</p>
      ${d.open && !d.played ? `<button class="b m" id="dl_go">Jouer la donne du jour</button>` : d.played ? `<p style="text-align:center">Ton score : <b style="color:#ffe08a;font-size:20px">${d.score}</b></p><button class="b" id="dl_share">📤 Partager mon score</button>` : ""}
      <h3>${d.after ? "🏆 Résultats du jour" : "Classement du jour"}</h3><div id="dl_top"><p class="note">Chargement…</p></div>`);
    on("#dl_go", () => { const P = C().P; P.dailyDay = d.day; P.dailyScore = 0; C().save(); close(); if (!C().dailyStart(d.mode, d.seed)) toast("Quitte d'abord la table en ligne"); });
    on("#dl_share", () => shareDaily(d));
    if (!d.before || d.played) { const t = await dailyTop(d.day); const el = document.getElementById("dl_top"); if (el) el.innerHTML = topHTML(t); }
    else { const el = document.getElementById("dl_top"); if (el) el.innerHTML = `<p class="note">Rendez-vous à 19h !</p>`; }
  }
  async function shareDaily(d) {
    const txt = `🃏 J'ai fait ${d.score} points à la Donne du jour EasyCards (${d.name}) ! Les mêmes cartes pour tout le monde, jusqu'à 23h. Tu fais mieux ?`;
    try { if (navigator.share) { await navigator.share({ title: "EasyCards", text: txt, url: SITE }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(txt + " " + SITE); toast("Score copié, colle-le dans un message 📋"); } catch (e) { toast(txt); }
  }
  window.EC_dailyEnd = async (dly, score) => {
    score = Math.max(-3000, Math.min(3000, Math.round(+score || 0))); const d = dailyInfo(); const P = C().P; P.dailyDay = d.day; P.dailyScore = score; C().save();
    try { C().home(); } catch (e) {}
    let t = null; try { await O().sync(false); t = await rpc("daily_submit", { p_day: d.day, p_game: dly && dly.mode || d.mode, p_score: score }); } catch (e) {}
    pop(`<h2>Donne du jour 🃏</h2><p class="big" style="font-size:26px">${score} points</p>${t && t.me ? `<p>Tu es <b>${t.me.rank}${t.me.rank === 1 ? "er" : "e"}</b> sur ${t.n} pour l'instant${t.me.rank === 1 ? " 🏆" : ""}.</p>` : `<p class="note">Ton score sera classé dès que tu seras connecté.</p>`}<p class="note">Résultats à 23h. Demain, un autre jeu !</p>`,
      [["📤 Partager", () => shareDaily(Object.assign(dailyInfo(), { score }))], ["Fermer"]]);
    dailyBtn();
  };


  /* ---------------- VIP ---------------- */
  function vipUI(back) {
    const vip = window.EC_isVIP();
    show(`<h2>⭐ EasyCards VIP</h2><div style="text-align:center"><span class="av vip" style="width:84px;height:84px;font-size:38px;display:inline-flex">🐱</span><div style="margin-top:6px"><span class="vb" style="font-size:14px;padding:3px 10px">VIP</span></div></div>
      <ul><li>🎁 <b>5 parties gratuites en ligne</b> par jour (au lieu de 2)</li><li>💬 Écrire aux joueurs même sans être amis (sauf à ceux qui l'ont refusé)</li><li>🪙 <b>+50 %</b> sur toutes tes récompenses (ex. 30 jetons au lieu de 20)</li><li>🎨 Tous les décors, sans attendre les niveaux</li><li>👑 Ton logo en or avec le badge VIP</li></ul>
      <p style="text-align:center;font-size:22px;font-weight:800;color:#ffe08a;margin:8px 0 0" id="vp_price">1,99 € / mois <span style="font-size:15px;opacity:.85">ou</span> 19,99 € / an</p><p class="note" style="text-align:center" id="vp_terms">Abonnement mensuel ou annuel à renouvellement automatique, résiliable à tout moment dans les réglages de ton store (Google Play ou App Store). Le paiement est débité sur ton compte du store à la confirmation de l'achat.</p>
      ${vip ? `<p style="text-align:center">✅ Ton VIP est actif. Merci !</p>` : `<button class="b m" id="vp_year">⭐ 1 an : 19,99 € <small style="display:block;font-size:12px;font-weight:600">soit 1,67 € par mois · 2 mois offerts</small></button><button class="b" id="vp_buy">1 mois : 1,99 €</button>`}
      <div id="vp_pack" style="margin-top:12px;padding:10px;border-radius:14px;background:rgba(255,255,255,.07);text-align:center"><b>🎟️ Packs de parties</b><p class="note" style="margin:4px 0 8px">À utiliser quand tu veux, sans abonnement. Achat unique.</p><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center"><button class="b m" id="vp_p5" data-n="5">5 parties · 1,99 €</button><button class="b m" id="vp_p10" data-n="10">10 parties · 2,99 €</button><button class="b m" id="vp_p20" data-n="20">20 parties · 4,99 €</button></div></div>
      <button class="b" id="vp_rest">Restaurer mes achats</button>
      <p style="text-align:center;font-size:13px;margin:12px 0 0"><a id="vp_eula" href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noopener" style="color:#ffe08a">Conditions d'utilisation</a> · <a id="vp_priv" href="privacy.html" target="_blank" rel="noopener" style="color:#ffe08a">Confidentialité</a></p>`, back ? () => back() : null);
    on("#vp_buy", () => buyVIP()); on("#vp_year", () => buyVIP("year"));
    on("#vp_rest", restoreVIP);
    on("#vp_p5", () => buyPack(5)); on("#vp_p10", () => buyPack(10)); on("#vp_p20", () => buyPack(20));
  }
  window.EC_vipUI = vipUI;

  /* ---------------- amis + messages ---------------- */
  async function friendsUI() {
    if (!ensureName()) return;
    show(`<h2>👥 Mes amis</h2><p class="note" style="text-align:center">Chargement…</p>`);
    let list;
    try { await O().sync(false); list = await rpc("friends_list") || []; } catch (e) { show(`<h2>👥 Mes amis</h2><p>${ERRTXT(e)}</p>`); return; }
    const host = C().hosting();
    const inc = list.filter((f) => f.status !== "ok" && f.incoming), ok = list.filter((f) => f.status === "ok"), out = list.filter((f) => f.status !== "ok" && !f.incoming);
    show(`<h2>👥 Mes amis</h2>
      <div class="row"><input type="text" id="fr_n" maxlength="12" placeholder="Pseudo de ton ami"><button class="b m s" id="fr_add" style="margin-top:6px">Ajouter</button></div><div class="warn" id="fr_w"></div>
      ${host ? `<p class="note">🎟️ Ta table ${esc(host.code)} est ouverte : touche « Inviter » à côté d'un ami en ligne.</p>` : `<p class="note">Pour inviter un ami à jouer : crée d'abord une table (Jouer en ligne ou entre amis), puis reviens ici.</p>`}
      ${inc.length ? `<h3>Demandes reçues</h3>${inc.map((f) => `<div class="it">${av(f)}<span class="nm">${esc(f.name)}</span><button class="b m s" data-acc="${f.id}">Accepter</button><button class="b s" data-rm="${f.id}">✕</button></div>`).join("")}` : ""}
      <h3>Amis (${ok.length})</h3>${ok.length ? ok.map((f) => `<div class="it">${av(f)}<span class="dot ${f.online ? "on" : ""}" title="${f.online ? "En ligne" : "Hors ligne"}"></span><span class="nm">${esc(f.name)}${vb(f)}<br><small class="note">Niv. ${f.level || 1} · ${f.online ? "en ligne" : "hors ligne"}</small></span>${host && f.online ? `<button class="b m s" data-inv="${f.id}">Inviter</button>` : ""}<button class="b s" data-msg="${f.id}" data-nm="${esc(f.name)}">💬</button><button class="b s" data-card="${f.id}">👤</button></div>`).join("") : `<p class="note">Ajoute tes amis avec leur pseudo pour voir quand ils sont en ligne, leur écrire et les inviter à ta table.</p>`}
      ${out.length ? `<h3>En attente</h3>${out.map((f) => `<div class="it">${av(f)}<span class="nm">${esc(f.name)}</span><button class="b s" data-rm="${f.id}">Annuler</button></div>`).join("")}` : ""}
      <button class="b" id="fr_inbox">📨 Mes messages</button>`);
    on("#fr_add", async () => {
      const n = $o("#fr_n").value.trim(), w = $o("#fr_w");
      if (n.length < 2) { w.textContent = "Tape le pseudo de ton ami"; return; }
      try { const r = await rpc("friend_request", { p_name: n }); w.textContent = { introuvable: `Aucun joueur « ${n} »`, toi: "C'est toi 😄", plein: "Liste d'amis pleine", ami: "Vous êtes maintenant amis 🎉", envoye: "Demande envoyée ✅" }[r] || "Demande envoyée"; if (r === "ami") setTimeout(friendsUI, 800); } catch (e) { w.textContent = ERRTXT(e); }
    });
    ov.querySelectorAll("[data-acc]").forEach((b) => b.onclick = async () => { try { await rpc("friend_accept", { p_id: b.dataset.acc }); } catch (e) {} friendsUI(); });
    ov.querySelectorAll("[data-rm]").forEach((b) => b.onclick = async () => { try { await rpc("friend_remove", { p_id: b.dataset.rm }); } catch (e) {} friendsUI(); });
    ov.querySelectorAll("[data-inv]").forEach((b) => b.onclick = async () => { const h = C().hosting(); if (!h) return; try { const r = await rpc("send_message", { p_to: b.dataset.inv, p_body: `${h.code}|${h.mode}`, p_kind: "invite" }); toast(r === "ok" ? "Invitation envoyée 🎟️" : "Invitation impossible"); } catch (e) { toast(ERRTXT(e)); } });
    ov.querySelectorAll("[data-msg]").forEach((b) => b.onclick = () => chatUI(b.dataset.msg, b.dataset.nm, friendsUI));
    ov.querySelectorAll("[data-card]").forEach((b) => b.onclick = () => cardUI(b.dataset.card, friendsUI));
    on("#fr_inbox", () => inboxUI(friendsUI));
  }
  window.EC_friendsUI = friendsUI;

  async function inboxUI(back) {
    show(`<h2>📨 Mes messages</h2><p class="note">Chargement…</p>`, back);
    let rows; try { rows = await rpc("inbox", {}) || []; } catch (e) { show(`<h2>📨 Mes messages</h2><p>${ERRTXT(e)}</p>`, back); return; }
    const me = O().uid(); const conv = new Map();
    rows.filter((m) => m.kind === "msg").forEach((m) => { const other = m.from_id === me ? m.to_id : m.from_id; if (!conv.has(other)) conv.set(other, { id: other, name: m.from_id === me ? null : m.from_name, last: m, unread: 0 }); const c = conv.get(other); if (!c.name && m.from_id !== me) c.name = m.from_name; if (m.to_id === me && !m.seen) c.unread++; });
    const list = [...conv.values()].filter((c) => !window.EC_blocked(c.name));
    for (const c of list) if (!c.name) { try { const card = await rpc("player_card", { p_id: c.id }); c.name = card && card.name || "?"; } catch (e) { c.name = "?"; } }
    show(`<h2>📨 Mes messages</h2>${list.length ? list.map((c) => `<div class="it tp" data-cv="${c.id}" data-nm="${esc(c.name)}"><span class="av">${esc((c.name || "?")[0].toUpperCase())}</span><span class="nm"><b>${esc(c.name)}</b>${c.unread ? ` <span class="ec-badge on" style="position:static;display:inline-block">${c.unread}</span>` : ""}<br><small class="note">${esc(C().mask(c.last.body)).slice(0, 60)}</small></span><small class="note">${when(c.last.created_at)}</small></div>`).join("") : `<p class="note">Aucun message pour l'instant.</p>`}`, back);
    ov.querySelectorAll("[data-cv]").forEach((b) => b.onclick = () => chatUI(b.dataset.cv, b.dataset.nm, () => inboxUI(back)));
  }

  async function chatUI(id, name, back) {
    show(`<h2>💬 ${esc(name)}</h2><p class="note">Chargement…</p>`, back);
    let rows; try { rows = (await rpc("inbox", { p_with: id }) || []).filter((m) => m.kind === "msg").reverse(); } catch (e) { show(`<h2>💬 ${esc(name)}</h2><p>${ERRTXT(e)}</p>`, back); return; }
    const me = O().uid(); const hidden = window.EC_blocked(name);
    show(`<h2>💬 ${esc(name)}</h2><div id="cv_l" style="max-height:48vh;overflow:auto">${hidden ? `<p class="note">Tu as masqué ce joueur. <button class="b s" id="cv_unb">Ne plus masquer</button></p>` : rows.length ? rows.map((m) => `<div class="msg ${m.from_id === me ? "me" : ""}">${esc(C().mask(m.body))}<small>${when(m.created_at)}</small></div>`).join("") : `<p class="note">Écris le premier message 🙂</p>`}</div>
      <div class="row"><input type="text" id="cv_t" maxlength="300" placeholder="Ton message"><button class="b m s" id="cv_s" style="margin-top:6px">Envoyer</button></div><div class="warn" id="cv_w"></div>
      <div class="row" style="margin-top:6px"><button class="b s" id="cv_blk">🚫 Masquer</button><button class="b s" id="cv_rep">⚑ Signaler</button><button class="b s" id="cv_card">👤 Profil</button></div>`, back);
    const l = $o("#cv_l"); if (l) l.scrollTop = l.scrollHeight;
    on("#cv_unb", () => { unblock(name); chatUI(id, name, back); });
    on("#cv_blk", () => { block(name); chatUI(id, name, back); });
    on("#cv_rep", () => report(id, name, "message", rows.slice(-5).map((m) => m.body).join(" / ")));
    on("#cv_card", () => cardUI(id, () => chatUI(id, name, back)));
    const send = async () => {
      const t = $o("#cv_t").value.trim(), w = $o("#cv_w"); if (!t) return;
      if (C().isBad(t)) { w.textContent = "Message refusé : pas d'insultes ni de menaces 🙂"; return; }
      try { const r = await rpc("send_message", { p_to: id, p_body: t, p_kind: "msg" }); if (r === "ok") chatUI(id, name, back); else w.textContent = { filtre: "Message refusé : pas d'insultes ni de menaces 🙂", pas_ami: "Vous devez être amis pour vous écrire (ou être VIP ⭐)", prive: "Ce joueur ne souhaite recevoir des messages que de ses amis 🛡️", trop: "Doucement ! Réessaie dans une minute", longueur: "300 caractères maximum" }[r] || "Envoi impossible"; } catch (e) { w.textContent = ERRTXT(e); }
    };
    on("#cv_s", send); const inp = $o("#cv_t"); if (inp) inp.onkeydown = (e) => { if (e.key === "Enter") send(); };
  }

  /* ---------------- fiche joueur ---------------- */
  async function cardUI(id, back, nameHint) {
    show(`<h2>👤 ${esc(nameHint || "Joueur")}</h2><p class="note">Chargement…</p>`, back);
    let p;
    try { if (!id && nameHint) id = await rpc("player_by_name", { p_name: nameHint }); p = id ? await rpc("player_card", { p_id: id }) : null; } catch (e) { p = null; if (!nameHint) { show(`<h2>👤 Joueur</h2><p>${ERRTXT(e)}</p>`, back); return; } }
    const name = (p && p.name) || nameHint || "Joueur"; const me = O().uid();
    const photos = p && p.photos ? (Array.isArray(p.photos) ? p.photos : [p.photos]).filter(Boolean) : [];
    show(`<h2>👤 ${esc(name)}${vb(p)}</h2>${p ? `<div style="text-align:center">${av(p, "big").replace('class="av', 'style="width:84px;height:84px;font-size:36px" class="av')}</div>
      <p style="text-align:center">Niveau ${p.level || 1} · ${p.rating || 1000} pts ${p.online ? "· <span style='color:#3ddc84'>en ligne</span>" : ""}<br>${p.stars ? `⭐ ${p.stars} / 5 (${p.stars_n} avis)` : "Pas encore noté"}${p.alliance ? `<br>🛡️ Alliance ${esc(p.alliance)}` : ""}</p>
      <p class="note" style="text-align:center">🛡️ Ne t'envoie jamais d'argent et n'en envoie jamais à un joueur : EasyCards ne te le demandera jamais.</p>` : `<p class="note">Ce joueur n'a pas encore de profil en ligne.</p>`}
      ${p && p.id !== me ? `<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="b s" id="cd_add">➕ Ami</button><button class="b s" id="cd_msg">💬 Écrire</button><button class="b s" id="cd_blk">🚫 ${window.EC_blocked(name) ? "Ne plus masquer" : "Masquer"}</button><button class="b s" id="cd_rep">⚑ Signaler</button></div>` : ""}
      ${!p && nameHint ? `<div class="row" style="margin-top:8px"><button class="b s" id="cd_blk">🚫 ${window.EC_blocked(name) ? "Ne plus masquer" : "Masquer"}</button><button class="b s" id="cd_rep">⚑ Signaler</button></div>` : ""}`, back);
    on("#cd_add", async () => { try { const r = await rpc("friend_request", { p_name: name }); toast(r === "ami" ? "Vous êtes amis 🎉" : r === "envoye" ? "Demande d'ami envoyée ✅" : "Demande impossible"); } catch (e) { toast(ERRTXT(e)); } });
    on("#cd_msg", () => chatUI(p.id, name, () => cardUI(id, back)));
    on("#cd_blk", () => { if (window.EC_blocked(name)) unblock(name); else block(name); cardUI(id, back, nameHint); });
    on("#cd_rep", () => { const r = prompt(`Pourquoi signaler ${name} ? (insultes, triche, photo choquante…)`, "insultes"); if (r != null) report(p && p.id, name, r.slice(0, 60) || "signalement", "fiche joueur"); });
  }
  window.EC_cardUI = cardUI;

  /* ---------------- forum (niveau 3) ---------------- */
  async function forumUI() {
    if (lvl() < 3) { show(`<h2>💬 Forum</h2><p style="text-align:center">🔒 Le forum s'ouvre au <b>niveau 3</b>.</p><p class="note" style="text-align:center">Joue encore quelques parties : le chat t'attend ! 😺</p>`); return; }
    if (!ensureName()) return;
    show(`<h2>💬 Forum</h2><p class="note">Chargement…</p>`);
    let tps; try { tps = await get("forum_topics?select=id,title,author_name,pinned,last_at,n_posts&order=pinned.desc,last_at.desc&limit=60"); } catch (e) { show(`<h2>💬 Forum</h2><p>${ERRTXT(e)}</p>`); return; }
    tps = tps.filter((t) => t.pinned || !window.EC_blocked(t.author_name));
    show(`<h2>💬 Forum EasyCards</h2><button class="b m" id="fo_new">✏️ Nouveau sujet</button>
      ${tps.map((t) => `<div class="it tp ${t.pinned ? "pin" : ""}" data-t="${t.id}"><span style="font-size:22px">${t.pinned ? "📌" : "💬"}</span><span class="nm"><b>${esc(C().mask(t.title))}</b><br><small class="note">${esc(t.author_name)} · ${t.n_posts} message${t.n_posts > 1 ? "s" : ""} · ${when(t.last_at)}</small></span></div>`).join("")}
      <p class="note" style="margin-top:10px">Les insultes et menaces sont supprimées automatiquement. Touche ⚑ pour signaler un message.</p>`);
    on("#fo_new", newTopicUI);
    ov.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => topicUI(+b.dataset.t));
  }
  window.EC_forumUI = forumUI;
  function newTopicUI() {
    show(`<h2>✏️ Nouveau sujet</h2><input type="text" id="nt_t" maxlength="80" placeholder="Titre"><textarea id="nt_b" rows="5" maxlength="1000" placeholder="Ton message"></textarea><div class="warn" id="nt_w"></div><button class="b m" id="nt_ok">Publier</button>`, forumUI);
    on("#nt_ok", async () => {
      const t = $o("#nt_t").value.trim(), b = $o("#nt_b").value.trim(), w = $o("#nt_w");
      if (t.length < 3 || b.length < 2) { w.textContent = "Écris un titre et un message"; return; }
      if (C().isBad(t) || C().isBad(b)) { w.textContent = "Message refusé : pas d'insultes ni de menaces 🙂"; return; }
      try { const r = await rpc("forum_new_topic", { p_title: t, p_body: b }); if (r === "ok") forumUI(); else w.textContent = { filtre: "Message refusé : pas d'insultes ni de menaces 🙂", niveau: "Le forum s'ouvre au niveau 3", trop: "Tu as déjà créé 3 sujets cette heure-ci", longueur: "Titre de 3 à 80 caractères, message jusqu'à 1000" }[r] || "Publication impossible"; } catch (e) { w.textContent = ERRTXT(e); }
    });
  }
  async function topicUI(id) {
    show(`<h2>💬 Sujet</h2><p class="note">Chargement…</p>`, forumUI);
    let t, ps; try { t = (await get(`forum_topics?select=id,title,pinned&id=eq.${+id}`))[0]; ps = await get(`forum_posts?select=id,author,author_name,body,created_at&topic_id=eq.${+id}&order=id.asc&limit=300`); } catch (e) { show(`<h2>💬 Sujet</h2><p>${ERRTXT(e)}</p>`, forumUI); return; }
    if (!t) { forumUI(); return; }
    const me = O().uid(); const vis = ps.filter((p) => !p.author || !window.EC_blocked(p.author_name));
    show(`<h2>${t.pinned ? "📌 " : ""}${esc(C().mask(t.title))}</h2>${vis.map((p) => `<div class="post"><div class="hd"><span><b>${esc(p.author_name)}</b> · ${when(p.created_at)}</span>${p.author && p.author !== me ? `<span><button data-blk="${esc(p.author_name)}" title="Masquer ce joueur">🚫</button><button data-rep="${p.id}" title="Signaler">⚑</button></span>` : ""}</div><div style="white-space:pre-wrap;word-wrap:break-word">${esc(C().mask(p.body))}</div></div>`).join("")}
      <textarea id="tp_b" rows="3" maxlength="1000" placeholder="Ta réponse"></textarea><div class="warn" id="tp_w"></div><button class="b m" id="tp_ok">Répondre</button>`, forumUI);
    ov.querySelectorAll("[data-blk]").forEach((b) => b.onclick = () => { block(b.dataset.blk); topicUI(id); });
    ov.querySelectorAll("[data-rep]").forEach((b) => b.onclick = () => { const p = ps.find((x) => String(x.id) === b.dataset.rep); if (p) report(p.author, p.author_name, "message du forum", p.body); });
    on("#tp_ok", async () => {
      const b = $o("#tp_b").value.trim(), w = $o("#tp_w"); if (b.length < 2) return;
      if (C().isBad(b)) { w.textContent = "Message refusé : pas d'insultes ni de menaces 🙂"; return; }
      try { const r = await rpc("forum_post", { p_topic: id, p_body: b }); if (r === "ok") topicUI(id); else w.textContent = { filtre: "Message refusé : pas d'insultes ni de menaces 🙂", trop: "Doucement ! Réessaie dans une minute", niveau: "Le forum s'ouvre au niveau 3" }[r] || "Publication impossible"; } catch (e) { w.textContent = ERRTXT(e); }
    });
  }

  /* ---------------- alliances (10 joueurs, un CEO) ---------------- */
  async function allianceUI() {
    if (!ensureName()) return;
    show(`<h2>🛡️ Alliance</h2><p class="note">Chargement…</p>`);
    let a; try { await O().sync(false); a = await rpc("alliance_info"); } catch (e) { show(`<h2>🛡️ Alliance</h2><p>${ERRTXT(e)}</p>`); return; }
    const me = O().uid();
    const rule = `<p class="note">Quand un membre gagne un tournoi ou atteint le niveau 5, 10, 15…, <b>tous les autres membres gagnent une partie gratuite</b> 🎁</p>`;
    if (!a) {
      show(`<h2>🛡️ Alliance</h2><p>Rejoins une alliance de 10 joueurs maximum, ou crée la tienne et deviens son CEO 👑.</p>${rule}<h3>Créer mon alliance</h3><input type="text" id="al_n" maxlength="20" placeholder="Nom de l'alliance"><div class="warn" id="al_w"></div><button class="b m" id="al_c">Créer</button><p class="note">Pour en rejoindre une, demande à son CEO de t'inviter avec ton pseudo.</p>`);
      on("#al_c", async () => { const n = $o("#al_n").value.trim(), w = $o("#al_w"); if (C().isBad(n)) { w.textContent = "Nom refusé"; return; } try { const r = await rpc("alliance_create", { p_name: n }); if (r === "ok") allianceUI(); else w.textContent = { nom: "3 à 20 caractères, lettres et chiffres", pris: "Ce nom est déjà pris", deja: "Tu es déjà dans une alliance" }[r] || "Création impossible"; } catch (e) { w.textContent = ERRTXT(e); } });
      return;
    }
    const ceo = a.ceo === me; const ms = a.members || [];
    show(`<h2>🛡️ ${esc(a.name)}</h2><p class="note" style="text-align:center">${ms.length} / 10 membres</p>${rule}
      ${ms.map((m) => `<div class="it">${av(m)}<span class="dot ${m.online ? "on" : ""}"></span><span class="nm">${m.id === a.ceo ? "👑 " : ""}${esc(m.name)}${m.id === me ? " (toi)" : ""}<br><small class="note">Niv. ${m.level || 1}</small></span>${m.id !== me ? `<button class="b s" data-msg="${m.id}" data-nm="${esc(m.name)}">💬</button>` : ""}${ceo && m.id !== me ? `<button class="b s" data-kick="${m.id}" data-nm="${esc(m.name)}">Retirer</button>` : ""}</div>`).join("")}
      ${ceo ? `<h3>👑 Recruter (tu es le CEO)</h3><div class="row"><input type="text" id="al_i" maxlength="12" placeholder="Pseudo du joueur"><button class="b m s" id="al_inv" style="margin-top:6px">Inviter</button></div><div class="warn" id="al_w"></div>` : ""}
      <button class="b" id="al_q">Quitter l'alliance</button>`);
    ov.querySelectorAll("[data-msg]").forEach((b) => b.onclick = () => chatUI(b.dataset.msg, b.dataset.nm, allianceUI));
    ov.querySelectorAll("[data-kick]").forEach((b) => b.onclick = async () => { if (!confirm(`Retirer ${b.dataset.nm} de l'alliance ?`)) return; try { await rpc("alliance_kick", { p_id: b.dataset.kick }); } catch (e) {} allianceUI(); });
    on("#al_inv", async () => { const n = $o("#al_i").value.trim(), w = $o("#al_w"); try { const r = await rpc("alliance_invite", { p_name: n }); w.textContent = { ok: "Invitation envoyée ✅", plein: "L'alliance est complète (10 joueurs)", introuvable: `Aucun joueur « ${n} »`, deja: "Ce joueur est déjà dans une alliance" }[r] || "Invitation impossible"; } catch (e) { w.textContent = ERRTXT(e); } });
    on("#al_q", async () => { if (!confirm("Quitter l'alliance ?")) return; try { await rpc("alliance_leave"); } catch (e) {} allianceUI(); });
  }
  window.EC_allianceUI = allianceUI;

  /* ---------------- fenêtres surgissantes (invitations, alliance) ---------------- */
  function pop(html, btns) {
    const el = document.createElement("div"); el.id = "xlvl";
    el.innerHTML = `<div class="lv"><img src="icon-512.png" alt="">${html}<div class="rw">${btns.map((b, i) => `<button class="b ${i === 0 ? "m" : ""}" data-i="${i}">${b[0]}</button>`).join("")}</div></div>`;
    document.body.appendChild(el);
    el.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { el.remove(); const f = btns[+b.dataset.i][1]; if (f) f(); });
  }
  window.EC_pop = pop;
  const inGame = () => { try { const N = C().net(), G = C().G(); const m = document.querySelector("#modal"); return (N && N.inGame) || (G && G.hands && !(m && m.classList.contains("on"))); } catch (e) { return false; } };
  let polling = false, unread = 0;
  async function poll() {
    if (polling || document.hidden || !O() || !C() || !C().P.name) return;
    polling = true;
    try {
      const h = await rpc("heartbeat");
      refPoll();
      if (h) {
        const P = C().P; const was = !!P.vipSrv; P.vipSrv = !!h.vip; if (was !== P.vipSrv) C().save();
        unread = h.unread || 0; refreshHome();
        if (unread) {
          const rows = await rpc("inbox", {}) || []; const me = O().uid(); let last = LS("ec_msg_last") || 0;
          const fresh = rows.filter((m) => m.to_id === me && m.id > last).reverse();
          for (const m of fresh) {
            last = Math.max(last, m.id);
            if (window.EC_blocked(m.from_name)) continue;
            const age = Date.now() - Date.parse(m.created_at);
            if (m.kind === "invite" && age < 6e5 && !inGame()) {
              const [code, mode] = String(m.body).split("|");
              pop(`<h2>🎟️ Invitation</h2><p><b>${esc(m.from_name)}</b> t'invite à sa table de ${esc(MODEN[mode] || "cartes")} (code ${esc(code)}).</p>`, [["Rejoindre", () => { close(); C().join(code, mode); }], ["Plus tard", null]]);
            } else if (m.kind === "alliance") {
              pop(`<h2>🛡️ Alliance</h2><p><b>${esc(m.from_name)}</b> t'invite dans son alliance.</p>`, [["Rejoindre", async () => { try { const r = await rpc("alliance_join", { p_aid: +m.body }); toast(r === "ok" ? "Bienvenue dans l'alliance 🛡️" : r === "plein" ? "L'alliance est complète" : r === "deja" ? "Tu es déjà dans une alliance" : "Invitation expirée"); } catch (e) {} }], ["Non merci", null]]);
            } else if (m.kind === "friend") {
              pop(`<h2>👥 Demande d'ami</h2><p><b>${esc(m.from_name)}</b> veut devenir ton ami.</p>`, [["Accepter", async () => { try { await rpc("friend_accept", { p_id: m.from_id }); toast("Vous êtes amis 🎉"); } catch (e) {} }], ["Plus tard", null]]);
            } else if (m.kind === "msg" && !inGame()) toast(`💬 Nouveau message de ${m.from_name}`);
          }
          LS("ec_msg_last", last);
        }
        if (h.aid) {
          const since = LS("ec_ev_last") || 0;
          const evs = await rpc("alliance_events_since", { p_since: since }) || [];
          let mx = since;
          for (const e of evs) {
            mx = Math.max(mx, e.id); const P = C().P; P.freeBonus = (P.freeBonus || 0) + 1; C().save();
            pop(`<h2>Bravo ! 🎁</h2><p>Tu as gagné <b>une partie gratuite</b> car <b>${esc(e.name)}</b> de ton alliance ${e.kind === "tour" ? "a gagné un tournoi 🏆" : `a atteint le niveau ${e.val} ⭐`} !</p>`, [["Super !", null]]);
          }
          if (mx !== since) LS("ec_ev_last", mx);
        }
      }
    } catch (e) {}
    polling = false;
  }
  setTimeout(poll, 4000); setInterval(poll, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(poll, 800); });

  /* ---------------- accueil : couronne + boutons ---------------- */
  function refreshHome() {
    const bd = document.getElementById("ec_unread"); if (bd) { bd.textContent = unread; bd.classList.toggle("on", unread > 0); }
    const ct = document.getElementById("ec_cat"); if (ct) { const P = C().P; ct.innerHTML = catDone() ? (P.catWin === today() ? "😼 Chat battu aujourd'hui 🏆" : "😼 Défi du chat : revanche demain") : `😼 <b>Défi du jour : bats le chat</b><small>Gagne ${CAT_GIFT} partie gratuite en ligne</small>`; ct.classList.toggle("done", catDone()); }
    const fr = document.getElementById("ec_freeL"); if (fr) { const n = window.EC_freeLeft("net"); fr.textContent = DEV() ? "♾️ Accès complet" : `♾️ Contre l'ordi : illimité${n ? ` · 🎁 ${n} partie${n > 1 ? "s" : ""} en ligne offerte${n > 1 ? "s" : ""}` : ""}`; }
    const lg = document.querySelector("header .logo"); if (lg) lg.classList.toggle("ecvip", window.EC_isVIP());
  }
  function decorate() {
    const M = document.getElementById("modal"); if (!M || !M.classList.contains("on")) return;
    const box = M.querySelector(".box"); const go = M.querySelector("#m_go"), pf = M.querySelector("#m_prof");
    if (!box || !go || !pf || box.querySelector(".ec-crown")) return;
    box.style.position = "relative";
    const cr = document.createElement("button"); cr.className = "ec-crown"; cr.id = "ec_crown"; cr.setAttribute("aria-label", "Mes récompenses"); cr.textContent = "👑"; cr.onclick = rewardsUI; box.prepend(cr);
    const rb = document.createElement("button"); rb.className = "ec-crown ec-ref"; rb.id = "ec_ref"; rb.setAttribute("aria-label", "Parrainage"); rb.textContent = "🎁"; rb.onclick = refUI; box.prepend(rb);
    const md = document.createElement("button"); md.className = "ec-crown ec-ref ec-medal"; md.id = "ec_medal"; md.setAttribute("aria-label", "Classement de la donne du jour"); md.textContent = "🏅"; md.onclick = medalUI; box.prepend(md);
    const fr = document.createElement("p"); fr.className = "ec-free"; fr.id = "ec_freeL"; (M.querySelector("#m_friends.hpn") || go).after(fr); /* 15/12 : les deux gros boutons restent colles */
    const ct = document.createElement("button"); ct.className = "btn ec-cat"; ct.id = "ec_cat"; ct.onclick = catUI; fr.after(ct);
    const dy = document.createElement("button"); dy.className = "btn ec-cat ec-daily"; dy.id = "ec_daily"; dy.onclick = dailyUI; ct.before(dy); dailyBtn();
    const g = document.createElement("div"); g.className = "ec-soc";
    g.innerHTML = `<button class="btn" id="ec_fr"><b>👥</b>Amis<span class="ec-badge" id="ec_unread"></span></button><button class="btn" id="ec_fo"><b>💬</b>Forum${lvl() < 3 ? " 🔒" : ""}</button><button class="btn" id="ec_al"><b>🛡️</b>Alliance</button><button class="btn" id="ec_vp"><b>⭐</b>VIP</button>`;
    if (pf.parentElement.classList.contains("hrow6")) { g.className = "ec-soc ec-in"; pf.parentElement.append(...g.children); } else pf.parentElement.after(g);
    box.querySelector("#ec_fr").onclick = friendsUI; box.querySelector("#ec_fo").onclick = forumUI; box.querySelector("#ec_al").onclick = allianceUI; box.querySelector("#ec_vp").onclick = () => vipUI();
    const pv = document.createElement("a"); pv.href = "privacy.html"; pv.target = "_blank"; pv.rel = "noopener"; pv.id = "ec_priv"; pv.textContent = "Confidentialité et contact"; pv.style.cssText = "display:block;text-align:center;font-size:12px;color:inherit;opacity:.7;margin-top:10px"; box.appendChild(pv);
    const vr = document.createElement("p"); vr.id = "ec_ver"; vr.textContent = "Version " + (window.EC_VER || "?"); vr.style.cssText = "text-align:center;font-size:11px;opacity:.5;margin:4px 0 0"; pv.after(vr);
    refreshHome();
  }
  const mo = new MutationObserver(() => decorate());
  const startObs = () => { const M = document.getElementById("modal"); if (M) { mo.observe(M, { childList: true, subtree: false, attributes: true, attributeFilter: ["class"] }); decorate(); } else setTimeout(startObs, 300); };
  startObs();

  /* ---------------- en partie : le chat en haut à gauche ouvre le profil ; toucher un joueur ouvre sa fiche ---------------- */
  const hookLogo = () => { const lg = document.querySelector("header .logo"); if (!lg) return setTimeout(hookLogo, 300); lg.style.cursor = "pointer"; lg.setAttribute("role", "button"); lg.setAttribute("aria-label", "Mon profil"); lg.onclick = () => { if (O() && O().profileUI) O().profileUI(inGame()); }; };
  hookLogo();
  document.addEventListener("click", (e) => {
    const seat = e.target.closest && e.target.closest("#table .seat"); if (!seat || seat.id === "s0b") return;
    const nm = (seat.querySelector(".nm") || {}).textContent; if (!nm) return;
    let human = null; try { const G = C().G(); for (let p = 1; p < (G.n || 4); p++) { const h = C().humanAt(p); if (h && h === nm.trim()) human = h; } } catch (er) {}
    if (human) cardUI(null, close, human);
  });

  /* ---------------- notation des joueurs en fin de partie (10 s) ---------------- */
  function rateUI() {
    let names = [];
    try { const G = C().G(); for (let p = 1; p < (G.n || 4); p++) { const h = C().humanAt(p); if (h && !names.includes(h)) names.push(h); } } catch (e) {}
    if (!names.length) return;
    const key = `${(C().net() || {}).code || "x"}-${Math.floor(Date.now() / 6e5)}`;
    const old = document.getElementById("ecrate"); if (old) old.remove();
    const el = document.createElement("div"); el.id = "ecrate";
    el.innerHTML = `<b>⭐ Note tes adversaires</b> <small style="opacity:.7">(10 secondes)</small>${names.map((n, i) => `<div class="r"><span>${esc(n)}</span><span class="st" data-n="${i}">${[1, 2, 3, 4, 5].map((k) => `<button data-k="${k}" aria-label="${k} étoile${k > 1 ? "s" : ""}">⭐</button>`).join("")}</span></div>`).join("")}<div class="tm"><b></b></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { const b = el.querySelector(".tm b"); if (b) b.style.width = "0%"; }));
    el.querySelectorAll(".st").forEach((st) => st.querySelectorAll("button").forEach((b) => b.onclick = async () => {
      if (st.dataset.done) return; st.dataset.done = 1; const k = +b.dataset.k;
      st.querySelectorAll("button").forEach((x) => x.classList.toggle("on", +x.dataset.k <= k));
      try { const id = await rpc("player_by_name", { p_name: names[+st.dataset.n] }); if (id) await rpc("rate_player", { p_target: id, p_stars: k, p_game: key }); } catch (e) {}
      if ([...el.querySelectorAll(".st")].every((s) => s.dataset.done)) setTimeout(() => el.remove(), 700);
    }));
    setTimeout(() => el.remove(), 10000);
  }
  window.EC_rateUI = rateUI;
  const wrapEnd = () => {
    if (!window.SC_END || window.SC_END._ec2 || !window.SC_END._ec) return setTimeout(wrapEnd, 500);
    const old = window.SC_END;
    window.SC_END = function () { const r = old.apply(this, arguments); try { catEnd(arguments[0]); } catch (e) {} try { const N = C().net(); if (N && N.role !== "solo" && !N.tour) setTimeout(rateUI, 2900); } catch (e) {} return r; };
    window.SC_END._ec = 1; window.SC_END._ec2 = 1;
  };
  setTimeout(wrapEnd, 2600);

  /* ---------------- profil : tranquillité (contact), note, VIP, suppression ---------------- */
  function profExtras() {
    const X = document.getElementById("xon"); if (!X || !X.classList.contains("on")) return;
    const ok = X.querySelector("#pf_ok"); if (!ok || X.querySelector("#ec_ph")) return;
    const P = C().P; const ph = Array.isArray(P.photos) ? P.photos : [];
    const vip = window.EC_isVIP();
    const sec = document.createElement("div"); sec.id = "ec_ph";
    sec.innerHTML = `<h3>🛡️ Tranquillité</h3><label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="ec_nost" ${P.noStrangers ? "checked" : ""} style="width:20px;height:20px"> Je ne souhaite pas être contacté par des joueurs qui ne sont pas mes amis</label><p class="note">🛡️ N'envoie jamais d'argent à un joueur, et ne donne jamais tes codes : EasyCards ne te le demandera jamais.</p>
      <h3>⭐ VIP</h3><p class="note">${vip ? "✅ Ton VIP est actif : logo doré, +50 % de récompenses, tous les décors…" : "Logo doré, +50 % de récompenses, 5 parties en ligne offertes par jour… pour 1,99 €/mois ou 19,99 €/an."}</p><button class="b ${vip ? "" : "m"}" id="ec_pvip">${vip ? "Mon VIP" : "Découvrir le VIP"}</button><p class="note" id="ec_stars"></p>`;
    ok.before(sec);
    if (vip) { const im = X.querySelector(".bx img[style*='border-radius:50%']"); if (im) im.classList.add("ecvip"); }
    sec.querySelector("#ec_pvip").onclick = () => vipUI();
    const ns = sec.querySelector("#ec_nost"); if (ns) ns.onchange = async () => { P.noStrangers = ns.checked; C().save(); try { await O().sync(false); await rpc("set_contact_pref", { p_friends_only: ns.checked }); toast(ns.checked ? "Seuls tes amis pourront t'écrire 🛡️" : "Les VIP pourront aussi t'écrire"); } catch (e) { toast("Réglage enregistré, il sera envoyé dès que tu seras en ligne"); } };
    const dl = document.createElement("div"); dl.innerHTML = `<button class="b s" id="ec_del" style="margin-top:14px;width:100%;opacity:.8">🗑️ Supprimer mon profil et mes données</button>`; ok.after(dl);
    dl.querySelector("#ec_del").onclick = delAccount;
    (async () => { try { const id = O().uid(); if (!id) return; const c = await rpc("player_card", { p_id: id }); const st = sec.querySelector("#ec_stars"); if (st && c && c.stars) st.textContent = `Ta note : ⭐ ${c.stars} / 5 (${c.stars_n} avis)`; } catch (e) {} })();
  }
  /* 14/12 : suppression du profil depuis l'appli (exigence Apple 5.1.1 v) : efface tout côté serveur puis sur le téléphone */
  function delAccount() {
    pop(`<h2>Supprimer mon profil ?</h2><p>Ton pseudo, ton niveau, tes ligues, tes amis, tes messages et ton classement seront effacés définitivement de nos serveurs et de ce téléphone.</p><p class="note">Un abonnement VIP se résilie à part, dans les réglages de ton store (Google Play ou App Store).</p>`,
      [["Annuler"], ["Tout supprimer", async () => {
        let ok = false; try { const r = await rpc("delete_my_account"); ok = r === "ok" || r === true; } catch (e) { ok = /non connecte/.test(String(e && e.message)); }
        if (!ok && O().uid()) { toast("Suppression impossible sans connexion, réessaie en ligne"); return; }
        try { Object.keys(localStorage).forEach((k) => { if (/^(atout|ec_)/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
        toast("Ton profil a été supprimé. À bientôt 👋"); setTimeout(() => location.reload(), 1200);
      }, "r"]]);
  }
  window.EC_delAccount = delAccount;
  const mo2 = new MutationObserver(() => profExtras());
  const startObs2 = () => { const X = document.getElementById("xon"); if (X) mo2.observe(X, { childList: true, attributes: true, attributeFilter: ["class"] }); else setTimeout(startObs2, 300); };
  startObs2();
})();
