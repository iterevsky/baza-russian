"""Проверка трёх исправленных случаев ввода и переноса истории. Профили одноразовые."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """import {createAppServer} from './scripts/serve.mjs';
const app=await createAppServer();app.listen(0,'127.0.0.1',()=>console.log(app.address().port))"""
ITEMS = {
    6: ('ru.language.language-norm.foundation', ['из—за','18'], ['из‑за','18']),
    84: ('ru.orthography.capital-letters.foundation', ['волге','Реке'], ['Волге','реке']),
    161: ('ru.stylistics.proofreading-typography.foundation',['юго—восток','дефис'],['юго-восток','дефис'])
}

def check(browser, url, width, legacy=False):
    context = browser.new_context(viewport={'width': width,'height': 740},service_workers='block')
    page = context.new_page()
    page.set_default_timeout(20000)
    page.goto(url)
    page.wait_for_selector('#begin00')
    locate = page.locator
    if legacy:
        old = json.loads((ROOT/'tests/fixtures/synthetic541.json').read_text())
        for n,(_,wrong,_) in ITEMS.items():
            old['proofs'][str(n)] = [dict(draft=wrong,guess=wrong[0],first=wrong,checked=True,
               why='Я сверил положение слова.',note='Проверяю запись в предложении.',
               hint=False,model=False,time=20,submitted=10)]
        page.evaluate('record=>localStorage.setItem("baza-russian-guided-v53",JSON.stringify(record))',old)
    for n,(lesson,wrong,correct) in ITEMS.items():
        print('Проверка',n,width,flush=True)
        page.goto(url+'#proof/'+lesson)
        page.reload()
        if legacy:
            locate('button[data-do=old]').click()
            locate('h2').filter(has_text='Прежняя проверка записи').wait_for()
            assert wrong[0] in locate('.origin53').inner_text()
            continue
        first,second=locate('#result53-0'),locate('#result53-1')
        submit=locate('button[data-do=submit]')
        first.fill(wrong[0])
        submit.click()
        second.fill(wrong[1])
        locate('#idea53').fill('Я определил роль слова в предложении.')
        submit.click()
        locate('[aria-invalid=true]').first.wait_for()
        assert not locate('#note53').count()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.reload()
        assert first.input_value()==wrong[0]
        if n==161:
            first.evaluate('e=>e.setSelectionRange(3,4)')
            page.get_by_role('button',name='Вставить дефис',exact=True).click()
            assert first.input_value()==correct[0]
        else:
            first.fill(correct[0])
        second.fill(correct[1])
        submit.click()
        locate('#note53').fill('Теперь я проверил и вид записи.')
        submit.click()
        locate('h2').filter(has_text='После исправления').wait_for()
        page.reload()
        assert wrong[0] in locate('.origin53').inner_text()
        assert correct[0] in locate('.answer53').inner_text()
    print(browser.version,width,'6, 84, 161','история 5.4.1' if legacy else 'ошибка, перезагрузка, правка, первая попытка','OK')
    context.close()

if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Запускайте без -O')
    with subprocess.Popen(['node','--input-type=module','-e',SERVER], cwd=ROOT, stdout=subprocess.PIPE) as proc:
        try:
            url='http://127.0.0.1:'+proc.stdout.readline().decode().strip()+'/'
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
                check(browser,url,320)
                check(browser,url,1440,True)
                browser.close()
        finally:
            proc.terminate()
