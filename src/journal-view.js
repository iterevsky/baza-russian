import {JOURNAL,THEME,Conflict,parseStored,parseFile,backupFile,commit,replace,resetProgress} from './core/journal55.js';
import {boundedJSON} from './core/safe-json.js';
import {routeFor} from './core/walk.js';

const $=s=>document.querySelector(s);
const rescueKey=JOURNAL+'-unsaved';
const openGeneration=JOURNAL+'-opened';
const download=(text,name,mime='application/json')=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([text],{type:mime}));
 link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),4000);
};
function emergencyDraft(clicked){
 const heading=$('main h1')?.textContent??'Курс';
 const values=[...document.querySelectorAll('main textarea:not([readonly]),main input[type=text]:not([readonly])')]
  .filter(el=>el.value&&el.getClientRects().length)
  .map(el=>[el.labels?.[0]?.innerText||el.id,el.value].join('\n'));
 const button=clicked??document.activeElement?.closest('main button');
 if(button)values.push('Выбранное действие\n'+button.innerText);
 return {input:values.length>0,text:[heading,location.hash,...values].join('\n\n')};
}
function remember(text){try{sessionStorage.setItem(rescueKey,text);return true}catch{return false}}
function forget(){try{sessionStorage.removeItem(rescueKey)}catch{}}
function draftLink(text){
 const target=document.createElement('section');
 target.className='card54 help54 recovery55';
 target.innerHTML='<h2>Черновик этой вкладки</h2><p>Этот текст не входит в журнал. Скопируйте его, чтобы продолжить работу вручную. Текстовый файл нельзя импортировать поверх ответов.</p><textarea rows="5" readonly aria-label="Незаписанный текст"></textarea><div class="backup-controls"><button type="button">Скачать черновик</button></div>';
 target.querySelector('textarea').value=text;
 target.querySelector('button').onclick=()=>download(text,'Незаписанный-ответ.txt','text/plain');
 return target;
}
function exclusive(fn){
 // На localhost и HTTPS запись сериализуется между вкладками. Без
 // Web Locks запись небезопасна, поэтому пользуемся очередью IndexedDB.
 if(navigator.locks?.request)return navigator.locks.request(JOURNAL,fn);
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(JOURNAL+'-lock',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('queue');
  open.onerror=open.onblocked=()=>reject(new Error());
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('queue','readwrite');
   tx.oncomplete=tx.onabort=()=>db.close();
   const req=tx.objectStore('queue').get(0);
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{try{resolve(fn())}catch(e){reject(e)}};
  };
 });
}
export function courseJournal({read,keys,getState,setState,model,sections,title,theme,redraw}){
 let sourceKey,sourceRaw,base,loaded=null,epoch='',blocked=false,pending=0,failed=false,tail=Promise.resolve();
 let openReset=false,receipt=null,latestDraft='',savedDraft=false;
 const main=$('#main'),message=$('#file-message');
 const report=text=>{message.textContent=text;message.focus()};
 // Не даём фоновой вкладке клонировать старый источник поверх новой записи.
 const priorIsFresh=()=>loaded===null&&keys.find(k=>localStorage.getItem(k)!==null)===sourceKey&&
  (!sourceKey||localStorage.getItem(sourceKey)===sourceRaw);
 let clicked;
 main.addEventListener('click',event=>{
  clicked=event.target.closest('button');
  setTimeout(()=>{clicked=null},0);
 },true);
 function load(){
  loaded=localStorage.getItem(JOURNAL);
  if(loaded!==null){
   const data=parseStored(loaded,read);epoch=data.epoch;base=data.progress;
  }else{
   epoch='';sourceKey=keys.find(k=>localStorage.getItem(k)!==null);
   sourceRaw=sourceKey?localStorage.getItem(sourceKey):null;
   const raw=sourceKey?boundedJSON(sourceRaw):null;
   if(sourceKey&&!raw)throw Error();
   base=read(raw);
  }
  setState(structuredClone(base));
 }
 function warning(){
  $('#status').textContent='Прогресс недоступен. Старые данные не заменены. Откройте «Мои данные» для восстановления из копии.';
 }
 try{load()}catch{blocked=true;base=read(null);setState(structuredClone(base));warning()}
 // При перезагрузке старой вкладки её адрес не должен восстановить
 // прежнюю закладку поверх свежего импорта или после сброса.
 let staleReload=false;
 try{
  receipt=sessionStorage.getItem(rescueKey);
  const previous=sessionStorage.getItem(openGeneration);
  const navigation=performance.getEntriesByType('navigation')[0]?.type;
  if(!blocked&&previous!==null&&previous!==epoch&&['reload','back_forward'].includes(navigation)){
   const route=routeFor(location.hash,model);
   if(['lesson','intro','extra','case','proof','later','repeat','recall','capstone'].includes(route.page)){
    history.replaceState(null,'',route.page==='lesson'?'#view/'+encodeURIComponent(route.id):'#');
    staleReload=true;
   }
  }
 }catch{}
 function rejected(e){
  if(failed)return;
  failed=true;blocked=true;
  const msg=e instanceof Conflict?'В другой вкладке изменился этот ответ, был сброс или импорт.':'Браузер не смог сохранить запись. Проверьте свободное место и доступ к данным сайта.';
  const target=document.createElement('div');
  target.className='feedback wrong';target.tabIndex=-1;target.id='rejected55';target.setAttribute('role','alert');
  target.innerHTML='<h1>Ответ не записан. Зачёта нет.</h1><p></p><p>Уже сохранённые ответы не изменены. Сначала сохраните текст ниже, затем загрузите свежую версию журнала.</p>';
  target.querySelector('p').textContent=msg;
  if(!savedDraft)target.insertAdjacentHTML('beforeend','<p>Черновик доступен только до обновления страницы.</p>');
  const reload=document.createElement('button');reload.type='button';reload.textContent='Загрузить журнал заново';
  reload.onclick=()=>location.reload();
  main.replaceChildren(target,draftLink(latestDraft),reload);
  target.focus();window.scrollTo(0,0);
 }
 function save(){
  if(failed)return false;
  const before=base,next=structuredClone(getState());
  // До окончания записи остаётся отдельный текст, который никогда не
  // попадёт обратно в журнал при сбросе, импорте или перезагрузке.
  if(blocked&&!clicked&&!document.activeElement?.closest('main input,main textarea,main button,main select'))return false;
  const draft=emergencyDraft(clicked);
  if(!pending||draft.input){
   latestDraft=(receipt?receipt+'\n\n⋯\n\n':'')+draft.text;
   savedDraft=remember(latestDraft);
  }
  if(blocked){queueMicrotask(()=>rejected(new Error()));return false}
  base=next;
  pending++;main.setAttribute('aria-busy','true');
  tail=tail.then(()=>exclusive(()=>{
   if(!failed)loaded=commit(localStorage,epoch,before,next,read,priorIsFresh);
  })).catch(rejected).finally(()=>{
   if(!--pending){
    main.removeAttribute('aria-busy');
    if(!failed){if(receipt)remember(receipt);else forget()}
   }
  });
  return true;
 }
 window.addEventListener('beforeunload',e=>{
  if(pending||failed&&!savedDraft){e.preventDefault();e.returnValue=true}
 });
 const select=$('#scope55'),agree=$('#agree55'),action=$('#reset55'),detail=$('#reset-detail55');
 function option(parent,value,text){
  const item=document.createElement('option');item.value=value;item.textContent=text;parent.append(item);
 }
 function group(name){
  const list=document.createElement('optgroup');list.label=name;select.append(list);return list;
 }
 option(select,'','Выберите, что сбросить');
 option(select,'intro','Введение · 00.1–00.8');
 const bySection=group('Раздел вместе с итоговой работой');
 for(const s of sections)option(bySection,'section/'+s.id,model.sectionTitles[s.id]);
 const byLesson=group('Один урок');
 model.path.forEach((l,i)=>option(byLesson,'lesson/'+l.id,(i+1)+'. '+title(l.id)));
 option(select,'all','Весь курс, включая введение');
 function describe(){
  agree.checked=false;action.disabled=true;agree.disabled=!select.value;
  const [kind,id]=select.value.split('/');
  const amount=model.path.filter(l=>l.sectionId===id).length;
  const note={
   intro:'Удалятся только закладка и все попытки введения. Уроки и их результаты сохранятся.',
   lesson:'Удалятся ответы, черновики, история, отметки помощи, зачёт и повторения этого урока. Его закладка исчезнет. Итоговая работа раздела и остальные уроки сохранятся.',
   section:'Удалятся все работы, архивы ответов, черновики, отметки помощи, зачёты и повторения раздела ('+amount+' ур.), его закладка и итоговая работа. Введение, другие разделы и отдельная дополнительная практика сохранятся.',
   all:'Удалятся обе закладки, все результаты и история маршрута, введение, 170 уроков, черновики, архивы ответов, отметки помощи, повторения, факультативы, дополнительная практика и итоговые работы.'
  };
  detail.textContent=select.value?select.selectedOptions[0].textContent+'. '+note[kind]+' Тема, отдельный справочник и другие курсы сохранятся. Вернуть удалённое можно из копии.':'';
 }
 function cancel(){
  select.value='';describe();
 }
 select.onchange=describe;
 agree.onchange=()=>action.disabled=!agree.checked||!select.value;
 $('#cancel55').onclick=()=>{cancel();report('Сброс отменён. Записи сохранены.')};
 async function install(progress,expected,setting){
  const generation=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  await exclusive(()=>{
   if(pending||failed||loaded!==expected)throw new Conflict();
   loaded=replace(localStorage,expected,progress,generation,priorIsFresh,setting);
   epoch=generation;base=progress;blocked=false;
   setState(structuredClone(base));
  });
  if(setting)theme(setting==='dark');
  cancel();$('#status').textContent='';
 }
 function refused(e){
  report(e instanceof Conflict?'В другой вкладке изменился журнал. Ничего не заменено. Обновите страницу и проверьте свежие записи.':'Не удалось записать изменения. Проверьте разрешение на хранение данных и свободное место. Журнал не заменён.');
  cancel();
 }
 action.onclick=async()=>{
  if(!select.value||!agree.checked||action.disabled)return;
  const scope=select.value,expected=loaded;
  if(!confirm('Сбросить прогресс? '+detail.textContent)){cancel();report('Сброс отменён.');return}
  action.disabled=true;
  try{
   if(blocked)throw Error();
   const fresh=expected===null?base:parseStored(expected,read).progress;
   await install(resetProgress(fresh,scope,model,()=>read(null)),expected);
   redraw();report('Выбранный прогресс сброшен.');
  }catch(e){refused(e)}
 };
 $('#export').onclick=async()=>{
  await tail;
  try{
   if(failed||blocked)throw Error();
   const raw=localStorage.getItem(JOURNAL);
   if(raw===null&&(loaded!==null||!priorIsFresh()))throw new Conflict();
   const current=raw===null?base:parseStored(raw,read).progress;
   const setting=localStorage.getItem(THEME)==='dark'?'dark':'light';
   const text=JSON.stringify(backupFile(current,setting));
   parseFile(text,read);
   download(text,'БАЗА-Русский-5.6.json');
   report('Копия маршрута подготовлена. Проверьте файл в загрузках.');
  }catch{report('Не удалось выгрузить журнал. Проверьте доступ к данным браузера.')}
 };
 $('#import').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const expected=loaded;
  let next;
  try{
   if(file.size>12000000)throw Error();
   next=parseFile(await file.text(),read);
  }catch{report('Копия повреждена или создана для другого курса. Текущие записи сохранены.');return}
  if(!next.theme){
   // Старые файлы этих областей не содержат.
   const original=expected===null||blocked?base:parseStored(expected,read).progress;
   next.progress.intro=original.intro;next.progress.mentor=original.mentor;
  }
  const impact=next.theme?'Введение, отметки помощи спутников и тема будут взяты из файла.':'Текущее введение, отметки помощи спутников и тема сохранятся.';
  if(location.hash!=='#data'||!confirm('Заменить записи маршрута, включая черновики и зачёты, данными из файла? '+impact+' Справочник не изменится. Сначала сохраните копию текущих записей.')){
   report('Восстановление отменено.');return;
  }
  try{await install(next.progress,expected,next.theme);redraw();report('Прогресс восстановлен.')}
  catch(err){refused(err)}
 };
 document.addEventListener('click',event=>{
  if(event.target.closest?.('[data-open-reset]'))openReset=true;
 });
 function beforeRender(){
  if(failed){location.reload();return false}
  if(!pending&&!blocked){
   // Читаем результат слияния заново перед сменой экрана, даже если
   // последнюю запись сделала эта же вкладка.
   try{load()}catch{blocked=true;warning()}
  }
  return true;
 }
 function afterRender(page){
  if(!blocked)try{sessionStorage.setItem(openGeneration,epoch)}catch{}
  if(staleReload){
   main.insertAdjacentHTML('afterbegin','<p class="feedback" role="status">Журнал заменён или сброшен в другой вкладке. Текущая закладка сохранена.</p>');
   staleReload=false;
  }
  cancel();
  if(page==='home'||page==='journal')main.insertAdjacentHTML('beforeend','<div class="links54 reset-link55"><a class="quiet" href="#data" data-open-reset>Сбросить прогресс</a></div>');
  if(page==='data'){
   $('#export').disabled=blocked;
   select.disabled=blocked;
   if(openReset){openReset=false;select.focus();select.scrollIntoView({block:'center'})}
  }else message.textContent='';
  if(blocked)main.insertAdjacentHTML('afterbegin','<p class="feedback wrong" role="alert">Запись недоступна. Данные в браузере не заменены. <a href="#data">Восстановить копию</a></p>');
  if(receipt){
   const aside=draftLink(receipt),dismiss=document.createElement('button');
   dismiss.type='button';dismiss.textContent='Убрать черновик';
   dismiss.onclick=()=>{if(confirm('Удалить только черновик этой вкладки?')){receipt=null;forget();aside.remove()}};
   aside.querySelector('.backup-controls').append(dismiss);main.prepend(aside);
  }
 }
 const afterSave=fn=>tail.then(()=>{if(!failed)fn()});
 // Старая закладка может совпасть с открытым уроком. Даже в этом
 // случае при первом входе в занятие надо перенести прежний журнал.
 const needsMigration=()=>!blocked&&loaded===null&&!!sourceKey;
 return {save,beforeRender,afterRender,afterSave,needsMigration};
}
