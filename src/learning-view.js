import {scheduleHTML} from './application-view.js';
import {esc} from './workshop-view.js';
import {transfer,transferDone} from './core/transfer.js';
import {transferHTML,bindTransfer} from './transfer-view.js';
import {stopClip} from './sound-view.js';
import {inquiry,recallDue,introLesson,studyParts} from './core/inquiry.js';
import {readyWriting} from './core/writing.js';

export function depthSummary(state){
 const ids=Object.keys(transfer);
 const done=ids.filter(id=>transferDone(id,state.items[id]?.transfer)).length;
 const first=ids.filter(id=>{const d=state.items[id]?.transfer;return d&&(!transfer[id].hideStory||d.played)&&!d.hint&&!d.shown&&transferDone(id,{...d,draft:d.first})}).length;
 return '<p>Дополнительные задания с полями · '+done+' из '+ids.length+'. С первой попытки без подсказки — '+first+'.</p>';
}
export function recallLinks(state,path){
 const due=path.map((l,i)=>({...l,number:i+1})).filter(l=>!state.items[l.id]?.application?.start&&recallDue(state.items[l.id]?.inquiry)>=0);
 if(!due.length)return '';
 return '<section class="featured"><h2>Пора вернуться к теме</h2>'+due.map(l=>'<a href="#recall/'+l.id+'"><span>№ '+l.number+'</span><b>'+esc(l.title)+'</b><span>→</span></a>').join('')+'</section>';
}
const forward=(k,t,kind='primary')=>'<button type="button" data-go="'+k+'" class="'+kind+'">'+t+' <span aria-hidden="true">→</span></button>';
const partLabels={transfer:'Разминка',hear:'На слух',apply:'Выбор',proof:'Довод',revision:'Правка'};
const partTitles={transfer:'разминка',hear:'сравнение записей',apply:'выбор решения',proof:'ваш довод',revision:'правка текста'};
const responses=[
 ['Пятница как день решения','Это естественное прочтение. В пятницу могли договориться о встрече в понедельник. Но в чате автор мог иметь в виду и новую дату.'],
 ['Пятница как день встречи','Возможно, именно это имел в виду автор. Но он мог в пятницу договориться о переносе встречи на понедельник. Стоит уточнить дату.'],
 ['Вы заметили двусмысленность','Ясно, что встречу перенесли. По одной фразе нельзя уверенно определить новую дату. Сравните два уточнения.']
];
function introduction(){
 const readings=['О переносе договорились в пятницу','Встреча состоится в пятницу','Возможны оба смысла'];
 return '<div class="exercise start54" id="start-example"><p class="label">Сообщение в чате</p>'+
  '<p class="example54">«Встречу перенесли в пятницу».</p>'+
  '<p id="first-notice55" class="subtle" tabindex="-1" hidden></p><h2 id="which54">Что мы можем утверждать наверняка?</h2>'+
  '<div class="choose54" role="group" aria-labelledby="which54">'+readings.map((s,j)=>
   '<button type="button" data-guess54="'+j+'" aria-pressed="false"><span aria-hidden="true">'+'АБВ'[j]+'</span>'+s+'</button>').join('')+'</div>'+
  '<div id="explain54" tabindex="-1" hidden><div aria-live="polite"><h3></h3><p></p></div>'+
   '<div class="pair54"><div><b>День решения</b><p><mark>В пятницу решили</mark> перенести встречу.</p></div>'+
    '<div><b>День встречи</b><p>Встречу перенесли <mark>на пятницу</mark>.</p></div></div>'+
   '<p>Спросите себя, когда решили и на какой день перенесли. Предлог «на» точно указывает новую дату.</p>'+
   '<button type="button" id="start-writing" class="primary">Переписать другое сообщение <span aria-hidden="true">→</span></button>'+
  '</div></div>';
}
export function studyHTML(id,x,write,quick,lead,graph){
 const m=inquiry(id,x),extra=Object.hasOwn(transfer,id),first=quick?1:2,intro=id===introLesson;
 if(!quick&&m.step===1)m.step=2;
 if(intro&&m.startWrite===undefined&&x.draft?.trim())m.startWrite=true;
 const tabs=[intro&&!m.startWrite?'Пример':'Свой текст',quick?'Проверка':'','Разбор','Практика','Итог'];
 const go=(k,t=tabs[k])=>'<div class="go-ear">'+forward(k,t)+'</div>';
 const panel=(i,s)=>'<section id="lesson-panel-'+i+'" data-panel="'+i+'" tabindex="-1" '+(m.step===i?'':'hidden')+'>'+s+'</section>';
 let step=0;
 return '<div class="study"><div class="ear-tabs study-tabs" role="group" aria-label="Шаги урока">'+tabs.map((v,i)=>v?'<button type="button" data-study="'+i+'" aria-controls="lesson-panel-'+i+'" aria-pressed="'+(i===m.step)+'"><span>'+(++step)+'</span>'+v+'</button>':'').join('')+'</div>'+
 panel(0,(intro?introduction():'')+'<div class="exercise" id="start-draft">'+
  (intro?'<button type="button" class="quiet" id="to-example">← Вернуться к примеру про пятницу</button><p class="bridge54">В чате мы различили два события — решение и встречу. Теперь у нас ремонт и открытие курсов. Что именно произойдёт в сентябре?</p>':'')+
  '<div id="first-draft">'+write+'</div><div class="go-ear">'+forward(first,quick?'К короткой проверке':'К разбору','quiet')+'</div></div>')+
 (quick?panel(1,'<div class="lead-example"><p>'+esc(lead)+'</p></div>'+quick+go(2,'Перейти к разбору')):'')+
 panel(2,'<div class="exercise"><div id="full-note"></div>'+graph+go(3,'Перейти к практике')+'</div>')+
 panel(3,'<div class="parts54" role="group" aria-label="Задания практики"></div><div id="hear-slot"></div>'+(extra?transferHTML(id,x):'')+'<div id="try-slot"></div>'+
  '<div class="exercise revision"><h2>Вторая редакция</h2><div id="first-copy"></div><p>Сравните решение с правилом. Если сохранили прежний вариант, поясните свой выбор в тексте.</p><div id="new-draft"></div></div><div class="continue54"></div>')+
 panel(4,'<div class="exercise" id="revisit"></div>')+'</div>';
}

// Задания создаются разными модулями. Сохраняем сами узлы и все уже привязанные события.
function groupPractice(root){
 const main=root.querySelector('[data-panel="3"]'),bar=main.querySelector('.parts54');
 const nodes={transfer:['#transfer-task'],hear:['#hear52','#recital52'],apply:['#try52'],proof:['#proof53'],revision:['.revision']};
 const list=[];
 for(const part of studyParts){
  const elements=nodes[part].map(s=>main.querySelector(s)).filter(Boolean);
  if(!elements.length)continue;
  const box=document.createElement('div');
  box.dataset.practice=part;box.id='practice-'+part;box.tabIndex=-1;
  box.append(...elements);main.querySelector('.continue54').before(box);
  list.push(part);
 }
 bar.innerHTML=list.map((key,i)=>'<button type="button" data-part="'+key+'" data-go="3" aria-controls="practice-'+key+'">'+(i+1)+' · '+partLabels[key]+'</button>').join('');
 return list;
}
export function bindStudy(id,x,save,needsHint=()=>false){
 const m=x.inquiry,root=document.querySelector('.study'),one=s=>root.querySelector(s);
 const write=one('.writing'),notes=document.querySelector('#lesson-notes'),intro=id===introLesson;
 one('#full-note').append(notes);
 const parts=groupPractice(root);
 if(Object.hasOwn(transfer,id))bindTransfer(id,x,save);
 function showChoice(){
  const result=one('#explain54'),choice=m.startChoice;
  result.hidden=choice===undefined;
  for(const b of root.querySelectorAll('[data-guess54]'))b.setAttribute('aria-pressed',String(+b.dataset.guess54===choice));
  if(!result.hidden){
   one('#first-notice55').hidden=true;
   result.querySelector('h3').textContent=responses[choice][0];
   result.querySelector('p').textContent=responses[choice][1]+(m.firstChoice===undefined?'':' Первый сохранённый выбор — '+('АБВ'[m.firstChoice])+'.');
  }
 }
 function showPart(){
  const idx=Math.max(0,parts.indexOf(m.part)),part=parts[idx],next=parts[idx+1];
  root.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===part)));
  root.querySelectorAll('[data-practice]').forEach(a=>a.hidden=a.dataset.practice!==part);
  one('.continue54').innerHTML='<span>Задание '+(idx+1)+' из '+parts.length+'</span>'+
   (next?'<button type="button" class="primary" data-go="3" data-next-part="'+next+'">Далее — '+partTitles[next]+' <span aria-hidden="true">→</span></button>':forward(4,'Подвести итог'));
 }
 function draw(focus=false){
  const i=m.step;
  root.querySelectorAll('[data-study]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.study===i)));
  root.querySelectorAll('[data-panel]').forEach(e=>e.hidden=+e.dataset.panel!==i);
  notes.open=i===2;
  if(i===2&&one('.micro-demo')){one('.micro-demo').open=true;notes.querySelector('.note-body').prepend(one('.micro-demo'))}
  if(i===3||i===0){
   if(intro){
    one('[data-study="0"]').lastChild.textContent=m.startWrite?'Свой текст':'Пример';
    one('#start-example').hidden=!!m.startWrite;
    one('#start-draft').hidden=!m.startWrite;
    showChoice();
   }
   one(i===3?'#new-draft':'#first-draft').append(write);
   write.querySelector('h2').textContent=i===3?'Задание':intro?'Напишите две версии':'Напишите свой вариант';
   one('#first-copy').innerHTML=m.first?'<div class="ear-forecast"><b>Первый вариант</b><p>'+esc(m.first)+'</p></div>':'<p>Начните с собственного варианта. Сравните его с образцом и уточните формулировку.</p>';
   if(i===3)showPart();
  }
  if(i===4){
   one('#revisit').innerHTML='<h2>Когда повторить</h2>'+scheduleHTML(id,x).replace('Решите первую задачу на шаге «Применение».','В «Практике» откройте «Выбор» и решите задачу.')+
    (m.recall.some(r=>r.draft)?'<details class="notes"><summary>Письменные повторы из 5.1</summary>'+m.recall.map(r=>r.draft?'<p>'+esc(r.draft)+'</p>':'').join('')+'</details>':'')+
    '<div class="try-buttons">'+forward(0,intro?'К началу урока':'К своему тексту','quiet')+forward(3,'К практике','quiet')+'</div>';
  }
  if(focus){one('[data-panel="'+i+'"]').focus({preventScroll:true});(root.closest('#lesson-task')||root).scrollIntoView({block:'start'})}
 }
 function go(k,part){
  stopClip();
  // На первом входе не раскрываем обе трактовки той же реплики через
  // соседнюю вкладку. Из прежних занятий не выталкиваем.
  if(intro&&k>0&&m.step===0&&!m.startWrite&&!x.draft&&!x.compared&&m.startChoice===undefined&&!Object.keys(x.answers).length){
   const message=one('#first-notice55');
   message.textContent='Сначала выберите, как вы поняли сообщение. Затем можно открыть проверку и разбор. Первая попытка не оценивается.';
   message.hidden=false;message.focus();return;
  }
  if(!m.first&&readyWriting(x.draft))m.first=x.draft;
  if(k===3)m.part=parts.includes(part)?part:parts.includes(m.part)?m.part:parts[0];
  // Само восстановление страницы с открытым разбором не является обращением за помощью.
  if(k===2&&needsHint())x.helped=true;
  m.step=k;save();draw(true);
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-study],[data-go],[data-guess54],#start-writing,#to-example');
  if(!b||!root.contains(b))return;
  if(b.hasAttribute('data-guess54')){
   m.firstChoice??=m.startChoice??+b.dataset.guess54;
   m.startChoice=+b.dataset.guess54;save();showChoice();
   const feedback=one('#explain54');
   if(feedback.getBoundingClientRect().bottom>window.innerHeight)feedback.scrollIntoView({block:'nearest'});
   return;
  }
  if(b.id==='start-writing'||b.id==='to-example'){
   m.startWrite=b.id==='start-writing';save();draw(true);
   return;
  }
  go(+(b.dataset.study??b.dataset.go),b.dataset.part??b.dataset.nextPart);
 });
 draw();
}
