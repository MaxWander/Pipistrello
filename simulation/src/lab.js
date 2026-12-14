/* Design study and HIL workbench. No network or automatic USB access. */
const rig=new HilRig(hil);
let boardTimer;
function showBoardEcho(r){
  const badge=$('boardEcho');
  clearTimeout(boardTimer);
  badge.hidden=false;
  badge.textContent='ESP32 · '+(r.id?'S'+r.id+' · '+r.dist+' cm':'Kein Echo')+(r.match?'':' · Abweichung');
  badge.classList.toggle('warning',!r.match);
  boardTimer=setTimeout(()=>badge.hidden=true,400);
  if($('boardAudio').checked && run && !rig.running && r.match && r.ms<=250 &&
    r.distances.every((v,i)=>v===readings[i].dist))beep(r);
}
$('boardAudio').onchange=()=>{
  $('boardAudio').disabled=!hil.session&&!$('boardAudio').checked;
  $('sound').title=$('boardAudio').checked?'Tonquelle ESP32 · wartet auf passende Antworten':'Tonquelle Simulation';
  $('usb').classList.toggle('hwAudio',$('boardAudio').checked);
  $('usb').querySelector('.dot').title=$('boardAudio').checked?'USB-Ton aktiv':'Lokaler Ton';
};
let rigResult,rigParams,job=0,result=null,sweep=[],busy=false;
const profiles={
  balanced:'Alle Ziele zählen gleich.',
  front:'Ziele bis ±25° zählen vierfach.',
  robust:'20 % Gesamtabdeckung und 80 % Restabdeckung beim ungünstigsten Einzelausfall.'
};
function startLayout(n,fromLive){
  if(fromLive&&cfg.failed.length===n)return geometry(cfg);
  return {angles:Array.from({length:n},(_,i)=>-70+140*i/(n-1)),pitches:Array(n).fill(0)};
}
function optionsFor(n=+$('count').value,live=$('originLayout').value==='current'){
  return {...startLayout(n,live),profile:$('profile').value,seed:79,range:cfg.range,aperture:cfg.aperture,elevationMin:+$('elevation').value,lockCenter:$('centerLock').checked};
}
const pct=n=>dec(n,2)+' %';
function drawCoverage(id,layout,opts){
  const {w,h,ctx:c}=initCanvas($(id));
  if(!w||!h||!layout)return;
  const radiusM=+$('depth').value/100, x=31,y=7,a=w-45,b=h-30;
  if(a<10||b<10)return;
  const nx=225,ny=80,upper=opts.elevationMin+32;
  const palette=['#142437',id==='mapA'?'#598fc8':'#3cc2a4','#ffb564'];
  for(let ix=0;ix<nx;ix++)for(let iy=0;iy<ny;iy++){
    const hits=coverageAt(-75+(ix+.5)*150/nx,upper-(iy+.5)*32/ny,radiusM,layout,opts);
    c.fillStyle=palette[Math.min(hits,2)];c.fillRect(x+ix*a/nx,y+iy*b/ny,a/nx+.4,b/ny+.4);
  }
  c.font='11px Consolas, monospace';c.textAlign='right';
  for(let e of [upper,0,opts.elevationMin]){
    const v=y+b*(upper-e)/32;
    c.fillStyle='#9db4cc';c.fillText(e+'°',x-4,v+4);
    c.fillStyle=e?'#b6d6f125':'#e7f2ff80';c.fillRect(x,v,a,1);
  }
  c.textAlign='center';
  for(let az of [-75,-50,-25,0,25,50,75]){
    const u=x+(az+75)*a/150;
    c.fillStyle='#9db4cc';c.fillText(az+'°',u,y+b+15);c.fillStyle='#b6d6f125';c.fillRect(u,y,1,b);
  }
  for(const [i,v] of layout.angles.entries()){
    if(Math.abs(v)>75||layout.pitches[i]>upper||layout.pitches[i]<opts.elevationMin)continue;
    const u=x+(v+75)*a/150,j=y+b*(upper-layout.pitches[i])/32;
    c.fillStyle='#071822';c.beginPath();c.arc(u,j,4,0,Math.PI*2);c.fill();
    c.fillStyle='#e7fcff';c.beginPath();c.arc(u,j,2,0,Math.PI*2);c.fill();
  }
}
function drawSearch(){
  if(!result)return;
  const {w,h,ctx:c}=initCanvas($('training')),values=result.history,min=values[0],max=values.at(-1);
  const x=i=>7+(w-14)*i/(values.length-1),y=v=>h-20-(h-31)*(v-min)/(max-min||1);
  c.fillStyle='#2c3f52';for(let i=0;i<3;i++)c.fillRect(6,10+(h-30)*i/2,w-12,1);
  c.strokeStyle=MINT;c.lineWidth=2;c.beginPath();values.forEach((v,i)=>c.lineTo(x(i),y(v)));c.stroke();
  c.font='11px Consolas, monospace';c.textAlign='left';c.fillStyle='#a5bbd2';c.fillText('Start',5,h-3);
  c.textAlign='right';c.fillText('Generation '+result.generations,w-5,h-3);
}
function redrawMaps(){
  if($('optimizer').hidden||!$('modal').open)return;
  $('depthVal').textContent=dec(+$('depth').value/100)+' m';
  $('depth').style.setProperty('--percent',100*($('depth').value-40)/(cfg.range-40)+'%');
  drawCoverage('mapA',result?.baseline||optionsFor(),optionsFor());
  drawCoverage('mapB',result?.best,optionsFor());
  drawSearch();
}
new ResizeObserver(redrawMaps).observe($('mapA'));
$('depth').oninput=redrawMaps;
function angleTable(){
  const base=result?.baseline||optionsFor();
  function line(name,v){return '<tr><td>'+name+'</td>'+v.map(n=>'<td>'+Number(n.toFixed(2)).toLocaleString('de-DE')+'°</td>').join('')+'</tr>'}
  $('layouts').innerHTML='<table><tr><th>Winkel</th>'+base.angles.map((_,i)=>'<th>S'+(i+1)+'</th>').join('')+'</tr>'+
    line('Start · Azimut',base.angles)+line('Start · Neigung',base.pitches)+
    (result?line('Neu · Azimut',result.best.angles)+line('Neu · Neigung',result.best.pitches):'')+'</table>';
}
function setCandidate(data){
  result=data;
  $('optReport').hidden=!data;$('waitMsg').hidden=!!data;
  $('scoreA').textContent=data?pct(data.baseline.test):'';
  $('scoreB').textContent=data?pct(data.best.test):'';
  $('applyBest').disabled=$('optCSV').disabled=!data;
  $('applyBase').disabled=busy;
  if(data){
    $('count').value=data.count;
    const a=data.baseline,b=data.best;
    const delta=b.test-a.test;
    $('opStatus').textContent='Testwert '+(delta>0?'+':'')+dec(delta)+' Prozentpunkte · '+data.testCount.toLocaleString('de-DE')+' Testziele';
    $('opCount').textContent=data.evaluations.toLocaleString('de-DE')+' Bewertungen';
    $('metrics').innerHTML='<table><tr><th>Testabdeckung</th><th>Start</th><th>Neu</th></tr>'+
      [['coverage','Gesamt'],['front','Vorne ±25°'],['worst','Bei Ausfall']].map(([key,name])=>'<tr><td>'+name+'</td><td>'+pct(a[key])+'</td><td>'+pct(b[key])+'</td></tr>').join('')+'</table>';
    $('evolution').textContent=dec(data.history[0],1)+' → '+pct(data.best.train);
  }else{
    $('opStatus').textContent='Abdeckung mit Kugelzielen · Ø 20 cm';
    $('opCount').textContent='';
  }
  for(const el of $('sizes').children)el.classList.toggle('on',+el.dataset.n===data?.count);
  angleTable();redrawMaps();
}
function resetOpt(){
  const even=+$('count').value%2===0;
  $('centerLock').disabled=even;
  if(even)$('centerLock').checked=false;
  $('sweep').textContent=$('centerLock').checked?'3, 5, 7, 9 vergleichen':'3–9 vergleichen';
  const canLive=+$('count').value===cfg.failed.length;
  $('originLayout').options[1].disabled=!canLive;
  if(!canLive)$('originLayout').value='standard';
  $('depth').max=cfg.range;$('depth').value=Math.min(+$('depth').value,cfg.range);
  $('objective').textContent=profiles[$('profile').value]+' · '+cfg.aperture+'° Öffnung · '+dec(cfg.range/100)+' m Reichweite';
  $('sizes').hidden=true;$('sizes').replaceChildren();sweep=[];setCandidate(null);
}
for(const id of ['count','profile','originLayout','elevation','centerLock'])$(id).onchange=resetOpt;
function openOpt(){
  $('count').value=cfg.failed.length;
  $('originLayout').value='current';
  showPanel('optimizer','Sensoranordnung optimieren');resetOpt();
}
$('optimize').onclick=$('layoutInfo').onclick=openOpt;
function lockSearch(on){
  busy=on;
  $('centerLock').disabled=on||+$('count').value%2===0;
  for(const id of ['count','profile','originLayout','elevation','generate','sweep','applyBase'])$(id).disabled=on;
  $('opProgress').hidden=!on;
}
async function search(all){
  if(busy)return;
  if(all)$('originLayout').value='standard';
  resetOpt();lockSearch(true);
  const id=++job,focus=+$('count').value,plans=all?($('centerLock').checked?[3,5,7,9]:[3,4,5,6,7,8,9]):[focus];
  try{
    for(const n of plans){
      $('opStatus').textContent='Suche für '+n+' Sensoren …';
      $('opProgress').value=100*sweep.length/plans.length;
      await new Promise(resolve=>setTimeout(resolve,35));
      if(id!==job)return;
      const best=optimizeLayout(optionsFor(n));
      sweep.push(best);
    }
    if(all){
      $('sizes').hidden=false;
      for(const row of sweep){
        const b=document.createElement('button');b.dataset.n=row.count;
        b.innerHTML=row.count+' Sensoren<b>'+pct(row.best.test)+'</b>';
        b.onclick=()=>{setCandidate(row);$('originLayout').options[1].disabled=row.count!==cfg.failed.length;$('centerLock').disabled=row.count%2===0};
        $('sizes').append(b);
      }
    }
    setCandidate(sweep.find(v=>v.count===focus));
  }catch(e){$('opStatus').textContent=e.message}
  finally{if(id===job)lockSearch(false)}
}
$('generate').onclick=()=>search(false);$('sweep').onclick=()=>search(true);
function applyLayout(layout){
  const n=layout.angles.length;
  if(hil.session && n!==5){$('opStatus').textContent='Für eine andere Kanalzahl zuerst die USB-Verbindung trennen.';return}
  cfg.angles=[...layout.angles];cfg.pitches=[...layout.pitches];cfg.failed=Array(n).fill(false);
  log=[];noise=seedNoise();initSensors();sync();measure();
  $('modal').close();message(n+' Sensoren übernommen · Azimut / Neigung');
}
$('applyBest').onclick=()=>applyLayout(result.best);
$('applyBase').onclick=()=>applyLayout(result?.baseline||optionsFor());
$('optCSV').onclick=()=>{
  const header='profil;seed;sensoren;variante;sensor;azimut_grad;neigung_grad;reichweite_cm;kegel_grad;trainingsziele;testziele;training_prozent;testwert_prozent;gesamt_prozent;front_prozent;unguenstigster_ausfall_prozent;ausfall_dieses_sensors_prozent;treffer;hoehe_min_grad;hoehe_max_grad';
  const lines=sweep.flatMap(r=>['baseline','best'].flatMap(key=>{
    const v=r[key];
    return v.angles.map((angle,i)=>[r.profile,r.seed,r.count,key,i+1,dec(angle,4),dec(v.pitches[i],4),r.range,r.aperture,r.trainCount,r.testCount,dec(v.train,4),dec(v.test,4),dec(v.coverage,4),dec(v.front,4),dec(v.worst,4),dec(v.byFailure[i],4),v.covered,r.elevationMin,r.elevationMin+32])
  }));
  download('Sensoranordnung',header+';mitte_fix',lines.map(line=>[...line,Number(sweep[0].lockCenter)]));
};
function updateRigControls(){
  const real=$('partner').value==='usb',five=cfg.failed.length===5;
  $('goRig').disabled=rig.running||!five||(real&&hil.state!=='ready');
  $('connect').disabled=rig.running||hil.state==='connecting'||(!five&&!hil.session);
  $('stopRig').disabled=!rig.running;
  $('openPort').disabled=rig.running||(!five&&!hil.session&&!$('boardAudio').checked);
  $('partner').disabled=$('length').disabled=$('inject').disabled=rig.running;
  $('faultLabel').hidden=real;
  $('rigCSV').disabled=rig.running||!rigResult?.rows.length;
  $('rigInfo').textContent=!five?'Der Prüfstand benötigt fünf Kanäle. Setze im Versuchsaufbau die Parameter zurück oder übernimm einen Entwurf mit fünf Sensoren.':
    real?(hil.state==='ready'?'Echter ESP32-S3 · USB · 115200 Baud. Die Live-Übertragung pausiert während des Tests.':'Unter USB-Verbindung den ESP32 wählen und eine gültige Live-Antwort abwarten.'):
      'Softwaretest im Browser · kein Hardwaretest. Der virtuelle Partner berechnet die Antwort separat aus den fünf gesendeten Distanzen.';
  $('usbShort').textContent=real?(hil.message||'Keine Verbindung'):'';
}
function openRig(){
  showPanel('testStand','Prüfstand · Hardware-in-the-Loop');updateRigControls();
}
$('usb').onclick=$('returnRig').onclick=openRig;
$('openPort').onclick=()=>{showPanel('usbPanel','ESP32-S3 verbinden');updateRigControls()};
$('partner').onchange=updateRigControls;
$('connect').onclick=async()=>{
  if(hil.session){$('boardAudio').checked=false;$('boardAudio').onchange()}
  if(!hil.session && !run)running(true);
  await hil.toggle();
  if(hil.session)$('partner').value='usb';
  updateRigControls();
};
function rigView(summary){
  const s=summary,mode=s.mode==='virtual'?'Virtuell':'USB';
  $('rigStatus').textContent=s.status==='running'?mode+' · Prüfung läuft':s.message;
  $('rigStatus').classList.toggle('warning',!!(s.failed||s.timeouts||s.status==='error'));
  $('rigCount').textContent=mode+' · '+s.done+' / '+s.total;
  $('rigProgress').value=s.total?100*s.done/s.total:0;
  $('passCount').textContent=s.passed;$('failCount').textContent=s.failed;$('timeoutCount').textContent=s.timeouts;
  $('failCount').classList.toggle('warning',s.failed>0);$('timeoutCount').classList.toggle('warning',s.timeouts>0);
  $('times').textContent=s.meanMs==null?'—':dec(s.meanMs,1)+' / '+dec(s.maxMs,1)+' ms';
  const counts=scenes.map(sc=>({name:sc.name,pass:0,mismatch:0,timeout:0}));
  const map=new Map(counts.map(c=>[c.name,c]));
  for(const row of s.rows)map.get(row.scene)[row.status]++;
  $('sceneResults').innerHTML='<table><tr><th>Szene</th><th>OK</th><th>Abweichung</th><th>Timeout</th></tr>'+counts.map(r=>'<tr><td>'+r.name+'</td><td>'+r.pass+'</td><td>'+r.mismatch+'</td><td>'+r.timeout+'</td></tr>').join('')+'</table>';
  function describe(row){
    const show=(id,cm)=>id?'S'+id+' · '+cm+' cm':'kein Echo';
    return row.scene+' · '+dec(row.time,1)+' s · Soll '+show(row.expectedId,row.expectedDist)+' · Ist '+(row.status==='timeout'?'Timeout':show(row.id,row.dist))
  }
  $('lastFrame').textContent=s.done?describe(s.rows.at(-1)):'';
  const failed=s.rows.find(r=>!r.match);
  $('firstError').textContent=failed?(failed.injected?'Testfehler':'Erster Fehler')+' · '+describe(failed):'';
}
$('goRig').onclick=async()=>{
  if(rig.running)return;
  const mode=$('partner').value,short=$('length').value==='short';
  rigParams={...cfg,failed:cfg.failed.slice()};
  const runs=benchmark(rigParams);
  let prev=0;
  const done=rig.start(runs,{mode,short,inject:$('inject').checked,onFrame:(r,s)=>{
    if(performance.now()-prev>=65||s.done===1){rigView(s);prev=performance.now()}
  }});
  updateRigControls();rigResult=await done;rigView(rigResult);updateRigControls();
};
$('stopRig').onclick=()=>rig.stop();
$('rigCSV').onclick=()=>{
  const c=rigParams,{head,rows}=HilRig.csv(rigResult);
  download('Pruefstand_'+rigResult.mode,head+';azimut_grad;neigung_grad;reichweite_cm;kegel_grad;streuung_cm;ausfallmaske',
    rows.map(row=>[...row,...angleFields(c),c.range,c.aperture,c.error,'S'+c.failed.map(Number).join('')]));
};
$('modal').addEventListener('close',()=>{
  if(rig.running)rig.stop();
  if(busy){job++;lockSearch(false)}
});
