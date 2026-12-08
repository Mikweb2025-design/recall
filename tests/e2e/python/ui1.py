from h import *
import time, uuid
R=uuid.uuid4().hex[:6]
XSS='<img src=x onerror="window.__xss=1">'
XSS2='"><svg onload=window.__xss=2>'
res=[]
def chk(n,c,e=''):
    print(('OK   ' if c else 'FAIL ')+n,'' if c else e); res.append((n,c))
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=login(b,'alice',viewport={'width':1280,'height':800}); pg=ctx.new_page(); errs=[]
    pg.on('console', lambda m: errs.append((m.type,m.text)) if m.type in('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
    pg.on('response', lambda r: errs.append(('http%d'%r.status,r.url)) if r.status>=400 and 'recall' in r.url else None)
    def G(h):
        pg.goto('/index.php/apps/recall/#'+h); pg.wait_for_timeout(900)
        for _ in range(3):
            if pg.locator('.rc-overlay button').count():
                pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    xss=lambda: pg.evaluate('window.__xss||0')
    # create deck with XSS title
    G('/deck/new'); pg.fill('#rc-deck-title', 'XSS '+XSS); pg.fill('textarea[name=description]', XSS2) if pg.locator('textarea[name=description]').count() else None
    pg.click('button[type=submit]'); pg.wait_for_url('**#/deck/*'); pg.wait_for_timeout(800)
    did=int(re.search(r'#/deck/(\d+)',pg.url).group(1)); chk('deck created via UI',did>0)
    chk('xss title not executed',xss()==0 and pg.locator('img[src=x]').count()==0)
    pg.screenshot(path='u_deck_empty.png')
    # add cards via editor
    G(f'/deck/{did}/edit')
    for i,(f,bk) in enumerate([('Hauptstadt von Frankreich?','Paris'),('2+2','4'),(XSS,XSS2),('**fett** `code`','ok'),('Hauptstadt von Italien?','Rom'),('Hauptstadt von Spanien?','Madrid')]):
        pg.fill('#rc-card-front',f); pg.fill('#rc-card-back',bk)
        pg.click('form button[type=submit]'); pg.wait_for_timeout(700)
        if pg.locator('#rc-card-front').count()==0: G(f'/deck/{did}/edit')
    cards=api(ctx,'GET',f'/api/decks/{did}/cards')['cards']; chk('6 cards via UI',len(cards)==6,len(cards))
    G(f'/deck/{did}'); pg.wait_for_timeout(500); pg.screenshot(path='u_deck.png')
    chk('xss card not executed (deck view)',xss()==0 and pg.locator('img[src=x]').count()==0)
    G(f'/deck/{did}/edit'); pg.wait_for_timeout(800)
    chk('xss card not executed (editor)',xss()==0 and pg.locator('img[src=x]').count()==0)
    # review with keyboard: all four ratings
    G(f'/review/{did}'); pg.wait_for_timeout(1200); pg.screenshot(path='u_review.png')
    done=0
    for k in ['1','2','3','4','3','3']:
        pg.keyboard.press('Space'); pg.wait_for_timeout(400)
        pg.keyboard.press(k); pg.wait_for_timeout(900); done+=1
        if xss(): break
    chk('xss card not executed (review)',xss()==0 and pg.locator('img[src=x]').count()==0)
    s=api(ctx,'GET',f'/api/review/summary?deck={did}'); chk('6 reviews recorded',s['reviews']==6,s)
    pg.screenshot(path='u_review_done.png')
    # cram
    G(f'/review/{did}?cram=1'); pg.wait_for_timeout(1200)
    pg.keyboard.press('Space'); pg.wait_for_timeout(300); pg.keyboard.press('3'); pg.wait_for_timeout(800)
    s2=api(ctx,'GET',f'/api/review/summary?deck={did}'); chk('cram does not record',s2['reviews']==6,s2)
    # stats
    G('/stats'); pg.wait_for_timeout(1200); pg.screenshot(path='u_stats.png')
    G(f'/stats?deck={did}'); pg.wait_for_timeout(1200); pg.screenshot(path='u_stats_deck.png')
    # import CSV
    csvp='/tmp/qa.csv'; open(csvp,'w').write('front;back;tag\nBonjour;Hallo;fr\nMerci;Danke;fr\n"Zeile ""zitiert""";ok;x\n=cmd|x;evil;t\n')
    G('/import'); pg.wait_for_timeout(600)
    pg.set_input_files('input[type=file]',csvp); pg.wait_for_timeout(800); pg.screenshot(path='u_import1.png')
    pg.fill('#rc-import-title','CSV QA '+R); 
    btn=pg.locator('form button[type=submit]').first; btn.click(); pg.wait_for_timeout(1500); pg.screenshot(path='u_import2.png')
    decks=api(ctx,'GET','/api/decks'); csvdeck=[d for d in decks if d['title']=='CSV QA '+R]; chk('csv deck created',len(csvdeck)==1 and csvdeck[0]['cards']>=3,decks and [ (d['title'],d['cards']) for d in decks])
    # anki
    G('/import'); pg.wait_for_timeout(600)
    pg.set_input_files('input[type=file]',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','fixtures','anki','sample-basic.apkg')); pg.wait_for_timeout(800)
    pg.fill('#rc-import-title','Anki QA '+R); pg.locator('form button[type=submit]').first.click(); pg.wait_for_timeout(2500); pg.screenshot(path='u_import3.png')
    decks=api(ctx,'GET','/api/decks'); ak=[d for d in decks if d['title']=='Anki QA '+R]; chk('anki deck created',len(ak)==1 and ak[0]['cards']>0,[(d['title'],d['cards']) for d in decks])
    # views
    for r in ['/classes','/library','/play','/settings','/admin','/live','/achievements']:
        G(r); pg.wait_for_timeout(500); chk('xss clean '+r, xss()==0)
    print('ERRORS',errs)
    print('FAILS',[n for n,c in res if not c])
