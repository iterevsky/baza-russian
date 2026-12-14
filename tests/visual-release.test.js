import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourse} from '../src/core/content.js';
import {lesson} from '../src/core/lesson-view.js';
import {visualExampleView} from '../src/core/visual-example.js';
import examples from '../src/core/visual-examples.js';
const course=await loadCourse(async url=>({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))}));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('each lesson renders one navigable visual, revealed explanations and a separate ungraded transfer',()=>{
 assert.equal(course.lessons.length,139);
 assert.deepEqual(Object.keys(examples).sort(),course.lessons.map(l=>l.id).sort());
 for(const material of course.lessons){
  const id=material.id,x=examples[id];
  const html=lesson({material,tipCard:()=>'',tips:course.tips,deep:false,esc,hasModule:true});
  assert([2,3,4].includes(x.variants.length),id);
  assert.equal((html.match(/id="visual-example"/g)||[]).length,1,id);
  assert(html.includes('href="#visual-example"')&&html.includes('href="#assessment"'),id);
  assert(html.includes(esc(x.check.answer)),id);
  for(const v of x.variants){
   assert(v.focus.trim()&&v.text.includes(v.focus),id);
   assert(html.includes('<mark class="lesson-lens-focus">'+esc(v.focus)+'</mark>'),id);
  }
  assert(html.includes('data-independent-open="'+esc(id)+'"'),id);
 }
});
test('all text in the new panel is escaped and check is not an assessment event',()=>{
 const html=visualExampleView({kind:'compare',prompt:'<img>',variants:[{text:'<img> ?',focus:'<img>',reason:'"yo" & *'}],check:{question:'<select>',answer:'<iframe>'}},esc);
 assert(!/(<img|<select|<iframe|data-independent|data-practice)/.test(html));
 assert(html.includes('&lt;img&gt;')&&html.includes('&lt;iframe&gt;'));
});
