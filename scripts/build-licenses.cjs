// Collect notices from the npm packages in the production lockfile.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const lock = require('../package-lock.json');
const notices = [];
const entries = [];
for (const [directory, locked] of Object.entries(lock.packages)) {
  if (!directory || locked.dev) continue;
  const folder = path.join(root, directory);
  if (!fs.existsSync(path.join(folder, 'package.json'))) continue;
  const pkg = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));
  if (entries.some(entry => entry.name === pkg.name && entry.version === pkg.version)) continue;
  const files = fs.readdirSync(folder,{withFileTypes:true}).filter(item => item.isFile() && /^(licen[sc]e|copying|notice)([.-]|$)/i.test(item.name));
  const text = files.map(item => fs.readFileSync(path.join(folder,item.name),'utf8').trim()).join('\n\n');
  let notice = notices.indexOf(text);
  if (text && notice === -1) notice = notices.push(text)-1;
  const license = typeof pkg.license === 'string' ? pkg.license : locked.license;
  entries.push({name:pkg.name, version:pkg.version, license:license ?? '패키지 참조', notice});
}
entries.sort((a,b) => a.name.localeCompare(b.name,'en') || a.version.localeCompare(b.version,'en'));
fs.writeFileSync(path.join(root,'src/app-info/licenses.json'), JSON.stringify({entries,notices})+'\n');
