'use strict';
const assert=require('node:assert/strict');
const base='../app/src/main/assets/map/';
const D=require(base+'drive.js'),R=require(base+'roads.js'),V=require(base+'vietnam.js');
const a=[106,10],b=[106.001,10],c=[106.002,10],d=[106.001,10.001],f=[106.002,10.001];
function fixture(mode='car',dir=3){
    const g=new D.Graph(8,12,mode,{});
    [a,b,c,d,f].forEach(p=>g.node(p));
    g.osm.set(2,22);
    for(const [u,v,way] of [[1,2,10],[2,3,20],[2,4,30],[4,5,40],[5,3,50]])
        g.edge(u,v,dir,4,way,0,R.distance(g.point(u),g.point(v)));
    return g;
}
const forbid=[1,22,'no',[10],[20]];
const result=(g,points,rules=[])=>D.route(g,points,'short',rules);
const refs=r=>r.wayRefs.map(x=>x[1]);
assert.deepEqual(refs(result(fixture(),[a,c],[forbid])),[10,30,40,50]);
assert.deepEqual(refs(result(fixture('scooter'),[a,c],[forbid])),[10,20]);
assert.deepEqual(refs(result(fixture(),[a,b,c],[forbid])),[10,30,40,50]);
assert.deepEqual(refs(result(fixture(),[a,c],[[1,22,'only',[10],[30]]])),[10,30,40,50]);
assert.deepEqual(refs(result(fixture(),[a,f],[[1,0,'no',[10,30],[40]]])),[10,20,50]);
assert.throws(()=>result(fixture('car',1),[c,a]));
assert.throws(()=>result(fixture(),[[102,21],b]),/snap/);
const partial=result(fixture(),[[106.00018,10],[106.00088,10]]);
assert.ok(partial.distance>75 && partial.distance<79);
const many=fixture();
const through=result(many,[0,1,2,3,4,5,6].map(i=>[106.0001+i*.00013,10]));
assert.equal(through.steps.filter(s=>s.via).length,5);
assert.ok(through.distance>80 && through.distance<90);
const parallel=fixture();
parallel.node([106.001,9.999]);parallel.node([106.001,10.001]);
parallel.edge(6,7,3,4,77,0,222);
assert.throws(()=>result(parallel,[a,parallel.point(6)]),/disconnected/);
assert.deepEqual(V.approachArrows({turns:'through|through;right',modifier:'right'}),
    [{text:'↑',valid:false},{text:'↑→',valid:true}]);
for(const turns of ['|right','through|none','through|merge_to_right','through|through'])
    assert.equal(V.approachArrows({turns,modifier:'right'}),null);
const road=result(fixture(),[a,c]),turn=R.guidance([106.0004,10],road);
const item={type:'signal',point:[106.0008,10],ways:[21]};
const near=ways=>R.ahead(road,turn,{points:[{...item,ways}],roads:[]},36,5,null);
assert.equal(near([21]).length,0);
assert.equal(near([10]).length,1);
const speed=id=>R.speedRoad({maxspeed:'50'},[a,b],id,'car');
assert.equal(R.limitOnRoute(road,turn,{roads:[speed(99)]},4),null);
assert.equal(R.limitOnRoute(road,turn,{roads:[speed(10)]},4),50);
assert.equal(R.limitOnRoute(road,{...turn,off:true},{roads:[speed(10)]},4),null);
console.log('Vehicle restrictions, one-way, via, snapping, separated crossings, arrows and route-specific alerts passed');
