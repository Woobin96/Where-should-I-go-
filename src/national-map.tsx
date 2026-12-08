'use dom';

import { useEffect, useRef, useState } from 'react';
import type { DOMProps } from 'expo/dom';
import type { FeatureCollection } from 'geojson';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './national-map.css';
import provinces from '../assets/map/provinces.json';
import districts from '../assets/map/districts.json';

const coursePins = [
  {id:'wonju',name:'원주',lat:37.350,lng:127.949},
  {id:'gangneung',name:'강릉',lat:37.772,lng:128.948},
  {id:'jeonju',name:'전주',lat:35.815,lng:127.151},
  {id:'gunsan',name:'군산',lat:35.989,lng:126.712},
  {id:'gyeongju',name:'경주',lat:35.837,lng:129.210},
];
const referencePoints: [string,number,number][] = [
  ['서울',37.567,126.978],['대전',36.350,127.385],['부산',35.180,129.076],
  ['제주',33.41,126.55],['울릉도',37.49,130.87],['독도',37.24,131.87],
  ['백령도',37.97,124.66],['마라도',33.12,126.27],
];
const country: [Leaflet.LatLngTuple,Leaflet.LatLngTuple] = [[33.08,124.55],[38.66,132.00]];
const maxZoom = 10;
export default function NationalMap({selectedId,onSelect}:{
  selectedId:string; onSelect:(id:string)=>Promise<void>; dom?:DOMProps;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const buttons = useRef(new Map<string,HTMLButtonElement>());
  const latest = useRef({selectedId,onSelect});
  latest.current = {selectedId,onSelect};
  const [zoom,setZoom] = useState(0);
  const [minZoom,setMinZoom] = useState(0);
  useEffect(() => {
    if (!container.current) return;
    const L:typeof Leaflet = require('leaflet');
    const map = L.map(container.current,{zoomControl:false,attributionControl:false,preferCanvas:true,
      maxBounds:[[31,121],[41,135]],maxBoundsViscosity:1,maxZoom,zoomSnap:0.25,zoomDelta:1});
    map.fitBounds(country,{padding:[12,12],animate:false});
    mapRef.current = map;
    const provinceLayer = L.geoJSON(provinces as FeatureCollection,{
      onEachFeature(feature,layer) { layer.bindTooltip(String(feature.properties.name),{sticky:true}); layer.on('click',() => layer.openTooltip()); },
      style:{stroke:true,color:'#928A82',weight:1,fillColor:'#E0DDCF',fillOpacity:1},
    }).addTo(map);
    const detailLayer = L.geoJSON(districts as FeatureCollection,{
      style:{color:'#A29A90',weight:1,fillColor:'#E6E2D5',fillOpacity:1},
      onEachFeature(feature,layer) {
        layer.bindTooltip(String(feature.properties.name),{direction:'center',className:'boundary-label',sticky:true});
        layer.on('click',() => layer.openTooltip());
      },
    });
    for (const [name,lat,lng] of referencePoints) {
      const island = ['독도','마라도','백령도','울릉도'].includes(name);
      L.circleMarker([lat,lng],{radius:island ? 2.5 : 2,color:'#736A70',weight:1,fillOpacity:1,interactive:false})
        .bindTooltip(name,{permanent:true,direction:name==='독도'?'left':'right',offset:[1,0],className:'atlas-label'}).addTo(map);
    }
    for (const pin of coursePins) {
      const button = document.createElement('button');
      button.type='button';
      button.className='course-pin' + (pin.id==='gunsan'?' west':'');
      button.textContent=pin.name;
      button.setAttribute('aria-label',pin.name+' 지도 핀');
      button.setAttribute('aria-pressed',String(latest.current.selectedId === pin.id));
      L.DomEvent.disableClickPropagation(button);
      button.onclick=() => {void latest.current.onSelect(pin.id);};
      buttons.current.set(pin.id,button);
      L.marker([pin.lat,pin.lng],{keyboard:false,interactive:false,icon:L.divIcon({
        html:button,className:'atlas-marker',iconSize:[0,0],iconAnchor:[0,0],
      })}).addTo(map);
    }
    let homeZoom=0;
    function measure(reset:boolean) {
      map.invalidateSize();
      map.setMinZoom(0);
      homeZoom = map.getBoundsZoom(L.latLngBounds(country),false,L.point(24,24));
      map.setMinZoom(homeZoom);
      setMinZoom(homeZoom);
      if (reset) map.fitBounds(country,{padding:[12,12],animate:false});
    }
    function update() {
      const z=map.getZoom();
      setZoom(z);
      if (z>=8 && !map.hasLayer(detailLayer)) detailLayer.addTo(map);
      if (z<8 && map.hasLayer(detailLayer)) map.removeLayer(detailLayer);
      provinceLayer.bringToBack();
    }
    measure(true);
    update();
    map.on('zoomend',update);
    const observer=new ResizeObserver(() => {measure(map.getZoom()<=homeZoom); update();});
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current=null;
      buttons.current.clear();
    };
  },[]);
  useEffect(() => {
    for(const [id,button] of buttons.current) button.setAttribute('aria-pressed',String(id===selectedId));
  },[selectedId]);
  return <div className="travel-atlas" data-zoom={zoom}>
    <div ref={container} className="atlas-canvas" role="region" aria-label="대한민국 전국 여행 지도"/>
    <div className="atlas-controls">
      <button aria-label="지도 확대" disabled={zoom>=maxZoom} onClick={()=>mapRef.current?.zoomIn()}>＋</button>
      <button aria-label="지도 축소" disabled={zoom<=minZoom} onClick={()=>mapRef.current?.zoomOut()}>−</button>
      <button className="atlas-reset" onClick={()=>mapRef.current?.fitBounds(country,{padding:[12,12]})}>전국 보기</button>
    </div>
    <div className="atlas-credit">경계 · geoBoundaries · citypopulation.de (CC BY 3.0) · Natural Earth</div>
  </div>;
}


