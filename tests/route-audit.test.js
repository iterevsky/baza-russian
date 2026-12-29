import test from 'node:test';
import assert from 'node:assert/strict';
import {auditRoute,loadRoute} from '../scripts/audit-route.mjs';

const data=await loadRoute();
test('Полнота собранного маршрута и раздельный подсчёт быстрых проверок и письма',()=>{
 const {all,groups,capstones,errors,rows,runs}=auditRoute(data);
 assert.deepEqual(errors,[]);
 assert.deepEqual([groups.main.units,groups.cases.units,groups.extras.units,capstones.length],[170,28,16,12]);
 assert.equal(all.authored+all.bank,all.questions);
 assert.equal(all.checked+all.writingOnly,all.units);
 const main=rows.filter(l=>l.group==='main');
 const first=main.filter(l=>l.questions.length&&l.questions.every(q=>q.correctButtons?.includes(1)));
 assert.equal(groups.main.first,first.length);
 assert.equal(groups.main.firstPercent,Number((first.length*100/groups.main.checked).toFixed(1)));
 for(const {button,from,to,length} of runs){
  assert.equal(length,to-from+1);
  assert(main.slice(from-1,to).every(l=>l.buttons.includes(button)));
  assert(!main[from-2]?.buttons.includes(button)&&!main[to]?.buttons.includes(button));
 }
});

function edited(change){
 const walk=structuredClone(data.walk);
 const cards=data.model.path.map(l=>walk[l.id]);
 change(cards);
 return auditRoute({...data,walk});
}
test('Серия прерывается, когда второй вопрос требует другую кнопку. Общий разбор даёт предупреждение',()=>{
 const report=edited(cards=>{
  const q=(id,correct)=>({id,mode:'choice',stem:'Куда?',options:['Сюда','Туда'],correct,feedback:['Общий разбор','Общий разбор']});
  for(let i=0;i<4;i++)cards[i].tasks=[q('check.'+i,[0]),q('follow.'+i,i===3?[1]:[0])];
 });
 assert.deepEqual(report.errors,[]);
 assert(report.warnings.length>0);
 assert(report.rows[0].questions[0].commonFeedback);
 assert(report.runs.some(s=>s.button===1&&s.from===1&&s.to===3));
 assert.deepEqual(report.rows[3].buttons,[]);
});
test('Повтор идентификатора, пустой разбор и неверный ключ блокируют проверку',()=>{
 const {errors}=edited(cards=>{
  const qs=cards.flatMap(c=>c.tasks).filter(q=>q.mode==='choice');
  qs[1].id=qs[0].id;
  qs[2].feedback[0]='   ';
  qs[3].correct=[qs[3].options.length];
 });
 assert(errors.some(s=>s.includes('идентификатор вопроса')));
 assert(errors.some(s=>s.includes('разбор')));
 assert(errors.some(s=>s.includes('ключ')));
});
