import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourse} from '../src/core/content.js';
import {narrativeII} from '../src/core/narrative-30-ii.js';
import {transferI} from '../src/core/narrative-30-transfer.js';
import {narrativeTheory} from '../src/core/narrative-30.js';
const c=await loadCourse(async url=>({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))}));
const nums=prefix=>c.lessons.filter(l=>l.moduleNumber.startsWith(prefix)).map(l=>l.moduleNumber);
test('package II covers every word-formation and morphology lesson, with 48 guided checks and 64 narrative headings',()=>{
 assert.deepEqual(Object.keys(narrativeII),[...nums('03.'),...nums('04.')]);
 assert.equal(Object.values(narrativeII).flat().filter(x=>x.type==='check').length,48);
 assert.equal(Object.values(narrativeII).flat().filter(x=>x.type==='heading').length,64);
 for(const [num,b] of Object.entries(narrativeII)){assert.equal(b.filter(x=>x.type==='check').length,3,num);assert.ok(b.filter(x=>x.type==='paragraph').length>=4,num);assert.ok(b.every(x=>x.type.startsWith('original-')||x.text.trim()));}
});
test('package I has 20 distinct transfer tasks with explanations, displayed once, before optional depth',()=>{
 assert.deepEqual(Object.keys(transferI),[...nums('01.'),...nums('02.')]);
 const rows=Object.values(transferI).flat();assert.equal(rows.length,20);assert.equal(new Set(rows.map(x=>x.text)).size,20);
 for(const l of c.lessons.filter(l=>transferI[l.moduleNumber])){const b=narrativeTheory(l),i=b.findIndex(x=>x.id==='transfer-30');assert.ok(i>=0);assert.equal(b.at(-1).type,'deep');assert.deepEqual(b.slice(i+1,-1),transferI[l.moduleNumber]);}
});
test('zero ending and absent ending are explicitly separated; full noun and verb models do not invent absent features',()=>{
 const texts=n=>narrativeII[n].filter(x=>x.text).map(x=>x.text).join(' ');
 assert.match(texts('03.02'),/окончание нулевое/);assert.match(texts('03.02'),/окончания у него нет/);
 assert.match(texts('04.02'),/тетради — существительное, начальная форма тетрадь/);
 assert.match(texts('04.06'),/Лицо не определяем/);
 assert.match(texts('04.10'),/нет лица и рода/);
});
