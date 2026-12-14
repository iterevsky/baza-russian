import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourseIndex} from '../src/core/content.js';
import {learningPath} from '../src/core/learning-path.js';
import {KEY,href,resolve,clean,validate} from '../src/core/guided.js';
const course=await loadCourseIndex(async x=>({ok:true,json:async()=>JSON.parse(await readFile(x))}));
const order=learningPath(course).map(l=>l.id),ids=new Set(order),first=order[0];
test('all 139 lesson and step URLs preserve syllabus order and exact IDs',()=>{
 assert.equal(order.length,139);assert.equal(ids.size,139);assert.equal(first,'ru.language.language-speech-text.foundation');
 for(const id of ids)for(const stage of ['lesson','practice','check'])assert.deepEqual(resolve(href(id,stage),ids),{id,stage});
 assert.equal(resolve('#missing/check',ids).stage,'missing');assert.equal(resolve('#program',ids).stage,'program');
});
test('guided storage is additive and round-trips drafts and exact stages',()=>{
 assert.notEqual(KEY,'baza-russian-design-01');
 const x=clean({version:1,last:{id:first,stage:'practice'},items:{[first]:{draft:'Сохраняем не оценку',checks:[0,0,2,-1],done:true},unknown:{draft:'hidden'}}},ids);
 assert.equal(x.items[first].draft,'Сохраняем не оценку');assert.deepEqual(x.items[first].checks,[0,2]);assert(!x.items.unknown);assert.deepEqual(clean(JSON.parse(JSON.stringify(x)),ids),x);
});
test('incomplete or invalid new content fails explicitly',()=>{
 assert.throws(()=>validate({},ids));
 const t={goal:'Цель',example:'Пример',steps:['Шаг'],rule:'Правило',practice:{prompt:'Задача',criteria:['Проверка'],sample:'Решение'}};
 const data=Object.fromEntries(order.map(id=>[id,t]));
 assert.equal(validate(data,ids),data);data[first]={...t,steps:[]};assert.throws(()=>validate(data,ids));
});
test('strict progress import rejects all known lossy cases',async()=>{
 const {validateProgress}=await import('../src/core/guided.js');
 const book={[first]:{practice:{criteria:['1','2']}}},sections=[{id:'known-section'}];
 const good={version:1,last:{id:first,stage:'check'},items:{[first]:{draft:'проверка',checks:[0,1],done:true}},capstoneDrafts:{'known-section':'мой текст'}};
 assert.equal(validateProgress(good,book,sections),good);
 for(const mutate of [
  x=>delete x.last.stage,x=>x.items[first].checks.push(2),x=>x.items[first].checks=[],x=>x.capstoneDrafts.unknown='чужой',x=>x.items[first].draft='x'.repeat(12001),x=>x.items[first].checks=[1,1],x=>x.items[first].draft=' '
 ]){const x=structuredClone(good);mutate(x);assert.throws(()=>validateProgress(x,book,sections));}
 const partial=structuredClone(good);partial.items[first].checks=[1];partial.items[first].done=false;
 assert.equal(validateProgress(partial,book,sections),partial);
});
test('capstones preflight rejects wrong count, bad keys and missing rubrics',async()=>{
 const {validateCapstones}=await import('../src/core/guided.js');
 const sections=Array.from({length:12},(_,i)=>({id:'section-'+i}));
 const source=Object.fromEntries(sections.map(({id})=>[id,{title:'Название',prompt:'Задание',criteria:['Критерий'],sample:'Образец'}]));
 assert.equal(validateCapstones(source,sections),source);
 for(const mutate of [x=>delete x['section-4'],x=>x['section-7'].criteria=[],x=>{x.other=x['section-1'];delete x['section-1'];}]){const x=structuredClone(source);mutate(x);assert.throws(()=>validateCapstones(x,sections));}
});
test('built-in server exposes only intended reference HTML',async()=>{
 const {assetPath,createAppServer}=await import('../scripts/serve.mjs');
 assert.equal(assetPath('/reference.html?lesson='+first),'reference.html');
 assert.equal(assetPath('/other.html'),null);
 assert.equal(assetPath('/src/reference.html'),null);
 const server=await createAppServer();
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 try{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/reference.html?lesson='+first);
  assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^text\/html/);assert.match(await r.text(),/guide-return/);
 }finally{await new Promise(res=>server.close(res));}
});
