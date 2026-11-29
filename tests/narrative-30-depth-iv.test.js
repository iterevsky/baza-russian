import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourse} from '../src/core/content.js';
import {depthIV} from '../src/core/narrative-30-depth-iv.js';
import {narrativeTheory} from '../src/core/narrative-30.js';
import {lesson} from '../src/core/lesson-view.js';
const c=await loadCourse(async u=>({ok:true,json:async()=>JSON.parse(await readFile(u,'utf8'))}));
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ls=c.lessons.filter(l=>['ru.orthography','ru.punctuation'].includes(l.sectionId));
test('stage VII gives all 48 spelling and punctuation lessons three distinct authored continuations before self-checks',()=>{
 assert.equal(Object.keys(depthIV).length,48);
 const all=[];
 for(const l of ls){const b=narrativeTheory(l);const paragraphs=b.filter(x=>x.type==='paragraph');assert.equal(paragraphs.length,3,l.id);for(const p of paragraphs){assert.ok(p.continuation.split(/\s+/).length>=20,l.id);assert.equal(b[b.indexOf(p)+1].type,'check',l.id);all.push(p.continuation);}assert.ok(paragraphs.map(p=>p.text+' '+p.continuation).join(' ').split(/\s+/).length>=170,l.id);}
 assert.equal(all.length,144);assert.equal(new Set(all).size,144);
 assert.equal(c.lessons.filter(l=>!ls.includes(l)).flatMap(narrativeTheory).filter(b=>b.continuation).length,0);
});
test('continuations render as separate escaped paragraphs in the real reading route, not as an additional overlay',()=>{
 for(const l of ls){const b=narrativeTheory(l),html=lesson({material:l,tipCard:()=>'',tips:c.tips,deep:false,esc});for(const p of b.filter(x=>x.continuation)){assert.ok(html.includes(`<p>${esc(p.text)}</p><p>${esc(p.continuation)}</p>`),l.id);const next=b[b.indexOf(p)+1];assert.ok(html.indexOf(esc(p.continuation))<html.indexOf(esc(next.text)),l.id);}}
});
test('depth examples explicitly distinguish required and context-dependent marks and spelling mechanisms',()=>{
 const t=id=>depthIV[id].join(' ');
 assert.match(t('subordinate-junction'),/Он сказал, что позвонит/);assert.match(t('mixed-punctuation.foundation'),/первое и исчезнет вместе с ним, второе останется/);
 assert.match(t('double-n.foundation'),/Приставка не- сама по себе не удваивает/);assert.match(t('negation-spelling.foundation'),/Не один человек помог/);assert.match(t('punctuation-variation.foundation'),/нарушение нормы и предложение улучшить ясность/);
});
