import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourseIndex} from '../src/core/content.js';
import {learningPath} from '../src/core/learning-path.js';
import {buildAtlas} from '../src/core/atlas.js';
import {buildWalk,readWalk,routeFor,URLFor,counted,itemEmpty,answerOK,readyWriting,pillText} from '../src/core/walk.js';
const file=async name=>JSON.parse(await readFile(new URL('../content/'+name+'.json',import.meta.url)));
const [course,book,atlas,authored]=await Promise.all([loadCourseIndex(async x=>({ok:true,json:()=>readFile(x).then(JSON.parse)})),file('guided-lessons'),file('atlas'),file('quick-practice')]);
const m=buildAtlas(learningPath(course),book,atlas),sections=course.catalog.sections,w=buildWalk(m,course,authored);
const first=m.path[0].id;
test('one page and compatibility with old lesson links, preview and optional routes',()=>{
 assert.equal(m.path.length,170);
 for(const {id} of m.path){
  assert.deepEqual(routeFor(URLFor(id),m),{page:'lesson',id,focus:null});
  for(const suffix of ['lesson','practice','check'])assert.deepEqual(routeFor(URLFor(id)+'/'+suffix,m),{page:'lesson',id,focus:suffix==='lesson'?null:'task'});
  assert.deepEqual(routeFor('#view/'+id,m),{page:'lesson',id,preview:true});
 }
 assert.equal(routeFor('#case/extra.cases-02',m).page,'missing');
 assert.equal(routeFor('#extra/extra.cases-02',m).page,'extra');
});
test('validated lesson cards, no hidden checkbox as a grade, unique question IDs',()=>{
 assert.equal(m.ids.size,214);const ids=new Set();
 for(const [id,c] of Object.entries(w)){
  assert(c.tasks.length||c.writing==='primary',id);
  for(const q of c.tasks){
   assert(!ids.has(q.id),q.id);ids.add(q.id);
   assert(q.stem.trim()&&q.stem.split('___').length<3);
   if(q.mode==='choice'){assert(q.correct.every(i=>answerOK(q,i)));assert(q.options.some((_,i)=>!answerOK(q,i)));assert.equal(q.feedback.length,q.options.length);assert(!answerOK(q,q.options[0]))}
   else{assert(q.accepted.every(a=>answerOK(q,a)));assert(!answerOK(q,''))}
  }
 }
});
test('portion accepts two forms independently; production only the normal form; N/NN never accepts a fragment',()=>{
 const [portion,product]=w['extra.cases-02'].tasks,n=w['ru.orthography.double-n.foundation'].tasks;
 for(const s of ['сахара','сахару'])assert(answerOK(portion,portion.options.indexOf(s)),s);
 assert(!answerOK(portion,portion.options.indexOf('сахар')));
 assert(answerOK(product,product.options.indexOf('сахара')));
 assert(!answerOK(product,product.options.indexOf('сахару')));
 assert(n.length>=3);assert(n.every(q=>!answerOK(q,'Печё')));
});
test('normalization leaves grammatical form markers intact',()=>{
 for(const [x,y] of [['мёл','мел'],['пол-яблока','пол яблока'],['Тула','тула'],[', —','—']]){
  const q={mode:'short',policy:'form',accepted:[x]};assert(answerOK(q,x));assert(!answerOK(q,y));
 }
 assert(answerOK({mode:'short',policy:'concept',accepted:['обоим']},'Обоим. '));
});
test('migration makes manual checks historical and carries exact text/position',()=>{
 const old={version:1,last:{id:first,stage:'check'},items:{[first]:{draft:'Печё',done:true,checks:book[first].practice.criteria.map((_,i)=>i)}},capstoneDrafts:{[sections[0].id]:'Исходный полный текст.'}};
 const r=readWalk(old,m,sections,w);assert.deepEqual(r.last,{id:first,focus:'task'});
 assert.deepEqual(r.items[first].legacy,old.items[first]);assert.equal(r.items[first].draft,'Печё');
 assert.equal(pillText(r.items[first],w[first]),'Прежняя сверка');
 assert(!counted(r.items[first],w[first]));
 assert.deepEqual(readWalk(JSON.parse(JSON.stringify(r)),m,sections,w),r);
});
test('saved correctness recomputed and wrong attempts remain wrong after reload',()=>{
 const r=readWalk(null,m,sections,w),it=r.items[first]=itemEmpty(),q=w[first].tasks[0];
 it.task=q.id;it.answers[q.id]={value:q.options.findIndex((_,i)=>!q.correct.includes(i)),ok:false,misses:1};
 assert.deepEqual(readWalk(JSON.parse(JSON.stringify(r)),m,sections,w),r);
 const falseMark=JSON.parse(JSON.stringify(r));falseMark.items[first].answers[q.id].ok=true;
 assert.throws(()=>readWalk(falseMark,m,sections,w));assert(!counted(it,w[first]));
 for(const q of w[first].tasks)it.answers[q.id]={value:q.correct[0],ok:true,misses:0};
 assert(counted(it,w[first]));
});
test('honest writing comparison is neither a score nor a fragment',()=>{
 const id='ru.argumentation.independent-writing.foundation',r=readWalk(null,m,sections,w),it=r.items[id]=itemEmpty();
 assert(!readyWriting('Печё'));it.draft='Возьмите распечатку на встречу.';it.compared=true;
 assert(readyWriting(it.draft));assert(!counted(it,w[id]));assert.equal(pillText(it,w[id]),'Сравнили с образцом');
 assert.deepEqual(readWalk(JSON.parse(JSON.stringify(r)),m,sections,w),r);
 it.draft='Печё';assert.throws(()=>readWalk(r,m,sections,w));
});
test('search aliases lead to existing content and include literal mistakes and signs',()=>{
 for(const [q,id] of [['незнал','ru.orthography.negation-spelling.foundation'],['сахару','extra.cases-02'],[', —','ru.punctuation.mixed-punctuation.foundation'],[';','plus.syntax-18']])assert(authored.aliases[q].includes(id),q);
 assert(Object.values(authored.aliases).every(ids=>ids.length&&ids.every(id=>m.ids.has(id))));
});
