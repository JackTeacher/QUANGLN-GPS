'use strict';

(() => {
const $ = id => document.getElementById(id);
window.systemTheme=dark=>document.documentElement.classList.toggle('night',dark);
window.systemTheme(window.matchMedia('(prefers-color-scheme: dark)').matches);
const paths = {
    ...Vietnam.icons,
    shield:'M12 3 4 6v6c0 5 5 8 8 9 3-1 8-4 8-9V6zM8 12l3 3 5-6',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
    sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7zM13 16h4v4h-4z',
    mountain:'M2 19 9 5l5 10 3-6 5 10zM6 11l3 1 2-2',
    orbit:'M6 8C-2 10 1 18 12 18s14-8 6-10M9 15l3 3-3 3M12 3v9m-4-6 4-3 4 3',
    straight:'M12 21V3m-7 7 7-7 7 7',
    left:'M18 21v-8q0-5-5-5H4m6-6L4 8l6 6',
    right:'M6 21v-8q0-5 5-5h9m-6-6 6 6-6 6',
    uturn:'M18 21V9a6 6 0 0 0-12 0v8m-4-4 4 4 4-4',
    voice:'M3 10v4m4-8v12M12 3v18m5-14v10m4-7v4',
    volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
    mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    fill:'M19 19 5 5M5 16V5h11',
    car:'M3 17v-6l3-6h12l3 6v6H3zM3 11h18M6 14h2m8 0h2M5 17v3m14-3v3',
    scooter:'M8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 17l-4-12h-3M4 10h6m-5 0 5 7h3l4-7M16 8h3',
    bike:'M9 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0M23 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 17l4-9 3 9H5m7 0 5-9H9M7 5h3M19 17l-3-13h3',
    foot:'M16 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-4 5-1 4 4h4M12 8l-2 6 5 3 1 5M10 14l-2 5-4 3',
    transit:'M5 19V5q0-3 7-3t7 3v14H5zM5 7h14M5 13h14M8 16h1m6 0h1M7 19v3m10-3v3',
    search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15.5 15.5 21 21',
    gear:'M9 4l1-2h4l1 2 2 1 2.5-.2 2 3.5L20 11v2l1.5 2.7-2 3.5L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.2-2-3.5L4 13v-2L2.5 8.3l2-3.5L7 5zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
    save:'M5 5q0-2 2-2h10q2 0 2 2v16l-7-5-7 5z',
    ticket:'M6 3h12q2 0 2 2v16l-4-2-4 2-4-2-4 2V5q0-2 2-2zM8 8h8M8 13h5',
    gps:'M5 14a9 9 0 1 1 14 0M8 11a4.5 4.5 0 1 1 8 0M12 9l5 13-5-3-5 3z',
    pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    route:'M12 2 22 12 12 22 2 12zM9 15v-4h7m-2-2 2 2-2 2',
    sign:'M10 4q2-3 4 0l8 14q1 3-2 3H4q-3 0-2-3zM12 9v4m0 4v.1',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    close:'M6 6l12 12M18 6 6 18',
    coffee:'M3 7h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 8h2a3 3 0 0 1 0 6h-2M7 2v2m5-2v2M2 22h17',
    fuel:'M3 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M2 21h14M3 11h11M14 14h2q1 0 1 2v2a2 2 0 1 0 4 0V8l-4-4M18 6v3h3',
    food:'M4 3v6q0 3 3 3t3-3V3M7 3v18M19 21V3q-5 3-5 11h5',
    hospital:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    parking:'M4 4h16v16H4zM10 17V7h3a3 3 0 0 1 0 6h-3',
    camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    signal:'M7 2h10v20H7zM12 6v1m0 4v1m0 4v1',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
    play:'M5 3l15 9-15 9z', next:'M9 5l7 7-7 7', back:'M15 5l-7 7 7 7'
};
function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',
        'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths[name] || paths.pin);
    svg.append(path);
    return svg;
}
document.querySelectorAll('[data-icon]').forEach(n => n.append(icon(n.dataset.icon)));
function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
}
function button(text, glyph, action, cls) {
    const b = element('button',cls);
    if (glyph) b.append(icon(glyph));
    if (text) b.append(text);
    b.onclick = action;
    return b;
}
function actionIcon(glyph, text, action) {
    const b = button('',glyph,action);
    b.setAttribute('aria-label',text);
    return b;
}
function row(glyph,name,description,click,tag) {
    const item = button('',null,click,'line');
    const symbol = element('span','symbol');
    symbol.append(icon(glyph));
    const text = element('div');
    text.append(element('b','',name));
    if (description) text.append(element('small','',description));
    item.append(symbol,text,tag ? element('em','',tag) : icon('next'));
    return item;
}
function pair(cls,...children) {
    const line = element('div',cls);
    line.append(...children);
    return line;
}
const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (_) { return []; } };
function save(key,items) {
    try { localStorage.setItem(key,JSON.stringify(items)); return true; }
    catch (_) { toast('Không thể lưu trên thiết bị.'); return false; }
}
const km = n => n < 1000 ? Math.round(n)+' m' : (n/1000).toFixed(1).replace('.',',')+' km';
const time = n => {
    const min=Math.max(1,Math.round(n/60));
    return [min>=60?Math.floor(min/60)+' giờ':'',min%60?min%60+' phút':''].filter(Boolean).join(' ');
};
const coord = p => p[1].toFixed(6)+', '+p[0].toFixed(6);
const place = p => ({point:p, name:'Ghim trên bản đồ', address:''});
const same = (a,b) => a && b && Roads.distance(a.point,b.point) < 1;
let simulated=null, simFollowing=false;
let selected, mocking, route, origin, picking, tracking = false, pendingFix;
let panelID = 0, toastID, screen = 'map', abort, fix, alerts, alertRequest = 0, notice = '', staleTimer;
let mode=Object.hasOwnProperty.call(Trips.modes,read('travelMode')) ? read('travelMode') : 'car';
let preference=['smart','short','traffic','eco'].includes(read('priority')) ? read('priority') : 'smart';
const panel = $('panel');
function toast(text, duration=3500) {
    clearTimeout(toastID);
    $('toast').textContent = text;
    $('toast').hidden = false;
    toastID = setTimeout(() => $('toast').hidden = true,duration);
}
function close() {
    if(parkingRequest) {
        parkingRequest=null;
        if(pendingFix==='parking') {pendingFix=null;PointPicker.action('stop');}
    }
    if (searchSession) { searchSession.dispose(); searchSession=null; }
    $('shade').classList.remove('searching');
    if (panel.querySelector('.testVoice')) PointPicker.action('silence');
    panelID++;
    if (abort) abort.abort();
    $('shade').hidden = true;
    panel.onscroll=null;
    panel.replaceChildren();
    $('toast').hidden = true;
    $('saved').classList.remove('on');
    $('home').classList.add('on');
}
function dialog(text) {
    if(manualEnd) manualEnd();
    close();
    $('heading').textContent = text;
    $('shade').hidden = false;
    panel.scrollTop = 0;
    return panelID;
}
function note(text) { panel.append(element('p','',text)); }
async function request(url, controller) {
    const timer = setTimeout(() => controller.abort(),19000);
    try {
        const headers=url.startsWith('https://valhalla1.openstreetmap.de/') ? {'X-Client-Id':'vn.toado.app'} : {};
        const res = await fetch(url,{signal:controller.signal,credentials:'omit',headers});
        if (!res.ok) throw new Error('network');
        return await res.json();
    } finally { clearTimeout(timer); }
}
function query(url) {
    if (abort) abort.abort();
    abort = new AbortController();
    return request(url,abort);
}
const overpass = body => 'https://overpass-api.de/api/interpreter?data=' +
    encodeURIComponent('[out:json][timeout:15];'+body);
function reset() {
    stopGPS();
    stops=[];editingGate=null;
    alertRequest++;
    loadingAlerts=false;
    alerts = route = origin = null;
    alternatives=[]; routeStatus='';
    picking = false;
    screen = 'map';
    atlas.route([],false);
    atlas.badges([]);
    atlas.user(simulated?.point || null);
}
function select(item, center=true, history=true, simulation=false) {
    if (!Roads.valid(item.point)) return;
    close();
    reset();
    selected = item;
    if (history && !prefs.privateHistory && item.name !== 'Ghim trên bản đồ')
        save('recent',[item,...read('recent').filter(i=>!same(i,item))].slice(0,8));
    save('selection',item);
    atlas.pin(item.point);
    if (center) atlas.focus(item.point,16);
    const label=simulation ? (item.approximate?'Ước tính · ':'')+item.name.slice(0,130) : '';
    PointPicker.picked(item.point[1],item.point[0],label);
    render();
}
function render() {
    $('viewport').classList.toggle('routing',screen==='route');
    const summary = $('summary');
    summary.replaceChildren();
    const title = element('div','title'), copy = element('div');
    const info = (name,sub) => {
        copy.append(element('h2','ellipsis',name),element('p','ellipsis',sub));
        title.append(copy);
        summary.append(title);
    };
    const quit = () => { reset(); atlas.focus(selected.point,15); render(); };
    const end = actionIcon('close','Kết thúc',quit);
    if (tracking && route) {
        const summaryLine=element('div','eta');
        summaryLine.id='eta';
        const progress=pair('progressTrack',element('i'));
        progress.id='tripProgress';
        progress.hidden=true;
        summary.append(progress,pair('tripBar',actionIcon('close','Dừng dẫn đường',stopAndRender),summaryLine,
            actionIcon('map','Xem các bước',steps)));
        return;
    }
    if(editingGate) {
        info('Chạm để lưu cổng',editingGate.name);title.append(end);return;
    }
    if (picking) {
        info('Chọn điểm xuất phát','Chạm bản đồ hoặc tìm theo tên');
        title.append(end);
        summary.append(pair('actions',button('Tìm điểm đi','search',()=>search(true),'primary'),
            button('Vị trí tôi','locate',()=>locate('origin'))));
    } else if (screen === 'route' && route) {
        info(time(route.duration)+'  ·  '+km(route.distance), Trips.modes[route.mode]+' đến '+selected.name);
        title.append(actionIcon('route','Đổi điểm đi',planner),end);
        if (!tracking) {
            const traffic=Trips.motor(route.mode)?' · Chưa xét ùn tắc':'';
            summary.append(button(alternatives.length+' tuyến · '+route.provider+traffic,'layers',routeList,'compare'));
        }
        summary.append(pair('actions',button(route.replayOnly?'Phát lại':tracking?'Dừng dẫn':'Dẫn đường',tracking?'close':'play',
            () => tracking ? stopAndRender() : locate('follow'),'primary'),button('Các bước','map',steps)));
    } else if (screen === 'alerts') {
        info('Cảnh báo giao thông',notice);
        copy.onclick=alertList;
        title.append(end);
        summary.append(pair('actions',button(tracking?'Dừng theo dõi':'Khi di chuyển',tracking?'close':'locate',
            () => tracking ? stopAndRender() : locate('follow'),'primary'),button('Danh sách','sign',alertList)));
    } else {
        info(selected.name,selected.address || coord(selected.point));
        copy.onclick = details;
        const marked = read('saved').some(i=>same(i,selected));
        const star = actionIcon('save',marked?'Bỏ lưu':'Lưu địa điểm',toggleSaved);
        star.classList.toggle('marked',marked);
        title.append(actionIcon('locate','Nhập tọa độ',()=>PointPicker.action('coordinates')),star);
        summary.append(pair('actions',button('Chỉ đường','route',planner,'primary'),
            button('Cảnh báo','sign',openAlerts)));
    }
}
function details() {
    dialog(selected.name);
    panel.append(row('pin','Lối vào gần ghim','Tìm cổng hoặc tự điều chỉnh',gates),row('save','Ghi chú bản đồ','Báo sai đường, làn, biển hoặc cổng',reports));
    if (selected.lanes) laneDetail(selected.lanes);
    else if (selected.address) note(selected.address);
    panel.append(row('pin','Tọa độ',coord(selected.point),()=>{close(); PointPicker.action('coordinates');}));
    panel.append(row('route','Chỉ đường đến đây','Chọn nơi xuất phát',planner));
}
function toggleSaved() {
    const list = read('saved'), rest = list.filter(i=>!same(i,selected));
    if (rest.length !== list.length) {
        if (save('saved',rest)) toast('Đã bỏ lưu địa điểm');
        render(); return;
    }
    dialog('Lưu địa điểm');
    const field = element('input');
    field.placeholder = 'Tên địa điểm';
    field.value = selected.name;
    field.maxLength = 100;
    field.style.width = '100%';
    panel.append(pair('actions',...['Nhà riêng','Cơ quan'].map(t=>button(t,'pin',()=>{field.value=t;}))));
    panel.append(field,button('Lưu trên máy','save',()=>{
        if (!field.value.trim()) { field.focus(); return; }
        const entry = {...selected,name:field.value.trim(),alias:selected.name};
        if (save('saved',[entry,...list])) { selected=entry; save('selection',entry); }
        close(); render();
    },'wide primary'));
}
function saved() {
    dialog('Địa điểm đã lưu');
    panel.append(parkingShortcut(),row('shield','Dữ liệu cá nhân','Lịch sử, chuyến đi và quyền riêng tư',privacyPanel));
    panel.append(row('route','Hành trình của tôi','Tuyến đã lưu, ngoại tuyến, nhật ký & GPX',dashboard));
    $('saved').classList.add('on'); $('home').classList.remove('on');
    const list = read('saved');
    if (!list.length) note('Chạm biểu tượng đánh dấu bên cạnh tên địa điểm để lưu trên máy.');
    list.forEach(i=>panel.append(row('save',i.name,i.address || coord(i.point),()=>select(i))));
}
function results(items,from,glyph) {
    for (const i of items) panel.append(row(glyph,i.name,i.address || coord(i.point),
        () => from ? plan(i) : select(i),i.gap === undefined ? '' : km(i.gap)));
}
let searchSession=null, citySearch, signs;
const asset=name=>Packs.read(name+'.json');
const cityReady=Promise.all([asset('houses'),asset('places'),towerData]).then(([houses,places,towers])=>{
    citySearch=City.index(houses,places.concat(towers.map(t=>[t.name,Math.round(t.point[0]*1e6),Math.round(t.point[1]*1e6),t.address])));
}).catch(()=>{ /* Photon can still supply online suggestions. */ });
const searchCache=new Map();
window.searchSimulation=()=>search(false,true);
function search(from=false,simulation=false,chooseStop=null) {
    const id=dialog(simulation ? 'Tìm vị trí mô phỏng' : from ? 'Tìm điểm xuất phát' : 'Tìm địa điểm');
    $('shade').classList.add('searching');
    const form=element('form','lookup'), input=element('input');
    input.placeholder=simulation ? 'Tìm vị trí mô phỏng' : from ? 'Tìm điểm xuất phát' : 'Tìm địa điểm, địa chỉ';
    input.type='search'; input.maxLength=150; input.autocomplete='off';
    input.setAttribute('aria-label',input.placeholder);
    function goBack() {
        if(chooseStop) {planner();return;}
        if (from) { planner(); return; }
        close();
        if (simulation) PointPicker.action('mock');
    }
    const back=actionIcon('back','Quay lại',goBack);
    const clear=actionIcon('close','Xóa nội dung',()=>{input.value=''; refresh(); input.focus();});
    clear.className='erase';
    clear.type=back.type='button';
    form.append(back,input,clear);
    const scope=button('',null,()=>{});
    scope.className='scope';
    const list=element('div','suggestions');
    const status=element('div','lookupStatus');
    status.setAttribute('role','status');
    const findNumber=Addresses.lookup(path=>Packs.read(path));
    let nationwide=read('searchScope')==='national',directory;
    const regions=element('div','searchRegions');
    const nearbyTab=button(Packs.offline?'Vùng lân cận':'Gần bạn & trực tuyến',null,()=>region(false));
    const nationTab=button('Việt Nam · trên máy',null,()=>region(true));
    function region(enabled) {
        nationwide=enabled;
        save('searchScope',enabled?'national':'nearby');
        if(!enabled) {directory?.dispose();directory=null;}
        nearbyTab.setAttribute('aria-pressed',String(!enabled));
        nationTab.setAttribute('aria-pressed',String(enabled));
        refresh();
    }
    nearbyTab.setAttribute('aria-pressed',String(!nationwide));nationTab.setAttribute('aria-pressed',String(nationwide));
    regions.append(nearbyTab,nationTab);
    panel.append(form,scope,regions,list,status);
    const nearbyPlaces=atlas.places ? atlas.places() : [];
    if (!citySearch) cityReady.then(()=>{ if (panelID===id && input.value && citySearch) refresh(); });
    let streetLookup;
    let center=simulated?.point || selected.point, gps=!!simulated, gpsFailed=false, locating=false, seq=0, timer;
    let loadedCenter,localPoints=[];
    function scopeText() {
        const anchor=center;
        if (anchor!==loadedCenter) {
            loadedCenter=anchor;
            localPoints=[];
            Vietnam.places(anchor,3000).then(items=>{
                if (id!==panelID || anchor!==center) return;
                localPoints=items;
                if (input.value) refresh();
            }).catch(()=>{});
        }
        scope.replaceChildren(icon(gps?'locate':'pin'),
            locating?'Đang định vị · Tạm dùng ghim':gpsFailed?'Chưa có GPS · Từ ghim':(gps?(simulated?'Mô phỏng':'Từ vị trí của tôi'):'Từ ghim')+' · Gần đến xa',
            element('span','',gps?'Dùng ghim':simulated?'Mô phỏng':mocking?'Giả lập':locating?'Hủy':'Dùng GPS'));
    }
    function locateHere() {
        if (simulated) {
            gps=!gps;
            center=gps ? simulated.point : selected.point;
            scopeText(); refresh(); return;
        }
        if (mocking) { status.textContent='Đang giả lập GPS. Khoảng cách tính từ ghim.'; return; }
        if (gps || locating) {
            if (pendingFix==='search') { pendingFix=null; PointPicker.action('stop'); }
            center=selected.point; gps=locating=false; scopeText(); refresh(); return;
        }
        if (pendingFix || tracking) return;
        gpsFailed=false; locating=true; scopeText(); pendingFix='search';
        PointPicker.action('locate');
    }
    scope.onclick=locateHere;
    searchSession={
        goBack,
        done(p) {
            if (panelID!==id) return;
            locating=false;
            gpsFailed=!p;
            if (p) { gps=true; center=p; }
            scopeText();
            if (p) refresh();
        },
        dispose() {
            directory?.dispose();
            clearTimeout(timer);
            if (pendingFix==='search') { pendingFix=null; PointPicker.action('stop'); }
        }
    };
    function show(items) {
        list.replaceChildren(); list.scrollTop=0;
        for (const item of items) {
            if (!nationwide && !item.address && atlas.streetLookup) {
                if (!streetLookup) streetLookup=atlas.streetLookup();
                item.address=streetLookup(item.point);
            }
            const line=element('div','suggestion'+(item.approximate?' estimate':''));
            const choose=button('',null,()=>{
                if(chooseStop){chooseStop(item);return;}
                if (from) { plan(item); return; }
                select(item,true,true,simulation);
            });
            const pinCol=element('span','placeMark');
            pinCol.append(icon('pin'),element('small','',km(item.gap)));
            const copy=element('span','placeText');
            copy.append(element('b','ellipsis',item.name), element('small','ellipsis',item.address || coord(item.point)));
            choose.append(pinCol,copy);
            const fill=actionIcon('fill','Điền '+item.name,()=>{
                input.value=item.name;
                input.focus();
                refresh();
            });
            fill.className='fill';
            line.append(choose,fill);
            list.append(line);
        }
    }
    function checkElsewhere(text) {
        list.append(row('map','Đối chiếu trên Google Maps ↗','Chỉ gửi từ khóa khi bạn nhấn vào đây',()=>PointPicker.searchMap(text)));
    }
    function refresh(immediate=false,checked=false) {
        clearTimeout(timer);
        const current=++seq;
        if (abort) abort.abort();
        const text=input.value.trim();
        clear.hidden=!input.value;
        const local=[...read('saved'),...read('recent')];
        if (!text) {
            show(Trips.nearest(local,center));
            list.prepend(row('pin','Nhập tọa độ','Chọn điểm đến theo vĩ độ và kinh độ',()=>{
                close(); PointPicker.action('coordinates');
            }));
            if (from || simulation || chooseStop) list.firstChild.remove();
            if (read('recent').length) list.append(button('Xóa lịch sử',null,()=>{save('recent',[]); refresh();},'wide'));
            status.textContent=nationwide?'Tìm tên địa điểm trên máy · Nhập ít nhất 3 ký tự.':Packs.offline?'Tìm trên thiết bị.':'Khi gõ, từ khóa và vị trí gần đúng được gửi đến Photon.';
            return;
        }
        const numbers=Addresses.parse(text);
        if(numbers && !checked) {
            show([]);
            status.textContent='Đang kiểm tra số nhà và hẻm trên máy…';
            timer=setTimeout(async()=>{
                const hits=await findNumber(numbers).catch(()=>[]);
                if(panelID!==id || current!==seq) return;
                const gates=local.filter(i=>i.gate && Trips.fold(i.name)===Trips.fold(text));
                const matches=hits.filter(i=>nationwide || Roads.distance(center,i.point)<50000);
                const personal=read('saved').filter(i=>i.gate && i.gateFor && matches.some(m=>Roads.distance(m.point,i.gateFor)<10));
                const preferred=[...gates,...personal];
                if(matches.length || preferred.length) {
                    show(Trips.nearest(preferred.length?preferred:matches,center,30));
                    status.textContent=preferred.length?'Cổng bạn đã đánh dấu':'Khớp số và tên đường · Kiểm tra lối vào · © OpenStreetMap';
                } else refresh(immediate,true);
            },immediate?0:120);
            return;
        }
        if(nationwide) {
            if(Personal.normalize(text).length<3) {
                show([]);
                status.textContent='Nhập từ 3 ký tự để tìm trong danh mục Việt Nam trên máy.';
                return;
            }
            const active=()=>id===panelID && seq===current && nationwide;
            const base=[...local,...(citySearch && City.address(text)?citySearch(text,center):[])];
            show([]);
            status.textContent='Đang tìm trên máy…';
            timer=setTimeout(async()=>{
                if(!active()) return;
                try {
                    if(!directory) directory=Personal.directory(path=>Packs.read(path));
                    const result=await directory.find(text,center,(n,total)=>{
                        if(active()) status.textContent='Đang đọc danh mục trên máy · '+Math.round(n*100/total)+'%';
                    },active,base);
                    if(!result || !active()) return;
                    const items=result.items;
                    show(items);
                    status.textContent=(items.length?'Gần đến xa · '+items.length+' kết quả':'Chưa thấy trong danh mục')+
                        (result.missing?' · Thiếu '+result.missing+' ô dữ liệu':'')+' · © OpenStreetMap';
                } catch(_) {if(active()) status.textContent='Chưa đọc được danh mục. Thử tìm lại.';}
            },immediate?0:320);
            return;
        }
        const nearby=Trips.relevant([...localPoints,...nearbyPlaces],text).filter(i=>Roads.distance(i.point,center)<3000);
        const city=citySearch ? citySearch(text,center) : [];
        const address=City.address(text);
        const exact=Trips.relevant(local,text);
        for(const it of local) if(it.alias && Trips.fold(it.alias).includes(Trips.fold(text)) && !exact.includes(it))
            exact.push({...it,address:it.alias+' · '+(it.address||coord(it.point))});
        const known=[...city,...exact,...nearby];
        if(!known.length && !address) {
            for(const item of local.concat(localPoints)) {
                if(Journey.typo(Trips.fold(text),Trips.fold(item.name))) known.push({...item,approximate:true,address:'Gần đúng · '+(item.address||'')});
            }
        }
        const gates=read('saved').filter(i=>i.gate && (Trips.fold(i.name)===Trips.fold(text) ||
            city.some(c=>Trips.fold(c.name)===Trips.fold(i.name))));
        if(gates.length) {
            show(Trips.nearest(gates,center));status.textContent='Cổng bạn đã đánh dấu trên máy';return;
        }
        if (address && city.length) {
            // Avoid burying a house number under unrelated street or alley centroids.
            const savedMatch=read('saved').filter(i=>!i.approximate &&
                city.some(c=>Trips.fold(c.name)===Trips.fold(i.name)));
            show(Trips.nearest([...savedMatch,...city],center).slice(0,25));
            if (!Packs.offline && city.some(i=>i.approximate)) checkElsewhere(city[0].name+', Hồ Chí Minh');
            status.textContent=city.some(i=>i.approximate) ? 'Vị trí ước tính · Kiểm tra số nhà khi đến gần · © OpenStreetMap' :
                'Số nhà · Dữ liệu trên máy · © OpenStreetMap';
            return;
        }
        show(Trips.nearest(known,center).slice(0,25));
        if(Packs.offline){status.textContent=known.length?'Trên máy · © OpenStreetMap':'Chưa tìm thấy trên máy';return;}
        const url=Trips.searchUrl(text,center);
        function display(remote) {
            const matches=Trips.relevant(remote,text,true);
            const candidates=known.length || matches.length || text.length<=2 ? [...known,...matches] : remote;
            const items=Trips.nearest(candidates,center).slice(0,25);
            show(items);
            if (address || !items.length) checkElsewhere(text);
            status.textContent=items.length?(address && !items.some(i=>Trips.fold(i.name+' '+i.address).split(' ').includes(address.number)) ?
                'Chưa khớp số nhà · Kết quả theo tên đường' : 'Khoảng cách đường thẳng · © OpenStreetMap / Photon'):'Chưa tìm thấy. Thử thêm tên đường hoặc quận.';
        }
        if (searchCache.has(url)) { display(searchCache.get(url)); return; }
        status.textContent='Đang tìm địa điểm…';
        timer=setTimeout(async()=>{
            if (panelID!==id || current!==seq) return;
            try {
                const data=await query(url);
                if (panelID!==id || current!==seq) return;
                const remote=Trips.photon(data.features);
                if (searchCache.size>=25) searchCache.delete(searchCache.keys().next().value);
                searchCache.set(url,remote);
                display(remote);
            } catch (_) {
                if (panelID===id && current===seq) status.textContent=known.length?'Kết quả trên máy · © OpenStreetMap':'Mất kết nối tìm kiếm. Bấm Tìm để thử lại.';
            }
        },immediate ? 0 : 380);
    }
    form.onsubmit=e=>{e.preventDefault(); input.blur(); refresh(true);};
    input.oninput=()=>refresh();
    scopeText(); refresh(); input.focus();
    if (!simulation && !mocking && PointPicker.canLocate()) locateHere();
}
function catalog() {
    dialog('Danh mục địa điểm');
    const tabs=element('div','catalogTabs');
    panel.append(tabs);
    const groups=[];
    for (const [title,color,ids] of Vietnam.sections) {
        const heading=element('h3','',title);
        const grid=element('div','catalogGrid');
        const tab=button(title,null,()=>{
            panel.scrollTop+=heading.getBoundingClientRect().top-tabs.getBoundingClientRect().bottom-12;
        });
        tabs.append(tab);
        groups.push([heading,tab]);
        for (const kind of ids.split(' ')) {
            const b=button(Vietnam.names[kind],kind,()=>category(kind));
            b.style.setProperty('--accent',Vietnam.colors[kind] || color);
            grid.append(b);
        }
        panel.append(heading,grid);
    }
    function highlight() {
        if (!tabs.isConnected) { panel.onscroll=null;return; }
        let selected=groups[0][1];
        for (const [heading,tab] of groups) {
            if (heading.getBoundingClientRect().top<=tabs.getBoundingClientRect().bottom+16) selected=tab;
        }
        if (panel.scrollTop+panel.clientHeight>=panel.scrollHeight-2) selected=groups[groups.length-1][1];
        if (selected.getAttribute('aria-pressed')==='true') return;
        for (const [,tab] of groups) tab.setAttribute('aria-pressed',String(tab===selected));
        tabs.scrollLeft=selected.offsetLeft-tabs.offsetLeft-10;
    }
    panel.onscroll=highlight;
    highlight();
}
$('catalog').onclick=catalog;
function filterPlaces(kind) {
    const chip=$('categoryFilter');
    chip.hidden=!kind;
    if (kind) chip.replaceChildren(icon(kind),element('span','ellipsis',Vietnam.names[kind]),icon('close'));
    atlas.local.filter(kind);
}
$('categoryFilter').onclick=()=>filterPlaces('');
window.poiButton=item=>{
    const b=actionIcon(item.category,item.name+' · '+item.address,()=>{
        window.mapPicked(item.point,item);
        if (!route && !tracking && !picking) atlas.focus(item.point,17);
    });
    b.className='poiMark';
    b.style.setProperty('--accent',Vietnam.colors[item.category]);
    b.addEventListener('click',event=>event.stopPropagation());
    return b;
};
async function category(kind,reference=simulated?'mock':'center',radius=5000) {
    const p=reference==='mock'?simulated?.point:reference==='pin'?selected.point:atlas.local.center();
    if (!p) return category(kind,'center',radius);
    const id=dialog(Vietnam.names[kind]);
    const bar=element('div','catalogTabs');
    for (const [key,name] of [['center','Tâm bản đồ'],['pin','Ghim'],['mock','Mô phỏng']]) {
        if (key==='mock' && !simulated) continue;
        const b=button(name,null,()=>category(kind,key,radius));
        b.setAttribute('aria-pressed',String(reference===key));
        bar.append(b);
    }
    panel.append(bar,button('Tất cả danh mục','catalog',catalog,'allCategories'));
    const status=element('p','','Đang tìm…');
    panel.append(status);
    try {
        const items=await Vietnam.places(p,radius,kind);
        if (panelID!==id) return;
        status.textContent=(items.length?'Gần đến xa':'Chưa có dữ liệu')+' trong '+km(radius)+' · © OpenStreetMap';
        if (items.length) {
            const focus=button('Xem trên bản đồ','map',()=>{
                close();filterPlaces(kind);
                atlas.focus(items[0].point,items[0].gap<800?16:14);
            },'wide primary');
            panel.insertBefore(focus,status);
            for (const item of items.slice(0,40)) {
                panel.append(row(kind,item.name,item.address || coord(item.point),()=>{
                    filterPlaces(kind);
                    if (picking) { plan(item);return; }
                    select(item);
                },km(item.gap)));
            }
        }
        if (radius<25000) panel.append(button('Mở rộng đến 25 km','search',()=>category(kind,reference,25000),'wide'));
    } catch (_) {
        if (id===panelID) status.textContent='Không đọc được danh mục trên máy.';
    }
}
$('categories').append(button('Hành trình','route',dashboard));
for (const kind of ['catalog','coffee','food','fuel','parking','hospital']) {
    const b=button(kind==='catalog'?'Danh mục':Vietnam.names[kind],kind,kind==='catalog'?catalog:()=>category(kind));
    b.firstChild.style.color=Vietnam.colors[kind] || 'var(--pine)';
    $('categories').append(b);
}
function laneDetail(info) {
    note(info.summary);
    for (const direction of info.directions) {
        const {heading,arrows}=Array.isArray(direction)?{arrows:direction}:direction;
        if (heading) panel.append(element('small','','Hướng '+heading));
        const strip=element('div','laneStrip');
        for (const text of arrows) strip.append(element('b','',text));
        panel.append(strip);
    }
    if (info.directions.length) note('Hướng rẽ từ trái sang phải theo từng chiều có dữ liệu. Dấu · là làn chưa rõ hướng.');
    note('Sơ đồ làn minh họa theo OpenStreetMap. Hãy theo vạch và biển thực tế.');
}
window.laneDetails=item=>{
    if (picking || tracking || route || selected!==item) return;
    details();
};
const preferences={smart:'Cân bằng',short:'Ngắn nhất',traffic:'Nhanh nhất',eco:'Tiết kiệm'};
let alternatives=[], routeStatus='';
const garage=garageUI({read,save,dialog,panel,element,button,row,pair,note,toast,busy:()=>tracking || !!pendingFix});
let tripVehicle=null;
function planner() {
    stopGPS(); render();
    dialog('Chỉ đường');
    const bar=element('div','transport');
    for (const [id,label] of Object.entries(Trips.modes)) {
        const b=button(label,id,()=>{mode=id; save('travelMode',mode); planner();});
        b.setAttribute('aria-pressed',String(id===mode));
        bar.append(b);
    }
    panel.append(bar);
    const motor=Trips.motor(mode);
    if(motor) {
        const vehicle=garage.current(mode);
        panel.append(row(mode,vehicle?vehicle.name:'Chọn xe',vehicle?garage.due(vehicle):'Định mức chung · Thêm hồ sơ riêng',()=>garage.list(mode,planner)));
    }
    if (mode!=='transit') {
        const keys=motor?['smart','short','traffic','eco']:['smart','short'];
        const order=element('div','priorities');
        keys.forEach(key=>{
            const b=button(preferences[key],null,()=>{preference=key;save('priority',key);planner();});
            b.setAttribute('aria-pressed',String(key===effectivePriority()));
            order.append(b);
        });
        panel.append(order);
        if(motor && !Packs.offline) setting('offlineMotor','Tính đường trên máy','Dùng dữ liệu Việt Nam trong ứng dụng, kể cả khi có mạng.',planner);
        if(mode==='foot' && !Packs.offline) setting('offlineWalk','Đi bộ ngoại tuyến','Thử nghiệm tại 11 khu vực · Chỉ dùng mạng đường đã lưu.',planner);
        for(const [i,item] of stops.entries()) panel.append(row('pin',(i+1)+'. '+item.name,'Chạm để bỏ điểm dừng',()=>{stops.splice(i,1);planner();},'Bỏ'));
        if(stops.length<5) panel.append(row('pin','Thêm điểm dừng','Tối đa 5 điểm theo thứ tự',stopPicker));
        if(motor) {
            const local=Packs.offline || prefs.offlineMotor;
            if(local || mode==='car') setting('avoidTolls','Hạn chế trạm thu phí',local?'Bỏ đoạn có thẻ thu phí trên bản đồ.':'Ưu tiên qua Valhalla');
            if(mode==='car') setting('avoidHighways','Hạn chế cao tốc',local?'Bỏ đường và nhánh cao tốc đã ghi nhận.':'Có thể vẫn đi qua cao tốc');
        }
        if (motor && !Packs.offline) panel.append(button('Xem giao thông trên Google Maps ↗',
            'signal',()=>PointPicker.trafficMap(selected.point[1],selected.point[0]),'trafficLink'));
    }
    note('Đến '+selected.name+' · '+(selected.approximate ? selected.address : coord(selected.point)));
    if (origin && route) panel.append(row('route','Tính lại từ điểm đi cũ',origin.name,()=>plan(origin)));
    panel.append(row('locate',simulated?'Từ vị trí mô phỏng':'Từ vị trí của tôi',
        simulated?coord(simulated.point):'Dùng GPS thật',()=>locate('origin')),
        row('search','Tìm điểm xuất phát','Nhập tên hoặc địa chỉ',()=>search(true)),
        row('map','Chọn điểm đi trên bản đồ','Giữ nguyên điểm đến',()=>{
            const via=stops.slice();close(); reset();stops=via;picking=true;render();
        }));
    if(mode==='transit' && stops.length) note('Tra cứu xe buýt chỉ sử dụng hai đầu tuyến.');
    if(Packs.offline && mode!=='foot' && !motor) {
        note('Chọn Ô tô, Xe máy, Đi bộ hoặc mở một tuyến đã lưu.');
        panel.append(button('Tuyến đã lưu','save',library,'wide'));
    }
    if (mode==='transit') note('Hai đầu tuyến sẽ mở trong Google Maps để tra cứu xe buýt và các tuyến công cộng có sẵn.');
    else {
        const info={smart:'Ưu tiên đường ngắn, thời gian đi và ít rẽ.', short:'Ưu tiên quãng đường ngắn nhất trong các tuyến trả về.',
            traffic:'Ưu tiên thời gian dự kiến ngắn nhất.',
            eco:'Ước tính theo quãng đường, thời gian và số lần rẽ.'};
        if(motor && (Packs.offline || prefs.offlineMotor)) note('Ngoại tuyến · '+info[effectivePriority()]+' Mạng đường Việt Nam theo OpenStreetMap. Chưa xét ùn tắc và lệnh cấm tạm thời. Kiểm tra biển thực tế.');
        else if(Packs.offline || mode==='foot' && prefs.offlineWalk) note('Tính đường đi bộ khi tất cả điểm nằm trong cùng vùng hỗ trợ.');
        else note(info[effectivePriority()]+(motor?' Chưa xét ùn tắc.':'')+' Gửi tọa độ hai đầu và các điểm dừng đến '+
            (mode==='scooter'?'Valhalla.':'OSRM hoặc Valhalla.'));
    }
}
function effectivePriority() {
    return Trips.motor(mode) || preference==='short' ? preference : 'smart';
}
function chooseRoute(start, chosen) {
    const list=alternatives, info=routeStatus;
    close(); reset();
    alternatives=list; routeStatus=info;
    origin=start; route=chosen; stops=chosen.stops?.slice()||[];screen='route';
    atlas.pin(selected.point);
    render();
    atlas.route(route.line,true);
    drawBadges([]);
    const snap=endpointNote(route);
    if (snap) toast(snap,6500);
}
function endpointNote(r) {
    const notes=[];
    if (r.startGap>(r.provider==='Ngoại tuyến'?15:30)) notes.push('Đầu tuyến cách điểm đi '+km(r.startGap));
    if (r.endGap>(r.provider==='Ngoại tuyến'?15:30)) notes.push('Cuối tuyến cách đích '+km(r.endGap));
    return notes.join(' · ');
}
function routeList() {
    dialog('So sánh tuyến');
    note(routeStatus);
    for (const [i,r] of alternatives.entries()) {
        const label=(i===0?'Đề xuất':('Tuyến '+(i+1)))+' · '+km(r.distance)+' · '+time(r.duration);
        panel.append(row('route',label,Math.max(0,r.steps.length-2)+' bước · '+(i===0?'Đứng đầu theo ưu tiên':Math.round((r.duration-alternatives[0].duration)/60)+' phút / '+Math.round(r.distance-alternatives[0].distance)+' m so với đề xuất')+(Trips.motor(r.mode)?' '+Journey.tripCost(r.distance,garage.current(r.mode)||prefs):''),()=>chooseRoute(origin,r),
            r===route?'Đang chọn':''));
    }
    panel.append(button('Đổi phương tiện hoặc ưu tiên','map',planner,'wide'));
    if (Trips.motor(route.mode)) note('Tiết kiệm nhiên liệu là ước tính tương đối giữa các tuyến, tùy xe và điều kiện chạy.');
}
const prefs={adaptiveMap:true,signalSound:true,auto:false,voiceTurns:true,record:false,background:false,...read('journeySettings')};
let stops=[],editingGate=null, recorder=null, replay=null, checkingPack=false;
let recover=Journey.deviation(), refreshRoute=null, rerouting=false, lastRequest=0;
const voicePlan=VoicePlan.plan();
function setting(key,title,desc,redraw) {
    const choice=row('gear',title,desc,()=>{
        if(!save('journeySettings',{...prefs,[key]:!prefs[key]})) return;
        prefs[key]=!prefs[key];
        if(key==='builtInVoice') PointPicker.action(prefs.builtInVoice?'localVoice':'systemVoice');
        if(key==='lowPower' || key==='adaptiveMap') atlas.power?.(prefs.lowPower,prefs.adaptiveMap);
        if(redraw) redraw();else update();
    },'Tắt');
    function update() {
        choice.setAttribute('aria-pressed',String(!!prefs[key]));
        choice.querySelector('em').textContent=prefs[key]?'Bật':'Tắt';
    }
    update();panel.append(choice);
}
function parkingEntry() {
    const s=read('parkingSpot');
    return Personal.parking(s.point,s.accuracy,s.note,s.savedAt);
}
function parkingShortcut() {
    const spot=parkingEntry();
    return row('parking',spot?'Tìm xe đã đỗ':'Chỗ đỗ xe',spot?
        (spot.note || 'Đã lưu lúc '+new Date(spot.savedAt).toLocaleString('vi-VN')):'Lưu vị trí GPS hoặc ghim trên bản đồ',()=>parkingPanel());
}
let parkingRequest=null;
function parkingGPS(task) {
    if (tracking || pendingFix || mocking || simulated) {
        toast('Dừng dẫn đường hoặc giả lập trước khi lấy GPS thật.');
        return;
    }
    const id=dialog('Định vị chỗ đỗ xe');
    note('Đang lấy vị trí thật một lần. Trong tầng hầm, bạn có thể dùng ghim và ghi số tầng.');
    panel.append(button('Hủy','close',()=>parkingPanel(),'wide'));
    parkingRequest={task,id};
    pendingFix='parking';
    PointPicker.action('locate');
}
function parkingDraft(point,accuracy,old=null) {
    const spot=parkingEntry();
    dialog(old?'Sửa ghi chú':spot?'Thay chỗ đỗ xe?':'Lưu chỗ đỗ xe');
    note((accuracy===null?'Ghim thủ công':'GPS · Sai số khoảng '+km(accuracy))+' · '+coord(point));
    const field=element('input','parkingNote');
    field.placeholder='Ví dụ: Hầm B2, ô A17, gần thang máy';
    field.setAttribute('aria-label','Ghi chú chỗ đỗ xe');
    field.maxLength=120;
    field.value=old?.note || '';
    panel.append(field);
    if (spot && !old) note('Lưu vị trí mới sẽ thay chỗ đỗ lúc '+new Date(spot.savedAt).toLocaleString('vi-VN')+'.');
    panel.append(pair('actions',button('Hủy',null,()=>parkingPanel()),button(old?'Lưu ghi chú':spot?'Thay vị trí':'Lưu vị trí','save',()=>{
        const entry=Personal.parking(point,accuracy,field.value,old?.savedAt || Date.now());
        if(entry && save('parkingSpot',entry)) parkingPanel();
    },'primary')));
}
function parkingPanel(fresh=null,message='') {
    dialog('Chỗ đỗ xe');
    const spot=parkingEntry();
    if(message) note(message);
    if(spot) {
        const result=fresh && Personal.bearing(fresh.point,fresh.accuracy,spot);
        const card=element('div','tripCard parkingCard');
        card.append(element('small','',result?'KHOẢNG CÁCH ĐƯỜNG THẲNG':'ĐÃ ĐỖ · '+new Date(spot.savedAt).toLocaleString('vi-VN')),
            element('strong','',result?km(result.metres):spot.note || 'Xe của tôi'),
            element('span','',result?(result.direction?'Xe ở hướng '+result.direction+' so với bạn':'Trong vùng sai số định vị') :
                (spot.accuracy===null?'Ghim thủ công':'GPS ± '+km(spot.accuracy))+' · '+coord(spot.point)));
        panel.append(card);
        if(result) note((spot.note?spot.note+' · ':'')+'GPS ± '+km(fresh.accuracy)+' lúc '+new Date().toLocaleTimeString('vi-VN')+
            '. Hướng tính theo Bắc địa lý. Đo lại sau khi di chuyển.');
        const target={point:spot.point,name:'Chỗ đỗ xe'};
        panel.append(button(result?'Đo lại khoảng cách':'Đo khoảng cách tới xe','locate',()=>parkingGPS('find'),'wide primary'),
            row('foot','Đi bộ tới xe','Mở chọn đường đi bộ',()=>{
                if(tracking || mocking || simulated) return toast('Dừng phiên hiện tại trước khi tìm đường.');
                select(target,true,false);mode='foot';planner();
            }),row('map','Xem trên bản đồ',coord(spot.point),()=>{
                if(tracking) return toast('Hãy dừng dẫn đường trước.');
                select(target,true,false);
            }),row('save','Sửa ghi chú',spot.note || 'Số tầng, ô đỗ, cột gần nhất',()=>parkingDraft(spot.point,spot.accuracy,spot)),
            row('close','Đã lấy xe','Xóa vị trí và ghi chú chỗ đỗ',()=>confirmRemoval(['parkingSpot'],()=>parkingPanel())));
    } else {
        note('Đánh dấu xe trước khi rời bãi. Khi quay lại, bạn có thể đo khoảng cách bằng GPS mà không cần mạng.');
    }
    panel.append(row('locate',spot?'Đổi sang vị trí GPS':'Lưu GPS hiện tại','Dùng một lần định vị thật, sai số tối đa 25 m',()=>parkingGPS('save')),
        row('pin','Dùng ghim đang chọn',selected.name+' · '+coord(selected.point),()=>parkingDraft(selected.point,null)));
    note('Chỉ lưu một chỗ trên máy. Khi xem bản đồ hoặc tìm đường, vị trí sẽ trở thành ghim đang chọn.');
}
function confirmRemoval(keys,back) {
    const groups=Personal.inventory(localStorage).filter(g=>keys.includes(g.key) && g.count);
    if(!groups.length) return back();
    dialog('Xóa dữ liệu đã chọn?');
    for(const group of groups) note(group.title+' · '+group.count);
    if(keys.includes('tracks')) note('Xóa nhật ký cũng xóa số km bảo dưỡng cộng dồn.');
    note('Không thể hoàn tác. Ghim đang chọn, tệp GPX đã xuất và gói bản đồ vẫn được giữ.');
    panel.append(pair('actions',button('Hủy',null,back),button('Xác nhận xóa','close',()=>{
        if (tracking || pendingFix) return toast('Hãy dừng định vị trước khi xóa.');
        try {
            for(const g of groups) localStorage.removeItem(g.key);
            if(keys.includes('recent')) searchCache.clear();
            render();back();toast('Đã xóa dữ liệu đã chọn.');
        } catch(_) {toast('Không thể xóa hết dữ liệu. Hãy kiểm tra lại.');}
    },'danger')));
}
function privacyPanel() {
    dialog('Dữ liệu cá nhân');
    const groups=Personal.inventory(localStorage);
    const amount=n=>n<1024?n+' B':n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(2).replace('.',',')+' MB';
    const card=element('div','tripCard');
    card.append(element('small','','DỮ LIỆU TRÊN MÁY'),element('strong','',amount(groups.reduce((s,g)=>s+g.bytes,0))),
        element('span','','Dung lượng ước tính của 7 nhóm bên dưới'));
    panel.append(card);
    setting('privateHistory','Không lưu mục gần đây','Áp dụng cho lần chọn địa điểm tiếp theo. Ghim cuối vẫn được nhớ.');
    setting('record','Ghi hành trình GPS thật','Tắt để ngừng lưu các chuyến mới.');
    const chosen=new Set();
    const remove=button('Chọn dữ liệu để xóa','close',()=>confirmRemoval([...chosen],privacyPanel),'wide danger');
    remove.disabled=true;
    for(const group of groups) {
        const box=element('input');box.type='checkbox';box.disabled=!group.count;
        const label=element('label','dataGroup');
        label.append(box,element('span','',group.title),element('small','',group.count+' · '+amount(group.bytes)));
        box.onchange=()=>{
            if(box.checked) chosen.add(group.key);else chosen.delete(group.key);
            remove.disabled=!chosen.size;
            remove.lastChild.textContent=chosen.size?'Xóa '+chosen.size+' nhóm đã chọn':'Chọn dữ liệu để xóa';
        };
        panel.append(label);
    }
    panel.append(remove);
    note('Mỗi nhóm được lưu riêng. Xóa một nhóm không xóa các bản sao ở nhóm khác, ghim hiện tại hoặc tệp đã xuất.');
    note('Tìm toàn quốc đọc danh mục trên máy. Tìm trực tuyến gửi từ khóa và vị trí gần đúng. Dẫn đường trực tuyến gửi các điểm trên hành trình.');
}
function dashboard() {
    dialog('Hành trình của tôi');
    const all=read('tracks'),total=all.reduce((n,x)=>n+x.distance,0);
    const card=element('div','tripCard');
    card.append(element('small','','QUANGLN GPS  ·  NHẬT KÝ TRÊN MÁY'),element('strong','',km(total)),
        element('span','',all.length+' chuyến · '+(prefs.record?'Đang bật ghi khi dẫn đường':'Ghi hành trình đang tắt')));
    panel.append(card);
    panel.append(row('car','Xe của tôi',garage.data().vehicles.length+' xe · Nhiên liệu, chi phí và bảo dưỡng',()=>garage.list()),
        parkingShortcut(),row('shield','Dữ liệu cá nhân','Dung lượng, quyền riêng tư và xóa theo nhóm',privacyPanel),
        row('route','Tuyến đã lưu',read('itineraries').length+' tuyến · Xem lại không cần mạng',library),
        row('map','Bản đồ ngoại tuyến',Packs.offline?'Đang dùng dữ liệu trên máy':'Gói địa điểm, làn đường, biển báo',packages),
        row('clock','Nhật ký & bảo dưỡng','Thống kê, chi phí, xuất GPX',()=>journal(7)),
        row('play','Mở tệp GPX','Xem lại vệt đường trong app',()=>PointPicker.action('openGPX')),
        row('gps','Mô phỏng điều khiển tay','Di chuyển quanh ghim trong app',joystick),
        row('pin','Ghi chú bản đồ',read('reports').length+' ghi chú riêng',reports),
        row('gear','Tùy chọn hành trình','Tính lại tuyến, giọng nói, nhiên liệu',optionsPanel));
}
function optionsPanel() {
    dialog('Tùy chọn hành trình');
    setting('auto','Tự tính lại tuyến','Chỉ khi lệch liên tục và định vị đủ rõ. Gửi tọa độ mới tới máy chủ định tuyến.');
    setting('voiceTurns','Đọc hướng rẽ','Tắt để chỉ nghe cảnh báo khi dùng Giọng Việt.');
    setting('record','Lưu hành trình GPS thật','Tối đa 20 chuyến trên máy. Chỉ áp dụng cho chuyến mới.');
    setting('background','Tiếp tục khi tắt màn hình','Bắt đầu khi đang mở app. Dừng từ thông báo Android.');
    setting('avoidTolls','Hạn chế trạm thu phí','Ưu tiên của ô tô qua Valhalla. Có thể vẫn đi qua trạm.');
    setting('avoidHighways','Hạn chế đường cao tốc','Ưu tiên của ô tô qua Valhalla.');
    setting('noSteps','Tránh cầu thang','Dùng khi tìm đường đi bộ ngoại tuyến.');
    setting('lessTurns','Ưu tiên ít rẽ','Xếp hạng lại các tuyến cân bằng.');
    setting('lowPower','Tiết kiệm pin','Giảm độ phân giải, dừng xoay và tắt hiệu ứng nổi 4D/5D.');
    setting('adaptiveMap','Tự giảm chi tiết 4D/5D','Khi kéo bản đồ bị chậm liên tục. Đổi góc nhìn để thử lại mức chi tiết đầy đủ.');
    note('Ước tính nhiên liệu theo mức bạn nhập. Áp dụng cho xe cơ giới.');
    for(const [key,label,max] of [['litres','Lít / 100 km',99],['price','Giá mỗi lít (đ)',999999],['service','Nhắc sau số km',999999]]) {
        const field=element('input');field.type='number';field.min=0;field.max=max;field.step='any';
        field.placeholder='Chưa đặt';field.value=prefs[key] || '';
        field.onchange=()=>{
            prefs[key]=Math.max(0,Math.min(max,+field.value||0));
            field.value=prefs[key]||'';save('journeySettings',prefs);
        };
        panel.append(pair('tripField',element('span','',label),field));
    }
    panel.append(button('Xong','back',dashboard,'wide primary'));
}
async function packages() {
    const id=dialog('Bản đồ ngoại tuyến');
    const here=Walk.region([selected.point]);
    note((here?'Ghim trong vùng đi bộ '+Walk.labels[here]+'.':'Ghim ngoài vùng tính tuyến đi bộ.')+
        ' Nền 2D giản lược, danh mục và lớp làn có sẵn. Ô tô và xe máy dùng mạng đường Việt Nam đóng gói sẵn. Đi bộ trong cùng một trong 11 vùng trung tâm. Lộ trình đường dài có thể cần chia nhỏ.');
    panel.append(row('map',Packs.offline?'Trở lại bản đồ trực tuyến':'Dùng nền ngoại tuyến','Tải lại bản đồ và đóng tuyến đang xem',()=>{
        if(tracking || checkingPack) return toast('Dừng hành trình hoặc chờ tải xong.');
        if(Packs.offline && !navigator.onLine) return toast('Hãy kết nối mạng trước.');
        if(save('offline',!Packs.offline)) PointPicker.action('reloadMap');
    }));
    note('Cập nhật dữ liệu riêng từ GitHub · © OpenStreetMap. Gói quanh ghim dùng ô bản đồ rộng khoảng 55 km. Tên tệp tải về cho biết vùng đã chọn.');
    for(const [key,title] of [['pin','Vùng quanh ghim'],['addresses','Số nhà và hẻm'],['traffic','Biển, camera và lối vào'],...Object.entries(Walk.labels)]) {
        panel.append(row('layers',title,key==='addresses'?'Chỉ mục số nhà toàn quốc':key==='traffic'?'Dữ liệu giao thông và cổng':'Địa điểm, làn đường'+(key==='pin' && !here?'':' và mạng đi bộ'),
            async()=>{
                if(checkingPack) return toast('Đang tải một gói khác.');
                const token=dialog(title);
                note('Đang kiểm tra dung lượng…');
                try {
                    const pack=await Packs.inspect(key,selected.point);
                    if(token!==panelID) return;
                    panel.replaceChildren();
                    note(pack.names.length+' tệp · '+(pack.size/1e6).toFixed(2)+' MB · Kiểm tra SHA-256 trước khi thay thế. Áp dụng ở lần mở sau.');
                    panel.append(button('Tải gói','layers',async()=>{
                        if(checkingPack) return;
                        checkingPack=true;
                        try {
                            await Packs.install(pack,(i,n)=>{if(token===panelID) panel.textContent='Đang tải '+i+' / '+n;});
                            if(token===panelID) packages();
                            toast('Đã lưu gói. Mở lại app để dùng toàn bộ dữ liệu mới.');
                        } catch(_) {if(token===panelID) panel.textContent='Không thể cập nhật. Gói cũ vẫn được giữ.';}
                        finally {checkingPack=false;}
                    },'wide primary'));
                } catch(_) {if(token===panelID) panel.textContent='Chưa tải được danh mục từ GitHub. Kiểm tra kết nối hoặc phiên bản.';}
            }));
    }
    const stamp=await Packs.get('stamp').catch(()=>null);
    if(stamp && id===panelID) panel.append(row('back','Khôi phục lần cập nhật gần nhất',new Date(stamp.date).toLocaleString('vi-VN'),async()=>{
        try {await Packs.rollback();packages();toast('Đã khôi phục. Mở lại app để áp dụng.');}
        catch(_) {toast('Chưa thể khôi phục.');}
    }));
}
function iconFor(m) {return Trips.modes[m]?m:'route';}
function library() {
    dialog('Tuyến đã lưu');
    const list=read('itineraries');
    if(!list.length) note('Chọn một tuyến rồi vào Các bước → Lưu tuyến. Có thể xem lại khi mất mạng.');
    list.forEach((entry,i)=>{
        const r=entry.route;
        panel.append(row(iconFor(r.mode),entry.to.name,km(r.distance)+' · '+entry.from.name+' · '+new Date(entry.date).toLocaleDateString('vi-VN'),()=>{
            if(mocking) return toast('Dừng giả lập trước khi mở tuyến đã lưu.');
            select(entry.to,true,false);
            mode=r.mode;stops=r.stops||[];alternatives=[r];routeStatus='Tuyến lưu · Kiểm tra lại điều kiện lưu thông';
            chooseRoute(entry.from,r);steps();
        }),button('Xóa tuyến',null,()=>{list.splice(i,1);save('itineraries',list);library();},'subAction'));
    });
}
function storeRoute() {
    const list=read('itineraries').filter(i=>!(same(i.to,selected)&&same(i.from,origin)&&i.route.mode===route.mode));
    list.unshift({route,to:selected,from:origin,date:Date.now()});
    if(list.length>12) return toast('Đã có 12 tuyến. Hãy xóa bớt trước khi lưu.');
    if(save('itineraries',list)) toast('Đã lưu trong Hành trình → Tuyến đã lưu.');
}
function exportTrack(points,privateMode=false) {
    try {PointPicker.exportGPX(Journey.gpx(privateMode?Journey.trimmed(points):points));}
    catch(_) {toast('Vệt đường quá ngắn hoặc không hợp lệ.');}
}
function openTrack(points,name,vehicle='bike') {
    if(mocking || tracking) return toast('Hãy dừng phiên hiện tại.');
    const r=Journey.track(points);
    r.mode=vehicle;
    select({name,point:points.at(-1)},true,false);
    mode=r.mode;alternatives=[r];routeStatus='Chỉ xem vệt đã ghi · Không dùng để dẫn đường';
    chooseRoute({name:'Điểm đầu',point:points[0]},r);steps();
}
window.openGPX=text=>{
    try {
        if(!text || /<!DOCTYPE|<!ENTITY/i.test(text)) throw Error();
        const doc=new DOMParser().parseFromString(text,'application/xml');
        if(doc.getElementsByTagName('parsererror').length) throw Error();
        const items=tag=>Array.from(doc.getElementsByTagNameNS('*',tag));
        if(items('trkseg').length>1 || items('rte').length>1) throw Error();
        const points=(items('trkpt').length?items('trkpt'):items('rtept')).map(n=>{
            if(!n.getAttribute('lon') || !n.getAttribute('lat')) throw Error();
            return [Number(n.getAttribute('lon')),Number(n.getAttribute('lat'))];
        });
        openTrack(points,'Hành trình GPX');
    } catch(_) {toast('Cần tệp GPX một chặng, từ 2 đến 30.000 điểm.');}
};
function journal(days) {
    dialog('Nhật ký hành trình');
    const all=read('tracks');
    const from=new Date();from.setHours(0,0,0,0);from.setDate(from.getDate()-days+1);
    const entries=all.filter(x=>x.started>=from.getTime());
    const sum=(key,list=entries)=>list.reduce((s,t)=>s+t[key],0);
    const seconds=sum('seconds');
    const card=element('div','tripCard');
    card.append(element('small','',entries.length+' CHUYẾN · '+days+' NGÀY'),element('strong','',km(sum('distance'))),
        element('span','',seconds?time(seconds)+' · TB '+(sum('distance')*3.6/seconds).toFixed(1)+' km/h':'Chưa có dữ liệu'));
    panel.append(card,pair('actions',...[1,7,30].map(n=>button(n===1?'Hôm nay':n+' ngày',null,()=>journal(n),n===days?'primary':''))));
    const serviceMetres=Journey.serviceDistance(all,prefs.lastService);
    const frequent=entries.filter(e=>e.points?.length).map(e=>entries.filter(other=>other.mode===e.mode &&
        Roads.distance(e.points[0],other.points[0])<180 && Roads.distance(e.points.at(-1),other.points.at(-1))<180))
        .sort((a,b)=>b.length-a.length)[0];
    if(frequent?.length>=2) {
        note('Cặp điểm đi và đến thường gặp · '+frequent.length+' lần · Trung bình '+time(sum('seconds',frequent)/frequent.length)+' di chuyển theo nhật ký.');
    }
    const motorTrips=entries.filter(t=>Trips.motor(t.mode));
    const costs=motorTrips.map(t=>t.vehicleId?t.estimate:Garage.cost(t.distance,prefs)).filter(Number.isFinite);
    if(costs.length) note('Ước tính '+Math.round(costs.reduce((a,b)=>a+b,0)).toLocaleString('vi-VN')+' đ · '+costs.length+'/'+motorTrips.length+' chuyến có định mức');
    if(prefs.service) panel.append(row('gear',serviceMetres>=prefs.service*1000?'Đã tới mốc bảo dưỡng':'Mốc bảo dưỡng',
        km(serviceMetres)+' / '+prefs.service+' km · Tất cả xe trong nhật ký',()=>{
            dialog('Đặt lại mốc bảo dưỡng?');
            note('Đã ghi '+km(serviceMetres)+' từ lần đặt lại trước, kể cả số km cộng dồn khi nhật ký vượt 20 chuyến. Đặt lại sẽ tính từ bây giờ và giữ các chuyến đã lưu.');
            panel.append(pair('actions',button('Hủy',null,()=>journal(days)),button('Đặt lại','gear',()=>{
                const lastService=Date.now();
                if(save('journeySettings',{...prefs,lastService})) {
                    prefs.lastService=lastService;journal(days);
                }
            },'primary')));
        },'Đặt lại'));
    if(!entries.length) note('Bật Lưu hành trình GPS thật trong Tùy chọn hành trình. Các bản ghi mô phỏng không được tính.');
    for(const e of entries) panel.append(row(iconFor(e.mode),new Date(e.started).toLocaleString('vi-VN'),
        (garage.data().vehicles.find(v=>v.id===e.vehicleId)?.name || '')+' '+km(e.distance)+' · '+time(e.seconds)+' · Cao nhất '+Math.round(e.max)+' km/h',()=>{
            dialog('Chuyến đi · '+km(e.distance));
            note('GPX chứa tọa độ cá nhân. Bản rút gọn giữ đoạn liên tục dài nhất ngoài bán kính 200 m từ hai đầu. Vẫn có thể nhận ra lộ trình.');
            panel.append(row('play','Phát lại','Mô phỏng trên máy',()=>openTrack(e.points,'Vệt đã ghi',e.mode)),
                row('route','Xuất GPX rút gọn','Bỏ vùng đầu và cuối',()=>exportTrack(e.points,true)),
                row('route','Xuất GPX đầy đủ','Gồm cả hai đầu',()=>exportTrack(e.points)),
                row('close','Xóa chuyến','Bỏ chuyến và số km tương ứng',()=>{
                    if(save('tracks',Journey.updateJournal(all,null,prefs.lastService,e))) journal(days);
                }));
        }));
    panel.append(button('Tùy chọn hành trình','gear',optionsPanel,'wide'));
    if(all.length) panel.append(button('Xóa toàn bộ nhật ký',null,()=>{
        dialog('Xóa toàn bộ nhật ký?');
        note('Số km bảo dưỡng cộng dồn trong nhật ký cũng sẽ bị xóa.');
        panel.append(button('Xóa '+all.length+' chuyến','close',()=>{save('tracks',[]);journal(days);},'wide'));
    },'wide'));
}
function reports() {
    dialog('Ghi chú bản đồ');
    const all=read('reports');
    note('Ghi chú tại ghim trên máy. Không gửi đi và không tự thay đổi chỉ dẫn.');
    for(const name of ['Sai cổng','Sai chiều','Thiếu biển','Sai hướng làn']) panel.append(button(name,'pin',()=>{
        save('reports',[{name,point:selected.point,address:selected.name},...all].slice(0,100));reports();
    },'wide'));
    all.forEach((item,i)=>panel.append(row('pin',item.name,item.address+' · '+coord(item.point),()=>{
        dialog(item.name);panel.append(row('map','Xem trên bản đồ',coord(item.point),()=>select(item,true,false)),
            row('close','Xóa ghi chú','',()=>{all.splice(i,1);save('reports',all);reports();}));
    })));
}
function joystick() {
    if(mocking || tracking) return toast('Hãy dừng phiên hiện tại.');
    close();
    let p=selected.point.slice(),timer;
    const controls=element('div','stick');
    const text=element('small','','Mô phỏng · 5 m / bước');
    const draw=()=>{atlas.user(p);atlas.focus(p,17);};
    function end(){clearInterval(timer);controls.remove();atlas.user(null);manualEnd=null;}
    manualEnd=end;
    for(const [label,x,y] of [['↑',0,1],['←',-1,0],['→',1,0],['↓',0,-1]]) {
        const b=button(label,null,()=>{});
        const move=()=>{
            const q=[p[0]+x*5/(111195*Math.cos(p[1]*Math.PI/180)),p[1]+y*5/111195];
            if(Roads.valid(q)) {p=q;draw();}
        };
        b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);clearInterval(timer);move();timer=setInterval(move,300);};
        b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>clearInterval(timer);
        controls.append(b);
    }
    controls.append(button('Đặt ghim',null,()=>{end();select(place(p));}),button('Dừng',null,end),text);
    $('viewport').append(controls);draw();
}
let manualEnd=null;
async function routesFor(start,via,vehicle,priority,controller,status,forceLocal=false) {
    const end=selected.point, points=[start.point,...via.map(i=>i.point),end];
    const local=Walk.region(points);
    const motor=Trips.motor(vehicle);
    forceLocal=forceLocal || (motor && prefs.offlineMotor) || !navigator.onLine;
    if((forceLocal || Packs.offline) && !motor && (!local || vehicle!=='foot')) throw Error('outside walking area');
    const providers=Packs.offline || forceLocal?[]:vehicle==='car' && (prefs.avoidTolls||prefs.avoidHighways)?['Valhalla']:Trips.providers(vehicle,priority);
    for(const provider of providers) {
        if(controller.signal.aborted) break;
        status(provider+' · © OpenStreetMap');
        try {
            const wait=lastRequest+1100-Date.now();
            if(wait>0) await new Promise(resolve=>setTimeout(resolve,Math.min(1100,wait)));
            if(controller.signal.aborted) break;
            lastRequest=Date.now();
            // A provider timeout must not cancel the user's local fallback.
            const timeout=new AbortController(),stop=()=>timeout.abort();
            controller.signal.addEventListener('abort',stop,{once:true});
            let json;
            try {json=await request(Trips.url(vehicle,start.point,end,priority,provider,via,prefs),timeout);}
            finally {controller.signal.removeEventListener('abort',stop);}
            if(controller.signal.aborted) break;
            const list=Trips.parse(json,provider,vehicle,priority,start.point,end,via);
            if(prefs.lessTurns && priority==='smart') list.sort((a,b)=>a.score-b.score+.035*(a.steps.length-b.steps.length));
            return list;
        } catch(_) { /* Only retry a compatible profile. */ }
    }
    if(motor && !controller.signal.aborted) {
        status('Ngoại tuyến · Đang tính đường '+Trips.modes[vehicle].toLowerCase()+' trên máy…');
        return new Promise((resolve,reject)=>{
            const worker=new Worker('drive.js');
            const finish=({route,error})=>{
                worker.terminate();clearTimeout(timer);
                controller.signal.removeEventListener('abort',cancel);
                if(route) resolve([{...route,stops:via.slice()}]);
                else reject(Error(error || 'tile'));
            };
            const cancel=()=>finish({error:'cancelled'}),timer=setTimeout(()=>finish({error:'large'}),35000);
            controller.signal.addEventListener('abort',cancel,{once:true});
            worker.onerror=()=>finish({error:'tile'});
            worker.onmessage=e=>finish(e.data);
            const {avoidHighways,avoidTolls,lessTurns}=prefs;
            worker.postMessage({mode:vehicle,points,priority,options:{avoidHighways,avoidTolls,lessTurns}});
        });
    }
    if(vehicle==='foot' && local && !controller.signal.aborted) {
        status('Đang tìm đường đi bộ tại '+Walk.labels[local]+'…');
        const text=(await Packs.get('walk_'+local+'.json').catch(()=>null))?.text;
        if(controller.signal.aborted) throw Error('cancelled');
        return new Promise((resolve,reject)=>{
            const worker=new Worker('walk.js');
            const finish=value=>{
                worker.terminate();clearTimeout(timer);controller.signal.removeEventListener('abort',cancel);
                if(value) resolve([{...value,stops:via.slice()}]);else reject(Error('network'));
            };
            const cancel=()=>finish(null),timer=setTimeout(cancel,20000);
            controller.signal.addEventListener('abort',cancel,{once:true});
            worker.onerror=cancel;worker.onmessage=e=>finish(e.data);
            worker.postMessage({points,noSteps:prefs.noSteps,text});
        });
    }
    throw Error('no route');
}
async function plan(start,local=false) {
    if(Packs.offline && mode==='transit') return toast('Tra cứu xe buýt cần kết nối mạng.');
    if(!stops.length && Roads.distance(start.point,selected.point)<20) {close();toast('Hai điểm quá gần nhau.');return;}
    if(mode==='transit') {
        close();reset();render();
        PointPicker.transit(start.point[1],start.point[0],selected.point[1],selected.point[0]);return;
    }
    const id=dialog('Tìm đường · '+Trips.modes[mode]);
    const priority=effectivePriority(),controller=abort=new AbortController();
    try {
        const list=await routesFor(start,stops.slice(),mode,priority,controller,text=>{
            if(panelID===id) {panel.replaceChildren();note(text);}
        },local || (mode==='foot' && prefs.offlineWalk));
        if(id!==panelID) return;
        alternatives=list;
        routeStatus=preferences[priority]+' · '+list[0].provider+' / OpenStreetMap'+(Trips.motor(mode)?' · Chưa xét ùn tắc.':'');
        chooseRoute(start,list[0]);
        if(route.provider==='Ngoại tuyến') toast((Trips.motor(route.mode)?
            'Tuyến ngoại tuyến · Đối chiếu biển báo và chiều đi thực tế. ':'Tuyến đi bộ tham khảo · Kiểm tra lối vào và điều kiện thực tế. ')+endpointNote(route),7000);
    } catch(error) {
        if(id!==panelID) return;
        dialog('Chưa tìm được tuyến');
        const within=Walk.region([start.point,...stops.map(s=>s.point),selected.point]);
        const offline=Packs.offline || local || mode==='foot' && prefs.offlineWalk;
        note(Trips.motor(mode)?({
            snap:'Không có đường phù hợp sát ghim. Đặt điểm đi và đích trong 60 m, điểm dừng trong 35 m tính từ đường xe được đi.',
            large:'Tuyến quá dài hoặc quá phức tạp để xử lý trên máy. Hãy chia thành các chặng ngắn hơn.',
            tile:'Chưa đọc được dữ liệu đường xe trong ứng dụng.'
        }[error.message] || 'Chưa có tuyến ngoại tuyến kết nối cho phương tiện này. Kiểm tra chiều đi, điểm dừng và tùy chọn tránh đường.'):
            !offline?'Kiểm tra mạng và chọn lại điểm gần đường hơn.':
            mode!=='foot'?'Chọn Ô tô, Xe máy hoặc Đi bộ để tính tuyến trên máy.':
            within?'Chưa có lối đi bộ kết nối trong vùng '+Walk.labels[within]+'. Hãy kiểm tra các điểm dừng và tùy chọn cầu thang.':
                'Cần tất cả điểm trong cùng vùng trung tâm. Khu vực hỗ trợ gồm '+Object.values(Walk.labels).join(', ')+'.');
        panel.append(button('Chọn lại điểm đi','route',planner,'wide primary'),button('Tuyến đã lưu','save',library,'wide'));
    }
}
function addStop(item) {
    if(stops.length>=5 || [...stops,selected].some(p=>Roads.distance(p.point,item.point)<20)) {toast('Tối đa 5 điểm dừng, cách nhau ít nhất 20 m.');return;}
    stops.push(item);planner();
}
function stopPicker() {
    dialog('Thêm điểm dừng');
    panel.append(row('search','Tìm địa điểm','Giữ nguyên điểm đến',()=>search(false,false,addStop)));
    for(const item of Trips.nearest(read('saved').concat(read('recent')),selected.point))
        if(!same(item,selected)) panel.append(row('pin',item.name,item.address,()=>addStop(item)));
}
async function alongRoute(kind) {
    const id=dialog('Dọc tuyến · '+Vietnam.names[kind]);
    note('Tìm gần 30 km đầu tuyến · Khoảng cách tính dọc theo tuyến.');
    const line=route.line;
    const points=[];
    try {
        for(let s=0;s<=Math.min(30000,route.distance)+1200;s+=1200) {
            if(panelID!==id) return;
            points.push(...await Vietnam.places(Roads.at(line,s),800,kind));
        }
        if(panelID!==id) return;
        const near=Trips.nearest(points,line[0]).map(p=>({...p,...{hit:Roads.project(p.point,line)}}))
            .filter(p=>p.hit.gap<=300 && p.hit.along<=30000).sort((a,b)=>a.hit.along-b.hit.along).slice(0,20);
        if(!near.length) note('Chưa có địa điểm phù hợp.');
        for(const p of near) panel.append(row(kind,p.name,'Cách tuyến '+km(p.hit.gap),async()=>{
            if(stops.length>=5) return toast('Đã đủ 5 điểm dừng.');
            const via=[...stops,p].sort((a,b)=>Roads.project(a.point,line).along-Roads.project(b.point,line).along);
            const token=dialog('So sánh đường vòng');
            try {
                const controller=abort=new AbortController();
                const list=await routesFor(origin,via,route.mode,effectivePriority(),controller,t=>{if(token===panelID)panel.textContent=t;});
                if(token!==panelID) return;
                panel.replaceChildren();
                const diff=Math.round((list[0].duration-route.duration)/60);
                note(p.name+' · '+km(list[0].distance)+' · '+(diff>0?'+':'')+diff+' phút so với tuyến cũ');
                panel.append(button('Chọn tuyến qua đây','route',()=>{alternatives=list;routeStatus=list[0].provider+' · Qua '+p.name;chooseRoute(origin,list[0]);},'wide primary'));
            } catch(_) {if(token===panelID) panel.textContent='Chưa tính được đường vòng.';}
        },km(p.hit.along)));
    } catch(_) {if(panelID===id) note('Chưa đọc được dữ liệu.');}
}
let passed=0;
async function recalculate() {
    if(!tracking || !route || previewing || rerouting || !fix || fix.accuracy>16) return;
    const current=route,controller=refreshRoute=new AbortController(),sent=performance.now();
    const start={name:'Vị trí hiện tại',point:fix.point};
    const via=(current.stops||[]).slice(passed);
    rerouting=true;
    toast('Đang tính lại tuyến…');
    if(audioMode==='voice' && prefs.voiceTurns) PointPicker.action('guide:Đang tìm đường mới.');
    try {
        const list=await routesFor(start,via,current.mode,effectivePriority(),controller,()=>{},current.provider==='Ngoại tuyến');
        if(controller.signal.aborted || current!==route || !tracking || !fix?.turn?.off || fix.turn.uncertain || fix.accuracy>16) return;
        const chosen=list.find(r=>r.startGap<=35 && r.endGap<=Math.max(40,current.endGap+10) &&
            Roads.rejoin(r,start.point,fix.point,fix.accuracy,performance.now()-sent));
        if(!chosen) throw Error('bad snap');
        alternatives=list;origin=start;route=chosen;stops=via;passed=0;
        routeStatus='Tính lại · '+route.provider;
        voicePlan.reset();matchRoute=Roads.tracker();
        atlas.route(route.line,false);render();
        fix.turn=matchRoute(fix.point,route,fix.accuracy,performance.now(),null,fix.speed);
        rerouting=false;guide(fix);toast('Đã đổi tuyến · '+km(route.distance));
    } catch(_) {
        if(!controller.signal.aborted && current===route) toast('Chưa tìm được đường mới. Vẫn hiển thị tuyến cũ.',5500);
    } finally {
        if(refreshRoute===controller) {rerouting=false;refreshRoute=null;if(fix && tracking) guide(fix);}
    }
}
async function gates() {
    const id=dialog('Lối vào gần ghim');
    note('Trong 350 m · Các lối vào gần đây có thể thuộc khuôn viên khác. Kiểm tra trước khi chọn.');
    try {
        const data=await Packs.read('walk_gates.json');
        if(panelID!==id) return;
        const rows=[],[x,y]=selected.point.map(n=>Math.floor(n*20));
        for(let i=x-1;i<=x+1;i++) for(let j=y-1;j<=y+1;j++)
            rows.push(...(data[i+','+j] || []));
        const items=Addresses.gates(selected,rows,read('saved'));
        for(const item of items) panel.append(row('pin',item.name,item.address,()=>select(item),km(item.gap)));
        if(!items.length) note('Chưa có lối vào được ghi nhận.');
        panel.append(button('Tự đánh dấu cổng','pin',markGate,'wide primary'));
    } catch(_) {if(id===panelID){note('Chưa có dữ liệu.');panel.append(button('Tự đánh dấu cổng','pin',markGate,'wide primary'));}}
}
function markGate() {
    if(mocking) return toast('Dừng phiên giả lập trước khi chỉnh cổng.');
    editingGate=selected;close();render();toast('Chạm bản đồ để lưu cổng riêng cho '+selected.name);
}

function steps() {
    dialog('Hướng dẫn từng chặng');
    note(Trips.modes[route.mode]+' · '+km(route.distance)+' · '+time(route.duration)+' · '+routeStatus);
    if (endpointNote(route)) note(endpointNote(route));
    if (!tracking) panel.append(button('Xem thử dẫn đường','play',preview,'wide primary'));
    if(!tracking) {
        panel.append(pair('actions',button('Lưu tuyến','save',storeRoute),button('Xuất GPX','route',()=>exportTrack(route.line))));
        if(!route.replayOnly) {
            if(atlas.junction) panel.append(button('Xem trước giao lộ','layers',()=>{close();atlas.junction(route);},'wide'));
            note('Tìm điểm dừng dọc tuyến');
            panel.append(pair('actions',...['fuel','parking','coffee'].map(k=>button(Vietnam.names[k],k,()=>alongRoute(k)))));
        }
    } else if(replay) {
        panel.append(button(replay.paused?'Tiếp tục':'Tạm dừng','play',()=>{replay.paused=!replay.paused;close();},'wide primary'));
        panel.append(pair('actions',...[.5,1,2,5].map(n=>button(n+'×',null,()=>{replay.factor=n;close();}))));
        panel.append(button('Tới lượt rẽ kế tiếp','next',()=>{replay.d=Math.min(route.distance,replay.d+(fix.turn.next||0)+3);close();},'wide'));
        panel.append(button(replay.signals?'Bỏ dừng ở đèn':'Mô phỏng dừng 5 giây ở đèn','signal',()=>{replay.signals=!replay.signals;close();},'wide'));
        panel.append(button('Thử mất GPS 8 giây','gps',()=>{replay.loss=Date.now()+8000;close();},'wide'));
    }
    panel.append(button('Toàn tuyến','map',()=>{close(); window.pauseFollow(); atlas.route(route.line,true);},'wide'));
    route.steps.forEach((s,i)=>panel.append(row('route',(i+1)+'. '+s.title,'',()=>{
        close(); window.pauseFollow(); atlas.focus(s.point,17);
    },s.length?km(s.length):'')));
}
function openAlerts() {
    reset(); screen='alerts';
    notice='Đang tải dữ liệu quanh ghim…';
    render();
    atlas.focus(selected.point,15);
    loadAlerts(selected.point);
}
function vehicle(mode) {
    const frame=element('span','vehicle '+mode);
    frame.setAttribute('aria-label',Trips.modes[mode]);
    const art={
        car:'<rect x="10" y="3" width="20" height="34" rx="7" fill="#1686e9" stroke="#123e72" stroke-width="1.5"/><path d="M12 15Q20 11 28 15L26 19H14ZM14 27H26L28 30H12Z" fill="#103659"/><path d="M12 19V26M28 19V26M14 7H17M23 7H26" stroke="white" stroke-width="2"/><path d="M13 34H17M23 34H27" stroke="#ff7758" stroke-width="2.6"/>',
        scooter:'<rect x="17" y="2" width="6" height="36" rx="3" fill="#132f45"/><rect x="13" y="10" width="14" height="24" rx="6" fill="#078975"/><path d="M6 12Q20 9 34 12M8 13V8M32 13V8" fill="none" stroke="#102f48" stroke-width="3"/><ellipse cx="20" cy="23" rx="9" ry="7" fill="#1a65bf"/><circle cx="20" cy="16" r="7" fill="#ffbb39" stroke="#773e0b"/><path d="M15 15Q20 10 25 15M17 32h6" fill="none" stroke="white" stroke-width="2"/>'
    };
    if (art[mode]) {
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 40 40');
        svg.innerHTML=art[mode];
        frame.append(svg);
    } else frame.append(icon(mode));
    return frame;
}
window.roadBadge = item => {
    const dot=element('div','road-dot '+item.type);
    dot.setAttribute('aria-label',item.name || (item.type==='start'?'Điểm đi':'Vị trí của tôi'));
    if (item.type==='limit') dot.textContent=item.value;
    else if (item.type==='start') dot.textContent=item.label||'A';
    else if (item.type==='here') {
        if (route && tracking) dot.append(vehicle(route.mode));
    }
    else dot.append(icon(item.type));
    return dot;
};
function drawBadges(items) {
    const visible = [];
    if (origin && !tracking) {
        visible.push({point:origin.point,type:'start'});
        (route?.stops||[]).forEach((s,i)=>visible.push({point:s.point,type:'start',label:i+1,name:s.name}));
    }
    const center=fix ? fix.point : selected.point;
    for (const kind of ['camera','sign','limit','signal']) {
        let count=0;
        for (const i of items.filter(i=>i.type===kind)) {
            if (count >= 5 || visible.length >= 12) break;
            if (!visible.some(j=>Roads.distance(i.point,j.point)<145)
                && Roads.distance(i.point,center)>80 && Roads.distance(i.point,selected.point)>70) {
                visible.push(i);
                count++;
            }
        }
    }
    atlas.badges(visible);
}
let survey,trafficLinks;
async function localAlerts(p,mode) {
    const [traffic,roads,lanes,linked]=await Promise.allSettled([
        survey || Packs.read('traffic.json'),
        Vietnam.speeds(p,mode),
        Vietnam.lookup('r',p,2500).then(rows=>Vietnam.segments(rows,p,1100)),
        trafficLinks || fetch('drive/details.json').then(r=>r.json())
    ]);
    trafficLinks=linked.value;
    if (traffic.status==='rejected' && roads.status==='rejected') throw Error('local data');
    survey=traffic.value;
    const points=Traffic.around(survey || {},p,20,Traffic.defaults,1200)
        .filter(i=>['camera','signal','sign','safety'].includes(Traffic.kinds[i.kind][0]) || i.kind==='limit')
        .map(i=>({kind:i.kind,ways:trafficLinks?.nodes?.[i.point.map(v=>Math.round(v*1e6)).join(',')],school:i.kind==='school',safety:Traffic.kinds[i.kind][0]==='safety',type:['camera','signal'].includes(Traffic.kinds[i.kind][0])?Traffic.kinds[i.kind][0]:'sign',
            point:i.point,direction:i.direction,name:Traffic.describe(i.kind,i.value)[0],id:i.kind+i.point.join(',')}));
    const local={points,roads:roads.value || [],lanes:lanes.value || []};
    if (City.inside(p)) {
        try {
            signs=signs || await asset('signs');
            const city=City.alerts(signs,p);
            // The old city speed layer does not contain vehicle or direction tags.
            return Roads.combine(local,{points:city.points,roads:[]},[]);
        } catch (_) { /* The nationwide survey remains available. */ }
    }
    return local;
}
let alertCenter, lastFetch = 0, loadedAt = 0, loadingAlerts=false, alertFailure=false;
async function loadAlerts(p) {
    const id=++alertRequest, mode=route?.mode;
    lastFetch=Date.now(); loadingAlerts=true; alertFailure=false;
    let local;
    function show(data,source) {
        alerts={...data,mode};
        alertCenter=p; loadedAt=Date.now();
        notice=source+' · © OpenStreetMap';
        if (!tracking || !route) drawBadges(Roads.nearby(p,alerts));
        if (tracking && fix) guide(fix);
        if (screen==='alerts') render();
    }
    try {
        local=await localAlerts(p,mode).catch(()=>null);
        if (id!==alertRequest) return;
        if (local) show(local,'Dữ liệu trên máy');
        if (previewing || Packs.offline || route?.provider==='Ngoại tuyến' || !navigator.onLine) {
            if (!local) throw Error('offline');
            return;
        }
        const area='(around:1200,'+p[1].toFixed(5)+','+p[0].toFixed(5)+')';
        const body='(node'+area+'[highway~"^(stop|give_way|speed_camera)$"];node'+area+
            '[traffic_sign];node'+area+'[enforcement~"^(maxspeed|traffic_signals)$"];);out body 300;'+
            'way'+area+'[highway][~"^maxspeed(:.*)?$"~"."];out geom 400;node'+area+'[highway=traffic_signals];out body 220;';
        const data=await request(overpass(body),new AbortController());
        if (id!==alertRequest) return;
        const online=Roads.parseAlerts(data,mode);
        show(local?Roads.combine(local,online,data.elements):online,'Dữ liệu tham khảo · Trong 1,2 km');
    } catch (_) {
        if (id!==alertRequest || local) return;
        alertFailure=true; alerts=null;
        notice='Không tải được dữ liệu · Thử lại';
        drawBadges([]);
    } finally {
        if (id===alertRequest) {
            loadingAlerts=false;
            if (screen==='alerts') render();
            if (tracking && fix && alertFailure) guide(fix);
            if (!$('shade').hidden && $('heading').textContent==='Cảnh báo gần đây') alertList();
        }
    }
}
function alertList() {
    dialog('Cảnh báo gần đây');
    note('Dữ liệu cộng đồng OpenStreetMap trong 1,2 km, có thể thiếu hoặc cũ. Không có dữ liệu không có nghĩa là đường không có camera. Luôn theo biển báo thực tế.');
    if (!alerts) {
        note(notice);
        if (!loadingAlerts) panel.append(button('Thử lại',null,()=>{close(); loadAlerts(fix ? fix.point : selected.point);},'wide'));
        return;
    }
    const items=Roads.nearby(fix ? fix.point : selected.point,alerts);
    panel.append(button('Xem các điểm gần nhất','map',()=>{
        close(); drawBadges(items); atlas.focus(fix ? fix.point : selected.point,15);
    },'wide'));
    for (const [type,label] of [['camera','Camera'],['sign','Biển báo'],['limit','Tốc độ'],['signal','Đèn tín hiệu']]) {
        const matches=items.filter(i=>i.type===type);
        note(label+(matches.length?' · '+Math.min(15,matches.length)+' điểm gần nhất':' · Chưa có dữ liệu'));
        for (const i of matches.slice(0,15)) panel.append(row(type==='limit'?'sign':type,i.name,'',()=>{
            close(); atlas.focus(i.point,17);
            if (!tracking) atlas.badges([i]);
        },km(i.gap)));
    }
}
function locate(mode) {
    if(mode==='follow' && route?.replayOnly) return preview();
    if (mocking && !simulated) { close(); toast('Dừng giả lập GPS trước khi dùng vị trí thật.'); return; }
    if (tracking && fix && mode==='center') { following=true; $('locate').classList.remove('recenter'); atlas.follow(markerPoint || fix.point,true); return; }
    if (simulated) {
        if (mode==='center') { atlas.focus(simulated.point,16); toast('Vị trí mô phỏng trong QUANGLN GPS'); return; }
        if (mode==='origin') { plan({name:'Vị trí mô phỏng',point:simulated.point}); return; }
        close(); stopGPS();
        simFollowing=previewing=true; pendingFix='follow';
        const tick=()=>{
            if (!simulated) return;
            const [lon,lat]=simulated.point;
            const speed=performance.now()-simulated.updated<1600 ? simulated.speed : 0;
            window.deviceFix(lat,lon,speed,4);
        };
        previewTimer=setInterval(tick,1000);
        tick();
        return;
    }
    if (mode==='follow') {
        dialog(route ? 'Bắt đầu dẫn đường' : 'Cảnh báo khi di chuyển');
        const local=Packs.offline || route?.provider==='Ngoại tuyến';
        note(local?'Dùng GPS thật và dữ liệu đã lưu.':'GPS thật · Gửi tọa độ vùng lân cận đến Overpass để tìm cảnh báo.');
        const vehicle=garage.current(route?.mode);
        if(vehicle) note(vehicle.name+' · '+garage.due(vehicle)+'. Khi bật ghi hành trình, số km được cộng vào xe này.');
        if(route && (!local || Trips.motor(route.mode) || route.mode==='foot')) setting('auto','Tự tính lại tuyến',local?'Tính lại trên máy khi xác nhận lệch tuyến.':'Gửi vị trí mới khi xác nhận lệch tuyến.');
        setting('background','Tiếp tục khi tắt màn hình','Hiện thông báo để dừng phiên.');
        setting('record','Ghi hành trình riêng','Lưu tối đa 20 chuyến trên thiết bị.');
        if(route) setting('voiceTurns','Đọc hướng rẽ','Áp dụng với Giọng Việt.');
        note('Dữ liệu OpenStreetMap có thể thiếu hoặc cũ, kể cả camera và tốc độ. Luôn theo biển báo thực tế. Hãy thiết lập trước khi đi.');
        soundPanel();
        panel.append(button('Bắt đầu','play',()=>startFix(mode),'wide primary'));
    } else startFix(mode);
}
function startFix(mode) {
    close(); stopGPS(); pendingFix=mode;
    toast('Đang tìm vị trí chính xác…',25000);
    if (mode==='follow' && audioMode==='voice') PointPicker.action('prepareVoice');
    PointPicker.action(mode==='follow'?(prefs.background?'trackBackground':'track'):'locate');
}
function stopGPS() {
    if(manualEnd) manualEnd();
    if(recorder) {
        const entry=recorder.result();
        if(entry.distance>=20 && entry.points.length>1) {
            if(tripVehicle) {
                entry.vehicleId=tripVehicle.id;
                entry.estimate=Garage.cost(entry.distance,tripVehicle);
            }
            if(save('tracks',Journey.updateJournal(read('tracks'),entry,prefs.lastService)) && tripVehicle) {
                const next=Garage.trip(garage.data(),tripVehicle.id,entry.mode,entry.distance);
                if(!save('garage',next)) toast('Chuyến đã lưu. Cần cập nhật km của xe bằng tay.');
            }
        }
        recorder=null;tripVehicle=null;
    }
    refreshRoute?.abort();refreshRoute=null;rerouting=false;
    recover=Journey.deviation();voicePlan.reset();passed=0;replay=null;
    if (tracking || pendingFix) PointPicker.action('stop');
    tracking=false; pendingFix=null; fix=null; trail=[];
    alertRequest++; loadingAlerts=false;
    matchRoute=Roads.tracker();
    clearInterval(previewTimer); simFollowing=previewing=false;
    cancelAnimationFrame(motion); markerPoint=null; following=true;
    document.body.classList.remove('navigating');
    $('sound').hidden=true;
    $('previewBadge').hidden=true;
    monitor.reset();
    $('locate').classList.remove('recenter');

    clearTimeout(staleTimer);
    $('viewport').classList.remove('live');
    $('guide').hidden=true;
    atlas.user(simulated?.point || null);
}
function stopAndRender() {
    stopGPS();
    render();
    if (route) { alertRequest++; loadingAlerts=false; atlas.route(route.line,true); drawBadges([]); }
    else if (screen==='alerts') openAlerts();
}
window.locationFailed = text => {
    if (pendingFix==='parking') {
        pendingFix=null;parkingRequest=null;
        parkingPanel(null,text);
        return;
    }
    if (pendingFix==='search') {
        pendingFix=null;
        if (searchSession) searchSession.done(null);
        return;
    }
    if (tracking) stopAndRender();
    else { stopGPS(); render(); }
    toast(text,5500);
};
let matchRoute=Roads.tracker(), trail=[];
window.deviceFix = (lat,lon,speed,accuracy,previewAlong=null) => {
    if (!pendingFix && !tracking) return;
    const point=[lon,lat];
    if (!Roads.valid(point)) return;
    if (pendingFix) $('toast').hidden=true;
    const mode=pendingFix;
    pendingFix=null;
    if (mode==='parking') {
        const request=parkingRequest; parkingRequest=null;
        if (!request || request.id!==panelID) return;
        if (mocking || simulated || !Number.isFinite(accuracy) || accuracy<0 || accuracy>(request.task==='find'?35:25))
            return parkingPanel(null,'GPS chưa đủ chính xác. Thử lại ở nơi thoáng hoặc dùng ghim.');
        if (request.task==='find') parkingPanel({point,accuracy});
        else parkingDraft(point,accuracy);
        return;
    }
    if (mode==='search') { if (searchSession) searchSession.done(point); return; }
    if (mode==='origin') { plan({name:'Vị trí của tôi',point}); return; }
    if (mode==='center') {
        if (route || picking) { atlas.user(point); atlas.focus(point,16); }
        else select({name:'Vị trí của tôi',point},true,false);
        return;
    }
    tracking=true;
    if (!Number.isFinite(accuracy) || accuracy<0) accuracy=999;
    const now=performance.now();
    const turn=route && matchRoute(point,route,accuracy,now,previewAlong,speed);
    let before;
    if (!route && accuracy<=10 && speed>=3) {
        trail=trail.filter(f=>now-f.time<6500);
        before=trail.find(f=>{
            const d=Roads.distance(f.point,point);
            return d>=Math.max(14,2*accuracy) && d<=Math.min(50,10+(speed/3.6+4)*(now-f.time)/1000);
        })?.point;
        trail.push({point,time:now});
    } else trail=[];
    fix={point,speed,accuracy,turn,before};
    if(!previewing) {
        if(refreshRoute && (!turn?.off || turn.uncertain)) {refreshRoute.abort();refreshRoute=null;rerouting=false;}
        if(turn?.off && turn.uncertain && audioMode==='voice') PointPicker.action('silence');
        if(mode==='follow' && prefs.record) {
            tripVehicle=garage.current(route?.mode);
            recorder=Journey.recorder(route?.mode||'gps',Date.now());
        }
        recorder?.add(point,speed,accuracy,Date.now());
        if(turn && !turn.off && !turn.ambiguous && accuracy<=15 && turn.gap<=10)
            for(const step of route.steps) if(step.via && step.along<=turn.along+6 && Roads.distance(step.point,point)<25) passed=Math.max(passed,step.via);
        if(turn && prefs.auto && (!Packs.offline || Trips.motor(route.mode) || route.mode==='foot') && !rerouting && recover(turn,point,accuracy,Date.now())) recalculate();
    }
    document.body.classList.toggle('navigating',!!route);
    if (mode==='follow') {
        atlas.user(null);
        $('sound').hidden=previewing;
        $('previewBadge').hidden=!previewing;
        soundIcon();
        if (route) drawBadges([]);
        render();
    }
    $('viewport').classList.add('live');
    const target=turn && turn.at && !turn.ambiguous && accuracy<=15 && turn.gap<=7 ? turn.at : point;
    if(!document.hidden) glide(target,turn);
    clearTimeout(staleTimer);
    staleTimer=setTimeout(()=>{ if (tracking) {fix.speed=-1; fix.accuracy=999; guide(fix);} },6000);
    if (!loadingAlerts && (!alerts || alerts.mode!==route?.mode || Roads.distance(alertCenter,point)>650 || Date.now()-loadedAt>180000)
        && (mode==='follow' || previewing || Date.now()-lastFetch>(alertFailure?25000:4000))) loadAlerts(point);
    guide(fix);
};
let vehicleAngle=0;
let motion, markerPoint, following=true, previewing=false, previewTimer;

const monitor=new SpeedMonitor();
const sounds={voice:['voice','Giọng Việt'],tone:['volume','Tiếng bíp'],mute:['mute','Im lặng']};
function preferredSound() {
    const mode=read('speedSound');
    if (Object.keys(sounds).includes(mode)) return mode;
    return 'voice';
}
let audioMode=preferredSound(), audible=audioMode==='mute'?'voice':audioMode;
function setSound(mode) {
    audioMode=mode;
    if (mode!=='mute') audible=mode;
    save('speedSound',mode);
    PointPicker.action('silence');
    monitor.reset();voicePlan.reset();
    if (mode==='voice') PointPicker.action('prepareVoice');
    soundIcon();
}
function soundPanel() {
    const options=element('div','audioOptions');
    const hint=element('p','audioHint');
    const test=button('Nghe thử cảnh báo','voice',()=>PointPicker.action('testVoice'),'testVoice');
    const install=button('Cài giọng Việt',null,()=>PointPicker.action('installVoice'),'installVoice');
    const utilities=pair('audioTools',test,install);
    function refresh() {
        for (const b of options.children) b.setAttribute('aria-pressed',String(b.dataset.mode===audioMode));
        utilities.hidden=audioMode!=='voice';
        hint.textContent=audioMode==='voice'?'Đọc tốc độ và giới hạn khi vượt tốc độ. Dùng giọng có sẵn trong ứng dụng nếu máy thiếu giọng Việt. Giọng có sẵn đọc thao tác chính, không đọc tên đường.':
            audioMode==='tone'?'Phát tiếng bíp khi vượt tốc độ, gần biển hoặc camera.':'Chỉ hiện cảnh báo trên màn hình.';
    }
    for (const [mode,[glyph,text]] of Object.entries(sounds)) {
        const b=button(text,glyph,()=>{ setSound(mode); refresh(); });
        b.dataset.mode=mode;
        options.append(b);
    }
    refresh();
    panel.append(options,hint,utilities);
    setting('builtInVoice','Luôn dùng giọng có sẵn','Đọc tiếng Việt ngay cả khi máy chưa cài giọng hệ thống.');
    setting('previewVoice','Đọc thử khi mô phỏng','Chỉ đọc chỉ dẫn rẽ, không phát cảnh báo tốc độ giả.');
    setting('shortVoice','Chỉ dẫn ngắn','Đọc thao tác và khoảng cách, bỏ tên đường.');
    setting('earlyVoice','Nhắc rẽ sớm','Tăng khoảng cách nhắc lần đầu theo tốc độ.');
    setting('keyAlerts','Giảm lời nhắc phụ','Ưu tiên tốc độ, camera và các điểm cần chú ý ở gần.');
    setting('signalSound','Âm báo đèn tín hiệu','Khi đang dẫn đường, chỉ báo vị trí đèn, không báo màu đèn.');
}
window.speedSettings=()=>{
    dialog('Cảnh báo tốc độ');
    const demo=pair('sampleSpeed',element('b','sampleNumber','58'),element('b','roundLimit','50'),
        pair('sampleText',element('b','','Vượt 8 km/h'),element('small','','Ví dụ cảnh báo')));
    panel.append(demo);
    setting('voiceTurns','Đọc hướng rẽ','Tắt để chỉ nghe cảnh báo.');
    soundPanel();
    note('Áp dụng khi dẫn đường bằng ô tô, xe máy hoặc theo dõi cảnh báo bằng GPS thật. App nhắc lại sau 20 giây nếu vẫn vượt tốc độ.');
    note('Giới hạn theo OpenStreetMap có thể thiếu hoặc cũ. Hãy tuân theo biển báo thực tế.');
};
function soundIcon() {
    $('sound').replaceChildren(icon(sounds[audioMode][0]));
    $('sound').setAttribute('aria-label',audioMode==='mute'?'Bật báo âm':'Tắt báo âm');
}
$('sound').onclick=()=>{
    setSound(audioMode==='mute'?audible:'mute');
    toast(sounds[audioMode][1],1500);
};
window.pauseFollow=()=>{
    if (tracking) { following=false; $('locate').classList.add('recenter'); }
};
document.addEventListener('visibilitychange',()=>{
    if(document.hidden) cancelAnimationFrame(motion);
    else if(tracking && fix) {
        markerPoint=null;
        glide(fix.point,fix.turn);
    }
});
function glide(point,turn) {
    cancelAnimationFrame(motion);
    const from=markerPoint, start=performance.now();
    const jump=!from || Roads.distance(from,point)>100;
    if (!jump && fix.speed<3 && Roads.distance(from,point)<Math.min(5,fix.accuracy*.6)) return;
    if (following) atlas.follow(point,jump || prefs.lowPower,fix.speed);
    const heading=turn && turn.at && !turn.ambiguous && turn.gap<=7 && fix.accuracy<=15 ?
        Roads.heading(turn.at,Roads.at(route.line,turn.along+10)) :
        from && Roads.distance(from,point)>4 ? Roads.heading(from,point) : null;
    if (heading!=null) {
        vehicleAngle+=((heading-atlas.bearing()-vehicleAngle)%360+540)%360-180;
        $('viewport').style.setProperty('--angle',vehicleAngle+'deg');
    }
    function frame(now) {
        const f=jump || prefs.lowPower ? 1 : Math.min(1,Math.max(0,(now-start)/800));
        markerPoint=f===1 ? point : from.map((x,i)=>x+(point[i]-x)*f);
        atlas.user(markerPoint);
        if (f<1) motion=requestAnimationFrame(frame);
    }
    frame(start);
}
function preview() {
    close(); stopGPS();
    previewing=true; pendingFix='follow';
    replay={d:0,factor:1,paused:false,loss:0,signals:false,waitingUntil:0,visited:new Set()};
    const pace=Math.min(18,Math.max(1,route.distance/route.duration));
    let last=performance.now();
    function tick() {
        if(!replay) return;
        const now=performance.now(),dt=Math.min(1.5,(now-last)/1000);last=now;
        if(Date.now()<replay.loss) return;
        if(replay.signals && alerts && fix?.turn?.at && !replay.paused) {
            const signal=Roads.ahead(route,fix.turn,alerts,pace*3.6,4,null).find(i=>i.type==='signal' && i.gap<Math.max(12,pace*replay.factor+4));
            if(signal && !replay.visited.has(signal.id)) {
                replay.visited.add(signal.id);replay.waitingUntil=now+5000;toast('Dừng mô phỏng 5 giây · Chưa có pha đèn trực tiếp');
            }
        }
        const paused=replay.paused || replay.waitingUntil>now;
        if(!paused) replay.d=Math.min(route.distance,replay.d+pace*dt*replay.factor);
        const d=replay.d,p=Roads.at(route.line,d);
        window.deviceFix(p[1],p[0],paused || d===route.distance?0:pace*3.6*replay.factor,4,d);
        if (d===route.distance) { clearInterval(previewTimer); clearTimeout(staleTimer); replay=null; }
    }
    previewTimer=setInterval(tick,1000);
    tick();
}
function arrow(step) {
    if (!step) return 'locate';
    if (step.kind==='arrive') return 'pin';
    if (step.kind==='roundabout' || step.kind==='rotary' || (step.kind==='fork' && !step.modifier)) return 'route';
    const direction=step.modifier || '';
    return direction.includes('left')?'left':direction.includes('right')?'right':direction==='uturn'?'uturn':'straight';
}
function updateEta(turn,weak) {
    const eta=$('eta');
    if (!eta) return;
    const left=turn.left;
    const duration=route.duration*left/route.distance;
    const end=new Date(Date.now()+duration*1000);
    const arrival=[end.getHours(),end.getMinutes()].map(i=>String(i).padStart(2,'0')).join(':');
    const known=!weak && !turn.off && !turn.ambiguous;
    const caption=known ? (turn.arrived?'Đến gần đích':'Tới sau '+time(duration)) : 'Chưa rõ giờ đến';
    eta.replaceChildren(element('b','',caption),
        element('small','',known ? km(left)+' · '+arrival+(selected.approximate?' · Đích ước tính':'') : selected.name));
    const meter=$('tripProgress');
    meter.hidden=!known;
    if (known) meter.firstChild.style.width=Math.max(0,Math.min(100,100*(1-left/route.distance)))+'%';
}
function guide({point,speed,accuracy,turn,before}) {
    const card=$('guide'), weak=accuracy>35;
    card.hidden=false;
    const fresh=alerts && alerts.mode===route?.mode && Roads.distance(alertCenter,point)<780;
    const data=fresh && !route ? Roads.nearby(point,alerts) : [];
    const motor=!route || Trips.motor(route.mode);
    const limit=motor && fresh ? (route ? Roads.limitOnRoute(route,turn,alerts,accuracy) : before && accuracy<=10 ? Roads.alignedLimit(point,before,null,alerts.roads) : null) : null;
    const reading=monitor.update({speed,limit,accuracy,preview:previewing,sound:audioMode,now:performance.now()});
    const fast=reading.over>0;
    const speedBox=element('div','speed'+(fast?' fast':''),reading.value==null?'—':reading.value);
    speedBox.append(element('small','','km/h'));
    const main=element('div','instruction');
    if (turn) updateEta(turn,weak);
    if(weak && !previewing && audioMode==='voice') PointPicker.action('silence');
    const good=turn && !turn.ambiguous && !turn.off && !turn.arrived && !weak;
    const title=weak?'Đang chờ tín hiệu GPS…':turn?.arrived && route.endGap>30?'Hết tuyến · Cách đích '+km(route.endGap):rerouting?'Đang tìm đường mới…':turn?.ambiguous || turn?.uncertain?'Đang xác định tuyến…':turn ? turn.title : 'Cảnh báo quanh bạn';
    if (good) main.append(element('b','turnDistance',km(turn.next)));
    main.append(element('h3','',title));
    const banner=pair('banner',icon(good?arrow(turn.step):turn && turn.arrived?'pin':'locate'),main);
    if (turn?.off && !turn.uncertain && accuracy<=16 && !previewing && !rerouting && (!Packs.offline || Trips.motor(route.mode) || route.mode==='foot'))
        main.append(button('Tính lại tuyến','route',recalculate,'wide'));
    const parts=[banner];
    if (good && turn.after && !turn.ambiguous) parts.push(pair('then',element('span','','Sau đó'),icon(arrow(turn.after)),
        element('b','ellipsis',turn.after.title)));
    if (good && motor && accuracy<=10 && atlas.local.lanesEnabled()) {
        const segments=fresh ? alerts.lanes || [] : [];
        const hint=Vietnam.hint(segments,turn,route.line);
        const lanes=Roads.approachingLanes(route,turn,accuracy,Vietnam.approachArrows(turn.step));
        if (Vietnam.confirms(segments,turn,route.line,lanes,hint)) {
            const board=element('div','junctionLanes');
            board.append(element('span','',(route.provider==='Ngoại tuyến'?'Hướng làn tham khảo · ':'Làn theo tuyến · ')+km(turn.next)));
            const strip=element('div','laneOptions');
            for (const lane of lanes) {
                const item=element('b',lane.valid?'suitable':'',lane.text);
                item.setAttribute('aria-label',lane.text+(lane.valid?' · Phù hợp với tuyến':''));
                strip.append(item);
            }
            board.append(strip);
            if (parts.length>1) parts.pop();
            parts.push(board);
        } else if (hint) {
            const badge=element('div','laneHint',(hint.total?'Tổng cả đường ':'Chiều đi ')+hint.count+' làn');
            if (!lanes && hint.arrows.length) {
                const strip=element('div','laneStrip');
                for (const arrow of hint.arrows) strip.append(element('b','',arrow));
                badge.append(strip);
            }
            parts.push(badge);
        }
    }
    let near=[];
    if (!weak && fresh && accuracy<=25) {
        if (route && good) near=Roads.ahead(route,turn,alerts,speed,accuracy,limit);
        else if (!route) near=data.filter(i=>i.type!=='limit' && !i.direction && i.gap<(i.type==='camera'?400:160));
    }
    const first=VoicePlan.ordered(near,speed)[0];
    const stop=element('div','hazard'+(fast?' over':first?' warning':''));
    const label=weak?'GPS yếu':fast?'Vượt '+reading.over+' km/h · Giảm tốc độ':first ?
        first.name+' · '+km(first.gap):fresh ? (motor && !limit?'Chưa rõ giới hạn tốc độ':'Biển báo · © OpenStreetMap') :
        loadingAlerts?'Đang tải cảnh báo…':alertFailure?'Chưa tải được cảnh báo':'Chưa có dữ liệu biển báo';
    stop.append(icon(!fast && first && first.type==='camera'?'camera':'sign'),element('span','',label));
    const gauges=pair('gauges',speedBox);
    if (limit) gauges.append(element('b','roundLimit',limit));
    parts.push(stop,gauges);
    card.replaceChildren(...parts);
    const demo=previewing && prefs.previewVoice && audioMode==='voice' && route && !route.replayOnly;
    const actions=voicePlan.update({now:performance.now(),speed,accuracy,turn,near:demo?[]:near,mode:audioMode,
        prefs,reading,preview:previewing && !demo,endGap:route?.endGap});
    for(const action of actions) PointPicker.action(demo && action.startsWith('guide:')?'demo:'+action.slice(6):action);
}
function fines() {
    dialog('Tra cứu phạt nguội');
    note('Bạn sẽ chuyển đến trang chính thức của Cục Cảnh sát giao thông để nhập biển số, loại xe và mã xác nhận.');
    note('QUANGLN GPS không thu thập biển số hoặc tự gửi thông báo vi phạm.');
    panel.append(row('ticket','Tra cứu trên trang Cục CSGT','csgt.bocongan.gov.vn',()=>{close(); PointPicker.action('fines');}));
}
window.mapNotice=toast;
window.mapPicked = (p,item=place(p)) => {
    if(editingGate) {
        const entry={name:editingGate.name,point:p,gateFor:editingGate.point,address:'Cổng đã chỉnh trên máy · '+coord(p),gate:true};
        if(save('saved',[entry,...read('saved').filter(i=>!i.gate || i.name!==entry.name || (i.gateFor && Roads.distance(i.gateFor,entry.gateFor)>10))])) select(entry);
        return;
    }
    if (picking) { atlas.pin(selected.point); plan(item); }
    else if (tracking || route) { atlas.pin(selected.point); toast('Kết thúc dẫn đường để đổi ghim.'); }
    else select(item,false,false);
};
window.nativePoint = (lat,lon) => select(place([lon,lat]),true,false);
window.mockChanged = (active,localFix) => {
    const starting=active && !mocking;
    const wasLocal=!!simulated;
    mocking=active;
    simulated=localFix ? {...localFix,updated:performance.now()} : null;
    $('mock').classList.toggle('active',active);
    $('mockLabel').textContent=simulated?'Trong app':active?'Hệ thống':'Giả lập GPS';
    if (starting && (tracking || pendingFix)) window.locationFailed('Đã dừng định vị thật.');
    if (simFollowing && !simulated) stopAndRender();
    if (!tracking && (simulated || wasLocal)) atlas.user(simulated?.point || null);
};
window.initExplore = (lat,lon,active,localFix) => {
    PointPicker.action(prefs.builtInVoice?'localVoice':'systemVoice');
    const point=[lon,lat], previous=read('selection');
    selected=previous.point && same(previous,{point}) ? previous : place(point);
    window.mockChanged(active,localFix);
    atlas.power?.(prefs.lowPower,prefs.adaptiveMap);
    const move=window.trackPoint;
    window.trackPoint=(y,x)=>{
        move(y,x);
        selected=place([x,y]);
        if (screen!=='map' || picking) reset();
        render();
    };
    render();
};
$('search').onclick=()=>search(picking);
window.fullscreenLabel=on=>{
    $('expand').setAttribute('aria-pressed',String(on));
    $('expand').setAttribute('aria-label',on?'Thu nhỏ':'Toàn màn hình');
    $('expand').replaceChildren(icon(on?'shrink':'expand'));
};
window.showTrafficPoint=item=>{
    const [title,detail]=Traffic.describe(item.kind,item.value);
    dialog(title);
    if (detail) note(detail);
    note(coord(item.point)+' · Cách ghim '+km(Roads.distance(selected.point,item.point)));
    note('Dữ liệu tham khảo © OpenStreetMap. Luôn theo tín hiệu và biển báo tại chỗ.');
    panel.append(button('Chọn vị trí này','pin',()=>{
        close();
        window.mapPicked(item.point,{name:title,address:detail || coord(item.point),point:item.point});
        atlas.focus(item.point,17);
    },'wide primary'));
};
function trafficIcon(choice,kind,value) {
    const canvas=element('canvas');
    canvas.width=canvas.height=72;
    canvas.getContext('2d').putImageData(Traffic.icon(kind,value),0,0);
    choice.querySelector('.symbol').replaceChildren(canvas);
}
function nearbyTraffic() {
    dialog('Gần tâm bản đồ');
    const items=atlas.traffic.nearby();
    panel.append(button('Chọn lớp hiển thị','sliders',()=>$('traffic').click(),'wide'));
    if (!items.length) { note('Chưa có điểm thuộc lớp đang bật trong bán kính 3,8 km.'); return; }
    note('Tối đa 3 điểm gần nhất mỗi nhóm · Khoảng cách thẳng · © OpenStreetMap');
    for (const item of items) {
        const [name,detail]=Traffic.describe(item.kind,item.value);
        const entry=row('pin',name,detail || coord(item.point),()=>{
            atlas.focus(item.point,17);
            window.showTrafficPoint(item);
        },km(item.distance));
        entry.classList.add('trafficOption');
        trafficIcon(entry,item.kind,item.value);
        panel.append(entry);
    }
}
$('traffic').onclick=()=>{
    dialog('Lớp giao thông');
    const traffic=atlas.traffic;
    panel.append(button('Xem điểm gần tâm bản đồ','locate',nearbyTraffic,'wide'));
    const examples={camera:'camera',signal:'signal',sign:'sign',speed:'limit',safety:'rail',crossing:'crossing',service:'fuel'};
    for (const [id,name,info] of Traffic.groups) {
        const update=()=>{
            const on=traffic.options[id];
            choice.setAttribute('aria-pressed',String(on));
            choice.querySelector('em').textContent=on?'Bật':'Tắt';
        };
        const choice=row('pin',name,info,()=>{traffic.toggle(id); update();},'Bật');
        choice.classList.add('trafficOption');
        trafficIcon(choice,examples[id],50);
        update();
        panel.append(choice);
    }
    note('Phóng gần để xem thêm. Viền đỏ là biển tốc độ, viền xám là thông tin trên đoạn đường. Camera tím là giám sát giao thông, camera đỏ là đo tốc độ.');
    note('© OpenStreetMap Việt Nam · 25/12/2026. Dữ liệu có thể thiếu. Đèn hiển thị vị trí, không hiển thị pha đèn trực tiếp.');
};
$('detail').onclick=()=>{
    dialog('Chi tiết bản đồ');
    for (const [id,glyph,title,info] of [
        ['numbers','pin','Số nhà','Phóng gần để xem số nhà đã có dữ liệu.'],
        ['places','coffee','Địa điểm','Chạm vào tên để chọn làm điểm đến.'],
        ['lanes','lanes','Làn đường','Phóng gần rồi chạm đường để xem số làn và hướng rẽ có dữ liệu. Vạch chỉ để minh họa.'],
        ['paths','foot','Lối đi nhỏ','Tô nét đứt cho đường mòn, lối đi và đường dịch vụ.'],
        ['buildings','layers','Khối công trình','Dựng theo dữ liệu chiều cao sẵn có hoặc chiều cao ước tính.']
    ]) {
        const update=()=>{
            choice.setAttribute('aria-pressed',String(atlas.detail[id]));
            choice.querySelector('em').textContent=atlas.detail[id]?'Bật':'Tắt';
        };
        const choice=row(glyph,title,info,()=>{ atlas.toggleDetail(id); update(); },'Bật');
        update();
        panel.append(choice);
    }
    note('4D hiển thị địa hình nổi. 5D thêm góc nhìn thấp và xoay quanh ghim. Bóng đổ và mặt tiền là mô phỏng. Các lớp nền có thể có sẵn nhãn riêng.');
};
$('layers').onclick=()=>PointPicker.action('layers');
$('gear').onclick=()=>PointPicker.action('settings');
$('update').onclick=()=>PointPicker.action('update');
window.setUpdateBadge = version => {
    const button=$('update');
    button.hidden=!version;
    button.textContent=version ? 'Cập nhật v'+version : '';
    $('gear').classList.toggle('has-update',!!version);
};
$('locate').onclick=()=>locate('center');
$('mock').onclick=()=>PointPicker.action('mock');
$('fines').onclick=fines;
$('saved').onclick=saved;
$('home').onclick=()=>{close();reset();atlas.focus(selected.point,15);render();};
$('close').onclick=close;
$('shade').onclick=e=>{ if (e.target===$('shade')) close(); };
window.exploreBack = () => {
    if (manualEnd) manualEnd();
    else if(editingGate){editingGate=null;render();}
    else if (searchSession) searchSession.goBack();
    else if (!$('shade').hidden) close();
    else if (document.body.classList.contains('immersive')) $('expand').click();
    else if (tracking || pendingFix) { stopAndRender(); $('toast').hidden=true; }
    else if (screen!=='map' || picking) $('home').click();
    else return false;
    return true;
};
})();
