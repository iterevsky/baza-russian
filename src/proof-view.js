import {esc} from './workshop-view.js';
import {formRule,previousMark,pairs,markPair,solved,direct,opens,available,freshProof,sentence,needSecond,finalCheck,revised} from './core/proof.js';
import {readyWriting} from './core/writing.js';
const stamp=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const act=(id,title,style='quiet')=>'<button type="button" data-do="'+id+'" class="'+style+'">'+title+'</button>';
const link=(url,title)=>'<a href="'+url+'">'+esc(title)+' →</a>';
const proofLink=(l,second=false)=>'#'+(second?'later':'proof')+'/'+l.id;
const text=(id,label,value,locked=false,max=1400)=>'<label for="'+id+'">'+esc(label)+'</label><textarea id="'+id+'" rows="'+(max>1400?5:2)+'" maxlength="'+max+'" '+(locked?'readonly':'')+'>'+esc(value)+'</textarea>';
const summarize=(q,d)=>!d?.time?'В работе':previousMark(q,d)?'Прежняя проверка записи':direct(q,d)?'Оба поля верны сразу':d.model?'По образцу':d.hint?'С подсказкой':'После исправления';
const describe=(q,values)=>values.map((v,i)=>'<p><span class="trace53">'+esc(q[i+1][0])+'</span>'+esc(v)+'</p>').join('');
const original=(q,d)=>'<div class="origin53"><b>Первая попытка</b>'+describe(q,d.first)+'<p>'+esc(d.why)+'</p></div>';
const review=(q,d)=>'<div class="answer53"><b>Итог и основание</b>'+describe(q,d.draft)+'<p>'+esc(d.note)+'</p></div>';
// Догадка и обоснование сохраняются раздельно. Показываем причину
// только для известной ошибки, остальные ответы сверяем по опоре вопроса.
function nudge(key,j,i,value,tip){
 if(j)return tip;
 const v=value.trim().toLowerCase().replace(/[.«»]/gu,'');
 if(key===42){
  if(i===0&&v==='управление')return 'При управлении главное слово требует определённого падежа. Посмотрите, что здесь происходит с прилагательным при смене числа существительного.';
  if(i===0&&v==='примыкание')return 'При примыкании зависимое слово не меняет форму. Сравните форму прилагательного для одного предмета и для нескольких.';
  if(i===1&&v==='красное')return 'Вы оставили признак одного предмета. Как изменится окончание прилагательного во множественном числе?';
 }
 if(key===1&&i===0&&v==='вторник')return 'Во вторник договорились о переносе. Для зала важен день самой репетиции. С каким словом связан предлог «на»?';
 return tip;
}
export function mountProof(host,state,key,j,save,lesson=null,finish=()=>{}){
 const isFinal=!lesson,q=pairs[key][j],book=state.proofs;
 const rows=book[key]??(book[key]=[]);
 if(j&&!isFinal&&Date.now()<opens(rows)){host.textContent='Сначала закончите первую задачу. Новый пример откроется через 14 суток после неё.';return}
 if(!j&&!isFinal&&available(rows)&&!rows[1]?.first&&!rows[1]?.hint){
  host.classList.add('proof53');
  host.innerHTML='<p class="label">Время повторения</p><h2>Сначала проверьте себя</h2><p>Для вас готова новая задача. Если сначала открыть прошлое решение, в повторной работе учтём эту опору.</p><div class="try-buttons"><a class="primary" href="'+proofLink(lesson,true)+'">Решить без конспекта</a>'+act('old','Открыть прежний ответ')+'</div>';
  host.querySelector('button').onclick=()=>{
   rows[1]??=freshProof();rows[1].hint=true;save();mountProof(host,state,key,j,save,lesson,finish);
  };
  return;
 }
 const d=rows[j]??(rows[j]=freshProof());
 const one=s=>host.querySelector(s);
 host.classList.add('proof53');
 const message=(s,id)=>{one('.message').textContent=s;one('#'+id)?.focus()};
 const change=(name,fn)=>{const el=one('#'+name);if(el&&!el.readOnly)el.oninput=()=>{one('.message').textContent='';fn(el.value);save()}};
 const bind=(a,fn)=>{const b=one('[data-do="'+a+'"]');if(b)b.onclick=fn};
 const run=(focus=true)=>{save();draw(focus);finish()};
 function draw(focus=false){
  const ok=solved(q,d),closed=!!d.time,first=d.first,guess=!!d.guess;
  const marks=d.checked&&markPair(q,d.draft);
  const initial=first&&markPair(q,first);
  const field=i=>{
   const [ask,,tip]=q[i+1],name='result53-'+i,lock=ok||!i&&guess&&!first;
   const rule=formRule(q,i);
   const showKeys=rule==='range'||rule==='hyphen'&&q[i+1][1].split('|').every(a=>a.includes('-'))||
     rule==='dash'&&q[i+1][1].split('|')[0].includes('—');
   const keyboard=!lock&&showKeys?'<div class="try-buttons" role="group" aria-label="Вставить знак в поле выше">'+
     ['-','–','—'].map((sign,k)=>'<button type="button" class="quiet" data-insert="'+i+'" aria-label="Вставить '+['дефис','короткое тире','длинное тире'][k]+'">'+sign+'</button>').join('')+'</div>':'';
   const hint=key===12&&!j&&i===1&&/^ло́?дки$/iu.test(d.draft[i].trim())?'В «лодки» после [т] по-прежнему идёт глухой [к’]. Оставьте множественное число, но измените падеж. Подставьте «пять».':marks?nudge(key,j,i,d.draft[i],tip):tip;
   const reason=esc(hint+(rule==='case'?' Проверьте заглавные и строчные буквы.':keyboard?' Сверьте вид знака. Кнопки ниже вставят его на месте курсора.':rule?' Проверьте также начертание знака.':''));
   const note=marks?.[i]?'<b>'+(initial&&!initial[i]?'Исправлено.':'Верно.')+'</b>':marks||d.hint?'<strong>Базье подсказывает.</strong> '+reason:'';
   return '<div class="reply56"><label for="'+name+'"><span class="index56">'+(i+1)+'.</span> '+esc(ask)+'</label>'+
    '<input id="'+name+'" type="text" maxlength="320" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="'+esc(d.draft[i])+'" aria-describedby="fb53-'+i+'" '+(lock?'readonly ':'')+(marks?'aria-invalid="'+(!marks[i])+'"':'')+'>'+
    '<p class="small53" id="fb53-'+i+'">'+note+'</p>'+keyboard+'</div>';
  };
  const phase=closed?'Итог':ok?'3 из 3 · Объяснение':first?'2 из 3 · Исправление':guess?'2 из 3 · Проверка':'1 из 3 · Первый ответ';
  const after=closed&&!isFinal?'<p class="small53">'+(j?'Между первой работой и новой попыткой прошло полных суток — '+Math.floor((d.submitted-rows[0].time)/86400000)+'.':rows[1]?.time?link(proofLink(lesson,true),'Открыть повторную работу'):available(rows)?link(proofLink(lesson,true),'Проверить себя на новом примере'):'Новая задача откроется '+stamp(opens(rows))+'. Ссылка появится в журнале.')+'</p>':'';
  const call=initial&&!initial.every(Boolean)?'Что пришлось изменить? Объясните причину ошибки и способ её проверить.':'Что подтверждает ваш ответ? Сформулируйте, когда пришлось бы решить иначе.';
  const result=marks&&!ok?'<div class="feedback wrong" role="status"><b>'+(marks[0]?'В первом поле верно. Исправьте второе.':marks[1]?'Во втором поле верно. Исправьте первое.':'Исправьте оба ответа.')+'</b></div>':'';
  const history=first?'<details class="past56"><summary>Первая попытка и объяснение</summary>'+original(q,d)+'</details>':'';
  const model=previousMark(q,d)?'<p>Сохранён результат прежней версии. При сверке она не различала регистр букв или начертание знака. Проверьте свою запись по разбору.</p><p>'+esc(q[3])+'</p>':ok||d.model?'<div class="model53" tabindex="-1"><b>'+(ok?'Оба коротких ответа верны':'Разбор для самопроверки')+'</b><p>'+esc(q[3])+'</p>'+(d.model?'<p>Ключи по порядку — '+esc(q.slice(1,3).map(f=>f[1].split('|')[0]).join(' · '))+'.</p>':'')+'</div>':'';
  host.innerHTML='<p class="label">'+(isFinal?(j?'Новая ситуация после разбора':'Проверка итоговой работы'):j?'Спустя две недели · № '+key:'Задание к уроку '+key)+' · '+phase+'</p>'+
  '<h2 tabindex="-1">'+(closed?summarize(q,d):j?'Проверьте способ на другом примере':ok?'Объясните решение':first?'Разберите ошибку':'Ответьте и обоснуйте')+'</h2>'+
  '<p class="case53">'+esc(q[0])+'</p>'+
  (closed?original(q,d)+review(q,d)+'<details><summary>Сверить с разбором</summary>'+model+'</details>'+after:
  (guess&&!first?'<p class="small53">Первый ответ записан. Заполните второе поле и объясните решение. После проверки ошибку можно исправить.</p>':'')+
  history+result+field(0)+(guess?field(1):'')+
  (guess&&!first?text('idea53','Почему вы так решили? Назовите признак и свяжите его с ответом.',d.why):'')+model+
  (ok?text('note53',call,d.note):'')+
  '<div class="try-buttons">'+act('submit',ok?'Завершить рассуждение':!guess?'Записать первый ответ':first?'Проверить исправление':'Проверить оба ответа','primary')+
  (!d.hint&&!first?act('hint','Подсказка Базье'):'')+(first&&!ok&&!d.model?act('show','Открыть разбор с ответами'):'')+'</div>'+
  '<p class="message" role="status"></p>')+
  (closed&&j&&!isFinal?'<details><summary>Сравнить с первым рассуждением</summary><p>'+esc(pairs[key][0][0])+'</p>'+original(pairs[key][0],rows[0])+review(pairs[key][0],rows[0])+'</details>':'')+
  '<p class="small53">'+(d.hint||d.model?'Обращение за помощью отмечено. ':'')+'Учебник сверяет два коротких ответа. Смысл объяснения вы оцениваете сами.</p>';
  if(focus){
   const dest=focus==='model'?one('.model53'):focus==='hint'?one(guess?'#result53-1':'#result53-0'):
    one('[aria-invalid="true"]')||one('#note53')||(!first&&guess?one('#result53-1'):one('h2'));
   dest?.focus({preventScroll:true});
   dest?.scrollIntoView({block:'center'});
  }
  if(closed)return;
  for(let i=0;i<2;i++)change('result53-'+i,v=>{
   d.draft[i]=v;d.checked=false;
   const input=one('#result53-'+i);
   if(input.hasAttribute('aria-invalid')){
    input.removeAttribute('aria-invalid');
    one('#fb53-'+i).textContent=d.hint?'Базье подсказывает. '+q[i+1][2]:'';
   }
   one('.feedback')?.remove();
  });
  change('idea53',v=>d.why=v);change('note53',v=>d.note=v);
  for(const button of host.querySelectorAll('[data-insert]'))button.onclick=()=>{
   const el=one('#result53-'+button.dataset.insert);
   el.focus();
   if(el.value.length-(el.selectionEnd-el.selectionStart)<el.maxLength){
    el.setRangeText(button.textContent,el.selectionStart,el.selectionEnd,'end');
    el.dispatchEvent(new Event('input',{bubbles:true}));
   }
  };
  bind('hint',()=>{d.hint=true;run('hint')});
  bind('show',()=>{d.model=true;run('model')});
  bind('submit',()=>{
   if(!d.draft[0].trim())return message('Запишите первый ответ.','result53-0');
   if(!guess){d.guess=d.draft[0];return run()}
   if(!d.draft[1].trim())return message('Запишите вторую часть.','result53-1');
   if(!sentence(d.why))return message('Свяжите условие с ответом. Начните с «Я заметил…» или «Я проверил…».','idea53');
   if(ok){
    if(!sentence(d.note)||d.note.trim()===d.why.trim())return message('Добавьте новое наблюдение или объясните исправление.','note53');
    d.time=Math.max(d.submitted,Date.now());
   }else{
    d.first??=[...d.draft];d.submitted??=Math.max(Date.now(),!j?0:isFinal?rows[0].time:opens(rows));d.checked=true;
   }
   run();
  });
 }
 draw();
}
export function proofSummary(state,path,home=false,inJournal=false){
 const list=path.map((l,i)=>[l,i+1,state.proofs[i+1]]);
 const due=list.filter(([,,d])=>available(d)),done=list.filter(([,,d])=>d?.[0]?.time);
 const instant=j=>done.filter(([,k,d])=>direct(pairs[k][j],d[j])).length;
 return '<section class="proof53 summary53"><p class="label">Журнал рассуждений</p><h2>Что удалось доказать?</h2>'+
 '<div class="stats53"><div><b>'+done.length+' / '+path.length+'</b>завершено</div><div><b>'+instant(0)+'</b>оба поля сразу без подсказки</div><div><b>'+instant(1)+'</b>так же через 14 дней</div></div>'+
 (due.length?'<p class="today">'+link(proofLink(due[0][0],true),'Пора вернуться · задач '+due.length)+'</p>':'')+
 (home?'<p>Назовите ответ, укажите признак и объясните связь. После проверки запишите, что изменили бы и почему. Через 14 суток вас ждёт другой пример.</p>':'')+
 '<div class="try-buttons">'+(home?'<a class="primary" href="'+proofLink(path[11])+'">Попробовать на № 12 →</a>':'')+(inJournal?'':link('#journal','Открыть журнал'))+'</div></section>';
}
export function journal(state,path,sections,titles){
 const entries=path.map((l,i)=>[l,i+1,state.proofs[i+1]]);
 const rows=arr=>arr.map(([l,k,d])=>'<div class="entry53"><b>'+link(proofLink(l),'№ '+k+' · '+l.title)+'</b><span>'+(d?.[0]?.time?summarize(pairs[k][0],d[0]):d?.[0]?.guess?'Продолжить':'Начать')+'</span>'+
 (d?.[0]?.time?'<span>'+(d[1]?.time?link(proofLink(l,true),'Повтор · '+summarize(pairs[k][1],d[1])):available(d)?link(proofLink(l,true),'Решить без конспекта'):stamp(opens(d)))+'</span>':'')+'</div>').join('');
 const due=entries.filter(([,,d])=>available(d)),pending=entries.filter(([,,d])=>d?.[0]?.draft[0]&&!d[0].time);
 return (due.length?'<h2>Пора повторить</h2>'+rows(due):'')+(pending.length?'<h2>Незаконченные работы</h2>'+rows(pending):'')+
 sections.map((s,i)=>{const ls=entries.filter(([l])=>l.sectionId===s.id);
 return '<details class="chapter"><summary><span>'+(i+1)+'</span><b>'+esc(titles[s.id])+'</b><small>'+ls.filter(([,,d])=>d?.[0]?.time).length+' / '+ls.length+'</small></summary>'+rows(ls)+'<p>'+link('#capstone/'+s.id,revised(state.edits[s.id])?'Итоговая редакция записана':'Итоговая работа')+'</p></details>'}).join('');
}
export function mountFinal(host,state,k,save){
 const w=state.edits[k],rows=state.proofs[k];
 const j=needSecond(k,rows)?1:0;
 if(!finalCheck(k,rows)){
  host.innerHTML=(j?'<details class="notes"><summary>Первая ситуация после разбора</summary>'+original(pairs[k][0],rows[0])+review(pairs[k][0],rows[0])+'</details>':'')+'<section></section>';
  mountProof(host.querySelector('section'),state,k,j,save,null,()=>{if(rows?.[j]?.time||state.proofs[k]?.[j]?.time)mountFinal(host,state,k,save)});
  return;
 }
 host.innerHTML='<section class="proof53"><p class="label">Итоговая редакция</p><h2>Что изменилось в вашем тексте?</h2>'+
 state.proofs[k].map((d,i)=>'<details><summary>'+summarize(pairs[k][i],d)+'</summary><p>'+esc(pairs[k][i][0])+'</p>'+original(pairs[k][i],d)+review(pairs[k][i],d)+'</details>').join('')+
 '<blockquote>'+esc(w.first)+'</blockquote>'+text('edited53','Вторая редакция. Если правка не нужна, сохраните текст и обоснуйте решение.',w.text,false,12000)+
 text('reason53','Какие слова вы изменили или оставили? Назовите критерий и объясните, что поймёт читатель.',w.note)+
 act('finish','Сохранить две редакции','primary')+'<p role="status">'+(revised(w)?'Редакции и объяснение записаны.':'')+'</p></section>';
 const el=s=>host.querySelector(s);
 for(const [id,key] of [['#edited53','text'],['#reason53','note']])el(id).oninput=e=>{w[key]=e.target.value;w.signed=false;el('[role=status]').textContent='Редакция изменена. Сверьте её ещё раз.';save()};
 el('button').onclick=()=>{
  const m=el('[role=status]');
  if(!readyWriting(w.text)||!sentence(w.note)||w.note.trim()===w.text.trim()){m.textContent='Заполните редакцию и отдельно объясните свой выбор.';return}
  w.signed=true;m.textContent=save()?'Обе редакции и ваше объяснение сохранены. Проверены короткие ответы. Качество текста оцените по критериям.':'Скачайте копию прогресса перед выходом.';
 };
}
