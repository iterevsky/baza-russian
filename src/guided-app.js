import {installTour} from './tour.js';
import {practicePage} from './practice-page.js';
import {courseJournal} from './journal-view.js';
import {decode} from './core/journal55.js';
import {resultHTML,passageHTML,adjacentHTML,passageIndex} from './book-navigation.js';
import {mountIntro,contents,introPath} from './preface.js';
import {basicHTML,bindReading,parallel} from './first-reading.js';
import {oldStem} from './core/editorial55.js';
import {ico,menuIcons,shell,homeHTML,programHTML,sectionHTML,reviewsHTML,helpHTML,titleBar} from './course-view.js';
import {coursePlan,requiredStep} from './core/course-plan.js';
import {mountProof,mountFinal,proofSummary,journal} from './proof-view.js';
import {opens} from './core/proof.js';
import {addSpeaking,closeSpeaking} from './speaking.js';
import {due,issue,recovered,reflected,hasIdea,work as prepareWork} from './core/application.js';
import {scenes,allParts} from './core/hearing.js';
import {listenPair,mountListeningExam} from './listening-view.js';
import {mountPractice,mountReflection,practiceSummary,enrich,changeOne} from './application-view.js';
import {prompts} from './core/reasoning.js';
import {exam,evidence,experiment,finished} from './core/experiments.js';
import {newExam,recallDue} from './core/inquiry.js';
import {studyHTML,bindStudy,depthSummary} from './learning-view.js';
import {transfer} from './core/transfer.js';
import {displayOrder} from './core/order.js';
import {before50,oldWriting} from './core/archive.js';
import {findEar} from './core/ear.js';
import {soundHome,soundHTML,bindSound,stopClip,mountPacket} from './sound-view.js';
const lastEssay='ru.argumentation.independent-writing.foundation';
import {loadCourseIndex} from './core/content.js';
import {learningPath} from './core/learning-path.js';
import {KEY,validateCapstones} from './core/guided.js';
import {ATLAS_KEY,buildAtlas,searchAtlas,normal} from './core/atlas.js';
import {WALK_KEY,V52_KEY,V51_KEY,V50_KEY,PREVIOUS_WALK_KEY,LEGACY_WALK_KEY,submitAnswer,names,URLFor,sideURL,routeFor,buildWalk,readyWriting,itemEmpty,counted,pillText} from './core/walk.js';

import {retired} from './core/retired.js';
import {workshops,newLab,nextReview} from './core/writing.js';
import {esc,workshopHTML,bindWorkshop,schedule,finalHTML,bindFinal} from './workshop-view.js';

const $=s=>document.querySelector(s),main=$('#main'),owns=(o,k)=>Object.hasOwn(o,k);
const a=(url,caption,id='',primary=false)=>'<a '+(id?'id="'+id+'" ':'')+'class="'+(primary?'primary':'quiet')+'" href="'+esc(url)+'">'+esc(caption)+(primary?'<span aria-hidden="true">→</span>':'')+'</a>';
const note=t=>$('#status').textContent=t;
let model,path,book,sections,walk,capstones,state,aliases,hints,ledger,rendered='';
let searchText='',searchOrigin='',searchY=0;
const SEARCH='baza-russian-search-return-v1';
try{
 const s=JSON.parse(sessionStorage.getItem(SEARCH));if(s&&typeof s.text==='string'&&s.text.length<=120&&typeof s.origin==='string'&&s.origin.length<=1024&&Number.isFinite(s.y)){searchText=s.text;searchOrigin=s.origin;searchY=Math.max(0,s.y)}
}catch{}
function rememberSearch(){try{sessionStorage.setItem(SEARCH,JSON.stringify({text:searchText,origin:searchOrigin,y:searchY}))}catch{}}
const get=id=>state.items[id]??(state.items[id]=itemEmpty());
const home=()=>state.last??{id:path[0].id,focus:'lesson'};
const resumeURL=()=>URLFor(home().id);
const preview=id=>'#view/'+encodeURIComponent(id);
const title=id=>id==='plus.route-16'?'Спряжение глаголов. Где заканчивается правило на -ить?':findEar(id)?.title??model.titleById(id);
const pill=id=>{const r=state.items[id],l=findEar(id),e=l&&evidence(l,r);
 const n=model.lessons.get(id)?.number;
 const warning=r&&((n===170&&r.final?.reader||n===167)&&issue(id,r,n));
 const t=warning?'Осталось уточнить':state.proofs[n]?.[0]?.time?'Рассуждение записано':r?.application?.runs[0].choice===1?(recovered(r.application)?'Новая задача решена':'Ещё одна задача'):r?.compared?(reflected(r)?'Самопроверка записана':'Образец открыт'):e?.done?(e.audio?'Без подписи':'С подписью')+(e.fixed?' · исправлено':'')+(e.proof?' · доводы проверены':''):pillText(r,walk[id]);return t?'<span class="tag">'+esc(t)+'</span>':''};
const score=ls=>ls.filter(l=>counted(state.items[l.id],walk[l.id])).length;
const count=ls=>ls.filter(l=>walk[l.id].tasks.length).length;
function save(){return !document.querySelector('.book-tour')&&ledger.save()}
function take(id,focus){state.last={id,focus};return save()}
const saveAt=route=>route.page==='lesson'&&!route.preview?take(route.id,'task'):save();
const source=s=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.label??s.title)+'</a>';
const agenda=()=>coursePlan(state,path,walk);
function homePage(plan=agenda()){main.innerHTML=homeHTML(plan,model,sections,state,title)}
function programPage(plan){main.innerHTML=programHTML(plan,sections,model,title,state.intro)}
function journalPage(plan){
 const rows=plan.list.filter(l=>l.started||l.done||state.proofs[l.n]?.[0]?.guess);
 const head=titleBar('Мой прогресс','Журнал сохраняет первые ответы, исправления и повторные работы.')+
  '<div class="journal-line"><strong>Пройдено уроков · '+plan.done+' из '+path.length+'</strong><progress aria-label="Пройдено уроков" value="'+plan.done+'" max="'+path.length+'"></progress><a href="#reviews">Повторение · '+plan.today.length+' на сегодня</a></div>';
 const list=journal(state,path,sections,model.sectionTitles);
 const empty='<section class="card54 empty54">'+ico('journal',34)+'<h2>Здесь будут ваши работы</h2><p>В уроке откройте «Практику» и запишите рассуждение. Сравните первую попытку с исправлением. Спустя две недели вернитесь к новой задаче.</p>'+a(plan.current.url,plan.prev.isLast?'Вернуться к занятию':'Начать первый урок','',true)+'</section>';
 const stats='<details class="notes"><summary>Результаты упражнений</summary><div class="progress-info"><b>Короткие проверки · '+score(path)+' из '+count(path)+'</b>'+proofSummary(state,path,false,true)+practiceSummary(state,path)+depthSummary(state)+'</div></details>';
 const mine='<div class="card54">'+rows.map(l=>'<a class="row54" href="'+(state.proofs[l.n]?.[0]?.draft[0]?'#proof/'+l.id:l.url)+'"><span class="unit54">'+l.n+'</span><span class="row-name54">'+esc(title(l.id))+'</span><small>'+(l.done?'Пройден':state.proofs[l.n]?.[0]?.time?'Есть работа':'В работе')+'</small>'+ico('next',17)+'</a>').join('')+'</div>';
 const assisted=Object.keys(state.mentor).map(k=>'<a href="'+preview(path[k-1].id)+'">№ '+k+'</a>').join(', ');
 main.innerHTML=head+contents(state.intro)+(assisted?'<p>Открывали вопрос для разбора в уроках '+assisted+'. Это не оценка работы.</p>':'')+(rows.length?'<h2>Мои уроки</h2>'+mine+stats:empty)+'<details class="notes"><summary>Все рассуждения по разделам</summary>'+list+'</details>';
}
function searchPage(){
 main.innerHTML='<h1>Поиск</h1><div class="finder"><label for="find">Введите тему, номер урока или фразу</label><div class="search-row"><input type="search" id="find" maxlength="120" autocomplete="off" placeholder="Например, ударение или 12"><button id="clear-search" type="button" class="quiet" hidden>Очистить</button></div><p class="subtle" role="status" id="result-count"></p></div><div id="results" hidden></div><div id="chapters"><h2>Попробуйте найти</h2><div class="links54">'+['ударение','в течение','н или нн','запятая'].map(t=>'<button type="button" data-query="'+t+'">'+ico('search',16)+t+'</button>').join('')+'</div>'+a('#program','Все разделы курса')+'</div>';
 const find=$('#find'),results=$('#results'),chapters=$('#chapters'),clear=$('#clear-search');
 function search(){
  const query=searchText=find.value.trim(),key=query.toLowerCase().normalize('NFC').replace(/\s+/gu,' ');
  const picks=aliases&&owns(aliases,key)?aliases[key]:null;
  const number=key.match(/^№?\s*(\d{1,3})$/u);
  const matches=number?model.records.filter(r=>model.lessons.get(r.id)?.number===Number(number[1])):picks?picks.map(id=>model.records.find(r=>r.id===id)).filter(Boolean):searchAtlas(model.records,query);
  chapters.hidden=!!query;results.hidden=!query;clear.hidden=!query;
  $('#result-count').textContent=query?(matches.length?'Найдено: '+matches.length+(matches.length>24?'. Показаны первые 24.':'.'):'Ничего не нашли. Попробуйте слово из примера или название темы.'):'';
  results.innerHTML=query?'<ul class="matches">'+matches.slice(0,24).map(r=>resultHTML(r,key,model,aliases,hints,title,pill)).join('')+'</ul>':'';
 }
 find.oninput=()=>{searchY=0;searchOrigin='';search();rememberSearch()};clear.onclick=()=>{find.value='';searchY=0;search();rememberSearch();find.focus()};
 results.onclick=e=>{const l=e.target.closest('[data-result]');if(l){searchOrigin=l.hash;searchY=window.scrollY;rememberSearch()}};
 for(const pick of chapters.querySelectorAll('[data-query]'))pick.onclick=()=>{find.value=pick.dataset.query;searchY=0;searchOrigin='';search();rememberSearch();find.focus()};
 if(searchText){find.value=searchText;search()}
 if(!searchY)find.focus({preventScroll:true});
}
function extrasPage(){
 const groups=[...new Set(model.extras.map(x=>x.group))];
 main.innerHTML='<p class="label">По желанию</p><h1>Факультативы</h1><p>Можно начать с любого. Основное место учёбы останется на месте.</p>'+
 (state.lastExtra?'<p>Последний открытый: <a href="'+sideURL('extra',state.lastExtra)+'">'+esc(title(state.lastExtra))+'</a>.</p>':'')+
 groups.map(group=>'<section class="extra-group"><h2>'+esc(group)+'</h2><ul>'+model.extras.filter(x=>x.group===group).map(x=>'<li><a href="'+sideURL('extra',x.id)+'">'+esc(x.title)+'</a>'+pill(x.id)+'</li>').join('')+'</ul></section>').join('')+
 a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению');
}
const topDemos=new Set(['plus.route-02','plus.voice-01','ru.word-formation.morpheme-types.foundation','ru.syntax.basis-core','ru.orthography.root-consonants.foundation','ru.punctuation.mixed-punctuation.foundation','plus.mirror-03']);
function demo(id){
 const d=model.demos[id];if(!d)return '';
 return '<section class="demo" aria-label="Наглядное сравнение"><h3>'+esc(d.question)+'</h3><div class="switches" role="group" aria-label="Сравните варианты">'+d.rows.map((r,i)=>'<button type="button" data-row="'+i+'" aria-pressed="'+(i===0)+'">'+esc(r.label)+'</button>').join('')+'</div><div class="demo-view" aria-live="polite"></div></section>';
}
function bindDemo(id){
 const d=model.demos[id],target=$('.demo-view');if(!d||!target)return;
 const buttons=[...main.querySelectorAll('[data-row]')];
 function show(i){
  const r=d.rows[i],k=r.position??r.text.indexOf(r.focus);
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  target.innerHTML='<p class="phrase">'+esc(r.text.slice(0,k))+'<strong>'+esc(r.focus)+'</strong>'+esc(r.text.slice(k+r.focus.length))+'</p><p>'+esc(r.note)+'</p>';
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i));show(0);
}
function studyNotes(route,t,c){
 const id=route.id,m=model.memory[id],f=model.facts[id],s=[...t.sources??[],...c.tasks.filter(q=>q.source).map(q=>q.source)];
 const sources=[...new Map(s.map(x=>[x.url,x])).values()];
 const related=[...model.beside('case',id),...model.beside('extra',id)];
 const ref=!model.units.has(id)?'<p><a href="./reference.html?lesson='+encodeURIComponent(id)+'&amp;mode=lesson&amp;from='+(route.preview?'view':home().focus==='task'?'practice':'lesson')+'">Читать расширенную тему в справочнике</a></p>':'';
 const n=model.lessons.get(id)?.number,full=!n||parallel[n]||n===42;
 return '<details class="notes" id="lesson-notes"><summary>Подробный разбор</summary><div class="note-body">'+(n?'<button class="quiet" type="button" data-theory>Вернуться к правилу и примеру ↑</button>':'')+(topDemos.has(id)?'':demo(id))+(full?'<p>'+esc(t.goal)+'</p>'+
 '<p class="example-line">'+esc(t.example)+'</p><ol>'+t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p><b>Что запомнить.</b> '+esc(t.rule)+'</p>':'')+
 (m?'<div class="memory"><h3>Как запомнить</h3><p>'+esc(m.memory)+'</p><p>'+esc(m.limit)+'</p><p>'+esc(m.recall)+'</p><details><summary>Сверить</summary><p>'+esc(m.key)+'</p></details></div>':'')+
 (f?'<div class="memory"><h3>Откуда это взялось</h3><p>'+esc(f.text)+'</p>'+source(f.source)+'</div>':'')+
 '</div></details>'+(ref||sources.length?'<details class="notes"><summary>Источники и справочник</summary>'+(sources.length?'<ul>'+sources.map(s=>'<li>'+source(s)+'</li>').join('')+'</ul>':'')+ref+'</details>':'')+
 (related.length?'<details class="notes"><summary>Связанные дополнительные задания</summary><ul>'+related.map(r=>'<li><a href="'+sideURL(r.kind,r.id)+'">'+esc(r.title)+'</a></li>').join('')+'</ul></details>':'');
}
function historyHTML(id,x){
 let out='';
 if(x.archive){
  const lines=before50[id].flatMap(q=>{
   const answer=x.archive.answers[q.id];if(!answer)return [];
   return ['<p>'+esc(q.stem)+'</p><blockquote>'+(answer.value===null?'Ожидалась новая попытка.':esc(q.options[answer.value]))+'</blockquote>'+
    (answer.first!=null&&answer.first!==answer.value?'<p>Первая попытка — «'+esc(q.options[answer.first])+'».</p>':'')+
    '<p class="subtle">'+(answer.ok?'Был принят':'Была ошибка')+' · Ошибок — '+answer.misses+'</p>'];
  });
  if(lines.length)out+='<details class="notes old"><summary>Ответы до версии 5.0</summary><p>Сейчас в этом уроке другие вопросы. Прежние ответы хранятся отдельно.</p>'+lines.join('')+'</details>';
 }
 if(x.oldDraft)out+='<details class="notes old"><summary>Прежняя письменная работа</summary><p>'+esc(oldWriting[id].prompt)+'</p><blockquote>'+esc(x.oldDraft.text)+'</blockquote><p>'+(x.oldDraft.compared?'Сверена в прежней версии.':'Старый черновик.')+'</p></details>';
 if(!x.history)return out;
 const records=retired[id].flatMap(q=>{
  const a=x.history.answers[q.id];if(!a)return [];
  return ['<p>'+esc(oldStem(q))+'</p><blockquote>'+(a.value===null?'Ожидалась новая попытка.':'Ваш ответ — '+esc(q.options[a.value]))+'</blockquote><p class="subtle">'+(a.ok?'Был принят':'Была ошибка')+' · Ошибок — '+a.misses+'</p>'];
 });
 return out+'<details class="notes old"><summary>Ответы до обновления</summary><p>Вопросы изменились. Прежние ответы сохранены для истории. В них могут быть ошибки.</p>'+records.join('')+'</details>';
}
function archive(t,x){
 const v=x.legacy;if(!v?.draft?.trim())return '';
 return '<details class="notes old" id="old"><summary>'+(v.done?'Прежняя сверка':'Прежний черновик')+'</summary><div class="note-body"><p>'+esc(t.practice.prompt)+'</p><blockquote>'+esc(v.draft)+'</blockquote>'+
 (v.checks.length?'<p>Ваши отметки из прежней версии:</p><ul>'+v.checks.map(i=>'<li>'+esc(t.practice.criteria[i])+'</li>').join('')+'</ul>':'')+'<p class="subtle">Это не зачёт нового задания.</p></div></details>';
}
function writing(t,x){
 return '<div class="writing"><h2>Напишите свой вариант</h2><p>'+esc(t.prompt)+'</p><label for="draft">Ваш ответ</label><textarea id="draft" aria-describedby="draft-info draft-status" placeholder="Напишите здесь свой вариант…" rows="4" maxlength="12000">'+esc(x.draft)+'</textarea><div class="writing-info"><p id="draft-info">Сверьте текст с образцом сами. Автоматической оценки нет.</p><p id="draft-status" class="subtle" role="status">'+(x.draft?'Черновик открыт.':'Автосохранение в этом браузере.')+'</p></div><button type="button" id="compare" class="primary" aria-controls="comparison" aria-expanded="'+x.compared+'">Сравнить с образцом</button>'+
 '<div id="comparison" tabindex="-1" '+(x.compared?'':'hidden')+'><h3>Один из рабочих вариантов</h3><blockquote>'+esc(t.sample)+'</blockquote><h3>Что проверить в своём тексте</h3><ul>'+t.criteria.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><p class="subtle">Это ориентир, не оценка. Удачные формулировки могут быть другими.</p></div></div>';
}
function bindWriting(x,write,refresh=()=>{},criteria=null){
 let review,revision=0;
 if(criteria){
  const holder=document.createElement('div');
  holder.className='reflection52';$('#comparison').append(holder);
  review=mountReflection(holder,x,criteria,()=>{const saved=write();refresh();return saved});
 }
 function guide(){
  const host=$('#comparison');
  if(!host||!$('.phon'))return;
  const l=findEar(routeFor(location.hash,model).id);
  const hints=prompts(l,x.draft);
  host.querySelector('.reflection')?.remove();
  if(hints.length)host.insertAdjacentHTML('afterbegin','<section class="reflection"><h3>Вернитесь к своему объяснению</h3><ul>'+hints.map(h=>'<li>'+esc(h)+'</li>').join('')+'</ul><p class="subtle">Подсказки опираются на отдельные слова. Если вы выразили мысль иначе, сверьтесь с критериями ниже.</p></section>');
 }
 const input=$('#draft'),button=$('#compare'),box=$('#comparison'),msg=$('#draft-status');if(!input)return;
 if(x.compared){button.textContent='Скрыть образец';guide()}
 input.oninput=()=>{
  if(input.readOnly)return;
  x.draft=input.value;x.compared=false;if(x.application)x.application.signed=false;review?.();button.textContent='Сравнить с образцом';button.setAttribute('aria-expanded','false');box.hidden=true;
  const change=++revision;
  if(write()){
   msg.textContent='Сохраняем…';
   ledger.afterSave(()=>{
    if(input.isConnected&&revision===change&&msg.textContent==='Сохраняем…')msg.textContent='Черновик сохранён.';
   });
  }else msg.textContent='Не удалось записать. Скачайте копию.';
  refresh();
 };
 button.onclick=()=>{
  if(!box.hidden){box.hidden=true;button.textContent='Сравнить с образцом';button.setAttribute('aria-expanded','false');return}
  if(!readyWriting(x.draft)||!hasIdea(x.draft)){msg.textContent='Запишите свою мысль целой фразой. Для сверки нужно хотя бы три слова и 12 знаков.';input.focus();return}
  x.compared=true;
  const packet=x.packet??x.inquiry?.proof;
  if(packet&&!packet.first)packet.written=true;

  review?.();guide();button.textContent='Скрыть образец';msg.textContent=write()?'Образец открыт. Сопоставьте свой ответ с критериями.':'Запись не сохранена. Скачайте прогресс.';box.hidden=false;button.setAttribute('aria-expanded','true');box.focus();refresh();
 };
}
function onMove(route,x,c){
 if(route.page!=='lesson')return '<nav class="lesson-tail" aria-label="Дальше">'+a(resumeURL(),'К моему уроку','more',true)+a(route.page==='extra'?'#extras':'#program',route.page==='extra'?'Все факультативы':'К оглавлению')+'</nav>';
 const id=route.id,here=model.lessons.get(id),next=path[here.number];
 const n=here.number,conflict=issue(id,x,n),todo=requiredStep(n,id,x,c,state.proofs[n]);
 const standard=!findEar(id)&&!owns(workshops,id)&&id!==lastEssay;
 if(standard&&x.inquiry?.step!==4)return '';
 const labels={record:'Выполнить задание «Запись»',listen:'Проверить доводы',write:'Записать свой вариант и сверить с образцом',reflect:'Выбрать критерий и объяснить правку',final:'Завершить редакцию и проверку',lab:'Завершить работу в мастерской',quick:'Пройти короткую проверку',hear:'Сравнить записи',transfer:'Заполнить поля и проверить решение',apply:x.application?.start?'Решить задачу после подсказки':'Решить задачу в новой ситуации',proof:'Записать рассуждение'};
 const action=todo?'<p class="next-title">Чтобы закончить урок</p><button type="button" class="primary" data-needed="'+todo+'">'+labels[todo]+ico('arrow',18)+'</button>':
 '<p class="completed">'+ico('tick',19)+' Урок пройден</p>'+a(next?URLFor(next.id):'#journal',next?'Дальше · Урок '+(n+1):'К журналу','next',true)+(next?'<p class="subtle next-title">'+esc(title(next.id))+'</p>':'');
 return '<nav class="lesson-tail" aria-label="Дальше">'+(conflict?'<p class="feedback wrong">'+esc(conflict)+(n===167?' Это подсказка для самопроверки.':'')+'</p>':'')+action+(!next||next.sectionId!==here.sectionId?a('#capstone/'+here.sectionId,'Итоговая работа раздела'):'')+'</nav>';
}
main.addEventListener('click',event=>{
 const key=event.target.closest('[data-needed]')?.dataset.needed;if(!key)return;
 const draft=['write','reflect'].includes(key);
 if($('.study')){
  $('[data-study="'+(draft?0:key==='quick'?1:3)+'"]')?.click();
  if(draft)$('#start-writing')?.click();
  else $('[data-part="'+key+'"]')?.click();
 }
 if($('.phon')){
  $('[data-step="'+(key==='record'?4:5)+'"]')?.click();
  if(draft)$('.ear-writing').open=true;
 }
 if(key==='reflect'&&$('#comparison')?.hidden)$('#compare')?.click();
 const selectors={write:'.writing',reflect:'.reflection52',record:'#sound-panel',listen:'#sound-panel',final:'#final-edit',lab:'.workshop',quick:'#task-body',hear:'#hear52',transfer:'#transfer-task',apply:'#try52',proof:'#proof53'};
 let target=$(selectors[key]);
 if(!target?.getClientRects().length)target=$('#lesson-task');
 if(key==='lab'&&$('#revision')?.getClientRects().length)target=$('#edit-text');
 if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
});
function paintStem(q,value=null){
 if(!q.stem.includes('___'))return esc(q.stem);
 const parts=q.stem.split('___');
 if(value==='нет'&&q.options?.every(x=>owns(names,x)))return esc(parts[0].trimEnd()+' '+parts[1].trimStart());
 if(value!==null&&/^(?:[,;:.?!…]|\.{3}|, —)$/u.test(value))parts[0]=parts[0].trimEnd();
 if(value==='—'&&q.options?.every(x=>owns(names,x))){parts[0]=parts[0].trimEnd()+' ';parts[1]=' '+parts[1].trimStart()}
 return parts.map(esc).join(value===null?'<b class="slot" aria-label="Пропуск">…</b>':'<b class="slot filled">'+esc(value)+'</b>');
}
function mountTask(route,x,c){
 const footer=()=>{
  $('#move').innerHTML=onMove(route,x,c);
  const summary=$('.small-test summary,.ear-more summary');
  if(summary)summary.textContent='Короткая проверка'+(counted(x,c)?' · пройдена':'');
 };
 const lab=x.lab;
 const renew=route.id===lastEssay?bindFinal(x,()=>{footer();return saveAt(route)}):lab?bindWorkshop(route.id,x,()=>{footer();return saveAt(route)},()=>counted(x,c)):null;
 bindWriting(x,()=>{
  if(lab&&x.compared)lab.started??=Date.now();
  if(x.compared&&x.inquiry){
   x.inquiry.first||=x.draft;

  }
  if(x.inquiry&&$('#first-history')){
   $('#first-history').hidden=!x.inquiry.first;$('#first-history p').textContent=x.inquiry.first;
  }
  return saveAt(route);
 },()=>{renew?.();footer()},route.page==='lesson'?book[route.id].practice.criteria:null);
 if(!c.tasks.length)return;
 const aid=()=>{
  if(!x.helped&&!counted(x,c)){x.helped=true;saveAt(route)}
 };
 for(const el of document.querySelectorAll('#lesson-notes,.micro-demo'))el.addEventListener('toggle',()=>{
  if(el.open&&el.isConnected&&(!el.closest('.study')||x.inquiry?.step!==2))aid();
 });
 $('#compare')?.addEventListener('click',()=>{if(x.compared)aid()});
 const box=$('#task-body');
 function draw(focus){
  const i=Math.max(0,c.tasks.findIndex(q=>q.id===x.task)),q=c.tasks[i],ap=x.answers[q.id];
  const val=ap?.value??null,chosen=val!==null,ok=ap?.ok===true,options=q.options??[],isChoice=q.mode==='choice';
  const sign=q.stem.includes('___')&&options.every(x=>owns(names,x));
  const controls=isChoice?'<div class="choice-options" role="group" aria-labelledby="task-stem">'+displayOrder(q).map(j=>{const s=options[j];return '<button type="button" class="option '+(sign?'symbol':'')+'" data-choice="'+j+'" aria-pressed="'+(val===j)+'" data-state="'+(val===j?ok?'right':'wrong':'normal')+'" '+(ok?'aria-disabled="true" ':'')+(sign?'aria-label="'+names[s]+'"':'')+'>'+(sign?s==='нет'?'Без знака':'<b aria-hidden="true">'+esc(s)+'</b> '+esc(names[s]):esc(s))+'</button>'}).join('')+'</div>':
   '<form id="short-answer"><label for="short-input">'+esc(q.help)+'</label><div class="short-row"><input id="short-input" type="text" autocomplete="off" spellcheck="false" maxlength="120" value="'+esc(val)+'" '+(ok?'readonly':'')+'><button class="primary" '+(ok?'disabled':'')+'>Проверить</button></div></form>';
  const feedback=chosen?'<div id="choice-feedback" class="feedback '+(ok?'right':'wrong')+'" role="status" tabindex="-1"><b>'+(ok?q.correct?.length>1?'Подходит':'Верно':'Базье · Почему ответ не подходит')+'</b><p>'+esc(isChoice?q.feedback[val]:ok?q.correctFeedback:q.wrongFeedback)+'</p>'+
  (ok&&ap.misses&&owns(ap,'first')?'<div class="change56"><span>Первая попытка <del>'+esc(String(isChoice?options[ap.first]:ap.first))+'</del></span><span>Исправление <ins>'+esc(String(isChoice?options[val]:val))+'</ins></span></div>':'')+
  (ok?'':'<button class="quiet" id="try-again" type="button">Попробовать ещё раз</button>')+'</div>':'<div id="choice-feedback" role="status" hidden></div>';
  box.innerHTML='<div class="task-top"><h2 id="task-heading" tabindex="-1">Короткая проверка</h2><span>'+String(i+1)+' из '+c.tasks.length+'</span>'+
  '</div><p class="task-stem '+(q.stem.includes('___')?'has-gap':'')+'" id="task-stem">'+paintStem(q,ok?(isChoice?options[val]:val):null)+'</p>'+controls+feedback+
  (ok&&i+1<c.tasks.length?'<button class="primary" type="button" id="next-task">Следующий пример <span aria-hidden="true">→</span></button>':ok&&counted(x,c)?'<p class="completed">Короткая проверка пройдена. '+esc(pillText(x,c))+'.</p>':'');
  const submit=value=>{
   if(ok)return;
   if(chosen&&value===val){const f=$('#choice-feedback');f.hidden=false;f.focus();return}
   if(box.hasAttribute('aria-busy'))return;
   submitAnswer(x,q,value);
   if(!saveAt(route))return;
   box.setAttribute('aria-busy','true');
   ledger.afterSave(()=>{
    if(!box.isConnected)return;
    box.removeAttribute('aria-busy');
    draw('feedback');
   });
  };
  box.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>submit(Number(b.dataset.choice)));
  const form=$('#short-answer');
  if(form){
   form.onsubmit=e=>{e.preventDefault();const input=$('#short-input'),v=input.value.trim();if(v)submit(v);else input.focus()};
   $('#short-input').oninput=()=>{if(ap&&!ok)$('#choice-feedback').hidden=true};
  }
  if($('#try-again'))$('#try-again').onclick=()=>{x.answers[q.id]={...ap,value:null};saveAt(route);draw('option')};
  if($('#next-task'))$('#next-task').onclick=()=>{x.task=c.tasks[i+1].id;saveAt(route);draw('question')};
  footer();
  if(focus==='feedback')$('#choice-feedback').focus();
  if(focus==='option')box.querySelector('[data-choice], #short-input')?.focus();
  if(focus==='question')$('#task-heading').focus();
 }
 draw();
}
function lessonPage(route){
 const id=route.id,x=get(id),c=walk[id],t=book[id],u=model.units.get(id),core=model.lessons.get(id);
 if(route.page==='lesson'&&!route.preview){
  const focus=route.focus??(state.last?.id===id?state.last.focus:'lesson');
  if(state.last?.id!==id||state.last.focus!==focus||ledger.needsMigration())take(id,focus);
 }
 if(route.page==='extra'&&state.lastExtra!==id){state.lastExtra=id;save()}
 const tag=core?'<div class="breadcrumb54"><a href="#program">Курс</a>'+ico('next',14)+'<a href="#section/'+core.sectionId+'">'+esc(model.sectionTitles[core.sectionId])+'</a>'+ico('next',14)+'<span>Урок '+core.number+' из '+path.length+'</span></div>':'<p class="label">'+(route.page==='extra'?'Факультатив · '+esc(u.group):'Дополнительная практика')+'</p>';
 const tools=(route.practice?a('#practice','Все задания','back-practice'):'')+(searchText&&searchOrigin===location.hash?a('#search','К результатам','back-results'):'')+
  ((route.preview||route.page!=='lesson')?a(resumeURL(),state.last?'К моему уроку':'К первому уроку','back-current'):'')+
  (route.preview&&state.last?.id!==id?a(URLFor(id),'Заниматься здесь','start-here'):'');
 const pilot=owns(workshops,id),phon=findEar(id),study=route.page==='lesson'&&!pilot&&!phon&&id!==lastEssay;
 if(pilot&&!x.lab){
  x.lab=newLab(id);
  if(x.draft||x.compared)x.lab.opened=true;
 }
 const lead=workshops[id]?.lead??c.opening??(t.example.length<=248?t.example:t.goal.length<=207?t.goal:t.rule);
 const graph=topDemos.has(id)&&model.demos[id]?'<details class="micro-demo"><summary>Открыть схему сравнения</summary>'+demo(id)+'</details>':'';
 if(core)prepareWork(x);
 const write=writing(t.practice,x);
 const quick=c.tasks.length?'<div class="exercise" id="task-body"></div>':'';
 const extraWriting='<details class="notes standalone-writing" '+(x.draft.trim()?'open':'')+'><summary>Написать свой вариант</summary>'+write+'</details>';
 const practice=study?studyHTML(id,x,write,quick,lead,graph):phon?soundHTML(phon,t)+'<details class="notes ear-writing" '+(x.draft.trim()?'open':'')+'><summary>Объяснить своими словами</summary><details id="first-history" class="notes" '+(x.inquiry?.first?'':'hidden')+'><summary>Моё первое объяснение</summary><p>'+esc(x.inquiry?.first)+'</p></details>'+write+'</details><details class="notes ear-more" '+(x.task?'open':'')+'><summary>Короткая проверка'+(counted(x,c)?' · пройдена':'')+'</summary>'+quick+'</details>':
  id===lastEssay?finalHTML(x,write):pilot?workshopHTML(id,x.lab,write)+'<details class="notes small-test" '+(x.task?'open':'')+'><summary>Короткая проверка'+(counted(x,c)?' · пройдена':'')+'</summary>'+quick+'</details>':
  quick+(c.tasks.length?extraWriting:'<div class="exercise">'+write+'</div>');
 main.innerHTML='<div class="lesson-top">'+tag+'<div class="lesson-context-nav">'+tools+'</div></div><article class="lesson"><h1>'+esc(phon?.title??title(id))+'</h1>'+(core?basicHTML(core.number,t):'')+(phon||study?'':'<div class="lead-example"><p>'+esc(lead)+'</p></div>')+(study?'':graph)+
 '<section id="lesson-task" aria-label="Практика">'+(core?'<div class="task-place"><strong>Урок '+core.number+' · Задания</strong><button class="quiet" type="button" data-ask>Подсказка</button><button class="quiet" type="button" data-theory>↑ К '+(core.number>=144?'приёму':'правилу')+'</button></div>':'')+practice+'</section><div id="move">'+onMove(route,x,c)+'</div><div class="lesson-notes">'+
 studyNotes(route,t,c)+historyHTML(id,x)+archive(oldWriting[id]?{practice:oldWriting[id]}:t,x)+'</div><div class="detail-bottom"><button type="button" class="quiet" id="return-to-task">К заданию</button>'+a('#program','К оглавлению')+'</div></article>';
 $('#return-to-task').onclick=()=>focusTask();
 if(core)main.insertAdjacentHTML('beforeend',adjacentHTML(path,core.number,title));
 if(route.preview||route.fragment){
  const info=route.preview?'<p class="preview55">'+(route.practice?'Практика · ':'Просмотр · ')+(state.last?.id===id?'Вы в своём уроке.':state.last?'Закладка остаётся в уроке '+model.lessons.get(state.last.id).number+'.':'Чтобы установить закладку, выберите «Заниматься здесь».')+'</p>':'';
  $('.lesson-top').insertAdjacentHTML('afterend',info+passageHTML(route,model,aliases,hints));
 }
 if(core){
  const n=core.number;
  const saveNew=()=>{$('#move').innerHTML=onMove(route,x,c);return saveAt(route)};
  const place=(slot,el)=>{
   if(slot)slot.append(el);
   else $('#lesson-task').append(el);
  };
  if(scenes[n]){
   const hear=document.createElement('section');
   hear.id='hear52';hear.className='listen52';
   if(phon)$('.phon').after(hear);else if(n===169)$('#transfer-task').after(hear);else place($('#hear-slot'),hear);
   listenPair(hear,n,x,saveNew);
   if(phon){
    const guide=document.createElement('div');guide.id='steps52';guide.className='try-buttons';
    for(const [target,caption] of [['#hear52','1 · Сравнить дубли'],['#sound-panel','2 · Доказать'],['.ear-writing','3 · Объяснить'],['#try52','4 · Применить'],['#proof53','5 · Обосновать']]){
     const b=document.createElement('button');b.className='quiet';b.type='button';b.textContent=caption;
     b.onclick=()=>{
      const el=$(target);
      if(el.tagName==='DETAILS')el.open=true;
      el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})
     };
     guide.append(b);
    }
    $('.ear-tabs').after(guide);
   }
   const recital=document.createElement('div');recital.id='recital52';hear.after(recital);addSpeaking(recital,n);
  }
  const fresh=document.createElement('section');
  fresh.id='try52';fresh.className='try52';
  place($('#try-slot'),fresh);
  mountPractice(fresh,id,n,x,saveNew,due(x.application)>0?due(x.application):0);
  const proof=document.createElement('section');proof.id='proof53';fresh.after(proof);
  mountProof(proof,state,n,0,saveNew,core);
  const deeper=$('#lesson-notes .note-body');
  enrich(deeper,n);
  changeOne(deeper,n);
  if(!study&&deeper?.querySelector('.compare52'))$('#lesson-notes').before(deeper.querySelector('.compare52'));
 }
 bindDemo(id);mountTask(route,x,c);
 if(core)bindReading(main,core.number,title(id),()=>{
  state.mentor[core.number]=true;
  if(!counted(x,c))x.helped=true;
  return save();
 },focusTask,!!state.mentor[core.number]);
 if(study)bindStudy(id,x,()=>{$('#move').innerHTML=onMove(route,x,c);return saveAt(route)},()=>!counted(x,c)&&c.tasks.length>0);
 if(phon)bindSound(phon,t,x,()=>{if(!counted(x,c)&&x.ear?.stage>0)x.helped=true;return saveAt(route)},()=>{$('#move').innerHTML=onMove(route,x,c)});

}
function repeatPage(id){
 const lab=state.items[id]?.lab,i=nextReview(lab);
 const back='<nav class="lesson-tail">'+a(resumeURL(),'К моему уроку')+a('#program','К оглавлению')+a('#','На главную')+'</nav>';
 if(i<0){
  main.innerHTML='<h1>Повторение</h1><p>Сейчас нет заданий к этому уроку.</p>'+(lab?schedule(id,lab):'')+back;return;
 }
 const x=lab.reviews[i];
 main.innerHTML='<p class="label">Повторение · '+(i+1)+' из 2</p><h1>Новая ситуация</h1><section class="exercise">'+writing(workshops[id].repeats[i],x)+'</section><div id="again"></div>'+back;
 bindWriting(x,save,()=>{
  $('#again').innerHTML=x.compared?'<p class="completed">Сверили новый текст. Первая работа осталась в уроке.</p>'+a(preview(id),'Посмотреть урок'):'';
 });
}
function recallPage(id){
 const x=state.items[id],j=due(x?.application);
 const back='<nav class="lesson-tail">'+a(preview(id),'Вернуться к разбору')+a('#program','К оглавлению')+a('#','На главную')+'</nav>';
 const prior=!x?.application?.start&&recallDue(x?.inquiry)>=0;
 if(j<0&&!prior){main.innerHTML='<h1>Повторение</h1><p>На сегодня всё.</p>'+back;return}
 main.innerHTML='<p class="label">Применение без конспекта</p><h1>'+esc(title(id))+'</h1><section class="try52" id="try52"></section>'+back;
 mountPractice($('#try52'),id,model.lessons.get(id).number,x,save,prior?0:j);
}
function finalStage(id,x){
 const box=document.createElement('div');box.id='final53';
 $('#lesson-task').after(box);
 const intro=document.createElement('p');intro.className='intro53';intro.textContent='1. Напишите первую редакцию. 2. Сверьте её с образцом и решите задачу в двух полях. 3. Подготовьте вторую редакцию и объясните правку.';
 $('#lesson-task').before(intro);
 const draw=()=>{
  if(!x.compared)return;
  $('#draft').readOnly=true;
  $('#draft-status').textContent='Первая редакция сохранена. Ниже вы сможете написать вторую.';
  state.edits[id]??={first:x.first||x.draft,text:x.draft,note:'',signed:false};
  mountFinal(box,state,id,save);
 };
 draw();$('#compare').addEventListener('click',()=>{if(x.compared&&!box.childElementCount){draw();save()}});
}
function phonExam(old){
 const x=state.exam??(state.exam=newExam()),t={
  prompt:'Отправьте хозяину исправленное сообщение. Поясните, почему в одном месте вы изменили последнюю букву, а в другом оставили её. Как выбирали ударение?',
  sample:'«Сначала введите код. Замо́к откроется. За дверью спит кот». Выбираю слово по смыслу. Перед паузой в обоих случаях слышу [т]. В слове «код» это результат оглушения. Сравниваю формы «нет ко́да» и «нет кота́». В первом случае перед гласным слышен [д], во втором — [т]. Открывается дверной замо́к, а не за́мок на холме.',
  criteria:['Исправлено только первое слово «кот».','Пояснено, где [т] появился из-за оглушения.','Для каждой буквы есть своя проверочная форма.','Ударение выбрано по смыслу.']
 };
 prepareWork(x);
 const archive=state.capstoneDrafts['ru.phonetics'];
 main.innerHTML='<p class="label">Итоговая работа · Фонетика</p><h1>За дверью спит кот</h1><div class="lead-example">«Сначала введите кот. Замок откроется. За дверью спит кот».</div><p>Так телефон записал инструкцию хозяина квартиры. Последние слова первой и третьей фраз прозвучали одинаково. Первая запись передаёт их общее звучание. Две другие записи помогут выбрать ударение.</p>'+
  '<section class="phon ear-panel"><div id="exam"></div><div id="player-info" role="status"></div></section>'+
  '<section class="listen52" id="spoken-exam"></section>'+
  (x.previousParts?.some(p=>p.answer!==null)?'<details class="notes"><summary>Две прежние задачи 5.2 на запись с Юлей</summary><p>'+x.previousParts.map((r,i)=>['Сохранившийся признак','Ударение в «позвоню»'][i]+' — '+(r.answer===null?'без ответа':[['мягкость','звонкость'],['второй слог','последний слог']][i][r.answer])).join('. ')+'. В 5.3 эти задачи заменены двумя другими записями.</p></details>':'')+
  '<section id="lesson-task" class="exercise"><details id="exam-first" class="notes" '+(x.first?'':'hidden')+'><summary>Первое объяснение</summary><p>'+esc(x.first)+'</p></details>'+writing(t,x)+'</section><p id="exam-state" role="status"></p>'+
  (archive?'<details class="notes old"><summary>Моя работа из версии 5.0</summary><p>'+esc(old.prompt)+'</p><blockquote>'+esc(archive)+'</blockquote><p>'+(state.capstoneCompared['ru.phonetics']?'Сверено в прежней версии.':'Черновик.')+'</p></details>':'')+
  '<nav class="lesson-tail">'+a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению')+'</nav>';
 function status(){
  if(x.compared&&!hasIdea(x.draft))$('#draft-status').textContent='Образец открыт. Запишите своё объяснение и сравните ещё раз.';
  if(!x.packet.first&&!x.compared){
   $('#compare').disabled=true;
   $('#draft-status').textContent='Сначала сделайте попытку в пяти полях. После неё станет доступен письменный образец.';
  }else if($('#compare').disabled){
   $('#compare').disabled=false;
   $('#draft-status').textContent='Образец доступен. Сверьте ключи с вашими ответами.';
  }
  $('#exam-state').textContent=(allParts(x)?'Разбор связной речи завершён. ':'Осталось разобрать связную речь. ')+(finished(exam,x.packet)?'Пять ответов верны. ':'Проверьте ответы в пяти полях. ')+(reflected(x)?'Самопроверка записана.':'Сверьте своё объяснение по одному из критериев и обоснуйте решение.');
 }
 mountListeningExam($('#spoken-exam'),x,()=>{status();return save()});
 const oral=document.createElement('div');$('#spoken-exam').after(oral);addSpeaking(oral,'exam');
 mountPacket($('#exam'),exam,x.packet,()=>{status();return save()});
 bindWriting(x,()=>{if(x.compared){x.first||=x.draft;$('#exam-first').hidden=false;$('#exam-first p').textContent=x.first}return save()},status,t.criteria);
 finalStage('ru.phonetics',x);status();
}
function capstonePage(id){
 if(!owns(capstones,id)){homePage();return}
 if(id==='ru.phonetics')return phonExam(capstones[id]);
 const t=capstones[id],x={draft:state.capstoneDrafts[id]??'',compared:state.capstoneCompared[id]===true};
 main.innerHTML='<p class="label">Итоговая письменная работа</p><h1>'+esc(t.title)+'</h1><p>Сравните свою редакцию с одним из возможных решений. Это работа с текстом, не оценка.</p><section class="exercise" id="lesson-task">'+writing(t,x)+'</section><nav class="lesson-tail" aria-label="Дальше">'+a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению')+'</nav>';
 bindWriting(x,()=>{state.capstoneDrafts[id]=x.draft;if(x.compared)state.capstoneCompared[id]=true;else delete state.capstoneCompared[id];return save()});
 finalStage(id,x);
}
function proofPage(id,later){
 const l=model.lessons.get(id),k=l.number,d=state.proofs[k];
 const tail='<nav class="lesson-tail">'+a(preview(id),'К уроку')+a('#journal','Журнал')+a('#program','Оглавление')+'</nav>';
 if(later&&Date.now()<opens(d)){main.innerHTML='<h1>Повторение</h1><p>Новая задача откроется через 14 суток после завершения первого рассуждения.</p>'+a('#proof/'+id,'Открыть первую работу')+tail;return}
 main.innerHTML='<p class="label">'+esc(model.sectionTitles[l.sectionId])+' · № '+k+'</p><h1>'+esc(later?'Новый пример без конспекта':title(id))+'</h1><section id="proof53"></section>'+tail;
 mountProof($('#proof53'),state,k,later?1:0,save,l);
}
function focusTask(){const el=$('#lesson-task');if(!el)return;el.scrollIntoView({block:'start'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}
function render(focus=false){
 if(!ledger.beforeRender())return;
 closeSpeaking();stopClip();
 const r=routeFor(location.hash,model),storage=$('#storage54');
 storage.hidden=true;if(storage.parentElement===main)$('.site-foot').append(storage);
 const plan=agenda();
 if(r.page==='home')homePage(plan);
 else if(r.page==='intro')mountIntro(main,r.n,state,save,URLFor(path[0].id),state.last?resumeURL():null);
 else if(r.page==='program')programPage(plan);
 else if(r.page==='section')main.innerHTML=sectionHTML(plan,r.id,sections,model,title);
 else if(r.page==='practice')practicePage(main,plan,sections,model,title,aliases);
 else if(r.page==='journal')journalPage(plan);
 else if(r.page==='search')searchPage();
 else if(r.page==='help')main.innerHTML=helpHTML(plan);
 else if(r.page==='reviews')main.innerHTML=reviewsHTML(plan,title);
 else if(r.page==='data'){
  main.innerHTML=titleBar('Мои данные','Сохранение и перенос работ между устройствами.');
  main.append(storage);storage.hidden=false;
 }
 else if(r.page==='sound')main.innerHTML=titleBar('Фонетика','Произношение и ударение в шести уроках.')+soundHome(state)+a('#section/ru.phonetics','Все уроки раздела');
 else if(r.page==='proof'||r.page==='later')proofPage(r.id,r.page==='later');
 else if(r.page==='extras')extrasPage();
 else if(r.page==='recall')recallPage(r.id);
 else if(r.page==='repeat')repeatPage(r.id);
 else if(r.page==='capstone')capstonePage(r.id);
 else if(['lesson','extra','case'].includes(r.page)){
  lessonPage(r);
  if(r.page==='lesson'&&!r.preview&&location.hash!==URLFor(r.id))history.replaceState(null,'',URLFor(r.id));
 }else main.innerHTML='<h1>Такого урока нет</h1><p>Вернитесь к своему уроку или выберите тему в оглавлении.</p>'+a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению');
 shell(r.practice?'practice':r.page,r.page==='lesson'?agenda():plan);
 for(const el of document.querySelectorAll('.intro-link55,.mobile55 a:first-child'))el.href=introPath(state.intro.last||1);
 document.title=(main.querySelector('h1')?.textContent||'Русский язык')+' · БАЗА';
 rendered=location.hash;
 if(r.fragment&&$('#found-passage')){
  const found=$('#found-passage');found.focus({preventScroll:true});found.scrollIntoView({block:'nearest'});
 }else if(r.focus==='task'||r.page==='lesson'&&!r.preview&&state.last?.focus==='task'&&state.last.id===r.id)focusTask();
 else if(focus){if(r.page!=='search'||searchY)main.focus({preventScroll:true});window.scrollTo(0,r.page==='search'&&searchText?searchY:0)}
 ledger.afterRender(r.page);
}
menuIcons();
function theme(d){
 document.documentElement.dataset.theme=d?'dark':'light';
 $('#theme').setAttribute('aria-pressed',String(d));
 $('#theme').innerHTML=ico(d?'sun':'moon')+'<span>'+(d?'Светлая тема':'Тёмная тема')+'</span>';
 $('#theme').setAttribute('aria-label',d?'Светлая тема':'Тёмная тема');
}
theme(false);
function readTheme(){
 try{
  const key='baza-russian-guided-theme',v=localStorage.getItem(key);
  if(v===null)localStorage.setItem(key,'light');
  theme(v==='dark');
 }catch{}
}
readTheme();
window.addEventListener('pageshow',e=>{if(e.persisted)readTheme()});
window.addEventListener('storage',e=>{if(e.key==='baza-russian-guided-theme')theme(e.newValue==='dark')});
$('#theme').onclick=()=>{const d=document.documentElement.dataset.theme!=='dark';theme(d);try{localStorage.setItem('baza-russian-guided-theme',d?'dark':'light')}catch{}};
$('.skip').onclick=e=>{e.preventDefault();main.focus()};
document.addEventListener('keydown',e=>{
 if(e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
 e.preventDefault();
 if($('#find'))$('#find').focus();else location.hash='search';
});
document.addEventListener('click',e=>{
 const link=e.target.closest?.('a[href^="#"]');
 if(link&&state&&link.hash===location.hash&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
  e.preventDefault();window.scrollTo(0,0);($('#find')??main).focus({preventScroll:true});
 }
});
async function read(name){const r=await fetch(new URL('../content/'+name+'.json',import.meta.url));if(!r.ok)throw Error('Не загружен файл '+name);return r.json()}
function offline(){
 if(!('serviceWorker' in navigator))return;
 const m=$('#offline-status');
 navigator.serviceWorker.addEventListener('message',({data})=>{
  if(data?.type==='baza-package-progress'&&data.release===document.documentElement.dataset.release)
   m.textContent='Загружаем для работы без сети · '+data.done+' из '+data.total;
 });
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  const notice=()=>{if(reg.waiting)m.textContent='Обновление готово. Закройте все вкладки учебника и откройте заново.'};
  const button=$('#pwa-check');
  if(button){button.hidden=false;button.onclick=async()=>{
   if(reg.waiting){notice();return}
   button.disabled=true;m.textContent='Проверяем обновления…';
   try{await reg.update();m.textContent=reg.installing?'Загружаем обновление…':'Установлена последняя доступная версия.';notice()}
   catch{m.textContent='Не получилось проверить обновления. Проверьте соединение и повторите попытку.'}
   finally{button.disabled=false}
  }}
  notice();reg.addEventListener('updatefound',()=>{
   const worker=reg.installing;
   worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)m.textContent='Обновление готово. Закройте все вкладки учебника и откройте заново.';if(worker.state==='redundant'&&!reg.waiting)m.textContent='Обновление не установлено. Проверьте сеть и попробуйте позже.'});
  });
  return navigator.serviceWorker.ready;
 }).then(reg=>{
  const channel=new MessageChannel();channel.port1.onmessage=({data})=>{
   if(!reg.waiting&&data.release===document.documentElement.dataset.release&&data.total>0&&data.present===data.total)m.textContent='Автономная версия готова.';
   channel.port1.close();
  };
  reg.active?.postMessage({type:'baza-package-status'},[channel.port2]);
 }).catch(()=>{m.textContent='Автономная версия недоступна. Учебник работает через сеть.'});
}
try{
 const [course,old,atlas,work,newTasks]=await Promise.all([loadCourseIndex(),read('guided-lessons'),read('atlas'),read('capstones'),read('quick-practice')]);
 sections=course.catalog.sections;model=buildAtlas(learningPath(course),old,atlas);path=model.path;book=model.book;
 for(const item of model.records){
  item.index+=' '+passageIndex(model,item.id);
  const phon=findEar(item.id);
  if(phon)item.index+=' '+normal(['фонетика звук слушать',phon.name,phon.title,phon.start,phon.rule,experiment(phon).title,experiment(phon).caption,experiment(phon).task,...phon.views.map(t=>t.label)].join(' '));
  if(owns(transfer,item.id))item.index+=' '+normal(transfer[item.id].title+' '+transfer[item.id].story);
  if(owns(workshops,item.id))item.index+=' '+normal([workshops[item.id].title,workshops[item.id].lead,workshops[item.id].question].join(' '));
  if(item.id==='ru.argumentation.analytical-memo.foundation')item.index+=' когда ошибок больше а доля меньше';
 }
 walk=buildWalk(model,course,newTasks);capstones=validateCapstones(work,sections);aliases=newTasks.aliases;hints=newTasks.hints;
 ledger=courseJournal({
  read:raw=>decode(raw,model,sections,walk),keys:[WALK_KEY,V52_KEY,V51_KEY,V50_KEY,PREVIOUS_WALK_KEY,LEGACY_WALK_KEY,ATLAS_KEY,KEY],
  getState:()=>state,setState:value=>state=value,model,sections,title,theme,redraw:()=>render()
 });
 render();
 installTour({
  search(){
   const saved=[searchText,searchY,searchOrigin];
   try{searchText='42';searchY=0;searchOrigin='';searchPage()}
   finally{[searchText,searchY,searchOrigin]=saved}
  },
  lesson(){
   const live=state;
   try{
    state={...live,last:null,items:{},proofs:{},mentor:{}};
    lessonPage({page:'lesson',preview:true,id:path[41].id});
   }finally{state=live}
  }
 });
 window.addEventListener('hashchange',()=>{if(rendered!==location.hash)render(true)});
 offline();
}catch(e){main.innerHTML='<h1>Учебник не открылся</h1><p>'+esc(e.message)+'. Проверьте полный комплект файлов.</p><a href="./reference.html">Справочник и прежние работы</a>'}
