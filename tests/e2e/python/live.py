from h import *
res=[]
def chk(n,c,e=''):
    print(('OK   ' if c else 'FAIL ')+n,'' if c else e); res.append((n,c))
cap=['Paris','Rom','Madrid','Berlin','Wien','Bern','Lissabon','Prag']; co=['Frankreich','Italien','Spanien','Deutschland','Österreich','Schweiz','Portugal','Tschechien']
with sync_playwright() as p:
    b=p.chromium.launch()
    al=login(b,'alice',viewport={'width':1280,'height':800}); bo=login(b,'bob',viewport={'width':390,'height':844},is_mobile=True,has_touch=True); ca=login(b,'carol',viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    d=api(al,'POST','/api/decks',{'title':'Live QA'}); did=d['id']
    for c,l in zip(cap,co): api(al,'POST',f'/api/decks/{did}/cards',{'front':'Hauptstadt von '+l+'?','back':c})
    st,lv=api(al,'POST','/api/live',{'deckId':did,'questions':3,'seconds':15},status=True); code=lv['code']; chk('live created',st==201,lv)
    ph=al.new_page(); pb=bo.new_page(); pc=ca.new_page(); errs=[]
    for pg,n in((ph,'host'),(pb,'bob'),(pc,'carol')):
        pg.on('console', lambda m,n=n: errs.append((n,m.text)) if m.type in('error','warning') else None)
        pg.on('pageerror', lambda e,n=n: errs.append((n,'PAGEERR '+str(e))))
    ph.goto(f'/index.php/apps/recall/#/live/host/{code}'); ph.wait_for_timeout(1500)
    for pg,nick in((pb,'<img src=x onerror=window.__xss=1>'),(pc,'Caro')):
        pg.goto(f'/index.php/apps/recall/#/live'); pg.wait_for_timeout(1000)
        pg.fill('input',code) if pg.locator('input').count() else None
        pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
        pg.screenshot(path=f'l_join_{nick[:3]}.png')
        inp=pg.locator('input[name=nick]')
        if inp.count(): inp.fill(nick); pg.locator('form button').first.click(); pg.wait_for_timeout(1000)
    ph.wait_for_timeout(1500); ph.screenshot(path='l_host_lobby.png'); pb.screenshot(path='l_bob_lobby.png')
    chk('xss nick inert',pb.evaluate('window.__xss||0')==0 and ph.evaluate('window.__xss||0')==0)
    chk('2 players in lobby',api(al,'GET',f'/api/live/{code}')['players']==2)
    ph.locator('[data-start]').click(); 
    for rnd in range(3):
        pb.wait_for_timeout(4500)
        pb.screenshot(path=f'l_bob_q{rnd}.png') if rnd<2 else None
        opts=pb.locator('button.rc-lv-opt, [data-choice], .rc-lv-option')
        n=opts.count()
        if rnd==0: chk('answer buttons visible',n>=2,n)
        if n:
            opts.nth(0).click(); 
        oc=pc.locator('button.rc-lv-opt, [data-choice], .rc-lv-option')
        if oc.count(): oc.nth(1).click()
        pb.wait_for_timeout(2500)
        pb.screenshot(path=f'l_bob_r{rnd}.png') if rnd<2 else None
        if rnd==0: ph.screenshot(path='l_host_reveal.png')
        nxt=ph.locator('[data-next]')
        if nxt.count(): nxt.first.click()
        else: print('no next button on host at round',rnd)
        ph.wait_for_timeout(500)
    pb.wait_for_timeout(2000); pb.screenshot(path='l_bob_end.png'); ph.screenshot(path='l_host_end.png')
    g=api(al,'GET',f'/api/live/{code}'); chk('quiz finished',g['state']=='finished',g['state'])
    chk('leaderboard has 2',len(g['leaderboard'])==2)
    print(errs); print('FAILS',[n for n,c in res if not c])
