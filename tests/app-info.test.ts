import test from 'node:test';
import assert from 'node:assert/strict';
import {describeVersion,lookupAndroidUpdate,reportText} from '../src/app-info/model.ts';

const url='https://github.com/Woobin96/Where-should-I-go-/releases/download/android-9-1.1.1/eodigaji.apk';
const file={name:'eodigaji.apk',state:'uploaded',size:123,digest:'sha256:'+'a'.repeat(64),browser_download_url:url};
function simulate(build='8', assets:unknown[]=[file]) {
  return lookupAndroidUpdate(build,new AbortController().signal,async()=>Response.json({tag_name:'android-9-1.1.1',assets}));
}
test('footer reads installed numbers and labels preview platforms',()=>{
  assert.equal(describeVersion({version:'3.4.1',build:'329',kind:'installed'}),'어디가지? v3.4.1 (329)');
  assert.match(describeVersion({version:'3.4.1',build:null,kind:'web'}),/웹$/);
  assert.match(describeVersion({version:null,build:null,kind:'installed'}),/확인 불가/);
});
test('compare installed version code against public APK release',async()=>{
  assert.match((await simulate('9')).message,/최신/);
  assert.match((await simulate('10')).message,/새로워요/);
  assert.equal((await simulate()).apk?.url,url);
});
test('reject missing, incomplete, unverified or redirected release assets',async()=>{
  for(const assets of [[],[{...file,state:'open'}],[{...file,digest:''}],[{...file,browser_download_url:'https://example.org/app.apk'}]]) {
    await assert.rejects(simulate('8',assets));
  }
  const missing=await lookupAndroidUpdate('8',new AbortController().signal,async()=>new Response('',{status:404}));
  assert.match(missing.message,/아직 없/);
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
