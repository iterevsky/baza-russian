import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {loadRoute} from '../scripts/audit-route.mjs';
import {retired} from '../src/core/retired.js';
import {before50,oldWriting} from '../src/core/archive.js';
import {workshops,checkField,nextReview,dueAt,newLab,readLab} from '../src/core/writing.js';
import {counted,readWalk,itemEmpty,pillText,submitAnswer,routeFor,V50_KEY,V51_KEY,V52_KEY,WALK_KEY,PREVIOUS_WALK_KEY,LEGACY_WALK_KEY} from '../src/core/walk.js';

const {model,walk,capstones}=await loadRoute();
const sections=Object.keys(capstones).map(id=>({id}));
const read=x=>readWalk(JSON.parse(JSON.stringify(x)),model,sections,walk);
const current=Object.fromEntries(Object.entries(walk).map(([id,c])=>[id,c.tasks]));
const released41={...current,...before50};
const released40={...released41,...retired};
const signature=tasks=>createHash('sha256').update(JSON.stringify(Object.keys(tasks).sort().map(
 id=>[id,tasks[id].map(q=>[q.id,q.mode,q.stem,q.options,q.correct,q.policy,q.accepted])]
))).digest('hex');

test('Идентификатор, условие, порядок и ключ выпущенного задания остаются вместе',()=>{
 // При замене сохраняем прежнюю редакцию в истории и выдаём новый ID.
 assert.equal(signature(released40),'8f62e20feaefce3a3c887c51fc2437c458435ea0cbce7ea53dd4a82f56e8f790');
 assert.equal(signature(released41),'4ae72f3203e9a9a06e6902e60e177c495895e8815efec080c12a6a863349c76f');
 assert.deepEqual([LEGACY_WALK_KEY,PREVIOUS_WALK_KEY,V50_KEY,V51_KEY,V52_KEY,WALK_KEY],
  ['baza-russian-guided-v3','baza-russian-guided-v4','baza-russian-guided-v5','baza-russian-guided-v51','baza-russian-guided-v52','baza-russian-guided-v53']);
 assert.equal(Object.keys(retired).length,15);
 assert.equal(Object.keys(before50).length,16);
 const ids=new Set(Object.values(current).flat().map(q=>q.id));
 for(const q of [...Object.values(retired),...Object.values(before50)].flat()){
  assert(!ids.has(q.id),q.id);
  ids.add(q.id);
 }
});

function record40(mode='correct'){
 const state=read(null);state.version=3;
 state.last={id:model.path[109].id,focus:'task'};
 state.lastExtra=model.extras[0].id;
 for(const [id,qs] of Object.entries(released40)){
  const x=state.items[id]=itemEmpty();
  x.draft='Вечером пришло письмо от Анны. '+id;
  x.compared=true;
  for(const q of qs){
   const ok=mode==='correct';
   const value=ok?q.correct[0]:mode==='retry'?null:q.options.findIndex((_,i)=>!q.correct.includes(i));
   x.task=q.id;
   x.answers[q.id]={value,ok,misses:ok?0:1};
  }
 }
 for(const {id} of sections){
  state.capstoneDrafts[id]='Первый абзац не потерялся.';
  state.capstoneCompared[id]=true;
 }
 return state;
}

function checkTransfer(before,now){
 assert.equal(now.version,8);
 assert.equal(Object.keys(now.items).length,214);
 assert.equal(Object.keys(now.capstoneDrafts).length,12);
 for(const key of ['last','lastExtra','capstoneDrafts','capstoneCompared'])assert.deepEqual(now[key],before[key]);
 for(const [id,x] of Object.entries(before.items)){
  const expected={...x},y=now.items[id];
  if(oldWriting[id]&&x.draft){
   expected.oldDraft={text:x.draft,compared:x.compared};
   expected.draft='';expected.compared=false;
  }
  const archive=before.version===3&&retired[id]?'history':before50[id]?'archive':null;
  if(archive){
   if(x.task||Object.keys(x.answers).length)expected[archive]={task:x.task,answers:x.answers};
   expected.task=null;expected.answers=Object.create(null);
   assert.equal(counted(y,walk[id]),false,id);
  }
  assert.deepEqual(y,expected,id);
 }
 assert.deepEqual(read(now),now);
}

for(const mode of ['correct','wrong','retry']){
 test('Перенос 214 записей и 12 работ из версии 4.0 · '+mode,()=>{
  const before=record40(mode);
  checkTransfer(before,read(before));
 });
}

// Копия 4.1 с уже сохранёнными ответами 4.0 и новыми первыми попытками.
function record41(mode='corrected'){
 const state=record40();state.version=4;
 state.last={id:model.path[9].id,focus:'task'};
 for(const [id,qs] of Object.entries(released41)){
  const x=state.items[id];
  if(retired[id])x.history={task:x.task,answers:x.answers};
  x.task=null;x.answers=Object.create(null);
  if(mode==='corrected')x.helped=true;
  for(const q of qs){
   const miss=q.options.findIndex((_,i)=>!q.correct.includes(i));
   const ok=mode==='correct'||mode==='corrected';
   x.task=q.id;
   x.answers[q.id]={value:ok?q.correct[0]:mode==='retry'?null:miss,ok,
    misses:mode==='correct'?0:1,first:mode==='correct'?q.correct[0]:miss};
  }
  if(workshops[id])x.lab={
   guess:'Думаю, возможны два решения.',opened:true,checked:true,
   first:['Первый ответ','Второй ответ'],fields:workshops[id].inputs.map(q=>q[1]),
   revision:'Записал вывод точнее после сверки.',started:Date.UTC(2026,1,1),
   reviews:[{draft:'Первое повторение уже завершено.',compared:true},{draft:'Пока только набросок',compared:false}]
  };
 }
 return state;
}
for(const mode of ['correct','wrong','retry','corrected']){
 test('Перенос из 4.1 сохраняет 214 записей, 12 работ, первые попытки и три мастерские · '+mode,()=>{
  const before=record41(mode),now=read(before);
  checkTransfer(before,now);
  const tenth=now.items[model.path[9].id];
  assert(tenth.history&&tenth.archive);
  assert.notEqual(tenth.history.task,tenth.archive.task);
  assert.equal(Object.values(now.items).filter(x=>x.lab).length,3);
 });
}

test('После переноса 4.1 новые попытки и тексты независимы от архива. Подмену результата нельзя импортировать',()=>{
 const before=record41(),id=model.path[4].id,first=before50[id][0];
 const s=read(before),x=s.items[id],q=current[id][0];
 assert.equal(x.oldDraft.text,before.items[id].draft);
 assert.equal(pillText(x,walk[id]),'Задание обновлено');
 submitAnswer(x,q,q.correct[0]);
 x.draft='Здесь уже написан другой текст.';
 assert.deepEqual(read(s),s);
 assert.equal(x.oldDraft.text,before.items[id].draft);
 assert.deepEqual(x.archive.answers,before.items[id].answers);
 assert.throws(()=>read({...s,items:{[id]:before.items[id]}}));
 const a=x.archive.answers[first.id];
 a.first=a.value;
 assert.throws(()=>read(s),/первый ответ/);
 a.first=before.items[id].answers[first.id].first;
 a.ok=false;
 assert.throws(()=>read(s),/Ответ не соответствует/);
});

test('Пустые задания 4.1 не создают историю, несверенный текст остаётся несверенным',()=>{
 const s=record41(),id=model.path[4].id;
 s.items[id]=itemEmpty();
 const empty=read(s).items[id];
 assert.deepEqual(empty,itemEmpty());
 s.items[id].draft='Ещё пишу';
 assert.deepEqual(read(s).items[id],{...itemEmpty(),oldDraft:{text:'Ещё пишу',compared:false}});
});

test('Старые критерии сверки и текст сохраняются при прямом импорте и через 4.1',()=>{
 const s=record41(),legacy={version:1,last:null,items:{}};
 for(const [id,practice] of Object.entries(oldWriting)){
  legacy.items[id]=s.items[id].legacy={
   draft:'Моя самая первая работа.',checks:practice.criteria.map((_,i)=>i),done:true
  };
 }
 const direct=read(legacy),via41=read(s);
 checkTransfer(s,via41);
 for(const [id,old] of Object.entries(legacy.items)){
  assert.deepEqual(direct.items[id].legacy,old,id);
  assert.deepEqual(direct.items[id].oldDraft,{text:old.draft,compared:false},id);
  assert.equal(direct.items[id].draft,'',id);
  assert.equal(via41.items[id].oldDraft.text,s.items[id].draft,id);
  assert.notEqual(via41.items[id].oldDraft.text,old.draft,id);
 }
 assert.deepEqual(read(direct),direct);
});

test('Старый зачёт не переносится на тот же номер кнопки. История и новая попытка сосуществуют',()=>{
 const id=model.path[165].id,oldCopy=record40(),s=read(oldCopy),x=s.items[id],q=current[id][0];
 assert.equal(q.correct[0],retired[id][0].correct[0]);assert.equal(Object.keys(x.answers).length,0);
 submitAnswer(x,q,0);submitAnswer(x,q,q.correct[0]);
 assert.equal(x.answers[q.id].first,0);assert(x.answers[q.id].ok);
 assert.deepEqual(read(s),s);
 assert.throws(()=>read({...s,items:{[id]:oldCopy.items[id]}}));
 x.history.answers['uni-22'].ok=false;
 assert.throws(()=>read(s));
});
test('Первая попытка, исправление и обращение к разбору различаются',()=>{
 const q=current[model.path[0].id][0],c={tasks:[q]};
 const row=itemEmpty();
 submitAnswer(row,q,q.correct[0]);
 assert.equal(pillText(row,c),'С первого раза');
 row.helped=true;assert.equal(pillText(row,c),'С разбором');
 const other=itemEmpty(),miss=q.options.findIndex((_,i)=>!q.correct.includes(i));
 submitAnswer(other,q,miss);other.answers[q.id].value=null;submitAnswer(other,q,q.correct[0]);
 assert.equal(other.answers[q.id].first,miss);assert.equal(pillText(other,c),'После исправления');
});
test('Новые примеры открываются на третьи и четырнадцатые сутки. Работы сохраняются отдельно',()=>{
 for(const [id,w] of Object.entries(workshops)){
  const lab=newLab(id),start=Date.UTC(2026,10,12);
  assert.equal(nextReview(lab),-1);
  assert.equal(routeFor('#repeat/'+id,model).page,'repeat');
  lab.opened=true;lab.started=start;lab.guess='Сначала так';lab.revision='Уточнённая фраза.';
  assert.equal(w.repeats.length,2);assert.notEqual(w.repeats[0].prompt,w.repeats[1].prompt);
  for(const [i,days] of [3,14].entries()){
   const time=start+days*86400000;
   assert.equal(dueAt(lab,i),time);assert.equal(nextReview(lab,time-1),-1);
   assert.equal(nextReview(lab,time),i);
   lab.reviews[i]={draft:w.repeats[i].sample,compared:true};
  }
  assert.equal(nextReview(lab,start+50*86400000),-1);
  assert.deepEqual(readLab(id,lab),lab);
  assert.throws(()=>readLab(id,{...lab,started:null}));
  assert.throws(()=>readLab(id,{...lab,revision:'я'.repeat(12001)}));
 }
 assert.equal(routeFor('#repeat/'+model.path[0].id,model).page,'missing');
});
test('Краткая проверка различает пробел, обе границы и доли. Свободный текст не оценивается',()=>{
 const [a,b,c]=[81,106,167].map(n=>model.path[n-1].id);
 assert(checkField(a,0,'Тоже').ok);assert(!checkField(a,0,'то же').ok);
 assert(checkField(a,1,' то   же ').ok);assert(!checkField(a,1,'тоже').ok);
 assert(!checkField(b,0,'Марину пригласили, как редактора.').ok);
 assert(checkField(b,1,'Марина, как опытный редактор, заметила ошибку.').ok);
 assert.match(checkField(b,1,'Марина, как опытный редактор заметила ошибку.').message,/одна граница/);
 assert(!checkField(b,1,'Марина, как опытный редактор, пропустила ошибку.').ok);
 assert(checkField(c,0,'10,00 %').ok);assert(checkField(c,1,'20').ok);assert(!checkField(c,0,'0,1').ok);
 for(const id of [a,b,c]){
  const lab=newLab(id);
  lab.fields=workshops[id].inputs.map(q=>q[1]);lab.checked=lab.opened=true;
  const x={...itemEmpty(),lab};
  assert(!counted(x,walk[id]));assert.equal(pillText(x,walk[id]),'Есть работа');
 }
});
