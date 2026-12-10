import test from 'node:test';
import assert from 'node:assert/strict';
import {describeVersion,lookupAndroidUpdate,reportText} from '../src/app-info/model.ts';

function simulate(artifacts:unknown[], build='8') {
  const responses = [{workflow_runs:[{id:42}]},{artifacts}];
  return lookupAndroidUpdate(build,new AbortController().signal,async()=>Response.json(responses.shift()));
}
const apk={id:11,name:'eodigaji.apk',expired:false};
const metadata={id:12,name:'android-version-8-1.1.0',expired:false};
test('footer reads installed numbers and labels preview platforms',()=>{
  assert.equal(describeVersion({version:'3.4.1',build:'329',kind:'installed'}),'어디가지? v3.4.1 (329)');
  assert.match(describeVersion({version:'3.4.1',build:null,kind:'web'}),/웹$/);
  assert.match(describeVersion({version:null,build:null,kind:'installed'}),/확인 불가/);
});
test('compare Android version codes against the paired installable APK',async()=>{
  assert.match((await simulate([apk,metadata])).message,/최신/);
  assert.match((await simulate([apk,metadata],'9')).message,/새로워요/);
  assert.match((await simulate([apk,metadata],'7')).url!,/runs\/42\/artifacts\/11$/);
});
test('missing, expired or malformed deployment is explicitly unavailable',async()=>{
  for(const artifacts of [[],[apk],[metadata],[{...apk,expired:true},metadata],[apk,{...metadata,name:'android-version-x-1'}]]) {
    assert.match((await simulate(artifacts)).message,/정보가 아직 없/);
  }
});
test('network and API failures allow retry',async()=>{
  const signal=new AbortController().signal;
  await assert.rejects(lookupAndroidUpdate('8',signal,async()=>new Response('',{status:403})));
  await assert.rejects(lookupAndroidUpdate('8',signal,async()=>{throw new Error('offline');}));
});
test('report contains only explicit fields',()=>{
  const info={version:'3',build:'32',os:'Android 15',model:'Pixel',email:'private@email',session:'SECRET'};
  const text=reportText(info,' 화면이 닫혀요 ');
  for(const str of ['화면이 닫혀요','Android 15','Pixel','32'])assert.ok(text.includes(str));
  assert.doesNotMatch(text,/private@email|SECRET/);
});
