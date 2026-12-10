import {pageSize,type Criteria,type Cursor,type PlaceCard} from './discovery-query.ts';

type Page={items:PlaceCard[];next:Cursor|null};
type Reader=(criteria:Criteria,cursor:Cursor|null)=>Promise<Page>;
export class DiscoveryPages{
  criteria:Criteria;
  count=0; offset=0; end=false; loading=false;refreshing=false;error:number|null=null;
  private pages=new Map<number,PlaceCard[]>();
  private cursors:(Cursor|null)[]=[null];
  private ids=new Set<string>();
  private pending=new Set<number>();
  private listeners=new Set<()=>void>();
  private generation=0;
  private revision=0;
  private read:Reader;
  private prepare:(refresh:boolean)=>Promise<void>;
  constructor(criteria:Criteria,read:Reader,prepare:(refresh:boolean)=>Promise<void>){this.criteria=criteria;this.read=read;this.prepare=prepare;}
  subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>{this.listeners.delete(fn);};};
  snapshot=()=>this.revision;
  private notify(){this.revision++;for(const fn of this.listeners)fn();}
  item(index:number){return this.pages.get(Math.floor(index/pageSize))?.[index%pageSize];}
  get cachedPages(){return this.pages.size;}
  updateRating(id:string,n:number,points:number){
    for(const rows of this.pages.values()){
      const index=rows.findIndex(r=>r.id===id);
      if(index>=0){rows[index]={...rows[index],n,points};this.notify();return;}
    }
  }
  reset(criteria:Criteria,refresh=false){
    this.generation++;this.criteria=criteria;this.pending.clear();this.error=null;this.refreshing=refresh;
    if(!refresh){this.pages.clear();this.cursors=[null];this.ids.clear();this.count=0;this.end=false;this.offset=0;}
    return this.load(0,true);
  }
  async load(page:number,first=false){
    if(this.pending.has(page)||(!first&&(this.refreshing||this.loading||!this.cursors[page]&&page!==0)))return;
    const version=this.generation;
    this.pending.add(page);this.loading=true;this.error=null;this.notify();
    try{
      if(first)await this.prepare(this.refreshing);
      if(version!==this.generation)return;
      const result=await this.read(this.criteria,first?null:this.cursors[page]);
      if(version!==this.generation)return;
      if(first){this.pages.clear();this.cursors=[null];this.ids.clear();this.count=0;this.offset=0;}
      if(first||page*pageSize>=this.count){
        const fresh=result.items.filter(i=>!this.ids.has(i.id));
        if(fresh.length!==result.items.length)throw Error('여행지 순서가 변경되었어요. 새로고침해 주세요.');
        for(const row of fresh)this.ids.add(row.id);
        this.count+=fresh.length;this.end=!result.next;
        if(result.next)this.cursors[page+1]=result.next;
      }
      this.pages.delete(page);this.pages.set(page,result.items);
      while(this.pages.size>7)this.pages.delete(this.pages.keys().next().value!);
    }catch{if(version===this.generation)this.error=page;}
    finally{if(version===this.generation){this.pending.delete(page);this.loading=false;this.refreshing=false;this.notify();}}
  }
  visible(first:number,last:number){
    if(this.loading||this.error!==null||!this.count)return;
    for(let page=Math.floor(first/pageSize);page<=Math.floor(last/pageSize);page++){
      if(!this.pages.has(page)){void this.load(page);return;}
    }
    if(!this.end&&last>=this.count-6)void this.load(Math.ceil(this.count/pageSize));
  }
  retry(){if(this.error!==null){if(this.error===0)return this.reset(this.criteria,this.count>0);return this.load(this.error);}}
}

