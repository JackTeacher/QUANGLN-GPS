'use strict';
const assert=require('node:assert/strict');
const base='../app/src/main/assets/map/';
const W=require(base+'walk.js'),R=require(base+'relief.js');
const samples={
    saigon:[[106.673922,10.77385],[106.683328,10.773949],1284],
    hanoi:[[105.834214,21.027894],[105.843383,21.028054],1135],
    danang:[[108.209784,16.064948],[108.219463,16.06533],1330],
    haiphong:[[106.686663,20.854285],[106.695493,20.854764],1376],
    hue:[[107.586938,16.464452],[107.596622,16.464781],1236],
    nhatrang:[[109.183492,12.245009],[109.192063,12.245091],1249],
    dalat:[[108.437958,11.942247],[108.445796,11.942832],1203],
    vungtau:[[107.082844,10.364464],[107.091647,10.364844],1242],
    cantho:[[105.772054,10.040087],[105.781376,10.039786],1753],
    buonmathuot:[[108.033538,12.682486],[108.042134,12.683718],1068],
    bienhoa:[[106.828202,10.957229],[106.83706,10.957901],1023]
};
assert.deepEqual(Object.keys(W.areas).sort(),Object.keys(samples).sort());
for(const [name,[a,b,distance]] of Object.entries(samples)){
    const graph=require(base+'walk_'+name+'.json');
    assert.equal(W.region([a,b]),name);
    assert.deepEqual(graph.bounds,W.areas[name]);
    assert.ok(W.labels[name]);
    const route=W.find(graph,[a,b]);
    assert.equal(Math.round(route.distance),distance);
    assert.ok(route.steps.every((s,i)=>i===0 || s.along>=route.steps[i-1].along));
    assert.equal(route.steps.at(-1).kind,'arrive');
}
assert.equal(W.region([samples.hanoi[0],samples.hue[0]]),undefined);
const one={nodes:[[0,0],[2000,0],[4000,0]],ways:[['','steps',1,[0,1,2]]]};
assert.ok(W.find(one,[[0,0],[.004,0]]).distance>400);
assert.throws(()=>W.find(one,[[.004,0],[0,0]]));
assert.throws(()=>W.find(one,[[0,0],[.004,0]],true));
const slow=R.frameBudget();
for(let i=0;i<25;i++) assert.equal(slow(i*16,true),false);
assert.equal(slow(2000,true),false);
for(let i=1;i<=9;i++) assert.equal(slow(2000+i*80,true),false);
assert.equal(slow(2800,true),true);
assert.equal(slow(2900,false),false);
assert.equal(slow(4000,true),false);
console.log('11 offline regions, walking distance, one-way sink, stairs and adaptive frame checks passed.');
