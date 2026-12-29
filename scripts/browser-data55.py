"""Проверки П08–П09. Локальный сервер проекта и одноразовые профили Chromium."""
import json
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright
repository = Path(__file__).resolve().parents[1]
server_script = "\nimport {createAppServer} from './scripts/serve.mjs';\nconst s=await createAppServer();\ns.listen(0,'127.0.0.1',()=>console.log(s.address().port));\n"
key = 'baza-russian-guided-v55'
errors = []

def stored(pg):
    return pg.evaluate('k=>JSON.parse(localStorage.getItem(k))?.progress', key)

def settle(pg):
    pg.wait_for_selector('main[aria-busy=true]', state='detached')
    pg.wait_for_timeout(50)

def go(pg, where):
    pg.goto(root + '#' + where)
    pg.wait_for_selector('body[data-page] main:not([aria-busy=true])')
    pg.wait_for_timeout(70)

def page(ctx, where, setup=None):
    pg = ctx.new_page()
    pg.set_default_timeout(11000)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    if setup:
        pg.add_init_script(setup)
    go(pg, where)
    return pg

def click(pg, selector):
    pg.locator(selector).click()
    settle(pg)

def fill(pg, selector, text):
    pg.locator(selector).fill(text)
    settle(pg)

def quick(pg):
    click(pg, '[data-study="1"]')

def show(pg):
    print(pg.url, pg.locator('main').inner_text()[:600])

def new(b):
    return b.new_context(service_workers='block')

def answer(pg, idx):
    click(pg, f'[data-choice="{idx}"]')

def reset(pg, scope, ok=True):
    if not pg.url.endswith('#data'):
        go(pg, 'data')
    pg.select_option('#scope55', scope)
    pg.check('#agree55')
    pg.once('dialog', lambda d: d.accept() if ok else d.dismiss())
    click(pg, '#reset55')
    print(pg.locator('#file-message').inner_text())

def upload(pg, data, ok=True):
    if not pg.url.endswith('#data'):
        go(pg, 'data')
    if ok is not None:
        pg.once('dialog', lambda d: d.accept() if ok else d.dismiss())
    pg.set_input_files('#import', {'name': 'progress.json', 'mimeType': 'application/json', 'buffer': json.dumps(data, ensure_ascii=False).encode('utf-8')})
    pg.wait_for_timeout(200)
    print(pg.locator('#file-message').inner_text())

def export(pg):
    if not pg.url.endswith('#data'):
        go(pg, 'data')
    with pg.expect_download() as data:
        click(pg, '#export')
    return json.load(open(data.value.path()))

def draft(pg):
    if not pg.locator('#draft').is_visible():
        click(pg, '[data-study="0"]')

def run(b):
    ctx = new(b)
    pg = page(ctx, 'plus.voice-01')
    quick(pg)
    a = page(ctx, 'plus.voice-01')
    quick(a)
    answer(a, 0)
    answer(pg, 2)
    show(pg)
    assert pg.locator('#rejected55').is_visible() and (not pg.locator('#choice-feedback').count())
    assert 'на среду' in pg.locator('.recovery55 textarea').input_value()
    assert stored(pg)['items']['plus.voice-01']['answers']['uni-01']['first'] == 0
    pg.reload()
    pg.wait_for_selector('.recovery55')
    assert 'на среду' in pg.locator('.recovery55 textarea').input_value()
    assert pg.locator('#choice-feedback').is_visible()
    print('PASS: same question, first answer on disk, rejected choice in isolated draft after reload')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'plus.voice-01')
    quick(a)
    t = page(ctx, 'plus.voice-02')
    quick(t)
    answer(a, 2)
    answer(t, 1)
    assert stored(t)['items']['plus.voice-01']['answers']['uni-01']['ok']
    assert stored(t)['items']['plus.voice-02']['answers']['uni-02']['ok']
    print('PASS: two independent lessons')
    go(t, 'plus.voice-02')
    draft(t)
    fill(t, '#draft', 'С какой платформы отправится мой поезд?')
    t.reload()
    t.wait_for_selector('#draft')
    assert t.locator('#draft').input_value().startswith('С какой')
    print('PASS: draft after reload')
    click(t, '#theme')
    go(t, 'data')
    saved = export(t)
    assert saved['theme'] == 'dark'
    assert t.locator('#reset55').is_disabled()
    t.select_option('#scope55', 'all')
    t.check('#agree55')
    t.select_option('#scope55', 'lesson/plus.voice-01')
    assert t.locator('#reset55').is_disabled() and (not t.locator('#agree55').is_checked())
    baseline = stored(t)
    reset(t, 'all', False)
    assert baseline == stored(t)
    reset(t, 'lesson/plus.voice-01')
    after = stored(t)
    assert 'plus.voice-01' not in after['items']
    assert after['items']['plus.voice-02'] == baseline['items']['plus.voice-02']
    print('PASS: confirmation, cancel, partial reset')
    go(a, 'plus.voice-02')
    draft(a)
    reset(t, 'section/ru.language')
    assert not stored(t)['items']
    fill(a, '#draft', 'Это мой черновик после сброса.')
    assert a.locator('#rejected55').is_visible() and 'Это мой черновик' in a.locator('.recovery55 textarea').input_value()
    assert not stored(t)['items']
    a.reload()
    a.wait_for_selector('.preview55')
    settle(a)
    assert stored(t)['last'] is None and not stored(t)['items']
    print('PASS: stale tab cannot undo reset or resurrect a bookmark on reload')
    a.close()
    upload(t, saved, False)
    assert not stored(t)['items']
    upload(t, saved)
    assert stored(t) == baseline
    reset(t, 'all')
    assert not stored(t)['items'] and t.evaluate('document.documentElement.dataset.theme') == 'dark'
    print('PASS: import cancel, restore, full reset, theme')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'plus.voice-02')
    draft(a)
    t = page(ctx, 'data')
    upload(t, saved)
    assert stored(t) == baseline and t.evaluate('document.documentElement.dataset.theme') == 'dark'
    fill(a, '#draft', 'После импорта')
    assert a.locator('#rejected55').is_visible() and stored(a) == baseline
    a.reload()
    a.wait_for_selector('.preview55')
    settle(a)
    assert stored(a)==baseline
    print('PASS: clean profile restore and stale tab after import')
    mutated = json.loads(json.dumps(saved))
    mutated['progress']['items']['plus.voice-01']['answers']['uni-01']['ok'] = False
    upload(t, mutated, None)
    assert stored(t) == baseline
    assert 'повреждена' in t.locator('#file-message').inner_text()
    print('PASS: invalid answer key rejected')
    t.set_viewport_size({'width': 320, 'height': 680})
    for w in [320, 390, 768, 1440]:
        t.set_viewport_size({'width': w, 'height': 760})
        t.select_option('#scope55', 'section/ru.language')
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
    print('PASS: data widths')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'plus.voice-01')
    quick(a)
    a.evaluate("()=>{let prior=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='baza-russian-guided-v55')throw new Error('quota');prior.call(this,k,v)}}")
    before = stored(a)
    answer(a, 2)
    assert a.locator('#rejected55').is_visible() and stored(a) == before
    print('PASS: denied write does not show pass')
    ctx.close()
    ctx = new(b)
    legacy = json.loads((repository / 'tests/fixtures/synthetic541.json').read_text(encoding='utf-8'))
    pre = 'localStorage.setItem("baza-russian-guided-v53",' + json.dumps(json.dumps(legacy)) + ');localStorage.setItem("unrelated","test");'
    pre = 'if(!sessionStorage.seeded55){' + pre + 'sessionStorage.seeded55="1";}'
    a = page(ctx, 'plus.voice-01', pre)
    assert a.input_value('#result53-0') == 'Черновик первой гипотезы'
    assert stored(a)['proofs']['2'][0]['hint']
    assert stored(a)['items']['plus.voice-01']['answers']['uni-01'] == dict(value=2, first=0, ok=True, misses=1)
    assert stored(a)['last'] == legacy['last']
    original = export(a)
    assert original['progress']['items'] == legacy['items']
    reset(a, 'all')
    assert a.evaluate('JSON.parse(localStorage["baza-russian-guided-v53"])') == legacy
    a.reload()
    a.wait_for_selector('#export')
    assert not export(a)['progress']['items']
    assert a.evaluate('localStorage.unrelated') == 'test'
    assert a.evaluate('JSON.parse(localStorage["baza-russian-guided-v53"])') == legacy
    go(a, 'intro/1')
    click(a, '[data-intro="1"]')
    upload(a, legacy)
    assert stored(a)['items'] == legacy['items']
    assert stored(a)['intro']['parts']['1']['solved']
    print('PASS: 5.4.x migration, no resurrection, legacy import')
    ctx.close()

def further(b):
    ctx = new(b)
    a = page(ctx, 'plus.voice-01')
    draft(a)
    fill(a, '#draft', 'Сохраняем основную закладку.')
    loc = stored(a)['last']
    go(a, 'intro/1')
    click(a, '[data-intro="0"]')
    click(a, '[data-intro="1"]')
    intro = stored(a)['intro']
    assert intro['parts']['1'] == dict(first=0, last=1, solved=True, attempts=2)
    assert stored(a)['last'] == loc
    go(a, 'data')
    save = export(a)
    reset(a, 'intro')
    assert not stored(a)['intro']['parts'] and stored(a)['last'] == loc
    upload(a, save)
    assert stored(a)['intro'] == intro
    print('PASS: introduction first attempt, correction, scoped reset, restore and independent bookmark')
    go(a, 'journal')
    click(a, '[data-open-reset]')
    assert a.url.endswith('#data') and a.locator('#scope55').evaluate('el=>el===document.activeElement')
    go(a, '')
    click(a, '[data-open-reset]')
    assert a.url.endswith('#data')
    print('PASS: home and journal links open reset controls')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'plus.voice-01')
    t = page(ctx, 'plus.voice-02')
    quick(a)
    quick(t)
    a.evaluate('()=>{navigator.locks.request("baza-russian-guided-v55",()=>new Promise(r=>window.finish=r))}')
    a.wait_for_timeout(70)
    a.locator('[data-choice="2"]').click()
    t.locator('[data-choice="1"]').click()
    assert not a.locator('#choice-feedback').is_visible() and (not t.locator('#choice-feedback').is_visible())
    a.evaluate('()=>window.finish()')
    settle(a)
    settle(t)
    assert stored(a)['items']['plus.voice-01']['answers']['uni-01']['ok']
    assert stored(t)['items']['plus.voice-02']['answers']['uni-02']['ok']
    go(t, 'data')
    reset(t, 'lesson/plus.voice-02')
    assert stored(t)['items']['plus.voice-01']['answers']['uni-01']['ok']
    print('PASS: no credit while lock held, two queued answers merged, partial reset preserves other tab')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'plus.voice-02', 'Object.defineProperty(navigator,"locks",{value:undefined})')
    quick(a)
    answer(a, 1)
    assert stored(a)['items']['plus.voice-02']['answers']['uni-02']['ok']
    ctx.close()
    print('PASS: IndexedDB queue if Web Locks missing')
    ctx = new(b)
    a = page(ctx, 'data')
    a.goto(root + 'reference.html?mode=backup')
    a.wait_for_selector('#note', timeout=12000)
    a.fill('[data-independent-answer="0"]', 'Проба отдельной проверки 3.0')
    a.fill('#note', 'Справочник. Независимая запись.')
    a.wait_for_timeout(450)
    with a.expect_download() as f:
        a.click('[data-export]')
    backup = json.load(open(f.value.path()))
    assert any((l['note'] == 'Справочник. Независимая запись.' for l in backup['byLesson'].values()))
    a.goto(root + 'reference.html?mode=progress')
    a.wait_for_selector('#independent-summary', timeout=12000)
    a.fill('[data-control-answer="0"]', 'Проба отдельной проверки 2.4')
    separate = []
    for kind in ['control', 'independent']:
        a.locator(f'[data-{kind}-export]').evaluate('el=>el.closest("details").open=true')
        with a.expect_download() as f:
            a.click(f'[data-{kind}-export]')
        separate.append(json.load(open(f.value.path())))
        assert 'Проба отдельной проверки' in str(separate[-1])
    go(a, 'data')
    reset(a, 'all')
    a.goto(root + 'reference.html?mode=backup')
    a.wait_for_selector('#note', timeout=12000)
    assert a.input_value('#note') == 'Справочник. Независимая запись.'
    print('PASS: reference note preserved across route reset, separate exports for reference and both old controls')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'data')
    a.goto(root + 'reference.html?mode=backup')
    a.wait_for_selector('#note', timeout=12000)
    a.once('dialog', lambda d: d.accept())
    a.set_input_files('#import-file', {'name': 'reference.json', 'mimeType': 'application/json', 'buffer': json.dumps(backup, ensure_ascii=False).encode()})
    a.wait_for_timeout(600)
    a.goto(root + 'reference.html?mode=backup')
    a.wait_for_selector('#note', timeout=12000)
    assert a.input_value('#note') == 'Справочник. Независимая запись.'
    a.goto(root + 'reference.html?mode=progress')
    a.wait_for_selector('#independent-summary', timeout=12000)
    for data, kind in zip(separate, ['control', 'independent']):
        a.once('dialog', lambda d: d.accept())
        a.set_input_files(f'[data-{kind}-file]', {'name': 'profile.json', 'mimeType': 'application/json', 'buffer': json.dumps(data, ensure_ascii=False).encode()})
        a.wait_for_timeout(300)
        a.locator(f'[data-{kind}-export]').evaluate('el=>el.closest("details").open=true')
        with a.expect_download() as f:
            a.click(f'[data-{kind}-export]')
        assert json.load(open(f.value.path())) == data
    print('PASS: reference note and two separate old control files round-trip in clean profile')
    ctx.close()

def negative_cases(b):
    ctx = new(b)
    a = page(ctx, 'plus.voice-01')
    quick(a)
    answer(a, 2)
    data = export(a)
    before = stored(a)
    data['theme'] = 'dark'
    a.evaluate("()=>{const put=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='baza-russian-guided-v55')throw Error('denied');put.call(this,k,v)}}")
    upload(a, data)
    assert stored(a) == before and a.evaluate('localStorage["baza-russian-guided-theme"]') == 'light'
    assert 'Журнал не заменён' in a.locator('#file-message').inner_text()
    print('PASS: denied import restores theme and leaves existing progress')
    ctx.close()
    ctx = new(b)
    a = page(ctx, 'data')
    t = page(ctx, 'plus.voice-02')
    draft(t)
    fill(t, '#draft', 'Свежая работа в другой вкладке')
    before = stored(t)
    reset(a, 'all')
    assert stored(a) == before and 'другой вкладке' in a.locator('#file-message').inner_text()
    upload(a, data)
    assert stored(a) == before and 'другой вкладке' in a.locator('#file-message').inner_text()
    print('PASS: stale reset and import rejected')
    ctx.close()
if __name__ == '__main__':
    server = subprocess.Popen(['node', '--input-type=module', '-e', server_script], stdout=subprocess.PIPE, cwd=repository, text=True)
    try:
        root = 'http://127.0.0.1:' + server.stdout.readline().strip() + '/'
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
            print('Chromium', b.version)
            try:
                run(b)
                negative_cases(b)
                further(b)
            finally:
                print('Page errors', errors)
                b.close()
            assert not errors
    finally:
        server.terminate()
        server.wait()
