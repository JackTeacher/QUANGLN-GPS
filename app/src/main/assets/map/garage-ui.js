'use strict';

function garageUI({read,save,dialog,panel,element,button,row,pair,note,toast,busy}) {
    const data=()=>Garage.normalize(read('garage'));
    const current=mode=>Garage.active(data(),mode);
    const km=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:2})+' km';
    const money=n=>n.toLocaleString('vi-VN')+' đ';
    const kinds={fuel:'Đổ nhiên liệu',service:'Bảo dưỡng',other:'Chi khác'};
    function due(v) {
        const d=Garage.totals(v).remaining;
        return d==null?'Chưa đặt lịch bảo dưỡng':d<=0?'Đến hạn bảo dưỡng':'Bảo dưỡng sau '+km(d);
    }
    function input(label,value='',numeric=false) {
        const el=element('input');
        el.type='text';el.maxLength=numeric?12:90;
        if(numeric) el.inputMode='decimal';
        el.value=value;
        const line=element('label','tripField');
        line.append(element('span','',label),el);
        panel.append(line);
        return ()=>{
            const text=el.value.trim();
            if(!numeric) return text;
            if(!/^\d+([.,]\d+)?$/.test(text)) throw Error('Kiểm tra '+label.toLowerCase()+'. Nhập số không có dấu phân cách hàng nghìn.');
            return Number(text.replace(',','.'));
        };
    }
    function apply(fn,done) {
        if(busy()) return toast('Dừng hành trình trước khi chỉnh xe.');
        try {if(save('garage',fn())) done();} catch(e) {toast(e.message);}
    }
    function list(filter='',back=null) {
        if(busy()) return toast('Dừng hành trình trước khi chỉnh xe.');
        dialog('Xe của tôi');
        const state=data();
        if(filter) note('Chọn '+Trips.modes[filter].toLowerCase()+' dùng cho hành trình này và các chuyến sau.');
        const vehicles=state.vehicles.filter(v=>!filter || v.mode===filter);
        if(!vehicles.length) note('Tạo hồ sơ theo tên riêng. Không cần biển số. Thông tin xe được lưu trên máy.');
        for(const v of vehicles) {
            const active=state.active[v.mode]===v.id;
            panel.append(row(v.mode,v.name,Trips.modes[v.mode]+' · '+km(v.odometer)+' · '+due(v),()=>{
                if(filter) apply(()=>({...state,active:{...state.active,[filter]:v.id}}),back);
                else detail(v.id);
            },active?'Đang dùng':''));
        }
        const add=mode=>button('Thêm '+Trips.modes[mode].toLowerCase(),mode,()=>edit(null,mode,filter,back));
        if(filter) panel.append(add(filter),button('Dùng định mức chung',null,()=>apply(()=>
            ({...state,active:{...state.active,[filter]:null}}),back),'wide'));
        else panel.append(pair('actions',add('car'),add('scooter')));
        note('Khi bật ghi nhật ký, app cộng km GPS vào xe đang dùng cho loại phương tiện đó. Xóa chuyến không thay đổi công-tơ-mét.');
        if(back) panel.append(button('Quay lại','back',back,'wide'));
    }
    function edit(v,mode,filter='',back=null) {
        dialog(v?'Sửa hồ sơ xe':'Thêm '+Trips.modes[mode].toLowerCase());
        const name=input('Tên xe',v?.name);
        const odo=input('Công-tơ-mét (km)',v?+v.odometer.toFixed(3):0,true);
        const service=input('Bảo dưỡng lần đầu (km)',v?.baseline??0,true);
        const interval=input('Chu kỳ (km)',v?.interval??0,true);
        const fuel=input('Lít / 100 km',v?.litres??0,true);
        const price=input('Giá mỗi lít (đ)',v?.price??0,true);
        note('Nhập số km tại lần bảo dưỡng trước khi tạo hồ sơ. Khoản bảo dưỡng mới sẽ đặt lại mốc. Để 0 nếu chưa đặt chu kỳ, định mức hoặc giá.');
        panel.append(button('Lưu xe','save',()=>{
            const id=v?.id || Date.now().toString(36);
            apply(()=>{
                const vehicle={...v,id,mode,name:name(),odometer:odo(),baseline:service(),
                    interval:interval(),litres:fuel(),price:price()};
                if(vehicle.odometer<(v?.logs[0]?.km||0) || vehicle.baseline>vehicle.odometer)
                    throw Error('Công-tơ-mét phải từ mốc bảo dưỡng và lần ghi chi phí gần nhất trở lên.');
                return Garage.put(data(),vehicle);
            },()=>filter?back():detail(id));
        },'wide primary'),button('Hủy',null,()=>v?detail(v.id):list(filter,back),'wide'));
    }
    function expense(v,kind) {
        dialog(kinds[kind]+' · '+v.name);
        const odo=input('Công-tơ-mét (km)',+v.odometer.toFixed(3),true);
        const amount=input('Thành tiền (đ)',0,true);
        const litres=kind==='fuel'?input('Số lít',0,true):()=>0;
        const memo=input('Ghi chú');
        if(kind==='service') note('Lưu khoản này sẽ tính lại chu kỳ bảo dưỡng từ số km trên.');
        panel.append(button('Lưu khoản chi','save',()=>apply(()=>{
            if(odo()<Math.max(v.baseline,v.logs[0]?.km||0)) throw Error('Số km thấp hơn mốc đã ghi.');
            return Garage.expense(data(),{...v,odometer:odo()},kind,amount(),litres(),memo(),Date.now());
        },()=>detail(v.id)),'wide primary'),button('Hủy',null,()=>detail(v.id),'wide'));
    }
    function detail(id,month=false) {
        const state=data(),v=state.vehicles.find(x=>x.id===id);
        if(!v) return list();
        dialog(v.name);
        const d=new Date();
        const totals=Garage.totals(v,month?new Date(d.getFullYear(),d.getMonth(),1).getTime():0);
        const card=element('div','tripCard');
        card.append(element('small','',Trips.modes[v.mode].toUpperCase()+' · '+km(v.odometer)),
            element('strong','',money(totals.amount)),element('span','',totals.litres.toLocaleString('vi-VN')+' lít · '+due(v)));
        panel.append(card,pair('actions',button('Tất cả',null,()=>detail(id),month?'':'primary'),
            button('Tháng này',null,()=>detail(id,true),month?'primary':'')));
        if(state.active[v.mode]!==id) panel.append(button('Dùng xe này','locate',()=>apply(()=>
            ({...state,active:{...state.active,[v.mode]:id}}),()=>detail(id,month)),'wide primary'));
        else note('Đang dùng cho chuyến '+Trips.modes[v.mode].toLowerCase()+'.');
        panel.append(pair('actions',...Object.keys(kinds).map(k=>button(kinds[k],null,()=>expense(v,k)))));
        panel.append(row('gear','Sửa hồ sơ',v.litres+' l/100 km · '+money(v.price)+'/lít',()=>edit(v,v.mode)));
        v.logs.forEach((x,i)=>{
            const date=new Date(x.at);
            if(month && (date.getMonth()!==d.getMonth() || date.getFullYear()!==d.getFullYear())) return;
            panel.append(row('clock',kinds[x.kind]+' · '+money(x.amount),[date.toLocaleDateString('vi-VN'),km(x.km),x.litres?x.litres+' l':'',x.memo].filter(Boolean).join(' · '),()=>{
                dialog('Xóa khoản chi?');
                note('Giữ nguyên công-tơ-mét. Nếu xóa bảo dưỡng, ứng dụng tính lại theo mốc còn lại.');
                panel.append(pair('actions',button('Hủy',null,()=>detail(id,month)),button('Xóa khoản chi','close',()=>apply(()=>
                    Garage.put(state,{...v,logs:v.logs.filter((_,j)=>j!==i)}),()=>detail(id,month)),'danger')));
            }));
        });
        panel.append(button('Danh sách xe','back',()=>list(),'wide'),button('Xóa xe',null,()=>{
            dialog('Xóa '+v.name+'?');note('Xóa hồ sơ và các khoản chi của xe. Nhật ký GPS được giữ riêng.');
            panel.append(pair('actions',button('Hủy',null,()=>detail(id)),button('Xóa xe','close',()=>apply(()=>Garage.remove(state,v),()=>list()),'danger')));
        },'wide danger'));
    }
    return {current,list,due,data};
}
