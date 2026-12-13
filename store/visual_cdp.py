"""Pilote l'appli installee sur l'emulateur Android (vraie TWA dans Chrome) via le debogage a distance,
prend des captures d'ecran reelles (adb screencap) et un rapport JSON de ce que l'appli charge."""
import json, subprocess, time, urllib.request, sys
import websocket

def adb(*a, out=None):
    if out:
        with open(out, 'wb') as f: subprocess.run(['adb', *a], stdout=f)
    else: subprocess.run(['adb', *a])
def shot(name):
    print('capture', name, flush=True); adb('exec-out', 'screencap', '-p', out=f'out/{name}.png')

subprocess.run(['adb', 'forward', 'tcp:9222', 'localabstract:chrome_devtools_remote'])
page = None
for i in range(20):
    try:
        L = json.load(urllib.request.urlopen('http://localhost:9222/json', timeout=5))
        page = next((p for p in L if 'simplycard' in p.get('url', '') and p.get('type') == 'page'), None)
        if page: break
    except Exception as e: print('attente devtools', e)
    time.sleep(2)
if not page:
    print('page introuvable'); shot('99_pas_de_page'); sys.exit(1)
print('page', page.get('url')); ws = websocket.create_connection(page['webSocketDebuggerUrl'], timeout=30, suppress_origin=True)
N = [0]
def ev(js):
    N[0] += 1
    ws.send(json.dumps({'id': N[0], 'method': 'Runtime.evaluate', 'params': {'expression': js, 'returnByValue': True, 'awaitPromise': True}}))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == N[0]: return (m.get('result', {}).get('result') or {}).get('value')
R = {}
INFO = '''(()=>{const c=document.querySelector("#hand .card"),d=document.getElementById("deco");return {ver:window.EC_VER,url:location.href,ua:navigator.userAgent,vw:innerWidth,vh:innerHeight,dpr:devicePixelRatio,
 chatBtn:!!document.querySelector('[data-lv="4"]'),defi:!!document.getElementById("ec_cat"),
 bodyBg:getComputedStyle(document.body).backgroundColor,boxBg:(document.querySelector("#modal .box")?getComputedStyle(document.querySelector("#modal .box")).backgroundImage.slice(0,90):null),
 card:c?[c.offsetWidth,getComputedStyle(c).borderTopLeftRadius]:null,
 deco:d?[getComputedStyle(d).display,d.style.backgroundImage,JSON.stringify(d.getBoundingClientRect())]:null,
 bgImgs:[...document.querySelectorAll("*")].filter(e=>getComputedStyle(e).backgroundImage.includes("url(")).map(e=>e.id||e.className||e.tagName),
 theme:(window.SC_CORE&&window.SC_CORE.theme())}})()'''
time.sleep(3)
shot('01_accueil'); R['accueil'] = ev(INFO)
ev('window.scrollTo(0,0);document.querySelector("#modal .box").scrollTop=400'); time.sleep(1); shot('02_accueil_bas')
# partie au niveau Chat, fond nuit
ev('document.querySelector("[data-lv=\\"4\\"]")&&document.querySelector("[data-lv=\\"4\\"]").click();document.querySelector("[data-m=\\"belote\\"]").click();document.querySelector("#m_go").click()')
time.sleep(6); shot('03_belote_nuit'); R['belote_nuit'] = ev(INFO)
# fond foret (acces complet) : enregistrement video pour voir s'il saute
ev('localStorage.setItem("ec_dev","1");const o=JSON.parse(localStorage.getItem("atout")||"{}");o.theme="foret";o.lvl=2;localStorage.setItem("atout",JSON.stringify(o));location.reload()')
time.sleep(1)
rec = subprocess.Popen(['adb', 'shell', 'screenrecord', '--time-limit', '20', '/sdcard/r.mp4'])
time.sleep(6); shot('04_accueil_foret'); R['accueil_foret'] = ev(INFO)
ev('document.querySelector("[data-m=\\"belote\\"]").click();document.querySelector("#m_go").click()')
time.sleep(1.5); shot('05_belote_foret_a'); time.sleep(3); shot('06_belote_foret_b'); R['belote_foret'] = ev(INFO)
ev('document.querySelector("header .logo").click()'); time.sleep(2); shot('07_profil'); R['profil'] = ev(INFO)
rec.wait(timeout=40); adb('pull', '/sdcard/r.mp4', 'out/video.mp4')
json.dump(R, open('out/rapport.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(R, indent=1, ensure_ascii=False))
