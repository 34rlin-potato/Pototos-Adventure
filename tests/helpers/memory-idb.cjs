// Transactional request fixture: queue requests, isolate writes, commit only when requests finish.
const clone=v=>v===undefined?undefined:structuredClone(v),cmp=(a,b)=>a[0]-b[0]||String(a[1]).localeCompare(String(b[1]));
class MemoryIDB{
 constructor(){this.data={worlds:new Map(),snapshots:new Map()};this.failStore=null;this.snapshotReads=0;}
 transaction(names,mode){const db=this,state=Object.fromEntries(names.map(n=>[n,new Map([...db.data[n]].map(([k,v])=>[k,clone(v)]))]));let pending=0,aborted=false,finished=false;
 const tx={error:null,abort(){if(finished||aborted)return;aborted=true;setImmediate(()=>tx.onabort?.());},objectStore(name){return store(name);}};
 const check=()=>setImmediate(()=>{if(!pending&&!aborted&&!finished){finished=true;if(mode==='readwrite')for(const n of names)db.data[n]=state[n];tx.oncomplete?.();}});
 const request=fn=>{const r={};pending++;setImmediate(()=>{if(aborted){pending--;return;}try{r.result=fn();r.onsuccess?.();}catch(error){r.error=error;tx.error=error;r.onerror?.();tx.onerror?.();tx.abort();}pending--;check();});return r;};
 const write=(name,fn)=>request(()=>{if(db.failStore===name){const e=new Error('Disk quota exceeded');e.name='QuotaExceededError';throw e;}return fn();});
 const store=name=>({get(key){if(name==='snapshots')db.snapshotReads++;return request(()=>clone(state[name].get(key)));},add(value){return write(name,()=>{if(state[name].has(value.id))throw Error('duplicate');state[name].set(value.id,clone(value));return value.id;});},put(value){return write(name,()=>{state[name].set(value.id,clone(value));return value.id;});},delete(key){return write(name,()=>state[name].delete(key));},clear(){return write(name,()=>state[name].clear());},count(){return request(()=>state[name].size);},index(){return {openCursor(bound,direction){const rows=[...state[name].values()].sort((a,b)=>cmp([a.updatedAt,a.id],[b.updatedAt,b.id])*(direction==='prev'?-1:1)).filter(v=>!bound||cmp([v.updatedAt,v.id],bound.upper)<0);let i=0;const r={};const next=()=>{pending++;setImmediate(()=>{if(aborted){pending--;return;}r.result=i<rows.length?{value:clone(rows[i++]),continue:next}:null;try{r.onsuccess?.();}catch(e){tx.error=e;tx.abort();}pending--;check();});};next();return r;}};}});
 check();return tx;
 }
}
module.exports={MemoryIDB,IDBKeyRange:{upperBound:(upper,open)=>({upper,open})}};
