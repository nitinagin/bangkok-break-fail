// Bangkok Break Fail: reusable PBR expressway vehicle templates.
// Usage: import {makeExpresswayVehicle} from './expressway-vehicle-models.js';
// Add makeExpresswayVehicle(THREE,'sportsCar') or (THREE,'bus') to a scene.

// Shared side glazing across all GT instances, including mobile traffic spawns.
const gtSideGlazingAssets=new WeakMap();
function getSharedGTGlazing(THREE){
 const cached=gtSideGlazingAssets.get(THREE);
 if(cached)return cached;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 const gradient=ctx.createLinearGradient(0,0,128,128);
 gradient.addColorStop(0,'#56717c');
 gradient.addColorStop(.38,'#243e4b');
 gradient.addColorStop(1,'#0d1d28');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 ctx.fillStyle='rgba(220,238,237,.19)';
 ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(33,0);
 ctx.lineTo(86,128);ctx.lineTo(65,128);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(194,219,224,.09)';
 ctx.beginPath();ctx.moveTo(101,0);ctx.lineTo(111,0);
 ctx.lineTo(73,128);ctx.lineTo(65,128);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(203,221,220,.11)';ctx.lineWidth=1;
 for(let streak=0;streak<6;streak++){
  const x=12+streak*19;
  ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x-5,82);ctx.stroke();
 }
 // Subtle reflected Thai street lighting, not emissive lights in the cabin.
 ctx.globalCompositeOperation='screen';
 for(const [x,width,color] of [
  [23,7,'rgba(255,171,76,.25)'],
  [72,4,'rgba(73,211,236,.22)'],
  [107,6,'rgba(255,78,119,.19)']
 ]){
  const glow=ctx.createLinearGradient(x-width,0,x+width,0);
  glow.addColorStop(0,'rgba(0,0,0,0)');
  glow.addColorStop(.5,color);
  glow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=glow;ctx.fillRect(x-width,6,width*2,108);
 }
 ctx.globalCompositeOperation='source-over';
 // Monsoon windshield weathering: tiny wind-swept droplets and runnels
 // baked into the shared GT side-glass atlas. No new meshes or draw calls.
 ctx.save();
 ctx.lineCap='round';
 for(let drop=0;drop<31;drop++){
  const x=5+(drop*43)%117,y=7+(drop*29)%110;
  const length=3+(drop*7)%12;
  ctx.strokeStyle=drop%4===0?'rgba(215,235,239,.21)':'rgba(170,200,211,.11)';
  ctx.lineWidth=drop%6===0?1.4:.65;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x-1.5,y+length*.55,x-3,y+length);
  ctx.stroke();
  if(drop%3===0){
   ctx.fillStyle='rgba(222,239,242,.24)';
   ctx.beginPath();ctx.ellipse(x,y,1.1,1.7,-.25,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.restore();
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 const material=new THREE.MeshStandardMaterial({
  map,metalness:.18,roughness:.24,side:THREE.DoubleSide
 });
 gtSideGlazingAssets.set(THREE,material);
 return material;
}

// Share the two asphalt-light atlases across all traffic instances. A weak key
// keeps distinct Three.js runtimes isolated; cloning a vehicle reuses GPU assets.
const asphaltLightAssets=new WeakMap();
function getAsphaltLightAssets(THREE,isBus){
 let variants=asphaltLightAssets.get(THREE);
 if(!variants){variants=new Map();asphaltLightAssets.set(THREE,variants);}
 const key=isBus?'bus':'sports';
 if(variants.has(key))return variants.get(key);
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=128;
 const ctx=canvas.getContext('2d');
 const gradient=ctx.createRadialGradient(32,102,3,32,63,70);
 gradient.addColorStop(0,isBus?'rgba(255,241,204,.47)':'rgba(229,244,255,.53)');
 gradient.addColorStop(.34,isBus?'rgba(255,211,145,.22)':'rgba(166,212,249,.24)');
 gradient.addColorStop(1,'rgba(130,190,235,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,128);
 // Wet asphalt produces broken, elongated reflections rather than a flat
 // circular glow. Bake faint longitudinal streaks into the shared 64x128
 // light atlas; both headlamps reuse it, with no additional GPU draws.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<11;i++){
  const x=9+(i*17)%47,top=22+(i*23)%64;
  const width=1+(i%3),length=15+(i*7)%35;
  const streak=ctx.createLinearGradient(x,top,x,top+length);
  const strength=i%3===0?.17:.09;
  streak.addColorStop(0,'rgba(255,238,202,0)');
  streak.addColorStop(.45,isBus?'rgba(255,210,142,'+strength+')':'rgba(191,224,255,'+strength+')');
  streak.addColorStop(1,'rgba(255,238,202,0)');
  ctx.fillStyle=streak;ctx.fillRect(x,top,width,length);
 }
 ctx.restore();
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 const geometry=new THREE.PlaneGeometry(isBus?1.42:1.12,isBus?6.7:5.6);
 const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
  blending:THREE.AdditiveBlending,side:THREE.DoubleSide,opacity:isBus?.55:.62});
 const assets={geometry,material};variants.set(key,assets);return assets;
}

// Bake weathered bus glazing once per shared vehicle template, not per hazard.
const busGlazingAssets=new WeakMap();
function makeBusGlazing(THREE){
 // All bus instances reuse one baked windshield atlas and PBR material.
 // Avoid repeating 256px canvas drawing and GPU texture uploads on mobile.
 const cached=busGlazingAssets.get(THREE);
 if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,256,256);
 g.addColorStop(0,'#4a6b7a');g.addColorStop(.24,'#243e4c');g.addColorStop(.7,'#132632');g.addColorStop(1,'#0c1a25');
 ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
 // Reflected Bangkok flyover girders and tower windows, baked into shared bus glazing.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const [x,w,h] of [[5,22,68],[34,17,92],[67,28,54],[114,18,78],[153,26,61],[208,20,89],[238,14,48]]){
  ctx.fillStyle='rgba(119,153,167,.13)';ctx.fillRect(x,0,w,h);
  ctx.fillStyle='rgba(247,201,132,.13)';
  for(let y=13;y<h-5;y+=16)for(let dx=5;dx<w-3;dx+=10)ctx.fillRect(x+dx,y,3,5);
 }
 ctx.strokeStyle='rgba(201,219,223,.18)';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(0,51);ctx.lineTo(256,30);ctx.stroke();
 ctx.strokeStyle='rgba(12,26,34,.28)';ctx.lineWidth=6;
 ctx.beginPath();ctx.moveTo(0,62);ctx.lineTo(256,41);ctx.stroke();ctx.restore();
 // Bangkok traffic-light reflections baked once into the shared bus glass atlas.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(const [x,y,w,h,color] of [
  [17,31,9,102,'rgba(244,66,94,.24)'],
  [38,21,4,139,'rgba(255,208,129,.18)'],
  [104,13,7,112,'rgba(73,179,235,.21)'],
  [126,35,3,92,'rgba(253,240,199,.18)'],
  [232,18,8,128,'rgba(245,83,113,.18)']
 ]){
  const glow=ctx.createLinearGradient(x,0,x+w,0);
  glow.addColorStop(0,'rgba(0,0,0,0)');
  glow.addColorStop(.5,color);
  glow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=glow;ctx.fillRect(x,y,w,h);
 }
 ctx.strokeStyle='rgba(215,237,246,.17)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,67);ctx.bezierCurveTo(70,49,151,54,256,26);ctx.stroke();
 ctx.restore();
 // Warm interior cabin glow under the route board: a broad overhead
 // fluorescent wash and dark window mullion shadows, baked into the shared
 // windshield atlas. This makes the occupied bus readable at night without
 // adding dynamic lights, meshes, textures or per-frame GPU work.
 ctx.save();
 const cabinGlow=ctx.createLinearGradient(0,82,0,242);
 cabinGlow.addColorStop(0,'rgba(255,205,133,.24)');
 cabinGlow.addColorStop(.35,'rgba(238,178,104,.16)');
 cabinGlow.addColorStop(1,'rgba(145,96,55,0)');
 ctx.fillStyle=cabinGlow;ctx.fillRect(13,82,230,160);
 ctx.fillStyle='rgba(6,17,23,.37)';
 for(const x of [81,165])ctx.fillRect(x,87,5,151);
 ctx.fillStyle='rgba(255,232,176,.46)';
 ctx.fillRect(22,89,212,4);
 ctx.restore();
 // Warm interior silhouettes, tempered-glass reflections, and rain streaks.
 // Two passengers occupy the left and centre seats. Reserve the right-hand
 // driver's sightline: the old third passenger overlapped the steering wheel
 // and made the bus cabin read as a stack of flat cartoon silhouettes.
 // Shoulders taper into seat backs; everything stays in the shared glass atlas.
 ctx.fillStyle='rgba(12,17,23,.80)';
 for(const [x,headY,headR] of [[45,151,17],[123,158,15]]){
  ctx.beginPath();ctx.ellipse(x,headY,headR,headR*1.24,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(x-headR-7,222);
  ctx.quadraticCurveTo(x-headR-12,headY+26,x-8,headY+24);
  ctx.lineTo(x+8,headY+24);
  ctx.quadraticCurveTo(x+headR+12,headY+28,x+headR+7,222);
  ctx.closePath();ctx.fill();
 }
 // Driver and steering-wheel silhouette seen through the lower windscreen.
 // Kept below the LED route board and baked into the existing 256px atlas.
 ctx.save();
 ctx.fillStyle='rgba(7,14,19,.82)';
 ctx.beginPath();ctx.ellipse(199,165,17,21,-.12,0,Math.PI*2);ctx.fill();
 ctx.beginPath();ctx.moveTo(174,188);ctx.quadraticCurveTo(199,174,224,190);
 ctx.lineTo(235,237);ctx.lineTo(164,237);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(13,19,21,.94)';ctx.lineWidth=5;
 ctx.beginPath();ctx.arc(190,215,22,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.moveTo(190,215);ctx.lineTo(190,237);ctx.moveTo(190,215);ctx.lineTo(173,203);ctx.moveTo(190,215);ctx.lineTo(207,203);ctx.stroke();
 ctx.restore();
 // Warm fluorescent cabin fixtures reflected in the wet windscreen.
 // Baked into the shared glazing atlas: no emissive meshes or dynamic lights.
 ctx.save();
 ctx.globalCompositeOperation='screen';
 for(const [x,y] of [[53,91],[130,89],[207,91]]){
  const pool=ctx.createRadialGradient(x,y,2,x,y,33);
  pool.addColorStop(0,'rgba(255,222,163,.25)');
  pool.addColorStop(.35,'rgba(255,201,129,.11)');
  pool.addColorStop(1,'rgba(255,185,105,0)');
  ctx.fillStyle=pool;ctx.fillRect(x-34,y-34,68,68);
  ctx.fillStyle='rgba(255,236,190,.42)';
  ctx.fillRect(x-16,y-2,32,3);
 }
 ctx.restore();
 // Recessed seat-back tops and chrome headrest posts give the bus cabin
 // believable depth behind the windscreen. Painted into the existing atlas.
 ctx.save();
 for(const [x,y,w] of [[30,179,31],[92,182,30],[153,180,29],[221,183,27]]){
  ctx.fillStyle='rgba(6,16,23,.44)';
  ctx.beginPath();ctx.roundRect(x-w/2,y,w,46,7);ctx.fill();
  ctx.strokeStyle='rgba(134,158,164,.24)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x-8,y+2);ctx.lineTo(x-8,y-12);
  ctx.moveTo(x+8,y+2);ctx.lineTo(x+8,y-12);ctx.stroke();
  ctx.strokeStyle='rgba(102,125,134,.18)';
  ctx.beginPath();ctx.moveTo(x-w/2+4,y+8);ctx.lineTo(x+w/2-4,y+8);ctx.stroke();
 }
 ctx.restore();
 // Baked overhead passenger grab rail and hanging handles add interior depth
 // without extra meshes, lights, or animation on mobile.
 ctx.strokeStyle='rgba(197,171,119,.38)';ctx.lineWidth=4;
 ctx.beginPath();ctx.moveTo(20,107);ctx.lineTo(237,107);ctx.stroke();
 for(const x of [57,112,167,222]){
  ctx.strokeStyle='rgba(197,171,119,.38)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x,107);ctx.lineTo(x,130);ctx.stroke();
  ctx.strokeStyle='rgba(220,204,159,.35)';ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(x,139,9,12,0,0,Math.PI*2);ctx.stroke();
 }
 ctx.fillStyle='rgba(224,235,229,.17)';
 ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(57,0);ctx.lineTo(130,256);ctx.lineTo(111,256);ctx.fill();
 ctx.fillStyle='rgba(255,248,222,.07)';ctx.fillRect(0,21,256,8);
 for(let i=0;i<19;i++){
  const x=(i*53+11)%256,y=(i*37+19)%184;
  ctx.fillStyle=i%3===0?'rgba(211,224,232,.16)':'rgba(159,175,182,.09)';
  ctx.fillRect(x,y,1,18+(i%5)*9);
 }
 // Paired swept-wiper arcs cut through the grime on a rain-soaked Bangkok bus.
 // Two translucent blade paths share the existing glazing atlas and draw call.
 ctx.save();
 for(const [pivotX,pivotY,radius] of [[75,231,103],[191,231,96]]){
  ctx.strokeStyle='rgba(188,208,211,.22)';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(pivotX,pivotY,radius,Math.PI*1.13,Math.PI*1.85);ctx.stroke();
  ctx.strokeStyle='rgba(7,17,23,.23)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(pivotX,pivotY,radius+4,Math.PI*1.13,Math.PI*1.85);ctx.stroke();
  ctx.strokeStyle='rgba(11,19,23,.62)';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(pivotX,pivotY);ctx.lineTo(pivotX-radius*.45,pivotY-radius*.74);ctx.stroke();
 }
 ctx.restore();
 // Fine laminated windshield heating wires and the subtle top-edge shadow
 // are baked into the shared bus glass; no additional meshes or GPU draws.
 // These are deliberately low contrast so the driver's view stays readable.
 ctx.save();
 const topEdge=ctx.createLinearGradient(0,0,0,28);
 topEdge.addColorStop(0,'rgba(5,12,17,.52)');
 topEdge.addColorStop(1,'rgba(5,12,17,0)');
 ctx.fillStyle=topEdge;ctx.fillRect(10,8,236,20);
 ctx.strokeStyle='rgba(164,184,189,.13)';ctx.lineWidth=.75;
 for(const y of [199,213,227]){
  ctx.beginPath();ctx.moveTo(14,y);ctx.bezierCurveTo(86,y-2,169,y+2,242,y);ctx.stroke();
 }
 ctx.restore();
 // Road-film buildup collects below the wiper sweep on working Bangkok buses.
 // Bake translucent soot and dried splash marks into the shared glazing atlas.
 // No extra textures, meshes, draw calls or per-frame work.
 const roadFilm=ctx.createLinearGradient(0,181,0,256);
 roadFilm.addColorStop(0,'rgba(37,40,36,0)');
 roadFilm.addColorStop(.65,'rgba(67,63,49,.13)');
 roadFilm.addColorStop(1,'rgba(43,40,33,.30)');
 ctx.fillStyle=roadFilm;ctx.fillRect(10,181,236,75);
 for(let i=0;i<32;i++){
  const x=13+(i*73)%230,y=205+(i*29)%46;
  ctx.fillStyle=i%3===0?'rgba(169,155,124,.20)':'rgba(84,79,65,.17)';
  ctx.fillRect(x,y,1+(i%3),1+(i%4));
 }
 // Rain-cleared wiper sweeps expose the road through the working bus windshield.
 // Bake two soft, overlapping curved wipe boundaries into the shared glazing
 // texture: no geometry, per-frame canvas work, or additional draw calls.
 ctx.save();
 ctx.lineCap='round';
 for(const [cx,cy,r,start,end] of [[69,237,167,Math.PI*1.12,Math.PI*1.91],[194,236,158,Math.PI*1.10,Math.PI*1.89]]){
  ctx.beginPath();ctx.arc(cx,cy,r,start,end);
  ctx.strokeStyle='rgba(218,233,233,.13)';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,r-5,start,end);
  ctx.strokeStyle='rgba(12,26,32,.22)';ctx.lineWidth=8;ctx.stroke();
 }
 ctx.restore();
 // Parked dual bus wiper arms: angled articulated blades, steel pivots and
 // rubber edges baked into the same windshield atlas (no additional meshes).
 // Kept below the route sign and inside the driver's lower sightline.
 ctx.save();
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const [pivotX,pivotY,elbowX,elbowY,tipX,tipY] of [
  [55,244,80,225,137,209],
  [203,244,179,225,123,209]
 ]){
  ctx.strokeStyle='rgba(5,11,15,.84)';ctx.lineWidth=7;
  ctx.beginPath();ctx.moveTo(pivotX,pivotY);ctx.lineTo(elbowX,elbowY);ctx.stroke();
  ctx.strokeStyle='rgba(105,119,119,.65)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(pivotX,pivotY);ctx.lineTo(elbowX,elbowY);ctx.stroke();
  ctx.strokeStyle='rgba(8,14,17,.92)';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(elbowX,elbowY);ctx.lineTo(tipX,tipY);ctx.stroke();
  ctx.strokeStyle='rgba(151,164,158,.44)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(elbowX,elbowY-2);ctx.lineTo(tipX,tipY-2);ctx.stroke();
  ctx.fillStyle='#111b1e';ctx.beginPath();ctx.arc(pivotX,pivotY,5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(160,172,163,.60)';ctx.beginPath();ctx.arc(pivotX,pivotY,1.5,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 // Apply the laminated-glass sunshade BEFORE painting the interior LED route board;
 // otherwise the gradient obscures route 511 and makes the number unreadable.
 // Laminated-glass upper sunshade and subtle grime gradient: the bus now
 // reads as a working Bangkok vehicle rather than a uniformly blue glass slab.
 // Baked in the existing shared windscreen atlas, with zero extra draw calls.
 const shade=ctx.createLinearGradient(0,0,0,85);
 shade.addColorStop(0,'rgba(13,29,34,.76)');
 shade.addColorStop(.40,'rgba(24,46,50,.35)');
 shade.addColorStop(1,'rgba(24,46,50,0)');
 ctx.fillStyle=shade;ctx.fillRect(7,7,242,85);
 // Bonded rubber windscreen seal and metallic inner trim baked in the shared atlas.
 // Keeps the glazing visually seated in the body without extra mobile draw calls.
 ctx.save();
 ctx.strokeStyle='rgba(6,12,16,.82)';ctx.lineWidth=7;ctx.strokeRect(4,4,248,248);
 ctx.strokeStyle='rgba(122,141,145,.35)';ctx.lineWidth=1.5;ctx.strokeRect(9,9,238,238);
 ctx.restore();
 // Bangkok route display behind the windscreen: an amber LED destination
 // board with a legible Thai route number, baked into the shared glazing atlas.
 // No additional geometry, materials, lights or per-frame work.
 ctx.fillStyle='rgba(6,12,15,.94)';ctx.fillRect(64,29,128,39);
 ctx.strokeStyle='rgba(93,110,101,.72)';ctx.lineWidth=2;ctx.strokeRect(65,30,126,37);
 // Route-number-first Bangkok LED board: readable at mobile resolution.
 // All details are baked into the existing windshield atlas.
 ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#ffd179';
 ctx.font='bold 31px sans-serif';ctx.fillText('511',75,48);
 // Bilingual destination display on the existing 256px bus windscreen atlas.
 // Route 511 remains prominent while the destination reads as a working
 // Bangkok service rather than a generic bus. No new mesh or GPU texture.
 ctx.textAlign='right';ctx.fillStyle='#edb962';
 ctx.font='bold 11px sans-serif';ctx.fillText('อนุสาวรีย์',185,45);
 ctx.fillStyle='rgba(255,210,135,.78)';
 ctx.font='bold 8px sans-serif';ctx.fillText('VICTORY MON.',185,58);
 // LED route-board side markers: paired amber corner lamps and a dim housing
 // highlight make the destination display readable as a physical bus fixture.
 // All pixels share the existing 256px windshield atlas and incur no draw calls.
 ctx.fillStyle='rgba(255,179,62,.92)';
 for(const x of [69,187]){
  ctx.fillRect(x,36,2,19);
  ctx.fillStyle='rgba(255,219,142,.45)';ctx.fillRect(x+2,37,1,17);
  ctx.fillStyle='rgba(255,179,62,.92)';
 }
 ctx.fillStyle='rgba(255,224,162,.22)';ctx.fillRect(72,32,113,1);
 // Amber LED diffuser dots and a thin bottom rail.
 ctx.fillStyle='rgba(255,195,86,.33)';
 for(let row=0;row<2;row++)for(let col=0;col<19;col++){
  ctx.fillRect(74+col*6,62+row*3,1,1);
 }
 ctx.fillStyle='rgba(248,191,88,.32)';ctx.fillRect(74,68,108,1);
 // Baked diagonal sodium-vapor streetlight streaks on laminated glass.
 // Tapered reflections suggest moving Bangkok traffic without extra geometry,
 // per-frame canvas work, texture memory or mobile GPU draw calls.
 ctx.save();
 ctx.globalCompositeOperation='screen';
 for(const [x,alpha] of [[31,.16],[211,.12]]){
  const reflection=ctx.createLinearGradient(x-20,92,x+34,196);
  reflection.addColorStop(0,'rgba(255,198,112,0)');
  reflection.addColorStop(.42,'rgba(255,198,112,'+alpha+')');
  reflection.addColorStop(1,'rgba(255,198,112,0)');
  ctx.fillStyle=reflection;
  ctx.beginPath();ctx.moveTo(x,92);ctx.lineTo(x+12,92);
  ctx.lineTo(x+48,196);ctx.lineTo(x+34,196);ctx.closePath();ctx.fill();
 }
 ctx.restore();
 // Fine windshield dust gathers at the lower seal, outside the route board.
 const lowerDust=ctx.createLinearGradient(0,197,0,251);
 lowerDust.addColorStop(0,'rgba(119,113,96,0)');
 lowerDust.addColorStop(1,'rgba(119,113,96,.20)');
 ctx.fillStyle=lowerDust;ctx.fillRect(8,197,240,54);
 // Irregular wiping arcs reveal clearer glass around the two parked blades.
 ctx.save();ctx.strokeStyle='rgba(185,206,205,.095)';ctx.lineWidth=2;
 for(const [cx,cy,r,start,end] of [[45,234,142,-1.38,-.35],[211,234,142,-2.79,-1.76]]){
  ctx.beginPath();ctx.arc(cx,cy,r,start,end);ctx.stroke();
 }
 ctx.restore();
 // Fine rain beads and trailing runoff on the upper side glazing: a fixed
 // deterministic pattern baked once into the existing 256px glass texture.
 // Keep the central route display and lower wiper-cleared field unobstructed.
 ctx.save();
 for(let i=0;i<68;i++){
  const x=14+(i*79)%228,y=81+(i*47)%106;
  if(x>62&&x<196&&y<99)continue;
  const radius=.55+(i%4)*.22;
  ctx.fillStyle=i%3===0?'rgba(219,232,234,.30)':'rgba(180,209,215,.18)';
  ctx.beginPath();ctx.ellipse(x,y,radius,radius*1.65,0,0,Math.PI*2);ctx.fill();
  if(i%5===0){
   ctx.strokeStyle='rgba(173,204,209,.12)';ctx.lineWidth=.65;
   ctx.beginPath();ctx.moveTo(x,y+2);ctx.lineTo(x+1,y+8+(i%4)*3);ctx.stroke();
  }
 }
 ctx.restore();
 // Keep only the articulated paired wipers painted above. A second, later
 // simplified wiper pass used to overpaint the detailed blades and rubber seal,
 // creating four overlapping arms on the windshield at mobile resolution.
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 const material=new THREE.MeshStandardMaterial({map,metalness:.18,roughness:.29});
 busGlazingAssets.set(THREE,material);
 return material;
}
// Compound-curved laminated bus windscreen: a softly crowned centre, tapered
// shoulders and progressive rake. One indexed mesh and the existing PBR atlas;
// four vertical strips keep the curved reflections smooth on mobile.
function makeBusCurvedWindshield(THREE,material){
 const positions=[],uvs=[],indices=[],segments=8,rows=4;
 for(let row=0;row<=rows;row++){
  const t=row/rows,y=1.745+t*.83;
  for(let i=0;i<=segments;i++){
   const nx=i/segments*2-1;
   const shoulder=Math.pow(Math.abs(nx),2);
   const x=nx*(.90-.025*t);
   // Crown is deepest at mid-glass, fading into the metal window seal.
   const crown=.042*(1-shoulder)*Math.sin(Math.PI*t);
   // Progressive bus windscreen rake and subtly wrapped A-pillars: the upper
   // glass sits farther back, with curved shoulders instead of a flat slab.
   // Preserve the original front envelope at the lower seal and all collision logic.
   const rake=.105*t*t;
   const z=2.335-rake+.028*(1-shoulder)+crown-.026*shoulder*t;
   positions.push(x,y,z);uvs.push(i/segments,t);
  }
 }
 for(let row=0;row<rows;row++)for(let i=0;i<segments;i++){
  const a=row*(segments+1)+i,b=a+1,c=a+segments+1,d=c+1;
  indices.push(a,b,c,b,d,c);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='bangkok-bus-compound-curved-pbr-windshield';
 return mesh;
}
// Paired Bangkok bus wing mirrors: curved support arms and broad vertical
// housings baked into one indexed vertex-colour PBR mesh (one draw call).
// Mirrors stay inside the decorative vehicle envelope; no collision changes.
function makeBusWingMirrors(THREE){
 const positions=[],colors=[],indices=[];
 const steel=new THREE.Color(0x414b50),housing=new THREE.Color(0x1c252b),
  glass=new THREE.Color(0x7c9ca6),glint=new THREE.Color(0xb9cbd0);
 function vertex(x,y,z,color){
  const id=positions.length/3;positions.push(x,y,z);
  colors.push(color.r,color.g,color.b);return id;
 }
 function quad(a,b,c,d,color){
  const start=positions.length/3;
  for(const p of [a,b,c,d])vertex(...p,color);
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 // Folded pressed-metal rain visor over the bus windscreen; the existing
 // vertex-colour mirror mesh carries all three surfaces in one draw call.
 const visorTop=new THREE.Color(0x66767b),visorLip=new THREE.Color(0x29363c),visorShade=new THREE.Color(0x121e24);
 quad([-.94,2.66,2.265],[.94,2.66,2.265],[.91,2.72,2.25],[-.91,2.72,2.25],visorTop);
 quad([-.94,2.66,2.265],[.94,2.66,2.265],[.94,2.625,2.28],[-.94,2.625,2.28],visorLip);
 quad([-.94,2.625,2.28],[.94,2.625,2.28],[.91,2.72,2.25],[-.91,2.72,2.25],visorShade);
 // Follow the raked upper glass with the visor and A-pillars; otherwise the
 // old upright trim floats visibly ahead of the windscreen at the roofline.
 // Pressed-steel A-pillars and a lower scuttle frame the curved windshield.
 // Share the existing wing-mirror vertex-colour PBR mesh: no new draw calls.
 const pillarOuter=new THREE.Color(0x65747a),pillarInset=new THREE.Color(0x202e35),
  scuttleTop=new THREE.Color(0x89969a);
 for(const side of [-1,1]){
  const lowerInner=side*.895,upperInner=side*.87;
  const lowerOuter=side*.965,upperOuter=side*.94;
  quad([lowerInner,1.73,2.374],[lowerOuter,1.73,2.374],
   [upperOuter,2.645,2.235],[upperInner,2.645,2.235],pillarOuter);
  quad([lowerInner,1.76,2.382],[lowerInner+side*.017,1.76,2.382],
   [upperInner+side*.017,2.62,2.245],[upperInner,2.62,2.245],pillarInset);
 }
 quad([-.91,1.735,2.39],[.91,1.735,2.39],
  [.91,1.785,2.39],[-.91,1.785,2.39],scuttleTop);
 // Raised pressed-steel roof rain gutters on the Bangkok bus cab. Their
 // shallow outward lips catch the silhouette above the windshield, rather
 // than relying on a flat texture. Share the existing mirror/visor PBR mesh:
 // no additional material, mesh, draw call, light or texture.
 const gutterSteel=new THREE.Color(0x65757b),gutterShadow=new THREE.Color(0x202d33);
 for(const side of [-1,1]){
  const inner=side*.89,outer=side*.99;
  quad([inner,2.69,2.28],[outer,2.69,2.28],
   [outer,2.68,1.58],[inner,2.68,1.58],gutterSteel);
  quad([outer,2.69,2.28],[outer,2.73,2.28],
   [outer,2.72,1.58],[outer,2.68,1.58],gutterShadow);
  quad([inner,2.69,2.28],[inner,2.70,2.28],
   [inner,2.69,1.58],[inner,2.68,1.58],gutterSteel);
 }
 // Amber clearance lamps across the roofline: on Bangkok expressway buses
 // these read as a continuous warm marker at night, not toy-like roof blocks.
 // Fold all lenses and dark rubber surrounds into the existing mirror/visor
 // vertex-colour PBR mesh: zero extra meshes, materials or draw calls.
 const lampRubber=new THREE.Color(0x1a2226),lampAmber=new THREE.Color(0xe8a34d),
  lampGlint=new THREE.Color(0xffd493);
 for(const x of [-.72,-.36,0,.36,.72]){
  const z=2.398,y=2.704,w=.068;
  quad([x-w,y,z],[x+w,y,z],[x+w,y+.058,z],[x-w,y+.058,z],lampRubber);
  quad([x-w+.012,y+.012,z+.004],[x+w-.012,y+.012,z+.004],
   [x+w-.012,y+.049,z+.004],[x-w+.012,y+.049,z+.004],lampAmber);
  quad([x-w+.017,y+.039,z+.006],[x+w-.017,y+.039,z+.006],
   [x+w-.017,y+.046,z+.006],[x-w+.017,y+.046,z+.006],lampGlint);
 }
 // Low-profile rooftop HVAC intake: a pressed-metal service housing with
 // recessed ventilation louvers, visible above Bangkok traffic silhouettes.
 // Fold into the existing vertex-colour bus mirror/visor mesh: zero extra draws.
 const hvacTop=new THREE.Color(0x718087),hvacSide=new THREE.Color(0x35454c),
  hvacSlot=new THREE.Color(0x111e25),hvacEdge=new THREE.Color(0x9aa6a7);
 quad([-.48,2.74,.90],[.48,2.74,.90],[.48,2.74,-.18],[-.48,2.74,-.18],hvacTop);
 quad([-.48,2.69,.90],[.48,2.69,.90],[.48,2.74,.90],[-.48,2.74,.90],hvacSide);
 quad([-.48,2.69,-.18],[.48,2.69,-.18],[.48,2.74,-.18],[-.48,2.74,-.18],hvacSide);
 for(const side of [-1,1]){
  const x=side*.48;
  quad([x,2.69,-.18],[x,2.69,.90],[x,2.74,.90],[x,2.74,-.18],hvacSide);
 }
 for(let i=0;i<8;i++){
  const z=-.10+i*.12;
  quad([-.39,2.746,z],[.39,2.746,z],[.39,2.746,z+.047],[-.39,2.746,z+.047],hvacSlot);
  quad([-.39,2.748,z+.047],[.39,2.748,z+.047],
   [.39,2.748,z+.058],[-.39,2.748,z+.058],hvacEdge);
 }
 for(const side of [-1,1]){
  // Two angled steel braces support each mirror at the front cab corner.
  for(const [y,z] of [[2.27,1.98],[2.05,2.08]]){
   const a=[side*1.025,y,z],b=[side*1.19,y+.065,z+.075];
   const width=.025;
   quad([a[0],a[1]-width,a[2]],[b[0],b[1]-width,b[2]],
    [b[0],b[1]+width,b[2]],[a[0],a[1]+width,a[2]],steel);
  }
  const x=side*1.195,z=2.14,y0=1.96,y1=2.45,half=.135;
  // Front/rear housing plus reflective insert, not a flat floating rectangle.
  quad([x-half,y0,z],[x+half,y0,z],[x+half,y1,z],[x-half,y1,z],housing);
  quad([x-half+.018,y0+.025,z+.012],[x+half-.018,y0+.025,z+.012],
   [x+half-.018,y1-.025,z+.012],[x-half+.018,y1-.025,z+.012],glass);
  quad([x-half+.03,y1-.12,z+.015],[x+half-.045,y1-.12,z+.015],
   [x+half-.055,y1-.045,z+.015],[x-half+.045,y1-.045,z+.015],glint);
  // Real depth for both mirror housings, in the existing single PBR draw call.
  const back=z-.055,front=z+.012;
  quad([x-half,y0,back],[x+half,y0,back],[x+half,y1,back],[x-half,y1,back],housing);
  quad([x-half,y0,back],[x-half,y0,front],[x-half,y1,front],[x-half,y1,back],steel);
  quad([x+half,y0,front],[x+half,y0,back],[x+half,y1,back],[x+half,y1,front],steel);
  quad([x-half,y1,back],[x+half,y1,back],[x+half,y1,front],[x-half,y1,front],housing);
  quad([x-half,y0,front],[x+half,y0,front],[x+half,y0,back],[x-half,y0,back],housing);
  // Cast-metal mirror shells carry a recessed amber turn repeater on the
  // outside edge. Vertex colours share the existing mirror PBR draw call.
  // A narrow black gasket and inset lens add depth without dynamic lights.
  const outer=x+side*half,inner=outer-side*.065;
  const inset=side*.008;
  quad([inner,2.075,front+.006],[outer,2.075,front+.006],
   [outer,2.185,front+.006],[inner,2.185,front+.006],housing);
  const amber=new THREE.Color(0xd88a35),lit=new THREE.Color(0xf4c46e);
  quad([inner+inset,2.093,front+.009],[outer-inset,2.093,front+.009],
   [outer-inset,2.162,front+.009],[inner+inset,2.162,front+.009],amber);
  quad([inner+inset,2.151,front+.011],[outer-inset,2.151,front+.011],
   [outer-inset,2.163,front+.011],[inner+inset,2.163,front+.011],lit);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
  vertexColors:true,metalness:.36,roughness:.48,side:THREE.DoubleSide
 }));
 mesh.name='bangkok-bus-paired-wing-mirrors';
 return mesh;
}
function makeBusRoutePanel(THREE,material){
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.23),material);
 mesh.position.set(0,2.7,2.315);
 mesh.name='bangkok-bus-front-route-panel';
 return mesh;
}
// Keep route 511 consistent on the windscreen, front destination and both flanks.
// This corrects the contradictory route 8/511 signage without new geometry or textures.
// A real bilingual route panel replaces an existing blank window: zero extra meshes.
function makeBusDestination(THREE){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#08161c';ctx.fillRect(0,0,512,128);
 ctx.fillStyle='#e0a74e';ctx.fillRect(0,0,512,5);ctx.fillRect(0,123,512,5);
 // Expressway-specific bilingual destination replaces the generic city label;
 // keep the route number, text baselines, and existing texture budget.
 // Backlit amber dot-matrix route board: bloom is baked into this existing
 // atlas, with a crisp LED core for readability on small mobile screens.
 // A darker divider separates the service number from the destination.
 ctx.fillStyle='#10272b';ctx.fillRect(173,15,3,98);
 ctx.fillStyle='rgba(247,164,65,.20)';ctx.fillRect(181,17,3,94);
 ctx.save();
 ctx.textBaseline='middle';
 ctx.shadowColor='#ff9c38';ctx.shadowBlur=12;
 ctx.fillStyle='#e9a04b';ctx.font='bold 76px sans-serif';ctx.fillText('511',14,65);
 ctx.font='bold 54px sans-serif';ctx.fillText('ทางด่วน',195,56);
 ctx.shadowBlur=0;
 ctx.fillStyle='#ffe3a0';ctx.font='bold 76px sans-serif';ctx.fillText('511',14,65);
 ctx.fillStyle='#ffe6ac';ctx.font='bold 54px sans-serif';ctx.fillText('ทางด่วน',195,56);
 ctx.fillStyle='#d5dbb8';ctx.font='bold 25px sans-serif';ctx.fillText('EXPRESSWAY',205,100);
 ctx.restore();
 // Physical LED strip and small service indicators give the panel depth,
 // without adding geometry, lighting or a second texture.
 ctx.fillStyle='rgba(255,219,145,.30)';ctx.fillRect(10,8,492,2);
 for(const x of [18,488]){
  ctx.fillStyle='#df8d34';ctx.fillRect(x,111,6,3);
  ctx.fillStyle='rgba(255,190,93,.32)';ctx.fillRect(x-2,109,10,1);
 }
 // Subtle dark LED pixel gaps on the existing destination sign atlas.
 // The sign stays readable and requires no extra mesh or texture.
 ctx.save();
 ctx.fillStyle='rgba(3,13,16,.42)';
 for(let y=9;y<119;y+=6){
  for(let x=9;x<503;x+=6)ctx.fillRect(x,y,1.5,1.5);
 }
 ctx.restore();
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return new THREE.MeshBasicMaterial({map,toneMapped:false});
}
// One weathered Bangkok bus route/livery atlas for both flanks. The two panels
// share one PBR mesh/draw call and one 512x64 texture per cached bus template.
function makeBusSideLivery(THREE){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=64;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#e5dfcf';ctx.fillRect(0,0,512,64);
 // Full-width enamel livery with real-world panel shading: lighter crown,
 // deep blue lower edge and worn reflective finish. Baked once per bus template;
 // replaces the flat toy-like blue stripe without adding GPU work.
 const enamel=ctx.createLinearGradient(0,7,0,50);
 enamel.addColorStop(0,'#397c91');
 enamel.addColorStop(.18,'#285f7a');
 enamel.addColorStop(.65,'#1c4c67');
 enamel.addColorStop(1,'#102f46');
 ctx.fillStyle=enamel;ctx.fillRect(0,7,512,43);
 const sideLight=ctx.createLinearGradient(0,0,512,0);
 sideLight.addColorStop(0,'rgba(240,228,197,.13)');
 sideLight.addColorStop(.22,'rgba(240,228,197,.02)');
 sideLight.addColorStop(.72,'rgba(4,18,27,.04)');
 sideLight.addColorStop(1,'rgba(3,13,22,.26)');
 ctx.fillStyle=sideLight;ctx.fillRect(0,7,512,43);
 ctx.fillStyle='rgba(246,239,211,.17)';ctx.fillRect(0,10,512,2);
 ctx.fillStyle='rgba(3,17,26,.22)';ctx.fillRect(0,46,512,3);
 // Baked broad sodium-vapor and passing-traffic reflections on enamel.
 // Uses the existing side atlas and material, without extra draw calls.
 ctx.save();
 ctx.beginPath();ctx.rect(0,7,512,43);ctx.clip();
 ctx.globalCompositeOperation='screen';
 for(const [x,width,alpha] of [[-35,120,.13],[170,92,.10],[405,138,.15]]){
  const reflection=ctx.createLinearGradient(x,0,x+width,0);
  reflection.addColorStop(0,'rgba(255,207,135,0)');
  reflection.addColorStop(.36,'rgba(255,207,135,'+alpha+')');
  reflection.addColorStop(.55,'rgba(250,237,208,'+(alpha*.8)+')');
  reflection.addColorStop(1,'rgba(255,207,135,0)');
  ctx.fillStyle=reflection;
  ctx.beginPath();ctx.moveTo(x+12,7);ctx.lineTo(x+width,7);
  ctx.lineTo(x+width-38,50);ctx.lineTo(x-12,50);ctx.closePath();ctx.fill();
 }
 ctx.restore();
 ctx.fillStyle='#d9b16a';ctx.fillRect(0,4,512,3);
 ctx.fillStyle='#f3d69a';ctx.fillRect(0,51,512,4);
 // Route number, Thai destination and an English identifier are painted on
 // the bus body rather than separate geometry or real-time text sprites.
 ctx.fillStyle='#f8e6b4';ctx.fillRect(10,11,74,34);
 ctx.fillStyle='#183b50';ctx.font='bold 26px sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('511',47,28);
 ctx.textAlign='left';ctx.fillStyle='#fff2d4';
 ctx.font='bold 23px sans-serif';ctx.fillText('ทางด่วน',95,28);
 ctx.font='bold 13px sans-serif';ctx.fillText('EXPRESSWAY SERVICE',96,44);
 ctx.fillStyle='rgba(26,36,41,.15)';
 for(let i=0;i<54;i++){
  const x=(i*79+23)%512,y=(i*17+11)%64;
  ctx.fillRect(x,y,1+(i%3),1+(i%2));
 }
 // Weathered pressed-metal bodywork: panel joins, rivets and rain-borne
 // road grime baked into the existing livery atlas, with no extra geometry.
 // Keep destination lettering clear by placing streaks below the text band.
 ctx.fillStyle='rgba(11,28,37,.27)';
 for(const seam of [4,164,328,505])ctx.fillRect(seam,7,2,43);
 for(let i=0;i<36;i++){
  const x=(i*83+17)%512,y=47+(i*7)%6;
  ctx.fillStyle=i%3===0?'rgba(18,32,38,.28)':'rgba(93,80,63,.20)';
  ctx.fillRect(x,y,1+(i%3),3+(i%5));
 }
 ctx.fillStyle='rgba(228,230,218,.52)';
 for(const seam of [4,164,328,505])for(const y of [10,45]){
  ctx.beginPath();ctx.arc(seam+4,y,1.3,0,Math.PI*2);ctx.fill();
 }
 // Two-leaf passenger entrance: narrow recessed joints, rubber seals, and
 // inset grab handles painted into the shared side panel. No extra draw calls.
 // Keep route lettering untouched: doors are indicated only below the band.
 ctx.fillStyle='rgba(8,21,27,.68)';
 for(const x of [348,376,404])ctx.fillRect(x,46,2,18);
 ctx.fillStyle='rgba(213,220,209,.35)';
 for(const x of [351,379,407])ctx.fillRect(x,46,1,16);
 ctx.fillStyle='rgba(6,18,23,.55)';
 for(const x of [366,392])ctx.fillRect(x,50,3,8);
 ctx.fillStyle='rgba(236,226,195,.68)';
 for(const x of [367,393])ctx.fillRect(x,51,1,5);
 // Reflective amber side-marker strips and rear-quarter diagonal conspicuity
 // markings are baked into the existing bus livery atlas (no extra geometry).
 // Keep the route text band above y=45 unobstructed.
 ctx.fillStyle='rgba(255,205,105,.88)';
 for(const x of [18,250,470]){
  ctx.fillRect(x,55,18,4);
  ctx.fillStyle='rgba(255,241,183,.72)';ctx.fillRect(x+2,55,12,1);
  ctx.fillStyle='rgba(255,205,105,.88)';
 }
 ctx.save();ctx.beginPath();ctx.rect(405,55,60,7);ctx.clip();
 ctx.strokeStyle='rgba(255,218,124,.78)';ctx.lineWidth=4;
 for(let x=399;x<476;x+=12){ctx.beginPath();ctx.moveTo(x,63);ctx.lineTo(x+10,54);ctx.stroke();}
 ctx.restore();
 // Weathered Bangkok bus side panels: lower sill shadows, wheel-spray grime,
 // and intermittent reflected street lighting baked into the existing atlas.
 // Keep the route text at y=11..44 unobstructed; no new geometry/draw calls.
 const sill=ctx.createLinearGradient(0,48,0,64);
 sill.addColorStop(0,'rgba(16,28,35,0)');
 sill.addColorStop(.65,'rgba(16,28,35,.22)');
 sill.addColorStop(1,'rgba(10,20,25,.48)');
 ctx.fillStyle=sill;ctx.fillRect(0,48,512,16);
 for(const wheelCenter of [118,390]){
  for(let i=0;i<28;i++){
   const x=wheelCenter-49+(i*37)%99;
   const y=49+(i*13)%14;
   const distance=Math.abs(x-wheelCenter)/50;
   ctx.fillStyle=i%3===0?'rgba(38,37,32,.24)':'rgba(93,83,67,.18)';
   ctx.fillRect(x,y,1+(i%3),Math.max(1,Math.round((1-distance)*4)));
  }
 }
 ctx.fillStyle='rgba(244,227,180,.20)';
 for(const x of [23,194,345,485])ctx.fillRect(x,49,31,1);
 ctx.fillStyle='rgba(240,235,218,.12)';
 ctx.fillRect(270,10,6,38);ctx.fillRect(439,10,3,38);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 // Curved pressed-steel flank with recessed passenger-door bay; indexed
 // vertices share the existing PBR atlas and one bus-side draw call.
 const geometry=new THREE.BufferGeometry(),positions=[],uvs=[],indices=[];
 const lengthSteps=12,heightSteps=3;
 for(const side of [-1,1]){
  const base=positions.length/3;
  for(let row=0;row<=heightSteps;row++){
   const v=row/heightSteps,y=1.20+.44*v;
   for(let col=0;col<=lengthSteps;col++){
    const u=col/lengthSteps,z=-1.92+3.84*u;
    const crown=.036*Math.sin(Math.PI*v)*Math.sin(Math.PI*u);
    const door=(u>.67&&u<.84)?-.014*Math.sin(Math.PI*(u-.67)/.17):0;
    positions.push(side*(1.085+crown+door),y,z);
    uvs.push(side<0?u:1-u,v);
   }
  }
  for(let row=0;row<heightSteps;row++)for(let col=0;col<lengthSteps;col++){
   const a=base+row*(lengthSteps+1)+col,b=a+1,c=a+lengthSteps+1,d=c+1;
   if(side<0)indices.push(a,b,d,a,d,c);
   else indices.push(a,d,b,a,c,d);
  }
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
  map,metalness:.08,roughness:.66,side:THREE.DoubleSide
 }));
 mesh.name='bangkok-bus-bilingual-side-livery';
 return mesh;
}
// Single textured front fascia: a two-triangle PBR replacement for two box lights.
// All details are baked once per cached bus, avoiding dynamic lighting.
function makeBusFrontFascia(THREE){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const ctx=canvas.getContext('2d'),body=ctx.createLinearGradient(0,0,0,192);
 body.addColorStop(0,'#e1dcd0');body.addColorStop(.55,'#b9b9b1');body.addColorStop(1,'#4c5961');
 ctx.fillStyle=body;ctx.fillRect(0,0,512,192);
 // Pressed-metal front panel: broad shoulder highlights and a recessed
 // central nose replace the flat, toy-like slab without extra geometry.
 const shoulder=ctx.createLinearGradient(0,0,512,0);
 shoulder.addColorStop(0,'rgba(17,28,35,.38)');
 shoulder.addColorStop(.14,'rgba(244,247,236,.24)');
 shoulder.addColorStop(.35,'rgba(243,246,236,.08)');
 shoulder.addColorStop(.5,'rgba(16,31,39,.21)');
 shoulder.addColorStop(.65,'rgba(243,246,236,.08)');
 shoulder.addColorStop(.86,'rgba(244,247,236,.24)');
 shoulder.addColorStop(1,'rgba(17,28,35,.38)');
 ctx.fillStyle=shoulder;ctx.fillRect(0,0,512,121);
 // Curved hood break and stamped lower lip follow the body contours.
 ctx.strokeStyle='rgba(244,246,235,.34)';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(8,19);ctx.quadraticCurveTo(256,4,504,19);ctx.stroke();
 ctx.strokeStyle='rgba(23,36,44,.37)';ctx.lineWidth=4;
 ctx.beginPath();ctx.moveTo(10,95);ctx.quadraticCurveTo(256,106,502,95);ctx.stroke();
 ctx.fillStyle='#24323a';ctx.fillRect(112,31,288,88);
 for(let i=0;i<7;i++){
  ctx.fillStyle=i%2?'#14242b':'#1b2d35';ctx.fillRect(119,45+i*10,274,5);
  ctx.fillStyle='rgba(221,231,229,.18)';ctx.fillRect(119,44+i*10,274,1);
 }
 // Integrated headlamps, projector lenses and amber indicators.
 for(const x of [12,408]){
  ctx.fillStyle='#202d35';ctx.fillRect(x,26,92,62);
  const lens=ctx.createLinearGradient(x,30,x+85,83);
  lens.addColorStop(0,'#e5e9e3');lens.addColorStop(.42,'#9baeb8');lens.addColorStop(1,'#405662');
  ctx.fillStyle=lens;ctx.fillRect(x+6,32,80,41);
  ctx.fillStyle='#f2c06c';ctx.fillRect(x+6,76,80,7);
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x+11,36,64,3);
  // Dual inset projector bowls and chrome rings, baked into the existing atlas.
  // No extra geometry, texture or draw calls on mobile.
  for(const cx of [x+30,x+65]){
   const bowl=ctx.createRadialGradient(cx-3,52,2,cx,53,17);
   bowl.addColorStop(0,'#f9f5df');bowl.addColorStop(.28,'#b7d1d8');
   bowl.addColorStop(.55,'#344c59');bowl.addColorStop(.82,'#9eb1b6');
   bowl.addColorStop(1,'#182a34');
   ctx.fillStyle=bowl;ctx.beginPath();ctx.ellipse(cx,53,15,15,0,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='rgba(243,248,236,.85)';ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(cx,53,12,12,0,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle='rgba(255,255,245,.8)';
   ctx.beginPath();ctx.ellipse(cx-4,48,3,2,-.3,0,Math.PI*2);ctx.fill();
  }
 }
 // Recessed fog lamps and contoured bumper corners are baked into the same
 // fascia atlas: no extra meshes, lights, textures or mobile draw calls.
 for(const x of [13,443]){
  ctx.fillStyle='#34434b';
  ctx.beginPath();ctx.moveTo(x,105);ctx.lineTo(x+56,105);
  ctx.lineTo(x+50,128);ctx.lineTo(x+8,128);ctx.closePath();ctx.fill();
  ctx.fillStyle='#111e26';ctx.beginPath();ctx.ellipse(x+28,116,19,10,0,0,Math.PI*2);ctx.fill();
  const fog=ctx.createRadialGradient(x+25,113,1,x+28,116,16);
  fog.addColorStop(0,'#e6e6d4');fog.addColorStop(.45,'#a7b5b5');fog.addColorStop(1,'#3d535c');
  ctx.fillStyle=fog;ctx.beginPath();ctx.ellipse(x+28,116,14,7,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(230,234,228,.32)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x+8,103);ctx.lineTo(x+48,103);ctx.stroke();
 }
 // Dark recessed air intake with a sloped painted lip adds full-width depth.
 ctx.fillStyle='#53636b';ctx.beginPath();ctx.moveTo(114,110);
 ctx.lineTo(398,110);ctx.lineTo(389,125);ctx.lineTo(123,125);ctx.closePath();ctx.fill();
 ctx.fillStyle='#192b34';ctx.fillRect(129,113,254,8);
 for(let i=0;i<14;i++){
  ctx.fillStyle='rgba(199,207,206,.21)';ctx.fillRect(134+i*18,113,2,8);
 }
 // Steel bumper, tow sockets and fictional Bangkok plate.
 ctx.fillStyle='#303f49';ctx.fillRect(0,122,512,14);
 ctx.fillStyle='#89969a';ctx.fillRect(0,138,512,30);
 ctx.fillStyle='#d7dad2';ctx.fillRect(0,169,512,7);
 ctx.fillStyle='#1e2a31';ctx.fillRect(26,143,38,12);ctx.fillRect(448,143,38,12);
 ctx.fillStyle='#242d31';ctx.fillRect(201,132,110,47);
 ctx.fillStyle='#f1eee2';ctx.fillRect(207,137,98,37);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#27363c';
 ctx.font='bold 18px sans-serif';ctx.fillText('กท ๘๐๘',256,150);
 ctx.font='11px sans-serif';ctx.fillText('กรุงเทพมหานคร',256,165);
 for(let i=0;i<40;i++){
  const x=(i*79+17)%512,y=108+(i*29)%75;
  ctx.fillStyle='rgba(32,37,36,.09)';ctx.fillRect(x,y,1+(i%3),1+(i%2));
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 // Curved stamped-metal nose, sharing the existing fascia texture and material.
 // Sixteen triangles instead of two; no new draw calls or collision changes.
 const positions=[],uvs=[],indices=[],segments=8,rows=4;
 // Pressed-steel front: tapered shoulder edges and a rounded lower apron.
 // Keep the same material, texture, mesh count and collision envelope.
 for(let row=0;row<=rows;row++){
  const v=row/rows,y=(v-.5)*.72;
  const shoulder=1-.035*Math.pow(Math.abs(v-.52)*2,2);
  for(let i=0;i<=segments;i++){
   const nx=i/segments*2-1;
   // Rounded pressed-steel nose: outer lamp pockets turn back into the
   // side panels, while the central grille stands forward of the apron.
   // All deformation stays within 6cm of the original decorative fascia.
   const crown=1-nx*nx;
   const edgeTurn=.052*Math.pow(Math.abs(nx),3);
   const grilleBulge=.039*Math.exp(-Math.pow(nx/.57,4))*Math.sin(Math.PI*v);
   const bumperRoll=.026*Math.sin(Math.PI*v)*crown;
   const z=.035*crown+bumperRoll+grilleBulge-edgeTurn
    -.018*(1-v)*Math.abs(nx);
   positions.push(nx*shoulder,y,z);
   uvs.push(i/segments,v);
  }
 }
 for(let row=0;row<rows;row++)for(let i=0;i<segments;i++){
  const a=row*(segments+1)+i,b=a+1,c=a+segments+1,d=c+1;
  indices.push(a,b,c,b,d,c);
 }
 const fasciaGeometry=new THREE.BufferGeometry();
 fasciaGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 fasciaGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 fasciaGeometry.setIndex(indices);fasciaGeometry.computeVertexNormals();
 const mesh=new THREE.Mesh(fasciaGeometry,
  new THREE.MeshStandardMaterial({map,metalness:.23,roughness:.52}));
 mesh.position.set(0,.8,2.30);mesh.name='bangkok-bus-pbr-front-fascia';
 return mesh;
}

// Cache the 512x128 bus side-glazing atlas and PBR material per Three.js runtime.
// Repeated buses share the GPU upload; the four varied windows stay unchanged.
const busSideGlazingAssets=new WeakMap();
// Four side windows are baked into one weathered PBR atlas per expressway bus.
// Two planes replace eight separate glazing boxes: six fewer draw calls per bus.
function makeBusSideWindows(THREE){
 const cached=busSideGlazingAssets.get(THREE);
 if(cached)return cached;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#d8d1c4';ctx.fillRect(0,0,512,128);
 for(let i=0;i<4;i++){
  const x=i*128,glaze=ctx.createLinearGradient(x+7,9,x+119,115);
  glaze.addColorStop(0,'#627c87');glaze.addColorStop(.45,'#2b4350');glaze.addColorStop(1,'#101f2a');
  // Painted window pillars and inset rubber seals are part of the atlas.
  ctx.fillStyle='#313a40';ctx.fillRect(x+3,3,122,122);
  ctx.fillStyle=glaze;ctx.fillRect(x+10,10,108,108);
  // Recessed warm cabin light: varied occupied/unoccupied windows on a night bus.
  // Painted into the existing atlas, so there are no new meshes or lights.
  if(i!==2){
   const cabin=ctx.createLinearGradient(x+10,12,x+10,113);
   cabin.addColorStop(0,'rgba(247,193,105,.27)');
   cabin.addColorStop(.48,'rgba(209,145,75,.09)');
   cabin.addColorStop(1,'rgba(209,145,75,0)');
   ctx.fillStyle=cabin;ctx.fillRect(x+11,11,106,102);
   ctx.fillStyle='rgba(255,220,152,.35)';
   ctx.fillRect(x+37,14,52,2);
  }
  // Reflections of the expressway's concrete parapets and elevated towers.
  // A faint, skewed horizon across each pane breaks up the flat blue glazing;
  // all marks are baked into the existing shared 512x128 atlas (zero draw calls).
  ctx.save();
  ctx.beginPath();ctx.rect(x+11,11,106,102);ctx.clip();
  ctx.globalCompositeOperation='screen';
  ctx.fillStyle='rgba(145,170,179,.10)';
  for(const [offset,width,height] of [[13,17,31],[36,12,45],[59,22,27],[91,15,39]]){
   ctx.fillRect(x+offset,17,width,height);
   ctx.fillStyle='rgba(226,194,146,.12)';
   for(let wy=23;wy<17+height;wy+=12)
    ctx.fillRect(x+offset+4,wy,3,4);
   ctx.fillStyle='rgba(145,170,179,.10)';
  }
  ctx.strokeStyle='rgba(211,223,222,.17)';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+9,60+i*2);ctx.lineTo(x+120,44+i*2);ctx.stroke();
  ctx.strokeStyle='rgba(14,26,33,.22)';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(x+9,68+i*2);ctx.lineTo(x+120,52+i*2);ctx.stroke();
  ctx.restore();
  // Streetlight reflection and rain tracks baked into existing bus window atlas.
  const lamp=ctx.createLinearGradient(x+16,0,x+110,0);
  lamp.addColorStop(0,'rgba(255,214,151,0)');
  lamp.addColorStop(.30,'rgba(255,214,151,.14)');
  lamp.addColorStop(.38,'rgba(255,231,185,.25)');
  lamp.addColorStop(.52,'rgba(255,214,151,0)');
  lamp.addColorStop(1,'rgba(255,214,151,0)');
  ctx.fillStyle=lamp;ctx.fillRect(x+14,13,96,98);
  for(let streak=0;streak<9;streak++){
   const sx=x+15+(streak*37+i*11)%95;
   const sy=18+(streak*19+i*7)%48;
   ctx.fillStyle=streak%3===0?'rgba(211,224,225,.18)':'rgba(173,196,204,.10)';
   ctx.fillRect(sx,sy,1,11+(streak*7)%30);
  }
  // Emergency-exit decals and a restrained amber grab rail are printed on the
  // existing side-window atlas, rather than adding geometry per moving bus.
  // Keep the upper glazing mostly clear so cabin silhouettes remain readable.
  if(i===1 || i===3){
   ctx.fillStyle='rgba(233,239,221,.70)';ctx.fillRect(x+77,22,32,18);
   ctx.fillStyle='#294e4b';ctx.font='bold 10px sans-serif';
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText('EXIT',x+93,31);
   ctx.textAlign='left';
  }
  ctx.fillStyle='rgba(218,161,83,.55)';ctx.fillRect(x+12,105,104,2);
  // Sliding window frames, top ventilation panes and a physical latch line
  // make the four side windows read as working Bangkok bus glazing rather than
  // a continuous tinted slab. All details are baked into the existing atlas.
  ctx.fillStyle='rgba(17,29,35,.85)';ctx.fillRect(x+10,49,108,4);
  ctx.fillStyle='rgba(196,205,200,.40)';ctx.fillRect(x+11,49,106,1);
  ctx.fillStyle='rgba(14,26,33,.65)';ctx.fillRect(x+10,10,2,108);
  ctx.fillRect(x+116,10,2,108);
  ctx.fillStyle='rgba(208,215,207,.48)';ctx.fillRect(x+107,46,7,2);
  ctx.fillStyle='rgba(13,23,29,.74)';ctx.fillRect(x+107,48,7,2);
  // A slightly ajar upper ventilation pane on alternating windows reveals
  // a dark cabin gap, with a narrow aluminium edge catching streetlights.
  if(i===0 || i===2){
   ctx.fillStyle='rgba(8,17,22,.78)';ctx.fillRect(x+19,19,86,6);
   ctx.fillStyle='rgba(197,209,207,.48)';ctx.fillRect(x+19,25,86,2);
   ctx.fillStyle='rgba(255,211,139,.18)';ctx.fillRect(x+21,20,82,1);
  }
  // Fabric curtains add a recognizable Bangkok commuter-bus silhouette.
  // Drawn into the existing side-window atlas, with no additional GPU draw.
  if(i===0 || i===3){
   const left=x+12,top=13,width=i===0?31:25,bottom=104;
   const cloth=ctx.createLinearGradient(left,top,left+width,top);
   cloth.addColorStop(0,'#303832');cloth.addColorStop(.3,'#8b806c');
   cloth.addColorStop(.6,'#494c43');cloth.addColorStop(1,'#9c8a6e');
   ctx.fillStyle=cloth;ctx.beginPath();ctx.moveTo(left,top);
   ctx.lineTo(left+width,top);
   ctx.bezierCurveTo(left+width-4,46,left+width+2,78,left+width-3,bottom);
   ctx.quadraticCurveTo(left+width*.5,bottom+5,left,bottom-2);
   ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(225,204,163,.28)';ctx.lineWidth=1;
   for(let fold=1;fold<4;fold++){
    const fx=left+fold*width/4;
    ctx.beginPath();ctx.moveTo(fx,top);
    ctx.bezierCurveTo(fx-3,46,fx+3,77,fx-1,bottom);ctx.stroke();
   }
   ctx.strokeStyle='rgba(31,33,29,.7)';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(left,bottom-2);
   ctx.quadraticCurveTo(left+width*.5,bottom+5,left+width-3,bottom);ctx.stroke();
  }
  // Seat backs, articulated shoulders and alternating occupied seats read
  // as a real night commuter cabin rather than identical floating head blobs.
  // Everything remains in the existing shared side-window texture atlas.
  ctx.fillStyle='rgba(10,21,28,.70)';
  ctx.fillRect(x+12,91,106,23);
  ctx.fillStyle='rgba(111,127,124,.32)';
  for(const seatX of [x+26,x+75]){
   ctx.beginPath();ctx.roundRect(seatX,77,34,34,7);ctx.fill();
  }
  if(i!==2){
   const cx=x+(i===0?83:i===1?42:73);
   ctx.fillStyle='rgba(12,19,25,.87)';
   ctx.beginPath();ctx.ellipse(cx,69,11,14,-.07,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.moveTo(cx-15,87);
   ctx.quadraticCurveTo(cx-13,80,cx-5,81);
   ctx.lineTo(cx+9,81);ctx.quadraticCurveTo(cx+18,82,cx+19,92);
   ctx.lineTo(cx+16,108);ctx.lineTo(cx-17,108);ctx.closePath();ctx.fill();
   ctx.fillStyle='rgba(188,157,118,.15)';
   ctx.fillRect(cx-10,84,20,2);
  }
  // Warm overhead grab rail and two suspended straps create cabin depth.
  ctx.strokeStyle='rgba(218,178,104,.45)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x+17,30);ctx.lineTo(x+109,30);ctx.stroke();
  for(const strapX of [x+54,x+96]){
   ctx.beginPath();ctx.moveTo(strapX,30);ctx.lineTo(strapX,42);
   ctx.moveTo(strapX-4,42);ctx.lineTo(strapX+4,42);ctx.stroke();
  }
  ctx.fillStyle='rgba(211,230,233,.16)';
  ctx.beginPath();ctx.moveTo(x+20,12);ctx.lineTo(x+43,12);
  ctx.lineTo(x+22,114);ctx.lineTo(x+12,114);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(217,229,230,.12)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x+93,13);ctx.lineTo(x+67,112);ctx.stroke();
  // Weathered lower sill, drip marks and fine rubber trim.
  ctx.fillStyle='rgba(173,156,128,.16)';ctx.fillRect(x+10,111,108,7);
  for(let j=0;j<9;j++){
   const px=x+14+(j*37+i*11)%100,py=14+(j*23+i*7)%91;
   ctx.fillStyle='rgba(197,208,208,.10)';ctx.fillRect(px,py,1,4+j%7);
  }
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 const material=new THREE.MeshStandardMaterial({
  map,metalness:.12,roughness:.36,side:THREE.DoubleSide
 });
 busSideGlazingAssets.set(THREE,material);
 return material;
}
// One 256x64 baked rear light/plate atlas replaces two separate car tail lamps.
// The texture is created once per shared template, not on each hazard spawn.
function makeSportsCarRearFascia(THREE){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
 const ctx=canvas.getContext('2d');
 const panel=ctx.createLinearGradient(0,0,0,64);
 panel.addColorStop(0,'#2d3034');panel.addColorStop(.42,'#0e131a');panel.addColorStop(1,'#25282b');
 ctx.fillStyle=panel;ctx.fillRect(0,0,256,64);
 // The final illuminated plate is drawn after the lamp clusters below.
 // Avoid painting a second, hidden plate underneath it on the same atlas.
 for(const left of [true,false]){
  const x=left?7:181;
  // Sculpted tapered lamp housings follow the GT rear haunches instead of
  // reading as two flat rectangular decals. All shading is baked once.
  ctx.save();
  ctx.beginPath();
  if(left){ctx.moveTo(x+3,11);ctx.lineTo(x+64,9);ctx.quadraticCurveTo(x+69,10,x+66,17);ctx.lineTo(x+60,38);ctx.lineTo(x+9,40);ctx.quadraticCurveTo(x+2,36,x+3,11);}
  else{ctx.moveTo(x+4,9);ctx.lineTo(x+65,11);ctx.quadraticCurveTo(x+66,36,x+59,40);ctx.lineTo(x+8,38);ctx.quadraticCurveTo(x-1,12,x+4,9);}
  ctx.closePath();ctx.clip();
  const lens=ctx.createLinearGradient(x,9,x+68,40);
  lens.addColorStop(0,'#23090f');lens.addColorStop(.32,'#8b1724');
  lens.addColorStop(.64,'#b42b30');lens.addColorStop(1,'#290b12');
  ctx.fillStyle=lens;ctx.fillRect(x,8,68,34);
  ctx.fillStyle='rgba(255,212,197,.18)';ctx.fillRect(x+5,12,58,2);
  ctx.fillStyle='rgba(7,8,12,.38)';ctx.fillRect(x+4,36,60,4);
  ctx.restore();
  for(let j=0;j<4;j++){
   const lx=x+6+j*15;
   ctx.fillStyle='#ff3c3a';ctx.fillRect(lx,14,11,6);
   ctx.fillStyle='#f5242c';ctx.fillRect(lx,23,11,7);
   ctx.fillStyle='rgba(255,202,174,.46)';ctx.fillRect(lx,14,11,1);
  }
  // Continuous C-shaped LED light signature, baked into the existing atlas.
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.shadowColor='rgba(255,52,41,.75)';ctx.shadowBlur=5;
  ctx.strokeStyle='#ff5144';ctx.lineWidth=2.5;
  ctx.beginPath();
  if(left){ctx.moveTo(x+59,15);ctx.lineTo(x+12,15);ctx.lineTo(x+12,32);ctx.lineTo(x+59,32);}
  else{ctx.moveTo(x+9,15);ctx.lineTo(x+56,15);ctx.lineTo(x+56,32);ctx.lineTo(x+9,32);}
  ctx.stroke();ctx.shadowBlur=0;
  ctx.strokeStyle='rgba(255,223,199,.8)';ctx.lineWidth=.8;ctx.stroke();
  ctx.restore();
  // Baked diffused red lens bloom and an inner amber turn-signal segment:
  // visibly richer rear lamps at night without dynamic lights or new meshes.
  const glow=ctx.createLinearGradient(x,0,x+68,0);
  glow.addColorStop(0,'rgba(255,75,60,.08)');
  glow.addColorStop(.5,'rgba(255,93,72,.38)');
  glow.addColorStop(1,'rgba(255,75,60,.08)');
  ctx.fillStyle=glow;ctx.fillRect(x+2,7,64,35);
  ctx.fillStyle='rgba(255,242,225,.28)';ctx.fillRect(x+4,11,60,1);
  ctx.fillStyle='#bc6b24';ctx.fillRect(left?x+52:x+3,27,12,6);
  ctx.fillStyle='rgba(255,201,102,.75)';ctx.fillRect(left?x+54:x+5,28,8,2);
  ctx.fillStyle='#5a1017';ctx.fillRect(x+3,34,62,3);
  // Clear reversing-lamp lens inset: crisp white optical segments distinguish
  // the rear cluster from a flat red strip, baked into the shared atlas.
  const reverseX=left?x+7:x+48;
  ctx.fillStyle='#26353c';ctx.fillRect(reverseX,34,13,5);
  ctx.fillStyle='#d9e9e9';ctx.fillRect(reverseX+1,35,11,2);
  ctx.fillStyle='rgba(255,255,240,.72)';ctx.fillRect(reverseX+2,35,7,1);
 }
 // Slim high-mounted GT brake light between the sculpted rear lamp clusters.
 // The dark gasket, red diffuser and reflected wet-paint edge share the existing
 // 256x64 rear atlas; no geometry, draw calls, animation or collision changes.
 ctx.fillStyle='#080d12';ctx.fillRect(77,3,102,8);
 const brakeGlow=ctx.createLinearGradient(77,0,179,0);
 brakeGlow.addColorStop(0,'#561c22');brakeGlow.addColorStop(.2,'#ec383a');
 brakeGlow.addColorStop(.5,'#ff6b5c');brakeGlow.addColorStop(.8,'#ec383a');
 brakeGlow.addColorStop(1,'#561c22');
 ctx.fillStyle=brakeGlow;ctx.fillRect(81,5,94,3);
 ctx.fillStyle='rgba(255,213,194,.58)';ctx.fillRect(92,5,72,1);
 ctx.fillStyle='rgba(185,51,47,.19)';ctx.fillRect(84,10,88,2);
 // Fictional Thai plate with a dark recessed mounting panel.
 ctx.fillStyle='#080c11';ctx.fillRect(86,10,84,43);
 // Warm twin plate lamps, retroreflective enamel and a recessed plate frame
 // are baked into the shared rear atlas; no dynamic lights or extra draw calls.
 const plateLight=ctx.createLinearGradient(0,12,0,49);
 plateLight.addColorStop(0,'#fff7d9');plateLight.addColorStop(.35,'#e7e9d9');plateLight.addColorStop(1,'#a7b6b7');
 ctx.fillStyle=plateLight;ctx.fillRect(91,14,74,34);
 ctx.strokeStyle='rgba(238,245,239,.8)';ctx.lineWidth=1;ctx.strokeRect(91.5,14.5,73,33);
 for(const lampX of [103,153]){
  const beam=ctx.createRadialGradient(lampX,13,1,lampX,21,24);
  beam.addColorStop(0,'rgba(255,247,202,.8)');
  beam.addColorStop(.55,'rgba(255,238,190,.15)');
  beam.addColorStop(1,'rgba(255,238,190,0)');
  ctx.fillStyle=beam;ctx.fillRect(lampX-25,10,50,39);
  ctx.fillStyle='#fff1bc';ctx.fillRect(lampX-5,11,10,2);
 }
 ctx.fillStyle='#182c35';ctx.font='bold 15px Tahoma, sans-serif';
 ctx.textAlign='center';ctx.fillText('กท 918',128,31);
 ctx.font='8px Tahoma, sans-serif';ctx.fillText('กรุงเทพฯ',128,42);
 ctx.fillStyle='#717c80';ctx.fillRect(119,4,18,3);
 // Baked rear diffuser: staggered vertical vanes and twin exhaust shadows.
 // Fits inside the existing rear-fascia atlas without extra geometry/draw calls.
 const diffuser=ctx.createLinearGradient(0,49,0,64);
 diffuser.addColorStop(0,'#333a40');diffuser.addColorStop(.35,'#10171c');
 diffuser.addColorStop(1,'#080b10');
 ctx.fillStyle=diffuser;ctx.fillRect(3,49,250,15);
 for(let i=0;i<9;i++){
  const x=32+i*24;
  ctx.fillStyle='rgba(8,12,16,.85)';ctx.fillRect(x,52,4,12);
  ctx.fillStyle='rgba(137,149,153,.37)';ctx.fillRect(x+4,52,1,10);
 }
 for(const x of [18,220]){
  ctx.fillStyle='#05080b';ctx.beginPath();ctx.ellipse(x,57,12,5,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#7a858a';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(x,57,11,4,0,0,Math.PI*2);ctx.stroke();
 }
 // Road spray and exhaust soot collect on the lower bumper in wet Bangkok traffic.
 // Deterministic, atlas-only weathering: no added geometry, textures or frame work.
 // Keep road grit on the bumper below the licence-plate enamel.
 // Previously the film began at y=42 and darkened the Thai province line.
 const roadFilm=ctx.createLinearGradient(0,49,0,64);
 roadFilm.addColorStop(0,'rgba(58,62,59,0)');
 roadFilm.addColorStop(.55,'rgba(77,72,62,.17)');
 roadFilm.addColorStop(1,'rgba(35,31,29,.32)');
 ctx.fillStyle=roadFilm;ctx.fillRect(4,49,248,15);
 for(let i=0;i<64;i++){
  const x=7+(i*73%242),y=49+(i*19%13);
  ctx.fillStyle=i%4===0?'rgba(189,177,151,.24)':'rgba(22,24,24,.24)';
  ctx.fillRect(x,y,1+(i%3),1+(i%2));
 }
 for(const exhaustX of [18,220]){
  const soot=ctx.createRadialGradient(exhaustX,56,2,exhaustX,56,22);
  soot.addColorStop(0,'rgba(8,9,10,.35)');
  soot.addColorStop(1,'rgba(8,9,10,0)');
  ctx.fillStyle=soot;ctx.fillRect(exhaustX-22,42,44,22);
 }
 // Thin specular wet streaks catch nearby street lighting on the painted lip.
 ctx.strokeStyle='rgba(181,201,205,.21)';ctx.lineWidth=.8;
 for(const x of [14,46,76,181,209,240]){
  ctx.beginPath();ctx.moveTo(x,43);ctx.lineTo(x-2,48+(x%7));ctx.stroke();
 }
 // Recessed plate screws and fine bumper seam, still on the shared map.
 ctx.fillStyle='#596269';ctx.fillRect(96,16,3,3);ctx.fillRect(157,16,3,3);
 ctx.fillStyle='rgba(180,190,191,.42)';ctx.fillRect(4,49,248,1);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return new THREE.MeshBasicMaterial({map,toneMapped:false});
}
// Bangkok city bus: pressed-steel wheel with inset vent slots, eight lug nuts,
// brake dust and subtle oxidized edges. One 128px PBR albedo is shared by all
// four existing instanced hubs; no additional meshes, draw calls or downloads.
function makeBusStampedSteelWheel(THREE){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.translate(64,64);
 const disc=(radius,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();};
 const rim=ctx.createRadialGradient(-14,-18,4,0,0,63);
 rim.addColorStop(0,'#d5d7d1');rim.addColorStop(.43,'#a5adb0');
 rim.addColorStop(.79,'#5a666d');rim.addColorStop(1,'#222b31');
 // Recessed tyre shoulder and brake-dust ring create a believable heavy-bus
 // wheel profile at driving distance, baked into the existing shared 128px map.
 const tyre=ctx.createRadialGradient(-10,-13,25,0,0,64);
 tyre.addColorStop(0,'#737c7d');tyre.addColorStop(.67,'#353b40');
 tyre.addColorStop(.83,'#151a1e');tyre.addColorStop(.94,'#252b2e');
 tyre.addColorStop(1,'#080c10');
 disc(63,tyre);
 ctx.strokeStyle='rgba(157,167,166,.35)';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(0,0,59,0,Math.PI*2);ctx.stroke();
 disc(54,rim);
 ctx.strokeStyle='#c8d0cd';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(0,0,54,0,Math.PI*2);ctx.stroke();
 disc(48,'#465057');disc(43,'#8f999b');disc(37,'#68757b');
 // Dark oval cooling vents in the pressed steel; each gets a metal lip.
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5;
  ctx.save();ctx.rotate(a);ctx.translate(0,-29);
  ctx.fillStyle='#b7bebb';ctx.beginPath();ctx.ellipse(0,0,7.3,11,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#19252b';ctx.beginPath();ctx.ellipse(0,-1,5.2,8.6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(221,225,219,.30)';ctx.fillRect(-4,-8,1.2,10);
  ctx.restore();
 }
 // Brake dust stays close to the recessed rim, not a uniform cartoon outline.
 for(let i=0;i<76;i++){
  const a=i*2.39996,r=40+(i*17%15);
  ctx.fillStyle=i%4===0?'rgba(69,43,30,.16)':'rgba(17,27,32,.12)';
  ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,.6+i%3*.3,0,Math.PI*2);ctx.fill();
 }
 disc(18,'#313d44');disc(15,'#b9c2c0');disc(9,'#64737b');
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.cos(a)*13,y=Math.sin(a)*13;
  ctx.fillStyle='#253139';ctx.beginPath();ctx.arc(x,y,3.1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d9ded7';ctx.beginPath();ctx.arc(x-.6,y-.6,1.55,0,Math.PI*2);ctx.fill();
 }
 disc(4,'#252e34');
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return new THREE.MeshStandardMaterial({map,metalness:.72,roughness:.43});
}
// Five twin-spoke cast alloy wheels, baked once per sports-car template.
// All four instanced hubs share one 128px PBR atlas: zero extra draw calls.
function makeSportsCarAlloyWheel(THREE){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.translate(64,64);
 const circle=(r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();};
 // Machined rim with directional metal highlights, baked into the existing atlas.
 circle(63,'#0b1016');
 const rim=ctx.createLinearGradient(-48,-46,49,51);
 rim.addColorStop(0,'#3a444c');rim.addColorStop(.25,'#b5c1c7');
 rim.addColorStop(.51,'#6d7982');rim.addColorStop(.78,'#d7dfe1');
 rim.addColorStop(1,'#424d56');
 circle(59,rim);circle(56,'#b5c1c7');
 circle(52,'#172029');circle(46,'#67737c');circle(43,'#27333d');
 // Fine concentric lathe rings and sparse curb scuffs break up the flat silver rim.
 for(let radius=53;radius<=58;radius+=1.5){
  ctx.strokeStyle=radius<56?'rgba(23,31,38,.25)':'rgba(240,244,243,.23)';
  ctx.lineWidth=.55;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
 }
 for(let i=0;i<15;i++){
  const angle=i*137.5*Math.PI/180;
  ctx.strokeStyle=i%3===0?'rgba(230,236,234,.32)':'rgba(20,29,36,.24)';
  ctx.lineWidth=.7;ctx.beginPath();
  ctx.arc(0,0,56+(i%3)*.7,angle,angle+.07+(i%4)*.025);ctx.stroke();
 }
 ctx.strokeStyle='#a4adb3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,51,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  ctx.fillStyle='#111b24';ctx.beginPath();
  ctx.arc(Math.cos(a)*39,Math.sin(a)*39,2.4,0,Math.PI*2);ctx.fill();
 }
 // Tapered paired spokes with highlighted edges and recessed gaps.
 for(let i=0;i<5;i++){
  ctx.save();ctx.rotate(i*Math.PI*2/5);
  for(const side of [-1,1]){
   ctx.beginPath();ctx.moveTo(side*2,-10);ctx.lineTo(side*5,-44);
   ctx.lineTo(side*12,-43);ctx.lineTo(side*9,-12);ctx.closePath();
   ctx.fillStyle='#b8c4cc';ctx.fill();ctx.strokeStyle='#edf0ee';ctx.lineWidth=1.1;ctx.stroke();
  }
  ctx.fillStyle='#0c151c';ctx.fillRect(-1,-43,2,27);
  ctx.restore();
 }
 // Baked red brake caliper, center cap and five lug bolts.
 ctx.save();ctx.rotate(-.7);ctx.fillStyle='#8d2630';ctx.fillRect(35,-11,9,24);
 ctx.fillStyle='#cf5260';ctx.fillRect(36,-9,2,18);ctx.restore();
 circle(13,'#19232c');circle(10,'#a9b7bf');circle(7,'#394955');
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5;ctx.fillStyle='#dce2e4';ctx.beginPath();
  ctx.arc(Math.cos(a)*15,Math.sin(a)*15,2,0,Math.PI*2);ctx.fill();
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return new THREE.MeshStandardMaterial({map,metalness:.68,roughness:.35});
}
// One baked PBR grille atlas and a contoured nose surface; no dynamic lights.
// The low-poly bumper keeps its air ducts visible below the existing LEDs.
function makeSportsCarFrontIntake(THREE){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
 const ctx=canvas.getContext('2d'),paint=ctx.createLinearGradient(0,0,0,128);
 paint.addColorStop(0,'#76283b');paint.addColorStop(.25,'#401e2b');
 paint.addColorStop(.78,'#141920');paint.addColorStop(1,'#4d2331');
 ctx.fillStyle=paint;ctx.fillRect(0,0,256,128);
 // Three dark recesses: central radiator grille and side brake-cooling ducts.
 for(const [x,w] of [[10,47],[65,126],[199,47]]){
  ctx.fillStyle='#080d12';ctx.fillRect(x,23,w,76);
  ctx.fillStyle='#39434a';ctx.fillRect(x+2,26,w-4,3);
  ctx.fillStyle='#18222a';ctx.fillRect(x+3,92,w-6,4);
  ctx.save();ctx.beginPath();ctx.rect(x+4,31,w-8,59);ctx.clip();
  ctx.strokeStyle='rgba(126,144,150,.33)';ctx.lineWidth=1;
  for(let line=-75;line<w+75;line+=9){
   ctx.beginPath();ctx.moveTo(x+line,31);ctx.lineTo(x+line+48,90);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x+line+48,31);ctx.lineTo(x+line,90);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.fillStyle='#a63c4f';ctx.fillRect(58,19,5,84);ctx.fillRect(193,19,5,84);
 ctx.fillStyle='rgba(220,224,223,.40)';ctx.fillRect(65,24,126,2);
 ctx.fillStyle='#50565b';ctx.fillRect(7,102,242,4);
 ctx.fillStyle='rgba(226,129,140,.21)';ctx.fillRect(0,8,256,5);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 const positions=[],uvs=[],indices=[],cols=8,rows=2;
 for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
  const u=col/cols,v=row/rows,x=(u-.5)*1.48,y=.49+v*.19;
  positions.push(x,y,1.835+.021*(1-Math.pow(Math.abs(x)/.74,2))+.008*(1-v));
  uvs.push(u,v);
 }
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const a=row*(cols+1)+col,b=a+cols+1;
  indices.push(a,a+1,b,a+1,b+1,b);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
  map,metalness:.24,roughness:.48,side:THREE.DoubleSide
 }));
 mesh.name='sports-car-contoured-front-intake';
 return mesh;
}
// Low-poly projector headlamps replace the two rectangular front lamp boxes.
// One shared 256x128 baked lens atlas and eight triangles for both swept housings.
// No runtime lighting, texture fetches, or per-hazard allocations (template is cloned).
function makeSportsCarProjectorHeadlights(THREE){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
 const ctx=canvas.getContext('2d');
 const housing=ctx.createLinearGradient(0,0,0,128);
 housing.addColorStop(0,'#455660');housing.addColorStop(.16,'#17252e');
 housing.addColorStop(.76,'#0b121a');housing.addColorStop(1,'#3e4951');
 ctx.fillStyle=housing;ctx.fillRect(0,0,256,128);
 // Inset lens surround and chrome bowls; baked highlights suggest curved glass.
 ctx.fillStyle='#080d13';ctx.fillRect(7,12,242,103);
 ctx.strokeStyle='#7e919d';ctx.lineWidth=4;ctx.strokeRect(8,13,240,101);
 for(const cx of [72,176]){
  const reflector=ctx.createRadialGradient(cx-10,47,3,cx,61,43);
  reflector.addColorStop(0,'#d7e3e5');reflector.addColorStop(.27,'#7d98a6');
  reflector.addColorStop(.64,'#263e4d');reflector.addColorStop(1,'#090e15');
  ctx.fillStyle=reflector;ctx.beginPath();ctx.ellipse(cx,63,40,37,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#9eb0b8';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#0d2637';ctx.beginPath();ctx.ellipse(cx,65,19,22,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#9fc2d1';ctx.beginPath();ctx.ellipse(cx-5,56,6,9,-.3,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(231,242,239,.46)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(cx,63,29,3.75,5.7);ctx.stroke();
 }
 // Swept left/right DRL clusters with a real grille gap, rather than
 // a single toy-like LED strip crossing the entire nose. Atlas-only detail.
 for(const mirror of [false,true]){
  ctx.save();
  if(mirror){ctx.translate(256,0);ctx.scale(-1,1);}
  ctx.strokeStyle='#e5f2ed';ctx.lineWidth=5;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(13,35);ctx.lineTo(22,24);
  ctx.lineTo(59,20);ctx.lineTo(109,26);ctx.stroke();
  ctx.strokeStyle='rgba(154,207,221,.68)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(17,42);ctx.lineTo(26,31);
  ctx.lineTo(59,28);ctx.lineTo(108,33);ctx.stroke();
  // Baked night-time DRL halation in the existing lens atlas: no extra lights,
  // transparent meshes or draw calls for each traffic vehicle.
  ctx.globalCompositeOperation='screen';
  ctx.shadowColor='rgba(175,224,255,.85)';ctx.shadowBlur=12;
  ctx.strokeStyle='rgba(192,231,255,.40)';ctx.lineWidth=7;
  ctx.beginPath();ctx.moveTo(13,35);ctx.lineTo(22,24);
  ctx.lineTo(59,20);ctx.lineTo(109,26);ctx.stroke();
  ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';
  ctx.restore();
 }
 // Baked glass fluting softens the flat, toy-like projector lenses.
 // No new meshes, textures, lights or draw calls on mobile.
 for(const cx of [72,176]){
  ctx.save();ctx.beginPath();ctx.ellipse(cx,63,38,35,0,0,Math.PI*2);ctx.clip();
  for(let i=-3;i<=3;i++){
   const x=cx+i*10,flute=ctx.createLinearGradient(x-3,0,x+3,0);
   flute.addColorStop(0,'rgba(218,233,239,0)');
   flute.addColorStop(.5,'rgba(218,233,239,.16)');
   flute.addColorStop(1,'rgba(218,233,239,0)');
   ctx.fillStyle=flute;ctx.fillRect(x-3,27,6,72);
  }
  ctx.restore();
 }
 // Rain-spray film settles along the lower lens edge, leaving DRLs clear.
 const splash=ctx.createLinearGradient(0,88,0,114);
 splash.addColorStop(0,'rgba(113,120,111,0)');
 splash.addColorStop(1,'rgba(113,120,111,.22)');
 ctx.fillStyle=splash;ctx.fillRect(10,88,236,26);
 // Central shut-line makes the twin projector housings read as separate units.
 ctx.strokeStyle='rgba(10,17,22,.70)';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(128,15);ctx.lineTo(128,105);ctx.stroke();
 ctx.fillStyle='rgba(200,217,222,.20)';ctx.fillRect(14,101,228,4);
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 const positions=[],uvs=[],indices=[];
 for(const side of [-1,1]){
  const first=positions.length/3;
  const bottom=[[.45,.78,1.855],[.62,.775,1.83],[.80,.765,1.79]];
  const top=[[.46,.91,1.852],[.62,.895,1.825],[.78,.865,1.785]];
  // A shallow convex lens crown catches street lighting without dynamic lights.
  // Nine vertices per side replace the old flat six-vertex projector surface.
  const middle=bottom.map((v,i)=>[
   (v[0]+top[i][0])*.5,
   (v[1]+top[i][1])*.5,
   (v[2]+top[i][2])*.5+.018
  ]);
  for(const [row,vertices] of [[0,bottom],[.5,middle],[1,top]]){
   for(let i=0;i<3;i++){
    const [x,y,z]=vertices[i];positions.push(side*x,y,z);
    uvs.push(i/2,row);
   }
  }
  for(let row=0;row<2;row++){
   for(let i=0;i<2;i++){
    const a=first+row*3+i,b=a+3;
    indices.push(a,b,a+1,a+1,b,b+1);
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
  map,metalness:.30,roughness:.23,side:THREE.DoubleSide,
  emissive:0x13222b,emissiveIntensity:.25
 }));
 mesh.name='sports-car-swept-projector-headlamps';
 return mesh;
}
// Curved sheet-metal bus roof and low-profile rooftop HVAC: one indexed PBR
// mesh/draw call, no textures or runtime allocations. Kept above the original
// body so collision footprint and side-window visibility remain unchanged.
function makeBusCurvedRoofHVAC(THREE){
 const positions=[],colors=[],indices=[];
 const palette={
  roof:new THREE.Color(0xd9d6ca),ridge:new THREE.Color(0xe5e1d4),
  shell:new THREE.Color(0xb7b9b3),edge:new THREE.Color(0x78858a),
  grille:new THREE.Color(0x29353b)
 };
 function vertex(x,y,z,c){
  positions.push(x,y,z);colors.push(c.r,c.g,c.b);
  return positions.length/3-1;
 }
 function quad(a,b,c,d,color){
  const i=vertex(...a,color),j=vertex(...b,color);
  const k=vertex(...c,color),l=vertex(...d,color);
  indices.push(i,j,k,i,k,l);
 }
 function box(x0,x1,y0,y1,z0,z1,top,side){
  quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],top);
  quad([x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],side);
  quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],side);
  quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],side);
  quad([x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],side);
 }
 const across=[-1,-.82,-.48,0,.48,.82,1],stations=[-2.01,-1.52,-1,0,1,1.52,2.01];
 const roofIds=[];
 for(const z of stations){
  for(const nx of across){
   const y=2.875+.068*(1-nx*nx);
   roofIds.push(vertex(nx,y,z,Math.abs(nx)<.5?palette.ridge:palette.roof));
  }
 }
 for(let row=0;row<stations.length-1;row++)
  for(let col=0;col<across.length-1;col++){
   const a=roofIds[row*across.length+col],b=roofIds[(row+1)*across.length+col];
   indices.push(a,b,a+1,a+1,b,b+1);
  }
 // Air-conditioning enclosure and recessed ventilation grille. No rooftop
 // projections extend beyond the bus width or the existing front/rear ends.
 // Two low-profile rooftop A/C pods, as seen on Bangkok city buses.
 // Both are baked into this existing vertex-colour roof mesh: one draw call.
 for(const centerZ of [-.94,.91]){
  // Tapered pressed-metal HVAC cowling: the narrow raised lid and sloping
  // shoulders replace the square rooftop box, retaining a single roof mesh.
  // The ventilation tray above remains unchanged and unobstructed.
  quad([-.53,3.13,centerZ-.52],[.53,3.13,centerZ-.52],
       [.53,3.13,centerZ+.52],[-.53,3.13,centerZ+.52],palette.shell);
  for(const side of [-1,1]){
   const outer=side*.68,inner=side*.53;
   quad([outer,2.93,centerZ-.52],[outer,2.93,centerZ+.52],
        [inner,3.13,centerZ+.52],[inner,3.13,centerZ-.52],palette.edge);
  }
  quad([-.68,2.93,centerZ-.52],[.68,2.93,centerZ-.52],
       [.53,3.13,centerZ-.52],[-.53,3.13,centerZ-.52],palette.shell);
  quad([-.53,3.13,centerZ+.52],[.53,3.13,centerZ+.52],
       [.68,2.93,centerZ+.52],[-.68,2.93,centerZ+.52],palette.shell);
  // Recessed fan panels with transverse ventilation slats.
  box(-.53,.53,3.132,3.137,centerZ-.39,centerZ+.39,palette.grille,palette.grille);
  for(let n=0;n<5;n++){
   const z=centerZ-.34+n*.16;
   quad([-.47,3.14,z], [.47,3.14,z],
        [.47,3.14,z+.035],[-.47,3.14,z+.035],palette.edge);
  }
  // Two dark circular condenser fan wells with radial guard spokes.
  // Bake into the existing indexed roof mesh: no new materials or draw calls.
  for(const fanZ of [centerZ-.19,centerZ+.19]){
   const radius=.145,segments=12,ring=[];
   const hub=vertex(0,3.144,fanZ,palette.grille);
   for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments;
    ring.push(vertex(Math.cos(a)*radius,3.144,fanZ+Math.sin(a)*radius,palette.edge));
   }
   for(let i=0;i<segments;i++)indices.push(hub,ring[i],ring[(i+1)%segments]);
   // Narrow bright guard bars read as a fan grille at road-camera distance.
   for(const offset of [-.065,0,.065]){
    quad([offset-.009,3.147,fanZ-.123],[offset+.009,3.147,fanZ-.123],
         [offset+.009,3.147,fanZ+.123],[offset-.009,3.147,fanZ+.123],palette.shell);
   }
  }
  // End cap folds distinguish pressed sheet metal from a toy block.
  quad([-.68,3.13,centerZ-.52],[.68,3.13,centerZ-.52],
       [.53,3.17,centerZ-.43],[-.53,3.17,centerZ-.43],palette.ridge);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
  vertexColors:true,metalness:.24,roughness:.71,side:THREE.DoubleSide
 }));
 mesh.name='bangkok-bus-curved-roof-hvac';
 return mesh;
}
// Shared 256px night-glass atlas: front windscreen in the upper half,
// rear heated glass in the lower half. Baked neon/rain reflections and seals
// replace featureless transparent quads without lights or extra draw calls.
function makeSportsCarLaminatedGlass(THREE){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 for(const rear of [false,true]){
  const y0=rear?128:0;
  ctx.save();ctx.translate(0,y0);
  const tint=ctx.createLinearGradient(0,0,256,128);
  tint.addColorStop(0,rear?'#253946':'#405e6c');
  tint.addColorStop(.46,'#19313e');
  tint.addColorStop(1,'#0a1b28');
  ctx.fillStyle=tint;ctx.fillRect(0,0,256,128);
  // Restrained Bangkok neon reflections are part of the glass, not lamps.
  ctx.fillStyle='rgba(95,177,202,.19)';
  ctx.beginPath();ctx.moveTo(25,4);ctx.lineTo(46,4);
  ctx.lineTo(114,123);ctx.lineTo(98,123);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(244,160,105,.13)';
  ctx.beginPath();ctx.moveTo(193,4);ctx.lineTo(207,4);
  ctx.lineTo(159,124);ctx.lineTo(148,124);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(10,17,23,.88)';ctx.lineWidth=7;
  ctx.strokeRect(4,4,248,120);
  ctx.strokeStyle='rgba(186,210,211,.25)';ctx.lineWidth=1;
  ctx.strokeRect(9,9,238,110);
  if(rear){
   // Thin rear defogger wires: no implausible front wipers on the back glass.
   ctx.strokeStyle='rgba(194,162,119,.29)';ctx.lineWidth=.8;
   for(let y=27;y<113;y+=11){
    ctx.beginPath();ctx.moveTo(12,y);ctx.lineTo(244,y);ctx.stroke();
   }
   ctx.fillStyle='rgba(198,176,135,.21)';
   ctx.fillRect(15,22,2,91);ctx.fillRect(239,22,2,91);
  }else{
   // Parked wipers and faint wiped arcs are baked into the existing pane.
   ctx.lineCap='round';
   for(const side of [-1,1]){
    const pivot=side<0?40:216,tip=side<0?121:135;
    ctx.strokeStyle='rgba(8,15,20,.89)';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(pivot,112);ctx.lineTo(tip,85);ctx.stroke();
    ctx.strokeStyle='rgba(206,222,220,.29)';ctx.lineWidth=.8;
    ctx.beginPath();ctx.moveTo(pivot,109);ctx.lineTo(tip,82);ctx.stroke();
    ctx.strokeStyle='rgba(191,211,215,.12)';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(pivot,112,91,Math.PI*1.18,Math.PI*1.88);ctx.stroke();
   }
  }
  // Cabin depth visible through sports-car glass: headrests, seat shoulders
  // and a low dashboard silhouette baked into the existing shared atlas.
  ctx.save();
  ctx.fillStyle='rgba(7,13,19,.46)';
  for(const x of [73,183]){
   ctx.beginPath();ctx.ellipse(x,65,19,23,0,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.moveTo(x-29,112);ctx.quadraticCurveTo(x-30,83,x-17,83);
   ctx.lineTo(x+17,83);ctx.quadraticCurveTo(x+30,83,x+29,112);ctx.closePath();ctx.fill();
  }
  if(!rear){
   ctx.fillStyle='rgba(8,17,23,.57)';
   ctx.beginPath();ctx.moveTo(11,116);ctx.quadraticCurveTo(128,94,245,116);
   ctx.lineTo(245,123);ctx.lineTo(11,123);ctx.closePath();ctx.fill();
   ctx.strokeStyle='rgba(137,166,173,.20)';ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(20,115);ctx.quadraticCurveTo(128,96,236,115);ctx.stroke();
  }
  ctx.restore();
  // Sparse fixed rain tracks; deterministic, no frame-time texture updates.
  for(let i=0;i<30;i++){
   const x=15+(i*73+11)%226,y=15+(i*43+7)%91;
   ctx.fillStyle=i%3===0?'rgba(224,232,227,.19)':'rgba(150,188,200,.12)';
   ctx.fillRect(x,y,1,3+i%8);
  }
  ctx.restore();
 }
 const map=new THREE.CanvasTexture(canvas);
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;
 return new THREE.MeshPhysicalMaterial({
  map,color:0xe0ecf1,metalness:0,roughness:.21,
  clearcoat:.62,clearcoatRoughness:.14,
  transparent:true,opacity:.53,depthWrite:false,side:THREE.DoubleSide
 });
}
// Rear-facing bus fascia: rain-streaked glass, Thai route, brake lamps and
// registration are baked into one 256px PBR atlas. The matching emissive mask
// lights only the lamps and route, not the cream bodywork. No dynamic lights.
function makeBusRearFascia(THREE){
 const canvas=document.createElement('canvas'),emission=document.createElement('canvas');
 canvas.width=emission.width=256;canvas.height=emission.height=256;
 const ctx=canvas.getContext('2d'),ec=emission.getContext('2d');
 ctx.fillStyle='#d8d2c2';ctx.fillRect(0,0,256,256);
 ec.fillStyle='#000';ec.fillRect(0,0,256,256);
 // Pressed steel seams and a weathered rear window with an interior silhouette.
 ctx.fillStyle='#303d46';ctx.fillRect(11,30,234,111);
 const glass=ctx.createLinearGradient(0,30,0,140);
 glass.addColorStop(0,'#506978');glass.addColorStop(.44,'#263f4c');
 glass.addColorStop(1,'#111e28');ctx.fillStyle=glass;ctx.fillRect(17,35,222,100);
 ctx.fillStyle='rgba(7,13,19,.58)';
 for(const x of [65,126,187]){
  ctx.beginPath();ctx.ellipse(x,106,12,16,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(x-14,117,28,17);
 }
 ctx.fillStyle='rgba(212,226,221,.15)';
 ctx.beginPath();ctx.moveTo(30,35);ctx.lineTo(52,35);ctx.lineTo(110,135);
 ctx.lineTo(91,135);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(199,215,211,.32)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(32,129);ctx.lineTo(124,106);ctx.stroke();
 ctx.fillStyle='#19272f';ctx.fillRect(124,35,5,100);
 // Wet Bangkok expressway: opposing magenta/cyan neon reflected across the
 // rear glazing, interrupted by rain rivulets. Baked into the existing atlas.
 // Preserve silhouettes and the route board above the glass.
 ctx.save();ctx.beginPath();ctx.rect(17,35,222,100);ctx.clip();
 for(const [x,r,g,b] of [[51,238,77,141],[201,72,191,230]]){
  const glow=ctx.createLinearGradient(x-32,35,x+38,135);
  glow.addColorStop(0,`rgba(${r},${g},${b},0)`);
  glow.addColorStop(.45,`rgba(${r},${g},${b},.25)`);
  glow.addColorStop(1,`rgba(${r},${g},${b},0)`);
  ctx.fillStyle=glow;ctx.beginPath();
  ctx.moveTo(x-27,35);ctx.lineTo(x-6,35);
  ctx.lineTo(x+44,135);ctx.lineTo(x+14,135);ctx.closePath();ctx.fill();
 }
 ctx.lineWidth=1;
 for(let i=0;i<27;i++){
  const x=20+(i*67)%216,y=38+(i*31)%72;
  ctx.strokeStyle=i%3===0?'rgba(223,238,241,.28)':'rgba(181,207,219,.15)';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1,y+8+(i%5)*4);ctx.stroke();
 }
 ctx.restore();
 // Route board and illuminated destination.
 ctx.fillStyle='#07151b';ctx.fillRect(72,6,112,25);
 ctx.fillStyle='#f3c878';ctx.font='bold 21px Tahoma,sans-serif';
 ctx.textAlign='center';ctx.fillText('511 กรุงเทพฯ',128,25);
 ec.fillStyle='#bd8b39';ec.fillRect(72,6,112,25);
 ec.fillStyle='#ffdc8a';ec.font='bold 21px Tahoma,sans-serif';
 ec.textAlign='center';ec.fillText('511 กรุงเทพฯ',128,25);
 // Faded cream/red livery, inspection hatch, engine ventilation and seams.
 ctx.fillStyle='#a92d36';ctx.fillRect(8,144,240,37);
 ctx.fillStyle='#c9c0ad';ctx.fillRect(8,181,240,57);
 ctx.strokeStyle='#807f79';ctx.lineWidth=2;ctx.strokeRect(9,181,238,57);
 ctx.fillStyle='#4d5558';ctx.fillRect(73,186,110,16);
 ctx.fillStyle='#161e23';
 for(let i=0;i<14;i++)ctx.fillRect(79+i*7,189,3,10);

 // High-visibility rear bumper chevrons: reflective red/cream tape is baked
 // into the existing rear-fascia atlas, so distant traffic reads as a real
 // working Bangkok bus without adding geometry, lights or draw calls.
 ctx.save();ctx.beginPath();ctx.rect(58,224,140,12);ctx.clip();
 ctx.fillStyle='#eee5c8';ctx.fillRect(58,224,140,12);
 ctx.strokeStyle='#b92f34';ctx.lineWidth=8;
 for(let x=46;x<214;x+=22){
  ctx.beginPath();ctx.moveTo(x,237);ctx.lineTo(x+17,222);ctx.stroke();
 }
 ctx.restore();
 ctx.fillStyle='rgba(255,248,213,.55)';ctx.fillRect(59,225,138,1);
 ctx.fillStyle='#242e34';ctx.fillRect(9,239,238,11);
 // Two wide, three-section red/amber rear clusters.
 for(const x of [17,205]){
  ctx.fillStyle='#1b2026';ctx.fillRect(x-3,151,37,55);
  ctx.fillStyle='#9f111d';ctx.fillRect(x,154,31,20);
  ctx.fillStyle='#e8a02f';ctx.fillRect(x,176,31,10);
  ctx.fillStyle='#7e1019';ctx.fillRect(x,188,31,15);
  ctx.fillStyle='rgba(255,228,202,.38)';ctx.fillRect(x+3,156,4,15);
  ec.fillStyle='#ee1822';ec.fillRect(x+1,155,29,18);
  ec.fillStyle='#422016';ec.fillRect(x+1,177,29,8);
 }
 // The plate must sit ABOVE the reflective chevron strip. Previously its
 // 29px backing covered the centre of the safety tape, leaving a broken
 // warning pattern. Keep the complete tape visible at approach distance.
 ctx.fillStyle='#eee9d8';ctx.fillRect(86,206,84,17);
 ctx.strokeStyle='#353d3e';ctx.lineWidth=2;ctx.strokeRect(86,206,84,17);
 ctx.fillStyle='#1a282d';ctx.font='bold 13px Tahoma,sans-serif';
 ctx.fillText('10-4821',128,219);
 // High-mounted centre brake lamp, integrated with the existing rear fascia
 // atlas and emissive map; one clear red night-time cue, zero new draw calls.
 ctx.fillStyle='#161b20';ctx.fillRect(93,135,70,9);
 ctx.fillStyle='#b61f29';ctx.fillRect(97,137,62,5);
 ec.fillStyle='#e93435';ec.fillRect(98,138,60,3);
 // Deterministic grime at the lower tailgate; no per-frame texture uploads.
 for(let i=0;i<90;i++){
  const x=(i*53+17)%256,y=178+(i*31)%62;
  ctx.fillStyle=i%3===0?'rgba(27,27,26,.13)':'rgba(84,74,61,.10)';
  ctx.fillRect(x,y,1+i%3,2+i%8);
 }
 const map=new THREE.CanvasTexture(canvas),glow=new THREE.CanvasTexture(emission);
 map.colorSpace=THREE.SRGBColorSpace;glow.colorSpace=THREE.SRGBColorSpace;
 map.anisotropy=glow.anisotropy=2;
 const material=new THREE.MeshStandardMaterial({
  map,roughness:.65,metalness:.13,emissive:0xffffff,
  emissiveMap:glow,emissiveIntensity:.65,side:THREE.DoubleSide
 });
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.90,2.14),material);
 mesh.rotation.y=Math.PI;mesh.name='bangkok-bus-weathered-rear-fascia';
 return mesh;
}
// Reuse immutable PBR surface materials for every traffic spawn. Previously
// each bus/GT allocated five GPU materials even when the geometry was shared.
// A WeakMap per THREE runtime avoids cross-context resource sharing.
const sharedTrafficMaterials=new WeakMap();
function getTrafficMaterials(THREE){
 let materials=sharedTrafficMaterials.get(THREE);
 if(!materials){
  materials={
   busPaint:new THREE.MeshStandardMaterial({color:0xf0e6d4,metalness:.15,roughness:.65}),
   gtPaint:new THREE.MeshPhysicalMaterial({color:0xb12438,metalness:.62,roughness:.26,clearcoat:.75,clearcoatRoughness:.22}),
   glass:new THREE.MeshStandardMaterial({color:0x173542,metalness:.2,roughness:.16}),
   rubber:new THREE.MeshStandardMaterial({color:0x171a1c,roughness:.96}),
   stripe:new THREE.MeshStandardMaterial({color:0xc72b35,roughness:.55})
  };
  sharedTrafficMaterials.set(THREE,materials);
 }
 return materials;
}
export function makeExpresswayVehicle(THREE,type='sportsCar'){
 const isBus=type==='bus',group=new THREE.Group(),w=isBus?2.05:1.8,length=isBus?4.45:3.55;
 const surfaces=getTrafficMaterials(THREE);
 const paint=isBus?surfaces.busPaint:surfaces.gtPaint;
 const glass=surfaces.glass,rubber=surfaces.rubber,stripe=surfaces.stripe;
 const shape=new THREE.Shape();
 if(isBus){
   // Rounded pressed-steel bus roof shoulders, preserving body footprint,
   // collision envelope, existing PBR material and single body draw call.
   // Pressed-steel lower nose stays at the original collision extent.
   // Above the beltline the windscreen header leans back 16cm, giving
   // the bus a real raked front rather than a vertical toy-box facade.
   // This only changes vertices of the existing extruded body (zero new draws).
   shape.moveTo(-2.22,.43);shape.lineTo(-2.22,1.05);
   shape.lineTo(-2.06,2.46);
   shape.quadraticCurveTo(-2.04,2.76,-1.84,2.84);
   shape.quadraticCurveTo(-1.68,2.88,-1.45,2.86);
   // A gently crowned pressed-steel roof, with a rounded front header:
   // the long flat roof used to read as a rectangular toy-bus silhouette.
   // Retain the original roof height and the same extruded body draw call.
   shape.quadraticCurveTo(-.55,2.895,.28,2.895);
   shape.quadraticCurveTo(1.17,2.895,1.72,2.86);
   shape.quadraticCurveTo(2.08,2.86,2.18,2.64);
   shape.quadraticCurveTo(2.22,2.54,2.22,2.40);
   // Roll the lower bus nose inward instead of a vertical slab bumper.
   // Keep the glass rake and maximum forward extent unchanged.
   shape.lineTo(2.22,.82);
   shape.quadraticCurveTo(2.22,.56,2.08,.43);
  }
 // Low, swept GT coupe profile: longer hood, raked windscreen, curved roofline
 // and tapering rear deck. Reuses the same extruded body mesh and collision size.
 else{
  // Sculpted low GT profile: continuous front splitter/hood, swept glass,
  // rounded roof and muscular rear haunch. Same footprint and one body mesh.
  // Low production GT: raised rear deck with integrated ducktail,
  // long wedge bonnet, sharply raked windscreen and a shallow roof crown.
  // The existing extruded body remains one draw call, with unchanged
  // 3.55m length and 1.8m width / collision footprint.
  shape.moveTo(-1.77,.4);
  shape.quadraticCurveTo(-1.74,.56,-1.60,.61);
  shape.quadraticCurveTo(-1.53,.64,-1.48,.72);
  shape.quadraticCurveTo(-1.40,.74,-1.34,.67);
  shape.quadraticCurveTo(-1.13,.65,-.88,.65);
  shape.quadraticCurveTo(-.73,.70,-.52,.99);
  shape.quadraticCurveTo(-.31,1.17,.03,1.20);
  shape.quadraticCurveTo(.39,1.21,.59,1.04);
  shape.quadraticCurveTo(.76,.82,.95,.73);
  // Rear haunch stays high over the driven axle before falling into the
  // integrated bumper: a recognisable production GT quarter-panel in profile.
  // Existing extruded body, same footprint, zero extra meshes or draws.
  shape.quadraticCurveTo(1.15,.83,1.38,.77);
  shape.quadraticCurveTo(1.60,.69,1.69,.54);
  shape.quadraticCurveTo(1.74,.47,1.77,.4);
 }
 shape.closePath();
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:1});
 geometry.rotateY(Math.PI/2);geometry.translate(-w/2,0,0);
 group.add(new THREE.Mesh(geometry,paint));
 // Road-car mirrors are paired, sculpted housings rather than floating flat
 // rectangles. One instanced PBR draw call, no extra lights or animations.
 // Both sit within the existing sports-car collision width.
 if(!isBus){
  const mirrors=new THREE.InstancedMesh(
   new THREE.SphereGeometry(1,10,6),
   new THREE.MeshStandardMaterial({color:0x242a31,metalness:.46,roughness:.31}),
   2
  );
  const pose=new THREE.Object3D();
  for(let i=0;i<2;i++){
   pose.position.set(i===0?-.82:.82,.86,-.34);
   pose.scale.set(.18,.085,.13);
   pose.rotation.set(0,i===0?-.20:.20,0);
   pose.updateMatrix();
   mirrors.setMatrixAt(i,pose.matrix);
  }
  mirrors.instanceMatrix.needsUpdate=true;
  mirrors.computeBoundingSphere();
  mirrors.name='gt-paired-aerodynamic-wing-mirrors';
  group.add(mirrors);
 }
 // Twin inset bonnet stripes give the expressway GT a recognisable racing
 // silhouette at chase-camera distance. One instanced draw, no light sources,
 // and all geometry stays within the existing collision footprint.
 if(!isBus){
  const bonnetStripes=new THREE.InstancedMesh(
   new THREE.BufferGeometry(),
   new THREE.MeshStandardMaterial({color:0xe6ddd0,metalness:.24,roughness:.39,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}),
   2
  );
  // Tapered six-segment hood appliques follow the bonnet's longitudinal
  // slope instead of floating as flat rectangles over its pressed steel.
  // One shared indexed geometry keeps both stripes in a single draw call.
  const vertices=[],uv=[],triangles=[];
  for(let j=0;j<=6;j++){
   const t=j/6,z=.72+t*.79;
   const halfWidth=.07*(1-.27*t);
   // The stripe is paint on the pressed bonnet, not a floating ribbon.
   // Follow the body's .65m hood and .61m nose with a 1cm offset.
   const y=.66-.04*t;
   vertices.push(-halfWidth,y,z,halfWidth,y,z);
   uv.push(0,t,1,t);
   if(j<6){const k=j*2;triangles.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const stripeGeo=bonnetStripes.geometry;
  stripeGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  stripeGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  stripeGeo.setIndex(triangles);
  stripeGeo.computeVertexNormals();
  const stripeMatrix=new THREE.Matrix4();
  for(let i=0;i<2;i++){
   stripeMatrix.makeTranslation(i===0?-.19:.19,0,0);
   bonnetStripes.setMatrixAt(i,stripeMatrix);
  }
  bonnetStripes.instanceMatrix.needsUpdate=true;
  bonnetStripes.name='gt-bonnet-twin-racing-stripes';
  group.add(bonnetStripes);
 }
 function box(x,y,z,a,b,c,material){const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),material);m.position.set(x,y,z);group.add(m);}
 if(isBus){
  const busGlazing=makeBusGlazing(THREE),destination=makeBusDestination(THREE);
  // Roof-edge amber clearance lamps make the full-size Bangkok bus readable
  // at night without six separate draw calls or runtime point lights.
  // Keep lamps above the roof and inside the original collision footprint.
  const clearance=new THREE.InstancedMesh(
   new THREE.BoxGeometry(.115,.055,.075),
   new THREE.MeshStandardMaterial({
    color:0xffb04a,emissive:0xff780c,emissiveIntensity:1.7,
    metalness:.12,roughness:.34
   }),6);
  const clearanceMatrix=new THREE.Matrix4();
  let clearanceIndex=0;
  for(const z of [-2.12,2.12]){
   for(const x of [-.76,0,.76]){
    clearanceMatrix.makeTranslation(x,2.875,z);
    clearance.setMatrixAt(clearanceIndex++,clearanceMatrix);
   }
  }
  clearance.instanceMatrix.needsUpdate=true;
  clearance.name='bangkok-bus-roof-clearance-lamps';
  group.add(clearance);

  // Low-profile rooftop A/C condenser housings, typical of Bangkok city buses.
  // Two shared PBR instances keep the silhouette readable without per-frame work.
  const roofAC=new THREE.InstancedMesh(
   new THREE.BoxGeometry(.98,.16,.78),
   new THREE.MeshStandardMaterial({color:0xb3b8b4,metalness:.48,roughness:.68}),
   2
  );
  const roofACMatrix=new THREE.Matrix4();
  for(let n=0;n<2;n++){
   roofACMatrix.makeTranslation(0,2.965,n===0?-.72:.72);
   roofAC.setMatrixAt(n,roofACMatrix);
  }
  roofAC.instanceMatrix.needsUpdate=true;
  roofAC.name='bangkok-bus-rooftop-ac-condensers';
  group.add(roofAC);
  // Two inset circular fan guards make the roof condensers recognizable
  // from elevated expressway cameras. Shared instancing, no animation.
  const fanGuards=new THREE.InstancedMesh(
   new THREE.RingGeometry(.19,.245,16),
   new THREE.MeshStandardMaterial({color:0x4c5557,metalness:.68,roughness:.55,side:THREE.DoubleSide}),
   2
  );
  const guardMatrix=new THREE.Matrix4();
  for(let n=0;n<2;n++){
   guardMatrix.makeRotationX(-Math.PI/2);
   guardMatrix.setPosition(0,3.052,n===0?-.72:.72);
   fanGuards.setMatrixAt(n,guardMatrix);
  }
  fanGuards.instanceMatrix.needsUpdate=true;
  fanGuards.name='bangkok-bus-rooftop-condenser-fan-guards';
  group.add(fanGuards);
  const fanBlades=new THREE.InstancedMesh(
   new THREE.BoxGeometry(.21,.012,.055),
   new THREE.MeshStandardMaterial({color:0x596367,metalness:.52,roughness:.62}),
   6
  );
  const bladeMatrix=new THREE.Matrix4();
  for(let n=0;n<2;n++)for(let blade=0;blade<3;blade++){
   const angle=blade*Math.PI*2/3;
   bladeMatrix.makeRotationY(angle);
   bladeMatrix.setPosition(Math.cos(angle)*.095,3.054,(n===0?-.72:.72)+Math.sin(angle)*.095);
   fanBlades.setMatrixAt(n*3+blade,bladeMatrix);
  }
  fanBlades.instanceMatrix.needsUpdate=true;
  fanBlades.name='bangkok-bus-rooftop-condenser-fan-blades';
  group.add(fanBlades);
  box(0,1.07,0,2.07,.25,4.4,stripe);
  group.add(makeBusSideLivery(THREE));
  // Pressed lower body panels with a continuous recessed beltline and
  // chamfered sill. Both flanks share one indexed PBR mesh and one draw call.
  // Decorative overlay stays inside the existing vehicle collision envelope.
  const skirtPositions=[],skirtColors=[],skirtIndices=[];
  const skirtRows=[
   [.47,1.064,0x333b40], // road-dirt shadow at sill
   [.53,1.080,0x8d3436], // rolled lower edge
   [.61,1.088,0xb43b3d], // outward pressed shoulder
   [.85,1.088,0xb8393b], // red painted panel
   [1.00,1.072,0x8e292f], // recessed beltline seam
   [1.045,1.080,0xc64a45] // highlight beneath cream body
  ];
  const skirtStations=[-2.10,-1.72,-1.28,-.72,0,.72,1.28,1.72,2.10];
  for(const side of [-1,1]){
   const offset=skirtPositions.length/3;
   for(let row=0;row<skirtRows.length;row++){
    const [y,depth,color]=skirtRows[row];
    for(const z of skirtStations){
     const endTaper=Math.max(0,(Math.abs(z)-1.72)/.38);
     skirtPositions.push(side*(depth-.018*endTaper),y,z);
     const tint=new THREE.Color(color).multiplyScalar(
      1-.055*Math.abs(z)/2.1);
     skirtColors.push(tint.r,tint.g,tint.b);
    }
   }
   for(let row=0;row<skirtRows.length-1;row++){
    for(let col=0;col<skirtStations.length-1;col++){
     const a=offset+row*skirtStations.length+col,b=a+skirtStations.length;
     if(side>0)skirtIndices.push(a,a+1,b,a+1,b+1,b);
     else skirtIndices.push(a,b,a+1,a+1,b,b+1);
    }
   }
  }
  const skirtGeo=new THREE.BufferGeometry();
  skirtGeo.setAttribute('position',new THREE.Float32BufferAttribute(skirtPositions,3));
  skirtGeo.setAttribute('color',new THREE.Float32BufferAttribute(skirtColors,3));
  skirtGeo.setIndex(skirtIndices);skirtGeo.computeVertexNormals();
  const skirtMesh=new THREE.Mesh(skirtGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.22,roughness:.58,side:THREE.DoubleSide
  }));
  skirtMesh.name='bangkok-bus-pressed-lower-body';
  group.add(skirtMesh);

  // Weathered flexible rear mudflaps: a single indexed PBR mesh for both
  // rear wheels, inside the bus silhouette and outside collision logic.
  const flapPos=[],flapCol=[],flapIdx=[];
  function flapQuad(points,color){
   const start=flapPos.length/3,shade=new THREE.Color(color);
   for(const point of points){flapPos.push(...point);flapCol.push(shade.r,shade.g,shade.b);}
   flapIdx.push(start,start+1,start+2,start,start+2,start+3);
  }
  for(const side of [-1,1]){
   const x=side*.78,z=-1.93;
   flapQuad([[x-.23,.47,z],[x+.23,.47,z],[x+.21,.13,z-.045],[x-.21,.13,z-.045]],0x1a1d1e);
   flapQuad([[x+.21,.13,z-.049],[x-.21,.13,z-.049],[x-.23,.47,z-.004],[x+.23,.47,z-.004]],0x242728);
   flapQuad([[x-.19,.18,z-.052],[x+.19,.18,z-.052],[x+.19,.205,z-.049],[x-.19,.205,z-.049]],0x55524b);
   flapQuad([[x-.13,.36,z-.052],[x+.13,.36,z-.052],[x+.13,.405,z-.05],[x-.13,.405,z-.05]],0x9b292b);
  }
  const flapGeo=new THREE.BufferGeometry();
  flapGeo.setAttribute('position',new THREE.Float32BufferAttribute(flapPos,3));
  flapGeo.setAttribute('color',new THREE.Float32BufferAttribute(flapCol,3));
  flapGeo.setIndex(flapIdx);flapGeo.computeVertexNormals();
  const mudflaps=new THREE.Mesh(flapGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,roughness:.94,metalness:0,side:THREE.DoubleSide
  }));
  mudflaps.name='bangkok-bus-rear-rubber-mudflaps';
  group.add(mudflaps);
  group.add(makeBusCurvedRoofHVAC(THREE));
  group.add(makeBusFrontFascia(THREE));
  // Front-facing route sign and curved glass replace texture-stretched boxes.
  // Vehicle footprint, collision and stage behavior are unchanged.
  group.add(makeBusCurvedWindshield(THREE,busGlazing));
  group.add(makeBusWingMirrors(THREE));
  group.add(makeBusRoutePanel(THREE,destination));
  // Shared, UV-baked window strip follows the bus flank at the original height.
  const sideGlazing=makeBusSideWindows(THREE);
  // Batch both side-window strips into one indexed PBR mesh. Preserve the
  // original outward-reading UV orientation and two-sided glazing material,
  // while halving the side-window draw calls on every expressway bus.
  // Subtle compound-curved glazing replaces flat flank billboards.
  // Three vertical bands follow the bus tumblehome; longitudinal subdivisions
  // add a shallow bow while retaining one indexed mesh and the same PBR atlas.
  // Maximum outward offset is 0.012m; decorative collision remains unchanged.
  const windowPositions=[],windowUVs=[],windowIndices=[];
  const longitudinalSegments=4,verticalSegments=3;
  for(const side of [-1,1]){
   const base=windowPositions.length/3;
   for(let row=0;row<=verticalSegments;row++){
    const v=row/verticalSegments,y=1.845+.65*v;
    const tumblehome=-.023*v*v;
    for(let col=0;col<=longitudinalSegments;col++){
     const t=col/longitudinalSegments,z=-1.91+3.82*t;
     const crown=.012*Math.sin(Math.PI*t)*Math.sin(Math.PI*v);
     windowPositions.push(side*(1.082+tumblehome+crown),y,z);
     windowUVs.push(side<0?t:1-t,v);
    }
   }
   for(let row=0;row<verticalSegments;row++)
    for(let col=0;col<longitudinalSegments;col++){
     const a=base+row*(longitudinalSegments+1)+col;
     const b=a+1,c=a+longitudinalSegments+1,d=c+1;
     windowIndices.push(a,b,c,b,d,c);
    }
  }
  const windowGeometry=new THREE.BufferGeometry();
  windowGeometry.setAttribute('position',new THREE.Float32BufferAttribute(windowPositions,3));
  windowGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(windowUVs,2));
  windowGeometry.setIndex(windowIndices);
  windowGeometry.computeVertexNormals();
  const windowStrips=new THREE.Mesh(windowGeometry,sideGlazing);
  windowStrips.name='bangkok-bus-batched-side-glazing';
  group.add(windowStrips);
  // Folding passenger-door seams and stainless grab rails on both bus flanks.
  // One batched mesh: readable full-height door architecture at traffic distance,
  // without altering the bus footprint, collision, or adding dynamic lights.
  const doorVerts=[],doorColors=[],doorFaces=[];
  function doorLine(x,y1,z1,y2,z2,thickness,color){
   const base=doorVerts.length/3,dy=y2-y1,dz=z2-z1;
   const norm=Math.hypot(dy,dz)||1,oy=dz/norm*thickness*.5,oz=-dy/norm*thickness*.5;
   doorVerts.push(x,y1+oy,z1+oz,x,y1-oy,z1-oz,x,y2-oy,z2-oz,x,y2+oy,z2+oz);
   const c=new THREE.Color(color);
   for(let k=0;k<4;k++)doorColors.push(c.r,c.g,c.b);
   doorFaces.push(base,base+1,base+2,base,base+2,base+3);
  }
  for(const side of [-1,1]){
   const x=side*1.094;
   // Front boarding door: paired leaves, center split, lower kick plates.
   for(const z of [1.13,1.49,1.85])doorLine(x,.58,z,2.48,z,.024,0x242c30);
   for(const y of [.58,1.08,2.48])doorLine(x,y,1.13,y,1.85,.022,0x555f61);
   // Curved-looking handrail silhouette: segmented satin metal.
   doorLine(x,.96,1.42,1.53,1.42,.034,0xb4aaa0);
   doorLine(x,.96,1.58,1.53,1.58,.034,0xb4aaa0);
   // Deep tinted folding-door panes with a narrow reflected streetlight band.
   // Two leaves are built into the existing batched door mesh (no new draws).
   // Set a tiny outward offset to avoid fighting the shared side-window atlas.
   const paneX=side*1.098;
   function pane(z0,z1,y0,y1,color){
    const base=doorVerts.length/3,c=new THREE.Color(color);
    doorVerts.push(paneX,y0,z0,paneX,y0,z1,paneX,y1,z1,paneX,y1,z0);
    for(let k=0;k<4;k++)doorColors.push(c.r,c.g,c.b);
    doorFaces.push(base,base+1,base+2,base,base+2,base+3);
   }
   pane(1.155,1.468,1.62,2.35,0x1b3540);
   pane(1.512,1.825,1.62,2.35,0x1b3540);
   // Thin vertical sodium-lamp reflection gives the glazing a curved feel.
   pane(1.192,1.209,1.69,2.30,0x60767a);
   pane(1.550,1.565,1.69,2.30,0x60767a);
   // A tactile brushed-metal pull handle on each folding leaf.
   for(const z of [1.40,1.60]){
    doorLine(side*1.101,1.17,z,1.43,z,.037,0xc4c4b5);
    doorLine(side*1.101,1.17,z-.045,1.17,z+.045,.026,0x7f8989);
   }
   // Recessed rubber door threshold contrasts with the red lower skirt.
   doorLine(x,.57,1.15,.57,1.83,.055,0x171c1d);
  }
  const doorGeo=new THREE.BufferGeometry();
  doorGeo.setAttribute('position',new THREE.Float32BufferAttribute(doorVerts,3));
  doorGeo.setAttribute('color',new THREE.Float32BufferAttribute(doorColors,3));
  doorGeo.setIndex(doorFaces);doorGeo.computeVertexNormals();
  const doorTrim=new THREE.Mesh(doorGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.43,roughness:.46,side:THREE.DoubleSide,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  doorTrim.name='bangkok-bus-batched-folding-door';
  group.add(doorTrim);
  // The rear faces approaching drivers; keep the fascia within the existing
  // bus silhouette and away from collision logic.
  const rearFascia=makeBusRearFascia(THREE);
  rearFascia.position.set(0,1.65,-length/2-.09);
  group.add(rearFascia);
  // Four wheel wells share one low-poly PBR mesh: dark brake-dust liner,
  // worn steel lip and red pressed-metal shoulder. Decorative only; no
  // change to collision, lane clearance, lighting or external downloads.
  const busArchPositions=[],busArchColors=[],busArchIndices=[];
  const busArchRadii=[.435,.476,.515],busArchSegments=16;
  const busArchPalette=[0x161d22,0x6b6661,0xae3431].map(c=>new THREE.Color(c));
  for(const side of [-1,1])for(const axle of [-1,1]){
   const start=busArchPositions.length/3;
   for(let band=0;band<busArchRadii.length;band++){
    const radius=busArchRadii[band],shade=busArchPalette[band];
    for(let step=0;step<=busArchSegments;step++){
     const angle=Math.PI*step/busArchSegments;
     busArchPositions.push(side*(w*.5+.08),.4+Math.sin(angle)*radius,
      axle*1.42+Math.cos(angle)*radius);
     busArchColors.push(shade.r,shade.g,shade.b);
    }
   }
   for(let band=0;band<busArchRadii.length-1;band++){
    for(let step=0;step<busArchSegments;step++){
     const a=start+band*(busArchSegments+1)+step,b=a+busArchSegments+1;
     busArchIndices.push(a,b,a+1,a+1,b,b+1);
    }
   }
  }
  const busArchGeometry=new THREE.BufferGeometry();
  busArchGeometry.setAttribute('position',new THREE.Float32BufferAttribute(busArchPositions,3));
  busArchGeometry.setAttribute('color',new THREE.Float32BufferAttribute(busArchColors,3));
  busArchGeometry.setIndex(busArchIndices);
  busArchGeometry.computeVertexNormals();
  const busArchMesh=new THREE.Mesh(busArchGeometry,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.24,roughness:.76,side:THREE.DoubleSide
  }));
  busArchMesh.name='bangkok-bus-pressed-wheel-arches';
  group.add(busArchMesh);
 }else{
  // One batched PBR mesh adds a low front air dam, sculpted rear diffuser and
  // side skirts to the expressway sports car. The silhouette is less boxy at
  // traffic distance, with no extra textures, lights or animation updates.
  // Keep every surface inside the existing body/collision envelope.
  const aeroVertices=[],aeroColors=[],aeroFaces=[];
  function aeroQuad(corners,hex){
   const base=aeroVertices.length/3,color=new THREE.Color(hex);
   for(const v of corners){aeroVertices.push(...v);aeroColors.push(color.r,color.g,color.b);}
   aeroFaces.push(base,base+1,base+2,base,base+2,base+3);
  }
  // z positive is the nose; dark undercut contrasts with painted bodywork.
  aeroQuad([[-.79,.41,1.77],[.79,.41,1.77],[.68,.34,1.69],[-.68,.34,1.69]],0x11191e);
  aeroQuad([[-.68,.34,1.69],[.68,.34,1.69],[.55,.38,1.58],[-.55,.38,1.58]],0x343b40);
  for(const side of [-1,1]){
   const x=side*.87;
   aeroQuad([[x,.42,-1.44],[x,.42,1.43],[x-side*.065,.35,1.33],[x-side*.065,.35,-1.34]],0x171f23);
   aeroQuad([[x-side*.065,.35,-1.34],[x-side*.065,.35,1.33],[x-side*.095,.38,1.25],[x-side*.095,.38,-1.26]],0x5a252c);
  }
  // Sculpted wing mirrors at the A-pillars: folded stalks, dark mirror
  // housings and blue-grey reflective faces. All surfaces join the existing
  // batched aero PBR mesh: no new draw call, material, texture or frame work.
  // Keep the mirrors inside the vehicle's existing decorative width envelope.
  for(const side of [-1,1]){
   const inner=side*.77,outer=side*.98,z=.55;
   aeroQuad([[inner,1.02,z-.035],[outer,1.07,z-.035],
    [outer,1.11,z+.035],[inner,1.06,z+.035]],0x303b41);
   aeroQuad([[outer-side*.10,1.035,z-.14],[outer,1.035,z-.14],
    [outer,1.19,z+.035],[outer-side*.10,1.19,z+.035]],0x182329);
   aeroQuad([[outer-side*.085,1.055,z+.039],[outer-side*.015,1.055,z+.039],
    [outer-side*.015,1.17,z+.039],[outer-side*.085,1.17,z+.039]],0x72939d);
   aeroQuad([[outer-side*.085,1.155,z+.042],[outer-side*.025,1.155,z+.042],
    [outer-side*.045,1.175,z+.042],[outer-side*.085,1.175,z+.042]],0xb4c6c8);
  }
  // Three diffuser fins create visible depth below the rear fascia.
  for(const x of [-.48,0,.48]){
   aeroQuad([[x-.027,.38,-1.76],[x+.027,.38,-1.76],
    [x+.018,.28,-1.59],[x-.018,.28,-1.59]],0x20272b);
  }
  // Low-profile GT rear deck wing: a thin cambered aerofoil and two angled
  // mounting pylons. Batched into the existing PBR aero mesh (zero extra
  // draw calls, materials, textures or per-frame updates). The wing remains
  // within the existing car footprint and does not affect collision geometry.
  for(const side of [-1,1]){
   const x=side*.48;
   aeroQuad([[x-.055,.79,-1.43],[x+.055,.79,-1.43],
    [x+.045,.99,-1.53],[x-.045,.99,-1.53]],0x222b32);
   aeroQuad([[x-.045,.99,-1.53],[x+.045,.99,-1.53],
    [x+.045,1.01,-1.64],[x-.045,1.01,-1.64]],0x59636a);
  }
  // Two broad, gently pitched wing surfaces and dark end plates.
  aeroQuad([[-.78,1.04,-1.67],[.78,1.04,-1.67],
   [.75,1.015,-1.47],[-.75,1.015,-1.47]],0x222c34);
  aeroQuad([[-.78,1.047,-1.68],[.78,1.047,-1.68],
   [.76,1.065,-1.61],[-.76,1.065,-1.61]],0x8c9497);
  for(const side of [-1,1]){
   const x=side*.78;
   aeroQuad([[x,1.00,-1.72],[x,1.09,-1.72],
    [x,1.07,-1.43],[x,1.00,-1.43]],0x172127);
  }
  const aeroGeometry=new THREE.BufferGeometry();
  aeroGeometry.setAttribute('position',new THREE.Float32BufferAttribute(aeroVertices,3));
  aeroGeometry.setAttribute('color',new THREE.Float32BufferAttribute(aeroColors,3));
  aeroGeometry.setIndex(aeroFaces);aeroGeometry.computeVertexNormals();
  const aeroMesh=new THREE.Mesh(aeroGeometry,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.32,roughness:.63,side:THREE.DoubleSide
  }));
  aeroMesh.name='sports-car-batched-front-splitter-side-skirts-rear-diffuser';
  group.add(aeroMesh);
  // Pressed-metal shoulder creases follow both sports-car flanks, replacing
  // the featureless slab silhouette without adding lights or altering physics.
  // Both sides share one indexed PBR mesh (one draw call per near LOD car).
  const creasePositions=[],creaseColors=[],creaseIndices=[];
  const stations=[[-1.49,.70],[-1.05,.76],[-.52,.83],[.20,.85],[.83,.78],[1.43,.69]];
  for(const side of [-1,1]){
   const base=creasePositions.length/3;
   for(const [z,y] of stations){
    for(const [offset,dy,tint] of [[0,-.045,0x4b1521],[.018,0,0xa83d4c],[0,.026,0xe16b72]]){
     creasePositions.push(side*(w/2+.026+offset),y+dy,z);
     const color=new THREE.Color(tint);
     creaseColors.push(color.r,color.g,color.b);
    }
   }
   for(let i=0;i<stations.length-1;i++)for(let band=0;band<2;band++){
    const a=base+i*3+band,b=a+3;
    creaseIndices.push(a,b,a+1,a+1,b,b+1);
   }
  }
  // Four pressed wheel-arch lips replace the GT's flat side cutouts.
  // Build each semicircular arch into the existing shoulder-crease mesh:
  // one shared PBR draw call, no new textures or per-frame work.
  // Wheels are centred at z=+/-1.10 and y=.40 with radius .37.
  for(const side of [-1,1]){
   for(const axle of [-1,1]){
    const centerZ=axle*1.10,segments=12,base=creasePositions.length/3;
    for(let step=0;step<=segments;step++){
     const angle=Math.PI*step/segments;
     const z=centerZ+Math.cos(angle)*.43;
     const y=.40+Math.sin(angle)*.43;
     // Dark inner wheel-well shadow, painted fender edge, metal highlight.
     for(const [radius,depth,hex] of [
      [-.035,.915,0x161b20],
      [0,.938,0x8e2936],
      [.042,.933,0xd96b74]
     ]){
      creasePositions.push(side*depth,y+Math.sin(angle)*radius,z+Math.cos(angle)*radius);
      const c=new THREE.Color(hex);
      creaseColors.push(c.r,c.g,c.b);
     }
    }
    for(let step=0;step<segments;step++){
     for(let band=0;band<2;band++){
      const a=base+step*3+band,b=a+3;
      creaseIndices.push(a,b,a+1,a+1,b,b+1);
     }
    }
   }
  }
  const creaseGeometry=new THREE.BufferGeometry();
  creaseGeometry.setAttribute('position',new THREE.Float32BufferAttribute(creasePositions,3));
  creaseGeometry.setAttribute('color',new THREE.Float32BufferAttribute(creaseColors,3));
  creaseGeometry.setIndex(creaseIndices);
  creaseGeometry.computeVertexNormals();
  const creases=new THREE.Mesh(creaseGeometry,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.55,roughness:.3,side:THREE.DoubleSide
  }));
  creases.name='sports-car-pressed-shoulder-creases';
  group.add(creases);
  // Dark transparent glazing reveals a seated driver instead of an empty car.
  const windshield=makeSportsCarLaminatedGlass(THREE);
  const seatMat=new THREE.MeshStandardMaterial({color:0x171b23,roughness:.88});
  const jacket=new THREE.MeshStandardMaterial({color:0x293746,roughness:.9});
  const skin=new THREE.MeshStandardMaterial({color:0xc38a65,roughness:.92});
  const hair=new THREE.MeshStandardMaterial({color:0x171414,roughness:1});
  // Right-hand-drive position for Bangkok traffic; all parts stay inside the cabin.
  box(.38,.83,-.1,.47,.28,.46,seatMat);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.34,4,8),jacket);
  torso.position.set(.38,1.02,-.1);group.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),skin);
  head.position.set(.38,1.36,-.06);group.add(head);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.165,10,6,0,Math.PI*2,0,Math.PI*.43),hair);
  cap.position.set(.38,1.40,-.06);group.add(cap);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.19,.035,6,12),rubber);
  steering.position.set(.38,1.04,.38);steering.rotation.x=.3;group.add(steering);
  // Follow the hood/roof and roof/deck slopes instead of laying glass flat.
  // Two lightweight trapezoids replace the two horizontal box panes (4 triangles total).
  // Slightly offset from the painted body so the tinted PBR glass remains visible.
  function slopedGlass(lowerZ,upperZ,rear=false){
   const positions=[],uvs=[],indices=[],cols=8,rows=3;
   for(let row=0;row<=rows;row++){
    const v=row/rows,halfWidth=.73-.12*v;
    for(let col=0;col<=cols;col++){
     const u=col/cols,nx=2*u-1;
     // A subtle outward bow catches the baked street-light glints.
     const bow=(rear?-1:1)*.026*(1-nx*nx)*Math.sin(Math.PI*v);
     positions.push(nx*halfWidth,.83+.395*v,
      lowerZ+(upperZ-lowerZ)*v+bow);
     uvs.push(u,(rear?0:.5)+v*.5);
    }
   }
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const a=row*(cols+1)+col,b=a+cols+1;
    indices.push(a,a+1,b,a+1,b+1,b);
   }
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   group.add(new THREE.Mesh(geometry,windshield));
  }
  slopedGlass(1.00,.30);        // front: hood to roof
  slopedGlass(-1.055,-.585,true); // rear: deck to roof

  // Four flush side panes (two per flank) replace the solid, toy-like cabin.
  // Bake reflections once and draw all eight triangles in a single PBR mesh.
  // Shared laminated side-glass atlas: one texture upload for the whole GT fleet.
  // Baked sodium and cyan city-light streaks add Bangkok night reflections
  // without per-car canvases, additional meshes or draw calls.
  const sideGlass=getSharedGTGlazing(THREE);
  const sidePositions=[],sideUvs=[];
  function sidePane(side,nearZ,farZ,nearTop,farTop){
   const x=side*.945;
   const corners=[
    [x,.865,nearZ],[x,.88,farZ],[x,farTop,farZ],[x,nearTop,nearZ]
   ];
   for(const vertex of [0,1,2,0,2,3]){
    sidePositions.push(...corners[vertex]);
    const uv=[[0,0],[1,0],[1,1],[0,1]][vertex];
    sideUvs.push(...uv);
   }
  }
  for(const side of [-1,1]){
   sidePane(side,.27,-.035,1.17,1.205); // front door glass
   sidePane(side,-.125,-.545,1.205,1.165); // rear quarter glass
  }
  const sideGeometry=new THREE.BufferGeometry();
  sideGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sidePositions,3));
  sideGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sideUvs,2));
  sideGeometry.computeVertexNormals();
  group.add(new THREE.Mesh(sideGeometry,sideGlass));


  // Recessed front air intakes and lower splitter give the approaching sports
  // car a distinct low, wide bumper instead of a plain toy-like red nose.
  // All three grilles and the satin splitter share one indexed PBR mesh.
  // Decorative only: stays inside the original front collision envelope.
  const intakeVertices=[],intakeColors=[],intakeFaces=[];
  function intakeQuad(points,color){
   const start=intakeVertices.length/3,c=new THREE.Color(color);
   for(const p of points){intakeVertices.push(...p);intakeColors.push(c.r,c.g,c.b);}
   intakeFaces.push(start,start+1,start+2,start,start+2,start+3);
  }
  for(const side of [-1,1]){
   const x0=side<0?-.76:.29,x1=side<0?-.29:.76;
   intakeQuad([[x0,.49,1.768],[x1,.49,1.768],[x1,.61,1.762],[x0,.61,1.762]],0x111820);
   intakeQuad([[x0,.605,1.769],[x1,.605,1.769],[x1,.624,1.768],[x0,.624,1.768]],0x5c6267);
   for(let j=0;j<3;j++){
    const y=.51+j*.029;
    intakeQuad([[x0+.025,y,1.772],[x1-.025,y,1.772],
                [x1-.025,y+.008,1.772],[x0+.025,y+.008,1.772]],0x353b40);
   }
  }
  intakeQuad([[-.19,.48,1.77],[.19,.48,1.77],[.19,.60,1.765],[-.19,.60,1.765]],0x111820);
  intakeQuad([[-.81,.445,1.766],[.81,.445,1.766],[.75,.465,1.772],[-.75,.465,1.772]],0x41454a);
  const intakeGeo=new THREE.BufferGeometry();
  intakeGeo.setAttribute('position',new THREE.Float32BufferAttribute(intakeVertices,3));
  intakeGeo.setAttribute('color',new THREE.Float32BufferAttribute(intakeColors,3));
  intakeGeo.setIndex(intakeFaces);intakeGeo.computeVertexNormals();
  const intakes=new THREE.Mesh(intakeGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.32,roughness:.61,side:THREE.DoubleSide
  }));
  intakes.name='sports-car-batched-front-intakes';
  group.add(intakes);

  // Sculpted bonnet: tapered nose, raised centre ridge and pressed shoulder creases.
  // One 96-triangle painted PBR mesh replaces the flat, toy-like hood silhouette.
  // Geometry is built only once for the shared sports-car template.
  const hoodStations=[
   [0.84,.785,.81],[.96,.778,.81],[1.08,.768,.805],
   [1.20,.753,.795],[1.32,.739,.785],[1.44,.725,.775],
   [1.56,.710,.765],[1.68,.693,.75],[1.73,.683,.735]
  ];
  const hoodAcross=[-1,-.82,-.57,0,.57,.82,1];
  const hoodVertices=[],hoodIndices=[];
  for(const [z,y,halfWidth] of hoodStations){
   for(const across of hoodAcross){
    const shoulder=Math.exp(-Math.pow((Math.abs(across)-.70)/.19,2))*.022;
    const crown=(1-Math.abs(across))*.031;
    hoodVertices.push(across*halfWidth,y+shoulder+crown,z);
   }
  }
  for(let row=0;row<hoodStations.length-1;row++){
   for(let col=0;col<hoodAcross.length-1;col++){
    const a=row*hoodAcross.length+col,b=a+hoodAcross.length;
    hoodIndices.push(a,b,a+1,a+1,b,b+1);
   }
  }
  const hoodGeo=new THREE.BufferGeometry();
  hoodGeo.setAttribute('position',new THREE.Float32BufferAttribute(hoodVertices,3));
  hoodGeo.setIndex(hoodIndices);
  hoodGeo.computeVertexNormals();
  const hood=new THREE.Mesh(hoodGeo,paint);
  hood.name='sports-car-sculpted-bonnet';
  group.add(hood);

  // Four sculpted fender lips and dark wheel liners in one PBR draw call.
  // Each 12-segment arch follows its existing axle; no extra textures or lights.
  const archPositions=[],archColors=[],archIndices=[];
  const archPalette=[
   new THREE.Color(0x111820), // recessed tire-side liner
   new THREE.Color(0x32343a), // shadowed metal transition
   new THREE.Color(0xb12438)  // body-colored outer fender shoulder
  ];
  const archRadii=[.385,.423,.47],archSegments=12;
  for(const side of [-1,1]){
   for(const axle of [-1,1]){
    const start=archPositions.length/3;
    for(let band=0;band<archRadii.length;band++){
     const radius=archRadii[band];
     for(let step=0;step<=archSegments;step++){
      const angle=Math.PI*step/archSegments;
      // Step the liner inward and the painted arch outward to create a real raised lip.
      // All three bands remain in the existing single indexed PBR mesh.
      const lipOffset=[.012,.058,.102][band];
      archPositions.push(side*(w*.5+lipOffset),.4+Math.sin(angle)*radius,
       axle*1.1+Math.cos(angle)*radius);
      const color=archPalette[band];
      archColors.push(color.r,color.g,color.b);
     }
    }
    for(let band=0;band<2;band++){
     for(let step=0;step<archSegments;step++){
      const a=start+band*(archSegments+1)+step,b=a+archSegments+1;
      if(side>0)archIndices.push(a,b,a+1,a+1,b,b+1);
      else archIndices.push(a,a+1,b,a+1,b+1,b);
     }
    }
   }
  }
  const archGeo=new THREE.BufferGeometry();
  archGeo.setAttribute('position',new THREE.Float32BufferAttribute(archPositions,3));
  archGeo.setAttribute('color',new THREE.Float32BufferAttribute(archColors,3));
  archGeo.setIndex(archIndices);
  archGeo.computeVertexNormals();
  const archMesh=new THREE.Mesh(archGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.32,roughness:.46
  }));
  archMesh.name='sports-car-contoured-wheel-arches';
  group.add(archMesh);

  // Stamped coupe door skins: a shallow shoulder crease and recessed rocker
  // replace the flat box-like sides without any texture fetch or extra lights.
  // Both sides, their shut-lines and handles share ONE low-poly PBR mesh.
  const doorVertices=[],doorColors=[],doorIndices=[];
  const doorZ=[-.59,-.48,-.16,.16,.48,.59];
  const doorY=[.49,.55,.64,.72,.825];
  const doorPalette=[0x421e2a,0x842535,0xac2d40,0xc34555,0x922b3d];
  function doorQuad(side,x,z0,z1,y0,y1,color){
   const first=doorVertices.length/3;
   doorVertices.push(side*x,y0,z0,side*x,y0,z1,side*x,y1,z1,side*x,y1,z0);
   const shade=new THREE.Color(color);
   for(let k=0;k<4;k++)doorColors.push(shade.r,shade.g,shade.b);
   doorIndices.push(first,first+1,first+2,first,first+2,first+3);
  }
  for(const side of [-1,1]){
   const start=doorVertices.length/3;
   for(let row=0;row<doorY.length;row++){
    const y=doorY[row],shoulder=Math.sin((y-.49)/.335*Math.PI);
    for(const z of doorZ){
     const x=.945+.020*shoulder+.012*(1-Math.abs(z)/.59);
     doorVertices.push(side*x,y,z);
     const shade=new THREE.Color(doorPalette[row]);
     doorColors.push(shade.r,shade.g,shade.b);
    }
   }
   for(let row=0;row<doorY.length-1;row++){
    for(let col=0;col<doorZ.length-1;col++){
     const a=start+row*doorZ.length+col,b=a+doorZ.length;
     doorIndices.push(a,b,a+1,a+1,b,b+1);
    }
   }
   // Flush dark rocker, narrow rear door shut-line and satin-metal handle.
   doorQuad(side,.984,-.59,.59,.492,.519,0x171d23);
   doorQuad(side,.985,-.407,-.395,.536,.819,0x401d28);
   doorQuad(side,.989,-.30,-.16,.786,.804,0x9aabb2);
  }
  const doorGeo=new THREE.BufferGeometry();
  doorGeo.setAttribute('position',new THREE.Float32BufferAttribute(doorVertices,3));
  doorGeo.setAttribute('color',new THREE.Float32BufferAttribute(doorColors,3));
  doorGeo.setIndex(doorIndices);doorGeo.computeVertexNormals();
  const doorMesh=new THREE.Mesh(doorGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.47,roughness:.34,side:THREE.DoubleSide
  }));
  doorMesh.name='sports-car-sculpted-door-skins';
  group.add(doorMesh);

  // Folded coupe door mirrors: aerodynamic painted shells, dark stems and
  // inset reflective glass. Both mirrors use one indexed PBR mesh; the
  // geometry is shared by cloned hazards and never animated per frame.
  const mirrorPositions=[],mirrorColors=[],mirrorIndices=[];
  function mirrorQuad(points,hex){
   const base=mirrorPositions.length/3,color=new THREE.Color(hex);
   for(const point of points){
    mirrorPositions.push(...point);
    mirrorColors.push(color.r,color.g,color.b);
   }
   mirrorIndices.push(base,base+1,base+2,base,base+2,base+3);
  }
  for(const side of [-1,1]){
   const x=side*1.045,z=.38;
   // Stalk meets the door just below the leading side window.
   mirrorQuad([
    [side*.945,.87,z-.045],[x,.91,z-.045],
    [x,.94,z+.045],[side*.945,.88,z+.045]
   ],0x252c32);
   // Tapered upper shell and underslung dark edge.
   mirrorQuad([
    [x,.90,z-.15],[side*1.24,.94,z-.11],
    [side*1.24,1.025,z+.09],[x,1.00,z+.13]
   ],0x9c293b);
   mirrorQuad([
    [x,.90,z-.15],[side*1.24,.94,z-.11],
    [side*1.24,.955,z-.095],[x,.915,z-.13]
   ],0x171c22);
   // Visible reflective insert facing rearward.
   mirrorQuad([
    [side*1.08,.935,z-.153],[side*1.21,.96,z-.125],
    [side*1.21,1.008,z-.117],[side*1.08,.987,z-.145]
   ],0x7f9ea8);
  }
  const mirrorGeometry=new THREE.BufferGeometry();
  mirrorGeometry.setAttribute('position',new THREE.Float32BufferAttribute(mirrorPositions,3));
  mirrorGeometry.setAttribute('color',new THREE.Float32BufferAttribute(mirrorColors,3));
  mirrorGeometry.setIndex(mirrorIndices);
  mirrorGeometry.computeVertexNormals();
  const mirrorMesh=new THREE.Mesh(mirrorGeometry,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.38,roughness:.34,side:THREE.DoubleSide
  }));
  mirrorMesh.name='sports-car-aerodynamic-door-mirrors';
  group.add(mirrorMesh);

  // Contoured fastback roof and three sloping window pillars per side.
  // A single shared PBR mesh gives the coupe a rounded greenhouse silhouette,
  // replacing the flat-looking roof edge without extra textures or animation.
  const roofStations=[
   // Taper the fastback roof toward the rear, with a taller curved canopy
   // above the driver and a gently descending rear glassline. This changes
   // the vehicle silhouette rather than adding tiny surface details.
   [-.62,.43,1.174],[-.49,.53,1.216],[-.31,.61,1.259],
   [-.08,.66,1.289],[.16,.65,1.287],[.35,.57,1.247],[.56,.44,1.192]
  ];
  const roofAcross=[-1,-.76,-.46,0,.46,.76,1];
  const roofVertices=[],roofColors=[],roofIndices=[];
  const roofPaint=new THREE.Color(0xb12438);
  for(const [z,halfWidth,centerY] of roofStations){
   for(const across of roofAcross){
    const edge=Math.pow(Math.abs(across),1.6);
    roofVertices.push(across*halfWidth,centerY+.024*(1-edge)-.046*edge,z);
    // Recessed panoramic glass tint is baked into the existing roof mesh.
    // Leave painted roof rails and front/rear header strips for a realistic
    // coupe silhouette, without extra geometry, textures or draw calls.
    const panoramic=Math.abs(across)<=.46 && z>-.43 && z<.44;
    const tint=panoramic
     ? new THREE.Color(0x152b36).multiplyScalar(1.06-.20*edge)
     : roofPaint.clone().multiplyScalar(1.02-.13*edge);
    roofColors.push(tint.r,tint.g,tint.b);
   }
  }
  for(let row=0;row<roofStations.length-1;row++){
   for(let col=0;col<roofAcross.length-1;col++){
    const a=row*roofAcross.length+col,b=a+roofAcross.length;
    roofIndices.push(a,b,a+1,a+1,b,b+1);
   }
  }
  // Pillars slope inward from the door shoulders to the narrower roof.
  // The B-pillar aligns with the existing front/rear quarter-glass gap.
  function roofPillar(side,bottomZ,topZ,bottomY,topY,width){
   const first=roofVertices.length/3;
   roofVertices.push(
    side*.951,bottomY,bottomZ-width/2,
    side*.951,bottomY,bottomZ+width/2,
    side*.625,topY,topZ+width/2,
    side*.625,topY,topZ-width/2
   );
   const trim=new THREE.Color(0x26313a);
   for(let k=0;k<4;k++)roofColors.push(trim.r,trim.g,trim.b);
   roofIndices.push(first,first+1,first+2,first,first+2,first+3);
  }
  for(const side of [-1,1]){
   roofPillar(side,.65,.35,.87,1.24,.065); // swept front A-pillar
   roofPillar(side,-.08,-.08,.87,1.27,.048); // central B-pillar
   roofPillar(side,-.65,-.49,.87,1.24,.075); // fastback C-pillar
  }
  const roofGeo=new THREE.BufferGeometry();
  roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(roofVertices,3));
  roofGeo.setAttribute('color',new THREE.Float32BufferAttribute(roofColors,3));
  roofGeo.setIndex(roofIndices);roofGeo.computeVertexNormals();
  const roofMesh=new THREE.Mesh(roofGeo,new THREE.MeshStandardMaterial({
   vertexColors:true,metalness:.48,roughness:.30,side:THREE.DoubleSide
  }));
  roofMesh.name='sports-car-fastback-greenhouse';
  group.add(roofMesh);

  // Parked windscreen wipers follow the raked greenhouse glazing.
  // Two blades and two arms use one shared instanced draw call (near LOD only).
  const wiperMat=new THREE.MeshStandardMaterial({color:0x111820,metalness:.24,roughness:.62});
  const wipers=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),wiperMat,4);
  const wiperMatrix=new THREE.Matrix4(),wiperQuat=new THREE.Quaternion();
  const wiperAxis=new THREE.Vector3(0,0,1),wiperScale=new THREE.Vector3();
  const wiperPosition=new THREE.Vector3();
  function placeWiper(index,x,y,z,length,angle,thickness){
   wiperQuat.setFromAxisAngle(wiperAxis,angle);
   wiperScale.set(length,thickness,.025);
   wiperPosition.set(x,y,z);
   wiperMatrix.compose(wiperPosition,wiperQuat,wiperScale);
   wipers.setMatrixAt(index,wiperMatrix);
  }
  placeWiper(0,-.30,1.025,.45,.53,-.22,.024);
  placeWiper(1,.30,1.025,.45,.53,.22,.024);
  placeWiper(2,-.56,.997,.40,.20,-.22,.014);
  placeWiper(3,.56,.997,.40,.20,.22,.014);
  wipers.instanceMatrix.needsUpdate=true;
  wipers.name='sports-car-parked-wipers';
  group.add(wipers);

  // Sports-car grille, splitter, rear wing, supports and side ducts:
  // Nine carbon-finish pieces in one instanced draw call, no texture upload.
  const carbon=new THREE.MeshStandardMaterial({color:0x111820,metalness:.24,roughness:.54});
  const aero=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),carbon,14);
  const aeroMatrix=new THREE.Matrix4();
  function aeroPart(i,x,y,z,sx,sy,sz){
   aeroMatrix.makeScale(sx,sy,sz);
   aeroMatrix.setPosition(x,y,z);
   aero.setMatrixAt(i,aeroMatrix);
  }
  aeroPart(0,0,.54,1.79,1.32,.18,.05); // grille
  aeroPart(1,0,.42,1.81,1.66,.06,.18); // front splitter
  aeroPart(2,0,.99,-1.48,1.61,.065,.24); // rear wing
  aeroPart(3,-.52,.86,-1.46,.08,.23,.09); // wing supports
  aeroPart(4,.52,.86,-1.46,.08,.23,.09);
  aeroPart(5,-.91,.69,-.30,.035,.18,.55); // side intakes
  aeroPart(6,.91,.69,-.30,.035,.18,.55);
  // Low-profile hood extractor slits share the existing carbon draw call.
  aeroPart(7,-.48,.788,1.16,.115,.012,.27);
  aeroPart(8,.48,.788,1.16,.115,.012,.27);
  // Full-length sculpted lower sills and rear diffuser: these extend the
  // sports-car silhouette at chase-camera distance without another draw call.
  // All three pieces reuse the existing carbon InstancedMesh/material.
  // Stay inside the original vehicle collision width and wheelbase.
  aeroPart(9,-.845,.435,0,.075,.085,2.34); // left rocker / side skirt
  aeroPart(10,.845,.435,0,.075,.085,2.34); // right rocker / side skirt
  aeroPart(11,0,.435,-1.755,1.30,.09,.20); // recessed rear diffuser
  // GT rear-wing endplates frame the aerofoil instead of leaving a floating slab.
  // Both share the carbon material and instanced draw call; no new GPU assets.
  aeroPart(12,-.77,1.005,-1.48,.045,.16,.30);
  aeroPart(13,.77,1.005,-1.48,.045,.16,.30);
  aero.instanceMatrix.needsUpdate=true;
  aero.name='sports-car-carbon-aero';
  group.add(aero);
  // Baked cooling ducts curve across the front, above the splitter.
  group.add(makeSportsCarFrontIntake(THREE));
   group.add(makeSportsCarProjectorHeadlights(THREE));
  // Two LED running lights share one draw call; no dynamic lighting.
  const led=new THREE.InstancedMesh(new THREE.BoxGeometry(.45,.045,.04),
   new THREE.MeshBasicMaterial({color:0xccefff,toneMapped:false}),2);
  for(let i=0;i<2;i++){
   aeroMatrix.makeTranslation((i?1:-1)*.57,.76,1.785);
   led.setMatrixAt(i,aeroMatrix);
  }
  led.instanceMatrix.needsUpdate=true;
  group.add(led);
  // Baked rear lamps replace two separate rear lamp meshes.
  // A subtly pressed, curved rear panel replaces the flat billboard fascia.
  // Keep the existing shared 256x64 plate/lamp atlas and one draw call.
  const rearPanelGeometry=new THREE.PlaneGeometry(1.62,.32,12,2);
  const rearPanelPositions=rearPanelGeometry.attributes.position;
  for(let vertex=0;vertex<rearPanelPositions.count;vertex++){
   const x=rearPanelPositions.getX(vertex)/.81;
   // Quarter-panel corners roll inward; the number plate stays flat and legible.
   const shoulder=Math.max(0,(Math.abs(x)-.48)/.52);
   rearPanelPositions.setZ(vertex,-.075*shoulder*shoulder);
  }
  rearPanelGeometry.computeVertexNormals();
  const rearFascia=new THREE.Mesh(rearPanelGeometry,makeSportsCarRearFascia(THREE));
  rearFascia.rotation.y=Math.PI;rearFascia.position.set(0,.8,-length/2-.09);
   rearFascia.name='sports-car-rear-fascia';
  group.add(rearFascia);
 }
 const tailLamps=new THREE.MeshStandardMaterial({color:0xff3028,emissive:0xee1308,emissiveIntensity:.9,roughness:.28});
 // Instanced tires and machined hubs add exterior detail without extra wheel draw calls.
 // Rounded GT tire shoulders replace the square cylinder silhouette.
 // Keep the original outer radius, width, axle positions and instanced draw.
 const tireGeo=isBus
  ? new THREE.CylinderGeometry(.43,.43,.18,12)
  : new THREE.LatheGeometry([
   new THREE.Vector2(0,-.09),
   new THREE.Vector2(.315,-.09),
   new THREE.Vector2(.354,-.076),
   new THREE.Vector2(.37,-.045),
   new THREE.Vector2(.37,.045),
   new THREE.Vector2(.354,.076),
   new THREE.Vector2(.315,.09),
   new THREE.Vector2(0,.09)
  ],12);
 tireGeo.rotateZ(Math.PI/2);
 const hubGeo=new THREE.CylinderGeometry(isBus?.26:.22,isBus?.26:.22,.025,12);hubGeo.rotateZ(Math.PI/2);
 const hubMetal=isBus?makeBusStampedSteelWheel(THREE):makeSportsCarAlloyWheel(THREE);

 const tires=new THREE.InstancedMesh(tireGeo,rubber,4);
 const hubs=new THREE.InstancedMesh(hubGeo,hubMetal,4);
 // The sculpted vertex-colour door-mirror mesh above already supplies both
 // housings, stems and reflective inserts. Do not layer a second pair of
 // floating ellipsoid mirrors over it: this removes two redundant draw calls
 // and avoids overlapping silhouettes on mobile.
 const matrix=new THREE.Matrix4();
 let wheelIndex=0;
 for(const side of [-1,1]){
  for(const axle of [-1,1]){
   const wheelZ=axle*(isBus?1.42:1.1);
   matrix.makeTranslation(side*w*.48,.4,wheelZ);tires.setMatrixAt(wheelIndex,matrix);
   matrix.makeTranslation(side*(w*.48+.108),.4,wheelZ);hubs.setMatrixAt(wheelIndex,matrix);
   wheelIndex++;
  }

  // Keep distinct front and rear lamps.
  if(isBus)box(side*w*.37,.8,-length/2-.04,.27,.14,.06,tailLamps);
 }
 // Recessed ventilated brake rotors sit behind the alloy spokes on the near
 // sports-car LOD. Four instances share one draw call; far LOD stays unchanged.
 // The rotors are inset from the outer hub faces, with no collision changes.
 if(!isBus){
  const rotorGeometry=new THREE.CylinderGeometry(.265,.265,.018,20);
  rotorGeometry.rotateZ(Math.PI/2);
  const rotorMaterial=new THREE.MeshStandardMaterial({color:0x7d858b,metalness:.82,roughness:.48});
  const rotors=new THREE.InstancedMesh(rotorGeometry,rotorMaterial,4);
  const rotorMatrix=new THREE.Matrix4();
  let rotorIndex=0;
  for(const side of [-1,1])for(const axle of [-1,1]){
   rotorMatrix.makeTranslation(side*(w*.48+.072),.4,axle*1.1);
   rotors.setMatrixAt(rotorIndex++,rotorMatrix);
  }
  rotors.instanceMatrix.needsUpdate=true;
  rotors.name='sports-car-recessed-brake-rotors';
  group.add(rotors);
  // Four compact fixed calipers make the ventilated rotor assembly legible
  // behind the GT spokes at near LOD. One instanced PBR draw call, no lights,
  // external assets, wheelbase changes or gameplay/collision changes.
  const caliperMaterial=new THREE.MeshStandardMaterial({color:0xb8241b,metalness:.48,roughness:.39});
  const calipers=new THREE.InstancedMesh(new THREE.BoxGeometry(.095,.19,.13),caliperMaterial,4);
  const caliperMatrix=new THREE.Matrix4();
  let caliperIndex=0;
  for(const side of [-1,1])for(const axle of [-1,1]){
   caliperMatrix.makeTranslation(side*(w*.48+.095),.54,axle*1.1-.13);
   calipers.setMatrixAt(caliperIndex++,caliperMatrix);
  }
  calipers.instanceMatrix.needsUpdate=true;
  calipers.name='sports-car-fixed-brake-calipers';
  group.add(calipers);
 }
 group.add(tires,hubs);

 // Both the Bangkok bus and GT project inexpensive, soft headlight pools onto
 // wet asphalt. Share a single instanced mesh per vehicle (two lamps), with
 // no shadow-casting lights, collision changes or extra network assets.
 // Keep the beam below wheel height to avoid covering traffic silhouettes.
 {
  const beamAssets=getAsphaltLightAssets(THREE,isBus);
  const headlightPools=new THREE.InstancedMesh(beamAssets.geometry,beamAssets.material,2);
  const beamMatrix=new THREE.Matrix4();
  for(let i=0;i<2;i++){
   beamMatrix.makeRotationX(-Math.PI/2);
   beamMatrix.setPosition((i===0?-1:1)*(isBus?.69:.53),.028,isBus?4.42:3.66);
   headlightPools.setMatrixAt(i,beamMatrix);
  }
  headlightPools.instanceMatrix.needsUpdate=true;
  headlightPools.frustumCulled=false;
  headlightPools.renderOrder=2;
  headlightPools.name=isBus?'bangkok-bus-warm-asphalt-headlight-throw':'sports-car-wet-asphalt-headlight-throw';
  group.add(headlightPools);
 }

 group.userData.type=type;
 // At expressway approach distance, detailed cabin/interior/aero parts are
 // smaller than a mobile pixel. Keep the recognisable body, roof, wheels and
 // red rear lamps, sharing their existing geometries and PBR materials.
 // The near car stays fully detailed; collision and lane logic are untouched.
 if(isBus){
  // Distant buses retain their curved body, rooftop HVAC and wheels, but
  // omit subpixel interior, lettering and glass detail beyond 42 metres.
  // Clones share geometry/material with the near model: no extra textures.
  const distant=new THREE.Group();
  const roof=group.children.find(node=>node.name==='bangkok-bus-curved-roof-hvac');
  if(!roof)throw new Error('Bus LOD is missing its rooftop silhouette');
  // Preserve both emissive rear lamps in the distant bus silhouette: at night
  // these are vital depth cues, even after glazing and signage are culled.
  // Reuse the near model's PBR material and geometry; no new textures.
  const rearLamps=group.children.filter(node=>node.material===tailLamps);
  if(rearLamps.length!==2)throw new Error('Bus LOD requires two rear lamps');
  // Preserve the route board and amber roof markers at distance: Bangkok
  // buses should remain identifiable in neon traffic after glazing is culled.
  // Reuse existing near-model meshes/materials; no new GPU assets or lights.
  const routeBoard=group.children.find(node=>node.name==='bangkok-bus-front-route-panel');
  const clearance=group.children.find(node=>node.name==='bangkok-bus-roof-clearance-lamps');
  if(!routeBoard||!clearance)throw new Error('Bus LOD is missing route board or clearance lamps');
  // Preserve the existing warm road-light footprint across the bus LOD switch.
  // Without this, the headlamp spill abruptly disappears at 27m on phones.
  // Clone shares its two-instance geometry and material; no new textures or lights.
  const distantHeadlightPools=group.children.find(node=>node.name==='bangkok-bus-warm-asphalt-headlight-throw');
  if(!distantHeadlightPools)throw new Error('Bus LOD is missing its asphalt headlight pool');
  for(const part of [group.children[0],roof,routeBoard,clearance,tires,hubs,...rearLamps,distantHeadlightPools]){
   if(!part)throw new Error('Bus LOD is missing a silhouette part');
   distant.add(part.clone());
  }
  const lod=new THREE.LOD();
  lod.addLevel(group,0,.08);
  // Mobile GPUs spend disproportionately on distant transparent bus details.
  // Switch to the existing silhouette LOD sooner on phones while retaining
  // full near-field detail and the same collision envelope and gameplay.
  const mobileLOD=typeof navigator!=='undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  lod.addLevel(distant,mobileLOD?27:42,.08);
  lod.userData.type=type;
  return lod;
 }
 if(!isBus){
  const distant=new THREE.Group();
  const roof=group.children.find(node=>node.name==='sports-car-fastback-greenhouse');
  const rear=group.children.find(node=>node.name==='sports-car-rear-fascia');
  // Retain the swept projector housings in the far LOD: approaching cars
  // must remain readable in the blackout expressway without dynamic lights.
  // Reuse the near mesh/material/atlas, adding only one draw call per far car.
  const headlights=group.children.find(node=>node.name==='sports-car-swept-projector-headlamps');
  if(!headlights)throw new Error('Sports-car LOD is missing its projector headlamps');
  // Keep the baked wet-asphalt headlight pools in the distant GT LOD.
  // Otherwise the light footprint snaps off at 24m on mobile, even while
  // the projector lamps remain visible. Reuse the existing shared atlas.
  const distantHeadlightPools=group.children.find(node=>node.name==='sports-car-wet-asphalt-headlight-throw');
  if(!distantHeadlightPools)throw new Error('Sports-car LOD is missing its asphalt headlight pool');
  const aeroSilhouette=group.children.find(node=>node.name==='sports-car-carbon-aero');
  if(!aeroSilhouette)throw new Error('Sports-car LOD is missing its rear-wing silhouette');
  for(const part of [group.children[0],roof,rear,headlights,led,tires,hubs,distantHeadlightPools,aeroSilhouette]){
   if(!part)throw new Error('Sports-car LOD is missing a silhouette part');
   distant.add(part.clone());
  }
  const lod=new THREE.LOD();
  lod.addLevel(group,0,.08);
  // On compact screens, fine cabin/aero pieces are subpixel past 24m.
  // Preserve headlights, rear fascia, wheels and the full near model.
  const mobileLOD=typeof navigator!=='undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  lod.addLevel(distant,mobileLOD?24:36,.08);
  lod.userData.type=type;
  return lod;
 }
 return group;
}
