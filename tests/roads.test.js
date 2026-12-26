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
const lead=roads.guidance(point,route);
assert.equal(lead.after.kind,'arrive');
assert.ok(roads.distance(roads.at(route.line,length/2),[105.855,21.03])<1);
const sign=(x,y=21.03)=>({type:'sign',point:[x,y]});
const hazards={points:[sign(105.849),sign(105.851),sign(105.851,21.0303),sign(105.858)],roads:[
    {line:[[105.8506,21.03],[105.854,21.03]],value:30},
    {line:[[105.8503,21.029],[105.8503,21.032]],value:40}
]};
assert.equal(roads.limitOnRoute(route,lead,hazards,5),null);
const mid=roads.guidance([105.851,21.03],route);
assert.equal(roads.limitOnRoute(route,mid,hazards,5),30);
assert.equal(roads.limitOnRoute(route,mid,hazards,26),null);
assert.equal(roads.limitOnRoute(route,mid,{roads:[...hazards.roads,{...hazards.roads[0],value:50}]},5),null);
assert.equal(roads.limitOnRoute(route,{...lead,next:6},{roads:[{line:[point,end],value:50}]},4),null);
const found=roads.ahead({...route,mode:'car'},lead,hazards,50,5,50);
assert.deepEqual(found.map(i=>i.type),['limit','sign']);
assert.equal(found[0].value,30);
assert.ok(found[0].gap>=50 && found[0].gap<=80);
assert.equal(roads.ahead(route,lead,hazards,50,40,50).length,0);
assert.equal(roads.ahead(route,lead,hazards,10,5,null).length,0);
assert.equal(roads.ahead(route,{off:true},hazards,50,5,null).length,0);
console.log('Passed route guidance, alerts, speed limits and data failure tests.');
