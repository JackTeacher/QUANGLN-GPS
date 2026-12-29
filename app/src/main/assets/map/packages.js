'use strict';
// Download only JSON data. One IndexedDB transaction activates a whole region.
const Packs=(()=>{
    const base='https://raw.githubusercontent.com/JackTeacher/QUANGLN-GPS/';
    const path='/app/src/main/assets/map/';
    let offline=!navigator.onLine;
    try {offline=offline || localStorage.getItem('offline')==='true';} catch(_) { /* Use Android connectivity. */ }
    function areaCenter(region) {
        const area=Walk.areas[region];
        return area?[(area[0]+area[2])/2,(area[1]+area[3])/2]:null;
    }
    let db,processing=false;
    function open() {
        return db || (db=new Promise((resolve,reject)=>{
            const req=indexedDB.open('quangln-map',1);
            req.onupgradeneeded=()=>req.result.createObjectStore('files');
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);
        }));
    }
    async function get(key) {
        const store=await open();
        return new Promise((resolve,reject)=>{
            const req=store.transaction('files').objectStore('files').get(key);
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);
        });
    }
    async function read(key) {
        try {
            const entry=await get(key);
            if(entry) return JSON.parse(entry.text);
        } catch(_) { /* Fall back to the bundled region. */ }
        const res=await fetch(key);
        if(!res.ok) throw Error('Thiếu dữ liệu trong gói.');
        return res.json();
    }
    async function commit(records) {
        const store=await open();
        return new Promise((resolve,reject)=>{
            const tx=store.transaction('files','readwrite'),os=tx.objectStore('files');
            for(const [key,value] of records) {
                if(value) os.put(value,key); else os.delete(key);
            }
            tx.oncomplete=resolve;
            tx.onabort=()=>reject(tx.error);
        });
    }
    async function download(url,limit) {
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),35000);
        try {
            const res=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'no-store'});
            if(!res.ok || Number(res.headers.get('Content-Length'))>limit) throw Error('Không tải được gói.');
            const bytes=await res.arrayBuffer();
            if(bytes.byteLength>limit) throw Error('Dung lượng không khớp.');
            return bytes;
        } finally {clearTimeout(timer);}
    }
    function keys(region,point,files) {
        if(region==='addresses') return Array.from({length:32},(_,i)=>'vn/a'+i+'.json');
        if(region==='traffic') return ['traffic.json','signs.json','walk_gates.json'];
        const [x,y]=areaCenter(region) || point;
        const list=[];
        for(let a=Math.floor((x-.12)*2);a<=Math.floor((x+.12)*2);a++)
            for(let b=Math.floor((y-.12)*2);b<=Math.floor((y+.12)*2);b++)
                for(const type of ['p','r','s']) {
                    const key='vn/'+type+a+'_'+b+'.json';
                    if(files[key]) list.push(key);
                }
        const walk=region==='pin'?Walk.region([point]):region;
        if(Walk.areas[walk]) list.push('walk_'+walk+'.json');
        return list;
    }
    async function inspect(region,point) {
        const bytes=await download(base+'main'+path+'packages.json',150000);
        const index=JSON.parse(new TextDecoder().decode(bytes));
        if(index.schema!==1) throw Error('Cần cập nhật ứng dụng.');
        const files=index.files, names=keys(region,point,files);
        if(!names.length) throw Error('Chưa có gói cho khu vực này.');
        let size=0;
        for(const key of names) {
            const [n,hash]=files[key];
            if(!Number.isInteger(n) || n<1 || n>12000000 || !/^[a-f0-9]{64}$/.test(hash)) throw Error('Gói không hợp lệ.');
            size+=n;
        }
        if(size>24000000) throw Error('Gói quá lớn.');
        return {names,files,size,region};
    }
    async function install({names,files,region},progress) {
        if(processing) throw Error('Đang cập nhật.');
        processing=true;
        try {
            const records=[],backup=[];
            for(const key of names) {
                progress(records.length+1,names.length);
                const [n,hash]=files[key];
                const bytes=await download(base+'main'+path+key,n);
                const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
                if(hash!==digest || bytes.byteLength!==n) throw Error('Sai mã kiểm tra gói.');
                const text=new TextDecoder().decode(bytes);
                const json=JSON.parse(text);
                if(!json || typeof json!=='object' || (key==='signs.json')!==Array.isArray(json)) throw Error('Sai định dạng.');
                backup.push([key,await get(key)]);
                records.push([key,{text,hash}]);
            }
            records.push(['previous',backup],['stamp',{region,date:Date.now()}]);
            await commit(records);
        } finally {processing=false;}
    }
    async function rollback() {
        const old=await get('previous');
        if(processing || !old) throw Error('Chưa có gói để khôi phục.');
        await commit([...old,['previous',null],['stamp',null]]);
    }
    // A schematic offline base layer uses only packaged OSM data.
    function layer(map,group,loaded) {
        const vector=new ol.source.Vector({attributions:'© OpenStreetMap contributors'});
        let night,palette;
        const styles=new Map();
        function colors() {
            night=document.documentElement.classList.contains('night');
            document.getElementById('map').style.background=night?'#10252c':'#f4f1e9';
            palette=night?['#314b57','#5d7c88','#a4c2cb']:['#dadbd7','#b5c2bf','#829a99'];
            styles.clear();vector.changed();
        }
        colors();
        new MutationObserver(colors).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
        group.getLayers().push(new ol.layer.Vector({source:vector,style:(f,res)=>{
            const name=res<4?f.get('title'):'',rank=f.get('rank'),id=rank+'|'+name;
            if(!styles.has(id) && styles.size>=512) styles.delete(styles.keys().next().value);
            if(!styles.has(id)) styles.set(id,new ol.style.Style({
                stroke:new ol.style.Stroke({color:palette[rank],width:1+rank*1.45}),
                text:name?new ol.style.Text({placement:'line',text:name,font:'12px sans-serif',
                    fill:new ol.style.Fill({color:night?'#fff':'#23413d'}),stroke:new ol.style.Stroke({color:night?'#15313b':'#fff',width:3})}):undefined
            }));
            return styles.get(id);
        },declutter:true}));
        let last,scale,sequence=0,area,graph;
        const xy=p=>ol.proj.fromLonLat(p);
        async function update() {
            const v=map.getView(),p=ol.proj.toLonLat(v.getCenter()),z=Math.floor(v.getZoom());
            if(last && scale===z && Roads.distance(last,p)<400) return;
            last=p;scale=z;
            const id=++sequence,features=[];
            const add=(points,title,rank)=>features.push(new ol.Feature({geometry:new ol.geom.LineString(points.map(xy)),title,rank}));
            try {
                const radius=z<13?14000:z<15?6000:2400;
                const rows=await Vietnam.lookup('r',p,radius+600);
                if(id!==sequence) return;
                for(const road of Vietnam.segments(rows,p,radius)) add(road.line,road.name,2);
                const key=z>=15 && Walk.region([p]);
                if(!key || key!==area) {area=null;graph=null;}
                if(key) {
                    const data=key===area?graph:await read('walk_'+key+'.json');
                    if(id!==sequence) return;
                    area=key;graph=data;
                    for(const [name,kind,,nodes] of data.ways) {
                        const [x,y]=data.nodes[nodes[0]];
                        if(Math.abs(x/1e6-p[0])<.017 && Math.abs(y/1e6-p[1])<.017)
                            add(nodes.map(i=>data.nodes[i].map(n=>n/1e6)),name,name?1:0);
                    }
                }
                vector.clear();vector.addFeatures(features);
                loaded();
            } catch(_) {showMessage('Chưa có nền khu vực này.',false);}
        }
        let timer;
        map.on('moveend',()=>{
            clearTimeout(timer);
            timer=setTimeout(update,100);
        });
        update();
    }
    return {offline,read,inspect,install,rollback,get,keys,layer};
})();
