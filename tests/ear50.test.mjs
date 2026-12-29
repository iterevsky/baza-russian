import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,stat} from 'node:fs/promises';
import {lessons,track,earBlank,earQ,earResult,earSolved,readEar,canAnswer,datesEar,dueEar,compareEar} from '../src/core/ear.js';
import {soundHome} from '../src/sound-view.js';
import {tracks} from '../src/core/tracks.js';
import {loadRoute} from '../scripts/audit-route.mjs';

test('№ 9–14 · шесть уроков, 24 задания и разные разборы вариантов',async()=>{
 const {model}=await loadRoute();
 assert.deepEqual(lessons.map(l=>l.id),model.path.slice(8,14).map(x=>x.id));
 const questions=new Set();
 for(const l of lessons){
  assert.equal(l.checks.length,2);
  for(let i=0;i<4;i++){
   const q=earQ(l,i);
   questions.add(q.ask);
   assert.ok(q.caption&&q.audio.length>0);
   if(q.choices){
    assert.equal(new Set(q.notes).size,q.choices.length);
    assert.equal(q.choices.filter((s,j)=>earResult(q,j).ok).length,1);
   }else assert.ok(earResult(q,q.answer).ok);
  }
 }
 assert.equal(questions.size,24);
});
test('Все 115 записей доступны по скрытым до прослушивания номерам и снабжены огибающей',async()=>{
 const root=new URL('../content/sound/',import.meta.url);
 assert.equal(Object.keys(tracks).length,115);
 assert.deepEqual((await readdir(root)).sort(),Object.keys(tracks).map(n=>n+'.mp3').sort());
 for(const [n,[name,bars]] of Object.entries(tracks)){
  assert.match(n,/^w\d{2,3}$/);
  assert.ok(name&&bars.length===60&&Math.max(...bars)>3);
  assert.ok((await stat(new URL(n+'.mp3',root))).size>1000);
 }
 for(const l of lessons)for(const n of [...l.views.map(v=>v.clip),...[l.guess,l.field,...l.checks].flatMap(q=>q.audio)])assert.ok(tracks[track(n)],String(n));
 assert.notEqual(lessons[2].views[0].clip,lessons[2].views[1].clip);
 assert.equal(lessons[3].views[0].clip,lessons[3].views[2].clip);
});
test('Сопоставление запускается с любого примера, включая ё после гласной',()=>{
 for(const l of lessons)for(let i=0;i<l.views.length;i++){
  const pair=compareEar(l,i);
  assert.ok(pair.includes(i)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(k=>l.views[k]));
 }
 assert.deepEqual(compareEar(lessons[0],2),[1,2]);
});
test('Без обеих записей или явной текстовой опоры первая попытка не засчитывается',()=>{
 const l=lessons[0],x=earBlank(),it=x.items[0];
 assert.equal(canAnswer(l.guess,it),false);
 it.heard.push(l.guess.audio[0]);it.first=0;it.value=1;
 assert.throws(()=>readEar(l.id,x));
 it.hint=true;
 assert.deepEqual(readEar(l.id,x),x);
 it.hint=false;it.heard.push(l.guess.audio[1]);
 assert.deepEqual(readEar(l.id,x),x);
 it.heard=[99];assert.throws(()=>readEar(l.id,x));
});
test('Программа различает ошибочное ударение, смысл контекста и школьную запись с ё',()=>{
 for(const [q,yes,no] of [[lessons[2].checks[1],'лиса́','ли́са'],[lessons[5].field,'То́рты.','торты́'],[lessons[5].checks[1],'свёкла','свекла'],[lessons[3].field,'луг','лук'],[lessons[4].field,'нарочно','нарошно'],[lessons[3].checks[1],'дуб — дубы́','дуп, дубы'],[lessons[3].checks[1],'дуб,дубы','дуб, ду́бы']]){
  assert.ok(earResult(q,yes).ok,yes);assert.equal(earResult(q,no).ok,false,no);
  assert.notEqual(earResult(q,no).text,q.prompt);
 }
 assert.doesNotMatch(earResult(lessons[3].field,'лук').text,/лугу́/);
});
test('Подсказка и обе попытки сохраняются. Пустая запись не запускает повторение',()=>{
 const x=earBlank(),l=lessons[3],it=x.items[1];
 assert.equal(dueEar(x,l),-1);
 x.start=100;assert.throws(()=>readEar(l.id,x));
 Object.assign(it,{hint:true,draft:'луг',first:'лук',value:'луг'});
 const y=readEar(l.id,x);
 assert.deepEqual(y,x);it.first=null;
 assert.equal(y.items[1].first,'лук');
 assert.equal(y.items[1].hint,true);
 assert.ok(earSolved(l.field,y.items[1]));
});
test('Через 3 и 14 дней ошибка оставляет задачу на главной до её исправления',()=>{
 const l=lessons[3],x=earBlank(),now=Date.now(),day=86400000;
 x.start=now-15*day;
 Object.assign(x.items[1],{hint:true,first:'луг',value:'луг'});
 assert.deepEqual(datesEar,[3,14]);
 assert.equal(dueEar(x,l,x.start+3*day-1),-1);
 assert.equal(dueEar(x,l,x.start+3*day),0);
 Object.assign(x.items[2],{hint:true,first:0,value:0});
 assert.equal(dueEar(x,l,now),0);
 const home=()=>soundHome({items:{[l.id]:{ear:readEar(l.id,x)}}});
 assert.match(home(),/Пора повторить/);
 x.items[2].value=1;
 assert.equal(dueEar(x,l,x.start+14*day-1),-1);
 assert.equal(dueEar(x,l,x.start+14*day),1);
 Object.assign(x.items[3],{hint:true,first:'дуб',value:'дуб, дубы'});
 assert.equal(dueEar(x,l,now),-1);assert.doesNotMatch(home(),/Пора повторить/);
});
