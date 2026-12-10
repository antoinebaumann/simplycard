/* SimplyCard : Huit américain, Blackjack, règles, blagues du mode Fun */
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
    huit: ["Huit américain", "52 cartes. Pose une carte de la même couleur ou de la même valeur que celle du dessus. Le 8 change la couleur. Le 2 fait piocher 2 cartes au suivant, le Valet le fait sauter, l'As change le sens. Le premier sans carte gagne la manche ; partie en 100 points (le moins de points gagne).", ["Garde tes 8 pour te sortir d'un mauvais pas.", "Joue un 2 ou un Valet quand un adversaire n'a plus que 1 ou 2 cartes.", "Choisis la couleur dont tu as le plus de cartes."]],
    blackjack: ["Blackjack", "Approche-toi de 21 sans dépasser. Figures = 10, As = 1 ou 11. Le croupier tire jusqu'à 17. Blackjack (As + figure) payé 3 pour 2. Tu peux tirer, rester, doubler ta mise sur tes 2 premières cartes, ou abandonner : tu récupères alors la moitié de ta mise.", ["Reste à partir de 17.", "Double sur 10 ou 11 si le croupier montre une petite carte.", "Abandonne avec 15 ou 16 si le croupier montre un 10 ou un As."]]
  };
  window.SC_rulesHTML = (mode) => {
    const R = RULES[mode]; if (!R) return "<h2>Règles</h2><p>Bientôt disponible.</p>";
    return `<h2>📖 ${R[0]}</h2><p>${R[1]}</p><p style="font-weight:700;margin-bottom:4px">Astuces</p><ul style="margin:0 0 12px 18px;padding:0;line-height:1.5">${R[2].map((t) => `<li>${t}</li>`).join("")}</ul>`;
  };

  /* ---------- Styles ---------- */
  const css = document.createElement("style");
  css.textContent = `
#xg{position:fixed;inset:0;z-index:9999;display:none;flex-direction:column;align-items:center;background:radial-gradient(110% 80% at 50% 40%,#173a63 0%,#0d2342 55%,#081629 100%);color:#fff;font-family:Sora,system-ui,sans-serif;overflow:hidden;padding:env(safe-area-inset-top) 8px env(safe-area-inset-bottom)}
#xg.on{display:flex}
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
    root.querySelector("#xq").onclick = () => { RUN++; root.classList.remove("on"); EXIT(); };
    root.querySelector("#xr").onclick = () => dlg(window.SC_rulesHTML(curMode), [["OK", () => {}]]);
    root.classList.add("on");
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
    const H = { hands: [], pile: [], draw: [], suit: "S", dir: 1, turn: 0 };
    function newRound(starter) {
      const d = deck(); H.hands = [0, 1, 2, 3].map(() => d.splice(0, 7));
      let top; do { top = d.shift(); if (["8", "2", "J", "A"].includes(top.r)) d.push(top); else break; } while (true);
      H.pile = [top]; H.draw = d; H.suit = top.s; H.dir = 1; H.turn = starter; H.msg = "";
      render(); loop();
    }
    const top = () => H.pile[H.pile.length - 1];
    const ok = (c) => c.r === "8" || c.s === H.suit || c.r === top().r;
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
      <div class="xrow"><button class="xbtn" id="xdraw" ${playable ? "" : "disabled"}>Piocher</button></div>
      <div class="xlab">Toi : ${scores[0]} pts · partie en 100 points</div>`;
      if (playable) {
        A.querySelectorAll(".xc.play").forEach((el) => el.onclick = () => humanPlay(+el.dataset.i));
        A.querySelector("#xdraw").onclick = humanDraw;
      }
    }
    let resolveHuman = null;
    function humanPlay(i) { const c = H.hands[0][i]; if (!ok(c)) return; H.hands[0].splice(i, 1); if (c.r === "8" && H.hands[0].length) { dlg("<p><b>Quelle couleur ?</b></p>", SUITS.map((s) => [SYM[s] + " " + NAMEF[s], () => resolveHuman({ c, suit: s })])); } else resolveHuman({ c, suit: c.s }); }
    function humanDraw() { const c = drawOne(0); H.msg = "Tu pioches."; if (c && ok(c)) { render(true); A.querySelector("#xdraw").textContent = "Passer"; A.querySelector("#xdraw").onclick = () => resolveHuman(null); } else resolveHuman(null); }
    function bestSuit(hand) { const n = { S: 0, H: 0, D: 0, C: 0 }; hand.forEach((c) => { if (c.r !== "8") n[c.s]++; }); return SUITS.reduce((a, b) => n[b] > n[a] ? b : a, "S"); }
    function botChoose(p) {
      const hand = H.hands[p]; const legal = hand.filter(ok); if (!legal.length) return null;
      if (LVL === 0) { const c = rand(legal); return { c, suit: c.r === "8" ? rand(SUITS) : c.s }; }
      const nextLen = H.hands[nxt(p)].length;
      const non8 = legal.filter((c) => c.r !== "8");
      let pick;
      const attack = non8.filter((c) => c.r === "2" || c.r === "J");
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
          if (!H.hands[0].some(ok)) { H.msg = "Aucune carte jouable : pioche !"; render(true); A.querySelectorAll(".xc").forEach((e) => e.classList.remove("play")); }
          mv = await new Promise((r) => resolveHuman = r);
        } else {
          await wait(700);
          mv = botChoose(p);
          if (!mv) { const c = drawOne(p); H.bub = `${NAMES[p]} pioche.`; if (c && ok(c) && LVL > 0) { H.hands[p].pop(); mv = { c, suit: c.r === "8" ? bestSuit(H.hands[p]) : c.s }; } }
          else H.hands[p].splice(H.hands[p].indexOf(mv.c), 1);
        }
        if (run !== RUN) return;
        let skip = 1; H.msg = "";
        if (mv) {
          H.pile.push(mv.c); H.suit = mv.suit;
          const who = p === 0 ? "Tu joues" : NAMES[p] + " joue";
          H.bub = `${who} ${LAB[mv.c.r]}${SYM[mv.c.s]}${mv.c.r === "8" ? " et demande " + NAMEF[mv.suit] : ""}.`;
          if (H.hands[p].length === 1 && p !== 0) H.bub += " Plus qu'une carte !";
          if (mv.c.r === "A") H.dir *= -1;
          if (mv.c.r === "J") { skip = 2; H.bub += ` ${NAMES[nxt(p)]} saute son tour.`; }
          if (mv.c.r === "2") { const v = nxt(p); drawOne(v); drawOne(v); skip = 2; H.bub += ` ${v === 0 ? "Tu pioches" : NAMES[v] + " pioche"} 2 cartes.`; }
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
        dlg(`<h3>${win ? "🏆 Tu gagnes la partie !" : "Partie terminée"}</h3><p>${lines}</p>`, [["Menu", () => { RUN++; root.classList.remove("on"); EXIT(); }], ["Rejouer", () => { scores = [0, 0, 0, 0]; newRound(0); }]]);
      } else dlg(`<h3>${w === 0 ? "🎉 Tu as posé toutes tes cartes !" : NAMES[w] + " a fini la manche"}</h3><p>${lines}</p>`, [["Manche suivante", () => newRound((w + 1) % N)]]);
    }
    newRound(0);
  }

  /* ================= BLACKJACK ================= */
  function startBJ() {
    const run = ++RUN; const A = shell("Blackjack");
    let bank = 1000; try { bank = +(localStorage.getItem("simplycard_bj") || 1000); } catch (e) {}
    const save = () => { try { localStorage.setItem("simplycard_bj", bank); } catch (e) {} };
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
      on("#xnew", () => { me = []; dl = []; bet = 0; phase = "bet"; msg = "Choisis ta mise"; if (bank < 10) { bank = 1000; msg = "Jetons rechargés : 1000 🪙 offerts !"; save(); } render(); });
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
