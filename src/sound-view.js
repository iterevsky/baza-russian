import {reflected} from './core/application.js';
import {heardFirst,completed,allParts} from './core/hearing.js';
import {limitCase} from './core/reasoning.js';
import {esc} from './workshop-view.js';
import {tracks} from './core/tracks.js';
import {lessons,stagesEar,datesEar,track,earQ,earResult,earBlank,earSolved,dueEar,canAnswer,compareEar} from './core/ear.js';

const playerIcon='<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 2v16l13-8Z" fill="currentColor"/></svg>';
const bits=(n=27)=>tracks[track(n)][1].map((h,i)=>'<rect x="'+(i*4)+'" y="'+(20-h/2)+'" width="2.4" height="'+h+'" rx="1"/>').join('');
const wave=(n=27)=>'<svg class="wave" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true">'+bits(n)+'</svg>';
const btn=(d,t,cls='')=>'<button type="button" '+d+' class="'+cls+'">'+t+'</button>';
const link=(l,txt,cl='')=>'<a href="#'+l.id+'" class="'+cl+'">'+txt+'</a>';
export const chip=(k,name)=>btn('data-audio="'+k+'"',playerIcon+'<span>'+esc(name)+'</span>','listen');
import {inquiry} from './core/inquiry.js';
import {experiment,exam,evidence,finished,markFields,hasMedia} from './core/experiments.js';
const labels=['Слух','Прогноз','Опыт','Правило','Запись','Доводы'];
function status(l,x){
 const e=evidence(l,x);
 if(e.again)return 'Новый пример';
 if(e.proof&&e.done)return e.compared?'Образец открыт':'Объяснить';
 return e.done?'Обосновать':x?.ear?'Продолжить':'→';
}
export function soundHome(state){
 const due=lessons.filter(l=>dueEar(state.items[l.id]?.ear,l)>=0);
 const rows=lessons.map(l=>evidence(l,state.items[l.id]));
 const n=k=>rows.filter(r=>r[k]).length;
 return '<section class="sound-home"><div class="sound-lead"><div><p class="label">Фонетика · 6 уроков</p><h2>Как мы слышим слово</h2><p>Проверьте догадку на слух или по тексту. На шаге «Доводы» сравните две записи, запишите свой голос по желанию и объясните выбор на новом примере.</p></div><div class="sound-mark" aria-hidden="true">[й’] '+wave(1)+'</div></div>'+
 (due.length?'<p class="today">'+link(due[0],'Пора повторить · '+esc(due[0].name)+' →','primary')+'</p>':'')+
 '<div class="sound-grid">'+lessons.map((l,j)=>link(l,'<span>№ '+(9+j)+'</span><b>'+esc(l.name)+'</b><em>'+(due.includes(l)?'Повторить':status(l,state.items[l.id]))+'</em>')).join('')+'</div>'+
 '<div class="progress-evidence"><b>Шаг «Запись» · '+n('done')+' из 6</b><p>Воспроизведено без подписи — '+n('audio')+'. С подписью — '+n('text')+'. Всего после исправления — '+n('fixed')+'.</p><p>Решили дополнительный пример — '+n('proof')+' из 6. Из них сразу, без подписи и образца — '+n('unassisted')+'. Смотрели письменный образец — '+n('compared')+' из 6.</p><p><b>Слух и смысл · '+lessons.filter((l,i)=>completed(i+9,state.items[l.id])).length+' из 6</b><br>Оба выбора сразу после воспроизведения без текста — '+lessons.filter((l,i)=>heardFirst(i+9,state.items[l.id])).length+'. Громкость и произношение не проверяются.</p></div>'+
 '<a class="exam-link" href="#capstone/ru.phonetics">Итоговая работа · Что услышал телефон? '+(finished(exam,state.exam?.packet)&&reflected(state.exam)&&allParts(state.exam)&&state.edits?.['ru.phonetics']?.signed?'✓':'→')+'</a></section>';
}
export function soundHTML(l,t){
 return '<div class="phon"><p class="sound-intro">'+esc(l.start)+'</p><div class="ear-tabs" role="group" aria-label="Этапы урока">'+labels.map((s,i)=>btn('data-step="'+i+'"','<small>'+(i+1)+'</small>'+s)).join('')+'</div>'+
 '<section class="ear-panel" aria-label="Практика фонетики"><div id="sound-panel" tabindex="-1"></div><div id="player-info" class="subtle" role="status"></div></section>'+
 '<div id="sound-reviews"></div><details class="notes sound-help"><summary>О записях и обозначениях</summary><p>Это синтезированная речь. Записи можно повторить в обычном или замедленном темпе. Полоски показывают изменение уровня сигнала. Схемы условные, они выделяют изучаемый признак. Скобки [ ] обозначают звуки, знак ’ — мягкость.</p><p>Чтобы работать без звука, откройте подпись. Такая попытка отмечается отдельно. Авторские примеры и источники находятся в конце урока.</p></details></div>';
}
let nowPlaying=null;
export function stopClip(){
 if(!nowPlaying)return;
 const {a,b,r}=nowPlaying;
 nowPlaying=null;cancelAnimationFrame(r);a.onended=null;a.onerror=null;a.pause();a.removeAttribute('src');a.load();
 b.closest('#diagram')?.classList.remove('playing');b.classList.remove('on-air');b.removeAttribute('aria-busy');
}
export function play(b,slow,end){
 stopClip();
 const n=Number(b.dataset.audio);
 const a=new Audio(new URL('../content/sound/'+track(n)+'.mp3',import.meta.url));
 const info=b.closest('.listen52')?.querySelector('.clip-report')??document.querySelector('#player-info')??document.createElement('p');
 a.preservesPitch=true;a.playbackRate=slow?.82:1;
 const run=nowPlaying={a,b,r:0};
 const bars=document.querySelectorAll('#signal rect');
 b.closest('#diagram')?.classList.add('playing');b.classList.add('on-air');b.setAttribute('aria-busy','true');
 const text=b.innerText.trim();
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(bars.length&&!b.closest('.listen52')){const el=document.querySelector('#signal .wave');el.innerHTML=bits(n)}
 const lines=document.querySelectorAll('#signal rect');
 function tick(){
  if(nowPlaying!==run||reduced)return;
  const portion=a.duration?a.currentTime/a.duration:0;
  lines.forEach((el,k)=>el.classList.toggle('reached',k<portion*lines.length));
  run.r=requestAnimationFrame(tick);
 }
 const fail=()=>{if(run===nowPlaying){stopClip();info.textContent='Запись не открылась. Повторите попытку или воспользуйтесь текстом.'}};
 a.onended=()=>{
  if(run!==nowPlaying)return;
  stopClip();lines.forEach(r=>r.classList.add('reached'));info.textContent=text+' · Воспроизведено';end(n)
 };
 a.onerror=fail;
 info.textContent=text+' · Воспроизведение';tick();a.play().catch(fail);
}
const syllables=(v,i)=>v.style.endsWith(String(i+1))?'peak':'';
function diagram(l,i){
 const v=l.views[i],sp=v.spelling.split('|'),line=v.line.split('|'),j=lessons.indexOf(l);
 const cols=(fn,cl)=>'<div class="'+cl+'">'+sp.map((s,k)=>'<span>'+fn(s,k)+'</span>').join('')+'</div>';
 const marked=(s,ok)=>ok?'<mark>'+s+'</mark>':s;
 let model='',key='';
 if(j===0||j===1){
  const hot=k=>j===1?k===0:v.style.split(' ').includes(String(k));
  model='<div class="grid-letters">'+cols((s,k)=>marked(s,hot(k)),'spelling')+cols((s,k)=>hot(k)?'↓':'·','down')+cols((s,k)=>marked(line[k],hot(k)),'ph-line')+'</div>';
  key=j===0?'Букв — '+sp.length+' · Звуков — '+v.line.split(/[ |]/).length:(i<2?'Звонкий':'Твёрдый')+' · '+['твёрдый','мягкий','звонкий','глухой'][i];
  if(j===1){
   const soft=i===1,voice=i!==3;
   model+='<div class="anatomy"><svg width="139" height="92" viewBox="0 0 150 98" role="img" aria-label="Условный разрез ротовой полости. Передняя часть слева."><path class="mouth" d="M8 29H27Q79 -7 124 24L144 66M8 77Q59 90 105 87M23 31v11h11V27"/><path class="tongue" d="'+(soft?'M30 42Q42 34 71 26Q105 15 118 70L120 87Q52 90 30 42Z':i<2?'M30 42Q62 78 91 46Q116 22 120 87Q52 90 30 42Z':'M30 42Q58 10 76 46Q98 75 116 67L120 87Q52 90 30 42Z')+'"/><path class="roof" d="M39 22Q73 5 101 14"/>'+(soft?'<path class="mouth" d="M77 61V32m-7 7 7-7 7 7"/>':'')+'</svg><div><b>'+(soft?'Язык приподнят':i===0?'Без дополнительного подъёма':'Смычка у зубов')+'</b><br><span class="voice-pulse '+(voice?'vibrating':'')+'"><i></i><i></i><i></i><i></i></span>'+(voice?'С голосом':'Без голоса')+'<br><small>Схема первого звука</small></div></div>';
  }
 }else if(j===2||j===5){
  model='<div class="stress-grid">'+sp.map((s,k)=>'<div class="'+syllables(v,k)+'"><div class="syll-bar"></div>'+s+'</div>').join('')+'</div>';
  key='Ударный слог · '+Number(v.style.slice(-1))+' из '+sp.length;
  if(j===5)model+='<div class="dict"><small>Учебная выписка</small><b>'+esc(v.line)+'</b>'+
  '<a target="_blank" rel="noopener noreferrer" href="https://gramota.ru/'+(i<2?'biblioteka/slovari/russkij-orfograficheskij-slovar/udarenie-proiznoshenie':'meta/rakushka')+'">'+(i<2?'Русский орфографический словарь':'Большой словарь ударений')+' ↗</a></div>';
 }else{
  model='<div class="end-word"><div>'+sp[0]+marked(sp[1],true)+(sp[2]??'')+'</div><span>→</span><div>'+marked(j===3?line[1]:line[0],true)+'</div></div>';
  if(j===4)model+='<div class="dict"><small>Как читать помету</small><b>бесконе́[ч’]ный</b>Скобки показывают трудное место. Сравните со словом «булочная», для которого указаны два чтения.<p><a target="_blank" rel="noopener noreferrer" href="https://gramota.ru/storage/public/normdicts/orfoepicheskij_slovar.pdf#page=94">Орфоэпический словарь ИРЯ РАН · PDF ↗</a></p></div>';
  key=j===3?(sp.length===2?'Конец слова перед паузой':'Согласный перед гласным'):'Сочетание букв → звуки';
 }
 return '<div class="diagram"><p class="label">'+key+'</p>'+model+'</div><div class="examples-play">'+chip(v.clip,'Слушать слово')+btn('data-sequence','Сравнить на слух')+'</div><p class="reason">'+esc(v.explain)+'</p>';
}
const rateToggle=(n=20)=>'<div class="rate"><div id="signal">'+wave(n)+'</div>'+btn('id="slow" aria-pressed="false"','Медленнее')+'</div>';
const labelAnswer=(q,a)=>q.choices?q.choices[a]:a;
function response(q,it,count){
 if(it.value===null)return '';
 const r=earResult(q,it.value);
 return '<div role="status" class="feedback '+(r.ok?'right':'wrong')+'"><b>'+(r.ok?(it.first===it.value?'Верно.':'Исправлено.'):'Попробуйте ещё раз.')+'</b> '+esc(!r.ok&&q.answer==='луг'&&count>=2?'Скажите «на лугу́». Какой согласный слышен перед у? Вернитесь к исходной форме.':r.text)+
 (it.first!==it.value?'<p>Первая попытка — «'+esc(labelAnswer(q,it.first))+'».</p>':'')+
 '<small>'+(it.hint?'С текстовой опорой':'После прослушивания')+'</small></div>';
}
function task(q,it,idx,count){
 const ok=earSolved(q,it),heard=canAnswer(q,it);
 const prompt=q.choices?'<div class="ear-options">'+q.choices.map((s,i)=>btn('data-answer="'+i+'" '+(ok?'disabled ':'')+'aria-pressed="'+(it.value===i)+'"',esc(s))).join('')+'</div>':
 '<form id="record-answer"><label for="record">Ваш ответ</label><div class="record-row"><input id="record" type="text" autocomplete="off" autocapitalize="off" maxlength="80" spellcheck="false" value="'+esc(it.draft)+'" '+(ok?'readonly':'')+'><button type="submit" class="primary" '+(ok?'disabled':'')+'>Проверить</button></div><div id="record-msg" role="status"></div></form>';
 return '<p class="label">'+(idx===0?'Первая гипотеза':idx===1?'Тренировка · запись':'Повторение · '+datesEar[idx-2]+' дн.')+'</p><h2>'+esc(q.ask)+'</h2>'+
 '<div class="samples">'+q.audio.map((n,i)=>chip(n,'Запись '+(i+1))).join('')+'</div>'+rateToggle(q.audio[0])+
 '<div id="assist">'+(it.hint||ok?'<p class="caption">'+esc(q.caption)+'</p>':btn('id="caption"','Открыть текст вместо звука','quiet'))+'</div>'+
 '<div class="ear-lock" '+(heard?'hidden':'')+'>Прослушайте '+(q.audio.length===2?'обе записи':'запись')+' до конца или откройте текст.</div>'+
 '<div class="ear-response" '+(heard?'':'hidden')+'>'+prompt+'<div id="response">'+response(q,it,count)+'</div></div>';
}
const more=[
 [[60,'ло́сь'],[62,'ко́нь'],[61,'лёд']],
 [[11,'дом'],[12,'том'],[17,'коза́'],[18,'коса́']],
 [[19,'за́мок'],[20,'замо́к'],[21,'кру́жки'],[22,'кружки́']],
 [[30,'гриб'],[31,'грибы́'],[56,'по́езд'],[57,'поезда́'],[35,'плоды́'],[36,'плоты́'],[38,'дубы́']],
 [[39,'то́чный'],[40,'коне́чно'],[41,'ску́чно'],[43,'нау́чный']],
 [[51,'тво́рог'],[52,'творо́г'],[49,'раку́шка'],[50,'ра́кушка']]
];
function tempo(host){
 const b=host.querySelector('#slow');let slow=false;
 b.onclick=()=>{slow=!slow;b.setAttribute('aria-pressed',String(slow));b.textContent=slow?'Темп 0,82×':'Медленнее';if(nowPlaying)nowPlaying.a.playbackRate=slow?.82:1};
 return ()=>slow;
}
// В итоговой работе и в шести уроках проверяется каждая опора объяснения.
export function mountPacket(host,spec,d,save){
 const one=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)];
 function draw(focus=false){
  stopClip();
  const result=markFields(spec,d.draft),ok=d.checked&&result.ok;
  const reason=ok?(d.model||d.written?'С образцом':!markFields(spec,d.first).ok?'После исправления':'С первой попытки'):'Проверьте отмеченные строки';
  host.innerHTML='<p class="label">Проверка на новом примере</p><h2>'+esc(spec.title)+'</h2>'+
   '<div class="samples">'+spec.clips.map((n,i)=>chip(n,'Запись '+(i+1))).join('')+'</div>'+rateToggle(spec.clips[0])+
   (d.hint?'<p class="caption">'+esc(spec.caption)+'</p>':ok?'':btn('id="packet-caption"','Открыть текст вместо звука','quiet'))+
   '<p class="ear-lock">Прослушайте все записи до конца или откройте текст.</p>'+
   '<form id="packet" autocomplete="off" hidden><p>'+esc(spec.task)+'</p><div class="proof-grid">'+spec.fields.map((f,i)=>{
    const r=result.rows[i],old=d.first?.[i];
    return '<div><label for="pf'+i+'">'+esc(f.label)+'</label><input id="pf'+i+'" type="text" spellcheck="false" required maxlength="80" aria-describedby="pf-msg'+i+'" value="'+esc(d.draft[i])+'" '+(ok?'readonly':'')+(d.checked&&!r.ok?' aria-invalid="true"':'')+'><div class="proof-help" id="pf-msg'+i+'">'+
    (old&&old!==d.draft[i]?'<small>Сначала — «'+esc(old)+'».</small>':'')+
    (d.checked?'<p class="'+(r.ok?'pass':'fail')+'">'+(r.ok?'Верно. ':'Проверьте. ')+esc(r.text)+'</p>':'')+'</div></div>';
   }).join('')+'</div>'+
   (ok?'':'<button type="submit" class="primary">Проверить доводы</button>')+
   '<div id="packet-status" tabindex="-1" role="status">'+(d.checked?'<p class="feedback '+(ok?'right':'wrong')+'"><b>'+reason+'.</b> '+(ok?(d.hint?'Работа с текстом.':'Без текстовой подписи.'):'Верно '+result.rows.filter(r=>r.ok).length+' из '+spec.fields.length+'.')+'</p>':'')+'</div>'+
   (d.first&&!d.model&&!ok?btn('id="show-proof"','Показать образец','quiet'):'')+
   (d.model?'<p class="model-answer"><b>Образец.</b> '+spec.fields.map(f=>esc(f.key)).join(' · ')+'.</p>':'')+
   (ok||d.model?'<div class="examples-play">'+(spec.after??[]).map(([k,v])=>chip(k,v)).join('')+'</div><p class="rule-ear">'+esc(spec.why)+'</p>':'')+
   (ok&&spec.next?'<p>'+esc(spec.next)+'</p>'+btn('data-to-writing','Записать объяснение ↓','primary'):'')+'</form>';
  function unlock(){
   const yes=hasMedia(spec,d);
   one('.ear-lock').hidden=yes;one('form').hidden=!yes;
   all('.samples button').forEach(b=>{const played=d.heard.includes(+b.dataset.audio);b.classList.toggle('played',played);b.setAttribute('aria-label',b.innerText+(played?', прослушано':''))});
  }
  unlock();const slow=tempo(host);
  all('[data-audio]').forEach(b=>b.onclick=()=>play(b,slow(),k=>{
   if(spec.clips.includes(k)&&!d.heard.includes(k)){d.heard.push(k);save();unlock()}
  }));
  if(one('#packet-caption'))one('#packet-caption').onclick=()=>{d.hint=true;save();draw();one('input').focus({preventScroll:true})};
  if(one('#show-proof'))one('#show-proof').onclick=()=>{d.model=true;save();draw();one('.model-answer').scrollIntoView({block:'nearest'})};
  if(one('[data-to-writing]'))one('[data-to-writing]').onclick=()=>{const w=document.querySelector('.ear-writing');w.open=true;w.querySelector('textarea').focus({preventScroll:true});w.scrollIntoView({block:'start'})};
  all('input').forEach((input,i)=>input.oninput=()=>{
   if(ok)return;
   d.draft[i]=input.value;d.checked=false;input.removeAttribute('aria-invalid');one('#pf-msg'+i).replaceChildren();one('#packet-status').replaceChildren();save();
  });
  one('form').onsubmit=e=>{
   e.preventDefault();
   if(ok||!hasMedia(spec,d))return;
   const i=d.draft.findIndex(v=>!v.trim());
   if(i>=0){one('#packet-status').textContent='Заполните строку.';one('#pf'+i).focus();return}
   d.first??=[...d.draft];d.checked=true;save();draw(true);
  };
  if(focus){const el=one('[aria-invalid=true]')??one('#packet-status');el.focus();el.scrollIntoView({block:'nearest'})}
 }
 draw();
}
export function bindSound(l,t,x,save,refresh){
 const root=document.querySelector('.phon'),get=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const p=x.ear??earBlank(),m=inquiry(l.id,x),spec=experiment(l);let slow=false,review=null;
 const store=()=>{x.ear=p;save();refresh()};
 const panel=get('#sound-panel');
 function updateSamples(it){
  all('.samples button').forEach(b=>{
   const done=it.heard.includes(+b.dataset.audio);
   b.classList.toggle('played',done);b.setAttribute('aria-label',b.innerText+(done?', прослушано':''));
  });
 }
 function unlock(q,it){
  updateSamples(it);
  const ok=canAnswer(q,it);
  get('.ear-lock').hidden=ok;get('.ear-response').hidden=!ok;
 }
 function show(focus=false){
  stopClip();get('#player-info').textContent='';
  const st=m.step,i=review??(st===0?0:st===4?1:null);
  const writing=document.querySelector('.ear-writing');
  writing.open=st===5&&review===null;
  const [limit,question,solution]=limitCase(l);
  const memo=m.prediction?'<div class="ear-forecast"><b>'+(m.seen?'Ваша запись после просмотра':'Ваша гипотеза')+'</b><p>'+esc(m.prediction)+'</p>'+(st===3?'<small>Что подтвердилось? Какую часть объяснения вы бы уточнили?</small>':'')+'</div>':'';
  const q=i===null?null:earQ(l,i),it=i===null?null:p.items[i];
  all('[data-step]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===st&&review===null)));
  let next='';
  if(q){
   const ok=earSolved(q,it);
   next=i>1?btn('data-return','К уроку'):btn('data-forward',i===0?'Предсказать →':(ok?'Обосновать на новом примере →':'К другому примеру'),ok?'primary':'quiet');
   panel.innerHTML=task(q,it,i,m.mistakes)+'<div class="go-ear">'+next+'</div>';
   unlock(q,it);
   function answer(v){
    if(earSolved(q,it)||!canAnswer(q,it))return;
    it.first??=v;it.value=v;
    const good=earResult(q,v).ok;
    if(i===1&&!good)m.mistakes=Math.min(999,m.mistakes+1);
    if(i===1&&good)p.start??=Date.now();
    store();show();
    const r=get('#response');r.tabIndex=-1;r.focus({preventScroll:true});r.scrollIntoView({block:'nearest'});
   }
   all('[data-answer]').forEach(b=>b.onclick=()=>answer(+b.dataset.answer));
   const form=get('#record-answer');
   if(form){
    const input=get('#record');
    input.oninput=()=>{it.draft=input.value;get('#response').replaceChildren();get('#record-msg').textContent='';if(it.value!==null&&!earSolved(q,it))it.value=null;store()};
    form.onsubmit=e=>{e.preventDefault();if(!input.value.trim()){get('#record-msg').textContent='Введите ответ.';input.focus();return}answer(input.value)};
   }
   if(get('#caption'))get('#caption').onclick=()=>{it.hint=true;store();show();get('.caption').tabIndex=-1;get('.caption').focus()};
  }else if(st===1){
   panel.innerHTML='<p class="label">До проверки</p><h2>'+esc(spec.ask)+'</h2>'+
    (m.seen?'<p class="subtle">Вы уже открывали следующий шаг. Запишите, что удалось заметить.</p>':'')+
    '<label for="forecast">Ваша догадка</label><textarea maxlength="1200" id="forecast" rows="3" '+(m.prediction?'readonly':'')+'>'+esc(m.prediction||m.forecast)+'</textarea>'+
    '<div class="go-ear">'+btn('id="predict"',m.prediction?'Сравнить со схемой →':'Сохранить и проверить →','primary')+(m.prediction?'':btn('data-forward','Открыть без прогноза','quiet'))+'</div><p role="status" id="predict-msg"></p>';
   const field=get('#forecast');
   field.oninput=()=>{m.forecast=field.value;store()};
   get('#predict').onclick=()=>{
    if(!m.forecast.trim()){get('#predict-msg').textContent='Сначала запишите свою догадку.';field.focus();return}
    m.prediction||=m.forecast;go(2);
   };
  }else if(st===5){
   mountPacket(panel,spec,m.proof,store);
  }else if(st===2){
   panel.innerHTML=memo+'<p class="label">Наблюдение</p><p>'+esc(spec.cue)+'</p><h2>'+esc(l.select)+'</h2><div class="ear-switch" role="group" aria-label="Варианты">'+l.views.map((v,j)=>btn('data-view="'+j+'" aria-pressed="'+(j===p.slide)+'"',esc(v.label))).join('')+'</div><div id="diagram" aria-live="polite">'+diagram(l,p.slide)+'</div>'+rateToggle(l.views[p.slide].clip)+'<div class="go-ear">'+btn('data-forward','Сверить вывод с правилом →','primary')+'</div>';
   all('[data-view]').forEach(b=>b.onclick=()=>{p.slide=+b.dataset.view;store();show();get('[data-view="'+p.slide+'"]').focus({preventScroll:true})});
   get('[data-sequence]').onclick=()=>{
    const t=compareEar(l,p.slide);
    function pair(){
     p.slide=t.shift();store();show();
     const b=get('#diagram [data-audio]');get('[data-sequence]').focus({preventScroll:true});
     play(b,slow,()=>{if(t.length)pair()});
    }
    pair();
   };
  }else{
   panel.innerHTML=memo+'<p class="label">От наблюдения к правилу</p><h2>Почему так происходит?</h2><p>'+esc(t.goal)+'</p><div class="rule-ear">'+esc(l.rule)+'</div><h3>Сверьте ход мысли</h3><ol>'+t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><section class="limit-case"><p class="label">Границы правила</p><h3>'+esc(limit)+'</h3><p>'+esc(question)+'</p><details class="notes"><summary>Проверить рассуждение</summary><p>'+esc(solution)+'</p></details></section><div class="listen-bank"><h3>Повторите за диктором</h3>'+(lessons.indexOf(l)===3?'<p>Гри<b>б</b> → гри<b>бы́</b>. Что услышали перед гласным?</p>':'')+more[lessons.indexOf(l)].map(([n,s])=>chip(n,s)).join('')+'</div>'+rateToggle(more[lessons.indexOf(l)][0][0])+'<div class="go-ear">'+btn('data-forward','Записать по слуху или по тексту →','primary')+'</div>';
  }
  if((st!==5||q)&&get('#slow')){
   const slowBtn=get('#slow');
   slowBtn.setAttribute('aria-pressed',String(slow));
   slowBtn.textContent=slow?'Темп 0,82×':'Медленнее';
   slowBtn.onclick=()=>{slow=!slow;slowBtn.setAttribute('aria-pressed',String(slow));slowBtn.textContent=slow?'Темп 0,82×':'Медленнее';if(nowPlaying)nowPlaying.a.playbackRate=slow?.82:1};
   [...panel.querySelectorAll('[data-audio]')].forEach(b=>b.onclick=()=>play(b,slow,k=>{
    if(it&&!it.heard.includes(k)){it.heard.push(k);store();unlock(q,it)}
   }));
  }
  if(q&&i===1&&earSolved(q,it)){
   const after=[[],[],[],[[96,'Фраза с паузой'],[97,'Сравнить форму'],[32,'на лугу́'],[33,'лу́ка']],[],[[79,'позвони́т'],[80,'то́ртам']]][lessons.indexOf(l)];
   if(after.length){
    const hint=get('#response');
    hint.insertAdjacentHTML('beforeend','<div class="examples-play">'+after.map(([n,v])=>chip(n,v)).join('')+'</div>');
    hint.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>play(b,slow,()=>{}));
   }
  }
  if(get('[data-forward]'))get('[data-forward]').onclick=()=>go(st+1);
  if(get('[data-return]'))get('[data-return]').onclick=()=>go(m.step);
  const bank=get('#sound-reviews');
  bank.innerHTML=p.start===null?'<p class="subtle">После верного ответа на шаге «Запись» появятся две новые задачи через 3 и 14 дней.</p>':
   '<p class="label">Ещё две встречи с темой</p>'+datesEar.map((d,j)=>{
    const when=p.start+d*86400000,a=p.items[j+2],label=new Date(when).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
    return '<div class="review-row"><span>'+label+'</span>'+(Date.now()>=when?btn('data-review="'+(j+2)+'"',earSolved(l.checks[j],a)?'Разобрано · открыть':a.first!==null?'Продолжить':'Решить'):'Через '+d+' дн.')+'</div>'
   }).join('');
  if(evidence(l,x).again&&st!==5&&review===null){
   bank.insertAdjacentHTML('afterbegin','<p>Проверьте себя ещё раз сегодня. В новом примере нужно будет обосновать ответ.</p>'+btn('id="again-today"','К новой задаче','quiet'));
   get('#again-today').onclick=()=>go(5);
  }
  all('[data-review]').forEach(b=>b.onclick=()=>{review=+b.dataset.review;show(true)});
  const listen=document.querySelector('#hear52');
  if(listen)listen.hidden=st!==5||review!==null;
  const guide=document.querySelector('#steps52');
  if(guide)guide.hidden=st!==5||review!==null;
  if(st===5&&review===null&&listen&&guide){
   guide.after(listen);
   listen.after(document.querySelector('#recital52'));
  }
  const recital=document.querySelector('#recital52');
  if(recital)recital.hidden=st!==5||review!==null;
  const out=document.querySelector('#try52');
  const proof53=document.querySelector('#proof53');if(proof53)proof53.hidden=st!==5||review!==null;
  if(out)out.hidden=st!==5||review!==null;
  if(focus){root.scrollIntoView({block:'start'});panel.focus({preventScroll:true})}
 }
 function go(k){
  if(!m.prediction&&k>=2)m.seen=true;
  m.step=k;p.stage=[0,0,1,3,2,3][k];review=null;store();show(true)}
 all('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step));
 const due=dueEar(p,l);if(due>=0)review=due+2;
 show();
}
