'use strict';
const assert=require('node:assert/strict');
const SpeedMonitor=require('../app/src/main/assets/map/speed.js');
const watch=new SpeedMonitor();
const read=(now,opts={})=>watch.update({speed:58,limit:50,accuracy:6,sound:'voice',now,...opts});

assert.deepEqual(read(0),{value:58,over:8,action:'overspeed:58:50'});
assert.equal(read(500).action,null);
assert.equal(read(19999).action,null);
assert.equal(read(20000).action,'overspeed:58:50');
assert.equal(read(21000,{speed:50}).action,'silence');
assert.equal(read(22000).action,null);
assert.equal(read(23000,{speed:48}).over,0);
assert.equal(read(30000).action,'overspeed:58:50');
assert.equal(read(31000,{speed:-1}).action,'silence');
watch.reset();
for (const opts of [{speed:-1},{limit:null},{limit:0},{speed:NaN},{speed:49},{accuracy:20},{preview:true}]) {
    const result=read(0,opts);
    assert.equal(result.over,0);
    assert.equal(result.action,null);
}
assert.deepEqual(read(1,{sound:'mute'}),{value:58,over:8,action:null});
assert.equal(read(2,{sound:'tone'}).action,'chime');
assert.equal(read(3,{sound:'mute'}).action,'silence');
assert.equal(read(8000,{limit:40}).action,'overspeed:58:40');
assert.equal(read(9000,{limit:60}).over,0);
console.log('Overspeed warnings, preview, low accuracy, mute, re-arm and rate limiting passed.');
