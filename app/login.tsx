import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, Text, View, StyleSheet } from 'react-native';
import { useAccount } from '../src/account';
import { AppInformation } from '../src/app-info/section';
import { supabase, isDemo } from '../src/review-store';
import { Field, Button, colors, Copy, Heading, Page, s } from '../src/ui';

export default function Login() {
  const account = useAccount();
  const router = useRouter();
  const [signup,setSignup] = useState(false);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const pending = useRef(false);
  const signed = Boolean(account.user || account.entry === 'demo');

  function finish() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  async function submit(action:'email'|'demo'|'guest'|'logout') {
    if (pending.current) return;
    pending.current=true; setBusy(true); setMessage('');
    try {
      if (action === 'logout') {
        await account.leave(); setPassword(''); setMessage('로그아웃했어요.');
      } else if (action !== 'email') {
        await account.enter(action); finish();
      } else if (supabase) {
        const credentials={email:email.trim(),password};
        const {data,error}=signup ? await supabase.auth.signUp(credentials) : await supabase.auth.signInWithPassword(credentials);
        if (error) setMessage(signup ? '가입하지 못했어요. 이메일 주소와 비밀번호를 확인해 주세요.' : '이메일, 비밀번호 또는 이메일 인증 여부를 확인해 주세요.');
        else if (data.session) finish();
        else {setSignup(false);setPassword('');setMessage('가입 확인 메일을 보냈어요. 인증을 마친 뒤 로그인해 주세요.');}
      }
    } catch {setMessage('완료하지 못했어요. 다시 시도해 주세요.');}
    finally {pending.current=false;setBusy(false);}
  }
  return <Page top bottom>
    <View style={styles.hero}>
      <Image source={require('../assets/mark.png')} style={styles.mark} accessible={false}/>
      <Text style={styles.wordmark}>어디가지?</Text>
      <Text style={styles.subtitle}>고민은 짧게, 여행은 길게.</Text>
    </View>
    <View style={s.group}>
      <Heading>{signed ? '내 계정' : signup ? '회원가입' : '로그인'}</Heading>
      <Copy>{signed ? (account.user?.email ?? '이 기기의 데모 계정') : isDemo ? '데모 모드예요. 개인 정보 없이 홈과 후기 작성을 체험할 수 있어요.' : '계정으로 로그인하면 여행 후기를 남길 수 있어요.'}</Copy>
    </View>
    {signed ? <View style={s.group}>
      <Button label="여행 계속하기" onPress={finish}/>
      <Button quiet label="로그아웃" disabled={busy} onPress={() => void submit('logout')}/>
      <AppInformation/>
    </View> : <View style={s.group}>
      {isDemo ? <Button label="데모 계정으로 시작" disabled={busy || !account.ready} onPress={() => void submit('demo')}/> : <>
        <Text style={s.eyebrow}>이메일</Text>
        <Field invalid={!!message && message.includes("확인해")} accessibilityLabel="이메일" placeholder="name@example.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" style={s.input} value={email} onChangeText={setEmail}/>
        <Text style={s.eyebrow}>비밀번호</Text>
        <Field invalid={!!message && message.includes("확인해")} accessibilityLabel="비밀번호" placeholder="비밀번호 입력" secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'} style={s.input} value={password} onChangeText={setPassword}/>
        <Button label={signup ? '가입하기' : '이메일로 로그인'} disabled={!email.trim() || !password || busy || !account.ready} onPress={() => void submit('email')}/>
        <Button quiet label={signup ? '로그인으로 돌아가기' : '새 계정 만들기'} disabled={busy} onPress={() => {setSignup(!signup);setMessage('');}}/>
      </>}
      <Button quiet label="비회원으로 둘러보기" disabled={busy || !account.ready} onPress={() => void submit('guest')}/>
    </View>}
    {!!message && <Text accessibilityLiveRegion="polite" style={s.copy}>{message}</Text>}
  </Page>;
}
const styles=StyleSheet.create({
  hero:{backgroundColor:colors.primary,padding:24,borderRadius:20,alignItems:'flex-start',gap:6},
  mark:{width:68,height:68,marginLeft:-14,marginBottom:8},wordmark:{fontSize:32,fontWeight:'700',letterSpacing:-1.8,color:colors.paper},
  subtitle:{color:colors.paper,fontSize:16},
});

