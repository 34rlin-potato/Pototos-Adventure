import {readFile,writeFile} from 'node:fs/promises';
const page=new URL('../dist/index.html',import.meta.url);let html=await readFile(page,'utf8');
for(const [name,file] of [['CIVILIZATION','civilizations'],['LANGUAGE','languages'],['WORLD_SAVE','world-saves'],['PLAINS_PLAYTEST','plains-playtest'],['STAMINA','stamina'],['AUDIO','audio'],['THEME','themes'],['ITEM_DROP','item-drops'],['MENU','menus'],['SKY_LAYOUT','sky-layout'],['LAKE','lakes'],['FIELD_BOSS','field-bosses']]){const start='// BEGIN '+name+' MODULE\n',end='// END '+name+' MODULE',a=html.indexOf(start),b=html.indexOf(end,a);if(a<0||b<0)throw Error('Missing module marker: '+name);html=html.slice(0,a)+start+await readFile(new URL('../src/'+file+'.js',import.meta.url),'utf8')+'\n'+html.slice(b);}
await writeFile(page,html);
