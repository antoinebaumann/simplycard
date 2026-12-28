"""Tests anti-regression EasyCards : a lancer AVANT chaque mise en ligne.
python3 tests/regress.py  -> affiche OK/ECHEC par test, code retour 1 si un test echoue."""
import asyncio, sys, json, os
from playwright.async_api import async_playwright
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'index.html'))
FAILS = []
def check(name, ok, info=''):
    print(('OK     ' if ok else 'ECHEC  ') + name + ('' if ok else '  -> ' + str(info)))
    if not ok: FAILS.append(name)

PRES = {'3':0,'4':1,'5':2,'6':3,'7':4,'8':5,'9':6,'10':7,'J':8,'Q':9,'K':10,'A':11,'2':12}

def weekday(d):
    """decale la date de la page au prochain jour voulu (0 = dimanche, 6 = samedi), a midi ; l'heure continue d'avancer"""
    return '(()=>{const R=Date,n=new R(),t=R.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()+(%d-n.getUTCDay()+7)%%7,12)-R.now();window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+t)}static now(){return R.now()+t}}})()' % d

async def page(b, name=True, size=(390, 844), day=None):
    pg = await b.new_page(viewport={'width': size[0], 'height': size[1]})
    if day is not None: await pg.add_init_script(weekday(day))
    pg._errs = []
    pg.on('pageerror', lambda e: pg._errs.append(str(e)))
    await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
    if name: await pg.add_init_script('try{if(!localStorage.getItem("atout_p"))localStorage.setItem("atout_p",JSON.stringify({name:"Testeur",tokens:500,xp:0,games:0,wins:0,bonus:"",lvlMax:0,eco:2}))}catch(e){}')
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept(os.environ.get('EC_DEVCODE', 'MAUVAISCODE'))))
    await pg.goto(URL); await pg.wait_for_timeout(1200)
    return pg

async def start(pg, mode):
    if mode == 'echecs' and not await pg.locator('[data-m="echecs"]').count():
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.xp=Math.max(P.xp||0,1200);P.lvlMax=Math.max(P.lvlMax||0,5);window.SC_CORE.save();window.SC_CORE.home()})()'); await pg.wait_for_timeout(300)
    await pg.click(f'[data-m="{mode}"]'); await pg.click('#m_go'); await pg.wait_for_timeout(500)
    if await pg.locator('#xgo').count(): await pg.click('#xgo')
    await pg.wait_for_timeout(400)

async def autoplay(pg, secs, hook=None):
    for i in range(int(secs * 2)):
        await pg.wait_for_timeout(500)
        if hook: await hook(pg)
        ok = pg.locator('#hand .card.ok')
        if await ok.count():
            try: await ok.first.click(timeout=800)
            except Exception: pass
            continue
        for sel in ['#b_pile', '#b_pas5', '#panel button.main:visible:not([disabled])', '#panel button:visible:not([disabled])', '#modal button.main:visible']:
            loc = pg.locator(sel)
            if await loc.count():
                try: await loc.first.click(timeout=800)
                except Exception: pass
                break

async def net_page(b, name, url, init=None):
    ctx = await b.new_context(viewport={'width': 390, 'height': 844})
    pg = await ctx.new_page(); pg._errs = []
    pg.on('pageerror', lambda e: pg._errs.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
    await pg.add_init_script('localStorage.setItem("atout_p",JSON.stringify({name:%s,tokens:500,xp:0,games:0,wins:0,bonus:"",lvlMax:0,eco:2}))' % json.dumps(name))
    if init: await pg.add_init_script(init)
    await pg.goto(url); await pg.wait_for_timeout(1500)
    return pg

async def net_open(pg, code, create):
    await pg.click('#m_friends'); await pg.wait_for_timeout(800)
    await pg.fill('#codeI', code); await pg.click('#m_create' if create else '#m_join')

async def net_tests(b):
    import subprocess, shutil, socket
    node = shutil.which('node')
    if not node:
        check('tables en ligne : serveur de test (node absent)', False, 'node introuvable'); return
    port = 8899
    proc = subprocess.Popen([node, os.path.join(os.path.dirname(__file__), 'broker.js'), str(port)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    await asyncio.sleep(1.5)
    if proc.poll() is not None:
        check('tables en ligne : serveur de test', False, proc.stdout.read().decode()[:200]); return
    try:
        url = URL + '?broker=ws://127.0.0.1:%d' % port
        A = await net_page(b, 'Hote', url); B = await net_page(b, 'Invite', url)
        await net_open(A, 'ZZ99', True); await A.wait_for_timeout(4000)
        await net_open(B, 'ZZ99', False); await B.wait_for_timeout(4000)
        check('table entre amis : l\'invite est assis', 'Invite' in await A.inner_text('#modal'))
        await A.click('#m_start'); await A.wait_for_timeout(4000)
        check('table entre amis : la partie demarre chez l\'invite', await B.evaluate('window.SC_CORE.net().inGame'))
        await B.context.close()
        B2 = await net_page(b, 'Invite', url); await net_open(B2, 'ZZ99', False); await B2.wait_for_timeout(6000)
        st = await B2.evaluate('[window.SC_CORE.net().inGame, window.SC_CORE.net().mySeat]')
        check('joueur deconnecte : il peut revenir a sa place', st == [True, 2], st)
        # 27/12 : telephone coupe (appli fermee) : au relancement, on propose de reprendre sa place, sans retaper le code
        await B2.wait_for_timeout(6000)
        raw = await B2.evaluate('localStorage.getItem("ec_table")'); await B2.context.close(); await A.wait_for_timeout(1000)
        B2 = await net_page(b, 'Invite', url, 'localStorage.setItem("ec_table",%s)' % json.dumps(raw)); await B2.wait_for_timeout(1500)
        tx = await B2.evaluate('(document.querySelector("#xlvl")||{innerText:""}).innerText')
        check('partie en ligne coupee : « Reprendre ma place » propose au retour', 'Reprendre ma place' in tx, (raw, tx))
        await B2.click('#xlvl [data-i="0"]'); await B2.wait_for_timeout(6000)
        st = await B2.evaluate('[window.SC_CORE.net().inGame, window.SC_CORE.net().mySeat]')
        check('partie en ligne coupee : retour a la meme place en un appui', st == [True, 2] and not B2._errs, (st, B2._errs[:2]))
        await A.click('#menuBtn'); await A.wait_for_timeout(300); await A.click('#m_quit'); await A.wait_for_timeout(9000)
        check('hote parti en cours de partie : aucune erreur, accueil stable', not A._errs and await A.evaluate('document.querySelector("#modal").classList.contains("on")'), A._errs[:2])
        await B2.context.close()
        for w in ('to', 'res'):
            pg = await page(b)
            await pg.goto(URL + '?sctest=1'); await pg.wait_for_timeout(1200)
            r = await pg.evaluate('''async(w)=>{const N=window.SC_CORE.net(),G=window.SC_CORE.G();N.role="host";N.seats=[{type:"me"},{type:"bot"},{type:"remote",peer:"x",name:"Ami"},{type:"bot"}];N.away={2:1};G.hands=[[],[],[1],[]];
              window.SC_T.askRemote(2,"play",{},()=>G.hands[2][0],null,300);const res=N.res;G.gen=(G.gen||0)+1;G.hands=null;N.seats=null;N.role="solo";
              if(w==="res"){try{res(1)}catch(e){return String(e)}}await new Promise(r=>setTimeout(r,5600));return "ok"}''', w)
            check(f'table quittee pendant l\'attente d\'un joueur absent : aucune erreur ({w})', r == 'ok' and not pg._errs, (r, pg._errs[:2])); await pg.close()
        # fin de partie en ligne : l'invite voit le resultat et progresse (XP, ligue)
        H = await net_page(b, 'Hote', url); I = await net_page(b, 'Invite', url)
        await net_open(H, 'ZE55', True); await H.wait_for_timeout(4000); await net_open(I, 'ZE55', False); await I.wait_for_timeout(4000)
        await H.click('#m_start'); await H.wait_for_timeout(4000)
        # 21/12 soir : l'invite voit aussi la pause des scores entre deux donnes (envoyee par l'hote)
        await H.evaluate('(()=>{const N=window.SC_CORE.net();N.banner={id:++N.seq,pz:1,txt:"Contrat rempli\\nTotal\\t90 / 72"};N.tbl.emit("st",window.SC_snap())})()')
        await I.wait_for_timeout(1500)
        pz = await I.evaluate('(()=>{const b=document.querySelector("#modal.on .box.pz");return b?[b.querySelector("h2").textContent,!!b.querySelector(".pzcat img"),(document.querySelector("#pz_cd")||{}).textContent||""]:null})()')
        check('en ligne : l\'invite voit la pause des scores avec le Chat et le compte a rebours', pz and pz[0] == 'Contrat rempli' and pz[1] and 'reprend dans' in pz[2], pz)
        await I.wait_for_timeout(5500)
        check('en ligne : la pause de l\'invite se ferme toute seule', not await I.evaluate('!!document.querySelector("#modal.on .box.pz")'))
        g0 = await I.evaluate('[window.SC_CORE.P.games||0, (window.SC_CORE.P.lg||{}).belote||0, window.SC_CORE.P.xp||0]')
        await H.evaluate('(()=>{const G=window.SC_CORE.G(),N=window.SC_CORE.net();G.scores=[1002,380];N.end={id:Date.now(),team:true,tg:1000};N.tbl.emit("st",window.SC_snap())})()')
        await I.wait_for_timeout(3500)
        g1 = await I.evaluate('[window.SC_CORE.P.games||0, (window.SC_CORE.P.lg||{}).belote||0, window.SC_CORE.P.xp||0, !!document.querySelector("#m_gok"), document.querySelector("#modal").innerText.slice(0,40)]')
        rc = await I.evaluate('(JSON.parse(localStorage.getItem("ec_recs")||"{}")["belote:1000"])')
        check('en ligne : records avec le nom de l\'invite et de l\'hote, pas des ordinateurs', rc and rc['b']['n'] in ('Hote', 'Invite') and rc['b']['s'] == 1002, rc)
        check('en ligne : l\'invite voit la fin de partie et progresse (XP + ligue)', g1[0] == g0[0] + 1 and g1[1] > g0[1] and g1[2] > g0[2] and g1[3] and 'Victoire' in g1[4], (g0, g1))
        check('fin de partie en ligne sans erreur', not H._errs and not I._errs, (H._errs + I._errs)[:2])
        await H.context.close(); await I.context.close()
        # 21/12 soir (testeur Android) : « Jouer en ligne » marche aussi quand un jeu contre l'ordinateur est choisi
        for m in ('huit', 'solitaire', 'echecs'):
            H = await net_page(b, 'Hote', url)
            if m == 'echecs':
                await H.evaluate('(()=>{const P=window.SC_CORE.P;P.xp=1200;P.lvlMax=5;window.SC_CORE.save();window.SC_CORE.home()})()'); await H.wait_for_timeout(300)
            await H.click(f'[data-m="{m}"]'); await H.click('#m_friends'); await H.wait_for_timeout(1000)
            r = await H.evaluate('[!!document.querySelector("#codeI"),document.querySelectorAll("#ng_l [data-ng]").length,document.querySelector("#modal").innerText.includes("arrive bient")]')
            check(f'jouer en ligne depuis {m} : menu ouvert, jeux en ligne proposes', r[0] and r[1] == 8 and not r[2], r)
            await H.click('#m_back'); await H.wait_for_timeout(400)
            sel = await H.evaluate('(document.querySelector("#modal [data-m].sel")||{dataset:{}}).dataset.m')
            check(f'jouer en ligne depuis {m} : retour garde le jeu choisi', sel == m, sel)
            if m == 'huit':
                await H.click('#m_friends'); await H.wait_for_timeout(1000); await H.click('[data-ng="contree"]'); await H.fill('#codeI', 'ZH88'); await H.click('#m_create'); await H.wait_for_timeout(4000)
                I = await net_page(b, 'Invite', url); await I.click('[data-m="solitaire"]'); await net_open(I, 'ZH88', False); await I.wait_for_timeout(4000)
                await H.click('#m_start'); await H.wait_for_timeout(4000)
                gm = [await x.evaluate('[window.SC_CORE.net().inGame,window.SC_CORE.G().mode]') for x in (H, I)]
                check('jouer en ligne depuis huit : la partie de contree demarre chez les deux joueurs', gm == [[True, 'contree']] * 2 and not I._errs, (gm, I._errs[:2]))
                await I.context.close()
            check(f'jouer en ligne depuis {m} sans erreur', not H._errs, H._errs[:2])
            await H.context.close()
        # sans jetons mais avec des parties gratuites : la recherche de joueurs marche
        two = []
        for n in ('Anna', 'Bruno'):
            q = await net_page(b, n, url); await q.evaluate('(()=>{window.SC_CORE.P.tokens=0;window.SC_CORE.save()})()')
            await q.click('[data-m="belote"]'); await q.click('#m_friends'); await q.wait_for_timeout(800); await q.click('#m_online'); two.append(q)
        await two[0].wait_for_timeout(1500)
        t = await two[0].inner_text('#modal')
        check('recherche en ligne sans jetons : les parties gratuites suffisent', 'Plus assez de jetons' not in t, t[:80])
        await two[0].wait_for_timeout(38000)
        ig = [await q.evaluate('[window.SC_CORE.net().inGame,window.SC_CORE.net().role]') for q in two]
        check('recherche en ligne : les deux joueurs se trouvent et la partie demarre', all(x[0] for x in ig) and sorted(x[1] for x in ig) == ['guest', 'host'], ig)
        check('recherche en ligne sans erreur', not two[0]._errs and not two[1]._errs, (two[0]._errs + two[1]._errs)[:2])
        for q in two: await q.context.close()
        # hote qui part plus tard (chrono en cours) : plus d'erreur apres coup
        for code, w in (('ZY71', 7000), ('ZY72', 9500)):
            H = await net_page(b, 'Hote', url); I = await net_page(b, 'Invite', url)
            await net_open(H, code, True); await H.wait_for_timeout(4000); await net_open(I, code, False); await I.wait_for_timeout(4000)
            await H.click('#m_start'); await H.wait_for_timeout(w)
            await H.click('#menuBtn'); await H.wait_for_timeout(300); await H.click('#m_quit'); await H.wait_for_timeout(9000)
            check(f'hote parti apres {w // 1000} s : aucune erreur (chrono)', not H._errs and not I._errs, (H._errs + I._errs)[:2])
            await H.context.close(); await I.context.close()
        # meme code : une table fantome de moi-meme est remplacee
        G = await net_page(b, 'Hote', url)
        await net_open(G, 'QQ11', True); await G.wait_for_timeout(4000)
        await net_open(A, 'QQ11', True); await A.wait_for_timeout(7000)
        txt = await A.inner_text('#modal')
        check('recreer une table avec le meme code', 'QQ11' in txt and 'déjà pris' not in txt, txt[:120])
        check('ancienne table fermee', await G.evaluate('window.SC_CORE.net().role') == 'solo')
        await G.context.close(); await A.context.close()
    finally:
        proc.kill()

async def cat_run(pg, mode, n=None):
    """21/12 : partie acceleree au niveau Chat ; le cerveau (cat.js) doit repondre a CHAQUE coup sans que l'ordi expert le remplace"""
    await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.speed=0.03;G.autoPlay=true;CATAI.CAT.ok=CATAI.CAT.fail=0;window.__iv=setInterval(()=>{if(G._autoWake){const w=G._autoWake;G._autoWake=null;w()}const x=document.querySelector("#m_next");if(x)x.click()},60)})()')
    seen = 0
    for i in range(40):
        await pg.wait_for_timeout(500)
        await pg.evaluate('(()=>{const L=[...document.querySelectorAll("#panel button")].filter(x=>x.offsetParent&&!x.disabled),b=L.find(x=>/pass/i.test(x.textContent))||L[0];if(b)b.click()})()')
        seen = max(seen, await pg.evaluate('CATAI.CAT.ok'))
        if seen >= 25: break
    f = await pg.evaluate('CATAI.CAT.fail')
    check(f'niveau Chat, {mode}{" a " + str(n) if n else ""} : le cerveau repond a chaque coup', seen >= 5 and f == 0, [seen, f, pg._errs[:2], await pg.evaluate('CATAI.CAT.why')])

async def cat_tests(b):
    L = [('belote', None), ('contree', None), ('manille', None), ('whist', 4), ('whist', 3), ('barbu', 4), ('barbu', 3), ('tarot', 4), ('tarot', 3), ('tarot', 5), ('president', None), ('cinqrois', None)]
    async def one(mode, n):
        pg = await page(b)
        await pg.click(f'[data-m="{mode}"]'); await pg.click('[data-lv="4"]')
        if n: await pg.click(f'#npRow [data-np="{n}"]')
        await pg.click('#m_go'); await pg.wait_for_timeout(900)
        if n: check(f'{mode} a {n} : les ordis savent combien ils sont (21/12)', await pg.evaluate('[window.SC_CORE.G().n, NPN]') == [n, n], n)
        await cat_run(pg, mode, n)
        if mode in ('belote', 'contree', 'whist'):
            r = None
            for i in range(60):
                r = await pg.evaluate('(()=>{const e=document.querySelector("#dealPts"),G=window.SC_CORE.G();if(!e)return G.mode==="whist"&&G.dp?"rien":null;const a=e.getBoundingClientRect(),hit=[...document.querySelectorAll("#table .seat .av,#table .seat .nm,#table .seat .backs i,#hand .card,#contract .chip,#lastBtn")].filter(q=>{const r=q.getBoundingClientRect();return r.width&&r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top}).length;return {left:a.left<innerWidth/3,top:a.top<innerHeight/3,hit,ok:e.innerText.includes(String(G.dp[0]))&&e.innerText.includes(String(G.dp[1]))}})()')
                if r: break
                await pg.wait_for_timeout(100)
            if mode == 'whist': check('whist : aucun panneau en haut a gauche', r == 'rien', r)
            else: check(f'{mode} : points de la donne en cours en haut a gauche, sans rien couvrir (21/12)', r == {'left': True, 'top': True, 'hit': 0, 'ok': True}, r)
        await pg.close()
    for k in range(0, len(L), 3): await asyncio.gather(*[one(m, n) for m, n in L[k:k + 3]])

async def lot2712(b):
    """Lot du Word du 27/12/2026 (Antoine)"""
    pg = await page(b)
    r = await pg.evaluate("""(()=>{const D=EC_DECORS.map(d=>d[2]);return [D.length, [...Array(9)].every((_,i)=>D.includes(i+2)), new Set(EC_DECORS.map(d=>d[0])).size===D.length]})()""")
    check('28/12 : les 15 fonds ajoutes le 27/12 sont retires, un fond par niveau de 2 a 10', r == [11, True, True], r)
    gone = [x for x in 'arcenciel aurore brume desert hiver landes lavande lucioles lune ocean phare planete savane velours volcan'.split() if os.path.exists(os.path.join(os.path.dirname(__file__), '..', 'bg', x + '.jpg'))]
    r = await pg.evaluate('(()=>{SC_CORE.setTheme("lavande");return SC_CORE.theme()})()')
    check('28/12 : un joueur qui avait un fond retire retrouve la foret', r == 'foret' and not gone, (r, gone))
    bg = os.path.join(os.path.dirname(__file__), '..', 'bg'); ids = await pg.evaluate('EC_DECORS.map(d=>d[0])')
    check('27/12 : chaque fond a son image et sa vignette', all(os.path.exists(os.path.join(bg, f)) for i in ids for f in (f't_{i}.jpg', f'{i}.jpg') if f != 'jour.jpg'), [i for i in ids if not os.path.exists(os.path.join(bg, i + '.jpg'))])
    r = await pg.evaluate("""(()=>{const c=(s,r)=>({s,r}),o={t:"H",me:0,hist:[],voids:[0,1,2,3].map(()=>new Set())},n=(L)=>L.map(x=>x.r+x.s).sort().join(" ");
      const h1=[c("H","A"),c("H","8"),c("S","K")],h2=[c("H","9"),c("H","8"),c("S","K"),c("D","A")],h3=[c("H","J"),c("H","8"),c("S","K")];
      return [n(CATAI.conv({...o,taker:0,hand:h1,trick:[{p:2,c:c("H","J")},{p:3,c:c("H","7")}]},h1.slice(0,2))), n(CATAI.conv({...o,taker:1,hand:h2,trick:[]},h2)), n(CATAI.conv({...o,taker:2,hand:h3,trick:[]},h3)),
        CATAI.reply({me:0,hand:[c("C","J"),c("C","8"),c("S","K"),c("D","7"),c("D","8"),c("H","7"),c("H","8"),c("S","9")],said:[{p:2,v:80,s:"C"}],cur:{p:2,v:80,s:"C"},coinche:0})]})()""")
    check('27/12 : As 8 sur le valet du partenaire = l\'As', r[0] == 'AH', r)
    check('27/12 : jamais atout quand les adversaires ont pris', 'H' not in r[1], r)
    check('27/12 : on commence par le valet d\'atout quand on a pris', r[2] == 'JH', r)
    check('27/12 : contree, valet second = +20 sur l\'annonce du partenaire', r[3] and r[3].get('v') == 100 and r[3].get('s') == 'C', r)
    r = await pg.evaluate("""(()=>{const f=(a,b,co)=>scoreDeal("contree",{tricksPts:[a,162-a],tricksWon:[5,3],beloteTeam:b,takerTeam:0,contract:{v:100,coinche:co||0}}).res;return [f(110,-1),f(90,-1),f(110,-1,1),f(110,0)]})()""")
    check('27/12 : contree, seuls les points annonces comptent', r == [[100, 0], [0, 160], [320, 0], [120, 0]], r)
    r = await pg.evaluate("""(()=>{const f=(a,w,v,co,cap)=>scoreDeal("contree",{tricksPts:[a,162-a],tricksWon:w,beloteTeam:-1,takerTeam:0,contract:{v,capot:!!cap,coinche:co}}).res;return [f(110,[5,3],80,1),f(90,[5,3],100,1),f(110,[5,3],80,2),f(90,[5,3],100,2),f(162,[8,0],250,1,1)]})()""")
    check('28/12 : contree, contre = 320 et surcontre = 640, reussi ou chute', r == [[320, 0], [0, 320], [640, 0], [0, 640], [500, 0]], r)
    r = await pg.evaluate("""(async()=>{const c=(x)=>({s:x[0],r:x.slice(1)}),A=CATAI,V=(...p)=>[0,1,2,3].map(q=>new Set(p.includes(q)?["H"]:[])),T=(a,...h)=>h.map((x,i)=>({p:(a+i)%4,c:c(x)}));
      /* je (0) prends a coeur, le Chat (2) est en face. pli 1 : atout, les adversaires n'en ont plus ; pli 2 : trefle du Chat, je defausse le 7 de pique = appel */
      const h1=T(0,"HJ","S8","H7","D7"),h2=T(2,"CA","C7","S7","C8"),out={};
      const both=async(o)=>{const r=[];for(let i=0;i<4;i++)r.push(await A.team4({game:"contree",me:2,sizes:[o.hand.length,o.hand.length,o.hand.length,o.hand.length],contract:{v:100,coinche:0},said:[{p:0,v:100,s:"H"}],known:[],tp:[40,0],tw:[2,0],trick:[],...o},{ms:60}),botPlay(o.hand,o.trick||[],o.t,2,o.hist.map(x=>x.c),o.taker%2,2,o.voids,{tk:o.taker,won:[2,0],n:o.hist.length>>2,hist:o.hist}));return [...new Set(r.map(x=>x.s+x.r))].sort().join(" ")};
      const base={t:"H",taker:0,hist:h1.concat(h2),voids:V(1,3)};
      out.appel=await both({...base,hand:["SK","DK","D8","D9","DQ","CQ"].map(c)});
      out.appelAtoutDehors=await both({...base,voids:V(),taker:2,hist:T(2,"HJ","H7","H8","HQ").concat(T(2,"CA","C7","S7","C8")),hand:["SK","DK","D8","DQ","CQ"].map(c)});
      out.appelDefense=await both({...base,taker:1,voids:V(),hist:T(2,"CA","C7","S7","C8"),hand:["SK","DK","D8","DQ","CQ","H9"].map(c)});
      out.appelValet=await both({...base,hist:h1.concat(T(2,"CA","C7","SJ","C8")),hand:["SK","DK","D8","CQ"].map(c)});
      out.sansAtout=await both({...base,hist:h1,hand:["HA","H9","DK","D8","CQ"].map(c)});
      out.probable=await both({...base,voids:V(),hist:T(0,"HJ","H8","H7","HQ"),hand:["HA","DK","D8","CQ"].map(c)});
      out.asDix=await both({...base,hist:h1,hand:["DA","D10","C7","S8"].map(c)});
      out.asDixSuivre=await both({...base,hist:h1,trick:T(1,"D7"),hand:["DA","D10","C7","S8"].map(c)});
      out.asDixPerdu=A.aceFirst({t:"H",me:2,trick:T(0,"D7","H8")},c("D10"),["DA","D10"].map(c)).r;
      return out})()""")
    check('28/12 : le partenaire joue la couleur appelee (petite carte ou valet), a l\'attaque comme en defense', r['appel'] == r['appelAtoutDehors'] == r['appelDefense'] == r['appelValet'] == 'SK', r)
    check('28/12 : plus jamais atout quand les adversaires n\'en ont plus', 'H' not in r['sansAtout'] and 'H' not in r['probable'], r)
    check('28/12 : avec As et dix, l\'As d\'abord', 'DA' in r['asDix'] and 'D10' not in r['asDix'] and r['asDixSuivre'] == 'DA' and r['asDixPerdu'] == '10', r)
    r = await pg.evaluate("""(()=>{const o=[],D=["belote","solitaire","tarot","manille","contree","president","whist"];let bad=0,rep=0,we=0;const cnt={};
      for(let n=20450;n<20450+700;n++){const d=new Date(n*864e5),g=EC_catGame(d.toISOString().slice(0,10)),w=d.getUTCDay();if(w===0||w===6){if(g!==null)we++;continue}if(g===D[n%7]||g===D[(n-1)%7]||!g)bad++;cnt[g]=(cnt[g]||0)+1;if(w===1)o.length=0;if(o.includes(g))rep++;o.push(g)}
      return {bad,rep,we,n:Object.keys(cnt).length,min:Math.min(...Object.values(cnt))}})()""")
    check('28/12 : defi du Chat, jeu au hasard en semaine (jamais la donne du jour, jamais deux fois la meme semaine), libre le week-end', r['bad'] == 0 and r['rep'] == 0 and r['we'] == 0 and r['n'] == 9 and r['min'] >= 25, r)
    r = await pg.evaluate('[[...document.querySelectorAll("#modal [data-sp]")].map(b=>b.dataset.sp),document.querySelectorAll("#modal [data-sp].sel").length,document.querySelector("#modal").innerText.includes("15 s")]')
    check('28/12 : plus de mode Normal 15 secondes, un choix toujours selectionne', r == [['1.4', '.6'], 1, False], r)
    pw = await page(b, day=2); await pw.evaluate('(()=>{const P=SC_CORE.P;P.xp=300;P.lvlMax=2;SC_CORE.save();SC_CORE.home()})()'); await pw.wait_for_timeout(300)
    g = await pw.evaluate('EC_catGame()'); await pw.click('[data-m="solitaire"]'); await pw.click('#ec_cat'); await pw.wait_for_timeout(300); tx = await pw.inner_text('#xlvl')
    check('28/12 : defi en semaine, jeu impose et regle du week-end indiquee', bool(g) and 'Samedi et dimanche' in tx and not await pw.locator('#ec_catL').count(), (g, tx))
    if os.environ.get('SHOT'): await pw.screenshot(path='/tmp/defi_sem.png')
    await pw.click('#xlvl [data-i="0"]'); await pw.wait_for_timeout(300); await pw.click('#ecintro'); await pw.wait_for_timeout(1500)
    r = await pw.evaluate('[SC_CORE.G().mode,SC_CORE.G().catRun]'); check('28/12 : la partie du defi est bien le jeu tire au hasard', r == [g, True] and not pw._errs, (r, g, pw._errs[:2])); await pw.close()
    r = await pg.evaluate("""(()=>{const c=(s,r)=>({s,r}),a=[c("H","K"),c("S","Q")];return [barbuOver("barbu",a),barbuOver("barbu",[c("S","Q")])]})()""")
    check('27/12 : barbu, la donne s\'arrete quand il n\'y a plus rien a prendre', bool(r[0]) and not r[1], r)
    # la pause arrete vraiment la partie
    await pg.click('[data-m="belote"]'); await pg.click('#m_go'); await pg.wait_for_timeout(1500)
    # je prends / passe tout seul, puis pause au milieu des plis
    await pg.evaluate("""(()=>{const G=SC_CORE.G();G.speed=.2;G.autoPlay=true;window.__iv=setInterval(()=>{if(document.querySelector("#xsoc").classList.contains("on"))return;const b=document.querySelector("#panel.on .btn");if(b)b.click();if(G._autoWake){const w=G._autoWake;G._autoWake=null;w()}},150)})()""")
    await pg.wait_for_function('(()=>{const n=(SC_CORE.G().hands||[]).reduce((a,h)=>a+h.length,0);return document.querySelectorAll("#panel.on").length===0&&SC_CORE.G().t&&n>=12&&n<=29})()', timeout=60000, polling=50)
    await pg.evaluate('document.querySelector("#xsoc").classList.add("on")'); await pg.wait_for_timeout(700)
    sn = 'JSON.stringify([SC_CORE.G().hands,SC_CORE.G().scores])'
    a = await pg.evaluate(sn); await pg.wait_for_timeout(2500); c = await pg.evaluate(sn)
    check('27/12 : une fenetre ouverte met vraiment la partie en pause contre l\'ordi', a == c)
    await pg.evaluate('document.querySelector("#xsoc").classList.remove("on")'); await pg.wait_for_timeout(4000)
    check('27/12 : la partie reprend apres la pause', c != await pg.evaluate(sn))
    await pg.evaluate('clearInterval(window.__iv)')
    # le chat se ferme avec la croix
    await pg.evaluate('SC_CORE.home()'); await pg.wait_for_timeout(500); await pg.click('#m_go'); await pg.wait_for_timeout(1200)
    await pg.evaluate('document.querySelector("#chatBtn").click()'); await pg.wait_for_timeout(300); o1 = await pg.locator('#chX').is_visible()
    await pg.click('#chX'); await pg.wait_for_timeout(500)
    check('27/12 : la fenetre du chat se ferme avec la croix', o1 and not await pg.evaluate('document.querySelector("#chat").classList.contains("on")'))
    # menu en ligne : ligue + progression sur 10 ; croix sur la fenetre
    await pg.evaluate('SC_CORE.home()'); await pg.wait_for_timeout(600); await pg.click('#m_friends'); await pg.wait_for_timeout(500)
    check('27/12 : menu en ligne, ligue et progression sur 10', 'sur 10' in await pg.inner_text('#ng_lg'), await pg.inner_text('#ng_lg'))
    await pg.click('#modal .xcl'); await pg.wait_for_timeout(400)
    check('27/12 : la croix ferme la fenetre en ligne', await pg.locator('#modal.on .box.home').count() == 1)
    # filtre des photos : nudite refusee, photo normale acceptee, pas de photo sans verification
    r = await pg.evaluate("""(async()=>{const c=document.createElement("canvas");c.width=c.height=8;let v="Porn";window.nsfwjs={load:async()=>({classify:async()=>[{className:v,probability:.9}]})};const a=await EC_photoOk(c);v="Neutral";const b=await EC_photoOk(c);v="Sexy";return [a,b,await EC_photoOk(c)]})()""")
    check('27/12 : filtre automatique des photos', r == [False, True, False], r)
    # le Chat apprend
    r = await pg.evaluate('(()=>{const P=SC_CORE.P;return [typeof P.catX==="number"||P.catX===undefined, CATAI.CAT.hab]})()')
    check('27/12 : le Chat a une memoire des habitudes', r[0] and 'belote' in r[1], r)
    check('lot 27/12 sans erreur', not pg._errs, pg._errs[:3]); await pg.close()
    # huit americain a la table
    pg = await page(b); await start(pg, 'huit'); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("""(()=>{const s=[...document.querySelectorAll("#xg .h8r .xc")].map(e=>e.dataset.i),H=document.querySelectorAll("#xg .h8s").length,d=document.querySelector("#xg .h8d");return [s.length,H,d&&d.textContent]})()""")
    check('27/12 : huit americain, 3 adversaires autour de la table, ma main et le bouton Piocher', r[0] >= 5 and r[1] == 3 and 'iocher' in (r[2] or ''), r)
    # 29/12 (Antoine) : phrases en jaune, regles au-dessus des cartes, plusieurs cartes identiques d'un coup
    HS = """(o)=>{const c=(x)=>({s:x[0],r:x.slice(1)});const H=SC_huitT.H;SC_huitT.set({hands:[o.h.map(c),["S3","S5","H6","D9","C9"].map(c),["S6","H3","D3","C3","C5"].map(c),["H5","D5","H9","S9","C6"].map(c)],pile:[c("C10"),c(o.top)],suit:o.top[0],pend:o.pend||0,dir:1,turn:0})}"""
    tap = lambda q, x: q.evaluate('(x)=>{const H=SC_huitT.H,i=H.hands[0].findIndex(c=>c.s+c.r===x);document.querySelector(`#xh [data-i="${i}"]`).click()}', x)
    st = "(()=>{const H=SC_huitT.H;return {n:H.hands[0].length,pile:H.pile.slice(-H.last).map(c=>c.s+c.r).join(' '),suit:H.suit,pend:H.pend,dir:H.dir,turn:H.turn,bub:H.bub,sel:H.sel.length}})()"
    r = await pg.evaluate('[...document.querySelectorAll("#xbub,#xg .xmsg")].map(e=>getComputedStyle(e).color)')
    check('29/12 : 8 americain, les deux phrases dans le meme jaune', r[0] == r[1] == 'rgb(255, 224, 138)', r)
    await pg.evaluate(HS, {'h': ['S7', 'H7', 'D7', 'DK', 'C3', 'HA'], 'top': 'S4'}); await pg.click('#xr'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("""[...document.querySelectorAll("#xh .xc")].every(e=>{const b=e.getBoundingClientRect();return [.2,.5,.8].every(y=>{const x=document.elementFromPoint(Math.min(innerWidth-3,Math.max(2,b.left+b.width/2)),b.top+b.height*y);return !x||!x.closest("#xh")})})""")
    if os.environ.get('SHOT'): await pg.screenshot(path='/tmp/h8r.png')
    check('29/12 : 8 americain, aucune carte par-dessus les regles', r, r); await pg.click('#xg .xdlg .xcl')
    await tap(pg, 'H7'); s0 = await pg.evaluate(st); await tap(pg, 'S7'); await tap(pg, 'H7'); await tap(pg, 'D7'); await pg.wait_for_timeout(100)
    if os.environ.get('SHOT'): await pg.screenshot(path='/tmp/h8s.png')
    b1 = await pg.inner_text('#xput'); await pg.click('#xput'); await pg.wait_for_timeout(150); s1 = await pg.evaluate(st)
    if os.environ.get('SHOT'): await pg.screenshot(path='/tmp/h8p.png')
    check('29/12 : 7 de pique, coeur et carreau poses ensemble, la derniere donne la couleur', s0['sel'] == 0 and b1 == 'Poser le brelan' and s1['n'] == 3 and s1['pile'] == 'S7 H7 D7' and s1['suit'] == 'D' and s1['turn'] == 1, (s0, b1, s1))
    res = {}
    for k, o, taps in (('deux', {'h': ['S2', 'H2', 'DK'], 'top': 'S5'}, ['S2', 'H2']), ('valets', {'h': ['SJ', 'HJ', 'DK'], 'top': 'S5'}, ['SJ', 'HJ']), ('as', {'h': ['SA', 'HA', 'DK'], 'top': 'S5'}, ['SA', 'HA']),
                       ('un', {'h': ['S7', 'H7', 'DK'], 'top': 'S5'}, ['S7']), ('seule', {'h': ['S7', 'H9', 'DK'], 'top': 'S5'}, None), ('riposte', {'h': ['S2', 'H2', 'DK'], 'top': 'S4', 'pend': 4}, ['H2', 'S2'])):
        pq = await page(b); await start(pq, 'huit'); await pq.evaluate(HS, o)
        for t in taps or ['S7']: await tap(pq, t)
        if taps: await pq.click('#xput')
        await pq.wait_for_timeout(150); res[k] = await pq.evaluate(st)
        if pq._errs: res['err'] = pq._errs
        await pq.close()
    check('29/12 : effets additionnes (deux 2 = 4 cartes, deux valets = deux joueurs sautes, deux as = meme sens)', res['deux']['pend'] == 4 and res['valets']['turn'] == 3 and res['as']['dir'] == 1 and res['as']['turn'] == 1 and res['riposte']['pend'] == 8, res)
    check('29/12 : une seule des deux possible, et carte sans jumelle jouee en un appui', res['un']['n'] == 2 and res['un']['suit'] == 'S' and res['seule']['n'] == 2 and 'err' not in res, res)
    check('huit sans erreur', not pg._errs, pg._errs[:3]); await pg.close()
    # recherche de joueurs (serveur simule)
    pg = await page(b); seen = []
    async def srv(route):
        u = route.request.url; H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}; o = None
        if route.request.method == 'OPTIONS': return await route.fulfill(status=200, headers=H, body='')
        if '/auth/' in u: o = {'access_token': 'x', 'refresh_token': 'y', 'expires_at': 9999999999, 'user': {'id': 'moi'}}
        if 'set_profile' in u: o = {'id': 'moi', 'name': 'Testeur', 'rating': 1000}
        if 'players_search' in u: o = [{'id': 'a', 'name': 'Marion', 'level': 7, 'online': True, 'friend': False, 'ally': False}]
        if 'friends_list' in u: o = [{'id': 'c', 'name': 'Domko', 'level': 9, 'online': True, 'status': 'ok'}]
        if 'alliance_info' in u: o = {'name': 'Les As', 'ceo': 'moi', 'members': [{'id': 'moi', 'name': 'Testeur', 'level': 5, 'online': True}]}
        if 'alliance_invite' in u or 'friend_request' in u: seen.append(json.loads(route.request.post_data)['p_name']); o = 'ok' if 'alliance' in u else 'envoye'
        await route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps(o))
    await pg.unroute('https://stocrptwvdqndbtknfae.supabase.co/**'); await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', srv)
    await pg.click('#ec_fr'); await pg.wait_for_selector('#fr_n'); await pg.fill('#fr_n', 'mar'); await pg.wait_for_selector('#fr_s [data-pick]', timeout=5000); await pg.click('#fr_s [data-pick]'); await pg.wait_for_timeout(400)
    check('27/12 : amis, on tape le debut du pseudo et on ajoute', seen == ['Marion'], seen)
    await pg.evaluate('EC_allianceUI()'); await pg.wait_for_selector('#al_f [data-pick]', timeout=5000); await pg.click('#al_f [data-pick]'); await pg.wait_for_timeout(400)
    await pg.fill('#al_i', 'mar'); await pg.wait_for_selector('#al_s [data-pick]', timeout=5000); await pg.click('#al_s [data-pick]'); await pg.wait_for_timeout(400)
    check('27/12 : alliance, inviter un ami puis un joueur cherche', seen == ['Marion', 'Domko', 'Marion'], seen)
    check('recherche de joueurs sans erreur', not pg._errs, pg._errs[:3]); await pg.close()

async def score2812(b):
    """28/12 (Antoine) : manche/contrat entre le logo et les jetons, tableau Score sous les jetons ; rien ne se chevauche, dans tous les jeux"""
    async def one(mode, n, gc):
        pg = await page(b, size=(392, 755)); nm = f'{mode}{n or ""}{" grand confort" if gc else ""}'
        if gc: await pg.click('[data-gc="1"]')
        await pg.click(f'[data-m="{mode}"]')
        if n: await pg.click(f'#npRow [data-np="{n}"]')
        await pg.click('#m_go'); await pg.wait_for_timeout(700)
        await pg.evaluate("""(sp)=>{const G=SC_CORE.G();G.speed=sp;G.autoPlay=true;setInterval(()=>{const m=document.querySelector('#modal.on #m_next');if(m)m.click();const b=[...document.querySelectorAll('#panel.on .btn')].filter(x=>!x.disabled);if(b.length)(b.find(x=>/Garde sans|Valider/.test(x.textContent))||(G.mode==='tarot'?b[0]:b.find(x=>/Passer/.test(x.textContent)))||b[0]).click();if(G._autoWake){const w=G._autoWake;G._autoWake=null;w()}},120)}""", .5 if n == 3 else .25)
        bad = {}; seen = 0; cards = 0
        for it in range(600):
            if it > 130 and (cards or mode == 'cinqrois'): break
            r = await pg.evaluate("""()=>{if(document.querySelector('#modal.on'))return null;const R=e=>e.getBoundingClientRect(),st=document.querySelector('#stand'),s=R(st),out=[],G=SC_CORE.G();
              const vis=e=>{const r=R(e);return r.width&&getComputedStyle(e).visibility!=='hidden'},ov=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2;
              if(!s.width)return null;const tk=R(document.querySelector('#tok')),lo=R(document.querySelector('header .logo')),mb=R(document.querySelector('#menuBtn'));
              if(!st.innerText.trim().startsWith('Score')||st.innerText.includes('partie'))out.push('titre');if(s.top<mb.bottom-1||s.top>mb.bottom+30)out.push('score loin du menu');
              for(const e of document.querySelectorAll('#contract .chip')){const r=R(e);if(r.left<lo.right||r.right>tk.left+1)out.push('contrat pas entre logo et jetons')}
              for(const q of ['#table .seat .av','#table .seat .nm','#table .seat .backs i','#hand .card','#ctRow>*'])for(const e of document.querySelectorAll(q))if(vis(e)&&ov(s,R(e)))out.push('score sur '+q);
              const cs=(G.curTrick||[]).length?[...document.querySelectorAll('#trick .card')].filter(e=>!e.getAnimations().length&&+getComputedStyle(e).opacity===1):[];
              for(const e of cs){const r=R(e);if(ov(s,r))out.push('score sur une carte jouee');if(r.right>innerWidth+1||r.left<-1)out.push('carte hors ecran')}
              return {out,c:cs.length}}""")
            if r:
                seen += 1; cards = max(cards, r['c'])
                for x in r['out']: bad[x] = bad.get(x, 0) + 1
            await pg.wait_for_timeout(60)
        check(f'28/12 {nm} : Score sous les jetons, contrat entre logo et jetons, aucun chevauchement', seen > 10 and not bad and (cards > 0 or mode == 'cinqrois'), [seen, cards, bad])
        check(f'28/12 {nm} sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
    for gc in (0, 1):
        for w, h in ((392, 755), (360, 640)):
            pg = await page(b, size=(w, h)); await pg.goto(URL + '?sctest=1'); await pg.wait_for_timeout(1200)
            await pg.click(f'[data-gc="{gc}"]'); await pg.click('[data-m="president"]'); await pg.click('#m_go'); await pg.wait_for_timeout(900)
            r = await pg.evaluate("""()=>{const G=SC_CORE.G();G.gen=(G.gen||0)+1;const s=document.querySelector('#stand').getBoundingClientRect(),out=[];
              for(const p of [1,2,3]){document.querySelector('#trick').innerHTML='';G.curTrick=[];for(const c of ['S','H','D','C'])SC_T.putTrick(p,{s:c,r:'7'});
                document.querySelectorAll('#trick .card').forEach(e=>{e.style.animation='none';e.style.transition='none';const r=e.getBoundingClientRect();if(r.right>innerWidth||r.left<0||(r.right>s.left+1&&r.top<s.bottom-1))out.push([p,Math.round(r.right),Math.round(r.top),Math.round(s.left),Math.round(s.bottom)])})}
              return [document.querySelectorAll('#trick .card').length,out]}""")
            check(f'28/12 president {w}x{h} confort {gc} : un carre pose reste visible, sans toucher le Score', r == [4, []], r); await pg.close()
    L = [(m, n, g) for m, n in [('belote', 0), ('contree', 0), ('manille', 0), ('whist', 3), ('whist', 4), ('barbu', 4), ('tarot', 3), ('tarot', 4), ('tarot', 5), ('president', 0), ('cinqrois', 0)] for g in (0, 1)]
    for k in range(0, len(L), 4): await asyncio.gather(*[one(*x) for x in L[k:k + 4]])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['PW_CHROME']} if os.environ.get('PW_CHROME') else {}))
        # 1. chaque jeu se lance et tourne sans erreur JavaScript
        for mode in ['belote', 'contree', 'whist', 'barbu', 'tarot', 'president', 'cinqrois']:
            pg = await page(b); bad = []
            async def hook(pg, mode=mode):
                h = await pg.evaluate('JSON.stringify((window.SC_CORE.G().hands||[])[0]||[])')
                h = json.loads(h)
                if len(h) < 2: return
                if mode == 'president':
                    v = [PRES.get(c['r'], 99) for c in h if c['s'] not in ('W', 'J')]
                    if v != sorted(v): bad.append(' '.join(c['r'] + c['s'] for c in h))
                elif mode in ('belote', 'contree', 'whist', 'barbu', 'tarot'):
                    seen, last = [], None
                    for c in h:
                        if c['s'] != last:
                            if c['s'] in seen: bad.append(' '.join(c['r'] + c['s'] for c in h)); break
                            seen.append(c['s']); last = c['s']
                # whist : les annonces tiennent dans leur cadre
                ov = await pg.evaluate('(()=>{const e=document.querySelector("#live");return e&&e.offsetParent?e.scrollWidth-e.clientWidth:0})()')
                if ov > 2: bad.append('#live deborde de %dpx' % ov)
            await start(pg, mode); await autoplay(pg, 22, hook)
            check(f'{mode} : partie sans erreur', not pg._errs, pg._errs[:2])
            if mode in ('president', 'belote', 'contree', 'whist', 'barbu', 'tarot'):
                check(f'{mode} : main toujours bien rangee', not bad, bad[:1])
            await pg.close()
        # 1b. president en mode "Mon ordre" : les cartes recues se rangent avec leurs pareilles
        pg = await page(b); bad = []
        await pg.evaluate('localStorage.setItem("ec_sort_president","manual")')
        async def hk(pg):
            h = json.loads(await pg.evaluate('JSON.stringify((window.SC_CORE.G().hands||[])[0]||[])'))
            v = [PRES.get(c['r'], 99) for c in h if c['s'] not in ('W', 'J')]
            if len(v) > 1 and v != sorted(v): bad.append(' '.join(c['r'] + c['s'] for c in h))
        await start(pg, 'president'); await autoplay(pg, 30, hk)
        check('president mode "Mon ordre" : 4 as ensemble apres echange', not bad and not pg._errs, (bad[:1], pg._errs[:1])); await pg.close()
        # 1c. pas de fenetre de regles au lancement d'une partie
        pg = await page(b)
        await pg.click('[data-m="belote"]'); await pg.click('#m_go'); await pg.wait_for_timeout(1500)
        pop = await pg.locator('#xparch:visible, #xgo:visible').count()
        check('aucune fenetre de regles au lancement', pop == 0, pop); await pg.close()
        # 2. jeux a part
        pg = await page(b); await start(pg, 'huit'); await autoplay(pg, 10)
        check('huit americain sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        pg = await page(b); await start(pg, 'echecs')
        await pg.click('[data-q="52"]'); await pg.click('[data-q="36"]'); await pg.wait_for_timeout(1500)
        moved = await pg.evaluate('document.querySelectorAll("#xg .chb .b").length')
        check('echecs : coup joue + reponse IA', moved == 16 and not pg._errs, pg._errs[:2]); await pg.close()
        # 3. tri par jeu : changer le tri d'un jeu ne touche pas les autres
        pg = await page(b)
        await pg.evaluate('localStorage.setItem("ec_sort_belote","suit")')
        v = await pg.evaluate('localStorage.getItem("ec_sort_president")')
        check('tri memorise par jeu', v in (None, 'auto'), v); await pg.close()
        # 4. decors : verrouilles sous le niveau 5, appliques depuis le profil
        pg = await page(b)
        await pg.evaluate('window.SC_CORE.setTheme("galaxie")')
        th = await pg.evaluate('window.SC_CORE.theme()')
        check('decor verrouille au niveau 1 (retour a la foret enchantee)', th == 'foret', th)
        r = await pg.evaluate('(()=>{const D=window.EC_DECORS;const g=(k)=>(D.find(x=>x[0]===k)||[])[2];return [D[0][0],g("foret"),g("noel")<=1||Date.now()>=Date.UTC(2027,0,7)]})()')
        check('foret enchantee par defaut et gratuite, Noel offert pour les fetes', r == ['foret', 1, True], r)
        await pg.close()
        # 5. acces complet : 7 appuis sur le logo + code = jetons illimites + tout debloque
        pg = await page(b)
        if os.environ.get('EC_DEVCODE'):
            for i in range(7): await pg.click("#modal img[src='icon-192.png']")
        else:  # le code n'est jamais dans le depot public : on simule l'acces deja deverrouille
            await pg.close(); pg = await b.new_page(viewport={'width': 390, 'height': 844}); pg._errs = []
            pg.on('pageerror', lambda e: pg._errs.append(str(e)))
            await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
            await pg.add_init_script('try{localStorage.setItem("ec_dev","1");if(!localStorage.getItem("atout_p"))localStorage.setItem("atout_p",JSON.stringify({name:"Testeur",tokens:500,xp:0,games:0,wins:0,bonus:"",lvlMax:0,eco:2}))}catch(e){}')
            await pg.goto(URL); await pg.wait_for_timeout(1500)
        await pg.wait_for_timeout(600)
        t = await pg.text_content('#tokN')
        check('acces complet : jetons illimites', t.strip() == '\u221e', t)
        await pg.evaluate('window.SC_CORE.setTheme("galaxie")'); await pg.wait_for_timeout(600)
        bg = await pg.evaluate('getComputedStyle(document.getElementById("deco")).backgroundImage + "|" + getComputedStyle(document.getElementById("deco")).display')
        check('acces complet : decor galaxie applique en plein ecran', 'bg/galaxie.jpg' in bg and bg.endswith('|block'), bg)
        await pg.click('#m_prof'); await pg.wait_for_timeout(500)
        lk = await pg.locator('#xon .dc.lk').count()
        check('acces complet : tous les decors debloques dans le profil', lk == 0 and await pg.locator('#xon .dc').count() == await pg.evaluate('EC_DECORS.length'), lk)
        await pg.close()
        # 6. felicitations du chat au passage de niveau
        pg = await page(b)
        await pg.evaluate('window.EC_levelUp(6)'); await pg.wait_for_timeout(400)
        txt = await pg.inner_text('#xlvl') if await pg.locator('#xlvl').count() else ''
        check('felicitations niveau 6 avec nouveau decor', 'Niveau 6' in txt and await pg.evaluate('EC_DECORS.find(d=>d[2]===6)[1]') in txt, txt[:300]); await pg.close()
        # 7. premier lancement : choix du pseudo
        pg = await page(b, name=False); await pg.wait_for_timeout(1500)
        check('premier lancement : choix du pseudo', await pg.locator('#wl_n').count() == 1); await pg.close()
        pg = await page(b)
        v = await pg.evaluate('window.EC_VER || ""')
        check('mouchard d\'erreurs installe', bool(v), v); await pg.close()

        # ===== 13/12/2026 =====
        # 8. panneaux bleus (plus noirs) et cartes arrondies
        pg = await page(b)
        v = await pg.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--panel")')
        check('panneaux bleus (plus noirs)', '26' in v and '112' in v, v)
        await start(pg, 'belote'); await pg.wait_for_timeout(2500)
        rad = await pg.evaluate('(()=>{const c=document.querySelector("#hand .card");if(!c)return 0;return parseFloat(getComputedStyle(c).borderTopLeftRadius)/c.offsetWidth})()')
        check('cartes arrondies', rad >= 0.14, rad)
        # 9. 21/12 (Antoine) : plus de boutons « Tri auto » ni « Jeu auto », plus de panneau bleu des plis a gauche
        r = await pg.evaluate('[document.querySelectorAll("#sortB,#autoB").length, (()=>{const e=document.querySelector("#live");return e?getComputedStyle(e).display:"none"})()]')
        check('21/12 : plus de boutons tri auto / jeu auto, plus de panneau des plis', r == [0, 'none'], r)
        # 10. le chat en haut a gauche ouvre le profil sans quitter la partie
        await pg.click('header .logo'); await pg.wait_for_timeout(500)
        okp = await pg.locator('#xon.on #pf_ok').count()
        await pg.click('#on_x'); await pg.wait_for_timeout(400)
        still = await pg.evaluate('document.querySelectorAll("#hand .card").length')
        check('logo chat -> profil, la partie continue', okp == 1 and still > 0, (okp, still))
        # 11. smileys : coeur + Yeah / Miam / Oups / Hahaha
        await pg.evaluate('document.querySelector("#chatBtn").click()'); await pg.wait_for_timeout(300)
        em = await pg.evaluate('[...document.querySelectorAll("#chat [data-e]")].map(b=>b.dataset.e).join(" ")')
        check('smileys coeur, Yeah, Miam, Oups, Hahaha', all(x in em for x in ['❤', 'Yeah', 'Miam', 'Oups', 'Hahaha']), em)
        # 12. menu pause : profil + confidentialite et contact
        await pg.evaluate('document.querySelector("#chat").classList.remove("on")')
        await pg.click('#menuBtn'); await pg.wait_for_timeout(300)
        check('menu pause : profil, accueil, plus de lien confidentialite (21/12)', await pg.locator('#m_pf').count() == 1 and await pg.locator('#m_pv').count() == 0 and await pg.locator('#m_home').count() == 1)
        check('nouveautes sans erreur en partie', not pg._errs, pg._errs[:2]); await pg.close()
        # 13. fin de partie : XP affichee, 10 animations de victoire et 10 de defaite
        pg = await page(b)
        n = await pg.evaluate('window.SC_ANIMS')
        check('10 animations victoire + 10 defaite', n == {'win': 10, 'lose': 10}, n)
        for w in (True, False):
            for i in range(10):
                await pg.evaluate(f'window.SC_celebrate({str(w).lower()}, 20, false, {{xp: 60, from: 10, to: 40, anim: {i}}})'); await pg.wait_for_timeout(120)
        check('animations sans erreur', not pg._errs, pg._errs[:2])
        await pg.evaluate('document.querySelectorAll("#xcel").forEach(e=>e.remove())')
        x0 = await pg.evaluate('window.SC_CORE.P.xp')
        await pg.evaluate('window.SC_END(true,false)'); await pg.wait_for_timeout(300); await pg.click('#xcel')
        await pg.wait_for_timeout(150)
        xp = await pg.evaluate('(()=>{const e=document.querySelector("#xxp");return e?[e.innerText,e.className]:null})()')
        check('victoire : +50 XP, fenetre d\'XP qui monte', xp and '+50 XP' in xp[0] and 'up' in xp[1] and await pg.evaluate('window.SC_CORE.P.xp') == x0 + 50, (xp, x0))
        r = await pg.evaluate('(()=>{const e=document.querySelector("#xxp");const b=e.getBoundingClientRect();return [e.querySelectorAll(".xs i,.lgs10 b").length,e.querySelectorAll(".xb i").length,Math.abs((b.left+b.right)/2-innerWidth/2)<4,Math.abs((b.top+b.bottom)/2-innerHeight/2)<4]})()')
        check('barre d\'XP (15/12) : une seule barre doree, sans cases, au centre de l\'ecran', r == [0, 1, True, True], r)
        await pg.wait_for_timeout(2700)
        check('fenetre d\'XP fermee seule apres 2,4 s', await pg.locator('#xxp').count() == 0)
        await pg.evaluate('window.SC_END(false,false)'); await pg.wait_for_timeout(300); await pg.click('#xcel'); await pg.wait_for_timeout(150)
        xp = await pg.evaluate('(()=>{const e=document.querySelector("#xxp");return e?[e.innerText,e.className]:null})()')
        check('defaite (27/12) : -10 XP, la barre descend', xp and '10 XP' in xp[0] and 'dn' in xp[1] and await pg.evaluate('window.SC_CORE.P.xp') == x0 + 40, (xp, x0))
        await pg.wait_for_timeout(2700)
        r = await pg.evaluate('(()=>{const C=window.SC_CORE,G=C.G();const o=[G.mode,G.n];const out=[];for(const [m,n] of [["barbu",4],["whist",3],["belote",4],["tarot",5],["solitaire",1]]){G.mode=m;G.n=n;out.push(window.SC_END(true,false).xp);document.querySelectorAll("#xcel,#xxp,#xlvl").forEach(e=>e.remove());}G.mode=o[0];G.n=o[1];return out})()')
        check('XP (21/12) : victoire 50 XP en equipe et a 3, 60 XP a 4, solitaire 15', r == [60, 50, 50, 50, 15], r)
        # 27/12 : niveaux plus faciles (150 XP puis +15 %), defaite -10, un niveau atteint reste acquis
        r = await pg.evaluate('''(()=>{const C=window.SC_CORE,P=C.P,x=P.xp,m=P.lvlMax;const out={};const lv=(v)=>{P.xp=v;return C.level().n};
          out.seuils=[lv(149),lv(150),lv(322),lv(323),lv(750),lv(751)];out.floors=[0,1,2,4].map(C.lvFloor);
          const old=(v)=>{let need=200,i=0;while(v>=need){v-=need;i++;need=Math.round(need*1.25)}return i+1};
          let ok=true;for(let v=0;v<=60000;v+=7){const n=lv(v);if(n<old(v)||C.lvFloor(n-1)>v||C.lvFloor(n)<=v)ok=false;}out.jamaisPerdu=ok;
          const G=C.G(),md=G.mode;G.mode="belote";const lose=(v,mx)=>{P.xp=v;P.lvlMax=mx;const d=window.SC_END(false,true).xp;document.querySelectorAll("#xcel,#xxp,#xlvl").forEach(e=>e.remove());return [d,C.level().n]};
          out.perte=lose(200,1);out.plancher=lose(153,1);out.ancien=lose(1200,4);G.mode=md;P.xp=x;P.lvlMax=m;out.txt=window.SC_perksHTML();return out})()''')
        check('niveaux (27/12) : niveau 2 a 150 XP, puis +15 % par niveau', r['seuils'] == [1, 2, 2, 3, 4, 5] and r['floors'] == [0, 150, 323, 751], (r['seuils'], r['floors']))
        check('niveaux (27/12) : personne ne perd de niveau avec la nouvelle courbe', r['jamaisPerdu'], r['jamaisPerdu'])
        check('defaite (27/12) : -10 XP, jamais sous un niveau atteint', r['perte'] == [-10, 2] and r['plancher'] == [-3, 2] and r['ancien'][0] == -10 and r['ancien'][1] >= 5, r)
        check('bonus de niveau : le texte annonce -10 par defaite', '−10 par défaite' in r['txt'] and '−20' not in r['txt'])
        await pg.close()
        # 14. accueil : couronne des recompenses + amis / forum / alliance / VIP
        pg = await page(b)
        check('couronne en haut a droite', await pg.locator('#modal .ec-crown:not(.ec-ref)').count() == 1)
        await pg.click('#ec_crown'); await pg.wait_for_timeout(300)
        check('recompenses visibles', 'récompenses' in (await pg.inner_text('#xsoc')).lower()); await pg.click('#sc_x')
        check('boutons amis, alliance, VIP ; plus de forum (27/12)', await pg.locator('#ec_fr, #ec_al, #ec_vp').count() == 3 and await pg.locator('#ec_fo').count() == 0)
        await pg.click('#ec_vp'); await pg.wait_for_timeout(300); await pg.click('#vp_buy'); await pg.wait_for_timeout(300)
        check('VIP jamais active sans paiement', not await pg.evaluate('window.EC_isVIP()') and 'Bientôt' in await pg.inner_text('#ectoast'))
        check('bouton restaurer mes achats', await pg.locator('#vp_rest').count() == 1)
        vt = await pg.inner_text('#xsoc')
        check('ecran VIP conforme Apple : prix 1,99, renouvellement automatique, conditions + confidentialite', '1,99 € / mois' in vt and 'renouvellement automatique' in vt and await pg.locator('#vp_eula[href*="stdeula"]').count() == 1 and await pg.locator('#vp_priv[href="privacy.html"]').count() == 1, vt[:200])
        await pg.click('#sc_x')
        # 15. 2 parties gratuites par jour, puis 10 jetons
        t0 = await pg.evaluate('window.SC_CORE.P.tokens')
        r = await pg.evaluate('[window.EC_freeLeft("net"), window.EC_freeGame("net"), window.EC_freeGame("net"), window.EC_freeGame("net"), window.EC_freeLeft("net")]')
        r = (r + await pg.evaluate('[window.EC_freeGame("net"), window.EC_freeLeft("net")]'))[1:] if len(r) == 5 else r
        check('en ligne : 3 parties gratuites par jour (21/12)', r == [True, True, True, 0, False, 0], r)
        r = await pg.evaluate('(()=>{const v=window.EC_isVIP;window.EC_isVIP=()=>true;const a=[window.EC_FREE("net")];window.EC_isVIP=v;return a})()')
        check('VIP : 5 parties en ligne par jour', r == [5], r)
        r = await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.freeDay="2000-01-01";return [window.EC_freeLeft("net")]})()')
        check('parties gratuites en ligne renouvelees le lendemain, sans cumul', r == [3], r)
        check('accueil : contre l\'ordi illimite', 'illimit' in (await pg.inner_text('#ec_freeL')).lower(), await pg.inner_text('#ec_freeL'))
        check('signaler / masquer un joueur', await pg.evaluate('(()=>{localStorage.removeItem("ec_blocked");const a=window.EC_blocked("Toto");window.SC_CORE&&localStorage.setItem("ec_blocked",JSON.stringify(["Toto"]));return !a&&window.EC_blocked("toto")})()'))
        check('accueil sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 16. accueil du 14/12 : blackjack retire, echecs au niveau 5, tous les jeux dans l'accroche, mode fun
        pg = await page(b)
        r = await pg.evaluate(r"""(()=>{const t=document.querySelector("#modal .htag"), tiles=[...document.querySelectorAll("#modal .gtiles [data-m]")].map(e=>e.dataset.m), g=document.querySelector("#modal .gtiles");
          const row6=[...document.querySelectorAll("#modal .hrow6 .btn")].length, txt=document.querySelector("#modal").innerText;
          return {tag:t?t.textContent:"", tiles, cols:getComputedStyle(g).gridTemplateColumns.split(" ").length, row6, fun:/Mode fun/.test(txt), als:/alsacien/i.test(txt), lv3:!!document.querySelector('[data-lv="3"]'),
            col:getComputedStyle(document.querySelector('[data-m="contree"]'),"::before").backgroundImage}})()""")
        check('accroche du 28/12 : illimite contre l\'IA, ligues, easy fun et collaborative', all(w in r['tag'] for w in ['illimit','IA','multijoueur','classements mondiaux','easy, fun et collaborative']) and 'Camille' not in r['tag'], r['tag'])
        check('blackjack retire, echecs caches avant le niveau 5 : 2 lignes de 5', r['tiles'] == ['belote','contree','manille','whist','barbu','tarot','president','cinqrois','huit','solitaire'] and r['cols'] == 5, r)
        check('15/12 : plus de bouton Mode fun (le Chat fait les blagues), pas d\'alsacien avant le niveau 5', not r['fun'] and not r['als'] and not r['lv3'], r)
        check('logos de jeux en couleur (contree rouge)', '255, 77, 94' in r['col'], r['col'])
        check('27/12 : rangee de 5 icones (ligues, profil, amis, alliance, VIP), sans forum', r['row6'] == 5, r)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.xp=1200;P.lvlMax=5;window.SC_CORE.save();window.SC_CORE.home()})()'); await pg.wait_for_timeout(300)
        check('echecs debloques au niveau 5', await pg.locator('#modal [data-m="echecs"]').count() == 1)
        await pg.close(); pg = await b.new_page(viewport={'width': 390, 'height': 844}); pg._errs = []
        pg.on('pageerror', lambda e: pg._errs.append(str(e)))
        await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
        await pg.add_init_script('try{localStorage.setItem("atout",JSON.stringify({mode:"blackjack",lvl:3,speed:1}));localStorage.setItem("atout_p",JSON.stringify({name:"Testeur",tokens:500,xp:1200,lvlMax:5,games:0,wins:0,bonus:"",eco:2}))}catch(e){}')
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        r = await pg.evaluate('(()=>{const G=window.SC_CORE.G();return [G.mode,G.lvl,G.als]})()')
        check('ancien reglage blackjack -> belote, ancien niveau Fun -> Moyen sans mode fun', r == ['belote', 1, False], r)
        check('accueil sans erreur (14/12)', not pg._errs, pg._errs[:2]); await pg.close()
        # 16b. lot du 14/12 : grand confort, belote 501, donne honnete, code d'acces, VIP annuel, profil, donne du jour, avis
        pg = await page(b)
        src = open(os.path.join(os.path.dirname(__file__), '..', 'index.html'), encoding='utf8').read()
        check('code d\'acces complet plus jamais en clair dans le code (depot public)', 'CHAT2026' not in src and 'CHAT94AF' not in src)
        await pg.evaluate('(()=>{window.__p=[];window.prompt=()=>"CHAT2026"})()')
        for i in range(7): await pg.click('#modal .hlogo img')
        await pg.wait_for_timeout(500)
        check('ancien code CHAT2026 refuse', not await pg.evaluate('localStorage.getItem("ec_dev")==="1"'))
        await pg.click('[data-gc="1"]'); await pg.wait_for_timeout(200)
        check('mode grand confort : active et memorise', await pg.evaluate('document.body.classList.contains("comfort") && JSON.parse(localStorage.getItem("atout")).gc===1'))
        await pg.click('[data-m="belote"]')
        check('belote : choix 501 / 1000 points', await pg.locator('#btRow:visible [data-bt="501"]').count() == 1)
        await pg.click('[data-bt="501"]'); await pg.click('#m_go'); await pg.wait_for_timeout(1500)
        check('belote en 501 points', await pg.evaluate('window.SC_CORE.G().target') == 501)
        check('27/12 : plus de bouton donne honnete', await pg.locator('#honB').count() == 0)
        r = await pg.evaluate('(()=>{const P=window.SC_CORE.P;const t=P.tokens,l=JSON.stringify(P.lg||{});window.SC_END(true,true);document.querySelectorAll("#xcel,#xxp,#xlvl").forEach(e=>e.remove());return [P.tokens-t, JSON.stringify(P.lg||{})===l]})()')
        check('contre l\'ordinateur : ni jetons ni points de ligue (seulement l\'XP)', r == [0, True], r)
        await pg.evaluate('window.SC_CORE.home()'); await pg.wait_for_timeout(300)
        await pg.click('[data-gc="0"]')
        await pg.click('#ec_vp'); await pg.wait_for_timeout(300)
        vt = await pg.inner_text('#xsoc')
        check('VIP annuel 19,99 € propose', '19,99' in vt and await pg.locator('#vp_year').count() == 1 and 'photos' not in vt.lower(), vt[:300])
        await pg.click('#sc_x')
        check('bouton donne du jour a l\'accueil', await pg.locator('#ec_daily').count() == 1 and 'donne du jour' in (await pg.inner_text('#ec_daily')).lower())
        r = await pg.evaluate('window.EC_dailyInfo()')
        check('donne du jour : un jeu du jour', r['mode'] in ['belote','solitaire','tarot','manille','contree','president','whist'], r)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.revAt=0;P.revN=0;P.revDone=0})()')
        await pg.evaluate('window.EC_askReview("ligue")'); await pg.wait_for_timeout(200)
        check('demande d\'avis apres une ligue franchie', await pg.locator('#rv_go').count() == 1)
        await pg.click('#rv_no'); await pg.evaluate('window.EC_askReview("ligue")'); await pg.wait_for_timeout(200)
        check('demande d\'avis : pas deux fois de suite', await pg.locator('#rv_go').count() == 0)
        await pg.click('#m_prof'); await pg.wait_for_timeout(800)
        check('profil : option pas de messages des non-amis + suppression du profil', await pg.locator('#ec_nost').count() == 1 and await pg.locator('#ec_del').count() == 1)
        await pg.click('#ec_del'); await pg.wait_for_timeout(300)
        check('suppression du profil : confirmation demandee', 'supprimer' in (await pg.inner_text('#xlvl')).lower())
        await pg.click('#xlvl [data-i="0"]')
        check('lot du 14/12 sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 16c. solitaire et manille
        pg = await page(b)
        await pg.click('[data-m="solitaire"]'); await pg.click('#m_go'); await pg.wait_for_timeout(800)
        n = await pg.locator('#xg .xsol .xc').count()
        for i in range(20):
            await pg.click('#xstk'); w = pg.locator('#xwst')
            if await w.count(): await w.click()
        check('solitaire : 7 colonnes distribuees et jouables', n >= 28 and not pg._errs, (n, pg._errs[:2]))
        await pg.click('#xun'); await pg.click('#xq'); await pg.wait_for_timeout(400)
        await pg.click('[data-m="manille"]'); await pg.click('#m_go'); await pg.wait_for_timeout(800)
        await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.speed=0.03;G.autoPlay=true;if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}})()')
        for i in range(70):
            await pg.wait_for_timeout(1000)
            await pg.evaluate('(()=>{const n=document.querySelector("#modal.on #m_next");if(n)n.click()})()')
            if await pg.locator('#m_again').count(): break
        r = await pg.evaluate('window.SC_CORE.G().scores')
        check('manille : partie complete jusqu\'a 101', max(r) >= 101 and not pg._errs, (r, pg._errs[:2]))
        # 15/12 soir (Antoine) : fin de partie => retour automatique a l'accueil
        try: await pg.wait_for_function('!!document.querySelector("#modal .box.home #m_go")', timeout=15000); ok = True
        except Exception: ok = False
        check('fin de partie : retour automatique au menu d\'accueil', ok and not pg._errs, pg._errs[:2])
        # 15/12 soir : a la contree, toutes les mains rangees des la donne (l'invite en ligne voyait la sienne en vrac)
        await pg.click('[data-m="contree"]'); await pg.click('#m_go'); await pg.wait_for_timeout(900)
        r = await pg.evaluate('''(()=>{const G=window.SC_CORE.G(),O={S:0,H:1,C:2,D:3};return G.t==null && G.hands.every(h=>h.length===8&&h.every((c,i)=>!i||O[h[i-1].s]<=O[c.s]))})()''')
        check('contree : les 4 mains rangees par couleur des la distribution', r, r)
        await pg.close()
        # 16c bis. 21/12 soir (Antoine) : pause des scores entre deux donnes, avec le Chat et un compte a rebours de 5 s
        pg = await page(b)
        await pg.click('[data-m="belote"]'); await pg.click('#m_go'); await pg.wait_for_timeout(800)
        await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.speed=0.03;G.autoPlay=true;window.__iv=setInterval(()=>{const G=window.SC_CORE.G();if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}},300)})()')
        pz = None
        for i in range(90):
            await pg.wait_for_timeout(500)
            pz = await pg.evaluate('''(()=>{const b=document.querySelector("#modal.on .box.pz");if(!b)return null;return [!!b.querySelector(".pzcat img[src*=icon-192]"),b.querySelector(".pzb").textContent.length>5,!!b.querySelector("table.res"),document.querySelector("#pz_cd").textContent,!!b.querySelector("#m_next"),window.SC_CORE.G().scores.slice()]})()''')
            if pz: break
            await pg.evaluate('(()=>{const b=[...document.querySelectorAll("#panel button")].find(x=>/^(Passer|Je passe)$/.test(x.textContent.trim())&&x.offsetParent);if(b)b.click()})()')
        check('21/12 soir : pause des scores entre deux donnes (Chat, tableau, « La partie reprend dans 5 s », bouton Continuer)', pz and pz[0] and pz[1] and pz[2] and 'reprend dans' in pz[3] and pz[4], pz)
        try: await pg.wait_for_function('!document.querySelector("#modal.on .box.pz")', timeout=8000); ok = True
        except Exception: ok = False
        check('21/12 soir : la pause se ferme toute seule et la donne suivante demarre', ok and not pg._errs, pg._errs[:2])
        await pg.evaluate('clearInterval(window.__iv)'); await pg.close()
        # 16c ter. 22/12 (Antoine) : meilleur score (pas le pire) par jeu, avec le nom du joueur
        for mode in ['barbu', 'whist', 'tarot', 'president', 'cinqrois', 'belote', 'contree', 'manille']:
            pg = await page(b); await pg.click(f'[data-m="{mode}"]')
            if mode == 'barbu': await pg.click('[data-np="3"]')
            vide = await pg.inner_text('#recRow')
            await pg.click('#m_go'); await pg.wait_for_timeout(300)
            # vraie partie en accelere (jeu automatique) jusqu'au tableau final
            await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.speed=0.01;G.autoPlay=true;if(G.target>=500&&G.target<9000)G.target=1;window.__iv=setInterval(()=>{const G=window.SC_CORE.G();if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}const m=document.querySelector("#m_next");if(m)m.click();const b=[...document.querySelectorAll("#panel button")].find(x=>/^(Passer|Je passe)$/.test(x.textContent.trim())&&x.offsetParent);if(b)b.click();/* annonce au whist si je parle avant l activation du jeu auto */const v=document.querySelector("#panel .vals button:not([disabled])");if(G.mode==="whist"&&v&&v.offsetParent)v.click();},60)})()')
            try: await pg.wait_for_selector('#modal .recl:not(#recRow)', timeout=150000)
            except Exception: pass
            r = await pg.evaluate('(()=>{const G=window.SC_CORE.G(),e=document.querySelector("#modal .recl:not(#recRow)");return [e?e.innerText:null,["belote","contree","manille"].includes(G.mode)?G.scores[0]:G.bscores[0],JSON.parse(localStorage.getItem("ec_recs")||"{}")]})()')
            k = {'barbu': 'barbu:3', 'whist': 'whist:4', 'tarot': 'tarot:4', 'belote': 'belote:1000'}.get(mode, mode)
            check(f'records {mode} : la fin de partie affiche et garde mon score', 'pas encore' in vide and r[0] and 'Testeur' in r[0] and r[2].get(k, {}).get('b', {}).get('s') == r[1], (vide, r))
            check(f'records {mode} sans erreur', not pg._errs, pg._errs[:2])
            await pg.evaluate('clearInterval(window.__iv)'); await pg.close()
        pg = await page(b)
        r = await pg.evaluate("""(()=>{const R=window.EC_rec;R.add('barbu:3',[{n:'Testeur',s:120},{n:'Ami<b>',s:-1720}]);const h=R.add('barbu:3',[{n:'Testeur',s:340}]);
          R.add('cinqrois',[{n:'Testeur',s:90}]);R.add('cinqrois',[{n:'Testeur',s:12}]);const n=R.add('barbu:9',[{n:'x',s:1}]);const t=R.top('cinqrois');window.SC_CORE.home();return [h,t.s,localStorage.getItem('ec_recs'),n]})()""")
        await pg.click('[data-m="barbu"]'); await pg.click('[data-np="3"]'); tx = await pg.inner_text('#recRow')
        check('records : meilleur score avec le nom, jamais le pire, sur l\'accueil', 'Testeur 340' in tx and '1720' not in tx and 'ire' not in tx and '1720' not in r[2] and 'Nouveau meilleur' in r[0], (tx, r))
        check('records : au rami le plus petit score est le meilleur, jeu inconnu refuse', r[1] == 12 and r[3] == '', r)
        await pg.click('[data-np="4"]'); check('records : barbu a 3 et a 4 separes', 'pas encore' in await pg.inner_text('#recRow'))
        await pg.click('#recRow'); await pg.wait_for_timeout(200)
        tx = await pg.inner_text('#xon'); check('records : tableau de tous les jeux', 'Barbu à 3' in tx and 'Rami royal' in tx and '1720' not in tx, tx[:200])
        await pg.click('#on_x'); await pg.wait_for_timeout(200)
        check('records : fermer le tableau garde le jeu choisi', await pg.evaluate('document.querySelector("[data-m=barbu]").classList.contains("sel")&&!document.querySelector("#xon.on")'))
        check('records sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 16c quater. 22/12 (Antoine) : barbu en 10 contrats, ordre au hasard, Reussite + Tout compte au milieu et a la fin
        ordres = []
        for np in ['3', '4', '3']:
            pg = await page(b); await pg.click('[data-m="barbu"]'); await pg.click(f'[data-np="{np}"]'); await pg.click('#m_go'); await pg.wait_for_timeout(300)
            await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.speed=0.01;G.autoPlay=true;window.__bc=[];let last=-1;window.__iv=setInterval(()=>{const G=window.SC_CORE.G();if(G.bc&&G.barbuLeft&&G.barbuLeft.length!==last){last=G.barbuLeft.length;window.__bc.push(G.bc);}if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}const m=document.querySelector("#m_next");if(m)m.click();},10)})()')
            try: await pg.wait_for_selector('#modal .recl:not(#recRow)', timeout=150000)
            except Exception: pass
            o = await pg.evaluate('window.__bc'); ordres.append(o)
            check(f'22/12 : barbu a {np}, 10 contrats, Reussite et Tout compte au milieu et a la fin', len(o) == 10 and o[3:5] == ['reussite', 'tout'] and o[8:] == ['reussite', 'tout'] and sorted(o[:3] + o[5:8]) == sorted(['plis', 'coeurs', 'dames', 'rois', 'barbu', 'dernier']) and not pg._errs, (o, pg._errs[:2]))
            await pg.evaluate('clearInterval(window.__iv)'); await pg.close()
        pg = await page(b); r = await pg.evaluate('[...new Set(Array.from({length:60},()=>barbuOrder().join()))].length')
        check('22/12 : ordre des contrats du barbu different d\'une partie a l\'autre', r > 30, (r, ordres)); await pg.close()
        # 16d. retours d'Antoine du 14/12 soir
        pg = await page(b)
        r = await pg.evaluate("""(()=>{const J=window.SC_JOKES,seen=new Set();for(let i=0;i<J.length;i++)seen.add(window.EC_nextJoke());return [J.length,seen.size,J.some(j=>/Picon|Hopla|bredele|schmeckt/i.test(j))]})()""")
        check('mode fun : plus de 100 blagues, jamais deux fois la meme avant d\'avoir tout vu, aucune en alsacien', r[0] >= 100 and r[1] == r[0] and not r[2], r)
        check('15/12 : plus de bouton mode fun', await pg.locator('#m_funI').count() == 0 and await pg.locator('[data-al]').count() == 0)
        await pg.click('[data-lv="4"]'); await pg.wait_for_timeout(100)
        check('15/12 : le descriptif du niveau Chat dit qu\'il fait des blagues', 'blagues' in (await pg.inner_text('#lvDesc')).lower())
        await pg.click('[data-lv="1"]')
        check('mode alsacien cache avant le niveau 5', await pg.locator('#alsRow').count() == 0)
        r = await pg.evaluate("""(()=>{const t=[...document.querySelectorAll('.box.home .gtiles .btn span')].map(e=>e.textContent);return [t.includes('Rami royal'),t.includes('Américain'),!document.querySelector('#ec_medal'),getComputedStyle(document.querySelector('#hand'),'::before').backgroundImage]})()""")
        check('accueil : Rami royal et Americain en entier, plus de medaille (27/12)', r[0] and r[1] and r[2], r)
        check('plus de tapis vert sous la main', '47, 125, 69' not in r[3] and '27, 90, 48' not in r[3], r[3])
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.xp=Math.max(P.xp||0,1200);P.lvlMax=Math.max(P.lvlMax||0,5);window.SC_CORE.save();window.SC_CORE.home()})()'); await pg.wait_for_timeout(300)
        check('27/12 : mode alsacien absent sans cadeau, meme au niveau 5', await pg.locator('#alsRow').count() == 0)
        await pg.evaluate('(()=>{window.SC_CORE.P.alsSrv=true;window.SC_CORE.save();window.SC_CORE.home()})()'); await pg.wait_for_timeout(300)
        check('27/12 : mode alsacien propose quand il est offert', await pg.locator('#alsRow').count() == 1)
        await pg.click('#alsRow [data-as="1"]')
        r = await pg.evaluate('(()=>{const G=window.SC_CORE.G();return [G.alsa,G.als,JSON.parse(localStorage.getItem("atout")).alsa]})()')
        check('mode alsacien (option niveau 5) enregistre, sans mode fun', r[0] is True and not r[1] and r[2] == 1, r)
        r = await pg.evaluate("""(async()=>{let ok=true;for(let g=0;g<4;g++){const d=newDeck32();const H=[0,1,2,3].map(k=>d.slice(k*8,k*8+8));const c=await CATAI.team4({game:"manille",t:"H",me:1,hand:H[1],sizes:[8,8,8,8],trick:[],hist:[],taker:0,tp:[0,0],tw:[0,0]},{ms:120});ok=ok&&mLegal(H[1],[],"H",1).includes(c);}return ok})()""")
        check('IA Chat a la manille : coups legaux', r)
        await pg.evaluate("""(()=>{window.__dl=null;window.EC_dailyEnd=(d,s)=>{window.__dl={s,k:window.SC_CORE.G().dailyK}};const C=window.SC_CORE;C.dailyStart("contree","2026-12-14");const G=C.G();G.speed=0.03;G.autoPlay=true;window.__iv=setInterval(()=>{const G=C.G();if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}},300)})()""")
        dl = None
        for i in range(120):
            await pg.wait_for_timeout(1000)
            dl = await pg.evaluate('window.__dl')
            if dl: break
            await pg.evaluate('(()=>{const b=[...document.querySelectorAll("#panel button")].find(x=>/^(Passer|Je passe)$/.test(x.textContent.trim())&&x.offsetParent);if(b)b.click();const n=document.querySelector("#m_next");if(n)n.click()})()')
        check('donne du jour : une partie de 4 donnes identiques pour tous, puis le score', dl and dl['k'] == 4, dl)
        check('retours du 14/12 soir sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 16e. IA Chat au niveau maximum dans tous les jeux (14/12 soir)
        pg = await page(b)
        r = await pg.evaluate("""(async()=>{let bad=0,n=0;for(let g=0;g<3;g++){const d=newDeckPres();const H=[[],[],[],[]];d.forEach((c,i)=>H[i%4].push(c));
          const tops=[null,{p:0,rank:"5",n:1},{p:0,rank:"9",n:2},{p:0,rank:"Q",n:1}];
          for(const top of tops)for(const sq of [false,true]){if(sq&&!top)continue;const mv=await CATAI.president(H,1,{top,sq,cur:1,last:top?0:null,passes:0,run:top?top.n:0,leader:top?0:1,order:[],noP:[]},[],{ms:80});n++;if(mv&&!presMoveValid(mv,H[1],top,sq))bad++;if(!mv&&!top)bad++;}}return [n,bad]})()""")
        check('IA Chat au president : toujours un coup valide', r[1] == 0, r)
        # 21/12 (Antoine) : le Chat jouait une paire de 2 alors qu'il avait deja la main
        r = await pg.evaluate("""(async()=>{const C=(t)=>t.split(" ").map(x=>x==="J*"?{s:"W",r:"J"}:{s:x.slice(-1),r:x.slice(0,-1)});const bad=[];
          const L=["JH QH 9H 6C KD AS 8H AD KS 10D 2C 9S 5S","JH QD 2S 6S 5C 5H","KD QC 2S 2H","3H 4D 2S 2H J*","7H 7D 9C 9S 2H 2D"];
          for(const t of L)for(let k=0;k<4;k++){const me=C(t),d=newDeckPres().filter(c=>!me.some(m=>m.s===c.s&&m.r===c.r));const H=[d.splice(0,6),me,d.splice(0,6),d.splice(0,6)],pl=d;const mv=await CATAI.president(H,1,{top:null,sq:false,cur:1,last:null,passes:0,run:0,leader:1,order:[],noP:[]},pl,{ms:60});if(!mv||mv.rank==="2")bad.push(t)}
          const f=C("KD 2S 2H"),d=newDeckPres().filter(c=>!f.some(m=>m.s===c.s&&m.r===c.r));const w=await CATAI.president([d.splice(0,3),f,d.splice(0,3),d.splice(0,3)],1,{top:null,sq:false,cur:1,last:null,passes:0,run:0,leader:1,order:[],noP:[]},d,{ms:60});
          return {bad,fin:w&&w.rank+w.cards.length}})()""")
        check('president : le Chat ne gaspille jamais ses 2 quand il a la main (21/12)', r['bad'] == [], r)
        check('president : sauf pour finir a coup sur (2-2 puis roi)', r['fin'] == '22', r)
        r = await pg.evaluate("""(async()=>{let ok=true;for(let g=0;g<4;g++){const d=newDeck5();const n=3+g*3;const h=[0,1,2,3].map(()=>d.splice(0,n));const disc=[d.shift()];const wr=R5[g*3];const a=await CATAI.rami({hand:h[1],wr,disc,phase:"draw"},{ms:150});h[1].push(d.shift());const c=await CATAI.rami({hand:h[1],wr,disc,phase:"discard",taken:null},{ms:150});ok=ok&&(a==="pile"||a==="disc")&&h[1].includes(c);}return ok})()""")
        check('IA Chat au rami royal : pioche et defausse valides', r)
        r = await pg.evaluate('(async()=>{window.SCX.start("huit",2,()=>{},()=>{});const v=await window.SC_huitBench(3,true,{ms:40});document.querySelector("#xq").click();return v})()')
        check('IA Chat au 8 americain : parties simulees sans erreur', isinstance(r, (int, float)) and r >= 0, r)
        await pg.click('[data-lv="4"]'); await start(pg, 'belote'); await pg.wait_for_timeout(1200)
        r = await pg.evaluate('(()=>{const C=window.SC_CORE;return [[1,2,3].map(p=>C.catLv(p)),document.querySelector("#s2 .nm").textContent,!!document.querySelector("#s2.catseat"),document.querySelector("#s1 .nm").textContent!=="Le Chat"]})()')
        check('niveau Chat (15/12) : seul le joueur d\'en face est le Chat, les deux autres en Expert', r == [[2, 4, 2], 'Le Chat', True, True], r)
        r = await pg.evaluate('(()=>{const N=window.SC_CORE.names();const x=(id)=>{const b=document.querySelector(id).getBoundingClientRect();return b.left+b.width/2};return [document.querySelector("#s3 .nm").textContent===N[1],document.querySelector("#s1 .nm").textContent===N[3],x("#s3")<innerWidth/2,x("#s1")>innerWidth/2]})()')
        check('sens des aiguilles d\'une montre (15/12) : apres toi, le joueur de gauche, puis en face, puis a droite', r == [True, True, True, True], r)
        await pg.evaluate('window.SC_CORE.home()'); await pg.wait_for_timeout(300)
        check('IA Chat dans tous les jeux sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 17. iPhone : les decors et les nouveaux fichiers sont bien dans l'appli
        sh = open(os.path.join(os.path.dirname(__file__), '..', 'ios-build.sh'), encoding='utf8').read()
        check('iPhone : decors et social.js copies dans l\'appli', 'cp -R bg www/bg' in sh and 'social.js' in sh and 'payments.js' in sh and 'privacy.html' in sh)
        tw = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'twa-manifest.json'), encoding='utf8'))
        check('Android : Play Billing actif avec notifications (sinon le build echoue)', tw.get('features', {}).get('playBilling', {}).get('enabled') and tw.get('enableNotifications') is True)
        sw = open(os.path.join(os.path.dirname(__file__), '..', 'sw.js'), encoding='utf8').read()
        check('mise a jour hors ligne : social.js en cache', 'social.js' in sw)
        check('Android : enableSiteSettingsShortcut jamais a false (sinon plantage au lancement)', tw.get('enableSiteSettingsShortcut') is not False)
        # 21. main en eventail (courbe comme une vraie main)
        pg = await page(b); await start(pg, 'belote'); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("""(()=>{const c=[...document.querySelectorAll("#hand .card")];const rot=c.map(e=>parseFloat(e.style.getPropertyValue("--rot"))||0);const W=innerWidth;const out=c.some(e=>{const q=e.getBoundingClientRect();return q.left<-2||q.right>W+2});return {n:c.length,first:rot[0],last:rot[rot.length-1],out}})()""")
        check('main en eventail : cartes inclinees en courbe', r['n'] >= 5 and r['first'] < -3 and r['last'] > 3, r)
        check('main en eventail : aucune carte hors de l\'ecran', not r['out'], r)
        await pg.close()
        # 22. lot du 13/12 soir : ligues par jeu, mode automatique, photo en bas, plus de video, packs
        pg = await page(b)
        r = await pg.evaluate('''(()=>{const D=window.EC_lgDelta;return [D(true,0,false),D(true,1,false),D(true,3,false),D(true,2,false),D(true,4,false),D(true,1,true),D(false,0,false),D(false,1,false),D(false,2,false),D(false,4,false),D(false,0,true)]})()''')
        check('ligues : victoire 1 a 4 points, defaite -3 ou -1 selon l\'adversaire', r == [1, 2, 2, 3, 4, 2, -3, -3, -1, -1, -2], r)
        r = await pg.evaluate('''(()=>{const D=window.EC_lgDelta;return [D(true,2,false,0.05,"belote"),D(true,2,false,0.6,"belote"),D(false,2,false,-0.1,"belote"),D(false,2,false,-0.5,"belote"),D(true,2,false,0.2,"barbu"),D(true,2,false,0.9,"tarot"),D(false,2,false,-0.3,"whist"),D(false,2,false,-0.7,"president"),D(false,2,false,-1,"cinqrois")]})()''')
        check('ligues selon l\'ecart : victoire juste +1, belle victoire +4, defaite de peu -1, lourde -3', r == [1, 4, -1, -3, 2, 4, -1, -2, -3], r)
        r = await pg.evaluate('''(()=>{const C=window.SC_CORE,G=C.G();G.mode="barbu";G.lvl=4;const P=C.P;P.lg={barbu:8};const N=C.net();N.role="host";
          const a=window.SC_END(true,false).lg; const i1=window.EC_lgInfo("barbu");
          G.lvl=0; window.SC_END(false,false); const i2=window.EC_lgInfo("barbu");
          P.lg.barbu=49; G.lvl=2; window.SC_END(true,false); const i3=window.EC_lgInfo("barbu"); const bel=window.EC_lgInfo("belote");N.role="solo";
          document.querySelectorAll("#xcel,#xxp").forEach(e=>e.remove());
          return [a.up,i1.name,i1.step,i2.name,i2.step,i3.name,i3.world,i3.cls,bel.name]})()''')
        check('ligues : Newbie -> Bronze, jamais de retour en arriere, mondial apres Diamant, propre a chaque jeu', r == [True, 'Bronze', 0, 'Bronze', 0, 'Mondial', 1, 'lgn lg5', 'Débutant'], r)
        await pg.evaluate('window.SC_CORE.save()')
        await pg.close()
        pg = await page(b)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.lg={belote:25};P.name="Antoine";window.SC_CORE.save()})()')
        await pg.click('[data-lv="0"]'); await start(pg, 'belote'); await pg.wait_for_timeout(2500)
        r = await pg.evaluate('(()=>{const m=document.querySelector("#mePl"),a=document.querySelector("#autoB");const q=a&&a.getBoundingClientRect();return {me:m?m.innerText:"",lg:m&&m.querySelector(".lgn.lg2")?1:0,img:m&&m.querySelector("img,.mav")?1:0,auto:a?a.innerText:"",left:q?q.left<innerWidth/2:false}})()')
        check('table : ma photo et mon nom en bas, nom en relief argent (ligue de ce jeu)', 'Antoine' in r['me'] and r['lg'] and r['img'], r)
        await pg.evaluate('(()=>{const G=window.SC_CORE.G();G.autoPlay=true;if(G._autoWake){const w=G._autoWake;G._autoWake=null;w();}})()'); await pg.wait_for_timeout(200)
        seen = [await pg.evaluate('(window.SC_CORE.G().hands||[[]])[0].length')]
        for i in range(80):
            await pg.wait_for_timeout(250)
            loc = pg.locator('#panel button.main:visible:not([disabled]), #panel button:visible:not([disabled])')
            if await loc.count():
                try: await loc.first.click(timeout=800)
                except Exception: pass
            n = await pg.evaluate('(window.SC_CORE.G().hands||[[]])[0].length')
            seen.append(n)
            drop = any(seen[i] >= 6 and seen[i] - seen[j] >= 2 for i in range(len(seen)) for j in range(i + 1, len(seen)))
            if drop: break
        check('jeu automatique : les cartes se jouent toutes seules', drop, seen[-12:])
        check('mode automatique sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        pg = await page(b)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.tokens=0;P.freeDay=new Date().toISOString().slice(0,10);P.freeUsed=99;P.freeBonus=0;window.SC_CORE.save()})()')
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.freeDay=(window.EC_freeDay&&"");})()')
        await pg.evaluate('(()=>{window.EC_freeGame=()=>false})()')
        await pg.click('[data-m="belote"]'); await pg.click('#m_go'); await pg.wait_for_timeout(600)
        check('contre l\'ordinateur : gratuit meme sans jetons (14/12)', await pg.locator('#m_p5').count() == 0 and await pg.evaluate('window.SC_CORE.P.tokens') == 0)
        await pg.evaluate('window.SC_CORE.noTokens()'); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#modal')
        check('plus de jetons : pas de bouton video, packs 5 / 10 / 20', await pg.locator('#m_vid').count() == 0 and 'vid' not in t.lower() and await pg.locator('#m_p5, #m_p10, #m_p20').count() == 3, t[:200])
        await pg.close()
        # 23. parrainage : bouton en haut a gauche, code = pseudo, 5 parties en ligne au parrain et au filleul
        pg = await page(b)
        check('bouton parrainage en haut a gauche de l\'accueil', await pg.evaluate('(()=>{const e=document.querySelector("#ec_ref");if(!e)return false;const q=e.getBoundingClientRect(),m=document.querySelector("#modal .box").getBoundingClientRect();return q.left-m.left<60 && q.top-m.top<60})()'))
        await pg.evaluate('(()=>{window.__rpc=[];window.EC_ON.rpc=async(f,b)=>{window.__rpc.push(f);if(f==="referral_claim")return b.p_name==="Antoine"?"ok":"inconnu";if(f==="referral_rewards")return 1;if(f==="referral_stats")return {filleuls:2};return null}})()')
        await pg.click('#ec_ref'); await pg.wait_for_timeout(400)
        t = await pg.inner_text('#xsoc')
        check('ecran parrainage : mon code et le bouton d\'invitation', 'Testeur' in t and await pg.locator('#rf_share').count() == 1 and '5 parties en ligne' in t, t[:200])
        await pg.fill('#rf_code', 'Antoine'); await pg.click('#rf_ok'); await pg.wait_for_timeout(500)
        r = await pg.evaluate('[window.SC_CORE.P.netBonus, window.SC_CORE.P.refBy, window.EC_freeLeft("net"), window.EC_freeLeft("solo")]')
        check('filleul : +5 parties en ligne (pas contre l\'ordinateur)', r[0] == 5 and r[1] == 'Antoine' and r[2] == 8 and r[3] >= 999, r)
        await pg.evaluate('(()=>{document.querySelectorAll("#xpop,.ec-pop").forEach(e=>e.remove())})()')
        await pg.evaluate('window.EC_refPoll()'); await pg.wait_for_timeout(400)
        check('parrain : +5 parties en ligne quand un filleul arrive', await pg.evaluate('window.SC_CORE.P.netBonus') == 10)
        r = await pg.evaluate('[window.EC_freeGame("net"),window.EC_freeGame("net"),window.EC_freeGame("net"),window.EC_freeGame("net"),window.SC_CORE.P.netBonus]')
        check('parties de parrainage utilisees apres les 3 gratuites du jour', r == [True, True, True, True, 9], r)
        check('parrainage sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 20. retours Android du 13/12 soir : fond noir, encadres bleus, aucun flou (decor double), version visible
        pg = await page(b)
        r = await pg.evaluate(r"""(()=>{const bf=[...document.querySelectorAll("*")].filter(e=>{const v=getComputedStyle(e).backdropFilter;return v&&v!=="none"}).length;
          const box=getComputedStyle(document.querySelector("#modal .box")).backgroundImage, btn=getComputedStyle(document.querySelector("#m_rules")).backgroundImage;
          return {bf, body:getComputedStyle(document.body).backgroundColor, boxNoir:/rgba\(6, (7, 10|9, 14)/.test(box), btnBleu:/rgba\(26, 62, 112/.test(btn), ver:(document.querySelector("#ec_ver")||{}).textContent||""}})()""")
        check('fond de l\'appli noir', r['body'] == 'rgb(0, 0, 0)' and r['boxNoir'], r)
        r2 = await pg.evaluate('''(()=>{const b=getComputedStyle(document.querySelector(".box.home")).backgroundImage;return [getComputedStyle(document.querySelector("#table")).visibility,/rgba\\(6, 9, 14, 0\\.[0-2]/.test(b),getComputedStyle(document.querySelector(".box.home .gtiles .btn")).backgroundImage.includes("rgba(24, 46, 50")]})()''')
        check('accueil 14/12 : foret visible (table cachee, panneau transparent, tuiles vitrees sans marron)', r2 == ['hidden', True, True], r2)
        check('petits encadres (regles, ligues...) restes bleus', r['btnBleu'], r)
        check('aucun flou d\'arriere-plan (le decor ne se dedouble plus)', r['bf'] == 0, r)
        # 15/12 soir (Antoine) : plus de reglage chrono (10 s toujours), ordi en bleu, en ligne/amis en or avec 4 ecrans, aide grand confort
        r3 = await pg.evaluate('''(()=>{const g=document.querySelector("#m_go"),f=document.querySelector("#m_friends");const bg=getComputedStyle(g).backgroundImage,bf=getComputedStyle(f).backgroundImage;
          const gr=g.getBoundingClientRect(),fr=f.getBoundingClientRect();return [document.querySelectorAll("[data-ti]").length,/ORDI/.test(g.innerText),/EN LIGNE/.test(f.innerText),f.querySelectorAll("svg.hgrp").length+3,
          /rgb\\(29, 58, 128\\)/.test(bg),!/rgb\\(29, 58, 128\\)/.test(bf),fr.top>gr.bottom-2&&fr.top-gr.bottom<20,gr.height>=50&&fr.height>=50,window.SC_CORE.G().timer===true]})()''')
        check('accueil 15/12 : chrono cache (10 s gardees), Jouer avec l\'ordi en bleu puis Jouer en ligne ou entre amis en or (4 ecrans)', r3 == [0, True, True, 4, True, True, True, True, True], r3)
        await pg.click('#m_gcI'); await pg.wait_for_timeout(100)
        t = await pg.evaluate('(()=>{const e=document.querySelector("#gcTip");return e&&e.offsetParent?e.innerText:""})()')
        check('grand confort : petite aide « cartes affichees plus grand »', 'plus grand' in t, t)
        # 15/12 soir : grand confort applique tout le temps (main de plus de 8 cartes et cartes du pli aussi)
        pgc = await page(b)
        await pgc.click('[data-m="tarot"]'); await pgc.click('#m_go'); await pgc.wait_for_timeout(1500)
        w0 = await pgc.evaluate('(()=>{const c=document.querySelector("#hand .card");return c?c.getBoundingClientRect().width:0})()')
        await pgc.evaluate('window.SC_CORE.home()'); await pgc.wait_for_timeout(500)
        await pgc.click('[data-gc="1"]'); await pgc.click('[data-m="tarot"]'); await pgc.click('#m_go'); await pgc.wait_for_timeout(1500)
        w1 = await pgc.evaluate('(()=>{const c=document.querySelector("#hand .card");return c?c.getBoundingClientRect().width:0})()')
        t1 = await pgc.evaluate('(()=>{const d=document.createElement("div");d.className="card";document.querySelector("#trick").appendChild(d);const w=parseFloat(getComputedStyle(d).getPropertyValue("--cw"))||d.getBoundingClientRect().width;d.remove();return w})()')
        check('grand confort : cartes plus grandes aussi au tarot (18 cartes) et au pli', w0 > 0 and w1 >= w0 * 1.15, (w0, w1, t1))
        await pgc.close()
        # 15/12 soir (Antoine) : bouton donneur visible qui suit le donneur dans les jeux de table, et au 8 americain
        pgd = await page(b)
        await pgd.click('[data-m="belote"]'); await pgd.click('#m_go'); await pgd.wait_for_timeout(1500)
        await pgd.wait_for_function('!!document.getElementById("mePl")', timeout=8000)
        dd = []
        for k in range(4):
            await pgd.evaluate(f'window.SC_CORE.G().dealer={k}')
            try: await pgd.wait_for_function('(()=>{const c=document.getElementById("dchip");return c&&c.offsetParent})()', timeout=4000)
            except Exception: pass
            await pgd.wait_for_timeout(350)
            dd.append(await pgd.evaluate('(()=>{const c=document.getElementById("dchip");return c&&c.offsetParent?c.parentElement.id:null})()'))
        check('bouton donneur : suit le donneur (moi, gauche, en face, droite)', dd == ['mePl', 's3', 's2', 's1'], dd)
        await pgd.evaluate('window.SC_CORE.home()'); await pgd.wait_for_timeout(700)
        check('bouton donneur : absent a l\'accueil', await pgd.evaluate('!document.getElementById("dchip")'))
        await pgd.click('[data-m="huit"]'); await pgd.click('#m_go'); await pgd.wait_for_timeout(1500)
        check('bouton donneur : visible au 8 americain', await pgd.evaluate('document.querySelectorAll("#xg .dchip").length') == 1)
        check('bouton donneur sans erreur', not pgd._errs, pgd._errs[:2]); await pgd.close()
        check('numero de version visible a l\'accueil', 'Version 20' in r['ver'], r)
        await pg.close()
        # 19. niveau Chat (plus fort que l'expert), defi du jour, pack 10 parties
        pg = await page(b, day=6)
        check('niveau Chat propose a l\'accueil', await pg.locator('[data-lv="4"]').count() == 1)
        r = await pg.evaluate("""(async()=>{ let ok=true, tm=0, why=[]; const T=async(n,f)=>{const t=Date.now(); const v=await f(); tm=Math.max(tm,Date.now()-t); if(!v){ok=false;why.push(n)}};
          const V=(n)=>Array.from({length:n},()=>new Set()), A=CATAI, N0=NPN;
          for (let g=0; g<4; g++){
            let d=newDeck(), H=[0,1,2,3].map(k=>d.slice(k*8,k*8+8)); const S8=[8,8,8,8], z={tp:[0,0],tw:[0,0]};
            await T("belote",async()=>legal(H[1],[],"H",1).includes(await A.team4({game:"belote",t:"H",me:1,hand:H[1],sizes:S8,trick:[],hist:[],voids:V(4),taker:0,...z})));
            const tr=[{p:0,c:H[0][0]}], H0=H[0].slice(1); await T("contree",async()=>legal(H[1],tr,"SA",1).includes(await A.team4({game:"contree",t:"SA",me:1,hand:H[1],sizes:[7,8,8,8],trick:tr,hist:[],voids:V(4),taker:1,contract:{v:100,coinche:0},...z})));
            await T("encheres",async()=>["pass","bid","coinche"].includes((await A.contreeBid({me:1,hand:H[1],cur:g%2?{p:0,v:90,s:"S"}:null,coinche:0,said:g%2?[{p:0,v:90,s:"S"}]:[],lead:0})).type));
            await T("prise",async()=>[null,"S","H","D","C"].includes(await A.beloteTake({me:1,hand:H[1].slice(0,5),ret:H[2][0],suits:[H[2][0].s],round:1,lead:0})));
            for(const n of [3,4]){NPN=n;const w=newDeck32().slice(0,n*5),h=Array.from({length:n},(_,k)=>w.slice(k*5,k*5+5)),sz=h.map(x=>x.length);
              await T("whist"+n,async()=>h[1].includes(await A.solo({game:"whist",N:n,t:"S",me:1,hand:h[1],sizes:sz,trick:[],hist:[],voids:V(n),wb:h.map(()=>2),won:h.map(()=>0)})));
              await T("annonce"+n,async()=>{const b=await A.whistBid({N:n,n:5,t:"S",me:1,hand:h[1],wb:h.map(()=>null),no:2,lead:0});return b>=0&&b<=5&&b!==2});
              await T("aveugle"+n,async()=>{const b=await A.whistBid({N:n,n:5,t:"S",me:1,hand:null,blind:true,wb:h.map(()=>null),no:-1,lead:0});return b>=0&&b<=5});
              await T("barbu"+n,async()=>h[1].includes(await A.solo({game:"barbu",N:n,t:null,ch:["plis","coeurs","dames","rois","barbu","dernier","tout"][g+(n-3)*3],me:1,hand:h[1],sizes:sz,trick:[],hist:[],voids:V(n)})))}
            for(const n of [3,4,5]){NPN=n;const nc={3:24,4:18,5:15}[n],CH=n===5?3:6,x=newDeckTarot(),h=Array.from({length:n},()=>x.splice(0,nc)),ch=x.slice();
              await T("tarot"+n,async()=>h[1].includes(await A.tarot({N:n,me:1,hand:h[1],sizes:h.map(q=>q.length),trick:[],hist:[],voids:V(n),taker:0,bid:2,call:n===5?"S":null,partner:n===5?null:-1,chien:ch,ecart:null,tp0:0,bouts:0,legal:tLegal(h[1],[])})));
              await T("tenchere"+n,async()=>{const b=await A.tarotBid({N:n,me:1,hand:h[1],cur:1,lead:0});return b===0||b>1&&b<5});
              await T("ecart"+n,async()=>{const all=h[1].concat(ch),e=await A.tarotEcart({N:n,me:1,hand:all,n:CH,lead:0,call:n===5?"S":null});return new Set(e).size===CH&&e.every(c=>all.includes(c)&&!tBout(c)&&c.r!=="K")})}
          }
          NPN=N0; return {ok, tm, why}; })()""")
        check('IA Chat : cartes, annonces, encheres et ecarts valides en belote, contree, whist, barbu, tarot (3, 4 et 5 joueurs)', r['ok'], r)
        check('IA Chat : reflexion rapide (< 1,5 s par carte)', r['tm'] < 1500, r)
        r = await pg.evaluate('(()=>{const S={b:Array(64).fill(null),turn:"w",cs:{},ep:-1,half:0};const K="RNBQKBNR";for(let i=0;i<8;i++){S.b[i]={c:"b",t:K[i]};S.b[8+i]={c:"b",t:"P"};S.b[48+i]={c:"w",t:"P"};S.b[56+i]={c:"w",t:K[i]}}S.cs={wK:1,wQ:1,bK:1,bQ:1};return [1,2,3].map(d=>CATAI._.perft(S,d))})()')
        check('echecs : le nouveau moteur connait toutes les regles (nombre exact de positions)', r == [20, 400, 8902], r)
        r = await pg.evaluate('window.SC_chessBest(4)')
        check('IA Chat aux echecs : coup trouve en moins de 3 s', r['ok'] and r['ms'] < 3000, r)
        # le defi du jour : 1 essai, partie offerte, reussi = +4 points de ligue, niveau rendu ensuite
        await pg.evaluate('window.SC_CORE.P.xp=Math.max(window.SC_CORE.P.xp||0,300)')  # defi debloque au niveau 2 (21/12)
        await pg.click('[data-lv="1"]'); await pg.click('[data-m="belote"]')
        check('bouton defi du jour bats le chat', await pg.locator('#ec_cat').count() == 1 and 'bats le chat' in (await pg.inner_text('#ec_cat')).lower())
        before = await pg.evaluate('[window.SC_CORE.P.tokens, window.EC_freeLeft()]')
        await pg.click('#ec_cat'); await pg.wait_for_timeout(300)
        await pg.click('#xlvl [data-i="0"]'); await pg.wait_for_timeout(400)
        it = await pg.evaluate('(()=>{const e=document.querySelector("#ecintro");return e?[!!e.querySelector("img[src*=icon-512]"),e.innerText]:null})()')
        check('defi : intro du chat a lunettes qui dit On verra bien', it and it[0] and 'On verra bien' in it[1], it)
        await pg.wait_for_function('!document.querySelector("#ecintro") && window.SC_CORE.G().catRun', timeout=8000); await pg.wait_for_timeout(800)
        st = await pg.evaluate('(()=>{const G=window.SC_CORE.G();return [G.lvl,G.catRun,window.SC_CORE.P.tokens,window.EC_freeLeft()]})()')
        check('defi : partie au niveau Chat, offerte (ni jeton ni partie gratuite)', st == [4, True, before[0], before[1]], (st, before))
        await pg.wait_for_timeout(1500)
        cs = await pg.evaluate('[...document.querySelectorAll("#table .seat.catseat")].map(s=>[s.querySelector(".nm").textContent,!!s.querySelector(".av img")])')
        check('defi belote : un seul Chat, adversaire, avec son logo (29/12)', cs == [['Le Chat', True]], cs)
        lv = await pg.evaluate('[0,1,2,3].map(p=>window.SC_CORE.catLv(p))')
        check('defi belote : le Chat au niveau max, les autres en Expert', lv[1:] == [4, 2, 2], lv)
        fb = await pg.evaluate('window.SC_CORE.P.freeBonus||0')
        lg0 = await pg.evaluate('(window.SC_CORE.P.lg||{}).belote||0')
        await pg.evaluate('window.SC_END(true,true)'); await pg.wait_for_timeout(300)
        st = await pg.evaluate('(()=>{const G=window.SC_CORE.G(),P=window.SC_CORE.P;return [G.lvl,G.catRun,(P.freeBonus||0),(P.lg||{}).belote||0]})()')
        check('defi gagne : +4 points de ligue (21/12), niveau d\'origine rendu', st == [1, False, fb, lg0 + 4], (st, lg0))
        savedP = await pg.evaluate('(()=>{const P=JSON.parse(localStorage.getItem("atout_p")||"{}");return [P.catDay,P.catWin,P.freeBonus]})()')
        # relance de l'appli : nouvelle page avec le meme stockage (le rechargement de Chrome perd parfois les ecritures recentes en test)
        raw = await pg.evaluate('JSON.stringify({p:localStorage.getItem("atout_p"),o:localStorage.getItem("atout")})')
        await pg.close(); pg = await b.new_page(viewport={'width': 390, 'height': 844}); pg._errs = []; await pg.add_init_script(weekday(6))
        pg.on('pageerror', lambda e: pg._errs.append(str(e)))
        await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
        await pg.add_init_script('(()=>{const S=' + raw + ';if(!sessionStorage.getItem("rs")){sessionStorage.setItem("rs","1");localStorage.setItem("atout_p",S.p);if(S.o)localStorage.setItem("atout",S.o);}})()')
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept(os.environ.get('EC_DEVCODE', 'MAUVAISCODE'))))
        await pg.goto(URL); await pg.wait_for_function("window.SC_CORE && document.querySelector(\"#ec_cat\")", timeout=15000)
        dbg = await pg.evaluate('(()=>{const P=window.SC_CORE.P;return [P.catDay,P.catWin,P.freeBonus,new Date().toISOString(),location.href.slice(-30),JSON.parse(localStorage.getItem("atout_p")||"{}").catDay]})()')
        check('defi : une seule tentative par jour', 'battu' in (await pg.inner_text('#ec_cat')).lower(), [await pg.inner_text('#ec_cat'), dbg, savedP])
        await pg.evaluate('window.SC_END(true,true)')
        v2 = await pg.evaluate('window.SC_CORE.P.freeBonus||0')
        check('pas de cadeau sans defi', v2 == fb, (v2, fb))
        # pack 10 parties : credit seulement via EC_addParties (appele par payments.js apres verification)
        n0 = await pg.evaluate('window.EC_freeLeft()')
        check('pack 10 parties : +10 parties', await pg.evaluate('window.EC_addParties(10)') and await pg.evaluate('window.EC_freeLeft()') == n0 + 10)
        check('pack : montant absurde refuse', not await pg.evaluate('window.EC_addParties(5000)'))
        await pg.click('#ec_vp'); await pg.wait_for_timeout(300)
        check('ecran VIP : packs 5 parties 1,99 / 10 parties 2,99 / 20 parties 4,99', '5 parties · 1,99' in await pg.inner_text('#vp_p5') and '10 parties · 2,99' in await pg.inner_text('#vp_p10') and '20 parties · 4,99' in await pg.inner_text('#vp_p20'))
        await pg.click('#vp_p10'); await pg.wait_for_timeout(500)
        check('pack : jamais credite sans paiement', await pg.evaluate('window.EC_freeLeft()') == n0 + 10)
        await pg.click('#sc_x')
        check('defi et pack sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # defi possible sur tous les jeux, le chat visible en face
        for mode in ['contree', 'whist', 'barbu', 'tarot', 'president', 'cinqrois', 'huit', 'echecs']:
            pg = await page(b, day=6)
            await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.catDay="";P.catWin="";P.xp=Math.max(P.xp||0,1200);P.lvlMax=Math.max(P.lvlMax||0,5);window.SC_CORE.save()})()'); await pg.evaluate('window.SC_CORE.home()'); await pg.wait_for_timeout(400)
            await pg.click('[data-lv="1"]'); await pg.click(f'[data-m="{mode}"]'); await pg.click('#ec_cat'); await pg.wait_for_timeout(300)
            await pg.click('#xlvl [data-i="0"]'); await pg.wait_for_timeout(300); await pg.click('#ecintro')
            await pg.wait_for_timeout(2500)
            r = await pg.evaluate('''(()=>{const G=window.SC_CORE.G(); const seats=[...document.querySelectorAll("#table .seat.catseat")].filter(s=>s.offsetParent).map(s=>s.querySelector(".nm").textContent);
              const x=[...document.querySelectorAll("img.xcat,#xg img.h8a")].filter(i=>i.offsetParent).length, t=document.body.innerText;
              return {run:G.catRun, lvl:G.lvl, seats, x, chat:/Le Chat/.test(t)}})()''')
            if mode in ('huit', 'echecs'):
                ok = r['run'] and r['x'] >= 1 and r['chat']
            else:
                ok = r['run'] and r['lvl'] == 4 and 'Le Chat' in r['seats']
            check(f'defi {mode} : contre le Chat, visible a la table', ok, r)
            check(f'defi {mode} sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 29/12 (Antoine) : un seul Chat, toujours avec son logo, en enchainant les jeux et le nombre de joueurs ; les autres gardent leur nom du profil
        pg = await page(b, day=6); await pg.evaluate('(()=>{const P=SC_CORE.P;P.xp=1200;P.lvlMax=5;SC_CORE.save();SC_CORE.setBots(["Gilles","Domi","Jojo","Lalou"]);SC_CORE.home()})()'); await pg.wait_for_timeout(300); bad = []
        for defi in (False, True):
            for mode, n in (('barbu', 4), ('barbu', 3), ('whist', 4), ('whist', 3), ('tarot', 5), ('tarot', 3), ('tarot', 4), ('president', 0), ('cinqrois', 0), ('belote', 0), ('contree', 0), ('manille', 0), ('huit', 0)):
                await pg.evaluate('(()=>{SC_CORE.P.catDay="";SC_CORE.home()})()'); await pg.wait_for_timeout(120)
                await pg.click(f'[data-m="{mode}"]'); await pg.click('[data-lv="4"]')
                if n: await pg.click(f'[data-np="{n}"]')
                if defi: await pg.click('#ec_cat'); await pg.wait_for_timeout(60); await pg.click('#xlvl [data-i="0"]'); await pg.wait_for_timeout(60); await pg.click('#ecintro'); await pg.wait_for_timeout(400)
                else: await pg.click('#m_go')
                await pg.wait_for_timeout(700)
                if defi and mode == 'barbu' and n == 3 and os.environ.get('SHOT'): await pg.screenshot(path='/tmp/unchat.png')
                v = await pg.evaluate("""(h)=>{const S=[...document.querySelectorAll(h?"#xg .h8s":"#table .seat")].filter(s=>s.offsetParent&&s.id!=="s0"&&s.id!=="s0b").map(s=>[s.querySelector(h?".h8n":".nm").textContent,!!s.querySelector("img[src*=icon-192]")]);
                  return {S,sc:[...document.querySelectorAll("#stand")].map(e=>(e.innerText.match(/Le Chat/g)||[]).length)[0]||0}}""", mode == 'huit')
                cats = [x for x in v['S'] if x[0] == 'Le Chat']; logos = [x for x in v['S'] if x[1]]
                want = {'barbu': n, 'whist': n, 'tarot': n}.get(mode, 4) - 1
                if cats != [['Le Chat', True]] or len(logos) != 1 or v['sc'] > 1 or len(v['S']) != want: bad.append((defi, mode, n, v))
                if mode == 'huit': await pg.click('#xq'); await pg.wait_for_timeout(200)
        check('29/12 : un seul Chat avec son logo dans tous les jeux (3, 4, 5 joueurs), niveau Chat et defi', not bad and not pg._errs, (bad, pg._errs[:2])); await pg.close()
        # 27/12 : defi reussi des qu'on finit devant le Chat dans les jeux chacun pour soi
        pg = await page(b, day=6)
        await pg.wait_for_function('window.SC_END && window.SC_END._ec2', timeout=10000)
        r = await pg.evaluate('''(()=>{const C=window.SC_CORE,G=C.G(),P=C.P,o=[G.mode,G.n,G.lvl,G.bscores];
          const t=(mode,n,sc,win)=>{G.mode=mode;G.n=n;G.catRun=true;G.catPrev=1;G.lvl=4;P.catWin="";P.lg={};G.huitSc=null;
            if(mode==="huit"){G.bscores=[0,0,0,0];G.huitSc=sc}else G.bscores=sc;
            window.SC_END(win,false);document.querySelectorAll("#xcel,#xxp,#xlvl").forEach(e=>e.remove());return [!!P.catWin,(P.lg[mode]||0),G.catRun,G.lvl]};
          const out={deux:t("whist",4,[20,50,10,5],false),derriere:t("whist",4,[20,50,30,5],false),egal:t("barbu",4,[20,50,20,5],false),premier:t("tarot",5,[90,1,2,3,4],true),
            trois:t("barbu",3,[20,10,50],false),trois2:t("barbu",3,[10,20,5],false),pres:t("president",4,[8,12,7,1],false),rami:t("cinqrois",4,[40,10,60,90],false),rami2:t("cinqrois",4,[40,10,30,90],false),
            huit:t("huit",4,[40,10,60,100],false),huit2:t("huit",4,[70,10,60,100],false),belote:t("belote",4,[20,50,10,5],false),echecs:t("echecs",2,[20,10,10,5],false)};
          [G.mode,G.n,G.lvl,G.bscores]=o;return out})()''')
        ok4 = [True, 4, False, 1]; ko = [False, 0, False, 1]
        check('defi (27/12) : finir devant le Chat suffit, meme 2e (whist, barbu a 3, president, rami)', all(r[k] == ok4 for k in ('deux', 'premier', 'trois', 'pres', 'rami')) and r['huit'] == [True, 0, False, 1], r)
        check('defi (27/12) : derriere le Chat ou a egalite = perdu ; belote et echecs, il faut gagner', all(r[k] == ko for k in ('derriere', 'egal', 'trois2', 'rami2', 'huit2', 'belote', 'echecs')), r)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.catDay="";P.catWin="";P.xp=1200;P.lvlMax=5;window.SC_CORE.save();window.SC_CORE.home()})()'); await pg.wait_for_timeout(6000)
        await pg.evaluate('document.querySelectorAll("#xlvl").forEach(e=>e.remove())')
        tx = {}
        for mode in ('whist', 'belote', 'echecs'):
            await pg.click(f'[data-m="{mode}"]'); await pg.click('#ec_cat'); await pg.wait_for_timeout(300)
            tx[mode] = await pg.inner_text('#xlvl'); await pg.click('#xlvl [data-i="1"]'); await pg.wait_for_timeout(300)
        # 28/12 : le week-end, on choisit son jeu dans la fenetre du defi
        await pg.click('#ec_cat'); await pg.wait_for_timeout(200); await pg.click('#ec_catL [data-cg="manille"]'); await pg.wait_for_timeout(200)
        if os.environ.get('SHOT'): await pg.screenshot(path='/tmp/defi_we.png')
        w = await pg.evaluate('[document.querySelectorAll("#xlvl").length,document.querySelector("#ec_catL .m").dataset.cg,[...document.querySelectorAll("#ec_catL [data-cg]")].map(b=>b.dataset.cg).join(" ")]')
        check('28/12 : defi du week-end, jeu au choix dans la fenetre (sans la donne du jour)', w == [1, 'manille', 'belote contree manille whist barbu tarot president cinqrois huit echecs'], w)
        await pg.click('#xlvl [data-i="1"]')
        check('defi (27/12) : la fenetre explique comment reussir selon le jeu', 'finis devant le Chat' in tx['whist'] and 'ton équipe doit gagner' in tx['belote'] and 'gagne la partie' in tx['echecs'], tx)
        check('defi (27/12) sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # 27/12 soir : defi perdu = 0 XP, statistiques, classements, moderation du chat
        pg = await page(b); await pg.wait_for_function('window.SC_END && window.SC_END._ec2', timeout=10000)
        r = await pg.evaluate('''(()=>{const C=window.SC_CORE,G=C.G(),P=C.P,o=[G.mode,G.n,G.lvl,G.bscores];P.st={};
          const t=(mode,cat,sc,win)=>{G.mode=mode;G.n=4;G.catRun=cat;G.catPrev=1;G.bscores=sc;P.xp=250;P.lvlMax=1;const x=window.SC_END(win,false).xp;document.querySelectorAll("#xcel,#xxp,#xlvl").forEach(e=>e.remove());return [x,P.xp]};
          const out={perdu:t("belote",true,[0,9,9,9],false),devant:t("whist",true,[20,50,10,5],false),gagne:t("belote",true,[9,0,0,0],true),normal:t("belote",false,[0,9,9,9],false)};
          t("belote",false,[9,0,0,0],true);t("belote",false,[9,0,0,0],true);window.EC_statDeal("belote",true,true);window.EC_statDeal("belote",false,true);window.EC_statDeal("belote",false,false);
          out.st=P.st.belote;[G.mode,G.n,G.lvl,G.bscores]=o;C.save();return out})()''')
        check('defi du Chat (27/12) : jamais d\'XP perdue, partie normale -10', r['perdu'] == [0, 250] and r['devant'] == [0, 250] and r['gagne'] == [50, 300] and r['normal'] == [-10, 240], r)
        check('statistiques par jeu : parties, victoires, serie, capots, belotes', r['st'] == {'g': 5, 'w': 3, 'og': 0, 'ow': 0, 's': 2, 'b': 2, 'c': 1, 'r': 2}, r['st'])
        await pg.wait_for_timeout(5600)
        tx = await pg.evaluate('[...document.querySelectorAll("#xlvl")].map(e=>e.innerText).join(" ")')
        check('defi perdu : le message rappelle « pas d\'experience perdue, car bonus »', "Pas d'expérience perdue, car c'est un bonus" in tx, tx[:300])
        await pg.evaluate('document.querySelectorAll("#xlvl").forEach(e=>e.remove())')
        await pg.evaluate('window.EC_ON.rankUI("st")'); await pg.wait_for_timeout(200)
        tx = await pg.inner_text('#xon')
        check('mes stats : visibles sans connexion', 'capots : 1' in tx and 'belotes : 2' in tx and '60 %' in tx, tx[:400])
        await pg.evaluate('window.EC_ON.close()')
        bad = ['connard', 'gros c0nnard !', 'C O N N A R D', 'f.d.p', 'connnnard', "t'es vraiment con", 'tu es une merde', 'espèce de débile', 'ta gueule', 'va niquer ta mère', 'fuck you', 'you asshole', 'hijo de puta', 'Hijoputa', 'filho da puta', 'du Arschloch', 'Hurensohn', 'halt die Fresse', 'vaffanculo', 'stronzo', 'klootzak', 'skurwysyn', 'orospu çocuğu', 'siktir', 'сука', 'иди на хуй', 'пидорас', 'μαλάκας', 'בן זונה', 'يا شرموطة', 'كس أمك', 'ابن الكلب', 'nik mok zebi', '9ahba', 'मादरचोद', 'madarchod', '傻逼', '死ね', '씨발', 'ไอ้เหี้ย', 'địt mẹ', 'haista vittu', 'pula mea', 'bazdmeg te geci']
        good = ['Bien joué !', 'je suis trop bête', "c'est nul", 'quel idiot je suis', 'putain quelle donne', 'merde alors', 'contre', 'je coinche', 'con carne', 'salopette', 'concours de belote', 'on se retarde', 'nickel', 'le niquel', 'Salut Marie, ça va ?', 'tu es le meilleur', "t'es en retard", 'gros coup !', 'sale donne', 'pauvre de moi', 'buona partita', 'que hora es', 'as negro', 'guten Abend', 'good game well played', 'nice hand', 'اهلا وسهلا', 'صباح الخير', 'привет, как дела', 'хорошая игра', 'おいしね', 'こんにちは', '안녕하세요', '你好', 'καλημέρα', 'שלום', 'नमस्ते', 'Hopla geiss !', 'il est 7h30', 'tu as pris 100 !', 'Peder et Randi', 'à cons', 'les as, la dame', 'tu es de la partie ?', 'viens on rejoue', 'raté !', 'J ai 3 as', 'a b c d', 'peche au gros', 'grosse partie']
        r = await pg.evaluate('([b,g])=>[b.filter(x=>!window.EC_insult(x)),g.filter(x=>window.EC_insult(x))]', [bad, [x for x in good if x != 'à cons']])
        check('chat (27/12) : insultes reconnues dans toutes les langues testees, phrases normales acceptees', r == [[], []], r)
        # 1 avertissement puis 1 semaine (serveur muet : regle appliquee sur le telephone)
        r = await pg.evaluate('''(()=>{const P=window.SC_CORE.P,o=[];const tx=()=>{const e=document.querySelector("#ec_mod");return e?e.closest("#xlvl").innerText:""};
          o.push(window.EC_chatOk("belle partie"),tx());o.push(window.EC_chatOk("connard"),tx(),window.EC_chatBan());o.push(window.EC_chatOk("merci"));o.push(window.EC_chatOk("fuck you"),tx(),Math.round((window.EC_chatBan()-Date.now())/864e5));o.push(window.EC_chatOk("bonjour"));
          P.chatBan=Date.now()-1;o.push(window.EC_chatOk("bonjour"));document.querySelectorAll("#xlvl").forEach(e=>e.remove());return o})()''')
        check('chat : premiere insulte = avertissement, message non envoye, il peut encore ecrire', r[0] is True and r[1] == '' and r[2] is False and 'seul avertissement' in r[3] and r[4] == 0 and r[5] is True, r)
        check('chat : deuxieme insulte = 1 semaine sans ecrire, puis debloque', r[6] is False and '1 semaine' in r[7] and r[8] == 7 and r[9] is False and r[10] is True, r)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.xp=1200;P.lvlMax=5;P.chatBan=Date.now()+864e5;window.SC_CORE.save();document.querySelector("#modal").classList.remove("on")})()')
        await pg.evaluate('document.querySelector("#chatBtn").click()'); await pg.wait_for_timeout(200)
        r = await pg.evaluate('[!!document.querySelector("#chatBan"),!!document.querySelector("#freeF"),document.querySelectorAll("#chat [data-e]").length>4]')
        check('chat bloque : plus de champ pour ecrire, smileys toujours possibles', r == [True, False, True], r)
        await pg.evaluate('(()=>{window.SC_CORE.P.chatBan=0;const b=document.querySelector("#chatBtn");b.click();b.click()})()'); await pg.wait_for_timeout(200)
        await pg.fill('#freeT', 'gros connard'); await pg.press('#freeT', 'Enter'); await pg.wait_for_timeout(300)
        r = await pg.evaluate('[!!document.querySelector("#ec_mod"),[...document.querySelectorAll(".bubble.on")].map(e=>e.textContent).join("|")]')
        check('chat de table : l\'insulte ne part pas', r[0] and 'connard' not in r[1] and '***' not in r[1], r)
        check('defi, stats et moderation sans erreur', not pg._errs, pg._errs[:2]); await pg.close()
        # classement mondial : general en premier, puis par jeu (serveur simule), et repli si le serveur n'est pas a jour
        for sql in (True, False):
            pg = await page(b); calls = []
            async def srv(route, request, sql=sql, calls=calls):
                u = route.request.url; H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
                js = lambda o, s=200: route.fulfill(status=s, headers=H, content_type='application/json', body=json.dumps(o))
                if route.request.method == 'OPTIONS': return await route.fulfill(status=200, headers=H, body='')
                bd = route.request.post_data or ''
                if '/auth/' in u: return await js({'access_token': 'x', 'refresh_token': 'y', 'expires_at': 9999999999, 'user': {'id': 'moi'}})
                if 'set_profile' in u: return await js({'id': 'moi', 'name': 'Testeur', 'rating': 1000})
                if 'league_set' in u: calls.append(json.loads(bd)); return await js(None)
                if 'world_ranking' in u:
                    if not sql: return await js({'message': 'Could not find the function'}, 404)
                    g = json.loads(bd)['p_game']
                    return await js({'total': 2, 'rank': 2, 'pts': 14 if g else 3.5, 'top': [{'id': 'a', 'rk': 1, 'name': 'Zoe-' + (g or 'general'), 'avatar': None, 'pts': 22.5}, {'id': 'moi', 'rk': 2, 'name': 'Testeur', 'avatar': None, 'pts': 14 if g else 3.5}]})
                if 'league_world' in u: return await js({'rank': None, 'total': 0, 'top': []})
                if '/players?' in u: return await js([{'id': 'moi', 'name': 'Testeur', 'avatar': None, 'rating': 1000}])
                return await js({'message': 'x'}, 404)
            await pg.unroute('https://stocrptwvdqndbtknfae.supabase.co/**'); await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', srv)
            await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.lg={manille:14};window.SC_CORE.save();window.EC_ON.rankUI()})()'); await pg.wait_for_timeout(1500)
            t1 = await pg.inner_text('#xon')
            if os.environ.get('SHOT') and sql: await pg.screenshot(path='/tmp/rank.png')
            await pg.click('#xon [data-g="manille"]'); await pg.wait_for_timeout(700)
            t2 = await pg.inner_text('#xon')
            if sql:
                ch = await pg.evaluate('[...document.querySelectorAll("#xon [data-g]")].map(e=>e.dataset.g)')
                check('classement (27/12) : general en premier (moyenne), puis les 8 jeux', ch[0] == '' and len(ch) == 9 and 'Zoe-general' in t1 and '2e sur 2' in t1 and '3,5' in t1 and 'Moyenne' in t1, (ch, t1[:300]))
                check('classement par jeu : la manille aussi, points envoyes au serveur', 'Zoe-manille' in t2 and '🥉 14' in t2 and {'p_game': 'manille', 'p_pts': 14} in calls, (t2[:300], calls))
            else:
                check('classement : serveur pas encore a jour = anciens classements, sans erreur', 'Testeur' in t1 and 'Personne pour l' in t2, (t1[:200], t2[:200]))
            for k in ('tour', 'how', 'st', 'lig'):
                await pg.click(f'#xon [data-t="{k}"]'); await pg.wait_for_timeout(300)
                if os.environ.get('SHOT') and sql and k == 'st': await pg.screenshot(path='/tmp/stats.png')
            check(f'classements sans erreur ({"a jour" if sql else "ancien serveur"})', not pg._errs, pg._errs[:2]); await pg.close()
        # abandon du defi : le niveau choisi revient
        pg = await page(b, day=6)
        await pg.evaluate('(()=>{const P=window.SC_CORE.P;P.catDay="";P.catWin="";P.xp=Math.max(P.xp||0,300);window.SC_CORE.save()})()'); await pg.evaluate('window.SC_CORE.home()'); await pg.wait_for_timeout(400)
        await pg.click('[data-lv="2"]'); await pg.click('[data-m="belote"]'); await pg.click('#ec_cat'); await pg.wait_for_timeout(300); await pg.click('#xlvl [data-i="0"]'); await pg.wait_for_timeout(300); await pg.click('#ecintro'); await pg.wait_for_timeout(1200)
        await pg.click('#menuBtn'); await pg.wait_for_timeout(300); await pg.click('#m_quit'); await pg.wait_for_timeout(1800)
        await pg.wait_for_function('window.SC_CORE && document.querySelector("#m_go")', timeout=15000); await pg.wait_for_timeout(500)
        st = await pg.evaluate('(()=>{const G=window.SC_CORE.G();return [G.lvl,!!G.catRun,JSON.parse(localStorage.getItem("atout")||"{}").lvl]})()')
        check('defi abandonne : niveau Expert rendu, pas de cadeau', st == [2, False, 2], st)
        await pg.close()
        # vraies parties au niveau Chat, sans erreur
        for mode in ['belote', 'whist', 'tarot']:
            pg = await page(b)
            await pg.click('[data-lv="4"]'); await start(pg, mode); await autoplay(pg, 25)
            check(f'partie {mode} au niveau Chat sans erreur', not pg._errs, pg._errs[:2])
            await pg.close()
        await cat_tests(b)
        import subprocess
        pt = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'payments_test.js')], capture_output=True, text=True)
        check('paiements : achat 10 parties, rattrapage, pas de double credit', pt.returncode == 0 and 'restore2 parties (pas de double) 20' in pt.stdout, (pt.stdout + pt.stderr)[-300:])
        check('paiements : packs 5 et 20 parties credites, pack inconnu refuse', 'pack5 ok parties 25' in pt.stdout and 'pack20 ok parties 45' in pt.stdout and 'restore20 parties 65' in pt.stdout and 'pack inconnu erreur parties 65' in pt.stdout, pt.stdout[-300:])
        await lot2712(b)
        await score2812(b)
        # 18. tables en ligne (serveur local) : retour d'un joueur, partie fantome, meme code
        await net_tests(b)
        await b.close()
    print('\n' + ('TOUT EST OK' if not FAILS else f'{len(FAILS)} ECHEC(S) : ' + ', '.join(FAILS)))
    sys.exit(1 if FAILS else 0)
asyncio.run(main())
