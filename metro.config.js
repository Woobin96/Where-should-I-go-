const {getDefaultConfig}=require('expo/metro-config');
const {buildMapDocument}=require('./scripts/build-map.cjs');
buildMapDocument();
module.exports=getDefaultConfig(__dirname);
