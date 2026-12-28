/* ===== CERVEAU DU CHAT (21/12/2026) =====
   Le Chat ne regarde JAMAIS les cartes des autres. Avant chaque decision il imagine des centaines de repartitions
   compatibles avec ce que tout le monde a vu (cartes tombees, couleurs coupees, annonces), joue la fin de chaque donne
   et garde le coup qui rapporte le plus. Il reflechit par petites tranches pour que l'ecran reste fluide.
   Cartes = entiers et mains = masques de bits : c'est ce qui permet beaucoup plus d'essais que l'ancienne version. */
(function (root) {
  "use strict";
  const CAT = { ms: 750, maxN: 1500, slice: 14, fail: 0, ok: 0, hab: { belote: 50, contree: 18 } }; /* hab : habitudes du joueur humain (siege 0) quand il prend, apprises partie apres partie */ /* ok, fail : compteurs pour les tests */
  const rnd = Math.random, now = () => Date.now();
  const pop = (x) => { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return (x + (x >>> 4) & 0x0f0f0f0f) * 0x01010101 >>> 24; };
  const low1 = (x) => 31 - Math.clz32(x & -x);
  const bits = (m) => { const o = []; while (m) { const c = low1(m); o.push(c); m &= m - 1; } return o; };
  /* rend la main au navigateur sans le delai minimal de setTimeout */
  let mc = null, waiters = [];
  const breathe = () => new Promise((r) => {
    if (typeof MessageChannel === "undefined") { setTimeout(r, 0); return; }
    if (!mc) { mc = new MessageChannel(); mc.port1.onmessage = () => { const w = waiters; waiters = []; w.forEach((f) => f()); }; }
    waiters.push(r); mc.port2.postMessage(0);
  });
  /* compare n coups sur les MEMES mondes imagines, abandonne vite les coups nettement moins bons */
  async function bandit(n, world, reward, o) {
    o = o || {};
    if (n === 1 && !o.all) return { best: 0, R: [[0]], mean: () => 0, k: 0 };
    const ms = o.ms || CAT.ms, maxN = o.maxN || CAT.maxN, R = [], t0 = now();
    let alive = [], last = t0, k = 0;
    for (let i = 0; i < n; i++) { R.push([]); alive.push(i); }
    const mean = (i) => { let s = 0; for (const x of R[i]) s += x; return s / R[i].length; };
    const best = () => { let b = alive[0], bv = -Infinity; for (const i of alive) { const v = mean(i); if (v > bv) { bv = v; b = i; } } return b; };
    while (k < maxN && alive.length > (o.all ? 0 : 1)) {
      const W = world();
      if (W) for (const i of alive) R[i].push(reward(i, W)); else if (!k) return null;
      k++;
      const t = now();
      if (t - t0 > ms && (k >= 8 || t - t0 > 2 * ms)) break;
      if (t - last > CAT.slice) { await breathe(); last = now(); }
      if (!o.all && k >= 24 && k % 12 === 0) {
        const b = best(), rb = R[b];
        alive = alive.filter((i) => {
          if (i === b) return true;
          const r = R[i], m = r.length; let s = 0, q = 0;
          for (let j = 0; j < m; j++) { const d = rb[j] - r[j]; s += d; q += d * d; }
          const mu = s / m, se = Math.sqrt(Math.max(1e-9, q / m - mu * mu) / m);
          return mu < 3 * se || mu < 1e-9;
        });
      }
    }
    if (!R[0].length) return null;
    return { best: best(), R, mean, k };
  }

  /* ---------- PRESIDENT ---------- */
  const PR = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"], PI = {};
  PR.forEach((r, i) => PI[r] = i);
  const TWO = 12, PV = [10, 5, 2, 0];
  /* sortie forcee : a la main, tout sauf un groupe garde la main (2, jokers, carres) => personne ne peut l'arreter */
  function presForced(c, o, j) {
    let free = 0, g = 0;
    const need = [0, 0, 0, 0];
    for (let r = 0; r < TWO; r++) { const k = c[o + r]; if (k && k < 4) { g++; need[4 - k]++; } }
    if (g <= 1) return true;
    for (let q = 1; q <= 3; q++) while (need[q] && j >= q) { need[q]--; j -= q; free++; }
    return g - free <= 1;
  }
  function presForcedMove(c, o, j) {
    let one = -1, g = 0;
    for (let r = 0; r < TWO; r++) if (c[o + r] === 4) return { r, n: 4, j: 0 };
    for (let r = 0; r < TWO; r++) if (c[o + r]) { g++; one = r; }
    if (g > 1) { let b = -1; for (let r = 0; r < TWO; r++) if (c[o + r] && 4 - c[o + r] <= j && (b < 0 || c[o + r] > c[o + b])) b = r; return { r: b, n: 4, j: 4 - c[o + b] }; }
    const t = c[o + TWO];
    if (g === 0) { const n = Math.min(4, t + j); return { r: TWO, n, j: n - Math.min(t, n) }; }
    if (c[o + one] + j <= 4 && !t) return { r: one, n: c[o + one] + j, j };
    const n = Math.min(4, t + j);
    return { r: TWO, n, j: n - Math.min(t, n) };
  }
  /* politique des parties imaginees : [rang, nombre, jokers] ou null */
  const mvR = { r: 0, n: 0, j: 0 };
  function presPolicy(c, o, j, tot, r0, n, sq, danger) {
    if (r0 < 0) {
      if (presForced(c, o, j)) return presForcedMove(c, o, j);
      let r = 0; while (r < TWO && !c[o + r]) r++;
      mvR.r = r; mvR.n = c[o + r]; mvR.j = 0; return mvR;
    }
    const short = tot <= 5;
    if (sq) {
      const h = c[o + r0];
      if (h >= n || short && h + j >= n && (h || r0 === TWO)) { mvR.r = r0; mvR.n = n; mvR.j = Math.max(0, n - h); return mvR; }
      return null;
    }
    if (tot === n || short) for (let r = r0; r <= TWO; r++) { const h = c[o + r]; if (h + j >= n && (h || r === TWO) && tot === n && h + j === tot) { mvR.r = r; mvR.n = n; mvR.j = n - h; return mvR; } }
    if (c[o + r0] >= n) { mvR.r = r0; mvR.n = n; mvR.j = 0; return mvR; }
    let ex = -1, hi = -1;
    for (let r = r0 + 1; r < TWO; r++) { const h = c[o + r]; if (h === n && ex < 0) ex = r; if (h > n && hi < 0) hi = r; }
    if (ex >= 0 && (hi < 0 || ex <= hi + 5 || !short)) { mvR.r = ex; mvR.n = n; mvR.j = 0; return mvR; }
    if (hi >= 0) { mvR.r = hi; mvR.n = n; mvR.j = 0; return mvR; }
    const t = c[o + TWO];
    if (t >= n && (tot <= 6 || danger || n > 1)) { mvR.r = TWO; mvR.n = n; mvR.j = 0; return mvR; }
    if (j && (short || danger)) {
      for (let r = r0; r < TWO; r++) { const h = c[o + r]; if (h && h < n && h + j >= n) { mvR.r = r; mvR.n = n; mvR.j = n - h; return mvR; } }
      if (t + j >= n) { mvR.r = TWO; mvR.n = n; mvR.j = n - Math.min(t, n); return mvR; }
    }
    return null;
  }
  const PC = new Int8Array(52), PJ = new Int8Array(4), PN = new Int8Array(4), POUT = new Int8Array(4);
  /* joue la manche a partir de st, premier coup impose pour me ; rend les points de me */
  function presRoll(st, me, first) {
    let nOut = st.nOut, cur = st.cur, last = st.last, passes = st.passes, run = st.run, sq = st.sq, r0 = st.r, n0 = st.n, use = first !== undefined, left = 4 - nOut;
    for (let guard = 0; guard < 600 && left > 1; guard++) {
      if (POUT[cur]) { cur = cur + 1 & 3; continue; }
      const o = cur * 13; let mv;
      if (use && cur === me) { mv = first; use = false; }
      else { let dg = false; for (let q = 0; q < 4; q++) if (q !== cur && !POUT[q] && PN[q] <= 2) dg = true; mv = presPolicy(PC, o, PJ[cur], PN[cur], r0, n0, sq, dg); }
      if (mv) {
        const eq = r0 === mv.r; PC[o + mv.r] -= mv.n - mv.j; PJ[cur] -= mv.j; PN[cur] -= mv.n;
        run = eq ? run + mv.n : mv.n; r0 = mv.r; n0 = mv.n; last = cur; passes = 0; sq = eq;
        if (PN[cur] <= 0) { POUT[cur] = 1; left--; nOut++; if (cur === me) return PV[nOut - 1]; if (left <= 1) break; }
        if (mv.r === TWO || run >= 4) { while (POUT[cur]) cur = cur + 1 & 3; r0 = -1; run = 0; passes = 0; sq = false; last = -1; continue; }
      } else { passes++; sq = false; }
      if (r0 >= 0 && passes >= left - (POUT[last] ? 0 : 1)) { cur = last; while (POUT[cur]) cur = cur + 1 & 3; r0 = -1; run = 0; passes = 0; sq = false; last = -1; continue; }
      cur = cur + 1 & 3;
    }
    return PV[nOut] === undefined ? 0 : PV[Math.min(3, nOut)];
  }
  /* noP = tours ou un joueur a passe : il n'avait sans doute pas de quoi repondre, on ecarte les mondes qui disent le contraire */
  function presWorld(hand, sizes, me, played, noP) {
    const one = presWorld1(hand, sizes, me, played), P = (noP || []).filter((x) => x.p !== me);
    if (!P.length) return one;
    return () => {
      let bw = null, bv = 1e9;
      for (let t = 0; t < 8 && bv > 0; t++) {
        const W = one(); let v = 0;
        for (const x of P) { const o = x.p * 13; if (x.sq) { if (W.C[o + x.r] >= x.n) v += 2; continue; } for (let r = x.r; r < TWO - 1; r++) if (W.C[o + r] >= x.n) { v += W.C[o + r] === x.n ? 2 : 1; break; } }
        if (v < bv) { bv = v; bw = W; }
      }
      return bw;
    };
  }
  function presWorld1(hand, sizes, me, played) {
    const cnt = new Int8Array(13).fill(4); let jk = 2;
    for (const c of hand.concat(played)) c.s === "W" ? jk-- : cnt[PI[c.r]]--;
    const pool = []; for (let r = 0; r < 13; r++) for (let k = 0; k < cnt[r]; k++) pool.push(r); for (let k = 0; k < jk; k++) pool.push(13);
    const mc2 = new Int8Array(13); let mj = 0; for (const c of hand) c.s === "W" ? mj++ : mc2[PI[c.r]]++;
    return () => {
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
      const C = new Int8Array(52), J = new Int8Array(4); let k = 0;
      for (let q = 0; q < 4; q++) { if (q === me) { C.set(mc2, q * 13); J[q] = mj; continue; } for (let i = 0; i < sizes[q]; i++) { const x = pool[k++]; x === 13 ? J[q]++ : C[q * 13 + x]++; } }
      return { C, J };
    };
  }
  const presLoad = (W, sizes, out) => { PC.set(W.C); PJ.set(W.J); for (let q = 0; q < 4; q++) { PN[q] = sizes[q]; POUT[q] = out.includes(q) ? 1 : 0; } };
  function presMk(hand, m) {
    if (!m) return null;
    const nat = hand.filter((c) => c.s !== "W" && PI[c.r] === m.r).slice(0, m.n - m.j);
    return { cards: nat.concat(hand.filter((c) => c.s === "W").slice(0, m.j)), rank: PR[m.r] };
  }
  async function president(hands, me, st, played, o) {
    const hand = hands[me], sizes = hands.map((h) => h.length), c = new Int8Array(13); let j = 0;
    for (const x of hand) x.s === "W" ? j++ : c[PI[x.r]]++;
    const tot = hand.length, r0 = st.top ? PI[st.top.rank] : -1, n0 = st.top ? st.top.n : 0, C = [];
    if (r0 < 0) {
      if (presForced(c, 0, j)) return presMk(hand, presForcedMove(c, 0, j));
      /* jamais d'entame par un 2 ou un joker seul tant qu'il reste d'autres cartes : garder la main ne rapporte rien quand on l'a deja */
      for (let r = 0; r < TWO; r++) for (let k = 1; k <= Math.min(4, c[r] + j); k++) if (c[r] && (k <= c[r] || c[r] + j >= k)) { const jj = Math.max(0, k - c[r]); if (jj === 0 && k < c[r] && r < 7 && c[r] - k > 1) continue; C.push({ r, n: k, j: jj }); }
    } else {
      for (let r = st.sq ? r0 : r0; r <= (st.sq ? r0 : TWO); r++) {
        const h = Math.min(c[r], n0); if (h + j < n0 || !c[r] && r !== TWO) continue;
        const m = { r, n: n0, j: n0 - h };
        if (tot === n0) return presMk(hand, m);
        const run = r === r0 ? st.run + n0 : n0;
        if (r === TWO || run >= 4) { c[r] -= n0 - m.j; const f = presForced(c, 0, j - m.j); c[r] += n0 - m.j; if (f) return presMk(hand, m); }
        C.push(m);
      }
      C.push(null);
    }
    if (C.length === 1) return presMk(hand, C[0]);
    const S = { nOut: st.order.length, cur: st.cur, last: st.last == null ? -1 : st.last, passes: st.passes, run: st.run, sq: !!st.sq, r: r0, n: n0 };
    const res = await bandit(C.length, presWorld(hand, sizes, me, played, st.noP), (i, W) => { presLoad(W, sizes, st.order); return presRoll(S, me, C[i]); }, o);
    return presMk(hand, C[res.best]);
  }
  /* echange : quelles cartes faibles donner (sans casser ses paires et brelans) */
  async function presGive(hands, me, to, n, leader, o) {
    const hand = hands[me], by = {}; for (const c of hand) if (c.s !== "W" && c.r !== "2") (by[PI[c.r]] = by[PI[c.r]] || []).push(c);
    const rs = Object.keys(by).map(Number).sort((a, b) => a - b).slice(0, 7), C = [];
    if (n === 1) for (const r of rs) C.push([by[r][0]]);
    else for (let a = 0; a < rs.length; a++) for (let b = a; b < rs.length; b++) { if (a === b) { if (by[rs[a]].length >= 2) C.push(by[rs[a]].slice(0, 2)); } else C.push([by[rs[a]][0], by[rs[b]][0]]); }
    if (!C.length) return null;
    const sizes = hands.map((h, q) => h.length - (q === me ? n : 0) + (q === to ? n : 0)), sz0 = hands.map((h) => h.length);
    const res = await bandit(C.length, presWorld(hand, sz0, me, []), (i, W) => {
      presLoad(W, sizes, []);
      for (const c of C[i]) { PC[me * 13 + PI[c.r]]--; PC[to * 13 + PI[c.r]]++; }
      return presRoll({ nOut: 0, cur: leader, last: -1, passes: 0, run: 0, sq: false, r: -1, n: 0 }, me);
    }, o);
    return C[res.best];
  }

  /* ---------- MOTEUR DE PLIS (32 cartes) : belote, contree, manille, whist, barbu ---------- */
  const SU = "SHDC", R32 = ["7", "8", "9", "10", "J", "Q", "K", "A"], RX = {}; R32.forEach((r, i) => RX[r] = i);
  const id = (c) => SU.indexOf(c.s) * 8 + RX[c.r];
  const mask = (h) => { let m = 0; for (const c of h) m |= 1 << id(c); return m; };
  const sm = (s) => 255 << s * 8;
  const ON = [0, 1, 2, 6, 3, 4, 5, 7], OT = [0, 1, 6, 4, 7, 2, 3, 5], OM = [0, 1, 2, 7, 3, 4, 5, 6], OW = [0, 1, 2, 3, 4, 5, 6, 7];
  const PNO = [0, 0, 0, 10, 2, 3, 4, 11], PTR = [0, 0, 14, 10, 20, 3, 4, 11], PTA = [0, 0, 9, 5, 14, 1, 3, 6], PSA = [0, 0, 0, 10, 2, 3, 4, 19], PMA = [0, 0, 0, 5, 1, 2, 3, 4];
  const ORD = new Int8Array(32), PT = new Int8Array(32), HI = new Int32Array(32);
  let TM = 0, TS = -1, GAME = 0, NPL = 4; /* GAME : 0 belote/contree, 1 manille, 2 whist, 3 barbu */
  function setup(game, t, n) {
    cur = null; GAME = game; NPL = n || 4; TS = SU.indexOf(t); if (t == null || t === "TA" || t === "SA") TS = -1; TM = TS < 0 ? 0 : sm(TS);
    for (let c = 0; c < 32; c++) {
      const s = c >> 3, r = c & 7, tr = s === TS;
      ORD[c] = game === 0 ? (tr || t === "TA" ? OT[r] : ON[r]) : game === 1 ? OM[r] : OW[r];
      PT[c] = game === 0 ? (t === "TA" ? PTA[r] : t === "SA" ? PSA[r] : tr ? PTR[r] : PNO[r]) : game === 1 ? PMA[r] : 0;
    }
    for (let c = 0; c < 32; c++) { let m = 0; for (let k = c & ~7, i = 0; i < 8; i++) if (ORD[k + i] > ORD[c]) m |= 1 << k + i; HI[c] = m; }
    UPL = t === "TA";
  }
  let UPL = false;
  const beats = (c, w) => (c >> 3) === (w >> 3) ? ORD[c] > ORD[w] : (c >> 3) === TS;
  const upOf = (m, w) => m & HI[w];
  /* cartes permises : k cartes deja posees, couleur demandee ls, carte maitresse wc posee par wp */
  function legalM(h, k, ls, wc, wp, p) {
    if (!k) return h;
    const f = h & sm(ls);
    if (GAME === 3) return f || h;
    if (GAME === 0) {
      if (f) { if (ls === TS || UPL) { const u = upOf(f, wc); return u || f; } return f; }
      if ((wp ^ p) === 2 || UPL) return h;
      const t = h & TM; if (!t) return h;
      if ((wc >> 3) === TS) { const u = upOf(t, wc); return u || t; } return t;
    }
    if (GAME === 1) {
      const mate = (wp ^ p) === 2;
      if (f) { if (mate || (wc >> 3) === TS && ls !== TS) return f; const u = upOf(f, wc); return u || f; }
      if (mate) return h;
      const t = h & TM; if (!t) return h;
      if ((wc >> 3) !== TS) return t;
      const u = upOf(t, wc); if (u) return u;
      return h & ~TM || t;
    }
    if (f) { if (ls !== TS) return f; const u = upOf(f, wc); return u || f; }
    const t = h & TM; if (!t) return h;
    if ((wc >> 3) === TS) { const u = upOf(t, wc); return u || t; } return t;
  }
  const H = new Int32Array(5);
  /* fin de donne exacte (toutes cartes connues du monde imagine) : points futurs de l'equipe 0 */
  function solve(p, k, ls, wc, wp, tp, left, a, b) {
    if (k === 4) {
      const g = wp & 1 ? 0 : tp + (left ? 0 : GAME === 0 ? 10 : 0);
      if (!left) return g;
      return g + solve(wp, 0, 0, 0, 0, 0, left, a - g, b - g);
    }
    let L = legalM(H[p], k, ls, wc, wp, p); const max = !(p & 1), q = p + 1 & 3;
    let best = max ? -1 : 999;
    if (L & L - 1) { const live = H[0] | H[1] | H[2] | H[3]; for (let m = L; m; m &= m - 1) { const x = low1(m), hi = HI[x] & live; if (!hi) continue; let y = -1, yo = 99; for (let z = hi; z; z &= z - 1) { const u = low1(z); if (ORD[u] < yo) { yo = ORD[u]; y = u; } } if (L >>> y & 1 && PT[x] === PT[y] && !(k && (wc >> 3) === (x >> 3) && ORD[wc] > ORD[x] && ORD[wc] < ORD[y])) L &= ~(1 << x); } }
    while (L) {
      let c, bs = -999;
      if (L & L - 1) { for (let m = L; m; m &= m - 1) { const x = low1(m); const win = !k || beats(x, wc); const s = win ? 20 + ORD[x] - (k === 3 ? ORD[x] * 2 : 0) + (k && (wp ^ p) !== 2 ? tp : -5) : ((wp ^ p) === 2 ? PT[x] : -PT[x]); if (s > bs) { bs = s; c = x; } } } else c = low1(L);
      L &= ~(1 << c); H[p] &= ~(1 << c);
      const w = !k || beats(c, wc);
      const v = solve(q, k + 1, k ? ls : c >> 3, w ? c : wc, w ? p : wp, tp + PT[c], left - 1, a, b);
      H[p] |= 1 << c;
      if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
      if (a >= b) break;
    }
    return best;
  }
  const minPt = (m) => { let b = -1, bv = 1e9; for (; m; m &= m - 1) { const c = low1(m), v = PT[c] * 16 + ORD[c] + ((c >> 3) === TS ? 60 : 0); if (v < bv) { bv = v; b = c; } } return b; };
  const maxPt = (m) => { let b = -1, bv = -1; for (; m; m &= m - 1) { const c = low1(m), v = PT[c] * 16 + ORD[c]; if (v > bv) { bv = v; b = c; } } return b; };
  const minOr = (m) => { let b = -1, bv = 1e9; for (; m; m &= m - 1) { const c = low1(m), v = ORD[c] + ((c >> 3) === TS ? 10 : 0); if (v < bv) { bv = v; b = c; } } return b; };
  const maxOr = (m) => { let b = -1, bv = -1; for (; m; m &= m - 1) { const c = low1(m), v = ORD[c]; if (v > bv) { bv = v; b = c; } } return b; };
  let OUT = 0; /* cartes pas encore tombees */
  const mastersOf = (m, h) => { let o = 0; for (let x = m; x; x &= x - 1) { const c = low1(x); if (!(HI[c] & OUT & ~h)) o |= 1 << c; } return o; };
  /* joueur « expert » des debuts de donne imagines */
  function polTeam(p, k, ls, wc, wp, tp, tk) {
    const h = H[p], L = legalM(h, k, ls, wc, wp, p); if (!(L & L - 1)) return low1(L);
    if (!k) {
      const outT = OUT & TM & ~h, myT = L & TM;
      if (GAME === 0 && (p & 1) === tk && outT && myT) { const m = mastersOf(myT, h); if (m) return maxOr(m); if (pop(myT) >= 3 && pop(outT) > 2) return minPt(myT); }
      const N = L & ~TM, M = mastersOf(N, h); if (M) return maxPt(M);
      return N ? minPt(N) : minPt(L);
    }
    const mate = (wp ^ p) === 2, last = k === 3;
    if (mate && (last || !(HI[wc] & OUT & ~h) && ((wc >> 3) === TS || !(OUT & TM & ~h)) || (wc >> 3) === TS && ls !== TS)) { const g = L & ~TM; return g ? maxPt(g) : minOr(L); }
    let W = 0; for (let m = L; m; m &= m - 1) { const c = low1(m); if (beats(c, wc)) W |= 1 << c; }
    if (W) {
      if (last) { const n = W & ~TM; return n ? maxPt(n) : minOr(W); }
      const M = mastersOf(W & ~TM, h); if (M) return maxPt(M);
      if (W & TM && ls !== TS && !mate) return minOr(W & TM);
      const M2 = mastersOf(W, h); if (M2 && (tp >= 5 || ls === TS)) return minOr(M2);
      if (tp >= 10 && !mate) return minOr(W);
    }
    return minPt(L);
  }
  let DDN = 12; const setDD = (n) => DDN = n; /* a partir de 3 plis restants : resolution exacte */
  function rollTeam(p, k, ls, wc, wp, tp, first, tk) {
    /* points futurs de l'equipe 0 */
    let sum = 0, left = 0; for (let q = 0; q < 4; q++) left += pop(H[q]);
    let c = first;
    for (;;) {
      if (c < 0) {
        if (left <= DDN) return sum + solve(p, k, ls, wc, wp, tp, left, -1, 999);
        c = polTeam(p, k, ls, wc, wp, tp, tk);
      }
      H[p] &= ~(1 << c); OUT &= ~(1 << c); left--; tp += PT[c];
      if (!k || beats(c, wc)) { wc = c; wp = p; } if (!k) ls = c >> 3;
      c = -1; k++; p = p + 1 & 3;
      if (k === 4) { if (!(wp & 1)) sum += tp + (left ? 0 : GAME === 0 ? 10 : 0); if (!left) return sum; p = wp; k = 0; tp = 0; }
    }
  }
  /* repartition au hasard des cartes cachees, compatible avec les couleurs coupees */
  function dealer(pool, sizes, okM, me) {
    /* okM[p] = cartes que p peut encore avoir ; sizes[p] = cartes a recevoir */
    const n = sizes.length, cap = new Int8Array(n), out = new Int32Array(5), P = bits(pool), key = new Float64Array(32);
    return () => {
      for (let t = 0; t < 40; t++) {
        out.fill(0); for (let q = 0; q < n; q++) cap[q] = q === me ? 0 : sizes[q];
        for (const c of P) { let k = 0; for (let q = 0; q < n; q++) if (sizes[q] && q !== me && okM[q] >>> c & 1) k++; key[c] = k + rnd(); }
        P.sort((a, b) => key[a] - key[b]); let bad = false;
        for (const c of P) {
          let tot = 0; for (let q = 0; q < n; q++) if (cap[q] && (t >= 30 || okM[q] >>> c & 1)) tot += cap[q];
          if (!tot) { let any = 0; for (let q = 0; q < n; q++) any += cap[q]; continue; }
          let r = rnd() * tot; for (let q = 0; q < n; q++) if (cap[q] && (t >= 30 || okM[q] >>> c & 1)) { r -= cap[q]; if (r < 0) { out[q] |= 1 << c; cap[q]--; break; } }
        }
        for (let q = 0; q < n; q++) if (cap[q]) bad = true;
        if (!bad) return Int32Array.from(out);
      }
      return null;
    };
  }
  const voidMask = (v) => { let m = -1; if (v) for (const s of v) { const i = SU.indexOf(s); if (i >= 0) m &= ~sm(i); } return m; };
  const evalT = (h, t) => { const s = sm(t); let v = 0, n = 0; for (let m = h; m; m &= m - 1) { const c = low1(m), r = c & 7; if (c >> 3 === t) { n++; v += PTR[r] + 6; } else if (r === 7) v += 11; else if (r === 3 && h >>> (c | 7) & 1) v += 8; } if (h & 1 << t * 8 + 4 && h & 1 << t * 8 + 2) v += 10; if (n >= 4) v += 8; return v; };
  /* resultat de la donne pour l'equipe du Chat : le vrai bareme de l'appli */
  function utilTeam(o, p0, w0, w1, bel) {
    if (o.game === "manille") { const cap = !w1 || !w0 ? 2 : 1, a = Math.max(0, p0 - 30) * cap, b = Math.max(0, 60 - p0 - 30) * cap; return a - b + p0 * 0.05; }
    const tot = o.t === "TA" || o.t === "SA" ? 162 : 162, tk = o.taker & 1, p = [p0, Math.max(0, tot - p0)], B = [0, 0]; if (bel >= 0) B[bel] = 20;
    const cap = !w1 ? 0 : !w0 ? 1 : -1; let r;
    if (o.game === "belote") {
      const q = p.slice(); if (cap >= 0) { q[cap] = 252; q[1 - cap] = 0; }
      const x = q[tk] + B[tk], y = q[1 - tk] + B[1 - tk];
      if (x >= y) r = x - y; else r = B[tk] - (cap === 1 - tk ? 252 : 162) - B[1 - tk];
    } else {
      const c = o.contract, co = c.coinche ? c.coinche === 2 ? 4 : 2 : 0, made = c.capot ? cap === tk : p[tk] + B[tk] >= c.v && p[tk] >= 82, val = c.capot ? 250 : c.v;
      r = made ? (co ? Math.max(160, val) * co : val) + B[tk] - B[1 - tk] : B[tk] - Math.max(160, val) * (co || 1) - B[1 - tk]; /* 27/12 : seuls les points annonces comptent ; 28/12 : contre 320, surcontre 640 */
    }
    return (tk ? -r : r) + p0 * 0.05;
  }
  /* ---------- CONVENTIONS DE JEU (27/12/2026, Antoine), communes au Chat et a l'Expert, belote et contree ----------
     Atout quand on a pris, jamais quand ce sont les adversaires ; on ne laisse pas trainer un gros atout sous le maitre du partenaire ;
     appels a l'As ; pas de passe quand le capot est en jeu. conv renvoie les cartes a garder parmi les cartes permises. */
  function callSuits(o, mate, unseen) {
    /* petite carte defaussee par le partenaire sur un pli que notre camp tenait = il a l'As de cette couleur ; rend toutes les couleurs appelees.
       Le joueur (siege 0) appelle aussi avec un valet ; les ordis seulement avec 7, 8 ou 9. */
    const out = [];
    for (let i = 0; i + 3 < o.hist.length; i += 4) {
      let wc = -1, wp = -1, ls = -1;
      for (let j = 0; j < 4; j++) {
        const x = o.hist[i + j], c = id(x.c), s = c >> 3;
        if (x.p === mate && j && s !== ls && s !== TS && ((c & 7) < 3 || mate === 0 && (c & 7) === 4) && ((wp ^ mate) & 1) === 0 && unseen >>> (c | 7) & 1 && !out.includes(s)) out.push(s);
        if (!j) ls = s; if (!j || beats(c, wc)) { wc = c; wp = x.p; }
      }
    }
    return out;
  }
  function convMask(o, L) {
    if (!(L & L - 1)) return L;
    const me = o.me, mate = me ^ 2, op = [me + 1 & 3, me + 3 & 3], mine = mask(o.hand), k = o.trick.length, vd = (p, s) => !!(o.voids && s >= 0 && o.voids[p] && o.voids[p].has(SU[s]));
    let gone = 0; for (const x of o.hist) gone |= 1 << id(x.c); for (const x of o.trick) gone |= 1 << id(x.c);
    const un = ~(mine | gone), outT = un & TM, oppT = !!outT && !(vd(op[0], TS) && vd(op[1], TS)), n = o.hist.length >> 2, tw = o.tw || [1, 1];
    const cut = (p, s) => !!outT && vd(p, s) && !vd(p, TS), sure1 = (m) => { let r = 0; for (let x = m; x; x &= x - 1) { const c = low1(x); if (!(HI[c] & un)) r |= 1 << c; } return r; };
    if (!k) {
      if (o.t === "TA") return L;
      const our = (o.taker & 1) === (me & 1), T = L & TM, N = L & ~TM;
      const cutS = (s) => cut(op[0], s) || cut(op[1], s), sure = () => { let r = sure1(N); for (let s = 0; s < 4; s++) if (cutS(s)) r &= ~sm(s); return r; };
      let called = 0; for (const s of callSuits(o, mate, un)) if (!cutS(s)) called |= N & sm(s); /* couleurs appelees ou il nous reste une carte */
      if (TS < 0) return called ? called | sure() : L;
      if (our) {
        let led = false, mateLed = false, mateT = 0; for (let i = 0; i < o.hist.length; i++) { const x = o.hist[i]; if (x.c.s !== SU[TS]) continue; if (x.p === mate) mateT++; if (i % 4 === 0 && ((x.p ^ me) & 1) === 0) { led = true; if (x.p === mate) mateLed = true; } }
        /* 28/12 (Antoine) : plus d'atout chez les adversaires (vu, ou tres probable : le partenaire a pris, a deja fait tomber un tour et doit avoir au moins 4 atouts) => on ne tire plus atout */
        const alone = !oppT || o.taker === mate && mateLed && pop(outT) <= 4 - mateT;
        if (!led && T && oppT) { /* on a pris : toujours commencer par l'atout ; le valet s'il est la, jamais le 9 tant que le valet est dehors */
          const M = sure1(T); if (M) return M;
          const nine = 1 << TS * 8 + 2; return T & ~nine || T;
        }
        if (called) return called | sure() | (alone ? 0 : sure1(T)); /* appel du partenaire : on lui joue sa couleur (ou d'abord une carte maitresse) */
        return alone && N ? N : L;
      }
      if (!N) return L; /* les adversaires ont pris : jamais atout */
      if (called) return called | sure();
      let G = 0;
      for (let s = 0; s < 4; s++) { const x = N & sm(s); if (!x) continue; if (cut(mate, s)) G |= x; if (cut(op[0], s) || cut(op[1], s)) continue; G |= sure1(x); if (T && pop(x) === 1 && !(HI[low1(x)] & 0) && (low1(x) & 7) !== 3) G |= x; }
      return G || N;
    }
    let wc = 0, wp = 0, ls = 0; o.trick.forEach((x, i) => { const c = id(x.c); if (!i) ls = c >> 3; if (!i || beats(c, wc)) { wc = c; wp = x.p; } });
    const nextOp = k < 3 ? op[0] : -1, held = !(HI[wc] & un), safe = k === 3 || held && ((wc >> 3) === TS || nextOp < 0 || !cut(nextOp, ls));
    if (wp === mate && safe) {
      if (TS >= 0 && !(L & ~TM) && ls === TS) { /* le partenaire est maitre a l'atout : on donne le plus gros atout qui ne serait pas maitre ensuite (As plutot que 8) */
        const F = L & ~sure1(L); return 1 << (F ? maxPt(F) : minPt(L));
      }
      if (!(L & sm(ls))) {
        const N = L & ~TM; if (!N) return L;
        let a10 = 0, low = 0; for (let s = 0; s < 4; s++) { if (s === TS) continue; const x = N & sm(s), a = 1 << s * 8 + 7, t = 1 << s * 8 + 3; if (!(x & a)) continue; if (x & t) a10 |= a; else if (x & 7 << s * 8 && !o.hist.some((y) => y.p === me && (id(y.c) >> 3) === s)) low |= x & 7 << s * 8; }
        if (a10) return a10; /* As-dix : on peut envoyer l'As, le dix devient maitre */
        if (low) { let b = 0, bn = -1; for (let s = 0; s < 4; s++) { const x = low & sm(s); if (x && pop(N & sm(s)) > bn) { bn = pop(N & sm(s)); b = x; } } return b & -b; } /* appel : la petite dit ou est l'As, on garde l'As */
        const A = 0x80808080 | 0, R = N & ~A; return R ? 1 << maxPt(R) : N;
      }
      return L;
    }
    if ((n >= 5 || o.contract && o.contract.capot) && (!tw[0] || !tw[1])) { /* capot en jeu (a faire ou a eviter) : pas de passe, on prend quand c'est sur */
      let S = 0; for (let m = sure1(L); m; m &= m - 1) { const c = low1(m); if (beats(c, wc) && ((c >> 3) === TS || nextOp < 0 || !cut(nextOp, ls))) S |= 1 << c; }
      if (S) return S;
    }
    return L;
  }
  /* 28/12 (Antoine) : avec As et dix de la meme couleur, l'As se joue toujours avant le dix (sauf si l'adversaire tient deja le pli : on lui donne le moins possible) */
  function aceFirst(o, c, legalCards) {
    if (!c || c.r !== "10") return c;
    const a = legalCards.find((x) => x.s === c.s && x.r === "A"); if (!a) return c;
    if (!o.trick.length) return a;
    setup(0, o.t, 4); let wc = 0, wp = 0; o.trick.forEach((x, i) => { const y = id(x.c); if (!i || beats(y, wc)) { wc = y; wp = x.p; } });
    return wp === (o.me ^ 2) || beats(id(c), wc) ? a : c;
  }
  function conv(o, legalCards) { setup(0, o.t, 4); const m = convMask(o, mask(legalCards)); const r = legalCards.filter((c) => m >>> id(c) & 1); return r.length ? r : legalCards; }
  /* ---------- REPONSES AU PARTENAIRE A LA CONTREE (27/12/2026, Antoine) ----------
     valet sec, 9 second, 3 atouts ou belote = +10 ; valet second, 9 troisieme ou 4 atouts = +20 ; ainsi de suite.
     Premier tour : seulement le soutien a l'atout ; au second tour on annonce ses As. Prudence a partir de 120. */
  function support(h, t) {
    const n = pop(h & sm(t)), J = h >>> t * 8 + 4 & 1, N9 = h >>> t * 8 + 2 & 1, bel = (h >>> t * 8 + 5 & 3) === 3 ? 1 : 0;
    return Math.max(0, J ? n + (N9 ? 1 : 0) : 0, N9 ? n - 1 : 0, n - 2) + bel;
  }
  function reply(o) {
    const said = o.said || [], me = o.me, mate = me ^ 2, h = mask(o.hand); let last = null;
    for (const x of said) if (x.p === mate) last = x;
    if (!last || last.capot || last.v >= 250 || o.coinche) return null;
    const mineS = said.filter((x) => x.p === me && x.s === last.s), mateS = said.filter((x) => x.p === mate && x.s === last.s), first = said.find((x) => (x.p & 1) === (me & 1) && x.s === last.s);
    if (mineS.length && first && first.p === me) return null; /* c'est ma couleur : je connais deja mon jeu */
    if (mineS.length >= 2) return null;
    const t = SU.indexOf(last.s), aces = [7, 15, 23, 31].filter((c) => h >>> c & 1 && c >> 3 !== t).length;
    let u;
    if (t < 0) { if (mineS.length || mateS.length > 1) return null; u = last.s === "SA" ? aces : pop(h & 0x10101010); }
    else u = mineS.length || mateS.length > 1 ? aces : support(h, t);
    if (!u) return { u: 0, s: last.s };
    const v = Math.max(last.v, Math.min(last.v + 10 * u, u >= 4 ? 130 : 120)); /* prudence a partir de 120 */
    return v > (o.cur ? o.cur.v : 70) ? { u, s: last.s, v } : { u, s: last.s };
  }
  /* vraisemblance d'une repartition par rapport aux annonces entendues (0 = compatible) */
  function saidFit(said, W, me) {
    let v = 0; const seen = {};
    for (const x of said) {
      const t = SU.indexOf(x.s), key = (x.p & 1) + x.s, prev = seen[key]; seen[key] = seen[key] || x;
      if (x.p === me || t < 0) continue;
      if (prev && prev.p !== x.p) { if (!x._ok) v -= Math.max(0, 1 - support(W[x.p], t)) * 25; }
      else if (!prev) v += Math.min(0, evalT(W[x.p], t) - Math.min(100, x.v - (x.p === 0 ? CAT.hab.contree : 18)));
    }
    return v;
  }

  /* carte a jouer : o = {game, t, me, hand, sizes, trick, hist:[{p,c}], voids, taker, contract, known:[{p,c}], tp, tw, bel} */
  async function team4(o, opt) {
    setup(o.game === "manille" ? 1 : 0, o.t, 4);
    const me = o.me, mine = mask(o.hand), k = o.trick.length;
    let wc = 0, wp = 0, ls = 0, tp = 0; o.trick.forEach((x, i) => { const c = id(x.c); tp += PT[c]; if (!i) ls = c >> 3; if (!i || beats(c, wc)) { wc = c; wp = x.p; } });
    const L0 = legalM(mine, k, ls, wc, wp, me), L = bits(o.game === "manille" || o.free ? L0 : convMask(o, L0) & L0 || L0); if (L.length === 1) return o.hand.find((c) => id(c) === L[0]);
    let gone = 0; const by = new Int32Array(4); for (const x of o.hist.concat(o.trick)) { const b = 1 << id(x.c); gone |= b; by[x.p] |= b; }
    const pool0 = ~(mine | gone), okM = [0, 1, 2, 3].map((p) => voidMask(o.voids && o.voids[p])), sizes = o.sizes.slice(), fix = new Int32Array(4); let pool = pool0;
    for (const x of o.known || []) { const b = 1 << id(x.c); if (x.p !== me && pool & b) { pool &= ~b; fix[x.p] |= b; sizes[x.p]--; } }
    const deal = dealer(pool, sizes, okM, me), tk = o.taker, T = TS;
    /* le preneur (ou l'encherisseur) a forcement un jeu : on prefere les mondes ou c'est vrai */
    const need = o.game === "manille" || tk === me || T < 0 ? 0 : o.game === "belote" ? (tk === 0 ? CAT.hab.belote : 50) : Math.min(100, (o.contract ? o.contract.v : 80) - (tk === 0 ? CAT.hab.contree : 18));
    const said = o.game === "contree" && o.said && o.said.length ? o.said : null, callB = o.game === "manille" || o.t === "TA" ? 0 : callSuits(o, me ^ 2, pool0).reduce((m, s) => m | 1 << s * 8 + 7, 0);
    const world = () => { let b = null, bv = -1e9; for (let i = 0; i < 8; i++) { const W = deal(); if (!W) return b; W[me] = mine; for (let q = 0; q < 4; q++) W[q] |= fix[q]; if (!need && !callB && !said) return W; let v = 0; if (said) v = saidFit(said, W.map((x, q) => x | by[q]), me); else if (need) v = Math.min(0, evalT(W[tk] | by[tk], T) - need); if (callB) v -= 30 * pop(callB & ~W[me ^ 2]); if (v >= 0) return W; if (v > bv) { bv = v; b = W; } } return b; };
    const kq = T < 0 || o.game === "manille" ? 0 : 1 << T * 8 + 5 | 1 << T * 8 + 6;
    const res = await bandit(L.length, world, (i, W) => {
      setupIf(o); for (let q = 0; q < 4; q++) H[q] = W[q]; OUT = W[0] | W[1] | W[2] | W[3];
      let bel = -1; if (kq) for (let q = 0; q < 4; q++) if (((W[q] | by[q]) & kq) === kq) bel = q & 1;
      const f = rollTeam(me, k, ls, wc, wp, tp, L[i], tk & 1), tot = o.game === "manille" ? 60 : 162, p0 = o.tp[0] + f;
      return (me & 1 ? -1 : 1) * utilTeam(o, p0, o.tw[0] || p0 > 0 ? 1 : 0, o.tw[1] || p0 < tot ? 1 : 0, bel);
    }, opt);
    if (!res) return null;
    const c = o.hand.find((x) => id(x) === L[res.best]);
    return o.game === "manille" || o.free ? c : aceFirst(o, c, o.hand.filter((x) => L0 >>> id(x) & 1));
  }
  /* deux reflexions ne se melangent jamais, mais on revalide les tables par prudence apres chaque pause */
  let cur = null; const setupIf = (o) => { if (cur !== o) { setup(o.game === "manille" ? 1 : o.game === "whist" ? 2 : o.game === "barbu" ? 3 : 0, o.t, o.N || 4); cur = o; } };

  /* ---------- PRISES ET ENCHERES : la donne entiere est jouee des centaines de fois pour chaque couleur possible ---------- */
  const TOPT = {}; ["S", "H", "D", "C", "SA", "TA"].forEach((t) => TOPT[t] = { game: "belote", t });
  function fullRoll(W, t, tk, lead) {
    setupIf(TOPT[t]); for (let q = 0; q < 4; q++) H[q] = W[q]; OUT = -1;
    const kq = TS < 0 ? 0 : 1 << TS * 8 + 5 | 1 << TS * 8 + 6; let bel = -1; if (kq) for (let q = 0; q < 4; q++) if ((W[q] & kq) === kq) bel = q & 1;
    return { p0: rollTeam(lead, 0, 0, 0, 0, 0, -1, tk & 1), bel };
  }
  const uBid = (me, x, t, tk, v, coinche) => (me & 1 ? -1 : 1) * utilTeam({ game: "contree", t, taker: tk, contract: { v, capot: v === 250, coinche: coinche || 0 } }, x.p0, x.p0 > 0 ? 1 : 0, x.p0 < 162 ? 1 : 0, x.bel);
  async function contreeBid(o, opt) {
    const me = o.me, h = mask(o.hand), cur = o.cur, ok = [-1, -1, -1, -1], deal = dealer(~h, [8, 8, 8, 8], ok, me), T = ["S", "H", "D", "C"];
    const aces = o.hand.filter((c) => c.r === "A").length, jacks = o.hand.filter((c) => c.r === "J").length;
    if (aces >= 2) T.push("SA"); if (jacks >= 2) T.push("TA");
    const rep = reply(o); if (rep && rep.v) return { type: "bid", v: rep.v, s: rep.s }; /* reponse conventionnelle au partenaire */
    const said = o.said || [], world = () => {
      let b = null, bv = -1e9;
      for (let i = 0; i < 10; i++) { const W = deal(); W[me] = h; let v = 0; if (said.length) v = saidFit(said, W, me); if (v >= 0) return W; if (v > bv) { bv = v; b = W; } }
      return b;
    };
    const arms = T.map((t) => ({ t, tk: me })); if (cur) arms.push({ t: cur.s, tk: cur.p });
    const res = await bandit(arms.length, world, (i, W) => { arms[i].x = arms[i].x || []; const x = fullRoll(W, arms[i].t, arms[i].tk, o.lead); arms[i].x.push(x); return 0; }, Object.assign({ all: true, maxN: 400 }, opt));
    if (!res) return null;
    const ev = (a, v, c) => a.x.reduce((s, x) => s + uBid(me, x, a.t, a.tk, v, c), 0) / a.x.length;
    const made = (a, v) => a.x.reduce((s, x) => { const mine = a.tk & 1 ? 162 - x.p0 : x.p0; return s + (v === 250 ? mine >= 162 : mine + (x.bel === (a.tk & 1) ? 20 : 0) >= v && mine >= 82 ? 1 : 0); }, 0) / a.x.length;
    const C = cur ? arms[arms.length - 1] : null; let pass = cur ? ev(C, cur.v, o.coinche || 0) : 0, best = { type: "pass" }, bv = pass + (cur && (cur.p & 1) === (me & 1) ? BID.raise : BID.open);
    const min = cur ? cur.v + 10 : 80;
    if (!(cur && cur.v === 250)) for (const a of arms) if (a !== C && !(rep && a.t === rep.s)) for (let v = min; v <= 180; v += 10) { if (v > 160 && v !== 250) v = 250; if (made(a, v) < BID.safe + (v >= 120 && v < 250 ? 0.1 : 0)) { if (v === 250) break; v = 240; continue; } const e = ev(a, v, 0); if (e > bv) { bv = e; best = { type: "bid", v, s: a.t }; } if (v === 250) break; }
    if (cur && (cur.p & 1) !== (me & 1) && !o.coinche && made(C, cur.v) < BID.coinche) { const e = ev(C, cur.v, 1); if (e > bv) best = { type: "coinche" }; }
    return best;
  }
  const BID = { open: 15, raise: 12, safe: 0.7, coinche: 0.3, take: 12, take2: 8 };
  /* belote classique : prendre a la retourne (tour 1) ou choisir une couleur (tour 2) ; renvoie la couleur, ou null pour passer */
  async function beloteTake(o, opt) {
    const me = o.me, h = mask(o.hand), r = 1 << id(o.ret), T = o.suits, deal = dealer(~(h | r), [0, 1, 2, 3].map((q) => q === me ? 0 : 8), [-1, -1, -1, -1], me);
    const P = bits(~(h | r)), world = () => {
      /* le preneur recoit la retourne + 2 cartes, les autres 8 cartes en tout */
      let a = Math.floor(rnd() * P.length), b = Math.floor(rnd() * (P.length - 1)); if (b >= a) b++;
      const m = 1 << P[a] | 1 << P[b], pool = ~(h | r | m), d = dealer(pool, [0, 1, 2, 3].map((q) => q === me ? 0 : 8), [-1, -1, -1, -1], me)(); if (!d) return null; d[me] = h | r | m; return d;
    };
    const res = await bandit(T.length, world, (i, W) => { const x = fullRoll(W, T[i], me, o.lead); return (me & 1 ? -1 : 1) * utilTeam({ game: "belote", t: T[i], taker: me }, x.p0, x.p0 > 0 ? 1 : 0, x.p0 < 162 ? 1 : 0, x.bel); }, Object.assign({ all: true, maxN: 300 }, opt));
    return res && res.mean(res.best) > (o.round === 1 ? BID.take : BID.take2) ? T[res.best] : null;
  }

  /* ---------- WHIST ET BARBU (chacun pour soi, 3 ou 4 joueurs) ---------- */
  const WE = (h, t, N) => { let e = 0; for (let m = h; m; m &= m - 1) { const c = low1(m), r = c & 7, s = c >> 3, len = pop(h & sm(s)); e += s === t ? r === 7 ? 0.95 : r === 6 ? 0.75 : r === 5 ? 0.5 : len >= 3 ? 0.35 : 0.15 : r === 7 ? len <= 4 ? 0.85 : 0.6 : r === 6 ? len >= 2 && len <= 4 ? 0.45 : 0.2 : r === 5 && len >= 3 && len <= 4 ? 0.15 : 0; } return N === 3 ? e * 1.2 : e; };
  const wPay = (w, b) => w === b ? 10 * Math.max(1, b) : -10 * Math.abs(w - b);
  function polWhist(p, k, ls, wc, wp, need) {
    const h = H[p], L = legalM(h, k, ls, wc, wp, p); if (!(L & L - 1)) return low1(L);
    if (need > 0) {
      if (!k) {
        const N = L & ~TM, M = mastersOf(N, h); if (M) return maxOr(M);
        const T = L & TM, MT = mastersOf(T, h); if (MT && pop(T) >= 2) return maxOr(MT);
        if (!N) return minOr(L); let b = 0, bn = -1; for (let s = 0; s < 4; s++) { const x = N & sm(s), n = pop(x); if (n > bn) { bn = n; b = x; } } return minOr(b);
      }
      let W = 0; for (let m = L; m; m &= m - 1) { const c = low1(m); if (beats(c, wc)) W |= 1 << c; }
      if (W) { if (k === NPL - 1) return minOr(W); const M = mastersOf(W, h); if (M) return minOr(M); if (W & TM && ls !== TS) return minOr(W & TM); return k === 1 ? minOr(L) : maxOr(W); }
      return minOr(L);
    }
    if (!k) { const N = L & ~TM; return minOr(N || L); }
    let S = 0; for (let m = L; m; m &= m - 1) { const c = low1(m); if (!beats(c, wc)) S |= 1 << c; }
    if (S) { const f = S & sm(ls); if (f) return maxOr(f); const T = S & TM; return T ? maxOr(T) : maxOr(S); }
    return k === NPL - 1 ? maxOr(L) : minOr(L);
  }
  const HM = 255 << 8, QM = 0x20202020, KM = 0x40404040, KH = 1 << 14;
  const BPEN = { plis: () => 30, coeurs: (m) => 30 * pop(m & HM), dames: (m) => 50 * pop(m & QM), rois: (m) => 60 * pop(m & KM), barbu: (m) => m & KH ? 250 : 0, dernier: (m, l) => l ? 200 : 0, tout: (m, l) => 30 + 30 * pop(m & HM) + 50 * pop(m & QM) + 60 * pop(m & KM) + (m & KH ? 250 : 0) + (l ? 200 : 0) };
  const DG = new Float64Array(32);
  function setDanger(ch) { const all = ch === "tout"; for (let c = 0; c < 32; c++) { const r = c & 7; let d = r + 5; if ((ch === "barbu" || all) && c === 14) d += 60; if ((ch === "dames" || all) && r === 5) d += 30; if ((ch === "rois" || all) && r === 6) d += 30; if ((ch === "coeurs" || all) && c >> 3 === 1) d += 8; if (ch === "barbu" && c === 15) d += 12; if (ch === "barbu" && c === 13) d += 3; DG[c] = d; } }
  const maxDg = (m) => { let b = -1, bv = -1; for (; m; m &= m - 1) { const c = low1(m); if (DG[c] > bv) { bv = DG[c]; b = c; } } return b; };
  function polBarbu(p, k, ls, wc, early) {
    const h = H[p], f = k ? h & sm(ls) : 0, L = f || h; if (!(L & L - 1)) return low1(L);
    if (!k) { if (early) return maxOr(L); let S = 0; for (let m = L; m; m &= m - 1) { const c = low1(m); if (DG[c] < 20) S |= 1 << c; } return minOr(S || L); }
    if (f) {
      if (early) return maxOr(f); const u = f & ~HI[wc]; if (u) return maxDg(u);
      if (k === NPL - 1) { let S = 0; for (let m = f; m; m &= m - 1) { const c = low1(m); if (DG[c] < 20) S |= 1 << c; } return maxOr(S || f); }
      return minOr(f);
    }
    return maxDg(L);
  }
  const WN = new Int32Array(5);
  /* joue jusqu'au bout ; WN = plis (whist) ou penalites (barbu) de chacun */
  function rollN(p, k, ls, wc, wp, tm, first, wb, pen, dern) {
    let left = 0; const N = NPL; for (let q = 0; q < N; q++) left += pop(H[q]); let c = first;
    for (;;) {
      if (c < 0) c = pen ? polBarbu(p, k, ls, wc, dern && left > 2 * N) : polWhist(p, k, ls, wc, wp, wb[p] - WN[p]);
      H[p] &= ~(1 << c); OUT &= ~(1 << c); left--; tm |= 1 << c; if (!k || beats(c, wc)) { wc = c; wp = p; } if (!k) ls = c >> 3; c = -1; k++; p = (p + 1) % N;
      if (k === N) { WN[wp] += pen ? pen(tm, !left) : 1; if (!left) return; p = wp; k = 0; tm = 0; }
    }
  }
  /* carte a jouer au whist ou au barbu : o = {game, N, t, ch, me, hand, sizes, trick, hist, voids, wb, won, deck} */
  async function solo(o, opt) {
    const N = o.N, me = o.me, B = o.game === "barbu", pen = B ? BPEN[o.ch] : null, dern = o.ch === "dernier"; cur = null; setupIf(o); if (B) setDanger(o.ch);
    const mine = mask(o.hand), k = o.trick.length; let wc = 0, wp = 0, ls = 0, tm = 0; o.trick.forEach((x, i) => { const c = id(x.c); tm |= 1 << c; if (!i) ls = c >> 3; if (!i || beats(c, wc)) { wc = c; wp = x.p; } });
    let L = legalM(mine, k, ls, wc, wp, me); if (!(L & L - 1)) return o.hand.find((c) => id(c) === low1(L)); L = bits(L);
    let gone = 0; const by = new Int32Array(5); for (const x of o.hist.concat(o.trick)) { const b = 1 << id(x.c); gone |= b; by[x.p] |= b; }
    const deck = o.deck == null ? -1 : o.deck, deal = dealer(deck & ~(mine | gone), o.sizes, o.sizes.map((_, p) => voidMask(o.voids && o.voids[p])), me);
    /* au whist, les annonces renseignent sur les mains : on garde le monde qui leur ressemble le plus */
    const world = () => { let b = null, bv = 1e9; for (let i = 0; i < (B ? 1 : 4); i++) { const W = deal(); if (!W) return b; W[me] = mine; if (B) return W; let v = 0; for (let q = 0; q < N; q++) if (q !== me) { const d = WE(W[q] | by[q], TS, N) - o.wb[q]; v += d * d; } if (v < bv) { bv = v; b = W; } } return b; };
    const res = await bandit(L.length, world, (i, W) => {
      if (cur !== o) { setupIf(o); if (B) setDanger(o.ch); }
      OUT = 0; for (let q = 0; q < N; q++) { H[q] = W[q]; OUT |= W[q]; WN[q] = B ? 0 : o.won[q]; }
      rollN(me, k, ls, wc, wp, tm, L[i], o.wb, pen, dern);
      let s = 0; for (let q = 0; q < N; q++) if (q !== me) s += B ? WN[q] : wPay(WN[q], o.wb[q]);
      return B ? s / (N - 1) - WN[me] : wPay(WN[me], o.wb[me]) * 1.5 - s / (N - 1);
    }, opt);
    return res ? o.hand.find((c) => id(c) === L[res.best]) : null;
  }
  /* annonce du whist : o = {N, n, t, me, hand (null a l'aveugle), wb (annonces deja faites), no (interdite), lead} */
  async function whistBid(o, opt) {
    const N = o.N, me = o.me, n = o.n, T = SU.indexOf(o.t), h = o.hand ? mask(o.hand) : 0, A = []; for (let b = 0; b <= n; b++) if (b !== o.no) A.push(b);
    const S = { game: "whist", t: o.t, N }, sz = Array(N).fill(n), deal = dealer(~h, sz, sz.map(() => -1), o.hand ? me : -1), wb = new Int32Array(5);
    const world = () => { let b = null, bv = 1e9; for (let i = 0; i < 4; i++) { const W = deal(); if (!W) return b; if (o.hand) W[me] = h; let v = 0; for (let q = 0; q < N; q++) if (q !== me && o.wb[q] != null && !o.blind) { const d = WE(W[q], T, N) - o.wb[q]; v += d * d; } if (v < bv) { bv = v; b = W; } if (!v) break; } return b; };
    const res = await bandit(A.length, world, (i, W) => {
      setupIf(S); OUT = 0; for (let q = 0; q < N; q++) { H[q] = W[q]; OUT |= W[q]; WN[q] = 0; wb[q] = q === me ? A[i] : o.wb[q] != null ? o.wb[q] : Math.round(o.blind ? n / N : WE(W[q], T, N)); }
      rollN(o.lead, 0, 0, 0, 0, 0, -1, wb, null, false); let s = 0; for (let q = 0; q < N; q++) if (q !== me) s += wPay(WN[q], wb[q]);
      return wPay(WN[me], A[i]) * 1.5 - s / (N - 1);
    }, opt);
    return res ? A[res.best] : null;
  }
  /* enchere du whist : renvoie {v, s} ou null */
  async function whistAuc(o, opt) {
    const N = o.N, me = o.me, n = o.n, h = mask(o.hand), A = [];
    for (let s = 0; s < 4; s++) { const e = Math.ceil(WE(h, s, N)) + 1; for (let v = Math.max(1, o.cur.v + 1); v <= Math.min(n, e); v++) A.push({ v, s: SU[s] }); }
    if (!A.length) return null;
    const SS = {}; for (const s of SU) SS[s] = { game: "whist", t: s, N }; const sz = Array(N).fill(n), deal = dealer(~h, sz, sz.map(() => -1), me), wb = new Int32Array(5);
    const res = await bandit(A.length, () => { const W = deal(); if (W) W[me] = h; return W; }, (i, W) => {
      const T = SU.indexOf(A[i].s); setupIf(SS[A[i].s]); OUT = 0; for (let q = 0; q < N; q++) { H[q] = W[q]; OUT |= W[q]; WN[q] = 0; wb[q] = q === me ? A[i].v : Math.round(WE(W[q], T, N)); }
      rollN(me, 0, 0, 0, 0, 0, -1, wb, null, false); return wPay(WN[me], A[i].v);
    }, Object.assign({ all: true, maxN: 300 }, opt));
    return res && res.mean(res.best) > 8 ? A[res.best] : null;
  }
  /* reussite du barbu : bien choisir quelle couleur ouvrir et quoi retenir */
  async function reussite(o, opt) {
    const N = o.N, me = o.me, mine = mask(o.hand), lo0 = new Int8Array(4), hi0 = new Int8Array(4), lo = new Int8Array(4), hi = new Int8Array(4);
    let gone = 0; for (let s = 0; s < 4; s++) { const b = o.board[SU[s]]; lo0[s] = b ? b.lo : 9; hi0[s] = b ? b.hi : -1; if (b) for (let r = b.lo; r <= b.hi; r++) gone |= 1 << s * 8 + r; }
    const lg = (h) => { let m = 0; for (let s = 0; s < 4; s++) { const x = s * 8; if (hi[s] < 0) m |= h & 1 << x + 3; else { if (lo[s] > 0) m |= h & 1 << x + lo[s] - 1; if (hi[s] < 7) m |= h & 1 << x + hi[s] + 1; } } return m; };
    const put = (c) => { const s = c >> 3, r = c & 7; if (hi[s] < 0) lo[s] = hi[s] = r; else if (r < lo[s]) lo[s] = r; else hi[s] = r; };
    lo.set(lo0); hi.set(hi0); const L = bits(lg(mine)); if (!L.length) return null; if (L.length === 1) return o.hand.find((c) => id(c) === L[0]);
    const deck = o.deck == null ? -1 : o.deck, ok = o.sizes.map((_, p) => o.passed && o.passed[p] ? ~o.passed[p] : -1), deal = dealer(deck & ~(mine | gone), o.sizes, ok, me), PAY = N === 3 ? [500, 250, 0] : [500, 250, 100, 0];
    const res = await bandit(L.length, () => { const W = deal(); if (W) W[me] = mine; return W; }, (i, W) => {
      lo.set(lo0); hi.set(hi0); for (let q = 0; q < N; q++) H[q] = W[q]; let p = me, f = L[i], out = 0; for (let q = 0; q < N; q++) if (!H[q]) out++;
      for (let g = 0; g < 200; g++) {
        if (H[p]) {
          let c = f; f = -1;
          if (c < 0) { let bv = -1e9; for (let m = lg(H[p]); m; m &= m - 1) { const x = low1(m), s = x >> 3, r = x & 7, side = r >= 3 ? H[p] >>> s * 8 + r + 1 & 255 >> r + 1 : H[p] >>> s * 8 & (1 << r) - 1, v = pop(side) * 6 + (r === 3 ? pop(H[p] & sm(s)) * 3 - 4 : 0) + Math.abs(r - 3) + rnd(); if (v > bv) { bv = v; c = x; } } }
          if (c >= 0) { put(c); H[p] &= ~(1 << c); if (!H[p]) { if (p === me) return PAY[out]; out++; if (out >= N - 1) return PAY[N - 1]; } }
        }
        p = (p + 1) % N;
      }
      return 0;
    }, opt);
    return res ? o.hand.find((c) => id(c) === L[res.best]) : null;
  }

  /* ---------- TAROT (3, 4 ou 5 joueurs) ---------- */
  const TR = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "N", "Q", "K"], TX = {}; TR.forEach((r, i) => TX[r] = i);
  /* carte = couleur * 32 + rang ; couleur 0-3, 4 = atout (rang 0-20), 5 = excuse */
  const tid = (c) => c.s === "E" ? 160 : c.s === "T" ? 128 + (+c.r - 1) : SU.indexOf(c.s) * 32 + TX[c.r];
  const tpt = (c) => { const s = c >> 5, r = c & 31; return s === 5 ? 4.5 : s === 4 ? (r === 0 || r === 20 ? 4.5 : 0.5) : r > 9 ? r - 8.5 : 0.5; };
  const TPT = new Float64Array(192); for (let c = 0; c < 161; c++) TPT[c] = tpt(c);
  const TH = new Int32Array(36), TO = new Int32Array(6), TB = 1 | 1 << 20;
  const hi1 = (x) => 31 - Math.clz32(x);
  const tHas = (o, c) => TH[o + (c >> 5)] >>> (c & 31) & 1;
  const TCP = new Int8Array(6);
  /* meme jeu que l'ordi expert, ecrit en masques de bits */
  function polTarot(p, k, ls, wc, wp, tp, cards, N, tk) {
    const o = p * 6, ex = TH[o + 5]; let any = 0; for (let s = 0; s < 5; s++) any |= TH[o + s];
    if (!any) return 160; if (ex && cards <= 2) return 160;
    const T = TH[o + 4], att = TCP[p] === 0; let L = -1, up = 0;
    if (ls < 0) {
      const outT = TO[4] & ~T;
      if (p === tk) { if (pop(T) >= 7 && outT) { const big = T & ~1; if (big) { const h = hi1(big); return 128 + (outT >>> h ? hi1(big & (1 << (h >> 1) + 5) - 1 || big) : h); } } }
      for (let s = 0; s < 4; s++) if (TH[o + s] >>> 13 & 1 && pop(TO[s]) > 8) return s * 32 + 13;
      let b = -1, bv = 1e9; for (let s = 0; s < 4; s++) { const n = pop(TH[o + s]); if (n) { const v = p === tk ? n : -n; if (v < bv) { bv = v; b = s; } } }
      if (b >= 0) return b * 32 + low1(TH[o + b]);
      return 128 + low1(T & ~1 || T);
    }
    const wt = wc >> 5 === 4, top = wt ? wc & 31 : -1, last = k === N - 1, mate = TCP[wp] === TCP[p];
    const f = ls < 4 ? TH[o + ls] : 0;
    if (!f && !T) { /* rien a fournir : charger si le pli est a nous, sinon donner le moins possible */
      let b = -1, bv = mate ? -1 : 1e9; const safe = mate && (last || wt && !(TO[4] >>> top + 1));
      for (let s = 0; s < 4; s++) { const h = TH[o + s]; if (!h) continue; const c = s * 32 + (mate ? hi1(h) : low1(h)); if (mate ? TPT[c] > bv : TPT[c] < bv) { bv = TPT[c]; b = c; } }
      if (mate && !safe && bv > 3 && !last && TO[4]) { /* risque d'etre surcoupe : petite carte */ let l = -1, lv = 1e9; for (let s = 0; s < 4; s++) if (TH[o + s]) { const c = s * 32 + low1(TH[o + s]); if (TPT[c] < lv) { lv = TPT[c]; l = c; } } return l; }
      if (ex && !mate && bv >= 2.5) return 160; return b;
    }
    if (f) {
      const lo = ls * 32 + low1(f), h = ls * 32 + hi1(f);
      if (mate && (last || wt && !(TO[4] >>> top + 1))) return h;
      if (wt) { if (ex && !mate && TPT[lo] >= 2.5) return 160; return lo; }
      const win = (h & 31) > (wc & 31) || wc >> 5 !== ls;
      if (win) { if (last) return h; if ((h & 31) === 13) return h; if ((tp >= 4 || p === tk) && !((TO[ls] & ~f) >>> (h & 31) + 1)) return h; }
      if (ex && !mate && TPT[lo] >= 2.5) return 160; return lo;
    }
    up = T & ~((1 << top + 1) - 1); L = up || T;
    const petit = L & 1, big = L & ~1;
    if (petit && (mate && wt && (last || !((TO[4] & ~T) >>> top + 1) || top >= 17) || up & 1 && (last || !(TO[4] & ~T)))) return 128;
    if (!big) return ex && !mate ? 160 : 128;
    if (!up) return ex && !mate && tp > 4 && pop(T) < 3 ? 160 : 128 + low1(big);
    const u = up & ~1; if (!u) return ex ? 160 : 128;
    if (mate && ls < 4) return 128 + low1(u);
    if (last || tp < 3) return 128 + low1(u);
    /* gros pli : couper assez haut */
    const outA = TO[4] & ~T; let c = low1(u); if (outA) { for (let m = u; m; m &= m - 1) { const x = low1(m); c = x; if (!(outA >>> x + 1)) break; if (x >= 14 && pop(outA >>> x + 1) <= 2) break; } } return 128 + c;
  }
  const TRS = { a: 0, b: 0, pb: 0 };
  function tarotRoll(N, p, trick, ls, wc, wp, tp, first, tk, P0, B0) {
    let left = 0; for (let q = 0; q < N; q++) for (let s = 0; s < 6; s++) left += pop(TH[q * 6 + s]);
    let k = trick.length, c = first, A = P0, B = B0, pb = 0, exP = -1, t1 = false, pts = 0, b21 = 0;
    for (const x of trick) { if (x.c === 160) exP = x.p; else { pts += TPT[x.c]; if (x.c === 128) t1 = true; if (x.c === 148) b21 = 1; } }
    for (;;) {
      if (c < 0) c = polTarot(p, k, ls, wc, wp, pts, Math.ceil(left / N), N, tk);
      const s = c >> 5; TH[p * 6 + s] &= ~(1 << (c & 31)); TO[s] &= ~(1 << (c & 31)); left--;
      if (c === 160) exP = p; else { pts += TPT[c]; if (c === 128) t1 = true; if (c === 148) b21 = 1; if (ls < 0) { ls = s; wc = c; wp = p; } else if (s === wc >> 5 ? c > wc : s === 4) { wc = c; wp = p; } }
      c = -1; k++; p = (p + 1) % N;
      if (k === N) {
        if (wp < 0) wp = p; if (TCP[wp] === 0) { A += pts; B += (t1 ? 1 : 0) + b21; } if (exP >= 0 && TCP[exP] === 0) { A += 4.5; B++; }
        if (!left) { if (t1) pb = TCP[wp] === 0 ? 1 : -1; break; }
        p = wp; k = 0; ls = -1; wc = 0; wp = -1; exP = -1; t1 = false; b21 = 0; pts = 0;
      }
    }
    const d = A - [56, 51, 41, 36][Math.min(3, B)]; return (25 + Math.abs(d)) * (d >= 0 ? 1 : -1) + 10 * pb;
  }
  function tarotDealer(pool, sizes, allow) {
    /* sizes[q] cartes a donner a q (la derniere case = ecart ou chien cache) ; allow(c, q) */
    const n = sizes.length, M = pool.map((c) => { let m = 0; for (let q = 0; q < n; q++) if (sizes[q] && allow(c, q)) m |= 1 << q; return m; }), I = pool.map((_, i) => i), key = new Float64Array(pool.length), cap = new Int16Array(n);
    return () => {
      for (let t = 0; t < 40; t++) {
        const W = new Int32Array(42); for (let q = 0; q < n; q++) cap[q] = sizes[q]; for (const i of I) key[i] = pop(M[i]) + rnd(); I.sort((a, b) => key[a] - key[b]); let ok = true;
        for (const i of I) { const m = t < 30 ? M[i] : 255; let tot = 0; for (let q = 0; q < n; q++) if (m >>> q & 1) tot += cap[q]; if (!tot) { ok = false; break; } let r = rnd() * tot; for (let q = 0; q < n; q++) if (m >>> q & 1 && cap[q]) { r -= cap[q]; if (r < 0) { W[q * 6 + (pool[i] >> 5)] |= 1 << (pool[i] & 31); cap[q]--; break; } } }
        if (ok) return W;
      }
      return null;
    };
  }
  const TALL = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 14; r++) TALL.push(s * 32 + r); for (let r = 0; r < 21; r++) TALL.push(128 + r); TALL.push(160);
  const tMask = (L, o, W) => { for (const c of L) W[o * 6 + (c >> 5)] |= 1 << (c & 31); };
  const tPile = (W, q) => { let a = 0, b = 0; for (let s = 0; s < 6; s++) for (let m = W[q * 6 + s]; m; m &= m - 1) { const c = s * 32 + low1(m); a += TPT[c]; if (c === 160 || c === 128 || c === 148) b++; } return { a, b }; };
  const tLoad = (W, N) => { TO.fill(0); for (let q = 0; q < N; q++) for (let s = 0; s < 6; s++) { TH[q * 6 + s] = W[q * 6 + s]; TO[s] |= W[q * 6 + s]; } };
  /* o = {N, me, hand, sizes, trick, hist, voids, taker, bid, call, partner (-1 seul, null inconnu), chien (montre), ecart (le mien), tp0, bouts, legal} */
  async function tarot(o, opt) {
    const N = o.N, me = o.me, tk = o.taker, L = o.legal.map(tid); if (L.length === 1) return o.legal[0];
    const mine = o.hand.map(tid), tr = o.trick.map((x) => ({ p: x.p, c: tid(x.c) })), CHN = N === 5 ? 3 : 6;
    let ls = -1, wc = 0, wp = -1, tp = 0; for (const x of tr) { if (x.c === 160) continue; tp += TPT[x.c]; const s = x.c >> 5; if (ls < 0) { ls = s; wc = x.c; wp = x.p; } else if (s === wc >> 5 ? x.c > wc : s === 4) { wc = x.c; wp = x.p; } }
    const seen = new Set(mine.concat(tr.map((x) => x.c), o.hist.map((x) => tid(x.c)))), own = me === tk && o.bid <= 2 && o.ecart ? o.ecart.map(tid) : null; if (own) own.forEach((c) => seen.add(c));
    const shown = o.bid <= 2 && me !== tk && o.chien ? new Set(o.chien.map(tid)) : new Set(), sizes = o.sizes.slice(); sizes[me] = 0; while (sizes.length < N) sizes.push(0); sizes.push(own ? 0 : CHN);
    const low = (c) => c >> 5 < 4 && (c & 31) !== 13, vd = [...Array(N)].map((_, q) => { const S = new Set(); if (o.voids && o.voids[q]) for (const s of o.voids[q]) S.add(s === "T" ? 4 : SU.indexOf(s)); return S; });
    const deal = tarotDealer(TALL.filter((c) => !seen.has(c)), sizes, (c, q) => q === N ? (o.bid > 2 || low(c)) : shown.has(c) ? q === tk : !vd[q].has(c >> 5));
    const callK = o.call != null ? SU.indexOf(o.call) * 32 + 13 : -1;
    const res = await bandit(L.length, () => { const W = deal(); if (W) tMask(mine, me, W); return W; }, (i, W) => {
      tLoad(W, N); let pa = o.partner; if (pa == null) { pa = -1; for (let q = 0; q < N; q++) if (q !== tk && callK >= 0 && tHas(q * 6, callK)) pa = q; }
      for (let q = 0; q < N; q++) TCP[q] = q === tk || q === pa ? 0 : 1;
      let A = o.tp0, B = o.bouts; if (own) for (const c of own) A += TPT[c]; else if (o.bid < 4) { const x = tPile(W, N); A += x.a; B += x.b; }
      const v = tarotRoll(N, me, tr, ls, wc, wp, tp, L[i], tk, A, B); return TCP[me] === 0 ? v : -v;
    }, opt);
    return res ? o.legal[res.best] : null;
  }
  /* ecart rapide : vider des couleurs courtes sans roi, puis mettre a l'abri les grosses cartes */
  function tEcarts(L, n, all) {
    const by = [0, 1, 2, 3].map((s) => L.filter((c) => c >> 5 === s && (c & 31) !== 13).sort((a, b) => b - a)), K = [0, 1, 2, 3].map((s) => L.includes(s * 32 + 13)), out = [], seen = new Set();
    const ords = all ? [[0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3], [0, 3, 1, 2], [1, 0, 2, 3], [1, 2, 0, 3], [1, 3, 0, 2], [2, 0, 1, 3], [2, 1, 0, 3], [2, 3, 0, 1], [3, 0, 1, 2], [3, 1, 0, 2], [3, 2, 0, 1]] : [[0, 1, 2, 3].sort((a, b) => by[a].length - by[b].length)];
    for (const od of ords) for (const kk of all ? [0, 1] : [0]) {
      const e = []; for (const s of od) if ((!K[s] || kk) && by[s].length && e.length + by[s].length <= n) e.push(...by[s]);
      const r = [].concat(...by).filter((c) => !e.includes(c)).sort((a, b) => TPT[b] - TPT[a] || b - a); while (e.length < n && r.length) e.push(r.shift());
      if (e.length < n) { const t = L.filter((c) => c >> 5 === 4 && c !== 128 && c !== 148 && !e.includes(c)).sort((a, b) => a - b); while (e.length < n && t.length) e.push(t.shift()); }
      const k = e.slice().sort((a, b) => a - b).join(); if (e.length === n && !seen.has(k)) { seen.add(k); out.push(e); }
    }
    return out;
  }
  const tCall = (L) => { let b = 0, bv = -1; for (let s = 0; s < 4; s++) { if (L.includes(s * 32 + 13)) continue; const v = (L.includes(s * 32 + 12) ? 20 : 0) + L.filter((c) => c >> 5 === s).length; if (v > bv) { bv = v; b = s; } } return b; };
  const TB2 = { min: 8 };
  /* enchere : la donne est jouee des centaines de fois comme preneur, avec un chien au hasard */
  async function tarotBid(o, opt) {
    const N = o.N, me = o.me, mine = o.hand.map(tid), CHN = N === 5 ? 3 : 6, A = [1, 2, 3, 4].filter((b) => b > o.cur); if (!A.length) return 0;
    const sizes = Array(N).fill(mine.length); sizes[me] = 0; sizes.push(CHN); const my = new Set(mine), deal = tarotDealer(TALL.filter((c) => !my.has(c)), sizes, () => true);
    let lastW = null, memo = null;
    const play = (W, take) => {
      let L = mine, x = { a: 0, b: 0 }; const pile = tPile(W, N), call = N === 5 ? tCall(mine) * 32 + 13 : -1;
      if (take) { const ch = []; for (let s = 0; s < 6; s++) for (let m = W[N * 6 + s]; m; m &= m - 1) ch.push(s * 32 + low1(m)); L = mine.concat(ch); const e = tEcarts(L, CHN)[0]; if (!e) return 0; L = L.filter((c) => !e.includes(c)); for (const c of e) x.a += TPT[c]; } else x = pile;
      const go = (P0, B0) => { tLoad(W, N); const M = new Int32Array(42); tMask(L, 0, M); for (let s = 0; s < 6; s++) { TH[me * 6 + s] = M[s]; TO[s] |= M[s]; } for (let q = 0; q < N; q++) TCP[q] = q === me || call >= 0 && tHas(q * 6, call) ? 0 : 1; return tarotRoll(N, o.lead, [], -1, 0, -1, 0, -1, me, P0, B0); };
      return take ? go(x.a, 0) : [go(pile.a, pile.b), go(0, 0)];
    };
    const res = await bandit(A.length, () => { const W = deal(); if (W) for (let s = 0; s < 6; s++) W[me * 6 + s] = 0; return W; }, (i, W) => {
      if (lastW !== W) { lastW = W; memo = { t: play(W, true), s: play(W, false) }; }
      const b = A[i]; return b === 1 ? memo.t : b === 2 ? 2 * memo.t : b === 3 ? 4 * memo.s[0] : 6 * memo.s[1];
    }, Object.assign({ all: true, maxN: 300 }, opt));
    if (!res) return null; const v = A.map((_, i) => res.mean(i)); let b = 0; for (let i = 1; i < A.length; i++) if (v[i] > v[b]) b = i;
    return v[b] > TB2.min ? A[b] : 0;
  }
  /* ecart : une dizaine d'ecarts possibles, chacun joue des centaines de fois */
  async function tarotEcart(o, opt) {
    const N = o.N, me = o.me, L = o.hand.map(tid), n = o.n, C = tEcarts(L, n, true); if (!C.length) return null;
    const pick = (e) => e.map((c) => o.hand[L.indexOf(c)]); if (C.length === 1) return pick(C[0]);
    const my = new Set(L), nc = L.length - n, sizes = Array(N).fill(nc); sizes[me] = 0; const deal = tarotDealer(TALL.filter((c) => !my.has(c)), sizes, () => true), call = o.call != null ? SU.indexOf(o.call) * 32 + 13 : -1;
    const res = await bandit(C.length, deal, (i, W) => {
      const M = new Int32Array(42); tMask(L.filter((c) => !C[i].includes(c)), 0, M); tLoad(W, N); for (let s = 0; s < 6; s++) { TH[me * 6 + s] = M[s]; TO[s] |= M[s]; }
      for (let q = 0; q < N; q++) TCP[q] = q === me || call >= 0 && tHas(q * 6, call) ? 0 : 1; let a = 0; for (const c of C[i]) a += TPT[c];
      return tarotRoll(N, o.lead, [], -1, 0, -1, 0, -1, me, a, 0);
    }, opt);
    return res ? pick(C[res.best]) : null;
  }

  /* ---------- RAMI ROYAL ---------- */
  /* o = {hand, wr, disc, phase:"draw"|"discard", taken, last (quelqu'un est sorti : c'est notre dernier tour)} */
  async function rami(o, opt) {
    const wr = o.wr, my = o.hand, memo = new Map(), kc = (c) => c.s + c.r;
    const dead = (h) => { const k = h.map(kc).sort().join(); let v = memo.get(k); if (v === undefined) { v = minDead5(h, wr); memo.set(k, v); } return v; };
    const best = (h) => { let m = 1e9; const seen = new Set(); for (const y of h) { const k = kc(y); if (seen.has(k)) continue; seen.add(k); const v = dead(h.filter((z) => z !== y)); if (v < m) { m = v; if (!v) break; } } return m; };
    const cnt = {}; for (const c of my.concat(o.disc)) cnt[kc(c)] = (cnt[kc(c)] || 0) + 1;
    const pool = []; const add = (c) => { const k = kc(c); if (cnt[k]) cnt[k]--; else pool.push(c); };
    for (let k = 0; k < 2; k++) for (const s of S5) for (const r of R5) add({ s, r }); for (let k = 0; k < 6; k++) add({ s: "W", r: "J" });
    const draw = () => pool[Math.floor(rnd() * pool.length)], op = Object.assign({ maxN: 160 }, opt);
    if (o.phase === "draw") {
      const top = o.disc[o.disc.length - 1]; if (!top) return "pile"; if (isWild5(top, wr)) return "disc";
      /* une carte prise dans la defausse ne peut pas etre rejetee tout de suite */
      let vd = 1e9; const h2 = my.concat([top]); for (const y of my) vd = Math.min(vd, dead(h2.filter((z) => z !== y))); if (!vd) return "disc";
      const r = await bandit(1, draw, (i, x) => -best(my.concat([x])), Object.assign({ all: true }, op)); if (!r) return null;
      return vd < -r.mean(0) - (o.last ? 0 : 0.5) ? "disc" : "pile";
    }
    const seen = new Set(), C = []; for (const c of my) { if (c === o.taken || seen.has(kc(c))) continue; seen.add(kc(c)); const rest = my.filter((x) => x !== c), now5 = dead(rest); if (!now5) return c; C.push({ c, rest, now5 }); }
    const w = (x) => isWild5(x.c, wr) ? 30 : 0; C.sort((a, b) => a.now5 + w(a) - b.now5 - w(b));
    if (o.last) return C[0].c; /* dernier tour : seul compte le total qui reste en main */
    const K = C.slice(0, 7); if (K.length === 1) return K[0].c;
    const r = await bandit(K.length, draw, (i, x) => -(best(K[i].rest.concat([x])) * 0.75 + K[i].now5 * 0.25 + w(K[i])), op);
    return r ? K[r.best].c : null;
  }

  /* ---------- ECHECS : recherche approfondie (memoire des positions, coup nul, reductions, fin de partie) ---------- */
  const PVAL = [0, 100, 325, 335, 500, 975, 0], PL = "PNBRQK";
  const PSTM = [null,
    "0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 22 22 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -22 -22 10 10 5 0 0 0 0 0 0 0 0",
    "-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 12 15 15 12 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50",
    "-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20",
    "0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0",
    "-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20",
    "-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20",
    "-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50"
  ].map((x) => x && x.split(" ").map(Number));
  /* cases 0x88 : ligne 0 = 8e rangee (comme l'appli) ; pieces >0 blanches */
  const B8 = new Int8Array(128), ZL = new Int32Array(13 * 128), ZH = new Int32Array(13 * 128), ZC = [], ZE = new Int32Array(128); for (let i = 0; i < ZL.length; i++) { ZL[i] = rnd() * 4294967296 | 0; ZH[i] = rnd() * 4294967296 | 0; } for (let i = 0; i < 16; i++) ZC.push(rnd() * 4294967296 | 0); for (let i = 0; i < 128; i++) ZE[i] = rnd() * 4294967296 | 0;
  const TTN = 1 << 18; let TTK = null, TTD, TTS, TTM, TTF;
  const KNI = [-33, -31, -18, -14, 14, 18, 31, 33], KIN = [-17, -16, -15, -1, 1, 15, 16, 17], DIA = [-17, -15, 15, 17], STR = [-16, -1, 1, 16];
  let side = 1, cas = 0, eps = -1, zl = 0, zh = 0, half = 0, kw = 0, kb = 0; const HK = [];
  const put = (q, p) => { const k = (p + 6) * 128 + q; zl ^= ZL[k]; zh ^= ZH[k]; };
  function att(q, by) {
    for (const d of KNI) { const f = q + d; if (!(f & 0x88) && B8[f] === 2 * by) return true; }
    for (const d of KIN) { const f = q + d; if (!(f & 0x88) && B8[f] === 6 * by) return true; }
    const a = by > 0 ? 16 : -16; for (const d of [a - 1, a + 1]) { const f = q + d; if (!(f & 0x88) && B8[f] === by) return true; }
    for (const d of DIA) for (let f = q + d; !(f & 0x88); f += d) { const x = B8[f] * by; if (x) { if (x === 3 || x === 5) return true; break; } if (B8[f]) break; }
    for (const d of STR) for (let f = q + d; !(f & 0x88); f += d) { const x = B8[f] * by; if (x) { if (x === 4 || x === 5) return true; break; } if (B8[f]) break; }
    return false;
  }
  /* coup = de | vers<<7 | promo<<14 | prise en passant<<15 | roque<<16 | double pas<<17 */
  function genM(caps) {
    const o = [], s = side;
    for (let q = 0; q < 128; q++) {
      if (q & 0x88) { q += 7; continue; } const p = B8[q] * s; if (p <= 0) continue;
      if (p === 1) {
        const d = -16 * s, last = s > 0 ? 0 : 7, st = s > 0 ? 6 : 1; let t = q + d;
        if (!B8[t]) { if (t >> 4 === last) o.push(q | t << 7 | 1 << 14); else if (!caps) { o.push(q | t << 7); if (q >> 4 === st && !B8[t + d]) o.push(q | t + d << 7 | 1 << 17); } }
        for (const e of [d - 1, d + 1]) { t = q + e; if (t & 0x88) continue; if (B8[t] * s < 0) o.push(q | t << 7 | (t >> 4 === last ? 1 << 14 : 0)); else if (t === eps) o.push(q | t << 7 | 1 << 15); }
      } else if (p === 2 || p === 6) {
        for (const d of p === 2 ? KNI : KIN) { const t = q + d; if (t & 0x88) continue; const x = B8[t] * s; if (x < 0 || !x && !caps) o.push(q | t << 7); }
        if (p === 6 && !caps) { const w = s > 0; if (cas & (w ? 1 : 4) && !B8[q + 1] && !B8[q + 2] && !att(q, -s) && !att(q + 1, -s)) o.push(q | q + 2 << 7 | 1 << 16); if (cas & (w ? 2 : 8) && !B8[q - 1] && !B8[q - 2] && !B8[q - 3] && !att(q, -s) && !att(q - 1, -s)) o.push(q | q - 2 << 7 | 1 << 16); }
      } else for (const d of p === 3 ? DIA : p === 4 ? STR : KIN) for (let t = q + d; !(t & 0x88); t += d) { const x = B8[t] * s; if (x > 0) break; if (x < 0) { o.push(q | t << 7); break; } if (!caps) o.push(q | t << 7); }
    }
    return o;
  }
  const CM = new Int8Array(128).fill(15); CM[0x74] = 12; CM[0x77] = 14; CM[0x70] = 13; CM[0x04] = 3; CM[0x07] = 11; CM[0x00] = 7;
  function mk(m) {
    const f = m & 127, t = m >> 7 & 127, p = B8[f], u = { m, c: B8[t], cas, eps, zl, zh, half };
    HK.push(zl); zl ^= ZC[cas]; if (eps >= 0) zl ^= ZE[eps];
    put(f, p); if (u.c) put(t, u.c); B8[f] = 0; const np = m >> 14 & 1 ? 5 * side : p; B8[t] = np; put(t, np);
    if (m >> 15 & 1) { const e = t + 16 * side; put(e, B8[e]); B8[e] = 0; }
    if (m >> 16 & 1) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1; put(a, B8[a]); B8[b] = B8[a]; B8[a] = 0; put(b, B8[b]); }
    if (p === 6) kw = t; else if (p === -6) kb = t; cas &= CM[f] & CM[t]; eps = m >> 17 & 1 ? f + t >> 1 : -1; half = u.c || p === side ? 0 : half + 1;
    zl ^= ZC[cas]; if (eps >= 0) zl ^= ZE[eps]; side = -side; zh ^= 0x5bd1e995; return u;
  }
  function umk(u) {
    const m = u.m, f = m & 127, t = m >> 7 & 127; side = -side; let p = B8[t]; if (m >> 14 & 1) p = side; B8[f] = p; B8[t] = u.c;
    if (m >> 15 & 1) B8[t + 16 * side] = -side;
    if (m >> 16 & 1) { const a = t > f ? t + 1 : t - 2, b = t > f ? t - 1 : t + 1; B8[a] = B8[b]; B8[b] = 0; }
    if (p === 6) kw = f; else if (p === -6) kb = f; cas = u.cas; eps = u.eps; zl = u.zl; zh = u.zh; half = u.half; HK.pop();
  }
  const PF = new Int8Array(20);
  function evC() {
    let mg = 0, eg = 0, ph = 0, wb = 0, bb = 0; PF.fill(0);
    for (let q = 0; q < 128; q++) { if (q & 0x88) { q += 7; continue; } const p = B8[q]; if (p === 1) PF[(q & 7) + 1]++; else if (p === -1) PF[(q & 7) + 11]++; }
    for (let q = 0; q < 128; q++) {
      if (q & 0x88) { q += 7; continue; } const p = B8[q]; if (!p) continue; const s = p > 0 ? 1 : -1, a = p * s, r = q >> 4, f = q & 7, i = s > 0 ? r * 8 + f : (7 - r) * 8 + f; let x, y;
      if (a === 6) { x = PSTM[6][i]; y = PSTM[7][i]; const d = -16 * s; for (let e = -1; e <= 1; e++) { const t = q + d + e; if (!(t & 0x88) && B8[t] === s) x += 9; } if (!PF[f + (s > 0 ? 1 : 11)]) x -= 18; }
      else {
        x = y = PVAL[a] + PSTM[a][i];
        if (a === 1) { const me = s > 0 ? 1 : 11, op = s > 0 ? 11 : 1; y = 115 + (6 - (i >> 3)) * 6; if (PF[f + me] > 1) { x -= 10; y -= 18; } if (!PF[f + me - 1] && !PF[f + me + 1]) { x -= 12; y -= 14; }
          let pass = true; if (PF[f + op] || PF[f + op - 1] || PF[f + op + 1]) for (let t = q - 16 * s; !(t & 0x88) && pass; t -= 16 * s) for (let e = -1; e <= 1; e++) if (!(t + e & 0x88) && B8[t + e] === -s) pass = false; if (pass) { const k = 6 - (i >> 3); x += k * k * 3; y += 12 + k * k * 7; } }
        else { ph += a === 5 ? 4 : a === 4 ? 2 : 1; if (a === 3) s > 0 ? wb++ : bb++;
          if (a === 4) { if (!PF[f + (s > 0 ? 1 : 11)]) x += PF[f + (s > 0 ? 11 : 1)] ? 12 : 24; if (i >> 3 === 1) { x += 12; y += 22; } }
          if (a >= 3) { let n = 0; for (const d of a === 3 ? DIA : a === 4 ? STR : KIN) for (let t = q + d; !(t & 0x88); t += d) { n++; if (B8[t]) break; } const v = a === 3 ? (n - 6) * 4 : a === 4 ? (n - 7) * 3 : n - 13; x += v; y += v; } } }
      mg += s * x; eg += s * y;
    }
    if (wb > 1) { mg += 28; eg += 45; } if (bb > 1) { mg -= 28; eg -= 45; } if (ph > 24) ph = 24;
    if (ph <= 8) { /* finale gagnante : repousser le roi adverse au bord et approcher le sien */ const w = eg > 150 ? 1 : eg < -150 ? -1 : 0; if (w) { const L = w > 0 ? kb : kw, r = L >> 4, f = L & 7, cd = Math.max(3 - r, r - 4) + Math.max(3 - f, f - 4), kd = Math.abs((kw >> 4) - (kb >> 4)) + Math.abs((kw & 7) - (kb & 7)); eg += w * (cd * 10 + (14 - kd) * 4); } }
    return side * ((mg * ph + eg * (24 - ph)) / 24 | 0) + 8;
  }
  let stop = 0, dead = false, nodes = 0; const HIS = new Int32Array(16384), KIL = new Int32Array(128);
  const chk = () => { if (!(++nodes & 1023) && now() > stop) dead = true; };
  function sortM(L, tt, ply) { const v = L.map((m) => { if (m === tt) return 1e9; const c = B8[m >> 7 & 127] * -side; if (c > 0) return 1e6 + c * 100 - B8[m & 127] * side; if (m >> 14 & 3) return 9e5; if (KIL[ply * 2] === m) return 8e5; if (KIL[ply * 2 + 1] === m) return 7e5; return HIS[m & 16383]; }); return L.map((_, i) => i).sort((a, b) => v[b] - v[a]).map((i) => L[i]); }
  function qs(a, b, ply) {
    chk(); if (dead) return 0; const e = evC(); if (e >= b) return e; let best = e; if (e > a) a = e; if (ply > 60) return e;
    for (const m of sortM(genM(true), 0, ply)) { if (!(m >> 14 & 1) && e + PVAL[Math.abs(B8[m >> 7 & 127])] + 180 < a) continue; const u = mk(m); if (att(side > 0 ? kb : kw, side)) { umk(u); continue; } const v = -qs(-b, -a, ply + 1); umk(u); if (v > best) { best = v; if (v > a) a = v; if (a >= b) break; } }
    return best;
  }
  function ab(d, a, b, ply, nul) {
    if (ply) { if (half >= 100) return 0; for (let i = HK.length - 2, n = 0; i >= 0 && n < half; i -= 2, n += 2) if (HK[i] === zl) return 0; }
    const ck = att(side > 0 ? kw : kb, -side); if (ck) d++; if (d <= 0 || ply > 50) return qs(a, b, ply); chk(); if (dead) return 0;
    const ix = (zl ^ zh) & TTN - 1; let tt = 0; if (TTK[ix] === zl) { tt = TTM[ix]; if (ply && TTD[ix] >= d && b - a < 2) { let s = TTS[ix]; if (s > 29000) s -= ply; else if (s < -29000) s += ply; const f = TTF[ix]; if (f === 0 || f === 1 && s >= b || f === 2 && s <= a) return s; } }
    if (nul && !ck && d >= 3 && b - a < 2 && evC() >= b) { let big = false; for (let q = 0; q < 128 && !big; q++) { if (q & 0x88) { q += 7; continue; } if (B8[q] * side > 1 && B8[q] * side < 6) big = true; } if (big) { const e0 = eps, z0 = zl, h0 = zh; HK.push(zl); if (eps >= 0) zl ^= ZE[eps]; eps = -1; side = -side; zh ^= 0x5bd1e995; zl ^= 0x3c6ef372; const v = -ab(d - 3 - (d > 6 ? 1 : 0), -b, 1 - b, ply + 1, false); side = -side; eps = e0; zl = z0; zh = h0; HK.pop(); if (dead) return 0; if (v >= b) return v > 29000 ? b : v; } }
    let best = -1e9, bm = 0, n = 0; const a0 = a;
    for (const m of sortM(genM(false), tt, ply)) {
      const cap = B8[m >> 7 & 127] || m >> 14 & 3, u = mk(m); if (att(side > 0 ? kb : kw, side)) { umk(u); continue; } n++; let v;
      if (n === 1) v = -ab(d - 1, -b, -a, ply + 1, true);
      else { let r = 0; if (d >= 3 && n > 3 && !cap && !ck) r = n > 12 ? 2 : 1; v = -ab(d - 1 - r, -a - 1, -a, ply + 1, true); if (v > a && r) v = -ab(d - 1, -a - 1, -a, ply + 1, true); if (v > a && v < b) v = -ab(d - 1, -b, -a, ply + 1, true); }
      umk(u); if (dead) return 0; if (v > best) { best = v; bm = m; if (v > a) { a = v; if (a >= b) { if (!cap) { if (KIL[ply * 2] !== m) { KIL[ply * 2 + 1] = KIL[ply * 2]; KIL[ply * 2] = m; } HIS[m & 16383] += d * d; } break; } } }
    }
    if (!n) return ck ? ply - 30000 : 0;
    TTK[ix] = zl; TTD[ix] = d; TTM[ix] = bm; TTF[ix] = best <= a0 ? 2 : best >= b ? 1 : 0; TTS[ix] = best > 29000 ? best + ply : best < -29000 ? best - ply : best; return best;
  }
  function chLoad(S) {
    B8.fill(0); zl = zh = 0; S.b.forEach((p, i) => { if (!p) return; const q = (i >> 3) * 16 + (i & 7), v = (PL.indexOf(p.t) + 1) * (p.c === "w" ? 1 : -1); B8[q] = v; put(q, v); if (v === 6) kw = q; if (v === -6) kb = q; });
    side = S.turn === "w" ? 1 : -1; cas = (S.cs.wK ? 1 : 0) | (S.cs.wQ ? 2 : 0) | (S.cs.bK ? 4 : 0) | (S.cs.bQ ? 8 : 0); eps = S.ep >= 0 ? (S.ep >> 3) * 16 + (S.ep & 7) : -1; half = S.half || 0; zl ^= ZC[cas]; if (eps >= 0) zl ^= ZE[eps]; if (side < 0) zh ^= 0x5bd1e995;
  }
  /* S = position de l'appli, past = positions deja vues dans la partie ; renvoie {f, t} en cases 0-63 */
  async function chess(S, past, opt) {
    opt = opt || {}; if (!TTK) { TTK = new Int32Array(TTN); TTD = new Int8Array(TTN); TTS = new Int32Array(TTN); TTM = new Int32Array(TTN); TTF = new Int8Array(TTN); }
    const seen = []; for (const p of past || []) { chLoad(p); seen.push(zl); } chLoad(S); HK.length = 0; HK.push(...seen); HIS.fill(0); KIL.fill(0); if (seen.length) half = Math.min(half, seen.length);
    let L = genM(false).filter((m) => { const u = mk(m), ok = !att(side > 0 ? kb : kw, side); umk(u); return ok; }); if (!L.length) return null; L = sortM(L, 0, 0);
    const t0 = now(), ms = opt.ms || 1800; let best = L[0], sc = 0, dp = 0; dead = false; let think = 0;
    if (L.length > 1) for (let d = 1; d <= (opt.depth || 30); d++) {
      let a = -1e9, bm = 0; const ord = [best].concat(L.filter((m) => m !== best));
      for (const m of ord) { stop = t0 + ms; const u = mk(m); let v; if (bm) { v = -ab(d - 1, -a - 1, -a, 1, true); if (!dead && v > a) v = -ab(d - 1, -1e9, -a, 1, true); } else v = -ab(d - 1, -1e9, 1e9, 1, true); umk(u); if (dead) break; if (v > a) { a = v; bm = m; } if (now() - think > 40) { await breathe(); think = now(); } }
      if (bm) { best = bm; sc = a; } if (dead) break; dp = d; if (Math.abs(a) > 29000 || now() - t0 > ms * 0.6) break;
    }
    const sq = (q) => (q >> 4) * 8 + (q & 7); return { f: sq(best & 127), t: sq(best >> 7 & 127), score: sc, depth: dp, nodes };
  }
  function perft(S, d) { chLoad(S); const go = (k) => { if (!k) return 1; let n = 0; for (const m of genM(false)) { const u = mk(m); if (!att(side > 0 ? kb : kw, side)) n += go(k - 1); umk(u); } return n; }; return go(d); }

  root.CATAI = { conv, aceFirst, reply, support: (hand, s) => support(mask(hand), SU.indexOf(s)), CAT, president, presGive, team4, contreeBid, beloteTake, solo, whistBid, whistAuc, reussite, tarot, tarotBid, tarotEcart, tarot, tarotBid, tarotEcart, rami, chess, _: { perft, TB2, id, mask, BID, setDD, bandit, pop, low1, bits, breathe, rnd } };
})(typeof window !== "undefined" ? window : globalThis);
