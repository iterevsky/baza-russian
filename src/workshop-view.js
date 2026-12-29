import {workshops,checkField,intervals,dueAt,nextReview,commaSlots,roleId,memoId,checkChange,memoHint,finalReady,workshopReady,sameRevision,readyWriting,readyReason,hourIssue,readerCases} from './core/writing.js';

export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
export function schedule(id,lab){
 if(lab.started===null)return '';
 const i=nextReview(lab);
 const due=i>=0?'<a class="primary" href="#repeat/'+id+'">Попробовать на новом примере →</a>':'';
 return '<div class="review-plan"><h3>Повторение без подсказок</h3>'+
  intervals.map((days,j)=>{
   const r=lab.reviews[j],task=workshops[id].repeats[j];
   const stamp='<b>'+date(dueAt(lab,j))+'</b> · ';
   if(!r.compared)return '<p>'+stamp+(r.draft?'Есть черновик':'Повторение через '+days+' дн.')+'</p>';
   return '<details class="notes"><summary>'+stamp+'Посмотреть работу</summary><p>'+esc(task.prompt)+'</p><b>Ваш текст</b><p class="review-text">'+esc(r.draft)+'</p><b>Один из вариантов</b><p>'+esc(task.sample)+'</p></details>';
  }).join('')+due+'</div>';
}

function commaButtons(i){
 const words=workshops[roleId].inputs[i][1].replaceAll(',','').slice(0,-1).split(' ');
 return '<div class="switches" role="group" id="slots-'+i+'" aria-label="Запятые в строке '+(i+1)+'">'+
  words.slice(0,-1).map((s,j)=>'<button type="button" class="option" data-slot="'+j+'" aria-label="Запятая после слова «'+esc(s)+'»" aria-pressed="false">'+esc(s)+'</button>').join('')+
  '<span>'+esc(words.at(-1))+'.</span></div>';
}

function bindCommas(i,input){
 const buttons=[...$('#slots-'+i).querySelectorAll('[data-slot]')];
 function sync(){
  const {slots,words}=commaSlots(i,input.value);
  buttons.forEach((b,j)=>{
   b.disabled=!slots;
   b.setAttribute('aria-pressed',String(!!slots?.[j]));
   if(slots)b.textContent=words[j]+(slots[j]?',':'');
   else b.textContent=b.textContent.replace(/,$/u,'');
  });
 }
 buttons.forEach((b,j)=>b.onclick=()=>{
  const {slots}=commaSlots(i,input.value);
  if(!slots)return;
  slots[j]=!slots[j];
  const words=input.value.match(/[^,.\s]+/gu);
  input.value=words.map((s,k)=>s+(slots[k]?',':'')).join(' ')+(input.value.trim().endsWith('.')?'.':'');
  input.dispatchEvent(new Event('input',{bubbles:true}));
 });
 input.addEventListener('input',sync);
 sync();
}

function changeHTML(){
 return '<form class="contrast" id="change" hidden><h3 id="change-title">Как изменилась доля опозданий с апреля по май?</h3>'+
  '<p>Сравните 10 % в апреле и 20 % в мае.</p><div class="switches" role="group" aria-labelledby="change-title">'+
  '<button type="button" data-direction="down">Снизилась</button><button type="button" data-direction="same">Не изменилась</button>'+
  '<button type="button" data-direction="up">Выросла</button></div>'+
  '<label for="points">На сколько процентных пунктов?</label><p><input type="text" id="points" inputmode="decimal" maxlength="48" autocomplete="off"></p>'+
  '<button type="submit" class="primary">Сверить изменение доли</button><div id="change-result" role="status"></div></form>';
}

function bindChange(lab,save){
 const form=$('#change'),directions=[...form.querySelectorAll('[data-direction]')],points=$('#points'),result=$('#change-result');
 const change=lab.change??{direction:'',points:'',checked:false};
 points.value=change.points;
 function render(){
  directions.forEach(b=>b.setAttribute('aria-pressed',String(change.direction===b.dataset.direction)));
  const answer=change.checked?checkChange(change):null;
  result.className=answer?'feedback '+(answer.ok?'right':'wrong'):'';
  result.textContent=answer?.message??'';
 }
 function record(checked){
  change.checked=checked;
  lab.change=change;
  render();
  if(!save())result.textContent+=' Не удалось записать ответ. Скачайте прогресс.';
 }
 directions.forEach(b=>b.onclick=()=>{change.direction=b.dataset.direction;record(false)});
 points.oninput=()=>{change.points=points.value;record(false)};
 form.onsubmit=e=>{
  e.preventDefault();
  if(!change.direction){result.textContent='Выберите направление изменения доли.';directions[0].focus();return}
  if(!change.points.trim()){result.textContent='Введите разницу в процентных пунктах.';points.focus();return}
  record(true);
 };
 return valid=>{
  form.hidden=!valid;
  if(!valid)change.checked=false;
  render();
 };
}

function bindMemo(input){
 const tools=document.createElement('div');
 tools.innerHTML='<p class="subtle">Выделите слова об изменении доли или оставьте текст целиком. Подсказка распознаёт несколько типичных ошибок. Смысл записки проверьте сами.</p>'+
  '<button type="button" class="quiet">Сопоставить с долями</button><div role="status"></div>';
 input.insertAdjacentElement('afterend',tools);
 const result=tools.lastElementChild;
 function show(selected){
  const text=selected||input.value;
  const hint=selected?memoHint(input.value,true,input.selectionStart,input.selectionEnd):memoHint(text);
  result.className='feedback';
  result.replaceChildren();
  if(!text.trim()){result.textContent='Сначала напишите вывод об опозданиях.';return}
  const phrase=hint?.phrase||selected;
  if(phrase){
   const quote=document.createElement('b');
   quote.textContent='«'+phrase+'»';
   result.append(quote);
  }
  const note=document.createElement('p');
  note.textContent=hint?.message??'Сверьте свою фразу. Опозданий стало меньше (9 → 6), а их доля выросла (10 % → 20 %). Указаны ли в записке оба изменения? Если вы меняли число доставок, отделите предположение от факта. При 60 доставках доля осталась бы прежней, при 120 снизилась бы до 5 %.';
  result.append(note);
 }
 tools.querySelector('button').onclick=()=>show(input.value.slice(input.selectionStart,input.selectionEnd).trim());
 function warn(){
  if(memoHint(input.value))show('');
  else{result.className='';result.replaceChildren()}
 }
 input.addEventListener('input',warn);
 warn();
}

// На обеих полосах одна и та же шкала. Одно деление соответствует 5 из 100.
export function shareScale(i){
 const total=[30,60,120][i];
 function strip(label,late,all){
  const segments=20*late/all;
  const caption=label+' · '+late+' из '+all;
  return '<p><b>'+caption+'</b></p><svg width="100%" viewBox="0 0 400 20" role="img" aria-label="'+
    caption+'. Закрашено делений из двадцати — '+segments+'">'+
   Array.from({length:20},(_,j)=>'<rect x="'+(j*20+1)+'" y="1" width="17" height="17" rx="2" stroke="currentColor" fill="'+
    (j<segments?'currentColor':'none')+'"/>').join('')+'</svg>';
 }
 return '<p>Представьте, что в обоих месяцах было по сто доставок при тех же долях опозданий. Каждое закрашенное деление означает пять опозданий на сто доставок.</p>'+
  strip('Апрель',9,90)+strip(i?'Май, предположение':'Май, факт',6,total)+
  '<p class="subtle">Переключите число доставок в мае. Почему при тех же шести опозданиях закрашенная часть меняется?</p>';
}

export function workshopHTML(id,lab,writing){
 const ws=workshops[id],show=lab.opened;
 return '<div class="workshop">'+
  '<div class="prediction"><p class="label">1 · Ваше предположение</p><label for="prediction">'+esc(ws.question)+'</label>'+
  '<textarea id="prediction" maxlength="1500" rows="2" '+(show?'readonly':'')+'>'+esc(lab.guess)+'</textarea>'+
  '<div id="prediction-controls" '+(show?'hidden':'')+'><button class="primary" id="predict" type="button">Сравнить с разбором</button>'+
  '<button class="quiet" id="pass-prediction" type="button">Пропустить ответ</button></div>'+
  '<p class="subtle" role="status" id="prediction-status"></p></div>'+
  '<div id="work-parts" '+(show?'':'hidden')+'>'+
  '<section class="contrast"><h2 id="model-title" tabindex="-1">'+esc(ws.model)+'</h2>'+
  '<div class="switches" role="group" aria-labelledby="model-title">'+ws.options.map((s,i)=>'<button data-case="'+i+'" type="button" aria-pressed="'+(i===0)+'">'+esc(s)+'</button>').join('')+'</div>'+
  '<div id="case-result" aria-live="polite"></div><p class="takeaway">'+esc(ws.rule)+'</p></section>'+
  '<form id="mini"><p class="label">2 · Без вариантов ответа</p><h2>Проверьте себя</h2><p>'+esc(ws.help)+'</p>'+
  (id===roleId?'<p class="subtle">Нажмите на слово, чтобы поставить или убрать запятую после него. Можно править знаки прямо в тексте.</p>':'')+
  ws.inputs.map(([label],i)=>'<label for="input-'+i+'">'+esc(label)+'</label>'+
    (id===roleId?commaButtons(i)+'<textarea rows="2" maxlength="180" spellcheck="false" id="input-'+i+'">'+esc(lab.fields[i])+'</textarea>':
     '<input type="text" autocomplete="off" spellcheck="false" id="input-'+i+'" value="'+esc(lab.fields[i])+'" maxlength="180"'+(ws.cases.length===3?' inputmode="decimal"':'')+'>')+
    '<div class="field-note" id="msg-'+i+'"></div>').join('')+
  '<button class="primary" type="submit">Проверить обе строки</button><div id="mini-status" role="status" tabindex="-1"></div></form>'+
  (id===memoId?changeHTML():'')+
  '<div class="own-work"><p class="label">3 · Самостоятельное письмо</p>'+writing+
  '<div id="edit-text" '+(lab.started!==null||lab.revision?'':'hidden')+'><h3>Ваша редакция</h3>'+
  '<p class="subtle">Попробуйте уточнить текст. Первый вариант останется выше.</p>'+
  '<label for="revision">Второй вариант</label><textarea id="revision" rows="4" maxlength="12000">'+esc(lab.revision)+'</textarea>'+
  '<p class="subtle" role="status" id="revision-status"></p><div id="together"></div></div>'+
  '<div id="workshop-progress"><p role="status"></p><button type="button" class="quiet">Вернуться к мини-заданию</button></div>'+
  '<div id="schedule">'+schedule(id,lab)+'</div></div></div></div>';
}

export function bindWorkshop(id,x,persist,passed){
 const lab=x.lab,ws=workshops[id],guess=$('#prediction'),msg=$('#prediction-status');
 function progress(){
  const ready=workshopReady(id,lab),back=$('#workshop-progress button');
  const wrong=lab.checked?lab.fields.findIndex((s,i)=>!checkField(id,i,s).ok):-1;
  const change=id===memoId&&lab.checked&&wrong<0;
  const mini=ready?'Мини-задание выполнено.':change?'Осталось проверить изменение доли.':
   wrong>=0?'Вернитесь к строке '+(wrong+1)+' и исправьте ответ.':'Обе строки ещё нужно проверить.';
  $('#workshop-progress p').textContent=mini+(x.compared?' Вы открывали образец для самосверки.':' Текст ещё не сверен с образцом.');
  back.hidden=ready;
  back.onclick=()=>{
   const target=change?$(lab.change?.direction==='up'?'#points':'[data-direction]'):$('#input-'+Math.max(0,wrong));
   target.focus();target.scrollIntoView({block:'center'});
  };
 }
 const save=()=>{progress();return persist()};
 const saved=()=>save()?'Сохранено в этом браузере.':'Текст не записан. Скачайте прогресс перед выходом.';
 function reflect(){
  if(lab.opened){
   guess.hidden=!lab.guess.trim();
   msg.textContent=guess.hidden?'Вы перешли к разбору без ответа.':'Сопоставьте свою мысль с примерами ниже.';
  }
 }
 guess.oninput=()=>{lab.guess=guess.value;msg.textContent=saved()};
 function open(skip){
  if(!skip&&!lab.guess.trim()){msg.textContent='Напишите вашу мысль или сразу перейдите к разбору.';guess.focus();return}
  lab.opened=true;
  if(!passed())x.helped=true;
  const success=save();
  guess.readOnly=true;$('#prediction-controls').hidden=true;$('#work-parts').hidden=false;
  reflect();if(!success)msg.textContent='Не удалось записать. Скачайте копию.';$('#model-title').focus();
 }
 $('#predict').onclick=()=>open(false);
 $('#pass-prediction').onclick=()=>open(true);
 reflect();
 const toggles=[...document.querySelectorAll('[data-case]')];
 function renderCase(i){
  toggles.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const [text,note]=ws.cases[i];
  $('#case-result').innerHTML='<p class="phrase">'+esc(text)+'</p>'+(id===memoId?shareScale(i):'')+'<p>'+esc(note)+'</p>';
 }
 toggles.forEach((b,i)=>b.onclick=()=>renderCase(i));
 renderCase(0);

 const fields=ws.inputs.map((_,i)=>$('#input-'+i));
 const status=$('#mini-status');
 if(id===roleId)fields.forEach((input,i)=>bindCommas(i,input));
 const showChange=id===memoId?bindChange(lab,save):null;
 function feedback(){
  let count=0;
  fields.forEach((input,i)=>{
   const {ok,message}=checkField(id,i,input.value);
   const result=$('#msg-'+i);
   const retry=lab.first[i]!==null&&!checkField(id,i,lab.first[i]).ok;
   result.className='field-note feedback '+(ok?'right':'wrong');
   result.innerHTML='<b>'+(ok?retry?'Исправлено.':'Верно.':'Проверьте ещё раз.')+'</b> '+esc(message)+
    (ok&&retry?'<p>Первая попытка — «'+esc(lab.first[i])+'»</p>':'');
   input.setAttribute('aria-describedby',result.id);
   input.setAttribute('aria-invalid',String(!ok));
   if(ok)count++;
  });
  showChange?.(count===2);
  status.textContent=count===2?(showChange?'Обе доли верны. Теперь сравните их.':'Обе строки верны. Теперь примените это в своём тексте.'):'Верно строк — '+count+' из 2. Можно исправить и проверить снова.';
 }
 fields.forEach((input,i)=>input.oninput=()=>{
  lab.fields[i]=input.value;lab.checked=false;showChange?.(false);
  for(const [j,f] of fields.entries()){
   const note=$('#msg-'+j);note.className='field-note';note.replaceChildren();f.removeAttribute('aria-invalid');
  }
  status.textContent=save()?'':'Не удалось записать. Скачайте копию.';
 });
 $('#mini').onsubmit=e=>{
  e.preventDefault();
  const empty=fields.find(f=>!f.value.trim());
  if(empty){status.textContent='Заполните обе строки.';empty.focus();return}
  lab.checked=true;
  fields.forEach((el,i)=>lab.first[i]??=el.value);
  feedback();if(!save())status.textContent+=' Запись не удалась. Скачайте прогресс.';
  status.focus();
 };
 if(lab.checked)feedback();
 const revision=$('#revision');
 if(id===memoId){bindMemo($('#draft'));bindMemo(revision)}
 function pair(){
  const group=$('#together');
  if(!lab.revision.trim()){group.replaceChildren();return}
  // Не создаём заново раскрытый блок при каждом вводе буквы.
  if(!group.children.length)group.innerHTML='<details class="notes"><summary>Сравнить мои версии</summary><div class="versions"><div><b>Первый вариант</b><p></p></div><div><b>После правки</b><p></p></div></div></details>';
  const versions=group.querySelectorAll('p');
  versions[0].textContent=x.draft;versions[1].textContent=lab.revision;
 }
 revision.oninput=()=>{lab.revision=revision.value;
  if(x.application){x.application.signed=false;document.querySelector('.reflection52')?.dispatchEvent(new Event('revision-change'))}
  $('#revision-status').textContent=saved();pair()};
 function refresh(){
  progress();
  $('#draft').readOnly=x.compared;
  $('#edit-text').hidden=!x.compared&&!lab.revision;
  if(x.compared&&!$('#draft-status').textContent.includes('не записана'))$('#draft-status').textContent='Первый вариант сохранён для сравнения. Правки внесите ниже.';
  const plan=$('#schedule');
  if(x.compared&&lab.started===null){
   plan.innerHTML='<p>Текст сверен в прежней версии. Можно назначить два новых задания.</p><button type="button" id="start-plan">Повторить через 3 и 14 дней</button>';
   $('#start-plan').onclick=()=>{
    lab.started=Date.now();const success=save();refresh();
    if(!success)$('#draft-status').textContent='Дата не записана. Скачайте копию.';
   };
  }else if(lab.started!==null){
   plan.innerHTML=schedule(id,lab);
  }
  pair();
 }
 refresh();
 return refresh;
}

function readerHTML(){
 return '<details class="notes" id="reader" hidden><summary>Проверить объявление глазами соседа</summary>'+
  '<p>Отвечайте по второй редакции. Покажите пальцем на слова, которые подсказывают решение. Если их нет, выбирайте «Неясно из текста».</p>'+
  '<p class="review-text" id="reader-text"></p><p>Перепишите из второй редакции обе границы приёма цифрами. Проверьте визиты в 16:15, 18:45 и 19:05.</p><div class="hours53"><label>Начало<input maxlength="8" id="time-from" placeholder="чч:мм"></label><label>Конец<input maxlength="8" id="time-to" placeholder="чч:мм"></label></div><p id="time-check" role="status"></p>'+
  readerCases.map(([question,options],i)=>'<p id="reader-question-'+i+'"><b>'+esc(question)+'</b></p>'+
   '<div class="switches" role="group" aria-labelledby="reader-question-'+i+'">'+
   [...options,'Неясно из текста'].map((s,j)=>'<button type="button" data-reader="'+i+'" data-answer-reader="'+j+'">'+esc(s)+'</button>').join('')+
   '</div><p id="reader-response-'+i+'" role="status"></p>').join('')+
  '<p class="subtle">Это самопроверка. После изменения текста ответы читателя сбросятся. Перечитайте объявление ещё раз.</p>'+
  '<button type="button" class="quiet" id="reader-return">Вернуться к правке</button></details>';
}

// Выпускное объявление. Образец помогает читателю выполнить самопроверку.
// Две версии остаются раздельными и при импорте прежнего черновика.
export function finalHTML(x,write){
 return '<div class="exercise" id="final-writing">'+write+
  '<div class="writing" id="final-edit">'+
  '<label for="revision">Вторая редакция</label>'+
  '<textarea id="revision" rows="7" maxlength="12000" aria-describedby="final-note">'+esc(x.final?.revision)+'</textarea></div>'+
  '<div class="writing"><p id="final-note" class="subtle">Прочитайте только вторую редакцию. Поймёт ли сосед, можно ли принести мокрую коробку и что делать при сильном дожде?</p>'+
  readerHTML()+'<label for="reason">Какую ошибку читателя предотвратила ваша правка?</label>'+
  '<textarea id="reason" rows="3" maxlength="12000">'+esc(x.final?.reason)+'</textarea>'+
  '<p class="subtle" id="final-status" role="status"></p><p id="final-progress" class="subtle"></p></div></div>';
}

export function bindFinal(x,save){
 const draft=$('#draft'),label=$('label[for="draft"]'),status=$('#final-status');
 const primary=document.createElement('div'),columns=document.createElement('div');
 columns.className='versions';
 label.before(columns);
 label.textContent='Первый вариант';
 draft.rows=7;
 primary.append(label,draft);
 columns.append(primary,$('#final-edit'));
 const root=$('#final-writing');
 root.append($('#compare'),$('#comparison'));
 const progress=$('#final-progress');
 const buttons=[...root.querySelectorAll('[data-reader]')];
 function updateReader(){
  const revision=x.final?.revision??'';
  $('#reader').hidden=!readyWriting(revision);
  $('#reader-text').textContent=revision;
  ['#time-from','#time-to'].forEach((key,i)=>{
   const input=$(key);
   if(input.value!==(x.final?.hours?.[i]??''))input.value=x.final?.hours?.[i]??'';
   input.oninput=()=>{x.final.hours??=['',''];x.final.hours[i]=input.value;updateReader();save()};
  });
  $('#time-check').textContent=hourIssue(x.final)||'Границы соответствуют исходнику. Первые два визита попадают в интервал, третий уже нет.';
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(x.final?.reader?.[b.dataset.reader]===Number(b.dataset.answerReader))));
  readerCases.forEach(([,options,correct,why],i)=>{
   const answer=x.final?.reader?.[i];
   const note=answer===2?'Добавьте недостающее условие. ':answer===correct?'Это решение согласуется с заданием. ':
    'По условию подходит другой ответ — «'+options[correct]+'». Проверьте формулировку. ';
   $('#reader-response-'+i).textContent=answer==null?'':note+why;
  });
 }
 $('#reader-return').onclick=()=>$('#revision').focus();
 buttons.forEach(b=>b.onclick=()=>{
  x.final.reader??=readerCases.map(()=>null);
  x.final.reader[b.dataset.reader]=Number(b.dataset.answerReader);
  updateReader();
  status.textContent=save()?'Ответ читателя сохранён.':'Не удалось записать ответ. Скачайте прогресс.';
 });
 function refresh(){
  draft.readOnly=x.compared;
  if(x.compared&&!$('#draft-status').textContent.includes('не записана')){
   $('#draft-status').textContent='Первый вариант сохранён для сравнения. Можно уточнить вторую редакцию и обоснование.';
  }
  if(finalReady(x))progress.textContent='Обе версии и пояснение заполнены. Проверьте часы и четыре решения соседа по новой редакции и вернитесь к критерию.';
  else if(x.draft.trim()&&sameRevision(x.draft,x.final?.revision??''))progress.textContent='Версии пока совпадают. Дополнительные пробелы не меняют смысла. Какое условие стоит уточнить для соседей?';
  else if(x.compared&&!readyWriting(x.final?.revision))progress.textContent='Допишите вторую редакцию. Уточните, где и когда ждут соседей и что можно сдать.';
  else if(x.compared&&!readyReason(x.final?.reason))progress.textContent='Назовите хотя бы двумя словами, какую ошибку удалось предотвратить.';
  else progress.textContent='Заполните обе версии и пояснение. После сверки первый вариант останется без изменений.';
 }
 for(const name of ['revision','reason']){
  const field=$('#'+name);
  field.oninput=()=>{
   x.final??={revision:'',reason:''};
   if(name==='revision'&&!sameRevision(x.final.revision,field.value)){delete x.final.reader;delete x.final.hours}
   x.final[name]=field.value;
   if(name==='revision'){
    updateReader();
    if(x.application){x.application.signed=false;document.querySelector('.reflection52')?.dispatchEvent(new Event('revision-change'))}
   }
   status.textContent=save()?'Изменения сохранены в этом браузере.':'Записать изменения не удалось. Скачайте прогресс перед выходом.';
   refresh();
  };
 }
 updateReader();
 refresh();
 return refresh;
}
