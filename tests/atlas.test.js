import {oldWriting} from '../src/core/archive.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadCourseIndex} from '../src/core/content.js';
import {learningPath} from '../src/core/learning-path.js';
import {KEY,resolve,href,stages} from '../src/core/guided.js';
import {ATLAS_KEY,buildAtlas,countChecked,readProgress,searchAtlas} from '../src/core/atlas.js';

const fetcher=async url=>({ok:true,json:async()=>JSON.parse(await readFile(url))});
const get=async file=>JSON.parse(await readFile(new URL('../content/'+file+'.json',import.meta.url)));
const [course,book,atlas]=await Promise.all([loadCourseIndex(fetcher),get('guided-lessons'),get('atlas')]);
const old=learningPath(course),sections=course.catalog.sections;
const model=buildAtlas(old,book,atlas);
const clone=()=>structuredClone(atlas);
const search=q=>searchAtlas(model.records,q).map(x=>x.id);

test('3.3 has one coherent route, honours all 139 old anchors and keeps the optional activities separate',()=>{
 assert.notEqual(KEY,ATLAS_KEY);
 assert.equal(model.path.length,170);
 assert.equal(model.core.size,170);
 assert.deepEqual(model.path.filter(l=>!l.additional).map(l=>l.id),old.map(l=>l.id));
 assert.deepEqual([...new Set(model.path.map(l=>l.sectionId))],sections.map(s=>s.id));
 assert.equal(new Set(model.extras.map(x=>x.group)).size,4);
 assert.equal(model.extras.length,16);assert.equal(model.cases.length,28);
 for(const [i,l] of model.path.entries()){
  assert.equal(model.lessons.get(l.id).number,i+1);
  for(const stage of stages)assert.deepEqual(resolve(href(l.id,stage),model.core),{id:l.id,stage});
 }
 for (const u of [...model.cases,...model.extras]){
  assert(!model.core.has(u.id));assert(model.beside(u.kind,u.at).includes(u));
  assert.equal(resolve(href(u.id),model.core).stage,'missing');
 }
 const rubrics=old.map(l=>[l.id,(oldWriting[l.id]??book[l.id].practice).criteria]);
 const now=old.map(l=>[l.id,book[l.id].practice.criteria]);
 assert.equal(createHash('sha256').update(JSON.stringify(now)).digest('hex'),'066b42de080eceabaf2e0292a91b7ee35659155beb91c1abf7ac5ed08fc42650');
 assert.equal(createHash('sha256').update(JSON.stringify(rubrics)).digest('hex'),'f8fcce00fc0ed0fb87c34249b794bee605668b72ea37b9099cfb5dcba366c9fe');
});

test('3.2 partial checks, drafts and capstones keep their identity, never imply credit for new tasks',()=>{
 const id=old[4].id,done=old[0].id,section=sections[2].id;
 const criteria=book[done].practice.criteria.map((_,i)=>i);
 const v1={version:1,last:{id,stage:'check'},items:{
 [id]:{draft:'Я оставил ключи у Иры.',checks:[0],done:false},
 [done]:{draft:'Мой ответ',checks:criteria,done:true}},capstoneDrafts:{[section]:'Пока не закончено.'}};
 const migrated=readProgress(v1,model,sections);
 assert.deepEqual(migrated.last,v1.last);assert.deepEqual(migrated.items[id],v1.items[id]);
 assert.deepEqual(migrated.capstoneDrafts,v1.capstoneDrafts);
 assert.equal(countChecked(model.path,migrated),1);
 assert(!model.path.some(l=>l.additional&&migrated.items[l.id]));
 for(const u of [model.extras[0],model.cases[0]])migrated.items[u.id]={draft:'Самостоятельно.',checks:[0,1],done:true};
 migrated.lastExtra=model.extras[0].id;
 const roundtrip=readProgress(JSON.parse(JSON.stringify(migrated)),model,sections);
 assert.deepEqual(roundtrip,migrated);
 assert.equal(countChecked(model.path,roundtrip),1);
 for(const u of [...model.extras,...model.cases])assert.throws(()=>readProgress({...roundtrip,last:{id:u.id,stage:'lesson'}},model,sections));
 assert.throws(()=>readProgress({...roundtrip,lastExtra:id},model,sections));
});

test('dependent explanations, all 75 new tasks, and their sources are well-formed',()=>{
 assert.equal(atlas.units.length,75);
 for(const x of atlas.units){
  assert.equal(x.practice.criteria.length,2);assert.notEqual(x.practice.prompt,x.practice.sample);assert(x.sources?.length,x.id);
  for(const source of x.sources??[])assert.equal(new URL(source.url).protocol,'https:');
 }
 assert.equal(Object.keys(atlas.memory).length,12);assert.equal(Object.keys(atlas.facts).length,10);
 assert(Object.keys(atlas.demos).length>=26);
 for(const d of Object.values(atlas.demos))for(const r of d.rows){
  assert(r.text.startsWith(r.focus,r.position??r.text.indexOf(r.focus)));
  if(['Нет сада.','Нет плана'].includes(r.text))assert.equal(r.position,r.text.lastIndexOf('а'));
 }
 const m=atlas.memory['ru.orthography.root-consonants.foundation'];assert.doesNotMatch(m.limit,/имеют по одному/);
 assert.doesNotMatch(atlas.memory['ru.orthography.verb-spelling.foundation'].recall,/вставьте окончания/);
 const sources=atlas.units.find(x=>x.id==='plus.syntax-18').sources;
 assert(sources.some(s=>s.label.includes('§ 130')));
});

test('typed examples, a single symbol, stress and narrow spelling contrasts all reach the intended topic',()=>{
 for(const [q,id] of [
  ['ё','ru.orthography.dictionary-yo.foundation'],[';','ru.punctuation.asyndetic-enumeration'],
  ['артикли','plus.mirror-02'],['я есть','plus.mirror-03'],['что бы','plus.route-18'],
  ['то же','plus.route-17'],['звони́т','ru.phonetics.stress-variants.foundation'],
  ['дефис тире','plus.syntax-23'],['падежи кроме шести','extra.cases-01'],
  ['одеть надеть','plus.route-20'],['ССП и СПП','plus.syntax-04'],['ямб','extra.verse-01']
 ])assert(search(q).slice(0,5).includes(id),q);
 assert.deepEqual(search('   '),[]);
 assert.deepEqual(search('звонит'),search('звони́т'));
});

test('a duplicate key, a broken source, a misleading demonstration and an orphan card cannot silently pass',()=>{
 for (const corrupt of [
  a=>a.units.push(a.units[0]),
  a=>a.units[0].at='missing',
  a=>a.units[0].sources=[{label:'bad',url:'file:///bad'}],
  a=>a.demos['plus.mirror-03'].rows[0].position=980,
  a=>a.memory.missing=a.memory[Object.keys(a.memory)[0]],
  a=>a.facts['plus.mirror-02'].source.url='http://invalid',
  a=>a.units[0].practice.sample=''
 ]){
  const bad=clone();corrupt(bad);assert.throws(()=>buildAtlas(old,book,bad));
 }
});
