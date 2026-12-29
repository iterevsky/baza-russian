import {chip,play} from './sound-view.js';
import {esc} from './workshop-view.js';
import {transfer,newTransfer,readTransfer,markTransfer,transferDone,maxTransferLength} from './core/transfer.js';

function outcome(id,s){
 const t=transfer[id];
 if(!s.checked)return '';
 const count=s.draft.filter((v,i)=>markTransfer(id,i,v).ok).length;
 if(count<t.fields.length)return '<p>Верно '+count+' из '+t.fields.length+'. Исправьте отмеченные строки и проверьте снова.</p>';
 const label=t.hideStory&&!s.played&&!s.hint&&!s.shown?'Без подтверждённого прослушивания':s.shown?'По образцу':s.hint?'С подсказкой':s.first.some((v,i)=>!markTransfer(id,i,v).ok)?'После исправления':'С первой попытки';
 return '<p class="feedback right"><b>'+label+'.</b> Все ответы верны.</p>'+
  '<p class="coach56"><b>Базье</b> Объясните своими словами. '+esc(t.ask)+'</p>'+
  '<details class="notes"><summary>Сверить объяснение</summary><p>'+esc(t.why)+'</p></details>';
}
function result(id,s,i){
 const current=s.draft[i], old=s.first?.[i];
 const r=s.checked?markTransfer(id,i,current):null;
 return (old&&old!==current?'<span class="subtle">Первая попытка — «'+esc(old)+'».</span> ':'')+
  (r?'<span class="'+(r.ok?'correct':'incorrect')+'">'+(r.ok?'':'<b>Проверьте ответ.</b> ')+esc(r.message)+'</span>':'');
}

function displayFields(t){
 const list=t.fields.map((f,i)=>[f,i]);
 return ['осталась','оденьте'].includes(t.fields[0].answer)?list.reverse():list;
}
function sample(t){
 return '<b>Образец для сравнения</b><ol>'+displayFields(t).map(([f])=>'<li>'+esc(f.label)+' — '+esc(f.answer)+'</li>').join('')+'</ol>Сопоставьте с первой попыткой. Исправьте ответы самостоятельно.';
}
export function transferHTML(id,x){
 if(!Object.hasOwn(transfer,id))return '';
 const t=transfer[id],s=readTransfer(id,x.transfer)??newTransfer(id),done=transferDone(id,s);
 return '<section class="exercise" id="transfer-task" aria-labelledby="transfer-heading">'+
  '<h3 id="transfer-heading">'+esc(t.title)+'</h3>'+
  (t.hideStory?'<div class="examples-play">'+chip(87,'Прослушать объявление')+'</div><p id="player-info" role="status"></p>':'')+
  '<p id="transfer-story" '+(t.hideStory?'hidden':'')+'>'+esc(t.story)+'</p>'+
  (t.hideStory?'<button id="transfer-hide" type="button" class="quiet" aria-expanded="false" aria-controls="transfer-story">Показать объявление</button>':'')+
  '<form id="transfer-form" autocomplete="off"><p class="subtle">Проверяем только ответы в полях. '+(id==='ru.stylistics.author-voice.foundation'?'В реплике сохраните знак в конце.':'Регистр и точка в конце не влияют на результат.')+'</p>'+
  displayFields(t).map(([f,i])=>'<label for="transfer-in-'+i+'">'+esc(f.label)+'</label>'+
   '<input id="transfer-in-'+i+'" type="text" required maxlength="'+maxTransferLength+'" spellcheck="false" value="'+esc(s.draft[i])+'" aria-describedby="transfer-msg-'+i+'" '+
   (done?'readonly':s.checked&&!markTransfer(id,i,s.draft[i]).ok?'aria-invalid="true"':'')+'>'+
   '<p id="transfer-msg-'+i+'" class="transfer-msg">'+result(id,s,i)+'</p>').join('')+
  '<div class="transfer-buttons" id="transfer-controls"'+(done?' hidden':'')+'>'+
  '<button class="primary" type="submit">Проверить ответы</button>'+
  '<button id="transfer-hint-btn" class="quiet" type="button" aria-controls="transfer-hint"'+(s.hint?' hidden':'')+'>Подсказка Базье</button>'+
  '<button id="transfer-show-btn" class="quiet" type="button" aria-controls="transfer-show"'+(s.shown||!s.first?' hidden':'')+'>Сравнить с образцом</button></div>'+
  '<p id="transfer-hint" tabindex="-1"'+(s.hint?'':' hidden')+'>'+esc(t.hint)+'</p>'+
  '<div id="transfer-show" tabindex="-1"'+(s.shown?'':' hidden')+'>'+(s.shown?sample(t):'')+'</div>'+
  '<div id="transfer-outcome" role="status" tabindex="-1">'+outcome(id,s)+'</div></form></section>';
}

export function bindTransfer(id,x,save){
 if(!Object.hasOwn(transfer,id))return;
 const by=name=>document.getElementById('transfer-'+name);
 const form=by('form');
 if(!form)return;
 const s=readTransfer(id,x.transfer)??newTransfer(id);
 x.transfer=s;
 const commit=()=>{x.transfer=s;save();};
 const inputs=s.draft.map((_,i)=>by('in-'+i));
 const hide=by('hide');
 if(hide){
  const audio=document.querySelector('#transfer-task [data-audio]');
  audio.onclick=()=>play(audio,false,()=>{if(!s.first){s.played=true;commit()}});
 }
 if(hide)hide.onclick=()=>{
  const story=by('story');
  story.hidden=!story.hidden;if(!story.hidden){if(!s.first)s.hint=true;if(x.listening?.[0]&&x.listening[0].first===null)x.listening[0].text=true;commit()}
  hide.textContent=story.hidden?'Показать объявление':'Скрыть объявление';
  hide.setAttribute('aria-expanded',String(!story.hidden));
 };
 for(const [button,key] of [['hint','hint'],['show','shown']]){
  by(button+'-btn').onclick=()=>{
   s[key]=true;if(hide&&x.listening?.[0]?.first===null)x.listening[0].text=true;
   if(key==='shown')by('show').innerHTML=sample(transfer[id]);
   by(button+'-btn').hidden=true;
   by(button).hidden=false;
   by(button).focus();
   commit();
  };
 }
 inputs.forEach((input,i)=>{
  input.oninput=()=>{
   input.setCustomValidity(input.value.trim()?'':'Введите ответ.');
   s.draft[i]=input.value;
   s.checked=false;
   by('msg-'+i).innerHTML=result(id,s,i);
   input.removeAttribute('aria-invalid');
   by('outcome').textContent='';
   commit();
  };
 });
 form.onsubmit=e=>{
  e.preventDefault();
  s.draft=inputs.map(input=>input.value.trim());
  if(s.draft.some(v=>!v))return;
  if(hide&&!s.first){
   const duo=x.listening?.[0];
   if(duo?.text||duo?.answer===88)s.hint=true;
   s.played=!!(s.played||duo?.heard.includes(87));
  }
  s.first??=[...s.draft];
  s.checked=true;
  const done=transferDone(id,s);
  inputs.forEach((input,i)=>{
   input.value=s.draft[i];
   input.readOnly=done;
   input.setAttribute('aria-invalid',String(!markTransfer(id,i,s.draft[i]).ok));
   by('msg-'+i).innerHTML=result(id,s,i);
  });
  by('controls').hidden=done;
  by('show-btn').hidden=s.shown;
  by('outcome').innerHTML=outcome(id,s);
  (done?by('outcome'):form.querySelector('[aria-invalid=true]')).focus();
  commit();
 };
}
