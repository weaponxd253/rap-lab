// Careers and backups: open, download, restore or delete a career, and see how much room the saves take.
import * as C from './career.js';
import {$,el,fmt,money,artistName,toast} from './ui.js';
import * as Store from './storage.js';
export const sizeLabel=n=>n>=1e9?`${(n/1e9).toFixed(1)} GB`:n>=1e6?`${(n/1e6).toFixed(1)} MB`:`${Math.max(1,Math.round(n/1e3))} KB`;
export function download(id){
  const {name,text}=Store.backupOf(id),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
// The line under the menu. Quiet unless there is something to do.
export async function saveNotice(node){
  const u=await Store.usage(),unread=Store.status.unreadable.length;
  const text=Store.status.kind==='closed'||Store.status.problem?Store.status.problem:unread?`${unread} career${unread===1?'':'s'} couldn't be read. Nothing was deleted.`
    :u.nearly?`This browser is nearly out of room for saves (${Math.round(u.share*100)}%). Download a backup of the careers you care about.`:'Everything saves in this browser. Download a backup to keep a copy.';
  node.textContent=text;node.classList.toggle('warn',text===Store.status.problem||!!unread||u.nearly);
}
const PARTS=[['discography','Your songs'],['lyrics','Lyrics'],['rivals','Rivals'],['money','Money records'],['world','Everything else']];
export async function openSaves({onOpen,onChange}){
  const d=$('careers'),u=await Store.usage(),again=()=>{onChange();void openSaves({onOpen,onChange});};
  const row=c=>{const s=u.careers.find(x=>x.id===c.artistId),name=artistName(c.build);
    return el('li',{},el('button',{class:'career-row',type:'button',onclick:()=>{d.close();onOpen(c.artistId);}},el('strong',{text:name}),
        el('span',{text:c.ended?c.legacy?.dimensions?`${c.legacy.greatness} · ${c.legacy.title}`:`${c.legacy?.tier??'Retired'} · legacy ${c.legacy?.score??'—'}`:`${C.dateLabel(c)} · ${fmt(c.fans)} fans · ${money(c.cash)}`}),el('span',{text:`${s.songs} song${s.songs===1?'':'s'} · ${sizeLabel(s.total)}`})),
      el('button',{class:'ghost-button',type:'button','aria-label':`Download a backup of ${name}'s career`,text:'Back up',onclick:()=>{download(c.artistId);toast('Backup downloaded.');}}),
      el('button',{class:'ghost-button',type:'button','aria-label':`Delete ${name}'s career`,text:'Delete',onclick:async()=>{
        if(!confirm(`Delete ${name}'s career? This can't be undone. If you might want it back, download a backup first.`))return;
        try{await Store.deleteCareer(c.artistId);}catch(e){toast(`Could not delete it: ${e.message}`);}again();}}));};
  const file=el('input',{type:'file',accept:'.json,application/json',id:'backup-file',hidden:true,'aria-label':'Choose a backup file',onchange:async()=>{
    const f=file.files[0];file.value='';if(!f)return;
    try{const {state,savedAt}=Store.openBackup(await f.text()),name=artistName(state.build),here=Store.careers[state.artistId];
      if(here&&!confirm(`${name}'s career is already here, at ${C.dateLabel(here)}. Replace it with the backup from ${new Date(savedAt).toLocaleDateString()}, at ${C.dateLabel(state)}?`))return;
      await Store.restore(state);toast(`${name}'s career is back.`);again();
    }catch(e){toast(e.message);}}});
  const total=k=>u.careers.reduce((n,c)=>n+c[k],0);
  d.replaceChildren(...[el('div',{class:'modal-head'},el('h2',{text:'Careers and backups'}),el('button',{class:'ghost-button',type:'button',text:'Close',onclick:()=>d.close()})),
    Store.status.problem?el('p',{class:'warn',text:Store.status.problem}):null,
    Store.status.unreadable.length?el('p',{class:'warn',text:`${Store.status.unreadable.length} saved career${Store.status.unreadable.length===1?'':'s'} couldn't be read. Nothing was deleted. A backup can replace it.`}):null,
    u.careers.length?el('ul',{class:'career-list'},...Store.byRecent().map(row)):el('p',{class:'muted',text:'No careers here yet.'}),
    el('div',{class:'save-room'},el('div',{class:'save-tools'},el('button',{class:'ghost-button',type:'button',text:'Load a backup',onclick:()=>file.click()}),file,
        u.kept===false?el('button',{class:'ghost-button',type:'button',text:'Ask the browser to keep saves',onclick:async()=>{toast(await Store.keepSaves()?'The browser will keep your saves.':'The browser said no. A backup is the safest copy.');again();}}):null),
      u.total?el('details',{},el('summary',{text:`${sizeLabel(u.total)} of careers${u.nearly?` · ${Math.round(u.share*100)}% of this browser's room is used`:''}`}),
        el('dl',{class:'save-parts'},...PARTS.map(([k,label])=>el('div',{},el('dt',{text:label}),el('dd',{text:sizeLabel(total(k))}))),
          el('div',{},el('dt',{text:'Room in this browser'}),el('dd',{text:u.quota?sizeLabel(u.quota):'Unknown'})))):null,
      u.nearly?el('p',{class:'warn',text:'Saves may stop soon. Back up your careers, then delete ones you no longer play.'}):null,
      el('p',{class:'muted',text:'A backup holds the whole career: every lyric, song profile and result. Clearing this browser\'s data deletes the saves here, but not a backup.'}))].filter(Boolean));
  if(!d.open)d.showModal();
}
