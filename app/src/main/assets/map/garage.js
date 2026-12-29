'use strict';

// Profiles deliberately keep totals and costs separate from GPS traces.
const Garage=(()=>{
    const modes=['car','scooter'];
    function normalize(data) {
        return {vehicles:Array.isArray(data?.vehicles)?data.vehicles:[],active:data?.active || {}};
    }
    function active(data,mode) {
        return data.vehicles.find(v=>v.mode===mode && v.id===data.active[mode]);
    }
    function number(n,max) {
        if(!Number.isFinite(n) || n<0 || n>max) throw Error('Giá trị ngoài phạm vi cho phép.');
        return n;
    }
    function put(data,v) {
        const name=v.name.trim(),old=data.vehicles.find(x=>x.id===v.id);
        if(!name || name.length>45 || !modes.includes(v.mode) || !v.id) throw Error('Kiểm tra tên và loại xe.');
        if(old && old.mode!==v.mode) throw Error('Không thể đổi loại xe đã lưu.');
        if(data.vehicles.some(x=>x.id!==v.id && x.name.toLowerCase()===name.toLowerCase())) throw Error('Tên xe đã tồn tại.');
        const odometer=number(v.odometer,9999999),baseline=number(v.baseline,odometer);
        const vehicle={...v,name,odometer,baseline,litres:number(v.litres,99),price:number(v.price,999999),
            interval:number(v.interval,999999),logs:v.logs || []};
        return {vehicles:[vehicle,...data.vehicles.filter(x=>x.id!==v.id)],
            active:old?data.active:{...data.active,[v.mode]:v.id}};
    }
    function remove(data,v) {
        const keys={...data.active};
        if(keys[v.mode]===v.id) delete keys[v.mode];
        return {active:keys,vehicles:data.vehicles.filter(x=>x.id!==v.id)};
    }
    function trip(data,id,mode,metres) {
        const v=data.vehicles.find(x=>x.id===id && x.mode===mode);
        if(!v || v.odometer+metres/1000>9999999 || !(metres>=20 && Number.isFinite(metres))) return data;
        return put(data,{...v,odometer:v.odometer+metres/1000});
    }
    function expense(data,v,kind,amount,litres,memo,at) {
        if(!['fuel','service','other'].includes(kind) || !Number.isInteger(amount) || !Number.isFinite(at)) throw Error('Kiểm tra khoản chi.');
        number(amount,999999999);
        if(!amount && kind!=='service') throw Error('Hãy nhập số tiền.');
        if(kind==='fuel' && !(number(litres,9999)>0)) throw Error('Hãy nhập số lít.');
        const entry={kind,amount,litres:kind==='fuel'?litres:0,memo:memo.trim().slice(0,90),at,km:v.odometer};
        return put(data,{...v,logs:[entry,...v.logs]});
    }
    function totals(v,from=0) {
        let amount=0,litres=0;
        for(const x of v.logs) if(x.at>=from) {amount+=x.amount;litres+=x.litres;}
        const last=v.logs.find(x=>x.kind==='service');
        const baseline=last?Math.max(last.km,v.baseline):v.baseline;
        return {amount,litres,remaining:v.interval?Math.ceil(v.interval+baseline-v.odometer):null};
    }
    function cost(metres,v) {
        return v.litres>0 && v.price>0 ? metres/100000*v.litres*v.price : null;
    }
    return {normalize,active,put,remove,trip,expense,totals,cost};
})();
if(typeof module!=='undefined') module.exports=Garage;
