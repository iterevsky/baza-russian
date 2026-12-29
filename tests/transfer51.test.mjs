import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {transfer,newTransfer,readTransfer,transferDone,markTransfer} from '../src/core/transfer.js';
import {transferHTML} from '../src/transfer-view.js';

const {model}=await loadRoute();
const id=n=>model.path[n-1].id;
const answered=id=>{
 const draft=transfer[id].fields.map(f=>f.answer);
 return {...newTransfer(id),draft,first:[...draft],checked:true};
};

test('За пределами фонетики каждый раздел даёт новую задачу',()=>{
 const numbers=[1,17,23,35,43,60,76,88,114,118,133,140,147,157,159,166,169];
 assert.deepEqual(Object.keys(transfer),numbers.map(id));
 const sections=new Set(numbers.map(n=>model.path[n-1].sectionId));
 assert.equal(sections.size,11);
 assert.ok(!sections.has('ru.phonetics'));
 assert.equal(transferHTML(id(81),{}),'');
});

test('Все ответы и варианты принимаются, у типичных ошибок свои объяснения',()=>{
 for(const [key,t] of Object.entries(transfer)){
  assert.ok(t.hint&&t.ask&&t.why);
  assert.equal(transferDone(key,newTransfer(key)),false);
  const s=answered(key);
  assert.equal(transferDone(key,s),true);
  if(t.hideStory){
   assert.match(transferHTML(key,{transfer:s}),/Без подтверждённого прослушивания/);
   s.played=true;
  }
  assert.ok(transferHTML(key,{transfer:s}).includes('С первой попытки'));
  assert.equal(transferDone(key,{...s,checked:false}),false);
  for(const [i,f] of t.fields.entries()){
   for(const a of [f.answer,...f.also])assert.ok(markTransfer(key,i,'  '+a.toUpperCase()+'   ').ok,a);
   for(const [m,message] of Object.entries(f.misses)){
    assert.deepEqual(markTransfer(key,i,m),{ok:false,message},m);
    const wrong=structuredClone(s);
    wrong.draft[i]=m;
    assert.equal(transferDone(key,wrong),false);
   }
  }
 }
});
test('Проверяется именно изучаемое различие, лишние пробелы не мешают',()=>{
 const ok=(n,i,a)=>markTransfer(id(n),i,a).ok;
 assert.ok(ok(43,0,'Осталась')&&!ok(43,1,'осталась'));
 assert.ok(ok(76,1,'застелют')&&!ok(76,1,'застелят'));
 assert.ok(ok(88,0,'осёл')&&!ok(88,0,'осел'));
 assert.ok(ok(114,0,'Лена,открой окно.')&&!ok(114,0,'Лена, открой окно?')&&!ok(114,0,'Лена открой окно!'));
 assert.ok(ok(147,0,'к двумстам сорока шести домам'));
 assert.ok(ok(147,1,'К двести сорок шестому дому.'));
 assert.ok(ok(169,0,'№6')&&ok(169,1,'18.35')&&!ok(169,1,'18:40'));
});
test('Восстановление проверяет поля и не доверяет записанной отметке',()=>{
 const key=id(43),s=answered(key);
 for(const bad of [null,undefined,{},[s],{...s,first:null},{...s,draft:['','']},{...s,first:['a']},
  {...s,draft:[...s.draft,'ещё']},{...s,draft:[{},'a']},{...s,checked:1},{...s,draft:['x'.repeat(121),'b']}])
  assert.equal(readTransfer(key,bad),null);
 assert.equal(readTransfer('constructor',s),null);
 assert.deepEqual(readTransfer(key,{...s,score:100}),s);
 s.first[0]='<img onerror="x">';
 const result=transferHTML(key,{transfer:s});
 assert.ok(result.includes('&lt;img')&&!result.includes('<img'));
 assert.ok(result.includes('После исправления'));
});
