import {proofA} from './proof-a.js';
import {proofB} from './proof-b.js';
import {proofC} from './proof-c.js';
import {proofPhon} from './proof-phon.js';
import {finals} from './proof-finals.js';
import {readyWriting,readyReason} from './writing.js';
import {hasIdea} from './application.js';

export const pairs={...proofA,...proofB,...proofC,...proofPhon,...finals};
export const fortnight=14*86400000;
export const clean=s=>s.normalize('NFC').trim().toLowerCase()
 .replace(/[«»“”„"]/gu,'').replace(/[‐‑‒–—−]/gu,'-').replace(/['ʼ‘]/gu,'’')
 .replace(/\s+/gu,' ').trim().replace(/([\p{L}\p{M}\d\])])\.$/u,'$1');
// Учитываем именно тот признак, который читатель исправляет. Для остальных
// полей оставляем прежнюю терпимость к регистру и типографике.
export function formRule(q,i){
 if(q[0]===pairs[84][0][0]||q[0]===pairs[84][1][0]&&i===1)return 'case';
 const answers=q[i+1][1];
 if(answers.includes('-'))return 'hyphen';
 if(answers.includes('–'))return 'range';
 if(answers.includes('—'))return 'dash';
 return '';
}
function normalized(value,rule){
 if(rule==='case')return value.normalize('NFC').trim().replace(/[«»“”„"]/gu,'').replace(/\.$/u,'').trim();
 if(rule==='dash')value=value.replaceAll('–','—'); // В обычной пунктуации проверяем вид знака, а не ширину.
 if(rule)return value.normalize('NFC').trim().toLowerCase().replace(/[«»“”„"]/gu,'')
  .replace(/[‐‑]/gu,'-').replace(/\s+/gu,' ').replace(/([\p{L}\d])\.$/u,'$1');
 return clean(value);
}
const fields=(q,values,previous)=>q.slice(1,3).map(([,answers],i)=>{
 const rule=previous?'':formRule(q,i);
 const answer=normalized(values[i],rule);
 return answers.split('|').some(s=>normalized(s,rule)===answer);
});
export const markPair=(q,values)=>fields(q,values,false);
// Старое завершённое решение, зависящее от прежней нормализации,
// показываем в истории, но не считаем доказательством точной записи.
export const previousMark=(q,d)=>!!d?.time&&d.formCheck===undefined&&d.checked&&
 !markPair(q,d.draft).every(Boolean)&&fields(q,d.draft,true).every(Boolean);
export const sentence=s=>typeof s==='string'&&readyReason(s)&&hasIdea(s)&&new Set(s.toLowerCase().match(/\p{L}+/gu)).size>=2;
export const freshProof=()=>({formCheck:2,draft:['',''],guess:'',first:null,checked:false,hint:false,model:false,why:'',note:'',time:null,submitted:null});
export const solved=(q,d)=>!!d?.checked&&markPair(q,d.draft).every(Boolean);
export const direct=(q,d)=>!!d?.time&&!d.hint&&!d.model&&markPair(q,d.first).every(Boolean);
export const opens=d=>d?.[0]?.time?d[0].time+fortnight:Infinity;
export const available=(d,now=Date.now())=>opens(d)<=now&&!d?.[1]?.time;
export const needSecond=(k,d)=>{
 if(!d?.[0]?.time)return false;
 const q=pairs[k][0],run=d[0];
 // Сохраняем условия доступа к уже подписанной редакции прежнего выпуска.
 // Старые варианты чисел «3-го» могли содержать иной знак вместо дефиса.
 const prior=previousMark(q,run)&&!run.hint&&!run.model&&fields(q,run.first,true).every(Boolean);
 return !prior&&!direct(q,run);
};
export const finalCheck=(k,d)=>!!d?.[0]?.time&&(!needSecond(k,d)||!!d[1]?.time);
export const revised=w=>!!(w?.signed&&readyWriting(w.text)&&sentence(w.note));
const string=(s,n)=>typeof s==='string'&&s.length<=n;
const instant=t=>Number.isSafeInteger(t)&&t>0&&t<8.5e15;
const check=b=>{if(!b)throw Error('Повреждена запись рассуждения. Проверьте файл прогресса.')};
const array=a=>Array.isArray(a)&&a.length===2&&a.every(s=>string(s,320));
const record=d=>d!==null&&typeof d==='object'&&!Array.isArray(d);
function readRun(q,x,earliest){
 check(record(x));
 const {draft,guess,first,checked,hint,model,why,note,time,submitted}=x;
 check(!Object.hasOwn(x,'formCheck')||x.formCheck===2);
 check(array(draft)&&string(guess,320)&&string(why,1400)&&string(note,1400));
 check([checked,hint,model].every(b=>typeof b==='boolean'));
 check(guess?first||draft[0]===guess:!draft[1]&&!why);
 check(first===null?!checked&&!model&&!note&&submitted===null:
    array(first)&&!!guess.trim()&&first[0]===guess&&!!first[1].trim()&&instant(submitted)&&submitted>=earliest);
 check(!checked||draft.every(s=>s.trim()));
 check(!time?time===null:instant(time)&&time>=submitted&&(solved(q,x)||previousMark(q,x))&&sentence(why)&&sentence(note));
 check(first===null||sentence(why));
 check(!time||why.trim()!==note.trim());
 check(!(first&&markPair(q,first).every(Boolean))||solved(q,x)&&draft.every((s,i)=>s===first[i]));
 return {...(previousMark(q,x)?{}:{formCheck:2}),draft:[...draft],guess,first:first&&[...first],checked,hint,model,why,note,time,submitted};
}
export function readProofs(raw,sections){
 const book=Object.create(null),edits=Object.create(null);
 check(record(raw.proofs)&&record(raw.edits));
 for(const [k,rows] of Object.entries(raw.proofs)){
  check(Object.hasOwn(pairs,k)&&Array.isArray(rows)&&[1,2].includes(rows.length));
  const d=book[k]=[readRun(pairs[k][0],rows[0],0)];
  if(rows.length===2){
   check(d[0].time&&(sections.has(k)?needSecond(k,d):true));
   d.push(readRun(pairs[k][1],rows[1],sections.has(k)?d[0].time:opens(d)));
  }
 }
 for(const [k,v] of Object.entries(raw.edits)){
  check(sections.has(k)&&record(v));
  const {first,text,note,signed}=v;
  check(string(first,12000)&&readyWriting(first)&&string(text,12000)&&string(note,1400)&&typeof signed==='boolean');
  check(!signed||revised(v)&&finalCheck(k,book[k])&&Object.hasOwn(finals,k));
  edits[k]={first,text,note,signed};
 }
 return {proofs:book,edits};
}
