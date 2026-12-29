'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=__dirname+'/../app/src/main/assets/map/';
const P=require(base+'personal.js'),J=require(base+'journey.js'),R=require(base+'roads.js');
const point=x=>[106+x/109500,10];
const spot=P.parking(point(100),8,'   Hầm B2  ',100);
assert.equal(spot.note,'Hầm B2');
assert.equal(P.parking(point(0),26,'',100),null);
assert.equal(P.parking(point(0),NaN,'',100),null);
assert.equal(P.parking([Infinity,0],null,'',100),null);
assert.equal(P.parking(point(0),null,'x'.repeat(150),100).note.length,120);
assert.equal(P.bearing(point(0),5,spot).direction,'Đông');
assert.equal(P.bearing(point(190),5,spot).direction,'Tây');
assert.equal(P.bearing(point(109),5,spot).direction,null);
assert.equal(P.bearing(point(190),45,spot),null);
const raw={saved:'[1,2]',parkingSpot:JSON.stringify(spot),tracks:'[]',other:'secret'};
const inventory=P.inventory({getItem:key=>raw[key]||null});
assert.equal(inventory.length,7);
assert.equal(inventory.find(g=>g.key==='parkingSpot').bytes,Buffer.byteLength(raw.parkingSpot));
assert.equal(inventory.find(g=>g.key==='saved').count,2);
assert.equal(inventory.find(g=>g.key==='tracks').count,0);
assert.ok(!inventory.some(g=>g.key==='other'));
for(const route of [[0,350,600,0,-400,-460,1800],[0,350,600,-400,-460,1800]]) {
    const result=J.trimmed(route.map(point));
    assert.deepEqual(result,[point(350),point(600)]);
    for(const x of [0,1800]) assert.ok(R.project(point(x),result).gap>200);
}
assert.deepEqual(J.trimmed([point(0),point(200),point(300)]),[]);
let trips=[];
for(let started=1;started<=38;started++) trips=J.updateJournal(trips,
    {started,mode:started%3===0?'foot':started%2?'car':'scooter',distance:1000});
assert.equal(trips.length,20);
assert.equal(J.serviceDistance(trips),26000);
assert.equal(J.serviceDistance(trips,38),0);
const removed=J.updateJournal(trips,null,0,trips.at(-1));
assert.equal(J.serviceDistance(removed),25000);
assert.equal(J.serviceDistance(trips),26000);
trips=J.updateJournal(trips,{started:39,mode:'car',distance:80},38);
assert.equal(J.serviceDistance(trips,38),80);
assert.equal(J.serviceDistance([],38),0);

async function verify(){
    const center=[106.67,10.765];
    const files={'vn/index.json':['r1_0','p1_0','p2_0'],'vn/p1_0.json':{'0,0':[
        ['coffee',106700000,10765000,'Đất Việt'],['coffee',106671000,10765000,'Đất Việt'],
        ['coffee',106671000,10765000,'Đất Việt']]}};
    let calls=0;
    const dir=P.directory(async key=>{calls++;if(!files[key])throw Error('missing');return files[key];});
    assert.equal((await dir.find('a',center)).items.length,0);
    assert.equal(calls,0);
    const result=await dir.find('cafe dat viet',center);
    assert.equal(result.missing,1);
    assert.equal(result.items.length,2);
    assert.ok(result.items[0].gap<result.items[1].gap);
    assert.equal((await dir.find('đất việt',center)).items.length,2);
    assert.equal(calls,3);
    assert.equal(await dir.find('viet',center,()=>{},()=>false),null);
    dir.dispose();
    const all=P.directory(async key=>JSON.parse(fs.readFileSync(base+key)));
    const hanoi=await all.find('hoan kiem',center);
    assert.equal(hanoi.missing,0);
    assert.ok(hanoi.items.some(i=>i.gap>1000000 && /Hoàn Kiếm/i.test(i.name)));
    const market=await all.find('cho ben thanh',center);
    assert.ok(market.items.length && !market.items.some(i=>i.name==='Bệnh viện Chợ Rẫy'));
    assert.ok(market.items.some(i=>i.name==='Chợ Bến Thành'));
    const hospital=await all.find('benh vien nhan dan 115',center);
    assert.equal(hospital.items[0].name,'Bệnh viện Nhân dân 115');
    const cafes=await all.find('cà phê',center);
    assert.equal(cafes.items.length,30);
    assert.ok(cafes.items.every((c,i)=>!i||c.gap>=cafes.items[i-1].gap));
    all.dispose();
    console.log('Parking, privacy, GPX segments, partial tiles and national search passed.');
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
