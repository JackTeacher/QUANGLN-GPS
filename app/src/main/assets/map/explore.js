'use strict';

(() => {
const $ = id => document.getElementById(id);
const paths = {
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
const time = n => { const min = Math.max(1,Math.round(n/60)); return (min>=60 ? Math.floor(min/60)+' giờ ' : '') + min%60+' phút'; };
const coord = p => p[1].toFixed(6)+', '+p[0].toFixed(6);
const place = p => ({point:p, name:'Ghim trên bản đồ', address:''});
const same = (a,b) => a && b && Roads.distance(a.point,b.point) < 1;
let selected, mocking, route, origin, picking, walking = false, tracking = false, pendingFix;
let panelID = 0, toastID, screen = 'map', abort, fix, alerts, alertRequest = 0, notice = '', staleTimer;
const panel = $('panel');
function toast(text, duration=3500) {
    clearTimeout(toastID);
    $('toast').textContent = text;
    $('toast').hidden = false;
    toastID = setTimeout(() => $('toast').hidden = true,duration);
}
function close() {
    panelID++;
    if (abort) abort.abort();
    $('shade').hidden = true;
    panel.replaceChildren();
    $('toast').hidden = true;
    $('saved').classList.remove('on');
    $('home').classList.add('on');
}
function dialog(text) {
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
        const res = await fetch(url,{signal:controller.signal,credentials:'omit'});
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
    alertRequest++;
    loadingAlerts=false;
    alerts = route = origin = null;
    picking = false;
    screen = 'map';
    atlas.route([],false);
    atlas.badges([]);
    atlas.user(null);
}
function select(item, center=true, history=true) {
    if (!Roads.valid(item.point)) return;
    close();
    reset();
    selected = item;
    if (history && item.name !== 'Ghim trên bản đồ')
        save('recent',[item,...read('recent').filter(i=>!same(i,item))].slice(0,8));
    save('selection',item);
    atlas.pin(item.point);
    if (center) atlas.focus(item.point,16);
    PointPicker.picked(item.point[1],item.point[0]);
    render();
}
function render() {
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
    if (picking) {
        info('Chọn điểm xuất phát','Chạm bản đồ hoặc tìm theo tên');
        title.append(end);
        summary.append(pair('actions',button('Tìm điểm đi','search',()=>search(true),'primary'),
            button('Vị trí tôi','locate',()=>locate('origin'))));
    } else if (screen === 'route' && route) {
        info(time(route.duration)+'  ·  '+km(route.distance), (route.walking?'Đi bộ':'Ô tô')+' đến '+selected.name);
        title.append(actionIcon('route','Đổi điểm đi',planner),end);
        summary.append(pair('actions',button(tracking?'Dừng dẫn':'Dẫn đường',tracking?'close':'play',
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
    if (selected.address) note(selected.address);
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
    panel.append(field,button('Lưu trên máy','save',()=>{
        if (!field.value.trim()) { field.focus(); return; }
        const entry = {...selected,name:field.value.trim()};
        if (save('saved',[entry,...list])) { selected=entry; save('selection',entry); }
        close(); render();
    },'wide primary'));
}
function saved() {
    dialog('Địa điểm đã lưu');
    $('saved').classList.add('on'); $('home').classList.remove('on');
    const list = read('saved');
    if (!list.length) note('Chạm biểu tượng đánh dấu bên cạnh tên địa điểm để lưu trên máy.');
    list.forEach(i=>panel.append(row('save',i.name,i.address || coord(i.point),()=>select(i))));
}
function results(items,from,glyph) {
    for (const i of items) panel.append(row(glyph,i.name,i.address || coord(i.point),
        () => from ? plan(i) : select(i),i.gap === undefined ? '' : km(i.gap)));
}
function search(from=false) {
    const id = dialog(from ? 'Tìm điểm xuất phát' : 'Tìm địa điểm');
    const form = element('form'), input = element('input');
    input.placeholder = 'Tên địa điểm hoặc địa chỉ';
    input.type='search'; input.maxLength=150; input.autocomplete='off';
    form.append(input,actionIcon('search','Tìm',null));
    panel.append(form);
    if (!from) panel.append(row('pin','Nhập tọa độ','Vĩ độ và kinh độ',()=>{close(); PointPicker.action('coordinates');}));
    const recent = read('recent');
    if (recent.length) {
        note('Tìm gần đây');
        results(recent,from,'clock');
        panel.append(button('Xóa lịch sử',null,()=>{save('recent',[]); search(from);},'wide'));
    }
    note('Tìm kiếm qua Photon · © OpenStreetMap');
    let seq=0;
    form.onsubmit = async e => {
        e.preventDefault();
        if (!input.value.trim()) return;
        const n=++seq;
        input.blur(); panel.replaceChildren(form); note('Đang tìm địa điểm…');
        try {
            const json=await query('https://photon.komoot.io/api/?limit=8&q='+encodeURIComponent(input.value.trim()));
            if (id!==panelID || seq!==n) return;
            const items=json.features.map(f=>{
                const p=f.properties;
                const street=[p.housenumber,p.street].filter(Boolean).join(' ');
                const parts=[...new Set([street,p.district,p.city,p.county,p.state,p.country].filter(Boolean))];
                const name=p.name || parts.shift();
                return {point:f.geometry.coordinates,name,address:parts.filter(i=>i!==name).join(', ')};
            }).filter(i=>i.name && Roads.valid(i.point));
            panel.replaceChildren(form);
            if (items.length) results(items,from,'pin');
            else note('Chưa tìm thấy. Thử thêm tên quận hoặc thành phố.');
            note('Photon · © OpenStreetMap');
        } catch (_) {
            if (id===panelID && seq===n) { panel.replaceChildren(form); note('Không tải được kết quả. Hãy thử tìm lại.'); }
        }
    };
    input.focus();
}
const categories=[
    ['coffee','Cà phê','cafe','#ab602e'],['food','Ăn uống','restaurant|fast_food','#cf5524'],
    ['fuel','Trạm xăng','fuel','#166fc9'],['parking','Bãi đỗ xe','parking','#3c61b9'],
    ['hospital','Bệnh viện','hospital|clinic','#be4255']
];
for (const [glyph,label,tags,color] of categories) {
    const b=button(label,glyph,()=>nearby(glyph,label,tags));
    b.firstChild.style.color=color;
    $('categories').append(b);
}
async function nearby(glyph,label,tags) {
    const id=dialog(label+' gần ghim');
    note('Đang tìm trong bán kính 1,5 km…');
    const p=selected.point;
    try {
        const data=await query(overpass('nwr(around:1500,'+p[1]+','+p[0]+')[amenity~"^('+tags+')$"];out center 250;'));
        if (panelID!==id) return;
        const items=data.elements.map(el=>{
            const c=el.center || el, point=[c.lon,c.lat], t=el.tags;
            return {point,gap:Roads.distance(p,point),name:t.name || t.brand || label,
                address:[t['addr:housenumber'],t['addr:street'],t['addr:city']].filter(Boolean).join(' ')};
        }).filter(i=>Roads.valid(i.point)).sort((a,b)=>a.gap-b.gap).slice(0,25);
        panel.replaceChildren();
        note((items.length?'Khoảng cách thẳng từ ghim':'Chưa có kết quả quanh ghim')+' · © OpenStreetMap');
        results(items,false,glyph);
    } catch (_) {
        if (id===panelID) { panel.replaceChildren(); note('Chưa tải được dữ liệu khu vực.'); panel.append(button('Thử lại',null,()=>nearby(glyph,label,tags),'wide')); }
    }
}
function planner() {
    stopGPS();
    render();
    dialog('Chỉ đường');
    const car = button('Ô tô',null,()=>{walking=false; planner();},walking?'':'primary');
    const foot = button('Đi bộ',null,()=>{walking=true; planner();},walking?'primary':'');
    panel.append(pair('choice',car,foot));
    note('Đến '+selected.name+' · '+coord(selected.point));
    panel.append(row('locate','Từ vị trí của tôi','Dùng GPS thật',()=>locate('origin')),
        row('search','Tìm điểm xuất phát','Nhập tên hoặc địa chỉ',()=>search(true)),
        row('map','Chọn điểm đi trên bản đồ','Giữ nguyên điểm đến',()=>{
            close(); reset(); picking=true; render();
        }));
    note('Hai đầu tuyến được gửi đến OSRM để tính đường. Thời gian ước tính chưa gồm giao thông trực tiếp.');
}
async function plan(start) {
    if (Roads.distance(start.point,selected.point)<20) { close(); toast('Hai điểm quá gần nhau. Chọn điểm đi khác.'); return; }
    const id=dialog('Đang tính tuyến…');
    note('OSRM · © OpenStreetMap');
    const path = (walking?'routed-foot':'routed-car')+'/route/v1/driving/';
    const coords = [start.point,selected.point].map(p=>p.map(x=>x.toFixed(6)).join(',')).join(';');
    try {
        const data=await query('https://routing.openstreetmap.de/'+path+coords+
            '?steps=true&geometries=geojson&overview=full&radiuses=300;300');
        if (id!==panelID) return;
        const parsed=Roads.route(data);
        close(); reset();
        parsed.walking=walking;
        origin=start; route=parsed; screen='route';
        atlas.pin(selected.point);
        atlas.route(route.line,true);
        drawBadges([]);
        render();
    } catch (_) {
        if (id===panelID) {
            dialog('Chưa tìm được tuyến');
            note('Kiểm tra mạng hoặc chọn điểm gần đường hơn.');
            panel.append(button('Chọn lại điểm đi','route',planner,'wide primary'));
        }
    }
}
function steps() {
    dialog('Hướng dẫn từng chặng');
    note((route.walking?'Đi bộ':'Ô tô')+' · '+km(route.distance)+' · '+time(route.duration)+' · OSRM / OpenStreetMap');
    panel.append(button('Toàn tuyến','map',()=>{close(); atlas.route(route.line,true);},'wide'));
    route.steps.forEach((s,i)=>panel.append(row('route',(i+1)+'. '+s.title,'',()=>{
        close(); atlas.focus(s.point,17);
    },s.length?km(s.length):'')));
}
function openAlerts() {
    reset(); screen='alerts';
    notice='Đang tải dữ liệu quanh ghim…';
    render();
    atlas.focus(selected.point,15);
    loadAlerts(selected.point);
}
window.roadBadge = item => {
    const dot=element('div','road-dot '+item.type);
    dot.setAttribute('aria-label',item.name || (item.type==='start'?'Điểm đi':'Vị trí của tôi'));
    if (item.type==='limit') dot.textContent=item.value;
    else if (item.type==='start') dot.textContent='A';
    else if (item.type!=='here') dot.append(icon(item.type));
    return dot;
};
function drawBadges(items) {
    const visible = [];
    if (origin) visible.push({point:origin.point,type:'start'});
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
let alertCenter, lastFetch = 0, loadedAt = 0, loadingAlerts=false, alertFailure=false;
async function loadAlerts(p) {
    const id=++alertRequest;
    lastFetch=Date.now(); loadingAlerts=true; alertFailure=false;
    const area='(around:1200,'+p[1].toFixed(5)+','+p[0].toFixed(5)+')';
    const body='(node'+area+'[highway~"^(stop|give_way|speed_camera)$"];node'+area+
        '[traffic_sign];node'+area+'[enforcement~"^(maxspeed|traffic_signals)$"];);out body 300;'+
        'way'+area+'[highway][maxspeed];out geom 400;node'+area+'[highway=traffic_signals];out body 220;';
    try {
        const data=await request(overpass(body),new AbortController());
        if (id!==alertRequest) return;
        alerts=Roads.parseAlerts(data);
        alertCenter=p; loadedAt=Date.now();
        const items=Roads.nearby(p,alerts);
        notice=items.length ? 'Dữ liệu tham khảo · Trong 1,2 km' : 'Chưa có dữ liệu trong 1,2 km';
        drawBadges(items);
    } catch (_) {
        if (id!==alertRequest) return;
        alertFailure=true; alerts=null;
        notice='Không tải được dữ liệu · Thử lại';
        drawBadges([]);
    } finally {
        if (id===alertRequest) {
            loadingAlerts=false;
            if (screen==='alerts') render();
            if (tracking && fix) guide(fix);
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
    if (mocking) { close(); toast('Dừng giả lập GPS trước khi dùng vị trí thật.'); return; }
    if (tracking && fix && mode==='center') { atlas.focus(fix.point,16); return; }
    if (mode==='follow') {
        dialog(route ? 'Bắt đầu dẫn đường' : 'Cảnh báo khi di chuyển');
        note('Khi mở màn hình này, app dùng GPS thật để đo tốc độ và gửi tọa độ vùng lân cận đến Overpass để tìm cảnh báo. Ra khỏi app sẽ dừng theo dõi.');
        note('Dữ liệu OpenStreetMap có thể thiếu hoặc cũ, kể cả camera và tốc độ. Luôn theo biển báo thực tế. Hãy thiết lập trước khi đi.');
        const label=element('label'), sound=element('input');
        sound.type='checkbox';
        sound.checked=read('chime')===true;
        label.append(sound,'Báo âm khi gần camera hoặc vượt tốc độ');
        panel.append(label,button('Bắt đầu','play',()=>{
            chime=sound.checked;
            save('chime',chime);
            startFix(mode);
        },'wide primary'));
    } else startFix(mode);
}
function startFix(mode) {
    close(); stopGPS(); pendingFix=mode;
    toast('Đang tìm vị trí chính xác…',25000);
    PointPicker.action(mode==='follow'?'track':'locate');
}
function stopGPS() {
    if (tracking || pendingFix) PointPicker.action('stop');
    tracking=false; pendingFix=null; fix=null;
    clearTimeout(staleTimer);
    $('viewport').classList.remove('live');
    $('guide').hidden=true;
    atlas.user(null);
}
function stopAndRender() {
    stopGPS();
    if (route) { alertRequest++; loadingAlerts=false; atlas.route(route.line,true); drawBadges([]); }
    else if (screen==='alerts') openAlerts();
    render();
}
window.locationFailed = text => {
    if (tracking) stopAndRender();
    else { stopGPS(); render(); }
    toast(text,5500);
};
window.deviceFix = (lat,lon,speed,accuracy) => {
    if (!pendingFix && !tracking) return;
    const point=[lon,lat];
    if (!Roads.valid(point)) return;
    $('toast').hidden=true;
    const mode=pendingFix;
    pendingFix=null;
    if (mode==='origin') { plan({name:'Vị trí của tôi',point}); return; }
    if (mode==='center') {
        if (route || picking) { atlas.user(point); atlas.focus(point,16); }
        else select({name:'Vị trí của tôi',point},true,false);
        return;
    }
    tracking=true;
    fix={point,speed,accuracy};
    $('viewport').classList.add('live');
    atlas.user(point);
    atlas.focus(point,16);
    clearTimeout(staleTimer);
    staleTimer=setTimeout(()=>{ if (tracking) {fix.speed=-1; fix.accuracy=999; guide(fix);} },6000);
    if (!loadingAlerts && (!alerts || Roads.distance(alertCenter,point)>650 || Date.now()-loadedAt>180000)
        && (mode==='follow' || Date.now()-lastFetch>25000)) loadAlerts(point);
    guide(fix);
    if (mode==='follow') render();
};
let chime=false, lastSound=0;
function guide({point,speed,accuracy}) {
    const card=$('guide');
    card.hidden=false;
    const data=alerts && Roads.distance(alertCenter,point)<1150 ? Roads.nearby(point,alerts) : [];
    const limit=route && route.walking ? null : Roads.speedLimit(data,accuracy);
    const fast=limit && speed>=0 && Math.round(speed)>limit;
    const speedBox=element('div','speed'+(fast?' fast':''),speed<0?'—':Math.round(speed));
    speedBox.append(element('small','','km/h'));
    const main=element('div');
    const turn=route ? Roads.guidance(point,route) : null;
    const title=turn ? turn.title : 'Cảnh báo quanh bạn';
    main.append(element('h3','',accuracy>35?'Đang chờ tín hiệu GPS…':title));
    if (turn && !turn.off && !turn.arrived) main.append(element('p','','Sau '+km(turn.next)+' · Còn '+km(turn.left)));
    if (turn && turn.off) main.append(button('Tính lại tuyến','route',()=>{
        const start={name:'Vị trí của tôi',point}; walking=route.walking; stopGPS(); render(); plan(start);
    },'wide'));
    const nearby=data.filter(i=>i.type!=='limit' && i.gap< (i.type==='camera'?450:160));
    const first=nearby.find(i=>i.type==='camera') || nearby.find(i=>i.type==='sign') || nearby[0];
    const speedText=fast?'Vượt mức tham khảo '+limit+' km/h':limit?'Giới hạn tham khảo '+limit+' km/h':'Chưa rõ giới hạn tốc độ';
    if (accuracy<=35) {
        if (chime && Date.now()-lastSound>30000 && (fast || (first && first.type==='camera' && first.gap<=250))) {
            lastSound=Date.now();
            PointPicker.action('chime');
        }
        if (!route || !route.walking) main.append(element('p',fast?'alert':'',speedText));
        main.append(element('p',first?'alert':'',first ? first.name+' · '+km(first.gap) :
            loadingAlerts?'Đang tải cảnh báo…':alertFailure?'Chưa tải được cảnh báo':'Chưa ghi nhận cảnh báo gần đây'));
    }
    card.replaceChildren(pair('title',main,speedBox));
}
function fines() {
    dialog('Tra cứu phạt nguội');
    note('Bạn sẽ chuyển đến trang chính thức của Cục Cảnh sát giao thông để nhập biển số, loại xe và mã xác nhận.');
    note('QUANGLN GPS không thu thập biển số hoặc tự gửi thông báo vi phạm.');
    panel.append(row('ticket','Tra cứu trên trang Cục CSGT','csgt.bocongan.gov.vn',()=>{close(); PointPicker.action('fines');}));
}
window.mapPicked = p => {
    if (picking) { atlas.pin(selected.point); plan(place(p)); }
    else if (tracking || route) { atlas.pin(selected.point); toast('Kết thúc dẫn đường để đổi ghim.'); }
    else select(place(p),false,false);
};
window.nativePoint = (lat,lon) => select(place([lon,lat]),true,false);
window.mockChanged = active => {
    mocking = active;
    $('mock').classList.toggle('active',active);
    if (active && (tracking || pendingFix)) window.locationFailed('Đã dừng định vị thật.');
};
window.initExplore = (lat,lon,active) => {
    const point=[lon,lat], previous=read('selection');
    selected=previous.point && same(previous,{point}) ? previous : place(point);
    window.mockChanged(active);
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
    if (!$('shade').hidden) close();
    else if (tracking || pendingFix) { stopAndRender(); $('toast').hidden=true; }
    else if (screen!=='map' || picking) $('home').click();
    else return false;
    return true;
};
})();
