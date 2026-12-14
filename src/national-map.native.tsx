import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Linking,Pressable,StyleSheet,Text,View} from 'react-native';
import {WebView} from 'react-native-webview';
import type {MapProps} from './atlas-view';
import {colors} from './theme';

const source={html:require('./generated/atlas-document.js') as string};

export default function NationalMap({category,focus,initial,selected,visited,onMove,onPick,onReset}:MapProps){
  const view=useRef<WebView<object>>(null);
  const [attempt,setAttempt]=useState(0);
  const [failed,setFailed]=useState(false);
  const ready=useRef(false);
  const painted=useRef(false);
  const message=useMemo(()=>JSON.stringify({type:'props',payload:{category,focus,initial,selected,visited}}),
    [category,focus,initial,selected,visited]);
  const sync=useCallback(()=>{if(ready.current)view.current?.postMessage(message);},[message]);
  useEffect(sync,[sync]);
  useEffect(()=>{
    const timeout=setTimeout(()=>{if(!painted.current)setFailed(true);},15000);
    return ()=>clearTimeout(timeout);
  },[attempt]);
  function retry(){ready.current=false;painted.current=false;setFailed(false);setAttempt(n=>n+1);}
  return <View style={StyleSheet.absoluteFill}>
    <WebView<object> key={attempt} ref={view} source={source} originWhitelist={['*']} scrollEnabled={false}
      style={{flex:1,backgroundColor:colors.sea}}
      applicationNameForUserAgent="Eodigaji/1.1 (+https://github.com/Woobin96/Where-should-I-go-)"
      onShouldStartLoadWithRequest={r=>{
        if(r.url==='https://www.openstreetmap.org/copyright'){void Linking.openURL(r.url).catch(()=>{});return false;}
        return r.url==='about:blank'||r.url==='about:srcdoc'||r.url.startsWith('data:text/html');
      }}
      onError={()=>setFailed(true)} onRenderProcessGone={()=>setFailed(true)} onContentProcessDidTerminate={()=>setFailed(true)}
      onMessage={({nativeEvent})=>{
        const {type,payload}=JSON.parse(nativeEvent.data);
        if(type==='ready'){ready.current=true;sync();}
        else if(type==='move'){painted.current=true;setFailed(false);void onMove(payload);}
        else if(type==='pick')void onPick(payload.kind,payload.id);
        else if(type==='reset')void onReset();
      }}/>
    {failed&&<View style={styles.problem}><Text>지도를 열지 못했어요.</Text>
      <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}><Text>지도 다시 열기</Text></Pressable>
    </View>}
  </View>;
}
const styles=StyleSheet.create({
  problem:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:colors.land},
  retry:{padding:14,borderRadius:12,backgroundColor:'white'},
});
