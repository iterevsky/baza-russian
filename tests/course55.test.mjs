import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRoute} from '../scripts/audit-route.mjs';
import {matrix} from '../scripts/course-matrix.mjs';
import {basicHTML} from '../src/first-reading.js';
import {markPair,previousMark,pairs,freshProof,readProofs,direct,solved} from '../src/core/proof.js';
import {oldStem} from '../src/core/editorial55.js';
import {retired} from '../src/core/retired.js';
import {coursePlan} from '../src/core/course-plan.js';
import {itemEmpty,submitAnswer,readWalk} from '../src/core/walk.js';

const route=await loadRoute();
const {model,walk,capstones}=route;
const id=n=>model.path[n-1].id;
const rows=s=>s.split('\n').filter(l=>l.startsWith('| **'));
const accepted=rows(await readFile(new URL('../docs/course55.md',import.meta.url),'utf8'));
const changed=(a,b)=>a.flatMap((l,i)=>b[i]===l?[]:[i+1]);

test('5.5 · 170 задач по собственной теме, два новых контекста и разбор каждого варианта',()=>{
 const current=rows(matrix(route));
 assert.equal(current.length,170);
 assert.equal(accepted.length,170);
 assert.deepEqual(changed(accepted,current),[],'Изменённые строки нужно проверить предметно и только затем обновить матрицу');
 const sections=Object.keys(capstones).map(id=>({id}));
 const progress=readWalk(null,model,sections,walk);
 for(const [i,{id}] of model.path.entries()){
  const n=i+1,t=model.book[id],x=progress.items[id]=itemEmpty();
  const intro=basicHTML(n,t);
  assert.match(intro,/<blockquote>[^<]+<\/blockquote>/u);
  assert.match(intro,/<ol><li>[^<]+<\/li>/u);
  assert.match(intro,/Как проверить себя/u);
  assert.ok(t.practice.prompt&&t.practice.sample&&t.practice.criteria.length);
  assert.notEqual(t.practice.prompt,t.practice.sample);
  for(const q of walk[id].tasks){
   assert.equal(new Set(q.feedback).size,q.options.length,q.id);
   submitAnswer(x,q,q.correct[0]);
  }
 }
 // Ни в одном уроке нажатия всех верных кнопок не заменяют самостоятельную работу.
 assert.equal(coursePlan(progress,model.path,walk).done,0);
});

function alignment(n,tasks,proof){
 const t=model.book[id(n)],intro=basicHTML(n,t);
 const stem=tasks.map(q=>q.stem).join(' ');
 const answers=tasks.flatMap(q=>q.correct.map(i=>q.options[i])).join(' ');
 if(n===31){
  assert.match(intro,/качественным/u);assert.match(intro,/притяжательным/u);assert.match(intro,/сравнительную степень/u);
  assert.match(t.practice.prompt,/«кожаной»/u);
  assert.match(stem,/самая удобнейшая/u);assert.match(answers,/самая удобная из трёх/u);
  assert.match(answers,/удобная кожаная/u);
  assert.ok(markPair(proof[0],['короче','20']).every(Boolean));
  assert.ok(!markPair(proof[0],['более короче','20'])[0]);
  assert.ok(markPair(proof[1],['вместительная','трёх']).every(Boolean));
 }
 if(n===42){
  for(const s of ['главное','зависимое','согласование','управление','примыкание'])assert.ok(intro.toLowerCase().includes(s),s);
  assert.match(t.practice.prompt,/яркой афише.*увидели афишу.*внимательно/u);
  assert.match(answers,/согласование/u);
  assert.ok(markPair(proof[0],['согласование','красные']).every(Boolean));
  assert.ok(markPair(proof[1],['примыкание','отвечаю уверенно']).every(Boolean));
 }
 if(n===151){
  assert.match(intro,/контаминац/u);assert.match(intro,/плеоназм/u);
  assert.match(t.practice.prompt,/совместно сотрудничали.*оказало важную роль/u);
  assert.match(stem,/оказало важную роль/u);
  assert.match(answers,/сыграло важную роль/u);assert.match(answers,/впервые работали вместе/u);
  assert.ok(markPair(proof[0],['оказала','роль']).every(Boolean));
  assert.ok(!markPair(proof[0],['сыграла','роль'])[0]);
  assert.ok(markPair(proof[1],['главная','суть']).every(Boolean));
 }
}
test('5.5 · форма, синтаксическая связь и редактирование. Случайная подмена вопроса или переноса обнаруживается',()=>{
 for(const n of [31,42,151])alignment(n,walk[id(n)].tasks,pairs[n]);
 // Два реальных контроля 4.0.0, включая сохранённый вопрос об адресате.
 for(const n of [31,151]){
  const old=retired[id(n)];
  assert.throws(()=>alignment(n,old,pairs[n]),assert.AssertionError);
  const broken={...route,walk:{...walk,[id(n)]:{...walk[id(n)],tasks:old}}};
  assert.deepEqual(changed(accepted,rows(matrix(broken))),[n]);
 }
 const mutation={...pairs,151:pairs[31]};
 assert.throws(()=>alignment(151,walk[id(151)].tasks,mutation[151]),assert.AssertionError);
 assert.deepEqual(changed(accepted,rows(matrix(route,mutation))),[151]);
 assert.match(oldStem(retired[id(31)][0]),/цвет двух папок/u);
 assert.match(retired[id(31)][0].stem,/пропал прилагательный/u);
});

test('5.5 · в проверке регистра и знака нельзя подменить проверяемую букву или символ',()=>{
 const check=(n,j,ok,bad)=>{
  const q=pairs[n][j];
  assert.deepEqual(markPair(q,ok),[true,true]);
  assert.equal(markPair(q,bad).every(Boolean),false);
  assert.deepEqual(markPair(q,['','']),[false,false]);
 };
 check(6,0,['из-за','18'],['из—за','18']);
 check(6,0,['из‑за','18'],['из–за','18']);
 check(50,0,['из-за жары','пополнить'],['из–за жары','пополнить']);
 check(84,0,[' Волге. ','реке'],['волге','Реке']);
 check(84,1,['1','туляки'],['1','Туляки']);
 check(80,0,['пол-огурца','полпомидора'],['пол—огурца','полпомидора']);
 check(86,0,['конь-ки','н'],['конь–ки','н']);
 check(91,0,['тире','башня'],['-','башня']);
 check(92,0,['—','читает'],['-','читает']);
 check(97,0,['тире','инструменты'],['-','инструменты']);
 check(122,1,['тире','засорился'],['-','засорился']);
 check(125,0,[', —','—'],[', -','-']);
 check(161,0,['Юго‑восток','дефис'],['юго—восток','дефис']);
 check(161,1,['31–38','8'],['31-38','8']);
});
test('5.5 · старое завершение сохранено отдельно от строгой оценки. Новая поддельная отметка отклоняется',()=>{
 for(const [n,draft] of [[84,['волге','Реке']],[161,['юго—восток','дефис']]]){
  const q=pairs[n][0];
  const d={...freshProof(),draft,guess:draft[0],first:[...draft],checked:true,
   why:'Проверяю основание выбора.',note:'Я перепроверил свою запись.',time:20,submitted:10};
  const read=()=>readProofs({proofs:{[n]:[d]},edits:{}},new Set());
  assert.throws(read);
  delete d.formCheck;
  const prev=read().proofs[n][0];
  assert.equal(previousMark(q,prev),true);
  assert.equal(direct(q,prev),false);
  assert.equal(solved(q,prev),false);
  assert.deepEqual(prev,d);
  d.time=null;
  const open=read().proofs[n][0];
  assert.equal(previousMark(q,open),false);
  assert.equal(open.formCheck,2);
 }
});

test('5.5 · все поля с дефисом отвергают оба тире, старые итоговые редакции сохраняются',()=>{
 for(const [symbol,accepted,count] of [['-',['-','‐','‑'],18],['—',['–','—'],8],['–',['–'],1]]){
  let total=0;
  for(const qs of Object.values(pairs))for(const q of qs)for(const [i,f] of q.slice(1,3).entries()){
   if(!f[1].includes(symbol))continue;
   total++;
   for(const a of f[1].split('|').filter(s=>s.includes(symbol))){
    const values=q.slice(1,3).map(field=>field[1].split('|')[0]);
    for(const sign of ['-','‐','‑','–','—','−']){
     values[i]=a.replaceAll(symbol,sign);
     assert.equal(markPair(q,values)[i],accepted.includes(sign),values[i]);
    }
   }
  }
  assert.equal(total,count);
 }
 const k='ru.stylistics',draft=['3—го','двора'];
 const row={draft,guess:draft[0],first:[...draft],checked:true,hint:false,model:false,
  why:'Рассмотрел ограничение входа.',note:'Срок назван включительно.',time:20,submitted:10};
 const old={proofs:{[k]:[row]},edits:{[k]:{first:'Вход во двор доступен с третьего июня.',text:'С третьего июня вход со двора.',note:'Я уточнил важный срок.',signed:true}}};
 const history=readProofs(old,new Set([k]));
 assert.ok(history.edits[k].signed);
 assert.ok(!direct(pairs[k][0],history.proofs[k][0]));
});
