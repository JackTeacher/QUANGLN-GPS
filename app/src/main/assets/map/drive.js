'use strict';
// Offline routing runs entirely in a worker. File format: tools/build_motor.py.
if(typeof module==='undefined') importScripts('roads.js');
const Drive=(()=>{
    const R=typeof module==='undefined'?Roads:require('./roads.js');
    const reader=bytes=>{
        let i=0;
        const nat=()=>{
            let x=0,scale=1;
            for(let n=0;n<8;n++) {
                const b=bytes[i++];
                if(b===undefined) throw Error('tile');
                x+=(b&127)*scale;
                if(b<128) return x;
                scale*=128;
            }
            throw Error('tile');
        };
        const delta=()=>{const x=nat();return x%2?-(x+1)/2:x/2;};
        return {nat,delta,byte:()=>bytes[i++],pos:()=>i,seek:j=>{i=j;}};
    };
    const carSpeed=[88,62,48,40,34,28,22,16,12],bikeSpeed=[0,45,39,34,30,26,21,15,11];
    function weight(style,mode) {
        let speed=(mode==='car'?carSpeed:bikeSpeed)[style&15];
        if(style&16) speed=Math.min(speed,22);
        if(style&64) speed=Math.min(speed,36);
        if(style&128) speed=Math.min(speed,14);
        return speed/3.6;
    }
    function tiles(index,p,q) {
        const d=R.distance(p,q), xy=111195, k=xy*Math.cos((p[1]+q[1])*Math.PI/360);
        const keys=[];
        for(const id of Object.keys(index.tiles)) {
            const code=+id.slice(1), x=Math.floor(code/100)/4, y=code%100/4;
            const gap=t=>Math.hypot(Math.max(x-t[0],t[0]-x-.25,0)*k,Math.max(y-t[1],t[1]-y-.25,0)*xy);
            const near=Math.min(gap(p),gap(q));
            const center=[x+.125,y+.125];
            const offset=R.project(center,[p,q]).gap-19800;
            if(near<=1800 || (id[0]==='m'?(d>180000 || offset<=Math.min(47000,4500+d*.24)):
                d<=26000 && offset<=2500)) keys.push(id);
        }
        return keys.sort((a,b)=>b[0].localeCompare(a[0]) || a.localeCompare(b));
    }
    // Retain the ordered way suffix for via-way restrictions. Distinct approaches
    // to the same junction must not be collapsed into one A* state.
    function restrictions(rows,mode) {
        const bit=mode==='car'?1:2, byLast=new Map(), special=new Set(), denied=new Set();
        let depth=1;
        for(const [m,node,kind,path,end] of rows) {
            if(!(bit&m)) continue;
            if(kind==='block') {denied.add(path[0]);continue;}
            const last=path.at(-1);
            if(!byLast.has(last)) byLast.set(last,[]);
            byLast.get(last).push({node,kind,path,end});
            depth=Math.max(depth,path.length);
            path.forEach(w=>special.add(w));
        }
        function allowed(history,node,next,reverse) {
            if(denied.has(next)) return false;
            const checks=byLast.get(history.at(-1));
            if(!checks) return !reverse;
            let forced=false;
            for(const rule of checks) {
                const {path,end,kind}=rule;
                if(rule.node && rule.node!==node || path.length>history.length ||
                    !path.every((w,i)=>w===history[history.length-path.length+i])) continue;
                if(kind==='uturn') {if(reverse) return false;continue;}
                if(kind==='only') {
                    if(!end.includes(next)) return false;
                    forced=true;
                } else if(end.includes(next)) return false;
            }
            return !reverse || forced;
        }
        function advance(history,way) {
            if(!special.has(way)) return [];
            return history.at(-1)===way?history:[...history,way].slice(-depth);
        }
        return {allowed,advance};
    }
    class Graph {
        constructor(nodes,edges,mode,options) {
            this.mode=mode;this.options=options;
            this.x=new Int32Array(nodes+8);this.y=new Int32Array(nodes+8);
            this.first=new Int32Array(nodes+8);
            this.shared=new Map();this.osm=new Map();
            this.buffers=[];this.names=[''];this.count=0;this.size=0;
            this.extra=new Map();this.lanes={};this.links=new Set();
            this.shapeLength=new Uint8Array(edges+18);
            for(const key of ['u','v','next','back','way','name','offset']) this[key]=new Int32Array(edges+18);
            this.length=new Float32Array(edges+18);
            this.style=new Uint8Array(edges+18);this.mask=new Uint8Array(edges+18);
            this.file=new Uint16Array(edges+18);
        }
        point(i){return [this.x[i]/2e5,this.y[i]/2e5];}
        node(p){
            const i=++this.size;
            this.x[i]=Math.round(p[0]*2e5);this.y[i]=Math.round(p[1]*2e5);
            return i;
        }
        edge(u,v,bits,style,way,name,length) {
            if(!bits || length<.01 || u===v) return 0;
            const i=++this.count;
            this.u[i]=u;this.v[i]=v;this.mask[i]=bits;
            this.style[i]=style;this.way[i]=way;this.name[i]=name;this.length[i]=length;
            if(bits&1) {this.next[i]=this.first[u];this.first[u]=i;}
            if(bits&2) {this.back[i]=this.first[v];this.first[v]=-i;}
            return i;
        }
        *out(node) {
            for(let e=this.first[node];e;e=e>0?this.next[e]:this.back[-e])
                if(this.mask[Math.abs(e)]) yield e;
        }
        read(bytes,key,meta) {
            const buf=reader(bytes),{nat,delta,byte,pos,seek}=buf;
            if(bytes.length!==meta[0] || byte()!==86 || byte()!==78 || byte()!==49) throw Error('tile');
            const n=nat(),m=nat(),labels=nat(), names=this.names.length-1;
            if(n!==meta[1] || m!==meta[2]) throw Error('tile');
            const f=this.buffers.push(bytes)-1,decoder=new TextDecoder();
            for(let i=0;i<labels;i++) {
                const len=nat(),start=pos();
                this.names.push(decoder.decode(bytes.subarray(start,start+len)));
                seek(start+len);
            }
            const locals=new Int32Array(n);
            let x=0,y=0;
            for(let i=0;i<n;i++) {
                const j=locals[i]=++this.size;
                this.x[j]=x+=delta();this.y[j]=y+=delta();
            }
            let j=0;
            for(let z=nat();z;z--) {
                j+=nat();
                const raw=nat();
                if(this.shared.has(raw)) locals[j]=this.shared.get(raw);
                else {this.shared.set(raw,locals[j]);this.osm.set(locals[j],raw);}
            }
            const tile=i=>Math.floor(this.x[i]/50000)*100+Math.floor(this.y[i]/50000);
            const bit=this.mode==='car'?1:2;
            let index=0;
            for(let i=0;i<m;i++) {
                index+=nat();
                const u=locals[index],v=locals[index+delta()],tag=byte(),flags=nat();
                const name=flags&1?names+nat():0, way=flags&2?nat():0;
                const style=(tag>>4)+(flags&4?byte()*16:0);
                let mask=(tag&bit?1:0) | (tag&(bit<<2)?2:0);
                if(tile(u)!==tile(v)) {
                    const boundary=u+':'+v+':'+way+':'+tag+':'+style;
                    if(this.links.has(boundary)) mask=0;
                    this.links.add(boundary);
                }
                if((style&15)===0 && (this.mode==='scooter'||this.options.avoidHighways) ||
                    style&32 && this.options.avoidTolls) mask=0;
                const offset=pos();
                let a=this.x[u],b=this.y[u],length=0;
                const cos=Math.cos(b*Math.PI/36000000);
                for(let z=flags>>3;z;z--) {
                    const dx=delta(),dy=delta();
                    length+=Math.sqrt(dx*dx*cos*cos+dy*dy);
                    a+=dx;b+=dy;
                }
                const dx=this.x[v]-a,dy=this.y[v]-b;
                length=(length+Math.sqrt(dx*dx*cos*cos+dy*dy))*.555975;
                const id=this.edge(u,v,mask,style,way,name,length);
                if(id){this.file[id]=f;this.offset[id]=offset;this.shapeLength[id]=flags>>3;}
            }
            if(pos()!==bytes.length) throw Error('tile');
        }
        shape(e) {
            const i=Math.abs(e),u=this.u[i],v=this.v[i],mid=this.shapeLength[i] || this.extra.get(i);
            const points=[this.point(u)];
            if(Array.isArray(mid)) points.push(...mid);
            else if(mid) {
                const r=reader(this.buffers[this.file[i]]);
                r.seek(this.offset[i]);
                let x=this.x[u],y=this.y[u];
                for(let j=0;j<mid;j++) points.push([(x+=r.delta())/2e5,(y+=r.delta())/2e5]);
            }
            points.push(this.point(v));
            return e>0?points:points.reverse();
        }
        candidates(p,from,maxGap) {
            const options=[];
            for(let i=1;i<=this.count;i++) {
                if(!this.mask[i]) continue;
                const u=this.u[i],x=this.x[u]/2e5,y=this.y[u]/2e5;
                const radius=(this.length[i]+maxGap+4)/98000;
                if(Math.abs(x-p[0])>radius || Math.abs(y-p[1])>radius) continue;
                const line=this.shape(i),hit=R.project(p,line);
                if(hit.gap>maxGap) continue;
                const atStart=hit.along<1,atEnd=this.length[i]-hit.along<1;
                if((atStart && !(this.mask[i]&(from?1:2))) || (atEnd && !(this.mask[i]&(from?2:1)))) continue;
                options.push({i,hit,line,atStart,atEnd});
            }
            options.sort((a,b)=>a.hit.gap-b.hit.gap);
            if(!options.length) throw Error('snap');
            return options;
        }
        snapAll(points) {
            // A driveway disconnected from the road network can be closer than
            // the actual entrance. Choose one shared component without joining
            // separate roads or relaxing directed restrictions at a stop.
            const group=new Int32Array(this.size+1);
            for(let i=1;i<group.length;i++) group[i]=i;
            const root=i=>{
                while(group[i]!==i) i=group[i]=group[group[i]];
                return i;
            };
            for(let i=1;i<=this.count;i++) group[root(this.u[i])]=root(this.v[i]);
            const lists=points.map((p,i)=>{
                const candidates=this.candidates(p,i!==points.length-1,i && i<points.length-1?35:60);
                const byGroup=new Map();
                for(const candidate of candidates) {
                    const key=root(this.u[candidate.i]);
                    if(!byGroup.has(key)) byGroup.set(key,candidate);
                }
                return byGroup;
            });
            let best=Infinity,chosen;
            for(const key of lists[0].keys()) {
                const cost=lists.reduce((s,m)=>s+(m.get(key)?.hit.gap??Infinity),0);
                if(cost<best){best=cost;chosen=key;}
            }
            if(!chosen) throw Error('disconnected');
            return lists.map((list,k)=>{
                const candidate=list.get(chosen);
                // An earlier waypoint may have split this very same edge.
                if(!this.mask[candidate.i]) {
                    const hit=this.candidates(points[k],k!==points.length-1,k && k<points.length-1?35:60)
                        .find(item=>R.distance(item.hit.point,candidate.hit.point)<1);
                    if(!hit) throw Error('snap');
                    return this.split(hit);
                }
                return this.split(candidate);
            });
        }
        split({i,hit,line,atStart,atEnd}) {
            const u=this.u[i],v=this.v[i];
            if(atStart) return u;
            if(atEnd) return v;
            const middle=this.node(hit.point), flags=this.mask[i];
            let j=1,remaining=hit.along;
            for(;j<line.length-1;j++) {
                const span=R.distance(line[j-1],line[j]);
                if(remaining<span) break;
                remaining-=span;
            }
            const fragment=(a,b,length,points)=>{
                const id=this.edge(a,b,flags,this.style[i],this.way[i],this.name[i],length);
                if(points.length) this.extra.set(id,points);
            };
            this.mask[i]=0;
            fragment(u,middle,hit.along,line.slice(1,j));
            fragment(middle,v,this.length[i]-hit.along,line.slice(j,-1));
            return middle;
        }
    }

    function path(g,source,dest,priority,restrictions,prior) {
        if(source===dest) throw Error('snap');
        const heap=[], best=new Float64Array(g.size+1).fill(Infinity), branch=new Map();
        function push(item) {
            let j=heap.length;
            while(j && heap[(j-1)>>1].f>item.f){heap[j]=heap[(j-1)>>1];j=(j-1)>>1;}
            heap[j]=item;
        }
        function pop() {
            const first=heap[0],tail=heap.pop();
            if(heap.length) {
                let i=0;
                while(2*i+1<heap.length) {
                    let j=i*2+1;
                    if(j+1<heap.length && heap[j+1].f<heap[j].f) j++;
                    if(heap[j].f>=tail.f) break;
                    heap[i]=heap[j];i=j;
                }
                heap[i]=tail;
            }
            return first;
        }
        const maximum=(g.mode==='car'?88:45)/3.6;
        const extra={traffic:1,eco:.46,short:0,smart:.28}[priority]??.28;
        const point=g.point(dest);
        let visits=0;
        const start={node:source,e:prior?.e || 0,history:prior?.history||[],cost:0,f:0};
        push(start);
        while(heap.length) {
            const cur=pop(),{node,e:incoming,history,cost}=cur;
            if(cur.key ? branch.get(cur.key)<cost : best[node]<cost) continue;
            if(node===dest) {
                const edges=[];
                for(let s=cur;s.prev;s=s.prev) edges.push(s.e);
                return {edges:edges.reverse(),e:cur.e,history};
            }
            if(++visits>840000) throw Error('large');
            const from=incoming>0?g.u[incoming]:g.v[-incoming];
            for(const e of g.out(node)) {
                const id=Math.abs(e), v=e>0?g.v[id]:g.u[id], way=g.way[id];
                if(!restrictions.allowed(history,g.osm.get(node),way,from===v)) continue;
                const speed=weight(g.style[id],g.mode);
                if(!speed) continue;
                const changed=incoming && g.name[id]!==g.name[Math.abs(incoming)];
                const penalty=changed && extra ? (g.options.lessTurns?34:priority==='eco'?19:7) : 0;
                const value=cost+g.length[id]*(1+extra*(maximum/speed-1))+penalty;
                const h=restrictions.advance(history,way);
                const key=h.length ? v+'|'+h.join(',') : null;
                if(key) {
                    if((branch.get(key)??Infinity)<=value) continue;
                    branch.set(key,value);
                } else {
                    if(best[v]<=value) continue;
                    best[v]=value;
                }
                push({node:v,history:h,key,e,prev:cur,cost:value,f:value+R.distance(g.point(v),point)});
            }
        }
        throw Error('disconnected');
    }
    function describe(g,legs,points) {
        const line=[],steps=[],wayRefs=[];
        let distance=0,duration=0,previous=null;
        const step=(kind,title,modifier='',via=0)=>{
            if(steps.length) steps.at(-1).length=distance-steps.at(-1).along;
            const turns=g.mode==='car' && previous?.turns && (kind==='turn'||kind==='new name') ? previous.turns : null;
            steps.push({kind,title,modifier,via,along:distance,length:0,point:line.at(-1),turns});
        };
        for(let leg=0;leg<legs.length;leg++) {
            for(const e of legs[leg].edges) {
                const id=Math.abs(e), name=g.names[g.name[id]], shape=g.shape(e);
                const circle=!!(g.style[id]&16), suffix=name?' · '+name:'';
                if(!line.length) line.push(shape[0]);
                if(R.distance(shape[0],line.at(-1))>1) throw Error('disconnected');
                const heading=R.heading(shape[0],R.at(shape,Math.min(12,g.length[id])));
                const d=previous?(heading-previous.end+540)%360-180:0;
                const abs=Math.abs(d),side=d>0?'right':'left';
                if(!previous) step('depart','Xuất phát'+suffix,'straight');
                else if(circle!==previous.circle)
                    step(circle?'roundabout':'exit roundabout',(circle?'Vào vòng xuyến':'Ra khỏi vòng xuyến')+suffix);
                else if(!circle) {
                    const u=e>0?g.u[id]:g.v[id];
                    const branches=[...g.out(u)].filter(x=>x!==-previous.e).length;
                    const fork=branches>1 && abs>=18 && (name!==previous.name || abs>=35);
                    if(abs>=42 && (branches>1 || name!==previous.name || abs>=120) || fork) {
                        const slight=abs<42,sharp=abs>=118;
                        const mod=abs>158?'uturn':(slight?'slight ':sharp?'sharp ':'')+side;
                        const title=abs>158?'Quay đầu':(slight?'Chếch ':sharp?'Rẽ gấp bên ':'Rẽ ')+(d>0?'phải':'trái');
                        step('turn',title+suffix,mod);
                    } else if(name && name!==previous.name && branches>1 && abs<18)
                        step('new name','Đi thẳng'+suffix,'straight');
                }
                if(wayRefs.at(-1)?.[1]!==g.way[id]) wayRefs.push([distance,g.way[id]]);
                for(const p of shape.slice(1)) {
                    const length=R.distance(line.at(-1),p);
                    if(!length) continue;
                    distance+=length;
                    duration+=length/weight(g.style[id],g.mode);
                    line.push(p);
                }
                const way=g.way[id];
                previous={e,name,circle,turns:g.lanes[way]?.[e>0?0:1],
                    end:R.heading(R.at(shape,Math.max(0,g.length[id]-12)),line.at(-1))};
            }
            if(leg<legs.length-1) step('via','Điểm dừng '+(leg+1),'',leg+1);
        }
        if(!(distance>0 && duration>0)) throw Error('disconnected');
        step('arrive','Đến gần đích');
        return {mode:g.mode,provider:'Ngoại tuyến',line,steps,distance,duration,wayRefs,
            startGap:R.distance(points[0],line[0]),endGap:R.distance(points.at(-1),line.at(-1))};
    }
    function route(g,points,priority,rules) {
        const turns=restrictions(rules,g.mode),legs=[];
        const ids=g.snapAll(points);
        for(let i=1;i<ids.length;i++) legs.push(path(g,ids[i-1],ids[i],priority,turns,legs.at(-1)));
        return describe(g,legs,points);
    }
    async function find(index,read,{points,mode,priority,options={}}) {
        if(!['car','scooter'].includes(mode) || points.length<2 || points.length>7 || !points.every(R.valid))
            throw Error('unsupported');
        const keys=new Set();
        let size=0,nodes=0,edges=0;
        for(let i=1;i<points.length;i++)
            for(const id of tiles(index,points[i-1],points[i])) keys.add(id);
        for(const id of keys) {
            const [bytes,n,m]=index.tiles[id];
            size+=bytes;nodes+=n;edges+=m;
        }
        if(!edges) throw Error('snap');
        if(size>28000000 || edges>1480000) throw Error('large');
        const g=new Graph(nodes,edges,mode,options);
        g.lanes=index.lanes || {};
        for(const id of keys) g.read(await read(id),id,index.tiles[id]);
        return route(g,points,priority,index.rules);
    }
    return {tiles,find,Graph,route,restrictions};
})();
if(typeof module!=='undefined') module.exports=Drive;
else self.onmessage=async({data})=>{
    try {
        const load=async key=>{
            const response=await fetch('drive/'+key);
            if(!response.ok) throw Error('tile');
            return response;
        };
        const index=await (await load('index.json')).json();
        index.lanes=(await (await load('details.json')).json()).lanes;
        const route=await Drive.find(index,async key=>new Uint8Array(await (await load(key+'.bin')).arrayBuffer()),data);
        self.postMessage({route});
    } catch(error) {self.postMessage({error:error.message});}
};
