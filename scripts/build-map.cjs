const {buildSync}=require('esbuild');
const fs=require('node:fs');
const path=require('node:path');

// Keep the release map independent of the file origin, Metro and remote resources.
function buildMapDocument(){
  const root=path.resolve(__dirname,'..');
  const result=buildSync({
    absWorkingDir:root,entryPoints:['src/atlas-document.tsx'],bundle:true,write:false,
    outfile:'atlas.js',format:'iife',platform:'browser',target:'chrome80',minify:true,
    jsx:'automatic',loader:{'.png':'dataurl'},define:{'process.env.NODE_ENV':'"production"'},
  });
  const css=result.outputFiles.find(file=>file.path.endsWith('.css')).text;
  const js=result.outputFiles.find(file=>file.path.endsWith('.js')).text;
  const html='<!doctype html><html lang="ko"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>대한민국 여행 지도</title><style>html,body,#map-root{width:100%;height:100%;margin:0;overflow:hidden}'+css+
    '</style></head><body><div id="map-root"></div><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
  const file=path.join(root,'src/generated/atlas-document.js');
  const output='module.exports = '+JSON.stringify(html)+';\n';
  fs.mkdirSync(path.dirname(file),{recursive:true});
  if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==output)fs.writeFileSync(file,output);
}
module.exports={buildMapDocument};
if(require.main===module)buildMapDocument();
