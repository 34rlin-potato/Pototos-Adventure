const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const source=html.slice(html.indexOf('const arenaMeatDrops=[]'),html.indexOf('let nextArenaCreature='));
let clock=1000,events=[];
const c={Math:Object.assign(Object.create(Math),{random:()=>0}),performance:{now:()=>clock},arena:{cx:300},arenaObstacles:[],arenaState:{round:1},worldTime:0,started:true,paused:false,won:false,STORAGE_SIZE:36,player:{x:300,y:0,z:0,hp:5},room:{seat:'host',bot:false,epoch:1,latestPose:{x:300,y:0,z:0,alive:true,epoch:1}},arenaMode:()=>true,guestWorld:()=>c.room.seat==='guest',arenaFloorHeight:()=>0,arenaBoxOverlap:()=>false,inventory:Array.from({length:36},()=>({id:'sword',count:1})),stack:(id,count)=>({id,count}),refreshInventory:()=>{},toast:()=>{},botGive:()=>{},roomEvent:(...args)=>events.push(args)};
c.inventory[0]={id:'meat',count:10};c.storeStack=item=>{const free=64-c.inventory[0].count,n=Math.min(item.count,free);c.inventory[0].count+=n;item.count-=n;};
vm.createContext(c);vm.runInContext(source+';globalThis.api={arenaMeatDrops,pendingArenaMeat,dropArenaMeat,collectArenaMeat,arenaMeatSnapshot,receiveArenaMeat,receiveArenaMeatEvent};',c);const a=c.api;
for(const [kind,count] of [['rabbit',1],['fox',1],['deer',2],['boar',2],['monster',1]]){a.arenaMeatDrops.length=0;a.dropArenaMeat({id:kind,kind,x:300,y:0,z:0});assert.equal(a.arenaMeatDrops[0].count,count);}
a.arenaMeatDrops.length=0;c.Math.random=()=>.9;a.dropArenaMeat({id:'no-loot',kind:'monster',x:300,y:0,z:0});assert.equal(a.arenaMeatDrops.length,0);
a.dropArenaMeat({id:'deer',kind:'deer',x:300,y:0,z:0});a.collectArenaMeat();assert.equal(c.inventory[0].count,10);clock=2000;c.player.x=305;a.collectArenaMeat();assert.equal(c.inventory[0].count,10);c.player.x=300;
c.inventory[0].count=64;a.collectArenaMeat();assert.equal(a.arenaMeatDrops.length,1);c.inventory[0].count=63;a.collectArenaMeat();assert.equal(c.inventory[0].count,64);assert.equal(a.arenaMeatDrops[0].count,1);c.inventory[0].count=62;a.collectArenaMeat();assert.equal(c.inventory[0].count,63);assert.equal(a.arenaMeatDrops.length,0);
// Host removes a shared pickup once even when another request arrives for it.
a.dropArenaMeat({id:'boar',kind:'boar',x:300,y:0,z:0});clock=3000;const id=a.arenaMeatDrops[0].id;
a.receiveArenaMeatEvent(c.room,'arenaMeatPickup',[id,2,1,1]);assert.equal(events.at(-1)[2],2);assert.equal(a.arenaMeatDrops.length,0);
a.receiveArenaMeatEvent(c.room,'arenaMeatPickup',[id,2,1,1]);assert.equal(events.at(-1)[2],0);
// Guest grant is accepted once; inventory overflow is returned to the shared world.
c.room.seat='guest';a.pendingArenaMeat.add(id);c.inventory[0].count=64;
a.receiveArenaMeatEvent(c.room,'arenaMeatGrant',[id,2,1]);assert.equal(events.at(-1)[0],'arenaMeatReturn');const n=events.length;a.receiveArenaMeatEvent(c.room,'arenaMeatGrant',[id,2,1]);assert.equal(events.length,n);
c.room.seat='host';a.receiveArenaMeatEvent(c.room,'arenaMeatReturn',[id,2,1]);assert.equal(a.arenaMeatDrops.length,1);a.receiveArenaMeatEvent(c.room,'arenaMeatReturn',[id,2,1]);assert.equal(a.arenaMeatDrops.length,1);
const rows=a.arenaMeatSnapshot();a.receiveArenaMeat(rows);assert.equal(a.arenaMeatDrops[0].count,2);assert.equal(a.arenaMeatDrops[0].area,c.arena);
console.log('PASS: wildlife meat amounts, occasional monster loot, visible pickup delay, proximity, full / partial inventory, one shared pickup, duplicate protection, overflow returns and snapshots.');
