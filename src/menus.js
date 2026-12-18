// Presentation only: keep the original buttons and handlers when arranging the menu.
function setupModernMenus(){
 const panel=document.querySelector('#intro .title-panel'),actions=panel.querySelector('.title-actions');
 if(panel.dataset.modernMenu)return;panel.dataset.modernMenu='true';
 const icon=(body,cls='')=>'<svg class="'+cls+'" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+body+'</svg>';
 const mark=document.createElement('div');mark.className='menu-mark';mark.setAttribute('aria-hidden','true');mark.innerHTML=icon('<path d="M10 7C5 9 4 22 9 26c5 4 15 1 17-6S25 6 20 5c-4-1-7 0-10 2Z"/><circle cx="12" cy="15" r=".7" fill="currentColor"/><circle cx="21" cy="15" r=".7" fill="currentColor"/><path d="M14 20q3 3 5 0M10 10h.01M23 22h.01"/>');
 const heading=document.createElement('header');heading.className='menu-heading';heading.append(mark,document.querySelector('#titleName'),panel.querySelector('.game-subtitle'));
 const intro=document.createElement('p');intro.className='menu-intro';intro.textContent='Your next adventure starts here.';
 panel.prepend(heading,intro);
 const utility=document.createElement('div');utility.className='menu-utility';utility.append(document.querySelector('#profileButton'));
 const settings=document.createElement('details');settings.id='menuSettings';settings.innerHTML='<summary>'+icon('<circle cx="16" cy="16" r="5"/><path d="m14 5 .5 3h3L18 5m7 9-3 .5v3l3 .5M14 27l.5-3h3l.5 3M5 14l3 .5v3l-3 .5M8 7l2.5 2.5m11 13L24 25M7 24l2.5-2.5M22 10l3-3"/>')+'<span>Settings</span><span class="menu-chevron" aria-hidden="true"></span></summary><div id="menuSettingsBody"><div class="menu-setting-buttons"></div></div>';
 const settingsBody=settings.querySelector('#menuSettingsBody'),settingsButtons=settings.querySelector('.menu-setting-buttons');
 for(const b of [...actions.children])if(!['start','openMultiplayer','openArena'].includes(b.id)){if(b.onclick===openCivilizations)utility.append(b);else settingsButtons.append(b);}
 for(const node of [document.querySelector('#languageButton'),panel.querySelector('[data-music-toggle]')])if(node)settingsButtons.append(node);
 for(const node of [panel.querySelector('.title-controls'),document.querySelector('#themeOptions'),document.querySelector('#itemDropControls')])if(node)settingsBody.append(node);
 const modes=[['start','Explore at your own pace.','<path d="m4 9 8-4 8 4 8-4v18l-8 4-8-4-8 4V9Zm8-4v18m8-14v18"/><circle cx="20" cy="13" r="2.5"/>'],['openMultiplayer','Share the adventure with a friend.','<circle cx="11" cy="11" r="4"/><path d="M3 26v-3a8 8 0 0 1 16 0v3M21 7a4 4 0 0 1 0 8m2 4a7 7 0 0 1 6 7"/>'],['openArena','Step into the arena.','<path d="m6 4 8 6-3 3 15 15M4 6l6 8 3-3m13-7-8 6 3 3L6 28m22-22-6 8-3-3M4 24l4 4m16-4 4 4"/>']];
 for(const [id,description,body] of modes){const b=document.querySelector('#'+id),label=document.createElement('span'),sub=document.createElement('span');label.id=id+'MenuLabel';label.className='menu-mode-label';label.textContent=({start:'Single Potato',openMultiplayer:'Multi-Potatoes',openArena:'Arena PvP'})[id];sub.id=id+'MenuDescription';sub.className='menu-mode-description';sub.textContent=description;b.textContent='';const graphic=document.createElement('span');graphic.className='menu-mode-icon';graphic.innerHTML=icon(body);b.append(graphic,label,sub);b.setAttribute('aria-labelledby',label.id);b.setAttribute('aria-describedby',sub.id);b.classList.add('menu-mode');}
 const footer=document.createElement('footer');footer.className='menu-footer';footer.append(utility,settings);panel.append(footer);
 const style=document.createElement('style');style.id='modernMenuStyle';style.textContent=`
html[data-ui-theme] :is(#intro,#multiplayerMenu){padding:76px 24px 30px;background:radial-gradient(ellipse at 16% 12%,color-mix(in srgb,var(--ui-accent) 12%,transparent),transparent 58%),var(--ui-veil);backdrop-filter:blur(10px);align-items:safe center;justify-items:center;overflow:auto}
html[data-ui-theme] #intro .title-panel{width:min(980px,100%);padding:clamp(24px,4vw,48px);border-radius:28px;border:1px solid color-mix(in srgb,var(--ui-edge) 40%,transparent);background:var(--ui-panel);box-shadow:0 24px 75px var(--ui-shadow);text-align:left}
#intro .menu-heading{display:grid;grid-template-columns:64px 1fr;column-gap:20px;align-items:center}
#intro .menu-mark{grid-row:1/3;width:64px;height:74px;border-radius:22px;background:var(--ui-raised);color:var(--ui-accent);display:grid;place-items:center}
#intro .menu-mark svg{width:46px;height:46px}
html[data-ui-theme] #intro .game-title{font:750 clamp(28px,4.7vw,47px)/1.05 'DM Sans',system-ui,sans-serif;letter-spacing:-.045em;margin:0;color:var(--ui-text);text-shadow:none}
html[data-ui-theme] #intro .game-subtitle{font:500 clamp(26px,4.4vw,44px)/1.1 'DM Sans',system-ui,sans-serif;letter-spacing:-.035em;text-transform:none;margin:2px 0 0;color:var(--ui-text)}
#intro .menu-intro{font-size:16px;line-height:1.6;margin:20px 0 30px;color:var(--ui-muted)}
#intro .title-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;gap:14px;margin:0}
html[data-ui-theme] #intro .menu-mode{min-width:0;min-height:180px;display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:8px;padding:22px;border:1px solid color-mix(in srgb,var(--ui-edge) 50%,transparent);border-radius:18px;background:var(--ui-panel);color:var(--ui-text);box-shadow:none;text-shadow:none;font-family:'DM Sans',system-ui,sans-serif;transition:background-color .18s,border-color .18s,transform .18s}
html[data-ui-theme] #intro .menu-mode:first-child{background:var(--ui-accent);color:var(--ui-accentText);border-color:var(--ui-accent)}
#intro .menu-mode-icon{display:grid;place-items:center;width:38px;height:38px;margin-bottom:7px;color:var(--ui-accent)}
#intro .menu-mode:first-child .menu-mode-icon{color:inherit}
#intro .menu-mode-icon svg{width:32px;height:32px}
#intro .menu-mode-label{font-size:18px;line-height:1.3;font-weight:700}
#intro .menu-mode-description{font-size:14px;line-height:1.5;font-weight:400;color:var(--ui-muted)}
#intro .menu-mode:first-child .menu-mode-description{color:inherit}
html[data-ui-theme] #intro .menu-mode:hover{transform:translateY(-3px);border-color:var(--ui-accent);background:var(--ui-raised)}
html[data-ui-theme] #intro .menu-mode:first-child:hover{background:color-mix(in srgb,var(--ui-accent) 90%,var(--ui-panel));color:var(--ui-accentText)}
#intro .menu-footer{display:grid;gap:18px;margin-top:24px}
#intro .menu-utility{display:flex;gap:10px;flex-wrap:wrap}
html[data-ui-theme] #intro .menu-utility button,html[data-ui-theme] #intro .menu-setting-buttons button{min-height:44px;padding:10px 14px;font:500 14px/1.3 'DM Sans',system-ui,sans-serif;border:1px solid color-mix(in srgb,var(--ui-edge) 40%,transparent);border-radius:10px;background:var(--ui-raised);box-shadow:none;text-shadow:none}
html[data-ui-theme] #intro .menu-setting-buttons button[aria-pressed="true"]{background:var(--ui-accent);color:var(--ui-accentText);border-color:var(--ui-accent)}
#intro #menuSettings{border-top:1px solid color-mix(in srgb,var(--ui-edge) 35%,transparent);padding-top:16px;font-size:14px;color:var(--ui-text)}
#intro #menuSettings>summary{display:flex;align-items:center;gap:10px;min-height:36px;cursor:pointer;list-style:none;font-weight:600}
#intro #menuSettings>summary::-webkit-details-marker{display:none}
#intro #menuSettings>summary svg{width:21px;height:21px;color:var(--ui-muted)}
#intro .menu-chevron{margin-left:auto;width:8px;height:8px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);transition:transform .18s}
#intro #menuSettings[open] .menu-chevron{transform:rotate(225deg)}
#intro #menuSettingsBody{display:grid;gap:14px;padding-top:14px}
#intro .menu-setting-buttons{display:flex;gap:8px;flex-wrap:wrap}
html[data-ui-theme] #intro #menuSettingsBody :is(.title-controls,#themeOptions,#itemDropControls){width:100%;max-width:none;margin:0;padding:12px 14px;border:1px solid color-mix(in srgb,var(--ui-edge) 35%,transparent);border-radius:12px;background:var(--ui-panel);font-size:14px;text-align:left}
#intro #menuSettingsBody summary{width:auto;margin:0;font-size:14px;padding:2px 0;line-height:1.5;text-align:left;cursor:pointer}
#intro .title-controls small{font-size:14px;line-height:1.8;margin-top:12px;color:var(--ui-muted)}
html[data-ui-theme] :is(#multiplayerMenu .multiplayer-panel,#singleWorldMenu .world-panel,#audioSettings .card,#civilizationPanel .card,#languagePicker .card,#potatoProfile .card,#lockPause .card,#worldRenameDialog .card,#worldDeleteDialog .card){border-radius:24px;border:1px solid color-mix(in srgb,var(--ui-edge) 45%,transparent);box-shadow:0 24px 75px var(--ui-shadow);padding:clamp(22px,4vw,38px)}
html[data-ui-theme] #multiplayerMenu .multiplayer-panel{width:min(880px,100%);background:var(--ui-panel);color:var(--ui-text)}
html[data-ui-theme] :is(#multiplayerMenu h1,#singleWorldMenu h1,#lockPause h1){font-family:'DM Sans',system-ui,sans-serif;font-weight:700;letter-spacing:-.045em;text-shadow:none;color:var(--ui-text);font-size:clamp(28px,4vw,40px);margin:0 0 24px}
#multiplayerMenu .multiplayer-options{border:0;gap:16px}
html[data-ui-theme] #multiplayerMenu .multiplayer-option{background:var(--ui-raised);border:1px solid color-mix(in srgb,var(--ui-edge) 35%,transparent);border-radius:18px;min-height:190px;padding:24px}
html[data-ui-theme] #multiplayerMenu .title-button{border-radius:12px;border:1px solid color-mix(in srgb,var(--ui-edge) 45%,transparent);background:var(--ui-raised);color:var(--ui-text);font:600 16px/1.35 'DM Sans',system-ui,sans-serif;min-height:48px;box-shadow:none;text-shadow:none;padding:13px 18px}
html[data-ui-theme] #multiplayerMenu :is(#createRoom,#joinRoom,#roomPlay){background:var(--ui-accent);color:var(--ui-accentText);border-color:var(--ui-accent)}
html[data-ui-theme] #multiplayerMenu .title-button:hover{background:var(--ui-hover)}
html[data-ui-theme] #multiplayerMenu :is(#createRoom,#joinRoom,#roomPlay):hover{background:color-mix(in srgb,var(--ui-accent) 90%,var(--ui-panel));color:var(--ui-accentText)}
html[data-ui-theme] #multiplayerMenu :is(p,label){color:var(--ui-muted);font-size:14px;line-height:1.6}
html[data-ui-theme] #multiplayerMenu #joinCode{border-radius:10px;min-height:48px;background:var(--ui-panel);color:var(--ui-text);border:1px solid var(--ui-edge)}
html[data-ui-theme] #multiplayerMenu .room-lobby{border:1px solid color-mix(in srgb,var(--ui-edge) 40%,transparent);border-radius:18px;background:var(--ui-raised);padding:24px}
html[data-ui-theme] #multiplayerMenu #roomCode{font-family:'DM Sans',system-ui,sans-serif;color:var(--ui-text);letter-spacing:.14em}
html[data-ui-theme] :is(#singleWorldMenu,#audioSettings,#worldRenameDialog,#worldDeleteDialog,#potatoProfile,#civilizationPanel,#languagePicker){padding:68px 16px 20px;overflow:auto}
html[data-ui-theme] #singleWorldMenu .world-row{border:1px solid color-mix(in srgb,var(--ui-edge) 35%,transparent);box-shadow:none;border-radius:14px;padding:18px}
html[data-ui-theme] :is(#singleWorldMenu,#audioSettings,#potatoProfile,#civilizationPanel,#languagePicker,#lockPause) button{border-radius:10px;min-height:44px}
html[data-ui-theme] #singleWorldMenu :is(#createWorld,.world-row button:first-of-type){background:var(--ui-accent);color:var(--ui-accentText);border-color:var(--ui-accent)}
html[data-ui-theme] #singleWorldMenu #createWorldForm{border-radius:14px;padding:16px;background:var(--ui-raised)}
html[data-ui-theme] :is(#newWorldName,#renameWorldName,#practiceHearts,#arenaFormat,#arenaKitChoice){border-radius:10px}
@media(max-width:650px){html[data-ui-theme] :is(#intro,#multiplayerMenu){padding:70px 16px 24px}html[data-ui-theme] #intro .title-panel{padding:24px;border-radius:22px}#intro .menu-heading{grid-template-columns:48px 1fr;column-gap:14px}#intro .menu-mark{width:48px;height:62px;border-radius:17px}#intro .menu-mark svg{width:36px;height:36px}#intro .title-actions{grid-template-columns:1fr;gap:10px}html[data-ui-theme] #intro .menu-mode{min-height:96px;display:grid;grid-template-columns:36px 1fr;gap:4px 14px;padding:17px}#intro .menu-mode-icon{grid-row:1/3;margin:0}#intro .menu-intro{margin:18px 0 24px}#intro .menu-mode-label{font-size:17px}#multiplayerMenu .multiplayer-options{grid-template-columns:1fr}#multiplayerMenu .multiplayer-option{min-height:140px!important;padding:20px!important}}
@media(prefers-reduced-motion:reduce){#intro .menu-mode,#intro .menu-chevron{transition:none!important}#intro .menu-mode:hover{transform:none!important}}
`;
 document.head.append(style);
}
