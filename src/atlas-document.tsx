import {createRoot} from 'react-dom/client';
import AtlasView, {type MapProps} from './atlas-view';

const root=createRoot(document.getElementById('map-root')!);
declare global {interface Window {ReactNativeWebView:{postMessage:(value:string)=>void}}}
const host=window.ReactNativeWebView;
function send(type:string,payload?:unknown){
  host.postMessage(JSON.stringify({type,payload}));
}
const actions:Pick<MapProps,'onPick'|'onMove'|'onReset'>={
  onPick:async(kind,id)=>send('pick',{kind,id}),
  onMove:async(camera)=>send('move',camera),
  onReset:async()=>send('reset'),
};
function receive(event:Event){
  const {data}=event as MessageEvent;
  if(typeof data!=='string')return;
  const message=JSON.parse(data);
  if(message.type==='props')root.render(<AtlasView {...message.payload} {...actions}/>);
}
// Android posts to document and iOS posts to window.
document.addEventListener('message',receive);
window.addEventListener('message',receive);
send('ready');
