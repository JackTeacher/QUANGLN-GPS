'use strict';

// Browser-only check. No APK, phone, personal profile or external service required.
const {chromium}=require(process.env.PLAYWRIGHT_DIR || 'playwright-core');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../app/src/main/assets/map');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server=http.createServer((req,res)=>{
    const file=path.resolve(root,'.'+req.url.split('?')[0]);
    if(!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404);res.end();return;
    }
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
    fs.createReadStream(file).pipe(res);
});

async function check(browser,offline) {
    const page=await browser.newPage({viewport:offline?{width:384,height:790}:{width:335,height:660}});
    page.setDefaultTimeout(20000);
    const errors=[],requests=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://**/*',route=>{
        requests.push(route.request().url());
        return route.abort();
    });
    await page.addInitScript(flag=>{
        window.calls=[];
        window.PointPicker=new Proxy({canLocate:()=>false,action:k=>window.calls.push(k)},
            {get:(obj,k)=>obj[k]||(()=>{})});
        localStorage.setItem('offline',JSON.stringify(flag));
    },offline);
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
    await page.evaluate(dark=>{
        window.startMap(10.762,106.681,10.762,106.681,16,'liberty',2);
        window.initExplore(10.762,106.681,false,null);
        window.systemTheme(dark);
    },!offline);
    const click=text=>page.getByText(text,{exact:true}).first().click();
    const fix=accuracy=>page.evaluate(a=>window.deviceFix(10.762,106.681,0,a),accuracy);
    const note=page.getByLabel('Ghi chú chỗ đỗ xe');
    const stored=key=>page.evaluate(k=>localStorage.getItem(k),key);
    await page.click('#saved');
    await click('Chỗ đỗ xe');
    await click('Lưu GPS hiện tại');
    await click('Hủy');
    assert.equal(await page.evaluate(()=>window.calls.at(-1)),'stop');
    await click('Lưu GPS hiện tại');
    await fix(50);
    assert.match(await page.innerText('#panel'),/GPS chưa đủ chính xác/);
    if(offline) {
        await click('Lưu GPS hiện tại');await fix(7);
    } else await click('Dùng ghim đang chọn');
    await note.fill('Hầm B2, ô A17');
    await click('Lưu vị trí');
    assert.equal(JSON.parse(await stored('parkingSpot')).accuracy,offline?7:null);
    await click('Sửa ghi chú');await note.fill('B2');await click('Lưu ghi chú');
    await page.evaluate(()=>window.mockChanged(true,{point:[106,10]}));
    await click('Đo khoảng cách tới xe');
    assert.equal(await page.innerText('#heading'),'Chỗ đỗ xe');
    await page.evaluate(()=>window.mockChanged(false,null));
    await click('Đo khoảng cách tới xe');
    await page.evaluate(()=>window.deviceFix(10.761,106.681,0,6));
    assert.match(await page.innerText('#panel'),/111 m/);
    await click('Đi bộ tới xe');
    assert.equal(await page.innerText('.transport button[aria-pressed=true]'),'Đi bộ');
    await page.click('#close');await page.click('#saved');
    await click('Dữ liệu cá nhân');await click('Không lưu mục gần đây');
    const parking=page.getByLabel('Chỗ đỗ xe',{exact:false}).first();
    await parking.check();await click('Xóa 1 nhóm đã chọn');await click('Hủy');
    assert.ok(await stored('parkingSpot'));
    await parking.check();await click('Xóa 1 nhóm đã chọn');await click('Xác nhận xóa');
    assert.equal(await stored('parkingSpot'),null);
    await page.click('#close');await page.click('#search');
    await click('Việt Nam · trên máy');
    const input=page.locator('.lookup input');
    await input.fill('hoan kiem');await page.waitForTimeout(410);
    await input.fill('cho ben thanh');
    await page.locator('.placeText b').filter({hasText:'Chợ Bến Thành'}).first().waitFor();
    assert.equal(await page.locator('.placeText b').first().innerText(),'Chợ Bến Thành');
    await page.locator('.suggestion button').first().click();
    assert.equal(await stored('recent'),null);
    await page.click('#search');
    assert.equal(await page.getByText('Việt Nam · trên máy',{exact:true}).getAttribute('aria-pressed'),'true');
    assert.ok(!requests.some(url=>url.includes('photon')));
    if(offline) {
        await page.locator('.lookup [aria-label="Quay lại"]').click();
        await page.evaluate(()=>window.mapPicked([107.596622,16.464781]));
        await click('Chỉ đường');await click('Đi bộ');await click('Chọn điểm đi trên bản đồ');
        await page.evaluate(()=>window.mapPicked([107.586938,16.464452]));
        await page.locator('#summary').filter({hasText:'Ngoại tuyến'}).waitFor();
        for(const mode of ['Ô tô','Xe máy']) {
            await page.getByRole('button',{name:'Đổi điểm đi'}).click();
            await click(mode);
            await click('Chọn điểm đi trên bản đồ');
            await page.evaluate(()=>window.mapPicked([107.586938,16.464452]));
            await page.locator('#summary').filter({hasText:'Ngoại tuyến'}).waitFor();
            assert.ok((await page.innerText('#summary')).includes(mode+' đến'));
        }
        await click('Dẫn đường');
        await click('Luôn dùng giọng có sẵn');
        await click('Đọc thử khi mô phỏng');
        await click('Nghe thử cảnh báo');
        assert.deepEqual(await page.evaluate(()=>window.calls.slice(-2)),['localVoice','testVoice']);
        await page.click('#close');
        await click('Các bước');await click('Lưu tuyến');await click('Xem thử dẫn đường');
        await page.evaluate(()=>{
            const route=JSON.parse(localStorage.getItem('itineraries'))[0].route;
            const step=route.steps.find(s=>s.kind==='turn' && s.along>12);
            const along=step.along-10,[x,y]=Roads.at(route.line,along);
            window.deviceFix(y,x,22,4,along);
        });
        await page.waitForFunction(()=>window.calls.some(k=>k.startsWith('demo:')));
        assert.ok(!await page.evaluate(()=>window.calls.some(k=>k.startsWith('overspeed:'))));
        assert.ok(!requests.some(url=>url.includes('openstreetmap.de') || url.includes('overpass-api.de')));
        // Local fixtures only, with the same digest checks and storage path as GitHub downloads.
        await page.route('https://raw.githubusercontent.com/JackTeacher/QUANGLN-GPS/main/app/src/main/assets/map/**',
            route=>route.fulfill({path:path.join(root,route.request().url().split('/assets/map/').pop())}));
        await page.evaluate(async()=>{
            for(const [name,[w,s,e,n]] of Object.entries(Walk.areas)) {
                for(const region of [name,'pin']) {
                    const pack=await Packs.inspect(region,[(w+e)/2,(s+n)/2]);
                    if(!pack.names.includes('walk_'+name+'.json')) throw Error(name);
                }
            }
            for(const region of ['addresses','traffic','hue']) {
                const pack=await Packs.inspect(region,[107.586938,16.464452]);
                await Packs.install(pack,()=>{});
                const key=pack.names.at(-1);
                if(!(await Packs.get(key))) throw Error('install '+region);
                await Packs.rollback();
                if(await Packs.get(key)) throw Error('rollback '+region);
            }
        });
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Browser UI passed, offline =',offline);
}
server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try {
        browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
            args:['--enable-unsafe-swiftshader']});
        for(const offline of [true,false]) await check(browser,offline);
    } catch(error) {
        console.error(error);process.exitCode=1;
    } finally {if(browser) await browser.close();server.close();}
});
