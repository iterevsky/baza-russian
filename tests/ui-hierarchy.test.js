import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const read=p=>readFile(new URL('../'+p,import.meta.url));
test('editorial structure keeps separate counts, a single preface navigation and compact top status',async()=>{const home=(await read('src/core/home.js')).toString(),index=(await read('reference.html')).toString();assert.equal((home.match(/class=\\"module-count\\"/g)||[]).length,12);assert.equal((home.match(/data-module=\\"/g)||[]).length,107);assert.doesNotMatch(home,/href=\\"#preface\\"/);assert.match(home,/portrait-error/);assert.ok(index.indexOf('id="pwa-panel"')>index.indexOf('</header>')&&index.indexOf('id="pwa-panel"')<index.indexOf('<main'));assert.match(index,/id="app-back"/);assert.match(index,/<details id="pwa-panel"[^>]*hidden>/);assert.match(index,/<footer class="course-site-footer"><a class="baza-platform-link" href="https:\/\/iterevsky\.github\.io\/baza-platform\//);assert.match(index,/src\/portrait\.js/)});
test('local portrait must be a nonempty JPEG included in the generated package along with error handling',async()=>{const img=await read('icons/pushkin-1827.jpg');assert.ok(img.length>4096&&img[0]===255&&img[1]===216&&img[2]===255&&img.at(-2)===255&&img.at(-1)===217,'Use the original locally stored JPEG, not a placeholder.');const sw=(await read('sw.js')).toString();const assets=JSON.parse(sw.match(/const ASSETS=(\[[\s\S]*?\n\]);/)[1]);assert.equal(new Map(assets).get('icons/pushkin-1827.jpg'),createHash('sha256').update(img).digest('hex'));assert.ok(new Map(assets).has('src/portrait.js'))});
test('guided shell has five destinations, a named theme toggle and one skip target',async()=>{
 const index=(await read('index.html')).toString();
 const nav=index.match(/<nav aria-label="Главные разделы">([\s\S]+?)<\/nav>/)?.[1];
 assert.ok(nav);assert.equal((nav.match(/<a /g)||[]).length,5);
 for(const [name,label] of Object.entries({home:'Главная',program:'Курс',reviews:'Повторение',journal:'Журнал',search:'Поиск'})){
  assert.match(nav,new RegExp('data-page-link="'+name+'"[^>]*>'+label+'<'));
 }
 assert.match(index,/href="\.\/reference\.html"[^>]*>Справочник<\/a>/);
 assert.match(index,/<button id="theme" type="button" aria-label="[^"]+" aria-pressed="false"/);
 assert.equal((index.match(/<main\b/g)||[]).length,1);assert.match(index,/class="skip" href="#main"/);assert.match(index,/<main tabindex="-1" id="main">/);
 const app=(await read('src/guided-app.js')).toString();
 const view=(await read('src/course-view.js')).toString();
 const home=view.slice(view.indexOf('export function homeHTML'),view.indexOf('export function programHTML'));
 assert.equal((home.match(/id="resume"/g)||[]).length,1);
 assert.match(home,/Начать первый урок/);assert.match(home,/Продолжить урок/);
 assert.doesNotMatch(home,/Попробовать на № 12|proofSummary|soundHome/);
 assert.match(app,/e\.preventDefault\(\);main\.focus\(\)/);
 assert.doesNotMatch(app,/data-criterion|class="steps"/);
});
