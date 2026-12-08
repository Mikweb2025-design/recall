from h import *
res=[]
def chk(n,c,e=''):
    print(('OK   ' if c else 'FAIL ')+n,'' if c else e); res.append((n,c))
with sync_playwright() as p:
    b=p.chromium.launch()
    al=login(b,'alice'); bo=login(b,'bob',viewport={'width':390,'height':844})
    decks=api(al,'GET','/api/decks'); did=[d for d in decks if d['title']=='Live QA'][-1]['id']
    api(al,'POST',f'/api/decks/{did}/shares',{'kind':'group','target':'klasse7a','role':'learn'})
    pg=bo.new_page(); errs=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'/index.php/apps/recall/#/review/{did}'); pg.wait_for_timeout(2500)
    sw=pg.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)"); chk('service worker registered',sw>=1,sw)
    before=api(bo,'GET',f'/api/review/summary?deck={did}')['reviews']
    bo.set_offline(True); pg.wait_for_timeout(800)
    pg.screenshot(path='o_offline.png')
    for k in ['3','3','4']:
        pg.keyboard.press('Space'); pg.wait_for_timeout(400); pg.keyboard.press(k); pg.wait_for_timeout(900)
    pg.screenshot(path='o_offline2.png')
    q=pg.evaluate("""new Promise(res=>{const r=indexedDB.databases?indexedDB.databases():Promise.resolve([]);r.then(async dbs=>{res(dbs.map(d=>d.name))})})""")
    print('dbs',q)
    mid=0
    try: mid=bo.request.get('/index.php/apps/recall/api/review/summary?deck=%d'%did,headers={'OCS-APIREQUEST':'true'}).status
    except Exception as e: mid='offline-ok'
    print('server unreachable while offline:',mid)
    bo.set_offline(False); pg.wait_for_timeout(6000)
    after=api(bo,'GET',f'/api/review/summary?deck={did}')['reviews']
    chk('3 offline answers synced exactly once',after-before==3,(before,after))
    pg.reload(); pg.wait_for_timeout(5000)
    after2=api(bo,'GET',f'/api/review/summary?deck={did}')['reviews']
    chk('no duplicates after reload',after2==after,(after,after2))
    pg.screenshot(path='o_online.png')
    print(errs); print('FAILS',[n for n,c in res if not c])
