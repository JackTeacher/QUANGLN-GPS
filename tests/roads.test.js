'use strict';
const assert = require('node:assert/strict');
const roads = require('../app/src/main/assets/map/roads.js');
const point = [105.85, 21.03];
const end = [105.86, 21.03];
const length = roads.distance(point,end);
assert.ok(length > 1000 && length < 1100);
const route = roads.route({routes:[{geometry:{coordinates:[point,end]}, duration:120, distance:length,
    legs:[{steps:[
        {distance:length / 2, maneuver:{type:'depart',location:point}},
        {distance:length / 2, maneuver:{type:'turn',modifier:'right',location:[105.855,21.03]},name:'Phố A'},
        {distance:0, maneuver:{type:'arrive',location:end}}
    ]}]}]});
assert.equal(roads.guidance(point,route).title,'Rẽ phải · Phố A');
assert.equal(roads.guidance([105.85,21.035],route).off,true);
assert.equal(roads.guidance(end,route).arrived,true);
assert.throws(()=>roads.route({routes:[]}));
const way = tags => ({type:'way',tags,geometry:[{lon:105.85,lat:21.03},{lon:105.86,lat:21.03}]});
const data = roads.parseAlerts({elements:[
    way({maxspeed:'50'}),way({maxspeed:'40 mph'}),way({maxspeed:'80','maxspeed:conditional':'60 @ wet'}),
    {type:'node',tags:{highway:'speed_camera'},lon:105.851,lat:21.03},
    {type:'node',tags:{highway:'stop'},lon:105.852,lat:21.03},
    {type:'node',tags:{highway:'traffic_signals'},lon:105.853,lat:21.03}
]});
assert.equal(data.roads.length,1);
const list = roads.nearby(point,data);
assert.deepEqual(list.map(i=>i.type),['limit','camera','sign','signal']);
assert.equal(roads.speedLimit(list,5),50);
assert.equal(roads.speedLimit(list,40),null);
assert.equal(roads.speedLimit([...list,{type:'limit',gap:8,value:30}],5),null);
assert.equal(roads.speedLimit([],5),null);
assert.throws(()=>roads.parseAlerts({elements:[],remark:'timeout'}));
console.log('Passed route guidance, alerts, speed limits and data failure tests.');
