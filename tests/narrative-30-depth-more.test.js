import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourse} from '../src/core/content.js';
import {depthMore} from '../src/core/narrative-30-depth-more.js';
import {narrativeTheory} from '../src/core/narrative-30.js';
import {lesson} from '../src/core/lesson-view.js';
const c=await loadCourse(async u=>({ok:true,json:async()=>JSON.parse(await readFile(u,'utf8'))}));
const sections=['ru.syntax','ru.lexicon','ru.history','ru.speech-culture','ru.stylistics','ru.argumentation'];
const ls=c.lessons.filter(l=>sections.includes(l.sectionId));
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
test('65 targeted lessons have distinct contextual elaborations, all 106 additions mapped exactly once, 26 foundation lessons left intact',()=>{
 assert.equal(ls.length,65);assert.equal(Object.keys(depthMore).length,65);
 const all=[];for(const l of ls){const b=narrativeTheory(l),actual=b.filter(x=>x.elaboration).map(x=>x.elaboration);const expected=depthMore[l.id.split('.').slice(2).filter(x=>x!=='foundation').join('.')];assert.deepEqual(actual,expected,l.id);assert.equal(actual.length,l.sectionId==='ru.syntax'?1:2);assert.ok(actual.every(p=>p.split(/\s+/).length>=30),l.id);all.push(...actual);}
 assert.equal(all.length,106);assert.equal(new Set(all).size,106);assert.equal(c.lessons.filter(l=>!ls.includes(l)).flatMap(narrativeTheory).filter(b=>b.elaboration).length,0);
});
test('contextual examples appear as escaped adjacent paragraphs in both actual lesson views, before the next self-check',()=>{
 for(const l of ls){const b=narrativeTheory(l);for(const deep of [false,true]){const html=lesson({material:l,tipCard:()=>'',tips:c.tips,deep,esc});for(const p of b.filter(x=>x.elaboration)){const fragment=`<p>${esc(p.text)}</p><p>${esc(p.elaboration)}</p>`;assert.ok(html.includes(fragment),l.id);const next=b.slice(b.indexOf(p)+1).find(x=>x.type==='check');assert.ok(next&&html.indexOf(esc(p.elaboration))<html.indexOf(esc(next.text)),l.id);}}}
});
test('examples distinguish lexical meaning, historical evidence, syntax and evidence-based writing; all existing 445 checks retained',()=>{
 const get=id=>depthMore[id].join(' ');assert.match(get('noun-norms'),/отсутствие внешнего изменения/);assert.match(get('scientific-etymology'),/хронологию/);assert.match(get('basis-count'),/отец решил починить/);assert.match(get('sentence-analysis'),/полное, неосложнённое/);assert.match(get('thesis-evidence'),/одной подтверждённой просрочки/);assert.match(get('independent-writing'),/не автоматически подтверждённое мастерство/);
 const checks=c.lessons.flatMap(narrativeTheory).filter(b=>b.type==='check');assert.equal(checks.length,445);assert.equal(new Set(checks.map(b=>b.text)).size,445);
});
