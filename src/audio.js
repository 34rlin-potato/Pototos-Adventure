// Original procedural effects share one Web Audio graph with the score. No asset downloads.
const AUDIO_DEFAULTS={master:.8,music:.48,sfx:.65,voice:.7,muted:false,dialogue:true,spatial:true,quality:'medium'};
function cleanAudioSettings(raw){const out={...AUDIO_DEFAULTS};for(const k of ['master','music','sfx','voice'])if(Number.isFinite(raw?.[k]))out[k]=Math.max(0,Math.min(1,raw[k]));for(const k of ['muted','dialogue','spatial'])if(typeof raw?.[k]==='boolean')out[k]=raw[k];if(['low','medium','high'].includes(raw?.quality))out.quality=raw.quality;return out;}
function readAudioSettings(){try{return cleanAudioSettings(JSON.parse(localStorage.getItem('potato-audio-v1')));}catch{return {...AUDIO_DEFAULTS};}}
var potatoAudio={settings:readAudioSettings(),context:null,master:null,music:null,sfx:null,voice:null,buffers:new Map(),voices:new Set(),actors:new Map(),recent:new Map(),doors:new Map(),chests:new Map(),open:false,beforePause:false,lastNPC:0,lastUI:null,lastSlot:null,voiceUntil:0,captionUntil:0,epoch:null};
function audioLimits(){return {low:{voices:12,range:24,rate:16000},medium:{voices:24,range:42,rate:24000},high:{voices:40,range:64,rate:32000}}[potatoAudio.settings.quality];}
function ensurePotatoAudio(){
 const a=potatoAudio;if(!a)return null;
 try{if(!a.context){const Engine=window.AudioContext||window.webkitAudioContext;if(!Engine)return null;const c=new Engine(),master=c.createGain(),limiter=c.createDynamicsCompressor();master.connect(limiter);limiter.connect(c.destination);a.context=c;a.master=master;for(const key of ['music','sfx','voice']){a[key]=c.createGain();a[key].connect(master);}applyAudioSettings(false);}
  if(a.context.state==='suspended')void a.context.resume().catch(()=>{});return a.context;
 }catch{return null;}
}
function applyAudioSettings(save=true){
 const a=potatoAudio,s=a.settings,c=a.context;if(c){const now=c.currentTime;a.master.gain.setTargetAtTime(s.muted?0:s.master,now,.04);for(const key of ['music','sfx','voice'])a[key].gain.setTargetAtTime(s[key],now,.06);}
 const speechLevel=s.muted||!s.dialogue?0:s.master*s.voice;
 if(a.speechLevel!==speechLevel){try{window.speechSynthesis?.cancel();}catch{}a.voiceUntil=0;}a.speechLevel=speechLevel;
 if(save)try{localStorage.setItem('potato-audio-v1',JSON.stringify(s));}catch{}
}
function audioPosition(source,position){
 const a=potatoAudio,c=a.context;if(!a.settings.spatial||!position||!c.createPanner)return null;
 const node=c.createPanner();node.panningModel=a.settings.quality==='low'?'equalpower':'HRTF';node.distanceModel='inverse';node.refDistance=3;node.maxDistance=audioLimits().range;node.rolloffFactor=1.15;
 if(node.positionX){node.positionX.value=position.x;node.positionY.value=(position.y||0)+.7;node.positionZ.value=position.z;}else node.setPosition(position.x,(position.y||0)+.7,position.z);
 source.connect(node);return node;
}
function soundBuffer(kind){
 const a=potatoAudio,key=a.settings.quality+':'+kind;if(a.buffers.has(key))return a.buffers.get(key);
 const rate=audioLimits().rate,duration=kind==='woodDoor'?.48:kind==='stoneDoor'||kind==='gate'?.42:kind==='water'?.25:kind==='voice'?.14:.19,buffer=a.context.createBuffer(1,Math.ceil(rate*duration),rate),data=buffer.getChannelData(0);let seed=kind.split('').reduce((n,v)=>n+v.charCodeAt(0),311),low=0;
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1,t=i/rate,decay=Math.exp(-t*(kind==='water'?15:kind==='woodDoor'?7:24));low+=.12*(noise-low);
  let v=noise*.4;if(['dirt','stone','wood','stoneDoor','gate','hurt','death'].includes(kind))v=low*1.6+Math.sin(t*2*Math.PI*(kind==='wood'?170:kind==='stone'?95:65))*Math.exp(-t*30)*.25;
  if(kind==='grass')v=(noise-low)*(.2+.8*Math.abs(Math.sin(t*210)));if(kind==='snow')v=(noise-low)*.32;if(kind==='water')v=low*1.4+noise*.09;
  if(kind==='woodDoor')v=low*.65+Math.sin(t*2*Math.PI*(150+35*Math.sin(t*29)))*.22;
  if(kind==='gate')v=low*.6+(Math.sin(t*2*Math.PI*220)+Math.sin(t*2*Math.PI*367)*.4)*.18;
  if(kind==='glassDoor')v=low*.08+Math.sin(t*2*Math.PI*620)*.10;
  if(kind==='voice')v=Math.sin(t*2*Math.PI*180)*(.5+.2*Math.sin(t*170));
  data[i]=v*decay*Math.min(1,t*500);
 }a.buffers.set(key,buffer);return buffer;
}
function potatoSound(kind,position=null,level=1,key=null,category='sfx'){
 const a=potatoAudio;if(!a||!a.context||a.context.state!=='running'||document.hidden||a.settings.muted||a.settings.master===0||a.settings[category]===0||typeof playtestFlying==='function'&&playtestFlying())return false;
 const now=a.context.currentTime,limits=audioLimits();if(position&&Math.hypot(position.x-player.x,(position.y||0)-player.y,position.z-player.z)>limits.range)return false;
 const token=key??kind;if(now-(a.recent.get(token)??-100)<.065)return false;a.recent.set(token,now);if(a.recent.size>512)a.recent.delete(a.recent.keys().next().value);
 if(a.voices.size>=limits.voices)return false;
 const source=a.context.createBufferSource(),gain=a.context.createGain();source.buffer=soundBuffer(kind);source.playbackRate.value=.94+Math.random()*.12;gain.gain.value=Math.min(.7,Math.max(0,level)*.22);source.connect(gain);const pan=audioPosition(gain,position);(pan||gain).connect(a[category]);const voice={source,gain,pan};a.voices.add(voice);source.onended=()=>{a.voices.delete(voice);source.disconnect();gain.disconnect();pan?.disconnect();};source.start();return true;
}
function audioTone(note,duration=.12,level=.09,delay=0,position=null,category='sfx',type='sine'){
 const a=potatoAudio,c=a?.context;if(!c||c.state!=='running'||document.hidden||a.settings.muted||a.settings[category]===0||a.voices.size>=audioLimits().voices)return;
 if(position&&Math.hypot(position.x-player.x,position.z-player.z)>audioLimits().range)return;
 const source=c.createOscillator(),gain=c.createGain(),at=c.currentTime+delay;source.type=type;source.frequency.setValueAtTime(440*2**((note-69)/12),at);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.0001,level),at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);source.connect(gain);const pan=audioPosition(gain,position);(pan||gain).connect(a[category]);const v={source,gain,pan};a.voices.add(v);source.onended=()=>{a.voices.delete(v);source.disconnect();gain.disconnect();pan?.disconnect();};source.start(at);source.stop(at+duration+.02);
}
function audioPickup(position=null){if(performance.now()-(potatoAudio.pickupAt||-1000)<120)return;potatoAudio.pickupAt=performance.now();audioTone(81,.12,.065,0,position);audioTone(88,.18,.045,.07,position);}
function audioAchievement(){for(const [i,n] of [72,76,79,84].entries())audioTone(n,.33,.10,i*.12);}
function footstepMaterial(p){
 if(p.area==='world')p={...p,area:null};
 const water=typeof worldWaterAt==='function'?worldWaterAt(p.x,p.z,p.y):null;
 if(p.swimming||!p.area&&!p.caveLayer&&(water?p.y<water.level+.1:(inOcean(p.x,p.z)||inPond(p.x,p.z))&&p.y<SEA_LEVEL+.2))return 'water';
 if(p.area===arena||p.area==='arena')return 'stone';if(p.area&&p.area!=='world'||p.caveLayer)return 'stone';
 const h=houseAt(p.x,p.z);if(h&&p.y>=terrainHeight(p.x,p.z)-.1)return 'wood';
 const site=expeditionAt(p);if(site&&Math.abs(p.y-expeditionFloor(site))<4){const kind=expeditionKind(site);if(['village','orchard','workshop','library','aviary'].includes(kind)||site.civilization==='forest')return 'wood';if(['ruins','castle','fortress','observatory','cave','mystery'].includes(kind))return 'stone';}
 if(typeof expeditionBridgesNear==='function'&&expeditionBridgesNear(p.x,p.z).some(b=>expeditionBridgeBoxes(b).some(s=>Math.abs(p.x-s.x)<s.w+.2&&Math.abs(p.z-s.z)<s.d+.2&&Math.abs(p.y-s.top)<.4)))return 'wood';
 const biome=biomeAt(p.x,p.z);if(biome===froststone||seasonState().i===3)return 'snow';if(biome===bluffs||naturalRocksNear(p.x,p.z,1).some(r=>Math.hypot(p.x-r.x,p.z-r.z)<r.s+.3&&p.y>terrainHeight(r.x,r.z)+.2))return 'stone';
 if(weather==='Rain'||biome===beach||houseAt(p.x+.9,p.z)||inVillage(p.x,p.z))return 'dirt';return 'grass';
}
function audioActor(id,p,dt,remote=false){
 const a=potatoAudio;if(!p)return;let old=a.actors.get(id);const state={x:p.x,y:p.y||0,z:p.z,hp:p.hp,swing:p.swing||0,grounded:p.grounded,swimming:p.swimming,distance:old?.distance||0,at:performance.now()};a.actors.set(id,state);if(!old)return;
 const distance=Math.hypot(state.x-old.x,state.z-old.z),active=started&&!won&&(!paused||remote&&liveRoom());if(!active||distance>8||Math.abs(state.y-old.y)>4){state.distance=0;return;}
 if((p.grounded||p.swimming)&&distance>.0001){state.distance+=distance;const stride=p.swimming?2.6:1.55;if(state.distance>=stride){state.distance%=stride;const speed=distance/Math.max(.01,dt),material=footstepMaterial(p);potatoSound(material,remote?p:null,.30+Math.min(.35,speed*.025),'step:'+id);}}
 if(p.swing>0&&(old.swing<=0||p.swing>old.swing+.09))potatoSound(p.attackType==='punch'?'grass':'swing',remote?p:null,.38,'swing:'+id);
 if(p.hp<old.hp){potatoSound('hurt',remote?p:null,.75,'hurt:'+id);if(p.hp<=0)potatoSound('death',remote?p:null,.7,'death:'+id);}
 if(!old.grounded&&p.grounded)potatoSound(footstepMaterial(p),remote?p:null,.5,'land:'+id);
}
function audioDoor(d,open){
 const a=potatoAudio;if(!a||!started||!d)return;const last=a.doors.get(d.key);if(last===open)return;a.doors.set(d.key,open);if(a.doors.size>128)a.doors.delete(a.doors.keys().next().value);
 const kind=d.material==='glass'?'glassDoor':d.material==='stone'?'stoneDoor':d.material==='metal'?'gate':'woodDoor';potatoSound(kind,d,kind==='woodDoor'?.65:.85,'door:'+d.key);if(!open)audioTone(kind==='woodDoor'?43:37,.1,.08,.20,d);
}
function audioChestPose(x,y,z,opened){
 const a=potatoAudio,key=x+','+y+','+z,now=performance.now();let m=a.chests.get(key);if(!m){m={from:Number(opened),to:Number(opened),at:now};a.chests.set(key,m);}
 const value=m.from+(m.to-m.from)*smoothEdge(0,1,Math.min(1,(now-m.at)/320));if(m.to!==Number(opened)){m={from:value,to:Number(opened),at:now};a.chests.set(key,m);potatoSound('wood', {x,y,z},.7,'chest:'+key);audioTone(opened?76:43,.12,.075,opened?0:.23,{x,y,z});}
 if(a.chests.size>128)a.chests.delete(a.chests.keys().next().value);return m.from+(m.to-m.from)*smoothEdge(0,1,Math.min(1,(now-m.at)/320));
}
function audioEnemyImpact(e,dead=false){const metal=['steelSword','goldSword','refinedSword'].includes(e.swordId),kind=dead?'death':metal?'stoneDoor':'wood';potatoSound(kind,{x:e.x,y:enemyBase(e),z:e.z},dead?.85:.65,(dead?'death:':'impact:')+e.id);}
function nearbyAudioResidents(){
 const out=[];if(player.area||player.caveLayer)return out;
 for(const h of [...villageBuildings,...FRIEND_HOMES]){const p=residentPose(h);if(Math.hypot(p.x-player.x,p.z-player.z)<12)out.push({id:h.id||h.x+','+h.z,name:h.merchant?.name||'Villager',...p,personality:h.merchant?.trade||'Friendly'});}
 for(const site of expeditionNearby(player.x,player.z,15))if(expeditionSafe(site)&&Math.abs(player.y-expeditionFloor(site))<3){if(civilizationOf(site))for(let i=0;i<3;i++){const p=civilizationResident(site,i);if(Math.hypot(p.x-player.x,p.z-player.z)<12)out.push({id:site.id+':'+i,name:i===0&&site.capital?civilizationOf(site).ruler:civilizationOf(site).people,...p,personality:civilizationOf(site).id});}else{const p=expeditionNPC(site);if(Math.hypot(p.x-player.x,p.z-player.z)<12)out.push({id:site.id,name:'Keeper',...p,personality:site.type});}}
 return out;
}
function villagerLine(speaker,context='idle'){
 const warning=enemies.some(e=>e.hp>0&&Math.hypot(e.x-player.x,e.z-player.z)<15),lines=context==='greeting'?['Hello!','Welcome!']:context==='trade'?['That is a good deal!','Thank you for trading.']:warning?['Be careful!','There is danger nearby.']:weather==='Rain'?['It is raining outside.','Mind the slippery rocks.']:dayPhase(worldTime+daylightOffset)>=DAY_DURATION?['The stars are bright tonight.']:['The sun is shining today.','A fine day for exploring.'];
 return lines[Math.floor(Math.random()*lines.length)];
}
function speakVillager(speaker,context='idle',phrase=null){
 const a=potatoAudio,now=performance.now();if(!a?.settings.dialogue||a.settings.muted||document.hidden||!started||context==='idle'&&(paused||inventoryOpen||activeShop)||now<a.voiceUntil&&context==='idle')return;
 if(Math.hypot((speaker.x??player.x)-player.x,(speaker.y??player.y)-player.y,(speaker.z??player.z)-player.z)>14)return;
 const line=typeof gameText==='function'?gameText(phrase||villagerLine(speaker,context)):phrase||villagerLine(speaker,context),hash=String(speaker.personality||speaker.name).split('').reduce((n,ch)=>n+ch.charCodeAt(0),0),pitch=.85+(hash%7)*.09;
 a.voiceUntil=now+Math.max(2200,line.length*90);a.captionUntil=now+4000;const caption=document.querySelector('#villagerCaption');if(caption){caption.textContent=(speaker.name||'Villager')+': '+line;caption.hidden=false;}
 potatoSound('voice',speaker,.45,'voice', 'voice');for(let i=0;i<3;i++)audioTone(60+(hash%8)+i%2*3,.12,.045,i*.16,speaker,'voice','triangle');
 if(a.settings.voice===0||a.settings.master===0)return;
 try{const synth=window.speechSynthesis,Utterance=window.SpeechSynthesisUtterance;if(!synth||!Utterance)return;const lang=typeof gameLanguage==='string'?gameLanguage:'en',voice=synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang)&&v.localService)[hash%Math.max(1,synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith(lang)&&v.localService).length)];if(!voice)return;
  synth.cancel();const utterance=new Utterance(line);utterance.voice=voice;utterance.lang=voice.lang;utterance.pitch=pitch;utterance.rate=.88+(hash%5)*.045;const distance=Math.hypot((speaker.x??player.x)-player.x,(speaker.z??player.z)-player.z);utterance.volume=a.settings.master*a.settings.voice/(1+distance*.12);synth.speak(utterance);
 }catch{}
}
function shopVoice(h,trade=false,offer=null){if(!h?.merchant)return;const pos=h.civilSite?expeditionNPC(h.civilSite):residentPose(h),speaker={...pos,name:h.merchant.name,personality:h.merchant.trade};speakVillager(speaker,trade?'trade':'greeting',offer?'I will give you '+(offer.count||1)+' '+ITEMS[offer.id].name+' for '+offer.price+' coins.':null);}
function updateGameAudio(dt){
 const a=potatoAudio;if(!a)return;syncStaminaHUD();
 const c=a.context,listener=c?.listener;if(listener){const cp=Math.cos(pitch),position=[player.x,player.y+1.4,player.z],forward=[-Math.sin(yaw)*cp,-Math.sin(pitch),-Math.cos(yaw)*cp];if(listener.positionX){for(const [key,value] of [['positionX',position[0]],['positionY',position[1]],['positionZ',position[2]],['forwardX',forward[0]],['forwardY',forward[1]],['forwardZ',forward[2]],['upX',0],['upY',1],['upZ',0]])listener[key].setTargetAtTime(value,c.currentTime,.025);}else{listener.setPosition(...position);listener.setOrientation(...forward,0,1,0);}}
 const epoch=(activeSingleWorld?.id||'')+':'+(room?.epoch||0)+':'+started;if(a.epoch!==epoch){a.epoch=epoch;a.actors.clear();a.doors.clear();a.chests.clear();a.lastNPC=performance.now()+8000;a.inventoryTotal=inventory.reduce((n,v)=>n+(v?.count||0),0);}
 if(document.hidden||!started||playtestFlying())return;
 const total=inventory.reduce((n,v)=>n+(v?.count||0),0);if(total>(a.inventoryTotal??total))audioPickup();a.inventoryTotal=total;
 audioActor('self',player,dt);if(room?.peer&&room.peer.area===currentRoomArea())audioActor('peer',room.peer,dt,true);
 if(!paused||liveRoom())for(const e of enemies.filter(e=>Math.hypot(e.x-player.x,e.z-player.z)<24).slice(0,32)){const old=a.actors.get('enemy:'+e.id);if(guestWorld()&&old&&e.hp<old.hp)audioEnemyImpact(e,e.hp<=0);audioActor('enemy:'+e.id,{...e,y:enemyBase(e),grounded:true,swing:e.attackMotion||0},dt,true);}
 const now=performance.now();for(const [key,p] of a.actors)if(now-p.at>3000)a.actors.delete(key);
 const ui=[inventoryOpen,journalOpen,Boolean(activeShop),worldMenuOpen,a.open].join(':');if(a.lastUI!==null&&a.lastUI!==ui)potatoSound('click',null,.22,'ui');a.lastUI=ui;
 if(a.lastSlot!==null&&a.lastSlot!==selectedSlot)audioTone(76+selectedSlot%3,.055,.025);a.lastSlot=selectedSlot;
 if(now>a.captionUntil){const caption=document.querySelector('#villagerCaption');if(caption)caption.hidden=true;}
 if(now>a.lastNPC&&!paused&&!activeShop&&!inventoryOpen){a.lastNPC=now+11000+Math.random()*9000;const people=nearbyAudioResidents();if(people.length)speakVillager(people[Math.floor(Math.random()*people.length)]);}
}
function openAudioSettings(){
 const a=potatoAudio;if(a.open)return;a.open=true;a.beforePause=paused;a.focus=document.activeElement;a.inertBefore=['#intro','#gameHud','#lockPause'].map(selector=>{const node=document.querySelector(selector),inert=node.inert;node.inert=true;return {node,inert};});paused=!liveRoom();clearInput();document.querySelector('#audioSettings').classList.remove('hidden');document.querySelector('#lockPause').classList.add('hidden');if(document.pointerLockElement===canvas)document.exitPointerLock();syncAudioSettingsUI();document.querySelector('#closeAudio').focus();
}
function closeAudioSettings(){const a=potatoAudio;if(!a.open)return;a.open=false;for(const row of a.inertBefore||[])row.node.inert=row.inert;document.querySelector('#audioSettings').classList.add('hidden');paused=a.beforePause;clearInput();if(started&&paused)document.querySelector('#lockPause').classList.remove('hidden');else if(started){document.querySelector('#lockPause').classList.add('hidden');conversationLook=true;canvas.focus();}else a.focus?.focus();}
function syncAudioSettingsUI(){const s=potatoAudio.settings;for(const k of ['master','music','sfx','voice']){document.querySelector('#audio-'+k).value=String(Math.round(s[k]*100));document.querySelector('#audio-value-'+k).textContent=Math.round(s[k]*100)+'%';}document.querySelector('#audioMute').textContent=s.muted?'Unmute all':'Mute all';document.querySelector('#audioMute').setAttribute('aria-pressed',String(s.muted));document.querySelector('#audioDialogue').checked=s.dialogue;document.querySelector('#audioSpatial').checked=s.spatial;document.querySelector('#audioMusicEnabled').checked=soundtrack.enabled;document.querySelector('#audioQuality').value=s.quality;}
function setupGameAudio(){
 const style=document.createElement('style');style.textContent='#audioSettings{z-index:70;background:#081c20e8}#audioSettings .card{width:min(510px,94vw);max-height:92vh;overflow:auto;text-align:left;background:#143b36;border:1px solid #89b9a2;border-radius:15px;padding:26px;color:white}#audioSettings h1{font-size:28px;margin:0 0 18px}#audioSettings label{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:16px 0;font-size:16px}#audioSettings input[type=range]{width:48%;accent-color:#a9dfae}#audioSettings select{font-size:16px;padding:7px;background:#0b262b;color:white}#audioSettings button{font-size:16px;margin:5px;padding:10px}#villagerCaption{position:fixed;bottom:120px;left:50%;transform:translateX(-50%);z-index:30;max-width:85vw;padding:10px 18px;border-radius:10px;color:white;background:#0d2d2de8;font-size:16px;pointer-events:none}#villagerCaption[hidden]{display:none}';document.head.append(style);
 const panel=document.createElement('section');panel.id='audioSettings';panel.className='veil hidden';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Audio settings');panel.innerHTML='<div class="card"><h1>Audio settings</h1>'+[['master','Master volume'],['music','Music volume'],['sfx','Sound effects'],['voice','Voice volume']].map(([id,label])=>'<label>'+label+'<input id="audio-'+id+'" type="range" min="0" max="100" aria-label="'+label+'"><output id="audio-value-'+id+'"></output></label>').join('')+'<label>Background music<input id="audioMusicEnabled" type="checkbox"></label><label>Villager dialogue<input id="audioDialogue" type="checkbox"></label><label>3D directional audio<input id="audioSpatial" type="checkbox"></label><label>Sound quality<select id="audioQuality"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><button id="audioMute">Mute all</button><button id="audioTest">Test sound</button><button id="closeAudio">Back · Esc</button></div>';document.body.append(panel);
 for(const k of ['master','music','sfx','voice'])document.querySelector('#audio-'+k).addEventListener('input',e=>{potatoAudio.settings[k]=Number(e.target.value)/100;applyAudioSettings();document.querySelector('#audio-value-'+k).textContent=e.target.value+'%';});
 for(const [id,key] of [['audioDialogue','dialogue'],['audioSpatial','spatial']])document.querySelector('#'+id).onchange=e=>{potatoAudio.settings[key]=e.target.checked;applyAudioSettings();if(!potatoAudio.settings.dialogue)document.querySelector('#villagerCaption').hidden=true;};
 document.querySelector('#audioQuality').onchange=e=>{potatoAudio.settings.quality=e.target.value;potatoAudio.buffers.clear();applyAudioSettings();};document.querySelector('#audioMute').onclick=()=>{potatoAudio.settings.muted=!potatoAudio.settings.muted;applyAudioSettings();syncAudioSettingsUI();};document.querySelector('#audioTest').onclick=()=>{ensurePotatoAudio();audioPickup();};document.querySelector('#closeAudio').onclick=closeAudioSettings;
 document.querySelector('#audioMusicEnabled').onchange=e=>{soundtrack.enabled=e.target.checked;try{localStorage.setItem('wildwood-music',soundtrack.enabled?'on':'off');}catch{}updateMusicButtons();unlockMusic();scheduleMusic();};
 for(const root of [document.querySelector('#intro .title-actions'),document.querySelector('#gameHud .actions'),document.querySelector('#lockPause .card')])if(root){const b=document.createElement('button');b.textContent='Audio settings';b.onclick=e=>{e.stopPropagation();openAudioSettings();};root.append(b);}
 const caption=document.createElement('div');caption.id='villagerCaption';caption.hidden=true;caption.setAttribute('role','status');document.body.append(caption);
 document.addEventListener('pointerdown',ensurePotatoAudio,{capture:true});document.addEventListener('keydown',ensurePotatoAudio,{capture:true});document.addEventListener('click',e=>{if(e.target.closest?.('button')&&e.target!==canvas)potatoSound('click',null,.18,'ui-click');},true);
 window.addEventListener('keydown',e=>{if(!potatoAudio.open)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeAudioSettings();}else e.stopImmediatePropagation();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){try{window.speechSynthesis?.cancel();}catch{}for(const v of potatoAudio.voices)try{v.source.stop();}catch{}}});syncAudioSettingsUI();
}
