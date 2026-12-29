import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRoute} from '../scripts/audit-route.mjs';
import {coursePlan} from '../src/core/course-plan.js';
import {parts,contents,introPath} from '../src/preface.js';
import {homeHTML,programHTML} from '../src/course-view.js';
import {readWalk,routeFor} from '../src/core/walk.js';
import {basicHTML,guides,prompt} from '../src/first-reading.js';

const {model,walk,capstones}=await loadRoute();
const sections=Object.keys(capstones).map(id=>({id}));
const state=readWalk(null,model,sections,walk);
const plan=coursePlan(state,model.path,walk);
const start=homeHTML(plan,model,sections,state,model.titleById);
const program=programHTML(plan,sections,model,model.titleById);
function checkIntro(html){
 assert.equal(parts.length,8);
 for(const [k,part] of parts.entries()){
  const url=introPath(k+1);
  assert.ok(html.includes('href="'+url+'"'),url);
  assert.deepEqual(routeFor(url,model),{page:'intro',n:k+1});
  assert.equal(part.answers.length,3);
  assert.equal(new Set(part.why).size,3);
  assert.ok(part.why[part.key].length>40&&part.text.join(' ').length>=340);
 }
}
test('Первый вход, глава 00, все части на главной и в оглавлении, прямой переход к курсу',()=>{
 assert.ok(start.indexOf('href="#intro/1"')<start.indexOf('id="resume"'));
 assert.match(start,/Пример итоговой работы/);
 checkIntro(start);checkIntro(program);checkIntro(contents(state.intro));
 for(const url of ['#intro/','%00','#intro/9','#intro/2/extra','#intro/01'])assert.equal(routeFor(url,model).page,'missing');
 assert.throws(()=>checkIntro(program.replace('href="#intro/3"','href="#"')));
});
test('Сначала объяснение на другом примере, затем задание. Запрос не содержит эталон или текст пользователя',async()=>{
 const js=await readFile(new URL('../src/guided-app.js',import.meta.url),'utf8');
 function ordered(s){
  const a=s.indexOf('basicHTML(core.number,t)'),b=s.indexOf('id="lesson-task"');
  assert.ok(a>=0&&a<b);
 }
 ordered(js);assert.throws(()=>ordered(js.replace('basicHTML(core.number,t)','""')));
 for(const [i,row] of model.path.entries()){
  const n=i+1,t=model.book[row.id],h=basicHTML(n,t);
  assert.ok(!h.includes(t.practice.sample),String(n));
  if(n===1)assert.doesNotMatch(h,/пятниц/iu);
  if(guides[n])for(const second of [0,1]){
   const text=prompt(n,row.title,second);
   assert.ok(text.includes('Урок '+n+' ')&&text.includes(second?'Базье':'Базыч'));
   assert.match(text,/Не давай ответа/);assert.match(text,/новую задачу/);
   assert.ok(!text.includes(t.practice.sample)&&!text.includes(t.practice.prompt));
  }
 }
 assert.equal(Object.keys(guides).length,15);
 assert.ok(!guides[1]&&!guides[3]);
});
