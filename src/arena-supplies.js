// One fresh, bounded loadout per arena life. Adventure inventories never enter this path.
function defineSupplyItems(){
 for(const id of ['helmet','chest','legs','boots','steelHelmet','steelChest','steelLegs','steelBoots'])ITEMS[id].maxDurability=id.startsWith('steel')?180:100;
 const specs=[['potato','Potato','#cba46c',1.5,0],['egg','Egg','#f2e4c8',1,0],['staminaDrink','Stamina Drink','#8bcda0',0,35],['wood','Wood','#946339',0,0],['stone','Stone','#8c9697',0,0],['iron','Iron','#c9d9e4',0,0]];
 for(const [id,name,color,heal,energy] of specs)ITEMS[id]={name,max:64,heal,energy,supplyColor:color,art:'<path d="M4 3h8l2 4v6l-6 2-6-2V7Z" fill="'+color+'" stroke="#3d554b" stroke-width=".7"/>'+(id==='egg'?'<ellipse cx="8" cy="8" rx="4" ry="5.5" fill="'+color+'"/>':id==='staminaDrink'?'<path d="M6 1h4v3H6Z" fill="#a38053"/><path d="m8 5-2 4h2l-1 3 4-5H9l1-2Z" fill="#f7f2bc"/>':'<path d="m5 5 5-1M4 9l6-2" stroke="#ffffff66"/>')};
}
function arenaSupplyTier(){return room?.bot&&!arenaOptions.ranked&&arenaOptions.kit!=='custom'&&['hard','insane'].includes(room.level)?room.level:'standard';}
function completeArenaSupplyKit(kit){
 const tier=arenaSupplyTier(),metal=tier!=='standard';
 if(metal)kit[0]=stack('steelSword');
 for(const [i,id] of ['helmet','chest','legs','boots'].entries())kit[36+i]=stack(metal?'steel'+id[0].toUpperCase()+id.slice(1):id);
 // Keep the requested nine hotbar slots; additional provisions live in the backpack.
 for(const [slot,id,count] of [[10,'potato',4],[11,'egg',2],[12,'staminaDrink',tier==='insane'?3:2],[13,'wood',4],[14,'stone',4],[15,'iron',metal?4:2],[16,'stick',4]])kit[slot]=stack(id,count);
 return kit;
}
function arenaRespawnPoint(actor,id,list){
 const x=id==='host'?arena.cx-2:id==='guest'?arena.cx+2:actor.homeX,z=id==='host'?-26*arena.scale:id==='guest'?26*arena.scale:actor.homeZ;
 let best=null;
 for(const [dx,dz] of [[0,0],[-1.2,0],[1.2,0],[0,-1.2],[0,1.2]]){
  const p={x:x+dx,z:z+dz},y=arenaFloorHeight(p.x,p.z,20),candidate={...actor,...p,y};
  if(collides(p.x,p.z,candidate))continue;
  const distance=Math.min(100,...list.filter(e=>e.actor!==actor&&e.actor.hp>0).map(e=>Math.hypot(e.actor.x-p.x,e.actor.z-p.z)));
  if(!best||distance>best.distance)best={...p,y,distance};
 }
 return best||{x,z,y:arenaFloorHeight(x,z,20)};
}
function refillArenaActor(actor,token,announce=true){
 if(!arenaMode()||!actor||actor.lastArenaSupply===token)return false;
 const kit=arenaKit();actor.lastArenaSupply=token;actor.kit=kit;
 Object.assign(actor,{hp:actor.maxHP,stamina:100,staminaRate:14,staminaExhausted:false,bowDraw:null,action:null,shield:false,shieldPose:0,shieldDisabled:0,parryStart:-Infinity,parrySpent:true,attackCD:.25,bowCD:0,healCD:0,pearlCD:0,webCD:0,knockX:0,knockZ:0,knockTime:0,pvpStun:0,swing:0,dash:0,dashCD:0,dashX:0,dashZ:0,defeatPose:0,fallImpactSpeed:0,weapon:itemKind(kit[0]?.id),offhand:'shield'});
 if(actor!==player){if(actor===room?.ai){room.remoteArrows=[];syncPracticeBot();}return true;}
 if(typeof resetInventoryInteraction==='function')resetInventoryInteraction();
 inventory.splice(0,inventory.length,...kit);inventoryHistory.length=0;selectedSlot=0;carried=null;carryOrigin=-1;
 arrows.length=0;pearls.length=0;windCharges.length=0;arenaArrowReserve=0;
 if(typeof pendingMaceStrikes!=='undefined'){pendingMaceStrikes.clear();deferredMaceFall=null;}
 if(typeof resetItemDrops==='function')resetItemDrops();
 refreshInventory();updateHUD();if(announce)showArenaResupply();return true;
}
function showArenaResupply(){
 const label=room.bot?BOT_LEVELS[room.level].name:'Arena PvP';
 const translate=s=>typeof gameText==='function'?gameText(s):s;
 toast(translate('Fresh supplies')+' · '+translate(label)+' · '+translate('Full equipment, armor, food and materials'));
 if(typeof audioPickup==='function')audioPickup();
 burst(player.x,player.y+.7,player.z,[.64,.95,.74]);
 // An incoming crate / inventory-icon flourish. Decorative only; no duplicate ground loot.
 const host=document.querySelector('#arenaSupplyNotice');if(!host)return;
 host.replaceChildren();host.classList.remove('hidden');const text=document.createElement('strong');text.textContent=translate('Fresh supplies');host.append(text);
 for(const id of ['sword','shield','helmet','potato','staminaDrink','wood','iron']){const span=document.createElement('span');span.innerHTML=itemIcon(id);host.append(span);}
 const received=host.dataset.received=String(performance.now());setTimeout(()=>{if(host.dataset.received===received)host.classList.add('hidden');},2400);
}
function setupArenaSupplies(){
 const style=document.createElement('style');style.textContent='#arenaMaterialCraft button{font-size:14px;min-height:44px}#arenaMaterialCraft[hidden]{display:none!important}#arenaSupplyNotice{position:fixed;z-index:8;left:50%;top:24%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;width:max-content;max-width:90vw;padding:14px 18px;border:1px solid var(--ui-edge);border-radius:16px;background:var(--ui-panel);color:var(--ui-text);pointer-events:none;animation:arena-supply-arrive .45s ease-out}#arenaSupplyNotice strong{font-size:16px;flex-basis:100%;text-align:center}#arenaSupplyNotice svg{width:30px;height:30px}@keyframes arena-supply-arrive{from{opacity:0;translate:0 -45px}to{opacity:1;translate:0 0}}@media(prefers-reduced-motion:reduce){#arenaSupplyNotice{animation:none}}';document.head.append(style);
 const notice=document.createElement('div');notice.id='arenaSupplyNotice';notice.className='hidden';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');document.body.append(notice);
 const craft=document.createElement('div');craft.id='arenaMaterialCraft';craft.hidden=true;craft.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:10px';
 for(const [id,label] of [['stick','Wood → 2 sticks'],['stoneSword','4 stone + 2 sticks → Stone Sword'],['steelSword','4 iron + 2 sticks → Iron Sword']]){const button=document.createElement('button');button.textContent=label;button.onclick=()=>craftArenaMaterial(id);craft.append(button);}
 document.querySelector('#inventory .inventory-panel').append(craft);
}
function useSupplyFood(slot=selectedSlot){
 const item=inventory[slot],data=ITEMS[item?.id];if(!started||paused||won||player.hp<=0||player.respawnAt||player.attackCD>0||!data||(!data.heal&&!data.energy))return false;
 if(!(data.heal&&player.hp<player.maxHP)&&!(data.energy&&(player.stamina??100)<100))return false;
 if(!removeItem(item.id,slot))return false;inventoryHistory.length=0;
 player.hp=Math.min(player.maxHP,player.hp+(data.heal||0));player.stamina=Math.min(100,(player.stamina??100)+(data.energy||0));if(player.stamina>=20)player.staminaExhausted=false;
 player.attackCD=.6;burst(player.x,player.y+.8,player.z,[.64,.95,.74]);updateHUD();if(typeof audioPickup==='function')audioPickup();return true;
}
function armorDamageForKit(amount,kit){
 const protection=kit.slice(36,40).reduce((n,item)=>n+(ITEMS[item?.id]?.protection||0),0);
 return Math.max(.5,amount-Math.floor(protection/2)*.5);
}
const ARENA_MATERIAL_RECIPES={stick:{wood:1},stoneSword:{stone:4,stick:2},steelSword:{iron:4,stick:2}};
function craftArenaMaterial(id){
 if(!arenaMode()||!started||won||player.hp<=0||player.respawnAt||carried||!ARENA_MATERIAL_RECIPES[id])return false;
 const copy=inventory.map(item=>item?{...item}:null);
 for(const [input,n] of Object.entries(ARENA_MATERIAL_RECIPES[id])){let left=n;for(let i=0;i<36&&left;i++)if(copy[i]?.id===input){const used=Math.min(left,copy[i].count);copy[i].count-=used;left-=used;if(!copy[i].count)copy[i]=null;}if(left)return false;}
 const output=stack(id,id==='stick'?2:1);for(let i=0;i<36&&output.count;i++)if(!copy[i]||copy[i].id===id&&!ITEMS[id].maxDurability){const count=Math.min(output.count,(ITEMS[id].max||1)-(copy[i]?.count||0));if(copy[i])copy[i].count+=count;else copy[i]={...output,count};output.count-=count;}
 if(output.count)return false;
 inventoryTransaction(()=>{inventory.splice(0,inventory.length,...copy);return ITEMS[id].name;});return true;
}
