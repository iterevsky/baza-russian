import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {loadRoute} from './audit-route.mjs';
import {parallel,terms,ending,guides} from '../src/first-reading.js';
import {situations} from '../src/core/application.js';
import {pairs} from '../src/core/proof.js';
import {scenes} from '../src/core/hearing.js';
import {findEar} from '../src/core/ear.js';
import {transfer} from '../src/core/transfer.js';
import {workshops} from '../src/core/writing.js';

import {goals} from '../src/lesson-map.js';

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const md=s=>s.replaceAll('|','\\|').replaceAll('___','…').replace(/\s+/gu,' ').trim();
const row=(...items)=>'| '+items.map(md).join(' | ')+' |';
export function matrix({model,walk},proofs=pairs,app=situations){
 const report=[
 '# Русский язык · проверка навыка в 170 уроках',
 '',
 'Читайте строку слева направо. Номера в скобках указывают, что полезно вспомнить. Это методические связи, они не блокируют переход. Навык сформулирован редактором. Примеры, правила и задания взяты из действующего маршрута.',
 '',
 'Третий столбец показывает самостоятельную письменную работу. Число рядом с ней относится только к коротким заданиям на выбор. В четвёртом столбце приведены две разные ситуации для ввода ответа и проверочного признака. Вторую учебник открывает через 14 суток после завершения первой. Обоснование и качество текста читатель сверяет сам. Отдельно есть три ситуации выбора на тему.',
 '',
 'Если дано особое первое объяснение, здесь приведено именно оно. Исходный подробный разбор сохранён. «Вопрос к ИИ» означает доступную по желанию помощь с приёмом или рассуждением. Для остальных тем достаточно штатного разбора и повторения.',
 '',
 'Эта карта проверяет связь тем и заданий. Она не удостоверяет усвоение или точность ответа в каждом возможном контексте. [Предметные проверки, ограничения и источники](review55.md).',
 ];
 if(model.path.length!==goals.length)throw Error('Сверьте состав маршрута');
 let current;
 for(const [i,l] of model.path.entries()){
  const {id,title,sectionId}=l,n=i+1;
  const [num,prior,action]=goals[i];
  if(+num!==n||prior.split(',').some(k=>+k>=n))throw Error('Проверьте опоры '+n);
  if(current!==sectionId){
   current=sectionId;
   report.push('','## '+model.sectionTitles[current],'',
    row('Тема и опора','Пример и правило перед заданием','Что нужно сделать самому','Новая ситуация и повторение'),
    '|---|---|---|---|');
  }
  const t=model.book[id],card=walk[id],qs=proofs[n],pr=app[n];
  const first=parallel[n]??[t.goal,t.example,t.steps,ending[n]??t.rule];
  const extra=[findEar(id)&&'Фонетический разбор',scenes[n]&&'На слух',workshops[id]&&'Мастерская',transfer[id]&&'Дополнительный ввод',guides[n]&&'Вопрос к ИИ'].filter(Boolean);
  const q=card.tasks.length?'Коротких вопросов — '+card.tasks.length+'.':'Без короткого теста.';
  report.push(row('**'+n+'. '+title+'** (Опора — '+prior.replaceAll(',',', ')+'). '+extra.join(' · '),
    first[1]+' '+first[3],
    '**'+action+'** '+t.practice.prompt+' '+q,
    '**Сейчас.** '+qs[0][0]+' **При повторении.** '+qs[1][0]));
  // Предметный контроль дополнен отпечатком данных, включая слои, не
  // перепечатываемые в таблице (варианты, ключи, подсказки, аудио-сцены).
  const snapshot=hash([id,title,t,first,terms[n],card,qs,pr,scenes[n],findEar(id),transfer[id],workshops[id],guides[n]]);
  report[report.length-1]=report.at(-1).replace(/ \|$/,' <!-- '+snapshot+' --> |');
 }
 return report.join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(matrix(await loadRoute()));
