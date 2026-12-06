const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
let ammo=30,draws=0,hits=0;
const c={Math,performance,room:null,arena:{},arenaState:{stage:'fight'},player:{x:0,y:0,z:0,area:null,caveLayer:null,vx:0,vy:0,vz:0},
 started:true,paused:false,won:false,inventory:[{id:'bow'}],ITEMS:{bow:{speed:41,damage:1}},yaw:0,
 ARROW_GRAVITY:8,arrows:[],nextProjectileId:0,enemies:[],wildlife:[],boss:null,trees:[],arenaCreatures:[],
 norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},bowPower:()=>1,aimTarget:()=>[0,1,-30],
 itemCount:()=>ammo,removeItem:()=>ammo>0&&!!ammo--,recordPotatoShot:()=>{},recordPotatoHit:()=>{},
 cobwebSpeed:()=>1,webArea:()=> 'world',exteriorHeight:()=>0,rockHeight:()=>0,terrainHeight:()=>0,pocketFloor:()=>0,
 villageSolid:()=>false,combatPartner:()=>null,enemyBase:()=>0,wildlifeHeight:()=>.7,dropWildlifeMeat:()=>{hits++},
 hitEnemy:(enemy,dx,dz,kb,damage)=>{enemy.hp-=damage;hits++},guestWorld:()=>c.room?.seat==='guest',
 roomEvent:()=>{},hurtArenaCreature:(creature,kind,damage)=>{creature.hp-=damage;hits++;return true},
 cube:{},draw:(model,...args)=>{assert(args.filter(v=>typeof v==='number').every(Number.isFinite));draws++}}
vm.createContext(c);
vm.runInContext(slice('function projectileMomentum(','function holdingCobweb(')+
 slice('function releaseBow(','function updateBowHUD(')+slice('function arrowHitsArenaCreature(','function arenaCreatureStrike(')+
 slice('function squadActive(){','function squadParticipants(')+slice('function arrowHitsSquad(','function updateSquads(')+
 slice('function arrowHitsPartner(','function returnPlayerArrow(')+slice('function arenaMode(){','function resetArenaPlayer('),c);
// Real release, substeps, mode-specific hit checks and arrow drawing: no room in single-player.
for(let shot=0;shot<10;shot++){
 c.player.bowDraw={slot:0,id:'bow',button:0};assert(c.releaseBow(0));assert.equal(ammo,29-shot);
 for(let frame=0;frame<150;frame++){c.updateArrows(1/120);for(const arrow of c.arrows)c.drawArrowModel(arrow);}
 assert.equal(c.arrows.length,0,'arrow lands and expires without stopping updates');
}
assert(draws>100,'arrows were rendered while flying');assert.equal(c.paused,false);
// Pocket interiors and co-op adventure must also bypass arena-only targets.
for(const area of [{id:'pocket'},null]){
 c.player.area=area;c.room=area?null:{mode:'adventure',seat:'host'};
 const arrow={x:0,y:1,z:0,vx:0,vy:0,vz:-20,life:3,area,damage:1};assert(c.arrowStep(arrow,1/120));
}
// Open-world arrows still damage real enemies after the arena check is bypassed.
c.player.area=null;c.room=null;c.enemies=[{x:0,y:0,z:-1,hp:3}];
assert.equal(c.arrowStep({x:0,y:1,z:-.8,vx:0,vy:0,vz:-20,life:3,area:null,damage:2},.01),false);
assert.equal(c.enemies[0].hp,1);assert.equal(hits,1);
// Arena summons still respect ownership for local, guest and explicitly attributed bot arrows.
c.player.area=c.arena;c.room={mode:'arena',seat:'host'};
const ally={x:0,y:0,z:0,hp:5,kind:'monster',owner:'host'},foe={...ally,owner:'guest'};c.arenaCreatures=[ally,foe];
const arrow={x:0,y:1,z:0,vx:0,vy:0,vz:20,damage:2,area:c.arena};
assert(c.arrowHitsArenaCreature(arrow));assert.equal(ally.hp,5);assert.equal(foe.hp,3);
assert(c.arrowHitsArenaCreature(arrow,'guest'));assert.equal(ally.hp,3);
c.room.seat='guest';assert(c.arrowHitsArenaCreature(arrow));assert.equal(foe.hp,3,'guest hit waits for host validation');
c.room=null;assert.equal(c.arrowHitsArenaCreature(arrow),false);
console.log('PASS: ten real single-player bow releases through flight, drawing and landing without a room; pocket/co-op mode isolation, world enemy damage and arena summon ownership.');
