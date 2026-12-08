from h import *
import io, uuid
R=uuid.uuid4().hex[:8]
fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name, '' if cond else extra)
    if not cond: fails.append(name)
with sync_playwright() as p:
    b=p.chromium.launch()
    adm=login(b,'admin',APPP); al=login(b,'alice'); bo=login(b,'bob'); ca=login(b,'carol'); da=login(b,'dave')
    st,r=api(adm,'POST','/api/admin/roles',{'mode':'managed','teacherUsers':['alice'],'teacherGroups':[],'studentGroups':['klasse7a'],'student':{'createDecks':True,'import':False,'share':False,'games':True,'liveHost':False,'printQuiz':False}},status=True)
    chk('admin saves roles',st==200,r)
    chk('student cannot read admin roles',api(bo,'GET','/api/admin/roles',status=True)[0]==403)
    chk('student cannot save admin roles',api(bo,'POST','/api/admin/roles',{'mode':'open'},status=True)[0]==403)
    chk('student cannot list admin users',api(bo,'GET','/api/admin/users',status=True)[0]==403)
    chk('alice is teacher',api(al,'GET','/api/me')['role']=='teacher')
    # alice deck
    st,d=api(al,'POST','/api/decks',{'title':'Alice private','lang':'de'},status=True); chk('create deck',st==201,d); did=d['id']
    for i in range(6):
        api(al,'POST',f'/api/decks/{did}/cards',{'front':f'Q{i}','back':f'A{i}'})
    cards=api(al,'GET',f'/api/decks/{did}/cards')['cards']; cid=cards[0]['id']
    chk('3 cards',len(cards)==6)
    # outsider access
    for who,n in((bo,'bob'),(da,'dave')):
        for m,pth,dat in [('GET',f'/api/decks/{did}',None),('PUT',f'/api/decks/{did}',{'title':'x'}),('DELETE',f'/api/decks/{did}',None),('POST',f'/api/decks/{did}/restore',None),
              ('GET',f'/api/decks/{did}/cards',None),('POST',f'/api/decks/{did}/cards',{'front':'a','back':'b'}),('PUT',f'/api/cards/{cid}',{'front':'h','back':'h'}),('DELETE',f'/api/cards/{cid}',None),('POST',f'/api/cards/{cid}/suspend',{}),
              ('GET',f'/api/decks/{did}/shares',None),('POST',f'/api/decks/{did}/shares',{'kind':'user','target':n,'role':'edit'}),
              ('GET',f'/api/review/next?deck={did}',None),('POST','/api/review',{'cardId':cid,'rating':3,'clientId':'c-'+n+'-1-'+R}),('GET',f'/api/review/summary?deck={did}',None),
              ('GET',f'/api/decks/{did}/stats',None),('GET',f'/api/decks/{did}/class.csv',None),('POST',f'/api/decks/{did}/quiz',{}),('GET',f'/api/decks/{did}/quiz.pdf',None)]:
            st,r=api(who,m,pth,dat,status=True)
            chk(f'{n} blocked {m} {pth}', st in (403,404), f'{st} {str(r)[:80]}')
    chk('bob deck list excludes',all(x['id']!=did for x in api(bo,'GET','/api/decks')))
    # card still intact
    chk('card intact',api(al,'GET',f'/api/decks/{did}/cards')['cards'][0]['front']=='Q0')
    # share to group learn
    st,r=api(al,'POST',f'/api/decks/{did}/shares',{'kind':'group','target':'klasse7a','role':'learn'},status=True); chk('alice shares group',st in(200,201),r)
    sid=r[0]['id'] if isinstance(r,list) and r else None
    chk('bob reads shared',api(bo,'GET',f'/api/decks/{did}/cards',status=True)[0]==200)
    chk('bob cannot edit learn-share',api(bo,'PUT',f'/api/cards/{cid}',{'front':'h','back':'h'},status=True)[0]==403)
    chk('bob cannot add card learn-share',api(bo,'POST',f'/api/decks/{did}/cards',{'front':'a','back':'b'},status=True)[0]==403)
    chk('bob cannot delete deck',api(bo,'DELETE',f'/api/decks/{did}',status=True)[0]==403)
    chk('bob cannot list shares',api(bo,'GET',f'/api/decks/{did}/shares',status=True)[0]==403)
    chk('bob cannot delete share',api(bo,'DELETE',f'/api/shares/{sid}',status=True)[0]==403)
    chk('bob cannot class csv',api(bo,'GET',f'/api/decks/{did}/class.csv',status=True)[0]==403)
    chk('dave still blocked',api(da,'GET',f'/api/decks/{did}',status=True)[0] in(403,404))
    # reviews: bob answers, alice must not see per-user state of bob
    r=api(bo,'POST','/api/review',{'cardId':cid,'rating':3,'clientId':'bob-c-1-'+R,'elapsedMs':1200}); chk('bob review ok',r.get('ok'),r)
    r2=api(bo,'POST','/api/review',{'cardId':cid,'rating':3,'clientId':'bob-c-1-'+R,'elapsedMs':1200}); chk('idempotent',r2.get('duplicate'),r2)
    r=api(bo,'POST','/api/review',{'cardId':cid,'rating':9,'clientId':'bob-c-2-'+R},status=True); chk('bad rating rejected',r[0]==400,r)
    r=api(bo,'POST','/api/review',{'cardId':999999,'rating':3,'clientId':'bob-c-3-'+R},status=True); chk('unknown card 404',r[0]==404,r)
    cards_alice=api(al,'GET',f'/api/decks/{did}/cards')['cards']
    chk('alice cards state independent of bob',cards_alice[0]['phase']==0,cards_alice[0])
    # share edit with bob as user
    st,r=api(al,'POST',f'/api/decks/{did}/shares',{'kind':'user','target':'bob','role':'edit'},status=True)
    chk('bob can edit via user share',api(bo,'PUT',f'/api/cards/{cid}',{'front':'edited','back':'h'},status=True)[0]==200)
    chk('bob (edit) cannot reshare',api(bo,'POST',f'/api/decks/{did}/shares',{'kind':'user','target':'dave','role':'learn'},status=True)[0]==403)
    chk('bob (edit) cannot delete deck',api(bo,'DELETE',f'/api/decks/{did}',status=True)[0]==403)
    # share target validation
    st,r=api(al,'POST',f'/api/decks/{did}/shares',{'kind':'user','target':'nosuchuser','role':'learn'},status=True); chk('share to nonexistent user rejected',st==400,(st,r))
    st,r=api(al,'POST',f'/api/decks/{did}/shares',{'kind':'group','target':'nosuchgroup','role':'learn'},status=True); chk('share to nonexistent group rejected',st==400,(st,r))
    # share search enumeration by student
    chk('student cannot enumerate share targets',api(bo,'GET','/api/share-targets?q=a',status=True)[0]==403)
    # role enforcement
    chk('student cannot import',api(bo,'POST','/api/import/csv',{},status=True)[0]==403)
    chk('student cannot print quiz',api(bo,'POST',f'/api/decks/{did}/quiz',{},status=True)[0]==403)
    chk('student cannot host live',api(bo,'POST','/api/live',{'deckId':did},status=True)[0]==403)
    chk('student cannot create class',api(bo,'POST','/api/classes',{'name':'x'},status=True)[0]==403)
    chk('student cannot list classes',api(bo,'GET','/api/classes',status=True)[0]==403)
    # classes
    st,c=api(al,'POST','/api/classes',{'name':'7a Mathe','schoolType':'gym','grade':'7','groupId':'klasse7a','subject':'mathe'},status=True); chk('teacher creates class',st==201,c); clid=c['id']
    chk('bob cannot get class',api(bo,'GET',f'/api/classes/{clid}',status=True)[0]==403)
    chk('bob cannot update class',api(bo,'PUT',f'/api/classes/{clid}',{'name':'hack'},status=True)[0]==403)
    chk('bob cannot delete class',api(bo,'DELETE',f'/api/classes/{clid}',status=True)[0]==403)
    chk('bob cannot assign',api(bo,'POST',f'/api/classes/{clid}/assign',{'deckId':did},status=True)[0]==403)
    chk('bob sees class board',api(bo,'GET',f'/api/classes/{clid}/board',status=True)[0]==200)
    bd=api(bo,'GET',f'/api/classes/{clid}/board'); chk('board for student: no hardCards/accuracy',bd['hardCards']==[] and all('accuracy' not in r for r in bd['rows']),bd)
    chk('dave cannot see class board',api(da,'GET',f'/api/classes/{clid}/board',status=True)[0]==404)
    chk('dave cannot see class member',api(da,'GET',f'/api/classes/{clid}/member',status=True)[0]==404)
    chk('alice assigns own deck',api(al,'POST',f'/api/classes/{clid}/assign',{'deckId':did,'share':True},status=True)[0]==200)
    # teacher assign a deck she does not own
    st,d2=api(bo,'POST','/api/decks',{'title':'Bob deck'},status=True)
    chk('teacher cannot assign foreign deck',api(al,'POST',f'/api/classes/{clid}/assign',{'deckId':d2['id']},status=True)[0]==403)
    # other teacher cannot touch alice class: make admin a teacher and try
    chk('other teacher cannot get class',api(adm,'GET',f'/api/classes/{clid}',status=True)[0]==404)
    chk('other teacher cannot delete class',api(adm,'DELETE',f'/api/classes/{clid}',status=True)[0]==404)
    # settings: student cannot become teacher in managed mode
    api(bo,'POST','/api/settings',{'role':'teacher'}); chk('self-declared teacher ignored in managed mode',api(bo,'GET','/api/me')['role']=='student')
    # live
    st,lv=api(al,'POST','/api/live',{'deckId':did,'questions':3,'seconds':20,'classId':clid},status=True); chk('live created',st==201,lv); code=lv['code']
    chk('dave blocked from class live',api(da,'GET',f'/api/live/{code}',status=True)[0] in (403,404,429))
    chk('dave cannot join class live',api(da,'POST',f'/api/live/{code}/join',{'nick':'x'},status=True)[0] in (403,404,429))
    st,r=api(bo,'POST',f'/api/live/{code}/join',{'nick':'Bobby'},status=True); chk('bob joins',st==200,r)
    chk('bob cannot start (host only)',api(bo,'POST',f'/api/live/{code}/next',status=True)[0]==403)
    chk('bob cannot end',api(bo,'POST',f'/api/live/{code}/end',status=True)[0]==403)
    chk('carol cannot join with other class? (is member)',api(ca,'POST',f'/api/live/{code}/join',{'nick':'C'},status=True)[0]==200)
    st,g=api(al,'POST',f'/api/live/{code}/next',status=True); chk('host starts',st==200,g)
    import time; time.sleep(4)
    g=api(bo,'GET',f'/api/live/{code}'); chk('student does not get correct answer during question',g['state']=='question' and 'correct' not in g.get('question',{}),g)
    # live course code leak for non-joined: non-class live
    st,lv2=api(al,'POST','/api/live',{'deckId':did,'questions':3,'seconds':20},status=True); code2=lv2['code']
    api(al,'POST',f'/api/live/{code2}/next')
    time.sleep(4)
    g=api(da,'GET',f'/api/live/{code2}'); chk('non-joined user does not receive question text',not g.get('question'),g)
    # brute force of code
    codes=[f'{i:06d}' for i in range(100000,100060) if f'{i:06d}' not in (code,code2)]
    sts=[api(da,'GET',f'/api/live/{c}',status=True)[0] for c in codes]
    chk('brute force of live codes is rate-limited (429 seen)',429 in sts,set(sts))
    # CSV injection / XSS in quiz title
    st,r=api(al,'GET',f'/api/decks/{did}/quiz.pdf?title=%3Cscript%3Ealert(1)%3C/script%3E&mode=random',status=True)
    chk('quiz print ok',st==200 and '<script>alert' not in str(r),(st,str(r)[:100]))
    # export + purge on dave
    ex=da.request.get('/index.php/apps/recall/api/settings/export',headers={'OCS-APIREQUEST':'true'}); chk('export works',ex.status==200 and json.loads(ex.text())['user']=='dave')
    print('\nFAILS:',fails)
