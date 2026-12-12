/* EasyCards : Huit américain, Blackjack, règles, blagues du mode Fun */
(function () {
  const SYM = { S: "♠︎", H: "♥︎", D: "♦︎", C: "♣︎" };
  const NAMEF = { S: "Pique", H: "Cœur", D: "Carreau", C: "Trèfle" };
  const LAB = { "2": "2", "3": "3", "4": "4", "5": "5", "6": "6", "7": "7", "8": "8", "9": "9", "10": "10", J: "V", Q: "D", K: "R", A: "A" };
  const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const SUITS = ["S", "H", "D", "C"];
  const NAMES = ["Toi", "Sarah", "Camille", "Lucas"];
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  const deck = (n = 1) => { const d = []; for (let k = 0; k < n; k++) for (const s of SUITS) for (const r of RANKS) d.push({ s, r }); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const red = (s) => s === "H" || s === "D";
  const card = (c, extra = "", attrs = "") => `<div class="xc ${red(c.s) ? "r" : ""} ${extra}" ${attrs}><div class="xi">${LAB[c.r]}<span>${SYM[c.s]}</span></div><div class="xb">${SYM[c.s]}</div></div>`;
  const back = (extra = "") => `<div class="xc xback ${extra}"></div>`;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Blagues du mode Fun (courtes, bon enfant) ---------- */
  const JOKES = [
    "J'ai pas de jeu… mais j'ai du style 😎",
    "Je bluffe pas, je réfléchis fort 🤔",
    "Ces cartes ont été mal mélangées, c'est sûr 🙄",
    "Mon jeu est tellement mauvais qu'il est bon 😅",
    "Attention, je suis en forme ce soir 💪",
    "Je joue avec le cœur… et un peu le carreau ♦",
    "Le roi m'a fait un clin d'œil 😉",
    "Encore une carte et je fais un château 🏰",
    "J'ai mis mes lunettes de chance 🕶️",
    "La dame de pique me boude 😤",
    "Je compte les cartes… sur mes doigts 🖐️",
    "Pas de panique, j'ai un plan. Enfin presque 😬",
    "C'est pas de la chance, c'est du talent 🍀",
    "Mon chat joue mieux que moi 🐱",
    "Quelqu'un a vu mon as ? Il est parti en vacances 🏖️",
    "Je garde mon joker pour mon anniversaire 🎂",
    "On dirait que les cartes m'aiment bien aujourd'hui 💘",
    "Je sens que ça va être ma tournée 🍹",
    "Si je perds, c'est la faute du mélange 🔀",
    "J'ai un jeu de rêve… j'ai dû m'endormir 😴",
    "Le valet est mon meilleur pote 🤝",
    "Trèfle à quatre feuilles en approche ☘️",
    "Je réfléchis… ne me pressez pas 🐢",
    "Allez, on accélère, mon café refroidit ☕",
    "Belle carte ! Je l'aurais jouée aussi… plus tard 😏",
    "Je suis un génie incompris 🧠",
    "Mes cartes ont le trac 😳",
    "Promis, la prochaine main est pour moi 🤞",
    "Ça sent la remontada 🚀",
    "Je fais semblant d'avoir un plan 🎭",
    "Mes cartes jouent à cache-cache 🙈",
    "On applaudit l'artiste 👏",
    "J'ai eu peur, mais j'ai fait semblant 😆",
    "Tu triches ou t'es juste très fort ? 😄",
    "Je vais le raconter à mamie 👵",
    "Pause pipi après cette donne 🚻",
    "C'est l'heure de la vengeance… gentille 😇",
    "Mon horoscope disait : pas de cœur aujourd'hui 🔮"
  ];
  window.SC_JOKES = JOKES;

  /* ---------- Règles et astuces ---------- */
  const RULES = {
    belote: ["Belote", "2 équipes de 2, 32 cartes. On prend à la retourne, puis chacun doit fournir la couleur demandée, couper s'il ne peut pas, et monter à l'atout si possible. Premier à 1000 points.", ["À l'atout, le Valet (20) et le 9 (14) sont les cartes reines.", "Belote-rebelote : Roi + Dame d'atout = 20 points bonus.", "Ne prends pas sans au moins Valet ou 9 d'atout et un As à côté."]],
    contree: ["Contrée", "Comme la belote, mais on annonce un contrat (80, 90… capot) et une couleur. Les adversaires peuvent contrer, le preneur surcontrer. Il faut réaliser au moins le contrat annoncé.", ["Annonce 80 avec Valet + 9 d'atout et un As.", "Monte de 10 par As que tu as en plus.", "Contre si tu tiens bien l'atout adverse."]],
    whist: ["Whist", "3 ou 4 joueurs, le nombre de cartes change à chaque donne (1, 2, 3… puis on redescend). Annonce combien de plis tu vas faire. Pile ce que tu as annoncé : 10 points par pli (10 aussi si tu annonces 0). Raté : −10 par pli d'écart.", ["Les As et Rois font presque toujours un pli.", "Annoncer 0 est souvent malin avec des petites cartes.", "Observe ce que les autres ont annoncé avant de jouer."]],
    barbu: ["Barbu", "8 contrats : pas de plis (−30 par pli), pas de cœurs (−30 par cœur), pas de dames (−50), pas de rois (−60), pas de Roi de cœur (le Barbu, −250), pas de dernier pli (−200), tout compte (tout à la fois) et la Réussite, où l'on gagne des points (+500 au premier). Le meilleur total gagne.", ["Débarrasse-toi vite de tes cartes dangereuses.", "Joue petit pour laisser les autres prendre les plis.", "À la Réussite, garde les cartes qui bloquent les autres."]],
    tarot: ["Tarot", "78 cartes avec 21 atouts et l'Excuse. Le preneur joue seul contre les autres. Il doit faire assez de points selon le nombre de bouts (1, 21, Excuse) qu'il a.", ["Prends avec au moins 2 bouts ou beaucoup d'atouts.", "Sauve ton Petit (le 1) en le jouant au bon moment.", "L'Excuse te permet de ne pas fournir une fois."]],
    president: ["Président", "Débarrasse-toi de tes cartes le plus vite possible. Pose une carte (ou une paire, un brelan…) plus forte que la précédente. Le 2 est la plus forte, les jokers remplacent n'importe quelle carte.", ["Garde tes 2 et jokers pour reprendre la main.", "Pose tes petites cartes en premier.", "Le squeeze : égalise pour faire sauter le joueur suivant."]],
    cinqrois: ["Rami Royal", "Rami à 5 couleurs (avec la couronne 👑). À chaque manche, forme des suites ou des groupes de cartes identiques pour poser toute ta main. 11 manches, le moins de points gagne.", ["Garde les jokers pour finir tes combinaisons.", "Pose vite tes grosses cartes pour limiter les points.", "Regarde ce que les autres ramassent dans la défausse."]],
    huit: ["Huit américain", "52 cartes. Pose une carte de la même couleur ou de la même valeur que celle du dessus. Le 8 change la couleur. Le 2 fait piocher 2 cartes et le 4 en fait piocher 4 : on peut les enchaîner (2 sur 2, 4 sur 2…) et le total s'additionne. Le Valet fait sauter le suivant, l'As change le sens. Le premier sans carte gagne la manche ; partie en 100 points (le moins de points gagne).", ["Garde tes 8 pour te sortir d'un mauvais pas.", "Garde un 2 ou un 4 pour renvoyer la pioche au suivant.", "Choisis la couleur dont tu as le plus de cartes."]],
    blackjack: ["Blackjack", "Approche-toi de 21 sans dépasser. Figures = 10, As = 1 ou 11. Le croupier tire jusqu'à 17. Blackjack (As + figure) payé 3 pour 2. Tu peux tirer, rester, doubler ta mise sur tes 2 premières cartes, ou abandonner : tu récupères alors la moitié de ta mise.", ["Reste à partir de 17.", "Double sur 10 ou 11 si le croupier montre une petite carte.", "Abandonne avec 15 ou 16 si le croupier montre un 10 ou un As."]]
  };
  window.SC_rulesData = (mode) => { const R = RULES[mode]; return R ? { t: R[0], r: R[1], tips: R[2] } : null; };
  window.SC_rulesHTML = (mode) => {
    const R = RULES[mode]; if (!R) return "<h2>Règles</h2><p>Bientôt disponible.</p>";
    return `<h2>📖 ${R[0]}</h2><p>${R[1]}</p><p style="font-weight:700;margin-bottom:4px">Astuces</p><ul style="margin:0 0 12px 18px;padding:0;line-height:1.5">${R[2].map((t) => `<li>${t}</li>`).join("")}</ul>`;
  };

  /* ---------- Styles ---------- */
  const css = document.createElement("style");
  css.textContent = `
#xg{position:fixed;inset:0;z-index:9999;display:none;flex-direction:column;align-items:center;background:rgba(4,14,34,.55);color:#fff;font-family:Sora,system-ui,sans-serif;overflow:hidden;padding:env(safe-area-inset-top) 8px env(safe-area-inset-bottom)}
#xg.on{display:flex}
body.xgon #app{visibility:hidden}
body.day #xg{background:rgba(255,255,255,.12)}
body.day #xg .xopp div{background:rgba(0,40,70,.45)}
#xg .xtop{width:100%;max-width:520px;display:flex;align-items:center;gap:8px;padding:8px 2px}
#xg .xtop b{flex:1;font-size:17px;color:#ffc93c}
#xg .xbtn{border:0;border-radius:12px;padding:10px 14px;font:600 14px Sora,system-ui,sans-serif;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}
#xg .xbtn.main{background:linear-gradient(#ffd45c,#f2b52a);color:#2a1d00}
#xg .xbtn:disabled{opacity:.35}
#xg .xarea{width:100%;max-width:520px;flex:1;display:flex;flex-direction:column;gap:8px;overflow:auto;padding-bottom:10px}
#xg .xrow{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;align-items:center}
#xg .xlab{text-align:center;font-size:13px;opacity:.85}
#xg .xmsg{text-align:center;font-weight:700;min-height:22px;color:#ffe08a}
#xg .xbub{text-align:center;font-size:13px;min-height:18px;color:#bfe3ff;font-style:italic}
#xg .xc{position:relative;display:inline-block;width:var(--w,54px);height:calc(var(--w,54px)*1.42);border-radius:8px;background:#fffdf7;color:#1b2333;font-weight:800;box-shadow:0 3px 8px rgba(0,0,0,.35);flex:0 0 auto}
#xg .xc.r{color:#e0414b}
#xg .xc .xi{position:absolute;left:5px;top:3px;font-size:calc(var(--w,54px)*.3);line-height:1;text-align:center}
#xg .xc .xi span{display:block;font-size:.85em}
#xg .xc .xb{position:absolute;right:5px;bottom:3px;font-size:calc(var(--w,54px)*.42)}
#xg .xc.xback{background:repeating-linear-gradient(45deg,#2f6fb3 0 6px,#255d99 6px 12px);border:3px solid #fff}
#xg .xc.play{cursor:pointer;outline:3px solid #ffc93c;transform:translateY(-6px)}
#xg .xc.dim{filter:brightness(.6)}
#xg .xhand{gap:4px}
#xg .xopp{display:flex;justify-content:space-around;width:100%}
#xg .xopp div{text-align:center;font-size:13px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.08)}
#xg .xopp div.turn{background:rgba(255,201,60,.35)}
#xg .xchips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#xg .xchip{width:52px;height:52px;border-radius:50%;border:4px dashed #fff;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff}
#xg .xdlg{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:2}
#xg .xdlg>div{background:#12304d;border-radius:16px;padding:16px;max-width:340px;width:90%;text-align:center}
`;
  document.head.appendChild(css);
  const root = document.createElement("div"); root.id = "xg"; document.body.appendChild(root);

  let EXIT = () => {}, STATS = () => {}, LVL = 1, RUN = 0;
  function shell(title) {
    root.innerHTML = `<div class="xtop"><button class="xbtn" id="xq">← Menu</button><b>${title}</b><button class="xbtn" id="xr">📖</button></div><div class="xarea" id="xa"></div>`;
    root.querySelector("#xq").onclick = () => { RUN++; root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); };
    root.querySelector("#xr").onclick = () => dlg(window.SC_rulesHTML(curMode), [["OK", () => {}]]);
    root.classList.add("on"); document.body.classList.add("xgon");
    return root.querySelector("#xa");
  }
  function dlg(html, btns) {
    const d = document.createElement("div"); d.className = "xdlg";
    d.innerHTML = `<div>${html}<div class="xrow" style="margin-top:10px">${btns.map((b, i) => `<button class="xbtn ${i === btns.length - 1 ? "main" : ""}" data-i="${i}">${b[0]}</button>`).join("")}</div></div>`;
    root.appendChild(d);
    d.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { d.remove(); btns[+b.dataset.i][1](); });
  }
  let curMode = "";

  /* ================= HUIT AMÉRICAIN ================= */
  const PTS8 = (c) => c.r === "8" ? 50 : ["J", "Q", "K"].includes(c.r) ? 10 : c.r === "A" ? 1 : +c.r;
  function startHuit() {
    const run = ++RUN; const A = shell("Huit américain");
    const N = 4; let scores = [0, 0, 0, 0];
    const H = { hands: [], pile: [], draw: [], suit: "S", dir: 1, turn: 0, pend: 0 };
    function newRound(starter) {
      const d = deck(); H.hands = [0, 1, 2, 3].map(() => d.splice(0, 7));
      let top; do { top = d.shift(); if (["8", "2", "4", "J", "A"].includes(top.r)) d.push(top); else break; } while (true);
      H.pile = [top]; H.draw = d; H.suit = top.s; H.dir = 1; H.turn = starter; H.msg = ""; H.pend = 0;
      render(); loop();
    }
    const top = () => H.pile[H.pile.length - 1];
    const ok = (c) => H.pend > 0 ? (c.r === "2" || c.r === "4") : (c.r === "8" || c.s === H.suit || c.r === top().r);
    function drawOne(p) { if (!H.draw.length) { const t = H.pile.pop(); H.draw = H.pile; H.pile = [t]; for (let i = H.draw.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [H.draw[i], H.draw[j]] = [H.draw[j], H.draw[i]]; } } const c = H.draw.shift(); if (c) H.hands[p].push(c); return c; }
    const nxt = (p, k = 1) => ((p + H.dir * k) % N + N) % N;
    function render(playable) {
      if (run !== RUN) return;
      const opp = [1, 2, 3].map((p) => `<div class="${H.turn === p ? "turn" : ""}">${NAMES[p]}<br><b>${H.hands[p].length}</b> carte${H.hands[p].length > 1 ? "s" : ""}<br><small>${scores[p]} pts</small></div>`).join("");
      A.innerHTML = `<div class="xopp">${opp}</div>
      <div class="xbub" id="xbub">${H.bub || ""}</div>
      <div class="xrow" style="margin:6px 0">${back("")}<span style="width:14px"></span>${card(top(), "", 'style="--w:70px"')}</div>
      <div class="xlab">Couleur demandée : <b style="color:${red(H.suit) ? "#ff8a8a" : "#fff"}">${SYM[H.suit]} ${NAMEF[H.suit]}</b> · sens ${H.dir === 1 ? "↻" : "↺"}</div>
      <div class="xmsg">${H.msg || ""}</div>
      <div class="xrow xhand" id="xh">${H.hands[0].map((c, i) => card(c, playable ? (ok(c) ? "play" : "dim") : "", `data-i="${i}" style="--w:${H.hands[0].length > 10 ? 44 : 54}px"`)).join("")}</div>
      <div class="xrow"><button class="xbtn" id="xdraw" ${playable ? "" : "disabled"}>${H.pend > 0 && H.turn === 0 ? "Piocher " + H.pend + " cartes" : "Piocher"}</button></div>
      <div class="xlab">Toi : ${scores[0]} pts · partie en 100 points</div>`;
      if (playable) {
        A.querySelectorAll(".xc.play").forEach((el) => el.onclick = () => humanPlay(+el.dataset.i));
        A.querySelector("#xdraw").onclick = humanDraw;
      }
    }
    let resolveHuman = null;
    function humanPlay(i) { const c = H.hands[0][i]; if (!ok(c)) return; H.hands[0].splice(i, 1); if (c.r === "8" && H.hands[0].length) { dlg("<p><b>Quelle couleur ?</b></p>", SUITS.map((s) => [SYM[s] + " " + NAMEF[s], () => resolveHuman({ c, suit: s })])); } else resolveHuman({ c, suit: c.s }); }
    function humanDraw() { if (H.pend > 0) { const n = H.pend; for (let k = 0; k < n; k++) drawOne(0); H.pend = 0; H.bub = `Tu pioches ${n} cartes.`; resolveHuman({ penalty: true }); return; } const c = drawOne(0); H.msg = "Tu pioches."; if (c && ok(c)) { render(true); A.querySelector("#xdraw").textContent = "Passer"; A.querySelector("#xdraw").onclick = () => resolveHuman(null); } else resolveHuman(null); }
    function bestSuit(hand) { const n = { S: 0, H: 0, D: 0, C: 0 }; hand.forEach((c) => { if (c.r !== "8") n[c.s]++; }); return SUITS.reduce((a, b) => n[b] > n[a] ? b : a, "S"); }
    function botChoose(p) {
      const hand = H.hands[p]; const legal = hand.filter(ok); if (!legal.length) return null;
      if (LVL === 0) { const c = rand(legal); return { c, suit: c.r === "8" ? rand(SUITS) : c.s }; }
      const nextLen = H.hands[nxt(p)].length;
      const non8 = legal.filter((c) => c.r !== "8");
      let pick;
      const attack = non8.filter((c) => c.r === "2" || c.r === "4" || c.r === "J");
      if (attack.length && (nextLen <= 2 || LVL >= 2 || Math.random() < 0.4)) pick = attack[0];
      if (!pick && non8.length) { const cnt = (s) => hand.filter((x) => x.s === s).length; non8.sort((a, b) => cnt(b.s) - cnt(a.s) || PTS8(b) - PTS8(a)); pick = non8[0]; }
      if (!pick) pick = legal[0];
      return { c: pick, suit: pick.r === "8" ? bestSuit(hand.filter((x) => x !== pick)) : pick.s };
    }
    async function loop() {
      while (run === RUN) {
        const p = H.turn; render(p === 0 && true);
        let mv;
        if (p === 0) {
          if (H.pend > 0 && !H.hands[0].some(ok)) { H.msg = `Tu dois piocher ${H.pend} cartes !`; render(true); }
          else if (H.pend > 0) { H.msg = `+${H.pend} cartes pour toi… sauf si tu poses un 2 ou un 4 !`; render(true); }
          else if (!H.hands[0].some(ok)) { H.msg = "Aucune carte jouable : pioche !"; render(true); A.querySelectorAll(".xc").forEach((e) => e.classList.remove("play")); }
          mv = await new Promise((r) => resolveHuman = r);
        } else {
          await wait(700);
          mv = botChoose(p);
          if (!mv && H.pend > 0) { const n = H.pend; for (let k = 0; k < n; k++) drawOne(p); H.pend = 0; H.bub = `${NAMES[p]} pioche ${n} cartes 😵`; mv = { penalty: true }; }
          if (!mv) { const c = drawOne(p); H.bub = `${NAMES[p]} pioche.`; if (c && ok(c) && LVL > 0) { H.hands[p].pop(); mv = { c, suit: c.r === "8" ? bestSuit(H.hands[p]) : c.s }; } }
          else H.hands[p].splice(H.hands[p].indexOf(mv.c), 1);
        }
        if (run !== RUN) return;
        let skip = 1; H.msg = "";
        if (mv && mv.penalty) mv = null;
        else if (mv) {
          H.pile.push(mv.c); H.suit = mv.suit;
          const who = p === 0 ? "Tu joues" : NAMES[p] + " joue";
          H.bub = `${who} ${LAB[mv.c.r]}${SYM[mv.c.s]}${mv.c.r === "8" ? " et demande " + NAMEF[mv.suit] : ""}.`;
          if (H.hands[p].length === 1 && p !== 0) H.bub += " Plus qu'une carte !";
          if (mv.c.r === "A") H.dir *= -1;
          if (mv.c.r === "J") { skip = 2; H.bub += ` ${NAMES[nxt(p)]} saute son tour.`; }
          if (mv.c.r === "2" || mv.c.r === "4") { H.pend += +mv.c.r; const v = nxt(p); H.bub += ` ${v === 0 ? "Tu dois" : NAMES[v] + " doit"} piocher ${H.pend} cartes… ou poser un 2 ou un 4 !`; }
          if (LVL === 3 && p !== 0 && Math.random() < 0.35) H.bub += " « " + rand(JOKES) + " »";
          if (!H.hands[p].length) return endRound(p);
        }
        H.turn = nxt(p, skip);
      }
    }
    function endRound(w) {
      const pen = H.hands.map((h) => h.reduce((a, c) => a + PTS8(c), 0));
      scores = scores.map((s, i) => s + pen[i]);
      const over = scores.some((s) => s >= 100);
      const lines = [0, 1, 2, 3].map((i) => `${NAMES[i]} : +${pen[i]} → <b>${scores[i]}</b>`).join("<br>");
      render(false);
      if (over) {
        const best = Math.min(...scores), win = scores[0] === best;
        STATS(win);
        dlg(`<h3>${win ? "🏆 Tu gagnes la partie !" : "Partie terminée"}</h3><p>${lines}</p>`, [["Menu", () => { RUN++; root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); }], ["Rejouer", () => { const C = window.SC_CORE; if (C && C.P.tokens < 10) { RUN++; root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); return; } if (C) { C.P.tokens -= 10; C.save(); } scores = [0, 0, 0, 0]; newRound(0); }]]);
      } else dlg(`<h3>${w === 0 ? "🎉 Tu as posé toutes tes cartes !" : NAMES[w] + " a fini la manche"}</h3><p>${lines}</p>`, [["Manche suivante", () => newRound((w + 1) % N)]]);
    }
    newRound(0);
  }

  /* ================= BLACKJACK ================= */
  function startBJ() {
    const run = ++RUN; const A = shell("Blackjack");
    const CORE = window.SC_CORE; let bank = CORE ? CORE.P.tokens : 100;
    const save = () => { if (CORE) { CORE.P.tokens = bank; CORE.save(); } };
    let shoe = deck(6), bet = 0, me = [], dl = [], phase = "bet", msg = "Choisis ta mise", first = true, doubled = false;
    const val = (c) => c.r === "A" ? 11 : ["J", "Q", "K", "10"].includes(c.r) ? 10 : +c.r;
    const score = (h) => { let t = h.reduce((a, c) => a + val(c), 0), a = h.filter((c) => c.r === "A").length; while (t > 21 && a) { t -= 10; a--; } return t; };
    const bj = (h) => h.length === 2 && score(h) === 21;
    const take = () => { if (shoe.length < 60) shoe = deck(6); return shoe.shift(); };
    function render() {
      if (run !== RUN) return;
      const showD = phase === "bet" || phase === "done";
      A.innerHTML = `<div class="xlab">Croupier ${showD && dl.length ? "· <b>" + score(dl) + "</b>" : ""}</div>
      <div class="xrow" style="min-height:80px">${dl.map((c, i) => i === 1 && !showD ? back("") : card(c, "", 'style="--w:60px"')).join("")}</div>
      <div class="xmsg">${msg}</div>
      <div class="xrow" style="min-height:80px">${me.map((c) => card(c, "", 'style="--w:60px"')).join("")}</div>
      <div class="xlab">${me.length ? "Toi · <b>" + score(me) + "</b> · " : ""}Mise : <b>${bet}</b> · Jetons : <b>${bank}</b> 🪙</div>
      ${phase === "bet" ? `<div class="xchips">${[10, 25, 50, 100].map((v, i) => `<div class="xchip" data-v="${v}" style="background:${["#2f7d4f", "#2f5fb3", "#b33a3a", "#222"][i]}">${v}</div>`).join("")}</div>
      <div class="xrow"><button class="xbtn" id="xclr">Effacer</button><button class="xbtn main" id="xdeal" ${bet ? "" : "disabled"}>Distribuer</button></div>` :
        phase === "play" ? `<div class="xrow"><button class="xbtn main" id="xhit">Tirer</button><button class="xbtn" id="xst">Rester</button><button class="xbtn" id="xdb" ${first && bank >= bet ? "" : "disabled"}>Doubler</button><button class="xbtn" id="xsur" ${first ? "" : "disabled"}>Abandonner</button></div><div class="xlab">Abandonner = tu récupères la moitié de ta mise</div>` :
        `<div class="xrow"><button class="xbtn main" id="xnew">Nouvelle main</button></div>`}`;
      A.querySelectorAll(".xchip").forEach((c) => c.onclick = () => { const v = +c.dataset.v; if (bank >= v) { bank -= v; bet += v; save(); render(); } });
      const on = (id, f) => { const e = A.querySelector(id); if (e) e.onclick = f; };
      on("#xclr", () => { bank += bet; bet = 0; save(); render(); });
      on("#xdeal", deal); on("#xhit", hit); on("#xst", stand); on("#xdb", dbl); on("#xsur", surrender);
      on("#xnew", () => { me = []; dl = []; bet = 0; phase = "bet"; msg = "Choisis ta mise"; if (bank < 10) msg = "Plus assez de jetons : reviens demain pour tes 30 jetons gratuits 🪙"; render(); });
    }
    function deal() { me = [take(), take()]; dl = [take(), take()]; first = true; doubled = false; phase = "play"; msg = ""; if (LVL === 3) msg = "Croupier : « " + rand(JOKES) + " »"; if (bj(me) || bj(dl)) return finish(); render(); }
    function hit() { me.push(take()); first = false; if (score(me) > 21) return finish(); if (score(me) === 21) return stand(); render(); }
    function dbl() { bank -= bet; bet *= 2; doubled = true; save(); me.push(take()); first = false; if (score(me) > 21) return finish(); stand(); }
    function surrender() { const back = Math.floor(bet / 2); bank += back; save(); phase = "done"; msg = `Abandon : tu récupères ${back} jetons.`; STATS(false); render(); }
    async function stand() { phase = "dealer"; render(); while (score(dl) < 17) { await wait(600); if (run !== RUN) return; dl.push(take()); render(); } finish(); }
    function finish() {
      const m = score(me), d = score(dl); let gain = 0, win = false;
      if (m > 21) msg = "Tu dépasses 21… perdu 😬";
      else if (bj(me) && !bj(dl)) { gain = Math.floor(bet * 2.5); msg = "BLACKJACK ! 🎉"; win = true; }
      else if (bj(dl) && !bj(me)) msg = "Blackjack du croupier…";
      else if (d > 21) { gain = bet * 2; msg = "Le croupier saute ! Gagné 🎉"; win = true; }
      else if (m > d) { gain = bet * 2; msg = "Gagné ! 🎉"; win = true; }
      else if (m === d) { gain = bet; msg = "Égalité, mise rendue."; }
      else msg = "Le croupier gagne.";
      bank += gain; save(); phase = "done"; STATS(win); render();
    }
    render();
  }

  window.SCX = {
    modes: ["huit", "blackjack"],
    start(mode, lvl, exit, stats) { curMode = mode; LVL = lvl; EXIT = exit || (() => {}); STATS = stats || (() => {}); (mode === "huit" ? startHuit : startBJ)(); }
  };
})();


/* ===================== EasyCards : récompenses, XP, animations, règles ===================== */
(function () {
  const C = () => window.SC_CORE;
  const LVBASE = 200, LVGROW = 1.25;
  const floorXp = (n) => { let t = 0, need = LVBASE; for (let i = 0; i < n; i++) { t += need; need = Math.round(need * LVGROW); } return t; };
  /* ---------- sons ---------- */
  let AC = null;
  const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; } catch (e) { return null; } };
  const sndOn = () => { try { const g = C() && C().G(); return !g || g.snd !== false; } catch (e) { return true; } };
  function note(f, t0, d, type = "triangle", vol = 0.12, glideTo = null, vib = 0) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glideTo) o.frequency.linearRampToValueAtTime(glideTo, t + d);
    if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d);
    const fl = a.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1800;
    o.connect(fl); fl.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05);
  }
  function fanfare() { if (!sndOn()) return; [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.38]].forEach(([f, t]) => note(f, t, 0.18, "triangle", 0.13)); note(1047, 0.56, 0.5, "triangle", 0.12); note(784, 0.56, 0.5, "sine", 0.06); }
  /* trompette triste « wah wah wah waaah » (son synthétisé, original) */
  function sadTrombone() { if (!sndOn()) return; [[294, 0, 0.42], [277, 0.45, 0.42], [262, 0.9, 0.42]].forEach(([f, t, d]) => note(f, t, d, "sawtooth", 0.09, f * 0.985)); note(247, 1.35, 1.3, "sawtooth", 0.1, 240, 5); }
  function coinSnd() { if (!sndOn()) return; note(988, 0, 0.08, "square", 0.05); note(1319, 0.08, 0.25, "square", 0.05); }
  function rocketSnd() { if (!sndOn()) return; note(180, 0, 1.4, "sawtooth", 0.05, 900); }
  /* ---------- styles ---------- */
  const st = document.createElement("style");
  st.textContent = `
#xcel{position:fixed;inset:0;z-index:10050;pointer-events:none;display:flex;align-items:center;justify-content:center;flex-direction:column}
#xcel canvas{position:absolute;inset:0;width:100%;height:100%}
#xcel .cat{position:relative;width:150px;height:150px;border-radius:34px;background:url(icon-512.png) center/cover;box-shadow:0 10px 40px rgba(0,0,0,.45),0 0 0 4px #ffd45c}
#xcel .bub{position:relative;margin-top:14px;background:#fff;color:#1b2333;font:800 22px Sora,system-ui,sans-serif;padding:10px 18px;border-radius:18px;box-shadow:0 6px 20px rgba(0,0,0,.3);animation:xpop .35s ease-out both .15s}
#xcel .emo{position:absolute;right:-18px;top:-18px;font-size:46px;animation:xpop .3s ease-out both .25s}
#xcel .tok{margin-top:8px;font:700 16px Sora,system-ui,sans-serif;color:#ffe08a;text-shadow:0 2px 6px rgba(0,0,0,.6)}
@keyframes xpop{0%{transform:scale(0)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes xwink{0%{transform:scale(.2) rotate(-12deg)}40%{transform:scale(1.12) rotate(6deg)}60%{transform:scale(.96) rotate(-3deg)}100%{transform:scale(1) rotate(0)}}
@keyframes xjump{0%,100%{transform:translateY(0)}30%{transform:translateY(-60px) rotate(-8deg)}55%{transform:translateY(0)}75%{transform:translateY(-22px) rotate(5deg)}}
@keyframes xspin{0%{transform:scale(.3) rotate(-360deg)}100%{transform:scale(1) rotate(0)}}
@keyframes xdance{0%,100%{transform:rotate(0)}25%{transform:rotate(-12deg) scale(1.05)}75%{transform:rotate(12deg) scale(1.05)}}
@keyframes xzoom{0%{transform:scale(3);opacity:0}60%{transform:scale(.9);opacity:1}100%{transform:scale(1)}}
@keyframes xsad{0%{transform:translateY(-30px);opacity:0}100%{transform:translateY(0) rotate(-10deg);opacity:1}}
@keyframes xshrink{0%{transform:scale(1.1)}100%{transform:scale(.72) rotate(8deg)}}
@keyframes xfall{0%{transform:translateY(-120vh) rotate(-30deg)}60%{transform:translateY(0) rotate(10deg)}80%{transform:translateY(-25px)}100%{transform:translateY(0) rotate(-6deg)}}
@keyframes xshake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-10px)}40%,80%{transform:translateX(10px)}}
@keyframes xdroop{0%{transform:rotate(0)}100%{transform:rotate(-16deg) translateY(10px)}}
@keyframes xtear{0%{transform:translateY(0);opacity:1}100%{transform:translateY(60px);opacity:0}}
@keyframes xrocket{0%{transform:translate(-60vw,40vh) rotate(-35deg) scale(.6)}100%{transform:translate(60vw,-50vh) rotate(-35deg) scale(1.1)}}
#xcel .rocket{position:absolute;font-size:70px;animation:xrocket 1.8s ease-in both}
#xcel .rocket .cat{width:80px;height:80px;border-radius:20px;display:inline-block;vertical-align:middle;box-shadow:0 0 0 3px #ffd45c}
#xcel .grey{position:absolute;inset:0;background:rgba(40,50,70,.45);animation:xpop .3s both}
#xparch{position:fixed;inset:0;z-index:10040;display:flex;align-items:center;justify-content:center;background:rgba(5,15,35,.6);padding:16px}
#xparch .pp{max-width:420px;width:100%;max-height:88vh;overflow:auto;background:linear-gradient(#f8ecc8,#f1dca6);color:#3a2a10;border-radius:14px;padding:18px 18px 14px;box-shadow:0 12px 40px rgba(0,0,0,.5),inset 0 0 40px rgba(150,110,40,.35);font:15px/1.45 Sora,system-ui,sans-serif;border:2px solid #c9a35a;animation:xpop .3s both}
#xparch h2{margin:0 0 8px;font-size:22px;display:flex;align-items:center;gap:8px;color:#5a3a0a}
#xparch .tip{display:flex;gap:10px;align-items:flex-start;background:rgba(255,255,255,.55);border-radius:12px;padding:8px 10px;margin:8px 0}
#xparch .tip i{flex:none;width:38px;height:38px;border-radius:10px;background:url(icon-192.png) center/cover}
#xparch button{width:100%;margin-top:10px;border:0;border-radius:12px;padding:12px;font:700 16px Sora,system-ui,sans-serif;background:linear-gradient(#ffd45c,#f2b52a);color:#2a1d00;cursor:pointer}
#xparch label{display:flex;gap:8px;align-items:center;font-size:13px;margin-top:8px;opacity:.85}
`;
  document.head.appendChild(st);
  /* ---------- feux d'artifice modernes (traînées lumineuses) ---------- */
  function fireworks(cv, dur, coins) {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
    cv.width = w * d; cv.height = h * d; const c = cv.getContext("2d"); c.scale(d, d);
    const pal = [["#ffd45c", "#fff3b0"], ["#ff5fa2", "#ffc1dc"], ["#5fe0ff", "#d6f7ff"], ["#8b7cf6", "#e0dbff"], ["#5fff9e", "#d9ffe8"]];
    const ps = [], rk = []; const t0 = performance.now(); let n = 0;
    const launch = () => { rk.push({ x: w * (0.15 + Math.random() * 0.7), y: h, vy: -(h * 0.018 + Math.random() * 3), ty: h * (0.15 + Math.random() * 0.3), p: pal[Math.floor(Math.random() * pal.length)] }); };
    const burst = (r) => { const k = 90; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283, v = 2.2 + Math.random() * 3.6; ps.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: Math.random() < 0.3 ? r.p[1] : r.p[0] }); } };
    const step = (now) => {
      const t = now - t0;
      while (n < 6 && t > n * 220) { launch(); n++; }
      c.globalCompositeOperation = "destination-out"; c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      for (const r of rk) { if (r.done) continue; r.y += r.vy; c.fillStyle = "#fff"; c.beginPath(); c.arc(r.x, r.y, 2.2, 0, 7); c.fill(); if (r.y <= r.ty) { r.done = true; burst(r); } }
      for (const p of ps) { if (p.l <= 0) continue; p.px = p.x; p.py = p.y; p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.98; p.vy *= 0.98; p.l -= 0.012; c.strokeStyle = p.c; c.globalAlpha = Math.max(0, p.l); c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.px, p.py); c.lineTo(p.x, p.y); c.stroke(); }
      if (coins) for (const k of coins) { k.y += k.v; k.r += 0.1; c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#f2b52a"; c.beginPath(); c.ellipse(k.x, k.y, 11 * Math.abs(Math.cos(k.r)) + 2, 11, 0, 0, 7); c.fill(); c.globalCompositeOperation = "lighter"; }
      c.globalAlpha = 1;
      if (t < dur) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function confetti(cv, dur) {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; const c = cv.getContext("2d"); c.scale(d, d);
    const cols = ["#ffd45c", "#ff5fa2", "#5fe0ff", "#8b7cf6", "#5fff9e", "#ff8a3d"]; const P = []; for (let i = 0; i < 160; i++) P.push({ x: Math.random() * w, y: -Math.random() * h * 0.6, v: 2 + Math.random() * 3, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[i % cols.length], sw: Math.random() * 6 });
    const t0 = performance.now(); const step = (now) => { c.clearRect(0, 0, w, h); for (const p of P) { p.y += p.v; p.r += p.vr; p.sw += 0.05; c.save(); c.translate(p.x + Math.sin(p.sw) * 12, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); } if (now - t0 < dur) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  function rain(cv, dur) {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; const c = cv.getContext("2d"); c.scale(d, d);
    const D = []; for (let i = 0; i < 120; i++) D.push({ x: Math.random() * w, y: Math.random() * -h, v: 8 + Math.random() * 6 });
    const t0 = performance.now(); const step = (now) => { c.clearRect(0, 0, w, h); c.strokeStyle = "rgba(170,200,255,.6)"; c.lineWidth = 1.5; for (const p of D) { p.y += p.v; if (p.y > h) p.y = -20; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 2, p.y + 14); c.stroke(); } if (now - t0 < dur) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const WIN = [
    { a: "xwink .9s", emo: "😉", txt: "Bien joué !", fx: "fw" },
    { a: "xjump 1.1s", emo: "🎉", txt: "Bravo champion !", fx: "conf" },
    { a: "xzoom .8s", emo: "💰", txt: "Jackpot !", fx: "coins" },
    { a: "xspin .9s", emo: "🏆", txt: "Victoire !", fx: "fw" },
    { a: "xdance .5s 3", emo: "😎", txt: "Trop fort !", fx: "conf" }
  ];
  const LOSE = [
    { a: "xsad .8s", emo: "😿", txt: "Miaou…", fx: "" },
    { a: "xdroop 1s", emo: "🌧️", txt: "Miaou… dommage", fx: "rain" },
    { a: "xshrink 1s", emo: "💧", txt: "Miaou… la prochaine fois !", fx: "" },
    { a: "xfall 1s", emo: "🙀", txt: "Aïe, miaou…", fx: "" },
    { a: "xshake .6s", emo: "😾", txt: "Miaou ! Revanche ?", fx: "grey" }
  ];
  function celebrate(win, tok, rocket) {
    if (document.getElementById("xcel")) document.getElementById("xcel").remove();
    const box = document.createElement("div"); box.id = "xcel"; document.body.appendChild(box);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = win ? rnd(WIN) : rnd(LOSE);
    const cv = document.createElement("canvas"); box.appendChild(cv);
    if (v.fx === "grey") { const g = document.createElement("div"); g.className = "grey"; box.appendChild(g); }
    const cat = document.createElement("div"); cat.className = "cat"; if (!reduce) cat.style.animation = v.a + " ease-out both"; if (!win) cat.style.filter = "saturate(.55) brightness(.9)";
    cat.innerHTML = `<span class="emo">${v.emo}</span>`; box.appendChild(cat);
    const b = document.createElement("div"); b.className = "bub"; b.textContent = v.txt; box.appendChild(b);
    if (tok) { const t = document.createElement("div"); t.className = "tok"; t.textContent = `+${tok} jetons 🪙`; box.appendChild(t); }
    if (!reduce) {
      if (v.fx === "fw") fireworks(cv, 2400);
      else if (v.fx === "conf") confetti(cv, 2400);
      else if (v.fx === "coins") fireworks(cv, 2400, Array.from({ length: 40 }, () => ({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight, v: 4 + Math.random() * 4, r: Math.random() * 6 })));
      else if (v.fx === "rain") rain(cv, 2400);
    }
    if (win) { fanfare(); if (tok) setTimeout(coinSnd, 500); } else sadTrombone();
    let life = 2600;
    if (rocket) {
      life = 4600;
      setTimeout(() => {
        cat.style.opacity = "0"; b.textContent = "To the moon ! 🚀 +10 jetons bonus"; b.style.animation = "xpop .35s both";
        const r = document.createElement("div"); r.className = "rocket"; r.innerHTML = `<span class="cat"></span>🚀`; box.appendChild(r); rocketSnd();
        setTimeout(coinSnd, 1500);
      }, 2200);
    }
    box.style.pointerEvents = "auto"; box.onclick = () => box.remove();
    setTimeout(() => box.remove(), life);
  }
  window.SC_celebrate = celebrate;
  /* ---------- fin de partie : jetons + XP ---------- */
  window.SC_END = function (win, team) {
    const core = C(); if (!core) return { xp: 0, tok: 0 };
    const P = core.P;
    P.games = (P.games || 0) + 1; if (win) P.wins = (P.wins || 0) + 1;
    const before = core.level().i;
    let xp = win ? 60 : -20;
    const floor = floorXp(Math.max(P.lvlMax || 0, before));
    if (P.xp + xp < floor) xp = floor - P.xp;
    P.xp += xp;
    let tok = win ? (team ? 18 : 20) : 0;
    const rocket = win && Math.random() < 0.1;
    if (rocket) tok += 10;
    P.tokens += tok;
    P.lvlMax = Math.max(P.lvlMax || 0, core.level().i);
    core.save();
    celebrate(win, tok, rocket);
    return { xp, tok, rocket };
  };
  /* ---------- bonus par niveau ---------- */
  const PERKS = [[2, "🎴 Choisir le dos de tes cartes", 1], [3, "📸 Mettre une photo de profil", 1], [4, "🎨 Choisir la couleur du tapis", 1], [5, "💬 Écrire dans le chat des tables", 1], [6, "😄 Envoyer des émojis en partie", 1], [8, "🪙 Bonus quotidien +10 jetons", 1], [10, "🤖 Choisir le nom des joueurs IA", 1], [12, "🏅 Badge Confirmé à côté de ton nom", 1], [15, "🎟️ Accès aux tournois VIP", 1], [20, "👑 Badge Légende", 1]];
  window.SC_perksHTML = function () {
    const core = C(); const L = core ? core.level() : { n: 1 };
    return `<h2>Bonus de niveau ⭐</h2><p style="font-size:13px;opacity:.8">Tu gagnes de l'XP à chaque partie (+60 en cas de victoire, −20 en cas de défaite). Un niveau atteint est acquis pour toujours.</p><ul style="list-style:none;padding:0;margin:8px 0">${PERKS.map(([n, t]) => `<li style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;gap:8px"><span>${t}</span><b style="white-space:nowrap">${L.n >= n ? "✅" : "Niv. " + n}</b></li>`).join("")}</ul><p style="font-size:12px;opacity:.6">Certains bonus arrivent avec les prochaines mises à jour.</p>`;
  };
  /* ---------- parchemin de règles au lancement d'une partie ---------- */
  window.SC_intro = function (mode, go) {
    let seen = {}; try { seen = JSON.parse(localStorage.getItem("ec_rules_seen") || "{}"); } catch (e) {}
    if (seen[mode]) return go();
    const html = window.SC_rulesData ? window.SC_rulesData(mode) : null;
    if (!html) return go();
    const ov = document.createElement("div"); ov.id = "xparch";
    ov.innerHTML = `<div class="pp"><h2>📜 ${html.t}</h2><p>${html.r}</p><p style="font-weight:700;margin:10px 0 2px">Les astuces du chat</p>${html.tips.map((t) => `<div class="tip"><i></i><span>${t}</span></div>`).join("")}<label><input type="checkbox" id="xnoshow"> Ne plus afficher pour ce jeu</label><button id="xgo">C'est parti ! 🃏</button></div>`;
    document.body.appendChild(ov);
    ov.querySelector("#xgo").onclick = () => { if (ov.querySelector("#xnoshow").checked) { seen[mode] = 1; try { localStorage.setItem("ec_rules_seen", JSON.stringify(seen)); } catch (e) {} } ov.remove(); go(); };
  };
})();
