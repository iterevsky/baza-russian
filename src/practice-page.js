import {esc} from './workshop-view.js';
import {ico, titleBar} from './course-view.js';
import {aim} from './first-reading.js';
import {normal,searchAtlas} from './core/atlas.js';

// Переход к упражнениям держит главную закладку на месте. Введённые ответы
// сохраняются в том же журнале, что при обычном чтении.
export function practicePage(main,plan,sections,model,title,aliases){
 const link=l=>'#practice/'+encodeURIComponent(l.id);
 const row=l=>'<a class="row54" href="'+link(l)+'"><span class="unit54">'+l.n+'</span><span class="row-name54">'+esc(title(l.id))+'</span>'+
  (l.done?'<small>Пройден</small>':l.started?'<small>В работе</small>':'')+ico('next',16)+'</a>';
 const c=plan.current;
 const pending=plan.list.filter(l=>l.started&&!l.done&&l.id!==c.id);
 main.innerHTML=titleBar('Практика','Откройте задание сразу. Закладка курса останется на месте.')+
  '<a class="continue54" id="practice-now" href="'+link(c)+'">'+ico('pen')+'<div><small>'+(c.started?'Продолжить':'К заданию')+' · Урок '+c.n+'</small><b>'+esc(title(c.id))+'</b></div>'+ico('arrow')+'</a>'+
  '<div class="finder"><label for="choose-task">Номер или название темы</label><input type="search" id="choose-task" placeholder="Например, 42 или согласование" maxlength="120" autocomplete="off"><p id="task-count" role="status" class="subtle"></p></div>'+
  '<div id="task-list"></div>';
 const input=main.querySelector('#choose-task'),list=main.querySelector('#task-list');
 const groups=sections.map((s,i)=>{
  const lessons=plan.list.filter(l=>l.sectionId===s.id);
  return '<details class="toc55 card54"><summary>'+String(i+1).padStart(2,'0')+' · '+esc(model.sectionTitles[s.id])+' <small>№ '+lessons[0].n+'–'+lessons.at(-1).n+'</small></summary>'+lessons.map(row).join('')+'</details>';
 }).join('');
 const original=(pending.length?'<h2>Незавершённые задания</h2><div class="card54">'+pending.map(row).join('')+'</div>':'')+'<h2>Все разделы</h2>'+groups;
 const match=practiceFinder(plan,model,aliases);
 function filter(){
  const raw=input.value.trim(),hits=raw?match(raw):[];
  main.querySelector('#task-count').textContent=!raw?'':hits.length?'Найдено уроков — '+hits.length:'Совпадений нет. Уточните слово или введите номер от 1 до 170.';
  list.innerHTML=!raw?original:hits.length?'<div class="card54">'+hits.map(row).join('')+'</div>':'<button type="button" class="quiet">Показать все разделы</button>';
 }
 input.oninput=filter;
 list.onclick=e=>{if(e.target.matches('button')){input.value='';filter();input.focus()}};
 filter();
}

export function practiceFinder(plan,model,aliases){
 const records=model.records.filter(r=>model.core.has(r.id)).map(r=>({
  ...r,keywords:r.keywords+' '+normal(aim(model.lessons.get(r.id).number))
 }));
 return query=>{
  const key=query.trim().toLowerCase().normalize('NFC').replace(/\s+/gu,' ');
  const number=/^№?\s*(\d{1,3})$/u.exec(key);
  if(number)return plan.list.filter(l=>l.n===Number(number[1]));
  const picks=aliases&&Object.hasOwn(aliases,key)?aliases[key]:[];
  const ids=new Set([...picks,...searchAtlas(records,key).map(r=>r.id)]);
  return [...ids].filter(id=>model.core.has(id)).map(id=>plan.list[model.lessons.get(id).number-1]);
 };
}
