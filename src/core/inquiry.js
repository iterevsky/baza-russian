import {findEar} from './ear.js';
import {experiment,exam,readPacket,unpack} from './experiments.js';
import {readyWriting} from './writing.js';
const valid=(s,n=12000)=>typeof s==='string'&&s.length<=n;
const check=b=>{if(!b)throw Error('Ошибка в записи самостоятельной работы')};
export const introLesson='ru.language.language-speech-text.foundation';
export const studyParts=['transfer','hear','apply','proof','revision'];
const blank=()=>({draft:'',compared:false});
export const newExam=()=>({...blank(),packet:unpack(exam),first:''});
function writing(x){
 check(valid(x?.draft)&&typeof x.compared==='boolean'&&(!x.compared||readyWriting(x.draft)));
 return {draft:x.draft,compared:x.compared};
}
export function readExam(x){
 check(valid(x?.first));
 return {...writing(x),first:x.first,packet:readPacket(exam,x.packet)};
}
export function inquiry(id,x){
 if(x.inquiry)return x.inquiry;
 const l=findEar(id);
 return x.inquiry=l?{step:[0,2,4,3][x.ear?.stage??0],first:'',forecast:'',prediction:'',seen:false,mistakes:0,proof:unpack(experiment(l))}:
  {step:x.task&&!x.draft?1:0,first:'',start:null,recall:[blank(),blank()]};
}
export function readInquiry(id,a){
 const l=findEar(id);
 check(Number.isInteger(a?.step)&&a.step>=0&&a.step<=(l?5:4)&&valid(a.first));
 const common={step:a.step,first:a.first};
 if(l){
  check(valid(a.forecast,1200)&&valid(a.prediction,1200)&&typeof a.seen==='boolean'&&Number.isInteger(a.mistakes)&&a.mistakes>=0&&a.mistakes<=999);
  return {...common,forecast:a.forecast,prediction:a.prediction,seen:a.seen,mistakes:a.mistakes,proof:readPacket(experiment(l),a.proof)};
 }
 if('part' in a){
  check(studyParts.includes(a.part));common.part=a.part;
 }
 if('startChoice' in a){
  check(id===introLesson&&[0,1,2].includes(a.startChoice));common.startChoice=a.startChoice;
 }
 if('firstChoice' in a){
  check('startChoice' in common&&[0,1,2].includes(a.firstChoice));common.firstChoice=a.firstChoice;
 }
 if('startWrite' in a){
  check(id===introLesson&&typeof a.startWrite==='boolean');common.startWrite=a.startWrite;
 }
 check(a.start===null||Number.isSafeInteger(a.start)&&a.start>0&&a.start<8500000000000000);
 check(Array.isArray(a.recall)&&a.recall.length===2);
 return {...common,start:a.start,recall:a.recall.map(writing)};
}
export const repeatDays=[3,14];
export const recallDue=(m,now=Date.now())=>!m?.start?-1:repeatDays.findIndex((days,i)=>!m.recall[i].compared&&m.start+days*86400000<=now);
