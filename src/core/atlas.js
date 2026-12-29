import {clean,validate,validateProgress,stages} from './guided.js';

export const ATLAS_KEY='baza-russian-guided-v2';
const plain=x=>typeof x==='string'&&!!x.trim();
const list=x=>Array.isArray(x)&&x.length>0;
function ensure(ok,label){if(!ok)throw new Error('Проверьте материалы курса: '+label)}
export function buildAtlas(legacy,legacyBook,atlas){
 const old=new Map(legacy.map(l=>[l.id,l]));
 ensure(old.size===139&&old.size===legacy.length,'исходные занятия');
 validate(legacyBook,new Set(old.keys()));
 ensure(atlas?.schema===1&&list(atlas.units)&&atlas.titles&&atlas.sectionTitles,'формат');
 ensure(Object.keys(atlas.titles).length===old.size&&legacy.every(l=>plain(atlas.titles[l.id])&&plain(atlas.sectionTitles[l.sectionId])),'названия');
 const extras=[],cases=[],units=new Map(),core=new Set(old.keys()),book=Object.assign(Object.create(null),legacyBook);
 for(const unit of atlas.units){
  ensure(unit&&/^(?:plus|case|extra)\.[a-z0-9.-]+$/.test(unit.id)&&!units.has(unit.id)&&!old.has(unit.id),'повтор идентификатора');
  ensure(['plus','case','extra'].includes(unit.kind)&&unit.id.startsWith(unit.kind+'.')&&old.has(unit.at)&&plain(unit.title),unit.id);
  if(unit.kind==='plus'){ensure(['before','after'].includes(unit.position),unit.id);core.add(unit.id)}
  else if(unit.kind==='case')cases.push(unit);
  else {ensure(plain(unit.group),unit.id);extras.push(unit)}
  if(unit.sources!==undefined){
   ensure(Array.isArray(unit.sources)&&unit.sources.every(s=>plain(s.label)&&plain(s.url)&&/^https:\/\//.test(s.url)&&!/\s/.test(s.url)),'источники '+unit.id);
  }
  units.set(unit.id,unit);book[unit.id]=unit;
 }
 ensure(extras.length&&cases.length&&core.size>old.size,'дополнения');
 const ids=new Set(Object.keys(book));validate(book,ids);
 const all=[...units.values()];
 const path=legacy.flatMap(l=>{
  const around=where=>all.filter(x=>x.kind==='plus'&&x.at===l.id&&x.position===where).map(x=>({id:x.id,title:x.title,sectionId:l.sectionId,additional:true}));
  return [...around('before'),{id:l.id,sectionId:l.sectionId,title:atlas.titles[l.id],original:l.title},...around('after')];
 });
 const lessons=new Map(path.map((l,i)=>[l.id,{...l,number:i+1}]));
 for (const [key,demo] of Object.entries(atlas.demos??{})){
  ensure(ids.has(key)&&plain(demo.question)&&list(demo.rows)&&demo.rows.length>=2&&demo.rows.every(r=>plain(r.label)&&plain(r.note)&&plain(r.text)&&plain(r.focus)&&r.text.includes(r.focus)&&(r.position===undefined||Number.isInteger(r.position)&&r.position>=0&&r.text.startsWith(r.focus,r.position))),'сопоставление '+key);
 }
 for(const [id,m] of Object.entries(atlas.memory??{}))ensure(ids.has(id)&&m&&[m.memory,m.limit,m.recall,m.key].every(plain),'приём '+id);
 for(const [id,f] of Object.entries(atlas.facts??{}))ensure(ids.has(id)&&plain(f?.source?.title)&&plain(f?.text)&&/^https:\/\/[^\s]+$/.test(f?.source?.url),'факт '+id);
 const beside=(kind,id)=>all.filter(x=>x.kind===kind&&x.at===id);
 const titleById=id=>lessons.get(id)?.title??units.get(id)?.title;
 const symbols={'ru.orthography.dictionary-yo.foundation':'буква ё точки над ё ё или е','ru.punctuation.asyndetic-enumeration':'точка с запятой','ru.punctuation.asyndetic-colon-dash':'двоеточие тире','ru.orthography.verb-spelling.foundation':'тся ться','ru.punctuation.comparison-free':'запятая перед как'};
 const records=[...path,...cases,...extras].map(l=>{
  const t=book[l.id],kind=l.kind??'plus';
  const keywords=normal([symbols[l.id],t.keywords,l.group].filter(Boolean).join(" "));
  const index=normal([keywords,l.title,l.original,l.group,l.sectionId?atlas.sectionTitles[l.sectionId]:'',t.keywords,t.goal,t.example,t.rule,...t.steps,t.practice.prompt,t.practice.sample].filter(Boolean).join(' '));
  return {id:l.id,title:l.title,kind,index,heading:normal(l.title),keywords};
 });
 return {path,core,ids,book,lessons,units,extras,cases,beside,titleById,records,memory:atlas.memory??{},facts:atlas.facts??{},demos:atlas.demos??{},sectionTitles:atlas.sectionTitles};
}
export function normal(text){
 return String(text).toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/\u0301/g,'').normalize('NFC').replace(/[^a-zа-я0-9]+/gi,' ').trim();
}
export function searchPhrase(query){
 const raw=String(query).trim().toLowerCase();
 const sign={'как':'запятая перед как','ё':'буква ё',';':'точка с запятой',':':'двоеточие',',':'запятая','—':'тире','–':'тире','-':'дефис','?':'вопрос','!':'восклицательный','«':'кавычки','»':'кавычки','«»':'кавычки','()':'скобки','(':'скобки',')':'скобки'};
 return normal(Object.hasOwn(sign,raw)?sign[raw]:raw);
}
export function searchAtlas(records,query){
 const phrase=searchPhrase(query);
 const words=phrase.split(' ').filter(Boolean).slice(0,12);
 if(!words.length)return [];
 const whole=(text,w)=>(' '+text+' ').includes(' '+w+' ');
 const score=(r,w)=>whole(r.heading,w)?8:whole(r.keywords,w)?6:w.length>2&&r.heading.includes(w)?5:
  w.length>2&&r.keywords.includes(w)?4:whole(r.index,w)?2:w.length>2&&r.index.includes(w)?1:0;
 const pairs=/^(?:то же|что бы|так же|в течение|в течении|не знал|я есть|запятая перед как|буква е|точка с запятой)$/;
 const result=[];
 records.forEach((r,i)=>{
  const hits=words.map(w=>score(r,w));
  if(!hits.every(Boolean)||pairs.test(phrase)&&!whole(r.index,phrase))return;
  const full=whole(r.heading,phrase)?32:whole(r.keywords,phrase)?24:whole(r.index,phrase)?6:0;
  result.push({r,i,sum:hits.reduce((a,b)=>a+b,full)});
 });
 return result.sort((a,b)=>b.sum-a.sum||a.i-b.i).map(x=>x.r);
}
export function countChecked(path,state){return path.filter(l=>state.items[l.id]?.done).length}
export function readProgress(raw,model,sections){
 if(raw!==null){
  validateProgress(raw,model.book,sections);
  if(raw.last!==null&&(!model.core.has(raw.last.id)||!stages.includes(raw.last.stage)))throw Error('Неизвестная точка продолжения');
  if(raw.lastExtra!==undefined&&raw.lastExtra!==null&&model.units.get(raw.lastExtra)?.kind!=='extra')throw Error('Неизвестный факультатив');
 }
 const out=clean(raw,model.ids);
 out.capstoneDrafts=Object.fromEntries(sections.map(({id})=>[id,raw?.capstoneDrafts?.[id]]).filter(([,v])=>typeof v==='string'&&v.length));
 out.lastExtra=raw?.lastExtra??null;
 return out;
}
