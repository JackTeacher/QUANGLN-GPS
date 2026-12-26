'use strict';

// Only use a recent, reliable fix on a road with a known limit. Do not treat
// the average speed from a route preview as a measurement.
class SpeedMonitor {
    constructor() { this.reset(); }
    reset() {
        this.lastAt=-Infinity;
        this.lastLimit=null;
        this.safeSince=null;
        this.active=false;
    }
    update({speed,limit,accuracy,preview,sound,now}) {
        const measured=Number.isFinite(speed) && speed>=0 && speed<540 && accuracy>=0 && accuracy<=18;
        const valid=measured && Number.isInteger(limit) && limit>=5 && limit<=160 && !preview;
        const value=measured ? Math.round(speed) : null;
        const over=valid && value>limit ? value-limit : 0;
        const notify=over>0 && sound!=='mute';
        const cancel=this.active && !notify;
        this.active=notify;
        if (!notify) {
            if (this.safeSince===null) this.safeSince=now;
            return {value,over,action:cancel?'silence':null};
        }
        // Re-arm after a real break, but don't repeat on every GPS fluctuation.
        const repeat=now-this.lastAt>=20000;
        const nextEvent=(this.safeSince!==null && now-this.safeSince>=5000) || this.lastLimit!==limit;
        this.safeSince=null;
        if (!repeat && !(nextEvent && now-this.lastAt>=5000)) return {value,over,action:null};
        this.lastAt=now;
        this.lastLimit=limit;
        return {value,over,action:sound==='voice'?'overspeed:'+value+':'+limit:'chime'};
    }
}
if (typeof module!=='undefined') module.exports=SpeedMonitor;
