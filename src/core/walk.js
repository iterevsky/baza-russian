import {readProgress} from './atlas.js';
import {stages} from './guided.js';

export const WALK_KEY='baza-russian-guided-v3';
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
 if(!hash||hash==='#')return {page:'home'};
 if(hash==='#program'||hash==='#extras')return {page:hash.slice(1)};
 try{
  const [a,b,...rest]=decodeURIComponent(hash.slice(1)).split('/');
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
  check(new Set(matches.map(q=>q.id)).size===matches.length,'Повтор задания: '+id);
  walk[id]={tasks:matches,opening:authored.openers?.[id]??null,writing:openIds.has(id)||!matches.length?'primary':'optional'};
 }
 return walk;
}
export function answerOK(q,value){
 return q.mode==='choice'?Number.isInteger(value)&&q.correct.includes(value):plain(value)&&q.accepted.some(a=>cmp(a,q.policy)===cmp(value,q.policy));
}
export const readyWriting=s=>typeof s==='string'&&s.trim().length>=12&&s.trim().split(/\s+/u).filter(x=>/\p{L}/u.test(x)).length>=3;
export const itemEmpty=()=>({draft:'',compared:false,task:null,answers:Object.create(null),legacy:null});
export const counted=(x,c)=>!!c.tasks.length&&c.tasks.every(q=>x?.answers[q.id]?.ok===true);
export function pillText(x,c){
 if(counted(x,c))return 'Решено';
 if(x?.compared)return 'Сравнили с образцом';
 if(Object.keys(x?.answers??{}).length||x?.draft?.trim()&&x.draft!==x?.legacy?.draft)return 'Есть работа';
 return x?.legacy?.done?'Прежняя сверка':x?.legacy?.draft?.trim()?'Старый черновик':'';
}
export function readWalk(raw,model,sections,walk){
 const sectionsSet=new Set(sections.map(x=>x.id));
 const out={version:3,last:null,items:Object.create(null),lastExtra:null,capstoneDrafts:Object.create(null),capstoneCompared:Object.create(null)};
 if(raw===null)return out;
 if(raw?.version===1){
  const old=readProgress(raw,model,sections);
  out.last=old.last?{id:old.last.id,focus:old.last.stage==='lesson'?'lesson':'task'}:null;
  out.lastExtra=old.lastExtra;Object.assign(out.capstoneDrafts,old.capstoneDrafts);
  for(const [id,x] of Object.entries(old.items)){
   const n=out.items[id]=itemEmpty();n.draft=x.draft;if(x.draft||x.checks.length||x.done)n.legacy={...x};
  }
  return out;
 }
 check(record(raw)&&raw.version===3&&own(raw,'last')&&record(raw.items)&&record(raw.capstoneDrafts)&&record(raw.capstoneCompared),'Неподходящая копия прогресса');
 check(raw.last===null||record(raw.last)&&model.core.has(raw.last.id)&&['lesson','task'].includes(raw.last.focus),'Неизвестное место учёбы');
 check(raw.lastExtra===null||model.units.get(raw.lastExtra)?.kind==='extra','Неизвестный факультатив');
 out.last=raw.last;out.lastExtra=raw.lastExtra;
 for(const [id,s] of Object.entries(raw.capstoneDrafts)){check(sectionsSet.has(id)&&draftOK(s),'Неподходящий черновик работы');out.capstoneDrafts[id]=s}
 for(const [id,v] of Object.entries(raw.capstoneCompared)){check(sectionsSet.has(id)&&v===true&&readyWriting(out.capstoneDrafts[id]),'Неподходящая сверка работы');out.capstoneCompared[id]=true}
 for(const [id,x] of Object.entries(raw.items)){
  check(model.ids.has(id)&&record(x)&&draftOK(x.draft)&&typeof x.compared==='boolean'&&(!x.compared||readyWriting(x.draft))&&record(x.answers),'Некорректная запись урока');
  const row=itemEmpty(),qs=new Map(walk[id].tasks.map(q=>[q.id,q]));
  check(x.task===null||qs.has(x.task),'Неизвестное задание урока');
  for(const [key,a] of Object.entries(x.answers)){
   const q=qs.get(key);
   check(q&&record(a)&&Number.isInteger(a.misses)&&a.misses>=0&&a.misses<=999&&typeof a.ok==='boolean','Некорректная попытка');
   const val=a.value;
   check(val===null?!a.ok&&a.misses>0:q.mode==='choice'?Number.isInteger(val)&&val>=0&&val<q.options.length:plain(val)&&val.length<=120,'Некорректный ответ');
   check(a.ok===answerOK(q,val),'Ответ не соответствует результату');
   row.answers[key]={value:val,ok:a.ok,misses:a.misses};
  }
  if(x.legacy!==null)row.legacy=readProgress({version:1,items:{[id]:x.legacy},last:null},model,sections).items[id];
  row.draft=x.draft;row.compared=x.compared;row.task=x.task;out.items[id]=row;
 }
 return out;
}
