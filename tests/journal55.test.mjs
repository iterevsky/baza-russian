import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {itemEmpty,submitAnswer} from '../src/core/walk.js';
import {parts} from '../src/preface.js';
import {decode,parseStored,backupFile,parseFile,resetProgress,mergeProgress,Conflict,commit,replace,JOURNAL,THEME} from '../src/core/journal55.js';
const {model,walk,capstones}=await loadRoute();
const sections=Object.keys(capstones).map(id=>({id}));
const read=raw=>decode(raw,model,sections,walk);
const blank=()=>read(null), id=model.path[1].id,other=model.path[2].id;
const answer=(state,key,value)=>{
 const lesson=state.items[key]??=itemEmpty();
 submitAnswer(lesson,walk[key].tasks[0],value);
 return state;
};
function memory(){
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
const fresh=()=>true;
test('Введение, первые пробы, помощь и тема отдельно от коротких ответов',()=>{
 const p=answer(blank(),id,0);p.mentor[42]=true;p.last={id,focus:'task'};
 p.intro.last=8;
 parts.forEach(({key},i)=>p.intro.parts[i+1]={first:(key+1)%3,last:key,attempts:2,solved:true});
 const file=backupFile(p,'dark');
 assert.deepEqual(parseFile(JSON.stringify(file),read),{progress:p,theme:'dark'});
 for(const mutate of [
  f=>f.theme='black', f=>f.progress.mentor[171]=true, f=>f.progress.intro.last=9,
  f=>f.progress.intro.parts[1].attempts=0, f=>f.progress.intro.parts[2].solved=false,
  f=>f.progress.intro.parts[3].attempts=1, f=>f.progress.intro.parts[4].first=4,
  f=>f.progress.items[id].answers['uni-01'].ok=true, f=>delete f.progress.proofs
 ]){
  const copy=structuredClone(file);mutate(copy);
  assert.throws(()=>parseFile(JSON.stringify(copy),read));
 }
 for(const text of ['null','{}','{"__proto__":{}}','[]','[','{"format":"baza-russian/5.5","progress":null}'])assert.throws(()=>parseFile(text,read));
});
test('Две вкладки, независимые ответы остаются, одна запись не перезаписывает другую',()=>{
 const a=answer(blank(),id,0),b=answer(blank(),other,1);
 const merged=mergeProgress(blank(),b,a);
 assert.deepEqual(merged.items[id].answers['uni-01'],a.items[id].answers['uni-01']);
 assert.equal(merged.items[other].answers['uni-02'].ok,true);
 const edited=structuredClone(b);edited.items[other].draft='Мой текст';
 const next=mergeProgress(b,edited,merged);
 assert.equal(next.items[id].answers['uni-01'].first,0);
 assert.equal(next.items[other].draft,'Мой текст');
 assert.throws(()=>mergeProgress(blank(),answer(blank(),id,2),a),Conflict);
 const intro=blank();intro.intro.last=1;intro.intro.parts[1]={first:0,last:0,attempts:1,solved:false};
 assert.equal(mergeProgress(blank(),intro,a).items[id].answers['uni-01'].first,0);
});
test('Частичный сброс удаляет только выбранную область, в том числе из календаря',()=>{
 const p=answer(answer(blank(),id,0),other,1);
 p.mentor[2]=true;p.mentor[3]=true;
 p.intro.last=1;p.last={id,focus:'task'};
 p.capstoneDrafts['ru.language']='Черновик';p.capstoneDrafts['ru.syntax']='Сохраняется';
 p.proofs[2]=[{time:1}];p.proofs[3]=[{time:2}];p.proofs['ru.language']=[{time:3}];
 p.edits['ru.language']={first:'Свой текст'};
 const just=resetProgress(p,'lesson/'+id,model,blank);
 assert.equal(just.last,null);assert.equal(just.proofs[2],undefined);assert.equal(just.proofs[3][0].time,2);
 assert.equal(just.mentor[2],undefined);assert.equal(just.mentor[3],true);
 assert.equal(just.capstoneDrafts['ru.language'],'Черновик');
 const part=resetProgress(p,'section/ru.language',model,blank);
 assert.equal(part.items[other],undefined);assert.equal(part.items[id],undefined);
 assert.equal(part.intro.last,1);assert.equal(part.proofs['ru.language'],undefined);
 assert.equal(part.edits['ru.language'],undefined);assert.equal(part.capstoneDrafts['ru.language'],undefined);
 assert.equal(part.capstoneDrafts['ru.syntax'],'Сохраняется');
 assert.equal(resetProgress(p,'intro',model,blank).last.id,id);
 assert.deepEqual(resetProgress(p,'all',model,blank),blank());
 for(const bad of ['','section/ru.none','lesson/ru.language','all/','section/ru.language/plus.voice-01'])
  assert.throws(()=>resetProgress(p,bad,model,blank));
});
test('Сброс и импорт образуют границу даже для одинакового содержимого',()=>{
 const store=memory();store.setItem('another','чужое');
 const start=commit(store,'',blank(),blank(),read,fresh);
 const reset=replace(store,start,blank(),'a',fresh);
 assert.throws(()=>commit(store,'',blank(),answer(blank(),id,2),read,fresh),Conflict);
 assert.throws(()=>replace(store,start,blank(),'b',fresh),Conflict);
 const again=replace(store,reset,blank(),'b',fresh,'dark');
 assert.throws(()=>commit(store,'a',blank(),answer(blank(),other,1),read,fresh),Conflict);
 assert.equal(store.getItem(JOURNAL),again);
 assert.deepEqual(parseStored(again,read).progress,blank());
 assert.equal(store.getItem('another'),'чужое');assert.equal(store.getItem(THEME),'dark');
});
test('Изменённый исходник и нехватка места не заменяют журнал и тему',()=>{
 const store=memory();
 assert.throws(()=>commit(store,'',blank(),blank(),read,()=>false),Conflict);
 const raw=commit(store,'',blank(),answer(blank(),other,1),read,fresh);
 store.setItem(THEME,'light');
 const put=store.setItem;
 store.setItem=(key,value)=>{if(key===JOURNAL)throw Error('quota');put(key,value)};
 assert.throws(()=>replace(store,raw,blank(),'new',fresh,'dark'),/quota/);
 assert.equal(store.getItem(JOURNAL),raw);assert.equal(store.getItem(THEME),'light');
});

test('Реальный синтетический экспорт 5.4.1 сохраняет черновик, исправление, помощь и точный шаг',async()=>{
 const text=await readFile(new URL('./fixtures/synthetic541.json',import.meta.url),'utf8');
 const source=JSON.parse(text),{progress:p}=parseFile(text,read);
 assert.deepEqual(JSON.parse(JSON.stringify(p.items)),source.items);
 assert.deepEqual(p.last,source.last);
 assert.equal(p.items[id].answers['uni-01'].first,0);
 assert.equal(p.items[id].answers['uni-01'].value,2);
 assert.equal(p.items[id].inquiry.part,'proof');
 assert.equal(p.proofs[2][0].hint,true);
 assert.equal(p.proofs[2][0].draft[0],'Черновик первой гипотезы');
 assert.deepEqual(parseFile(JSON.stringify(backupFile(p,'dark')),read).progress,p);
});
