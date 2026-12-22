// The browser's database, for careers. Two stores: 'data' holds the saves, 'meta' a small card for each,
// so checking for a newer copy or adding up sizes never reads a whole career.
const NAME='raplab',VERSION=1;
export async function openDb(factory=globalThis.indexedDB,{timeout=5000}={}){
  if(!factory)return null;
  const db=await new Promise((ok,no)=>{
    let late=false;const timer=setTimeout(()=>{late=true;no(new Error('The browser\'s database did not open.'));},timeout),r=factory.open(NAME,VERSION);
    r.onupgradeneeded=()=>{const d=r.result;for(const s of ['meta','data'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s);};
    r.onsuccess=()=>{clearTimeout(timer);if(late)r.result.close();else ok(r.result);};r.onerror=()=>{clearTimeout(timer);no(r.error);};});
  db.onversionchange=()=>db.close();
  // Runs work in one transaction. It resolves only when the browser says the whole thing is committed.
  const run=(mode,work)=>new Promise((ok,no)=>{
    let tx,out,failure=null;try{tx=db.transaction(['meta','data'],mode);}catch(e){no(e);return;}
    tx.oncomplete=()=>ok(out);tx.onabort=()=>no(failure??tx.error??new Error('The save was cancelled.'));
    const stop=e=>{failure=e;try{tx.abort();}catch{no(e);}};
    try{work(tx.objectStore('meta'),tx.objectStore('data'),v=>{out=v;},stop,tx);}catch(e){stop(e);}
  });
  return {
    // check(meta) returns why this save must not land, or null. It reads and writes in the same transaction,
    // so no other tab can slip a save in between.
    put:(id,data,meta,check=()=>null)=>run('readwrite',(m,d,_,stop)=>{const r=m.get(id);r.onsuccess=()=>{try{const why=check(r.result??null);if(why)throw Object.assign(new Error(why),{conflict:true});m.put(meta,id);d.put(data,id);}catch(e){stop(e);}};}),
    // An ordinary save. It reads nothing first and is committed at once, so it lands even if the page is closing.
    putNow:(id,data,meta)=>run('readwrite',(m,d,_,stop,tx)=>{m.put(meta,id);d.put(data,id);tx.commit?.();}),
    remove:id=>run('readwrite',(m,d)=>{m.delete(id);d.delete(id);}),
    data:id=>run('readonly',(m,d,done)=>{const r=d.get(id);r.onsuccess=()=>done(r.result);}),
    metas:()=>run('readonly',(m,d,done)=>{const keys=m.getAllKeys(),all=m.getAll();all.onsuccess=()=>done(Object.fromEntries(keys.result.map((k,i)=>[k,all.result[i]])));}),
    close:()=>db.close()
  };
}
