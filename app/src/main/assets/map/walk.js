'use strict';
// Local pedestrian graph. Only shared OSM nodes can join two ways.
if(typeof module==='undefined' && typeof document==='undefined') importScripts('roads.js');
const Walk=(()=>{
    const R=typeof module==='undefined'?Roads:require('./roads.js');
    const areas={saigon:[106.632,10.736,106.726,10.812],hanoi:[105.801,20.995,105.877,21.061],
        danang:[108.179,16.035,108.25,16.095]};
    function region(points) {
        return Object.keys(areas).find(k=>{
            const [w,s,e,n]=areas[k];
            return points.every(([x,y])=>x>=w && x<=e && y>=s && y<=n);
        });
    }
    function find(data,points,noSteps=false) {
        const nodes=data.nodes.map(([x,y])=>[x/1e6,y/1e6]);
        const edges=Array.from(nodes,()=>[]);
        function add(a,b,way) {
            const length=R.distance(nodes[a],nodes[b]);
            if(length>0) edges[a].push({to:b,way,length});
        }
        for(const way of data.ways) {
            const [,kind,one,ids]=way;
            if(noSteps && kind==='steps') continue;
            for(let i=1;i<ids.length;i++) {
                add(ids[i-1],ids[i],way);
                if(!one) add(ids[i],ids[i-1],way);
            }
        }
        // Prefer the nearest connected component common to all endpoints.
        const parent=nodes.map((_,i)=>i);
        function root(i) {
            while(parent[i]!==i) {parent[i]=parent[parent[i]];i=parent[i];}
            return i;
        }
        edges.forEach((list,i)=>list.forEach(e=>{parent[root(i)]=root(e.to);}));
        function snap(point) {
            const choices=new Map();

            for(let i=0;i<nodes.length;i++) {
                if(!edges[i].length || Math.abs(nodes[i][0]-point[0])>.0008 || Math.abs(nodes[i][1]-point[1])>.0008) continue;
                const d=R.distance(nodes[i],point);
                const component=root(i);
                if(d<=80 && d<(choices.get(component)?.d??Infinity)) choices.set(component,{id:i,d});
            }
            return choices;
        }
        const choices=points.map(snap);
        const cost=k=>choices.reduce((sum,m)=>sum+(m.get(k)?.d??Infinity),0);
        const group=Array.from(choices[0].keys()).filter(k=>Number.isFinite(cost(k))).sort((a,b)=>cost(a)-cost(b))[0];
        if(group===undefined) throw Error('disconnected');
        if(choices.slice(1,-1).some(m=>m.get(group).d>45)) throw Error('via too far');
        const ids=choices.map(m=>m.get(group).id),line=[nodes[ids[0]]],steps=[];
        let along=0;
        function step(title,kind,modifier='') {
            if(steps.length) steps[steps.length-1].length=along-steps[steps.length-1].along;
            steps.push({point:line[line.length-1],title,kind,modifier,along,length:0});
        }
        for(let leg=1;leg<ids.length;leg++) {
            const a=ids[leg-1],b=ids[leg];
            if(a===b) throw Error('same');
            const dist=new Float64Array(nodes.length).fill(Infinity);
            const via=new Array(nodes.length), heap=[];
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
                for(const edge of edges[u]) {
                    const v=edge.to,d=cost+edge.length;
                    if(d>=dist[v]) continue;
                    via[v]={...edge,from:u};dist[v]=d;
                    push([d+R.distance(nodes[v],nodes[b]),v,d]);
                }
            }
            if(!via[b]) throw Error('disconnected');
            const chain=[];
            for(let v=b;v!==a;v=via[v].from) chain.push(via[v]);
            let prev;
            for(const edge of chain.reverse()) {
                const [street,kind]=edge.way;
                const name=kind==='steps'?'Bậc thang':street.replace(/^Đường /i,'') || 'Lối đi bộ';
                const angle=R.heading(nodes[edge.from],nodes[edge.to]);
                const delta=(angle-(prev?.angle??angle)+540)%360-180;
                if(!prev || name!==prev.name || (edges[edge.from].length>2 && Math.abs(delta)>38)) {
                    const mod=Math.abs(delta)<30?'straight':delta>0?'right':'left';
                    const text=!prev?'Đi theo':mod==='left'?'Rẽ trái':mod==='right'?'Rẽ phải':'Đi thẳng';
                    step(text+' · '+name,prev?'turn':'depart',mod);
                }
                along+=edge.length;line.push(nodes[edge.to]);prev={name,angle};
            }
            if(leg===ids.length-1) step('Đến gần đích','arrive');
            else {step('Điểm dừng '+leg,'via');steps[steps.length-1].via=leg;}
        }
        return {line,steps,distance:along,duration:along/1.25,mode:'foot',provider:'Ngoại tuyến',
            startGap:R.distance(points[0],line[0]),endGap:R.distance(points.at(-1),line.at(-1))};
    }
    return {region,find};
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
