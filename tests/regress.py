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

async def page(b, name=True):
    pg = await b.new_page(viewport={'width': 390, 'height': 844})
    pg._errs = []
    pg.on('pageerror', lambda e: pg._errs.append(str(e)))
    await pg.route('https://stocrptwvdqndbtknfae.supabase.co/**', lambda r: r.fulfill(status=503, body='{}'))
    if name: await pg.add_init_script('try{if(!localStorage.getItem("atout_p"))localStorage.setItem("atout_p",JSON.stringify({name:"Testeur",tokens:500,xp:0,games:0,wins:0,bonus:"",lvlMax:0,eco:2}))}catch(e){}')
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept('CHAT2026')))
    await pg.goto(URL); await pg.wait_for_timeout(1200)
    return pg

async def start(pg, mode):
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

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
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
        pg = await page(b); await start(pg, 'blackjack')
        await pg.click('.bjspot[data-s="3"]'); await pg.click('#xdeal'); await pg.wait_for_timeout(2500)
        n = await pg.locator('.bjw .xc').count()
        check('blackjack : distribution (4 cartes ou +)', n >= 4 and not pg._errs, (n, pg._errs[:2])); await pg.close()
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
        check('decor verrouille au niveau 1', th == 'night', th); await pg.close()
        # 5. acces complet : 7 appuis sur le logo + code = jetons illimites + tout debloque
        pg = await page(b)
        for i in range(7): await pg.click("#modal img[src='icon-192.png']")
        await pg.wait_for_timeout(600)
        t = await pg.inner_text('#tokN')
        check('acces complet : jetons illimites', t.strip() == '\u221e', t)
        await pg.evaluate('window.SC_CORE.setTheme("galaxie")'); await pg.wait_for_timeout(200)
        bg = await pg.evaluate('getComputedStyle(document.body,"::after").backgroundImage')
        check('acces complet : decor galaxie applique en plein ecran', 'bg/galaxie.jpg' in bg, bg)
        await pg.click('#m_prof'); await pg.wait_for_timeout(500)
        lk = await pg.locator('#xon .dc.lk').count()
        check('acces complet : tous les decors debloques dans le profil', lk == 0 and await pg.locator('#xon .dc').count() == 12, lk)
        await pg.close()
        # 6. felicitations du chat au passage de niveau
        pg = await page(b)
        await pg.evaluate('window.EC_levelUp(6)'); await pg.wait_for_timeout(400)
        txt = await pg.inner_text('#xlvl') if await pg.locator('#xlvl').count() else ''
        check('felicitations niveau 6 avec nouveau decor', 'Niveau 6' in txt and 'Plage' in txt, txt[:80]); await pg.close()
        # 7. premier lancement : choix du pseudo
        pg = await page(b, name=False); await pg.wait_for_timeout(1500)
        check('premier lancement : choix du pseudo', await pg.locator('#wl_n').count() == 1); await pg.close()
        pg = await page(b)
        v = await pg.evaluate('window.EC_VER || ""')
        check('mouchard d\'erreurs installe', bool(v), v); await pg.close()
        await b.close()
    print('\n' + ('TOUT EST OK' if not FAILS else f'{len(FAILS)} ECHEC(S) : ' + ', '.join(FAILS)))
    sys.exit(1 if FAILS else 0)
asyncio.run(main())
