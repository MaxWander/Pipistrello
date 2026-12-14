/* Dependency-free 3D viewport. Orthographic orbit, plan and perspective.
   Camera-space near-plane clipping keeps the helmet view usable inside the hall. */
const MINT='#56ebc7', ORANGE='#ffac61', GREY='#899aa8';
const CHANNELS=['#6aaaff','#5ee1ea','#60e6bc','#b7abff','#f2ca78','#ff85b4','#b0e98f','#d3c7f5','#ef9678'];
function initCanvas(canvas){
  const r=canvas.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
  const w=r.width,h=r.height;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  return {w,h,ctx};
}
class LabView {
  constructor(canvas){
    this.canvas=canvas; this.mode='orbit';this.home();
  }
  home(){this.orbit=-.26;this.tilt=.69;this.zoom=1}
  camera(p){
    this.p=p;
    this.fp=this.mode==='eye';this.plan=this.mode==='map';
    const a=this.plan?0:p.a+(this.fp?0:this.orbit);
    this.c=Math.cos(a); this.s=Math.sin(a);
    this.si=this.plan?1:Math.sin(this.tilt);this.co=this.plan?0:Math.cos(this.tilt);
    this.scale=Math.min(this.w/10.25,this.h/(this.plan?7.5:5.95))*this.zoom;
    this.cx=this.w*(this.plan||this.fp?.5:.48);
    this.cy=this.h*(this.plan?.653:this.fp?.54:.64);
    this.lens=this.w*.54;
  }
  cam([x,y,z]){
    x-=this.p.x;y-=this.p.y;
    return [x*this.c-y*this.s,x*this.s+y*this.c,z-HEIGHT];
  }
  project([u,v,z]){
    const f=this.fp?this.lens/Math.max(.052,v):this.scale;
    return [this.cx+f*u,this.cy-f*(this.fp?z:v*this.si+z*this.co)];
  }
  at(pos){return this.project(this.cam(pos))}
  world(x,y,z){
    const u=(x-this.cx)/this.scale, v=((this.cy-y)/this.scale-(z-HEIGHT)*this.co)/this.si;
    return [this.p.x+u*this.c+v*this.s,this.p.y-u*this.s+v*this.c];
  }
  path(vertices,fill,stroke,width=1,closed=true){
    if(vertices.length<2)return;
    const c=this.ctx;c.beginPath();c.moveTo(...vertices[0]);
    for(let i=1;i<vertices.length;i++)c.lineTo(...vertices[i]);
    if(closed)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  polygon(verts,fill,stroke,width=1,closed=true) {
    let v=verts.map(i=>this.cam(i));
    if(this.fp){
      const cut=.052,out=[];
      for(let i=0;i<v.length;i++){
        const a=v[i],b=v[(i+1)%v.length];
        if(a[1]>=cut)out.push(a);
        if((a[1]>=cut)!==(b[1]>=cut)){
          const t=(cut-a[1])/(b[1]-a[1]);
          out.push([a[0]+t*(b[0]-a[0]),cut,a[2]+t*(b[2]-a[2])]);
        }
        if(!closed && v.length===2 && i===0){if(b[1]>=cut)out.push(b);break}
      }
      v=out;
    }
    this.path(v.map(i=>this.project(i)),fill,stroke,width,closed);
  }
  line(a,b,k,w=1){this.polygon([a,b],null,k,w,false)}
  dot(pt,r,fill,line=null,w=1){
    const c=this.ctx;c.beginPath();c.arc(...pt,r,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  }
  ring(x,y,z,r,fill,stroke,width=1){
    const pts=[];
    for(let i=0;i<48;i++){
      const a=i/24*Math.PI;pts.push([x+r*Math.sin(a),y+r*Math.cos(a),z]);
    }
    this.polygon(pts,fill,stroke,width);
  }
  halo(x,y,r,color){
    const c=this.ctx,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    this.dot([x,y],r,g);
  }
  floor(obs) {
    const {w,h,ctx:c}=this;
    const grad=c.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#111f2f'); grad.addColorStop(.58,'#1c3243'); grad.addColorStop(1,'#0c1826');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    if(this.fp){
      c.fillStyle='#192c3c';c.fillRect(0,this.cy,w,h-this.cy);
      c.fillStyle='#31495a'; c.fillRect(0,this.cy,w,1);
    }
    const grid=(i)=>i%2===0?'#84b5cd30':'#84b5cd13';
    for(let i=-22;i<=22;i++){
      this.line([i/2,-11,0],[i/2,11,0],grid(i));
      this.line([-11,i/2,0],[11,i/2,0],grid(i));
    }
    if(!this.fp)for(let i=-6;i<=6;i++)for(let j=-5;j<=8;j++){
      this.dot(this.at([i,j,0]),1,'#8fbad354');
    }
    const bounds=[[-5,-2.7,0],[-5,5.7,0],[5,5.7,0],[5,-2.7,0]];
    this.polygon(bounds,'#0e33421c','#8ab7ce5c',2);
    c.setLineDash([6,7]);this.polygon(bounds.map(([x,y,z])=>[.98*x,y*.97,z]),null,'#8ab7ce44');c.setLineDash([]);
    for(const o of obs){
      const x=o.x,y=o.y,a=o.w*.5,b=o.d*.5;
      for(let n=4;n>=0;n--){
        const q=n*.055,V=[[x-a-q,y-b-q,0],[x+a+q,y-b-q,0],[x+a+q,y+b+q,0],[x-a-q,y+b+q,0]];
        this.polygon(V,'#03091526');
      }
      if(o.slide){
        c.setLineDash([4,6]);this.line([o.x0-o.slide,y,.01],[o.x0+o.slide,y,.01],'#90d8f6',2);c.setLineDash([]);
      }
    }
  }
  // Draw only the visible side faces of each convex solid.
  box(o,focus,chosen) {
    const {x,y,w,d,h,kind}=o,z=o.base,H=z+h,k=focus?ORANGE:chosen?MINT:'#93b5c8';
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,y+j*d/2]);
    const cap=pts.map(([u,v])=>[u,v,H]);
    const dark=kind==='panel',post=kind==='pillar'||kind==='mobile';
    const edge=chosen?MINT:focus?'#ffbc80':'#90aec382';
    if(z>0){
      this.ctx.setLineDash([2,5]);for(const [a,b] of pts)this.line([a,b,0],[a,b,z],'#adc7da55');this.ctx.setLineDash([]);
    }
    if(this.fp && HEIGHT<z)this.polygon(pts.map(p=>[...p,z]),'#314456',edge);
    if(!this.plan)for(let i=0;i<4;i++){
      const a=pts[i],b=pts[(i+1)%4],U=b[0]-a[0],V=b[1]-a[1];
      if(this.fp?((this.p.x-a[0])*V-(this.p.y-a[1])*U<=0):(V*this.s-U*this.c>=0))continue;
      const pt=(u,v)=>[a[0]+U*u,a[1]+V*u,z+v*h];
      const band=(l,r,b,t,f,s=null)=>this.polygon([pt(l,b),pt(r,b),pt(r,t),pt(l,t)],f,s);
      const side=i%2===1;
      const color=side?(dark?'#243a50':post?'#374d60':'#41576b'):(dark?'#39546a':post?'#577084':'#5e778c');
      band(0,1,0,1,color,edge);
      band(0,1,0,.065,'#192c3d');band(0,1,.065,.08,'#9cc1d147');
      if(post){
        band(.16,.84,.115,.96,'#162a394a');
        band(.45,.55,.13,.68,'#0716235c');
        band(0,1,.74,.85,'#112435');band(0,1,.76,.82,kind==='mobile'?'#ffac61':'#78dccf');
        band(.06,.94,.93,.95,'#223645');
      }else if(dark){
        const n=Math.max(1,Math.floor(Math.hypot(U,V)/.44));
        for(let j=1;j<n;j++)band(j/n-.006,j/n+.006,.08,1,'#172e4099');
        band(0,1,.835,.86,'#133247');band(.07,.93,.85,.859,'#89bacc');
        for(let j=0;j<n;j++)band((j+.12)/n,(j+.18)/n,.17,.22,'#1c3041');
      }else{
        band(.07,.93,.13,.69,'#1d334654','#b8e4ff40');
        band(.11,.89,.16,.66,'#102a3c30');band(0,1,.89,.93,'#203c50');
        band(.07,.15,.025,.995,'#152c419e');band(.85,.93,.025,.995,'#152c419e');
        band(.19,.81,.74,.82,'#1d3043');band(.23,.48,.765,.8,k);
        for(let j=0;j<3;j++)band(.61+j*.05,.635+j*.05,.76,.805,'#afc9df');
        band(0,1,.97,1,'#a1b7c8');
      }
      if(focus)band(0,1,0,1,'#ed98411c',edge);
    }
    if(!this.fp||H<HEIGHT){
      const inner=(f)=>cap.map(([u,v])=>[x+(u-x)*f,y+(v-y)*f,H]);
      this.polygon(cap,dark?'#6c879c':post?'#a4bfcd':'#91aabc',edge,1.3);
      this.polygon(inner(.83),dark?'#4c687d':'#6d879b','#30485f99');
      if(post)this.polygon(inner(.54),focus?ORANGE:'#395369');
      if(!post&&!dark){
        for(let f of [-.36,.36])this.line([x+w*f,y-d/2,H],[x+w*f,y+d/2,H],'#344c62',Math.max(1,this.scale*.07));
        for(let j=-2;j<3;j++)this.line([x-.12*w,y+d*j*.08,H],[x+.12*w,y+d*j*.08,H],'#385268',1.2);
      }
      if(focus||chosen)this.polygon(cap,focus?'#ffaa4b49':'#6effdf44',k,1.7);
    }
    if(!this.fp){
      const poly=[...cap,...pts.map(p=>[...p,z])].map(p=>this.at(p));
      this.targets.push({o,x:Math.min(...poly.map(p=>p[0])),X:Math.max(...poly.map(p=>p[0])),
        y:Math.min(...poly.map(p=>p[1])),Y:Math.max(...poly.map(p=>p[1]))});
    }
  }
  beam(r,active,cfg){
    if(r.failed || this.fp || !cfg.beams)return;
    const c=this.ctx,k=active?ORANGE:MINT,n=r.point?Math.hypot(...r.point.map((a,i)=>a-r.origin[i])):cfg.range/100;
    const ray=(a,l=n)=>{
      const dx=l*Math.sin(a),dy=l*Math.cos(a)*Math.cos(r.pitch);
      return [r.origin[0]+dx*Math.cos(r.theta)+dy*Math.sin(r.theta),
        r.origin[1]+dy*Math.cos(r.theta)-dx*Math.sin(r.theta),HEIGHT+l*Math.cos(a)*Math.sin(r.pitch)];
    };
    const half=cfg.aperture*RAD/2;
    const arc=l=>Array.from({length:15},(_,j)=>ray(half*(j/7-1),l));
    const a=this.at(r.origin),b=this.at(ray(0));
    const g=c.createLinearGradient(...a,...b);
    g.addColorStop(0,k+'80');g.addColorStop(1,k+(active?'3a':r.hit?'29':'0d'));
    this.polygon([r.origin,...arc(n)],g,k+(r.hit?'a3':'55'),1);
    for(let d=.5;d<n;d+=.5)this.polygon(arc(d),null,k+'50',.85,false);
    c.setLineDash(r.hit?[5,4]:[2,5]);this.line(r.origin,r.point||ray(0),k+(r.hit?'ee':'70'),active?2:1.2);c.setLineDash([]);
    if(r.hit){
      const p=this.at(r.point);
      this.halo(...p,active?26:15,k+'8c');this.dot(p,active?5:3.4,k,'#ffffff',1.1);
    }
    if(active && n>.82){
      const [x,y]=this.at(ray(0,n*.61));
      this.tag(x,y-12,'S'+(r.i+1)+' · '+r.dist+' cm',ORANGE,'#291c13');
    }
  }
  tag(x,y,t,k,fg){
    const c=this.ctx;c.font='bold 11px Consolas, monospace';c.textAlign='center';
    const w=c.measureText(t).width+14;
    c.fillStyle=k;c.beginPath();c.roundRect(x-w/2,y-11,w,21,5);c.fill();
    c.fillStyle=fg;c.fillText(t,x,y+3);
  }
  helmet(readings,selected){
    const {p,ctx:c}=this,X=p.x,Y=p.y,H=HEIGHT;
    if(this.fp){
      this.line2([this.cx-9,this.cy],[this.cx+9,this.cy],'#fff9');
      this.line2([this.cx,this.cy-9],[this.cx,this.cy+9],'#fff9');
      return;
    }
    const q=(dx,dy,z)=>[X+dx*Math.cos(p.a)+dy*Math.sin(p.a),Y+dy*Math.cos(p.a)-dx*Math.sin(p.a),H+z];
    const ring=(r,z,f,k,w)=>this.ring(X,Y,H+z,r,f,k,w);
    const center=this.at([X,Y,H]);
    this.halo(...center,this.scale*.94,'#0bf2ce4a');
    ring(.47,-.15,'#142d3bc7','#73eacc80',1.4);
    ring(.385,-.11,'#08151e','#65dec9',1.5);
    for(let j=0;j<=6;j++)ring(.337,-.075+j*.022,'#1c3042',j===3?'#7b9cad':'#0d1926',1.2);
    ring(.33,.07,'#a7c7d7','#dbeff6',1.2);
    ring(.265,.074,'#253b4c','#0c1a28',2);
    for(let k of [-1,1])this.line(q(.25*k,0,.08),q(.09*k,0,.25),'#8facc2',this.scale*.054);
    this.polygon([q(-.157,-.15,.22),q(.157,-.15,.22),q(.157,.13,.22),q(-.157,.13,.22)],'#132536','#7a96a9',1.3);
    this.polygon([q(-.074,-.07,.23),q(0,.082,.23),q(.074,-.07,.23),q(0,-.032,.23)],MINT);
    for(const r of readings){
      const v=a=>[X+.34*Math.sin(r.theta+a),Y+.34*Math.cos(r.theta+a),H+.07];
      const k=r.failed?'#ff6576':selected===r.i+1?ORANGE:MINT;
      this.line(v(-.18),v(.18),'#0a1a2a',this.scale*.137);
      for(const a of [-.09,.09])this.dot(this.at(v(a)),this.scale*.028,k,'#b5d2e0',.7);
    }
  }
  line2(a,b,k){this.path([a,b],null,k,1,false)}
  pick(x,y){return this.targets.slice().reverse().find(t=>x>=t.x-4&&x<=t.X+4&&y>=t.y-4&&y<=t.Y+4)?.o}
  draw(p,obs,readings,selected,cfg,chosen) {
    Object.assign(this,initCanvas(this.canvas)); this.camera(p);this.targets=[];
    const {ctx:c,w,h}=this;c.lineJoin='round';this.floor(obs);
    if(!this.fp){
      this.ring(p.x,p.y,.01,.41,'#05141c92','#81cfcb65');
      c.setLineDash([3,5]);this.line([p.x,p.y,.01],[p.x,p.y,HEIGHT],'#86c7cb75');c.setLineDash([]);
    }
    const depth=o=>this.fp?Math.hypot(o.x-p.x,o.y-p.y):this.cam([o.x,o.y,0])[1];
    const sorted=obs.slice().sort((a,b)=>depth(b)-depth(a));
    const active=readings[selected-1];
    for(const o of sorted)this.box(o,o===active?.hit,chosen===o);
    for(const r of readings)if(r!==active)this.beam(r,false,cfg);
    if(active)this.beam(active,true,cfg);
    this.helmet(readings,selected);
    const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.28,w/2,h/2,Math.max(w,h)*.66);
    v.addColorStop(0,'#040d1800');v.addColorStop(1,'#040d187a');c.fillStyle=v;c.fillRect(0,0,w,h);
    if(!this.fp){
      c.font='11px Consolas,monospace';c.textAlign='center';c.fillStyle='#adc4d2';
      const x=24,y=h-22,l=this.scale;
      this.path([[x,y-4],[x,y],[x+l,y],[x+l,y-4]],null,'#adc4d2',1,false);c.fillText('1 m',x+l/2,y-7);
    }
  }
}
