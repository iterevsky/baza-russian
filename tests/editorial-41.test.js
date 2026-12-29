import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourseIndex} from '../src/core/content.js';
import {learningPath} from '../src/core/learning-path.js';
import {buildAtlas} from '../src/core/atlas.js';
import {buildWalk,answerOK} from '../src/core/walk.js';
import {before50} from '../src/core/archive.js';

const json=async url=>JSON.parse(await readFile(url,'utf8'));
const data=name=>json(new URL('../content/'+name+'.json',import.meta.url));
const [course,book,atlas,authored]=await Promise.all([
 loadCourseIndex(async url=>({ok:true,json:()=>json(url)})),
 data('guided-lessons'),data('atlas'),data('quick-practice')
]);
const model=buildAtlas(learningPath(course),book,atlas);
const walk=buildWalk(model,course,authored);
const id=n=>model.path[n-1].id;
// Проверяем именно выпуск 4.1, в том числе заменённую в 5.0 фонетику.
const tasks=n=>before50[id(n)]??walk[id(n)].tasks;
const keys=n=>tasks(n).map(q=>q.options.filter((_,i)=>answerOK(q,i)).join('|'));

test('Обновлённые проверки имеют свои номера, разные пояснения и проверяют больше одного случая',()=>{
 for(const n of [10,16,31,41,43,54,58,83,110,125,139,143,151,152,166]){
  const list=tasks(n);
  assert.ok(list.length>=2,id(n));
  for(const [i,q] of list.entries()){
   assert.equal(q.id,id(n)+'.r41.'+(i+1));
   assert.equal(new Set(q.feedback).size,q.options.length,q.id);
   assert.equal(q.correct.length,1,q.id);
  }
  assert.ok(list.some(q=>!answerOK(q,0)),id(n));
 }
});

test('Фонетика, состав слова и прилагательные проверяются в контексте',()=>{
 assert.deepEqual(keys(10),['Только звонкостью и глухотой.','Звонким и мягким.']);
 assert.deepEqual(keys(16),['Только у слова «листок».','листк- и -и']);
 assert.doesNotMatch(tasks(16)[1].stem,/короче/);
 assert.match(keys(31)[0],/самая удобная из трёх/);
 assert.match(keys(31)[1],/удобная кожаная ручка/);
});

test('Смена смысловой связи меняет редакцию, согласование и границы перечисления',()=>{
 assert.deepEqual(keys(41),['Фотографии отремонтированной школы.','Отреставрированные фотографии школы.']);
 assert.deepEqual(keys(43),['осталась','остались']);
 assert.deepEqual(keys(54),['В шкафу лежали шерстяные свитера, шарфы и шапки.','нет']);
 assert.deepEqual(keys(58).slice(0,2),[',','нет']);
 assert.match(keys(58)[2],/одного предмета/);
 assert.deepEqual(keys(83),['в течение','в течении реки','в течение реки','тоже']);
});

test('Три употребления «кажется» и две границы перед тире не подменяются вопросами на другую тему',()=>{
 assert.deepEqual(keys(110),['Соседка, кажется, уехала.','Квартира кажется пустой.','Она отделяет часть «что окна открыты».']);
 assert.deepEqual(keys(125),[', —',',']);
 assert.ok(tasks(125).every(q=>q.options.includes(', —')));
});

test('История языка и работа с письмом требуют сохранить смысл и обстоятельства',()=>{
 assert.equal(keys(139)[0],'Запишите свой голос.');
 assert.match(keys(139)[1],/раздел книги/);
 assert.match(keys(143)[0],/В 1882 году название/);
 assert.match(keys(143)[1],/акт об основании/);
 assert.match(keys(151)[0],/сыграло важную роль/);
 assert.match(keys(151)[1],/В июне .* впервые/);
 assert.match(keys(152)[0],/С 9 до 13 не смогу.*С 13 до 17 подменю/);
 assert.match(keys(152)[1],/подменить .* в понедельник с 9 до 13/);
 assert.match(keys(166)[0],/в пятницу до 18:00\. В четверг до 12:00 подтвердите, что успеваете\./);
 assert.ok(tasks(166)[0].source.url.startsWith('https://'));
 assert.match(keys(166)[1],/№ 52 .*18 или 20 мая.*до 14:00 17 мая/);
});
