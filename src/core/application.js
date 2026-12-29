import {practiceA} from './practice-a.js';
import {practiceB} from './practice-b.js';
import {practiceC} from './practice-c.js';
import {practicePhon} from './practice-phon.js';
import {readerCases,hourIssue,memoHint,memoId,readyWriting} from './writing.js';

export const situations={...practiceA,...practiceB,...practiceC,...practicePhon};
export const blankRun=()=>({idea:'',opened:false,first:null,choice:null,flip:Math.random()<.5,help:false});
export const startWork=()=>({start:null,runs:[blankRun(),blankRun(),blankRun()],criterion:-1,comment:'',signed:false});
export const work=x=>x.application??(x.application=startWork());
const valid=b=>{if(!b)throw Error('Проверьте копию самостоятельной работы')};
export const hasIdea=s=>s.trim().length>0&&!/^(?:пока\s+)?(?:я\s+)?(?:пока\s+)?(?:не знаю|не понимаю|затрудняюсь|не уверен|нет ответа|не могу|не получается)(?:\s+(?:ответа|ответить|решить|сказать|в ответе))?[.!?… ]*$/iu.test(s.trim())&&/[\p{L}\d]/u.test(s);
export const currentText=x=>x.lab?.revision?.trim()||x.final?.revision?.trim()||x.draft;
export const substantive=x=>readyWriting(currentText(x))&&hasIdea(currentText(x));
export const reflected=x=>!!(x?.compared&&x.application?.signed&&x.application.criterion>=0&&readyWriting(x.application.comment)&&hasIdea(x.application.comment)&&substantive(x));
export const needsHelp=r=>r?.first===2||r?.help===true;
export const recovered=a=>a?.runs[0].choice===1&&(!needsHelp(a.runs[0])||a.runs[1].choice===1);
export const ownIdea=s=>hasIdea(s)&&(s.match(/\p{L}{2,}/gu)??[]).length>=2;
export const independent=r=>r?.first===1&&!r.help&&ownIdea(r.idea);
export const day=86400000;
export const scheduleAt=(a,j)=>!a?.start?null:a.start+(j===1?(needsHelp(a.runs[0])?0:3):14)*day;
export function due(a,now=Date.now()){
 if(!a?.start)return -1;
 return [1,2].find(j=>scheduleAt(a,j)<=now&&a.runs[j].choice!==1)??-1;
}
export function issue(id,x,n){
 if(id===memoId&&memoHint(currentText(x))&&/опозданий|опоздавших/iu.test(memoHint(currentText(x)).phrase))return 'Проверьте вывод в записке. Рост доли с 10 до 20 % должен согласоваться с вашим текстом.';
 if(n===170&&readyWriting(x.final?.revision)){
  if(!hasIdea(x.final.revision)||!hasIdea(x.final.reason))return 'Внесите правку и напишите, какое недоразумение она снимает.';

  const i=readerCases.findIndex((r,i)=>x.final?.reader?.[i]!==r[2]);
  if(i!==-1)return 'Осталось уточнить ответ соседа. '+readerCases[i][0]+' Проверьте вторую редакцию и снова ответьте по тексту.';
  return hourIssue(x.final);
 }
 return '';
}
export function readWork(o,criteria,compared){
 valid(o&&Array.isArray(o.runs)&&o.runs.length===3&&Number.isInteger(o.criterion)&&o.criterion>=-1&&o.criterion<criteria&&typeof o.comment==='string'&&o.comment.length<=1500&&typeof o.signed==='boolean');
 valid(o.start===null||Number.isSafeInteger(o.start)&&o.start>0&&o.start<8.5e15);
 const runs=o.runs.map(({idea,opened,first,choice,flip,help})=>{
  valid(typeof idea==='string'&&idea.length<=1600&&[opened,flip,help].every(a=>typeof a==='boolean'));
  valid([null,1,2].includes(first)&&[null,1,2].includes(choice)&&(first===null)===(choice===null));
  valid((!help||opened)&&(!opened||help||hasIdea(idea))&&(first===null||opened)&&(first!==1||choice===1));
  return {idea,opened,first,choice,flip,help};
 });
 valid((o.start!==null)===(runs[0].choice===1));
 valid(o.start||!runs.slice(1).some(r=>r.opened||r.idea));
 valid(!o.signed||compared&&o.criterion>=0&&readyWriting(o.comment)&&hasIdea(o.comment));
 return {runs,start:o.start,criterion:o.criterion,comment:o.comment,signed:o.signed};
}
