from h import *
routes=['/','/review','/play','/library','/classes','/stats','/settings','/import','/admin','/live','/achievements','/app']
JS="""()=>{const out={overflow:document.documentElement.scrollWidth>window.innerWidth+1,unnamed:[],noalt:0,small:0};
document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]').forEach(e=>{
 if(e.offsetParent===null)return; const name=(e.getAttribute('aria-label')||e.innerText||e.getAttribute('title')||e.getAttribute('placeholder')||'').trim();
 let lab=false; if(e.id&&document.querySelector('label[for="'+e.id+'"]'))lab=true; if(e.closest('label'))lab=true; if(e.getAttribute('aria-labelledby'))lab=true;
 if(!name&&!lab) out.unnamed.push(e.tagName+'.'+(e.className||'').toString().slice(0,40)+(e.type?'['+e.type+']':''));
 const r=e.getBoundingClientRect(); if((e.tagName==='BUTTON'||e.tagName==='A')&&(r.width<24||r.height<24)&&r.width>0)out.small++;});
document.querySelectorAll('img').forEach(i=>{if(!i.hasAttribute('alt'))out.noalt++});
out.h1=document.querySelectorAll('h1').length; out.main=document.querySelectorAll('main,[role=main]').length; return out}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for scheme in ['light','dark']:
        for w,h in [(1280,800),(768,1024),(390,844)]:
            ctx=login(b,'alice',viewport={'width':w,'height':h},color_scheme=scheme); pg=ctx.new_page(); errs=[]
            pg.on('console', lambda m: errs.append(m.text[:100]) if m.type in('error','warning') else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
            for r in routes:
                pg.goto('/index.php/apps/recall/#'+r); pg.wait_for_timeout(700)
                if pg.locator('.rc-overlay button').count(): pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
                o=pg.evaluate(JS)
                bad=[]
                if o['overflow']: bad.append('H-OVERFLOW')
                if o['unnamed']: bad.append('unnamed:'+str(o['unnamed'][:4]))
                if o['noalt']: bad.append('noalt%d'%o['noalt'])
                if o['small']: bad.append('small%d'%o['small'])
                if bad or r in('/','/stats') : print(scheme,w,r,bad,'h1=%d main=%d'%(o['h1'],o['main']))
                if r in('/','/stats','/review','/play','/classes') : pg.screenshot(path=f'r_{scheme}_{w}_{r.strip("/") or "home"}.png')
            print(scheme,w,'ERRS',sorted(set(errs))[:5])
            ctx.close()
