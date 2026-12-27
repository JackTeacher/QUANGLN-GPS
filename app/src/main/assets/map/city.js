'use strict';

const City=(()=>{
    const geo=typeof module!=='undefined' ? require('./roads.js') : Roads;
    const {fold}=typeof module!=='undefined' ? require('./trips.js') : Trips;
    const xy=(x,y)=>[x/1e6,y/1e6];
    const inside=([x,y])=>x>=106.51 && x<=106.86 && y>=10.64 && y<=10.89;
    const clean=s=>fold(s).replace(/^h\.\s*(\d+)/,'hem $1').replace(/^(\d+[a-z0-9/]*)\s+(?:d\.|duong )\s*/,'$1 ').replace(/[,.\s]+/g,' ').trim();
    const streetKey=s=>clean(s).replace(/^(duong|pho) /,'');
    const citySuffix=/ (?:o )?(?:tp ?|thanh pho )?(?:hcm|ho chi minh|sai gon)$/;
    function address(text) {
        const q=clean(text).replace(citySuffix,'').replace(/ (?:quan |q ?)\d+$/,'');
        const match=q.match(/^(?:so )?(\d+[a-z]?(?:\/\d+[a-z]?)*) (.+)$/);
        return match && {number:match[1],street:streetKey(match[2])};
    }
    function locate(number,name,rows) {
        const title=number.toUpperCase()+' '+name;
        const exact=[], anchors=[];
        const num=Number(number);
        for (const [key,x,y] of rows) {
            const point=xy(x,y), alley=key.startsWith('~');
            if (!alley && clean(key)===number) exact.push({name:title,point,address:'TP.HCM · Số nhà trên OpenStreetMap'});
            const n=Number(alley?key.slice(1):key);
            if (Number.isInteger(num) && Number.isInteger(n) && n%2===num%2 && Math.abs(n-num)<=40)
                anchors.push({n,point,alley});
        }
        if (exact.length || !anchors.length) return exact;
        const same=anchors.filter(a=>a.n===num);
        if (same.length) return same.map(a=>({name:title,point:a.point,approximate:true,
            address:'Ước tính · Đầu hẻm '+num+', TP.HCM'}));
        // No extrapolation. Bound both number gaps and physical separation.
        let best;
        for (const a of anchors) for (const b of anchors) {
            if (a.n>=num || b.n<=num || b.n-a.n>40) continue;
            const gap=geo.distance(a.point,b.point);
            if (gap<3 || gap>180) continue;
            const score=b.n-a.n+gap/30;
            if (best && best.score<=score) continue;
            const f=(num-a.n)/(b.n-a.n);
            const point=a.point.map((v,i)=>v+(b.point[i]-v)*f);
            best={score,point,lo:a.n,hi:b.n};
        }
        return best ? [{name:title,point:best.point,approximate:true,
            address:'Ước tính · Giữa mốc '+best.lo+' và '+best.hi+', TP.HCM'}] : [];
    }
    function index(houses,places) {
        const streets=new Map();
        for (const [name,rows] of houses) {
            const key=streetKey(name);
            if (!streets.has(key)) streets.set(key,{name:name.replace(/^(Đường|Phố) /i,''),rows:[]});
            const group=streets.get(key), label=name.replace(/^(Đường|Phố) /i,'');
            if (fold(group.name)===group.name.toLowerCase() && fold(label)!==label.toLowerCase()) group.name=label;
            group.rows.push(...rows);
        }
        const labels=places.map(([name,x,y,street])=>({name,key:clean(name),point:xy(x,y),address:street}));
        return (text,center)=>{
            const q=clean(text), key=q.replace(citySuffix,'');
            const addr=address(q);
            if (addr && !streets.has(addr.street) && addr.street.length>=7 && typeof Journey!=='undefined') {
                const candidates=Array.from(streets.keys()).filter(k=>Journey.typo(addr.street,k));
                if(candidates.length===1) return locate(addr.number,streets.get(candidates[0]).name,streets.get(candidates[0]).rows)
                    .map(i=>({...i,approximate:true,address:'Gần đúng tên đường · '+i.address}));
            }
            if (addr) {
                const items=[];
                if (addr.street.length<3) return items;
                for (const [k,v] of streets) {
                    if (k===addr.street || (!streets.has(addr.street) && k.startsWith(addr.street)))
                        items.push(...locate(addr.number,v.name,v.rows));
                }
                return items;
            }
            if (!key || key.length<2 && geo.distance(center,[106.69,10.77])>50000) return [];
            const words=key.split(' ');
            return labels.filter(i=>key.length<=2 ? i.key.startsWith(key) : words.every(w=>i.key.includes(w)));
        };
    }
    function alerts(rows,[lon,lat]) {
        const elements=[];
        const close=([x,y])=>Math.abs(x/1e6-lon)<.016 && Math.abs(y/1e6-lat)<.016;
        for (const [speed,id,geometry,tags] of rows) {
            if (speed && geometry.some(close)) {
                elements.push({type:'way',tags:{maxspeed:String(speed),name:id},
                    geometry:geometry.map(([x,y])=>({lon:x/1e6,lat:y/1e6}))});
            } else if (!speed && close(geometry)) {
                elements.push({type:'node',id,lon:geometry[0]/1e6,lat:geometry[1]/1e6,tags});
            }
        }
        return geo.parseAlerts({elements});
    }
    return {inside,address,index,alerts};
})();
if (typeof module!=='undefined') module.exports=City;
