import {loadCourseIndex} from './core/content.js';
import {learningPath} from './core/learning-path.js';
import {KEY,validateCapstones} from './core/guided.js';
import {ATLAS_KEY,buildAtlas,searchAtlas} from './core/atlas.js';
import {WALK_KEY,names,URLFor,sideURL,routeFor,buildWalk,answerOK,readyWriting,itemEmpty,counted,pillText,readWalk} from './core/walk.js';

const $=s=>document.querySelector(s),main=$('#main'),owns=(o,k)=>Object.hasOwn(o,k);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const a=(url,caption,id='',primary=false)=>'<a '+(id?'id="'+id+'" ':'')+'class="'+(primary?'primary':'quiet')+'" href="'+esc(url)+'">'+esc(caption)+(primary?'<span aria-hidden="true">→</span>':'')+'</a>';
const note=t=>$('#status').textContent=t;
let model,path,book,sections,walk,capstones,state,aliases,hints,loadedRaw=null,priorKey=null,priorRaw=null,blocked=false,rendered='',activateTask=false;
let searchText='',searchOrigin='',searchY=0;
const SEARCH='baza-russian-search-return-v1';
try{
 const s=JSON.parse(sessionStorage.getItem(SEARCH));if(s&&typeof s.text==='string'&&s.text.length<=120&&typeof s.origin==='string'&&s.origin.length<=150&&Number.isFinite(s.y)){searchText=s.text;searchOrigin=s.origin;searchY=Math.max(0,s.y)}
}catch{}
function rememberSearch(){try{sessionStorage.setItem(SEARCH,JSON.stringify({text:searchText,origin:searchOrigin,y:searchY}))}catch{}}
const get=id=>state.items[id]??(state.items[id]=itemEmpty());
const home=()=>state.last??{id:path[0].id,focus:'lesson'};
const resumeURL=()=>URLFor(home().id);
const preview=id=>'#view/'+encodeURIComponent(id);
const routeTo=id=>id===home().id?resumeURL():preview(id);
const title=id=>model.titleById(id);
const pill=id=>{const t=pillText(state.items[id],walk[id]);return t?'<span class="tag">'+esc(t)+'</span>':''};
const modelLink=r=>r.kind==='extra'||r.kind==='case'?sideURL(r.kind,r.id):routeTo(r.id);
const score=ls=>ls.filter(l=>counted(state.items[l.id],walk[l.id])).length;
const count=ls=>ls.filter(l=>walk[l.id].tasks.length).length;
function save(){
 try{
  if(blocked||localStorage.getItem(WALK_KEY)!==loadedRaw||loadedRaw===null&&priorKey&&localStorage.getItem(priorKey)!==priorRaw){
   blocked=true;note('Прогресс изменился в другой вкладке или не прочитался. Скачайте текущую копию перед обновлением.');return false;
  }
  const raw=JSON.stringify(state);localStorage.setItem(WALK_KEY,raw);loadedRaw=raw;return true;
 }catch{note('Не удалось записать прогресс. Скачайте копию перед закрытием.');return false}
}
function take(id,focus){state.last={id,focus};$('#learn').href=resumeURL();return save()}
const saveAt=route=>route.page==='lesson'&&!route.preview?take(route.id,'task'):save();
const source=s=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">'+esc(s.label??s.title)+'</a>';
function homePage(){
 const started=!!state.last;
 main.innerHTML='<section class="cover"><div><p class="label">БАЗА. Учебник для взрослых</p><h1>Русский язык<span>.</span></h1><p class="cover-lead">Вспомнить, как устроен язык, и писать так, чтобы вас понимали.</p><div class="home-action">'+a(resumeURL(),started?'Продолжить':'Начать с первого урока','resume',true)+'<p>'+(started?'<span class="subtle">Ваш урок:</span> '+esc(title(home().id)):'Сначала знакомая фраза. Сразу после неё короткое задание.')+'</p></div></div><div class="cover-mark" aria-hidden="true">Ё<span>А</span></div></section><div class="home-links"><a href="#program"><strong>Оглавление</strong><span>Все темы и поиск →</span></a><a href="./reference.html"><strong>Справочник</strong><span>Теория и прежние работы →</span></a></div>';
}
function programPage(){
 const id=home().id,section=model.lessons.get(id).sectionId;
 main.innerHTML='<p class="label">Учебный маршрут</p><h1>Оглавление</h1><p>Откройте любую тему или продолжите с вашего места.</p>'+a(resumeURL(),state.last?'Продолжить':'Начать с первого урока','resume',true)+
 '<div class="finder"><label for="find">Найти тему или пример</label><div class="search-row"><input type="search" id="find" maxlength="120" autocomplete="off" placeholder="Например: в течение, н или нн, ;"><button id="clear-search" type="button" class="quiet" hidden>Очистить</button></div><p class="subtle" role="status" id="result-count"></p></div><div id="results" hidden></div><div id="chapters"><div class="progress-info"><b>'+score(path)+' из '+count(path)+' уроков с проверяемым ответом решено</b><p>Сверка своего текста и прежние отметки в этот счёт не входят.</p></div>'+
 sections.map((s,i)=>{
  const ls=path.filter(l=>s.id===l.sectionId);
  return '<details class="chapter" '+(s.id===section?'open':'')+'><summary><span>'+String(i+1).padStart(2,'0')+'</span><b>'+esc(model.sectionTitles[s.id])+'</b><small>'+score(ls)+' / '+count(ls)+'</small></summary><ol start="'+model.lessons.get(ls[0].id).number+'">'+ls.map(l=>'<li><a '+(l.id===id?'aria-current="step" ':'')+'href="'+routeTo(l.id)+'">'+esc(l.title)+'</a>'+pill(l.id)+'</li>').join('')+'</ol><p><a href="#capstone/'+esc(s.id)+'">Итоговая письменная работа</a></p></details>';
 }).join('')+'<p class="extra-link"><a href="#extras">Факультативы и история языка →</a></p></div>';
 const find=$('#find'),results=$('#results'),chapters=$('#chapters'),clear=$('#clear-search');
 function search(){
  const query=searchText=find.value.trim(),key=query.toLowerCase().normalize('NFC').replace(/\s+/gu,' ');
  const picks=aliases&&owns(aliases,key)?aliases[key]:null;
  const matches=picks?picks.map(id=>model.records.find(r=>r.id===id)).filter(Boolean):searchAtlas(model.records,query);
  const text=hints&&owns(hints,key)?hints[key]:null;
  chapters.hidden=!!query;results.hidden=!query;clear.hidden=!query;
  $('#result-count').textContent=query?(matches.length?'Найдено: '+matches.length+(matches.length>24?'. Показаны первые 24.':'.'):'Ничего не нашли. Попробуйте слово из примера или название темы.'):'';
  results.innerHTML=query?(text&&matches.length?'<p class="search-tip">'+esc(text)+'</p>':'')+'<ul class="matches">'+matches.slice(0,24).map(r=>'<li><a data-result href="'+modelLink(r)+'"><small>'+(r.kind==='extra'?'Факультатив':r.kind==='case'?'Дополнительная практика':'Урок '+model.lessons.get(r.id).number)+'</small><strong>'+esc(r.title)+'</strong></a>'+pill(r.id)+'</li>').join('')+'</ul>':'';
 }
 find.oninput=()=>{searchY=0;search()};clear.onclick=()=>{find.value='';searchY=0;search();rememberSearch();find.focus()};
 results.onclick=e=>{const l=e.target.closest('[data-result]');if(l){searchOrigin=l.hash;searchY=window.scrollY;rememberSearch()}};
 if(searchText){find.value=searchText;search()}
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
 return '<details class="notes"><summary>Подробный разбор</summary><div class="note-body"><p>'+esc(t.goal)+'</p>'+(topDemos.has(id)?'':demo(id))+
 '<p class="example-line">'+esc(t.example)+'</p><ol>'+t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p><b>Что запомнить.</b> '+esc(t.rule)+'</p>'+
 (m?'<div class="memory"><h3>Как запомнить</h3><p>'+esc(m.memory)+'</p><p>'+esc(m.limit)+'</p><p>'+esc(m.recall)+'</p><details><summary>Сверить</summary><p>'+esc(m.key)+'</p></details></div>':'')+
 (f?'<div class="memory"><h3>Откуда это взялось</h3><p>'+esc(f.text)+'</p>'+source(f.source)+'</div>':'')+
 (c.writing!=='primary'?'<details class="archive-q"><summary>Ситуация из прежнего курса</summary><p>'+esc(t.practice.prompt)+'</p><details><summary>Посмотреть возможный ответ</summary><p>'+esc(t.practice.sample)+'</p></details></details>':'')+
 '</div></details>'+(ref||sources.length?'<details class="notes"><summary>Источники и справочник</summary>'+(sources.length?'<ul>'+sources.map(s=>'<li>'+source(s)+'</li>').join('')+'</ul>':'')+ref+'</details>':'')+
 (related.length?'<details class="notes"><summary>Связанные дополнительные задания</summary><ul>'+related.map(r=>'<li><a href="'+sideURL(r.kind,r.id)+'">'+esc(r.title)+'</a></li>').join('')+'</ul></details>':'');
}
function archive(t,x){
 const v=x.legacy;if(!v?.draft?.trim())return '';
 return '<details class="notes old" id="old"><summary>'+(v.done?'Прежняя сверка':'Прежний черновик')+'</summary><div class="note-body"><p>'+esc(t.practice.prompt)+'</p><blockquote>'+esc(v.draft)+'</blockquote>'+
 (v.checks.length?'<p>Ваши отметки из прежней версии:</p><ul>'+v.checks.map(i=>'<li>'+esc(t.practice.criteria[i])+'</li>').join('')+'</ul>':'')+'<p class="subtle">Это не зачёт нового задания.</p></div></details>';
}
function writing(t,x){
 return '<div class="writing"><h2>Напишите свой вариант</h2><p>'+esc(t.prompt)+'</p><label for="draft">Ваш текст</label><textarea id="draft" rows="4" maxlength="12000">'+esc(x.draft)+'</textarea><p id="draft-status" class="subtle" role="status">Текст сохраняется в этом браузере.</p><button type="button" id="compare" class="primary" aria-controls="comparison" aria-expanded="'+x.compared+'">Сравнить с образцом</button>'+
 '<div id="comparison" tabindex="-1" '+(x.compared?'':'hidden')+'><h3>Один из рабочих вариантов</h3><blockquote>'+esc(t.sample)+'</blockquote><h3>Что проверить в своём тексте</h3><ul>'+t.criteria.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul><p class="subtle">Это ориентир, не оценка. Удачные формулировки могут быть другими.</p></div></div>';
}
function bindWriting(x,write,refresh=()=>{}){
 const input=$('#draft'),button=$('#compare'),box=$('#comparison'),msg=$('#draft-status');if(!input)return;
 input.oninput=()=>{
  x.draft=input.value;x.compared=false;button.setAttribute('aria-expanded','false');box.hidden=true;
  msg.textContent=write()?'Черновик сохранён.':'Не удалось записать. Скачайте копию.';
  refresh();
 };
 button.onclick=()=>{
  if(!box.hidden){box.hidden=true;button.setAttribute('aria-expanded','false');return}
  if(!readyWriting(x.draft)){msg.textContent='Сначала напишите целую фразу, не отдельное слово.';input.focus();return}
  x.compared=true;write();box.hidden=false;button.setAttribute('aria-expanded','true');box.focus();refresh();
 };
}
function onMove(route,x,c){
 if(route.page!=='lesson')return '<nav class="lesson-tail" aria-label="Дальше">'+a(resumeURL(),'К моему уроку','more',true)+a(route.page==='extra'?'#extras':'#program',route.page==='extra'?'Все факультативы':'К оглавлению')+'</nav>';
 const id=route.id,here=model.lessons.get(id),next=path[here.number];
 const done=counted(x,c)||!c.tasks.length&&x.compared;
 return '<nav class="lesson-tail" aria-label="Дальше">'+(done?a(next?URLFor(next.id):'#program',route.preview?'Продолжить с этого места':'Продолжить','next',true)+(next?'<p class="subtle next-title">Дальше: '+esc(next.title)+'</p>':''):
 next?a(route.preview?preview(next.id):URLFor(next.id),route.preview?'Посмотреть следующий урок':'Пропустить урок','skip-lesson'):'')+a('#program','К оглавлению')+
 (!next||next.sectionId!==here.sectionId?a('#capstone/'+here.sectionId,'Итоговая работа раздела'):'')+'</nav>';
}
function paintStem(q,value=null){
 if(!q.stem.includes('___'))return esc(q.stem);
 const parts=q.stem.split('___');
 if(value==='нет'&&q.options?.every(x=>owns(names,x)))return esc(parts[0].trimEnd()+' '+parts[1].trimStart());
 if(value!==null&&/^(?:[,;:.?!…]|\.{3}|, —)$/u.test(value))parts[0]=parts[0].trimEnd();
 if(value==='—'&&q.options?.every(x=>owns(names,x))){parts[0]=parts[0].trimEnd()+' ';parts[1]=' '+parts[1].trimStart()}
 return parts.map(esc).join(value===null?'<b class="slot" aria-label="Пропуск">…</b>':'<b class="slot filled">'+esc(value)+'</b>');
}
function mountTask(route,x,c){
 const footer=()=>$('#move').innerHTML=onMove(route,x,c);
 if(!c.tasks.length){bindWriting(x,()=>saveAt(route),footer);return}
 if($('#draft'))bindWriting(x,save);
 const box=$('#task-body');
 function draw(focus){
  const i=Math.max(0,c.tasks.findIndex(q=>q.id===x.task)),q=c.tasks[i],ap=x.answers[q.id];
  const val=ap?.value??null,chosen=val!==null,ok=ap?.ok===true,options=q.options??[],isChoice=q.mode==='choice';
  const sign=q.stem.includes('___')&&options.every(x=>owns(names,x));
  const controls=isChoice?'<div class="choice-options" role="group" aria-labelledby="task-stem">'+options.map((s,j)=>'<button type="button" class="option '+(sign?'symbol':'')+'" data-choice="'+j+'" aria-pressed="'+(val===j)+'" data-state="'+(val===j?ok?'right':'wrong':'normal')+'" '+(ok?'aria-disabled="true" ':'')+(sign?'aria-label="'+names[s]+'"':'')+'>'+(sign?s==='нет'?'Без знака':'<b aria-hidden="true">'+esc(s)+'</b> '+esc(names[s]):esc(s))+'</button>').join('')+'</div>':
   '<form id="short-answer"><label for="short-input">'+esc(q.help)+'</label><div class="short-row"><input id="short-input" type="text" autocomplete="off" spellcheck="false" maxlength="120" value="'+esc(val)+'" '+(ok?'readonly':'')+'><button class="primary" '+(ok?'disabled':'')+'>Проверить</button></div></form>';
  const feedback=chosen?'<div id="choice-feedback" class="feedback '+(ok?'right':'wrong')+'" role="status" tabindex="-1"><b>'+(ok?q.correct?.length>1?'Подходит':'Верно':'В этой фразе не подходит')+'</b><p>'+esc(isChoice?q.feedback[val]:ok?q.correctFeedback:q.wrongFeedback)+'</p>'+
  (ok?'':'<button class="quiet" id="try-again" type="button">Попробовать ещё раз</button>')+'</div>':'<div id="choice-feedback" role="status" hidden></div>';
  box.innerHTML='<div class="task-top"><h2 id="task-heading" tabindex="-1">Попробуйте</h2>'+(c.tasks.length>1?'<span>'+String(i+1)+' из '+c.tasks.length+'</span>':'')+
  '</div><p class="task-stem '+(q.stem.includes('___')?'has-gap':'')+'" id="task-stem">'+paintStem(q,ok?(isChoice?options[val]:val):null)+'</p>'+controls+feedback+
  (ok&&i+1<c.tasks.length?'<button class="primary" type="button" id="next-task">Следующий пример <span aria-hidden="true">→</span></button>':ok&&counted(x,c)?'<p class="completed">Задание решено.</p>':'');
  const submit=value=>{
   if(ok)return;
   if(chosen&&value===val){const f=$('#choice-feedback');f.hidden=false;f.focus();return}
   const yes=answerOK(q,value);
   x.answers[q.id]={value,ok:yes,misses:Math.min(999,(ap?.misses??0)+(yes?0:1))};x.task=q.id;saveAt(route);draw('feedback');
  };
  box.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>submit(Number(b.dataset.choice)));
  const form=$('#short-answer');
  if(form){
   form.onsubmit=e=>{e.preventDefault();const input=$('#short-input'),v=input.value.trim();if(v)submit(v);else input.focus()};
   $('#short-input').oninput=()=>{if(ap&&!ok)$('#choice-feedback').hidden=true};
  }
  if($('#try-again'))$('#try-again').onclick=()=>{x.answers[q.id]={value:null,ok:false,misses:ap.misses};saveAt(route);draw('option')};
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
 if(route.page==='lesson'&&!route.preview)take(id,route.focus??(state.last?.id===id?state.last.focus:'lesson'));
 if(route.page==='extra'&&state.lastExtra!==id){state.lastExtra=id;save()}
 const tag=core?model.sectionTitles[core.sectionId]+' · '+core.number+' из '+path.length:route.page==='extra'?'Факультатив · '+u.group:'Дополнительная практика';
 const tools=(searchText&&searchOrigin===location.hash?a('#program','К результатам','back-results'):'')+((route.preview||route.page!=='lesson')?a(resumeURL(),'К моему уроку','back-current'):'');
 const lead=c.opening??(t.example.length<=248?t.example:t.goal.length<=207?t.goal:t.rule);
 const graph=topDemos.has(id)&&model.demos[id]?'<details class="micro-demo"><summary>Открыть схему сравнения</summary>'+demo(id)+'</details>':'';
 main.innerHTML='<div class="lesson-top"><p class="label">'+esc(tag)+'</p><div class="lesson-context-nav">'+tools+'</div></div><article class="lesson"><h1>'+esc(title(id))+'</h1><div class="lead-example"><p>'+esc(lead)+'</p></div>'+graph+
 '<section class="exercise" id="lesson-task" aria-label="Практика">'+(c.tasks.length?'<div id="task-body"></div>':writing(t.practice,x))+'</section><div id="move">'+onMove(route,x,c)+'</div><div class="lesson-notes">'+
 (c.tasks.length&&c.writing==='primary'?'<details class="notes"><summary>Письменное задание</summary><div class="note-body">'+writing(t.practice,x)+'</div></details>':'')+studyNotes(route,t,c)+archive(t,x)+'</div><div class="detail-bottom"><button type="button" class="quiet" id="return-to-task">К заданию</button>'+a('#program','К оглавлению')+'</div></article>';
 $('#return-to-task').onclick=()=>focusTask();
 bindDemo(id);mountTask(route,x,c);
}
function capstonePage(id){
 if(!owns(capstones,id)){homePage();return}
 const t=capstones[id],x={draft:state.capstoneDrafts[id]??'',compared:state.capstoneCompared[id]===true};
 main.innerHTML='<p class="label">Итоговая письменная работа</p><h1>'+esc(t.title)+'</h1><p>Сравните свою редакцию с одним из возможных решений. Это работа с текстом, не оценка.</p><section class="exercise" id="lesson-task">'+writing(t,x)+'</section><nav class="lesson-tail" aria-label="Дальше">'+a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению')+'</nav>';
 bindWriting(x,()=>{state.capstoneDrafts[id]=x.draft;if(x.compared)state.capstoneCompared[id]=true;else delete state.capstoneCompared[id];return save()});
}
function focusTask(){const el=$('#lesson-task');if(!el)return;el.scrollIntoView({block:'start'});el.setAttribute('tabindex','-1');el.focus({preventScroll:true})}
function render(focus=false){
 const r=routeFor(location.hash,model);
 $('#learn').href=resumeURL();
 for(const a of document.querySelectorAll('header nav a'))a.removeAttribute('aria-current');
 $(r.page==='program'?'#catalogue-link':'#learn').setAttribute('aria-current','page');
 if(r.page==='home')homePage();
 else if(r.page==='program')programPage();
 else if(r.page==='extras')extrasPage();
 else if(r.page==='capstone')capstonePage(r.id);
 else if(['lesson','extra','case'].includes(r.page)){
  lessonPage(r);
  if(r.page==='lesson'&&!r.preview&&location.hash!==URLFor(r.id))history.replaceState(null,'',URLFor(r.id));
 }else main.innerHTML='<h1>Такого урока нет</h1><p>Вернитесь к своему уроку или выберите тему в оглавлении.</p>'+a(resumeURL(),'К моему уроку','more',true)+a('#program','К оглавлению');
 const back=r.focus==='task'||activateTask&&r.page==='lesson'&&home().focus==='task';
 activateTask=false;rendered=location.hash;
 if(back)focusTask();else if(focus){main.focus({preventScroll:true});window.scrollTo(0,r.page==='program'&&searchText?searchY:0)}
}
function theme(d){document.documentElement.dataset.theme=d?'dark':'light';$('#theme').setAttribute('aria-pressed',String(d))}
try{theme(localStorage.getItem('baza-russian-guided-theme')==='dark')}catch{}
$('#theme').onclick=()=>{const d=document.documentElement.dataset.theme!=='dark';theme(d);try{localStorage.setItem('baza-russian-guided-theme',d?'dark':'light')}catch{}};
$('.skip').onclick=e=>{e.preventDefault();main.focus()};
document.addEventListener('click',e=>{
 const link=e.target.closest?.('a:is(#resume,#learn,#more,#back-current)');
 if(state&&link&&link.hash===resumeURL()&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
  activateTask=true;if(location.hash===link.hash){e.preventDefault();render(true)}
 }
});
async function read(name){const r=await fetch(new URL('../content/'+name+'.json',import.meta.url));if(!r.ok)throw Error('Не загружен файл '+name);return r.json()}
function backup(){
 $('#export').onclick=()=>{
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));link.download='baza-russian-progress-4.0.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
 };
 $('#import').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return;if(f.size>12000000)throw Error();
   const raw=JSON.parse(await f.text());if(!raw)throw Error();
   const next=readWalk(raw,model,sections,walk);
   if(!confirm('Заменить ответы и черновики маршрута данными из файла? Отдельные работы в справочнике не изменятся.'))return;
   if(localStorage.getItem(WALK_KEY)!==loadedRaw||loadedRaw===null&&priorKey&&localStorage.getItem(priorKey)!==priorRaw){note('В другой вкладке изменились ответы. Обновите страницу и повторите импорт.');return}
   const old=state,previous=blocked;state=next;blocked=false;
   if(!save()){state=old;blocked=previous;return}
   note('Прогресс восстановлен.');if(location.hash)location.hash='';else render(true);
  }catch{note('Эту копию не удалось прочитать. Существующие ответы не изменены.')}finally{e.target.value=''}
 };
}
function offline(){
 if(!('serviceWorker' in navigator))return;
 const m=$('#offline-status');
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
 walk=buildWalk(model,course,newTasks);capstones=validateCapstones(work,sections);aliases=newTasks.aliases;hints=newTasks.hints;
 try{
  loadedRaw=localStorage.getItem(WALK_KEY);
  if(loadedRaw===null){priorKey=[ATLAS_KEY,KEY].find(k=>localStorage.getItem(k)!==null)??null;if(priorKey)priorRaw=localStorage.getItem(priorKey)}
  const stored=loadedRaw??priorRaw,raw=stored===null?null:JSON.parse(stored);if(stored!==null&&!raw)throw Error();state=readWalk(raw,model,sections,walk);
 }catch{blocked=true;state=readWalk(null,model,sections,walk);note('Старую запись не прочитали. Она останется в браузере. Можно восстановить проверенную копию из файла.')}
 render();window.addEventListener('hashchange',()=>{if(rendered!==location.hash)render(true)});
 backup();offline();
}catch(e){main.innerHTML='<h1>Учебник не открылся</h1><p>'+esc(e.message)+'. Проверьте полный комплект файлов.</p><a href="./reference.html">Справочник и прежние работы</a>'}
