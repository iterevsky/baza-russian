"""Проверка ввода, самостоятельной работы, маршрута и кэша на одноразовом профиле."""
import os,json,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server="""import {createAppServer} from './scripts/serve.mjs';
const s=await createAppServer();s.listen(0,'127.0.0.1',()=>console.log(s.address().port))"""
def node(src):
 return json.loads(subprocess.check_output(['node','--input-type=module','-e',src],cwd=root))
ids=node("""import {loadRoute} from './scripts/audit-route.mjs';
console.log(JSON.stringify((await loadRoute()).model.path.map(l=>l.id)))""")
def test(b,url,wide):
 errors=[]
 context=b.new_context(viewport={'width':390,'height':820},permissions=['clipboard-read','clipboard-write'])
 t=context.new_page()
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(25000)
 l=t.locator
 def idle():
  t.wait_for_function('()=>!document.querySelector("main[aria-busy]")')
  assert not l('#rejected55').count(),l('main').inner_text()[:180]
 def data():
  idle()
  return t.evaluate('JSON.parse(localStorage.getItem("baza-russian-guided-v55"))?.progress')
 def page(h,sel):
  t.evaluate('h=>location.hash=h',h);l(sel).first.wait_for();idle()
 def click(s):
  l(s).click()
  idle()
 def fits():
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(t.url,t.viewport_size)
 t.goto(url,timeout=30000);l('#begin00').wait_for()
 print('Chromium',b.version,l('html').get_attribute('data-release'))
 assert l('#begin00').get_attribute('href')=='#intro/1' and data()==None
 assert l('.toc55 a').count()==8
 t.keyboard.press('Tab');t.keyboard.press('Shift+Tab')
 l('#begin00').press('Enter')
 for n,correct in enumerate([1,2,0,2,1,0,2,1],1):
  t.wait_for_function('n=>document.querySelector(".start55>.over54")?.textContent.includes("00."+n)',arg=n)
  assert not l('#review55').inner_text().strip()
  wrong=(correct+1)%3
  l('[data-intro="%d"]'%wrong).press('Enter')
  idle()
  assert 'Попробуйте' in l('#review55').inner_text()
  assert t.evaluate("document.activeElement.id")=='review55'
  click('#retry55')
  click('[data-intro="%d"]'%correct)
  r=data()['intro']['parts'][str(n)]
  assert r=={'first':wrong,'last':correct,'attempts':2,'solved':True},r
  assert not data()['last']
  fits()
  if n==4:
   t.reload();l('#review55').wait_for()
   assert data()['intro']['parts']['4']==r
  click('.start55 nav.lesson-tail .primary')
 l('#theory55').wait_for()
 assert data()['last']['id']==ids[0]
 print('00.1–00.8 · ошибка, разбор, повтор, правильный выбор, первая попытка и отдельная позиция · OK')
 assert 'пятниц' not in l('#theory55').inner_text()
 assert not l('#explain54').is_visible()
 click('#practice55')
 for k in (1,2):
  click('[data-study="%s"]'%k)
  assert l('#first-notice55').is_visible() and not l('#explain54').is_visible()
 click('[data-guess54="0"]');click('[data-guess54="2"]')
 click('#start-writing');click('#compare')
 assert not l('#comparison').is_visible()
 l('#draft').fill('Я не знаю');click('#compare');assert not l('#comparison').is_visible()
 draft='Ремонт закончится в сентябре. После него откроют курсы. Другой вариант — курсы откроют в сентябре, когда ремонт уже завершится.'
 l('#draft').fill(draft);idle()
 t.reload();l('#draft').wait_for()
 assert l('#draft').input_value()==draft
 assert data()['items'][ids[0]]['inquiry']['firstChoice']==0
 click('#compare');l('#check52').select_option('0')
 l('#comment52').fill('В первом варианте я назвал месяц окончания ремонта. Во втором я указал месяц открытия курсов.')
 click('[data-sign]');click('[data-study="1"]')
 click('[data-choice="0"]');l('#choice-feedback').wait_for()
 assert 'пятницу' in l('#choice-feedback').inner_text()
 assert t.evaluate("document.activeElement.id")=='choice-feedback'
 click('#try-again');click('[data-choice="1"]');click('#next-task');click('[data-choice="0"]')
 click('[data-study="4"]')
 assert not l('#next').count()
 click('[data-needed="transfer"]')
 l('#transfer-in-0').fill('вторник');l('#transfer-in-1').fill('вторник')
 click('#transfer-controls [type=submit]')
 assert l('#transfer-in-0').get_attribute('aria-invalid')=='true'
 l('#transfer-in-0').fill('В понедельник')
 click('#transfer-controls [type=submit]')
 if l('#transfer-in-0').get_attribute('aria-invalid')=='true':
  raise AssertionError(l('#transfer-outcome').inner_text())
 click('[data-part="apply"]')
 l('#idea52').fill('В среду приняли решение. О дате самого осмотра ничего не сказано.')
 click('[data-reveal]');click('[data-pick="1"]');click('[data-part="proof"]')
 submit='#proof53 [data-do=submit]'
 click(submit)
 assert l('#proof53 .message').inner_text() and not l('#proof53 [data-do=show]').count()
 l('#result53-0').fill('вторник');click(submit)
 l('#result53-1').fill('на');l('#idea53').fill('Я заметил первый день недели и решил, что зал нужен сразу.')
 click(submit)
 assert l('#result53-0').get_attribute('aria-invalid')=='true'
 assert not data()['proofs']['1'][0]['time']
 l('#result53-0').fill('Субботу.');click(submit)
 l('#note53').fill('Во вторник договорились. Предлог на указывает на новую дату самой репетиции.')
 click(submit);click('[data-study="4"]')
 l('#next').wait_for()
 x=data()
 assert x['proofs']['1'][0]['first']==['вторник','на'] and x['proofs']['1'][0]['time']
 assert x['items'][ids[0]]['inquiry']['first']==draft
 print('Урок 1 · самостоятельный текст, комментарий, выбор без зачёта урока, перенос с ошибкой, новый пример и исправление · OK')
 click('#next')
 t.wait_for_function("id=>location.hash==='#'+id",arg=ids[1])
 l('#draft').fill('Слово «ты» выделяется голосом, если надо уточнить получателя.')
 saved=data()['last']
 page('#intro/5','.start55')
 assert data()['last']==saved
 page('#program','.toc55');assert l('.toc55 a').count()==8
 page('#view/'+ids[41],'.guide55 summary')
 rule=l('#theory55').inner_text().lower()
 assert all(w in rule for w in ['согласование','управление','примыкание','главное','зависимое'])
 assert not data()['mentor']
 click('.guide55 summary');assert not data()['mentor']
 for i,name in enumerate(['Базыч','Базье']):
  click('[data-guide="%d"]'%i);click('#copy55')
  v=t.evaluate('navigator.clipboard.readText()')
  assert name in v and 'Урок 42' in v and 'Не давай ответа' in v and 'афиш' not in v and draft not in v
 assert data()['mentor']=={'42':True} and data()['last']==saved
 click('#back-current');l('#draft').wait_for()
 assert l('#draft').input_value().startswith('Слово')
 print('Отдельные закладки, возврат к работе, два запроса и реальный буфер обмена без текста ученика · OK')
 page('#data','#export')
 with t.expect_download() as download:click('#export')
 f=download.value.path()
 other=b.new_context(service_workers='block')
 t2=other.new_page();t2.goto(url+'#data');t2.wait_for_selector('#import')
 t2.on('dialog',lambda d:d.accept())
 t2.locator('#import').set_input_files(f)
 t2.wait_for_function('()=>document.querySelector("#file-message").innerText.includes("восстановлен")')
 assert t2.evaluate('JSON.parse(localStorage["baza-russian-guided-v55"]).progress')==data()
 other.close()
 print('Передача в чистый профиль · совпадают все данные маршрута, введение, помощь и первый ответ · OK')
 t.wait_for_function("""()=>document.querySelector('#offline-status').textContent.includes('готова')""",timeout=150000)
 print('Автономный пакет установлен');context.set_offline(True)
 t.reload()
 l('#export').wait_for()
 page('#intro/7','.start55')
 assert 'Верно' in l('#review55').inner_text()
 page('#view/'+ids[8],'#theory55')
 assert t.evaluate("!!navigator.serviceWorker.controller");print('Автономная перезагрузка подтверждена')
 media=t.evaluate("""async()=>{const m=new Audio('./content/sound/w01.mp3');try{await Promise.race([m.play(),new Promise((_,reject)=>setTimeout(()=>reject('audiotimeout'),8000))]);await new Promise(r=>setTimeout(r,220));let v=m.currentTime;m.pause();return v}catch(e){return String(e)}}""")
 assert isinstance(media,(float,int)) and media>0,media
 page('#search','#find');l('#find').fill('лесница');click('[data-result] >> nth=0')
 l('#found-passage').wait_for()
 assert 'Лестница.' in l('#found-passage').inner_text()
 assert data()['last']==saved
 page('#view/'+ids[41],'#theory55')
 pdf=t.pdf(format='A4')
 assert pdf.startswith(b'%PDF-') and len(pdf)>8000
 print('Без сети · reload, введение, MP3, поиск, открытие, печать Chromium · OK')
 context.set_offline(False)
 t.set_default_timeout(90000)
 # Проверка видимого содержимого страницы, включая положение относительно первого действия.
 if wide:
  for w in [320,360,390,768,1024,1440]:
   t.set_viewport_size({'width':w,'height':810})
   for mode in ['light','dark']:
    if l('html').get_attribute('data-theme')!=mode:click('#theme')
    issues=t.evaluate("""async ids=>{
      let errors=[];
      for(const [idx,id] of ids.entries()){
       const n=idx+1,route='#view/'+id;
       if(location.hash!==route)await new Promise(resolve=>{window.addEventListener('hashchange',resolve,{once:true});location.hash=route});
       const a=document.querySelector('#theory55'),task=document.querySelector('#lesson-task');
       if(!document.querySelector('.breadcrumb54')?.innerText.includes('Урок '+n+' из ')||!a||!a.offsetHeight||
        !a.querySelector('blockquote')?.innerText.trim()||!a.querySelector('li')?.innerText.trim()||
        !a.querySelector('.principle55')?.innerText.trim()||a.getBoundingClientRect().bottom>task.getBoundingClientRect().top+1||
        document.documentElement.scrollWidth>innerWidth||document.querySelector('#comparison:not([hidden])')?.getClientRects().length&&n!==1) errors.push([n,innerWidth,document.documentElement.scrollWidth]);
      }
      return errors
    }""",ids)
    assert not issues,issues
    for h,selector in [('#','#begin00,#return55'),('#program','.toc55'),('#journal','.toc55'),('#data','#scope55')]+[('#intro/'+str(n),'.start55') for n in range(1,9)]:
     page(h,selector);t.wait_for_function("h=>document.querySelector('.start55>.over54')?.innerText.includes('00.'+h.slice(-1))" if 'intro' in h else "h=>document.body.dataset.page===(h.slice(1)||'home')",arg=h)
     idle();fits()
    print(w,mode,'· 170 страниц и 12 экранов · OK')
  t.evaluate("document.documentElement.style.fontSize='125%'")
  for h,sel in [('#intro/4','.start55'),('#view/'+ids[41],'#theory55'),('#program','.sections54')]:
   page(h,sel);fits()
 assert not errors,errors
 print('Ошибки страницы',len(errors))
 context.close()
if __name__=='__main__':
 if not __debug__:sys.exit('Запуск без -O')
 with subprocess.Popen(['node','--input-type=module','-e',server],cwd=root,stdout=subprocess.PIPE) as proc:
  try:
   url='http://127.0.0.1:'+proc.stdout.readline().decode().strip()+'/'
   with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    test(b,url,'--all' in sys.argv)
    b.close()
  finally:proc.terminate()
