import {readWalk} from './walk.js';
import {boundedJSON} from './safe-json.js';

// 5.4.x продолжает владеть своим ключом. Новая версия читает его только до
// первой успешной записи. Пустая запись после сброса тоже имеет поколение.
export const JOURNAL='baza-russian-guided-v55';
export const THEME='baza-russian-guided-theme';
export const FORMAT='baza-russian/5.5';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function valid(ok){if(!ok)throw Error('Повреждена копия маршрута')}
const part=n=>Number.isInteger(n)&&n>=1&&n<=8;
const index=(k,total)=>String(Number(k))===k&&Number.isInteger(+k)&&+k>=1&&+k<=total;
export function decode(raw,model,sections,walk){
 const out=readWalk(raw,model,sections,walk);
 out.intro={last:null,parts:{}};
 out.mentor={};
 if(raw&&Object.hasOwn(raw,'intro')){
  const intro=raw.intro;
  valid(record(intro)&&record(intro.parts)&&(intro.last===null||part(intro.last)));
  out.intro.last=intro.last;
  for(const [k,d] of Object.entries(intro.parts)){
   valid(index(k,8)&&record(d));
   const {first,last,attempts,solved}=d;
   valid([first,last].every(x=>[0,1,2].includes(x))&&Number.isSafeInteger(attempts)&&attempts>0);
   valid((attempts>1||first===last)&&typeof solved==='boolean');
   const answer=[1,2,0,2,1,0,2,1][+k-1];
   valid((solved||first!==answer&&last!==answer)&&(!solved||attempts>2||first===answer||last===answer));
   out.intro.parts[k]={first,last,attempts,solved};
  }
 }
 if(raw&&Object.hasOwn(raw,'mentor')){
  valid(record(raw.mentor));
  for(const [k,used] of Object.entries(raw.mentor)){
   valid(index(k,model.path.length)&&used===true);
   out.mentor[k]=true;
  }
 }
 return out;
}
export function backupFile(state,theme){
 return {format:FORMAT,theme,progress:state};
}
export function parseFile(text,read){
 const raw=boundedJSON(text);
 valid(record(raw));
 if(!Object.hasOwn(raw,'format'))return {progress:read(raw)};
 valid(raw.format===FORMAT&&['light','dark'].includes(raw.theme));
 valid(record(raw.progress)&&raw.progress.version===8&&record(raw.progress.intro)&&record(raw.progress.mentor));
 return {theme:raw.theme,progress:read(raw.progress)};
}
export function parseStored(text,read){
 const raw=boundedJSON(text);
 valid(record(raw)&&typeof raw.epoch==='string'&&raw.epoch.length<=90&&record(raw.progress));
 return {epoch:raw.epoch,progress:read(raw.progress)};
}
export function resetProgress(current,scope,model,blank){
 const next=structuredClone(current);
 if(scope==='all')return blank();
 if(scope==='intro'){next.intro=blank().intro;return next}
 const [type,id,...extra]=scope.split('/');
 valid(!extra.length&&!!id&&['lesson','section'].includes(type));
 const lessons=model.path.filter(l=>type==='lesson'?l.id===id:l.sectionId===id);
 valid(lessons.length);
 for(const lesson of lessons){
  const n=model.lessons.get(lesson.id).number;
  delete next.items[lesson.id];delete next.proofs[n];delete next.mentor[n];
  if(next.last?.id===lesson.id)next.last=null;
 }
 if(type==='section'){
  for(const key of ['proofs','edits','capstoneDrafts','capstoneCompared'])delete next[key][id];
  if(id==='ru.phonetics')delete next.exam;
 }
 return next;
}

export class Conflict extends Error{}
const same=(a,b)=>{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
};
// Сравниваем именно с последней локальной версией экрана, не с чужой
// уже объединённой записью. Незатронутые данные берутся с диска.
export function mergeProgress(before,next,stored){
 const changed=structuredClone(stored);
 function put(dest,source,target,k,position=false){
  if(same(source[k],target[k]))return;
  if(!position&&!same(dest[k],source[k])&&!same(dest[k],target[k]))throw new Conflict();
  if(Object.hasOwn(target,k))dest[k]=target[k];else delete dest[k];
 }
 function entries(where,previous,desired){
  for(const k of new Set([...Object.keys(previous),...Object.keys(desired)]))put(where,previous,desired,k);
 }
 for(const k of ['items','proofs','edits','capstoneDrafts','capstoneCompared','mentor'])entries(changed[k],before[k],next[k]);
 entries(changed.intro.parts,before.intro.parts,next.intro.parts);
 put(changed.intro,before.intro,next.intro,'last',true);
 for(const k of ['last','lastExtra'])put(changed,before,next,k,true);
 put(changed,before,next,'exam');
 return changed;
}

// Чтение, сравнение и запись не разделяются ожиданием файла или диалога.
export function commit(storage,epoch,base,next,read,priorIsFresh){
 const disk=storage.getItem(JOURNAL);
 const current=disk===null?null:parseStored(disk,read);
 if(current?current.epoch!==epoch:epoch!==''||!priorIsFresh())throw new Conflict();
 const progress=read(mergeProgress(base,next,current?.progress??base));
 const raw=JSON.stringify({epoch,progress});
 if(raw!==disk)storage.setItem(JOURNAL,raw);
 return raw;
}
export function replace(storage,expected,progress,epoch,priorIsFresh,theme){
 if(storage.getItem(JOURNAL)!==expected||expected===null&&!priorIsFresh())throw new Conflict();
 const previous=storage.getItem(THEME),raw=JSON.stringify({epoch,progress});
 if(theme)storage.setItem(THEME,theme);
 try{storage.setItem(JOURNAL,raw)}
 catch(e){
  if(theme){if(previous===null)storage.removeItem(THEME);else storage.setItem(THEME,previous)}
  throw e;
 }
 return raw;
}
