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

if __name__ == '__main__':
    {'status': status}[sys.argv[1] if len(sys.argv) > 1 else 'status']()
