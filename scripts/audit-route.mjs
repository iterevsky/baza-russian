import {displayOrder} from '../src/core/order.js';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {loadCourseIndex} from '../src/core/content.js';
import {learningPath} from '../src/core/learning-path.js';
import {buildAtlas} from '../src/core/atlas.js';
import {validateCapstones} from '../src/core/guided.js';
import {buildWalk,answerOK,counted,itemEmpty} from '../src/core/walk.js';

const json=url=>readFile(url,'utf8').then(JSON.parse);
const file=name=>json(new URL('../content/'+name+'.json',import.meta.url));
export async function loadRoute(){
 const [course,book,atlas,work,authored,pkg]=await Promise.all([
  loadCourseIndex(async url=>({ok:true,json:()=>json(url)})),
  file('guided-lessons'),file('atlas'),file('capstones'),file('quick-practice'),
  json(new URL('../package.json',import.meta.url))
 ]);
 const model=buildAtlas(learningPath(course),book,atlas);
 const walk=buildWalk(model,course,authored);
 const capstones=validateCapstones(work,course.catalog.sections);
 return {release:pkg.version,model,walk,authored,capstones};
}

const text=s=>typeof s==='string'&&s.trim().length>0;
const normalize=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ');
const unique=xs=>new Set(xs.map(normalize)).size;
// В каждом уроке нажимаем одну и ту же кнопку. При первой ошибке переходим дальше.
function passes(card,index){
 const state=itemEmpty();
 for(const q of card.tasks){
  if(q.mode!=='choice'||index>=q.options.length)return false;
  const value=displayOrder(q)[index];
  if(!answerOK(q,value))return false;
  state.answers[q.id]={value,ok:true,misses:0};
 }
 return counted(state,card);
}
function summarize(rows){
 const questions=rows.flatMap(l=>l.questions);
 const checked=rows.filter(l=>l.questions.length).length;
 const first=rows.filter(l=>l.buttons.includes(1)).length;
 return {units:rows.length,checked,writingOnly:rows.length-checked,
  oneQuestion:rows.filter(l=>l.questions.length===1).length,questions:questions.length,
  authored:questions.filter(q=>q.origin==='author').length,bank:questions.filter(q=>q.origin==='bank').length,
  commonFeedback:questions.filter(q=>q.commonFeedback).length,
  first,firstPercent:checked?Number((first*100/checked).toFixed(1)):null};
}
function streaks(rows){
 const result=[];
 for(const button of new Set(rows.flatMap(l=>l.buttons))){
  let start=0;
  for(let i=0;i<=rows.length;i++){
   if(rows[i]?.buttons.includes(button))continue;
   if(i-start>=2)result.push({button,from:start+1,to:i,length:i-start});
   start=i+1;
  }
 }
 return result.sort((a,b)=>b.length-a.length||a.from-b.from);
}

export function auditRoute({release,model,walk,authored,capstones}){
 const errors=[],warnings=[],units=new Set(),questions=new Set();
 const rows=[];
 for(const [group,lessons] of Object.entries({main:model.path,cases:model.cases,extras:model.extras})){
  for(const [i,{id,title}] of lessons.entries()){
   if(!text(id)||units.has(id)||!text(title))errors.push('Пустое название или неверный идентификатор урока '+id);
   units.add(id);
   const card=walk[id],origin=Object.hasOwn(authored.exercises,id)?'author':'bank';
   const row={id,title,group,number:i+1,questions:[],buttons:[]};
   rows.push(row);
   if(!Array.isArray(card?.tasks)||(!card.tasks.length&&(card.writing!=='primary'||origin==='author'))){
    errors.push('Нет действующего задания в '+id);continue;
   }
   for(const q of card.tasks){
    const key=id+' / '+q.id;
    if(!text(q.id)||questions.has(q.id))errors.push('Пустой или повторный идентификатор вопроса '+key);
    questions.add(q.id);
    if(!text(q.stem))errors.push('Пустое условие '+key);
    const item={id:q.id,mode:q.mode,origin,commonFeedback:false};
    row.questions.push(item);
    if(q.mode==='choice'){
     const {options,correct,feedback}=q;
     if(!Array.isArray(options)||options.length<2||!options.every(text)||unique(options)!==options.length||
        !Array.isArray(feedback)||feedback.length!==options.length||!feedback.every(text)){
      errors.push('Пустые или повторные варианты либо неполный разбор '+key);continue;
     }
     if(!Array.isArray(correct)||!correct.length||correct.length>=options.length||new Set(correct).size!==correct.length||
        !correct.every(n=>Number.isInteger(n)&&n>=0&&n<options.length)||
        options.some((_,n)=>answerOK(q,n)!==correct.includes(n))||answerOK(q,null)){
      errors.push('Некорректный ключ '+key);continue;
     }
     item.options=options.length;
     item.canonicalButtons=correct.map(n=>n+1);
     item.correctButtons=displayOrder(q).flatMap((n,position)=>correct.includes(n)?[position+1]:[]);
     item.commonFeedback=unique(feedback)===1;
    }else if(q.mode!=='short'||![q.help,q.correctFeedback,q.wrongFeedback].every(text)||
             !Array.isArray(q.accepted)||!q.accepted.length||!q.accepted.every(a=>text(a)&&answerOK(q,a))||answerOK(q,'')){
     errors.push('Некорректный краткий ответ '+key);
    }
   }
   if(card.tasks.length&&row.questions.every(q=>q.correctButtons)){
    row.buttons=row.questions[0].correctButtons.filter(n=>passes(card,n-1));
   }
  }
 }
 if(units.size!==model.ids.size||Object.keys(walk).length!==units.size||[...model.ids].some(id=>!units.has(id)))
  errors.push('Маршрут и набор упражнений не совпадают');
 const groups=Object.fromEntries(['main','cases','extras'].map(k=>[k,summarize(rows.filter(l=>l.group===k))]));
 const all=summarize(rows),runs=streaks(rows.filter(l=>l.group==='main'));
 if(all.commonFeedback)warnings.push('Вопросов с одинаковым разбором всех вариантов по всему курсу — '+all.commonFeedback+'.');
 for(const s of runs.filter(s=>s.length>=3))warnings.push('Кнопка № '+s.button+' подходит подряд для уроков '+s.from+'–'+s.to+'.');
 return {release,groups,all,capstones:Object.keys(capstones),runs,errors,warnings,rows};
}

function print(report){
 const {release,groups,all,capstones,warnings,errors}=report;
 if(all){
  console.log('Маршрут '+release+' · Занятий — '+all.units+', итоговых работ — '+capstones.length+'.');
  for(const [label,s] of [['Основной путь',groups.main],['Дополнительная практика',groups.cases],['Факультативы',groups.extras]]){
   console.log(label+' · Занятий — '+s.units+', вопросов — '+s.questions+' (авторских — '+s.authored+', из банка — '+s.bank+').');
   console.log('  Один вопрос — '+s.oneQuestion+'. Только письмо — '+s.writingOnly+'. Первая кнопка — '+s.first+' из '+s.checked+(s.checked?' ('+s.firstPercent.toLocaleString('ru')+' %)':'')+'.');
  }
  console.log('Считаются быстрые проверки. Сверка текстов и знание темы здесь не оцениваются.');
 }
 console.log('Предупреждений — '+warnings.length+'. Ошибок — '+errors.length+'.');
 for(const line of [...errors,...warnings])console.log(' • '+line);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 let report;
 try{report=auditRoute(await loadRoute())}
 catch(e){report={errors:[e.message],warnings:[]}}
 if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
 else print(report);
 if(report.errors.length)process.exitCode=1;
}
