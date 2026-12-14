import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCourseIndex} from '../src/core/content.js';
import {normalize} from '../src/core/progress.js';
import {homeView} from '../src/core/home.js';
const course=await loadCourseIndex(async url=>({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))}));
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
test('Cold start follows the syllabus, with introduction optional',()=>{
  const state=normalize(null,course);
  const start=course.modules.find(m=>m.moduleNumber==='01.01').lessonIds[0];
  const html=homeView(course,state,course.lessons[0],esc);
  assert.ok(html.includes(`data-lesson="${start}" id="start" aria-describedby="firstTitle"`));
  assert.match(html,/Первый урок · 01\.01 · Язык, речь и текст/);
  assert.match(html,/data-go="intro"/);
});
test('Explicitly opened lesson and saved note both enable resume without changing progress',()=>{
  const lesson=course.lessons[0];
  for(const opened of [true,false]){
    const state=normalize(null,course);
    if(!opened)state.byLesson[lesson.id].note='Проверить примеры';
    const before=structuredClone(state);
    const html=homeView(course,state,lesson,esc,opened);
    assert.ok(html.includes(`data-lesson="${lesson.id}" id="start" aria-describedby="lastTitle"`));
    assert.match(html,/Продолжить обучение/);
    assert.deepEqual(state,before);
  }
});
test('Extra bank is not mistaken for the standalone assignment',()=>{
  const state=normalize({schema:2,balance:'practice'},course);
  assert.doesNotMatch(homeView(course,state,course.lessons[0],esc),/data-go="practice"/);
  state.byLesson[state.activeLessonId].read=true;
  const html=homeView(course,state,course.lessons[0],esc);
  assert.match(html,/data-go="practice">Дополнительные задания/);
});
