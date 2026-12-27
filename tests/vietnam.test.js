'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../app/src/main/assets/map');
const vn=require(path.join(root,'vietnam.js'));
const read=async file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const lookup=vn.repository(read);

async function verify() {
    const keys=await read('vn/index.json');
    const seen=new Set();
    let points=0, pieces=0, turnRows=0;
    for (const key of keys) {
        const tile=await read('vn/'+key+'.json');
        for (const [cell,rows] of Object.entries(tile)) {
            const [x,y]=cell.split(',').map(Number);
            assert.equal(key.slice(1),Math.floor(x/25)+'_'+Math.floor(y/25));
            for (const row of rows) {
                if (key[0]==='p') {
                    const [cats,a,b]=row;
                    assert.equal(cell,Math.floor(a/20000)+','+Math.floor(b/20000));
                    for (const cat of cats.split(',')) {
                        if (cat==='musicName') continue;
                        assert.ok(vn.names[cat] && vn.colors[cat],cat);
                        seen.add(cat);
                    }
                    points++;
                } else {
                    const [n,f,b,forward,backward,,name,data]=row;
                    assert.ok(n>0 && n<=16 && (f+b===n || (!f || !b) && f+b<n),name);
                    if (forward) assert.equal(vn.arrows(forward).length,f);
                    if (backward) assert.equal(vn.arrows(backward).length,b);
                    if (forward || backward) turnRows++;
                    assert.ok(data.length>=4 && data.length%2===0);
                    pieces++;
                }
            }
        }
    }
    assert.deepEqual(seen,new Set(vn.sections.flatMap(s=>s[2].split(' '))));
    assert.ok(seen.size>=35 && turnRows>0);
    for (const p of [[105.8548,21.0288],[108.202,16.054],[106.67,10.765],[105.78,10.03]]) {
        const items=await vn.places(p,5000,'coffee',lookup);
        assert.ok(items.length>0);
        assert.ok(items.every((item,i)=>item.category==='coffee' && item.gap<=5000 && (!i || items[i-1].gap<=item.gap)));
        assert.ok(vn.segments(await lookup('r',p,2000),p,1000).length>0);
    }
    const border=vn.repository(async key=>({
        'vn/index.json':['p211_20','p212_20'],
        'vn/p211_20.json':{'5299,510':[['food,delivery',105999995,10200000,'A']]},
        'vn/p212_20.json':{'5300,510':[['food',106000005,10200000,'B']]}
    }[key]));
    assert.equal((await vn.places([106,10.2],20,'food',border)).length,2);
    assert.equal((await vn.places([106,10.2],20,'delivery',border)).length,1);
    const p=[106,10];
    const road=vn.segments([[3,2,1,'left|through;right','through',0,'Test',[106000000,9999000,0,2000]]],p,100)[0];
    const turn={at:p,gap:1,along:111};
    assert.deepEqual(vn.laneInfo(road,p).directions,[{heading:'Bắc',arrows:['←','↑→']},{heading:'Nam',arrows:['↑']}]);
    assert.deepEqual(vn.hint([road],turn,road.line).arrows,['←','↑→']);
    assert.equal(vn.hint([road],turn,road.line.slice().reverse()).count,1);
    assert.equal(vn.hint([road,road],turn,road.line),null);
    assert.equal(vn.hint([road],{...turn,gap:30},road.line),null);
    assert.equal(vn.hint([{...road,f:3,b:0}],turn,road.line.slice().reverse()),null);
    assert.equal(vn.laneShapes([road]).features.length,3);
    assert.equal(vn.laneShapes([{...road,unmarked:1}]).features.length,1);
    console.log({points,pieces,turnRows,categories:seen.size});
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
