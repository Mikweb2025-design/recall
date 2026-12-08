import json, os, sys, re
from playwright.sync_api import sync_playwright
PORT=os.environ.get('NCPORT','8135')
BASE=f'http://localhost:{PORT}'
PASS='Test-pass-12345'
APPP='Admin-pass-123'
def login(browser, user, pw=PASS, **kw):
    ctx=browser.new_context(base_url=BASE, **kw)
    p=ctx.new_page()
    p.goto('/login')
    p.fill('input[name=user]',user); p.fill('input[name=password]',pw)
    p.click('button[type=submit]')
    p.wait_for_url(re.compile(r'/(apps|index.php/apps)/'), timeout=60000)
    return ctx
def token(page):
    return page.evaluate("document.head.dataset.requesttoken || (window.OC&&OC.requestToken)")
def api(ctx, method, path, data=None, status=False):
    # direct API calls with the app's request token read from standalone page
    tok = getattr(ctx,'_rt',None)
    if tok is None:
        r=ctx.request.get('/index.php/apps/recall/')
        m=re.search(r'data-request-token="([^"]+)"', r.text())
        tok=m.group(1); ctx._rt=tok
    hdr={'requesttoken':tok,'OCS-APIREQUEST':'true','Content-Type':'application/json'}
    fn=getattr(ctx.request,method.lower())
    kw={'headers':hdr}
    if data is not None: kw['data']=json.dumps(data)
    r=fn('/index.php/apps/recall'+path, **kw)
    try: j=r.json()
    except Exception: j=r.text()[:200]
    return (r.status, j) if status else j
