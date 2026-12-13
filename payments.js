/* EasyCards - paiements (abonnement VIP) : Google Play Billing (appli Android TWA) et Apple StoreKit (appli iPhone).
   Expose window.EC_buyVIP() et window.EC_restorePurchases(). Quand le VIP change, appelle window.EC_setVIP(actif, expiration_ms).
   Sur le site web (navigateur), aucun achat possible : EC_buyVIP renvoie 'indisponible'. */
(function () {
  'use strict';
  var VIP = 'easycards_vip_monthly';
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
  function verifyAndroid(token) {
    return fetch(VERIFY, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_jQVO_BmHe-Nqx4opAOyHMg_106wFwI2' },
      body: JSON.stringify({ platform: 'android', productId: VIP, token: token }) })
      .then(function (r) { return r.ok ? r.json() : { active: false }; })
      .catch(function () { return { active: false, offline: true }; });
  }
  async function buyAndroid(s) {
    var d = await s.getDetails([VIP]);
    if (!d || !d.length) return 'indisponible';
    var req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: VIP } }],
      { total: { label: 'Total', amount: { currency: 'EUR', value: '0' } } });
    var resp;
    try { resp = await req.show(); } catch (e) { return 'annule'; }
    var v = await verifyAndroid(resp.details.purchaseToken);
    await resp.complete(v.active ? 'success' : 'fail');
    if (v.active) { setVIP(true, v.expiry); return 'ok'; }
    return 'erreur';
  }
  async function restoreAndroid(s) {
    var list = await s.listPurchases(), on = false, exp = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].itemId !== VIP) continue;
      var v = await verifyAndroid(list[i].purchaseToken);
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
        st.register([{ id: VIP, type: C.ProductType.PAID_SUBSCRIPTION, platform: C.Platform.APPLE_APPSTORE }]);
        st.when().approved(function (t) { t.finish(); })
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
    var p = st.get(VIP); setVIP(!!(p && p.owned), 0);
  }
  async function buyIOS(st) {
    var p = st.get(VIP); if (!p || !p.getOffer()) return 'indisponible';
    var err = await p.getOffer().order();
    if (err) return err.code === window.CdvPurchase.ErrorCode.PAYMENT_CANCELLED ? 'annule' : 'erreur';
    return 'ok';
  }

  /* ---------- API publique ---------- */
  window.EC_buyVIP = async function () {
    try {
      if (isIOS()) { var st = await iosStore(); return st ? await buyIOS(st) : 'indisponible'; }
      var s = await dgs(); return s ? await buyAndroid(s) : 'indisponible';
    } catch (e) { return 'erreur'; }
  };
  window.EC_restorePurchases = async function () {
    try {
      if (isIOS()) { var st = await iosStore(); if (!st) return 'indisponible'; await st.restorePurchases(); refreshIOS(st); return st.get(VIP) && st.get(VIP).owned ? 'ok' : 'aucun'; }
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
