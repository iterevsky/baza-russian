import {esc} from './workshop-view.js';
import {contents,completedIntro,introPath} from './preface.js';
import {courseArt} from './course-art.js';
const paths={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
 book:'M12 6c-3-2.5-7-2.2-10-1v14c3-1 7-1.4 10 1 3-2.4 7-2 10-1V5c-3-1.2-7-1.5-10 1v14',
 clock:'M3 5v5h5M3 10a9 9 0 1 1 2.3 8M12 7v5l3 2',
 journal:'M6 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 3v18M11 8h5m-5 4h4',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
 library:'M4 4v16M8 4v16M13 4v16M16 5l4 14',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.6 2.5c-1.2.7-1.6 1.3-1.6 2.4M12 17h.01',
 moon:'M20.8 14A9.2 9.2 0 0 1 10 3.2 9 9 0 1 0 20.8 14z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M20 4l-1.5 1.5M5.5 18.5 4 20',
 cloud:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
 arrow:'M4 12h16m-7-7 7 7-7 7',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',tick:'M4 12l5 5 11-11',
 pen:'m4 16-1 5 5-1L21 7l-4-4L4 16M14 6l4 4M12 21h9',
 idea:'M9 17h6m-5 4h4M9 17c0-4-4-4-4-8a7 7 0 0 1 14 0c0 4-4 4-4 8',
 sound:'M2 10v4M6 6v12M10 3v18m4-14v10m4-12v14m4-10v6',
 menu:'M3 6h18M3 12h18M3 18h18',
 map:'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3V6zm6-3v15m8-12v15',
 star:'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10z',
 dots:'M4 12h.5M12 12h.5M20 12h.5',
 close:'M5 5l14 14M5 19 19 5'
};
export const ico=(s,size=21)=>'<svg class="ui-icon" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[s]+'"/></svg>';
export const pad=n=>String(n).padStart(2,'0');
const num=(n,one,two,many)=>n+' '+(n%100>10&&n%100<15?many:n%10===1?one:n%10>=2&&n%10<=4?two:many);
const lessons=n=>num(n,'урок','урока','уроков');
const topics=[
 'Пишите так, чтобы собеседник понял вас с первого раза.',
 'Научитесь различать звуки и буквы, проверять ударение и произношение.',
 'Находите значимые части слова и объясняйте, как появились новые слова.',
 'Проверяйте формы слов и связывайте их друг с другом.',
 'Определяйте, кто действует и как связаны части фразы.',
 'Подбирайте проверку к конкретному месту в слове.',
 'Разбирайте связи в предложении и выбирайте знаки по смыслу.',
 'Различайте близкие по смыслу слова и выбирайте точное.',
 'Находите следы истории в привычных словах и написаниях.',
 'Учитывайте собеседника и цель разговора.',
 'Сокращайте и проясняйте текст, сохраняя авторскую интонацию.',
 'Стройте аргумент, отвечайте на возражения и проверяйте свою редакцию.'
];
const date=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const arrow=(url,label)=>'<a class="more54" href="'+url+'">'+label+ico('arrow',18)+'</a>';
export function titleBar(name,desc){
 return '<div class="top54"><div><h1>'+esc(name)+'</h1><p>'+esc(desc)+'</p></div><a class="finder54" href="#search">'+ico('search',19)+'Поиск по учебнику<kbd>/</kbd></a></div>';
}
export function shell(page,plan){
 const active=['lesson','extra','case','extras','capstone','section','program','sound'].includes(page)?'program':
 ['later','repeat','recall','reviews'].includes(page)?'reviews':page==='proof'?'journal':page;
 document.body.dataset.page=page;
 for(const link of document.querySelectorAll('[data-page-link]')){
  if(link.dataset.pageLink===active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 const count=document.querySelector('#count54');count.textContent=String(plan.today.length);count.hidden=!plan.today.length;
 const n=document.querySelector('#rail-place');
 n.innerHTML=plan.current&&plan.prev.isLast?'<a href="'+plan.current.url+'"><small>'+(plan.prev.done&&plan.prev!==plan.current?'Дальше по курсу':'Моё место')+'</small><b>Урок '+plan.current.n+ico('arrow',16)+'</b></a>':'';
}
export function menuIcons(){
 for(const el of document.querySelectorAll('[data-ico]'))el.insertAdjacentHTML('afterbegin',ico(el.dataset.ico));
}
const chapterLink=id=>'#section/'+id;
function lessonRow(l,name,current,mode=false,preview=false){
 const active=current===l.id;
 const tag=l.done?'Пройден':l.isLast&&l.started?'В работе':l.started?'Начат':active?'Начать':'';
 return '<a class="row54'+(active?' selected54':'')+'" href="'+(preview?'#view/'+encodeURIComponent(l.id):l.url)+'" '+(active?'aria-current="step"':'')+'><span class="unit54 '+(l.done?'ready54':'')+'">'+(l.done?ico('tick',19):pad(l.n))+'</span><span class="row-name54">'+esc(name)+'</span>'+(tag&&mode?'<small>'+tag+'</small>':'')+ico('next',17)+'</a>';
}
const tourButton=()=>'<button type="button" data-tour>'+ico('idea',19)+'Показать, как пользоваться</button>';
const tour=[
 ['search','Заметьте разницу','Посмотрите, как один предлог меняет смысл сообщения о встрече.'],
 ['idea','Разберитесь в причине','Сравните два решения и выясните, от чего зависит смысл.'],
 ['pen','Попробуйте сами','Запишите свой вариант и проверьте его на новой фразе.']
];
const hints=()=>tour.map(([key,t,d])=>'<div class="hint54"><i class="tint54 '+key+'">'+ico(key,20)+'</i><div><b>'+t+'</b><p>'+d+'</p></div></div>').join('');
export function homeHTML(plan,model,sections,state,title){
 const {current:c,prev,done,list,today}=plan;
 const drafts=list.filter(l=>l.started&&!l.done&&!l.isLast);
 const first=!state.last,finished=done===list.length;
 const i=sections.findIndex(s=>s.id===c.sectionId),rows=list.filter(l=>l.sectionId===c.sectionId);
 const l0=rows.findIndex(l=>l.id===c.id),at=Math.min(l0,Math.max(0,rows.length-4));
 const chapter=state.intro?.last||1;
 const through=completedIntro(state.intro)===8;
 const cta=finished?'Открыть журнал':first?(through?'К уроку 1':state.intro?.last?'Продолжить введение':'Начать самостоятельно'):prev.done&&prev!==c?'Начать следующий урок':'Продолжить урок';
 const m=state.items[c.id]?.inquiry;
 const subject=c.sectionId==='ru.phonetics'?['Слух','Прогноз','Опыт','Правило','Запись','Доводы'][m?.step]:
  [c.n===1&&!m?.startWrite?'Пример':'Свой текст','Проверка','Разбор','Практика','Итог'][m?.step];
 const resume=m&&subject?'Вы остановились на шаге «'+subject+'». '+(m.step===0&&c.n===1&&!m.startWrite?'Вернитесь к сообщению о встрече.':'Можно продолжить с этого места или выбрать другой шаг.'):'';
 const intro=first?(through?'Введение пройдено. Прочитайте сообщение о встрече и уточните, какое событие имеет в виду автор.':'Научитесь замечать двусмысленность, править чужие тексты и писать свои. Начнём с объявления об обмене книгами.'):
  finished?'Вернитесь к своим решениям и сравните первые ответы с теми, что дали спустя две недели.':c.isLast&&resume||topics[i];
 const caption=first&&!through?'Введение · 00.'+chapter:first?'Раздел 1 · Урок 1':finished?'Все уроки пройдены':'Раздел '+(i+1)+' · Урок '+c.n;
 return titleBar('Русский язык','Курс для взрослых  ·  '+sections.length+' разделов  ·  '+lessons(list.length))+
 '<section class="open54"><div class="cover-art54" aria-hidden="true">'+courseArt()+'</div><div class="open-copy54"><div class="over54"><span></span>'+caption+'</div>'+
 '<h2>'+esc(finished?'Курс завершён':first&&!through?'Как писать, чтобы вас поняли?':title(c.id))+'</h2><p>'+esc(intro)+'</p><div class="open-actions"><a class="begin54" id="'+(first&&!through?'begin00':'return55')+'" href="'+(finished?'#journal':first&&!through?introPath(chapter):c.url)+'">'+cta+ico('arrow',20)+'</a>'+(first&&!through?tourButton():'')+'</div></div></section>'+
 '<div class="links54 book-links55">'+(first&&!through?'<a class="more54" id="resume" href="'+c.url+'">Начать первый урок →</a>':'<a class="more54" href="'+introPath(chapter)+'">Вернуться к введению · 00.'+chapter+'</a>')+
 '<a href="#program">Оглавление</a></div>'+
 (drafts.length?'<a class="continue54" id="resume-work" href="'+(drafts.length===1?'#practice/'+encodeURIComponent(drafts[0].id):'#practice')+'">'+ico('pen')+'<div><small>Незавершённая практика</small><b>'+(drafts.length===1?'Продолжить · № '+drafts[0].n+' · '+esc(title(drafts[0].id)):'Выбрать задание · '+drafts.length)+'</b></div>'+ico('arrow')+'</a>':'')+contents(state.intro)+
 (today.length?'<a class="today54" href="#reviews">'+ico('clock')+'<b>Пора повторить</b> '+num(today.length,'задание','задания','заданий')+ico('next',17)+'</a>':'')+
 '<div class="under54"><section><div class="subhead54"><h2>'+(first?'Первые уроки':'Ваш раздел')+'</h2>'+arrow('#program','Весь курс')+'</div>'+
 '<div class="card54"><div class="rowtop54"><span class="over54">Раздел '+pad(i+1)+'</span><a href="'+chapterLink(c.sectionId)+'">'+esc(model.sectionTitles[c.sectionId])+ico('next',17)+'</a></div>'+
 rows.slice(at,at+4).map(l=>lessonRow(l,title(l.id),c.id)).join('')+
 '<div class="bottom54">'+arrow(chapterLink(c.sectionId),'Все уроки раздела · '+rows.length)+'</div></div></section>'+
 '<section><div class="subhead54"><h2>'+(first?'Как проходит урок':'Ваш прогресс')+'</h2></div>'+
 (first?'<div class="card54 guide54">'+hints()+arrow('#help','Помощь')+'</div>':
 '<div class="card54 guide54"><div class="counter54"><b>'+done+'</b> из '+list.length+' уроков пройдено</div><progress aria-label="Пройдено уроков" value="'+done+'" max="'+list.length+'"></progress>'+
 '<p>Завершено рассуждений — '+list.filter(l=>state.proofs[l.n]?.[0]?.time).length+'. В журнале можно сравнить ответы и исправления.</p>'+arrow('#journal','Мои работы')+
 '<hr>'+arrow('#reviews','Когда повторять')+'<hr>'+arrow('#help','Как устроен курс')+'</div>')+'</section></div>'+
 '<section class="card54 help54 destination55"><h2>От первого сообщения к собственной редакции</h2>'+
 '<p>Сначала разберём звучание и устройство слов. Затем свяжем их в предложения, проверим написание и знаки. В последних разделах будем выбирать точные слова, проверять доводы и редактировать тексты для разных читателей.</p>'+
 '<h3>Пример итоговой работы</h3><p>В расписании указано, что 6 мая в мастерской № 3 с 10:00 до 12:00 выдают заказы. В чате написали «Завтра всё можно забрать у нас».</p>'+
 '<blockquote>6 мая с 10:00 до 12:00 заберите свой заказ в мастерской № 3.</blockquote>'+
 '<p>Автор вернул точные часы и место. Дата останется понятной, даже если сообщение перешлют через несколько дней. К концу курса вы сможете самостоятельно подготовить две редакции и объяснить каждую правку.</p></section>';
}
export function programHTML(plan,sections,model,title,intro){
 return titleBar('Курс','Выберите раздел или продолжите с вашего места.')+contents(intro)+
 '<a class="continue54" href="'+plan.current.url+'">'+ico('book')+'<div><small>Урок '+plan.current.n+'</small><b>'+esc(title(plan.current.id))+'</b></div>'+ico('arrow')+'</a>'+
 '<div class="sections54">'+sections.map(({id},i)=>{
  const ls=plan.list.filter(l=>l.sectionId===id),n=ls.filter(l=>l.done).length;
  return '<a href="'+chapterLink(id)+'" class="section54 s'+(i%4)+'"><span class="unit54">'+pad(i+1)+'</span><div><b>'+esc(model.sectionTitles[id])+'</b><small>'+lessons(ls.length)+' · № '+ls[0].n+'–'+ls.at(-1).n+(n?' · Пройдено '+n:plan.current.sectionId===id?' · '+(plan.prev.isLast?'Вы здесь':'Начать здесь'):'')+'</small></div>'+ico('next',17)+'</a>';
 }).join('')+'</div><div class="links54">'+arrow('#extras','Факультативы')+arrow('#sound','Фонетика со звуком')+'</div>';
}
export function sectionHTML(plan,id,sections,model,title){
 const i=sections.findIndex(s=>s.id===id),rows=plan.list.filter(l=>l.sectionId===id);
 return '<a class="crumb54" href="#program">'+ico('back',16)+' Все разделы</a><p class="over54">Раздел '+(i+1)+' из '+sections.length+'</p>'+
 titleBar(model.sectionTitles[id],topics[i])+
 (plan.prev.isLast?'<p class="subtle">Другой урок откроется для просмотра. Чтобы перенести закладку, выберите «Заниматься здесь».</p>':'')+
 '<div class="card54">'+rows.map(l=>lessonRow(l,title(l.id),plan.current.id,true,plan.prev.isLast&&!l.isLast)).join('')+
 '<a class="row54 final54" href="#capstone/'+id+'"><span class="unit54">'+ico('pen',18)+'</span><b>Итоговая работа раздела</b>'+ico('next',17)+'</a></div>'+
 '<div class="links54">'+(id==='ru.phonetics'?arrow('#sound','Слуховые задания'):'')+(i+1<sections.length?arrow(chapterLink(sections[i+1].id),'Следующий раздел'):arrow('#program','К курсу'))+'</div>';
}
export function reviewsHTML(plan,title){
 const block=(list,due)=>'<div class="card54">'+list.map(t=>{
  const text='<span class="tint54 clock">'+ico('clock')+'</span><div><small>'+t.label+' · '+(due?'Готово к повторению':date(t.at))+'</small><b>№ '+t.n+' · '+esc(title(t.id))+'</b></div>';
  return due?'<a class="schedule54" href="'+t.url+'">'+text+ico('next',17)+'</a>':'<div class="schedule54">'+text+'</div>';
 }).join('')+'</div>';
 return titleBar('Повторение','Здесь собраны задания, к которым пора вернуться.')+
 (plan.today.length?'<h2>На сегодня</h2>'+block(plan.today,true):'<div class="card54 empty54">'+ico('clock',34)+'<h2>На сегодня повторений нет</h2><p>После тренировки здесь появится расписание. Если понадобится помощь, ещё один пример может открыться сразу. Через 14 суток после завершения рассуждения вы получите новую задачу.</p>'+arrow(plan.current.url,plan.prev.isLast?'К занятию':'Начать первый урок')+'</div>')+
 (plan.future.length?'<h2 class="later54">Дальше по плану</h2>'+block(plan.future,false):'');
}
export function helpHTML(plan){
 return titleBar('Помощь','Начните с введения или сразу выберите интересующую тему.')+
 '<div class="tour-help">'+tourButton()+'<p>Шесть шагов от поиска темы до сверки своего текста. Можно выйти в любой момент. Ответы и закладки останутся на месте.</p></div>'+
 '<section class="card54 help54"><h2>Если вы давно закончили школу</h2><p><a href="#intro/1">Откройте введение</a> и прочитайте объявление. В уроках сначала изучите правило на примере. Попробуйте применить его сами. Можно ошибиться, прочитать объяснение и вернуться к задаче.</p>'+hints()+
 '<h2>Где что искать</h2><dl><dt>Главная</dt><dd>Вернуться к занятию. Нажмите «Продолжить урок», чтобы открыть сохранённый шаг.</dd><dt>Курс</dt><dd>12 разделов. На главной вы сможете продолжить последний открытый урок. Внутри урока нажмите на название раздела, чтобы увидеть соседние темы.</dd><dt>Практика</dt><dd>Откройте задание по номеру или названию. Прямой переход сохранит закладку курса. Чтобы перенести её, выберите «Заниматься здесь».</dd><dt>Повторение</dt><dd>Задания на сегодня и сроки следующих попыток. Через 14 суток после завершения рассуждения появится новый пример.</dd><dt>Журнал</dt><dd>Ваши рассуждения, исправления и отдельная статистика проверок. Два коротких ответа сверяются с ключом, объяснение вы оцениваете сами.</dd><dt>Поиск</dt><dd>Ищите по номеру урока, теме или фразе. На компьютере можно нажать клавишу /.</dd></dl>'+
 '<h2>Как закончить урок</h2><p>Выполните задания по порядку. Сравните свой текст с образцом, выберите критерий и поясните правку. На шаге «Практика» решите задачи и закончите рассуждение. Если что-то осталось, откройте «Итог». Кнопка приведёт к нужному полю. В фонетике начните со слухового примера или откройте его текст.</p>'+
 '<h2>Как попросить подсказку</h2><p>Рядом с правилом есть вопросы Базыча и Базье. Первый помогает понять способ решения, второй — проверить довод. Их можно использовать без сети. Если хотите обсудить правило с ИИ, скопируйте запрос. В нём нет ваших ответов. Открытие вопроса отмечается в журнале отдельно от попыток.</p><h2>Где хранятся ответы</h2><p>На этом устройстве, в текущем браузере. Перед сменой файла или устройства скачайте копию, затем загрузите её в новой версии.</p>'+
 '<div class="links54">'+arrow(plan.list[0].url,'К первому уроку')+arrow('#data','Сохранение и перенос')+'</div></section>';
}
