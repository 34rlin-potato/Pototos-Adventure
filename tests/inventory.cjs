const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
let clock=1000,point=null;
class Node{
 constructor(){this.dataset={};this.children=[];this.listeners={};this.style={};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,on)=>{if(on??!this.classes.has(k))this.classes.add(k);else this.classes.delete(k)},contains:k=>this.classes.has(k)};}
 append(n){n.parent=this;this.children.push(n)} setAttribute(k,v){this[k]=v} addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
 closest(){return this.dataset.slot!==undefined?this:this.parent?.closest()||null} focus(){document.activeElement=this} getBoundingClientRect(){return {right:200,top:100}} setPointerCapture(){}
 emit(k,event={}){for(const fn of this.listeners[k]||[])fn({target:this,preventDefault(){},button:0,pointerId:1,clientX:200,clientY:100,...event})}
}
const nodes=new Map(),document={activeElement:null,querySelector:k=>{if(!nodes.has(k))nodes.set(k,new Node());return nodes.get(k)},querySelectorAll:()=>[],createElement:()=>new Node(),elementFromPoint:()=>point,listeners:{},addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)},emit(k,e={}){for(const f of this.listeners[k]||[])f({preventDefault(){},...e})}};
const c={atlasOpen:false,replayPlayer:null,potatoProfileOpen:false,Math,Map,Set,JSON,Number,performance:{now:()=>clock},document,innerWidth:900,innerHeight:700,player:{},started:true,paused:false,won:false,sleep:null,journalOpen:false,activeShop:null,
 canvas:{},keys:{},refreshWallet:()=>{},liveRoom:()=>false,clearInput:()=>{},resumeGame:()=>{c.resumed=true;},toast:()=>{},window:{listeners:{},addEventListener(k,fn){this.listeners[k]=fn;}}};
vm.createContext(c);
vm.runInContext(html.slice(html.indexOf('const ITEMS={'),html.indexOf('const MERCHANTS='))+`;globalThis.api={inventory,inventoryButtons,inventoryDialog,maxStack,slotAccepts,placeStack,quickMove,quickMoveMatching,clickSlot,collectMatching,distributeCarried,swapInventorySlots,swapOffhand,inventoryTransaction,undoInventory,sortBackpack,stowCarried,showInventory,closeInventory,resetInventory,handleInventoryKey,inventorySnapshot,resetInventoryInteraction,setHover:i=>{hoveredInventorySlot=i;},state:()=>({carried,carryOrigin,selectedSlot,inventoryOpen,history:inventoryHistory.length}),setOpen:value=>{inventoryOpen=value;}};`,c);
const a=c.api,items=a.inventory,plain=x=>JSON.parse(JSON.stringify(x)),stack=(id,count=1)=>({id,count});
function reset(){a.resetInventory();items.fill(null);a.setOpen(true);c.started=true;c.paused=false;c.won=false;c.sleep=c.journalOpen=c.activeShop=null;clock+=1000;point=null;}
function totals(){const n={};for(const item of [...items,a.state().carried])if(item)n[item.id]=(n[item.id]||0)+item.count;return n;}
function invariant(expected){assert.deepEqual(totals(),expected,'item quantities are conserved');for(let i=0;i<items.length;i++)if(items[i]){assert(a.slotAccepts(i,items[i].id));assert(items[i].count>0&&items[i].count<=a.maxStack(items[i].id,i),'valid capacity '+i);}}
function action(fn){a.inventoryTransaction(fn)}
function key(k,opts={}){a.handleInventoryKey({key:k,preventDefault(){},...opts})}
reset();items[0]=stack('meat',10);items[9]=stack('meat',60);action(()=>a.quickMove(0));assert.equal(items[9].count,64);assert.equal(items[10].count,6);assert.equal(items[0],null);
reset();items[18]=stack('arrow',20);items[8]=stack('arrow',60);action(()=>a.quickMove(18));assert.equal(items[8].count,64);assert.equal(items[0].count,16);
reset();items[9]=stack('steelHelmet');action(()=>a.quickMove(9));assert.equal(items[36].id,'steelHelmet');assert.equal(items[9],null);
assert.equal(a.maxStack('enderPearl',40),16);assert(!a.slotAccepts(-1,'meat'));assert(!a.slotAccepts(36,'meat'));
reset();items[9]=stack('meat',5);action(()=>a.clickSlot(9,true));assert.equal(a.state().carried.count,3);assert.equal(items[9].count,2);action(()=>a.clickSlot(10,true));assert.equal(items[10].count,1);assert.equal(a.state().carried.count,2);
reset();items[9]=stack('meat',10);items[10]=stack('meat',30);items[20]=stack('meat',40);action(()=>a.collectMatching(9));assert.equal(a.state().carried.count,64);invariant({meat:80});
reset();items[9]=stack('meat',11);action(()=>a.clickSlot(9));action(()=>a.distributeCarried([10,11,12]));for(const i of [10,11,12])assert.equal(items[i].count,3);assert.equal(a.state().carried.count,2);
action(()=>a.distributeCarried([13,14],true));assert.equal(items[13].count,1);assert.equal(items[14].count,1);assert.equal(a.state().carried,null);
reset();items[9]=stack('bow');items[6]=stack('mace');a.setHover(9);key('7');assert.equal(items[6].id,'bow');assert.equal(items[9].id,'mace');key('r');assert.equal(a.state().selectedSlot,6);assert.equal(items[6].id,'bow');
items[40]=stack('shield');key('f');assert.equal(items[40].id,'mace');assert.equal(items[9].id,'shield');
reset();items[9]=stack('enderPearl',16);items[40]=stack('shield');a.setHover(9);key('f');assert.equal(items[40].count,16);assert.equal(items[9].id,'shield');
reset();items[36]=stack('helmet');items[40]=stack('meat',64);assert(!a.swapInventorySlots(36,40));assert.equal(items[36].id,'helmet');
reset();items[9]=stack('meat',20);items[10]=stack('meat',50);items[11]=stack('arrow',15);items[0]=stack('sword');items[40]=stack('shield');const prior=totals();action(a.sortBackpack);invariant(prior);assert.equal(items[0].id,'sword');assert.equal(items[40].id,'shield');assert(items.slice(9,36).filter(Boolean).length===3);a.undoInventory();assert.equal(items[9].count,20);assert.equal(items[10].count,50);
action(()=>a.quickMove(11));items[20]=stack('potion',3);const changed=totals();a.undoInventory();invariant(changed);assert.equal(a.state().history,0,'external item changes invalidate undo');
reset();items[9]=stack('meat',8);items[10]=stack('meat',4);items[11]=stack('arrow',5);action(()=>a.quickMoveMatching(9));assert.equal(items[0].count,12);assert.equal(items[9],null);assert.equal(items[10],null);assert.equal(items[11].id,'arrow');
// Real pointer handlers: pick up, split by dragging, right-drag, and double-click gather.
function pointer(kind,index,opts={}){point=index<0?null:a.inventoryButtons.get(index);a.inventoryDialog.emit(kind,{target:point||a.inventoryDialog,...opts});}
function up(opts={}){document.emit('pointerup',opts);clock+=100;}
reset();items[9]=stack('arrow',12);pointer('pointerdown',9);pointer('pointermove',10);pointer('pointermove',11);up();assert.equal(items[10].count,6);assert.equal(items[11].count,6);assert.equal(a.state().carried,null);
reset();items[9]=stack('arrow',9);pointer('pointerdown',9,{button:2});up();assert.equal(a.state().carried.count,5);clock+=400;pointer('pointerdown',10,{button:2});pointer('pointermove',11,{button:2});up();assert.equal(items[10].count,1);assert.equal(items[11].count,1);assert.equal(a.state().carried.count,3);
reset();items[9]=stack('meat',5);items[10]=stack('meat',7);pointer('pointerdown',9);up();pointer('pointerdown',9);up();assert.equal(a.state().carried.count,12);assert.equal(items[10],null);
reset();items[9]=stack('meat',5);items[10]=stack('meat',7);pointer('pointerdown',9,{shiftKey:true});up();pointer('pointerdown',9,{shiftKey:true});up();assert.equal(items[0].count,12);assert.equal(items[10],null);
reset();items[9]=stack('meat',5);pointer('pointerdown',9);document.emit('pointercancel');assert.equal(a.state().carried.count,5);assert(a.stowCarried());assert.equal(items[9].count,5);
reset();items[9]=stack('meat',5);action(()=>a.clickSlot(9));for(let i=0;i<36;i++)items[i]=stack('sword');assert(!a.stowCarried());assert.equal(a.state().carried.count,5,'full inventory never deletes the cursor stack');
// Thousands of mixed legal operations cannot duplicate, lose, overfill, or mis-equip items.
reset();items[0]=stack('sword');items[1]=stack('meat',64);items[2]=stack('meat',27);items[3]=stack('arrow',63);items[9]=stack('potion',16);items[10]=stack('enderPearl',16);items[11]=stack('helmet');items[12]=stack('shield');items[13]=stack('windCharge',35);const expected=totals();
let seed=17;const random=n=>{seed=(seed*1664525+1013904223)>>>0;return seed%n};
for(let i=0;i<2500;i++){
 const x=random(41),y=random(41);switch(random(8)){
  case 0:action(()=>a.clickSlot(x,Boolean(random(2))));break;case 1:action(()=>a.quickMove(x));break;
  case 2:action(()=>a.swapInventorySlots(x,y));break;case 3:action(()=>a.collectMatching(x));break;
  case 4:action(()=>a.distributeCarried([x,y,random(41)],Boolean(random(2))));break;case 5:action(a.sortBackpack);break;
  case 6:a.undoInventory();break;case 7:action(()=>a.stowCarried());break;
 }invariant(expected);
}
// Live bindings keep F separate from eating, and all number/alias selection keys intact.
const keys=html.slice(html.indexOf("window.addEventListener('keydown',e=>{"),html.indexOf("canvas.addEventListener('wheel'"));vm.runInContext(keys,c);
reset();a.setOpen(false);c.conversationLook=true;items[0]=stack('sword');items[40]=stack('shield');
c.window.listeners.keydown({key:'f',code:'KeyF',preventDefault(){}});assert.equal(items[0].id,'shield');assert.equal(items[40].id,'sword');
const server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8'),relay={};vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);
for(const offhand of ['windCharge','enderPearl','cobweb','spawnEgg','sword','mace'])assert.equal(relay.clean({x:0,y:0,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:0,offhand}).offhand,offhand);
console.log('PASS: inventory pointer gestures and keyboard swaps, offhand stacks, top-left quick transfers, armor limits, collect/distribute/sort, safe undo, full inventory handling, and 2500 operations conserving every item.');

module.exports={context:c,api:a,html};
