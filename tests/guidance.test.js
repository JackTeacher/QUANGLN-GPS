'use strict';
const assert=require('node:assert/strict');
const R=require('../app/src/main/assets/map/roads.js');
const V=require('../app/src/main/assets/map/vietnam.js');
const T=require('../app/src/main/assets/map/trips.js');
const p=(x,y=0)=>[106+x/109500,10+y/111195];
const a=p(0),j=p(100),b=p(100,-100);
const lanes=[{indications:['straight'],valid:false},{indications:['straight','right'],valid:true}];
const raw=(options={})=>({
    geometry:{coordinates:[a,p(60),j,b]},duration:30,distance:200,
    legs:[{steps:[
        {distance:105,maneuver:{type:'depart',location:a}},
        {distance:95,maneuver:{type:'turn',modifier:'right',location:j,...options},
            intersections:[{location:j,lanes}]},
        {distance:0,maneuver:{type:'arrive',location:b}}
    ]}]
});
const parse=routes=>T.parse({routes},'OSRM','car','smart',a,b);
const route=parse([raw()])[0];
const turn=R.guidance(p(40),route);
assert.ok(Math.abs(turn.next-60)<1);
const board=R.approachingLanes(route,turn,4);
assert.deepEqual(board,[{text:'↑',valid:false},{text:'↑→',valid:true}]);
for (const conditions of [{ambiguous:true},{off:true},{gap:9},{next:7},{next:200}])
    assert.equal(R.approachingLanes(route,{...turn,...conditions},5),null);
assert.equal(R.approachingLanes(route,turn,20),null);
assert.equal(R.approachingLanes({...route,mode:'scooter'},turn,3),null);
const malformed=raw();
malformed.legs[0].steps[1].intersections[0].lanes=[{valid:'false',indications:['left']},lanes[1]];
assert.equal(parse([malformed])[0].steps[1].lanes,null);
assert.equal(parse([raw({type:'fork',modifier:undefined})])[0].steps[1].title,'Đến chỗ phân nhánh');
const road={line:[a,j],count:2,f:2,b:0,forward:'through|right;through'};
const hint=V.hint([road],turn,route.line);
assert.ok(V.agrees(hint,board));
assert.ok(!V.agrees({...hint,total:true},board));
assert.ok(!V.agrees({...hint,arrows:['←','→']},board));
assert.ok(!V.agrees({...hint,unmarked:true},board));
assert.equal(V.hint([road,{...road,line:[p(0,6),p(100,6)]}],turn,route.line),null);
assert.equal(V.hint([road],{...turn,next:3},route.line),null);
assert.equal(V.hint([road],{...turn,ambiguous:true},route.line),null);

const wrong=raw();
wrong.geometry.coordinates[0]=p(-500);
assert.throws(()=>parse([wrong]));
assert.equal(parse([wrong,raw(),raw()]).length,1);
const alternate=raw();
alternate.geometry.coordinates[1]=p(60,2);
assert.equal(parse([raw(),alternate]).length,2);
const loop={line:[a,p(120),p(120,100),p(60,100),p(60,-100)],
    steps:[{along:0,title:'A'},{along:120,title:'First'},{along:280,title:'Second'},{along:480,title:'End'}],distance:480};
assert.ok(R.guidance(p(60),loop).uncertain);
const follow=R.tracker();
let update;
for (let d=0;d<=380;d+=10) {
    update=follow(R.at(loop.line,d),loop,5,d*100);
    assert.ok(Math.abs(update.along-d)<1,'progress '+d);
}
assert.equal(update.title,'End');
assert.equal(R.guidance(p(60),loop,null,5,380).title,'End');
const reverse=R.tracker();
reverse(p(55),route,5,100);
reverse(p(45),route,5,1100);
assert.ok(reverse(p(35),route,5,2100).off);
assert.ok(reverse(p(75),route,60,3100).uncertain);
assert.ok(reverse(p(75,70),route,5,4100).off);
console.log('Route continuity, wrong direction, intersection lanes and conflicting road data passed.');
