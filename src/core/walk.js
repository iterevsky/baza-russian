import {readProofs} from './proof.js';
import {readWork} from './application.js';
import {readScenes,readParts} from './hearing.js';
import {before50,oldWriting} from './archive.js';
import {readEar} from './ear.js';
import {readProgress} from './atlas.js';
import {stages} from './guided.js';

import {retired} from './retired.js';
import {readInquiry,readExam} from './inquiry.js';
import {readTransfer} from './transfer.js';
import {readFinalReader,readLab,readyWriting,workshops} from './writing.js';
export {readyWriting};
export const LEGACY_WALK_KEY='baza-russian-guided-v3';
export const PREVIOUS_WALK_KEY='baza-russian-guided-v4';
export const V50_KEY='baza-russian-guided-v5';
export const V51_KEY='baza-russian-guided-v51';
export const WALK_KEY='baza-russian-guided-v53';
export const V52_KEY='baza-russian-guided-v52';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const plain=x=>typeof x==='string'&&!!x.trim();
const own=(o,k)=>Object.hasOwn(o,k);
const get=(o,k)=>own(o,k)?o[k]:undefined;
const check=(v,s)=>{if(!v)throw new Error(s)};
const draftOK=x=>typeof x==='string'&&x.length<=12000;
export const names={',':'Запятая',';':'Точка с запятой',':':'Двоеточие','—':'Тире','–':'Короткое тире','-':'Дефис','.':'Точка','?':'Вопросительный знак','!':'Восклицательный знак','...':'Многоточие',', —':'Запятая и тире','нет':'Без знака'};
export const URLFor=id=>'#'+encodeURIComponent(id);
export const sideURL=(kind,id)=>'#'+kind+'/'+encodeURIComponent(id);
export function routeFor(hash,model){
 if(/^#intro\/[1-8]$/u.test(hash))return {page:'intro',n:Number(hash.at(-1))};
 if(!hash||hash==='#')return {page:'home'};
 if(['#practice','#journal','#program','#extras','#help','#search','#reviews','#sound','#data'].includes(hash))return {page:hash.slice(1)};
 try{
  const [a,b,...rest]=decodeURIComponent(hash.slice(1)).split('/');
  if(rest.length===1&&/^(?:rule|example|goal|fact|terms|memory|step-\d{1,3}|hint-[а-яё\u0301 -]{1,100})$/u.test(rest[0])){
   if(a==='view'&&model.core.has(b))return {page:'lesson',id:b,preview:true,fragment:rest[0]};
   if(['extra','case'].includes(a)&&model.units.get(b)?.kind===a)return {page:a,id:b,fragment:rest[0]};
  }
  if(!rest.length&&a==='practice'&&model.core.has(b))return {page:'lesson',id:b,preview:true,focus:'task',practice:true};
  if(!rest.length&&a==='section'&&b&&model.path?.some(l=>l.sectionId===b))return {page:'section',id:b};
  if(!rest.length&&['proof','later'].includes(a)&&model.core.has(b))return {page:a,id:b};
  if(!rest.length&&a==='recall'&&model.core.has(b))return {page:'recall',id:b};
  if(!rest.length&&a==='repeat'&&model.core.has(b)&&Object.hasOwn(workshops,b))return {page:'repeat',id:b};
  if(!rest.length&&['view','case','extra','capstone'].includes(a)&&b){
   if(a==='view'&&model.core.has(b))return {page:'lesson',id:b,preview:true};
   if(a==='capstone'||model.units.get(b)?.kind===a)return {page:a,id:b};
  }
  if(!rest.length&&(b===undefined||stages.includes(b))&&model.core.has(a))return {page:'lesson',id:a,focus:b&&b!=='lesson'?'task':null};
 }catch{}
 return {page:'missing'};
}
const openIds=new Set([
 'ru.stylistics.editorial-diagnosis.foundation','ru.stylistics.revision-comparison.foundation',
 'ru.argumentation.thesis-evidence.foundation','ru.argumentation.reasoning-counterarguments.foundation',
 'ru.argumentation.business-correspondence.foundation','ru.argumentation.analytical-memo.foundation',
 'ru.argumentation.public-science-writing.foundation','ru.argumentation.oral-speech-discussion.foundation',
 'ru.argumentation.independent-writing.foundation','case.route-24','case.syntax-16','extra.craft-01','extra.craft-02','extra.craft-03'
]);
const cmp=(s,policy)=>{s=String(s).normalize('NFC').trim().replace(/\s+/gu,' ');return policy==='form'?s:s.replace(/(?<=[\p{L}\p{N}])\.$/u,'').toLocaleLowerCase('ru')};
const gradeWords=/^[\p{L}\p{M}\d][\p{L}\p{M}\d %./—-]*$/u;
const punctuation='[знак]';
const signLabels={'запятая':',','точка с запятой':';','двоеточие':':','тире':'—','без знака':'нет','без запятой':'нет','точка':'.','вопросительный знак':'?','восклицательный знак':'!','многоточие':'...','никакого знака':'нет','ничего':'нет','нет знака':'нет','знак не нужен':'нет','не нужен знак':'нет','короткое тире':'–','дефис':'-','запятая и тире':', —'};
const atMost=(t,x,n)=>t.split(x).length-1<=n;
const compareSlides={};
function legacyQuestion(q,i){
 const choose=(stem,options,correct)=>({mode:'choice',id:q.id,stem,options,correct,feedback:options.map(()=>q.ex)});
 if(q.type==='single-choice'&&q.options.length<=4){
  const stem=q.prompt.replaceAll(punctuation,'___').replace(/ Назовите знак согласно редакторской задаче: [^.]+\. /u,' ');
  const options=q.options.map(x=>get(signLabels,x)??x);
  return choose(stem,stem.includes('___')&&options.every(x=>own(names,x))?options:q.options,q.expected);
 }
 if(q.type!=='text-edit'||q.scope!=='written')return null;
 if(q.stressWord){
  const v=[...q.stressWord],opts=[];
  for(let j=0;j<v.length;j++)if(/[аеёиоуыэюя]/iu.test(v[j]))opts.push(v.slice(0,j+1).join('')+'\u0301'+v.slice(j+1).join(''));
  if(opts.length<=4)return choose(q.raw.replace(/\s*[.:]?\s*(?:укажите|отметьте|выберите)\s+номер ударного слога[^.?!]*[.?!]?$/iu,'')+'. Где ударение?',opts,[Number(q.accepted[0])-1]);
 }
 const key=q.accepted[0];
 if(q.raw.split('□').length===2&&q.accepted.every(a=>own(names,a))){
  const against={':':['—','нет'],'—':[':','нет'],',':['нет',':'],'нет':[',','—'],'.':['?','!'],'...':['.','!']};
  const options=[...new Set([...(get(against,key)??[',','нет']),...q.accepted])].slice(0,4);
  if(i%2===0)options.reverse();
  const stem=q.raw.replace('□','___').replace(/; три точки(?=\))/u,'');
  return choose(stem,options,options.map((x,j)=>q.accepted.includes(x)?j:-1).filter(x=>x>=0));
 }
 if(/Да или нет\.?$/iu.test(q.raw)&&['да','нет'].includes(key.toLowerCase()))return choose(q.raw.replace(/\s*(?:Ответ(?:ьте)?:?\s*)?Да или нет\.?$/iu,''),['да','нет'],[key.toLowerCase()==='да'?0:1]);
 const pair=q.raw.match(/^(.*?):\s*([\p{L}\d][\p{L}\d -]{0,35})\s+(?:или|\/)\s+([\p{L}\d][\p{L}\d -]{0,35})\?$/u);
 if(pair){
  const options=[pair[2],pair[3]].map(x=>x.trim());
  if(i%2===1)options.reverse();
  const selected=options.map((x,j)=>q.accepted.some(a=>cmp(a,'concept')===cmp(x,'concept'))?j:-1).filter(j=>j>=0);
  if(selected.length===1)return choose(pair[1]+'?',options,selected);
 }
 if(q.raw.length>255||!q.accepted.every(x=>x.length<=36&&gradeWords.test(x)))return null;
 if(/^Как|^Почему|^Объясните/i.test(q.raw)&&!/(?:цифр|[Вв]ыпишите|[Вв]ведите|[Нн]азовите|[Нн]апишите|[Уу]кажите|[Кк]раткий ответ)/u.test(q.raw+' '+q.prompt))return null;
 const spelling=/[.…]|(?:напишите|впишите) (?:слово|букву) уч/iu.test(q.raw);
 return {mode:'short',id:q.id,stem:q.raw,accepted:q.accepted,policy:'concept',help:spelling?'Напишите нужное слово или запрошенную форму.':'Введите краткий ответ из условия.',correctFeedback:q.ex,wrongFeedback:spelling?'Проверьте, какую форму требует фраза, и повторите.':q.ex};
}
function authorChoice(q,i,id){
 const n=q.id??id+'.v4.'+(i+1);
 const correct=Array.isArray(q.correct)?[...new Set(q.correct)]:[q.correct];
 check(/^[a-z0-9._-]+$/i.test(n)&&plain(q.stem)&&q.stem.length<=720&&atMost(q.stem,'___',1),'Некорректное условие: '+n);
 check(Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=4&&q.options.every(plain)&&new Set(q.options).size===q.options.length,'Варианты: '+n);
 check(correct.length>=1&&correct.length<q.options.length&&correct.every(j=>Number.isInteger(j)&&j>=0&&j<q.options.length),'Ключ: '+n);
 check(Array.isArray(q.feedback)&&q.feedback.length===q.options.length&&q.feedback.every(plain),'Обратная связь: '+n);
 if(q.source)check(plain(q.source.title)&&/^https:\/\/[^\s]+$/.test(q.source.url),'Источник: '+n);
 const converted=q.options.map(x=>get(signLabels,x.trim().toLowerCase())??x);
 const options=q.stem.includes('___')&&converted.every(x=>own(names,x))&&new Set(converted).size===converted.length?converted:q.options;
 return {...q,id:n,correct,options,mode:'choice'};
}
export function buildWalk(model,course,authored){
 check(authored?.version===1&&record(authored.exercises),'Не весь комплект упражнений загружен.');
 for(const id of Object.keys(authored.exercises))check(model.ids.has(id),'Неизвестная тема: '+id);
 for(const [id,txt] of Object.entries(authored.openers??{}))check(model.ids.has(id)&&plain(txt)&&txt.length<=340,'Короткий пример: '+id);
 const src=new Map(course.lessons.map(l=>[l.id,l.practice])),walk=Object.create(null);
 for(const id of model.ids){
  const qs=get(authored.exercises,id);
  const matches=qs?qs.map((q,i)=>authorChoice(q,i,id)):
   openIds.has(id)?[]:(src.get(id)??[]).map(legacyQuestion).filter(q=>q&&atMost(q.stem,'___',1)&&(!q.options||new Set(q.options).size===q.options.length&&q.correct.length<q.options.length)).sort((a,b)=>Number(b.mode==='choice')-Number(a.mode==='choice')).slice(0,1);
  // Разборы к прежним кнопкам привязаны к тексту варианта. Само задание и его история остаются прежними.
  for(const q of matches){
   const notes=get(authored.choiceNotes??{},q.id);
   if(notes===undefined)continue;
   check(q.mode==='choice'&&record(notes)&&Object.keys(notes).length===q.options.length&&q.options.every(s=>plain(get(notes,s))),'Разбор вариантов '+q.id);
   q.feedback=q.options.map(s=>notes[s]);
  }
  check(new Set(matches.map(q=>q.id)).size===matches.length,'Повтор задания: '+id);
  walk[id]={tasks:matches,opening:authored.openers?.[id]??null,writing:openIds.has(id)||!matches.length?'primary':'optional'};
 }
 return walk;
}
export function answerOK(q,value){
 return q.mode==='choice'?Number.isInteger(value)&&q.correct.includes(value):plain(value)&&q.accepted.some(a=>cmp(a,q.policy)===cmp(value,q.policy));
}
export const itemEmpty=()=>({draft:'',compared:false,task:null,answers:Object.create(null),legacy:null});
export const counted=(x,c)=>!!c.tasks.length&&c.tasks.every(q=>x?.answers[q.id]?.ok===true);
export function pillText(x,c){
 if(counted(x,c)){
  if(x.compared)return 'Проверка и сверка текста';
  if(c.tasks.some(q=>x.answers[q.id].misses>0))return 'После исправления';
  if(x.helped)return 'С разбором';
  return c.tasks.every(q=>own(x.answers[q.id],'first'))?'С первого раза':'Прежние ответы';
 }
 if(x?.compared)return 'Сравнили с образцом';
 if(x?.transfer||x?.inquiry?.first||x?.ear||x?.lab?.guess?.trim()||x?.lab?.opened||Object.keys(x?.answers??{}).length||x?.draft?.trim()&&x.draft!==x?.legacy?.draft)return 'Есть работа';
 if(x?.history||x?.archive||x?.oldDraft)return 'Задание обновлено';
 return x?.legacy?.done?'Прежняя сверка':x?.legacy?.draft?.trim()?'Старый черновик':'';
}
// Идентификаторы выпущенных вопросов неизменяемы. Состав проверяет тест совместимости.
export function submitAnswer(row,q,value){
 const prev=row.answers[q.id];
 if(prev?.ok)return;
 const ok=answerOK(q,value);
 const a={value,ok,misses:Math.min(999,(prev?.misses??0)+(ok?0:1))};
 if(!prev)a.first=value;
 else if(own(prev,'first'))a.first=prev.first;
 row.answers[q.id]=a;
 row.task=q.id;
}
function readAnswers(questions,source,legacy=false){
 const qs=new Map(questions.map(q=>[q.id,q]));
 const out={task:source.task,answers:Object.create(null)};
 check(record(source.answers)&&(source.task===null||qs.has(source.task)),'Неизвестное задание урока');
 for(const [key,a] of Object.entries(source.answers)){
  const q=qs.get(key);
  check(q&&record(a)&&Number.isInteger(a.misses)&&a.misses>=0&&a.misses<=999&&typeof a.ok==='boolean','Некорректная попытка');
  const valid=v=>q.mode==='choice'?Number.isInteger(v)&&v>=0&&v<q.options.length:plain(v)&&v.length<=120;
  check((a.value===null||valid(a.value))&&(a.ok||a.misses>0)&&a.ok===answerOK(q,a.value),'Ответ не соответствует результату');
  const result=out.answers[key]={value:a.value,ok:a.ok,misses:a.misses};
  if(!legacy&&own(a,'first')){
   check(valid(a.first)&&(a.misses===0?a.ok&&a.first===a.value:!answerOK(q,a.first)),'Некорректный первый ответ');
   result.first=a.first;
  }
 }
 return out;
}
export function readWalk(raw,model,sections,walk){
 const sectionsSet=new Set(sections.map(x=>x.id));
 const out={version:8,proofs:Object.create(null),edits:Object.create(null),last:null,items:Object.create(null),lastExtra:null,capstoneDrafts:Object.create(null),capstoneCompared:Object.create(null)};
 if(raw===null)return out;
 if(raw?.version===1){
  const old=readProgress(raw,model,sections);
  out.last=old.last?{id:old.last.id,focus:old.last.stage==='lesson'?'lesson':'task'}:null;
  out.lastExtra=old.lastExtra;Object.assign(out.capstoneDrafts,old.capstoneDrafts);
  for(const [id,x] of Object.entries(old.items)){
   const n=out.items[id]=itemEmpty();if(own(oldWriting,id)&&x.draft)n.oldDraft={text:x.draft,compared:false};else n.draft=x.draft;if(x.draft||x.checks.length||x.done)n.legacy={...x};
  }
  return out;
 }
 check(record(raw)&&[3,4,5,6,7,8].includes(raw.version)&&own(raw,'last')&&record(raw.items)&&record(raw.capstoneDrafts)&&record(raw.capstoneCompared),'Неподходящая копия прогресса');
 check(raw.last===null||record(raw.last)&&model.core.has(raw.last.id)&&['lesson','task'].includes(raw.last.focus),'Неизвестное место учёбы');
 check(raw.lastExtra===null||model.units.get(raw.lastExtra)?.kind==='extra','Неизвестный факультатив');
 if(raw.version>=6&&own(raw,'exam')){
  out.exam=readExam(raw.exam);
  if(raw.version>=7&&own(raw.exam,'application'))out.exam.application=readWork(raw.exam.application,4,raw.exam.compared);
  if(raw.version>=7&&own(raw.exam,'parts')){
   out.exam.parts=readParts(raw.exam.parts);
   if(raw.version===7){
    out.exam.previousParts=out.exam.parts.slice(1,3);
    for(const i of [1,2])out.exam.parts[i]={heard:false,text:false,first:null,answer:null};
   }
  }
  if(raw.version===8&&own(raw.exam,'previousParts')){
   const saved=raw.exam.previousParts;
   check(Array.isArray(saved)&&saved.length===2&&out.exam.parts,'Нет прежней работы');
   out.exam.previousParts=readParts([out.exam.parts[0],...saved,...out.exam.parts.slice(3)]).slice(1,3);
  }
  if(raw.version===6&&(raw.exam.compared||out.exam.packet.first))out.exam.packet.written=true;
 }
 if(raw.version===8)Object.assign(out,readProofs(raw,sectionsSet));
 out.last=raw.last;out.lastExtra=raw.lastExtra;
 for(const [id,s] of Object.entries(raw.capstoneDrafts)){check(sectionsSet.has(id)&&draftOK(s),'Неподходящий черновик работы');out.capstoneDrafts[id]=s}
 for(const [id,v] of Object.entries(raw.capstoneCompared)){check(sectionsSet.has(id)&&v===true&&readyWriting(out.capstoneDrafts[id]),'Неподходящая сверка работы');out.capstoneCompared[id]=true}
 for(const [id,x] of Object.entries(raw.items)){
  check(model.ids.has(id)&&record(x)&&draftOK(x.draft)&&typeof x.compared==='boolean'&&(!x.compared||readyWriting(x.draft))&&record(x.answers),'Некорректная запись урока');
  const row=itemEmpty(),old=get(retired,id);
  if(raw.version===3&&old){
   // В старом файле нет нового вопроса, даже когда верна та же кнопка.
   const history=readAnswers(old,x,true);
   if(history.task||Object.keys(history.answers).length)row.history=history;
  }else if(raw.version<5&&own(before50,id)){
   const a=readAnswers(before50[id],x,raw.version===3);
   if(a.task||Object.keys(a.answers).length)row.archive=a;
  }else{
   Object.assign(row,readAnswers(walk[id].tasks,x,raw.version===3));
  }
  if(raw.version>=6){
   if(own(x,'inquiry'))row.inquiry=readInquiry(id,x.inquiry);
   if(own(x,'transfer')){row.transfer=readTransfer(id,x.transfer);check(row.transfer,'Неверная запись дополнительной задачи')}
  }
  if(raw.version===6&&row.inquiry?.proof&&(x.compared||row.inquiry.proof.first))row.inquiry.proof.written=true;
  if(raw.version>=7){
   if(own(x,'application')){
    check(model.core.has(id),'Неизвестный урок для самостоятельной работы');
    row.application=readWork(x.application,model.book[id].practice.criteria.length,x.compared);
   }
   if(own(x,'listening'))row.listening=readScenes(model.lessons.get(id)?.number,x.listening);
  }
  if(raw.version>=5){
   if(own(x,'archive')){
    check(own(before50,id)&&record(x.archive),'Неизвестная редакция');
    row.archive=readAnswers(before50[id],x.archive);
   }
   if(own(x,'oldDraft')){
    const a=x.oldDraft;
    check(own(oldWriting,id)&&record(a)&&draftOK(a.text)&&typeof a.compared==='boolean'&&(!a.compared||readyWriting(a.text)),'Неизвестная письменная работа');
    row.oldDraft={text:a.text,compared:a.compared};
   }
   if(own(x,'final')){
    check(id==='ru.argumentation.independent-writing.foundation'&&record(x.final)&&draftOK(x.final.revision)&&draftOK(x.final.reason),'Ошибка в итоговой редакции');
    row.final={revision:x.final.revision,reason:x.final.reason};
    if(raw.version>=8&&own(x.final,'hours')){
     check(Array.isArray(x.final.hours)&&x.final.hours.length===2&&x.final.hours.every(s=>typeof s==='string'&&s.length<=8),'Ошибка в часах приёма');
     row.final.hours=[...x.final.hours];
    }
    if(raw.version>=6&&own(x.final,'reader'))row.final.reader=readFinalReader(x.final.reader);
   }
   if(own(x,'ear'))row.ear=readEar(id,x.ear);
  }
  if(raw.version>=4){
   if(own(x,'history')){
    check(old&&record(x.history),'Неизвестная история урока');
    row.history=readAnswers(old,x.history,true);
   }
   if(own(x,'lab')){
    row.lab=readLab(id,x.lab);
    check((!x.compared||row.lab.opened)&&(row.lab.started===null||x.compared),'Проверьте сверку текста');
   }
   if(own(x,'helped')){check(x.helped===true,'Неверная отметка о помощи');row.helped=true}
  }
  if(x.legacy!==null)row.legacy=readProgress({version:1,items:{[id]:x.legacy},last:null},model,sections).items[id];
  if(raw.version<5&&own(oldWriting,id)&&x.draft){
   row.oldDraft={text:x.draft,compared:x.compared};
  }else{row.draft=x.draft;row.compared=x.compared}
  out.items[id]=row;
 }
 return out;
}
