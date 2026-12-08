import subprocess, random, datetime, json
from h import *
random.seed(7)
def occ(*a, env=None):
    cmd=['docker','exec']+(['-e',env] if env else [])+['-u','www-data','nc-recall35','php','occ']+list(a)
    return subprocess.run(cmd,capture_output=True,text=True).stdout.strip()
users={'weber':'Ms. Weber','lena':'Lena','jonas':'Jonas','mia':'Mia','noah':'Noah','ida':'Ida'}
for u,n in users.items(): occ('user:add','--password-from-env',f'--display-name={n}',u,env='OC_PASS=Test-pass-12345')
occ('group:add','class-7b')
for u in ['lena','jonas','mia','noah','ida']: occ('group:adduser','class-7b',u)
CAP=[('France','Paris'),('Italy','Rome'),('Spain','Madrid'),('Germany','Berlin'),('Austria','Vienna'),('Switzerland','Bern'),('Portugal','Lisbon'),('Czechia','Prague'),('Poland','Warsaw'),('Hungary','Budapest'),('Greece','Athens'),('Norway','Oslo'),('Sweden','Stockholm'),('Finland','Helsinki'),('Denmark','Copenhagen'),('Ireland','Dublin'),('Belgium','Brussels'),('Netherlands','Amsterdam'),('Croatia','Zagreb'),('Romania','Bucharest')]
BIO=[('Which organelle produces most of the cell’s energy?','Mitochondrion'),('What does the nucleus contain?','DNA (the genetic material)'),('Where does photosynthesis take place?','In the chloroplasts'),('Which structure controls what enters and leaves the cell?','The cell membrane'),('What is the jelly-like substance inside a cell called?','Cytoplasm'),('Which organelles make proteins?','Ribosomes'),('Which cells have a cell wall: plant or animal cells?','Plant cells'),('What is the large water-filled space in plant cells?','The vacuole'),('Which molecule carries the genetic code?','DNA'),('What is the basic unit of life?','The cell')]
SPA=[('the house','la casa'),('the water','el agua'),('the book','el libro'),('the friend','el amigo'),('the school','la escuela'),('good morning','buenos días'),('thank you','gracias'),('please','por favor'),('the dog','el perro'),('the cat','el gato'),('the bread','el pan'),('the city','la ciudad')]
with sync_playwright() as p:
    b=p.chromium.launch()
    adm=login(b,'admin',APPP)
    api(adm,'POST','/api/admin/roles',{'mode':'managed','teacherUsers':['weber'],'teacherGroups':[],'studentGroups':['class-7b'],'student':{'createDecks':True,'import':True,'share':False,'games':True,'liveHost':False,'printQuiz':False}})
    we=login(b,'weber'); 
    ids={}
    for key,title,desc,color,cards,lang in [('cap','Capitals of Europe','Learn the capital of every country.','#0d9488',CAP,'en'),('bio','Cell biology basics','The parts of a cell and what they do.','#7c3aed',BIO,'en'),('spa','Spanish: first words','Everyday words for the first lessons.','#f59e0b',SPA,'en')]:
        d=api(we,'POST','/api/decks',{'title':title,'description':desc,'lang':lang,'color':color,'subject':'erdkunde' if key=='cap' else ('biologie' if key=='bio' else 'spanisch'),'schoolType':'gymnasium','grade':'7'})
        ids[key]=d['id']
        for f,bk in cards:
            front=f'Capital of {f}?' if key=='cap' else f; api(we,'POST',f'/api/decks/{d["id"]}/cards',{'front':front,'back':bk})
    c=api(we,'POST','/api/classes',{'name':'7b Geography','schoolType':'gymnasium','grade':'7','subject':'erdkunde','groupId':'class-7b','settings':{'weeklyGoal':400,'anonymous':False,'board':True}})
    api(we,'POST',f'/api/classes/{c["id"]}/assign',{'deckId':ids['cap'],'share':True})
    api(we,'POST',f'/api/classes/{c["id"]}/assign',{'deckId':ids['bio'],'share':True})
    api(we,'PUT',f'/api/classes/{c["id"]}',{'name':'7b Geography','groupId':'class-7b','topics':[{'title':'Europe: countries and capitals','subject':'erdkunde','deckId':ids['cap'],'due':'2026-12-18','done':False},{'title':'The cell','subject':'biologie','deckId':ids['bio'],'due':'2027-01-12','done':False},{'title':'Rivers of Europe','subject':'erdkunde','done':True}]})
    # Lena gets Spanish via share and works on decks
    api(we,'POST',f'/api/decks/{ids["spa"]}/shares',{'kind':'user','target':'lena','role':'learn'})
    import uuid
    ctxs={u:login(b,u) for u in ['lena','jonas','mia','noah','ida']}
    def study(u,deck,n,good=0.75):
        cx=ctxs[u]; done=0
        nx=api(cx,'GET',f'/api/review/next?deck={deck}')
        while not nx.get('done') and done<n:
            r=random.random(); rating=3 if r<good else (4 if r<good+.08 else (2 if r<good+.14 else 1))
            res=api(cx,'POST','/api/review',{'cardId':nx['card']['id'],'rating':rating,'clientId':uuid.uuid4().hex,'elapsedMs':random.randint(2500,9000)})
            nx=res.get('next') or {'done':True}; done+=1
    study('lena',ids['cap'],14); study('lena',ids['bio'],6); study('lena',ids['spa'],8)
    study('jonas',ids['cap'],12,.6); study('mia',ids['cap'],18,.85); study('noah',ids['cap'],7,.5); study('ida',ids['bio'],9,.7); study('mia',ids['bio'],8,.8)
    json.dump({'ids':ids,'class':c['id']},open('seed.json','w'))
print(open('seed.json').read())
# history for lena (heatmap/streak)
today=datetime.date.today(); rows=[]
for i in range(0,330):
    d=today-datetime.timedelta(days=i)
    if i<14: n=random.randint(12,38)
    else:
        w=d.weekday(); prob=.62 if w<5 else .35
        if 120<i<150: prob=.1
        n=random.randint(6,45) if random.random()<prob else 0
    if n and i>=1: rows.append((d.isoformat(),n,int(n*random.uniform(.68,.92)),max(1,n//4),random.randint(0,6)))
php="$d=new PDO('sqlite:/var/www/html/data/owncloud.db');$d->exec(\"delete from oc_recall_daily where uid='lena' and day<>'%s'\");$s=$d->prepare('insert into oc_recall_daily (uid,day,reviews,correct,minutes,new_cards) values (?,?,?,?,?,?)');foreach(json_decode('%s',true) as $r){$s->execute(['lena',$r[0],$r[1],$r[2],$r[3],$r[4]]);}echo count(json_decode('%s',true));"%(today.isoformat(),json.dumps(rows),json.dumps(rows))
print(subprocess.run(['docker','exec','nc-recall35','php','-r',php],capture_output=True,text=True))
