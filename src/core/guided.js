export const KEY='baza-russian-guided-v1';
export const stages=['lesson','practice','check'];
const plain=x=>typeof x==='string'&&x.trim().length>0;
export const href=(id,stage='lesson')=>'#'+encodeURIComponent(id)+'/'+stage;
export function resolve(hash,ids){
 if(!hash||hash==='#')return {stage:'home'};
 if(hash==='#program')return {stage:'program'};
 try{const [id,stage,...rest]=decodeURIComponent(hash.slice(1)).split('/');if(!rest.length&&ids.has(id)&&stages.includes(stage))return {id,stage};}catch{}
 return {stage:'missing'};
}
export function validate(raw,ids){
 if(!raw||Array.isArray(raw)||typeof raw!=='object'||Object.keys(raw).length!==ids.size)throw Error('Неполный комплект уроков');
 for(const id of ids){const t=raw[id];if(![t?.goal,t?.example,t?.rule,t?.practice?.prompt,t?.practice?.sample].every(plain)||![t?.steps,t?.practice?.criteria].every(a=>Array.isArray(a)&&a.length>0&&a.every(plain)))throw Error('Не хватает материала: '+id);}
 return raw;
}
export function clean(raw,ids){
 const data={version:1,last:null,items:Object.create(null)};
 if(raw?.version!==1)return data;
 if(ids.has(raw.last?.id)&&stages.includes(raw.last?.stage))data.last=raw.last;
 for(const id of ids){const x=raw.items?.[id];if(!x||typeof x!=='object'||Array.isArray(x))continue;
 const draft=typeof x.draft==='string'?x.draft.slice(0,12000):'';
 const checks=Array.isArray(x.checks)?[...new Set(x.checks.filter(n=>Number.isInteger(n)&&n>=0&&n<30))]:[];
 data.items[id]={draft,checks,done:x.done===true&&!!draft.trim()};
 }
 return data;
}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function validateCapstones(raw,sections){
 if(!record(raw)||sections.length!==12||Object.keys(raw).length!==12)throw Error('Не все итоговые работы разделов на месте');
 for(const {id} of sections){
  const v=raw[id];
  if(!Object.hasOwn(raw,id)||![v?.title,v?.prompt,v?.sample].every(plain)||!Array.isArray(v?.criteria)||!v.criteria.length||!v.criteria.every(plain))throw Error('Не хватает итоговой работы: '+id);
 }
 return raw;
}
export function validateProgress(raw,book,sections){
 const own=(obj,key)=>Object.hasOwn(obj,key);
 const validDraft=v=>typeof v==='string'&&v.length<=12000;
 if(!record(raw)||raw.version!==1||!record(raw.items)||!own(raw,'last'))throw Error('Неверный формат копии прогресса');
 if(raw.last!==null&&(!record(raw.last)||typeof raw.last.id!=='string'||!own(book,raw.last.id)||!stages.includes(raw.last.stage)))throw Error('Неизвестный шаг маршрута');
 for(const [id,v] of Object.entries(raw.items)){
  if(!own(book,id)||!record(v)||!validDraft(v.draft)||typeof v.done!=='boolean'||!Array.isArray(v.checks))throw Error('Неверная запись урока');
  const n=book[id].practice.criteria.length;
  if(v.checks.some(k=>!Number.isInteger(k)||k<0||k>=n)||v.checks.length!==new Set(v.checks).size||(v.checks.length&&!v.draft.trim())||(v.done&&(!v.draft.trim()||v.checks.length!==n)))throw Error('Некорректная сверка урока');
 }
 if(own(raw,'capstoneDrafts')&&(!record(raw.capstoneDrafts)||Object.entries(raw.capstoneDrafts).some(([id,draft])=>!sections.some(s=>s.id===id)||!validDraft(draft))))throw Error('Неверный черновик итоговой работы');
 return raw;
}
