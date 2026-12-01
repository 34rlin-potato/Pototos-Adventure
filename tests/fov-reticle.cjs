const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
function element(){const classes=new Set();return {classList:{toggle(name,on){on?classes.add(name):classes.delete(name);},contains:name=>classes.has(name)},style:{}};}
const reticle=element(),charge=element(),fill=element();
const c={Math,Float32Array,started:true,paused:false,won:false,inventoryOpen:false,journalOpen:false,activeShop:null,sleep:null,player:{},inventory:[],selectedSlot:0,worldTime:0,BOW_DRAW_TIME:1.05,yaw:0,validWeb:true,
 itemKind:id=>id==='steelBow'?'bow':id,cobwebAim:()=>c.validWeb?[1,2,3]:null,smoothTurn:()=>0,
 document:{querySelector:selector=>({'#bowAim':reticle,'#bowCharge':charge,'#bowCharge span':fill})[selector]}};
vm.createContext(c);
vm.runInContext(html.slice(html.indexOf('const CAMERA_FOV_DEGREES='),html.indexOf('let visualEye='))+
 html.slice(html.indexOf('function holdingCobweb('),html.indexOf('function cameraCollisionBoxes('))+
 html.slice(html.indexOf('function bowPower('),html.indexOf('function beginBowDraw('))+
 html.slice(html.indexOf('function updateBowHUD('),html.indexOf('const PARRY_WINDOW_MS='))+';globalThis.api={perspective,updateBowHUD};',c);
for(const aspect of [4/3,16/9,21/9,32/9]){
 const projection=c.api.perspective(aspect);
 assert(Math.abs(2*Math.atan(1/projection[5])*180/Math.PI-110)<.00001,'vertical FOV is 110 degrees');
 const near=projection[14]/(projection[10]-1);
 assert(Math.hypot(near/projection[0],near/projection[5])<.24,'wide near-plane corners fit camera collision padding');
}
assert.match(html,/cpuVP=mul\(perspective\(w\/h\),view\(e,target\)\)/,'all camera modes use the same FOV');
for(const cameraMode of ['first','third'])for(const id of [null,'sword','steelSword','mace','bow','steelBow','cobweb','enderPearl','windCharge','spawnEgg','meat','potion','shield','arrow','helmet','chest','legs','boots']){
 c.cameraMode=cameraMode;c.inventory[0]=id?{id}:null;c.api.updateBowHUD();
 assert(!reticle.classList.contains('hidden'),'dot visible with '+id+' in '+cameraMode);
 assert.equal(charge.classList.contains('hidden'),id!=='bow'&&id!=='steelBow','charge bar only for bows');
}
c.inventory[0]={id:'bow'};c.player.bowDraw={started:0};c.worldTime=1.05;c.api.updateBowHUD();
assert(reticle.classList.contains('ready'));assert.equal(fill.style.width,'100%');
c.player.bowDraw=null;c.inventory[0]={id:'cobweb'};c.validWeb=false;c.api.updateBowHUD();assert(reticle.classList.contains('invalid'));
c.inventory[0]={id:'mace'};c.api.updateBowHUD();assert(!reticle.classList.contains('invalid'));assert(!reticle.classList.contains('ready'));
for(const [flag,value,reset] of [['started',false,true],['paused',true,false],['won',true,false],['inventoryOpen',true,false],['journalOpen',true,false],['activeShop',{},null],['sleep',{},null]]){
 c[flag]=value;c.api.updateBowHUD();assert(reticle.classList.contains('hidden'),'hide during '+flag);assert(charge.classList.contains('hidden'));c[flag]=reset;
}
const css=html.match(/#bowAim\{([^}]+)\}/)[1];
for(const style of ['left:50%','top:50%','width:7px','height:7px','border-radius:50%','background:white','box-shadow:0 0 0 2px','pointer-events:none'])assert(css.includes(style),'bold centered dot: '+style);
assert(!html.includes('#bowAim::before')&&!html.includes('#bowAim::after'),'no cross arms remain');
console.log('PASS: 110-degree projection and camera clearance across screen shapes; bold dot for all items and empty hands in both views; bow charge, web feedback and overlay visibility.');
