// Puts a finished draft of a career in place of the live one.
export function publish(state,draft){
  // Preserve references to existing songs, contracts and sessions held by the rest of the game.
  const merge=(old,next)=>{
    if(old===next)return old;
    if(!next||typeof next!=='object'||!old||typeof old!=='object'||Array.isArray(old)!==Array.isArray(next))return next;
    if(Array.isArray(next)){const byId=new Map(old.filter(x=>x&&typeof x==='object'&&x.id!=null).map(x=>[x.id,x]));
      // Something without an id only takes the place of something else without one, or a move would overwrite its neighbour.
      const values=next.map((x,i)=>merge(x?.id!=null?byId.get(x.id):old[i]?.id==null?old[i]:undefined,x));old.splice(0,old.length,...values);return old;}
    for(const key of Object.keys(old))if(!(key in next))delete old[key];for(const [key,value] of Object.entries(next))old[key]=merge(old[key],value);return old;
  };merge(state,draft);
}
