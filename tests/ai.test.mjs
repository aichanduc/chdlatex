import {test} from 'node:test';
import assert from 'node:assert/strict';
import {refineWithGemini} from '../modules/ai.mjs';
const key='fake_test_key_no_network_12345';
test('Gemini sends only explicitly supplied text and uses key header',async()=>{
 let req;const result=await refineWithGemini('Mẫu toán',{key,model:'gemini-testing',fetcher:async (...args)=>{req=args;return{ok:true,json:async()=>({candidates:[{content:{parts:[{thought:true,text:'hidden'},{text:'Đã chỉnh'}]}}]})}}});
 assert.equal(result,'Đã chỉnh');
 assert.match(req[0],/^https:\/\/generativelanguage\.googleapis\.com\//);
 assert.equal(req[1].headers['x-goog-api-key'],key);
 assert.equal(req[1].credentials,'omit');
 const b=JSON.parse(req[1].body);
 assert.equal(b.contents[0].parts.length,1);assert.equal(b.contents[0].parts[0].text,'Mẫu toán');
 assert.ok(!req[1].body.includes(key));assert.ok(!req[0].includes(key));
});
test('refuses invalid addresses and discards truncated model responses',async()=>{
 await assert.rejects(refineWithGemini('Mẫu',{key,model:'gemini-evil/example'}),/mô hình/);
 await assert.rejects(refineWithGemini('Mẫu',{key,model:'gemini-testing',fetcher:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'MAX_TOKENS'}]})})}),/bị cắt/);
});
