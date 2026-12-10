// Interface-only palettes. Terrain, lighting, item artwork and save data retain their own colors.
const POTATO_UI_PALETTES={
 dark:{page:'#0c1d22',panel:'#142c31',raised:'#203c41',hover:'#2b4a50',text:'#f2f8f5',muted:'#bed0cd',edge:'#648684',accent:'#b6efca',accentText:'#123a2a',slot:'#29434a',slotHover:'#3a5861',selected:'#f1dc8b',meter:'#07181d',heart:'#ffbca9',emptyHeart:'#80565d',warning:'#ffe69b',danger:'#ffd3db',dangerBg:'#4b242c',veil:'#08141dcc',shadow:'#00000066'},
 light:{page:'#eaf3f5',panel:'#ffffff',raised:'#e2ecee',hover:'#d0e3e6',text:'#17323c',muted:'#405b65',edge:'#718c96',accent:'#166048',accentText:'#ffffff',slot:'#dce8ec',slotHover:'#c7dce2',selected:'#6e4b12',meter:'#38545d',heart:'#9d3035',emptyHeart:'#c6a9ae',warning:'#734f00',danger:'#872338',dangerBg:'#ffe6e9',veil:'#dbe9eee8',shadow:'#19374433'}
};
const UI_THEME_KEY='potato-ui-theme';
var potatoTheme={choice:null,mode:'dark',media:null,transition:null};
function validUITheme(value){return value==='light'||value==='dark'?value:null;}
function readUITheme(){try{return validUITheme(localStorage.getItem(UI_THEME_KEY));}catch{return null;}}
function uiMapPalette(){
 const state=potatoTheme,to=POTATO_UI_PALETTES[state?.mode||'dark'],t=state?.transition,blend=t?Math.min(1,Math.max(0,(performance.now()-t.at)/220)):1;
 const color=key=>{if(!t||blend>=1)return to[key];const old=t.from[key],next=to[key],parse=(s,i)=>parseInt(s.slice(1+i*2,3+i*2),16);return '#'+[0,1,2].map(i=>Math.round(parse(old,i)+(parse(next,i)-parse(old,i))*blend).toString(16).padStart(2,'0')).join('');};
 return {panel:color('panel'),text:color('text'),edge:color('edge')};
}
function applyUITheme(choice=potatoTheme.choice,save=false){
 const state=potatoTheme,old=uiMapPalette();state.choice=validUITheme(choice);state.mode=state.choice||(state.media?.matches===false?'light':'dark');
 const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;state.transition={from:old,at:performance.now()-(reduced?220:0)};
 document.documentElement.dataset.uiTheme=state.mode;
 const button=document.querySelector('#themeToggle'),label='Dark mode : '+(state.mode==='dark'?'ON':'OFF');
 if(button){button.querySelector('[data-theme-icon]').textContent=state.mode==='dark'?'☾':'☀';button.querySelector('[data-theme-label]').textContent=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(state.mode==='dark'));}
 const system=document.querySelector('#followSystemTheme');if(system)system.checked=state.choice===null;
 if(save)try{if(state.choice)localStorage.setItem(UI_THEME_KEY,state.choice);else localStorage.removeItem(UI_THEME_KEY);}catch{}
 if(typeof started!=='undefined'&&started&&typeof drawMap==='function')drawMap();if(typeof atlasOpen!=='undefined'&&atlasOpen&&typeof drawWorldAtlas==='function')drawWorldAtlas();
}
function toggleUITheme(){applyUITheme(potatoTheme.mode==='dark'?'light':'dark',true);}
function syncUIThemeVisibility(){
 const button=document.querySelector('#themeToggle');if(button)button.hidden=Boolean(typeof sleep!=='undefined'&&sleep||typeof endingScene!=='undefined'&&endingScene&&endingScene.phase!=='result');
 // The atlas pauses physics, so redraw its cached canvas labels through the color fade too.
 if(typeof atlasOpen!=='undefined'&&atlasOpen&&potatoTheme.transition&&performance.now()-potatoTheme.transition.at<250&&typeof drawWorldAtlas==='function')drawWorldAtlas();
}
function setupUIThemes(){
 const css=Object.entries(POTATO_UI_PALETTES).map(([name,p])=>'html[data-ui-theme="'+name+'"]{color-scheme:'+name+';'+Object.entries(p).map(([key,value])=>'--ui-'+key+':'+value+';').join('')+'}').join('\n')+`
html[data-ui-theme] body{background:var(--ui-page);color:var(--ui-text)}
html[data-ui-theme] :is(.veil):not(#end):not(#sleepFade){background:var(--ui-veil)}
html[data-ui-theme] :is(.card,.world-panel,.atlas-panel,.inventory-panel,.room-lobby,.quest,.world-row,.civilization-card,#audioSettings .card,#civilizationPanel .card,#languagePicker .card,#potatoProfile .card,#journal .card,#shop .card,#end .card){background:var(--ui-panel);color:var(--ui-text);border-color:var(--ui-edge);box-shadow:0 8px 32px var(--ui-shadow)}
html[data-ui-theme] .title-panel{padding:24px;border-radius:18px;background:var(--ui-panel);border:1px solid var(--ui-edge)}
html[data-ui-theme] :is(.game-title,.game-subtitle,.name,.region,.card h1,.card h2){color:var(--ui-text);text-shadow:none}
html[data-ui-theme] :is(.card p,.card small,.card label,.card li,.card summary,.card strong,.card h3,.card h4,.world-row p,.controls,.inventory-panel p,.inventory-panel h2,.inventory-panel summary,#atlasInfo,#atlasLegend,#profileXP,#profileStats,#journalCount,#roomHud,#roomFeedback,#shopStatus){color:var(--ui-text)}
html[data-ui-theme] :is(.brand,.eyebrow,.tag,.hint,.game-subtitle,.title-controls,.shop-offer small,.inventory-section-title,.inventory-help,#worldList p,#inventorySpace,#inventoryHint){color:var(--ui-muted)}
html[data-ui-theme] .hud .top>div:first-child,html[data-ui-theme] .hud .bottom>div:first-child{background:var(--ui-panel);color:var(--ui-text);padding:12px 15px;border:1px solid var(--ui-edge);border-radius:12px}
html[data-ui-theme] .hud .top .quest{margin-top:42px}
html[data-ui-theme] :is(button,#themeToggle){background:var(--ui-raised);color:var(--ui-text);border-color:var(--ui-edge)}
html[data-ui-theme] :is(button,#themeToggle):hover{background:var(--ui-hover)}
html[data-ui-theme] :is(button,#themeToggle):focus-visible,html[data-ui-theme] :is(input,select,summary):focus-visible{outline:3px solid var(--ui-selected);outline-offset:3px}
html[data-ui-theme] :is(button,#themeToggle)[aria-pressed="true"]{background:var(--ui-accent);color:var(--ui-accentText)}
html[data-ui-theme] :is(input,select,textarea,#newWorldName,#renameWorldName,#joinCode){background:var(--ui-raised);color:var(--ui-text);border-color:var(--ui-edge);accent-color:var(--ui-accent)}
html[data-ui-theme] :is(.key,.shop-offer,#potatoBadge,#wallet,#roomHud,#partnerCompass,#toast,#worldSaveStatus,#explorePrompt,#villagerCaption,#staminaHUD,.mini-map-caption,#inventoryTooltip,#replayControls,#playtestHud){background:var(--ui-panel);color:var(--ui-text);border-color:var(--ui-edge);text-shadow:none}
html[data-ui-theme] :is(.hearts){color:var(--ui-heart)}
html[data-ui-theme] .half-heart{color:transparent;background:linear-gradient(90deg,var(--ui-heart) 50%,var(--ui-emptyHeart) 50%);background-clip:text}
html[data-ui-theme] :is(.gems,#questStatus){color:var(--ui-warning)}
html[data-ui-theme] :is(#confirmWorldDelete,#removeAllWorlds){background:var(--ui-dangerBg);color:var(--ui-danger);border:1px solid var(--ui-danger)}
html[data-ui-theme] .save-error{color:var(--ui-danger)!important;background:var(--ui-dangerBg)!important}
html[data-ui-theme] :is(#inventory,.inventory-panel){background:var(--ui-panel);color:var(--ui-text)}
html[data-ui-theme] #inventory{background:var(--ui-veil)}
html[data-ui-theme] .inventory-panel{box-shadow:inset 2px 2px var(--ui-edge),inset -2px -2px var(--ui-page),0 6px 30px var(--ui-shadow)}
html[data-ui-theme] :is(#inventory,#hotbar) .inv-slot{background:var(--ui-slot);color:var(--ui-text);box-shadow:inset 2px 2px var(--ui-edge),inset -2px -2px var(--ui-page)}
html[data-ui-theme] :is(#inventory,#hotbar) .inv-slot:hover{background:var(--ui-slotHover)}
html[data-ui-theme] :is(#inventory,#hotbar) .selected{outline:3px solid var(--ui-selected);outline-offset:-3px;background:var(--ui-slotHover)}
html[data-ui-theme] #inventory .paint{background:var(--ui-slotHover);outline:2px solid var(--ui-accent)}
html[data-ui-theme] :is(.stack-count,.slot-number){color:var(--ui-text);background:var(--ui-panel);text-shadow:none;border-radius:2px;padding:0 2px}
html[data-ui-theme] :is(#hotbar .inv-row,#inventoryAvatar){background:var(--ui-raised);box-shadow:none}
html[data-ui-theme] #heldLabel{color:var(--ui-text);background:var(--ui-panel);padding:3px 8px;border-radius:5px;text-shadow:none}
html[data-ui-theme] #hudArmor::before{color:var(--ui-text);background:var(--ui-panel);padding:2px 4px}
html[data-ui-theme] :is(#staminaMeter,#bowCharge,.gear-condition,progress){background:var(--ui-meter);border-color:var(--ui-edge)}
html[data-ui-theme] .mini-map-frame #map{border-color:var(--ui-edge);background:var(--ui-panel)}
html[data-ui-theme] #partnerCompass svg{background:var(--ui-raised)}
html[data-ui-theme] #partnerCompass svg :is(path,polygon){fill:var(--ui-text);stroke:var(--ui-panel)}
html[data-ui-theme] #themeToggle{position:fixed;z-index:90;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;min-height:44px;padding:9px 13px;font-size:14px;border:1px solid var(--ui-edge);border-radius:10px;box-shadow:0 3px 12px var(--ui-shadow);touch-action:manipulation}
html[data-ui-theme] #themeToggle[hidden]{display:none}
html[data-ui-theme] #themeToggle [data-theme-icon]{font-size:21px;line-height:1}
html[data-ui-theme] #themeOptions{margin:14px auto 0;color:var(--ui-text);font-size:14px;text-align:left;max-width:340px}
html[data-ui-theme] #themeOptions summary{cursor:pointer;padding:7px 0}
html[data-ui-theme] #themeOptions label{display:flex;align-items:center;gap:10px;padding:8px 0}
html[data-ui-theme] :is(body,button,input,select,textarea,.veil,.card,.world-panel,.atlas-panel,.title-panel,.inventory-panel,.inv-slot,.world-row,.shop-offer,.civilization-card,.quest,.key,.top>div,.bottom>div,#toast,#staminaHUD,#staminaMeter,#worldSaveStatus,#villagerCaption,.mini-map-caption,#map,#wallet){transition-property:background-color,color,border-color,box-shadow;transition-duration:220ms;transition-timing-function:ease}
html[data-ui-theme] #toast{transition-property:opacity,background-color,color,border-color}
html[data-ui-theme] :is(p,h1,h2,h3,h4,small,strong,label,li,summary,.brand,.eyebrow,.tag,.name,.region,.hearts,.gems,.controls,.inventory-section-title,#inventoryHint,#inventorySpace){transition:color 220ms ease}
@media(prefers-reduced-motion:reduce){html[data-ui-theme] :is(body,button,input,select,textarea,.veil,.card,.world-panel,.atlas-panel,.title-panel,.inventory-panel,.inv-slot,.world-row,.shop-offer,.civilization-card,.quest,.key,.top>div,.bottom>div,#toast,#staminaHUD,#staminaMeter,#worldSaveStatus,#villagerCaption,.mini-map-caption,#map,#wallet){transition-duration:0s}}
@media(prefers-reduced-motion:reduce){html[data-ui-theme] :is(p,h1,h2,h3,h4,small,strong,label,li,summary,.brand,.eyebrow,.tag,.name,.region,.hearts,.gems,.controls,.inventory-section-title,#inventoryHint,#inventorySpace){transition-duration:0s}}
@media(max-width:650px){html[data-ui-theme] #themeToggle{font-size:13px;min-height:44px;padding:8px 10px}html[data-ui-theme] .hud .top .quest{margin-top:45px}html[data-ui-theme] .title-panel{padding:18px}html[data-ui-theme] .hud .top>div:first-child,html[data-ui-theme] .hud .bottom>div:first-child{padding:8px;max-width:58vw}}
`;
 const style=document.createElement('style');style.id='potatoThemeStyle';style.textContent=css;document.head.append(style);
 potatoTheme.media=typeof window.matchMedia==='function'?window.matchMedia('(prefers-color-scheme: dark)'):null;potatoTheme.choice=readUITheme();
 const button=document.createElement('button');button.id='themeToggle';button.type='button';button.innerHTML='<span aria-hidden="true" data-theme-icon>☾</span><span data-theme-label>Dark mode : ON</span>';button.onclick=e=>{e.stopPropagation();toggleUITheme();};document.body.append(button);
 const options=document.createElement('details');options.id='themeOptions';options.innerHTML='<summary>Appearance</summary><label><input id="followSystemTheme" type="checkbox">Follow system theme</label>';document.querySelector('#intro .title-panel').append(options);
 document.querySelector('#followSystemTheme').onchange=e=>applyUITheme(e.target.checked?null:potatoTheme.mode,true);
 const systemChanged=()=>{if(potatoTheme.choice===null)applyUITheme(null);};if(potatoTheme.media?.addEventListener)potatoTheme.media.addEventListener('change',systemChanged);else potatoTheme.media?.addListener?.(systemChanged);
 window.addEventListener('storage',e=>{if(e.key===UI_THEME_KEY)applyUITheme(validUITheme(e.newValue));});applyUITheme(potatoTheme.choice);
}
