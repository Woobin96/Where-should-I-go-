'use dom';

import { useEffect, useRef, useState } from 'react';
import type { DOMProps } from 'expo/dom';
import type { FeatureCollection } from 'geojson';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './national-map.css';
import provinces from '../assets/map/provinces.json';
import districts from '../assets/map/districts.json';
import courses from '../assets/map/courses.json';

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
const maxZoom = 16;
export default function NationalMap({selectedId,province,onSelect,onProvince}:{
  selectedId:string; province:string; onSelect:(id:string)=>Promise<void>; onProvince:(name:string)=>Promise<void>; dom?:DOMProps;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const buttons = useRef(new Map<string,HTMLButtonElement>());
  const latest = useRef({selectedId,province,onSelect,onProvince});
  latest.current = {selectedId,province,onSelect,onProvince};
  const focus = useRef<() => void>(() => {});
  const [zoom,setZoom] = useState(0);
  const [minZoom,setMinZoom] = useState(0);
  useEffect(() => {
    if (!container.current) return;
    const L:typeof Leaflet = require('leaflet');
    const map = L.map(container.current,{zoomControl:false,attributionControl:false,
      maxBounds:[[31,121],[41,135]],maxBoundsViscosity:1,maxZoom,zoomSnap:0.25,zoomDelta:1});
    map.fitBounds(country,{padding:[12,12],animate:false});
    mapRef.current = map;
    const provinceBounds = new Map<string,Leaflet.LatLngBounds>();
    const districtBounds = new Map<string,Leaflet.LatLngBounds>();
    const provinceLayer = L.geoJSON(provinces as FeatureCollection,{
      onEachFeature(feature,layer) {
        const name = String(feature.properties.name);
        provinceBounds.set(name,(layer as Leaflet.Polygon).getBounds());
        layer.bindTooltip(name,{sticky:true});
        layer.on('click',() => {void latest.current.onProvince(name);});
        layer.on('add',() => (layer as Leaflet.Path).getElement()?.setAttribute('data-province',name));
      },
      style:{stroke:true,color:'#928A82',weight:1,fillColor:'#E0DDCF',fillOpacity:1},
    }).addTo(map);
    const detailLayer = L.geoJSON(districts as FeatureCollection,{
      style:{color:'#A29A90',weight:1,fillColor:'#E6E2D5',fillOpacity:1},
      onEachFeature(feature,layer) {
        const id = String(feature.properties.id);
        districtBounds.set(id,(layer as Leaflet.Polygon).getBounds());
        layer.bindTooltip(String(feature.properties.name),{direction:'center',className:'boundary-label',sticky:true});
        layer.on('click',() => {void latest.current.onSelect(id);});
        layer.on('add',() => (layer as Leaflet.Path).getElement()?.setAttribute('data-district',id));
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
      const id = districts.features.find(f => f.properties.name === pin.name + '시')!.properties.id;
      button.setAttribute('aria-pressed',String(latest.current.selectedId === id));
      L.DomEvent.disableClickPropagation(button);
      button.onclick=() => {void latest.current.onSelect(id);};
      buttons.current.set(id,button);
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
      const showDistricts = z>=8 || Boolean(latest.current.province);
      if (showDistricts && !map.hasLayer(detailLayer)) detailLayer.addTo(map);
      if (!showDistricts && map.hasLayer(detailLayer)) map.removeLayer(detailLayer);
      provinceLayer.bringToBack();
    }
    const courseLayer = L.layerGroup().addTo(map);
    focus.current = () => {
      const {selectedId,province} = latest.current;
      let bounds = districtBounds.get(selectedId) ?? provinceBounds.get(province);
      courseLayer.clearLayers();
      const course = courses.find(item => item.id === selectedId);
      const hasEditorialPin = coursePins.some(pin => course?.name === pin.name + '시');
      if (course && !hasEditorialPin) {
        const points:Leaflet.LatLngTuple[] = course.stops.map(stop => [stop.lat,stop.lng]);
        L.polyline(points,{color:'#534B52',dashArray:'4 6',weight:3,interactive:false}).addTo(courseLayer);
        course.stops.forEach((stop,index) => {
          const title = (index + 1) + '. ' + stop.name;
          const caption = document.createElement('span');
          caption.textContent = title;
          L.marker(points[index],{title,alt:title,icon:L.divIcon({
            className:'course-number',html:String(index+1),iconSize:[24,24],iconAnchor:[12,12],
          })}).bindTooltip(caption).addTo(courseLayer);
        });
        bounds = L.latLngBounds(points).pad(0.3);
      }
      detailLayer.setStyle(feature => feature?.properties.id === selectedId
        ? {color:'#2D232E',weight:3,fillColor:'#A89CA7',fillOpacity:1}
        : {color:'#A29A90',weight:1,fillColor:'#E6E2D5',fillOpacity:1});
      map.fitBounds(bounds ?? country,{padding:[12,12],maxZoom:course && !hasEditorialPin ? 16 : 12,animate:false});
      update();
    };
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
    focus.current();
  },[selectedId,province]);
  return <div className="travel-atlas" data-zoom={zoom}>
    <div ref={container} className="atlas-canvas" role="region" aria-label="대한민국 전국 여행 지도"/>
    <div className="atlas-controls">
      <button aria-label="지도 확대" disabled={zoom>=maxZoom} onClick={()=>mapRef.current?.zoomIn()}>＋</button>
      <button aria-label="지도 축소" disabled={zoom<=minZoom} onClick={()=>mapRef.current?.zoomOut()}>−</button>
      <button className="atlas-reset" onClick={()=>{
        mapRef.current?.fitBounds(country,{padding:[12,12],animate:false});
        void latest.current.onProvince('');
      }}>전국 보기</button>
    </div>
    <div className="atlas-credit">경계 · geoBoundaries · citypopulation.de (CC BY 3.0) · Natural Earth</div>
  </div>;
}


