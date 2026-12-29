import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {itemEmpty,readWalk,routeFor,URLFor} from '../src/core/walk.js';
import {inquiry,introLesson} from '../src/core/inquiry.js';
import {coursePlan} from '../src/core/course-plan.js';
import {earBlank} from '../src/core/ear.js';
import {workshops,newLab} from '../src/core/writing.js';
import {startWork,day} from '../src/core/application.js';
import {homeHTML,programHTML,sectionHTML} from '../src/course-view.js';

const {model:m,walk}=await loadRoute();
const sections=Object.keys(m.sectionTitles).map(id=>({id}));
const fresh=()=>readWalk(null,m,sections,walk);
const now=1800000000000;
const plan=(s,t=now)=>coursePlan(s,m.path,walk,t);

test('5.4 Первое открытие ведёт к уроку 1 и ничего не засчитывает',()=>{
 const state=fresh(),snapshot=JSON.stringify(state);
 const p=plan(state),html=homeHTML(p,m,sections,state,m.titleById);
 assert.equal(p.current.id,introLesson);
 assert.equal(p.done,0);assert.equal(p.today.length+p.future.length,0);
 assert.equal(p.list.filter(l=>l.started).length,0);
 assert.ok(html.includes('id="resume" href="'+URLFor(introLesson)+'">Начать первый урок'));
 assert.doesNotMatch(html,/из 170 уроков пройдено|Попробовать на № 12|Пора повторить/);
 assert.equal(JSON.stringify(state),snapshot);
});
test('5.4 Все ссылки разделов и занятий открывают известные страницы',()=>{
 const p=plan(fresh());let total=0;
 const links=html=>[...html.matchAll(/href="([^"]+)"/g)].map(r=>r[1]);
 const chapters=links(programHTML(p,sections,m,m.titleById));
 assert.equal(chapters.filter(s=>s.startsWith('#section/')).length,12);
 for(const href of chapters)assert.notEqual(routeFor(href,m).page,'missing',href);
 for(const {id} of sections){
  assert.deepEqual(routeFor('#section/'+id,m),{id,page:'section'});
  for(const href of links(sectionHTML(p,id,sections,m,m.titleById))){
   const r=routeFor(href,m);assert.notEqual(r.page,'missing',href);
   if(r.page==='lesson'){assert.equal(m.lessons.get(r.id).sectionId,id);assert.ok(!r.preview);total++}
  }
 }
 assert.equal(total,170);assert.equal(routeFor('#section/invalid',m).page,'missing');
});
test('5.4 Восстанавливается открытая часть практики и место из меню',()=>{
 const s=fresh(),x=s.items[introLesson]=itemEmpty(),a=inquiry(introLesson,x);
 Object.assign(a,{step:3,part:'proof',startChoice:0,startWrite:true});
 s.last={id:m.path[1].id,focus:'lesson'};
 const copy=()=>readWalk(JSON.parse(JSON.stringify(s)),m,sections,walk);
 assert.deepEqual(copy().items[introLesson].inquiry,a);
 assert.equal(plan(copy()).current.n,2);
 assert.equal(plan(copy()).done,0);
 a.startChoice=3;assert.throws(copy);a.startChoice=1;a.part='no-such-part';assert.throws(copy);
});
test('5.4 Данные без полей нового интерфейса загружаются',()=>{
 const s=fresh(),x=s.items[introLesson]=itemEmpty();
 x.draft='Курсы откроют в сентябре после ремонта.';
 x.inquiry={step:0,first:'',start:null,recall:[{draft:'',compared:false},{draft:'',compared:false}]};
 s.last={id:introLesson,focus:'task'};
 const copy=readWalk(JSON.parse(JSON.stringify(s)),m,sections,walk);
 assert.equal(copy.items[introLesson].draft,x.draft);assert.equal(plan(copy).current.n,1);
});
test('5.4 Календарь не показывает будущие задания как доступные',()=>{
 const s=fresh(),x=s.items[introLesson]=itemEmpty(),a=x.application=startWork();
 a.start=now;a.runs[0].choice=a.runs[0].first=1;
 s.proofs[1]=[{time:now,draft:["субботу","на"]}];
 assert.equal(plan(s).today.length,0);
 assert.deepEqual(plan(s).future.map(r=>r.at),[now+3*day,now+14*day]);
 a.runs[0].help=true;assert.deepEqual(plan(s).today.map(r=>r.url),['#recall/'+introLesson]);
 a.runs[1].choice=1;
 assert.equal(plan(s,now+14*day-1).today.length,0);
 assert.equal(plan(s,now+14*day).today.length,2);
 s.proofs[1].push({time:now+14*day});a.runs[2].choice=1;
 assert.equal(plan(s,now+15*day).today.length,0);
});
test('5.4 Повторение по слуху и письмо не сбивают основной маршрут',()=>{
 const s=fresh(),id=m.path[11].id,labId=Object.keys(workshops)[0];
 s.last={id:m.path[1].id,focus:'lesson'};
 s.items[id]={...itemEmpty(),ear:{...earBlank(),start:now}};
 s.items[labId]={...itemEmpty(),lab:{...newLab(labId),started:now}};
 const p=plan(s,now+15*day);
 assert.deepEqual(p.today.map(v=>v.url).sort(),['#repeat/'+labId,'#view/'+id]);
 assert.equal(p.current.n,2);assert.equal(p.done,0);
});
