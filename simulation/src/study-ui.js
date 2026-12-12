/* Show the same six frozen designs for every range scenario.
   Each tile samples targets at a fixed distance for visual interpretation. */
const studyOptions=()=>({
  profile:$('tofProfile').value,mode:$('tofMode').value,usRange:+$('usReach').value,
  minElevation:+$('elevationStudy').value,camFov:+$('camField').value,
  width:+$('camWidth').value,minPixels:+$('pixels').value
});
let currentStudy=null;
function prepareStudy(){
  $('tofProfile').replaceChildren(...Study.profiles.map(p=>new Option(p.label+' · '+dec(p.cap)+' m',p.id)));
  $('tofProfile').value='grayDark';
  $('sliceMaps').innerHTML=Study.variants.map((v,i)=>'<div><div>'+v.name+'</div><canvas width="225" height="48" id="tile'+i+'" aria-label="'+v.name+'"></canvas></div>').join('');
}
function drawStudy(){
  if(!currentStudy||$('study').hidden)return;
  const s=currentStudy, d=+$('slice').value;
  const surfaces=s.rows.map((r,i)=>{
    const ctx=$('tile'+i).getContext('2d');
    return {ctx,bitmap:ctx.createImageData(225,48)};
  });
  const colors=[[15,28,44],[83,146,209],[64,211,172],[251,178,91]];
  for(let j=0;j<48;j++)for(let i=0;i<225;i++){
    const t={az:-75+150*(i+.5)/225,el:s.minElevation+32*(47.5-j)/48,d};
    const m=Study.directionMasks(t,s.selected.cap,s.mode,s.usRange);
    const inside=Study.inImage(t,s.camFov,s.width,s.minPixels);
    for(let n=0;n<m.length;n++){
      const channels=(1<<(s.rows[n].us?.angles.length??0))-1;
      const us=m[n]&channels, tof=m[n]&~channels;
      const k=(j*225+i)*4, data=surfaces[n].bitmap.data;
      const tone=colors[Number(!!us)+2*Number(!!tof)];
      const line=s.rows[n].camera&&inside&&(
        !Study.inImage({...t,az:t.az+Math.sign(t.az)*150/225},s.camFov,s.width,s.minPixels)||
        !Study.inImage({...t,el:t.el+Math.sign(t.el)*32/48},s.camFov,s.width,s.minPixels)||j===0||j===47);
      for(let channel=0;channel<3;channel++)data[k+channel]=line?245:tone[channel];
      data[k+3]=255;
    }
  }
  for(const slot of surfaces)slot.ctx.putImageData(slot.bitmap,0,0);
}
function reportStudy(){
  const s=currentStudy=Study.evaluate(studyOptions());
  const columns=['coverage','front','near','far','worst'];
  const best=key=>Math.max(...s.rows.map(r=>r[key]));
  $('studyRows').innerHTML=s.rows.map(r=>'<tr><td>'+r.name+'</td>'+
    columns.map(key=>'<td class="'+(r[key]===best(key)&&r[key]>0?'winner':'')+'">'+
      (key==='coverage'?'<span class="meter"><i style="width:'+r[key]+'%"></i></span>':'')+pct(r[key])+'</td>').join('')+'</tr>').join('');
  const leaders=key=>s.rows.filter(r=>r[key]===best(key)).map(r=>r.name).join(' / ');
  $('finding').textContent='Höchste Gesamtabdeckung bei '+leaders('coverage')+' mit '+pct(best('coverage'))+'. Im Nahbereich führt '+leaders('near')+' mit '+pct(best('near'))+'.';
  const cam=s.rows.find(r=>r.camera);
  $('visionReadout').textContent=pct(cam.image)+' im Bild und groß genug, '+pct(cam.coVisible)+' zusätzlich mit Distanz. Kein Nachweis einer Klassifikation.';
  drawStudy();
}
prepareStudy();
$('concepts').onclick=()=>{showPanel('study','Sensorvergleich');reportStudy()};
for(const id of ['tofProfile','tofMode','usReach','elevationStudy','camWidth','camField','pixels'])$(id).onchange=reportStudy;
$('slice').onchange=drawStudy;
$('defaultStudy').onclick=()=>{
  for(const [id,value] of Object.entries({tofProfile:'grayDark',tofMode:'rays',usReach:400,elevationStudy:-22,camWidth:640,camField:60,pixels:16,slice:1}))$(id).value=value;
  reportStudy();
};
$('exportStudy').onclick=()=>{
  const sets=Study.sweep(studyOptions());
  const {head,rows}=Study.csv(sets);
  download('Sensorvergleich',head,rows);
};
