from h import *
import json
S=json.load(open('seed.json')); ids=S['ids']; cid=S['class']
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','docs','screenshots','raw')
def clean(pg):
    for _ in range(3):
        if pg.locator('.rc-overlay button').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('canvas.rc-confetti,.rc-pwabanner,.rc-toasts').forEach(e=>e.remove())")
with sync_playwright() as p:
    b=p.chromium.launch()
    VP={'width':1280,'height':800}; MV={'width':390,'height':760}
    we=login(b,'weber',viewport=VP); pw=we.new_page(); pw.add_init_script("try{localStorage.setItem('rc.pwa.dismissed',String(Date.now()))}catch(e){}")
    pw.goto(f'/index.php/apps/recall/#/classes/{cid}'); pw.wait_for_timeout(2500); clean(pw)
    pw.evaluate("window.scrollTo(0, 880*1.0)"); pw.wait_for_timeout(500)
    pw.evaluate("(()=>{const h=[...document.querySelectorAll('h2,h3')].find(e=>/This week in class/i.test(e.textContent)); if(h) h.scrollIntoView({block:'start'}); window.scrollBy(0,-20)})()"); pw.wait_for_timeout(400); clean(pw)
    pw.screenshot(path=f'{OUT}/4-class.png')
    # live quiz
    st,lv=api(we,'POST','/api/live',{'deckId':ids['cap'],'classId':cid,'questions':5,'seconds':25},status=True); code=lv['code']; print(st,code)
    users=['lena','mia','jonas']; pages={}
    for u in users:
        cx=login(b,u,viewport=MV,is_mobile=True,has_touch=True,device_scale_factor=2); pg=cx.new_page(); pg.add_init_script("try{localStorage.setItem('rc.pwa.dismissed',String(Date.now()))}catch(e){}")
        pg.goto(f'/index.php/apps/recall/#/live/{code}'); pg.wait_for_timeout(1500)
        inp=pg.locator('input[name=nick]')
        if inp.count(): inp.fill({'lena':'Lena','mia':'Mia','jonas':'Jonas'}[u]); pg.locator('form button').first.click()
        pages[u]=pg
    pw.goto(f'/index.php/apps/recall/#/live/host/{code}'); pw.wait_for_timeout(1500)
    pw.locator('[data-start]').click(); pw.wait_for_timeout(5000)
    pages['lena'].screenshot(path=f'{OUT}/5a-live.png')
    # answer: mia correct (can't know) -> click first option
    for u in users:
        o=pages[u].locator('button.rc-lv-opt, [data-choice], .rc-lv-option')
        if o.count(): o.nth({'lena':1,'mia':0,'jonas':2}[u]).click()
    pages['lena'].wait_for_timeout(2500); pages['lena'].screenshot(path=f'{OUT}/5b-live-reveal.png')
    # game
    cx=login(b,'lena',viewport=MV,is_mobile=True,has_touch=True,device_scale_factor=2); g=cx.new_page(); g.add_init_script("try{localStorage.setItem('rc.pwa.dismissed',String(Date.now()))}catch(e){}")
    g.goto(f'/index.php/apps/recall/#/play/memory/{ids["cap"]}'); g.wait_for_timeout(2000)
    cards=g.locator('main button')
    for i in (1,2,3,5): 
        try: cards.nth(i).click(timeout=800); g.wait_for_timeout(300)
        except Exception: pass
    clean(g); g.screenshot(path=f'{OUT}/5c-game.png')
