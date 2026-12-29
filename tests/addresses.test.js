'use strict';
const assert=require('node:assert/strict');
const base='../app/src/main/assets/map/';
const A=require(base+'addresses.js');
async function verify(){
    const find=A.lookup(async f=>require(base+f));
    const matches=await find(A.parse('Số 390 đường Nguyễn Duy Dương, TP.HCM'));
    assert.ok(matches.some(m=>m.name==='390 Nguyễn Duy Dương'));
    assert.equal((await find(A.parse('390 Nguyen Duy Duong, Ha Noi'))).length,0);
    assert.equal((await find(A.parse('402 Nguyễn Duy Dương, TP.HCM'))).length,0);
    const alley=A.lookup(async ()=>({'18/2A':[['Đường Hai Bà Trưng',106681000,10762000,'TP.HCM',1]]}));
    const result=await alley(A.parse('số 2A hẻm 18 đường Hai Bà Trưng'));
    assert.equal(result.length,1);assert.ok(result[0].building);
    assert.equal((await alley(A.parse('18 / 2a hai ba trung'))).length,1);
    assert.ok(!(await alley(A.parse('18/2 Hai Ba Trung'))).length);
    const selected={point:[106.68,10.762],name:'18/2A Hai Bà Trưng'};
    const saved=[{...selected,gate:true,gateFor:selected.point,point:[106.6804,10.762]}];
    const rows=[[106680010,10762000,'Cổng phụ'],[106680210,10762000,'Cổng chính','Lối chính',selected.name],
        [106787000,10762000,'Xa']];
    assert.deepEqual(A.gates(selected,rows,saved).map(x=>x.rank),[0,1,2]);
    console.log('Exact addresses, alley variants, city and entrance checks passed.');
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
