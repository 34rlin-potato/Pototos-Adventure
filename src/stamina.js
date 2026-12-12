// One movement budget for Single Potato, co-op, PvP and practice opponents.
const POTATO_STAMINA={max:100,sprint:14,glide:22,climb:18,recoveryRatio:1.2,restart:20,speed:7.6};
function ensureStamina(p=player){p.stamina=Number.isFinite(p.stamina)?clamp(p.stamina,0,100):100;p.staminaRate=Number.isFinite(p.staminaRate)&&p.staminaRate>=14&&p.staminaRate<=24?p.staminaRate:14;return p.stamina;}
function staminaAvailable(p=player){return ensureStamina(p)>0&&!p.staminaExhausted;}
function staminaStrain(p){return p.climbing?clamp((25-ensureStamina(p))/25,0,1):0;}
function updateActorStamina(p,dt,wantsSprint=false){
 ensureStamina(p);p.dash=0;
 const climbing=Boolean(p.climbing||p.mantle),gliding=p.gliding&&!p.grounded;
 p.sprint=Boolean(wantsSprint&&p.grounded&&!climbing&&!gliding&&!p.swimming&&!p.shield&&!(p.pvpStun>0)&&staminaAvailable(p));
 const drain=climbing?POTATO_STAMINA.climb+4*Math.cos(p.climbPitch||0):gliding?POTATO_STAMINA.glide:p.sprint?POTATO_STAMINA.sprint:0;
 if(drain&&staminaAvailable(p)){p.staminaRate=drain;p.stamina=Math.max(0,p.stamina-drain*dt);}
 else if(!climbing&&!gliding&&!p.sprint)p.stamina=Math.min(100,p.stamina+p.staminaRate/POTATO_STAMINA.recoveryRatio*dt);
 if(p.stamina<=0){p.stamina=0;p.staminaExhausted=true;p.sprint=false;p.gliding=false;
  if(p===player&&p.climbing?.natural)detachNaturalClimb(false);
  if(p.climbing||p.mantle){p.climbing=null;p.mantle=null;p.navLadder=null;p.grounded=false;}
  p.climbDetach=Math.max(.4,p.climbDetach||0);p.ladderDetach=Math.max(.4,p.ladderDetach||0);
 }
 if(p.staminaExhausted&&p.stamina>=POTATO_STAMINA.restart)p.staminaExhausted=false;
}
function updateStamina(dt){
 if(player.respawnAt||player.hp<=0)return;
 const moving=Boolean(keys.w||keys.a||keys.s||keys.d),fighting=!arenaMode()||arenaFighting();
 if(!fighting){player.sprint=false;player.gliding=false;player.dash=0;return;}
 updateActorStamina(player,dt,Boolean(keys.singleSprint&&moving));
 if(player.swimming)player.sprint=Boolean(player.swimSprint&&keys.w);
}
function gliderLocationAllowed(p=player){return !p.caveLayer&&(!p.area||p.area===arena&&arenaFighting());}
function syncStaminaHUD(){
 const control=document.querySelector('#shiftMoveLabel'),tap=document.querySelector('#sprintTapLabel');if(control&&!control.potatoShared){control.potatoShared=true;control.textContent='Hold to sprint';if(tap)tap.textContent='Hold to swim';}
 const hud=document.querySelector('#staminaHUD');if(!hud)return;const visible=started&&!won;hud.hidden=!visible;if(!visible){document.querySelector('#sprintFeedback')?.classList.remove('active');return;}
 const value=ensureStamina(),critical=value<12,low=value<25,fill=document.querySelector('#staminaFill'),bar=document.querySelector('#staminaMeter');
 fill.style.width=value+'%';fill.style.background=critical?'#f17d72':low?'#edd46e':'#8dd7a2';bar.setAttribute('aria-valuenow',String(Math.round(value)));hud.classList.toggle('stamina-low',low);
 const text=player.staminaExhausted?'Stamina exhausted · Recover to 20%':player.gliding?'Glide remaining: '+(value/POTATO_STAMINA.glide).toFixed(1)+' s':'Stamina: '+Math.round(value)+'%';
 const label=document.querySelector('#staminaLabel');if(label.potatoSource!==text){label.potatoSource=text;label.textContent=text;}
 const fast=player.sprint&&!paused&&!inventoryOpen&&!activeShop&&!playtestFlying();document.querySelector('#sprintFeedback').classList.toggle('active',fast);
}
function setupStamina(){
 const style=document.createElement('style');style.textContent='#staminaHUD{position:fixed;top:180px;left:30px;z-index:12;width:190px;padding:8px 10px;border-radius:9px;background:#123729e8;color:#fff;font:14px system-ui;pointer-events:none}#staminaHUD[hidden]{display:none}#staminaMeter{height:9px;margin-top:6px;border-radius:8px;background:#06190e;overflow:hidden}#staminaFill{height:100%;width:100%;transition:width .09s linear,background .2s}#staminaHUD.stamina-low{outline:2px solid #efad69}#sprintFeedback{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .15s;background:linear-gradient(112deg,transparent 4%,#deffed22 4.2%,transparent 4.7%,transparent 95%,#deffed22 95.2%,transparent 95.7%)}#sprintFeedback.active{opacity:1}@media(prefers-reduced-motion:reduce){#sprintFeedback{display:none}}@media(max-width:650px){#staminaHUD{left:14px;top:152px;width:150px}}';document.head.append(style);
 const hud=document.createElement('div');hud.id='staminaHUD';hud.hidden=true;hud.innerHTML='<div id="staminaLabel">Stamina: 100%</div><div id="staminaMeter" role="progressbar" aria-label="Stamina" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><div id="staminaFill"></div></div>';document.body.append(hud);
 const lines=document.createElement('div');lines.id='sprintFeedback';document.body.append(lines);
}
