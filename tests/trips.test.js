'use strict';
const assert = require('node:assert/strict');
const T = require('../app/src/main/assets/map/trips.js');
const start = [106.66491,10.776035], end = [106.701,10.775];
const matches=T.nearest([
    {name:'Rex',point:end}, {name:'Ramen',point:[106.6652,10.776]},
    {name:'RAMEN',point:[106.66521,10.776]}, {name:'Ram',point:[106.673,10.777]},
    {name:'Missing',point:[null,null]}],start);
assert.deepEqual(matches.map(m=>m.name),['Ramen','Ram','Rex']);
assert.ok(matches[0].gap<matches[1].gap && matches[1].gap<matches[2].gap);
assert.equal(T.fold('Đường Lữ Gia'),'duong lu gia');
const duplicate=T.nearest([{name:'Rex',point:start},{name:'Rex',address:'Quận 1',point:[106.6653,10.776]}],start);
assert.equal(duplicate.length,1);
assert.equal(duplicate[0].address,'Quận 1');
const short=[{name:'Rạch Bùng Binh'}, {name:'Trần Văn Đang'}, {name:'Đường Lữ Gia'}, {name:'Rex Hotel',address:'Sài Gòn'}];
assert.deepEqual(T.relevant(short,'r'), [short[0],short[3]]);
assert.deepEqual(T.relevant(short,'ra'), [short[0]]);
assert.deepEqual(T.relevant(short,'rex sai gon'), [short[3]]);
assert.deepEqual(T.relevant(short,'duong lu gia'), [short[2]]);
const translated={name:'Khách sạn Rex Sài Gòn',point:end};
assert.deepEqual(T.relevant([translated,{name:'Starbucks'}],'Rex Hotel',true),[translated]);
const url=new URL(T.searchUrl('r & phố',start));
assert.equal(url.searchParams.get('q'),'r & phố');
assert.equal(url.searchParams.get('lat'),'10.776');
assert.equal(T.photon([{properties:{name:'Rex',city:'HCM',district:'HCM'},geometry:{coordinates:end}}])[0].address,'HCM');
assert.deepEqual(T.providers('scooter','smart',false),['Valhalla']);
assert.throws(()=>T.url('scooter',start,end,'smart','OSRM'));
assert.equal(JSON.parse(new URL(T.url('scooter',start,end,'smart','Valhalla')).searchParams.get('json')).costing,'motor_scooter');
for (const mode of ['car','foot','bike']) assert.match(T.url(mode,start,end,'smart','OSRM'),new RegExp('routed-'+mode+'/'));
assert.equal(T.providers('car','smart')[0],'OSRM');
const routes=()=>[
    {distance:3000,duration:900,steps:Array(20)},
    {distance:3250,duration:570,steps:Array(4)},
    {distance:4000,duration:520,steps:Array(8)}
];
assert.equal(T.rank(routes(),'smart','car')[0].distance,3250);
assert.equal(T.rank(routes(),'eco','car')[0].distance,3250);
assert.equal(T.rank(routes(),'short','car')[0].distance,3000);
assert.equal(T.rank(routes(),'traffic','car')[0].distance,4000);
assert.deepEqual(T.providers('bike','smart'),['OSRM','Valhalla']);
assert.deepEqual(T.providers('scooter','eco'),['Valhalla']);
assert.throws(()=>T.parse({routes:[]},'OSRM','foot','short'));
console.log('Nearest-first search, vehicle profiles, ranking and fallback passed.');
