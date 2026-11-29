import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCourse,loadCourseIndex} from '../src/core/content.js';
import {readFile} from 'node:fs/promises';
import {narrativeTheory,narrative30,hasNarrative} from '../src/core/narrative-30.js';
import {lesson} from '../src/core/lesson-view.js';
import {normalize,parseImport} from '../src/core/progress.js';
const fetcher=async u=>({ok:true,json:async()=>JSON.parse(await readFile(u,'utf8'))});
const c=await loadCourse(fetcher),idx=await loadCourseIndex(fetcher);
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const revised=c.lessons.filter(hasNarrative);
const html=l=>lesson({material:l,tipCard:()=>'',tips:c.tips,deep:false,esc});
test('editorial packages I–VI: all 139 real reading routes retain original diagrams and worked examples',()=>{
 assert.equal(revised.length,139);assert.equal(Object.keys(narrative30).length,26);
 let checks=0;
 for(const l of c.lessons){const b=narrativeTheory(l);if(!hasNarrative(l)){assert.equal(b,l.theory);continue;}
  assert.equal(b[0].type,'heading');assert.equal(b.at(-1).type,'deep');assert.equal(b.filter(x=>x.type==='diagram').length,1);
  assert.equal(b.find(x=>x.type==='diagram'),l.theory.find(x=>x.type==='diagram'));
  assert.equal(b.filter(x=>x.type==='worked').length,l.theory.filter(x=>x.type==='worked').length);
  assert.ok(b.every(x=>!x.type.startsWith('original-')));
  const ids=b.filter(x=>x.id).map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
  const n=b.filter(x=>x.type==='check');assert.ok(n.length>=3);checks+=n.length;assert.ok(n.every(x=>x.text&&x.answer));
  const s=html(l);assert.ok(s.includes(esc(b[0].text)));assert.ok(s.includes(esc(b[1].text)));assert.doesNotMatch(s,/Подробности и условия/);
  for(const x of n)assert.ok(s.includes(esc(x.text)));
  for(const id of ids){assert.ok(s.includes('id="'+id+'"'));assert.ok(s.includes('href="#'+id+'"'));}
  assert.equal((s.match(/Посмотреть объяснение/g)||[]).length,n.length);
 }assert.equal(checks,445);
});
test('first lesson has no early declension or case definition; full phonetic worked example precedes independent check',()=>{
 const first=revised.find(l=>l.moduleNumber==='01.01'), second=revised.find(l=>l.moduleNumber==='02.02');
 const h=html(first);assert.doesNotMatch(h,/Изменение существительных по падежам|Именительный падеж — начальная форма/);assert.match(h,/Представьте обыкновенное утро/);
 const x=narrativeTheory(second);assert.ok(x.findIndex(b=>b.text?.startsWith('Слово «дом»'))<x.findIndex(b=>b.text?.startsWith('Теперь «люк»')));
 assert.ok(x.find(b=>b.answer?.includes('[л’ук]'))?.answer.includes('звонкий непарный'));
});
test('old lesson history, notes and independent draft survive the narrative route and lazy-index import',()=>{
 const state=normalize(null,c);for(const l of revised){const s=state.byLesson[l.id];s.note='Старый конспект';s.read=true;const q=l.practice[0];s.attempts.push({questionId:q.id,q:0,lessonId:l.id,contentVersion:l.version,answerText:q.accepted?.[0]??'',selected:q.expected??[],correct:true});s.editorialDrafts[l.editorialCases[0].id]='Старый ответ';}
 assert.deepEqual(parseImport(JSON.stringify(state),idx),state);
});
