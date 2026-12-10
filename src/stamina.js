// Single Potato uses hold-to-sprint. Online / arena retain their existing dash rules.
const POTATO_STAMINA={max:100,sprint:14,glide:22,climb:18,recoveryRatio:1.2,restart:20,speed:7.6};
function singleStaminaMode(){return !room&&!arenaMode();}
function ensureStamina(p=player){p.stamina=Number.isFinite(p.stamina)?clamp(p.stamina,0,100):100;p.staminaRate=Number.isFinite(p.staminaRate)&&p.staminaRate>=14&&p.staminaRate<=24?p.staminaRate:14;return p.stamina;}
function staminaAvailable(){return !singleStaminaMode()||ensureStamina()>0&&!player.staminaExhausted;}
function staminaStrain(p){return p===player&&singleStaminaMode()&&p.climbing?clamp((25-ensureStamina(p))/25,0,1):0;}
function updateSingleStamina(dt){
 if(!singleStaminaMode())return;ensureStamina();player.dash=0;
 const moving=Boolean(keys.w||keys.a||keys.s||keys.d),climbing=Boolean(player.climbing||player.mantle),gliding=player.gliding&&!player.grounded;
 player.sprint=player.swimming?Boolean(player.swimSprint&&keys.w):Boolean(keys.singleSprint&&moving&&player.grounded&&!climbing&&!gliding&&!player.swimming&&!player.shield&&player.pvpStun<=0&&staminaAvailable());
 let drain=climbing?POTATO_STAMINA.climb+4*Math.cos(player.climbPitch||0):gliding?POTATO_STAMINA.glide:player.sprint&&!player.swimming?POTATO_STAMINA.sprint:0;
 if(drain&&staminaAvailable()){player.staminaRate=drain;player.stamina=Math.max(0,player.stamina-drain*dt);}
 else if(!climbing&&!gliding&&(!player.sprint||player.swimming))player.stamina=Math.min(100,player.stamina+player.staminaRate/POTATO_STAMINA.recoveryRatio*dt);
 if(player.stamina<=0){player.stamina=0;player.staminaExhausted=true;player.sprint=false;player.gliding=false;
  if(player.climbing)detachNaturalClimb(false);if(player.mantle){player.mantle=null;player.grounded=false;}player.climbDetach=Math.max(.4,player.climbDetach||0);
 }
 if(player.staminaExhausted&&player.stamina>=POTATO_STAMINA.restart)player.staminaExhausted=false;
}
function syncStaminaHUD(){
 const mode=singleStaminaMode(),control=document.querySelector('#shiftMoveLabel'),tap=document.querySelector('#sprintTapLabel');if(control&&control.potatoMode!==mode){control.potatoMode=mode;control.textContent=mode?'Hold to sprint':'Ground / air dash';if(tap)tap.textContent=mode?'Hold to swim':'Hold to sprint / swim';}
 const hud=document.querySelector('#staminaHUD');if(!hud)return;const visible=started&&singleStaminaMode()&&!won;hud.hidden=!visible;if(!visible){document.querySelector('#sprintFeedback')?.classList.remove('active');return;}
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
