const {getDefaultConfig}=require('expo/metro-config');
const {buildMapDocument}=require('./scripts/build-map.cjs');
buildMapDocument();
const config=getDefaultConfig(__dirname);
for(const ext of ['wasm','db'])if(!config.resolver.assetExts.includes(ext))config.resolver.assetExts.push(ext);
const enhance=config.server.enhanceMiddleware;
config.server.enhanceMiddleware=(middleware,server)=>{
  const nextMiddleware=enhance?enhance(middleware,server):middleware;
  return (req,res,next)=>{
    res.setHeader('Cross-Origin-Embedder-Policy','credentialless');
    res.setHeader('Cross-Origin-Opener-Policy','same-origin');
    return nextMiddleware(req,res,next);
  };
};
module.exports=config;
