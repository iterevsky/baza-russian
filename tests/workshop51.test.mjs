import test from 'node:test';
import assert from 'node:assert/strict';
import {
 roleId,memoId,workshops,newLab,workshopReady,checkField,checkChange,memoHint,
 finalReady,readerCases,readFinalReader
} from '../src/core/writing.js';
import {workshopHTML,finalHTML,shareScale} from '../src/workshop-view.js';

test('Мастерская · открытый образец и мини-задание учитываются отдельно',()=>{
 for(const id of Object.keys(workshops)){
  const lab=newLab(id);
  assert.match(workshopHTML(id,lab,''),/id="workshop-progress"/);
  assert(!workshopReady(id,lab));
  lab.opened=true;
  lab.fields=workshops[id].inputs.map(x=>x[1]);
  assert(!workshopReady(id,lab));
  lab.checked=true;
  if(id===memoId){
   assert(!workshopReady(id,lab));
   lab.change={direction:'down',points:'10',checked:true};
   assert(!workshopReady(id,lab));
   lab.change.direction='up';
   lab.change.checked=false;
   assert(!workshopReady(id,lab));
   lab.change.checked=true;
  }
  assert(workshopReady(id,lab));
  lab.fields[1]=id===roleId?'Марина как опытный редактор заметила ошибку.':'10';
  assert(!workshopReady(id,lab));
 }
});

test('167 · точный ответ разными словами, подсказки для разных способов вычисления',()=>{
 for(const points of ['на 10 процентных пунктов','На 10 п. п.','на десять процентных пунктов.','НА 10,0\u00a0п.п.','+ 10','10 пунктов']){
  assert(checkChange({direction:'up',points}).ok,points);
 }
 for(const [points,expected] of [['на 10 %',/11 %/],['2',/во сколько раз/],['на 100 процентов',/Относительный/]]){
  const r=checkChange({direction:'up',points});
  assert(!r.ok);assert.match(r.message,expected);
 }
 for(const [input,expected] of [['5 %',/120/],['10',/60/],['0,2',/дроби/],['6',/число опозданий/]]){
  const r=checkField(memoId,1,input);
  assert(!r.ok);assert.match(r.message,expected);
 }
});

test('167 · предположение остаётся предположением и при выделении части фразы',()=>{
 for(const text of [
  'Доля снизилась бы до 5 %, если бы в мае было 120 доставок.',
  'Доля опозданий не изменилась бы при 60 доставках.',
  'При 120 доставках доля снизилась бы.',
  'Доля опозданий снизилась бы вдвое.',
  '«Доля опозданий снизилась», — ошибочно полагает автор.',
  'Доля опозданий не снизилась, а выросла.',
  'Доля опозданий снизилась?'
 ]){
  const v=text.includes('не изменилась')?'не изменилась':'снизилась';
  const i=text.indexOf(v);
  assert.equal(memoHint(text),null,text);
  assert.equal(memoHint(text,true,i,i+v.length),null,text);
 }
 assert.match(memoHint('Доля не изменилась бы при 60 доставках. В мае при шести опозданиях из тридцати доля снизилась с 10 % до 20 %.').message,/выросла/);
 assert.match(memoHint('Доля опозданий выросла с 10 % до 20 %, то есть на 10 %.').message,/пунктов/);
 assert.match(memoHint("Доля опозданий выросла с 20 % до 10 %.").message,/порядок месяцев/);
 assert.equal(memoHint('Доля опозданий выросла с 10 % до 20 %, то есть на 10 процентных пунктов.'),null);
});

test('170 · краткое объяснение допустимо, пробелы и переносы не считаются правкой',()=>{
 const draft='Сдайте чистую бумагу во дворе.';
 const x={draft,compared:true,final:{reason:'Сдачу чеков.',revision:draft+' Чеки не примем.'}};
 assert(finalReady(x));
 for(const reason of ['','...','123 456','а б'])assert(!finalReady({...x,final:{...x.final,reason}}));
 for(const revision of [draft,' '+draft,draft.replace(' ','  '),draft.replace(' ','\n\u00a0')]){
  assert(!finalReady({...x,final:{...x.final,revision}}));
 }
});

test('170 · четыре решения читателя сохраняются отдельно от работы и не дают оценку',()=>{
 assert.equal(readerCases.length,4);
 const x={draft:'Сдайте чистую бумагу во дворе.',compared:true,final:{reason:'Сдачу чеков.',revision:'Чеки не примем.'}};
 const html=finalHTML(x,'');
 assert.match(html,/глазами соседа/);
 assert.equal((html.match(/Неясно из текста<\/button>/gu)??[]).length,4);
 const input=[null,2,0,1];
 x.final.reader=readFinalReader(input);
 input[1]=0;
 assert.equal(x.final.reader[1],2);
 assert(finalReady(x));
 x.final.reason='';
 assert(!finalReady(x));
 for(const v of [null,{},[],[1,2,3,0],[false,1,2,null],Array(4),['0',1,2,null]])assert.throws(()=>readFinalReader(v));
});

test('167 · при неизменных шести опозданиях доля в мае выше, равна и ниже апрельской',()=>{
 for(const [i,n] of [4,2,1].entries()){
  const bars=shareScale(i).match(/<svg.*?<\/svg>/gu);
  assert.equal(bars.length,2);
  assert.deepEqual(bars.map(s=>(s.match(/fill="currentColor"/gu)??[]).length),[2,n]);
  for(const bar of bars)assert.equal(bar.match(/<rect /gu).length,20);
  assert.match(bars[1],i?/предположение/:/факт/);
 }
});
