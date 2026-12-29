import test from 'node:test';
import assert from 'node:assert/strict';
import {loadRoute} from '../scripts/audit-route.mjs';
import {answerOK} from '../src/core/walk.js';

const {model,walk}=await loadRoute();
const id=n=>model.path[n-1].id;
const card=n=>walk[id(n)];
const lesson=n=>model.book[id(n)];
const keys=n=>card(n).tasks.map(q=>q.options.find((_,i)=>answerOK(q,i)));

test('Десять переработанных проверок имеют новые номера и разные объяснения для каждой кнопки',()=>{
 for(const n of [5,15,29,56,60,76,79,91,118,144]){
  const {opening,tasks}=card(n);
  assert.ok(opening&&tasks.length>=2,id(n));
  assert.ok(tasks.some(q=>!answerOK(q,0)),id(n));
  for(const [i,q] of tasks.entries()){
   assert.equal(q.id,id(n)+'.r50.'+(i+1));
   assert.equal(q.correct.length,1,q.id);
   assert.equal(new Set(q.feedback).size,q.options.length,q.id);
  }
 }
});

test('Реакция собеседника допускает несколько прочтений, роли пассажиров и вид сообщения сохраняются',()=>{
 assert.match(card(5).opening,/удивиться/);
 assert.match(keys(5)[0],/Точный смысл неизвестен/);
 assert.match(keys(5)[1],/которому часу/);
 assert.deepEqual(keys(29),['Льва заберёт Анна.','Мама встретит дочку.']);
 const sample=lesson(29).practice.sample;
 assert.match(sample,/Мама встретит дочку/);
 assert.match(sample,/Дочка встретит маму/);
 assert.doesNotMatch(sample,/Мама, встреть/);
});

test('Различаются основа и морфема, затем проверяется выпадение гласной',()=>{
 assert.match(card(15).opening,/минимальная значимая часть/);
 assert.match(lesson(15).rule,/минимальная значимая часть/);
 assert.deepEqual(keys(15),['домик-','стол-ик-а','мячик, платочек']);
});

test('Роль обстоятельства и уточнение проверяются отдельно, оба порядка условия возможны',()=>{
 assert.deepEqual(keys(56),['Обстоятельство места.','Место в центре.','Они по-другому называют Анну.']);
 assert.match(card(60).opening,/А\. Мастер подтвердил.*\nБ\. Если мастер подтвердит.*\nВ\. Мы откроем.*если мастер подтвердит/);
 assert.match(lesson(60).steps[0],/Вариант А.*ССП/);
 assert.match(lesson(60).steps[1],/Вариант Б.*СПП/);
 assert.match(keys(60)[1],/во вторник, если/);
 assert.match(keys(60)[2],/получили ключ, и/);
});

test('Действие сохраняется при смене числа, несколько звонков отличены от нуля ответов',()=>{
 assert.deepEqual(keys(76),['бреет','бреют','Рабочие стелют покрытие. Мастера видят стык.']);
 assert.doesNotMatch(card(76).tasks[0].stem,/готовит/);
 assert.deepEqual(keys(79),['не','ни','Мы не раз звонили, но трубку ни разу не подняли.','не знал']);
});

test('Проверка охватывает тире перед «значит» и обе границы однородных придаточных',()=>{
 assert.match(card(91).opening,/Читать — значит учиться/);
 assert.deepEqual(keys(91),['—','нет','—']);
 assert.deepEqual(keys(118),['От «знаю».','Я знаю, [что встречу перенесли] и [что письмо отправили].','Мы выяснили, куда идти и когда начнётся показ.']);
});

test('Узус определён до вопроса. Норму можно сохранить и в дружеском сообщении',()=>{
 assert.match(card(144).opening,/Узус — привычное употребление/);
 assert.match(keys(144)[0],/узус этой группы/);
 assert.match(keys(144)[1],/литературной нормы.*нейтрального тона/);
 assert.equal(keys(144)[2],'Видели их фотки?');
});

test('Во всех коротких вопросах маршрута каждому варианту отвечает отдельное объяснение',()=>{
 const tasks=model.path.flatMap(t=>walk[t.id].tasks);
 assert.equal(tasks.length,264);
 for(const q of tasks){
  assert.equal(q.feedback.length,q.options.length,q.id);
  assert.equal(new Set(q.feedback.map(s=>s.trim())).size,q.options.length,q.id);
 }
 assert.deepEqual(card(90).tasks[0].options,['?..','...','?!','!..']);
});
