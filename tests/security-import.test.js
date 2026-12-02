import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedJSON} from '../src/core/safe-json.js';
test('backup parser preserves user text without interpreting markup',()=>assert.deepEqual(boundedJSON('{"note":"<b>text</b>"}'),{note:'<b>text</b>'}));
test('backup parser rejects prototype keys at any depth',()=>{for(const k of ['__proto__','prototype','constructor'])assert.throws(()=>boundedJSON('{"nested":{"'+k+'":{}}}'))});
test('backup parser bounds size, depth and non-finite numbers',()=>{assert.throws(()=>boundedJSON(' '.repeat(6*1024*1024+1)));assert.throws(()=>boundedJSON('['.repeat(26)+'0'+']'.repeat(26)));assert.throws(()=>boundedJSON('1e999'));});
