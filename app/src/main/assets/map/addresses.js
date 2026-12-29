'use strict';

const Addresses=(()=>{
    const T=typeof module==='undefined'?Trips:require('./trips.js');
    const R=typeof module==='undefined'?Roads:require('./roads.js');
    const clean=s=>T.fold(s).replace(/\s*\/\s*/g,'/').replace(/[,.\s]+/g,' ').trim()
        .replace(/\b(?:tp ?hcm|sai gon)\b/g,'ho chi minh')
        .replace(/\b(?:tp|thanh pho|tinh)\s+/g,'').replace(/\bq ?(\d+)\b/g,'quan $1')
        .replace(/(^|\d[a-z]? )(?:d|duong|pho)\s+/g,'$1').replace(/\b(?:ngo|hem|kiet|ngach)(?= \d)/g,'hem');
    function parse(text) {
        const match=clean(text).match(/^(?:so )?(\d{1,6}[a-z]?(?:\/\d{1,5}[a-z]?){0,6}) (.+)$/);
        if(!match) return null;
        const number=match[1].toUpperCase();
        const parts=number.split('/');
        const variants=[[number,match[2]]];
        if(parts.length===2) variants.push([parts[1],'hem '+parts[0]+' '+match[2]]);
        const alley=match[2].match(/^hem (\d+[a-z]?) (.+)$/);
        if(alley) variants.push([alley[1].toUpperCase()+'/'+number,alley[2]]);
        return variants;
    }
    function region(x,y) {
        if(x>=106.60 && x<=106.77 && y>=10.70 && y<=10.86) return 'TP.HCM';
        if(x>=105.78 && x<=105.91 && y>=20.97 && y<=21.09) return 'Hà Nội';
        if(x>=108.15 && x<=108.27 && y>=16.01 && y<=16.12) return 'Đà Nẵng';
        return '';
    }
    function lookup(read) {
        const cache=new Map();
        return async variants=>{
            const matches=[];
            for(const [number,query] of variants) {
                const key=parseInt(number,10)%32;
                if(!cache.has(key)) {
                    if(cache.size>=4) cache.delete(cache.keys().next().value);
                    cache.set(key,read('vn/a'+key+'.json').catch(e=>{cache.delete(key);throw e;}));
                }
                const rows=(await cache.get(key))[number] || [];
                for(const [street,x,y,zone,building] of rows) {
                    const name=clean(street),point=[x/1e6,y/1e6];
                    if(!name || !R.valid(point) || !(query===name || query.startsWith(name+' '))) continue;
                    const area=zone || region(...point);
                    const suffix=query.slice(name.length).trim();
                    if(suffix && !(' '+clean(area)+' ').includes(' '+suffix+' ')) continue;
                    const label=area || point[1].toFixed(5)+', '+point[0].toFixed(5);
                    matches.push({name:number+' '+street.replace(/^(Đường|Phố) /i,''),point,
                        address:label+(building?' · Tâm công trình, cần kiểm tra cổng':' · Số nhà OSM'),
                        building:!!building});
                }
            }
            return matches;
        };
    }
    function gates(selected,rows,saved) {
        const list=[];
        for(const item of saved) {
            if(!item.gate || !R.valid(item.point)) continue;
            const gap=R.distance(selected.point,item.point);
            if(gap<=350 && (item.gateFor?R.distance(item.gateFor,selected.point)<10:clean(item.name)===clean(selected.name)))
                list.push({...item,gap,rank:0,address:'Cổng bạn đã đánh dấu'});
        }
        for(const [x,y,name,kind,address] of rows) {
            const point=[x/1e6,y/1e6],gap=R.distance(selected.point,point);
            if(!R.valid(point) || gap>350) continue;
            const same=address && clean(address)===clean(selected.name);
            list.push({point,name,gap,rank:same?1:2,address:[same?'Trùng địa chỉ':'Chưa xác nhận',kind===name?'':kind,address].filter(Boolean).join(' · ')});
        }
        return list.sort((a,b)=>a.rank-b.rank || a.gap-b.gap)
            .filter((item,i,all)=>!all.slice(0,i).some(it=>R.distance(it.point,item.point)<2)).slice(0,15);
    }
    return {parse,lookup,gates};
})();
if(typeof module!=='undefined') module.exports=Addresses;
