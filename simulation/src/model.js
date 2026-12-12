/* Geometrischer Prüfstand. x rechts, y vorwärts, z Höhe, Meter & Radiant.
   Erstes direktes Echo an ideal reflektierenden Quadern. */
const RAD = Math.PI / 180, STEP = .1, HEIGHT = 1.6, RADIUS = .14;
const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
const wavAngles = [-60,-30,0,30,60];
function geometry(c){
  return {angles:c.angles||c.failed.map((_,i)=>(i-2)*c.spread),pitches:c.pitches||c.failed.map(()=>0)};
}
const defaults = () => ({
  spread:35, aperture:15, range:400, error:0, failed:[false,false,false,false,false],
  strategy:'min', beams:true
});
function object(x,y,w,d,kind='pillar',h=2.1,base=0,slide=0) {
  return {x,y,x0:x,w,d,h,base,kind,slide};
}
const scenes = [
  {name:'Testhalle', hint:'Statische Ziele mit unterschiedlichen Abständen', objects:()=>[
    object(-3.45,1.08,.72,1.75,'panel'),object(-2.2,3.55,.63,.63),
    object(.08,2.1,1.12,.66,'case',1.93),object(2.84,3.58,1.85,.54,'panel'),
    object(3.1,.83,.54,.54),object(-4.3,4.55,1.3,1.35,'case',1.15),
    object(4.5,4.82,.9,1,'case'),object(4.47,-1.23,.86,.92,'case',.86),
    object(-4.14,-1.36,.9,.9,'case',.82)]},
  {name:'Korridor', hint:'Seitenwände und ein Hindernis im Laufweg',objects:()=>[
    object(-1.35,1.7,.2,7.8,'panel'),object(1.35,1.7,.2,7.8,'panel'),
    object(.04,3.85,.58,.58),object(2.9,1.7,.8,.8,'case'),object(-2.6,2.04,.8,.8,'case')]},
  {name:'Querbewegung',hint:'Ein beweglicher Prüfkörper kreuzt den Blickbereich',objects:()=>[
    object(0,1.97,.64,.65,'mobile',1.91,0,2.92),
    object(-2.6,4,.65,.65),object(2.6,4,.65,.65),object(0,4.9,2.45,.4,'panel')]},
  {name:'Höhenversuch',hint:'Niedrige Kiste, hängende Ziele und ein Pfosten',objects:()=>[
    object(0,1.95,1.2,.72,'case',.75),object(-1.53,2.37,1.04,.46,'panel',.52,1.39),
    object(1.7,2.54,1.2,.52,'panel',.48,2.22),object(3.3,1.31,.45,.45),
    object(-3.1,1.3,.77,.77,'case',1.73)]},
  {name:'Freies Feld',hint:'Eigene Anordnung mit neuen Hindernissen',objects:()=>[]}
];
// Sektorschnitt per Strahlenfächer in einem 3D-Kegel, inkl. Rand.
function intersect(p,v,b) {
  let near=0,far=Infinity;
  for(let i=0;i<3;i++){
    const a=b[i],c=b[i+3];
    if(Math.abs(v[i])<1e-9){ if(p[i]<a || p[i]>c)return Infinity; continue; }
    const t=(a-p[i])/v[i], u=(c-p[i])/v[i];
    near=Math.max(near,Math.min(t,u));far=Math.min(far,Math.max(t,u));
    if(far<near)return Infinity;
  }
  return near;
}
function makeRays(deg) {
  const rays=[[0,1,0]];
  for(let r=1;r<=4;r++){
    let q=r*deg*RAD/8;
    for(let i=0;i<r*8;i++){
      const a=i*Math.PI/(r*4);
      rays.push([Math.cos(a)*Math.sin(q),Math.cos(q),Math.sin(a)*Math.sin(q)]);
    }
  }
  return rays;
}
let cacheA,cacheR;
function sense(player,obs,cfg,random=Math.random) {
  if(cacheA!==cfg.aperture){cacheR=makeRays(cfg.aperture);cacheA=cfg.aperture}
  const boxes=obs.map(o=>[o.x-o.w/2,o.y-o.d/2,o.base,o.x+o.w/2,o.y+o.d/2,o.base+o.h]);
  const {angles,pitches}=geometry(cfg);
  return cfg.failed.map((failed,i)=>{
    const angle=angles[i],theta=player.a+angle*RAD, s=Math.sin(theta),c=Math.cos(theta);
    const pitch=pitches[i]*RAD, cp=Math.cos(pitch),sp=Math.sin(pitch);
    const origin=[player.x+s*RADIUS,player.y+c*RADIUS,HEIGHT];
    let best=Infinity, hit=null,vec=null;
    if(!failed)for(const [x,y,z] of cacheR) {
      const forward=y*cp-z*sp;
      const dir=[x*c+forward*s,forward*c-x*s,y*sp+z*cp];
      for(let j=0;j<boxes.length;j++){
        const d=intersect(origin,dir,boxes[j]);
        if(d<best){best=d;hit=obs[j];vec=dir}
      }
    }
    const valid=best>=.03 && best<=cfg.range/100+1e-8;
    const dist=valid?clamp(Math.round(best*100+cfg.error*(2*random()-1)),3,cfg.range):-1;
    return {i,theta,angle,pitch,origin,dist,failed,hit:valid?hit:null,
      point:valid?origin.map((v,k)=>v+vec[k]*best):null};
  });
}
function decide(values,strategy='min'){
  let selected=-1,score=Infinity;
  values.forEach((v,i)=>{
    if(v<1 || v>400)return;
    // Scale every cost by n-1 rather than dividing. Symmetric ties stay exact.
    const gap=values.length-1;
    const cost=strategy==='front'?v*(gap+Math.abs(2*i-gap)):v;
    if(cost<score){selected=i;score=cost}
  });
  return {id:selected+1,dist:values[selected]??-1};
}
function blocked(x,y,obs,margin=.21) {
  return obs.some(o=>o.base<HEIGHT+.13 && Math.abs(x-o.x)<o.w/2+margin && Math.abs(y-o.y)<o.d/2+margin);
}
function advance(p,dx,dy,obs){
  const x=clamp(p.x+dx,-4.85,4.85), y=clamp(p.y+dy,-2.5,5.5);
  if(!blocked(x,p.y,obs))p.x=x;
  if(!blocked(p.x,y,obs))p.y=y;
}
function seedNoise(seed=79){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function demoPose(t){
  const a=t*Math.PI/10;
  return {x:.26*Math.sin(a),y:.44*(1-Math.cos(2*a)),a:.54*Math.sin(a*2)};
}
function moveObjects(obs,t,p) {
  for(const o of obs)if(o.slide){
    const from=o.x;
    o.x=o.x0+o.slide*Math.sin(t*1.04);
    if(blocked(p.x,p.y,[o]))o.x=from;
  }
}

// Fixed motion and repeatable noise. No USB writes, DOM access or live-scene changes.
function benchmark(config){
  return scenes.map(scene=>{
    const objects=scene.objects(),random=seedNoise(),samples=[];
    let different=0,empty=0;
    for(let n=0;n<200;n++){
      const time=n/10,pose=demoPose(time);
      moveObjects(objects,time,pose);
      const v=sense(pose,objects,config,random).map(r=>r.dist);
      const ref=decide(v),weighted=decide(v,'front');
      if(ref.id!==weighted.id)different++;
      if(!ref.id)empty++;
      samples.push({time,pose,v,ref,weighted});
    }
    return {scene:scene.name,different,empty,samples};
  });
}
