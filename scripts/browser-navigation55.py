"""Изолированный прогон части П03, П08, П10. Нужны локальные Node, Playwright и Chromium."""
from pathlib import Path
import subprocess, os, json, sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server_js = """
import {createAppServer} from './scripts/serve.mjs';
const s=await createAppServer();
s.listen(0,'127.0.0.1',()=>console.log(s.address().port));
"""
model_js = """
import {loadRoute} from './scripts/audit-route.mjs';
import {JOURNAL} from './src/core/journal55.js';
const {model}=await loadRoute();
console.log(JSON.stringify([JOURNAL,model.path.map(l=>l.id)]))
"""


def test(browser, url, key, ids):
    errors = []
    ctx = browser.new_context(service_workers="block", viewport={"width": 1440, "height": 820})
    t = ctx.new_page()
    t.set_default_timeout(7000)
    t.on("pageerror", lambda e: errors.append(str(e)))
    l = t.locator
    def last():
        return t.evaluate("k=>JSON.parse(localStorage.getItem(k))?.progress.last", key)
    def fits():
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"), t.url
    def go(q):
        t.keyboard.press("/")
        l("#find").fill(q)
        return l("[data-result]").first
    def press(link):
        href = link.get_attribute("href")
        link.press("Enter")
        t.wait_for_function("h=>location.hash===h", arg=href)
        t.wait_for_function("()=>document.title.includes('БАЗА') && document.body.dataset.page!=='search'")
    def color(mode):
        t.wait_for_function("v=>document.documentElement.dataset.theme===v", arg=mode)
    t.goto(url+"#"+ids[30])
    l(".adjacent55").wait_for()
    original = last()
    if not original: print(t.evaluate("Object.keys(localStorage)"),l("#status").text_content(),t.url,key,errors)
    assert original["id"] == ids[30]
    print("Chromium",browser.version,"· урок 31 · закладка",original)
    for width in [320,390,768,1440]:
        t.set_viewport_size({"width":width,"height":820})
        for mode in ["light","dark"]:
            if l("html").get_attribute("data-theme")!=mode:
                l("#theme").click()
            color(mode)
            r = go("лесница")
            assert "Лестница." in r.locator("strong").inner_text()
            fits()
            press(r)
            l("#found-passage").wait_for()
            assert "Лестница." in l("#found-passage").inner_text()
            assert t.evaluate("document.activeElement.id==='found-passage'")
            assert last()==original
            fits()
            if width==320:
                t.reload()
                l("#found-passage").wait_for()
                assert "Лестница." in l("#found-passage").inner_text()
                fits()
            l("#back-results").click()
            assert l("#find").input_value()=="лесница"
            press(l("[data-result]").first)
            l("#back-current").click()
            l(".adjacent55").wait_for()
            t.wait_for_function("id=>location.hash==='#'+id",arg=ids[30])
            assert last()==original
            fits()
            print(width,mode,"· поиск с клавиатуры → фрагмент → результаты → закладка · OK")
    press(go(";"))
    assert "точка с запятой" in l("#found-passage").inner_text().lower()
    assert last()==original
    press(go("151"))
    l("#start-here").wait_for()
    assert last()==original
    t.goto(url+"#section/ru.syntax")
    l(".row54").first.click()
    l("#start-here").wait_for()
    assert last()==original
    t.goto(url+"#view/"+ids[41])
    l(".adjacent55").wait_for()
    l(".adjacent55 a").first.click()
    t.wait_for_function("id=>location.hash==='#view/'+id",arg=ids[40])
    assert last()==original
    l(".adjacent55 a").last.click()
    t.wait_for_function("id=>location.hash==='#view/'+id",arg=ids[41])
    assert last()==original
    l("#start-here").click()
    t.wait_for_function("([k,id])=>JSON.parse(localStorage.getItem(k)).progress.last.id===id",arg=[key,ids[41]])
    assert last()["id"]==ids[41]
    saved=last()
    no = go("несуществующийзапрос")
    assert no.count()==0 and "Ничего" in l("#result-count").inner_text()
    t.reload()
    assert l("#find").input_value()=="несуществующийзапрос"
    l("#clear-search").click()
    t.reload()
    assert l("#find").input_value()==""
    print("Знак, номер, просмотр из раздела, 42 → 41 → 42, явная смена закладки, пустая выдача и очистка · OK")
    t.goto(url+"#view/"+ids[69]+"/hint-%3Cbad%3E")
    t.get_by_role("heading",name="Такого урока нет").wait_for()
    assert last()==saved
    t.goto(url+"#view/"+ids[69]+"/step-999")
    assert "недоступен" in l("#found-passage").inner_text()
    assert last()==saved
    print("Некорректный адрес и исчезнувший фрагмент сохраняют закладку · OK")
    t.goto(url+"#"+ids[41]);l(".adjacent55").wait_for()
    if l("html").get_attribute("data-theme")!="dark":
        l("#theme").click()
    color("dark")
    t.locator("a.ref54").click()
    l("#guide-return").wait_for()
    color("dark")
    assert "139" in l(".archive55").inner_text() and "170" in l(".archive55").inner_text()
    assert not t.get_by_text("Начать обучение",exact=True).count()
    assert "материал" in l("#start").inner_text().lower()
    for width in [320,390,768,1440]:
        t.set_viewport_size({"width":width,"height":820})
        fits()
    l("#theme").click()
    color("light")
    l("#guide-return").click()
    l("body[data-page=home]").wait_for()
    color("light")
    assert last()==saved
    t.goto(url+"reference.html?mode=progress")
    l("#guide-return").wait_for()
    assert "прогресс" in l("#header-label").text_content().lower()
    print("Справочник 139 ↔ маршрут 170, dark → dark, light → light, ссылка на прогресс · OK")
    t.goto(url+"#view/"+ids[0]);l(".adjacent55").wait_for()
    t.set_viewport_size({"width":320,"height":820})
    audit=t.evaluate("""async ids=>{
      const failures=[];
      for(let i=0;i<ids.length;i++){
       const url='#view/'+ids[i];
       if(location.hash!==url)await new Promise(resolve=>{
         addEventListener('hashchange',resolve,{once:true});location.hash=url;
       });
       const actual=Array.from(document.querySelectorAll('.adjacent55 a'),a=>a.hash);
       const expected=[ids[i-1],ids[i+1]].filter(Boolean).map(id=>'#view/'+id);
       if(JSON.stringify(actual)!==JSON.stringify(expected)||document.querySelector('.adjacent55')?.scrollWidth>innerWidth)failures.push(i+1);
      }
      return failures
    }""",ids)
    assert not audit, audit
    assert last()==saved
    assert not errors,errors
    ctx.close()
    print("170/170 страниц, 338/338 направлений, закладка 42, исключений страницы 0 · OK")


if __name__=="__main__":
    if not __debug__:
        sys.exit("Запустите без ключа -O")
    key,ids=json.loads(subprocess.check_output(["node","--input-type=module","-e",model_js],cwd=root))
    with subprocess.Popen(["node","--input-type=module","-e",server_js],cwd=root,stdout=subprocess.PIPE) as server:
        try:
            url="http://127.0.0.1:"+server.stdout.readline().decode().strip()+"/"
            with sync_playwright() as p:
                b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
                test(b,url,key,ids)
                b.close()
        finally:
            server.terminate()
