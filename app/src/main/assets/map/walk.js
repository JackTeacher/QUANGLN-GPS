'use strict';
// Local pedestrian graph. Only shared OSM nodes can join two ways.
if(typeof module==='undefined' && typeof document==='undefined') importScripts('roads.js');
const Walk=(()=>{
    const R=typeof module==='undefined'?Roads:require('./roads.js');
    const areas={saigon:[106.632,10.736,106.726,10.812],hanoi:[105.801,20.995,105.877,21.061],
        danang:[108.179,16.035,108.25,16.095],
        haiphong:[106.644,20.821,106.738,20.889],
        hue:[107.548,16.427,107.636,16.502],
        nhatrang:[109.153,12.202,109.223,12.288],
        dalat:[108.405,11.906,108.481,11.98],
        vungtau:[107.053,10.323,107.122,10.407],
        cantho:[105.736,10,105.817,10.08],
        buonmathuot:[107.99,12.642,108.085,12.724],
        bienhoa:[106.78,10.925,106.886,10.99]};
    const labels={"saigon":"TP.HCM","hanoi":"Hà Nội","danang":"Đà Nẵng","haiphong":"Hải Phòng","hue":"Huế","nhatrang":"Nha Trang","dalat":"Đà Lạt","vungtau":"Vũng Tàu","cantho":"Cần Thơ","buonmathuot":"Buôn Ma Thuột","bienhoa":"Biên Hòa"};
    function region(points) {
        return Object.keys(areas).find(k=>{
            const [w,s,e,n]=areas[k];
            return points.every(([x,y])=>x>=w && x<=e && y>=s && y<=n);
        });
    }
    function find(data,points,noSteps=false) {
        // Compact directed adjacency. Use the encoded coordinates in place.
        const nodes=data.nodes, size=nodes.length;
        const point=i=>[nodes[i][0]/1e6,nodes[i][1]/1e6];
        const parent=new Uint32Array(size),offset=new Uint32Array(size+1);
        const inbound=new Uint8Array(size);
        for(let i=0;i<size;i++) parent[i]=i;
        function root(i) {
            while(parent[i]!==i) {parent[i]=parent[parent[i]];i=parent[i];}
            return i;
        }
        function eachEdge(add) {
            for(let k=0;k<data.ways.length;k++) {
                const [,kind,one,ids]=data.ways[k];
                if(noSteps && kind==='steps') continue;
                for(let i=1;i<ids.length;i++) {
                    const a=ids[i-1],b=ids[i];
                    if(nodes[a][0]===nodes[b][0] && nodes[a][1]===nodes[b][1]) continue;
                    add(a,b,k);
                    if(!one) add(b,a,k);
                }
            }
        }
        eachEdge((a,b)=>{
            offset[a+1]++;inbound[b]=1;
            parent[root(a)]=root(b);
        });
        for(let i=1;i<=size;i++) offset[i]+=offset[i-1];
        const ends=new Uint32Array(offset[size]),ways=new Uint32Array(offset[size]);
        const cursor=offset.slice(0,size);
        eachEdge((a,b,k)=>{
            const i=cursor[a]++;
            ends[i]=b;ways[i]=k;
        });
        function snap(p,index) {
            const choices=new Map();
            for(let i=0;i<size;i++) {
                if(Math.abs(nodes[i][0]-p[0]*1e6)>850 || Math.abs(nodes[i][1]-p[1]*1e6)>800) continue;
                if((index>0 && !inbound[i]) || (index<points.length-1 && offset[i]===offset[i+1])) continue;
                const d=R.distance(p,point(i)),component=root(i);
                if(d<=80 && d<(choices.get(component)?.d??Infinity)) choices.set(component,{id:i,d});
            }
            return choices;
        }
        const choices=points.map(snap);
        const cost=k=>choices.reduce((sum,m)=>sum+(m.get(k)?.d??Infinity),0);
        const group=Array.from(choices[0].keys()).filter(k=>Number.isFinite(cost(k))).sort((a,b)=>cost(a)-cost(b))[0];
        if(group===undefined) throw Error('disconnected');
        if(choices.slice(1,-1).some(m=>m.get(group).d>45)) throw Error('via too far');
        const ids=choices.map(m=>m.get(group).id),line=[point(ids[0])],steps=[];
        let along=0;
        function step(title,kind,modifier='') {
            if(steps.length) steps[steps.length-1].length=along-steps[steps.length-1].along;
            steps.push({point:line[line.length-1],title,kind,modifier,along,length:0});
        }
        for(let leg=1;leg<ids.length;leg++) {
            const a=ids[leg-1],b=ids[leg];
            if(a===b) throw Error('same');
            const dist=new Float64Array(nodes.length).fill(Infinity);
            const via=new Int32Array(size).fill(-1),viaWay=new Uint32Array(size), heap=[];
            const destination=point(b);
            function push(entry) {
                let j=heap.length;
                while(j && heap[(j-1)>>1][0]>entry[0]) {heap[j]=heap[(j-1)>>1];j=(j-1)>>1;}
                heap[j]=entry;
            }
            function pop() {
                const first=heap[0], last=heap.pop();
                if(heap.length) {
                    let i=0;
                    while(i*2+1<heap.length) {
                        let c=i*2+1;
                        if(c+1<heap.length && heap[c+1][0]<heap[c][0]) c++;
                        if(heap[c][0]>=last[0]) break;
                        heap[i]=heap[c];i=c;
                    }
                    heap[i]=last;
                }
                return first;
            }
            dist[a]=0;push([0,a,0]);
            while(heap.length) {
                const [,u,cost]=pop();
                if(cost!==dist[u]) continue;
                if(u===b) break;
                const start=point(u);
                for(let i=offset[u];i<offset[u+1];i++) {
                    const v=ends[i],p=point(v),d=cost+R.distance(start,p);
                    if(d>=dist[v]) continue;
                    via[v]=u;viaWay[v]=ways[i];dist[v]=d;
                    push([d+R.distance(p,destination),v,d]);
                }
            }
            if(via[b]<0) throw Error('disconnected');
            const chain=[];
            for(let v=b;v!==a;v=via[v]) chain.push({way:data.ways[viaWay[v]],from:via[v],to:v,length:dist[v]-dist[via[v]]});
            let prev;
            for(const edge of chain.reverse()) {
                const [street,kind]=edge.way;
                const name=kind==='steps'?'Bậc thang':street.replace(/^Đường /i,'') || 'Lối đi bộ';
                const angle=R.heading(point(edge.from),point(edge.to));
                const delta=(angle-(prev?.angle??angle)+540)%360-180;
                if(!prev || name!==prev.name || (offset[edge.from+1]-offset[edge.from]>2 && Math.abs(delta)>38)) {
                    const mod=Math.abs(delta)<30?'straight':delta>0?'right':'left';
                    const text=!prev?'Đi theo':mod==='left'?'Rẽ trái':mod==='right'?'Rẽ phải':'Đi thẳng';
                    step(text+' · '+name,prev?'turn':'depart',mod);
                }
                along+=edge.length;line.push(point(edge.to));prev={name,angle};
            }
            if(leg===ids.length-1) step('Đến gần đích','arrive');
            else {step('Điểm dừng '+leg,'via');steps[steps.length-1].via=leg;}
        }
        return {line,steps,distance:along,duration:along/1.25,mode:'foot',provider:'Ngoại tuyến',
            startGap:R.distance(points[0],line[0]),endGap:R.distance(points.at(-1),line.at(-1))};
    }
    return {region,find,labels,areas};
})();
if(typeof module!=='undefined') module.exports=Walk;
else if(typeof document==='undefined') {
    self.onmessage=async({data})=>{
        try {
            const name=Walk.region(data.points);
            if(!name) throw Error('out of area');
            const file=data.text?JSON.parse(data.text):await fetch('walk_'+name+'.json').then(r=>r.json());
            self.postMessage(Walk.find(file,data.points,data.noSteps));
        } catch(_) {self.postMessage(null);}
    };
}
