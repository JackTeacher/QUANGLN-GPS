'use strict';

// 4D and 5D are camera and rendering presets in QUANGLN GPS.
const Relief = (() => {
    const defaults={numbers:true, places:true, paths:true, buildings:true};
    const dem={type:'raster-dem', encoding:'terrarium', tileSize:256, maxzoom:14,
        tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        attribution:'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen</a>'};
    const views={
        2:{pitch:0,bearing:0},
        3:{pitch:52,bearing:-20},
        4:{pitch:59,bearing:-28},
        5:{pitch:70,bearing:94}
    };
    function camera(mode, zoom, overview) {
        if (mode<4) return {...views[mode],zoom};
        if (overview) return {pitch:55,zoom:Math.min(zoom,12.4)};
        return {...views[mode],zoom:Math.max(zoom,mode===4 ? 16.6 : 17.4)};
    }
    function detailLayers(style, name, localName) {
        const dark=name==='dark', contrast=dark || name==='satellite';
        style.glyphs ||= 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
        style.sources.elevation={...dem};
        style.sources.shading={...dem,maxzoom:12};
        const groups={numbers:[],places:[],paths:[],blocks:[],models:[],facades:[],relief:[],shade:[]};
        const base=style.layers;
        for (const layer of base) {
            if (layer['source-layer']==='poi' && layer.type==='symbol') groups.places.push(layer.id);
            if (layer.id==='building' && layer.type==='fill') delete layer.maxzoom;
            if (layer['source-layer']==='place' && layer.type==='symbol' && (layer.minzoom || 0)<14)
                layer.maxzoom=Math.min(layer.maxzoom || 24,14);
        }
        const vector=(id,type,sourceLayer,minzoom,paint,layout={},filter)=>({
            id,type,source:'openmaptiles','source-layer':sourceLayer,minzoom,paint,layout,
            ...(filter ? {filter} : {})
        });
        const underLabels=base.findIndex(l=>l.type==='symbol' &&
            ['transportation_name','place','poi'].includes(l['source-layer']));
        const additions=[];
        function add(group,layer,labels=false) {
            groups[group].push(layer.id);
            layer.layout={...layer.layout,visibility:'none'};
            (labels ? base : additions).push(layer);
        }
        add('shade',{id:'terrain-shade',type:'hillshade',source:'shading',minzoom:5,maxzoom:16,
            paint:{'hillshade-shadow-color':dark?'#040f15':'#354744',
                'hillshade-highlight-color':dark?'#82a5ad':'#fff6dc',
                'hillshade-exaggeration':0.4,'hillshade-illumination-anchor':'map',
                'hillshade-illumination-direction':305}});
        add('paths',vector('small-paths','line','transportation',15,{
            'line-width':['interpolate',['linear'],['zoom'],15,0.9,19,2.5],
            'line-color':contrast?'#abe5df':'#547e79','line-dasharray':[2,2],'line-opacity':0.72
        },{},['match',['get','class'],['path','track','service'],true,false]));
        const height=['to-number',['coalesce',['get','render_height'],6],6];
        const building=['!', ['has','hide_3d']];
        const tower=['all',building,['>=',height,12]];
        add('relief',vector('building-shadow','fill','building',14,{
            'fill-color':dark?'#061116':'#324252','fill-opacity':0.21,
            'fill-translate':[4,5],'fill-translate-anchor':'map'
        },{},building));
        const paint={'fill-extrusion-height':height,
            'fill-extrusion-base':['to-number',['get','render_min_height'],0],
            'fill-extrusion-color':['interpolate',['linear'],height,0,dark?'#354956':'#f1e8d8',
                18,dark?'#486371':'#eadfca',60,dark?'#578497':'#b6d1d6',170,dark?'#75a6be':'#8eb6cc'],
            'fill-extrusion-vertical-gradient':true};
        add('blocks',vector('buildings-3d','fill-extrusion','building',13.5,
            {...paint,'fill-extrusion-opacity':0.88},{},building));
        add('models',vector('low-buildings','fill-extrusion','building',13.5,paint,{},
            ['all',building,['<',height,12]]));
        add('facades',vector('tower-walls','fill-extrusion','building',13.5,
            {...paint,'fill-extrusion-pattern':'facade'},{},tower));
        add('facades',vector('tower-roofs','fill-extrusion','building',13.5,
            {...paint,'fill-extrusion-height':['+',height,0.35],'fill-extrusion-base':height},{},tower));
        base.splice(underLabels<0?base.length:underLabels,0,...additions);

        const text={'text-font':['Noto Sans Regular'],'text-pitch-alignment':'viewport',
            'text-padding':3,'text-max-width':9};
        const halo={'text-halo-color':contrast?'#13232c':'#fffdf7','text-halo-width':1.4};
        // Keep the original icon set on Liberty and Bright. Fill in styles without POI labels.
        if (!groups.places.length) {
            add('places',vector('nearby-names','symbol','poi',15,{
                ...halo,'text-color':['match',['get','class'],
                    ['hospital','pharmacy','clinic'],contrast?'#ff9798':'#ac3847',
                    ['restaurant','cafe','fast_food'],contrast?'#ffcc86':'#98491c',
                    ['park','garden'],contrast?'#83eab3':'#157049',contrast?'#acdafe':'#22608b']
            },{...text,'text-field':localName,'text-size':12,
                'symbol-sort-key':['to-number',['get','rank'],100]},['!=',localName,'']),true);
        }
        add('numbers',vector('house-numbers','symbol','housenumber',17,{
            ...halo,'text-color':contrast?'#e6eeef':'#534c45'
        },{...text,'text-field':['to-string',['get','housenumber']],
            'text-size':['interpolate',['linear'],['zoom'],17,10,20,13]}),true);
        return groups;
    }
    // Count consecutive slow rendering while moving, ignoring idle time and
    // large gaps when Android pauses the WebView.
    function frameBudget() {
        let last=null,late=0;
        return (now,moving)=>{
            const dt=last===null?0:now-last;
            last=moving?now:null;
            if(!moving || dt<=0 || dt>600) late=0;
            else late=dt>=50?late+1:Math.max(0,late-2);
            return late>=10;
        };
    }
    function visibility(mode,options,route,terrain) {
        const detailed=mode>=4 && !route;
        const texture=mode===5 && options.buildings && !route;
        return {...options,numbers:options.numbers && !route,blocks:mode>2 && options.buildings && !texture,
            models:texture,facades:texture,relief:detailed && options.buildings,shade:detailed && terrain};
    }
    // A repeating illustration, independent of the actual floor count and facade.
    function facade(dark) {
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=64;
        const ctx=canvas.getContext('2d');
        ctx.fillStyle=dark?'#375b70':'#d5dfe3';
        ctx.fillRect(0,0,64,64);
        for (let y=0;y<8;y++) for (let x=0;x<8;x++) {
            const k=(x*13+y*5+x*y)%11;
            ctx.fillStyle=dark?(k<3?'#ffd28e':'#1c374b'):(k<6?'#6896b1':'#83adc3');
            ctx.fillRect(x*8,y*8,7,6);
        }
        return ctx.getImageData(0,0,64,64);
    }
    function sky(dark) {
        return {'sky-color':dark?'#102139':'#70b7ed','horizon-color':dark?'#324956':'#f6f6e8',
            'fog-color':dark?'#20323c':'#e5eef3','sky-horizon-blend':0.6,
            'horizon-fog-blend':0.55,'fog-ground-blend':0.32,'atmosphere-blend':0.65};
    }
    function tower([name,x,y,height,floors]) {
        const description=[height?height+' m':'',floors?floors+' tầng':'','OpenStreetMap'].filter(Boolean);
        return {name,point:[x/1e6,y/1e6],address:description.join(' · '),height:height || floors*3};
    }
    function frame(point, zoom, screenHeight, towers) {
        // Leave space above the pin for the skyline. Heights inferred from storeys
        // are used only for framing, never shown as measured heights.
        const scale=Math.max(0.1,Math.cos(point[1]*Math.PI/180));
        let height=0;
        for (const item of towers) {
            const [x,y]=item.point;
            if (Math.abs(y-point[1])>0.00125 || Math.abs(x-point[0])*scale>0.00125) continue;
            if (Math.hypot((x-point[0])*scale,y-point[1])*111320<130) height=Math.max(height,item.height);
        }
        if (height<24) return zoom;
        return Math.min(zoom,Math.max(14.05,Math.log2(78271*scale*screenHeight*(screenHeight<500 ? .24 : .32)/height)));
    }
    function addTowers(style,groups,towers,dark) {
        if (!towers.length) return;
        style.sources.towers={type:'geojson',maxzoom:14,data:{type:'FeatureCollection',
            features:towers.map(({point,name,address,height})=>({type:'Feature',properties:{name,address,height},
                geometry:{type:'Point',coordinates:point}}))}};
        groups.places.push('tower-labels');
        style.layers.push({id:'tower-labels',type:'symbol',source:'towers',minzoom:14,
            layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':12,
                'text-max-width':10,'text-padding':9,'text-anchor':'top','text-offset':[0,0.5],
                'symbol-sort-key':['-',0,['get','height']],
                'text-pitch-alignment':'viewport'},
            paint:{'text-color':dark?'#9cf3e9':'#075748','text-halo-color':dark?'#10262e':'#ffffff',
                'text-halo-width':1.6}});
    }
    function picked(feature) {
        if (!feature || feature.geometry.type!=='Point') return null;
        const f=feature.properties, point=feature.geometry.coordinates.slice(0,2);
        const name=f['name:vi'] || f.name_vi || f.name || f.name_en;
        if (name) return {point,name,address:f.address || 'OpenStreetMap'};
        if (f.housenumber) return {point,name:'Số '+f.housenumber,address:'Số nhà trên OpenStreetMap'};
        return null;
    }
    return {tower,frameBudget,frame,addTowers,defaults,views,camera,detailLayers,visibility,facade,sky,picked};
})();
if (typeof module!=='undefined') module.exports=Relief;
