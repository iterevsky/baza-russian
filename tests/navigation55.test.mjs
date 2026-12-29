import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRoute} from '../scripts/audit-route.mjs';
import {routeFor} from '../src/core/walk.js';
import {adjacentHTML,passageFor,passageHTML,resultHTML} from '../src/book-navigation.js';

const {model:m}=await loadRoute();
const {aliases,hints}=JSON.parse(await readFile(new URL('../content/quick-practice.json',import.meta.url),'utf8'));
const links=html=>[...html.matchAll(/href="([^"]+)"/g)].map(a=>a[1]);
const search=(q,id)=>resultHTML(m.records.find(r=>r.id===id),q,m,aliases,hints,m.titleById,()=>'');

test('П03. Соседние уроки всегда открываются для просмотра, в том числе на границе раздела',()=>{
 let count=0;
 for(const [i] of m.path.entries()){
  const html=adjacentHTML(m.path,i+1,m.titleById);
  const rows=[m.path[i-1],m.path[i+1]].filter(Boolean);
  assert.equal(links(html).length,rows.length);
  for(const [j,href] of links(html).entries()){
   const r=routeFor(href,m);
   assert.deepEqual(r,{page:'lesson',preview:true,id:rows[j].id});
   assert.ok(html.includes(m.titleById(r.id).replaceAll('&','&amp;').replaceAll('"','&quot;')));
   count++;
  }
 }
 assert.equal(count,338);
});

test('П03. Все отсылки поискового указателя возвращают нужный материал, включая словарные подсказки',()=>{
 for(const [q,ids] of Object.entries(aliases))for(const id of ids){
  const html=search(q,id),r=routeFor(links(html)[0],m);
  assert.equal(r.id,id,q);
  if(m.core.has(id))assert.equal(r.preview,true,q);
  if(r.fragment)assert.ok(passageFor(m,id,r.fragment,aliases,hints)?.text,q);
  if(Object.hasOwn(hints,q))assert.equal(passageFor(m,id,r.fragment,aliases,hints).text,hints[q],q);
 }
});

test('П03, П12. Фрагмент привязан к своему уроку, чужие и повреждённые адреса не выдают чужую статью',()=>{
 const id=m.path[69].id;
 for(const q of ['лесница','лестница','как пишется лесница']){
  const html=search(q,id),r=routeFor(links(html)[0],m);
  assert.match(html,/<strong>Лестница\./);
  assert.match(passageHTML(r,m,aliases,hints),/Букву т не слышно/);
  assert.match(passageHTML({...r,id:m.path[0].id},m,aliases,hints),/недоступен/);
 }
 for(const id of aliases[';']){
  const r=routeFor(links(search(';',id))[0],m);
  assert.match(passageHTML(r,m,aliases,hints),/точка с запятой/iu);
 }
 for(const fragment of ['hint-%3Cbad%3E','__proto__','rule/more','%E0','hint-123','answers','sample']){
  assert.equal(routeFor('#view/'+id+'/'+fragment,m).page,'missing');
 }
});
