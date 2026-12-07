import test from 'node:test';
import assert from 'node:assert/strict';
import {findText,countText} from '../modules/editor-find.mjs';

test('literal search counts full non-overlapping TeX commands and wraps',()=>{
 const s='\\frac{a}{b} \\frac{x}{y}',q='\\frac';
 assert.equal(countText(s,q),2);
 assert.equal(countText(s,''),0);
 assert.equal(countText('aaaa','aa'),2);
 assert.equal(countText('A a','a'),1);
 const second=s.lastIndexOf(q);
 assert.equal(findText(s,q,{from:1}),second);
 assert.equal(findText(s,q,{from:s.length}),0);
 assert.equal(findText(s,q,{from:-1,backward:true}),second);
 assert.equal(findText(s,q,{from:second-1,backward:true}),0);
 assert.equal(findText(s,'[',{}),-1);
});
