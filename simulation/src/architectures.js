/* Six design alternatives. Coverage is a geometric property of a sampled
   target set, not a probability that the real helmet will recognise an object.
   Pure JS, depends on coverageAt() from optimizer.js. */
const Study = (() => {
  const rad = Math.PI / 180;
  const radius = .10, offset = .14;
  // Typical CORNER distances, DS13754 rev.13, table 20. Use uniform caps as
  // sensitivity scenarios only. The manufacturer's test fills the whole FoV.
  const profiles = [
    {id:'whiteDark', label:'Weiß · 0 klx', cap:3.10},
    {id:'grayDark', label:'Grau · 0 klx', cap:1.10},
    {id:'whiteLight', label:'Weiß · 5 klx', cap:1.00},
    {id:'grayLight', label:'Grau · 5 klx', cap:.65}
  ];
  // Freeze the previously selected designs before sampling new target sets.
  const us5 = {angles:[-70,-35,0,35,70],pitches:[0,0,0,0,0]};
  const us7 = {angles:[-62,-42,-22,0,18,41,63],pitches:[-13,-4,-13,0,-10,-6,-13]};
  const us9 = {angles:[-66,-49,-33,-17,0,18,35,50,65],pitches:[1,-14,-1,-14,0,-11,-1,-14,-4]};
  const variants = [
    {id:'us5',name:'5 × Ultraschall',us:us5,tof:[]},
    {id:'us7',name:'7 × Ultraschall',us:us7,tof:[]},
    {id:'us9',name:'9 × Ultraschall',us:us9,tof:[]},
    {id:'fusion',name:'5 × US + 1 × ToF',us:us5,tof:[0]},
    {id:'tof3',name:'3 × ToF',tof:[-45,0,45]},
    {id:'vision',name:'5 × US + ToF + Kamera',us:us5,tof:[0],camera:true}
  ];
  function targets(seed=2026, minElevation=-22) {
    // Stratified by angle and range, independent of the optimiser's split.
    let state=seed>>>0;
    const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
    const out=[];
    for(let i=0;i<100;i++)for(let j=0;j<20;j++)for(let k=0;k<6;k++){
      out.push({az:-75+1.5*(i+random()),el:minElevation+1.6*(j+random()),d:.4+.6*(k+random())});
    }
    return out;
  }
  function local(target, yaw) {
    const a=rad*(target.az-yaw),e=rad*target.el,d=target.d;
    return [d*Math.cos(e)*Math.sin(a),d*Math.cos(e)*Math.cos(a)-offset,d*Math.sin(e)];
  }
  const slope=Math.tan(22.5*rad);
  // One centre ray per tile. The diagonal sampling pattern matters at long range.
  const zoneRays=Array.from({length:64},(_,i)=>{
    const x=(2*(i%8)+1-8)*slope/8, z=(2*Math.floor(i/8)+1-8)*slope/8;
    const len=Math.hypot(x,1,z);return [x/len,1/len,z/len];
  });
  function tofHit(target,yaw,cap,mode){
    let [x,y,z]=local(target,yaw);
    const d2=x*x+y*y+z*z;
    if(y<=0 || d2>(cap+radius)**2)return false;
    function contact(projection){
      const t=Math.max(.02,Math.min(cap,projection));
      return d2-2*t*projection+t*t<=radius**2+1e-12;
    }
    if(mode==='rays'){
      for(const q of zoneRays)if(contact(x*q[0]+y*q[1]+z*q[2]))return true;
      return false;
    }
    // Continuous square FoV: closest direction is inside, on an edge, or at a corner.
    const u=Math.max(Math.abs(x),Math.abs(z)), v=Math.min(Math.abs(x),Math.abs(z));
    if(u<=y*slope)return contact(Math.sqrt(d2));
    const other=Math.min(slope,v*(1+slope*slope)/(y+u*slope));
    return contact((y+u*slope+v*other)/Math.hypot(1,slope,other));
  }
  function inImage(target,camFov=60,width=640,minPixels=16){
    const [x,y,z]=local(target,0);
    if(y<=0)return false;
    const focal=width/(2*Math.tan(camFov*rad/2));
    return Math.abs(focal*x/y)<=width/2 && Math.abs(focal*z/y)<=width*3/8 &&
      2*radius*focal/y>=minPixels;
  }
  function directionMasks(t,cap,mode,usRange){
    const options={range:usRange,aperture:15};
    // Reuse a shared layout by identity. Module numbering follows each
    // variant's ultrasound channels first, then its ToF channels in order.
    const masks=new Map(), optical=new Map();
    return variants.map(({us:layout,tof})=>{
      let mask=0;
      const count=layout?.angles.length??0;
      if(count+tof.length>31)throw new RangeError('Maximal 31 Distanzmodule');
      if(layout && !masks.has(layout)){
        for(let i=0;i<count;i++){
          const one={angles:[layout.angles[i]],pitches:[layout.pitches[i]]};
          if(coverageAt(t.az,t.el,t.d,one,options))mask|=1<<i;
        }
        masks.set(layout,mask);
      }
      mask=masks.get(layout)??0;
      for(const [i,yaw] of tof.entries()){
        if(!optical.has(yaw))optical.set(yaw,tofHit(t,yaw,cap,mode));
        if(optical.get(yaw))mask|=1<<(count+i);
      }
      return mask;
    });
  }
  function evaluate({profile='grayDark',mode='rays',usRange=400,camFov=60,width=640,
    minPixels=16,seed=2026,minElevation=-22}={}) {
    const selected=profiles.find(p=>p.id===profile);
    if(!selected||!['rays','field'].includes(mode)||![100,200,300,400].includes(usRange)||
      ![60,90].includes(camFov)||![320,640,1600].includes(width)||![8,16,32].includes(minPixels)||
      !Number.isInteger(seed)||![-22,-16,-10].includes(minElevation))throw new RangeError('Ungültiges Vergleichsprofil');
    const sample=targets(seed,minElevation);
    const rows=variants.map(v=>({
      ...v, count:0,frontN:0,nearN:0,farN:0,overlap:0,visible:0,joint:0,
      losses:Array((v.us?.angles.length||0)+v.tof.length).fill(0)
    }));
    let front=0,near=0,far=0;
    for(const t of sample){
      const f=Math.abs(t.az)<=25,n=t.d<=1.5,d=t.d>=3;
      front+=+f;near+=+n;far+=+d;
      const masks=directionMasks(t,selected.cap,mode,usRange);
      const camera=inImage(t,camFov,width,minPixels);
      for(let i=0;i<rows.length;i++){
        const r=rows[i],m=masks[i];
        if(camera&&r.camera)r.visible++;
        if(!m)continue;
        r.count++;r.frontN+=+f;r.nearN+=+n;r.farN+=+d;
        if(camera&&r.camera)r.joint++;
        if(m&(m-1))r.overlap++;
        else r.losses[31-Math.clz32(m)]++;
      }
    }
    const total=sample.length;
    for(const r of rows){
      const lost=Math.max(...r.losses);
      Object.assign(r,{
        coverage:100*r.count/total, front:100*r.frontN/front,near:100*r.nearN/near,
        far:100*r.farN/far,worst:100*(r.count-lost)/total,failedModule:r.losses.indexOf(lost)+1,
        redundant:100*r.overlap/total,image:r.camera?100*r.visible/total:null,
        coVisible:r.camera?100*r.joint/total:null
      });
    }
    return {selected,mode,usRange,camFov,width,minPixels,seed,minElevation,total,front,near,far,rows};
  }
  function csv(studies){
    const decimal=v=>v==null?'':v.toFixed(5).replace('.',',');
    const head='seed;zielzahl;min_elevation_grad;profil;tof_limit_cm;tof_modell;us_limit_cm;variante;azimut_us;neigung_us;azimut_tof;distanzmodule;treffer;gesamt_pct;front_pct;nah_pct;fern_pct;ausfall_pct;kritisches_modul;mehrfach_pct;bildbreite_px;hfov_grad;min_px;bild_pct;bild_und_distanz_pct;front_ziele;nah_ziele;fern_ziele';
    const rows=studies.flatMap(s=>s.rows.map(r=>[
      s.seed,s.total,s.minElevation,s.selected.id,Math.round(s.selected.cap*100),s.mode,s.usRange,r.id,
      r.us?.angles.join('|')??'',r.us?.pitches.join('|')??'',r.tof.join('|'),r.losses.length,r.count,
      ...[r.coverage,r.front,r.near,r.far,r.worst].map(decimal),r.failedModule,decimal(r.redundant),
      ...(r.camera?[s.width,s.camFov,s.minPixels]:['','','']),decimal(r.image),decimal(r.coVisible),
      s.front,s.near,s.far
    ]));
    return {head,rows};
  }
  function sweep(options={}){
    return ['rays','field'].flatMap(mode=>profiles.map(p=>evaluate({...options,profile:p.id,mode})));
  }
  return {variants,profiles,targets,local,tofHit,inImage,directionMasks,evaluate,sweep,csv};
})();
