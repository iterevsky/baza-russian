// Переходы просмотра не меняют учебную закладку. В адрес попадает только
// имя поля или ключ опубликованной словарной статьи, а не произвольный ввод.
import * as reading from './first-reading.js';
import {esc} from './workshop-view.js';
import {normal,searchPhrase} from './core/atlas.js';
import {sideURL} from './core/walk.js';

const own=(obj,k)=>obj&&Object.hasOwn(obj,k);
const view=id=>sideURL('view',id);
const article=(field,label,text)=>({field,label,text});
function passages(model,id){
 const t=model.book[id],n=model.lessons.get(id)?.number;
 const [goal,example,steps,rule]=reading.parallel[n]??[t.goal,t.example,t.steps,reading.ending?.[n]??t.rule];
 return [
  article('rule','Правило',rule),
  article('terms','Понятия',reading.terms?.[n]),
  article('example','Пример',example),
  ...steps.map((text,i)=>article('step-'+i,'Разбор · шаг '+(i+1),text)),
  article('fact','Из истории слова',model.facts?.[id]?.text),
  article('memory','Как запомнить',model.memory?.[id]?.memory),
  article('goal','Цель урока',goal)
 ].filter(p=>p.text);
}
export function passageIndex(model,id){
 return normal(passages(model,id).map(p=>p.text).join(' '));
}
function dictionary(id,key,aliases,hints){
 if(!own(hints,key)||!own(aliases,key)||!aliases[key].includes(id))return;
 return article('hint-'+key,'Словарная подсказка',hints[key]);
}
export function passageFor(model,id,field,aliases,hints){
 if(field.startsWith('hint-'))return dictionary(id,field.slice(5),aliases,hints);
 return passages(model,id).find(p=>p.field===field);
}
export function matchPassage(model,id,key,aliases,hints){
 const tip=dictionary(id,key,aliases,hints);
 if(tip)return tip;
 const phrase=searchPhrase(key).replace(/^(?:как пишется|как правильно|когда ставить|когда ставится) /u,'');
 if(!phrase||/^\d+$/.test(phrase))return;
 const entries=passages(model,id);
 const has=(s,w)=>(' '+s+' ').includes(' '+w+' ');
 const exact=entries.find(p=>has(normal(p.text),phrase));
 if(exact)return exact;
 // Формы слов «согласование» / «при согласовании» и т. п.
 const words=phrase.split(' ').filter(w=>w.length>2).map(w=>w.replace(/(ени|ани)[еяию]$/u,'$1'));
 if(words.length){
  const near=entries.find(p=>words.every(w=>normal(p.text).includes(w)));
  if(near)return near;
 }
 // Тематическая отсылка в авторском указателе может вести к главе
 // без буквального совпадения. Не называем это найденной цитатой.
 if(own(aliases,key)&&aliases[key].includes(id))return entries.find(p=>p.field==='goal');
}
export function resultHTML(r,key,model,aliases,hints,title,pill){
 const core=model.lessons.get(r.id);
 const type=core?'Урок '+core.number:r.kind==='extra'?'Факультатив':'Дополнительная практика';
 const found=matchPassage(model,r.id,key,aliases,hints);
 const url=(core?view(r.id):sideURL(r.kind,r.id))+(found?'/'+encodeURIComponent(found.field):'');
 const heading=title(r.id);
 return '<li><a data-result href="'+esc(url)+'"><small>'+type+(found?' · '+esc(found.label):'')+'</small>'+
  (found?'<strong>'+esc(found.text)+'</strong><small>Тема · '+esc(heading)+'</small>':'<strong>'+esc(heading)+'</strong>')+
  '</a>'+pill(r.id)+'</li>';
}
export function passageHTML(route,model,aliases,hints){
 if(!route.fragment)return '';
 const p=passageFor(model,route.id,route.fragment,aliases,hints);
 return '<aside class="passage55" id="found-passage" tabindex="-1" aria-label="Фрагмент из поиска">'+
  (p?'<b>'+esc(p.label)+'</b><p>'+esc(p.text)+'</p>':'<p>Этот фрагмент больше недоступен. Ниже открыт сам урок.</p>')+
  '</aside>';
}
export function adjacentHTML(path,n,title){
 const link=(index,caption)=>{
  const row=path[index];
  if(!row)return '';
  return '<a href="'+view(row.id)+'"><b>'+caption+' · '+(index+1)+'</b><span>'+esc(title(row.id))+'</span></a>';
 };
 return '<nav class="adjacent55" aria-label="Соседние уроки"><p>Просмотр без переноса закладки</p><div>'+
  link(n-2,'Предыдущий урок')+link(n,'Следующий урок')+'</div></nav>';
}
