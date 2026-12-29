import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {exam,experiments,experiment,unpack,readPacket,markFields,hasMedia,finished,evidence} from '../src/core/experiments.js';
import {lessons,earBlank,track} from '../src/core/ear.js';
import {inquiry,readInquiry,newExam,recallDue} from '../src/core/inquiry.js';
import {prompts,limitCase} from '../src/core/reasoning.js';
import {itemEmpty,readWalk,submitAnswer} from '../src/core/walk.js';
import {tracks} from '../src/core/tracks.js';
import {transfer} from '../src/core/transfer.js';
import {situations as trials} from '../src/core/application.js';

const {model,walk,capstones}=await loadRoute();
const sections=Object.keys(capstones).map(id=>({id}));
const read=data=>readWalk(JSON.parse(JSON.stringify(data)),model,sections,walk);
const solved=spec=>{
 const draft=spec.fields.map(f=>f.key);
 return {...unpack(spec),draft,first:[...draft],checked:true,heard:[...spec.clips]};
};
test('В шести уроках есть прогноз, опыт, границы правила, проверяемые доводы и подсказки к объяснению',()=>{
 assert.equal(experiments.length,6);
 for(const l of lessons){
  const spec=experiment(l),[title,q,answer]=limitCase(l);
  assert.ok(spec.ask&&spec.cue&&spec.next&&title&&q&&answer);
  assert.ok(prompts(l,'Я считаю, что всё верно.').length);
  assert.deepEqual(prompts(l,model.book[l.id].practice.sample),[]);
 }
});
test('Все новые записи связаны с упражнениями или банком. У ошибки есть следующий шаг',()=>{
 for(const spec of [...experiments,exam]){
  const d=solved(spec);
  assert.equal(finished(spec,d),true);
  assert.deepEqual(readPacket(spec,d),d);
  for(const n of [...spec.clips,...(spec.after??[]).map(a=>a[0])])assert.ok(tracks[track(n)]);
  for(const [i,f] of spec.fields.entries()){
   for(const v of [f.key,...f.other])assert.ok(markFields(spec,d.draft.with(i,v)).ok,v);
   for(const [v,t] of Object.entries({...f.miss,'xxx':f.nudge})){
    const r=markFields(spec,d.draft.with(i,v));assert.equal(r.ok,false);
    assert.deepEqual(r.rows[i],{ok:false,text:t});
   }
  }
 }
});
test('Текст и исправление не превращаются в первую попытку на слух',()=>{
 const l=lessons[3],x=itemEmpty(),m=inquiry(l.id,x);
 x.ear=earBlank();Object.assign(x.ear.items[1],{first:'лук',value:'луг',hint:true});
 const e=evidence(l,x);
 assert.ok(e.done&&e.text&&!e.audio&&e.fixed&&e.again);
 m.proof=solved(experiment(l));assert.ok(evidence(l,x).unassisted);
 m.proof.hint=true;assert.ok(!evidence(l,x).unassisted);
 m.proof.hint=false;m.proof.first[0]='порок';assert.ok(!evidence(l,x).unassisted);
 assert.ok(!evidence(l,x).again);
});
test('Итоговая работа требует двух решений, двух доказательств и ударения',()=>{
 const d=solved(exam);
 assert.equal(d.draft.length,5);
 assert.equal(markFields(exam,['кот','кот','кота','кода','1']).rows.filter(r=>r.ok).length,1);
 assert.ok(!hasMedia(exam,{...d,heard:d.heard.slice(1)}));
 for(const data of [{heard:[]},{heard:[1]},{first:null},{hint:1},{draft:['кот']},{checked:null}]){
  assert.throws(()=>readPacket(exam,{...d,...data}));
 }
});
test('Состояние 5.0 со всеми прежними проверками, 12 работами и историей фонетики переносится отдельно от новых ответов',()=>{
 const old=read(null);old.version=5;
 for(const [id,c] of Object.entries(walk)){
  const x=old.items[id]=itemEmpty();
  for(const q of c.tasks)submitAnswer(x,q,q.mode==='choice'?q.correct[0]:q.accepted[0]);
 }
 for(const l of lessons)old.items[l.id].ear=earBlank();
 for(const {id} of sections){old.capstoneDrafts[id]='Прежний вариант самостоятельной работы.';old.capstoneCompared[id]=true}
 const now=read(old);assert.equal(now.version,8);
 assert.deepEqual({...now,version:5},old);assert.equal(now.exam,undefined);
 now.exam=newExam();now.exam.packet=solved(exam);
 for(const l of lessons){const m=inquiry(l.id,now.items[l.id]);m.proof=solved(experiment(l));m.step=5}
 assert.deepEqual(read(now),now);
 const id=lessons[1].id,m=now.items[id].inquiry;
 assert.throws(()=>readInquiry(id,{...m,step:6}));
 assert.throws(()=>readInquiry(id,{...m,prediction:'x'.repeat(1201)}));
 now.items[Object.keys(transfer)[0]].transfer={draft:'не массив'};
 assert.throws(()=>read(now));
});
test('Для разных разделов есть задания без конспекта и новая ситуация спустя две недели',()=>{
 const m=inquiry(model.path[0].id,{}),day=86400000;
 assert.equal(recallDue(m),-1);
 m.start=1000;assert.equal(recallDue(m,999+day*3),-1);
 assert.equal(recallDue(m,1000+day*3),0);m.recall[0].compared=true;
 assert.equal(recallDue(m,1000+day*14),1);
 const situations=new Set();
 for(const [i] of model.path.entries()){
  const tasks=trials[i+1];assert.equal(tasks.length,3);
  for(const t of tasks){
   assert.ok(t.length===4&&t.every(s=>s.trim().length));
   assert.notEqual(t[1],t[2]);situations.add(t[0]);
  }
 }
 assert.equal(situations.size,510);
});
