// The dropping client owns physics and pickup arbitration; inventory transfers are once-only.
const ITEM_DROP_LIMIT=256,ITEM_DROP_SETTINGS_KEY='potato-item-controls';
var playerItemDrops=new Map(),itemDropReceipts=new Set(),pendingItemDropClaims=new Map(),dropKeyBinding=false,lastPlayerDrop=-Infinity;
function readItemDropSettings(){let raw;try{raw=JSON.parse(localStorage.getItem(ITEM_DROP_SETTINGS_KEY));}catch{}return {key:validDropKey(raw?.key)?raw.key:'q',autoReturn:raw?.autoReturn===true};}
function validDropKey(key){return typeof key==='string'&&/^[a-z]$/.test(key)&&!['w','a','s','d','e','f','g','h','j','b','t','p','r','c','v','z','x'].includes(key);}
var itemDropSettings=readItemDropSettings();
function resetItemDrops(){playerItemDrops?.clear();itemDropReceipts?.clear();pendingItemDropClaims?.clear();lastPlayerDrop=-Infinity;}
function itemDropArea(name){if(name==='__arena')return arena;return worldLoadArea(name);}
function itemDropActor(d){return {x:d.x,y:d.y-.12,z:d.z,area:itemDropArea(d.area),caveLayer:itemDropArea(d.cave)};}
function cleanItemDrop(input){
 if(!input||typeof input.id!=='string'||input.id.length>120||!input.id.length||!input.item||!Object.hasOwn(ITEMS,input.item.id)||input.item.count!==1)return null;
 if(!['x','y','z','vx','vy','vz','age'].every(k=>Number.isFinite(input[k]))||Math.abs(input.x)>1800||Math.abs(input.z)>1800||input.y< -200||input.y>1800||['vx','vy','vz'].some(k=>Math.abs(input[k])>300)||input.age<0||input.age>3600)return null;
 try{const area=itemDropArea(input.area),cave=itemDropArea(input.cave);if(cave&&!walkCaves.includes(cave)||area&&walkCaves.includes(area)||area&&cave)return null;}catch{return null;}
 const item={id:input.item.id,count:1},max=ITEMS[item.id].maxDurability;if(max){const condition=input.item.durability===undefined&&ITEMS[item.id].armor!==undefined?max:input.item.durability;if(!Number.isFinite(condition)||condition<=0||condition>max)return null;item.durability=condition;}
 const slot=Number.isInteger(input.slot)&&input.slot>=0&&input.slot<=OFFHAND?input.slot:-1;
 return {id:input.id,item,slot,x:input.x,y:input.y,z:input.z,vx:input.vx,vy:input.vy,vz:input.vz,age:input.age,area:input.area??null,cave:input.cave??null,landed:input.landed===true,bounces:input.bounces===1?1:0,settled:Math.max(0,Math.min(3600,Number(input.settled)||0)),autoReturn:input.autoReturn===true};
}
function captureItemDrops(){return [...playerItemDrops.values()].map(cleanItemDrop).filter(Boolean);}
function restoreItemDrops(rows){resetItemDrops();for(const row of rows||[]){const d=cleanItemDrop(row);if(d)playerItemDrops.set(d.id,d);}}
function itemDropBlocked(d,x,y,z){
 const actor=itemDropActor(d),feet=y-.10;
 if(actor.area===arena)return arenaSolidAt(x,feet,z,.20,.10);
 if(actor.area||actor.caveLayer)return collides(x,z,{...actor,y:feet});
 if(explorationSolid(x,feet,z,.20,.10)||naturalRockSolid(x,feet,z,.20,.10))return true;
 const forest=[...trees,...frontierNatureNear(x,z,1).trees];return forest.some(t=>feet<terrainHeight(t.x,t.z)+treeTrunkHeight(t)&&Math.hypot(x-t.x,z-t.z)<t.s*.3+.1);
}
function itemDropFloor(d,x=d.x,z=d.z,y=d.y){return supportHeight(x,z,{...itemDropActor(d),x,z,y:y+.10});}
function itemDropParticles(d,returning=false){
 const color=returning?[.60,.90,.72]:[.96,.86,.57];for(let i=0;i<7;i++){const a=i*2.399;particles.push({x:d.x,y:d.y,z:d.z,vx:Math.sin(a)*.5,vy:.4+(i%3)*.13,vz:Math.cos(a)*.5,life:.4,size:.026,floor:d.y-.3,c:color});}
}
function dropHeldItem(slot=selectedSlot){
 if(!started||won||sleep||player.hp<=0||player.respawnAt||!inventoryOpen&&paused||activeShop||journalOpen||atlasOpen||potatoProfileOpen||worldMenuOpen||playtestFlying()||carried)return false;
 if(!Number.isInteger(slot)||slot<0||slot>OFFHAND||!inventory[slot])return false;
 const now=performance.now();if(now-lastPlayerDrop<240)return false;if(playerItemDrops.size>=ITEM_DROP_LIMIT){toast('Pick up some dropped items first.');return false;}
 const item=copyItemStack(inventory[slot],1),forward={x:-Math.sin(yaw),z:-Math.cos(yaw)},right={x:Math.cos(yaw),z:-Math.sin(yaw)},id=(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
 const d={id,item,slot,x:player.x+forward.x*.60+right.x*.25,y:player.y+1.05,z:player.z+forward.z*.60+right.z*.25,vx:forward.x*3.5+(player.vx||0),vy:2+(player.vy||0),vz:forward.z*3.5+(player.vz||0),age:0,area:player.area===arena?'__arena':worldSaveArea(player.area),cave:worldSaveArea(player.caveLayer),landed:false,bounces:0,settled:0,autoReturn:itemDropSettings.autoReturn};
 if(itemDropBlocked(d,d.x,d.y,d.z)){d.x=player.x;d.z=player.z;d.vx=d.vz=0;}
 if(!cleanItemDrop(d))return false;lastPlayerDrop=now;inventory[slot].count--;if(inventory[slot].count===0)inventory[slot]=null;
 inventoryHistory.length=0;player.bowDraw=null;player.swing=0;player.shield=false;playerItemDrops.set(id,d);refreshInventory();itemDropParticles(d);potatoSound('swing',d,.32,'drop:'+id);toast('Dropped '+ITEMS[item.id].name);return true;
}
function returnDroppedItem(d){
 const copy={...d.item},order=[...new Set([d.slot,...Array.from({length:STORAGE_SIZE},(_,i)=>i)])];let target=-1;
 for(const slot of order){if(!slotAccepts(slot,copy.id))continue;const n=placeStack(slot,copy);if(n){copy.count-=n;target=slot;}if(!copy.count)break;}
 if(copy.count)return false;
 inventoryHistory.length=0;refreshInventory();const nodes=[inventoryButtons.get(target),typeof hudButtons!=='undefined'?hudButtons.get(target):null].filter(Boolean);for(const node of nodes){node.classList.add('drop-returned');setTimeout(()=>node.classList.remove('drop-returned'),600);}
 audioPickup();toast('Returned '+ITEMS[d.item.id].name+' · '+slotName(target));return true;
}
function stepItemDrop(d,dt){
 d.age=Math.min(3600,d.age+dt);if(d.landed&&d.area!=='__arena'&&Math.hypot(d.vx,d.vz)<.01){d.settled=Math.min(3600,d.settled+dt);return;}const count=Math.max(1,Math.min(48,Math.ceil(Math.hypot(d.vx,d.vy,d.vz)*dt/.10))),tick=dt/count;
 for(let i=0;i<count;i++){
  d.vy=Math.max(-80,d.vy-18*tick);const oldY=d.y,nx=clamp(d.x+d.vx*tick,-WORLD_EDGE+1,WORLD_EDGE-1),nz=clamp(d.z+d.vz*tick,-WORLD_EDGE+1,WORLD_EDGE-1);
  if(!itemDropBlocked(d,nx,d.y,d.z))d.x=nx;else d.vx*=-.22;if(!itemDropBlocked(d,d.x,d.y,nz))d.z=nz;else d.vz*=-.22;
  const nextY=d.y+d.vy*tick,floor=itemDropFloor(d),descending=d.vy<=0;
  if(descending&&Number.isFinite(floor)&&oldY>=floor+.06&&nextY<=floor+.16){
   d.y=floor+.16;if(!d.landed&&d.bounces===0){potatoSound(footstepMaterial(itemDropActor(d)),d,.35,'drop-land:'+d.id);if(d.vy< -2){d.vy=-d.vy*.16;d.bounces=1;continue;}}
   d.vy=0;d.landed=true;d.vx*=Math.exp(-12*tick);d.vz*=Math.exp(-12*tick);
  }else if(!itemDropBlocked(d,d.x,nextY,d.z)){d.y=nextY;d.landed=false;d.settled=0;}else{d.landed=d.vy<=0;d.vy=0;}
 }
 if(d.landed)d.settled=Math.min(3600,d.settled+dt);
}
function updateItemDrops(dt){
 for(const d of playerItemDrops.values()){
  stepItemDrop(d,dt);if(d.y<=-180){d.y=-180;d.vx=d.vy=d.vz=0;d.landed=true;}d.returnDelay=Math.max(0,(d.returnDelay||0)-dt);if((d.autoReturn&&d.landed&&d.settled>.24||d.y<=-180)&&d.returnDelay===0){if(returnDroppedItem(d)){playerItemDrops.delete(d.id);itemDropParticles({x:player.x,y:player.y+1,z:player.z},true);}else d.returnDelay=.5;}
 }
}
function itemDropNear(d){const actor=itemDropActor(d);return actor.area===player.area&&actor.caveLayer===player.caveLayer&&Math.hypot(d.x-player.x,d.z-player.z)<2.2&&Math.abs(d.y-player.y)<1.9&&d.age>.45;}
function playerDropPrompt(){const d=nearestPlayerDrop();return d?'G · Pick up dropped item · '+ITEMS[d.item.id].name:'';}
function nearestPlayerDrop(){return [...playerItemDrops.values()].filter(d=>itemDropNear(d)).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];}
function claimPlayerDrop(){
 const d=nearestPlayerDrop();if(d){if(returnDroppedItem(d)){playerItemDrops.delete(d.id);itemDropParticles(d,true);}else toast('Inventory full · item stays on the ground.');return true;}
 const now=performance.now(),remote=room?.remoteDropsAt>now-3500?room.remoteItemDrops?.find(d=>!d.autoReturn&&dropZone(d)===currentRoomArea()&&Math.hypot(d.x-player.x,d.z-player.z)<2.2&&Math.abs(d.y-player.y)<1.9&&d.age>.45):null;
 if(!remote||now-(room.lastDropClaim||0)<400)return false;if(storageCapacity(remote.item.id)<1){toast('Inventory full · item stays on the ground.');return true;}
 if(pendingItemDropClaims.has(remote.id)||pendingItemDropClaims.size>=64)return true;
 room.lastDropClaim=now;pendingItemDropClaims.set(remote.id,{epoch:room.epoch,session:room});roomEvent('itemDropClaim',remote.id,room.epoch);return true;
}
function dropZone(d){return webArea(itemDropActor(d));}
function itemDropsSnapshot(){const peer=room?.latestPose||player;return captureItemDrops().filter(d=>Math.hypot(d.x-peer.x,d.z-peer.z)<75&&Math.abs(d.y-peer.y)<45).sort((a,b)=>Math.hypot(a.x-peer.x,a.z-peer.z)-Math.hypot(b.x-peer.x,b.z-peer.z)).slice(0,24);}
function receiveItemDrops(session,rows){session.remoteItemDrops=(Array.isArray(rows)?rows:[]).slice(0,24).map(cleanItemDrop).filter(d=>d&&!itemDropReceipts.has(d.id));session.remoteDropsAt=performance.now();}
function receiveItemDropEvent(session,type,args){
 if(!['itemDropClaim','itemDropGrant'].includes(type))return false;
 if(type==='itemDropClaim'){
  const [id,epoch]=args,d=playerItemDrops.get(id),p=session.latestPose;if(!d||d.autoReturn||!p?.alive||p.epoch!==epoch||p.area!==dropZone(d)||Math.hypot(p.x-d.x,p.z-d.z)>2.7||Math.abs(p.y-d.y)>2||d.age<.45)return true;
  playerItemDrops.delete(id);roomEvent('itemDropGrant',d.id,d.item,epoch);return true;
 }
 const [receipt,item,epoch]=args,pending=pendingItemDropClaims.get(receipt);if(typeof receipt!=='string'||receipt.length>120||itemDropReceipts.has(receipt)||!pending||pending.session!==session||pending.epoch!==epoch)return true;
 const d=cleanItemDrop({id:receipt,item,slot:-1,x:player.x,y:player.y+.25,z:player.z,vx:0,vy:0,vz:0,age:1,area:player.area===arena?'__arena':worldSaveArea(player.area),cave:worldSaveArea(player.caveLayer),landed:false,autoReturn:false});if(!d)return true;
 pendingItemDropClaims.delete(receipt);itemDropReceipts.add(receipt);if(itemDropReceipts.size>4096)itemDropReceipts.delete(itemDropReceipts.values().next().value);if(!returnDroppedItem(d))playerItemDrops.set(d.id,d);if(session.remoteItemDrops)session.remoteItemDrops=session.remoteItemDrops.filter(v=>v.id!==receipt);return true;
}
function drawDroppedItem(d){
 const kind=itemKind(d.item.id),data=ITEMS[d.item.id],angle=d.landed?(parseInt(d.id.slice(0,6),16)||0)*.001:d.age*2.3,roll=d.landed?Math.PI/2:Math.sin(d.age*5)*.5,scale=.65,co=Math.cos(angle),si=Math.sin(angle),cr=Math.cos(roll),sr=Math.sin(roll);
 const part=(mesh,x,y,z,w,h,depth,color,material=2)=>{const xx=x*cr-y*sr,yy=x*sr+y*cr;draw(mesh,d.x+(xx*co+z*si)*scale,d.y+yy*scale,d.z+(-xx*si+z*co)*scale,w*scale,h*scale,depth*scale,color,angle,0,material,roll);};
 const wood=[.48,.30,.16],metal=[.63,.73,.76],cream=[.96,.84,.60];
 if(kind==='sword'){part(cube,0,-.23,0,.035,.13,.035,wood);part(cube,0,-.10,0,.14,.026,.055,wood);part(cube,0,.12,0,.05,.20,.026,data.bladeColor||metal,data.bladeMaterial||7);}
 else if(kind==='stick')part(cube,0,0,0,.035,.25,.035,wood);
 else if(kind==='mace'){part(cube,0,-.10,0,.035,.20,.035,wood);part(cube,0,.17,0,.15,.10,.12,metal,7);}
 else if(kind==='shield'){part(sphere,0,0,0,.20,.25,.055,[.36,.57,.43]);part(sphere,0,0,.05,.08,.10,.02,cream,7);}
 else if(kind==='bow'){for(const side of [-1,1])for(let i=0;i<4;i++)part(cube,.12*Math.sin(i/3*Math.PI*.8),side*i*.065,0,.035,.048,.035,wood);part(cube,-.01,0,0,.012,.23,.012,cream);}
 else if(kind==='arrow'){part(cube,0,0,0,.015,.25,.015,wood);part(cube,0,.23,0,.055,.05,.025,metal,7);}
 else if(kind==='cobweb')part(cobwebMesh,0,0,0,.3,.3,.3,[.88,.93,.86],8);
 else if(kind==='spawnEgg'){part(sphere,0,0,0,.17,.23,.17,cream);for(const side of [-1,1])part(sphere,side*.065,.04,.15,.018,.026,.014,[.19,.23,.18]);}
 else if(kind==='enderPearl'||kind==='windCharge')part(sphere,0,0,0,.17,.17,.17,kind==='enderPearl'?[.23,.75,.67]:[.64,.91,.98],7);
 else if(kind==='potion'){part(sphere,0,-.03,0,.15,.16,.15,[.83,.39,.53],7);part(cube,0,.14,0,.06,.08,.06,cream);}
 else if(kind==='meat'){part(sphere,0,0,0,.19,.13,.12,[.69,.35,.22]);part(cube,.14,.08,0,.11,.03,.03,cream);}
 else if(data.armor!==undefined){part(cube,0,0,0,.18,.20,.07,metal,7);part(cube,0,.11,.075,.10,.04,.03,[.37,.52,.56],7);}
 else part(cube,0,0,0,.13,.16,.10,data.bladeColor||cream,7);
}
function drawPlayerItemDrops(eye){
 const local=[...playerItemDrops.values()],remote=room?.remoteDropsAt>performance.now()-3500?room.remoteItemDrops||[]:[];
 for(const d of [...local,...remote])if(dropZone(d)===currentRoomArea()&&Math.hypot(d.x-eye[0],d.y-eye[1],d.z-eye[2])<45)drawDroppedItem(d);
}
function syncDropControls(){const b=document.querySelector('#dropKeyButton');if(b)b.textContent=dropKeyBinding?'Press a new drop key':'Drop item: '+itemDropSettings.key.toUpperCase();const box=document.querySelector('#autoReturnDrops');if(box)box.checked=itemDropSettings.autoReturn;}
function saveItemDropSettings(){try{localStorage.setItem(ITEM_DROP_SETTINGS_KEY,JSON.stringify(itemDropSettings));}catch{}syncDropControls();}
function setupItemDrops(){
 const style=document.createElement('style');style.textContent='.inv-slot.drop-returned{outline:3px solid #58b983!important;outline-offset:-3px;animation:item-return .6s ease-out}@keyframes item-return{from{box-shadow:inset 0 0 18px #8fe8b8}to{box-shadow:inset 0 0 0 #8fe8b800}}#itemDropControls{max-width:360px;margin:12px auto;text-align:left;font-size:14px}#itemDropControls button{padding:9px 12px;font-size:14px}#itemDropControls label{display:flex;gap:9px;align-items:center;margin-top:12px}@media(prefers-reduced-motion:reduce){.inv-slot.drop-returned{animation:none}}';document.head.append(style);
 const panel=document.createElement('details');panel.id='itemDropControls';panel.innerHTML='<summary>Item controls</summary><button id="dropKeyButton" type="button" title="Drop one held item. In inventory, drop from the hovered slot.">Drop item: Q</button><label><input id="autoReturnDrops" type="checkbox">Auto-return after landing</label><p>G picks up dropped items. Ctrl + left-click performs a backstab.</p>';document.querySelector('#intro .title-panel').append(panel);
 document.querySelector('#dropKeyButton').onclick=()=>{dropKeyBinding=true;syncDropControls();};document.querySelector('#autoReturnDrops').onchange=e=>{itemDropSettings.autoReturn=e.target.checked;saveItemDropSettings();};
 window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();if(dropKeyBinding){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(key==='escape'){dropKeyBinding=false;syncDropControls();return;}if(!validDropKey(key)){toast('That key is already used. Choose another key.');return;}itemDropSettings.key=key;dropKeyBinding=false;saveItemDropSettings();return;}
  if(key!==itemDropSettings.key||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  if(!started||won||sleep||activeShop||journalOpen||atlasOpen||potatoProfileOpen||worldMenuOpen||languageOpen||potatoAudio.open)return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  const slot=inventoryOpen&&hoveredInventorySlot>=0?hoveredInventorySlot:selectedSlot;dropHeldItem(slot);
 },true);syncDropControls();
}
