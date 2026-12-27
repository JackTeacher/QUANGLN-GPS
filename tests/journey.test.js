'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const base='../app/src/main/assets/map/';
const R=require(base+'roads.js'),V=require(base+'vietnam.js'),T=require(base+'trips.js');
const W=require(base+'walk.js'),J=require(base+'journey.js');
const p=(x,y=0)=>[106+x/109500,10+y/111195];
let scenarios=0;
function check(name,test) {try{test();scenarios++;}catch(e){console.error(name);throw e;}}
const trip={line:[p(0),p(400)],distance:400,steps:[{along:0},{along:400,title:'Kết thúc'}]};
const sample=R.guidance(p(90),trip);
const road={line:trip.line,count:3,f:2,b:1,forward:'left|through',backward:'through'};
for(const kind of ['bridge','tunnel','layer','restricted']) check(kind,()=>{
    assert.equal(V.hint([{...road,meta:{[kind]:true}}],sample,trip.line),null);
});
for(const d of [0,3,6]) check('parallel '+d,()=>{
    assert.equal(V.hint([road,{...road,line:[p(0,d),p(400,d)]}],sample,trip.line),null);
});
check('reverse',()=>assert.equal(V.hint([road],sample,trip.line.slice().reverse()).count,1));
check('forward',()=>assert.equal(V.hint([road],sample,trip.line).count,2));
check('contradictory arrows',()=>assert.ok(!V.agrees(V.hint([road],sample,trip.line),[{text:'→'},{text:'↑'}])));
for(const [d,acc,uncertain,expect] of [[0,3,false,0],[1,4,false,0],[7,25,false,0],[8,6,true,0],[6,5,false,1]]) {
    check('deviation '+d,()=>{
        const recover=J.deviation();let calls=0;
        for(let i=0;i<12;i++) calls+=Number(recover({off:true,uncertain},p(i*d),acc,i*1000));
        assert.equal(calls,expect);
    });
}
check('cancel on return',()=>{
    const recover=J.deviation();
    for(let i=0;i<10;i++) assert.equal(recover({off:i!==4},p(i*6),5,i*1000),false);
});
check('jump suppressed',()=>{
    const track=R.tracker();
    track(p(0),trip,5,0);
    assert.ok(track(p(340),trip,5,1000).uncertain);
});
const say={step:{title:'Rẽ phải · Nguyễn Du',along:80},next:40};
check('speech',()=>assert.match(J.speech(say,24,4,new Set()).text,/40 mét/));
check('speech dedupe',()=>assert.ok(!J.speech(say,24,4,new Set(['80:soon']))));
check('uncertain',()=>assert.ok(!J.speech({...say,ambiguous:true},24,4,new Set())));
check('weak',()=>assert.ok(!J.speech(say,24,30,new Set())));
check('directional limits',()=>{
    const data=R.parseAlerts({elements:[{type:'way',tags:{'maxspeed:forward':'40','maxspeed:backward':'60'},
        geometry:trip.line.map(([lon,lat])=>({lon,lat}))}]});
    assert.equal(R.limitOnRoute(trip,sample,data,5),40);
    const reverse={...trip,line:trip.line.slice().reverse()};
    assert.equal(R.limitOnRoute(reverse,R.guidance(p(90),reverse),data,5),60);
    assert.equal(R.speedLimit(R.nearby(p(90),data),5),null);
});
check('reject GPX',()=>assert.throws(()=>J.track([p(0),[NaN,0]])));
check('GPX privacy',()=>assert.deepEqual(J.trimmed([p(0),p(25),p(500),p(990),p(1000)]),[p(500)]));
check('GPX coordinates',()=>assert.match(J.gpx([p(0),p(12)]),/lat="10" lon="106"/));
check('log',()=>{
    const log=J.recorder('car',10);log.add(p(0),20,4,10);log.add(p(10),24,4,1010);
    log.add(p(300),50,25,2010);log.add(p(305),30,4,3010);
    assert.equal(Math.round(log.result().distance),10);
});
check('fuel',()=>{assert.match(J.tripCost(10000,{litres:5,price:20000}),/0,50/);assert.equal(J.tripCost(2000,{}),'');});
check('typo',()=>{assert.ok(J.typo('nguyen duog','nguyen duong'));assert.ok(!J.typo('402 duong','403 duong'));});
check('via route',()=>{
    const leg=(a,b)=>({steps:[{maneuver:{type:'depart',location:p(a)},distance:b-a},
        {maneuver:{type:'arrive',location:p(b)},distance:0}]});
    const data={routes:[{distance:400,duration:60,geometry:{coordinates:[p(0),p(100),p(400)]},legs:[leg(0,100),leg(100,400)]}]};
    const route=T.parse(data,'OSRM','car','smart',p(0),p(400),[{point:p(100)}])[0];
    assert.equal(route.steps[1].via,1);assert.ok(Math.abs(route.steps.at(-1).along-400)<1);
    assert.throws(()=>T.parse(data,'OSRM','car','smart',p(0),p(400),[{point:p(350)}]));
});
check('graph separates bridges',()=>{
    const graph={nodes:[[0,0],[10000,0],[5000,-5000],[5000,5000]],ways:[['A','path',0,[0,1]],['B','path',0,[2,3]]]};
    assert.throws(()=>W.find(graph,[[0,0],[.005,.005]]));
});
check('oneway and steps',()=>{
    const graph={nodes:[[0,0],[10000,0]],ways:[['A','steps',1,[0,1]]]};
    assert.throws(()=>W.find(graph,[[.01,0],[0,0]]));
    assert.throws(()=>W.find(graph,[[0,0],[.01,0]],true));
});
for(const [key,a,b] of [['saigon',[106.669,10.773],[106.681,10.762]],
    ['hanoi',[105.84,21.033],[105.85,21.025]],['danang',[108.217,16.06],[108.22,16.07]]]) {
    check('offline '+key,()=>{
        assert.equal(W.region([a,b]),key);
        const r=W.find(require(base+'walk_'+key+'.json'),[a,b]);
        assert.ok(r.distance>800 && r.distance<5000 && r.endGap<=80 && r.startGap<=80);
        assert.ok(r.steps.at(-1).along===r.distance);
    });
}
check('manifest',()=>{
    const manifest=require(base+'packages.json');
    for(const [name,[size,digest]] of Object.entries(manifest.files)) {
        const data=fs.readFileSync(require.resolve(base+name),'utf8').replace(/\r\n/g,'\n');
        assert.equal(Buffer.byteLength(data),size);
        assert.equal(crypto.createHash('sha256').update(data).digest('hex'),digest);
    }
});
console.log(scenarios+' journey tests passed.');
