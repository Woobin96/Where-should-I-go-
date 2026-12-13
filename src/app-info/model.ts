export const repository = 'Woobin96/Where-should-I-go-';
export const projectUrl = 'https://github.com/' + repository;
const latestRelease = 'https://api.github.com/repos/' + repository + '/releases/latest';

export type BuildInfo = { version: string | null; build: string | null; kind: 'installed' | 'web' | 'preview' };
export function describeVersion(info: BuildInfo) {
  const suffix = info.kind === 'web' ? ' · 웹' : info.kind === 'preview' ? ' · Expo Go' : '';
  const number = info.kind === 'installed' && info.build ? ' (' + info.build + ')' : '';
  return '어디가지? ' + (info.version ? 'v' + info.version : '버전 확인 불가') + number + suffix;
}

export type Apk = {url:string; sha256:string; size:number; code:number};
export type Update = {message:string; apk?:Apk};
type Asset = {name:string; digest?:string; size:number; state:string; browser_download_url:string};

export async function lookupAndroidUpdate(build: string | null, signal: AbortSignal, request = fetch): Promise<Update> {
  if (!build || !/^\d+$/.test(build)) return {message:'설치된 빌드 번호를 확인할 수 없어요.'};
  const response = await request(latestRelease,{signal,headers:{Accept:'application/vnd.github+json'}});
  if (response.status===404) return {message:'공개된 Android 버전이 아직 없어요.'};
  if (!response.ok) throw new Error('GitHub ' + response.status);
  const release = await response.json();
  const match = /^android-([1-9]\d*)-([\w.+-]+)$/.exec(release.tag_name);
  const assets:Asset[] = release.assets;
  const file = assets.find(asset=>asset.name==='eodigaji.apk' && asset.state==='uploaded');
  const digest = /^sha256:([0-9a-f]{64})$/.exec(file?.digest ?? '');
  const url = projectUrl+'/releases/download/'+release.tag_name+'/eodigaji.apk';
  if (!match || release.draft || release.prerelease || !digest || file?.browser_download_url!==url ||
      !Number.isSafeInteger(file.size) || file.size<=0) throw new Error('Invalid Android release');
  const code = Number(match[1]);
  if (code === Number(build)) return {message:'최신 Android 버전을 사용 중이에요.'};
  if (code < Number(build)) return {message:'설치된 빌드가 공개된 Android 빌드보다 새로워요.'};
  return {message:'새 버전 v'+match[2]+' ('+code+') · '+Math.ceil(file.size/1048576)+' MB', apk:{url,sha256:digest[1],size:file.size,code}};
}

export type Diagnostics = { version: string; build: string; os: string; model: string };
export function reportText(info: Diagnostics, body: string) {
  return ['어디가지? 문의 및 오류 제보', '', body.trim(), '', '앱 버전  ' + info.version, '빌드 번호  ' + info.build,
    'OS 버전  ' + info.os, '단말 모델  ' + info.model].join('\n');
}
