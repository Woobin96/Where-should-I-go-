import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { demoAuthor, type Review, type Target } from './review-model';
import { isDemo, listReviews, removeReview, reportReview, saveReview, supabase } from './review-store';
import { Button, Chip, Copy, Label, s } from './ui';

export function Reviews({target}: {target: Target}) {
  const {type,id} = target;
  const [items,setItems] = useState<Review[] | null>(null);
  const [author,setAuthor] = useState(isDemo ? demoAuthor : '');
  const [rating,setRating] = useState(0);
  const [body,setBody] = useState('');
  const [editing,setEditing] = useState<string>();
  const [writing,setWriting] = useState(false);
  const [confirm,setConfirm] = useState<{action:'delete' | 'report'; id:string}>();
  const [message,setMessage] = useState('');
  const [readFailed,setReadFailed] = useState(false);
  const [busy,setBusy] = useState(false);
  const inFlight = useRef(false);

  const reload = useCallback(async () => {
    setReadFailed(false);
    try {
      setItems(await listReviews({type,id}));
    } catch {
      setReadFailed(true);
    }
  },[type,id]);
  useEffect(() => { void reload(); },[reload]);
  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_event,session) => {
      setAuthor(session?.user.id ?? '');
    });
    return () => subscription?.data.subscription.unsubscribe();
  },[]);

  function reset() {
    setWriting(false);
    setEditing(undefined);
    setRating(0);
    setBody('');
  }
  useEffect(() => {
    setWriting(false);
    setEditing(undefined);
    setRating(0);
    setBody('');
    setConfirm(undefined);
  },[author]);

  async function act(work: () => Promise<void>, fallback: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage('');
    try { await work(); }
    catch { setMessage(fallback); }
    finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return <View style={s.group}>
    <Label>{type === 'region' ? '지역 방문 후기' : '장소 방문 후기'}</Label>
    {isDemo && <Copy>데모 모드 · 이 기기에만 저장되는 후기입니다.</Copy>}
    {readFailed && <View style={s.group}><Copy>후기를 불러오지 못했어요.</Copy>
      <Button quiet label="후기 다시 불러오기" onPress={() => void reload()}/></View>}
    {!readFailed && items === null && <Copy>후기를 불러오는 중이에요.</Copy>}
    {!readFailed && items?.length === 0 && <Copy>아직 방문 후기가 없어요</Copy>}
    {items?.map(item => <View style={s.card} key={item.id}>
      <Text style={s.eyebrow}>{'★'.repeat(item.rating) + ' · ' + item.rating + '/5 · ' +
        new Date(item.created_at).toLocaleDateString('ko-KR')}</Text>
      {isDemo && <Text style={s.eyebrow}>이 기기의 데모 후기</Text>}
      <Copy>{item.body}</Copy>
      <View style={s.row}>
        {author === item.author_id && <>
          <Button quiet disabled={busy} label="수정" onPress={() => {
            setConfirm(undefined);
            setEditing(item.id);
            setBody(item.body);
            setRating(item.rating);
            setWriting(true);
          }}/>
          <Button quiet disabled={busy} label="삭제" onPress={() => setConfirm({action:'delete',id:item.id})}/>
        </>}
        {!isDemo && author !== item.author_id && <Button quiet disabled={busy} label="신고" onPress={() => {
          if (author) setConfirm({action:'report',id:item.id});
          else setMessage('신고하려면 먼저 로그인해 주세요.');
        }}/>}
      </View>
      {confirm?.id === item.id && <View style={s.group}>
        <Copy>{confirm.action === 'delete' ? '이 후기를 삭제할까요?' : '이 후기를 부적절한 내용으로 신고할까요?'}</Copy>
        <View style={s.row}>
          <Button disabled={busy} label={confirm.action === 'delete' ? '삭제 확인' : '신고 제출'}
            onPress={() => void act(async () => {
              if (confirm.action === 'delete') {
                await removeReview(target,item.id);
                if (editing === item.id) reset();
                await reload();
                setMessage('후기를 삭제했어요.');
              } else {
                await reportReview(item.id,author);
                setMessage('신고가 접수됐어요.');
              }
              setConfirm(undefined);
            },'처리하지 못했어요. 다시 시도해 주세요.')}/>
          <Button quiet disabled={busy} label="취소" onPress={() => setConfirm(undefined)}/>
        </View>
      </View>}
    </View>)}
    {!author && <Login/>}
    {author && !writing && <Button label={isDemo ? '데모 후기 작성' : '후기 작성'} onPress={() => setWriting(true)}/>}
    {author && writing && <View style={s.card}>
      <Label>{editing ? '후기 수정' : '방문 후기 작성'}</Label>
      <View style={s.row}>{[1,2,3,4,5].map(value => <Chip key={value} label={value + '점'} selected={value === rating}
        onPress={() => setRating(value)}/>)}</View>
      <TextInput accessibilityLabel="후기 본문" placeholder="방문 경험을 적어 주세요" multiline maxLength={1000}
        style={[s.input,{minHeight:100,textAlignVertical:'top'}]} value={body} onChangeText={setBody}/>
      <Button label="후기 저장" disabled={busy || !rating || !body.trim()} onPress={() => void act(async () => {
        await saveReview(target,author,{rating,body},editing);
        reset();
        await reload();
        setMessage('후기를 저장했어요.');
      },'후기를 저장하지 못했어요. 다시 시도해 주세요.')}/>
      <Button quiet label="작성 취소" disabled={busy} onPress={reset}/>
    </View>}
    {!!message && <Text accessibilityLiveRegion="polite" role="status" style={s.copy}>{message}</Text>}
    {!isDemo && !!author && <Button quiet label="로그아웃" disabled={busy} onPress={() => void act(async () => {
      const {error} = await supabase!.auth.signOut({scope:'local'});
      if (error) throw error;
    },'로그아웃을 완료하지 못했어요.')}/>}
  </View>;
}

function Login() {
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function authenticate(signUp: boolean) {
    if (!supabase || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const credentials = {email:email.trim(),password};
      const {data,error} = signUp ? await supabase.auth.signUp(credentials) : await supabase.auth.signInWithPassword(credentials);
      if (error) setMessage(signUp ? '가입하지 못했어요. 이메일과 비밀번호를 확인해 주세요.' : '로그인하지 못했어요. 이메일, 비밀번호, 이메일 인증 여부를 확인해 주세요.');
      else if (!data.session) setMessage('받은 이메일에서 가입을 인증한 뒤 이 화면에서 로그인해 주세요.');
    } catch {
      setMessage('서비스에 연결하지 못했어요. 다시 시도해 주세요.');
    } finally { setBusy(false); }
  }
  return <View style={s.card}>
    <Copy>로그인하면 후기를 작성하거나 신고할 수 있어요.</Copy>
    <TextInput accessibilityLabel="이메일" style={s.input} keyboardType="email-address" autoCapitalize="none"
      autoComplete="email" placeholder="이메일" value={email} onChangeText={setEmail}/>
    <TextInput accessibilityLabel="비밀번호" style={s.input} secureTextEntry placeholder="비밀번호"
      value={password} onChangeText={setPassword}/>
    <View style={s.row}>
      <Button label="로그인" disabled={busy || !email.trim() || !password} onPress={() => void authenticate(false)}/>
      <Button quiet label="가입" disabled={busy || !email.trim() || !password} onPress={() => void authenticate(true)}/>
    </View>
    {!!message && <Text accessibilityLiveRegion="polite" style={s.copy}>{message}</Text>}
  </View>;
}
