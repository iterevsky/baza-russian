import {esc} from './workshop-view.js';
import {work,situations,hasIdea,ownIdea,needsHelp,independent,currentText,substantive,due,scheduleAt,reflected} from './core/application.js';
import {readyWriting} from './core/writing.js';
import {referenceCases} from './core/from-reference.js';
const button=(key,label,kind='quiet')=>'<button type="button" '+key+' class="'+kind+'">'+label+'</button>';
const time=stamp=>new Date(stamp).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const reviewURL=id=>'#recall/'+id;
export function reviewed(state,path){
 const todo=path.map(({id,title},i)=>({id,title,n:i+1,j:due(state.items[id]?.application)})).filter(q=>q.j>0);
 return todo.length?'<section class="featured"><h2>Пора применить ещё раз</h2>'+todo.map(q=>'<a href="'+reviewURL(q.id)+'"><span>№ '+q.n+'</span><b>'+esc(q.title)+'</b><span>→</span></a>').join('')+'</section>':'';
}
export function scheduleHTML(id,x){
 const m=x.application;
 if(!m?.start)return '<p>Решите первую задачу на шаге «Применение». После ошибки вторая откроется сразу, после верного решения без помощи — через три дня. Третья появится через две недели.</p>';
 return [1,2].map(j=>{
  const r=m.runs[j],now=due(m)===j;
  return '<div class="review-row"><span>'+(j===1&&needsHelp(m.runs[0])?'Ещё одна задача после разбора':time(scheduleAt(m,j)))+'</span>'+
   (r.choice===1?'<span>'+(independent(r)?'Верный выбор с первого раза':r.help?'С опорой':'Исправлено')+'</span>':now?'<a class="primary" href="'+reviewURL(id)+'">Решить →</a>':scheduleAt(m,j)<=Date.now()?'Сначала предыдущая задача':'Через '+(j===1?3:14)+' дн.')+'</div>';
 }).join('');
}
export function practiceSummary(state,path){
 const rows=path.map(l=>state.items[l.id]);
 const num=f=>rows.filter(f).length;
 return '<p>Открыли письменный образец · '+num(x=>x?.compared)+'. Записали обоснование · '+num(reflected)+'.</p><p><b>Новые ситуации · '+num(x=>x?.application?.runs[0].choice===1)+' из '+rows.length+'</b><br>Верный первый выбор после записи предположения · '+num(x=>x?.application?.runs.some(independent))+'. В третьей ситуации · '+num(x=>independent(x?.application?.runs[2]))+'.</p><p class="subtle">Считаем проверяемый выбор. Содержание объяснений оцениваете вы.</p>';
}
export function mountPractice(host,id,n,x,save,start=0){
 const a=work(x),one=s=>host.querySelector(s);
 const redraw=(j,focus=false)=>{
  const r=a.runs[j], [task,good,bad,why]=situations[n][j],correct=r.choice===1;
  const next=due(a),label=j===0?'Новая ситуация':j===1&&needsHelp(a.runs[0])?'После разбора':j===1?'По плану через три дня':'По плану через две недели';
  const order=r.flip?[2,1]:[1,2];
  host.innerHTML='<div class="try-head"><p class="label">'+label+' · '+(j+1)+' из 3</p><span>№ '+n+'</span></div><h2 tabindex="-1" class="challenge-q">'+esc(task)+'</h2>'+
   (!r.opened?'<label for="idea52">Сформулируйте решение и назовите решающий признак.</label><textarea rows="2" id="idea52" maxlength="1600">'+esc(r.idea)+'</textarea><p class="subtle">После записи сравните два решения. Проверяется выбор. Своё объяснение вы сверите с разбором.</p><div class="try-buttons">'+button('data-reveal','Сравнить решения','primary')+button('data-help','Сразу к вариантам')+'</div><p role="status" class="message"></p>':
    (r.idea?'<div class="ear-forecast"><b>Ваша первая мысль</b><p>'+esc(r.idea)+'</p></div>':'')+
    '<p class="subtle">'+(r.help?'С опорой на варианты. ':'')+'Выберите решение, которое можно обосновать.</p><div class="try-choices">'+order.map(i=>button('data-pick="'+i+'" aria-pressed="'+(i===r.choice)+'" '+(correct?'disabled':''),esc(i===1?good:bad),'option')).join('')+'</div>'+
    (r.choice?'<div tabindex="-1" role="status" class="response52 feedback '+(correct?'right':'wrong')+'"><b>'+(correct?(r.first===2?'Исправлено':r.help?'Верно с опорой на варианты':'Верный выбор с первого раза'):'Сравните основания')+'</b><p>'+esc(why)+'</p>'+
    (correct?(r.first===2?'<p>Сначала вы выбрали «'+esc(bad)+'».</p>':'')+(r.idea?'<p>Сравните с первой мыслью. Какое слово или условие вы учли?</p>':''):'<p>Поправьте выбор выше. Первая попытка останется в истории.</p>')+'</div>':'') )+
    (correct&&next>0?'<div class="try-buttons">'+button('data-more',next===1?'Ещё одна ситуация сейчас →':'Задача через две недели →','primary')+'</div>':'')+
    (correct&&next<0?'<p class="subtle">'+(a.runs[2].choice===1?'Все три ситуации разобраны.':(j===0?'Следующая задача откроется ':'Третья задача откроется ')+time(scheduleAt(a,j===0?1:2))+'. Ссылка появится на главной.')+'</p>':'')+
    (j>0&&correct?'<details class="notes"><summary>Сравнить с первой задачей</summary><p>'+esc(situations[n][0][0])+'</p><p>'+esc(a.runs[0].idea||'Пропустили запись первой мысли.')+'</p><p>'+esc(situations[n][0][3])+'</p></details>':'')+
    [0,1,2].filter(k=>correct&&k!==j&&a.runs[k].choice===1).map(k=>button('data-history="'+k+'"','Открыть решение '+(k+1))).join(' ');
  if(!r.opened){
   one('textarea').oninput=e=>{r.idea=e.target.value;save()};
   one('[data-reveal]').onclick=()=>{
    if(!ownIdea(r.idea)){one('.message').textContent='Назовите решение и признак хотя бы двумя словами или воспользуйтесь вариантами.';one('textarea').focus();return}
    r.opened=true;save();redraw(j,true)
   };
   one('[data-help]').onclick=()=>{r.opened=true;r.help=true;save();redraw(j,true)};
  }
  host.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
   if(correct)return;
   r.choice=Number(b.dataset.pick);r.first??=r.choice;
   if(j===0&&r.choice===1)a.start??=Date.now();
   save();redraw(j,true)
  });
  host.querySelectorAll('[data-history]').forEach(b=>b.onclick=()=>redraw(+b.dataset.history,true));
  if(one('[data-more]'))one('[data-more]').onclick=()=>redraw(next,true);
  if(focus)(one('.response52')??one('h2')).focus();
 };
 redraw(start);
}

export function mountReflection(host,x,criteria,save){
 const a=work(x);
 host.innerHTML='<h3>Чем ваше решение отличается от образца?</h3><label for="check52">Выберите один критерий</label><select id="check52"><option value="-1">Выберите критерий…</option>'+criteria.map((s,i)=>'<option value="'+i+'" '+(i===a.criterion?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select><p class="selected-criterion"></p>'+
 '<label for="comment52">Какие слова это показывают? Какую правку вы внесли бы или почему оставите всё как есть?</label><textarea id="comment52" rows="2" maxlength="1500">'+esc(a.comment)+'</textarea>'+button('data-sign','Завершить самопроверку','primary')+'<p class="message" role="status"></p>';
 const one=s=>host.querySelector(s),report=s=>one('.message').textContent=s;
 function show(){one('.selected-criterion').textContent=criteria[a.criterion]??'';report(reflected(x)?'Самопроверка записана. Смысл текста вы оцениваете сами.':'Сверьте свой текст по выбранному критерию.')}
 one('select').onchange=e=>{a.criterion=+e.target.value;a.signed=false;save();show()};
 one('textarea').oninput=e=>{a.comment=e.target.value;a.signed=false;save();show()};
 one('[data-sign]').onclick=()=>{
  if(!x.compared||!substantive(x)){report(x.lab?'Запишите своё решение в поле «Второй вариант», затем вернитесь к критерию.':'Вернитесь к своему ответу. Запишите решение и ещё раз откройте образец.');return}
  if(a.criterion<0){report('Выберите критерий из списка.');one('select').focus();return}
  if(!readyWriting(a.comment)||!hasIdea(a.comment)||currentText(x).trim()===a.comment.trim()){report('Отдельно объясните, как применили критерий. Нужна фраза хотя бы из трёх слов.');one('textarea').focus();return}
  a.signed=true;show();if(!save())report('Не удалось сохранить ответ. Скачайте копию прогресса.');
 };
 host.addEventListener('revision-change',show);
 show();return show;
}

export function enrich(host,n){
 const pair=referenceCases[n];if(!pair||!host)return;
 const [d,cases]=pair;
 const wrap=document.createElement('div');wrap.className='ref52';
 wrap.innerHTML='<details class="notes"><summary>Разобрать на схеме · '+esc(d.title)+'</summary>'+
 (d.sentence?'<p class="example-line">'+esc(d.sentence)+'</p>':'')+
 '<p>Сначала предскажите, что изменится. Откройте строку и сверьте объяснение.</p>'+
 d.items.map(([a,b,c],i)=>'<details class="diagram-row"><summary>'+(i+1)+' · '+esc(a)+'</summary><b>'+esc(b)+'</b><p>'+esc(c)+'</p></details>').join('')+
 '<h3>'+esc(d.question)+'</h3><details><summary>Сверить решение</summary><p>'+esc(d.answer)+'</p></details></details>'+
 '<details class="notes"><summary>Практика редактора · '+cases.length+'</summary>'+cases.map(({title,task,model,criteria})=>'<div class="editor52"><h3>'+esc(title)+'</h3><p>'+esc(task)+'</p><details><summary>Образец и критерии</summary><p>'+esc(model)+'</p><ul>'+criteria.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details></div>').join('')+'</details>';
 host.append(wrap);
}

import {contrasts} from './core/contrasts.js';
// Переключение сохраняет вопрос на экране, разбор открывается после прогноза.
export function changeOne(host,n){
 const pair=contrasts[n];if(!pair||!host)return;
 const el=document.createElement('section');el.className='compare52';
 el.innerHTML='<p class="label">Измените условие</p><h3>'+esc(pair[0])+'</h3>'+
  '<div class="try-buttons">'+button('data-version="0"','Исходная фраза')+button('data-version="1"','Изменённая')+'</div>'+
  '<div aria-live="polite" class="phrase"></div><details><summary>Проверить догадку</summary><p class="note"></p></details><details class="invariant" hidden><summary>Что осталось прежним?</summary><p>'+esc(pair[5])+'</p></details>';
 host.prepend(el);
 const seen=new Set(),buttons=el.querySelectorAll('[data-version]');
 function show(i){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const [before,focus,after]=pair[1+2*i].split('|');
  el.querySelector('.phrase').innerHTML=esc(before)+'<b>'+esc(focus)+'</b>'+esc(after);
  el.querySelector('.note').textContent=pair[2+2*i];
  el.querySelector('details').open=false;
  seen.add(i);el.querySelector('.invariant').hidden=seen.size<2;
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i));show(0);
}
