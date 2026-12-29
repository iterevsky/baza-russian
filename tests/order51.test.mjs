import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute,auditRoute} from '../scripts/audit-route.mjs';
import {displayOrder} from '../src/core/order.js';
import {answerOK} from '../src/core/walk.js';

const data=await loadRoute();
const before=structuredClone(data.walk);
const report=auditRoute(data);
const main=report.rows.filter(l=>l.group==='main');

test('Показ не меняет задания, индексы ответов и связь с разбором',()=>{
 const changed=[];
 for(const l of report.rows){
  for(const [i,item] of l.questions.entries()){
   if(item.mode!=='choice')continue;
   const q=data.walk[l.id].tasks[i], canonical=q.options.map((_,i)=>i), order=displayOrder(q);
   assert.deepEqual(order,displayOrder(q));
   assert.deepEqual([...order].sort((a,b)=>a-b),canonical);
   assert.deepEqual(item.canonicalButtons,q.correct.map(n=>n+1));
   for(const [j,n] of order.entries()){
    assert.equal(item.correctButtons.includes(j+1),answerOK(q,n));
    assert.equal(q.feedback[n],before[l.id].tasks[i].feedback[n]);
   }
   if(order.some((n,i)=>i!==n)){
    assert.equal(l.group,'main');
    assert.equal(order.filter((n,i)=>i!==n).length,2);
    changed.push(l.number);
   }
  }
 }
 assert.deepEqual(changed,[51,64,95,108,116,129,136,147]);
 assert.deepEqual(structuredClone(data.walk),before);
});

test('Одна и та же позиция больше не даёт пройти три занятия подряд',()=>{
 assert.deepEqual(report.errors,[]);
 assert.ok(report.runs.every(s=>s.length<3));
 for(const l of main){
  const qs=data.walk[l.id].tasks;
  const buttons=qs[0]?.options?.map((_,i)=>i+1)??[];
  assert.deepEqual(l.buttons,buttons.filter(b=>qs.every(q=>q.mode==='choice'&&q.correct.includes(displayOrder(q)[b-1]))));
 }
 const oldFirst=main.filter(l=>l.questions.length&&l.questions.every(q=>q.canonicalButtons?.includes(1)));
 assert.equal(oldFirst.length,59);
 assert.equal(report.groups.main.first,53);
});

test('Новый вопрос всегда имеет исходный порядок, в том числе при нескольких ключах',()=>{
 const q={id:'unseen',mode:'choice',options:['а','б','в'],correct:[0,2]};
 assert.deepEqual(displayOrder(q),[0,1,2]);
 const old=data.walk[main[50].id].tasks[0];
 assert.deepEqual(displayOrder({...old,options:['а','б']}),[0,1]);
});
