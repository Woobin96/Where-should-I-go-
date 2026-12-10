import { zipSync, strToU8 } from 'fflate';
import { Platform } from 'react-native';

export async function exportReport(text: string, screenshotUri?: string) {
  const files: Record<string, Uint8Array> = {'report.txt':strToU8(text)};
  if (Platform.OS === 'web') {
    if (screenshotUri) {
      const image = await fetch(screenshotUri);
      if (!image.ok) throw new Error('image');
      files['screenshot.jpg'] = new Uint8Array(await image.arrayBuffer());
    }
    const bytes = Uint8Array.from(zipSync(files,{level:0}));
    const url = URL.createObjectURL(new Blob([bytes.buffer],{type:'application/zip'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'eodigaji-report.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  const {File,Paths,Directory} = await import('expo-file-system');
  const sharing = await import('expo-sharing');
  if (!await sharing.isAvailableAsync()) throw new Error('sharing');
  if (screenshotUri) files['screenshot.jpg'] = await new File(screenshotUri).bytes();
  const dir = new Directory(Paths.cache,'eodigaji-reports');
  dir.create({idempotent:true});
  // A receiving app may still be copying the last share. Retire older drafts on the next export.
  for (const previous of dir.list()) {
    if (previous instanceof File && previous.modificationTime && previous.modificationTime < Date.now()-86400000) previous.delete();
  }
  const file = new File(dir,'report-' + Date.now() + '.zip');
  file.create();
  file.write(zipSync(files,{level:0}));
  await sharing.shareAsync(file.uri,{mimeType:'application/zip',UTI:'public.zip-archive',dialogTitle:'제보 파일 공유'});
}
