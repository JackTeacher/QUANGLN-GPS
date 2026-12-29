'use strict';

// Re-evaluate the current fix instead of queuing stale distances behind speech.
const VoicePlan=(()=>{
    const J=typeof module==='undefined'?Journey:require('./journey.js');
    const key=item=>item.type+':'+(item.value||'')+':'+item.point.map(n=>n.toFixed(item.type==='limit'?3:5)).join(',');
    function rank(item,speed) {
        const seconds=item.gap/Math.max(2,speed/3.6);
        if(item.type==='signal') return 1;
        if(item.type==='camera' || item.type==='limit') return seconds<=10?5:3;
        if(item.school || item.kind==='rail' || item.kind==='stop' || item.kind==='danger') return seconds<=9?4:3;
        return seconds<=6?3:2;
    }
    function ordered(items,speed) {
        return items.slice().sort((a,b)=>rank(b,speed)-rank(a,speed) || a.gap-b.gap);
    }
    function plan(){
        const seen=new Map(),spoken=new Set();
        let playing=null,last=-Infinity;
        function reset() {seen.clear();spoken.clear();playing=null;last=-Infinity;}
        function update({now,speed,accuracy,turn,near,mode,prefs,reading,preview,endGap=0}) {
            const actions=[];
            function cancel() {
                if(playing) actions.push('silence');
                playing=null;
            }
            if(preview || mode==='mute' || !(accuracy>=0 && accuracy<=25) || turn?.off || turn?.ambiguous) {
                cancel();
                return actions;
            }
            if(reading.action && reading.action!=='silence') {
                cancel();
                actions.push(reading.action);
                last=now;
                playing={priority:9,speed:true,until:now+(mode==='voice'?6000:900)};
                return actions;
            }
            if(reading.action==='silence' && playing?.speed) cancel();
            if(playing && now>=playing.until) playing=null;
            if(playing?.step && playing.step!==turn?.step) cancel();
            if(playing?.alarm && !near.some(h=>key(h)===playing.alarm)) cancel();
            for(const [id,at] of seen) if(now-at>=90000) seen.delete(id);

            const candidates=[];
            const call=mode==='voice' && prefs.voiceTurns!==false &&
                J.speech(turn,speed,accuracy,spoken,prefs.earlyVoice);
            if(call) {
                let text=call.text;
                const urgent=turn.arrived || call.key.endsWith(':now');
                if(turn.arrived && endGap>30) text='Đã tới cuối tuyến, hãy kiểm tra vị trí đích.';
                const after=turn.after,delta=after?.along-turn.step?.along;
                if(urgent && !turn.arrived && !prefs.shortVoice && delta>=8 &&
                        delta<=Math.min(100,Math.max(35,speed*1.8)) &&
                        ['turn','fork','off ramp','end of road'].includes(after?.kind))
                    text+=' Sau đó, '+after.title.split(' · ')[0].slice(0,32)+'.';
                if(prefs.shortVoice && !turn.arrived)
                    text='Sau '+Math.max(5,Math.round(turn.next/5)*5)+' mét, '+turn.step.title.split(' · ')[0]+'.';
                candidates.push({priority:urgent?7:4,step:turn.step,call:call.key,text});
            }
            for(const item of near) {
                const alarm=key(item);
                if(seen.has(alarm) || item.gap<4 || speed<2) continue;
                if(item.type==='signal' && (!turn || speed<=10 || item.gap>100 || prefs.signalSound===false)) continue;
                const priority=rank(item,speed);
                if(prefs.keyAlerts && priority<4 && !['camera','limit'].includes(item.type)) continue;
                const label=item.school?'có trường học gần đường':item.type==='limit'?
                    'giới hạn '+item.value+' ki lô mét một giờ':item.name;
                const text=turn?'Phía trước '+Math.round(item.gap/5)*5+' mét, '+label:label+' ở gần bạn.';
                candidates.push({priority,alarm,text,gap:item.gap});
            }
            const next=candidates.sort((a,b)=>b.priority-a.priority || (a.gap||0)-(b.gap||0))[0];
            if(!next || (reading.over>0 && next.priority<7)) return actions;
            if(playing && (next.priority<=playing.priority || now-last<1400)) return actions;
            if(now-last<(next.priority>=7?1200:3500)) return actions;
            cancel();
            if(next.alarm) seen.set(next.alarm,now);
            if(next.call) spoken.add(next.call);
            const text=next.text.replace(/[<>\r\n]/g,' ').slice(0,175);
            const duration=mode==='tone'?650:Math.max(2800,Math.min(8200,text.split(/\s+/).length*320+500));
            last=now;
            playing={...next,until:now+duration};
            actions.push(mode==='tone'?'chime':'guide:'+text);
            return actions;
        }
        return {reset,update};
    }
    return {ordered,plan};
})();
if(typeof module!=='undefined') module.exports=VoicePlan;
