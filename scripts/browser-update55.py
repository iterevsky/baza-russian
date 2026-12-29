"""Живое обновление установленного кэша по одному адресу. Запуск с --old ПАПКА_PAYLOAD_5.4.1"""
from pathlib import Path
import argparse,subprocess,os
from playwright.sync_api import sync_playwright
import json
parser=argparse.ArgumentParser()
parser.add_argument('--old',type=Path,required=True)
old=parser.parse_args().old.resolve()
root=Path(__file__).resolve().parents[1]
assert json.loads((old/'package.json').read_text())['version']=='5.4.1'
# Два настоящих обработчика неизменённых каталогов, один временный локальный порт.
code="""import {createAppServer} from './scripts/serve.mjs';
import {createServer} from 'node:http';
let previous=await createAppServer(process.argv[1]),current=await createAppServer(),which=previous;
let s=createServer((req,res)=>which.emit('request',req,res));
process.stdin.on('data',()=>{which=which===current?previous:current;console.log('ready')});
s.listen(0,'127.0.0.1',()=>console.log(s.address().port))"""
proc=subprocess.Popen(['node','--input-type=module','-e',code,str(old)],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
 url='http://127.0.0.1:'+proc.stdout.readline().strip()+'/'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
  ctx=b.new_context()
  page=ctx.new_page()
  page.set_default_timeout(45000)
  lesson='plus.voice-01'
  page.goto(url+'#'+lesson)
  page.locator('#draft').fill('Проверим переход с прежней версии на новой фразе.')
  page.locator('#theme').click()
  page.wait_for_function('()=>document.querySelector("#offline-status").innerText.includes("Автономная версия готова")',timeout=200000)
  page.reload();page.locator('#draft').wait_for()
  assert page.evaluate("!!navigator.serviceWorker.controller")
  oldraw=page.evaluate("localStorage['baza-russian-guided-v53']")
  assert json.loads(oldraw)['last']['id']==lesson
  print(b.version,'· 5.4.1 · первая установка, управление кэшем, запись и перезагрузка · OK')
  proc.stdin.write('1\n');proc.stdin.flush();assert proc.stdout.readline().strip()=='ready'
  page.goto(url+'#data');page.locator('#pwa-check').click()
  def installed(t):
   t.locator('#offline-status').filter(has_text='Обновление готово').wait_for(timeout=240000)
   assert t.evaluate("async()=> (await navigator.serviceWorker.getRegistration()).waiting?.state")=='installed'
   print('Обновление готово, ждет закрытия всех вкладок')
  installed(page)
  assert page.locator('html').get_attribute('data-release')=='5.4.1'
  page.close()
  t=ctx.new_page();t.set_default_timeout(40000)
  t.goto(url)
  t.wait_for_selector('#return55')
  assert t.locator('html').get_attribute('data-release')=='5.5.0'
  t.locator('#return55').click()
  t.locator('#draft').wait_for()
  assert t.locator('#draft').input_value().startswith('Проверим переход')
  assert t.locator('html').get_attribute('data-theme')=='dark'
  assert t.evaluate("localStorage['baza-russian-guided-v53']")==oldraw
  t.wait_for_function('()=>document.querySelector("#offline-status").innerText.includes("Автономная версия готова")',timeout=120000)
  ctx.set_offline(True)
  t.reload();t.locator('#draft').wait_for()
  t.locator('#draft').fill('Меняю только новую копию без сети.')
  t.wait_for_function('()=>!document.querySelector("main[aria-busy]")')
  t.reload();t.locator('#draft').wait_for()
  assert t.locator('#draft').input_value()=='Меняю только новую копию без сети.'
  assert t.evaluate("localStorage['baza-russian-guided-v53']")==oldraw
  print('5.5.0 · обновление по тому же адресу, закладка, тема, черновик, офлайн-запись и исходный ключ 5.4.1 · OK')
  newraw=t.evaluate("localStorage['baza-russian-guided-v55']")
  ctx.set_offline(False)
  proc.stdin.write('2\n');proc.stdin.flush();assert proc.stdout.readline().strip()=='ready'
  t.goto(url+'#data');t.locator('#pwa-check').click()
  installed(t)
  t.close()
  r=ctx.new_page()
  r.goto(url+'#'+lesson);r.locator('#draft').wait_for()
  assert r.locator('html').get_attribute('data-release')=='5.4.1'
  assert r.locator('#draft').input_value().startswith('Проверим переход')
  assert r.evaluate("localStorage['baza-russian-guided-v55']")==newraw
  print('Возврат в 5.4.1 · исходное содержимое, новая запись осталась в отдельном журнале · OK')
  b.close()
finally:proc.terminate();proc.wait()
