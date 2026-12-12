const $=id=>document.getElementById(id);
const paths={
  opt:'M12 2v3M5 5l2 2m12-2-2 2M2 12h3m14 0h3M5 19l2-2m10 0 2 2m-7 0v3M12 7l1.6 3.4L17 12l-3.4 1.6L12 17l-1.6-3.4L7 12l3.4-1.6z',
  cube:'M12 2 2 7.5v10L12 23l10-5.5v-10z M2 7.5 12 13l10-5.5M12 13v10',
  usb:'M12 19V2m-3 3 3-3 3 3M5 10v3l7 4m7-8v2l-7 4M19 6h2v3h-4V6z M5 7a1.5 1.5 0 1 1-.01 0M12 18a2 2 0 1 1-.01 0',
  help:'M12 2a10 10 0 1 1-.01 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.5',
  down:'m6 9 6 6 6-6',play:'M6 4v16l13-8z',pause:'M7 5h2v14H7zM15 5h2v14h-2z',
  step:'M4 5v14l11-7zM19 5v14',reset:'M4 10a8.5 8.5 0 1 1 1.5 7M4 4v6h6',
  route:'M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10M4.5 3.5a2.5 2.5 0 1 1-.01 0M19.5 15.5a2.5 2.5 0 1 1-.01 0',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  addBox:'M14 3 12 2 2 7v11l10 5 10-5v-6 M2 7l10 5 3-1.5M12 12v11 M19 2v7m-3.5-3.5h7',
  layers:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  target:'M12 4a8 8 0 1 1-.01 0 M12 1v6m0 10v6M1 12h6m10 0h6M12 11v2',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  trash:'M3 6h18M10 3h4M6 6l1 15h10l1-15M10 10v7m4-7v7',
  close:'M6 6l12 12M6 18 18 6',
  move:'M2 12h20M12 2v20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
  game:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2 M6 9h.4m3 0h.4m3.3 0h.4m3.2 0h.4M6 12h.4m3 0h.4m3.3 0h.4m3.2 0h.4M8 15h8',
  pulse:'M1 12h6l3-9 4 18 3-9h6',
  save:'M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5',
  radar:'M21 10a9 9 0 1 1-7-7M17 11a5 5 0 1 1-5-4M12 12l9-9M12 11a1 1 0 1 1-.01 0',
  sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M8.5 4.5a2.5 2.5 0 1 1-.01 0M15.5 14.5a2.5 2.5 0 1 1-.01 0',
  fault:'M3 12h4l2-6 4 12 2-6h6M3 5v14m18-14v14'
};
function icon(id,size=17){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon,e.tagName==='I'?19:16)));
function label(id,k,t){$(id).innerHTML=icon(k,16)+t}
const dec=(n,d=2)=>n.toFixed(d).replace('.',',');
const names=['Links','Halblinks','Mitte','Halbrechts','Rechts'];
const view=new LabView($('world'));
let cfg=defaults(),scene=0,obs=[],p,t=0,run=true,auto=false,autoStart=0,noise,readings,choice;
let log=[],usbLog=[],chosen=null,placing=false,drag=null,dirty=true;
let acc=0,held=new Set(),timer=0,frameTime=0;
function message(s,ms=2450){
  clearTimeout(timer);$('hint').textContent=s;$('hint').hidden=!s;
  if(ms)timer=setTimeout(()=>$('hint').hidden=true,ms)
}
function showPanel(key,title){
  held.clear();drag=null;
  for(const s of $('modal').querySelectorAll('section'))s.hidden=s.id!==key;
  $('modal').classList.toggle('wide',['optimizer','testStand','study'].includes(key));
  $('modalTitle').textContent=title;if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
}
$('help').onclick=()=>showPanel('info','Pipistrello · Modell & Bedienung');
$('errors').onclick=()=>showPanel('faultPanel','Messfehler & Ausfälle');
$('keys').onclick=()=>showPanel('guide','Steuerung');
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')) {
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)e.target.close();
}};
$('showTouch').onclick=()=>{$('touch').hidden=!$('touch').hidden;$('modal').close()};
if(window.matchMedia('(pointer:coarse),(max-width:650px)').matches)$('touch').hidden=false;
let usbErrors=0,usbTotal=0;
const hil=new HilLink((state,s)=>{
  $('portState').textContent=s;
  $('connect').disabled=state==='connecting';
  $('usb').classList.toggle('on',state==='ready');
  $('usb').title=s;
  $('usbShort').textContent=s;
  updateRigControls();
  label('connect','usb',hil.session?'Trennen':'Port wählen');
  $('boardAudio').disabled=!hil.session&&!$('boardAudio').checked;
  if(state!=='ready')$('boardEcho').hidden=true;
  if(state==='idle'||state==='error'||state==='waiting'){
    $('hwResult').textContent=$('roundTrip').textContent='—';
  }
  if(state==='error')message(s);
},r=>{
  usbTotal++;if(!r.match)usbErrors++;
  $('hwResult').textContent=r.id?'S'+r.id+' · '+r.dist+' cm':'Kein Echo';
  $('roundTrip').textContent=dec(r.ms,1)+' ms';
  $('mismatch').textContent=usbErrors+' / '+usbTotal;
  showBoardEcho(r);
  $('results').disabled=false;
  usbLog.push([r.seq,...r.distances,r.expectedId,r.expectedDist,r.id,r.dist,Number(r.match),dec(r.ms)]);
  if(usbLog.length>12000)usbLog.shift();
});
function download(name,head,rows){
  const blob=new Blob(['\ufeff'+head+'\r\n'+rows.map(v=>v.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const el=document.createElement('a'); el.href=URL.createObjectURL(blob);el.download='Pipistrello_'+name+'.csv';el.click();
  setTimeout(()=>URL.revokeObjectURL(el.href),5000);
}
$('compare').onclick=()=>{
  const c={...cfg,failed:cfg.failed.slice()},runs=benchmark(c);
  const sum=k=>runs.reduce((total,row)=>total+row[k],0);
  $('summary').textContent=c.range+' cm · '+c.aperture+'° Kegel · '+(c.angles?'individuell':c.spread+'° Abstand')+' · ±'+c.error+' cm · '+c.failed.filter(b=>!b).length+' aktiv';
  $('totals').innerHTML='<div>Messzyklen<strong>'+runs.length*200+'</strong></div><div>Abweichungen<strong>'+sum('different')+'</strong></div><div>Ohne Echo<strong>'+sum('empty')+'</strong></div>';
  $('matrix').innerHTML='<table><tr><th>Szene</th><th>Abweichungen</th><th>Ohne Echo</th></tr>'+
    runs.map(row=>'<tr><td>'+row.scene+'</td><td>'+row.different+' / 200</td><td>'+row.empty+' / 200</td></tr>').join('')+'</table>';
  $('batchCSV').onclick=()=>download('Vergleich','szene;zeit_s;x_m;y_m;winkel_grad;'+sensorHead(c)+';minimum_id;minimum_cm;frontal_id;frontal_cm;abstand_grad;kegel_grad;reichweite_cm;fehler_cm;ausfallmaske;azimut_grad;neigung_grad',
    runs.flatMap(row=>row.samples.map(({time,pose,v,ref,weighted})=>[row.scene,dec(time,1),dec(pose.x,3),dec(pose.y,3),dec(pose.a/RAD),...v,ref.id,ref.dist,weighted.id,weighted.dist,c.angles?'':c.spread,c.aperture,c.range,c.error,'S'+c.failed.map(Number).join(''),...angleFields(c)])));
  showPanel('comparison','Vergleich · Minimum und Frontalgewichtung')
};
$('results').onclick=()=>download('USB','seq;s1_cm;s2_cm;s3_cm;s4_cm;s5_cm;ref_id;ref_cm;board_id;board_cm;gleich;usb_ms',usbLog);
function sensorHead(c){return c.failed.map((_,i)=>'s'+(i+1)+'_cm').join(';')}
function angleFields(c){const g=geometry(c);return [g.angles,g.pitches].map(v=>v.map(a=>dec(a,3)).join('|'))}
$('csv').onclick=()=>download('Messreihe','szene;zeit_s;x_m;y_m;winkel_grad;'+sensorHead(cfg)+';wahl_id;wahl_cm;minimum_id;frontal_id;strategie;abstand_grad;kegel_grad;reichweite_cm;fehler_cm;ausfallmaske;testfahrt;azimut_grad;neigung_grad',log.map(l=>l.row));
// One short spatial tone per interval. Synthetic approximation of the five WAV azimuths.
let audio=null,nextTone=0;
$('sound').onclick=async()=>{
  try{
    if(!audio)audio=new AudioContext();
    if($('sound').classList.contains('on'))await audio.suspend();
    else await audio.resume();
    const on=audio.state==='running';$('sound').classList.toggle('on',on);label('sound',on?'volume':'mute',on?'Ton an':'Ton aus');nextTone=0;
  }catch{message('Tonausgabe in diesem Browser nicht verfügbar.')}
};
function beep(source=choice){
  if(!audio||audio.state!=='running'||!source.id||audio.currentTime<nextTone)return;
  const a=(cfg.angles||wavAngles)[source.id-1]*RAD,now=audio.currentTime;
  const pan=audio.createPanner(),osc=audio.createOscillator(),gain=audio.createGain();
  const tilt=readings[source.id-1].pitch;
  pan.panningModel='HRTF';pan.positionX.value=Math.sin(a)*Math.cos(tilt);pan.positionZ.value=-Math.cos(a)*Math.cos(tilt);pan.positionY.value=Math.sin(tilt);
  osc.frequency.value=443;osc.connect(gain);gain.connect(pan);pan.connect(audio.destination);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.09*(1-source.dist/400),now+.012);
  gain.gain.linearRampToValueAtTime(0,now+.128);osc.start(now);osc.stop(now+.13);nextTone=now+1;
}
function plot(){
  const {w,h,ctx:c}=initCanvas($('plot'));if(w<50||h<38)return;
  const L=39,T=10,R=w-10,B=h-22;
  const end=Math.max(15,t),x=s=>L+(s-end+15)/15*(R-L),y=d=>B-d/400*(B-T);
  c.textAlign='right';c.font='11px Consolas, monospace';c.fillStyle='#849ab0';c.lineWidth=1;
  for(let i=0;i<=4;i+=h<125?2:1){
    c.fillText(i+' m',L-9,y(i*100)+3);
    c.fillStyle='#253444';c.fillRect(L,y(i*100),R-L,1);c.fillStyle='#849ab0';
  }
  for(let i=0;i<=5;i++){
    const xx=L+(R-L)*i/5;
    c.textAlign=i===0?'left':i===5?'right':'center';c.fillText(dec(end-15+i*3,end%1===0?0:1)+' s',xx,B+17);
    c.fillStyle='#1f2c3b';c.fillRect(xx,T,1,B-T);c.fillStyle='#849ab0';
  }
  for(let i=0;i<cfg.failed.length;i++){
    let pen=false,last=null;
    c.lineWidth=1.75;c.strokeStyle=CHANNELS[i];c.beginPath();
    for(let n=Math.max(0,log.length-151);n<log.length;n++){
      const l=log[n],d=l.v[i];if(d<0||l.t<end-15-.0001){pen=false;continue}
      const a=x(l.t),b=y(d);if(pen)c.lineTo(a,b);else c.moveTo(a,b);pen=true;last=[a,b];
    }
    c.stroke();if(last&&pen){c.fillStyle=CHANNELS[i];c.beginPath();c.arc(...last,3,0,Math.PI*2);c.fill()}
  }
}
function initControls(){
  $('scene').innerHTML=scenes.map((s,i)=>'<option value="'+i+'">'+s.name+'</option>').join('');
  $('scene').onchange=e=>{scene=+e.target.value;reset();message(scenes[scene].hint)};
  initSensors();
  for(const [key,text,min,max,step] of [['range','Reichweite',50,400,10],['aperture','Öffnungswinkel',4,50,1],['spread','Sensorabstand',15,45,1],['error','Messstreuung',0,40,1]]){
    const l=document.createElement('label');l.className='range';
    l.innerHTML='<span class="row">'+text+'<output id="'+key+'Val"></output></span><input id="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'">';
    $(key==='error'?'noise':'sliders').append(l);
    $(key).oninput=e=>{cfg[key]=+e.target.value;sync();measure()};
  }
  $('strategy').onchange=e=>{cfg.strategy=e.target.value;sync();measure()};
  $('defaults').onclick=()=>{if(cfg.angles)log=[];cfg=defaults();initSensors();sync();measure();message('Modellparameter zurückgesetzt')};
  $('clearFaults').onclick=()=>{cfg.failed.fill(false);cfg.error=0;sync();measure()};
}
function initSensors(){
  $('sensors').replaceChildren();$('switches').replaceChildren();
  for(let i=0;i<cfg.failed.length;i++){
    const s=document.createElement('button');s.className='sensor';s.title='Sensor '+(i+1)+' aus- oder einschalten';
    s.innerHTML='<b style="color:'+CHANNELS[i]+'">S'+(i+1)+'</b><span></span><span class="track"><i></i></span><span></span>';
    $('sensors').append(s);
    const b=document.createElement('button');$('switches').append(b);
    b.onclick=s.onclick=()=>{cfg.failed[i]=!cfg.failed[i];sync();measure()};
  }
}
function sync(){
  for(const key of ['range','aperture','spread','error']){
    const input=$(key);input.value=cfg[key];input.style.setProperty('--percent',100*(cfg[key]-input.min)/(input.max-input.min)+'%');
    const text=key==='range'?dec(cfg[key]/100)+' m':key==='error'?'±'+cfg.error+' cm':cfg[key]+'°';
    $(key+'Val').textContent=text;input.setAttribute('aria-valuetext',text);
  }
  $('strategy').value=cfg.strategy;
  $('metric').textContent=cfg.strategy==='min'?'Nächstes Echo':'Gewähltes Echo';
  let n=0;
  cfg.failed.forEach((v,i)=>{
    const b=$('switches').children[i];b.classList.toggle('on',!v);
    b.textContent='S'+(i+1)+(v?' aus':' an');b.setAttribute('aria-pressed',!v);
    if(v)n++;
  });
  const count=cfg.failed.length;
  $('active').textContent=(count-n)+' / '+count+' aktiv';
  $('modelName').textContent='Geometrisches Modell · HC-SR04 × '+count;
  $('layoutInfo').hidden=!cfg.angles;
  $('spread').closest('label').hidden=!!cfg.angles;
  $('sensors').classList.toggle('custom',!!cfg.angles);
  $('faults').textContent=n||cfg.error?' · aktiv':'';
  $('failureNote').textContent=n===0?'Alle Sensoren sind aktiv.':n+' von '+count+' Sensoren deaktiviert.';
  $('rays').classList.toggle('on',cfg.beams);$('rays').setAttribute('aria-pressed',cfg.beams);
  $('demo').classList.toggle('on',auto);$('demo').setAttribute('aria-pressed',auto);
  $('live').innerHTML='<span class="dot"></span> '+(run?'LIVE':'PAUSE');$('live').classList.toggle('paused',!run);
  label('run',run?'pause':'play',run?'Pause':'Start');
  $('clock').title='Simulationszeit';
}
function measure(commit=false){
  readings=sense(p,obs,cfg,noise);
  const v=readings.map(r=>r.dist);choice=decide(v,cfg.strategy);
  $('clock').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0');
  $('distance').textContent=choice.id?dec(choice.dist/100):'—';
  $('channel').textContent=choice.id?'S'+choice.id:'—';
  $('side').textContent=choice.id?(cfg.angles?'Azimut '+Number(cfg.angles[choice.id-1].toFixed(1))+'°':names[choice.id-1]):cfg.failed.every(Boolean)?'Alle aus':'Kein Echo';
  document.querySelector('.reading').classList.toggle('empty',!choice.id);
  readings.forEach((r,i)=>{
    const b=$('sensors').children[i],k=choice.id===i+1?ORANGE:CHANNELS[i];
    b.setAttribute('aria-pressed',!r.failed);
    b.children[1].textContent=(r.angle>0?'+':'')+Number(r.angle.toFixed(1))+'°'+(cfg.angles?' / '+Math.round(r.pitch/RAD)+'°':'');
    const bar=b.querySelector('i');bar.style.width=(100*Math.max(0,r.dist)/cfg.range)+'%';bar.style.background=k;
    b.lastChild.textContent=r.failed?'Aus':r.dist<0?'—':dec(r.dist/100)+' m';
    b.lastChild.style.color=r.failed?'#ff8b89':choice.id===i+1?ORANGE:'#dde8f0';
    b.firstChild.style.opacity=r.failed?.45:1;
  });
  const row=[scenes[scene].name,dec(t,1),dec(p.x,3),dec(p.y,3),dec(p.a/RAD),...v,choice.id,choice.dist,
    decide(v).id,decide(v,'front').id,cfg.strategy,cfg.angles?'':cfg.spread,cfg.aperture,cfg.range,cfg.error,'S'+cfg.failed.map(Number).join(''),Number(auto),...angleFields(cfg)];
  if(log.length && log[log.length-1].t===t)log.pop();
  log.push({t,v,row});if(log.length>12000)log.shift();
  if(commit && !rig.running){if(v.length===5)hil.send(v);if(!$('boardAudio').checked)beep()}
  plot();dirty=true;
}
function pick(o){
  chosen=o;$('object').hidden=!o;
  if(o)$('objName').textContent=({case:'Kiste',pillar:'Pfosten',panel:'Wand',mobile:'Bewegtes Ziel'})[o.kind];
  dirty=true;
}
function camera(mode){
  view.mode=mode;dirty=true;
  for(const b of $('cameras').children){
    const active=b.dataset.camera===mode;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)
  }
  $('dragHint').innerHTML=icon('move',16)+(mode==='eye'?'Blick drehen':'Objekt ziehen');
  $('rays').disabled=mode==='eye';if(mode==='eye')pick(null);
}
function cancel(){
  pick(null);drag=null;placing=false;$('add').classList.remove('on');$('world').style.cursor='grab';message('');
}
function reset(){
  cancel();held.clear();auto=false;view.home();p={x:0,y:0,a:0};obs=scenes[scene].objects();log=[];noise=seedNoise();acc=0;t=0;
  sync();measure();
}
function running(r){run=r;acc=0;sync()}
function manual(){if(auto){auto=false;sync()}}
function simulate(){
  t=Math.round((t+STEP)*10)/10;
  if(auto){
    const target=demoPose(t-autoStart);
    if(blocked(target.x,target.y,obs)){manual();message('Testfahrt gestoppt · Hindernis auf der Bahn')}else p=target;
  }
  moveObjects(obs,t,p);
  measure(true);
}
function doDemo(){
  if(auto){manual();message('Manuelle Steuerung');return}
  cancel();held.clear();
  if(blocked(0,0,obs)){message('Startpunkt blockiert · Objekt verschieben');return}
  auto=true;autoStart=t;p=demoPose(0);running(true);measure();message('Testfahrt · Mit WASD selbst übernehmen')
}
function remove(){
  if(!chosen)return;obs=obs.filter(o=>o!==chosen);pick(null);measure();
}
$('demo').onclick=doDemo;
$('run').onclick=()=>running(!run);
$('step').onclick=()=>{running(false);simulate()};
$('reset').onclick=()=>{reset();message('Ausgangsszene wiederhergestellt')};
$('cameras').onclick=e=>{if(e.target.dataset.camera){cancel();camera(e.target.dataset.camera)}};
$('rays').onclick=()=>{cfg.beams=!cfg.beams;sync();dirty=true};
$('center').onclick=()=>{view.home();camera('orbit')};
$('full').onclick=()=>$('view').classList.toggle('enlarged');
$('add').onclick=()=>{
  if(placing){cancel();return}
  if(obs.length>=32){message('Maximal 32 Objekte');return}
  cancel();camera('map');view.home();placing=true;$('world').style.cursor='crosshair';$('add').classList.add('on');
  message('Klicke ins Raster, um einen Pfosten zu setzen.',0)
};
$('remove').onclick=remove;$('unpick').onclick=cancel;
function place(o,x,y){
  if(Math.abs(x)>5-o.w/2||y< -2.7+o.d/2||y>5.7-o.d/2)return false;
  const q={...o,x,y};
  if(blocked(p.x,p.y,[q]))return false;
  if(obs.some(b=>b!==o&&Math.abs(x-b.x)<(o.w+b.w)/2&&Math.abs(y-b.y)<(o.d+b.d)/2&&o.base<b.base+b.h&&b.base<o.base+o.h))return false;
  o.x=x;o.y=y;o.x0=x;o.slide=0;return true;
}
const el=$('world');
el.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const x=e.offsetX,y=e.offsetY;
  if(placing){
    if(view.fp||!view.plan)return;
    const o=object(0,0,.54,.54);
    if(place(o,...view.world(x,y,0))){obs.push(o);cancel();pick(o);measure()}
    else message('Platz belegt oder außerhalb des Rasters. Erneut klicken.',0);
    return;
  }
  const o=view.pick(x,y);pick(o);
  drag={x,y,o,orbit:view.orbit,tilt:view.tilt,a:p.a,id:e.pointerId};
  if(o){const [u,v]=view.world(x,y,0);drag.dx=o.x-u;drag.dy=o.y-v}
  el.setPointerCapture(e.pointerId);el.style.cursor='grabbing';
};
el.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId){
    if(!placing&&!drag)el.style.cursor=view.pick(e.offsetX,e.offsetY)?'move':view.plan?'default':'grab';return;
  }
  const x=e.offsetX,y=e.offsetY,dx=x-drag.x,dy=y-drag.y;
  if(drag.o){
    const [u,v]=view.world(x,y,0);
    if(dx*dx+dy*dy>6 && place(drag.o,u+drag.dx,v+drag.dy))measure();
  }else if(view.fp){manual();p.a=drag.a+dx*.006;measure()}
  else if(!view.plan){view.orbit=drag.orbit+dx*.006;view.tilt=clamp(drag.tilt+dy*.005,.26,1.45);dirty=true}
};
el.onlostpointercapture=el.onpointercancel=()=>{drag=null;el.style.cursor=placing?'crosshair':'grab'};
el.onwheel=e=>{if(view.fp)return;e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.001),.46,2.4);dirty=true};
const movement=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function press(code){manual();held.add(code);if(!run)running(true)}
window.onkeydown=e=>{
  if($('modal').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'){cancel();$('view').classList.remove('enlarged');return}
  if(e.target.matches('select,input') && !e.code.startsWith('Key'))return;
  if(movement.includes(e.code)){e.preventDefault();press(e.code)}
  if(e.code==='Space'&&!e.repeat && !e.target.matches('button:focus-visible')){e.preventDefault();running(!run)}
  if(e.code==='Delete')remove();
};
window.onkeyup=e=>held.delete(e.code);
window.onblur=()=>held.clear();
for(const b of $('touch').children){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};
  b.onlostpointercapture=b.onpointercancel=()=>held.delete(b.dataset.key);
}
function update(dt){
  const key=k=>Number(held.has(k));
  p.a+=(key('ArrowRight')-key('ArrowLeft'))*1.7*dt;
  const y=clamp(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown'),-1,1);
  const x=key('KeyD')-key('KeyA'),speed=1.26*dt/Math.max(1,Math.hypot(x,y));
  advance(p,(x*Math.cos(p.a)+y*Math.sin(p.a))*speed,(y*Math.cos(p.a)-x*Math.sin(p.a))*speed,obs);
}
function frame(now){
  const dt=frameTime?Math.min(.15,(now-frameTime)/1000):0;frameTime=now;
  if(run){
    if(held.size)update(dt);
    acc+=dt;
    while(acc>=STEP){acc-=STEP;simulate()}
  }
  if(dirty){view.draw(p,obs,readings,choice.id,cfg,chosen);dirty=false}
  requestAnimationFrame(frame);
}
initControls();reset();camera('orbit');
new ResizeObserver(()=>{dirty=true;plot()}).observe($('view'));
new ResizeObserver(plot).observe($('plot'));
requestAnimationFrame(frame);
