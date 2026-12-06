const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {context:c,html,reset,setBoxes}=require('./natural-climbing.cjs');
function wallRain(y=6){reset({y,z:.60,grounded:false});c.trees=[];c.rocks=[];setBoxes([{x:0,z:0,w:5,d:.2,bottom:0,top:30}]);assert(c.startNaturalClimb());for(let i=0;i<10;i++)c.naturalClimbStep(1/120);c.keys={};c.weather='Rain';}
for(const fps of [30,60,144]){wallRain();const from=c.player.y;let slips=0,prior=0,min=Infinity;
 for(let i=0;i<fps*6.4;i++){const y=c.player.y;c.naturalClimbStep(1/fps);assert(c.player.climbing);assert(!c.collides(c.player.x,c.player.z,c.player));assert(Math.abs(c.player.y-y)<=2.8/fps+1e-7);if(c.player.climbing.slips!==prior){slips++;prior=c.player.climbing.slips;assert(Math.abs((i+1)/fps-slips*2)<1/fps+.0001);}min=Math.min(min,c.player.y);}
 assert.equal(slips,3);assert.equal(c.player.climbSlipStyle,2);assert.equal(c.particles.length,27);assert(Math.abs(from-min-2.8*.34*3)<.08,'slips are short and frame-rate independent');assert(c.particles.every(p=>[p.x,p.y,p.z,p.vx,p.vy,p.vz,p.floor].every(Number.isFinite)));
}
// Clear weather and covered surfaces do not schedule slips; dry weather cancels an active one.
wallRain();c.weather='Clear';for(let i=0;i<360;i++)c.naturalClimbStep(1/60);assert.equal(c.player.climbing.slips,0);
c.weather='Rain';for(let i=0;i<121;i++)c.naturalClimbStep(1/60);assert(c.player.climbSlip>0);c.weather='Clear';const dryY=c.player.y;c.naturalClimbStep(1/60);assert.equal(c.player.climbSlip,0);assert.equal(c.player.y,dryY);assert.equal(c.player.climbing.rainClock,0);
wallRain();setBoxes([{x:0,z:0,w:5,d:.2,bottom:0,top:30},{x:0,z:.8,w:4,d:1.1,bottom:10,top:10.5}]);for(let i=0;i<360;i++)c.naturalClimbStep(1/60);assert.equal(c.player.climbing.slips,0,'roof shelters a climber');
// Uphill input recovers between slips, and different indoor / area surfaces remain climbable.
wallRain();c.keys={w:true};const base=c.player.y;for(let i=0;i<240;i++)c.naturalClimbStep(1/60);assert(c.player.y>base+3,'rain reduces net ascent without stopping progress');
reset({area:c.arena,z:.6});c.trees=[];c.rocks=[];setBoxes([{x:0,z:0,w:4,d:.2,bottom:0,top:5}]);c.arenaFighting=()=>true;assert(c.startNaturalClimb());c.weather='Rain';c.keys={};for(let i=0;i<180;i++)c.naturalClimbStep(1/60);assert.equal(c.player.climbing.slips,0,'indoor/pocket areas have no rain slips');
// Relay bounds visual-only values. Movement remains in the authoritative pose stream.
const relay={},server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8');vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);
const pose={x:0,y:2,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:0,climbing:true};assert.equal(relay.clean({...pose,climbSlip:.2,climbSlipStyle:2}).climbSlip,.2);assert.equal(relay.clean({...pose,climbSlip:100,climbSlipStyle:100}).climbSlip,.34);assert.equal(relay.clean({...pose,climbSlip:NaN,climbSlipStyle:'bad'}).climbSlip,0);
console.log('PASS: rain-only two-second slip cadence at 30/60/144 FPS, bounded slide distance, three animation variants and water particles, shelter / dry cancellation, uphill recovery, indoor exclusion and network pose bounds.');
