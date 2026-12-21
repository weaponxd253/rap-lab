// Approximate language helpers shared by released minigames and the lyric library.
export function syllables(text){
  return text.toLowerCase().replace(/[^a-z' -]/g,' ').split(/[\s-]+/).filter(Boolean).reduce((n,w)=>{
    w=w.replace(/'/g,'');if(!w)return n;
    const stem=w.replace(/(?<![cszxg]|sh|ch)es$/,'').replace(/(?<![td])ed$/,'').replace(/(?<![^aeiouy]l)e$/,'').replace(/^y/,'');
    const s=(stem.match(/[aeiouy]+/g)??[]).length;
    return n+Math.max(1,s);
  },0);
}
