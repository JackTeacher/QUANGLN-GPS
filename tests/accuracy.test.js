'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=__dirname+'/../app/src/main/assets/map/';
const R=require(root+'roads.js'),V=require(root+'vietnam.js');
const p=(x,y=0)=>[106+x/109500,10+y/111195];
const line=[p(0),p(300)];
const route={line,mode:'car',distance:300,steps:[{along:0},{along:300,title:'Đích'}]};
const hit=R.guidance(p(90),route);
const way=(tags={},shape=line,mode='car')=>R.speedRoad({maxspeed:'60',...tags},shape,1,mode);
const speed=(...roads)=>R.limitOnRoute(route,hit,{roads},5);
assert.equal(speed(way()),60);
assert.equal(speed(way({'maxspeed:motorcycle':'40'})),60);
assert.equal(speed(way({'maxspeed:motorcycle':'40'},line,'scooter')),40);
assert.equal(speed(way({'maxspeed:motorcar':'50'})),50);
assert.equal(speed(way({'maxspeed:forward':'40'})),40);
assert.equal(speed(way({oneway:'-1'})),null);
assert.equal(speed(way({oneway:'-1'},line.slice().reverse())),60);
for(const tags of [{'maxspeed:lanes':'40|60'},{'maxspeed:conditional':'40 @ wet'},
    {maxspeed:'signals'},{motorcar:'no'},{oneway:'reversible'}]) assert.equal(speed(way(tags)),null);
assert.equal(speed(way(),way({layer:'1',bridge:'yes'})),null);
assert.equal(speed(way({},[p(0,6),p(300,6)])),null);
assert.equal(speed(way(),way({maxspeed:'40'},[p(0,6),p(300,6)])),null);
assert.equal(speed(way(),way({maxspeed:'30'},[p(90,-100),p(90,100)])),60);
const newer=R.combine({roads:[way()],points:[]},{roads:[],points:[]},[{type:'way',id:1}]);
assert.equal(newer.roads.length,0);
assert.equal(R.combine({roads:[way()],points:[]},{roads:[],points:[]},[]).roads.length,1);

const signal={type:'signal',point:p(150),direction:'approach:90'};
const data={roads:[],points:[signal,{...signal,direction:'approach:270'},
    {...signal,direction:'forward'},{...signal,point:p(80)},{...signal,point:p(150,12)}]};
assert.deepEqual(R.ahead(route,hit,data,40,5,60).map(x=>x.direction),['approach:90']);
assert.deepEqual(R.ahead(route,{...hit,gap:9},data,40,5,60),[]);
const combined=R.combine({roads:[],points:[signal]},{roads:[],points:[{...signal,direction:'forward'}]},[]);
assert.equal(combined.points.length,1);
assert.equal(combined.points[0].direction,'approach:90');
assert.ok(R.rejoin(route,p(0),p(15),4,2000));
assert.ok(!R.rejoin(route,p(0),p(180),4,1000));
assert.ok(!R.rejoin(route,p(0),p(20),4,25000));
assert.ok(!R.rejoin({...route,steps:[{along:8,via:1}]},p(0),p(25),4,2000));
assert.ok(!R.rejoin({...route,line:[p(0),p(0,200),p(30,200),p(30)]},p(0),p(30),4,3000));
const track=R.tracker();
track(p(235),route,4,0,null,18);
assert.ok(track(p(294),route,4,1000,null,18).uncertain);
assert.ok(!track(p(245),route,4,2000,null,18).arrived);
assert.ok(!track(p(297),route,26,11000,null,18).arrived);
assert.ok(!R.guidance(p(295,14),route).arrived);
assert.ok(R.tracker()(p(100,11),route,4,0).ambiguous);
assert.throws(()=>R.route({routes:[{distance:300,duration:30,geometry:{coordinates:line},
    legs:[{steps:[{distance:150,maneuver:{type:'depart',location:p(0)}},
    {distance:150,maneuver:{type:'turn',location:p(150,70)}}]}]}]}),/disconnected/);

const approach=[p(0),p(150),p(150,-100)];
const lanes=[{text:'↑',valid:false},{text:'→',valid:true}];
const road={line:[p(0),p(150)],count:2,f:2,b:0,forward:'through|right'};
const turn={at:p(40),along:40,next:110,gap:1,step:{point:p(150),kind:'turn',modifier:'right',lanes}};
const hint=V.hint([road],turn,approach);
const trial=roads=>V.confirms(roads,turn,approach,lanes,hint);
assert.ok(trial([road]));
assert.ok(!trial([{...road,forward:''}]));
assert.ok(!trial([road,{...road,line:[p(110,5),p(150,5)]}]));
assert.ok(!trial([{...road,line:[p(0),p(90)]},{...road,line:[p(90),p(150)],f:3,count:3}]));
assert.ok(!trial([{...road,meta:{restricted:true}}]));
const car={mode:'car',provider:'OSRM',line:approach};
assert.equal(R.approachingLanes(car,turn,5),lanes);
assert.equal(R.approachingLanes({...car,line:[p(0),p(150),p(150,100)]},turn,5),null);
assert.equal(R.approachingLanes(car,{...turn,step:{...turn.step,modifier:'left'}},5),null);

async function nationwide() {
    const read=async key=>JSON.parse(fs.readFileSync(root+key,'utf8'));
    const speeds=V.repository(read,'vn/speeds.json'),lanes=V.repository(read);
    const ids=new Set(), parts=new Set();
    for(const key of await read('vn/speeds.json')) {
        const cells=await read('vn/'+key+'.json');
        for(const [cell,rows] of Object.entries(cells)) {
            const [x,y]=cell.split(',').map(Number);
            assert.equal(key,'s'+Math.floor(x/25)+'_'+Math.floor(y/25));
            for(const [id,t,d] of rows) {
                assert.ok(id>0 && t.highway && d.length>=4 && d.length%2===0);
                assert.ok(V.decode(d).every(R.valid));
                ids.add(id);parts.add(id+':'+d.join(','));
            }
        }
    }
    const samples=[[105.8548,21.0288],[108.202,16.054],[106.67,10.765],[105.78,10.03],
        [103.976,22.483],[107.59,16.46],[109.19,12.24],[106.686,20.86],[105.15,9.18],[108.037,12.68]];
    let covered=0;
    for(const center of samples) {
        const roads=await V.speeds(center,'car',speeds);
        assert.ok(V.segments(await lanes('r',center,2500),center,1100).length);
        assert.ok(roads.every(r=>R.project(center,r.line).gap<=1200));
        if(roads.some(r=>r.value && R.distance(r.line[0],r.line.at(-1))>60 &&
            R.alignedLimit(R.at(r.line,30),R.at(r.line,14),R.at(r.line,46),roads))) covered++;
        if(!roads.length) assert.equal(R.alignedLimit(center,null,null,roads),null);
    }
    assert.ok(covered>=9);
    console.log({ways:ids.size,parts:parts.size,areas:samples.length,matchedSpeedAreas:covered});
}
nationwide().catch(error=>{console.error(error);process.exitCode=1;});
