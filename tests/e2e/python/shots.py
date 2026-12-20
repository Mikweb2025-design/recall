from h import *
import json, sys
S=json.load(open('seed.json')); ids=S['ids']; cid=S['class']
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','docs','screenshots','raw')
os.makedirs(OUT,exist_ok=True)
def clean(pg):
    for _ in range(3):
        if pg.locator('.rc-overlay button').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('canvas.rc-confetti').forEach(e=>e.remove());document.querySelectorAll('.rc-pwabanner,.rc-toasts,[class*=pwabanner]').forEach(e=>e.remove())")
with sync_playwright() as p:
    b=p.chromium.launch()
    VP={'width':1280,'height':800}
    le=login(b,'lena',viewport=VP); pg=le.new_page()
    # dismiss pwa banner persistently
    pg.add_init_script("try{localStorage.setItem('rc.pwa.dismissed',String(Date.now()))}catch(e){}")
    pg.goto('/index.php/apps/recall/#/'); pg.wait_for_timeout(2500); clean(pg); pg.screenshot(path=f'{OUT}/1-home.png')
    pg.goto(f'/index.php/apps/recall/#/deck/{ids["cap"]}'); pg.wait_for_timeout(1800); clean(pg); pg.screenshot(path=f'{OUT}/2-deck.png')
    pg.goto('/index.php/apps/recall/#/stats'); pg.wait_for_timeout(2500); clean(pg); pg.screenshot(path=f'{OUT}/3-stats.png')
    pg.goto('/index.php/apps/recall/#/exam'); pg.wait_for_timeout(3000); clean(pg); pg.screenshot(path=f'{OUT}/6-exam.png')
    pg.goto(f'/index.php/apps/recall/#/review/{ids["cap"]}'); pg.wait_for_timeout(1500); pg.keyboard.press('Space'); pg.wait_for_timeout(900); clean(pg); pg.screenshot(path=f'{OUT}/0-review.png')
    we=login(b,'weber',viewport=VP); pw=we.new_page()
    pw.add_init_script("try{localStorage.setItem('rc.pwa.dismissed',String(Date.now()))}catch(e){}")
    pw.goto(f'/index.php/apps/recall/#/classes/{cid}'); pw.wait_for_timeout(2500); clean(pw); pw.screenshot(path=f'{OUT}/4-class.png')
    pw.goto('/index.php/apps/recall/#/classes'); pw.wait_for_timeout(2000); clean(pw); pw.screenshot(path=f'{OUT}/4b-classes.png')
    pw.goto('/index.php/apps/recall/#/'); pw.wait_for_timeout(2000); clean(pw); pw.screenshot(path=f'{OUT}/4c-teacher-home.png')
