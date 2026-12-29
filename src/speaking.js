import {esc} from './workshop-view.js';
import {play,stopClip,chip} from './sound-view.js';
// Необязательная локальная запись. Поток закрывается при уходе со страницы.
const tasks={
 2:[83,84,'Ты забрал посылку вчера?','Сначала уточните, кто забрал посылку, затем уточните день.','Какие два ответа подсказывает ваша интонация? Попробуйте сохранить слова и сократить паузу.'],
 7:[85,86,'Файл отправлен?','Спросите сначала без упрёка, затем с удивлением из-за задержки.','Удалось ли передать ожидание сроков без слов «разве до сих пор»?'],
 9:[90,91,'Юля рисует. Люба рисует.','Скажите только начало каждого имени, затем обе фразы целиком.','В «Люба» после мягкого согласного сразу идёт гласный. В «Юля» перед первым гласным слышно короткое [й’].'],
 10:[92,93,'Мишка спит. Мышка спит.','Сомкните губы. Протяните первый согласный и, сохраняя голос, поднимите среднюю часть языка для мягкого согласного.','Услышит ли слушатель, кто уснул? При смене [м] и [м’] ощущение голоса должно сохраниться.'],
 11:[94,95,'Сколько стоит билет? У двери стоит чемодан.','Задайте вопрос о цене и опишите место. Выделите нужный слог в каждом слове «стоит».','Сравните со слогами в образцах. В первом случае ударение на о, во втором — на и.'],
 12:[96,97,'Вижу луг. На лугу пасутся козы.','В первой фразе остановитесь после «луг». Во второй проверьте согласный перед гласным.','Сравните конечный [к] и [г] перед [у]. Объясните, какую из этих позиций вы выбрали бы для проверки написания.'],
 13:[109,110,'Новая булочная.','Прочтите вывеску дважды. Сначала произнесите [шн], затем [ч’н].','Удержите ударение на у. Меняется только группа согласных. Какую единственную надпись вы оставите на вывеске?'],
 14:[100,101,'Торты на столе. Телефон звонит.','Назовите угощение и скажите, что делает телефон. Сохраните в каждой форме словарное ударение.','Сначала послушайте своё произношение, затем включите образцы. Найдите ударный слог в словах «торты» и «звонит».'],
 169:[87,88,'Своими словами повторите объявление для пассажиров одного из рейсов.','Сначала назовите рейс и платформу. Затем время окончания посадки. Закончите временем отправления.','Можно ли по вашей записи успеть на посадку? Сопоставьте три факта с объявлением.'],
 exam:[108,89,'Юля, закрой люк. Введи код. Я позвоню.','Произнесите инструкцию так, чтобы было понятно, кого просят, что сделать и кто позвонит.','Проверьте начало имени и слова «люк», конец слова «код» перед паузой и ударение в глаголе «позвоню».']
};
let leave=()=>{};
export function closeSpeaking(){leave();leave=()=>{}}
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',closeSpeaking);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)closeSpeaking()});
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-step],[data-study],[data-review],[data-return],[data-forward],[data-go]'))closeSpeaking()
 });
}
export function addSpeaking(host,n){
 const [left,right,phrase,cue,checks]=tasks[n];
 const root=document.createElement('details');root.className='notes speaking52';
 root.innerHTML='<summary>Сравнить свой голос с диктором</summary><p>'+esc(cue)+'</p><p class="phrase">'+esc(phrase)+'</p>'+
  '<p class="subtle">Можно просто прочитать вслух. По кнопке браузер запросит доступ к микрофону, если он ещё не разрешён. Запись длится до 20 секунд, остаётся в памяти вкладки, не отправляется и не попадает в прогресс. При сворачивании этого блока запись удалится.</p>'+
  '<div class="try-buttons"><button class="primary take" type="button">Записать себя</button><button class="quiet erase" type="button" hidden>Удалить запись</button></div>'+
  '<p class="subtle clip-report" role="status"></p><audio controls hidden></audio><div class="examples-play">'+chip(left,n==='exam'?'Юля и люк':'Образец 1')+chip(right,n==='exam'?'Код и кот':'Образец 2')+'</div><p>'+esc(checks)+'</p><p class="subtle">Это сравнение на слух. Автоматической оценки голоса нет.</p>';
 host.append(root);
 const one=s=>root.querySelector(s),start=one('.take'),erase=one('.erase'),audio=one('audio'),report=one('.clip-report');
 let stream,rec,url,timer,seq=0;
 function off(){clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());stream=null}
 function dispose(){
  seq++;
  if(rec&&rec.state!=='inactive')rec.stop();
  rec=null;off();audio.pause();audio.hidden=true;
  if(url){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url=null}
  erase.hidden=true;start.textContent='Записать себя';start.disabled=false;report.textContent='';
 }
 const blocked=()=>{dispose();report.textContent='Запись недоступна. Прочтите фразу вслух и сравните с образцами.'};
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){start.hidden=true;blocked()}
 erase.onclick=dispose;
 audio.onplay=()=>stopClip();
 root.ontoggle=()=>{if(!root.open)dispose()};
 root.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>{
  if(stream){report.textContent='Сначала остановите запись.';return}
  audio.pause();play(b,false,()=>{});
 });
 leave=dispose;
 start.onclick=async()=>{
  if(rec?.state==='recording'){rec.stop();off();return}
  stopClip();dispose();leave=dispose;
  const token=seq;start.disabled=true;report.textContent='Ожидаем разрешения микрофона…';
  try{
   const mic=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(token!==seq||!root.isConnected||!root.open||!root.getClientRects().length){mic.getTracks().forEach(t=>t.stop());return}
   stream=mic;rec=new MediaRecorder(stream);
   const parts=[],type=rec.mimeType;
   rec.ondataavailable=e=>{if(token===seq&&e.data.size)parts.push(e.data)};
   rec.onerror=()=>{if(token===seq)blocked()};
   rec.onstop=()=>{
    if(token!==seq)return;
    off();
    if(!parts.length){blocked();return}
    url=URL.createObjectURL(new Blob(parts,{type:type||parts[0].type}));
    audio.src=url;audio.hidden=false;erase.hidden=false;start.textContent='Записать заново';
    report.textContent='Запись готова. Прослушайте себя и сравните с диктором.';
   };
   rec.start();report.textContent='Идёт запись · до 20 секунд';start.disabled=false;start.textContent='Остановить';
   timer=setTimeout(()=>{if(rec?.state==='recording'){rec.stop();off()}},20000);
  }catch{if(token===seq)blocked()}
 };
}
