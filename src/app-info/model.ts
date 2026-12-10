export const repository = 'Woobin96/Where-should-I-go-';
export const projectUrl = 'https://github.com/' + repository;
const workflow = 'https://api.github.com/repos/' + repository + '/actions';

export type BuildInfo = { version: string | null; build: string | null; kind: 'installed' | 'web' | 'preview' };
export function describeVersion(info: BuildInfo) {
  const suffix = info.kind === 'web' ? ' · 웹' : info.kind === 'preview' ? ' · Expo Go' : '';
  const number = info.kind === 'installed' && info.build ? ' (' + info.build + ')' : '';
  return '어디가지? ' + (info.version ? 'v' + info.version : '버전 확인 불가') + number + suffix;
}

type Update = {message: string; url?: string};
type Artifact = {name: string; expired: boolean; id: number};
export async function lookupAndroidUpdate(build: string | null, signal: AbortSignal, request = fetch): Promise<Update> {
  if (!build || !/^\d+$/.test(build)) return {message:'설치된 빌드 번호를 확인할 수 없어요.'};
  async function json(url: string) {
    const response = await request(url, {signal, headers:{Accept:'application/vnd.github+json'}});
    if (!response.ok) throw new Error('GitHub ' + response.status);
    return response.json();
  }
  const runs = await json(workflow + '/workflows/android-apk.yml/runs?branch=main&status=success&per_page=1');
  const id = runs.workflow_runs[0]?.id;
  const unavailable = {message:'비교할 수 있는 Android 배포 정보가 아직 없어요.'};
  if (!Number.isSafeInteger(id)) return unavailable;
  const result = await json(workflow + '/runs/' + id + '/artifacts');
  const artifacts: Artifact[] = result.artifacts;
  const apk = artifacts.find(a => a.name === 'eodigaji.apk' && !a.expired);
  const metadata = artifacts.find(a => !a.expired && a.name.startsWith('android-version-'));
  const match = /^android-version-(\d+)-([\w.+-]+)$/.exec(metadata?.name ?? '');
  if (!apk || !Number.isSafeInteger(apk.id) || !match) return unavailable;
  const latest = Number(match[1]);
  if (latest === Number(build)) return {message:'최신 Android 버전을 사용 중이에요.'};
  if (latest < Number(build)) return {message:'설치된 빌드가 현재 공개된 Android 빌드보다 새로워요.'};
  return {message:'새 버전 v' + match[2] + ' (' + latest + ')을 받을 수 있어요. GitHub 로그인이 필요할 수 있어요.', url:projectUrl + '/actions/runs/' + id + '/artifacts/' + apk.id};
}

export type Diagnostics = { version: string; build: string; os: string; model: string };
export function reportText(info: Diagnostics, body: string) {
  return ['어디가지? 문의 및 오류 제보', '', body.trim(), '', '앱 버전  ' + info.version, '빌드 번호  ' + info.build,
    'OS 버전  ' + info.os, '단말 모델  ' + info.model].join('\n');
}
