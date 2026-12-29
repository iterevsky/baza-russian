import test from 'node:test';
import assert from 'node:assert/strict';
import {
 roleId,memoId,workshops,checkField,checkChange,memoHint,newLab,readLab,finalReady
} from '../src/core/writing.js';
import {workshopHTML,finalHTML} from '../src/workshop-view.js';

test('106 · позиция запятой отличает границу от разрыва внутри группы',()=>{
 const words=['Марина','как','опытный','редактор','заметила','ошибку'];
 for(let mask=0;mask<32;mask++){
  const text=words.map((s,j)=>s+((mask>>j)&1?',':'')).join(' ')+'.';
  assert.equal(checkField(roleId,1,text).ok,mask===9,text);
 }
 for(const [text,feedback] of [
  ['Марина, как опытный редактор заметила ошибку.',/открывает/],
  ['Марина как опытный редактор, заметила ошибку.',/закончено/],
  ['Марина как опытный, редактор заметила ошибку.',/разрывает/],
  ['Марина как, опытный редактор заметила ошибку.',/После «как»/],
  ['Марина как опытный редактор заметила, ошибку.',/«заметила ошибку»/],
  ['Марина,, как опытный редактор, заметила ошибку.',/повтор/],
  ['Марина, как опытный редактор, пропустила ошибку.',/исходной фразы/]
 ])assert.match(checkField(roleId,1,text).message,feedback);
 assert(checkField(roleId,0,'Марину пригласили как редактора.').ok);
 assert.match(checkField(roleId,0,'Марину пригласили, как редактора.').message,/качестве/);
 assert.equal((workshopHTML(roleId,newLab(roleId),'').match(/data-slot=/g)??[]).length,8);
});

test('167 · рост вдвое, разница в 10 пунктах, отдельно направление изменения',()=>{
 for(const points of ['10','10,00','10 п. п.','10 процентных пунктов']){
  assert(checkChange({direction:'up',points}).ok);
 }
 for(const points of ['10 %','10 процентов','100','2','-10','1e1','10.1','']){
  assert(!checkChange({direction:'up',points}).ok);
 }
 for(const direction of ['down','same','']){
  assert(!checkChange({direction,points:'10'}).ok);
 }
 assert.match(checkChange({direction:'down',points:'10'}).message,/9 до 6/);
 assert.match(checkChange({direction:'up',points:'10 %'}).message,/пунктах/);
});

test('167 · подсказка привязана к фразе. Молчание не означает зачёт текста',()=>{
 const warning=memoHint('Апрель — 10 %. Май — 20 %. Доля опозданий снизилась вдвое.');
 assert.equal(warning.phrase,'Доля опозданий снизилась вдвое');
 assert.match(warning.message,/10 % до 20 %/);
 assert.match(memoHint('Меньше опозданий, но их доля выросла на 10%.').message,/процентных пунктов/);
 assert.match(memoHint('сократилась вдвое',true).message,/опозданий/);
 for(const s of [
  'Было девять опозданий, теперь шесть.',
  'Доля опозданий не снизилась, она выросла вдвое.',
  'Доля опозданий выросла на 10 процентных пунктов.',
  'Число опозданий снизилось, но доля выросла на 100 %.',
  'Снизилась доля своевременных доставок.',
  'Доля своевременных доставок уменьшилась.',
  'Мой коллега пишет «Доля опозданий снизилась вдвое». Он ошибается.'
 ])assert.equal(memoHint(s),null,s);
});

test('167 · прежняя мастерская, черновик сравнения и проверенный расчёт читаются независимо',()=>{
 const lab=newLab(memoId);
 assert.deepEqual(readLab(memoId,lab),lab);
 lab.opened=true;
 lab.change={direction:'up',points:'',checked:false};
 assert.deepEqual(readLab(memoId,lab),lab);
 lab.fields=['10','20'];lab.first=['10','20'];lab.checked=true;
 lab.change={direction:'up',points:'10',checked:true};
 assert.deepEqual(readLab(memoId,JSON.parse(JSON.stringify(lab))),lab);
 for(const change of [null,{...lab.change,direction:'x'},{...lab.change,points:'1'.repeat(49)},{...lab.change,checked:1}]){
  assert.throws(()=>readLab(memoId,{...lab,change}));
 }
 assert.throws(()=>readLab(roleId,lab));
 assert.throws(()=>readLab(memoId,{...lab,fields:['20','10']}));
 assert.equal(workshops[memoId].repeats.length,2);
});

test('170 · сверка прежнего черновика не подменяет вторую редакцию и объяснение',()=>{
 const x={draft:'Вечером собираем чистую бумагу.',compared:true};
 const first=finalHTML(x,'<div id="draft"></div>');
 assert.match(first,/id="revision"/);assert.match(first,/id="reason"/);
 assert.equal(x.final,undefined);
 assert(!finalReady(x));
 x.final={revision:x.draft,reason:'Уточнил, какие коробки не принимаем.'};
 assert(!finalReady(x));
 x.final.revision='22 мая принимаем чистую бумагу и сухой картон.';
 assert(finalReady(x));
 assert(!finalReady({...x,compared:false}));
 x.final.reason='</textarea><h1>Неверный заголовок</h1>';
 assert(!finalHTML(x,'').includes('<h1>'));
});
