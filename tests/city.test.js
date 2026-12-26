'use strict';
const assert=require('node:assert/strict');
const City=require('../app/src/main/assets/map/city.js');
const R=require('../app/src/main/assets/map/roads.js');
const search=City.index(require('../app/src/main/assets/map/houses.json'),require('../app/src/main/assets/map/places.json'));
const start=[106.66491,10.776035];
for (const q of ['402 Nguyễn Duy Dương ở Hồ Chí Minh','402 Nguyễn Duy Dương, TP.HCM','402 nguyen duy duong','Số 402 đường Nguyễn Duy Dương, Q.10']) {
    const items=search(q,start);
    assert.equal(items[0].name,'402 Nguyễn Duy Dương');
    assert.equal(items[0].approximate,true);
    assert.match(items[0].address,/394.*404/);
    assert.ok(R.distance(items[0].point,[106.66989,10.76588])<5);
}
assert.ok(!search('390 Nguyễn Duy Dương',start)[0].approximate);
assert.equal(search('402 nguyen duy duong, Ha Noi',start).length,0);
assert.equal(search('402/999 nguyen duy duong',start).length,0);
assert.ok(search('Benh vien',start).length>10);
const fake=City.index([['Phố A B C',[['4',106670000,10700000],['8',106671000,10700000]]]],[]);
assert.equal(fake('5 A B C',start).length,0);
assert.equal(fake('10 A B C',start).length,0);
assert.equal(fake('6 A B C',start).length,1);
const dataset=City.alerts(require('../app/src/main/assets/map/signs.json'),start);
assert.ok(dataset.points.length && dataset.roads.length);
console.log('Local HCMC addresses, alley anchors, POIs and traffic signs passed.');
