'use strict';

const Personal=(()=>{
    const native=typeof module==='undefined';
    const R=native?Roads:require('./roads.js');
    const T=native?Trips:require('./trips.js');
    const V=native?Vietnam:require('./vietnam.js');
    const normalize=text=>T.fold(text).replace(/[^\p{L}\p{N}]+/gu,' ').trim()
        .replace(/\bca phe\b/g,'cafe');
    // Keep the closest results within the strongest match. A substring in
    // "bệnh viện" must not satisfy the word "bến" in "Chợ Bến Thành".
    function match(label,query,parts) {
        if(!label.includes(parts[0])) return Infinity;
        const padded=' '+label+' ';
        if(padded.includes(' '+query+' ')) return 0;
        if(!/\d$/.test(query) && padded.includes(' '+query)) return 1;
        return parts.every((word,i)=>padded.includes(' '+word+
            (i===parts.length-1 && !/\d/.test(word)?'':' ')))?2:Infinity;
    }

    // Keep the national directory only while the search sheet is open.
    // Process small batches so typing, cancellation and closing remain responsive.
    function directory(read) {
        let closed=false, pending;
        const entries=[];
        async function load(progress) {
            const keys=(await read('vn/index.json')).filter(k=>/^p\d+_\d+$/.test(k));
            if (!keys.length) throw Error('empty index');
            let missing=0;
            for(let i=0;i<keys.length && !closed;i+=5) {
                const results=await Promise.allSettled(keys.slice(i,i+5).map(k=>read('vn/'+k+'.json')));
                for(const result of results) {
                    if (closed) return;
                    if (result.status!=='fulfilled' || !result.value) {missing++;continue;}
                    let n=0;
                    for(const rows of Object.values(result.value)) for(const row of rows) {
                        const [types,x,y,name,addr]=row;
                        const category=types.split(',')[0];
                        if (!V.names[category] || !Number.isFinite(x) || !Number.isFinite(y)) continue;
                        entries.push([normalize([name,V.names[category],addr].filter(Boolean).join(' ')),row]);
                        if (++n%1000===0) {
                            await new Promise(resolve=>setTimeout(resolve,0));
                            if (closed) return;
                        }
                    }
                }
                if (!closed) progress(Math.min(keys.length,i+5),keys.length);
            }
            if(missing===keys.length) throw Error('missing tiles');
            return missing;
        }
        return {
            async find(text,center,progress=()=>{},active=()=>true,extras=[]) {
                const query=normalize(text);
                if(query.length<3) return {items:[],missing:0};
                if(!pending) pending=load(progress).catch(e=>{pending=null;entries.length=0;throw e;});
                const missing=await pending;
                const parts=query.split(' ');
                const items=[];
                let best=Infinity;
                function consider(rank,item) {
                    if(!Number.isFinite(rank) || rank>best) return;
                    if(rank<best) {best=rank;items.length=0;}
                    items.push(item);
                }
                for(const item of extras) {
                    if(!item?.name || !R.valid(item.point)) continue;
                    const label=normalize([item.name,item.alias,item.address].filter(Boolean).join(' '));
                    consider(match(label,query,parts),item);
                }
                for(let i=0;i<entries.length;i++) {
                    if(i%5000===0) {
                        if (closed || !active()) return null;
                        if(i) await new Promise(resolve=>setTimeout(resolve,0));
                    }
                    const [label,row]=entries[i];
                    const rank=match(label,query,parts);
                    if(!Number.isFinite(rank) || rank>best) continue;
                    const [types,x,y,title,addr]=row;
                    const point=[x/1e6,y/1e6],category=types.split(',')[0];
                    if(!R.valid(point)) continue;
                    consider(rank,{point,category,name:title || V.names[category],
                        address:[title?V.names[category]:'',addr].filter(Boolean).join(' · ')});
                }
                if (closed || !active()) return null;
                return {items:T.nearest(items,center,30),missing};
            },
            dispose(){closed=true;entries.length=0;}
        };
    }

    function parking(point,accuracy,note,now) {
        if(!R.valid(point) || !Number.isFinite(now) || now<=0 ||
            (accuracy!==null && !(Number.isFinite(accuracy) && accuracy>=0 && accuracy<=25))) return null;
        return {point:point.slice(0,2),accuracy,note:String(note||'').trim().slice(0,120),savedAt:now};
    }
    function bearing(from,accuracy,spot) {
        if(!R.valid(from) || !R.valid(spot?.point) || !Number.isFinite(accuracy) || accuracy<0 || accuracy>35) return null;
        const metres=R.distance(from,spot.point);
        const angle=(R.heading(from,spot.point)+360)%360;
        const uncertainty=Math.max(5,accuracy+(spot.accuracy||0));
        const direction=['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'][Math.round(angle/45)%8];
        return {metres,direction:metres>uncertainty?direction:null,uncertainty};
    }
    const groups={garage:'Hồ sơ xe và chi phí',recent:'Lịch sử địa điểm',saved:'Địa điểm và cổng đã lưu',parkingSpot:'Chỗ đỗ xe',
        tracks:'Nhật ký hành trình',itineraries:'Tuyến đã lưu',reports:'Ghi chú bản đồ'};
    function inventory(storage) {
        return Object.entries(groups).map(([key,title])=>{
            const raw=storage.getItem(key);
            let count=raw?1:0;
            try {const value=JSON.parse(raw);if(Array.isArray(value)) count=value.length;else if(key==='garage' && value?.vehicles) count=value.vehicles.length;} catch(_) { /* Still allow removal. */ }
            return {key,title,count,bytes:raw?new Blob([raw]).size:0};
        });
    }
    return {directory,normalize,parking,bearing,inventory};
})();
if(typeof module!=='undefined') module.exports=Personal;
