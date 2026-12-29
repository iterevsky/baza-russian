import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {basicHTML,aim,prompt,parallel} from '../src/first-reading.js';
import {goals} from '../src/lesson-map.js';
import {routeFor} from '../src/core/walk.js';
import {readingLayout} from '../src/margins.js';
import {esc} from '../src/workshop-view.js';

const {model}=await loadRoute();
function checkSequence(html,n){
 const tags=['Цель урока','class="principle55"','<blockquote>','<ol>','id="practice55"'];
 let position=-1;
 for(const tag of tags){
  const next=html.indexOf(tag);
  assert.ok(next>position,'№ '+n+' · '+tag);
  position=next;
 }
}
test('5.6 · все 170 целей и переходов к самостоятельному заданию, без подмены основной закладки',()=>{
 assert.equal(goals.length,170);
 for(const [i,{id}] of model.path.entries()){
  const n=i+1,t=model.book[id],html=basicHTML(n,t);
  assert.ok(aim(n).length>15&&html.includes(esc(aim(n))),String(n));
  checkSequence(html,n);
  assert.ok(!html.includes(esc(t.practice.sample)));
  const route=routeFor('#practice/'+id,model);
  assert.deepEqual(route,{page:'lesson',id,preview:true,focus:'task',practice:true});
 }
 for(const hash of ['#practice/missing','#practice/1/foo','#practice/%FF'])assert.equal(routeFor(hash,model).page,'missing');
 assert.throws(()=>checkSequence(basicHTML(42,model.book[model.path[41].id]).replace('id="practice55"',''),42),assert.AssertionError);
});
test('5.6 · по два контекстных вопроса на урок, без условий школьного задания и образцов',()=>{
 for(const [i,l] of model.path.entries()){
  const t=model.book[l.id];
  for(const second of [false,true]){
   const value=prompt(i+1,l.title,second);
   assert.ok(value.includes(second?'Базье':'Базыч'));
   assert.ok(value.includes('Урок '+(i+1)+' '));
   assert.match(value,/Не давай ответа/);
   assert.ok(!value.includes(t.practice.prompt)&&!value.includes(t.practice.sample),l.id);
  }
 }
});
test('5.6 · орфограммы во всех уроках 69–88 и именные конструкции. Разметка сохраняет текст буква в букву',()=>{
 const expected={69:['е','и'],70:['с','сс','с'],71:['и','е'],72:['ы','ъ'],75:['тся','ться'],83:['е','и'],98:['забытые вчера в такси','Забытые вчера в такси']};
 const marked=[];
 globalThis.document={createElement(tag){return {tag}}};
 try{
  for(const [i,{id}] of model.path.entries()){
   const n=i+1;
   if(n===42)continue;
   const value=parallel[n]?.[1]??model.book[id].example;
   let parts=[];
   const quote={textContent:value,replaceChildren(...a){parts=a},querySelector(){return parts.length>0},insertAdjacentHTML(){}};
   readingLayout({querySelector(){return quote}},n);
   if(n>=69&&n<=88)assert.ok(parts.length,'Урок '+n);
   if(parts.length){
    marked.push(n);
    assert.equal(parts.map(x=>x.textContent??x).join(''),value);
    const marks=parts.filter(x=>x.tag==='mark').map(x=>x.textContent);
    if(expected[n])assert.deepEqual(marks,expected[n]);
   }
  }
  assert.ok(marked.length>=60);
  console.log('Акценты на исходных примерах (№42 проверен в браузере)',marked.length,marked.join(', '));
 }finally{delete globalThis.document}
});

import {practiceFinder} from '../src/practice-page.js';
test('5.6 · поиск заданий по номеру, цели и слову из подсказки',()=>{
 const plan={list:model.path.map(({id},i)=>({id,n:i+1}))};
 const find=practiceFinder(plan,model);
 assert.ok(find('согласование').some(l=>l.n===42));
 for(const n of [1,42,170])assert.deepEqual(find('№ '+n),[plan.list[n-1]]);
 assert.deepEqual(find('999'),[]);
 assert.deepEqual(find(''),[]);
 assert.ok(find('запятая').every(l=>model.core.has(l.id)));
});
