"""Pilotage App Store Connect par l'API officielle (cle stockee dans les secrets GitHub).
Usage : python store/asc.py status | apply"""
import os, sys, time, json, jwt, requests
KID, ISS = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID']
K = os.environ['ASC_KEY_P8'].replace('\r', '')
if 'BEGIN PRIVATE KEY' not in K:
    b = ''.join(K.split()); K = '-----BEGIN PRIVATE KEY-----\n' + '\n'.join(b[i:i+64] for i in range(0, len(b), 64)) + '\n-----END PRIVATE KEY-----\n'
else:
    K = '\n'.join(l.strip() for l in K.splitlines() if l.strip()) + '\n'
API = 'https://api.appstoreconnect.apple.com'
def tok():
    return jwt.encode({'iss': ISS, 'iat': int(time.time()), 'exp': int(time.time()) + 1100, 'aud': 'appstoreconnect-v1'}, K, algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})
def req(m, path, **kw):
    r = requests.request(m, API + path, headers={'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json'}, timeout=60, **kw)
    if r.status_code >= 400:
        print('ERREUR', m, path, r.status_code, r.text[:1500]); return None
    return r.json() if r.text else {}
def get(path): return req('GET', path)
def show(title, d):
    print('\n=== ' + title); print(json.dumps(d, ensure_ascii=False, indent=1)[:6000])

def status():
    apps = get('/v1/apps?filter[bundleId]=fr.cartes.simples')
    if not apps or not apps['data']: print('Aucune appli fr.cartes.simples'); return
    app = apps['data'][0]; aid = app['id']; show('APP', app['attributes'])
    show('APP INFOS', get(f'/v1/apps/{aid}/appInfos?include=appInfoLocalizations,primaryCategory,ageRatingDeclaration'))
    vers = get(f'/v1/apps/{aid}/appStoreVersions')
    for v in (vers or {}).get('data', []):
        show('VERSION ' + v['id'], v['attributes'])
        show('VERSION LOCS', get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations"))
        show('REVIEW DETAIL', get(f"/v1/appStoreVersions/{v['id']}/appStoreReviewDetail"))
    show('BUILDS', [ {'id': b['id'], **{k: b['attributes'].get(k) for k in ('version','processingState','uploadedDate','expired')}} for b in (get(f'/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=10') or {}).get('data', [])])
    show('SUB GROUPS', get(f'/v1/apps/{aid}/subscriptionGroups'))
    show('IAP', get(f'/v2/apps/{aid}/inAppPurchasesV2'))
    show('PRICE SCHEDULE', get(f'/v1/apps/{aid}/appPriceSchedule?include=manualPrices'))
    show('AVAILABILITY', get(f'/v2/appAvailabilities/{aid}') or get(f'/v1/apps/{aid}/appAvailabilityV2'))
    show('AGREEMENTS/BETA', get(f'/v1/apps/{aid}/betaAppReviewDetail'))

def patch(typ, id_, attrs, rels=None):
    d = {'data': {'type': typ, 'id': id_, 'attributes': attrs}}
    if rels: d['data']['relationships'] = rels
    r = req('PATCH', f'/v1/{typ}/{id_}', json=d); print('PATCH', typ, 'OK' if r is not None else 'ECHEC'); return r

def apply():
    M = json.load(open(os.path.join(os.path.dirname(__file__), 'meta.json')))
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    info = get(f'/v1/apps/{aid}/appInfos?include=appInfoLocalizations')
    iid = info['data'][0]['id']; loc = [x for x in info['included'] if x['type'] == 'appInfoLocalizations'][0]['id']
    patch('appInfoLocalizations', loc, {'subtitle': M['subtitle'], 'privacyPolicyUrl': M['privacyPolicyUrl']})
    patch('appInfos', iid, {}, {'primaryCategory': {'data': {'type': 'appCategories', 'id': 'GAMES'}},
        'primarySubcategoryOne': {'data': {'type': 'appCategories', 'id': 'GAMES_CARD'}},
        'primarySubcategoryTwo': {'data': {'type': 'appCategories', 'id': 'GAMES_BOARD'}}})
    age = {k: False for k in ('advertising','ageAssurance','healthOrWellnessTopics','lootBox','parentalControls','socialMedia','unrestrictedWebAccess','gambling')}
    age.update({'messagingAndChat': True, 'userGeneratedContent': True})
    for k in ('alcoholTobaccoOrDrugUseOrReferences','contests','gunsOrOtherWeapons','horrorOrFearThemes','matureOrSuggestiveThemes','medicalOrTreatmentInformation','profanityOrCrudeHumor','sexualContentGraphicAndNudity','sexualContentOrNudity','violenceCartoonOrFantasy','violenceRealistic','violenceRealisticProlongedGraphicOrSadistic'):
        age[k] = 'NONE'
    age['gamblingSimulated'] = 'NONE'
    age['contests'] = 'INFREQUENT_OR_MILD'
    if patch('ageRatingDeclarations', iid, age) is None:
        for k in list(age):
            patch('ageRatingDeclarations', iid, {k: age[k]})
    v = get(f'/v1/apps/{aid}/appStoreVersions?filter[appStoreState]=PREPARE_FOR_SUBMISSION,REJECTED,DEVELOPER_REJECTED,METADATA_REJECTED')['data'][0]; vid = v['id']
    patch('appStoreVersions', vid, {'copyright': M['copyright']})
    vl = get(f'/v1/appStoreVersions/{vid}/appStoreVersionLocalizations')['data'][0]['id']
    patch('appStoreVersionLocalizations', vl, {k: M[k] for k in ('description','keywords','promotionalText','supportUrl','marketingUrl')})
    rd = get(f'/v1/appStoreVersions/{vid}/appStoreReviewDetail')
    if rd and rd.get('data'): patch('appStoreReviewDetails', rd['data']['id'], M['review'])
    else:
        r = req('POST', '/v1/appStoreReviewDetails', json={'data': {'type': 'appStoreReviewDetails', 'attributes': M['review'],
            'relationships': {'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': vid}}}}})
        print('REVIEW DETAIL cree' if r else 'REVIEW DETAIL ECHEC')
    show('AGE APRES', get(f'/v1/ageRatingDeclarations/{iid}'))

def post(typ, attrs, rels):
    return req('POST', f'/v1/{typ}', json={'data': {'type': typ, 'attributes': attrs, 'relationships': rels}})

def vip():
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    gs = get(f'/v1/apps/{aid}/subscriptionGroups')['data']
    g = gs[0] if gs else post('subscriptionGroups', {'referenceName': 'EasyCards VIP'}, {'app': {'data': {'type': 'apps', 'id': aid}}})['data']
    gid = g['id']; print('GROUPE', gid)
    gl = get(f'/v1/subscriptionGroups/{gid}/subscriptionGroupLocalizations')['data']
    if not gl: print('GROUPE LOC', bool(post('subscriptionGroupLocalizations', {'name': 'EasyCards VIP', 'locale': 'fr-FR'}, {'subscriptionGroup': {'data': {'type': 'subscriptionGroups', 'id': gid}}})))
    subs = get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data']
    sub = next((x for x in subs if x['attributes']['productId'] == 'easycards_vip_monthly'), None)
    if not sub:
        sub = post('subscriptions', {'name': 'VIP mensuel', 'productId': 'easycards_vip_monthly', 'subscriptionPeriod': 'ONE_MONTH',
            'familySharable': False, 'groupLevel': 1, 'reviewNote': 'Monthly VIP: no ads, unlimited tokens, exclusive backgrounds. Purchase button in the VIP screen of the app.'},
            {'group': {'data': {'type': 'subscriptionGroups', 'id': gid}}})['data']
    sid = sub['id']; print('ABONNEMENT', sid, sub['attributes'].get('state'))
    sl = get(f'/v1/subscriptions/{sid}/subscriptionLocalizations')['data']
    if not sl: print('SUB LOC', bool(post('subscriptionLocalizations', {'name': 'EasyCards VIP', 'locale': 'fr-FR', 'description': 'Jetons illimites, decors exclusifs et zero pub'}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}}})))
    # prix : 0,99 EUR en France, equivalents ailleurs
    pp = get(f'/v1/subscriptions/{sid}/pricePoints?filter[territory]=FRA&limit=200')
    fra = None
    for p in pp['data']:
        if p['attributes']['customerPrice'] in ('0.99', '1.0', '1.00', '1'):
            fra = p; break
    if not fra: print('PRIX FRA introuvable', [p['attributes']['customerPrice'] for p in pp['data'][:20]]); return
    print('PRIX FRA', fra['attributes'])
    have = get(f'/v1/subscriptions/{sid}/prices?limit=200')
    if have and have['data']: print('Prix deja poses :', len(have['data'])); return
    pts = [fra]
    eq = get(f"/v1/subscriptionPricePoints/{fra['id']}/equalizations?limit=200")
    pts += eq['data'] if eq else []
    ok = 0
    for p in pts:
        r = post('subscriptionPrices', {'preserveCurrentPrice': False}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}},
             'subscriptionPricePoint': {'data': {'type': 'subscriptionPricePoints', 'id': p['id']}}})
        ok += bool(r)
    print('PRIX POSES', ok, '/', len(pts))
    r = post('subscriptionAvailabilities', {'availableInNewTerritories': True}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}},
         'availableTerritories': {'data': [{'type': 'territories', 'id': t['id']} for t in get('/v1/territories?limit=200')['data']]}})
    print('DISPONIBILITE', bool(r))

import hashlib, glob
def upload(typ, rel_name, rel_type, rel_id, path):
    data = open(path, 'rb').read()
    r = post(typ, {'fileName': os.path.basename(path), 'fileSize': len(data)}, {rel_name: {'data': {'type': rel_type, 'id': rel_id}}})
    if not r: return False
    rid = r['data']['id']
    for op in r['data']['attributes']['uploadOperations']:
        h = {x['name']: x['value'] for x in op.get('requestHeaders', [])}
        chunk = data[op['offset']:op['offset'] + op['length']]
        q = requests.request(op['method'], op['url'], headers=h, data=chunk, timeout=120)
        if q.status_code >= 300: print('UPLOAD ECHEC', q.status_code, q.text[:300]); return False
    ok = patch(typ, rid, {'uploaded': True, 'sourceFileChecksum': hashlib.md5(data).hexdigest()})
    print('UPLOAD', os.path.basename(path), 'OK' if ok is not None else 'ECHEC'); return ok is not None

def shots():
    D = os.path.dirname(__file__)
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    v = [x for x in get(f'/v1/apps/{aid}/appStoreVersions')['data'] if x['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')][0]
    locs = get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")['data']
    M = json.load(open(os.path.join(D, 'meta.json')))
    for loc in locs:
        if M.get('description'): patch('appStoreVersionLocalizations', loc['id'], {'description': M['description']})
        sets = get(f"/v1/appStoreVersionLocalizations/{loc['id']}/appScreenshotSets")['data']
        for st in sets:
            for sc in get(f"/v1/appScreenshotSets/{st['id']}/appScreenshots")['data']:
                req('DELETE', f"/v1/appScreenshots/{sc['id']}")
        st = next((x for x in sets if x['attributes']['screenshotDisplayType'] == 'APP_IPHONE_67'), None)
        if not st: st = post('appScreenshotSets', {'screenshotDisplayType': 'APP_IPHONE_67'}, {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': loc['id']}}})['data']
        for f in sorted(glob.glob(os.path.join(D, 'shots', 'ios', '*.png'))):
            upload('appScreenshots', 'appScreenshotSet', 'appScreenshotSets', st['id'], f)
    # abonnement : texte exact + capture de revue
    gid = get(f'/v1/apps/{aid}/subscriptionGroups')['data'][0]['id']
    sub = [x for x in get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data'] if x['attributes']['productId'] == 'easycards_vip_monthly'][0]
    for sl in get(f"/v1/subscriptions/{sub['id']}/subscriptionLocalizations")['data']:
        patch('subscriptionLocalizations', sl['id'], {'description': '5 parties gratuites par jour, +50 % de récompenses'})
    old = get(f"/v1/subscriptions/{sub['id']}/appStoreReviewScreenshot")
    if old and old.get('data'): req('DELETE', f"/v1/subscriptionAppStoreReviewScreenshots/{old['data']['id']}")
    upload('subscriptionAppStoreReviewScreenshots', 'subscription', 'subscriptions', sub['id'], os.path.join(D, 'shots', 'vip_review.png'))
    print('ETAT ABONNEMENT', get(f"/v1/subscriptions/{sub['id']}")['data']['attributes'].get('state'))

def prep():
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    v = [x for x in get(f'/v1/apps/{aid}/appStoreVersions')['data'] if x['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')][0]
    print('VERSION', v['attributes']['versionString'], v['attributes']['appStoreState'])
    bs = get(f'/v1/builds?filter[app]={aid}&filter[version]=21&include=preReleaseVersion')
    b = bs['data'][0]; print('BUILD', b['attributes']['version'], b['attributes']['processingState'], b['attributes'].get('usesNonExemptEncryption'), [x['attributes'] for x in bs.get('included', [])])
    if b['attributes'].get('usesNonExemptEncryption') is None: patch('builds', b['id'], {'usesNonExemptEncryption': False})
    patch('appStoreVersions', v['id'], {'releaseType': 'MANUAL'}, {'build': {'data': {'type': 'builds', 'id': b['id']}}})
    show('VERSION APRES', get(f"/v1/appStoreVersions/{v['id']}?include=build")['data']['attributes'])

def parties():
    """Achat consommable « 10 parties » (easycards_parties_10), 1,99 EUR en France."""
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    PID = 'easycards_parties_10'
    lst = get(f'/v1/apps/{aid}/inAppPurchasesV2?limit=200') or {'data': []}
    iap = next((x for x in lst['data'] if x['attributes']['productId'] == PID), None)
    if not iap:
        r = req('POST', '/v2/inAppPurchases', json={'data': {'type': 'inAppPurchases', 'attributes': {
            'name': '10 parties', 'productId': PID, 'inAppPurchaseType': 'CONSUMABLE', 'familySharable': False,
            'reviewNote': 'Consumable: adds 10 extra games to the player balance. Button "10 parties" in the VIP / free games screen.'},
            'relationships': {'app': {'data': {'type': 'apps', 'id': aid}}}}})
        if not r: return
        iap = r['data']
    iid = iap['id']; print('IAP', iid, iap['attributes'].get('state'))
    locs = get(f'/v2/inAppPurchases/{iid}/inAppPurchaseLocalizations') or {'data': []}
    if not locs['data']:
        print('LOC', bool(post('inAppPurchaseLocalizations', {'name': '10 parties', 'locale': 'fr-FR',
            'description': '10 parties en plus de vos parties gratuites'}, {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': iid}}})))
    sched = get(f'/v2/inAppPurchases/{iid}/iapPriceSchedule')
    if not (sched and sched.get('data')):
        pp = get(f'/v2/inAppPurchases/{iid}/pricePoints?filter[territory]=FRA&limit=200')
        fra = next((p for p in pp['data'] if p['attributes']['customerPrice'] in ('1.99', '2.0', '2.00', '2')), None)
        if not fra: print('PRIX FRA introuvable', [p['attributes']['customerPrice'] for p in pp['data'][:40]]); return
        print('PRIX FRA', fra['attributes'])
        r = req('POST', '/v1/inAppPurchasePriceSchedules', json={'data': {'type': 'inAppPurchasePriceSchedules', 'relationships': {
            'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
            'baseTerritory': {'data': {'type': 'territories', 'id': 'FRA'}},
            'manualPrices': {'data': [{'type': 'inAppPurchasePrices', 'id': '${p1}'}]}}},
            'included': [{'type': 'inAppPurchasePrices', 'id': '${p1}', 'attributes': {'startDate': None},
                'relationships': {'inAppPurchasePricePoint': {'data': {'type': 'inAppPurchasePricePoints', 'id': fra['id']}}}}]})
        print('PRIX', bool(r))
    av = get(f'/v2/inAppPurchases/{iid}/inAppPurchaseAvailability')
    if not (av and av.get('data')):
        r = post('inAppPurchaseAvailabilities', {'availableInNewTerritories': True}, {'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
             'availableTerritories': {'data': [{'type': 'territories', 'id': t['id']} for t in get('/v1/territories?limit=200')['data']]}})
        print('DISPONIBILITE', bool(r))
    shot = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', shotname)
    if not os.path.exists(shot): shot = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', 'vip_review.png')
    rs = get(f'/v2/inAppPurchases/{iid}/appStoreReviewScreenshot')
    if rs and rs.get('data') and rs['data']['attributes'].get('fileName') != os.path.basename(shot):
        req('DELETE', f"/v1/inAppPurchaseAppStoreReviewScreenshots/{rs['data']['id']}")
        print('ANCIENNE CAPTURE SUPPRIMEE', rs['data']['attributes'].get('fileName'))
        rs = None
    if not (rs and rs.get('data')):
        upload('inAppPurchaseAppStoreReviewScreenshots', 'inAppPurchaseV2', 'inAppPurchases', iid, shot)
    print('ETAT IAP', get(f'/v2/inAppPurchases/{iid}')['data']['attributes'].get('state'))

def _fra_point(path, price):
    url = path
    while url:
        pp = get(url)
        if not pp: return None
        for p in pp['data']:
            if p['attributes']['customerPrice'] in (price, price.rstrip('0').rstrip('.')): return p
        nxt = (pp.get('links') or {}).get('next'); url = nxt.replace(API, '') if nxt else None
    return None

def pack(aid, pid, n, price, name=None, desc=None, note=None, shotname='parties_review.png'):
    """Consommable « n parties » (ou VIP cadeau) au prix FRA donne (cree ou met a jour)."""
    lst = get(f'/v1/apps/{aid}/inAppPurchasesV2?limit=200') or {'data': []}
    iap = next((x for x in lst['data'] if x['attributes']['productId'] == pid), None)
    if not iap:
        r = req('POST', '/v2/inAppPurchases', json={'data': {'type': 'inAppPurchases', 'attributes': {
            'name': name or f'{n} parties', 'productId': pid, 'inAppPurchaseType': 'CONSUMABLE', 'familySharable': False,
            'reviewNote': note or f'Consumable: adds {n} extra games to the player balance. Packs 5 / 10 / 20 games in the free games screen (crown) and when the player runs out of tokens.'},
            'relationships': {'app': {'data': {'type': 'apps', 'id': aid}}}}})
        if not r: return
        iap = r['data']
    iid = iap['id']; print('\n== PACK', pid, iid, iap['attributes'].get('state'))
    locs = get(f'/v2/inAppPurchases/{iid}/inAppPurchaseLocalizations') or {'data': []}
    if not locs['data']:
        print('LOC', bool(post('inAppPurchaseLocalizations', {'name': name or f'{n} parties', 'locale': 'fr-FR',
            'description': desc or f'{n} parties en plus de vos parties gratuites'}, {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': iid}}})))
    sched = get(f'/v2/inAppPurchases/{iid}/iapPriceSchedule')
    cur = None
    if sched and sched.get('data'):
        mp = get(f"/v1/inAppPurchasePriceSchedules/{sched['data']['id']}/manualPrices?include=inAppPurchasePricePoint&limit=50")
        for x in (mp or {}).get('included', []):
            if x['type'] == 'inAppPurchasePricePoints': cur = x['attributes'].get('customerPrice')
    print('PRIX ACTUEL', cur)
    if cur is None or float(cur) != float(price):
        fra = _fra_point(f'/v2/inAppPurchases/{iid}/pricePoints?filter[territory]=FRA&limit=200', price)
        if not fra: print('PRIX FRA introuvable', price); return
        r = req('POST', '/v1/inAppPurchasePriceSchedules', json={'data': {'type': 'inAppPurchasePriceSchedules', 'relationships': {
            'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
            'baseTerritory': {'data': {'type': 'territories', 'id': 'FRA'}},
            'manualPrices': {'data': [{'type': 'inAppPurchasePrices', 'id': '${p1}'}]}}},
            'included': [{'type': 'inAppPurchasePrices', 'id': '${p1}', 'attributes': {'startDate': None},
                'relationships': {'inAppPurchasePricePoint': {'data': {'type': 'inAppPurchasePricePoints', 'id': fra['id']}}}}]})
        print('NOUVEAU PRIX', price, bool(r), fra['attributes'].get('proceeds'))
    av = get(f'/v2/inAppPurchases/{iid}/inAppPurchaseAvailability')
    if not (av and av.get('data')):
        print('DISPONIBILITE', bool(post('inAppPurchaseAvailabilities', {'availableInNewTerritories': True}, {'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
             'availableTerritories': {'data': [{'type': 'territories', 'id': t['id']} for t in get('/v1/territories?limit=200')['data']]}})))
    shot = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', shotname)
    rs = get(f'/v2/inAppPurchases/{iid}/appStoreReviewScreenshot')
    if not (rs and rs.get('data')): upload('inAppPurchaseAppStoreReviewScreenshots', 'inAppPurchaseV2', 'inAppPurchases', iid, shot)
    print('ETAT', get(f'/v2/inAppPurchases/{iid}')['data']['attributes'].get('state'))

def grille():
    """Grille du 13/12 soir : VIP 1,99 EUR/mois ; packs 5 = 1,99, 10 = 2,99, 20 = 4,99."""
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    for pid, n, pr in (('easycards_parties_5', 5, '1.99'), ('easycards_parties_10', 10, '2.99'), ('easycards_parties_20', 20, '4.99')):
        pack(aid, pid, n, pr)
    gid = get(f'/v1/apps/{aid}/subscriptionGroups')['data'][0]['id']
    sub = next(x for x in get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data'] if x['attributes']['productId'] == 'easycards_vip_monthly')
    sid = sub['id']; print('\n== VIP', sid, sub['attributes'].get('state'))
    for sl in get(f'/v1/subscriptions/{sid}/subscriptionLocalizations')['data']:
        patch('subscriptionLocalizations', sl['id'], {'description': '5 parties gratuites par jour, +50 % de récompenses'})
    have = get(f'/v1/subscriptions/{sid}/prices?include=subscriptionPricePoint,territory&filter[territory]=FRA&limit=50')
    cur = [x['attributes'].get('customerPrice') for x in (have or {}).get('included', []) if x['type'] == 'subscriptionPricePoints']
    print('PRIX VIP FRA ACTUEL', cur)
    if '1.99' in cur: print('VIP deja a 1,99'); return
    fra = _fra_point(f'/v1/subscriptions/{sid}/pricePoints?filter[territory]=FRA&limit=200', '1.99')
    if not fra: print('PRIX VIP 1.99 introuvable'); return
    pts = [fra] + ((get(f"/v1/subscriptionPricePoints/{fra['id']}/equalizations?limit=200") or {}).get('data') or [])
    ok = err = 0
    for p in pts:
        r = post('subscriptionPrices', {'preserveCurrentPrice': False, 'startDate': None}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}},
             'subscriptionPricePoint': {'data': {'type': 'subscriptionPricePoints', 'id': p['id']}}})
        if r: ok += 1
        else: err += 1
        if err >= 3 and ok == 0: print('ARRET : refus en serie'); break
    print('PRIX VIP POSES', ok, '/', len(pts), 'refus', err)
    have = get(f'/v1/subscriptions/{sid}/prices?include=subscriptionPricePoint&filter[territory]=FRA&limit=50')
    print('PRIX VIP FRA APRES', [(x['attributes'].get('customerPrice'), x['attributes'].get('proceeds')) for x in (have or {}).get('included', []) if x['type'] == 'subscriptionPricePoints'])

def testflight():
    """Groupe TestFlight externe avec lien public, build le plus recent, envoi en revue beta."""
    M = json.load(open(os.path.join(os.path.dirname(__file__), 'meta.json')))
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    # infos beta de l'appli
    loc = get(f'/v1/apps/{aid}/betaAppLocalizations')
    if not (loc and loc['data']):
        print('BETA LOC', bool(post('betaAppLocalizations', {'locale': 'fr-FR', 'feedbackEmail': M['review']['contactEmail'],
            'description': 'EasyCards : belote, tarot, whist, barbu, president... Testez les parties contre l ordinateur et entre amis.',
            'privacyPolicyUrl': M['privacyPolicyUrl']}, {'app': {'data': {'type': 'apps', 'id': aid}}})))
    rd = get(f'/v1/apps/{aid}/betaAppReviewDetail')
    if rd and rd.get('data'):
        r = M['review']
        patch('betaAppReviewDetails', rd['data']['id'], {'contactFirstName': r['contactFirstName'], 'contactLastName': r['contactLastName'],
            'contactEmail': r['contactEmail'], 'contactPhone': r['contactPhone'], 'demoAccountRequired': False, 'notes': r.get('notes', '')})
    # build le plus recent traite
    b = get(f'/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=5')['data']
    b = next(x for x in b if x['attributes'].get('processingState') == 'VALID')
    bid = b['id']; print('BUILD', b['attributes']['version'], bid)
    if b['attributes'].get('usesNonExemptEncryption') is None: patch('builds', bid, {'usesNonExemptEncryption': False})
    bl = get(f'/v1/builds/{bid}/betaBuildLocalizations')
    news = ('8 americain : pose une paire, un brelan ou un carre d un coup, phrases en jaune, regles lisibles. Un seul Chat a table dans le defi. '
            'Contree : contre 320, surcontre 640. Le Chat et les ordinateurs suivent tes appels, gardent leurs atouts quand les adversaires n en ont plus et jouent l As avant le dix. '
            'Defi du Chat : jeu au hasard en semaine, a ton choix le samedi et le dimanche. Deux vitesses seulement : Tranquille ou Rapide. '
            'Tableau des scores plus petit, colle sous le menu : il ne cache plus ni joueur ni carte. Manche et contrat en haut, cartes jouees toujours visibles. '
            'Huit americain autour de la table, echecs en plus grand, atouts restants au tarot. '
            'Belote et contree : le Chat et l Expert repondent a ton annonce, appellent et retiennent tes habitudes ; seuls les points annonces comptent a la contree. '
            'Recherche de joueurs, amis a inviter dans ton alliance, vraie pause contre l ordinateur, moins de sons.')
    if not (bl and bl['data']):
        print('WHATS NEW', bool(post('betaBuildLocalizations', {'locale': 'fr-FR', 'whatsNew': news}, {'build': {'data': {'type': 'builds', 'id': bid}}})))
    else: # fiche vide creee par Apple, ou texte d'un lot precedent : on le remplace
        for x in bl['data']:
            if x['attributes'].get('whatsNew') != news: print('WHATS NEW', x['attributes'].get('locale'), bool(patch('betaBuildLocalizations', x['id'], {'whatsNew': news})))
    gs = get(f'/v1/apps/{aid}/betaGroups')['data']
    g = next((x for x in gs if x['attributes']['name'] == 'Testeurs EasyCards'), None)
    if not g:
        g = post('betaGroups', {'name': 'Testeurs EasyCards', 'publicLinkEnabled': True, 'publicLinkLimitEnabled': False, 'feedbackEnabled': True},
                 {'app': {'data': {'type': 'apps', 'id': aid}}})['data']
    elif not g['attributes'].get('publicLinkEnabled'):
        patch('betaGroups', g['id'], {'publicLinkEnabled': True, 'publicLinkLimitEnabled': False})
    gid = g['id']
    print('AJOUT BUILD AU GROUPE', req('POST', f'/v1/betaGroups/{gid}/relationships/builds', json={'data': [{'type': 'builds', 'id': bid}]}) is not None)
    st = get(f'/v1/builds/{bid}/buildBetaDetail')
    print('ETAT BETA', st and st['data']['attributes'])
    sub = post('betaAppReviewSubmissions', {}, {'build': {'data': {'type': 'builds', 'id': bid}}})
    print('ENVOI REVUE BETA', bool(sub), sub and sub['data']['attributes'])
    g = get(f'/v1/betaGroups/{gid}')['data']['attributes']
    print('LIEN PUBLIC', g.get('publicLink'), 'actif', g.get('publicLinkEnabled'))

def cadeaux():
    """21/12 : « Offrir EasyCards » = VIP cadeau, achats uniques (consommables) 1 mois 1,99 EUR et 1 an 19,99 EUR."""
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    note = ('Consumable gift: the buyer receives a gift code (EC-XXXXXX) to send to a relative. The relative enters the code in the '
            'gift screen (top-left gift button > "J\'ai un code cadeau") and gets VIP for the period. No auto-renewal. '
            'To test: top-left gift button > "Offrir EasyCards".')
    pack(aid, 'easycards_cadeau_vip_1m', 1, '1.99', name='VIP offert 1 mois', desc='Offrez 1 mois de VIP à un proche (code cadeau)', note=note, shotname='cadeau_review.png')
    pack(aid, 'easycards_cadeau_vip_12m', 12, '19.99', name='VIP offert 1 an', desc='Offrez 1 an de VIP à un proche (code cadeau)', note=note, shotname='cadeau_review.png')

def etat():
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    for v in get(f'/v1/apps/{aid}/appStoreVersions')['data']:
        print('VERSION', v['attributes']['versionString'], v['attributes']['appStoreState'])
    for b in get(f'/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=3&include=buildBetaDetail,betaAppReviewSubmission')['data']:
        bd = get(f"/v1/builds/{b['id']}/buildBetaDetail")['data']['attributes']
        rs = get(f"/v1/builds/{b['id']}/betaAppReviewSubmission")
        print('BUILD', b['attributes']['version'], b['attributes'].get('processingState'), bd.get('externalBuildState'), rs and rs.get('data') and rs['data']['attributes'].get('betaReviewState'))
    gid = get('/v1/subscriptionGroups?filter[app]=' + aid) if False else None

def _terr(p):
    try: return p['relationships']['territory']['data']['id']
    except Exception: return None

def vipan():
    """VIP annuel easycards_vip_yearly, 19,99 EUR/an, meme groupe que le mensuel."""
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    gid = get(f'/v1/apps/{aid}/subscriptionGroups')['data'][0]['id']
    subs = get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data']
    sub = next((x for x in subs if x['attributes']['productId'] == 'easycards_vip_yearly'), None)
    if not sub:
        r = post('subscriptions', {'name': 'VIP annuel', 'productId': 'easycards_vip_yearly', 'subscriptionPeriod': 'ONE_YEAR',
            'familySharable': False, 'groupLevel': 1, 'reviewNote': 'Yearly VIP (same benefits as the monthly VIP): 5 free online games per day, +50% tokens, all backgrounds. Purchase button in the VIP screen (crown on the home screen).'},
            {'group': {'data': {'type': 'subscriptionGroups', 'id': gid}}})
        if not r: return
        sub = r['data']
    sid = sub['id']; print('VIP ANNUEL', sid, sub['attributes'].get('state'))
    sl = get(f'/v1/subscriptions/{sid}/subscriptionLocalizations')['data']
    if not sl: print('LOC', bool(post('subscriptionLocalizations', {'name': 'EasyCards VIP annuel', 'locale': 'fr-FR', 'description': '5 parties en ligne par jour, +50 % de jetons'}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}}})))
    have = get(f'/v1/subscriptions/{sid}/prices?limit=200&include=territory') or {}
    done = {x['relationships']['territory']['data']['id'] for x in have.get('data', []) if x.get('relationships', {}).get('territory', {}).get('data')}
    print('PRIX DEJA', len(done))
    if len(done) < 170:
        fra = _fra_point(f'/v1/subscriptions/{sid}/pricePoints?filter[territory]=FRA&limit=200', '19.99')
        if not fra: print('PRIX 19.99 introuvable'); return
        pts = [fra] + ((get(f"/v1/subscriptionPricePoints/{fra['id']}/equalizations?limit=200&include=territory") or {}).get('data') or [])
        ok = 0
        for p in pts:
            if p['id'] and _terr(p) in done: continue
            ok += bool(post('subscriptionPrices', {'preserveCurrentPrice': False}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}},
                 'subscriptionPricePoint': {'data': {'type': 'subscriptionPricePoints', 'id': p['id']}}}))
        print('PRIX POSES', ok, '/', len(pts), fra['attributes'])
    av = get(f'/v1/subscriptions/{sid}/subscriptionAvailability')
    if not (av and av.get('data')):
        print('DISPONIBILITE', bool(post('subscriptionAvailabilities', {'availableInNewTerritories': True}, {'subscription': {'data': {'type': 'subscriptions', 'id': sid}},
             'availableTerritories': {'data': [{'type': 'territories', 'id': t['id']} for t in get('/v1/territories?limit=200')['data']]}})))
    rs = get(f'/v1/subscriptions/{sid}/appStoreReviewScreenshot')
    if not (rs and rs.get('data')): upload('subscriptionAppStoreReviewScreenshots', 'subscription', 'subscriptions', sid, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', 'vip_review.png'))
    print('ETAT', get(f'/v1/subscriptions/{sid}')['data']['attributes'].get('state'))

def renvoi():
    """Apres refus 2.3.6 : age (pas de jeu d'argent simule), textes, dernier build valide, description VIP."""
    apply()
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    v = get(f'/v1/apps/{aid}/appStoreVersions?filter[appStoreState]=PREPARE_FOR_SUBMISSION,REJECTED,DEVELOPER_REJECTED,METADATA_REJECTED&include=build')['data'][0]
    vid = v['id']; print('VERSION', v['attributes']['versionString'], v['attributes']['appStoreState'])
    b = [x for x in get(f'/v1/builds?filter[app]={aid}&sort=-uploadedDate&limit=10')['data'] if x['attributes']['processingState'] == 'VALID'][0]
    print('DERNIER BUILD', b['attributes']['version'], b['id'])
    patch('builds', b['id'], {'usesNonExemptEncryption': False})
    r = req('PATCH', f'/v1/appStoreVersions/{vid}/relationships/build', json={'data': {'type': 'builds', 'id': b['id']}})
    print('BUILD ATTACHE', r is not None)
    gid = get(f'/v1/apps/{aid}/subscriptionGroups')['data'][0]['id']
    for sub in get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data']:
        if sub['attributes']['productId'] == 'easycards_vip_monthly':
            for sl in get(f"/v1/subscriptions/{sub['id']}/subscriptionLocalizations")['data']:
                patch('subscriptionLocalizations', sl['id'], {'description': '5 parties gratuites par jour, +50 % de récompenses'})
        print('ABO', sub['attributes']['productId'], sub['attributes'].get('state'))
    vb = get(f'/v1/appStoreVersions/{vid}/build')
    print('BUILD DE LA VERSION', (vb or {}).get('data', {}).get('attributes', {}).get('version'))

def vipdesc():
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    gid = get(f'/v1/apps/{aid}/subscriptionGroups')['data'][0]['id']
    for sub in get(f'/v1/subscriptionGroups/{gid}/subscriptions')['data']:
        if sub['attributes']['productId'] == 'easycards_vip_monthly':
            for sl in get(f"/v1/subscriptions/{sub['id']}/subscriptionLocalizations")['data']:
                print('AVANT', sl['attributes'].get('description'))
                patch('subscriptionLocalizations', sl['id'], {'description': '5 parties gratuites par jour, +50 % de récompenses'})

def testeurs():
    aid = get('/v1/apps?filter[bundleId]=fr.cartes.simples')['data'][0]['id']
    r = get(f'/v1/betaTesters?filter[apps]={aid}&limit=200&fields[betaTesters]=firstName,lastName,email,inviteType,state')
    for t in (r or {}).get('data', []):
        a = t['attributes']
        nom = ((a.get('firstName') or '') + ' ' + (a.get('lastName') or '')).strip()
        print('TESTEUR', nom or '-', '|', a.get('email') or '(lien public, email masque)', '|', a.get('inviteType'), '|', a.get('state'))
    print('TOTAL', len((r or {}).get('data', [])))

if __name__ == '__main__':
    {'status': status, 'apply': apply, 'vip': vip, 'shots': shots, 'prep': prep, 'parties': parties, 'grille': grille, 'testflight': testflight, 'etat': etat, 'vipan': vipan, 'renvoi': renvoi, 'vipdesc': vipdesc, 'testeurs': testeurs, 'cadeaux': cadeaux}[sys.argv[1] if len(sys.argv) > 1 else 'status']()
