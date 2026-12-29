// Состояние урока и календарь читают существующие результаты. Просмотр ничего не засчитывает.
import {findEar,dueEar,datesEar,earSolved} from './ear.js';
import {evidence} from './experiments.js';
import {workshops,finalReady,workshopReady,nextReview,dueAt} from './writing.js';
import {scenes,completed} from './hearing.js';
import {reflected,recovered,scheduleAt,due,issue} from './application.js';
import {transfer,transferDone} from './transfer.js';
import {recallDue,repeatDays} from './inquiry.js';
import {opens,available} from './proof.js';
import {counted,URLFor} from './walk.js';

const last='ru.argumentation.independent-writing.foundation';
export function requiredStep(n,id,x,c,proof){
 if(!x)return 'start';
 const phon=findEar(id),ear=phon&&evidence(phon,x);
 if(phon&&!ear.done)return 'record';
 if(phon&&!ear.proof)return 'listen';
 if(!x.compared)return 'write';
 if(id===last&&(!finalReady(x)||issue(id,x,n)))return 'final';
 if(Object.hasOwn(workshops,id)&&!workshopReady(id,x.lab))return 'lab';
 if(!reflected(x))return 'reflect';
 if(!phon&&!Object.hasOwn(workshops,id)&&id!==last&&c.tasks.length&&!counted(x,c))return 'quick';
 if(scenes[n]&&!completed(n,x))return 'hear';
 if(Object.hasOwn(transfer,id)&&!transferDone(id,x.transfer))return 'transfer';
 if(!recovered(x.application))return 'apply';
 if(!proof?.[0]?.time)return 'proof';
 return '';
}
export const activeWork=x=>!!(x&&(x.draft?.trim()||x.compared||Object.keys(x.answers??{}).length||x.lab?.opened||x.inquiry?.startChoice!==undefined||x.inquiry?.step>0||x.ear?.items?.some(a=>a.first!==null||a.heard?.length)||x.application?.runs?.some(r=>r.opened||r.idea)||x.transfer?.draft.some(v=>v)));
export function coursePlan(state,path,walk,now=Date.now()){
 const agenda=[],list=path.map((l,i)=>{
  const id=l.id,n=i+1,x=state.items[id],proof=state.proofs[n],ear=findEar(id);
  const required=requiredStep(n,id,x,walk[id],proof);
  const add=(at,url,label)=>{if(Number.isFinite(at))agenda.push({at,url,label,n,id,ready:at<=now})};
  if(available(proof,now)||proof?.[0]?.time&&!proof?.[1]?.time)add(opens(proof),'#later/'+id,'Без конспекта');
  const app=x?.application;
  if(app?.start){
   const j=due(app,now);
   const index=j>0?j:[1,2].find(k=>app.runs[k].choice!==1);
   if(index)add(scheduleAt(app,index),'#recall/'+id,'Новая ситуация');
  }else if(x?.inquiry?.start){
   const j=recallDue(x.inquiry,now),k=j<0?x.inquiry.recall.findIndex(v=>!v.compared):j;
   if(k>=0)add(x.inquiry.start+repeatDays[k]*86400000,'#recall/'+id,'Вернуться к теме');
  }
  if(x?.lab?.started){
   const j=nextReview(x.lab,now),k=j<0?x.lab.reviews.findIndex(v=>!v.compared):j;
   if(k>=0)add(dueAt(x.lab,k),'#repeat/'+id,'Практика письма');
  }
  if(ear&&x?.ear?.start){
   const j=dueEar(x.ear,ear,now),k=j<0?ear.checks.findIndex((q,a)=>!earSolved(q,x.ear.items[a+2])):j;
   if(k>=0)add(x.ear.start+datesEar[k]*86400000,'#view/'+id,'Проверка на слух');
  }
  return {...l,n,url:URLFor(id),done:!required,required,started:activeWork(x)||!!proof?.[0]?.draft?.[0],isLast:state.last?.id===id};
 });
 agenda.sort((a,b)=>a.at-b.at||a.n-b.n);
 const prev=list.find(l=>l.isLast)??list[0];
 const current=prev.done?(list.slice(prev.n).find(l=>!l.done)??list.find(l=>!l.done)??prev):prev;
 return {list,current,prev,done:list.filter(l=>l.done).length,today:agenda.filter(v=>v.ready),future:agenda.filter(v=>!v.ready)};
}
