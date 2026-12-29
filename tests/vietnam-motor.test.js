'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../app/src/main/assets/map');
const D=require(base+'/drive.js'),R=require(base+'/roads.js');
const dir=base+'/drive/';
const index=require(dir+'index.json');
const details=require(dir+'details.json');
index.lanes=details.lanes;
const read=id=>fs.readFileSync(dir+id+'.bin');
const samples={
    saigon:[[106.673922,10.77385],[106.683328,10.773949]],
    hanoi:[[105.834214,21.027894],[105.843383,21.028054]],
    danang:[[108.209784,16.064948],[108.219463,16.06533]],
    haiphong:[[106.686663,20.854285],[106.695493,20.854764]],
    hue:[[107.586938,16.464452],[107.596622,16.464781]],
    nhatrang:[[109.183492,12.245009],[109.192063,12.245091]],
    dalat:[[108.437958,11.942247],[108.445796,11.942832]],
    vungtau:[[107.082844,10.364464],[107.091647,10.364844]],
    cantho:[[105.772054,10.040087],[105.781376,10.039786]],
    buonmathuot:[[108.033538,12.682486],[108.042134,12.683718]],
    bienhoa:[[106.828202,10.957229],[106.83706,10.957901]],
    hanoiHaiPhong:[[105.83675,21.0279],[106.686663,20.854285]],
    hueDaNang:[[108.209784,16.064948],[107.586938,16.464452]],
    hcmBienHoa:[[106.673922,10.77385],[106.828202,10.957229]],
    hcmVungTau:[[106.68293,10.76784],[107.082844,10.364464]],
    hcmCanTho:[[106.68293,10.76784],[105.772054,10.040087]],
    caMau:[[105.1521,9.1783],[105.1857,9.1462]],
    hcmHaNoi:[[106.68293,10.76784],[105.83675,21.0279]]
};
async function verify() {
    const ids=Object.keys(index.tiles);
    assert.equal(ids.length,fs.readdirSync(dir).filter(n=>n.endsWith('.bin')).length);
    assert.ok(ids.length>1000 && index.rules.length>5000 && Object.keys(index.lanes).length>1500);
    assert.ok(Object.keys(details.nodes).length>19000);
    for(const id of ids) {
        const meta=index.tiles[id];
        const g=new D.Graph(meta[1],meta[2],'scooter',{});
        g.read(read(id),id,meta);
        assert.ok(g.count<=meta[2] && g.size===meta[1]);
        for(let i=1;i<=g.count;i++) {
            if(!(g.u[i] && g.v[i] && g.length[i]>0 && (g.style[i]&15)!==0))
                throw Error(id+' edge '+i);
        }
    }
    let count=0,arrows=0;
    for(const [name,points] of Object.entries(samples)) {
        for(const mode of ['car','scooter']) {
            const r=await D.find(index,read,{mode,points,priority:'smart'});
            assert.equal(r.mode,mode);
            assert.equal(r.provider,'Ngoại tuyến');
            assert.ok(r.distance>=R.distance(...r.line.filter((_,i)=>!i || i===r.line.length-1))-.1);
            assert.ok(r.startGap<=61 && r.endGap<=61 && r.duration>0);
            assert.ok(r.line.every(R.valid) && r.steps[0].kind==='depart');
            assert.equal(r.steps.at(-1).kind,'arrive');
            assert.ok(r.steps.every((s,i)=>R.distance(s.point,R.at(r.line,s.along))<2 &&
                (!i || s.along>=r.steps[i-1].along)),name);
            if(mode==='scooter') assert.ok(!r.steps.some(s=>s.turns));
            arrows+=r.steps.filter(s=>s.turns).length;
            count++;
            if(global.gc) global.gc();
        }
    }
    assert.ok(arrows>0);
    console.log(ids.length+' motor tiles, '+count+' routes including Hanoi–HCMC in both modes, '+arrows+' directional turn lists passed');
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
