import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {referenceCases} from '../src/core/from-reference.js';
import {contrasts} from '../src/core/contrasts.js';
import {lessons,earResult,track} from '../src/core/ear.js';
import {experiment,exam,evidence,unpack,markFields} from '../src/core/experiments.js';
import {newExam,inquiry} from '../src/core/inquiry.js';
import {markTransfer} from '../src/core/transfer.js';
import {tracks} from '../src/core/tracks.js';
import {itemEmpty,readWalk} from '../src/core/walk.js';
import {scenes,parts,heardFirst,completed,newScenes,readScenes,readParts,allParts} from '../src/core/hearing.js';
import {reflected,hasIdea,work,day,due,recovered,independent,situations,issue} from '../src/core/application.js';
import {readerCases} from '../src/core/writing.js';

const {model,capstones,walk}=await loadRoute(),sections=Object.keys(capstones).map(id=>({id}));
const id=n=>model.path[n-1].id,read=data=>readWalk(JSON.parse(JSON.stringify(data)),model,sections,walk);
function solved(spec){
 const draft=spec.fields.map(f=>f.key);
 return {...unpack(spec),first:draft.slice(),draft,checked:true,heard:[...spec.clips]};
}
test('01 · письменный образец учитывается во всех шести опытах, история 5.1 не создаёт новых независимых результатов',()=>{
 const data=read(null);
 for(const l of lessons){
  const x=data.items[l.id]=itemEmpty(),m=inquiry(l.id,x);
  m.proof=solved(experiment(l));assert.ok(evidence(l,x).unassisted);
  m.proof.written=true;assert.ok(!evidence(l,x).unassisted);
  assert.ok(!evidence(l,read(data).items[l.id]).unassisted);
  delete m.proof.written;
 }
 const next=read({...data,version:6});
 for(const l of lessons){const e=evidence(l,next.items[l.id]);assert.ok(e.proof&&!e.unassisted)}
 assert.deepEqual(read(next),next);
});
test('02 · сроки и точное восстановление дневной работы, исправления и повтора',()=>{
 const x=itemEmpty(),a=work(x);
 assert.equal(due(a),-1);a.start=1000;
 Object.assign(a.runs[0],{idea:'Проверю форму.',opened:true,first:1,choice:1});
 assert.ok(recovered(a)&&independent(a.runs[0]));
 assert.equal(due(a,999+3*day),-1);assert.equal(due(a,1000+3*day),1);
 for(const opts of [{first:2,help:false},{first:1,help:true}]){
  Object.assign(a.runs[0],opts);
  assert.equal(due(a,1000),1);assert.ok(!recovered(a)&&!independent(a.runs[0]));
 }
 Object.assign(a.runs[1],{idea:'Да',opened:true,first:1,choice:1});
 assert.ok(recovered(a));assert.equal(due(a,999+14*day),-1);assert.equal(due(a,1000+14*day),2);
});
test('03 · проверка ударения одинаково понимает номер и название слога',()=>{
 for(const value of ['второй слог','2-й','второй','2','2-й слог','2 слог']){
  assert.ok(earResult(lessons[2].field,value).ok);
  assert.ok(markFields(experiment(lessons[2]),[value,'первый слог']).ok);
  assert.ok(markFields(exam,['код','кот','кода','кота',value]).ok);
 }
 assert.ok(!markFields(exam,['код','кот','кода','кота','первый слог']).ok);
});
test('04 · дословное воспроизведение вопроса в № 159',()=>{
 assert.ok(markTransfer(id(159),0,'«Чего стоим-то?»').ok);
 for(const raw of ['Чего стоим-то!','Чего стоим-то','Чего стоим то?','Чего стоим-то?.','Чего стоим-то…'])assert.ok(!markTransfer(id(159),0,raw).ok);
});
test('05 · слуховые пары, независимый от текста путь, порядок дублей и состав итоговой работы',()=>{
 assert.equal(Object.keys(scenes).length,9);
 for(const [n,pairs] of Object.entries(scenes)){
  const r=newScenes(n);
  pairs.forEach(([k,v,question,why],i)=>{
   assert.ok(k!==v&&tracks[track(k)]&&tracks[track(v)]&&question&&why);
   Object.assign(r[i],{first:k,answer:k,heard:[v,k]});
  });
  const x={listening:readScenes(n,r)};assert.ok(heardFirst(n,x));
  x.listening[0].text=true;assert.ok(completed(n,x)&&!heardFirst(n,x));
  r[0].heard.pop();assert.throws(()=>readScenes(n,r));
 }
 const x=newExam();x.parts=readParts(parts.map(row=>({text:true,heard:false,answer:row[3],first:row[3]})));
 assert.ok(allParts(x));x.parts[0].answer=null;assert.ok(!allParts(x));assert.throws(()=>readParts(x.parts));
 assert.ok(!lessons[5].checks[1].caption.toLowerCase().includes('свёкл'));
});
test('06 · открытие решения не является самопроверкой',()=>{
 const x={...itemEmpty(),draft:'Я проверил слово.',compared:true},a=work(x);
 assert.ok(!reflected(x));Object.assign(a,{signed:true,comment:'Я назвал нужную форму.',criterion:0});assert.ok(reflected(x));
 for(const t of ['Пока я не знаю ответа.','Я пока не знаю ответа.','Не знаю', '…']){x.draft=t;assert.ok(!hasIdea(t)&&!reflected(x))}
 x.lab={revision:'Я нашёл проверочную форму.'};assert.ok(reflected(x));
});
test('07 · все 510 ситуаций и их разборы, полная привязка 170 тем',()=>{
 const ids=new Set(),conditions=new Set();
 for(let n=1;n<=170;n++){
  assert.ok(referenceCases[n]||contrasts[n],n);
  for(const [q,good,bad,why] of situations[n]){
   assert.ok(!conditions.has(q)&&good!==bad&&why.length>20,n+': '+q);conditions.add(q);
  }
  if(referenceCases[n]){
   const [d,cases]=referenceCases[n];assert.ok(d.question&&d.answer&&d.items.length>0);
   for(const c of cases){assert.ok(c.task&&c.model&&c.criteria.length);ids.add(c.id)}
  }
  if(contrasts[n])for(const i of [1,3])assert.match(contrasts[n][i],/^[^|]*\|[^|]+\|[^|]*$/u);
 }
 assert.equal(conditions.size,510);assert.equal(ids.size,458);
 assert.match(situations[166][2][0],/накладной/);assert.match(situations[166][2][1],/акт/);
 assert.doesNotMatch(situations[166][2].join(' '),/самовывоз/);
});
test('08 · коррекция 167 берёт последнюю версию, 170 ждёт решения по каждому условию',()=>{
 const x={draft:'Доля опозданий снизилась.',lab:{revision:''}};assert.ok(issue(id(167),x,167));
 x.lab.revision='Доля опозданий выросла с 10 % до 20 %.';assert.equal(issue(id(167),x,167),'');
 x.lab.revision='Доля опозданий снизилась.';assert.ok(issue(id(167),x,167));
 const y={final:{revision:'Сбор с 16:00 до 19:00. Чеки и мокрые коробки не принимаются.',hours:['16:00','19:00'],reason:'Уточнил исключения.',reader:[2,2,2,2]}};
 assert.ok(issue(id(170),y,170));y.final.reader=readerCases.map(c=>c[2]);assert.equal(issue(id(170),y,170),'');
 y.final.reader[2]=2;assert.match(issue(id(170),y,170),/мокрая/);
});
test('Все новые поля переносятся в копию, повреждённый ответ не засчитывается',()=>{
 const data=read(null);
 for(const [j,l] of model.path.entries()){
  const x=data.items[l.id]=itemEmpty(),a=work(x);
  Object.assign(a.runs[0],{idea:'Свой вариант',opened:true,first:1,choice:1});a.start=123456;
  if(scenes[j+1])x.listening=newScenes(j+1);
 }
 data.exam=newExam();work(data.exam);data.exam.parts=parts.map(()=>({text:false,heard:false,first:null,answer:null}));
 assert.deepEqual(read(data),data);
 data.items[id(148)].application.runs[0].choice=2;
 assert.throws(()=>read(data));
});
