/* EasyCards - paiements (abonnement VIP) : Google Play Billing (appli Android TWA) et Apple StoreKit (appli iPhone).
   Expose window.EC_buyVIP(plan) (plan 'year' = annuel), window.EC_buyParties(n) (n = 5, 10 ou 20 ; EC_buyParties10 = alias) et window.EC_restorePurchases().
   Un achat de parties verifie appelle window.EC_addParties(n) une seule fois par achat. Quand le VIP change, appelle window.EC_setVIP(actif, expiration_ms).
   Sur le site web (navigateur), aucun achat possible : EC_buyVIP renvoie 'indisponible'. */
(function () {
  'use strict';
  var VIP = 'easycards_vip_monthly', VIPY = 'easycards_vip_yearly'; /* 14/12 : VIP 1,99 €/mois ou 19,99 €/an */
  function isVipId(id) { return id === VIP || id === VIPY; }
  var PACKS = { 5: 'easycards_parties_5', 10: 'easycards_parties_10', 20: 'easycards_parties_20' }; /* achats consommables : n parties */
  function packN(pid) { for (var n in PACKS) if (PACKS[n] === pid) return +n; return 0; }
  var VERIFY = 'https://stocrptwvdqndbtknfae.supabase.co/functions/v1/verify-purchase';
  var PLAY = 'https://play.google.com/billing';
  function setVIP(on, exp) { try { if (window.EC_setVIP) window.EC_setVIP(!!on, exp || 0); } catch (e) {} }
  function isIOS() { try { return !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios'); } catch (e) { return false; } }

  /* ---------- Android : Digital Goods API + PaymentRequest ---------- */
  var dgsP = null;
  function dgs() {
    if (!dgsP) dgsP = ('getDigitalGoodsService' in window) ? window.getDigitalGoodsService(PLAY).catch(function () { return null; }) : Promise.resolve(null);
    return dgsP;
  }
  function addParties(n) { try { if (window.EC_addParties) window.EC_addParties(n); } catch (e) {} }
  /* Garde-fou anti double credit : identifiants d'achats deja credites */
  function credited(id) { try { return (JSON.parse(localStorage.getItem('ec_achats') || '[]')).indexOf(id) >= 0; } catch (e) { return false; } }
  function markCredited(id) { try { var a = JSON.parse(localStorage.getItem('ec_achats') || '[]'); a.push(id); localStorage.setItem('ec_achats', JSON.stringify(a.slice(-200))); } catch (e) {} }
  function verifyAndroid(token, pid) {
    return fetch(VERIFY, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_jQVO_BmHe-Nqx4opAOyHMg_106wFwI2' },
      body: JSON.stringify({ platform: 'android', productId: pid || VIP, token: token }) })
      .then(function (r) { return r.ok ? r.json() : { active: false }; })
      .catch(function () { return { active: false, offline: true }; });
  }
  async function buyAndroid(s, pid) {
    pid = pid || VIP;
    var d = await s.getDetails([pid]);
    if (!d || !d.length) return 'indisponible';
    var req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: pid } }],
      { total: { label: 'Total', amount: { currency: 'EUR', value: '0' } } });
    var resp;
    try { resp = await req.show(); } catch (e) { return 'annule'; }
    var v = await verifyAndroid(resp.details.purchaseToken, pid);
    await resp.complete(v.active ? 'success' : 'fail');
    if (v.active) { setVIP(true, v.expiry); return 'ok'; }
    return 'erreur';
  }
  /* Credite un achat « 10 parties » verifie, puis le consomme pour qu'il puisse etre rachete */
  async function creditParties(s, token, pid) {
    if (credited(token)) { try { await s.consume(token); } catch (e) {} return true; }
    var n = packN(pid); if (!n) return false;
    var v = await verifyAndroid(token, pid);
    if (!v.active) return false;
    markCredited(token); addParties(n); /* credite d'abord (memorise), puis consomme ; si la consommation echoue, elle sera refaite au prochain lancement sans recrediter */
    try { await s.consume(token); } catch (e) {}
    return true;
  }
  async function buyPartiesAndroid(s, pid) {
    var d = await s.getDetails([pid]);
    if (!d || !d.length) return 'indisponible';
    var req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: pid } }],
      { total: { label: 'Total', amount: { currency: 'EUR', value: '0' } } });
    var resp;
    try { resp = await req.show(); } catch (e) { return 'annule'; }
    var ok = await creditParties(s, resp.details.purchaseToken, pid);
    await resp.complete(ok ? 'success' : 'fail');
    return ok ? 'ok' : 'erreur';
  }
  async function restoreAndroid(s) {
    var list = await s.listPurchases(), on = false, exp = 0;
    for (var i = 0; i < list.length; i++) {
      if (packN(list[i].itemId)) { await creditParties(s, list[i].purchaseToken, list[i].itemId); continue; }
      if (!isVipId(list[i].itemId)) continue;
      var v = await verifyAndroid(list[i].purchaseToken, list[i].itemId);
      if (v.active || v.offline) { on = true; exp = Math.max(exp, v.expiry || 0); }
    }
    setVIP(on, exp);
    return on ? 'ok' : 'aucun';
  }

  /* ---------- iPhone : cordova-plugin-purchase (CdvPurchase) ---------- */
  var iosReady = null;
  function iosStore() {
    if (iosReady) return iosReady;
    iosReady = new Promise(function (res) {
      function go() {
        var C = window.CdvPurchase; if (!C) return res(null);
        var st = C.store;
        var reg = [{ id: VIP, type: C.ProductType.PAID_SUBSCRIPTION, platform: C.Platform.APPLE_APPSTORE }, { id: VIPY, type: C.ProductType.PAID_SUBSCRIPTION, platform: C.Platform.APPLE_APPSTORE }];
        for (var k in PACKS) reg.push({ id: PACKS[k], type: C.ProductType.CONSUMABLE, platform: C.Platform.APPLE_APPSTORE });
        st.register(reg);
        st.when().approved(function (t) {
            var n = 0; (t.products || []).forEach(function (p) { n = n || packN(p.id); });
            if (n && t.transactionId && !credited('ios:' + t.transactionId)) { markCredited('ios:' + t.transactionId); addParties(n); }
            t.finish();
          })
          .finished(function () { refreshIOS(st); })
          .receiptUpdated(function () { refreshIOS(st); });
        st.initialize([C.Platform.APPLE_APPSTORE]).then(function () { refreshIOS(st); res(st); }, function () { res(null); });
      }
      if (window.CdvPurchase) go(); else document.addEventListener('deviceready', go, false);
      setTimeout(function () { if (!window.CdvPurchase) res(null); }, 8000);
    });
    return iosReady;
  }
  function refreshIOS(st) {
    var p = st.get(VIP), y = st.get(VIPY); setVIP(!!((p && p.owned) || (y && y.owned)), 0);
  }
  async function buyIOS(st, pid) {
    var p = st.get(pid || VIP); if (!p || !p.getOffer()) return 'indisponible';
    var err = await p.getOffer().order();
    if (err) return err.code === window.CdvPurchase.ErrorCode.PAYMENT_CANCELLED ? 'annule' : 'erreur';
    return 'ok';
  }

  /* ---------- API publique ---------- */
  window.EC_buyVIP = async function (plan) {
    var pid = plan === 'year' ? VIPY : VIP;
    try {
      if (isIOS()) { var st = await iosStore(); return st ? await buyIOS(st, pid) : 'indisponible'; }
      var s = await dgs(); return s ? await buyAndroid(s, pid) : 'indisponible';
    } catch (e) { return 'erreur'; }
  };
  window.EC_buyParties = async function (n) {
    var pid = PACKS[n]; if (!pid) return 'erreur';
    try {
      if (isIOS()) { var st = await iosStore(); return st ? await buyIOS(st, pid) : 'indisponible'; }
      var s = await dgs(); return s ? await buyPartiesAndroid(s, pid) : 'indisponible';
    } catch (e) { return 'erreur'; }
  };
  window.EC_buyParties10 = function () { return window.EC_buyParties(10); };
  window.EC_restorePurchases = async function () {
    try {
      if (isIOS()) { var st = await iosStore(); if (!st) return 'indisponible'; await st.restorePurchases(); refreshIOS(st); return (st.get(VIP) && st.get(VIP).owned) || (st.get(VIPY) && st.get(VIPY).owned) ? 'ok' : 'aucun'; }
      var s = await dgs(); return s ? await restoreAndroid(s) : 'indisponible';
    } catch (e) { return 'erreur'; }
  };
  window.EC_paymentsAvailable = async function () {
    if (isIOS()) return !!(await iosStore());
    return !!(await dgs());
  };
  /* Au lancement : verifie l'abonnement en cours (renouvellement, resiliation) */
  setTimeout(function () { window.EC_paymentsAvailable().then(function (ok) { if (ok) window.EC_restorePurchases(); }); }, 3000);
})();
