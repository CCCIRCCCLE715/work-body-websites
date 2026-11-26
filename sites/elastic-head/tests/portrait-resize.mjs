import assert from 'node:assert/strict';
import {createEngine} from './portrait-harness.mjs';
const source=new URL('../src/portrait-engine.js',import.meta.url);
const e=createEngine(source);
e.tick();
assert.equal(e.presented(),true);
for(const [w,h] of [[700,700],[700,700],[400,400],[0,0],[900,900],[390.2,390.2]]){
  e.resize(w,h);
  assert.equal(e.presented(),true,`ResizeObserver must preserve the last frame at ${w}x${h}`);
  e.tick();
  assert.equal(e.presented(),true,'A resize must finish with a drawn portrait');
}
const before=e.clears();e.resize(390.2,390.2);e.tick();
assert.equal(e.clears(),before,'Unchanged backing dimensions must not clear the canvas');
e.visibility(true);e.resize(500,500);e.tick();
assert.equal(e.presented(),true,'Hidden pages must retain their last frame');
e.visibility(false);e.tick();
assert.equal(e.elements.get('faceGl').width,500);
console.log('PASS: resize retains portrait, redraws atomically, ignores duplicates/zero sizes and resumes after hiding');
