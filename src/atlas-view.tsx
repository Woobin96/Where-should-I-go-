import { colors } from './theme';
import type { CSSProperties } from 'react';
import { useEffect,useRef,useState } from 'react';
import type * as Leaflet from 'leaflet';
import type { FeatureCollection } from 'geojson';
import 'leaflet/dist/leaflet.css';
import './national-map.css';
import provinces from '../assets/map/provinces.json';
import districts from '../assets/map/districts.json';
import { courses } from './courses';
import { spots, spotById, districtById, type Camera, type Filter, type Focus } from './atlas-data';

const mapStyle=Object.fromEntries(Object.entries(colors).map(([name,color])=>['--'+name,color])) as CSSProperties;

export type MapProps={
  category:Filter; focus:Focus|null; initial:Camera|null; selected:string; visited:string[];
  onPick:(kind:'province'|'district'|'place',id:string)=>Promise<void>;
  onMove:(camera:Camera)=>Promise<void>; onReset:()=>Promise<void>;
};
const country:[Leaflet.LatLngTuple,Leaflet.LatLngTuple]=[[33.08,124.55],[38.66,132.00]];
const anchors:Record<string,Leaflet.LatLngTuple>={
  서울:[37.57,126.98],인천:[37.46,126.60],경기:[37.25,127.22],강원:[37.75,128.4],
  충남:[36.53,126.83],충북:[36.87,127.85],대전:[36.35,127.38],세종:[36.54,127.26],
  전북:[35.75,127.1],전남:[34.81,126.69],광주:[35.16,126.85],경북:[36.36,128.85],
  경남:[35.39,128.22],대구:[35.87,128.60],울산:[35.53,129.31],부산:[35.15,129.06],제주:[33.39,126.56],
};
const symbols:Record<string,string>={'관광지':'◆','맛집':'食','카페':'☕','숙소':'⌂','체험':'✦'};
export default function AtlasView(props:MapProps){
  const root=useRef<HTMLDivElement>(null);
  const mapRef=useRef<Leaflet.Map|null>(null);
  const latest=useRef(props);
  latest.current=props;
  const redraw=useRef(()=>{});
  const go=useRef<(focus:Focus)=>void>(()=>{});
  const [zoom,setZoom]=useState(0);
  const [roadError,setRoadError]=useState(false);
  const [laidOut,setLaidOut]=useState(false);
  useEffect(()=>{
    const host=root.current;
    if(!host)return;
    const measure=()=>{if(host.clientWidth>0&&host.clientHeight>0)setLaidOut(true);};
    const observer=new ResizeObserver(measure);
    observer.observe(host);measure();
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!root.current||!laidOut)return;
    const L:typeof Leaflet=require('leaflet');
    const map=L.map(root.current,{zoomControl:false,attributionControl:false,maxBounds:[[31,121],[41,135]],
      maxZoom:17,zoomSnap:0.25,zoomDelta:1,maxBoundsViscosity:1});
    mapRef.current=map;
    const home=()=>map.fitBounds(country,{padding:[8,8],animate:false});
    const initial=latest.current.initial;
    if(initial)map.setView([initial.lat,initial.lng],initial.zoom);else home();
    const areaBounds=new Map<string,Leaflet.LatLngBounds>();
    function polygons(data:FeatureCollection,level:'district'|'province'){
      return L.geoJSON(data,{style:{color:colors.boundary,weight:1,fillColor:colors.land,fillOpacity:0.95},
        onEachFeature(f,layer){
          const id=String(f.properties.id??f.properties.name);
          areaBounds.set(id,(layer as Leaflet.Polygon).getBounds());
          layer.on('click',()=>{
            const category=latest.current.category;
            const matches=category==='전체'||spots.some(p=>p.category===category&&
              (level==='district'?p.district===id:districtById.get(p.district)?.province===id));
            if(matches)void latest.current.onPick(level,id);
          });
          layer.on('add',()=> (layer as Leaflet.Path).getElement()?.setAttribute('data-'+level,id));
        }});
    }
    const provincesLayer=polygons(provinces as FeatureCollection,'province').addTo(map);
    const districtsLayer=polygons(districts as FeatureCollection,'district');
    const streetPane=map.createPane('streets');
    streetPane.style.zIndex='405';
    streetPane.style.pointerEvents='none';
    map.createPane('courseLines').style.zIndex='420';
    const streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      pane:'streets',minZoom:11,maxZoom:17,keepBuffer:1,updateWhenIdle:true,
    }).on('tileerror',()=>setRoadError(true)).on('tileload',()=>setRoadError(false));
    const pins=L.layerGroup().addTo(map);
    let location:Leaflet.CircleMarker|undefined;
    function marker(latlng:Leaflet.LatLngTuple,label:string,aria:string,cls:string,click:()=>void,offset=0){
      const button=document.createElement('button');
      button.type='button';button.className='atlas-pin '+cls;
      button.textContent=label;button.setAttribute('aria-label',aria);
      if(offset)button.style.marginLeft=offset+'px';
      L.DomEvent.disableClickPropagation(button);button.onclick=click;
      L.marker(latlng,{keyboard:false,icon:L.divIcon({className:'atlas-anchor',html:button,iconSize:[0,0],iconAnchor:[0,0]})}).addTo(pins);
    }
    function render(){
      const z=map.getZoom(),{category,selected,visited}=latest.current;
      setZoom(z);pins.clearLayers();
      const detail=z>=8;
      if(z>=11&&!map.hasLayer(streets))streets.addTo(map);
      if(z<11&&map.hasLayer(streets))streets.remove();
      if(detail && !map.hasLayer(districtsLayer))districtsLayer.addTo(map);
      if(!detail && map.hasLayer(districtsLayer))map.removeLayer(districtsLayer);
      provincesLayer.setStyle(f=>({fillColor:visited.includes(f?.properties.name)?colors.visited:colors.province}));
      const selectedDistrict=spotById.get(selected)?.district??selected;
      districtsLayer.setStyle(f=>({fillColor:f?.properties.id===selectedDistrict?colors.visited:colors.land,color:colors.boundary}));
      provincesLayer.bringToBack();
      const all=spots.filter(p=>category==='전체'||p.category===category);
      const visible=map.getBounds().pad(0.08);
      if(!detail){
        const labels:Leaflet.Point[]=[];
        const size=map.getSize();
        for(const [province,pos] of Object.entries(anchors)){
          const count=all.filter(p=>districtById.get(p.district)?.province===province).length;
          if(!count||!visible.contains(pos))continue;
          const origin=map.latLngToContainerPoint(pos);
          let best=origin, distance=Infinity;
          // Reserve one label-width per province so metropolitan areas are selectable on a phone.
          for(let dx=-4;dx<=4;dx++)for(let dy=-6;dy<=6;dy++){
            const point=L.point(origin.x+dx*18,origin.y+dy*12);
            if(point.x<27||point.x>size.x-27||point.y<68||point.y>size.y-28)continue;
            if(point.x>size.x-84&&point.y>size.y-174)continue;
            if(labels.some(old=>Math.abs(old.x-point.x)<52&&Math.abs(old.y-point.y)<23))continue;
            const cost=point.distanceTo(origin);
            if(cost<distance){best=point;distance=cost;}
          }
          labels.push(best);
          const end=map.containerPointToLatLng(best);
          if(distance>8&&Number.isFinite(distance))L.polyline([pos,end],{interactive:false,color:colors.boundary,weight:1}).addTo(pins);
          marker([end.lat,end.lng],province+' '+count,province+' 지역 '+count+'곳',selected===province?'province picked':'province',()=>void latest.current.onPick('province',province));
        }
      }else if(z<11){
        for(const c of courses){
          const local=all.filter(p=>p.district===c.id);
          if(!local.length)continue;
          const pos:Leaflet.LatLngTuple=[local[0].lat,local[0].lng];
          if(visible.contains(pos))marker(pos,c.name+' '+local.length,c.id+' 지도 핀',selected===c.id?'district picked':'district',()=>void latest.current.onPick('district',c.id));
        }
      }else{
        const course=category==='전체'?districtById.get(selected):undefined;
        if(course)L.polyline(course.stops.map(s=>[s.lat,s.lng]),{pane:'courseLines',interactive:false,color:colors.primary,dashArray:'5 5',weight:3}).addTo(pins);
        const bins=new Map<string,typeof all>();
        for(const p of all){
          if(!visible.contains([p.lat,p.lng]))continue;
          const xy=map.project([p.lat,p.lng],z);
          const key=Math.floor(xy.x/40)+':'+Math.floor(xy.y/38);
          const group=bins.get(key)??[];group.push(p);bins.set(key,group);
        }
        for(const group of bins.values()){
          const first=group[0];
          if(group.length>1 && z<17){
            marker([first.lat,first.lng],String(group.length),group.length+'개 장소 확대','cluster',()=>map.setView([first.lat,first.lng],Math.min(17,z+2)));
          }else group.forEach((p,i)=>{
            const step=course?.stops.findIndex(s=>s.name===p.name)??-1;
            marker([p.lat,p.lng],selected===p.id?p.name:step>=0?String(step+1):symbols[p.category],p.name+' 장소 핀','place'+(selected===p.id?' picked':''),()=>void latest.current.onPick('place',p.id),(i-(group.length-1)/2)*38);
          });
        }
      }
    }
    function moved(){
      render();const b=map.getBounds(),c=map.getCenter();
      void latest.current.onMove({lat:c.lat,lng:c.lng,zoom:map.getZoom(),north:b.getNorth(),south:b.getSouth(),west:b.getWest(),east:b.getEast()});
    }
    go.current=f=>{
      if(f.kind==='country'){home();return;}
      if(f.kind==='location' && f.lat!==undefined && f.lng!==undefined){
        location?.remove();
        location=L.circleMarker([f.lat,f.lng],{pane:'courseLines',interactive:false,radius:8,color:colors.surface,weight:3,fillColor:colors.location,fillOpacity:1}).addTo(map);
        map.setView([f.lat,f.lng],13,{animate:false});return;
      }
      if(f.kind==='province' && f.id){
        const bounds=areaBounds.get(f.id);if(bounds)map.setView(anchors[f.id],Math.max(8,Math.min(10,map.getBoundsZoom(bounds))),{animate:false});
      }else if(f.kind==='district' && f.id){
        const c=districtById.get(f.id);if(c)map.fitBounds(L.latLngBounds(c.stops.map(p=>[p.lat,p.lng])),{padding:[36,36],maxZoom:15,animate:false});
      }else if(f.id){
        const p=spotById.get(f.id);if(p)map.setView([p.lat,p.lng],Math.max(15,map.getZoom()),{animate:false});
      }
    };
    redraw.current=render;
    map.setMinZoom(Math.min(map.getBoundsZoom(L.latLngBounds(country),false,L.point(16,16)),7.75));
    moved();map.on('moveend',moved);
    const observer=new ResizeObserver(()=>{map.invalidateSize();render();});observer.observe(root.current);
    return ()=>{observer.disconnect();map.remove();mapRef.current=null;};
  },[laidOut]);
  useEffect(()=>{redraw.current();},[props.category,props.selected,props.visited]);
  useEffect(()=>{if(laidOut&&props.focus)go.current(props.focus);},[props.focus?.seq,laidOut]);
  return <div className="travel-atlas" style={mapStyle} data-zoom={zoom}>
    <div className="atlas-canvas" ref={root} role="region" aria-label="대한민국 전국 여행 지도"/>
    <div className="atlas-controls">
      <button aria-label="지도 확대" onClick={()=>mapRef.current?.zoomIn()}>＋</button>
      <button aria-label="지도 축소" onClick={()=>mapRef.current?.zoomOut()}>−</button>
      <button aria-label="전국 보기" onClick={()=>void props.onReset()}>전국</button>
    </div>
    <div className="atlas-credit">{zoom>=11&&<>{roadError&&'기본 지도 · '}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a><br/></>}geoBoundaries · citypopulation.de (CC BY 3.0) · Natural Earth</div>
  </div>;
}

