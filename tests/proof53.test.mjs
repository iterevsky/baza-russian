import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {pairs,freshProof,markPair,clean,solved,direct,available,fortnight,needSecond,finalCheck,sentence} from '../src/core/proof.js';
import {readWalk,itemEmpty} from '../src/core/walk.js';
import {memoId,memoHint,readerCases,hourIssue} from '../src/core/writing.js';
import {issue,independent,situations} from '../src/core/application.js';
import {markFields,experiments} from '../src/core/experiments.js';
import {markTransfer} from '../src/core/transfer.js';
import {depthSummary} from '../src/learning-view.js';
import {parts} from '../src/core/hearing.js';
import {newExam} from '../src/core/inquiry.js';

const {model,capstones,walk}=await loadRoute(),sections=Object.keys(capstones).map(id=>({id}));
const id=n=>model.path[n-1].id,read=data=>readWalk(JSON.parse(JSON.stringify(data)),model,sections,walk);
const answer=q=>q.slice(1,3).map(f=>f[1].split('|')[0]);
function sample(q,submitted=10){
 const draft=answer(q);
 return {...freshProof(),draft,guess:draft[0],first:[...draft],checked:true,why:'Сопоставил две формы.',note:'Смотрю на позицию перед гласным.',time:submitted+1,submitted};
}
test('5.3 · у 170 тем и 12 итогов есть по два разных самостоятельных примера',()=>{
 assert.equal(Object.keys(pairs).length,182);
 const texts=new Set();
 for(const k of [...model.path.map((_,i)=>i+1),...Object.keys(capstones)]){
  const rows=pairs[k];
  assert.equal(rows.length,2);
  for(const [i,q] of rows.entries()){
   assert.equal(q.length,4);
   assert.ok(q[0].trim()&&q[3].trim()&&!texts.has(clean(q[0])),'Условие '+k);texts.add(clean(q[0]));
   for(const [j,field] of q.slice(1,3).entries()){
    assert.ok(field.length===3&&field.every(t=>typeof t==='string'&&t.trim()));
    for(const opt of field[1].split('|')){
     assert.ok(clean(opt)&&opt.length<=320);
     const copy=answer(q);copy[j]=' '+(String(k)==='84'&&(i===0||j===1)?opt:opt.toUpperCase())+' ';
     assert.ok(markPair(q,copy).every(Boolean),k+' '+opt);
    }
   }
   assert.deepEqual(markPair(q,['','']),[false,false]);
   assert.ok(!markPair(q,answer(rows[1-i])).every(Boolean),'Чужой ключ '+k);
   const x=sample(q);
   assert.ok(direct(q,x)&&solved(q,x));
   x.hint=true;assert.ok(!direct(q,x));
   x.hint=false;x.model=true;assert.ok(!direct(q,x));
   x.model=false;x.first[1]='ошибка';assert.ok(!direct(q,x));
  }
 }
 assert.equal(texts.size,364);
});
test('5.3 · совпадение ключа, самопроверка и срок повторения различаются',()=>{
 const q=pairs[12][0],d=sample(q);
 assert.ok(!sentence('А')&&!sentence('Не знаю.')&&!sentence('слово слово'));
 assert.ok(!independent({idea:'а',first:1,help:false}));
 assert.ok(!available([d],d.time+fortnight-1)&&available([d],d.time+fortnight));
 assert.ok(!available([{...d,time:null}],Date.now()));
 assert.ok(!direct(q,{...d,time:null})&&solved(q,{...d,time:null}));
 assert.equal(clean('«Слово». '),'слово');
 assert.notEqual(clean('всё'),clean('все'));
 assert.notEqual(clean('решили!'),clean('решили.'));
 assert.notEqual(clean('?'),clean('.'));
});
test('5.3 · журнал 340 работ и 12 пар редакций проходит экспорт и не принимает ранний повтор',()=>{
 const state=read(null);
 for(const [k,qs] of Object.entries(pairs)){
  const first=sample(qs[0]);
  if(k.startsWith('ru.')){
   assert.ok(finalCheck(k,[first]));first.hint=true;
   assert.ok(needSecond(k,[first])&&!finalCheck(k,[first]));
   state.edits[k]={first:'Первоначальная редакция уже готова.',text:'Вот новая редакция предложения.',note:'Уточнил время.',signed:true};
  }
  state.proofs[k]=[first,sample(qs[1],first.time+fortnight)];
 }
 assert.deepEqual(read(state),state);
 const a=state.proofs[12][1];a.submitted--;assert.throws(()=>read(state));a.submitted++;
 a.draft[1]='неверно';assert.throws(()=>read(state));a.draft[1]=a.first[1];
 a.why='';assert.throws(()=>read(state));
});
test('5.3 · данные 5.2 не превращаются в выполненные новые задания',()=>{
 const state=read(null);state.version=7;delete state.edits;delete state.proofs;
 const x=state.items[id(10)]=itemEmpty();x.draft='Моё прежнее объяснение.';
 state.exam=newExam();state.exam.parts=parts.map(p=>({heard:true,text:false,first:p[3],answer:p[3]}));
 const migrated=read(state);
 assert.equal(migrated.items[id(10)].draft,x.draft);assert.equal(Object.keys(migrated.proofs).length,0);
 assert.deepEqual(migrated.exam.previousParts,state.exam.parts.slice(1,3));
 assert.equal(migrated.exam.parts[1].answer,null);
 assert.equal(new Set(parts.map(p=>p[0])).size,6);
 assert.deepEqual(read(migrated),migrated);
});
test('5.3 · проверка позиций и равнозначных записей в фонетике',()=>{
 for(const s of ["[ч'н]","[ч’] [н]","[ч’]н","[ч’][н]","[ч'][н]","ч’н"])assert.ok(markFields(experiments[4],['булочная','2',s]).ok,s);
 for(const s of ['[шн]','[чн]','[ч’м]'])assert.ok(!markFields(experiments[4],['булочная','2',s]).ok);
 assert.match(situations[12][1][3],/\[к’\]/);
 assert.ok(!markPair(pairs[12][0],['лодка','лодки'])[1]);
 assert.ok(markPair(pairs[12][0],['лодка','лодок']).every(Boolean));
});
test('5.3 · 114 сохраняет тип реплики, 169 учитывает и текст, и воспроизведение',()=>{
 for(const [i,a] of ['Лена, открой окно','Лена открыла окно'].entries()){
  assert.ok(markTransfer(id(114),i,a+'.').ok);
  for(const end of ['?','!','…'])assert.ok(!markTransfer(id(114),i,a+end).ok);
 }
 const tr={draft:['6','18:35'],first:['6','18:35'],hint:false,checked:true,shown:false};
 const x={items:{[id(169)]:{transfer:tr}}};
 assert.match(depthSummary(x),/без подсказки — 0/);
 tr.played=true;assert.match(depthSummary(x),/без подсказки — 1/);
 tr.hint=true;assert.match(depthSummary(x),/без подсказки — 0/);
});
test('5.3 · 167 разные показатели, 170 часы и четыре вопроса соседу',()=>{
 for(const draft of ['В апреле вовремя доставили 81 из 90 отправлений, в мае — 24 из 30. Их доля уменьшилась с 90 % до 80 %.','С 90 % до 80 % сократилась доля доставок в срок.']){
  assert.equal(memoHint(draft),null);assert.equal(issue(memoId,{draft},167),'');
 }
 assert.ok(issue(memoId,{draft:'В мае доля опозданий резко снизилась.'},167));
 const x={final:{revision:'Ждём с 17:00 до 18:30 во дворе.',hours:['16:00','19:00'],reader:readerCases.map(r=>r[2]),reason:'Сохранил оба часа.'}};
 assert.ok(issue(id(170),x,170));
 for(const range of ['16:00–19:00','с 16 до 19 часов','с 16.00 до 19.00','16:00 — 19:00']){
  x.final.revision='Очный сбор 22 мая '+range+' во дворе дома № 8.';assert.equal(hourIssue(x.final),'',range);
 }
 x.final.hours[1]='18:45';assert.ok(hourIssue(x.final));
});
test('5.4.1 · В повторении № 11 различаются доро́ги на карте и до́роги в значении «ценны»',()=>{
 const q=pairs[11][1];
 assert.deepEqual(markPair(q,['2','нанесены']),[true,true]);
 assert.deepEqual(markPair(q,['1','нанесены']),[false,true]);
 assert.match(q[3],/доро́ги.*втором слоге.*нам до́роги.*первом слоге/u);
 assert.doesNotMatch(q[3],/дороги́/u);
});
