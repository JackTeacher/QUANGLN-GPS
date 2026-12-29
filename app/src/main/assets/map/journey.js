'use strict';
const Journey=(()=>{
    const R=typeof module==='undefined'?Roads:require('./roads.js');
    function deviation() {
        let first=null, last=0, count=0, cooldown=0;
        return (turn,p,accuracy,now)=>{
            if(!turn?.off || turn.uncertain || accuracy>16 || now-last>5000 || now<last) {
                first=null;count=0;
                if(!turn?.off || turn.uncertain || accuracy>16) return false;
            }
            if(now<cooldown) return false;
            if(!first) first={p,now};
            if(count && now-last<750) return false;
            count++;last=now;
            if(count<4 || now-first.now<4500 || R.distance(first.p,p)<Math.max(12,accuracy*1.5)) return false;
            first=null;count=0;cooldown=now+30000;
            return true;
        };
    }
    function speech(turn,speed,accuracy,spoken,early=false) {
        if(!turn || turn.off || turn.ambiguous || accuracy>20) return;
        if(turn.arrived) return spoken.has('arrive')?null:{key:'arrive',text:'Bạn đã đến gần điểm đích.'};
        const step=turn.step;
        if(!step || step.kind==='depart' || turn.next<6) return;
        const range=Math.max(early?65:45,Math.min(early?450:350,Math.max(0,speed)*(early?7:5)));
        if(turn.next>range) return;
        const near=turn.next<=Math.max(15,speed*1.35);
        const key=step.along+':'+(near?'now':'soon');
        if(spoken.has(key) || (!near && spoken.has(step.along+':now'))) return;
        const words=step.title.split(' · ').map(s=>s.replace(/[^\p{L}\p{N} \-]/gu,' ').slice(0,68));
        return {key,text:'Sau '+Math.max(5,Math.round(turn.next/5)*5)+' mét, '+words.join(', ')+'.'};
    }
    function tripCost(metres,settings) {
        const fuel=Number(settings.litres),price=Number(settings.price);
        if(!(fuel>0 && fuel<100 && price>0 && price<1000000)) return '';
        const litres=metres*fuel/100000;
        return 'Ước tính '+litres.toFixed(2).replace('.',',')+' l · '+Math.round(litres*price).toLocaleString('vi-VN')+' đ';
    }
    // Keep a single distance subtotal with the oldest retained trip, so
    // rotation, reset and removal of the entire journal each need one write.
    function motorDistance(entry,since) {
        return entry.started>since && ['car','scooter'].includes(entry.mode) &&
            Number.isFinite(entry.distance) && entry.distance>0 ? entry.distance : 0;
    }
    function carried(trips,since) {
        const old=trips.at(-1)?.serviceCarry;
        return old?.since===since && Number.isFinite(old.metres) && old.metres>0?old.metres:0;
    }
    function serviceDistance(trips,since=0) {
        return trips.reduce((sum,t)=>sum+motorDistance(t,since),carried(trips,since));
    }
    function updateJournal(trips,entry,since=0,deleted=null) {
        let metres=carried(trips,since);
        const kept=trips.filter(t=>t!==deleted).map(({serviceCarry,...trip})=>trip);
        if(entry) kept.unshift(entry);
        for(const old of kept.splice(20)) metres+=motorDistance(old,since);
        if(kept.length && metres) kept[kept.length-1]={...kept.at(-1),serviceCarry:{since,metres}};
        return kept;
    }
    function recorder(mode,started) {
        let last=null,distance=0,max=0,seconds=0;
        const points=[];
        return {add(p,speed,accuracy,now) {
            if(!R.valid(p) || accuracy>20 || !Number.isFinite(now)) {last=null;return;}
            if(last) {
                const dt=(now-last.now)/1000, d=R.distance(p,last.p);
                if(dt<.5 || d<Math.max(3,accuracy*.55)) return;
                if(dt<=15 && d<dt*60+10) {distance+=d;seconds+=dt;}
            }
            if(speed>=0 && speed<=220) max=Math.max(max,speed);
            last={p,now};
            if(points.length>=5000) points.splice(0,points.length,...points.filter((_,i)=>!(i%2)));
            points.push(p.map(x=>+x.toFixed(6)));
        },result:()=>({mode,started,seconds,distance,max,points})};
    }
    function track(points) {
        if(points.length<2 || points.length>30000 || !points.every(R.valid)) throw Error('track');
        let distance=0;
        for(let i=1;i<points.length;i++) distance+=R.distance(points[i-1],points[i]);
        if(!(distance>=5 && distance<10000000)) throw Error('length');
        return {line:points,distance,duration:distance/4,mode:'bike',provider:'GPX',replayOnly:true,
            steps:[{title:'Xuất phát',kind:'depart',along:0,length:distance,point:points[0]},
                {title:'Cuối vệt GPX',kind:'arrive',along:distance,length:0,point:points.at(-1)}]};
    }
    function gpx(points) {
        track(points);
        return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="QUANGLN GPS" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>'+
            points.map(([x,y])=>'<trkpt lat="'+y+'" lon="'+x+'"/>').join('\n')+'</trkseg></trk></gpx>';
    }
    function trimmed(points,margin=200) {
        if(!points.length || !Number.isFinite(margin) || margin<0 || !points.every(R.valid)) return [];
        const ends=[points[0],points.at(-1)];
        // GPX joins consecutive points. Never reconnect across an excluded
        // neighbourhood, even when both recorded fixes are outside it.
        let start=0,best=[],longest=-1,length=0;
        for(let i=0;i<points.length;i++) {
            const p=points[i];
            if(ends.some(end=>R.distance(p,end)<=margin)) {start=i+1;length=0;continue;}
            if(i>start) {
                const segment=[points[i-1],p];
                if(ends.some(end=>R.project(end,segment).gap<=margin)) {start=i;length=0;}
                else length+=R.distance(...segment);
            }
            if(length>longest) {best=[start,i+1];longest=length;}
        }
        return best.length?points.slice(...best):[];
    }
    function typo(query,name) {
        if(query.length<5 || Math.abs(query.length-name.length)>1 || /\d/.test(query)) return false;
        let errors=0;
        for(let i=0,j=0;i<query.length || j<name.length;) {
            if(query[i]===name[j]) {i++;j++;continue;}
            if(++errors>1) return false;
            if(query.length>=name.length) i++;
            if(query.length<=name.length) j++;
        }
        return true;
    }

    return {deviation,speech,tripCost,serviceDistance,updateJournal,recorder,track,gpx,trimmed,typo};
})();
if(typeof module!=='undefined') module.exports=Journey;
