import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { Button, Copy, s } from '../ui';
import type { Apk } from './model';

export function InstallUpdate({apk}:{apk:Apk}) {
  const request = useRef<AbortController|null>(null);
  const [busy,setBusy] = useState(false);
  const [ready,setReady] = useState(false);
  const [message,setMessage] = useState('');
  useEffect(()=>()=>request.current?.abort(),[]);

  async function install() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const {signal} = controller;
    setBusy(true);
    try {
      const {File,Paths} = await import('expo-file-system');
      const {startActivityAsync} = await import('expo-intent-launcher');
      const cached = new File(Paths.cache,'update-'+apk.sha256+'.apk');
      const valid = async (file: typeof cached) =>
        file.exists && file.size===apk.size && await file.digest('SHA-256')===apk.sha256;
      setMessage('설치 파일을 확인하고 있어요.');
      if (!await valid(cached)) {
        if (signal.aborted) return;
        setReady(false);
        const partial = new File(Paths.cache,'update-'+Date.now()+'.part');
        try {
          setMessage('다운로드 중…');
          await File.downloadFileAsync(apk.url,partial,{signal,onProgress:({bytesWritten})=>{
            if (!signal.aborted) setMessage('다운로드 중 · '+Math.floor(100*bytesWritten/apk.size)+'%');
          }});
          setMessage('설치 파일을 검증하고 있어요.');
          if (!await valid(partial)) throw new Error('digest');
          if (signal.aborted) return;
          if (cached.exists) cached.delete();
          await partial.move(cached);
        } finally {
          if (partial.uri!==cached.uri && partial.exists) partial.delete();
        }
      }
      if (signal.aborted) return;
      setReady(true);
      setMessage('Android 설치 화면에서 업데이트를 눌러 주세요.');
      await startActivityAsync('android.intent.action.VIEW',{
        data:cached.contentUri,type:'application/vnd.android.package-archive',flags:1,
      });
      setMessage('설치를 마치지 않았다면 설치 화면을 다시 열 수 있어요.');
    } catch {
      if (!signal.aborted) setMessage('업데이트를 완료하지 못했어요. 인터넷 연결, 저장 공간과 설치 권한을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      request.current=null;
      if (!signal.aborted) setBusy(false);
    }
  }
  return <>
    <Copy>처음에는 Android 설정에서 ‘이 출처 허용’을 켜고 돌아오세요. 기존 앱 위에 업데이트하면 로그인과 찜, 후기를 유지할 수 있어요.</Copy>
    {!!message && <Text style={s.copy} accessibilityLiveRegion="polite">{message}</Text>}
    <Button label={ready?'설치 화면 다시 열기':'다운로드 및 업데이트'} disabled={busy} onPress={()=>void install()}/>
  </>;
}
