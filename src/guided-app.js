import {loadCourseIndex} from './core/content.js';
import {learningPath} from './core/learning-path.js';
import {KEY,href,resolve,validateCapstones} from './core/guided.js';
import {ATLAS_KEY,buildAtlas,countChecked,readProgress,searchAtlas} from './core/atlas.js';

const $=s=>document.querySelector(s),main=$('#main'),status=$('#status');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={lesson:'Разбор',practice:'Задание',check:'Сверка'};
const primary=(url,caption)=>`<a class="primary" href="${esc(url)}">${esc(caption)} <span aria-hidden="true">→</span></a>`;
const courseURL=(id,stage='lesson')=>href(id,stage);
const sideURL=l=>l.kind==='extra'||l.kind==='case'?'#'+l.kind+'/'+encodeURIComponent(l.id):href(l.id);
let model,path,book,state,sections,capstones,rendered='',loadedRaw=null,legacyRaw=null,blocked=false,damaged=false;
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
function save(replaceDamaged=false){
 try{
  if((blocked&&!(replaceDamaged&&damaged))||localStorage.getItem(ATLAS_KEY)!==loadedRaw||
   (loadedRaw===null&&localStorage.getItem(KEY)!==legacyRaw)){
   blocked=true;
   status.textContent='В другой вкладке изменился прогресс или сохранилась повреждённая копия. Ответ останется в этой вкладке. Скачайте его перед обновлением страницы.';
   return false;
  }
  const raw=JSON.stringify(state);localStorage.setItem(ATLAS_KEY,raw);loadedRaw=raw;blocked=false;damaged=false;return true;
 }catch{status.textContent='Браузер не сохранил прогресс. Скачайте копию перед закрытием.';return false}
}
function item(id){return state.items[id]??={draft:'',checks:[],done:false}}
function start(){return state.last??{id:path[0].id,stage:'lesson'}}
function resumeLabel(stage){return {lesson:'Продолжить разбор',practice:'Продолжить задание',check:'Вернуться к сверке'}[stage]}
function stageLabel(id){const x=state.items[id];return x?.done?'Сверено':x?.checks.length?'Частично сверено':x?.draft?.trim()?'Черновик':''}
function mark(id){const t=stageLabel(id);return t?`<small class="mark">${esc(t)}</small>`:''}
function title(l){return model.lessons.get(l.id).number+' · '+l.title}
function renderDemo(id){
 const d=model.demos[id];if(!d)return '';
 return `<section class="lab" aria-label="Сравнение"><h2>${esc(d.question)}</h2><div role="group" class="switches" aria-label="Варианты">${d.rows.map((r,i)=>`<button type="button" data-row="${i}" aria-pressed="${i===0}">${esc(r.label)}</button>`).join('')}</div><div class="demo-view" aria-live="polite" aria-atomic="true"></div></section>`;
}
function bindDemo(id){
 const d=model.demos[id];if(!d)return;
 const buttons=[...main.querySelectorAll('[data-row]')],panel=main.querySelector('.demo-view');
 function show(i){
  const r=d.rows[i],k=r.position??r.text.indexOf(r.focus);
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  panel.innerHTML=`<p class="phrase">${esc(r.text.slice(0,k))}<strong>${esc(r.focus)}</strong>${esc(r.text.slice(k+r.focus.length))}</p><p>${esc(r.note)}</p>`;
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i));show(0);
}
function sources(t){
 return t.sources?.length?`<details class="sources"><summary>Источники и проверка</summary><ul>${t.sources.map(s=>`<li><a rel="noopener noreferrer" target="_blank" href="${esc(s.url)}">${esc(s.label)}</a></li>`).join('')}</ul><p class="small">Внешние страницы открываются при подключении к интернету. Для занятия они не нужны.</p></details>`:'';
}
function margin(id){
 const m=model.memory[id],f=model.facts[id];
 if(!m&&!f)return '';
 const card=m?`<p>${esc(m.memory)}</p><p><b>Что учесть.</b> ${esc(m.limit)}</p><p><b>Без подсказки.</b> ${esc(m.recall)}</p><details><summary>Сверить</summary><p>${esc(m.key)}</p></details>`:'';
 const note=f?`<p>${esc(f.text)}</p><a target="_blank" rel="noopener noreferrer" href="${esc(f.source.url)}">${esc(f.source.title)}</a>`:'';
 return `<details class="sources margin-note"><summary>${m?(f?'Как запомнить и откуда это взялось':'Как запомнить'):'Любопытная деталь'}</summary>${card}${note}</details>`;
}
function explain(t,id){
 return `<p class="goal">${esc(t.goal)}</p>${renderDemo(id)}<section class="card example"><h2>${model.demos[id]?'Как это работает':'Посмотрите на пример'}</h2><p class="example-text">${esc(t.example)}</p>${t.steps.length===1?'<p>'+esc(t.steps[0])+'</p>':'<ol>'+t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'}</section><aside class="rule"><h2>Что запомнить</h2><p>${esc(t.rule)}</p></aside>${margin(id)}`;
}
function answerField(x,t){
 return `<section class="card"><h2>Теперь вы</h2><p>${esc(t.prompt)}</p><label for="draft">Ваш ответ</label><textarea rows="5" maxlength="12000" id="draft">${esc(x.draft)}</textarea><p id="draft-status" class="small" role="status">${blocked?'Браузер не записывает изменения. Скачайте копию перед закрытием.':'Черновик сохраняется в этом браузере.'}</p></section>`;
}
function rubric(t,x){
 return `<section class="card example"><h2>Возможное решение</h2><p>${esc(t.sample)}</p><fieldset><legend>Что получилось?</legend>${t.criteria.map((c,i)=>`<label class="criterion"><input type="checkbox" data-criterion="${i}" ${x.checks.includes(i)?'checked':''}> <span>${esc(c)}</span></label>`).join('')}</fieldset><p class="small" id="review-status" role="status">${x.done?'Сверено.':'Это самопроверка, не оценка. Отметьте только то, что совпало.'}</p></section>`;
}
function bindChecks(t,x){
 main.querySelectorAll('[data-criterion]').forEach(e=>e.addEventListener('change',()=>{
  const n=Number(e.dataset.criterion);
  x.checks=e.checked?[...new Set([...x.checks,n])]:x.checks.filter(v=>v!==n);
  x.done=x.checks.length===t.criteria.length;
  const stored=save();$('#review-status').textContent=(x.done?'Сверено.':'Отмечено: '+x.checks.length+' из '+t.criteria.length+'.')+(stored?'':' В браузер не записано.');
 }));
}
function bindAnswer(x,handle){
 const field=$('#draft'),notice=$('#draft-status');
 field.addEventListener('input',e=>{
  x.draft=e.target.value;x.checks=[];x.done=false;
  if($('#reveal')){$('#reveal').hidden=true;$('#reveal').innerHTML='';$('#check').classList.add('primary');$('#more')?.classList.remove('primary')}
  notice.textContent=save()?'Черновик сохранён.':'Не удалось сохранить. Скачайте копию.';
 });
 $('#check').addEventListener('click',()=>{
  if(!x.draft.trim()){notice.textContent='Сначала напишите свой вариант.';field.focus();return}
  handle();
 });
}
function secondaryLinks(l,stage){
 const more=model.beside('case',l.id),annex=model.beside('extra',l.id);
 const practice=more.length?`<aside class="interlude"><h2>Ещё одна ситуация</h2>${more.map(m=>`<p><a href="${sideURL(m)}">${esc(m.title)}</a> ${mark(m.id)}</p>`).join('')}</aside>`:'';
 const ref=l.additional?'':`<a href="./reference.html?lesson=${encodeURIComponent(l.id)}&amp;mode=lesson&amp;from=${stage}">Подробная теория и источники</a>`;
 return `${practice}${annex.length?`<p class="minor">Факультатив: ${annex.map(a=>`<a href="${sideURL(a)}">${esc(a.title)}</a>`).join(' · ')}</p>`:''}${sources(book[l.id])}<div class="secondary">${stage!=='lesson'?'<a href="'+href(l.id)+'">Вернуться к разбору</a>':''}<a href="#program">Все уроки</a>${ref}</div>`;
}
function showChapter(section,home){
 const ls=path.filter(l=>l.sectionId===section.id);
 return `<details class="chapter" ${ls.some(l=>l.id===home.id)?'open':''}><summary><b>${esc(model.sectionTitles[section.id])}</b><small>${countChecked(ls,state)} / ${ls.length}</small></summary><ol class="road" start="${model.lessons.get(ls[0].id).number}">${ls.map(l=>`<li><a href="${l.id===home.id?href(home.id,home.stage):href(l.id)}" ${home.id===l.id?'aria-current="step"':''}>${esc(l.title)}</a> ${mark(l.id)}</li>`).join('')}</ol><p><a href="#capstone/${esc(section.id)}">Итоговая работа раздела →</a></p></details>`;
}
function program(home){
 const done=countChecked(path,state);
 return `<p class="kicker">Учебный маршрут</p><h1>Программа</h1><p>Сверено уроков: ${done} из ${path.length}. Итоговые работы и факультативы не влияют на этот счётчик.</p>${primary(href(home.id,home.stage),state.last?resumeLabel(home.stage):'Начать первый урок')}<div class="finder"><label for="find">Найти тему или пример</label><input type="search" id="find" maxlength="120" placeholder="Например, зачем артикли или как" autocomplete="off"><p id="result-count" class="small" role="status"></p></div><div id="results" hidden></div><div id="chapters"><p class="minor"><a href="#extras">Факультативы →</a></p>${sections.map(s=>showChapter(s,home)).join('')}</div>`;
}
function bindSearch(){
 const find=$('#find'),results=$('#results'),count=$('#result-count'),chapters=$('#chapters');
 function filter(){
  const q=find.value.trim(),matches=searchAtlas(model.records,q);
  chapters.hidden=!!q;results.hidden=!q;
  count.textContent=q?(matches.length?'Найдено: '+matches.length:'Не нашли. Попробуйте другое слово или очистите поле.'):'';
  results.innerHTML=q?`<ul class="matches">${matches.map(r=>`<li><small>${r.kind==='case'?'Практика':r.kind==='extra'?'Факультатив':'Урок '+model.lessons.get(r.id).number}</small><a href="${esc(sideURL(r))}">${esc(r.title)}</a> ${mark(r.id)}</li>`).join('')}</ul><button type="button" id="clear">Показать программу</button>`:'';
  $('#clear')?.addEventListener('click',()=>{find.value='';filter();find.focus()});
 }
 find.addEventListener('input',filter);
}
function extras(home){
 const x=model.units.get(state.lastExtra);
 const groups=[...new Set(model.extras.map(e=>e.group))];
 return `<p class="kicker">По желанию</p><h1>Факультативы</h1><p>Можно начать с любого. Основной маршрут останется на вашем месте.</p>${x?`<p>Последний открытый: <a href="${sideURL(x)}">${esc(x.title)}</a></p>`:''}${groups.map(group=>`<section class="annex"><h2>${esc(group)}</h2><ul>${model.extras.filter(e=>e.group===group).map(e=>`<li><a href="${sideURL(e)}">${esc(e.title)}</a> ${mark(e.id)}</li>`).join('')}</ul></section>`).join('')}<div class="secondary"><a href="${href(home.id,home.stage)}">К основному уроку</a><a href="#program">Программа</a></div>`;
}
function renderSide(t,home){
 const elective=t.kind==='extra',x=item(t.id),route=elective?model.extras:model.beside('case',t.at);
 const next=route[route.indexOf(t)+1],back=href(home.id,home.stage);
 if(elective)state.lastExtra=t.id;save();
 main.innerHTML=`<p class="kicker">${elective?'Факультатив · '+esc(t.group):'Дополнительная практика'}</p><h1>${esc(t.title)}</h1><p class="small"><a href="${back}">← Вернуться к учёбе</a> · На счётчик уроков не влияет</p>${explain(t,t.id)}${answerField(x,t.practice)}<button id="check" class="primary" type="button">Сверить решение →</button><div id="reveal" hidden></div>${sources(t)}<div class="secondary"><a id="more" href="${back}">К основному маршруту</a>${home.id!==t.at?`<a href="${href(t.at)}">К связанному уроку</a>`:''}${next?`<a href="${sideURL(next)}">Дальше: ${esc(next.title)}</a>`:''}<a href="${elective?'#extras':'#program'}">${elective?'Все факультативы':'Программа'}</a></div>`;
 bindDemo(t.id);
 const show=(scroll=true)=>{
  const div=$('#reveal');div.innerHTML=rubric(t.practice,x);div.hidden=false;bindChecks(t.practice,x);
  $('#check').classList.remove('primary');$('#more').classList.add('primary');if(scroll)div.scrollIntoView({block:'nearest'});
 };
 bindAnswer(x,show);if(x.checks.length)show(false);
}
function capstone(sectionId){
 const t=capstones[sectionId],tail=path.filter(l=>l.sectionId===sectionId).at(-1),next=path[path.indexOf(tail)+1];
 main.innerHTML=`<p class="kicker">Необязательная практика раздела</p><h1>${esc(t.title)}</h1><section class="card"><p>${esc(t.prompt)}</p><label for="draft">Ваш ответ</label><textarea id="draft" maxlength="12000" rows="6">${esc(state.capstoneDrafts[sectionId]??'')}</textarea><p class="small" role="status" id="draft-status"></p></section><button class="primary" id="cap-check">Сверить свой ответ</button><section id="cap-feedback" hidden class="card example"><h2>Пример ответа</h2><p>${esc(t.sample)}</p><h2>На что посмотреть в своём тексте</h2><ul>${t.criteria.map(c=>'<li>'+esc(c)+'</li>').join('')}</ul><p>Это самопроверка, не оценка.</p></section><div class="secondary"><a id="cap-next" href="${next?href(next.id):'#program'}">${next?'Пропустить и перейти к следующему уроку':'Вернуться к программе'}</a>${next?'<a href="#program">Все разделы</a>':''}</div>`;
 $('#draft').oninput=e=>{
  state.capstoneDrafts[sectionId]=e.target.value;$('#draft-status').textContent=save()?'Черновик сохранён.':'Черновик не записан.';
  $('#cap-feedback').hidden=true;$('#cap-check').classList.add('primary');$('#cap-next').classList.remove('primary');
 };
 $('#cap-check').onclick=()=>{
  if(!$('#draft').value.trim()){$('#draft-status').textContent='Сначала напишите свой вариант.';$('#draft').focus();return}
  $('#cap-feedback').hidden=false;$('#cap-check').classList.remove('primary');$('#cap-next').textContent=next?'К уроку '+title(next):'К программе';$('#cap-next').classList.add('primary');$('#cap-feedback').scrollIntoView({block:'nearest'});
 };
}
function renderMain(index,stage){
 const l=path[index],t=book[l.id],x=item(l.id),next=path[index+1];
 state.last={id:l.id,stage};save();$('#learn').href=href(l.id,stage);
 const sectionEnd=!next||next.sectionId!==l.sectionId;
 let body='';
 if(stage==='lesson'){
  body=explain(t,l.id)+primary(href(l.id,'practice'),'Попробовать самому');
 }else if(stage==='practice'){
  body=answerField(x,t.practice)+'<button class="primary" id="check" type="button">Сверить решение →</button>';
 }else{
  body=`<section class="card"><h2>Ваш ответ</h2><p>${esc(x.draft)}</p><a href="${href(l.id,'practice')}">Поправить ответ</a></section>${rubric(t.practice,x)}<button class="primary" id="next" type="button">${next?'К уроку '+esc(title(next)):'Завершить маршрут'} →</button>${sectionEnd?'<p><a href="#capstone/'+esc(l.sectionId)+'">Дополнительно: итоговая работа раздела →</a></p>':''}`;
 }
 main.innerHTML=`<p class="kicker">Урок ${index+1} из ${path.length} · ${esc(model.sectionTitles[l.sectionId])}</p><h1>${esc(l.title)}</h1><ol class="steps" aria-label="Шаги урока">${Object.entries(labels).map(([k,v],i)=>`<li ${k===stage?'aria-current="step"':''}>${i+1}. ${v}</li>`).join('')}</ol>${body}${secondaryLinks(l,stage)}`;
 if(stage==='lesson')bindDemo(l.id);
 if(stage==='practice')bindAnswer(x,()=>{location.hash=href(l.id,'check')});
 if(stage==='check'){
  bindChecks(t.practice,x);
  $('#next').onclick=()=>{x.done=x.checks.length===t.practice.criteria.length;save();location.hash=next?href(next.id):'#program'};
 }
}
function render(focus=false){
 const hash=location.hash,home=start();
 $('#learn').href=href(home.id,home.stage);
 const cap=hash.startsWith('#capstone/')?hash.slice(10):'';
 const special=/^#(case|extra)\/([a-z0-9.-]+)$/.exec(hash),side=special&&model.units.get(special[2]);
 if(cap&&Object.hasOwn(capstones,cap))capstone(cap);
 else if(hash==='#extras')main.innerHTML=extras(home);
 else if(side&&special[1]===side.kind)renderSide(side,home);
 else{
  const route=resolve(hash,model.core),index=path.findIndex(l=>l.id===route.id);
  let stage=route.stage;
  if(index>=0&&stage==='check'&&!item(route.id).draft.trim()){history.replaceState(null,'',href(route.id,'practice'));stage='practice'}
  if(stage==='home'){
   main.innerHTML=`<p class="kicker">БАЗА. Учебник</p><h1>Русский язык<span>.</span></h1><p>Разберите знакомую фразу, попробуйте сами и сравните с решением.</p><section class="card landing"><h2>${state.last?'Продолжить с вашего места':'Начнём с первого урока'}</h2><p>${esc(title(model.lessons.get(home.id)))}</p>${primary(href(home.id,home.stage),state.last?resumeLabel(home.stage):'Начать первый урок')}</section><p class="minor"><a href="#extras">Факультативы</a> · История языка, словесность и работа со словом</p>`;
  }else if(stage==='program'){
   main.innerHTML=program(home);bindSearch();
  }else if(index<0){
   main.innerHTML=`<h1>Такого шага нет</h1><p>Откройте урок из программы или вернитесь к своему месту.</p>${primary(href(home.id,home.stage),'К учёбе')}`;
  }else renderMain(index,stage);
 }
 if(focus){main.focus({preventScroll:true});window.scrollTo(0,0)}
 rendered=location.hash;
}
function theme(d){document.documentElement.dataset.theme=d?'dark':'light';$('#theme').setAttribute('aria-pressed',String(d))}
try{theme(localStorage.getItem('baza-russian-guided-theme')==='dark')}catch{}
$('#theme').onclick=()=>{const d=document.documentElement.dataset.theme!=='dark';theme(d);try{localStorage.setItem('baza-russian-guided-theme',d?'dark':'light')}catch{}};
async function read(file){
 const r=await fetch(new URL('../content/'+file+'.json',import.meta.url));
 if(!r.ok)throw Error('Не загружен файл '+file);
 return r.json();
}
function setupBackup(){
 $('#export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));
  link.download='baza-russian-progress-3.3.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
 };
 $('#import').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return;
   if(f.size>12000000)throw Error();
   const raw=JSON.parse(await f.text());if(!raw)throw Error();
   const next=readProgress(raw,model,sections);
   if(!confirm('Заменить ответы, черновики и прогресс маршрута и факультативов данными из файла? Прежние работы в справочнике сохранятся.'))return;
   const old=state;state=next;
   if(!save(true)){state=old;return}
   status.textContent='Копия маршрута загружена.';if(location.hash)location.hash='';else render(true);
  }catch{status.textContent='Эта копия не подходит. Существующий прогресс не заменён.'}finally{e.target.value=''}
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
 const [course,old,atlas,work]=await Promise.all([loadCourseIndex(),read('guided-lessons'),read('atlas'),read('capstones')]);
 sections=course.catalog.sections;model=buildAtlas(learningPath(course),old,atlas);path=model.path;book=model.book;
 capstones=validateCapstones(work,sections);
 try{
  loadedRaw=localStorage.getItem(ATLAS_KEY);
  if(loadedRaw===null)legacyRaw=localStorage.getItem(KEY);
  const source=loadedRaw??legacyRaw,raw=source===null?null:JSON.parse(source);
  if(source!==null&&raw===null)throw Error();
  state=readProgress(raw,model,sections);
 }catch{
  blocked=true;damaged=loadedRaw!==null||legacyRaw!==null;state=readProgress(null,model,sections);
  status.textContent='Не удалось прочитать прогресс. Старая запись не будет заменена без вашего согласия.';
 }
 render();window.addEventListener('hashchange',()=>{if(location.hash!==rendered)render(true)});
 setupBackup();offline();
}catch(e){main.innerHTML=`<h1>Не удалось открыть новый маршрут</h1><p>${esc(e.message)}. Проверьте полный комплект файлов.</p><a href="./reference.html">Открыть справочник и прежние работы</a>`}
