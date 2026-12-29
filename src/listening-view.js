import {play,stopClip,chip} from './sound-view.js';
import {scenes,newScenes,parts,allParts} from './core/hearing.js';
import {tracks} from './core/tracks.js';
import {track} from './core/ear.js';
import {esc} from './workshop-view.js';
const btn=(args,label)=>'<button type="button" class="quiet" '+args+'>'+esc(label)+'</button>';
const hints={90:'Юля рисует. В начале имени [й’] и [у].',91:'Люба рисует. В начале [л’] и [у].',92:'Мишка спит. В начале [м’].',93:'Мышка спит. В начале [м].',98:'Нам ску́[ш]но.',99:'Всё то́[ч’]но.',100:'То́рты на столе́.',101:'Телефо́н звони́т.',104:'Наш сад. На конце слышен [т].',105:'Наши сады́. Перед гласным слышен [д].',113:'Зайка. В начале [з].',114:'Сайка. В начале [с].',115:'Света мо́ет раму.',116:'Вера поёт.',117:'Вода́.',118:'Во́ды.'};
const text=(i,step)=>esc(hints[i]??tracks[track(i)][0]);
const label=['А','Б'];
const status=(text,ok,first)=>text?'С текстовой опорой':ok?(first?'Без подписи с первой попытки':'После исправления'):'Попробуйте ещё раз';
const controls=(done,hint,ready)=>'<div class="try-buttons">'+btn('data-speed aria-pressed="false"','Медленнее')+(!done&&!hint?btn('data-text','Открыть текст вместо звука'):'')+'</div>'+
 (!ready?'<p class="subtle" role="status">Прослушайте до конца или воспользуйтесь текстом. Результаты учитываются отдельно.</p>':'');
function audioControls(host,item,draw,heard,save){
 const one=s=>host.querySelector(s);let slow=false;
 const speed=one('[data-speed]');
 speed.onclick=()=>{slow=!slow;speed.textContent=slow?'Следующий запуск · 0,82×':'Медленнее';speed.setAttribute('aria-pressed',String(slow))};
 if(one('[data-text]'))one('[data-text]').onclick=()=>{stopClip();item.text=true;save();draw()};
 host.querySelectorAll('[data-audio]').forEach(b=>b.onclick=()=>play(b,slow,k=>{
  if(heard(k)){save();draw();one('[data-audio="'+k+'"]')?.focus({preventScroll:true})}
 }));
}
export function listenPair(host,n,x,save){
 const run=x.listening??(x.listening=newScenes(n)),ch=scenes[n];
 let index=run.findIndex((r,i)=>r.answer!==ch[i][0]);if(index<0)index=run.length-1;
 const one=s=>host.querySelector(s);
 function draw(){
  const r=run[index],[a,b,q,why]=ch[index],pair=r.flip?[b,a]:[a,b],ready=r.text||r.heard.length===2,ok=a===r.answer;
  host.innerHTML='<span class="clip-report subtle" role="status"></span><p class="label">Слух и смысл · '+(index+1)+' из '+run.length+'</p><h2 tabindex="-1">'+esc(q)+'</h2>'+
   '<div class="samples">'+pair.map((k,j)=>chip(k,'Дубль '+label[j]+(r.heard.includes(k)?' ✓':''))).join('')+'</div>'+controls(ok,r.text,ready)+
   (r.text||ok?'<div class="ear-forecast">'+pair.map((k,j)=>'<p><b>'+label[j]+'</b> · '+text(k)+'</p>').join('')+'</div>':'')+
   (ready?'<div class="try-buttons">'+pair.map((k,j)=>btn('data-duo="'+k+'" aria-pressed="'+(r.answer===k)+'" '+(ok?'disabled':''),'Выбрать '+label[j])).join('')+'</div>':'')+
   (r.answer!==null?'<div class="feedback '+(ok?'right':'wrong')+'" role="status"><b>'+(ok?'Верно. '+status(r.text,true,r.first===a):'Ещё раз. '+nudges[n][index])+'</b>'+(ok?'<p>'+esc(why)+'</p>':'')+'</div>':'')+
   (index>0?btn('data-prev','Первое сравнение'):'')+
   (ok&&index+1<run.length?btn('data-next-sound','Сменить пример →'):'')+
   (ok&&index+1===run.length?'<p class="subtle">Повторите одну фразу вслух, изменив смысл. Сравните с диктором. Учебник не оценивает голос.</p>':'');
  const exposure=()=>{
   if((r.text||r.answer===a)&&n===169&&x.transfer&&!x.transfer.first)x.transfer.hint=true;
   const pack=x.inquiry?.proof;
   if(pack&&!pack.first&&(r.text||r.answer===a)&&((n===11&&index===1)||(n===13&&index===0)))pack.written=true;
   return save();
  };
  audioControls(host,r,draw,k=>{if(r.heard.includes(k))return false;r.heard.push(k);return true},exposure);
  for(const el of host.querySelectorAll('[data-duo]'))el.onclick=()=>{
   if(!ready||ok)return;
   stopClip();r.answer=+el.dataset.duo;r.first??=r.answer;exposure();draw();one('[data-duo="'+r.answer+'"]')?.focus({preventScroll:true})
  };
  for(const s of ['[data-prev]','[data-next-sound]'])if(one(s))one(s).onclick=()=>{stopClip();index=1-index;draw();one('h2').focus()};
 }
 draw();
}
const nudges={
 2:['Прислушайтесь к короткой остановке после «ты».','Сравните самые первые слова. Кто говорит о себе?'],
 7:['Кто словом «разве» выдаёт своё ожидание?','К кому обращено первое слово?'],
 9:['Протяните начало имени. За каким согласным следует [у]?','Слушайте до гласного под ударением. Важен порядок двух звуков.'],
 10:['Протяните первый слог. В каком случае язык ближе к нёбу?','Положите пальцы на горло и по очереди протяните [з] и [с]. Где нет вибрации?'],
 11:['Речь о месте или цене? Как произносится «стоя́ть» в форме третьего лица?','Произнесите конец обеих фраз. Какой гласный тянется дольше?'],
 12:['Проверяйте звук прямо перед паузой.','Найдите форму с гласным сразу после сомнительного согласного.'],
 13:['Перед [н] попробуйте услышать длительный шум [ш].','Сравните начало сочетания. Нужен короткий [ч’], как в «чай».'],
 14:['Произнесите только первое слово каждого дубля. На каком слоге выделен гласный?','Замените слово сочетанием «целебные источники». Выберите форму с ударным о.'],
 169:['Запишите отдельно момент окончания посадки и момент отправления.']
};
export function mountListeningExam(host,x,save){
 const arr=x.parts??(x.parts=parts.map(()=>({heard:false,text:false,first:null,answer:null})));
 let i=arr.findIndex((r,k)=>r.answer!==parts[k][3]);if(i<0)i=0;
 const one=s=>host.querySelector(s);
 function draw(){
  const [id,question,options,key,why]=parts[i],r=arr[i],ready=r.heard||r.text,ok=r.answer===key;
  host.innerHTML='<span class="clip-report subtle" role="status"></span><p class="label">Связная речь · '+(i+1)+' из '+parts.length+'</p><h2 tabindex="-1">'+esc(question)+'</h2><div class="samples">'+chip(id,'Слушать фразу')+'</div>'+
   controls(ok,r.text,ready)+(r.text||ok?'<p class="caption">'+text(id,i)+'</p>':'')+
   (ready?'<div class="try-choices">'+options.map((s,j)=>btn('data-piece="'+j+'" aria-pressed="'+(j===r.answer)+'" '+(ok?'disabled':''),s)).join('')+'</div>':'')+
   (r.answer!==null?'<div role="status" class="feedback '+(ok?'right':'wrong')+'"><b>'+(ok?'Верно. '+status(r.text,true,r.first===key):'Проверьте выбор.')+'</b><p>'+esc(why)+'</p></div>':'')+
   (allParts(x)?'<p class="completed">Шесть решений проверены. Без подписи с первого раза — '+arr.filter((r,j)=>!r.text&&r.first===parts[j][3]).length+'. Теперь запишите реплику для человека, который не видел исходный текст, и прочитайте её вслух.</p>':'')+
   '<div class="try-buttons">'+(i?btn('data-back','Назад'):'')+(ok&&i+1<parts.length?btn('data-forth','Следующая задача →'):'')+'</div>';
  audioControls(host,r,draw,()=>{if(r.heard)return false;r.heard=true;return true},save);
  host.querySelectorAll('[data-piece]').forEach(b=>b.onclick=()=>{if(!ready||ok)return;stopClip();r.answer=+b.dataset.piece;r.first??=r.answer;save();draw()});
  for(const [tag,v] of [['[data-back]',-1],['[data-forth]',1]])if(one(tag))one(tag).onclick=()=>{stopClip();i+=v;draw();one('h2').focus()};
 }
 draw();
}
