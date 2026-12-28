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
    "Mon horoscope disait : pas de cœur aujourd'hui 🔮",
    "Je ne perds jamais : soit je gagne, soit j'apprends 📚",
    "Ma stratégie ? Improviser avec assurance 🎩",
    "Je joue comme je danse : avec enthousiasme 💃",
    "Si on comptait les sourires, j'aurais déjà gagné 😁",
    "Je garde le meilleur pour la fin… comme le dessert 🍰",
    "Mon as est timide, il sortira plus tard 🙈",
    "Je viens de faire un calcul compliqué : 2 + 2 = belote 🧮",
    "Cette carte, je l'ai choisie avec le cœur ❤️",
    "Ne regardez pas mes cartes, elles sont en pyjama 🛌",
    "J'ai l'œil du tigre… enfin, du chaton 🐯",
    "Il paraît que les champions transpirent. Moi je ventile 🌬️",
    "Le suspense est insoutenable ! (surtout pour moi) 😅",
    "Je prends des notes pour la prochaine fois 📝",
    "On m'a dit que j'avais un jeu de reine… de cœur 👑",
    "Mes cartes sont comme mon jardin : un peu en friche 🌻",
    "Je joue lentement, c'est pour faire durer le plaisir 🐌",
    "Quelqu'un a commandé des pizzas ? Non ? Dommage 🍕",
    "Mes adversaires sont redoutables… mais sympathiques 🤗",
    "Cette main sent bon le muguet 🌼",
    "Si je gagne, je paie le café ! Si je perds aussi… ☕",
    "Je visualise la victoire… elle est un peu floue 👓",
    "J'ai rangé mes cartes par ordre de couleur préférée 🌈",
    "Le dix est mon chiffre porte-bonheur aujourd'hui 🔟",
    "Je n'ai pas peur, j'ai juste froid aux cartes 🥶",
    "Mes cartes et moi, c'est une longue histoire d'amour 💞",
    "C'est le moment de sortir le grand jeu 🎺",
    "Attention, carte surprise en approche 🎁",
    "Je suis concentré comme un chat devant une souris 🐭",
    "Je vais vous éblouir… dès que j'ai trouvé mes lunettes 🔍",
    "Le hasard fait bien les choses… parfois 🎲",
    "On joue pour le plaisir… et un peu pour gagner 😏",
    "J'ai fait un rêve : je gagnais toutes les donnes 💭",
    "Mes cartes sont fatiguées, elles ont veillé tard 🌙",
    "Je ne dis rien, mais je n'en pense pas moins 🤐",
    "Bravo à tous ! Surtout à moi 🏅",
    "Ce pli, je le dédie à ma grand-mère 💐",
    "Si quelqu'un a vu ma stratégie, qu'il me la rende 🔎",
    "Je joue comme un pro… de la pétanque 🎯",
    "J'ai la main verte, mais pas aux cartes 🌱",
    "Je vous laisse gagner un peu, par politesse 🎩",
    "Mes cartes chuchotent… je n'entends rien 👂",
    "Encore un pli comme ça et je prends des vacances 🌴",
    "C'est beau, on dirait un tableau de maître 🖼️",
    "Je compte jusqu'à trois et je joue. Un… deux… 🐢",
    "Ma carte préférée ? Celle que je n'ai pas 🤷",
    "On dirait que le paquet a été mélangé par un tornado 🌪️",
    "Je suis le roi de la feinte… ou du faux pas 🤭",
    "Patience et longueur de temps… je cite La Fontaine 📖",
    "Le premier qui rit a perdu ! Oups, c'est moi 😂",
    "Cette partie est meilleure qu'un feuilleton 📺",
    "J'ai mis toutes mes économies sur ce pli 🐷",
    "Mon jeu est comme la météo : variable ⛅",
    "Je ne bluffe jamais. Sauf maintenant 😇",
    "Un jour, j'écrirai mes mémoires de joueur ✍️",
    "Je joue une carte et je croise les doigts 🤞",
    "Les cartes, c'est comme le vélo : ça ne s'oublie pas 🚲",
    "Qui veut un bonbon pour se consoler ? 🍬",
    "Mon partenaire est génial, je le dis souvent 👍",
    "Ça, c'était prévu depuis le début. Si si 🙃",
    "Je sens le vent tourner… ou c'est la fenêtre 🪟",
    "Mes cartes sont en grève, elles réclament des vacances 📢",
    "Allez, une petite chanson pour la route 🎶",
    "La chance sourit aux audacieux… et aux distraits 😜",
    "Je médite sur ce pli. Ommm 🧘",
    "Plus je réfléchis, moins je sais 🤯",
    "C'est le genre de main qu'on raconte aux petits-enfants 👴",
    "Le valet m'a promis de bien se tenir 🤵",
    "J'aurais dû rester couché… mais j'aurais raté ça 🛏️",
    "Champion du monde de mon salon 🏆",
    "Je ferais bien une pause goûter 🥐",
    "Quelle partie ! J'en ai des frissons 🥰",
    "Ma tactique secrète : sourire et espérer 😊",
    "Les cartes ne mentent pas. Moi, un peu 😏",
    "On reprend ? J'ai un bon pressentiment 🔮",
    "C'était un piège ! Pour moi, apparemment 🪤",
    "Je ne suis pas lent, je suis élégant 🦢",
    "Si je gagne, je danse la macarena 🕺",
    "Le cœur a ses raisons que la raison ignore ♥",
    "Pique, nique, douille… c'est toi l'andouille 😄",
    "J'ai dit à mes cartes de bien se tenir 🧐",
    "Coup de maître ou coup de chance ? Les deux ! ✨",
    /* 21/12 (Antoine) : deux fois plus de blagues, deux fois moins souvent */
    "Miaou ! Traduction : je vais gagner 😼",
    "Je retombe toujours sur mes pattes… et sur mes atouts 🐾",
    "Ce pli, je le ronronne d'avance 😽",
    "J'ai des griffes, mais je joue proprement 🐱",
    "Une souris m'a soufflé ta carte 🐭",
    "Neuf vies, et autant de remontées 😸",
    "Je fais ma toilette et je reviens au jeu 🧼",
    "Mes moustaches frémissent : bon signe ! 🐈",
    "Je ne dors pas, je réfléchis les yeux fermés 😴",
    "Pelote de laine ou pelote d'atouts ? Les deux 🧶",
    "J'aurais préféré une partie de croquettes 🥣",
    "Un chat ne perd jamais, il fait une sieste stratégique 💤",
    "Ce n'est pas un bluff, c'est un regard félin 👀",
    "Je joue cette carte avec la patte gauche, pour le style 🐾",
    "Le chien d'en face n'a qu'à bien se tenir 🐶",
    "Je garde l'as sous mon coussin 🛋️",
    "Ronron… pardon, je calculais 🧮",
    "J'ai miaulé trop tôt, je reprends 😹",
    "Cette donne sent le poisson frais 🐟",
    "On m'appelle le Chat Botté des cartes 👢",
    "Je pourrais jouer les yeux fermés. D'ailleurs, je le fais 😌",
    "Mon arme secrète ? La patience du chat devant le trou de souris 🕳️",
    "Je griffe les plis, pas les joueurs 😇",
    "Laisse-moi deviner ta carte… un cœur ? Raté ? 😹",
    "J'ai senti cette coupe venir avec mes coussinets 🐾",
    "Je suis le roi de la gouttière et du tapis vert 👑",
    "On joue, on gagne, on fait la sieste. Le programme 📋",
    "Un petit lait chaud après ce pli ? 🥛",
    "Je ne triche pas, j'ai juste de très bonnes oreilles 👂",
    "Le dernier qui a battu un chat est encore en train de le raconter 😼",
    "La belote, c'est comme le ronron : ça vient du cœur ❤️",
    "Atout ou pas atout, telle est la question 🎭",
    "Je compte les points comme je compte les moutons 🐑",
    "Encore un pli et j'achète un château en Alsace 🏰",
    "Tu as joué ça exprès ? Respect 🙇",
    "J'ai le jeu d'un champion… de belote du dimanche 🏅",
    "Mes cartes ont pris l'apéro sans moi 🥂",
    "Pas de pitié… mais beaucoup de gentillesse 🤗",
    "Cette carte vaut de l'or. Enfin, du cuivre 🪙",
    "Je l'avais vu venir, comme le facteur 📬",
    "Ma mamie jouait comme ça, et elle gagnait ! 👵",
    "On respire, on se concentre… et on joue n'importe quoi 😅",
    "Je suis tellement concentré que j'ai oublié l'atout 🙃",
    "Petit pli deviendra grand 🌱",
    "Cette donne mérite un tonnerre d'applaudissements ⛈️",
    "Je joue rapide, j'ai un gratin au four 🧀",
    "Je vous préviens : je suis invaincu depuis… ce matin 🌅",
    "C'est mon jour de chance, j'ai trouvé une pièce par terre 🍀",
    "Plus doux qu'un câlin, plus fort qu'un atout 🤗",
    "On se fait une petite revanche après ? 🔁",
    "Mes cartes sont rangées comme mes chaussettes : au hasard 🧦",
    "Allez les cartes, on y croit ! 📣",
    "Ce pli, c'est du sur-mesure ✂️",
    "Je viens de voir passer une étoile filante. Vœu : gagner 🌠",
    "Un vrai coup de génie… ou de bol 🎳",
    "Je ne suis pas têtu, je suis déterminé 🐐",
    "Joli ! Tu as pris des cours ? 🎓",
    "Je serais toi, je me méfierais… de moi 😏",
    "Ça, c'est ce que j'appelle une carte de collection 🗂️",
    "Mes adversaires tremblent… ah non, c'est le chauffage 🔥",
    "Ma stratégie est simple : n'avoir aucune stratégie 🤷",
    "Si ce pli était un gâteau, ce serait un kouglof 🎂",
    "Je joue cette carte avec toute ma dignité 🎩",
    "Tenez-vous bien, j'ai une idée 💡",
    "Bon, j'avoue, je n'avais pas d'idée 💡❌",
    "Je ne crie pas victoire, je chuchote 🤫",
    "Les cartes sont comme les pâtes : il faut les surveiller 🍝",
    "J'aurais dû écouter mon horoscope 🌙",
    "Cette main est plus mélangée que ma salade 🥗",
    "Encore une donne et je passe pro 📈",
    "On ne m'arrête plus ! Sauf pour le goûter 🍪",
    "Je garde mon calme. Intérieurement, je danse 🕺",
    "La partie de l'année, rien que ça 🗓️",
    "Mes atouts font la grasse matinée 🛌",
    "Tu as vu ce pli ? Moi non plus, j'avais les yeux fermés 🙈",
    "Le hasard et moi, on est cousins 🎲",
    "Elle est jolie, ta carte. Je la prends 🤲",
    "On ne juge pas un joueur à sa première carte 🧐",
    "Je fais confiance à mon instinct… et à mon chat 🐱",
    "Ce valet a un petit air de famille 🤵",
    "Ma dame de cœur est partie faire les courses 🛒",
    "Le roi de carreau m'a promis une promotion 👑",
    "Je sens l'odeur de la victoire. Ou du croissant 🥐",
    "C'est le moment ou jamais. Plutôt jamais 😬",
    "Je crois que le paquet m'aime bien 💌",
    "Petite carte, gros effet ✨",
    "Je joue pour l'honneur… et pour les points 🎖️",
    "On a dit pas de chamailleries, seulement des cartes 🤝",
    "Quelle tension ! On se croirait en finale 🏟️",
    "Le silence est d'or, mon jeu est de bronze 🥉",
    "Pas de stress, on est là pour s'amuser 🎈",
    "Cette carte, je l'ai gardée au chaud 🧣",
    "Un pli de plus pour ma collection 📚",
    "Un jour je gagnerai sans réfléchir. Aujourd'hui peut-être 🤞",
    "Mon partenaire et moi, on est comme les doigts de la main ✋",
    "Je suis lent, mais je vais loin 🐢",
    "Ça, c'était du grand art ! 🎨",
    "Même mon chat n'aurait pas fait mieux. Ah, c'est moi le chat 😼",
    "Je joue cette carte comme on lance une fléchette 🎯",
    "J'ai un as dans la manche. Non, je plaisante. Quoique 😇",
    "La patience est la mère de toutes les belotes 🧘",
    "J'ai les cartes en main et le sourire aux lèvres 😃",
    "Tout est sous contrôle. Plus ou moins 🎢",
    "Je prends mon temps, la donne ne va pas s'envoler 🕊️",
    "On dit que je joue bien… surtout ma maman 👩",
    "Ce pli a été validé par un comité d'experts 🧑‍⚖️",
    "Les champions ne lâchent rien, même pas un cœur 💪",
    "Un, deux, trois, soleil ! Oups, mauvais jeu ☀️",
    "J'ai prévu ce coup depuis 1998 📼",
    "Je suis plus rusé qu'un renard, mais plus poli 🦊",
    "Je vous laisse un pli, c'est Noël 🎄",
    "Mon jeu est comme le fromage : il s'améliore avec le temps 🧀",
    "Je vais faire comme si c'était prévu 😎",
    "La carte est jouée, les dés sont jetés 🎲",
    "Qui ne tente rien n'a pas d'atout 🃏",
    "Je ne suis pas superstitieux, ça porte malheur 🐈‍⬛",
    "Allez, un sourire pour la photo de fin de partie 📸",
    "Mes moustaches ont deviné ta main. Chut 🤫",
    "Je prends ce pli et je le range avec mes jouets 🧸",
    "Une carte pour toi, deux pour moi, c'est équitable non ? 😹",
    "On n'a jamais vu un chat aussi chanceux 🍀",
    "La victoire, je la flaire comme une boîte de thon 🥫",
    "J'ai vu le loup, le renard et ton as 🐺"
  ];
  window.SC_JOKES = JOKES;

  /* ---------- Règles et astuces ---------- */
  const RULES = {
    belote: ["Belote", "2 équipes de 2, 32 cartes. On prend à la retourne, puis chacun doit fournir la couleur demandée, couper s'il ne peut pas, et monter à l'atout si possible. Premier à 1000 points.", ["À l'atout, le Valet (20) et le 9 (14) sont les cartes reines.", "Belote-rebelote : Roi + Dame d'atout = 20 points bonus.", "Ne prends pas sans au moins Valet ou 9 d'atout et un As à côté."]],
    contree: ["Contrée", "Comme la belote, mais on annonce un contrat (80, 90… capot) et une couleur. Les adversaires peuvent contrer, le preneur surcontrer. Il faut réaliser au moins le contrat annoncé. Seuls les points annoncés comptent : contrat réussi, le preneur marque son annonce ; contrat chuté, les adversaires marquent 160. Contré, le camp gagnant marque 320 ; surcontré, 640 (capot : 500 et 1000). La belote vaut 20.", ["Annonce 80 avec Valet + 9 d'atout et un As.", "Réponds à ton partenaire : Valet sec, 9 second, 3 atouts ou belote = +10 ; Valet second, 9 troisième ou 4 atouts = +20.", "Au second tour, monte de 10 par As. Prudence à partir de 120.", "Appel : quand ton camp tient le pli et que tu ne peux pas fournir, défausse un 7, 8, 9 ou Valet de la couleur où tu as l'As : ton partenaire y jouera.", "Contre si tu tiens bien l'atout adverse."]],
    whist: ["Whist", "3 ou 4 joueurs, le nombre de cartes change à chaque donne (1, 2, 3… puis on redescend). Annonce combien de plis tu vas faire. Pile ce que tu as annoncé : 10 points par pli (10 aussi si tu annonces 0). Raté : −10 par pli d'écart.", ["Les As et Rois font presque toujours un pli.", "Annoncer 0 est souvent malin avec des petites cartes.", "Observe ce que les autres ont annoncé avant de jouer."]],
    barbu: ["Barbu", "10 contrats, dans un ordre différent à chaque partie : pas de plis (−30 par pli), pas de cœurs (−30 par cœur), pas de dames (−50), pas de rois (−60), pas de Roi de cœur (le Barbu, −250), pas de dernier pli (−200), puis la Réussite, où l'on gagne des points (+500 au premier), et le tout compte (tout à la fois), joués deux fois : au milieu et à la fin. Le meilleur total gagne.", ["Débarrasse-toi vite de tes cartes dangereuses.", "Joue petit pour laisser les autres prendre les plis.", "À la Réussite, garde les cartes qui bloquent les autres."]],
    tarot: ["Tarot", "78 cartes avec 21 atouts et l'Excuse. Le preneur joue seul contre les autres. Il doit faire assez de points selon le nombre de bouts (1, 21, Excuse) qu'il a.", ["Prends avec au moins 2 bouts ou beaucoup d'atouts.", "Sauve ton Petit (le 1) en le jouant au bon moment.", "L'Excuse te permet de ne pas fournir une fois."]],
    president: ["Président", "Débarrasse-toi de tes cartes le plus vite possible. Pose une carte (ou une paire, un brelan…) plus forte que la précédente. Le 2 est la plus forte, les jokers remplacent n'importe quelle carte.", ["Garde tes 2 et jokers pour reprendre la main.", "Pose tes petites cartes en premier.", "Le squeeze : égalise pour faire sauter le joueur suivant."]],
    cinqrois: ["Rami Royal", "Rami à 5 couleurs (avec la couronne 👑). À chaque manche, forme des suites ou des groupes de cartes identiques pour poser toute ta main. 11 manches, le moins de points gagne.", ["Garde les jokers pour finir tes combinaisons.", "Pose vite tes grosses cartes pour limiter les points.", "Regarde ce que les autres ramassent dans la défausse."]],
    huit: ["Huit américain", "52 cartes. Pose une carte de la même couleur ou de la même valeur que celle du dessus. Tu peux poser ensemble plusieurs cartes de même valeur (paire, brelan, carré) : la première doit être jouable et la dernière touchée reste dessus, elle donne la couleur. Leurs effets s'additionnent. Le 8 change la couleur. Le 2 fait piocher 2 cartes et le 4 en fait piocher 4 : on peut les enchaîner (2 sur 2, 4 sur 2…) et le total s'additionne. Le Valet fait sauter le suivant (deux Valets, deux joueurs), l'As change le sens. Le premier sans carte gagne la manche ; partie en 100 points (le moins de points gagne).", ["Garde tes 8 pour te sortir d'un mauvais pas.", "Garde un 2 ou un 4 pour renvoyer la pioche au suivant.", "Choisis la couleur dont tu as le plus de cartes."]],
    echecs: ["Échecs", "Tu joues les blancs contre l'ordinateur. Touche une pièce puis la case où l'envoyer (les points verts montrent les coups possibles). Échec et mat = victoire. Roque, prise en passant et promotion en dame sont gérés.", ["Contrôle le centre avec tes pions et tes cavaliers.", "Roque tôt pour mettre ton roi à l'abri.", "Avant chaque coup, regarde ce que menace l'adversaire."]],
    manille: ["Manille", "Le jeu du Sud-Ouest ! 2 équipes de 2, 32 cartes, 8 cartes chacun. La dernière carte du donneur, retournée, donne l'atout. Ordre des cartes : 10 (la manille) > As (le manillon) > Roi > Dame > Valet > 9 > 8 > 7. Points : 10 = 5, As = 4, Roi = 3, Dame = 2, Valet = 1 (60 en tout). Il faut fournir la couleur et monter sur l'adversaire si on peut ; sans la couleur, on coupe (et on surcoupe) sauf si ton partenaire est maître. L'équipe qui fait plus de 30 marque la différence (36 points = 6). Tous les plis = points doublés. Partie en 101.", ["Joue tes manilles (10) tôt : elles sont maîtresses.", "Quand ton partenaire tient le pli, charge-le avec tes gros points.", "Garde un petit atout pour couper les manilles adverses."]],
    solitaire: ["Solitaire", "Range les 52 cartes sur les 4 piles en haut à droite, de l'As au Roi, couleur par couleur. Dans les colonnes, pose une carte sur une carte de couleur opposée et juste au-dessus (un 6 rouge sur un 7 noir). Seul un Roi va sur une colonne vide. Touche la pioche pour retourner une carte.", ["Touche une carte : elle va toute seule à la meilleure place.", "Libère d'abord les cartes cachées des grandes colonnes.", "Garde une colonne vide pour un Roi.", "↶ Annuler permet de revenir en arrière autant que tu veux."]],
    blackjack: ["Blackjack", "Joue de 1 à 7 mains : choisis un jeton puis touche les cases pour miser. Approche-toi de 21 sans dépasser. Figures = 10, As = 1 ou 11. Le croupier tire jusqu'à 16 et reste à 17. Blackjack (As + figure) payé 3 pour 2. Tu peux tirer, rester, doubler, séparer une paire ou abandonner (tu récupères la moitié de ta mise).", ["Reste à partir de 17.", "Sépare toujours les As et les 8.", "« Mise identique » relance la même donne en un clic."]]
  };
  window.SC_rulesData = (mode) => { const R = RULES[mode]; return R ? { t: R[0], r: R[1], tips: R[2] } : null; };
  window.SC_rulesHTML = (mode) => {
    const R = RULES[mode]; if (!R) return "<h2>Règles</h2><p>Bientôt disponible.</p>";
    return `<h2>📖 ${R[0]}</h2><p>${R[1]}</p><div style="display:flex;align-items:center;gap:10px;margin:10px 0 6px"><img src="icon-192.png" alt="" style="width:46px;height:46px;border-radius:12px;border:2px solid #e8c66a;flex:none"><b style="font-size:16px">Astuces du chat</b></div><ul style="margin:0 0 12px 18px;padding:0;line-height:1.5">${R[2].map((t) => `<li>${t}</li>`).join("")}</ul>`;
  };

  /* ---------- Styles ---------- */
  const css = document.createElement("style");
  css.textContent = `
.xcat{width:44px;height:44px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #f3d27a,0 0 12px rgba(243,210,122,.8)}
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
#xg .xbub{text-align:center;font-weight:700;min-height:18px;color:#ffe08a}
#xg .xc{position:relative;display:inline-block;width:var(--w,54px);height:calc(var(--w,54px)*1.42);border-radius:8px;background:#fffdf7;color:#1b2333;font-weight:800;box-shadow:0 3px 8px rgba(0,0,0,.35);flex:0 0 auto}
#xg .xc.r{color:#e0414b}
#xg .xslot{background:rgba(255,255,255,.08)!important;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)!important;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.55);font-size:calc(var(--w,54px)*.45)}
#xg .xcol{position:relative;flex:0 0 auto}
#xg .xarea.solx .xc{height:calc(var(--w,54px)*1.58)}
#xg .xarea.solx{background:linear-gradient(rgba(10,50,28,.55),rgba(6,30,16,.7));border:1.5px solid rgba(232,198,106,.55);border-radius:18px;padding:10px 6px;box-shadow:inset 0 0 30px rgba(0,0,0,.45);margin-bottom:8px}
#xg .xmsg,#xg .xlab,#xg .xbub{text-shadow:0 1px 3px rgba(0,0,0,.9)}
#xg .xpos{position:absolute;left:0}
#xg .xsol .xc,#xg .xsolt .xc{cursor:pointer}
#xg .xc .xi{position:absolute;left:5px;top:3px;font-size:calc(var(--w,54px)*.3);line-height:1;text-align:center}
#xg .xc .xi span{display:block;font-size:.85em}
#xg .xc .xb{position:absolute;right:5px;bottom:3px;font-size:calc(var(--w,54px)*.42)}
#xg .xc.xback{background:repeating-linear-gradient(45deg,#2f6fb3 0 6px,#255d99 6px 12px);border:3px solid #fff}
#xg .xc.play{cursor:pointer;outline:3px solid #ffc93c;transform:translateY(-6px)}
#xg .xc.dim{filter:brightness(.6)}
#xg .xhand{gap:4px}
#xg .xarea.h8{overflow:hidden;gap:4px}
#xg .h8t{position:relative;flex:1 1 auto;min-height:250px}
#xg .h8s{position:absolute;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;width:96px}
#xg .h8s1{left:0;top:34%}#xg .h8s3{right:0;top:34%}#xg .h8s2{left:50%;top:0;transform:translateX(-50%)}
#xg .h8s .dchip{top:-4px;right:0}
#xg .h8a{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;object-fit:cover;font-weight:800;font-size:18px;color:#fff;background:#ff7a59;border:3px solid #e8c66a;box-shadow:0 0 0 2px rgba(0,0,0,.5),0 6px 16px rgba(0,0,0,.55)}#xg .h8s3 .h8a{background:#8b7cf6}#xg .h8s2 .h8a{background:#2fae8f}
#xg .h8s.turn .h8a{box-shadow:0 0 0 4px rgba(232,198,106,.6),0 0 22px rgba(232,198,106,.8)}
#xg .h8n{background:rgba(9,16,34,.8);border:1px solid rgba(232,198,106,.6);border-radius:99px;padding:1px 10px;font-weight:700;white-space:nowrap}
#xg .h8b{display:flex;align-items:center;height:24px}#xg .h8b i{width:15px;height:23px;border-radius:3px;margin-left:-8px;background:repeating-linear-gradient(45deg,#2f5fa8 0 3px,#4c7fd0 3px 6px);border:1px solid #fff}#xg .h8b i:first-child{margin-left:0}#xg .h8b b{margin-left:5px;font-size:15px;text-shadow:0 1px 3px #000}
#xg .h8s small{background:rgba(9,16,34,.7);border-radius:99px;padding:0 8px}
#xg .h8c{position:absolute;left:50%;top:60%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap}
#xg .h8p{display:flex;gap:14px;justify-content:center;align-items:center;margin-bottom:8px}#xg .h8p .xback{--w:72px}
#xg .h8 .xhand{width:100%;margin-top:20px}#xg .h8r{position:relative;width:100%;isolation:isolate}#xg .h8r .xc.play.sel{transform:translateY(calc(var(--dy) - 30px)) rotate(var(--ro));outline:4px solid #7fd8ff;box-shadow:0 0 18px rgba(127,216,255,.9)}#xg .h8k{position:relative;display:inline-block;line-height:0}#xg .h8k .xc{line-height:1}#xg .h8k .xc.un{position:absolute;left:0;top:0}#xg .h8r+.h8r{margin-top:-34px}
#xg .h8r .xc{position:absolute;bottom:0;transform-origin:50% 100%;transform:translateY(var(--dy)) rotate(var(--ro))}#xg .h8r .xc.play{transform:translateY(calc(var(--dy) - 8px)) rotate(var(--ro))}
#xg .h8d{min-width:210px;font-size:18px;font-weight:800;padding:13px 26px;border:2px solid #fff1c2;background:linear-gradient(180deg,#fff1c2,#f3d27a 35%,#d9a93f 75%,#a87724);box-shadow:0 6px 18px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.6)}#xg .h8d.go{animation:h8g 1s ease-in-out infinite alternate}@keyframes h8g{to{box-shadow:0 0 22px rgba(255,214,92,.95),inset 0 2px 0 rgba(255,255,255,.6)}}
#xg .xopp{display:flex;justify-content:space-around;width:100%}#xg .xdlme{display:flex;align-items:center;gap:6px;font:700 12px Sora,system-ui,sans-serif;margin-top:4px}
#xg .xopp div{text-align:center;font-size:13px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.08)}
#xg .xopp div.turn{background:rgba(255,201,60,.35)}
#xg .xchips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#xg .xchip{width:52px;height:52px;border-radius:50%;border:4px dashed #fff;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff}
#xg .xdlg{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:200} /* 29/12 : au-dessus des cartes de la main (z-index 0 a 30) */
#xg .xdlg>div{position:relative;background:linear-gradient(170deg,#0b1a3a 0%,#050a18 60%,#02040a 100%) padding-box,linear-gradient(135deg,#7fb4ff,#2f6bff 45%,#9fd0ff 75%,#2a56d8) border-box;border:1.5px solid transparent;border-radius:22px;padding:16px;max-width:360px;width:92%;max-height:88%;overflow:auto;text-align:center;box-shadow:0 0 36px rgba(47,107,255,.4)}
`;
  document.head.appendChild(css);
  const root = document.createElement("div"); root.id = "xg"; document.body.appendChild(root);

  let EXIT = () => {}, STATS = () => {}, LVL = 1, RUN = 0;
  function CATON() { try { return !!window.SC_CORE.G().catRun; } catch (e) { return false; } }
  function shell(title) {
    if (CATON() && title === "Échecs") title = '<img src="icon-192.png" alt="" class="xcat" style="width:30px;height:30px;vertical-align:middle;margin-right:6px">Échecs contre le Chat';
    root.innerHTML = `<div class="xtop"><button class="xbtn" id="xq">← Menu</button><b>${title}</b><button class="xbtn" id="xr">📖</button></div><div class="xarea" id="xa"></div>`;
    root.classList.remove("bjmode");
    /* 21/12 (Antoine) : « Menu » garde la partie de cote ; re-choisir le meme jeu puis Jouer la reprend (sauf donne du jour) */
    const run0 = RUN, mode0 = curMode, keep = SUSPOK;
    root.querySelector("#xq").onclick = () => { if (keep && RUN === run0 && !root.querySelector(".xdlg")) SUSP = { mode: mode0, run: run0 }; else { SUSP = null; RUN++; } root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); };
    root.querySelector("#xr").onclick = () => dlg(window.SC_rulesHTML(curMode), [["OK", () => {}]]);
    root.classList.add("on"); document.body.classList.add("xgon");
    return root.querySelector("#xa");
  }
  function dlg(html, btns) {
    const d = document.createElement("div"); d.className = "xdlg";
    d.innerHTML = `<div>${btns.length === 1 ? '<button type="button" class="xcl" aria-label="Fermer">✕</button>' : ""}${html}<div class="xrow" style="margin-top:10px">${btns.map((b, i) => `<button class="xbtn ${i === btns.length - 1 ? "main" : ""}" data-i="${i}">${b[0]}</button>`).join("")}</div></div>`;
    root.appendChild(d);
    d.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { d.remove(); btns[+b.dataset.i][1](); });
    { const x = d.querySelector(".xcl"); if (x) x.onclick = () => d.querySelector('[data-i="0"]').click(); }
    return d;
  }
  let curMode = "", SUSP = null, SUSPOK = true;

  /* ================= HUIT AMÉRICAIN ================= */
  const PTS8 = (c) => c.r === "8" ? 50 : ["J", "Q", "K"].includes(c.r) ? 10 : c.r === "A" ? 1 : +c.r;
  function startHuit() {
    const run = ++RUN; const A = shell("Huit américain");
    const N = 4; let scores = [0, 0, 0, 0];
    const H = { hands: [], pile: [], draw: [], suit: "S", dir: 1, turn: 0, pend: 0 };
    function newRound(starter) {
      const d = deck(); H.hands = [0, 1, 2, 3].map(() => d.splice(0, 7));
      let top; do { top = d.shift(); if (["8", "2", "4", "J", "A"].includes(top.r)) d.push(top); else break; } while (true);
      H.pile = [top]; H.draw = d; H.suit = top.s; H.dir = 1; H.turn = starter; H.msg = ""; H.bub = ""; H.pend = 0; H.last = 1; H.sel = []; H.drew = false; H.dl = ((starter - 1) % N + N) % N;
      render(); loop();
    }
    const top = () => H.pile[H.pile.length - 1];
    /* 29/12 (Antoine) : plusieurs cartes de meme valeur d'un coup. Un coup = { cards (dans l'ordre), c (la derniere, sur le dessus), suit } */
    const take = (hand, cards) => { for (const c of cards) hand.splice(hand.indexOf(c), 1); };
    const skips = (cards) => 1 + (cards[0].r === "J" ? cards.length : 0);
    const flips = (cards) => cards[0].r === "A" && cards.length % 2 === 1;
    const adds = (cards) => cards[0].r === "2" || cards[0].r === "4" ? +cards[0].r * cards.length : 0;
    const NB = ["", "", "la paire", "le brelan", "le carré"];
    /* ordis : pose toutes les cartes de la meme valeur, en gardant sur le dessus la couleur la plus utile ; un seul 8 a la fois, sauf pour finir */
    function group(hand, c, okf) {
      const G = hand.filter((x) => x.r === c.r), rest = hand.filter((x) => x.r !== c.r);
      if (G.length < 2 || c.r === "8" && rest.length) return [c];
      const cnt = (s) => rest.filter((x) => x.s === s).length;
      let best = null;
      for (const l of G) { const f = G.find((x) => x !== l && okf(x)); if (f && (!best || cnt(l.s) > cnt(best.l.s))) best = { f, l }; }
      return best ? [best.f, ...G.filter((x) => x !== best.f && x !== best.l), best.l] : [c];
    }
    function mkMove(hand, c, okf) { const cards = group(hand, c, okf), l = cards[cards.length - 1]; return { cards, c: l, suit: l.r === "8" ? bestSuit(hand.filter((x) => !cards.includes(x))) : l.s }; }
    const ok = (c) => H.pend > 0 ? (c.r === "2" || c.r === "4") : (c.r === "8" || c.s === H.suit || c.r === top().r);
    function drawOne(p) { if (!H.draw.length) { const t = H.pile.pop(); H.draw = H.pile; H.pile = [t]; for (let i = H.draw.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [H.draw[i], H.draw[j]] = [H.draw[j], H.draw[i]]; } } const c = H.draw.shift(); if (c) H.hands[p].push(c); return c; }
    const nxt = (p, k = 1) => ((p + H.dir * k) % N + N) % N;
    function render(playable) {
      if (run !== RUN) return;
      /* 27/12 (Antoine) : vraie table a 4 comme les autres jeux (gauche, en face, droite), main en eventail rangee par symbole, bouton Piocher en or */
      A.classList.add("h8");
      const seat = (p) => { const n = H.hands[p].length, cat = p === 2 && (CATON() || LVL >= 4);
        return `<div class="h8s h8s${p} ${H.turn === p ? "turn" : ""}">${H.dl === p ? '<span class="dchip" title="Donneur">D</span>' : ""}${cat ? '<img src="icon-192.png" alt="" class="h8a">' : `<span class="h8a">${NAMES[p][0]}</span>`}<span class="h8n">${NAMES[p]}</span><span class="h8b">${"<i></i>".repeat(Math.min(n, 9))}<b>${n}</b></span><small>${scores[p]} pts</small></div>`; };
      const ORD = { S: 0, D: 1, C: 2, H: 3 }, sorted = H.hands[0].map((c, i) => ({ c, i })).sort((a, b) => ORD[a.c.s] - ORD[b.c.s] || RANKS.indexOf(a.c.r) - RANKS.indexOf(b.c.r));
      const W = Math.min(innerWidth, 520) - 44, big = document.body.classList.contains("comfort"), n = sorted.length, rows = n > 11 ? 2 : 1, per = Math.ceil(n / rows);
      const cw = Math.round(Math.min(big ? 104 : 86, W / 3.6)) - (rows > 1 ? 14 : 0), ch = Math.round(cw * 1.42);
      const line = (L) => { const st = L.length > 1 ? Math.min(cw * 0.74, (W - cw) / (L.length - 1)) : 0, x0 = (Math.min(innerWidth, 520) - 20 - cw - st * (L.length - 1)) / 2;
        return `<div class="h8r" style="height:${ch + 14}px">${L.map(({ c, i }, k) => { const t = L.length > 1 ? k / (L.length - 1) * 2 - 1 : 0; return card(c, playable ? (H.sel.includes(c) ? "play sel" : ok(c) || H.sel.length && c.r === H.sel[0].r ? "play" : "dim") : "", `data-i="${i}" style="--w:${cw}px;left:${x0 + st * k}px;--ro:${(t * 6).toFixed(1)}deg;--dy:${(t * t * 9).toFixed(1)}px;z-index:${k}"`); }).join("")}</div>`; };
      const can = playable && H.turn === 0, none = can && !H.hands[0].some(ok);
      A.innerHTML = `<div class="h8t">${[1, 2, 3].map(seat).join("")}
        <div class="h8c"><div class="h8p"><span id="xpile">${back("")}</span><span class="h8k">${H.pile.slice(-(H.last || 1), -1).map((c, k, L) => card(c, "un", `style="--w:84px;transform:translateY(${(k - L.length) * 16}px)"`)).join("")}${card(top(), "", 'style="--w:84px"')}</span></div>
        <div class="xlab">Couleur : <b style="color:${red(H.suit) ? "#ff9a9a" : "#fff"}">${SYM[H.suit]} ${NAMEF[H.suit]}</b> · sens ${H.dir === 1 ? "↻" : "↺"}</div></div></div>
      <div class="xbub" id="xbub">${H.bub || ""}</div><div class="xmsg">${H.msg || (can ? "À toi de jouer" : "")}</div>
      <div class="xhand" id="xh">${rows > 1 ? line(sorted.slice(0, per)) + line(sorted.slice(per)) : line(sorted)}</div>
      <div class="xrow">${playable && H.sel.length ? `<button class="xbtn main h8d go" id="xput">Poser ${NB[H.sel.length] || "cette carte"}</button><button class="xbtn" id="xcan" style="background:rgba(9,16,34,.8);padding:14px 16px">Annuler</button>` : ""}<button class="xbtn main h8d ${none ? "go" : ""}" id="xdraw" ${playable && H.sel.length ? 'style="display:none"' : ""} ${playable ? "" : "disabled"}>${H.drew ? "Passer" : H.pend > 0 && H.turn === 0 ? "Piocher " + H.pend + " cartes" : "Piocher"}</button></div>
      <div class="xlab">${H.dl === 0 ? '<span class="dchip" style="position:static;display:inline-grid;vertical-align:middle">D</span> Tu donnes · ' : ""}Toi : <b>${scores[0]} pts</b> · partie en 100 points</div>`;
      if (playable) {
        A.querySelectorAll(".xc.play").forEach((el) => el.onclick = () => humanPlay(+el.dataset.i));
        A.querySelector("#xdraw").onclick = H.drew ? () => resolveHuman(null) : humanDraw;
        const pu = A.querySelector("#xput"), cn = A.querySelector("#xcan");
        if (pu) pu.onclick = () => commit(H.sel.slice());
        if (cn) cn.onclick = () => { H.sel = []; H.msg = ""; render(true); };
        A.querySelector("#xpile").onclick = () => { const b = A.querySelector("#xdraw"); if (b && !b.disabled && /^Piocher/.test(b.textContent)) b.click(); }; /* toucher la pioche marche aussi */
      }
    }
    let resolveHuman = null;
    function humanPlay(i) {
      const c = H.hands[0][i], S = H.sel; if (!c) return;
      if (S.includes(c)) { S.splice(S.indexOf(c), 1); if (S.length && !ok(S[0])) { const k = S.findIndex(ok); if (k < 0) S.length = 0; else S.unshift(S.splice(k, 1)[0]); } }
      else if (S.length && S[0].r === c.r) S.push(c);
      else { if (!ok(c)) return; if (H.hands[0].filter((x) => x.r === c.r).length < 2) return commit([c]); H.sel = [c]; }
      const L = H.sel, l = L[L.length - 1];
      H.msg = !L.length ? "" : L.length === 1 ? `Touche tes autres ${LAB[l.r]} pour les poser ensemble` : l.r === "8" ? "Tu choisiras la couleur" : `Sur le dessus : ${LAB[l.r]}${SYM[l.s]} ${NAMEF[l.s]}`;
      render(true);
    }
    function commit(cards) { const c = cards[cards.length - 1]; if (!cards.length || !ok(cards[0])) return; H.sel = []; take(H.hands[0], cards); if (c.r === "8" && H.hands[0].length) { render(false); dlg("<p><b>Quelle couleur ?</b></p>", SUITS.map((s) => [SYM[s] + " " + NAMEF[s], () => resolveHuman({ cards, c, suit: s })])); } else resolveHuman({ cards, c, suit: c.s }); }
    function humanDraw() { if (H.pend > 0) { const n = H.pend; for (let k = 0; k < n; k++) drawOne(0); H.pend = 0; H.bub = `Tu pioches ${n} cartes.`; resolveHuman({ penalty: true }); return; } const c = drawOne(0); H.msg = "Tu pioches."; if (c && ok(c)) { H.drew = true; render(true); } else resolveHuman(null); }
    function bestSuit(hand) { const n = { S: 0, H: 0, D: 0, C: 0 }; hand.forEach((c) => { if (c.r !== "8") n[c.s]++; }); return SUITS.reduce((a, b) => n[b] > n[a] ? b : a, "S"); }
    function botChoose(p) {
      const LV = LVL >= 4 ? 2 : LVL;
      const hand = H.hands[p]; const legal = hand.filter(ok); if (!legal.length) return null;
      if (LV === 0) { const c = rand(legal); if (c.r !== "8" && Math.random() < 0.5) return mkMove(hand, c, ok); return { cards: [c], c, suit: c.r === "8" ? rand(SUITS) : c.s }; }
      const nextLen = H.hands[nxt(p)].length;
      const non8 = legal.filter((c) => c.r !== "8");
      let pick;
      const attack = non8.filter((c) => c.r === "2" || c.r === "4" || c.r === "J");
      /* niveau Chat : garde ses cartes d'attaque (2, 4, valet) pour quand le suivant est presque sorti */
      const calm = non8.filter((c) => !attack.includes(c));
      if (LV >= 4) { if (attack.length && (nextLen <= 3 || !calm.length)) pick = attack[0]; }
      else if (attack.length && (nextLen <= 2 || LV >= 2 || Math.random() < 0.4)) pick = attack[0];
      if (LV >= 4 && !pick && calm.length) { const cnt = (s) => hand.filter((x) => x.s === s).length; calm.sort((a, b) => cnt(b.s) - cnt(a.s) || PTS8(b) - PTS8(a)); pick = calm[0]; }
      if (!pick && non8.length) { const cnt = (s) => hand.filter((x) => x.s === s).length; non8.sort((a, b) => cnt(b.s) - cnt(a.s) || PTS8(b) - PTS8(a)); pick = non8[0]; }
      if (!pick) pick = legal[0];
      return mkMove(hand, pick, ok);
    }
    /* ---- niveau Chat : il imagine des dizaines de fins de manche avant chaque coup (Monte-Carlo) ---- */
    function simPolicy(S, p) {
      const hand = S.hands[p], tp = S.top;
      const okS = (c) => S.pend > 0 ? (c.r === "2" || c.r === "4") : (c.r === "8" || c.s === S.suit || c.r === tp.r);
      const legal = hand.filter(okS); if (!legal.length) return null;
      const nx = ((p + S.dir) % N + N) % N, nl = S.hands[nx].length;
      const non8 = legal.filter((c) => c.r !== "8"), att = non8.filter((c) => c.r === "2" || c.r === "4" || c.r === "J");
      let pick = null;
      if (att.length && (nl <= 3 || S.pend > 0)) pick = att[0];
      if (!pick && non8.length) { const cnt = (x) => hand.filter((y) => y.s === x).length; pick = non8.slice().sort((a, b) => cnt(b.s) - cnt(a.s) || PTS8(b) - PTS8(a))[0]; }
      if (!pick) pick = legal[0];
      return mkMove(hand, pick, okS);
    }
    function simRun(S, me, first) {
      for (let step = 0; step < 300; step++) {
        const p = S.turn;
        let mv = step === 0 ? first : simPolicy(S, p);
        if (!mv) {
          if (S.pend > 0) { for (let k = 0; k < S.pend; k++) { const c = S.draw.pop(); if (c) S.hands[p].push(c); } S.pend = 0; S.turn = ((p + S.dir) % N + N) % N; continue; }
          const c = S.draw.pop(); if (c) S.hands[p].push(c);
          const okS = (x) => x.r === "8" || x.s === S.suit || x.r === S.top.r;
          if (c && okS(c)) { mv = mkMove(S.hands[p], c, okS); take(S.hands[p], mv.cards); }
          else { S.turn = ((p + S.dir) % N + N) % N; if (!S.draw.length && !c) break; continue; }
        } else take(S.hands[p], mv.cards);
        S.top = mv.c; S.suit = mv.suit; const sk = skips(mv.cards);
        if (flips(mv.cards)) S.dir *= -1;
        S.pend += adds(mv.cards);
        if (!S.hands[p].length) break;
        S.turn = ((p + S.dir * sk) % N + N) % N;
      }
      const pen = S.hands.map((h) => h.reduce((a, c) => a + PTS8(c), 0));
      let o = 0; for (let q = 0; q < N; q++) if (q !== me) o += pen[q];
      return o / (N - 1) - pen[me] + (S.hands[me].length ? 0 : 40);
    }
    async function catHuit(p, opt) {
      const hand = H.hands[p]; const legal = hand.filter(ok); if (!legal.length) return null;
      const cand = [], add = (cards) => { const c = cards[cards.length - 1]; if (c.r === "8") { for (const su of SUITS) cand.push({ cards, c, suit: su }); } else cand.push({ cards, c, suit: c.s }); };
      for (const c of legal) add([c]);
      for (const r of new Set(legal.map((c) => c.r))) { const G = hand.filter((c) => c.r === r); /* paires, brelans, carres : chaque carte possible sur le dessus */
        for (let n = 2; n <= G.length; n++) for (const l of r === "8" ? G.slice(0, 1) : G) { const f = G.find((x) => x !== l && ok(x)); if (f) add([f, ...G.filter((x) => x !== f && x !== l).slice(0, n - 2), l]); } }
      if (cand.length === 1) return cand[0];
      const key = (c) => c.s + c.r, mine = new Set(hand.map(key)), seen = new Set(H.pile.map(key));
      const full = []; for (const su of SUITS) for (const r of RANKS) full.push({ s: su, r });
      const unknown = full.filter((c) => !mine.has(key(c)) && !seen.has(key(c)));
      const res = await window.CATAI._.bandit(cand.length, () => {
        const U = unknown.slice(); for (let i = U.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [U[i], U[j]] = [U[j], U[i]]; }
        return { hands: H.hands.map((h, q) => q === p ? null : U.splice(0, h.length)), draw: U };
      }, (i, base) => {
        const S = { hands: base.hands.map((h, q) => q === p ? hand.slice() : h.slice()), draw: base.draw.slice(), top: H.pile[H.pile.length - 1], suit: H.suit, dir: H.dir, pend: H.pend, turn: p };
        return simRun(S, p, cand[i]);
      }, opt);
      return res ? cand[res.best] : null;
    }
    /* banc d'essai (tests) : moyenne des points de penalite du joueur 1, Chat contre Expert */
    window.SC_huitBench = async (games, useCat, opt) => {
      const save = H.hands; let sum = 0;
      for (let g = 0; g < games; g++) {
        const d = deck(); H.hands = [0, 1, 2, 3].map(() => d.splice(0, 7));
        let t0; do { t0 = d.shift(); if (["8", "2", "4", "J", "A"].includes(t0.r)) d.push(t0); else break; } while (true);
        H.pile = [t0]; H.draw = d; H.suit = t0.s; H.dir = 1; H.pend = 0; H.turn = g % 4;
        for (let step = 0; step < 400; step++) {
          const p = H.turn; let mv = p === 1 && useCat ? await catHuit(p, opt) : simPolicy({ hands: H.hands, top: top(), suit: H.suit, dir: H.dir, pend: H.pend }, p);
          if (!mv && H.pend > 0) { for (let k = 0; k < H.pend; k++) drawOne(p); H.pend = 0; H.turn = nxt(p); continue; }
          if (!mv) { const c = drawOne(p); if (c && ok(c)) mv = mkMove(H.hands[p], c, ok); else { H.turn = nxt(p); continue; } }
          take(H.hands[p], mv.cards);
          H.pile.push(...mv.cards); H.suit = mv.suit; const sk = skips(mv.cards);
          if (flips(mv.cards)) H.dir *= -1; H.pend += adds(mv.cards);
          if (!H.hands[p].length) break;
          H.turn = nxt(p, sk);
        }
        sum += H.hands[1].reduce((a, c) => a + PTS8(c), 0);
      }
      H.hands = save; return sum / games;
    };
    async function loop() {
      while (run === RUN) {
        const p = H.turn; H.sel = []; H.drew = false; render(p === 0 && true);
        let mv;
        if (p === 0) {
          if (H.pend > 0 && !H.hands[0].some(ok)) { H.msg = `Tu dois piocher ${H.pend} cartes !`; render(true); }
          else if (H.pend > 0) { H.msg = `+${H.pend} cartes pour toi… sauf si tu poses un 2 ou un 4 !`; render(true); }
          else if (!H.hands[0].some(ok)) { H.msg = "Aucune carte jouable : pioche !"; render(true); A.querySelectorAll(".xc").forEach((e) => e.classList.remove("play")); }
          mv = await new Promise((r) => resolveHuman = r);
        } else {
          if (LVL >= 4 && p === 2) { const t0 = Date.now(); try { mv = await catHuit(p); } catch (e) { mv = null; } if (!mv) mv = botChoose(p); await wait(Math.max(60, 900 - Date.now() + t0)); }
          else { await wait(700); mv = botChoose(p); } /* niveau Chat : seul le joueur d'en face est le Chat */
          if (!mv && H.pend > 0) { const n = H.pend; for (let k = 0; k < n; k++) drawOne(p); H.pend = 0; H.bub = `${NAMES[p]} pioche ${n} cartes 😵`; mv = { penalty: true }; }
          if (!mv) { const c = drawOne(p); H.bub = `${NAMES[p]} pioche.`; if (c && ok(c) && LVL > 0) { mv = mkMove(H.hands[p], c, ok); take(H.hands[p], mv.cards); } }
          else if (!mv.penalty) take(H.hands[p], mv.cards);
        }
        if (run !== RUN) return;
        let skip = 1; H.msg = "";
        if (mv && mv.penalty) mv = null;
        else if (mv) {
          H.pile.push(...mv.cards); H.last = mv.cards.length; H.suit = mv.suit;
          const who = p === 0 ? "Tu joues" : NAMES[p] + " joue";
          H.bub = `${who} ${mv.cards.map((c) => LAB[c.r] + SYM[c.s]).join(" ")}${mv.c.r === "8" ? " et demande " + NAMEF[mv.suit] : ""}.`;
          if (H.hands[p].length === 1 && p !== 0) H.bub += " Plus qu'une carte !";
          if (flips(mv.cards)) H.dir *= -1;
          if (mv.c.r === "J") { const j = mv.cards.length; skip = skips(mv.cards); H.bub += j === 1 ? (nxt(p) === 0 ? " Tu sautes ton tour." : ` ${NAMES[nxt(p)]} saute son tour.`) : ` ${j} joueurs sautent leur tour.`; }
          if (adds(mv.cards)) { H.pend += adds(mv.cards); const v = nxt(p); H.bub += ` ${v === 0 ? "Tu dois" : NAMES[v] + " doit"} piocher ${H.pend} cartes… ou poser un 2 ou un 4 !`; }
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
        try { window.SC_CORE.G().huitSc = scores.slice(); } catch (e) {} /* defi du Chat : classement final */
        STATS(win);
        const recH = window.EC_rec ? window.EC_rec.add("huit", [{ n: window.EC_rec.myName(), s: scores[0] }]) : "";
        const endD = dlg(`<h3>${win ? "🏆 Tu gagnes la partie !" : "Partie terminée"}</h3><p>${lines}</p>${recH}`, [["Menu", () => { RUN++; root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); }], ["Rejouer", () => { const C = window.SC_CORE; if (C && C.P.tokens < 10) { RUN++; root.classList.remove("on"); document.body.classList.remove("xgon"); EXIT(); return; } if (C) { C.P.tokens -= 10; C.save(); } scores = [0, 0, 0, 0]; newRound(0); }]]);
        /* 15/12 (Antoine) : fin de partie => retour automatique au menu */
        const t0 = Date.now(), r0 = RUN, iv = setInterval(() => { if (!endD.isConnected || RUN !== r0) { clearInterval(iv); return; } if (Date.now() - t0 < 4500 || document.querySelector("#xcel,#xxp,#xlvl")) return; clearInterval(iv); const mb = endD.querySelector('[data-i="0"]'); if (mb) mb.click(); }, 400);
      } else { /* 21/12 (Antoine) : plus d'ecran des scores entre deux manches */
        try { if (window.EC_toast) window.EC_toast(w === 0 ? "🎉 Tu as posé toutes tes cartes !" : NAMES[w] + " a fini la manche"); } catch (e) {}
        const r0 = RUN; setTimeout(() => { if (RUN === r0) newRound((w + 1) % N); }, 1800);
      }
    }
    window.SC_huitT = { H, set: (o) => { Object.assign(H, { sel: [], drew: false, msg: "", bub: "", last: 1 }, o); render(true); } }; /* tests */
    newRound(0);
  }

  /* ================= BLACKJACK (table casino, 1 à 7 mains) ================= */
  const BJCSS = document.createElement("style");
  BJCSS.textContent = `
#xg .bjw{position:relative;width:100%;aspect-ratio:400/350;margin:0 auto;max-width:520px}
#xg .bjw svg{position:absolute;inset:0;width:100%;height:100%}
#xg .bjw .xc{position:absolute;--w:clamp(30px,10.5vw,52px);transform:translate(-50%,-50%)}
#xg .bjw .xc.nw{animation:bjdeal .38s cubic-bezier(.2,.8,.3,1)}
@keyframes bjdeal{from{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) rotate(-25deg) scale(.7);opacity:.3}to{transform:translate(-50%,-50%)}}
#xg .bjspot{position:absolute;transform:translate(-50%,-50%);width:14%;aspect-ratio:1/1.15;border-radius:10px;cursor:pointer}
#xg .bjspot.act{outline:3px solid #ffc93c;outline-offset:2px;border-radius:10px;animation:bjglow 1s infinite alternate}
@keyframes bjglow{from{box-shadow:0 0 4px #ffc93c}to{box-shadow:0 0 18px #ffc93c}}
#xg .bjstack{position:absolute;transform:translate(-50%,-50%);pointer-events:none;text-align:center}
#xg .bjtok{width:clamp(24px,7.5vw,34px);height:clamp(24px,7.5vw,34px);border-radius:50%;border:3px dashed rgba(255,255,255,.9);box-shadow:0 2px 0 rgba(0,0,0,.4),0 -3px 0 currentColor;margin:-60% auto 0;font:800 10px Sora,system-ui;color:#fff;display:flex;align-items:center;justify-content:center}
#xg .bjtok:first-child{margin-top:0}
#xg .bjamt{font:800 11px Sora,system-ui;background:rgba(0,0,0,.55);border-radius:8px;padding:1px 5px;margin-top:2px;white-space:nowrap}
#xg .bjsc{position:absolute;transform:translate(-50%,-50%);font:800 12px Sora,system-ui;background:#ffc93c;color:#2a1d00;border-radius:10px;padding:1px 6px;pointer-events:none;z-index:30}
#xg .bjres{position:absolute;transform:translate(-50%,-50%);font:800 11px Sora,system-ui;border-radius:8px;padding:2px 6px;z-index:31;pointer-events:none;white-space:nowrap;animation:bjpop .4s;box-shadow:0 2px 6px rgba(0,0,0,.5)}
@keyframes bjpop{from{transform:translate(-50%,-50%) scale(.2)}to{transform:translate(-50%,-50%) scale(1)}}
#xg .bjres.w{background:#2fbf71}#xg .bjres.l{background:#d9434f}#xg .bjres.p{background:#6b7a90}
#xg .xchip.sel{outline:3px solid #ffc93c;transform:scale(1.12)}
#xg .bjbank{display:flex;justify-content:center;gap:14px;font-size:14px}
#xg.bjmode{background:radial-gradient(130% 80% at 50% 0%,#2f6bd6 0%,#1d4fae 35%,#0b2557 75%,#061634 100%);padding-left:0;padding-right:0}
#xg.bjmode .xarea{max-width:none;gap:6px;padding:0 6px 8px;align-items:center;justify-content:space-evenly}
#xg.bjmode .xtop{max-width:none;padding:8px 10px}
#xg.bjmode .bjw{width:100%;max-width:min(100%,calc((100dvh - 270px - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 1.143));min-width:min(100%,300px)}
#xg.bjmode .xbtn{border:1px solid #8a5d16;border-radius:14px;padding:12px 14px;font:800 14px Sora,system-ui,sans-serif;letter-spacing:.02em;color:#2a1a02;text-shadow:0 1px 0 rgba(255,255,255,.5);
 background:linear-gradient(180deg,#fff6d0 0%,#f3d27a 28%,#c9952e 62%,#f6dc8e 100%);box-shadow:0 4px 0 #6b4510,0 8px 18px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 4px rgba(120,70,0,.35);transition:transform .08s,box-shadow .08s}
#xg.bjmode .xbtn:active{transform:translateY(3px);box-shadow:0 1px 0 #6b4510,0 3px 8px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.6)}
#xg.bjmode .xbtn.main{background:linear-gradient(180deg,#fffbe6 0%,#ffd45c 30%,#e0a019 65%,#ffe08a 100%);box-shadow:0 4px 0 #7a4a00,0 0 18px rgba(255,212,92,.55),0 8px 18px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.8)}
#xg.bjmode .xbtn:disabled{opacity:.45;filter:saturate(.6)}
#xg.bjmode .xrow{gap:8px;width:100%;max-width:560px}
#xg.bjmode .xrow .xbtn{flex:1 1 auto}
#xg.bjmode .xchip{width:46px;height:46px;font-size:13px;border:4px dashed rgba(255,255,255,.95);box-shadow:0 3px 0 rgba(0,0,0,.45),0 6px 12px rgba(0,0,0,.4),inset 0 0 0 3px rgba(0,0,0,.15)}
#xg.bjmode .xchip.c1{color:#1b2333;border-color:#1b2333}
#xg.bjmode .xmsg{color:#ffe08a;text-shadow:0 2px 4px rgba(0,0,0,.6)}
#xg .bjcat{position:absolute;transform:translate(-50%,-100%);z-index:40;pointer-events:none;display:flex;flex-direction:column;align-items:center;animation:bjbob .8s ease-in-out infinite alternate}
#xg .bjcat img{width:clamp(30px,9vw,44px);height:clamp(30px,9vw,44px);border-radius:50%;border:3px solid #ffd45c;filter:sepia(1) saturate(3) hue-rotate(-12deg) brightness(1.08);box-shadow:0 0 14px rgba(255,212,92,.9)}
#xg .bjcat span{font-size:clamp(18px,5vw,26px);line-height:1;color:#ffd45c;text-shadow:0 0 8px rgba(255,212,92,.9),0 2px 2px rgba(0,0,0,.6)}
@keyframes bjbob{from{transform:translate(-50%,-100%)}to{transform:translate(-50%,calc(-100% + 8px))}}
#xg .bjpurse{display:flex;align-items:center;gap:8px;background:linear-gradient(rgba(10,30,70,.75),rgba(10,30,70,.75)) padding-box,linear-gradient(135deg,#fff3c4,#e8c66a,#a87724) border-box;border:2px solid transparent;border-radius:99px;padding:4px 14px;font-weight:800}
#xg .bjpurse i{font-style:normal;font-size:20px}
`;
  document.head.appendChild(BJCSS);
  const CHIPC = { 1: "#f4f1e8", 5: "#d9681e", 10: "#2f7d4f", 25: "#2f5fb3", 50: "#b33a3a", 100: "#222", 500: "#7a3fb3" };
  const CHIPS = [1, 5, 10, 25, 50, 100, 500];
  const SPOTS = (() => { const r = []; for (let i = 0; i < 7; i++) { const a = (155 - i * (130 / 6)) * Math.PI / 180; r.push([200 + 162 * Math.cos(a), 262 * Math.sin(a) + 14]); } return r; })();
  const SHOE = [372, 28];
  function feltSVG() {
    const spots = SPOTS.map(([x, y], i) => { const ang = Math.atan2(y - 14, x - 200) * 180 / Math.PI - 90; return `<rect x="${x - 21}" y="${y - 25}" width="42" height="50" rx="5" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.75)" stroke-width="2" transform="rotate(${ang} ${x} ${y})"/>`; }).join("");
    return `<svg viewBox="0 0 400 350" preserveAspectRatio="xMidYMid meet"><defs>
<radialGradient id="bjf" cx="50%" cy="0%" r="95%"><stop offset="0" stop-color="#2f6bd6"/><stop offset=".55" stop-color="#1d4fae"/><stop offset="1" stop-color="#123577"/></radialGradient>
<path id="bja1" d="M 100 118 A 100 92 0 0 0 300 118"/><path id="bja2" d="M 84 128 A 116 104 0 0 0 316 128"/></defs>
<path d="M0 0 H400 V0 A200 350 0 0 1 0 0 Z" fill="#0b2557"/>
<path d="M6 0 H394 A194 342 0 0 1 6 0 Z" fill="url(#bjf)"/>
<path d="M58 0 A142 200 0 0 0 342 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
<path d="M44 0 A156 228 0 0 0 356 0" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
<text x="200" y="88" text-anchor="middle" font-family="Georgia,serif" font-size="25" fill="#fff" letter-spacing="2">BLACK JACK</text>
<line x1="150" y1="95" x2="250" y2="95" stroke="#e0414b" stroke-width="1.5"/>
<text x="200" y="111" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="#fff">Paie 3 pour 2</text>
<text font-family="Georgia,serif" font-size="11.5" fill="#fff"><textPath href="#bja1" startOffset="50%" text-anchor="middle">La banque tire à 16 · reste à 17</textPath></text>
<text font-family="Georgia,serif" font-size="9" fill="rgba(255,255,255,.85)" letter-spacing="1"><textPath href="#bja2" startOffset="50%" text-anchor="middle">2 pour 1 · ASSURANCE · 2 pour 1</textPath></text>
<text x="30" y="22" font-size="20" fill="#e0414b">♥︎</text><text x="355" y="22" font-size="20" fill="#e0414b">♦︎</text>
<text x="104" y="40" font-size="18" fill="#0b1630">♠︎</text><text x="282" y="40" font-size="18" fill="#0b1630">♣︎</text>
<rect x="352" y="8" width="40" height="34" rx="5" fill="#3b2a1a" stroke="#c9a15a"/><text x="372" y="31" text-anchor="middle" font-size="10" fill="#c9a15a" font-weight="700">SABOT</text>
${spots}</svg>`;
  }
  function startBJ() {
    const run = ++RUN; const A = shell("Blackjack"); root.classList.add("bjmode");
    const CORE = window.SC_CORE; let bank = CORE ? CORE.P.tokens : 100;
    const save = () => { if (CORE) { CORE.P.tokens = bank; CORE.save(); } };
    const val = (c) => c.r === "A" ? 11 : ["J", "Q", "K", "10"].includes(c.r) ? 10 : +c.r;
    const score = (h) => { let t = h.reduce((a, c) => a + val(c), 0), a = h.filter((c) => c.r === "A").length; while (t > 21 && a) { t -= 10; a--; } return t; };
    const soft = (h) => { let t = h.reduce((a, c) => a + val(c), 0), a = h.filter((c) => c.r === "A").length; while (t > 21 && a) { t -= 10; a--; } return a > 0 && t <= 21; };
    let shoe = deck(6);
    const take = (hole) => { if (shoe.length < 60) shoe = deck(6); const c = { ...shoe.shift(), nw: true, hole: !!hole }; return c; };
    let bets = Array(7).fill(0), last = null, chip = 25, hands = [], dl = [], phase = "bet", cur = -1, msg = "Touche une case pour miser (1 à 7 mains)", results = [];
    const isBJ = (h) => h.cards.length === 2 && score(h.cards) === 21 && !h.split;
    function pos(spot, k, sub, nsub) {
      const [x, y] = SPOTS[spot]; const off = nsub > 1 ? (sub - (nsub - 1) / 2) * 30 : 0;
      return [x + off + k * 13, y - 34 - k * 5];
    }
    const pct = (x, y) => `left:${x / 4}%;top:${y / 3.5}%`;
    function cardAt(c, x, y, z) {
      const W = A.querySelector(".bjw"); const w = W ? W.clientWidth : 380, h = w * 0.875;
      const dx = ((SHOE[0] - x) / 400 * w).toFixed(0) + "px", dy = ((SHOE[1] - y) / 350 * h).toFixed(0) + "px";
      const st = `style="${pct(x, y)};z-index:${z};--dx:${dx};--dy:${dy}"`;
      const html = c.hole ? back(c.nw ? "nw" : "").replace('class="', `${st} class="`) : card(c, c.nw ? "nw" : "", st);
      c.nw = false; return html;
    }
    function stackHTML(amount, x, y) {
      if (!amount) return "";
      const parts = []; let r = amount; for (const v of [500, 100, 50, 25, 10, 5, 1]) while (r >= v && parts.length < 5) { parts.push(v); r -= v; }
      return `<div class="bjstack" style="${pct(x, y)}">${parts.reverse().map((v) => `<div class="bjtok" style="background:${CHIPC[v]};color:${CHIPC[v]}${v === 1 ? ";border-color:#1b2333" : ""}"><span style="color:${v === 1 ? "#1b2333" : "#fff"}">${v}</span></div>`).join("")}<div class="bjamt">${amount}</div></div>`;
    }
    function render() {
      if (run !== RUN) return;
      let html = feltSVG();
      // cases de mise
      for (let i = 0; i < 7; i++) { const [x, y] = SPOTS[i]; const act = hands[cur] && hands[cur].spot === i && phase === "play"; html += `<div class="bjspot ${act ? "act" : ""}" data-s="${i}" style="${pct(x, y)}"></div>`; }
      // jetons
      if (phase === "bet") for (let i = 0; i < 7; i++) html += stackHTML(bets[i], SPOTS[i][0], SPOTS[i][1] + 22);
      else hands.forEach((h, hi) => { const n = hands.filter((o) => o.spot === h.spot).length; const [x, y] = pos(h.spot, 0, h.sub, n); html += stackHTML(h.bet, x, SPOTS[h.spot][1] + 22); });
      // cartes joueurs
      hands.forEach((h) => { const n = hands.filter((o) => o.spot === h.spot).length; h.cards.forEach((c, k) => { const [x, y] = pos(h.spot, k, h.sub, n); html += cardAt(c, x, y, 5 + k); });
        if (h.cards.length) { const [x, y] = pos(h.spot, h.cards.length - 1, h.sub, n); html += `<div class="bjsc" style="${pct(x + 14, y - 34)}">${score(h.cards)}</div>`; }
        if (h.res) { const [x, y] = pos(h.spot, 0, h.sub, n); html += `<div class="bjres ${h.res[1]}" style="${pct(x + 8, y + 26)}">${h.res[0]}</div>`; } });
      // chat dore : la main qui doit jouer
      if (phase === "play" && hands[cur]) { const h = hands[cur]; const n = hands.filter((o) => o.spot === h.spot).length; const [x, y] = pos(h.spot, Math.max(0, h.cards.length - 1), h.sub, n); html += `<div class="bjcat" style="${pct(x, Math.max(30, y - 36))}"><img src="icon-192.png" alt=""><span>⬇</span></div>`; }
      // croupier
      dl.forEach((c, k) => { html += cardAt(c, 172 + k * 28, 40, 5 + k); });
      if (dl.length && !dl.some((c) => c.hole)) html += `<div class="bjsc" style="${pct(172 + dl.length * 28, 22)}">${score(dl)}</div>`;
      const total = bets.reduce((a, b) => a + b, 0);
      let ctrl = "";
      if (phase === "bet") ctrl = `<div class="xchips">${CHIPS.map((v) => `<div class="xchip c${v} ${v === chip ? "sel" : ""}" data-v="${v}" style="background:${CHIPC[v]}">${v}</div>`).join("")}</div>
        <div class="xrow"><button class="xbtn" id="xclr" ${total ? "" : "disabled"}>Effacer</button><button class="xbtn" id="xsame" ${last ? "" : "disabled"}>Mise identique</button><button class="xbtn main" id="xdeal" ${total ? "" : "disabled"}>Distribuer</button></div>`;
      else if (phase === "play" && hands[cur]) { const h = hands[cur]; const two = h.cards.length === 2; const pair = two && val(h.cards[0]) === val(h.cards[1]) && hands.length < 10;
        ctrl = `<div class="xrow"><button class="xbtn main" id="xhit">Tirer</button><button class="xbtn" id="xst">Rester</button><button class="xbtn" id="xdb" ${two && bank >= h.bet ? "" : "disabled"}>Doubler</button><button class="xbtn" id="xsp" ${pair && bank >= h.bet ? "" : "disabled"}>Séparer</button><button class="xbtn" id="xsur" ${two && !h.split ? "" : "disabled"}>Abandonner</button></div>`; }
      else if (phase === "done") ctrl = `<div class="xrow"><button class="xbtn" id="xsame2">Mise identique</button><button class="xbtn main" id="xnew">Nouvelle donne</button></div>`;
      A.innerHTML = `<div class="bjw">${html}</div><div class="xmsg">${msg}</div><div class="bjbank"><span class="bjpurse"><i>🪙</i>Mes jetons : <b>${bank}</b></span><span class="bjpurse">Mises : <b>${phase === "bet" ? total : hands.reduce((a, h) => a + h.bet, 0)}</b></span></div>${ctrl}`;
      A.querySelectorAll(".xchip").forEach((c) => c.onclick = () => { chip = +c.dataset.v; render(); });
      A.querySelectorAll(".bjspot").forEach((s) => s.onclick = () => { if (phase !== "bet") return; const i = +s.dataset.s; if (bank < chip) { msg = "Pas assez de jetons pour ce jeton 😅"; return render(); } if (bets[i] + chip > 1000) { msg = "Mise max 1000 par main"; return render(); } bank -= chip; bets[i] += chip; save(); msg = `${bets.filter((b) => b).length} main(s) en jeu`; render(); });
      const on = (id, f) => { const e = A.querySelector(id); if (e) e.onclick = f; };
      on("#xclr", () => { bank += total; bets = Array(7).fill(0); save(); msg = "Touche une case pour miser"; render(); });
      const same = () => { if (!last) return; const need = last.reduce((a, b) => a + b, 0); const cur0 = bets.reduce((a, b) => a + b, 0); if (bank + cur0 < need) { msg = "Pas assez de jetons pour rejouer la même mise"; return render(); } bank += cur0; bets = last.slice(); bank -= need; save(); };
      on("#xsame", () => { same(); render(); });
      on("#xsame2", () => { reset(); same(); if (bets.some((b) => b)) deal(); else render(); });
      on("#xdeal", deal); on("#xhit", hit); on("#xst", stand); on("#xdb", dbl); on("#xsp", split); on("#xsur", surrender);
      on("#xnew", () => { reset(); render(); });
    }
    function reset() { hands = []; dl = []; bets = Array(7).fill(0); phase = "bet"; cur = -1; msg = bank < 1 ? "Plus assez de jetons : reviens demain pour tes 30 jetons gratuits 🪙" : "Touche une case pour miser (1 à 7 mains)"; }
    async function deal() {
      last = bets.slice();
      // le croupier distribue de sa gauche (ta droite) vers sa droite
      hands = []; for (let i = 6; i >= 0; i--) if (bets[i]) hands.push({ spot: i, sub: 0, cards: [], bet: bets[i], res: null, done: false });
      bets = Array(7).fill(0); phase = "deal"; msg = LVL === 3 ? "Croupier : « " + rand(JOKES) + " »" : "Distribution…"; dl = [];
      for (let round = 0; round < 2; round++) {
        for (const h of hands) { h.cards.push(take()); render(); await wait(280); if (run !== RUN) return; }
        dl.push(take(round === 1)); render(); await wait(280); if (run !== RUN) return;
      }
      // le croupier vérifie s'il a blackjack (As ou 10 visible)
      if (val(dl[0]) >= 10 && score(dl) === 21) { dl[1].hole = false; msg = "Blackjack du croupier !"; return settle(); }
      hands.forEach((h) => { if (isBJ(h)) { h.done = true; h.res = ["BLACKJACK", "w"]; } });
      cur = -1; next();
    }
    function next() {
      cur++; while (cur < hands.length && hands[cur].done) cur++;
      if (cur >= hands.length) return dealerPlay();
      const h = hands[cur]; if (h.cards.length === 1) { h.cards.push(take()); if (score(h.cards) === 21) { h.done = true; render(); return setTimeout(next, 400); } }
      phase = "play"; msg = `Main ${hands.indexOf(h) + 1}/${hands.length} : à toi !`; render();
    }
    function hit() { const h = hands[cur]; h.cards.push(take()); const s = score(h.cards); if (s > 21) { h.done = true; h.res = ["Sauté", "l"]; render(); return setTimeout(next, 450); } if (s === 21) { h.done = true; render(); return setTimeout(next, 350); } render(); }
    function stand() { hands[cur].done = true; next(); }
    function dbl() { const h = hands[cur]; bank -= h.bet; h.bet *= 2; save(); h.cards.push(take()); h.done = true; if (score(h.cards) > 21) h.res = ["Sauté", "l"]; render(); setTimeout(next, 450); }
    function split() {
      const h = hands[cur]; bank -= h.bet; save();
      const h2 = { spot: h.spot, sub: h.sub + 1, cards: [h.cards.pop()], bet: h.bet, res: null, done: false, split: true };
      h.split = true; hands.filter((o) => o.spot === h.spot && o.sub > h.sub).forEach((o) => o.sub++);
      hands.splice(cur + 1, 0, h2); h.cards.push(take());
      if (h.cards[0].r === "A") { h2.cards.push(take()); h.done = h2.done = true; render(); return setTimeout(next, 450); }
      render();
    }
    function surrender() { const h = hands[cur]; const backT = Math.floor(h.bet / 2); bank += backT; save(); h.done = true; h.surr = true; h.res = [`Abandon +${backT}`, "p"]; render(); setTimeout(next, 350); }
    async function dealerPlay() {
      phase = "dealer"; cur = -1; dl[1].hole = false; msg = "Le croupier joue…"; render();
      const alive = hands.some((h) => !h.surr && score(h.cards) <= 21 && !isBJ(h));
      if (alive) while (score(dl) < 17) { await wait(650); if (run !== RUN) return; dl.push(take()); render(); }
      await wait(350); settle();
    }
    function settle() {
      const d = score(dl), dBJ = dl.length === 2 && d === 21; let net = 0, staked = 0;
      hands.forEach((h) => {
        staked += h.bet; if (h.surr) { net += Math.floor(h.bet / 2); return; }
        const m = score(h.cards); let g = 0;
        if (m > 21) { h.res = ["Sauté", "l"]; }
        else if (isBJ(h) && !dBJ) { g = Math.floor(h.bet * 2.5); h.res = [`BLACKJACK +${g - h.bet}`, "w"]; }
        else if (dBJ && !isBJ(h)) { h.res = ["Perdu", "l"]; }
        else if (d > 21 || m > d) { g = h.bet * 2; h.res = [`Gagné +${h.bet}`, "w"]; }
        else if (m === d) { g = h.bet; h.res = ["Égalité", "p"]; }
        else h.res = ["Perdu", "l"];
        bank += g; net += g;
      });
      save(); const diff = net - staked; phase = "done";
      msg = (d > 21 ? "Le croupier saute ! " : dBJ ? "Blackjack du croupier… " : `Croupier : ${d}. `) + (diff > 0 ? `Tu gagnes ${diff} jetons 🎉` : diff < 0 ? `Tu perds ${-diff} jetons` : "Opération blanche");
      STATS(diff > 0); render();
    }
    reset(); render();
  }

  /* ================= ÉCHECS ================= */
  const CHCSS = document.createElement("style");
  CHCSS.textContent = `
#xg .chb{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));--bs:min(100vw,calc(100vh - 230px),640px);width:var(--bs);height:var(--bs);aspect-ratio:1;box-sizing:border-box;margin:0 0 0 50%;transform:translateX(-50%);border:4px solid #6b4a2b;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#xg .chb div{display:flex;align-items:center;justify-content:center;font-size:calc(var(--bs)*.108);line-height:1;min-width:0;min-height:0;overflow:hidden;position:relative;cursor:pointer;user-select:none}
#xg .chb .l{background:#f0d9b5}#xg .chb .d{background:#b58863}
#xg .chb .w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 2px 3px rgba(0,0,0,.6)}#xg .chb .b{color:#1b1b1b;text-shadow:0 1px 1px rgba(255,255,255,.35)}
#xg .chb .sel{box-shadow:inset 0 0 0 4px #ffc93c}
#xg .chb .lm{box-shadow:inset 0 0 0 999px rgba(255,214,0,.28)}
#xg .chb .tg::after{content:"";position:absolute;width:28%;height:28%;border-radius:50%;background:rgba(20,60,20,.45)}
#xg .chb .tg.cap::after{width:86%;height:86%;background:none;border:4px solid rgba(20,60,20,.45)}
#xg .chb .chk{box-shadow:inset 0 0 0 999px rgba(224,65,75,.55)}
#xg .xarea.chx{max-width:640px;overflow-x:hidden;overflow:visible;justify-content:center;gap:4px}#xg .chcap{font-size:22px;min-height:26px;text-align:center;letter-spacing:1px}
`;
  document.head.appendChild(CHCSS);
  const GLY = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const PST = {
    P: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    N: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    B: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    R: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    Q: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    K: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]
  };
  function chNew() {
    const b = Array(64).fill(null), back = "RNBQKBNR";
    for (let i = 0; i < 8; i++) { b[i] = { c: "b", t: back[i] }; b[8 + i] = { c: "b", t: "P" }; b[48 + i] = { c: "w", t: "P" }; b[56 + i] = { c: "w", t: back[i] }; }
    return { b, turn: "w", cs: { wK: 1, wQ: 1, bK: 1, bQ: 1 }, ep: -1, half: 0, hist: [] };
  }
  const DIRS = { N: [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], B: [[-1,-1],[-1,1],[1,-1],[1,1]], R: [[-1,0],[1,0],[0,-1],[0,1]], K: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] };
  DIRS.Q = DIRS.B.concat(DIRS.R);
  function attacked(S, sq, by) {
    const b = S.b, r = sq >> 3, f = sq & 7;
    const pr = by === "w" ? r + 1 : r - 1;
    for (const df of [-1, 1]) { const ff = f + df; if (pr >= 0 && pr < 8 && ff >= 0 && ff < 8) { const p = b[pr * 8 + ff]; if (p && p.c === by && p.t === "P") return true; } }
    for (const [dr, df] of DIRS.N) { const rr = r + dr, ff = f + df; if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) { const p = b[rr * 8 + ff]; if (p && p.c === by && p.t === "N") return true; } }
    for (const [dr, df] of DIRS.K) { const rr = r + dr, ff = f + df; if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) { const p = b[rr * 8 + ff]; if (p && p.c === by && p.t === "K") return true; } }
    for (const [dr, df] of DIRS.Q) {
      let rr = r + dr, ff = f + df;
      while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
        const p = b[rr * 8 + ff];
        if (p) { if (p.c === by && (p.t === "Q" || (p.t === "R" && (dr === 0 || df === 0)) || (p.t === "B" && dr !== 0 && df !== 0))) return true; break; }
        rr += dr; ff += df;
      }
    }
    return false;
  }
  function pseudo(S) {
    const b = S.b, me = S.turn, op = me === "w" ? "b" : "w", mv = [];
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p || p.c !== me) continue;
      const r = sq >> 3, f = sq & 7;
      if (p.t === "P") {
        const d = me === "w" ? -1 : 1, start = me === "w" ? 6 : 1, last = me === "w" ? 0 : 7;
        const one = (r + d) * 8 + f;
        if (r + d >= 0 && r + d < 8 && !b[one]) { mv.push({ f: sq, t: one, pr: r + d === last ? "Q" : null }); if (r === start && !b[(r + 2 * d) * 8 + f]) mv.push({ f: sq, t: (r + 2 * d) * 8 + f, dbl: 1 }); }
        for (const df of [-1, 1]) { const ff = f + df, rr = r + d; if (ff < 0 || ff > 7 || rr < 0 || rr > 7) continue; const t = rr * 8 + ff; if (b[t] && b[t].c === op) mv.push({ f: sq, t, cap: b[t].t, pr: rr === last ? "Q" : null }); else if (t === S.ep) mv.push({ f: sq, t, ep: 1, cap: "P" }); }
      } else if (p.t === "N" || p.t === "K") {
        for (const [dr, df] of DIRS[p.t]) { const rr = r + dr, ff = f + df; if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue; const t = rr * 8 + ff; if (!b[t] || b[t].c === op) mv.push({ f: sq, t, cap: b[t] ? b[t].t : null }); }
        if (p.t === "K") {
          const row = me === "w" ? 56 : 0;
          if (sq === row + 4 && S.cs[me + "K"] && !b[row + 5] && !b[row + 6] && b[row + 7] && b[row + 7].t === "R" && !attacked(S, row + 4, op) && !attacked(S, row + 5, op) && !attacked(S, row + 6, op)) mv.push({ f: sq, t: row + 6, castle: "K" });
          if (sq === row + 4 && S.cs[me + "Q"] && !b[row + 3] && !b[row + 2] && !b[row + 1] && b[row] && b[row].t === "R" && !attacked(S, row + 4, op) && !attacked(S, row + 3, op) && !attacked(S, row + 2, op)) mv.push({ f: sq, t: row + 2, castle: "Q" });
        }
      } else {
        for (const [dr, df] of DIRS[p.t]) { let rr = r + dr, ff = f + df; while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) { const t = rr * 8 + ff; if (b[t]) { if (b[t].c === op) mv.push({ f: sq, t, cap: b[t].t }); break; } mv.push({ f: sq, t }); rr += dr; ff += df; } }
      }
    }
    return mv;
  }
  function make(S, m) {
    const b = S.b, p = b[m.f], u = { m, cap: b[m.t], cs: { ...S.cs }, ep: S.ep, half: S.half, pt: p.t };
    if (m.ep) { const cs = S.turn === "w" ? m.t + 8 : m.t - 8; u.epc = b[cs]; b[cs] = null; }
    b[m.t] = p; b[m.f] = null;
    if (m.pr) p.t = m.pr;
    if (m.castle) { const row = S.turn === "w" ? 56 : 0; if (m.castle === "K") { b[row + 5] = b[row + 7]; b[row + 7] = null; } else { b[row + 3] = b[row]; b[row] = null; } }
    if (p.t === "K") { S.cs[S.turn + "K"] = 0; S.cs[S.turn + "Q"] = 0; }
    for (const [sq, k] of [[56, "wQ"], [63, "wK"], [0, "bQ"], [7, "bK"]]) if (m.f === sq || m.t === sq) S.cs[k] = 0;
    S.ep = m.dbl ? (m.f + m.t) / 2 : -1;
    S.half = p.t === "P" || u.cap ? 0 : S.half + 1;
    S.turn = S.turn === "w" ? "b" : "w";
    return u;
  }
  function unmake(S, u) {
    const b = S.b, m = u.m;
    S.turn = S.turn === "w" ? "b" : "w";
    const p = b[m.t]; p.t = u.pt; b[m.f] = p; b[m.t] = u.cap;
    if (m.ep) { const cs = S.turn === "w" ? m.t + 8 : m.t - 8; b[cs] = u.epc; }
    if (m.castle) { const row = S.turn === "w" ? 56 : 0; if (m.castle === "K") { b[row + 7] = b[row + 5]; b[row + 5] = null; } else { b[row] = b[row + 3]; b[row + 3] = null; } }
    S.cs = u.cs; S.ep = u.ep; S.half = u.half;
  }
  const kingSq = (S, c) => S.b.findIndex((p) => p && p.c === c && p.t === "K");
  const inCheck = (S, c) => attacked(S, kingSq(S, c), c === "w" ? "b" : "w");
  function legalMoves(S) { const me = S.turn, out = []; for (const m of pseudo(S)) { const u = make(S, m); if (!inCheck(S, me)) out.push(m); unmake(S, u); } return out; }
  function evalS(S) {
    let s = 0;
    for (let i = 0; i < 64; i++) { const p = S.b[i]; if (!p) continue; const v = VAL[p.t] + PST[p.t][p.c === "w" ? i : (7 - (i >> 3)) * 8 + (i & 7)]; s += p.c === "w" ? v : -v; }
    return S.turn === "w" ? s : -s;
  }
  function order(ms) { return ms.sort((a, b) => (b.cap ? VAL[b.cap] * 10 - 1 : 0) + (b.pr ? 800 : 0) - ((a.cap ? VAL[a.cap] * 10 - 1 : 0) + (a.pr ? 800 : 0))); }
  let NODES = 0;
  function quiesce(S, a, bt, d) {
    NODES++;
    const st = evalS(S); if (st >= bt) return bt; if (a < st) a = st; if (d <= 0) return a;
    for (const m of order(pseudo(S).filter((x) => x.cap))) { const me = S.turn; const u = make(S, m); if (inCheck(S, me)) { unmake(S, u); continue; } const sc = -quiesce(S, -bt, -a, d - 1); unmake(S, u); if (sc >= bt) return bt; if (sc > a) a = sc; }
    return a;
  }
  let DEADLINE = 0, ABORT = false;
  function negamax(S, d, a, bt, ply) {
    NODES++;
    if (DEADLINE && (NODES & 1023) === 0 && Date.now() > DEADLINE) ABORT = true;
    if (ABORT) return 0;
    if (d <= 0) return quiesce(S, a, bt, 4);
    const ms = legalMoves(S);
    if (!ms.length) return inCheck(S, S.turn) ? -100000 + ply : 0;
    for (const m of order(ms)) { const u = make(S, m); const sc = -negamax(S, d - 1, -bt, -a, ply + 1); unmake(S, u); if (sc >= bt) return bt; if (sc > a) a = sc; }
    return a;
  }
  function bestMove(S, lvl) {
    const ms = legalMoves(S); if (!ms.length) return null;
    if (lvl <= 0 && Math.random() < 0.35) return rand(ms);
    if (lvl >= 4) {
      /* niveau Chat : recherche de plus en plus profonde tant que le temps le permet */
      let best = null; const T0 = Date.now();
      for (let d = 3; d <= 6; d++) {
        const ms2 = best ? [best].concat(ms.filter((m) => m !== best)) : order(ms.slice());
        let b2 = null, s2 = -1e9; NODES = 0; ABORT = false; DEADLINE = d > 3 ? T0 + 1600 : 0;
        for (const m of ms2) { const u = make(S, m); const sc = -negamax(S, d - 1, -1e9, -s2, 1); unmake(S, u); if (ABORT) break; if (sc > s2) { s2 = sc; b2 = m; } }
        DEADLINE = 0;
        if (ABORT) { ABORT = false; break; }
        best = b2 || best;
        if (Date.now() - T0 > 400) break;
      }
      return best;
    }
    const depth = lvl >= 2 ? 3 : lvl === 1 ? 2 : 1;
    let best = null, bs = -1e9; NODES = 0;
    for (const m of order(ms.slice())) { const u = make(S, m); const sc = -negamax(S, depth - 1, -1e9, -bs, 1) + (lvl <= 0 ? Math.random() * 60 : lvl === 1 ? Math.random() * 15 : 0); unmake(S, u); if (sc > bs) { bs = sc; best = m; } }
    return best;
  }
  window.SC_chessBest = async (lvl) => { const S = chNew(); const t = Date.now(); const m = lvl >= 4 ? await window.CATAI.chess(S, []) : bestMove(S, lvl); return { ok: !!m, ms: Date.now() - t }; };
  function startChess() {
    const run = ++RUN; const A = shell("Échecs"); A.classList.add("chx");
    const S = chNew(); let sel = -1, targets = [], last = null, over = false, msg = CATON() ? "Le Chat 😎 : « On verra bien. » Tu joues les blancs, à toi !" : "Tu joues les blancs. À toi !", capW = [], capB = [];
    const lv = LVL === 3 ? 1 : LVL;
    function render() {
      if (run !== RUN) return;
      const chk = inCheck(S, S.turn) ? kingSq(S, S.turn) : -1;
      let h = '<div class="chcap">' + capB.map((t) => GLY[t]).join("") + '</div><div class="chb">';
      for (let i = 0; i < 64; i++) {
        const p = S.b[i], dark = ((i >> 3) + (i & 7)) % 2 === 1, tg = targets.find((m) => m.t === i);
        h += `<div data-q="${i}" class="${dark ? "d" : "l"} ${p ? p.c : ""} ${i === sel ? "sel" : ""} ${last && (last.f === i || last.t === i) ? "lm" : ""} ${tg ? "tg" + (S.b[i] || tg.ep ? " cap" : "") : ""} ${i === chk ? "chk" : ""}">${p ? GLY[p.t] : ""}</div>`;
      }
      h += '</div><div class="chcap">' + capW.map((t) => GLY[t]).join("") + `</div><div class="xmsg">${msg}</div><div class="xrow"><button class="xbtn" id="xund" ${S.hist.length >= 2 && !over ? "" : "disabled"}>↶ Annuler</button><button class="xbtn main" id="xnewc">Nouvelle partie</button></div>`;
      A.innerHTML = h;
      A.querySelectorAll("[data-q]").forEach((e) => e.onclick = () => tap(+e.dataset.q));
      A.querySelector("#xnewc").onclick = () => startChess();
      A.querySelector("#xund").onclick = () => { tok++; const nk = S.turn === "b" && !over ? 1 : 2; for (let k = 0; k < nk && S.hist.length; k++) { const u = S.hist.pop(); if (u.cap) (u.m && S.turn === "b" ? capW : capB).pop(); unmake(S, u); } capW = []; capB = []; recountCaps(); sel = -1; targets = []; last = null; msg = "Coup annulé"; render(); };
    }
    function recountCaps() {
      const init = { P: 8, N: 2, B: 2, R: 2, Q: 1 }; const cnt = { w: {}, b: {} };
      S.b.forEach((p) => { if (p) cnt[p.c][p.t] = (cnt[p.c][p.t] || 0) + 1; });
      for (const t of ["Q", "R", "B", "N", "P"]) { for (let k = 0; k < Math.max(0, init[t] - (cnt.b[t] || 0)); k++) capW.push(t); for (let k = 0; k < Math.max(0, init[t] - (cnt.w[t] || 0)); k++) capB.push(t); }
    }
    function status() {
      const ms = legalMoves(S);
      if (!ms.length) { over = true; const mate = inCheck(S, S.turn); const iWin = mate && S.turn === "b"; msg = mate ? (iWin ? "Échec et mat ! Tu gagnes 🏆" : "Échec et mat… l'ordinateur gagne") : "Pat : partie nulle 🤝"; if (!mate) window.EC_draw = 1; STATS(iWin); return true; }
      if (S.half >= 100) { over = true; msg = "Nulle (règle des 50 coups) 🤝"; window.EC_draw = 1; STATS(false); return true; }
      const left = S.b.filter((p) => p && p.t !== "K"); if (!left.length) { over = true; msg = "Nulle : il ne reste que les rois 🤝"; window.EC_draw = 1; STATS(false); return true; }
      msg = inCheck(S, S.turn) ? (S.turn === "w" ? "Échec ! Protège ton roi" : "Échec au roi adverse !") : S.turn === "w" ? "À toi !" : "L'ordinateur réfléchit…";
      return false;
    }
    let tok = 0; const snapP = () => ({ b: S.b.map((p) => p && { c: p.c, t: p.t }), turn: S.turn, cs: { ...S.cs }, ep: S.ep, half: S.half }), past = [];
    function play(m) { past.length = S.hist.length; past.push(snapP()); const u = make(S, m); S.hist.push(u); last = m; capW = []; capB = []; recountCaps(); }
    function tap(q) {
      if (over || S.turn !== "w") return;
      const tg = targets.find((m) => m.t === q);
      if (tg) { play(tg); sel = -1; targets = []; const end = status(); render(); if (!end) setTimeout(ai, 250); return; }
      const p = S.b[q];
      if (p && p.c === "w") { sel = q; targets = legalMoves(S).filter((m) => m.f === q); } else { sel = -1; targets = []; }
      render();
    }
    async function ai() {
      if (run !== RUN || over) return;
      let m = null; const n0 = ++tok;
      if (lv >= 4) { try { const r = await window.CATAI.chess(S, past); if (r) m = legalMoves(S).find((x) => x.f === r.f && x.t === r.t) || null; } catch (e) {} }
      if (run !== RUN || tok !== n0 || S.turn !== "b") return; /* partie quittee ou coup annule pendant la reflexion */
      if (!m) m = bestMove(S, lv);
      if (!m) { status(); render(); return; }
      play(m); if (LVL === 3 && Math.random() < 0.25) msg = rand(JOKES); status(); render();
    }
    render();
  }

  /* ================= SOLITAIRE (Klondike, tirage 1 carte) — 14/12 ================= */
  const RV = { A: 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, J: 11, Q: 12, K: 13 };
  window.EC_solRng = null; /* graine de la Donne du jour (sinon hasard sécurisé) */
  function startSolitaire() {
    const run = ++RUN; const A = shell("Solitaire"); A.classList.add("solx");
    const daily = !!window.EC_solRng;
    const rng = window.EC_solRng || (() => { const b = new Uint32Array(1); try { crypto.getRandomValues(b); return b[0] / 4294967296; } catch (e) { return Math.random(); } });
    window.EC_solRng = null;
    const d = []; for (const s of SUITS) for (const r of RANKS) d.push({ s, r });
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    let S = { tab: [], stock: [], waste: [], fnd: { S: [], H: [], D: [], C: [] }, moves: 0 };
    for (let k = 0; k < 7; k++) S.tab.push(d.splice(0, k + 1).map((c, i) => ({ c, up: i === k })));
    S.stock = d.map((c) => ({ c, up: false }));
    const t0 = Date.now(); let undo = [], done = false, msg = "Touche une carte : elle va toute seule à la bonne place ✨";
    const snap = () => JSON.stringify(S);
    const push = () => { undo.push(snap()); if (undo.length > 200) undo.shift(); };
    const isRed = (c) => red(c.s);
    const canTab = (c, col) => { const t = S.tab[col]; if (!t.length) return c.r === "K"; const top = t[t.length - 1]; return top.up && isRed(top.c) !== isRed(c) && RV[top.c.r] === RV[c.r] + 1; };
    const canF = (c) => { const f = S.fnd[c.s]; return f.length ? RV[f[f.length - 1].r] === RV[c.r] - 1 : c.r === "A"; };
    const flip = () => S.tab.forEach((t) => { if (t.length && !t[t.length - 1].up) t[t.length - 1].up = true; });
    const nF = () => SUITS.reduce((a, s) => a + S.fnd[s].length, 0);
    window.EC_solScore = () => nF() * 10 + (nF() === 52 ? Math.max(0, 900 - Math.round((Date.now() - t0) / 1000)) : 0);
    function bestTab(c, from, kingSeq) {
      const cols = [0, 1, 2, 3, 4, 5, 6].filter((k) => k !== from && canTab(c, k));
      if (!cols.length) return -1;
      const ne = cols.filter((k) => S.tab[k].length); if (ne.length) return ne[0];
      return kingSeq ? cols[0] : -1;
    }
    function tapTab(col, i) {
      const t = S.tab[col]; const x = t[i]; if (!x || !x.up) return false;
      if (i === t.length - 1 && canF(x.c)) { push(); S.fnd[x.c.s].push(t.pop().c); return true; }
      const whole = i === 0; const k = bestTab(x.c, col, !(x.c.r === "K" && whole));
      if (k < 0) return false;
      push(); S.tab[k].push(...t.splice(i)); return true;
    }
    function tapWaste() {
      const x = S.waste[S.waste.length - 1]; if (!x) return false;
      if (canF(x.c)) { push(); S.fnd[x.c.s].push(S.waste.pop().c); return true; }
      const k = bestTab(x.c, -1, true); if (k < 0) return false;
      push(); S.tab[k].push({ c: S.waste.pop().c, up: true }); return true;
    }
    function tapFnd(s) {
      const f = S.fnd[s]; const c = f[f.length - 1]; if (!c) return false;
      const k = bestTab(c, -1, true); if (k < 0) return false;
      push(); S.tab[k].push({ c: f.pop(), up: true }); return true;
    }
    function tapStock() {
      push();
      if (S.stock.length) { const x = S.stock.pop(); x.up = true; S.waste.push(x); }
      else if (S.waste.length) { S.stock = S.waste.reverse().map((x) => ({ c: x.c, up: false })); S.waste = []; }
      else { undo.pop(); return false; }
      return true;
    }
    const canAuto = () => !S.stock.length && !S.waste.length && S.tab.every((t) => t.every((x) => x.up));
    async function autoFinish() {
      while (run === RUN && nF() < 52) {
        let moved = false;
        for (let k = 0; k < 7 && !moved; k++) { const t = S.tab[k]; if (t.length && canF(t[t.length - 1].c)) { S.fnd[t[t.length - 1].c.s].push(t.pop().c); moved = true; } }
        if (!moved) break; render(); await wait(90);
      }
      check();
    }
    function check() {
      if (done || nF() < 52) return;
      done = true; const sec = Math.round((Date.now() - t0) / 1000);
      window.EC_solFast = sec < 300;
      if (daily) STATS = () => {};
      msg = `Bravo ! Réussi en ${Math.floor(sec / 60)} min ${sec % 60} s 🏆`; render();
      setTimeout(() => { if (run === RUN) { STATS(true); const recH = window.EC_rec ? window.EC_rec.add("solitaire", [{ n: window.EC_rec.myName(), s: sec }]) : ""; dlg(`<h2>Solitaire réussi ! 🏆</h2><p>${S.moves} coups · ${Math.floor(sec / 60)} min ${sec % 60} s</p>${recH}`, daily ? [["Voir mon score", () => root.querySelector("#xq").click()]] : [["Menu", () => root.querySelector("#xq").click()], ["Nouvelle donne", () => startSolitaire()]]); } }, 900);
    }
    function act(ok, el) {
      if (ok) { S.moves++; flip(); msg = ""; render(); check(); }
      else { msg = "Pas de place pour cette carte pour l'instant"; render(); }
    }
    function render() {
      if (run !== RUN) return;
      /* 21/12 (Antoine) : cartes plus longues (x1,58) et colonnes calculees pour ne plus chevaucher le message et les boutons */
      const W = Math.min(innerWidth, 520) - 16, cw = Math.max(36, Math.min(78, Math.floor((W - 6 * 5) / 7)));
      const ch = Math.round(cw * 1.58);
      const avail = (A.clientHeight || innerHeight - 90) - 20;
      const H = Math.max(ch + 120, avail - (ch + 10) - 150 - (render._cut || 0));
      const maxLen = Math.max(...S.tab.map((t) => t.length), 1);
      const upO = Math.max(14, Math.min(Math.round(cw * 0.6), Math.floor((H - ch) / Math.max(1, maxLen - 1)))), dnO = Math.max(6, Math.round(upO * 0.35));
      const st = `--w:${cw}px`;
      const fnd = SUITS.map((s) => { const f = S.fnd[s]; return f.length ? card(f[f.length - 1], "", `data-f="${s}" style="${st}"`) : `<div class="xc xslot" data-f="${s}" style="${st}"><span>${SYM[s]}</span></div>`; }).join("");
      const wtop = S.waste[S.waste.length - 1];
      const colH = (t) => t.reduce((y, x, i) => i < t.length - 1 ? y + (x.up ? upO : dnO) : y, 0) + ch;
      const cols = S.tab.map((t, k) => { let y = 0; return `<div class="xcol" style="width:${cw}px;height:${Math.min(H, Math.max(ch, colH(t)))}px">${t.length ? t.map((x, i) => { const h = `<div class="xpos" style="top:${y}px">${x.up ? card(x.c, "", `data-t="${k}" data-i="${i}" style="${st}"`) : back(`" style="${st}`)}</div>`; y += x.up ? upO : dnO; return h; }).join("") : `<div class="xc xslot" data-t="${k}" data-i="0" style="${st}"><span>R</span></div>`}</div>`; }).join("");
      A.innerHTML = `<div class="xrow xsolt" style="justify-content:space-between;width:100%;gap:4px">
        <div style="display:flex;gap:5px">${S.stock.length ? `<div id="xstk">${back(`" style="${st}`)}</div>` : `<div class="xc xslot" id="xstk" style="${st}"><span>↺</span></div>`}${wtop ? card(wtop.c, "", `id="xwst" style="${st}"`) : `<div class="xc xslot" style="${st}"></div>`}</div>
        <div style="display:flex;gap:5px">${fnd}</div></div>
        <div class="xrow xsol" style="flex-wrap:nowrap;align-items:flex-start;gap:5px">${cols}</div>
        <div class="xmsg">${msg}</div>
        <div class="xrow"><button class="xbtn" id="xun" ${undo.length ? "" : "disabled"}>↶ Annuler</button>${canAuto() && nF() < 52 ? `<button class="xbtn main" id="xauto">⚡ Terminer</button>` : ""}${daily ? "" : `<button class="xbtn" id="xnew">Nouvelle donne</button>`}</div>
        <div class="xlab">${nF()} / 52 cartes rangées · ${S.moves} coups</div>`;
      const on = (sel, f) => A.querySelectorAll(sel).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); if (!done) f(e); });
      on("#xstk", () => act(tapStock()));
      on("#xwst", () => act(tapWaste()));
      on("[data-f]", (e) => act(tapFnd(e.dataset.f)));
      on("[data-t]", (e) => { if (e.classList.contains("xslot")) return; act(tapTab(+e.dataset.t, +e.dataset.i)); });
      on("#xun", () => { if (undo.length) { S = JSON.parse(undo.pop()); msg = ""; render(); } });
      on("#xauto", () => autoFinish());
      on("#xnew", () => { if (S.moves < 3 || done) return startSolitaire(); /* 27/12 (Antoine) : une partie abandonnee est une partie perdue */
        dlg("<p><b>Abandonner cette donne ?</b></p><p>Elle comptera comme perdue : <b>−5 XP</b>.</p>", [["Continuer ma partie", () => {}], ["Abandonner", () => { done = true; STATS(false); startSolitaire(); }]]); });
      /* si ca deborde encore (petit ecran), on resserre les colonnes une fois */
      const over = A.scrollHeight - A.clientHeight;
      if (over > 2 && !render._fix && (render._cut || 0) < 400) { render._fix = 1; render._cut = (render._cut || 0) + over + 4; render(); render._fix = 0; }
    }
    render();
  }

  window.SCX = {
    modes: ["huit", "blackjack", "echecs", "solitaire"],
    start(mode, lvl, exit, stats) {
      if (SUSP && SUSP.mode === mode && SUSP.run === RUN && !window.EC_solRng && root.innerHTML) { SUSP = null; EXIT = exit || EXIT; STATS = stats || STATS; root.classList.add("on"); document.body.classList.add("xgon"); try { if (window.EC_toast) window.EC_toast("On reprend ta partie 🃏"); } catch (e) {} return; }
      SUSP = null; SUSPOK = !window.EC_solRng;
      { const C = window.SC_CORE, b = C && C.P && C.P.aiNames && C.level().n >= 10 ? C.P.aiNames : ["Sarah", "Camille", "Lucas"]; for (let k = 1; k < 4; k++) NAMES[k] = b[k - 1]; } /* 29/12 : noms choisis dans le profil, aussi au 8 americain */
      NAMES[2] = CATON() || (mode === "huit" && lvl >= 4) ? "Le Chat" : NAMES[2]; curMode = mode; LVL = lvl; EXIT = exit || (() => {}); STATS = stats || (() => {}); (mode === "huit" ? startHuit : mode === "echecs" ? startChess : mode === "solitaire" ? startSolitaire : startBJ)(); }
  };
})();


/* ===================== EasyCards : récompenses, XP, animations, règles ===================== */
(function () {
  const C = () => window.SC_CORE;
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
  /* 27/12 (Antoine) : nouveau jingle de victoire, compose pour EasyCards (cuivres, basse, caisse claire, cymbale), environ 3 s */
  function drum(t0, d, vol, hp) { const a = ac(); if (!a) return; const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); const s = a.createBufferSource(), g = a.createGain(), h = a.createBiquadFilter(); s.buffer = b; h.type = "highpass"; h.frequency.value = hp; g.gain.value = vol; s.connect(h); h.connect(g); g.connect(a.destination); s.start(a.currentTime + t0); }
  function fanfare() {
    if (!sndOn()) return;
    const br = (f, t, d, v) => { note(f, t, d, "sawtooth", v || 0.055); note(f * 1.004, t, d, "sawtooth", (v || 0.055) * 0.7); };
    for (let k = 0; k < 6; k++) drum(k * 0.045, 0.06, 0.05 + k * 0.012, 1800); /* roulement */
    [[392, 0.28, 0.13], [392, 0.42, 0.13], [392, 0.56, 0.13], [523, 0.70, 0.34], [466, 1.06, 0.16], [523, 1.24, 0.16], [587, 1.42, 0.3]].forEach(([f, t, d]) => { br(f, t, d, 0.07); br(f * 0.75, t, d, 0.035); });
    [[659, 0.07], [784, 0.06], [1047, 0.05], [523, 0.05]].forEach(([f, v]) => br(f, 1.76, 1.25, v)); /* accord final */
    [[131, 0.7], [131, 1.06], [147, 1.42], [131, 1.76]].forEach(([f, t], i) => note(f, t, i === 3 ? 1.1 : 0.28, "triangle", 0.16));
    [0.7, 1.06, 1.42, 1.76].forEach((t) => drum(t, 0.12, 0.13, 900)); drum(1.76, 1.3, 0.09, 6000);
    [1568, 2093, 2637, 3136].forEach((f, i) => note(f, 1.95 + i * 0.09, 0.22, "sine", 0.035)); /* paillettes */
  }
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
  const cst = document.createElement("style");
  cst.textContent = `
#xcel .pr{position:absolute;font-size:44px;line-height:1;pointer-events:none}
#xcel .stage{position:relative;display:flex;align-items:center;justify-content:center;width:300px;height:190px}
#xxp{position:fixed;inset:0;margin:auto;height:max-content;z-index:100001;width:min(86vw,330px);padding:16px 18px 14px;border-radius:20px;background:linear-gradient(160deg,rgba(28,22,8,.96),rgba(8,10,14,.97));border:2px solid #f3d27a;box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 28px rgba(243,210,122,.45),0 16px 40px rgba(0,0,0,.7);font:800 17px Sora,system-ui,sans-serif;color:#fff;text-align:center;animation:xpop .3s both;transition:opacity .3s}
#xxp .xt{font-size:30px;letter-spacing:.02em;background:linear-gradient(180deg,#fff3c4,#e8c66a 55%,#a87724);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}
#xxp.dn .xt{background:linear-gradient(180deg,#ffd0d0,#ff8a8a);-webkit-background-clip:text;background-clip:text}
#xxp .xn{font:700 14px Sora,system-ui,sans-serif;color:#f6ecd4;margin:2px 0 10px}
#xxp .xb{position:relative;height:22px;border-radius:12px;padding:3px;background:rgba(0,0,0,.5);border:1.5px solid #f3d27a;box-shadow:inset 0 2px 4px rgba(0,0,0,.7),0 0 10px rgba(243,210,122,.35)}
#xxp .xb i{display:block;height:100%;border-radius:9px;background:linear-gradient(180deg,#fff3c4,#f3d27a 40%,#b8862c);box-shadow:0 0 10px rgba(243,210,122,.8),inset 0 1px 0 rgba(255,255,255,.7);transition:width .9s cubic-bezier(.2,.8,.2,1);min-width:0}
#xxp.dn .xb i{background:linear-gradient(180deg,#ffe2a8,#d9a441 45%,#8a5d1c)}
#xxp .lgs10{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin-top:5px}
#xxp .lgs10 b{height:9px;border-radius:3px;background:rgba(255,255,255,.12);transition:background .35s}
#xxp .lgs10 b.on{background:linear-gradient(180deg,#fff3c4,#f3d27a);box-shadow:0 0 6px rgba(243,210,122,.7)}
#xxp .xf{margin-top:8px;font:600 12.5px Sora,system-ui,sans-serif;color:#e8eef7}
#xxp.out{opacity:0}
#xxp .lgl{margin-top:8px;font:600 13px Sora,system-ui,sans-serif;color:#e8eef7}#xxp .lgl i{font-style:normal;color:#8ee08a}#xxp.dn .lgl i{color:#ff8a8a}
.lgn{display:inline-block;padding:1px 9px;border-radius:99px;font-weight:700;line-height:1.35}
.lgn.lg1{background:linear-gradient(180deg,#f0b98a,#b8743f 55%,#8a5228);color:#2b1406;border:1.5px solid #f7d2ae;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 3px rgba(0,0,0,.35),0 2px 5px rgba(0,0,0,.5);text-shadow:0 1px 0 rgba(255,235,210,.6)}
.lgn.lg2{background:linear-gradient(180deg,#ffffff,#c4ccd6 55%,#8d97a5);color:#1d2430;border:1.5px solid #f4f7fb;box-shadow:inset 0 1px 0 #fff,inset 0 -2px 3px rgba(0,0,0,.3),0 2px 5px rgba(0,0,0,.5);text-shadow:0 1px 0 rgba(255,255,255,.8)}
.lgn.lg3,.lgn.lg5{background:linear-gradient(180deg,#fff1a8,#f2c230 50%,#b8860b);color:#3a2700;border:1.5px solid #fff3b0;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),inset 0 -2px 3px rgba(0,0,0,.3),0 2px 6px rgba(0,0,0,.5),0 0 10px rgba(243,194,48,.45);text-shadow:0 1px 0 rgba(255,250,210,.7)}
.lgn.lg4{background:linear-gradient(180deg,#e9fbff,#8fe3ff 45%,#3aa9d6 70%,#b9f0ff);color:#06283a;border:1.5px solid #e6fbff;box-shadow:inset 0 1px 0 #fff,inset 0 -2px 3px rgba(0,0,0,.25),0 2px 6px rgba(0,0,0,.5),0 0 12px rgba(127,220,255,.6);text-shadow:0 1px 0 rgba(255,255,255,.8)}
.lgn.lg5{position:relative;margin:0 16px}
.lgn.lg5::before,.lgn.lg5::after{content:"";position:absolute;top:50%;width:18px;height:26px;transform:translateY(-55%);background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 26'%3E%3Cpath d='M15 25C6 21 3 13 6 2' fill='none' stroke='%23d4a017' stroke-width='1.6'/%3E%3Cg fill='%23f2c230' stroke='%23a67c00' stroke-width='.5'%3E%3Cellipse cx='4' cy='6' rx='1.8' ry='3.4' transform='rotate(-30 4 6)'/%3E%3Cellipse cx='9' cy='7' rx='1.8' ry='3.4' transform='rotate(40 9 7)'/%3E%3Cellipse cx='3.5' cy='12' rx='1.8' ry='3.4' transform='rotate(-40 3.5 12)'/%3E%3Cellipse cx='9.5' cy='13' rx='1.8' ry='3.4' transform='rotate(45 9.5 13)'/%3E%3Cellipse cx='5.5' cy='18' rx='1.8' ry='3.4' transform='rotate(-50 5.5 18)'/%3E%3Cellipse cx='11.5' cy='19' rx='1.8' ry='3.4' transform='rotate(55 11.5 19)'/%3E%3C/g%3E%3C/svg%3E") no-repeat center/contain}
.lgn.lg5::before{left:-17px}.lgn.lg5::after{right:-17px;transform:translateY(-55%) scaleX(-1)}
#xcel .vip{margin-top:6px;font:800 14px Sora,system-ui,sans-serif;color:#2a1d00;background:linear-gradient(135deg,#fff3c4,#e8c66a 40%,#b8862b);padding:5px 12px;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,.4);animation:xpop .4s both .5s}
@keyframes xyarn{0%{transform:translate(-130px,40px) rotate(0)}60%{transform:translate(40px,-70px) rotate(400deg)}100%{transform:translate(112px,-8px) rotate(720deg) scale(.6)}}
@keyframes xtarget{0%,70%{transform:scale(1)}80%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes xmarch{0%{transform:translateX(80px)}60%{transform:translateX(0)}75%{transform:translateX(0) rotate(0)}100%{transform:translateX(30px) rotate(90deg);opacity:.2}}
@keyframes xfan{0%{transform:rotate(0) scale(.3);opacity:0}100%{opacity:1}}
@keyframes xfloat{0%{transform:translateY(0);opacity:0}30%{opacity:1}100%{transform:translateY(-70px) translateX(20px);opacity:0}}
@keyframes xdrop{0%{transform:translateY(-160px) rotate(-20deg)}70%{transform:translateY(0) rotate(5deg)}100%{transform:translateY(0) rotate(0)}}
@keyframes xwave{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-14px) rotate(4deg)}}
@keyframes xlift{0%,100%{transform:translateY(0)}50%{transform:translateY(-36px)}}
@keyframes xflag{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}
@keyframes xmelt{0%{transform:translateY(-40px) rotate(0)}60%{transform:translateY(50px) rotate(160deg)}100%{transform:translateY(50px) rotate(170deg) scaleY(.6)}}
@keyframes xhide{0%{transform:translateY(0)}100%{transform:translateY(64px) scale(.8)}}
@keyframes xbed{0%{transform:translateX(0) rotate(0)}100%{transform:translateX(0) rotate(-90deg) translateY(30px) scale(.8)}}
@keyframes xbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
`;
  document.head.appendChild(cst);
  const P_ = (e, css, anim) => `<span class="pr" style="${css};${anim ? "animation:" + anim : ""}">${e}</span>`;
  const ACES = `<span class="pr" style="left:198px;top:18px;font:800 16px Sora;color:#1b2333;animation:xfan .6s both .3s;display:flex;gap:2px">${["A♠", "A♥", "A♦", "A♣"].map((c, i) => `<i style="font-style:normal;background:#fff;border-radius:5px;padding:6px 3px;color:${i === 1 || i === 2 ? "#e0414b" : "#1b2333"};transform:rotate(${(i - 1.5) * 12}deg);box-shadow:0 2px 6px rgba(0,0,0,.4)">${c}</i>`).join("")}</span>`;
  const WIN = [
    { a: "xwink .9s", emo: "😉", txt: "Bien joué !", fx: "fw" },
    { a: "xjump 1.1s", emo: "😸", txt: "Cha passe !", fx: "conf" },
    { a: "xzoom .8s", emo: "💰", txt: "Jackpot !", fx: "coins" },
    { a: "xspin .9s", emo: "🏆", txt: "Victoire !", fx: "fw" },
    { a: "xdance .5s 3", emo: "😎", txt: "Trop fort !", fx: "conf" },
    { a: "xwink .9s", emo: "😼", txt: "Dans le mille !", fx: "conf", props: P_("🎯", "right:6px;top:60px;font-size:54px", "xtarget 1.6s both") + P_("🧶", "left:20px;top:90px", "xyarn 1.3s cubic-bezier(.3,.6,.4,1) both") },
    { a: "xzoom .8s", emo: "🛡️", txt: "Le chevalier aux 4 As !", fx: "fw", props: ACES + P_("⚔️", "left:58px;top:60px;font-size:40px", "xfan .5s both .2s") + `<span class="pr" style="right:-10px;top:120px;font-size:26px;animation:xmarch 2.2s both">💂💂💂💂</span>` },
    { a: "xdrop .9s", emo: "👑", txt: "Sa Majesté le chat !", fx: "coins", props: P_("👑", "left:122px;top:-8px;font-size:52px", "xdrop .8s both .3s") },
    { a: "xwave 1s 2", emo: "🏄", txt: "Sur la vague du succès !", fx: "conf", props: P_("🌊", "left:40px;top:140px;font-size:60px", "xwave 1s 2") + P_("🌊", "right:40px;top:140px;font-size:60px", "xwave 1s 2 .2s") },
    { a: "xlift .7s 3", emo: "💪", txt: "Miaou-gnifique !", fx: "fw", props: P_("🏋️", "left:40px;top:70px", "xlift .7s 3") + P_("⭐", "right:30px;top:20px", "xfloat 1.4s infinite") }
  ];
  const LOSE = [
    { a: "xsad .8s", emo: "😿", txt: "Miaou…", fx: "" },
    { a: "xdroop 1s", emo: "🌧️", txt: "Miaou… dommage", fx: "rain" },
    { a: "xshrink 1s", emo: "💧", txt: "Miaou… la prochaine fois !", fx: "" },
    { a: "xfall 1s", emo: "🙀", txt: "Aïe, miaou…", fx: "" },
    { a: "xshake .6s", emo: "😾", txt: "Miaou ! Revanche ?", fx: "grey" },
    { a: "xbed 1.4s .6s", emo: "😴", txt: "Bon… je rentre me coucher", fx: "grey", props: P_("🛏️", "left:80px;top:120px;font-size:70px", "") + P_("💤", "right:60px;top:20px", "xfloat 1.6s infinite .8s") },
    { a: "xsad .8s", emo: "🥲", txt: "Même ma glace est tombée…", fx: "", props: P_("🍦", "right:40px;top:40px", "xmelt 1.4s both .3s") },
    { a: "xhide 1.2s .5s", emo: "📦", txt: "Je me cache dans mon carton…", fx: "", props: P_("📦", "left:96px;top:110px;font-size:96px;z-index:2", "") },
    { a: "xdroop 1s", emo: "🏳️", txt: "Je me rends… pour cette fois !", fx: "grey", props: P_("🏳️", "right:46px;top:30px;font-size:54px", "xflag .6s 4") },
    { a: "xshrink 1s", emo: "🥣", txt: "Pas de croquettes ce soir…", fx: "rain", props: P_("🥣", "left:120px;top:140px;font-size:50px", "xbob 1s 3") + P_("🧶", "left:30px;top:120px", "xbob 1.2s 2") }
  ];
  window.SC_ANIMS = { win: WIN.length, lose: LOSE.length };
  function celebrate(win, tok, rocket, info) {
    if (document.getElementById("xcel")) document.getElementById("xcel").remove();
    info = info || {};
    const box = document.createElement("div"); box.id = "xcel"; document.body.appendChild(box);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const list = win ? WIN : LOSE;
    const v = info.draw ? { a: "xwink .9s", emo: "🤝", txt: "Partie nulle, bien défendu !", fx: "" } : info.anim != null && list[info.anim] ? list[info.anim] : rnd(list);
    const cv = document.createElement("canvas"); box.appendChild(cv);
    if (v.fx === "grey") { const g = document.createElement("div"); g.className = "grey"; box.appendChild(g); }
    const stage = document.createElement("div"); stage.className = "stage"; box.appendChild(stage);
    if (v.props) stage.insertAdjacentHTML("beforeend", reduce ? v.props.replace(/animation:[^;"]*/g, "") : v.props);
    const cat = document.createElement("div"); cat.className = "cat"; if (!reduce) cat.style.animation = v.a + " ease-out both"; if (!win && !info.draw) cat.style.filter = "saturate(.55) brightness(.9)";
    cat.innerHTML = `<span class="emo">${v.emo}</span>`; stage.appendChild(cat);
    const b = document.createElement("div"); b.className = "bub"; b.textContent = v.txt; box.appendChild(b);
    if (tok) { const t = document.createElement("div"); t.className = "tok"; t.textContent = `+${tok} jetons 🪙`; box.appendChild(t); }
    if (info.vipBase) { const t = document.createElement("div"); t.className = "vip"; t.textContent = `⭐ VIP : +50 % de bonus → ${info.vipTok} jetons au lieu de ${info.vipBase}`; box.appendChild(t); }
    if (!reduce) {
      if (v.fx === "fw") fireworks(cv, 2400);
      else if (v.fx === "conf") confetti(cv, 2400);
      else if (v.fx === "coins") fireworks(cv, 2400, Array.from({ length: 40 }, () => ({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight, v: 4 + Math.random() * 4, r: Math.random() * 6 })));
      else if (v.fx === "rain") rain(cv, 2400);
    }
    if (win) { fanfare(); if (tok) setTimeout(coinSnd, 2600); } else if (!info.draw) sadTrombone();
    let life = 2800;
    if (rocket) {
      life = 4800;
      setTimeout(() => {
        cat.style.opacity = "0"; stage.querySelectorAll(".pr").forEach((e) => e.remove()); b.textContent = "To the moon ! 🚀 +10 jetons bonus"; b.style.animation = "xpop .35s both";
        const r = document.createElement("div"); r.className = "rocket"; r.innerHTML = `<span class="cat"></span>🚀`; box.appendChild(r); rocketSnd();
        setTimeout(coinSnd, 1500);
      }, 2200);
    }
    let gone = false; const close = () => { if (gone) return; gone = true; const alive = box.isConnected; box.remove(); if (alive && info.xp) xpPop(info); };
    box.style.pointerEvents = "auto"; box.onclick = close;
    setTimeout(close, life);
  }
  window.SC_celebrate = celebrate;
  /* petite fenêtre d'XP (1 s, se ferme seule) : la barre monte après une victoire, descend après une défaite */
  function xpPop(info) {
    /* 15/12 (Antoine) : barre d'XP doree au centre, d'un seul tenant (pas de cases) ;
       les 10 paliers visibles sont reserves aux ligues multijoueur (ligne du dessous) */
    const o = document.getElementById("xxp"); if (o) o.remove();
    let L = null; try { L = C().level(); } catch (e) {}
    const up = info.xp >= 0, x = document.createElement("div"); x.id = "xxp"; x.className = up ? "up" : "dn";
    const pc = (v) => Math.max(0, Math.min(100, v || 0));
    const left = L ? Math.max(0, L.need - L.x) : 0;
    const lg = info.lg, seg10 = (n) => Array.from({ length: 10 }, (_, k) => `<b class="${k < n ? "on" : ""}"></b>`).join("");
    const lgHTML = !lg ? "" : `<div class="lgl">${lg.icon} ${lg.up ? "Nouvelle ligue : " : "Ligue "}<b>${lg.name}</b>${lg.d ? ` <i>${lg.d > 0 ? "+" : "−"}${Math.abs(lg.d)}</i>` : ""}${lg.i < 5 ? `<div class="lgs10">${seg10(lg.up ? 0 : Math.max(0, Math.min(10, lg.step - (lg.d || 0))))}</div><div class="xf">${lg.step} / 10 paliers${lg.i < 4 ? "" : " · puis le classement mondial 🌍"}</div>` : `<div class="xf">🌍 Classement mondial : ${lg.world} pts</div>`}</div>`;
    x.innerHTML = `<div class="xt">${up ? "+" : "−"}${Math.abs(info.xp)} XP</div>${L ? `<div class="xn">${L.name}</div>` : ""}<div class="xb"><i style="width:${pc(info.from)}%"></i></div><div class="xf">${info.to >= 100 ? "Niveau suivant atteint ! 🎉" : `encore ${left} XP pour le niveau ${L ? L.n + 1 : ""}`}</div>${lgHTML}`;
    document.body.appendChild(x);
    x.onclick = () => x.remove();
    setTimeout(() => { const f = x.querySelector(".xb i"); if (f) f.style.width = pc(info.to) + "%"; const g = x.querySelector(".lgs10"); if (g && lg) g.innerHTML = seg10(lg.step); }, 350);
    setTimeout(() => { x.classList.add("out"); setTimeout(() => x.remove(), 300); }, lg ? 3400 : 2400);
  }
  window.SC_xpPop = xpPop;
  /* 27/12 (Antoine) : statistiques par jeu, sur le telephone. g/w parties et victoires, og/ow en ligne, s serie en cours, b meilleure serie, c capots, r belotes */
  const statOf = (P, m) => { P.st = P.st || {}; return P.st[m] = Object.assign({ g: 0, w: 0, og: 0, ow: 0, s: 0, b: 0, c: 0, r: 0 }, P.st[m]); };
  window.EC_statDeal = (m, cap, bel) => { try { if (!cap && !bel) return; const s = statOf(C().P, m); if (cap) s.c++; if (bel) s.r++; C().save(); } catch (e) {} };
  /* ---------- fin de partie : jetons + XP ---------- */
  window.SC_END = function (win, team) {
    const core = C(); if (!core) return { xp: 0, tok: 0 };
    const P = core.P;
    P.games = (P.games || 0) + 1; if (win) P.wins = (P.wins || 0) + 1;
    const L0 = core.level(), before = L0.i, from = Math.round(L0.x / L0.need * 100);
    /* 15/12 (Antoine) : victoire = 2 fois la mise en equipe (2 contre 2 : belote, contree, manille, tarot),
       et 1 fois par adversaire dans les jeux chacun pour soi (1 contre 3 au barbu, whist, president, rami, 8 americain = 3 fois) */
    const G0 = core.G(), md = G0.mode, nP = G0.n || 4;
    const TEAMG = ["belote", "contree", "manille", "tarot"], SOLOG = ["echecs", "solitaire"];
    /* 21/12 (Antoine) : victoire = 50 XP en 2 contre 2 et a 3 joueurs, 60 XP a 4 joueurs (1 contre 3).
       Solitaire (plus facile seul, annulation illimitee) : +15 XP par reussite, +5 si moins de 5 minutes, rien perdu en cas d'abandon. */
    let xp;
    const draw = !!window.EC_draw && !win; window.EC_draw = 0;
    /* 27/12 (Antoine) : solitaire perdu = -5 XP. Mesure sur 40 000 donnes : 11 % de reussite pour un debutant, 47 % pour un joueur attentif ; l'equilibre est a 1 partie gagnee sur 4. */
    if (md === "solitaire") xp = win ? 15 + (window.EC_solFast ? 5 : 0) : -5;
    /* 27/12 (Antoine) : echecs = 1 contre 1, la recompense suit la force de l'adversaire ; partie nulle recompensee ; perdre contre plus fort coute moins */
    else if (md === "echecs") { const k = [0, 1, 2, 1, 3][G0.lvl] || 0; xp = win ? [20, 35, 50, 80][k] : draw ? [5, 10, 20, 40][k] : [-15, -10, -5, -5][k]; }
    else xp = win ? (TEAMG.includes(md) || SOLOG.includes(md) || nP <= 3 ? 50 : 60) : -10; /* 27/12 (Antoine) : defaite -10 au lieu de -20 */
    const catBonus = !!G0.catRun && !win; /* 27/12 (Antoine) : le defi du Chat est un bonus, on n'y perd jamais d'XP */
    if (catBonus) xp = 0;
    window.EC_solFast = false;
    const floor = core.lvFloor(Math.max(P.lvlMax || 0, before));
    if (P.xp + xp < floor) xp = floor - P.xp;
    P.xp += xp;
    if (G0.lvl >= 4) P.catX = (P.catX || 0) + 1; /* experience du Chat */
    const N0 = core.net ? core.net() : null, online = !!(N0 && N0.role !== "solo");
    { const s = statOf(P, md); s.g++; if (win) { s.w++; s.s++; s.b = Math.max(s.b, s.s); } else s.s = 0; if (online) { s.og++; if (win) s.ow++; } }
    /* 14/12 : contre l'ordinateur c'est gratuit et illimité, donc pas de jetons ni de ligue (seulement l'XP) */
    let tok = win && online ? (team ? 18 : 20) : 0, vipBase = 0;
    if (tok && window.EC_isVIP && window.EC_isVIP()) { vipBase = tok; tok = Math.round(tok * 1.5); }
    const vipTok = tok, rocket = win && online && Math.random() < 0.1;
    if (rocket) tok += 10;
    P.tokens += tok;
    P.lvlMax = Math.max(P.lvlMax || 0, core.level().i);
    let lg = null; try { lg = lgApply(win); } catch (e) {}
    core.save();
    const L1 = core.level(), to = L1.i > before ? 100 : Math.round(L1.x / L1.need * 100);
    celebrate(win, tok, rocket, { draw, xp, from, to, vipBase, vipTok, lg });
    if (lg && lg.up) setTimeout(() => window.EC_askReview && window.EC_askReview("ligue"), 6500);
    return { xp, tok, rocket, lg };
  };
  /* ---------- ligues par jeu : Débutant → Bronze → Argent → Or → Diamant (10 étapes chacune) → classement mondial ---------- */
  const LGN = ["Débutant", "Bronze", "Argent", "Or", "Diamant", "Mondial"];
  const LGI = ["🐣", "🥉", "🥈", "🥇", "💎", "🌍"];
  const LGMODES = ["belote", "contree", "manille", "whist", "barbu", "tarot", "president", "cinqrois"]; /* jeux jouables en ligne */
  const lgIdx = (pts) => Math.min(5, Math.floor((pts || 0) / 10));
  /* points gagnés / perdus selon l'écart de score en fin de partie (G.lastMargin, de −1 à +1) :
     victoire juste = +1 … belle victoire = +4 ; défaite de peu = −1 … lourde défaite = −3.
     Seuils calibrés sur des parties simulées (quartiles des victoires, tiers des défaites) : LG_TH[jeu] = [[victoire], [défaite]] */
  /* 13/12 : 196 parties simulées (28 par jeu, IA experte). Jeux en équipe : écart / objectif. Jeux individuels : écart avec le 2e (victoire) ou le 1er (défaite) / étendue des scores ; dernier = −3. */
  const LG_TH = { belote: [[0.15, 0.37, 0.52], [0.2, 0.43]], contree: [[0.32, 0.45, 0.68], [0.38, 0.57]], _: [[0.12, 0.33, 0.53], [0.47, 0.999]] };
  function lgDelta(win, lvl, online, margin, mode) {
    if (margin == null || !isFinite(margin)) {
      if (online) return win ? 2 : -2;
      if (win) return lvl >= 4 ? 4 : lvl === 2 ? 3 : lvl === 0 ? 1 : 2;
      return lvl === 2 || lvl >= 4 ? -1 : -3;
    }
    const th = LG_TH[mode] || LG_TH._, a = Math.abs(margin);
    return win ? 1 + th[0].filter((t) => a >= t).length : -(1 + th[1].filter((t) => a >= t).length);
  }
  function lgInfo(mode) {
    const core = C(); const P = core ? core.P : {}; const pts = ((P.lg || {})[mode]) || 0, i = lgIdx(pts);
    return { mode, pts, i, name: LGN[i], icon: LGI[i], step: i < 5 ? pts - i * 10 : 0, world: i === 5 ? pts - 50 : 0, cls: "lgn lg" + i };
  }
  function lgApply(win) {
    const core = C(); if (!core) return null;
    const G = core.G(), N = core.net ? core.net() : null, mode = G.mode;
    if (!LGMODES.includes(mode)) return null;
    if (!(N && N.role !== "solo")) return null; /* 14/12 (Antoine) : ligues et classement mondial seulement contre des humains */
    const P = core.P; P.lg = P.lg || {};
    const before = P.lg[mode] || 0, i0 = lgIdx(before);
    const d = lgDelta(!!win, G.lvl, !!(N && N.role !== "solo"), G.lastMargin, mode); G.lastMargin = null;
    const after = Math.max(i0 * 10, before + d); /* une ligue atteinte reste acquise */
    P.lg[mode] = after;
    setTimeout(() => { try { const o = window.EC_ON; if (o && o.rpc) Promise.resolve(o.rpc("league_set", { p_game: mode, p_pts: after })).catch(() => {}); } catch (e) {} }, 2500);
    const r = lgInfo(mode); r.d = after - before; r.up = lgIdx(after) > i0; return r;
  }
  window.EC_lgInfo = lgInfo; window.EC_LGN = LGN; window.EC_lgIcon = (pts) => LGI[lgIdx(pts)]; window.EC_LGMODES = LGMODES; window.EC_lgDelta = lgDelta;
  window.EC_lgHTML = (mode, name) => { const L = lgInfo(mode); return `<span class="${L.cls}" title="${L.name}">${String(name == null ? "" : name).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")}</span>`; };

  /* ---------- bonus par niveau ---------- */
  const PERKS = (() => { const p = [[2, "<img class=\"ecat\" src=\"icon-192.png\" alt=\"\"> Le défi du jour : affronter le Chat (1 partie en ligne offerte + 4 points de ligue)"], [3, "📸 Mettre une photo de profil"], [5, "♞ Les échecs"], [5, "💬 Écrire librement dans le chat des tables"], [10, "🤖 Choisir le nom des joueurs ordinateur"]]; (window.EC_DECORS || []).forEach((d) => { if (d[2] > 1) p.push([d[2], "🎨 Fond d'écran offert : " + d[1]]); }); return p.sort((a, b) => a[0] - b[0]); })();
  window.SC_PERKS = PERKS;
  window.SC_perksHTML = function () {
    const core = C(); const L = core ? core.level() : { n: 1 }; if (core && core.dev && core.dev()) L.n = 99;
    return `<h2>Bonus de niveau ⭐</h2><p style="font-size:13px;opacity:.8">Tu gagnes de l'XP à chaque partie : +50 par victoire (+60 à 4 joueurs chacun pour soi), +15 au solitaire, −10 par défaite, −5 au solitaire (jamais au défi du Chat). Un niveau atteint est acquis pour toujours.</p><ul style="list-style:none;padding:0;margin:8px 0">${PERKS.map(([n, t]) => `<li style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;gap:8px"><span>${t}</span><b style="white-space:nowrap">${L.n >= n ? "✅" : "Niv. " + n}</b></li>`).join("")}</ul><p style="font-size:12px;opacity:.6">Certains bonus arrivent avec les prochaines mises à jour.</p>`;
  };
  /* ---------- parchemin de règles au lancement d'une partie ---------- */
  window.SC_intro = function (mode, go) {
    let seen = {}; try { seen = JSON.parse(localStorage.getItem("ec_rules_seen") || "{}"); } catch (e) {}
    if (seen[mode]) return go();
    const html = window.SC_rulesData ? window.SC_rulesData(mode) : null;
    if (!html) return go();
    const ov = document.createElement("div"); ov.id = "xparch";
    ov.innerHTML = `<div class="pp"><h2>📜 ${html.t}</h2><p>${html.r}</p><p style="font-weight:700;margin:10px 0 2px">Astuces du chat</p>${html.tips.map((t) => `<div class="tip"><i></i><span>${t}</span></div>`).join("")}<label><input type="checkbox" id="xnoshow"> Ne plus afficher pour ce jeu</label><button id="xgo">C'est parti ! 🃏</button></div>`;
    document.body.appendChild(ov);
    ov.querySelector("#xgo").onclick = () => { if (ov.querySelector("#xnoshow").checked) { seen[mode] = 1; try { localStorage.setItem("ec_rules_seen", JSON.stringify(seen)); } catch (e) {} } ov.remove(); go(); };
  };
})();


/* ===================== EasyCards en ligne : profil, ligues, classement, tournoi (Supabase) ===================== */
(function () {
  const U = "https://stocrptwvdqndbtknfae.supabase.co", K = "sb_publishable_jQVO_BmHe-Nqx4opAOyHMg_106wFwI2";
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const core = () => window.SC_CORE;
  let sess = LS("ec_sb"), me = LS("ec_me");
  async function auth() {
    const now = Date.now() / 1000;
    if (sess && sess.exp - 60 > now) return sess.at;
    try {
      let r;
      if (sess && sess.rt) r = await fetch(U + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: K, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: sess.rt }) });
      if (!r || !r.ok) r = await fetch(U + "/auth/v1/signup", { method: "POST", headers: { apikey: K, "Content-Type": "application/json" }, body: JSON.stringify({ data: {} }) });
      if (!r.ok) return null;
      const j = await r.json();
      sess = { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || now + 3500, uid: j.user && j.user.id };
      LS("ec_sb", sess);
      return sess.at;
    } catch (e) { return null; }
  }
  async function rpc(fn, body) {
    const t = await auth(); if (!t) throw new Error("hors ligne");
    const r = await fetch(U + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: K, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && j.message) || "erreur");
    return j;
  }
  async function get(path, extra) {
    const r = await fetch(U + "/rest/v1/" + path, { headers: Object.assign({ apikey: K }, extra || {}) });
    if (!r.ok) throw new Error("erreur");
    return r;
  }
  const LEAGUES = [["Bronze", 0, "#cd7f32", "🥉"], ["Argent", 1100, "#c0c7d1", "🥈"], ["Or", 1300, "#f3c23a", "🥇"], ["Diamant", 1500, "#7fdcff", "💎"]];
  const league = (r) => { let L = LEAGUES[0]; for (const x of LEAGUES) if (r >= x[1]) L = x; return L; };
  const lvlN = () => { try { return core().dev() ? 99 : core().level().n; } catch (e) { return 1; } };
  const realLvl = () => { try { return core().level().n; } catch (e) { return 1; } };
  async function sync(force) {
    const C = core(); if (!C) return null;
    const P = C.P, last = LS("ec_sync") || 0;
    if (!force && Date.now() - last < 6e5 && me) return me;
    try {
      me = await rpc("set_profile", { p_name: P.name || "Joueur", p_avatar: P.avatar || null, p_xp: P.xp || 0, p_level: lvlN() });
      LS("ec_me", me); LS("ec_sync", Date.now());
    } catch (e) {}
    return me;
  }
  async function report(win) {
    try {
      const C = core(); const G = C.G(), N = C.net ? C.net() : null;
      await sync(false);
      const online = !!(N && N.role !== "solo");
      rpc("ec_count_game", { p_game: String(G.mode || "?").slice(0, 20), p_mode: online ? "online" : "ia" }).catch(() => {}); /* 21/12 : compteur anonyme pour le rapport du soir */
      if (!online) return; /* 14/12 : classement seulement contre des humains */
      me = await rpc("report_result", { p_win: !!win, p_online: online, p_opp: me ? me.rating : 1000, p_lvl: G.lvl === 3 ? 1 : Math.min(2, G.lvl) });
      LS("ec_me", me);
    } catch (e) {}
  }
  // Brancher la cote sur chaque fin de partie
  const wrapEnd = () => {
    if (!window.SC_END || window.SC_END._ec) return;
    const old = window.SC_END;
    window.SC_END = function (win, team) { const b = realLvl(); const r = old.apply(this, arguments); const a = realLvl(); setTimeout(() => report(win), 1500); if (a > b) { setTimeout(() => levelUp(a), 3200); for (let n = b + 1; n <= a; n++) if (n % 5 === 0) setTimeout(() => { sync(true).then(() => rpc("alliance_announce", { p_kind: "level", p_val: n })).catch(() => {}); }, 2000); } return r; };
    window.SC_END._ec = 1;
  };
  wrapEnd(); setTimeout(wrapEnd, 2000);

  /* ---------- écran ---------- */
  const css = document.createElement("style");
  css.textContent = `
#xon{position:fixed;inset:0;z-index:10000;display:none;background:rgba(3,10,26,.72);backdrop-filter:blur(3px);color:#fff;font-family:Sora,system-ui,sans-serif;overflow:auto;padding:calc(env(safe-area-inset-top) + 10px) 10px calc(env(safe-area-inset-bottom) + 14px)}
#xon.on{display:block}
#xon .bx{max-width:480px;margin:0 auto;background:linear-gradient(170deg,#0b1a3a 0%,#050a18 60%,#02040a 100%) padding-box,linear-gradient(135deg,#7fb4ff,#2f6bff 45%,#9fd0ff 75%,#2a56d8) border-box;border:1.5px solid transparent;border-radius:22px;padding:16px;box-shadow:0 0 36px rgba(47,107,255,.4),0 22px 50px rgba(0,0,0,.7)}
#xon h2{margin:2px 0 10px;color:#f3d27a;font-size:20px;text-align:center}
#xon h3{margin:14px 0 6px;font-size:15px;color:#ffe08a}
#xon .b{border:0;border-radius:12px;padding:11px 14px;font:600 14px Sora,system-ui,sans-serif;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;width:100%;margin-top:8px}
#xon .b.m{background:linear-gradient(#ffd45c,#f2b52a);color:#2a1d00}
#xon .b:disabled{opacity:.4}
#xon .lg{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.07);border-radius:14px;padding:10px}
#xon .lg .ic{font-size:38px}
#xon .lgs{display:grid;gap:5px}#xon .lgr{display:grid;grid-template-columns:86px 1fr 92px;align-items:center;gap:8px;background:rgba(255,255,255,.06);border-radius:10px;padding:5px 8px;font-size:13px}
#xon .lgr .st{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;height:9px}#xon .lgr .st i{display:block;height:100%;border-radius:2px;background:rgba(255,255,255,.14)}#xon .lgr .st i.on{background:linear-gradient(90deg,#f2b52a,#ffd45c);box-shadow:0 0 4px rgba(243,210,122,.6)}#xon .lgr .st:has(em){display:block}#xon .lgr .st em{font-size:11px;font-style:normal}#xon .lgr .st:has(em){height:auto;background:none}
#xon .lgr .lgn{justify-self:start;font-size:12px}
#xon .gch{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}#xon .gch button{border:1px solid rgba(243,210,122,.4);border-radius:999px;padding:8px 12px;font:600 13px Sora,system-ui,sans-serif;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}#xon .gch button.on{background:#f3d27a;color:#2a1d00}
#xon .tabs .b{padding:11px 6px;font-size:13px;width:auto;flex:1 1 auto}
#xon .stc{background:rgba(255,255,255,.07);border-radius:12px;padding:9px 11px;margin-top:7px;font-size:13px}#xon .sth{display:flex;justify-content:space-between;align-items:center;font-size:15px}#xon .sth .lgn{font-size:12px}#xon .stx{margin-top:5px;line-height:1.5}
#xon .stc .st{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;height:8px;margin-top:6px}#xon .stc .st i{border-radius:2px;background:rgba(255,255,255,.14)}#xon .stc .st i.on{background:linear-gradient(90deg,#f2b52a,#ffd45c)}
#xon .bar{height:8px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:6px}#xon .bar b{display:block;height:100%;background:linear-gradient(90deg,#f2b52a,#ffd45c)}
#xon table{width:100%;border-collapse:collapse;font-size:13px}#xon td{padding:5px 4px;border-bottom:1px solid rgba(255,255,255,.08)}
#xon tr.me td{background:rgba(243,210,122,.18)}
#xon .av{width:26px;height:26px;border-radius:50%;object-fit:cover;vertical-align:middle;background:#2b4a70;display:inline-flex;align-items:center;justify-content:center;font-size:13px}
#xon .tabs{display:flex;gap:6px}#xon .tabs .b{margin-top:0}#xon .tabs .b.on{background:#f3d27a;color:#2a1d00}
#xon input[type=text]{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);color:#fff;padding:10px;font:500 15px Sora,system-ui;margin-top:6px}
#xon .note{font-size:12px;opacity:.75}
#xon .lock{opacity:.55}
#xon .dec{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#xon .dc{position:relative;border:2px solid transparent;border-radius:12px;padding:0;overflow:hidden;background:#0a1838;color:#fff;aspect-ratio:3/4;cursor:pointer}
#xon .dc img{width:100%;height:100%;object-fit:cover;display:block}
#xon .dc .nt{display:flex;align-items:center;justify-content:center;height:100%;font-size:40px;background:radial-gradient(#1b3b7a,#050b1c)}
#xon .dc span:last-child{position:absolute;left:0;right:0;bottom:0;font:600 10px Sora,system-ui;background:rgba(0,0,0,.6);padding:3px 2px}
#xon .dc.on{border-color:#f3d27a;box-shadow:0 0 12px rgba(243,210,122,.7)}
#xon .dc.lk{filter:grayscale(1) brightness(.55)}
`;
  document.head.appendChild(css);
  const ov = document.createElement("div"); ov.id = "xon"; document.body.appendChild(ov);
  const close = () => { ov.classList.remove("on"); clearInterval(ov._iv); };
  let inGame = false;
  const goHome = () => { if (inGame) { inGame = false; return; } try { core().home(); } catch (e) {} };
  const show = (html) => { ov.innerHTML = `<div class="bx"><button type="button" class="xcl" id="on_c" aria-label="Fermer">✕</button>${html}<button class="b" id="on_x">Fermer</button></div>`; ov.classList.add("on"); ov.scrollTop = 0; ov.querySelector("#on_x").onclick = () => { close(); goHome(); }; ov.querySelector("#on_c").onclick = () => ov.querySelector("#on_x").click(); /* 27/12 (Antoine) : croix en haut a droite */ };
  const avHTML = (p) => p && p.avatar ? `<img class="av" src="${esc(p.avatar)}" alt="">` : `<span class="av">${esc((p && p.name || "?")[0].toUpperCase())}</span>`;

  /* 27/12 (Antoine) : en premier le classement mondial general (moyenne de tous les jeux), puis un classement par jeu, et les statistiques par jeu */
  const GNM = { belote: "Belote", contree: "Contrée", manille: "Manille", whist: "Whist", barbu: "Barbu", tarot: "Tarot", president: "Président", cinqrois: "Rami Royal", huit: "8 américain", echecs: "Échecs", solitaire: "Solitaire" };
  const ORD = (n) => n + (n === 1 ? "er" : "e"), NB = (x) => String(x).replace(".", ",");
  let lgPushed = false, rankGame = "";
  async function lgPush() { /* envoie une fois par session les points gardes sur le telephone (hors connexion, manille) */
    if (lgPushed) return; lgPushed = true; const lg = core().P.lg || {};
    await Promise.all((window.EC_LGMODES || []).filter((m) => lg[m] > 0).map((m) => rpc("league_set", { p_game: m, p_pts: lg[m] }).catch(() => {})));
  }
  const rows50 = (list, mine, right) => `<table>${list.map((x) => `<tr class="${mine(x) ? "me" : ""}"><td>${x.rk}</td><td>${avHTML(x)} ${esc(x.name)}</td><td style="text-align:right"><b>${right(x)}</b></td></tr>`).join("")}</table>`;
  async function rankList(p, box) {
    const g = rankGame;
    try {
      let r = null; try { r = await rpc("world_ranking", { p_game: g || null }); } catch (e) { r = null; }
      if (g !== rankGame || !box.isConnected) return;
      if (r && r.top) {
        const head = g ? `🌍 Classement mondial · ${GNM[g]}` : "🌍 Classement mondial général";
        box.innerHTML = `<h3>${head}</h3><p id="rk_me" style="margin:2px 0 6px">${r.rank ? `Tu es <b>${ORD(r.rank)}</b> sur ${r.total} · ${NB(r.pts)} pts` : "Tu n'es pas encore classé : gagne une partie en ligne" + (g ? " à ce jeu" : "") + " pour entrer au classement !"}</p>${r.top.length ? rows50(r.top, (x) => x.id === p.id, (x) => `${window.EC_lgIcon(x.pts)} ${NB(x.pts)}`) : `<p class="note">Personne pour l'instant : la première place est à prendre 🏆</p>`}<p class="note">${g ? "Tes points de ligue à ce jeu, gagnés en ligne." : "Moyenne de tes points de ligue sur les 8 jeux en ligne. Un jeu jamais joué compte 0 : touche à tout pour grimper !"}</p>`;
        return;
      }
      /* serveur pas encore a jour : anciens classements */
      if (g) {
        const w = await rpc("league_world", { p_game: g }); if (g !== rankGame) return;
        box.innerHTML = `<h3>🌍 Classement mondial · ${GNM[g]}</h3>${w && w.rank ? `<p>Tu es <b>${ORD(w.rank)}</b> sur ${w.total}</p>` : ""}${w && w.top && w.top.length ? rows50(w.top.map((x, k) => Object.assign({ rk: k + 1 }, x)), () => false, (x) => x.pts) : `<p class="note">Personne pour l'instant : la première place est à prendre 🏆</p>`}`;
        return;
      }
      const rows = await (await get("players?select=id,name,avatar,rating&order=rating.desc,games.desc&limit=50")).json();
      if (g !== rankGame) return;
      box.innerHTML = `<h3>🌍 Classement mondial</h3>${rows50(rows.map((x, k) => Object.assign({ rk: k + 1 }, x)), (x) => x.id === p.id, (x) => x.rating)}`;
    } catch (e) { box.innerHTML = `<p>Connexion impossible : réessaie dans un instant.</p>`; }
  }
  function statsHTML() {
    const P = core().P, st = P.st || {}, pct = (w, g) => Math.round(w / g * 100) + " %";
    const cards = Object.keys(GNM).map((m) => {
      const s = st[m], on = (window.EC_LGMODES || []).includes(m), I = on ? window.EC_lgInfo(m) : null;
      if (!s && !(I && I.pts)) return "";
      const bits = s ? [`<b>${s.g}</b> partie${s.g > 1 ? "s" : ""}`, `<b>${s.w}</b> gagnée${s.w > 1 ? "s" : ""} (${pct(s.w, s.g)})`] : [];
      if (s && s.b > 1) bits.push(`meilleure série : <b>${s.b}</b>`);
      if (s && s.og) bits.push(`en ligne : <b>${s.ow}</b> / ${s.og}`);
      if (s && ["belote", "contree", "manille"].includes(m)) bits.push(`capots : <b>${s.c}</b>`);
      if (s && ["belote", "contree"].includes(m)) bits.push(`belotes : <b>${s.r}</b>`);
      return `<div class="stc" data-st="${m}"><div class="sth"><b>${GNM[m]}</b>${I ? `<span class="${I.cls}">${I.icon} ${I.name}</span>` : ""}</div>${I && I.i < 5 ? `<div class="st">${Array.from({ length: 10 }, (_, k) => `<i class="${k < I.step ? "on" : ""}"></i>`).join("")}</div>` : I ? `<div class="note">🌍 ${I.world} pts au-dessus de Diamant</div>` : ""}${bits.length ? `<div class="stx">${bits.join(" · ")}</div>` : ""}</div>`;
    }).join("");
    return `<h3>📊 Mes statistiques, jeu par jeu</h3><p style="margin:2px 0 6px">Depuis le début : <b>${P.games || 0}</b> partie${(P.games || 0) > 1 ? "s" : ""}, <b>${P.wins || 0}</b> victoire${(P.wins || 0) > 1 ? "s" : ""}</p>${cards || `<p class="note">Termine une partie et tes statistiques s'affichent ici.</p>`}<button class="b" id="st_rec">🏆 Mes meilleurs scores</button><p class="note">Le détail par jeu compte à partir de la version du 27 décembre 2026. Ligues (en ligne) : Débutant → Bronze → Argent → Or → Diamant → Mondial, 10 étapes chacune. Une ligue atteinte reste acquise.</p>`;
  }
  async function rankUI(tab) {
    tab = tab || "lig";
    const tabs = `<h2>🏆 Classements</h2><div class="tabs">${[["lig", "Classement"], ["st", "Mes stats"], ["tour", "Tournoi"], ["how", "Règles"]].map(([k, n]) => `<button class="b ${tab === k ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>`;
    const bind = () => ov.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => rankUI(b.dataset.t));
    if (tab === "st") { show(tabs + `<div id="on_body">${statsHTML()}</div>`); bind(); ov.querySelector("#st_rec").onclick = () => window.EC_rec && window.EC_rec.ui(); return; }
    show(tabs + `<div id="on_body"><p class="note" style="text-align:center">Connexion…</p></div>`); bind();
    const tok = rankUI._n = (rankUI._n || 0) + 1;
    const p = await sync(true);
    if (tok !== rankUI._n || !ov.classList.contains("on")) return;
    const body = ov.querySelector("#on_body"); if (!body || !ov.querySelector(`[data-t="${tab}"].on`)) return;
    if (!p) { body.innerHTML = `<p>Connexion impossible : vérifie ton internet et réessaie.</p>`; return; }
    try {
      if (tab === "lig") {
        const draw = () => {
          body.innerHTML = `<div class="gch">${["", ...(window.EC_LGMODES || [])].map((m) => `<button class="${m === rankGame ? "on" : ""}" data-g="${m}">${m ? GNM[m] : "🌍 Général"}</button>`).join("")}</div><div id="rk_l"><p class="note">Chargement…</p></div>`;
          body.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => { rankGame = b.dataset.g; draw(); });
          rankList(p, body.querySelector("#rk_l"));
        };
        rankGame = ""; await lgPush(); if (tok !== rankUI._n) return; draw();
      } else if (tab === "how") {
        body.innerHTML = `<h3>Comment monter ?</h3><p class="note" style="font-size:13px;opacity:.9">Chaque jeu a ses propres ligues : 🐣 Débutant → 🥉 Bronze → 🥈 Argent → 🥇 Or → 💎 Diamant, puis 🌍 classement mondial. Il faut 10 points pour franchir une ligue.</p>
        <table><tr><td>Victoire</td><td>+1 si c'est tout juste … +4 pour une belle victoire (grand écart de points)</td></tr><tr><td>Défaite</td><td>−1 si tu perds de peu … −3 pour une lourde défaite (ou dernière place)</td></tr></table>
        <p class="note" style="font-size:13px;opacity:.9;margin-top:8px">Une ligue atteinte reste acquise. À la table, ton nom prend la couleur de ta ligue dans ce jeu (bronze, argent, or, diamant) et un laurier d'or l'entoure au classement mondial. Classement mondial général = la moyenne de tes points sur les 8 jeux en ligne ; chaque jeu a aussi son propre classement.</p><h3>Chat : on reste courtois 🙂</h3><p class="note" style="font-size:13px;opacity:.9">Une insulte n'est jamais envoyée. La première fois, tu reçois un avertissement. Ensuite, chaque insulte bloque ton chat écrit pendant 1 semaine (tables, messages privés et forum). Tu peux toujours jouer et envoyer des smileys.</p>`;
      } else {
        const r = await get(`tournaments?select=*&order=starts_at.desc&limit=2`);
        const ts = await r.json();
        let t = ts.find((x) => x.status === "open" || x.status === "running") || null;
        let regs = [];
        if (t) { regs = await (await get(`tournament_players?select=pid,name,rating,out_round,final_rank,reward,claimed&tid=eq.${t.id}&order=rating.desc,pid.asc`)).json(); }
        const mine = regs.find((x) => x.pid === p.id);
        const nextSun = await rpc("next_sunday");
        const when = new Date(t ? t.starts_at : nextSun).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
        const past = ts.find((x) => x.status === "done" || x.status === "cancelled");
        let pastMine = null;
        if (past) { const pr = await (await get(`tournament_players?select=pid,name,final_rank,out_round,reward,claimed&tid=eq.${past.id}&order=final_rank.asc.nullslast,out_round.desc`)).json(); pastMine = { t: past, rows: pr, me: pr.find((x) => x.pid === p.id) }; }
        let h = `<h3>🃏 Tournoi du dimanche · 16 h</h3><p class="note" style="font-size:13px;opacity:.9">${when} · Président · 8 à 32 joueurs · tables de 4, les 2 premiers passent au tour suivant · inscription 20 jetons.</p>
        <p style="margin:6px 0 4px">💰 Cagnotte : <b>${Math.floor(Math.max(regs.length, 8) * 16)}</b> jetons (80 % des inscriptions${regs.length < 8 ? ", base 8 joueurs" : ""})</p>
        <table><tr><td>🥇 Vainqueur</td><td>50 % · ${Math.round(Math.max(regs.length, 8) * 16 * 0.5)} jetons</td></tr><tr><td>🥈 2e</td><td>25 % · ${Math.round(Math.max(regs.length, 8) * 16 * 0.25)}</td></tr><tr><td>🥉 3e</td><td>15 % · ${Math.round(Math.max(regs.length, 8) * 16 * 0.15)}</td></tr><tr><td>4e</td><td>10 % · ${Math.round(Math.max(regs.length, 8) * 16 * 0.10)}</td></tr><tr><td>⭐ Sans-faute</td><td>+50 % offerts si tu finis 1er à chaque table</td></tr></table>
        <p class="note">Moins de 8 inscrits à 16 h : tournoi annulé et tes 20 jetons remboursés.</p>
        <p style="margin:10px 0 2px"><b>${regs.length}</b> inscrit${regs.length > 1 ? "s" : ""} ${t && t.status === "running" ? `· manche ${t.round} en cours` : ""}</p>`;
        if (!t || t.status === "open") h += mine ? `<p>✅ Tu es inscrit ! Reviens dimanche à 16 h dans l'appli.</p><button class="b" id="on_leave">Me désinscrire (rembourse 20 jetons)</button>` : `<button class="b m" id="on_join">M'inscrire · 20 jetons</button>`;
        if (t && t.status === "running" && mine && mine.out_round == null) h += `<button class="b m" id="on_play">▶ Rejoindre ma table (manche ${t.round})</button>`;
        if (t && t.status === "running" && mine && mine.out_round != null) h += `<p>Tu as été éliminé à la manche ${mine.out_round}. Bien joué quand même !</p>`;
        if (pastMine && pastMine.me && pastMine.me.reward && !pastMine.me.claimed) h += `<button class="b m" id="on_claim">🎁 ${pastMine.t.status === "cancelled" ? `Tournoi annulé (moins de 8 joueurs) : récupère tes ${pastMine.me.reward} jetons` : `Récupérer tes ${pastMine.me.reward} jetons de gains`}</button>`;
        if (pastMine && pastMine.t.status === "done" && pastMine.rows.length) h += `<h3>Dernier tournoi</h3><table>${pastMine.rows.slice(0, 4).map((x) => `<tr class="${x.pid === p.id ? "me" : ""}"><td>${["🥇", "🥈", "🥉", "4e"][(x.final_rank || 5) - 1] || ""}</td><td>${esc(x.name)}</td></tr>`).join("")}</table>`;
        body.innerHTML = h;
        const C = core();
        const on = (id, f) => { const e = body.querySelector(id); if (e) e.onclick = f; };
        on("#on_join", async () => { if (C.P.tokens < 20) { alert("Il te faut 20 jetons"); return; } try { await rpc("tournament_join"); C.P.tokens -= 20; C.save(); rankUI("tour"); } catch (e) { alert("Inscription impossible : " + e.message); } });
        on("#on_leave", async () => { try { await rpc("tournament_leave"); C.P.tokens += 20; C.save(); rankUI("tour"); } catch (e) {} });
        on("#on_claim", async () => { try { const n = await rpc("tournament_claim", { p_tid: pastMine.t.id }); if (n) { C.P.tokens += n; C.save(); } if (pastMine.me.final_rank === 1 && pastMine.t.status === "done") rpc("alliance_announce", { p_kind: "tour", p_val: pastMine.t.id }).catch(() => {}); rankUI("tour"); } catch (e) {} });
        on("#on_play", () => playTour(t, regs, p));
        if (t && t.starts_at && Date.now() > Date.parse(t.starts_at) - 5000) {
          rpc("tournament_tick", { p_tid: t.id }).catch(() => {});
          clearInterval(ov._iv); ov._iv = setInterval(() => { if (ov.classList.contains("on") && ov.querySelector('[data-t="tour"].on')) rankUI("tour"); }, 2e4);
        }
      }
    } catch (e) { body.innerHTML = `<p>Connexion impossible : réessaie dans un instant.</p>`; }
  }

  /* ---------- tournoi : trouver sa table et la jouer ---------- */
  async function playTour(t, regs, p) {
    const alive = regs.filter((x) => x.out_round == null);
    const ntab = Math.ceil(alive.length / 4), idx = alive.findIndex((x) => x.pid === p.id);
    if (idx < 0) return;
    const tbl = idx % ntab, members = alive.filter((x, i) => i % ntab === tbl);
    const code = ("T" + ((t.id * 64 + t.round * 8 + tbl) % 46656).toString(36).padStart(3, "0")).toUpperCase();
    const C = core();
    close();
    C.P.name = p.name; C.save();
    C.tour({ tid: t.id, round: t.round, tbl, code, host: members[0].pid === p.id, members: members.map((x) => x.pid), game: t.game });
  }
  function levelUp(n) {
    const C = core(); if (!C) return;
    const gains = (window.SC_PERKS || []).filter((p) => p[0] === n).map((p) => p[1]);
    const dec = (window.EC_DECORS || []).find((d) => d[2] === n);
    const el = document.createElement("div"); el.id = "xlvl";
    el.innerHTML = `<div class="lv"><button type="button" class="xcl" aria-label="Fermer">✕</button><img src="icon-512.png" alt=""><div class="st">⭐</div><h2>Bravo !</h2><p class="big">Niveau ${n}</p><p>Le chat est fier de toi, continue comme ça 😺</p>${gains.length ? `<div class="gn">${gains.map((g) => `<div>🎁 ${g}</div>`).join("")}</div>` : ""}${dec ? `<img class="th" src="bg/t_${dec[0]}.jpg" alt="">` : ""}<div class="rw">${dec ? `<button class="b m" id="lv_try">Essayer ce fond d'écran</button>` : ""}<button class="b" id="lv_ok">Super !</button></div></div>`;
    document.body.appendChild(el);
    const done = () => el.remove();
    el.querySelector(".xcl").onclick = () => el.querySelector("#lv_ok").click();
    el.querySelector("#lv_ok").onclick = () => { done(); if (n >= 3) setTimeout(() => window.EC_askReview && window.EC_askReview("niveau"), 600); };
    const tr = el.querySelector("#lv_try"); if (tr) tr.onclick = () => { C.setTheme(dec[0]); done(); };
  }
  const lvCss = document.createElement("style");
  lvCss.textContent = `#xlvl{position:fixed;inset:0;z-index:100000;background:rgba(3,10,26,.78);display:flex;align-items:center;justify-content:center;font-family:Sora,system-ui,sans-serif;color:#fff;animation:lvf .3s}
#xlvl .lv{position:relative;width:min(88vw,360px);text-align:center;background:linear-gradient(170deg,#0b1a3a 0%,#050a18 60%,#02040a 100%) padding-box,linear-gradient(135deg,#7fb4ff,#2f6bff 45%,#9fd0ff 75%,#2a56d8) border-box;border:2px solid transparent;border-radius:22px;padding:18px 16px;box-shadow:0 0 36px rgba(47,107,255,.45),0 22px 50px rgba(0,0,0,.7)}
#xlvl .xcl{position:absolute;top:8px;right:8px;float:none;margin:0}
#xlvl .lv>img:first-child,#xlvl .lv>.xcl+img{width:130px;height:130px;border-radius:26px;margin-top:-70px;box-shadow:0 8px 24px rgba(0,0,0,.5);animation:lvb 1.2s ease infinite alternate}
#xlvl .st{position:absolute;top:-18px;right:24%;font-size:34px;animation:lvs 1.6s linear infinite}
#xlvl h2{margin:8px 0 0;color:#f3d27a}#xlvl .big{font-size:30px;font-weight:800;margin:2px 0 6px}
#xlvl .gn{background:rgba(255,255,255,.08);border-radius:12px;padding:8px;margin:8px 0;text-align:left;font-size:14px;line-height:1.6}
#xlvl .th{width:100px;height:136px;object-fit:cover;border-radius:10px;border:2px solid #f3d27a;margin:4px 0}
#xlvl .rw{display:flex;gap:8px}#xlvl .b{flex:1;border:0;border-radius:12px;padding:11px;font:600 14px Sora,system-ui;background:rgba(255,255,255,.15);color:#fff}#xlvl .b.m{background:linear-gradient(#ffd45c,#f2b52a);color:#2a1d00}
@keyframes lvf{from{opacity:0}}@keyframes lvb{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-8px) rotate(3deg)}}@keyframes lvs{to{transform:rotate(360deg)}}`;
  document.head.appendChild(lvCss);
  async function nameFree(nm) { try { return await rpc("name_free", { p_name: nm }); } catch (e) { return true; } }
  function welcomeUI() {
    const C = core(); if (!C || C.P.name) return;
    show(`<h2>Bienvenue sur EasyCards 🐱</h2><p>Choisis ton pseudo : c'est le nom que verront les autres joueurs.</p><input type="text" id="wl_n" maxlength="12" placeholder="Ton pseudo"><p class="note" id="wl_w" style="color:#ffb4a8"></p><button class="b m" id="wl_ok">C'est parti !</button>`);
    ov.querySelector("#on_x").style.display = "none"; ov.querySelector("#on_c").style.display = "none";
    ov.querySelector("#wl_ok").onclick = async () => {
      const nm = ov.querySelector("#wl_n").value.trim(), w = ov.querySelector("#wl_w");
      if (!/^[\p{L}\p{N} _.'-]{2,12}$/u.test(nm)) { w.textContent = "2 à 12 caractères : lettres, chiffres, espace, - _ . '"; return; }
      w.textContent = "Vérification…";
      if (!(await nameFree(nm))) { w.textContent = `« ${nm} » est déjà pris, choisis-en un autre`; return; }
      C.P.name = nm; C.save(); await sync(true); close(); C.home();
    };
  }
  window.EC_ON = { uid: () => (sess && sess.uid) || (me && me.id) || null, sync, report, rankUI, league, me: () => me, rpc, get, esc, show, close, ov: () => ov,
    tourReport: async (tour, pids) => { try { await rpc("tournament_report", { p_tid: tour.tid, p_round: tour.round, p_tbl: tour.tbl, p_ranking: pids }); } catch (e) {} },
    profileUI };

  /* ---------- profil : pseudo, photo (niv. 3), noms des IA (niv. 10) ---------- */
  /* 27/12 (Antoine) : filtre automatique des photos de profil (nudite, pornographie). Tout se passe SUR le telephone, la photo refusee n'est envoyee nulle part.
     Modele libre NSFWJS (nsfw/, licence MIT), charge seulement quand on choisit une photo. */
  let nsfwM = null;
  function photoOk(cv) {
    if (!nsfwM) {
      nsfwM = (async () => {
        if (!window.nsfwjs) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "nsfw/nsfwjs.min.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        return window.nsfwjs.load(new URL("nsfw/", location.href).href);
      })();
      nsfwM.catch(() => { nsfwM = null; });
    }
    return nsfwM.then((m) => m.classify(cv)).then((r) => { const p = {}; r.forEach((x) => p[x.className] = x.probability); return !((p.Porn || 0) + (p.Hentai || 0) > 0.5 || (p.Sexy || 0) > 0.8); });
  }
  window.EC_photoOk = photoOk;
  function profileUI(fromGame) {
    if (fromGame === true) inGame = true; else if (fromGame !== "keep") inGame = false;
    const C = core(), P = C.P, n = lvlN();
    const bots = P.aiNames || ["Sarah", "Camille", "Lucas", "Emma"];
    show(`<h2>👤 Mon profil</h2>
    <div style="text-align:center">${P.avatar ? `<img src="${esc(P.avatar)}" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #f3d27a">` : `<div style="width:88px;height:88px;border-radius:50%;margin:auto;background:#2b4a70;display:flex;align-items:center;justify-content:center;font-size:40px">🐱</div>`}</div>
    <button class="b m" id="pf_ref" style="margin-top:10px">🎁 Parrainer un ami · 5 parties en ligne offertes</button>
    <h3>Pseudo</h3><input type="text" id="pf_n" maxlength="12" value="${esc(P.name || "")}" placeholder="Ton pseudo"><p class="note" id="pf_w" style="color:#ffb4a8"></p>
    <h3>🎨 Fond d'écran</h3>
    <div class="dec">${(window.EC_DECORS || []).map((d) => { const ok = n >= d[2] || !!(window.EC_isVIP && window.EC_isVIP()); const on = C.theme() === d[0]; return `<button class="dc ${on ? "on" : ""} ${ok ? "" : "lk"}" data-dc="${d[0]}" ${ok ? "" : "disabled"}><img src="bg/t_${d[0]}.jpg" alt="" loading="lazy"><span>${ok ? d[1] : "🔒 Niv. " + d[2]}</span></button>`; }).join("")}</div>
    <p class="note">Touche un fond d'écran pour l'appliquer. Tu en gagnes un nouveau à chaque niveau, jusqu'au niveau 10.</p>
    <h3 class="${n < 3 ? "lock" : ""}">Photo de profil ${n < 3 ? "🔒 niveau 3" : ""}</h3>
    ${n >= 3 ? `<input type="file" id="pf_f" accept="image/*" style="display:none"><button class="b" id="pf_pick">📷 Choisir une photo</button>${P.avatar ? '<button class="b" id="pf_del">Retirer la photo</button>' : ""}` : `<p class="note">Atteins le niveau 3 pour mettre ta photo.</p>`}
    <h3 class="${n < 10 ? "lock" : ""}">Noms des joueurs ordinateur ${n < 10 ? "🔒 niveau 10" : ""}</h3>
    ${n >= 10 ? bots.map((b, i) => `<input type="text" class="pf_b" maxlength="10" value="${esc(b)}">`).join("") : `<p class="note">Au niveau 10, tu pourras renommer Sarah, Camille, Lucas et Emma.</p>`}
    <button class="b m" id="pf_ok">Enregistrer</button>`);
    const f = ov.querySelector("#pf_f");
    if (f) {
      const pk = ov.querySelector("#pf_pick"); pk.onclick = () => f.click();
      f.onchange = () => {
        const file = f.files[0]; if (!file) return; const img = new Image(); pk.disabled = true; pk.textContent = "⏳ Vérification de la photo…";
        const done = (msg) => { try { URL.revokeObjectURL(img.src); } catch (e) {} profileUI("keep"); if (msg) { const w = document.createElement("p"); w.className = "note"; w.id = "pf_pw"; w.style.color = "#ffb4a8"; w.textContent = msg; const p2 = ov.querySelector("#pf_pick"); if (p2) p2.after(w); } };
        img.onerror = () => done("Cette image ne s'ouvre pas, choisis-en une autre.");
        img.onload = async () => {
          const s = Math.min(img.width, img.height), sq = (n) => { const cv = document.createElement("canvas"); cv.width = cv.height = n; cv.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); return cv; };
          let ok; try { ok = await photoOk(sq(224)); } catch (e) { done("Vérification impossible pour l'instant. Réessaie avec une connexion internet."); return; }
          if (!ok) { done("🚫 Photo refusée : pas de nudité ni d'image choquante. Choisis-en une autre."); return; }
          P.avatar = sq(128).toDataURL("image/jpeg", 0.72); C.save(); done();
        };
        img.src = URL.createObjectURL(file);
      };
    }
    ov.querySelectorAll("[data-dc]").forEach((b) => b.onclick = () => { C.setTheme(b.dataset.dc); profileUI("keep"); });
    const d = ov.querySelector("#pf_del"); if (d) d.onclick = () => { P.avatar = null; C.save(); profileUI("keep"); };
    const rf = ov.querySelector("#pf_ref"); if (rf) rf.onclick = () => { close(); if (window.EC_refUI) window.EC_refUI(); };
    ov.querySelector("#pf_ok").onclick = async () => {
      const nm = ov.querySelector("#pf_n").value.trim().slice(0, 12);
      if (nm && !/^[\p{L}\p{N} _.'-]{2,12}$/u.test(nm)) { ov.querySelector("#pf_w").textContent = "2 à 12 caractères : lettres, chiffres, espace, - _ . '"; return; }
      if (nm && nm !== P.name) { if (!(await nameFree(nm))) { const w = ov.querySelector("#pf_w"); w.textContent = `« ${nm} » est déjà pris, choisis-en un autre`; return; } P.name = nm; }
      const bs = [...ov.querySelectorAll(".pf_b")].map((x) => x.value.trim().slice(0, 10)).filter(Boolean);
      if (bs.length === 4) { P.aiNames = bs; C.setBots(bs); }
      C.save(); await sync(true); close(); goHome();
    };
  }
  setTimeout(() => { try { const C = core(); if (C && C.P.aiNames && lvlN() >= 10) C.setBots(C.P.aiNames); if (C && !C.P.name) welcomeUI(); else sync(false); } catch (e) {} }, 1500);
  window.EC_levelUp = levelUp;
  /* 14/12 : demande d'avis sur le store au bon moment (ligue franchie, niveau 3 et plus), 3 fois maximum, espacées de 4 mois */
  const APPLE_ID = "6845738435";
  function askReview(why) {
    const C = core(); if (!C) return; const P = C.P;
    if (P.revDone || (P.revN || 0) >= 3 || Date.now() - (P.revAt || 0) < 120 * 864e5 || document.getElementById("xlvl")) return;
    P.revAt = Date.now(); P.revN = (P.revN || 0) + 1; C.save();
    const ios = (() => { try { return window.Capacitor && window.Capacitor.getPlatform() === "ios"; } catch (e) { return false; } })();
    const url = ios ? (APPLE_ID ? "https://apps.apple.com/app/id" + APPLE_ID + "?action=write-review" : "https://apps.apple.com/fr/search?term=EasyCards") : "https://play.google.com/store/apps/details?id=fr.cartes.simples&showAllReviews=true";
    const el = document.createElement("div"); el.id = "xlvl";
    el.innerHTML = `<div class="lv"><button type="button" class="xcl" aria-label="Fermer">✕</button><img src="icon-512.png" alt=""><h2>${why === "ligue" ? "Nouvelle ligue ! 🏆" : "Bravo, tu progresses ! ⭐"}</h2><p>Tu as l'air de te régaler 😺 Une petite note sur ${ios ? "l'App Store" : "Google Play"}, ça aide énormément EasyCards à se faire connaître.</p><div class="rw"><button class="b m" id="rv_go">⭐ Noter EasyCards</button><button class="b" id="rv_no">Plus tard</button></div></div>`;
    document.body.appendChild(el);
    el.querySelector("#rv_no").onclick = el.querySelector(".xcl").onclick = () => el.remove();
    el.querySelector("#rv_go").onclick = () => { P.revDone = 1; C.save(); el.remove(); try { window.open(url, "_blank"); } catch (e) { location.href = url; } };
  }
  window.EC_askReview = askReview;
})();

/* ===================== 22/12 (Antoine) : meilleur score, jeu par jeu (et par nombre de joueurs), avec le nom du joueur =====================
   Garde sur le telephone (ec_recs) : moi et les humains assis a ma table, jamais les ordinateurs, seulement les parties finies.
   Antoine ne veut PAS du pire score (ce serait mechant). */
(function () {
  const KEY = "ec_recs", LOW = /^(cinqrois|huit|solitaire)/; /* jeux ou le plus petit score est le meilleur (solitaire : le temps) */
  const GN = { belote: "Belote", contree: "Contrée", manille: "Manille", whist: "Whist", barbu: "Barbu", tarot: "Tarot", president: "Président", cinqrois: "Rami royal", huit: "8 américain", solitaire: "Solitaire" };
  const ALL = ["belote:1000", "belote:501", "contree", "manille", "whist:3", "whist:4", "barbu:3", "barbu:4", "tarot:3", "tarot:4", "tarot:5", "president", "cinqrois", "huit", "solitaire"];
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const C = () => window.SC_CORE, nmOf = (n) => { let t = String(n || "Toi").slice(0, 20); try { t = C().mask(t); } catch (e) {} return esc(t); };
  const myName = () => (C() && C().P.name) || "Toi";
  const better = (k, a, b) => LOW.test(k) ? a < b : a > b;
  const fmt = (k, s) => k === "solitaire" ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}` : String(s).replace("-", "−");
  const title = (k) => { const [m, v] = k.split(":"); return GN[m] + (v ? m === "belote" ? ` en ${v}` : ` à ${v}` : ""); };
  const key = (m, n, bt) => m === "belote" ? "belote:" + (bt === 501 ? 501 : 1000) : ["whist", "barbu", "tarot"].includes(m) ? m + ":" + n : GN[m] ? m : null;

  /* rows = [{ n: nom, s: score }] ; la premiere ligne, c'est moi. Renvoie la ligne a afficher en fin de partie. */
  function add(k, rows) {
    if (!k || !ALL.includes(k)) return "";
    const R = LS(KEY) || {}, r = R[k] || {}, had = !!r.b; let nb = false;
    rows.forEach((x) => {
      const s = Math.round(+x.s); if (!isFinite(s)) return;
      const o = { n: String(x.n || "Toi").slice(0, 20), s };
      if (!r.b || better(k, s, r.b.s)) { nb = true; r.b = o; }
    });
    R[k] = r; LS(KEY, R);
    if (!r.b) return "";
    const head = had && nb ? `<b>Nouveau meilleur score ! 🎉</b><br>` : "";
    return `<p class="recl">${head}${line(k)}</p>`;
  }
  const top = (k) => ((LS(KEY) || {})[k] || {}).b || null;
  function line(k) {
    const t = top(k); return t ? `<span>🏆 Meilleur score : ${nmOf(t.n)} <b>${fmt(k, t.s)}</b></span>` : "";
  }
  function paint() {
    const el = document.getElementById("recRow"); if (!el) return;
    const d = el.dataset, k = d.m ? key(d.m, +d.n, +d.bt) : null; el.style.display = k ? "" : "none"; if (!k) return;
    el.innerHTML = line(k) || `<span>🏆 ${esc(title(k))} : pas encore de record, à toi de jouer !</span>`;
    el.onclick = ui;
  }
  function ui() {
    if (!window.EC_ON) return;
    const rows = ALL.map((k) => { const t = top(k); return t ? `<tr><td>${title(k)}</td><td>${nmOf(t.n)}</td><td style="text-align:right"><b>${fmt(k, t.s)}</b></td></tr>` : ""; }).join("");
    window.EC_ON.show(`<h2>🏆 Meilleurs scores</h2>${rows ? `<table id="recT">${rows}</table>` : `<p>Pas encore de record : termine une partie et ton score s'affichera ici.</p>`}<p class="note">Seules les parties terminées comptent, et jamais les scores des ordinateurs. Au rami royal et au 8 américain, le plus petit score est le meilleur ; au solitaire, c'est le temps.</p>`);
    const x = window.EC_ON.ov().querySelector("#on_x"); if (x) x.onclick = () => window.EC_ON.close(); /* garde le jeu choisi et la partie en pause */
  }
  window.EC_rec = { key, add, paint, ui, top, myName };
  paint();
})();
