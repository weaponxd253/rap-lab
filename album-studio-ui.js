// The album studio, drawn: the workstation, the songs you have, the running order on the desk and what it adds up to.
// album-studio.js makes every decision. Everything a drag can do, a button and the keyboard can do too.
import {el} from './ui.js';
import * as Album from './album-studio.js';
import * as C from './career.js';
import {artistryArt,plate} from './artistry-art.js';
import {PROJECT_TYPES,projectType,TRACK_ROLES,INTERLUDES,MAX_INTERLUDES} from './artistry-data.js';
import {PRODUCERS,producerDefinition} from './producer-data.js';
import {dnaOf} from './song-dna.js';
const roleOf=id=>TRACK_ROLES.find(r=>r.id===id);
const pad=n=>String(n).padStart(2,'0');

// Energy and feeling across the running order. One scale, two lines, and a table for anyone who can't see them.
export function arcChart(line){
  const ns='http://www.w3.org/2000/svg',w=320,h=132,l=30,r=10,t=10,b=24,x=i=>line.length<2?(w+l-r)/2:l+i*(w-l-r)/(line.length-1),y=v=>t+(100-v)/100*(h-t-b);
  const s=(tag,props,...kids)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(props))n.setAttribute(k,v);n.append(...kids);return n;};
  const svg=s('svg',{viewBox:`0 0 ${w} ${h}`,class:'arc-chart',role:'img','aria-label':`Energy and feeling over ${line.length} tracks. The table below has the numbers.`});
  for(const [v,label]of [[100,'High'],[50,''],[0,'Low']]){svg.append(s('line',{x1:l,x2:w-r,y1:y(v),y2:y(v),class:'arc-grid'}));if(label)svg.append(s('text',{x:l-6,y:y(v)+3.5,class:'arc-label','text-anchor':'end'},label));}
  const tip=el('p',{class:'arc-tip',text:'Point at a track to read it.'}),rule=s('line',{y1:t,y2:h-b,x1:-9,x2:-9,class:'arc-rule'});svg.append(rule);
  for(const key of ['emotion','energy']){if(line.length>1)svg.append(s('polyline',{points:line.map((p,i)=>`${x(i)},${y(p[key])}`).join(' '),class:`arc-line ${key}`}));
    line.forEach((p,i)=>svg.append(p.kind==='interlude'?s('rect',{x:x(i)-3.5,y:y(p[key])-3.5,width:7,height:7,class:`arc-dot ${key}`}):s('circle',{cx:x(i),cy:y(p[key]),r:4,class:`arc-dot ${key}`})));}
  line.forEach((p,i)=>{if(line.length<=12||i%2===0)svg.append(s('text',{x:x(i),y:h-7,class:'arc-label','text-anchor':'middle'},String(i+1)));
    const hit=s('rect',{x:x(i)-(w-l-r)/Math.max(1,line.length-1)/2,y:0,width:(w-l-r)/Math.max(1,line.length-1),height:h,fill:'transparent'});
    hit.onpointerenter=()=>{rule.setAttribute('x1',x(i));rule.setAttribute('x2',x(i));tip.textContent=`${i+1}. ${p.title}: energy ${p.energy}, feeling ${p.emotion}`;};svg.append(hit);});
  return el('figure',{class:'arc'},el('figcaption',{},el('strong',{text:'Energy through the project'}),el('span',{class:'arc-key energy',text:'Energy'}),el('span',{class:'arc-key emotion',text:'Feeling'})),svg,tip,
    el('details',{class:'arc-table'},el('summary',{text:'Show the numbers'}),el('table',{},el('thead',{},el('tr',{},...['Track','Energy','Feeling'].map(x=>el('th',{scope:'col',text:x})))),el('tbody',{},...line.map((p,i)=>el('tr',{},el('td',{text:`${i+1}. ${p.title}`}),el('td',{text:String(p.energy)}),el('td',{text:String(p.emotion)})))))));
}
export function cohesionBlock(report,{open=true}={}){
  return el('section',{class:'cohesion','aria-label':'Project cohesion'},
    el('div',{class:'cohesion-head'},artistryArt('cohesion',report.tier.art,{className:'cohesion-badge'}),el('div',{},el('span',{class:'eyebrow',text:'PROJECT COHESION'}),el('b',{class:'cohesion-score',text:`${report.score}%`}),el('strong',{text:report.tier.label}))),
    el('details',{open},el('summary',{text:'What it is made of'}),el('ul',{class:'cohesion-parts'},...report.parts.map(p=>el('li',{},el('span',{text:p.label}),el('small',{text:`${p.weight}%`}),el('div',{class:'track','aria-hidden':'true'},el('i',{style:{width:`${p.score}%`}})),el('b',{text:String(p.score)}))))));
}

export function renderAlbumStudio({state,view,root,onAction,onRender,onRelease,onRollout,onSong,onGo}){
  const p=view.id!=null?Album.project(state,view.id):null;
  // The page is rebuilt after each change: keep the place and the focus.
  const scroll=[...root.querySelectorAll('[data-scroll]')].map(n=>[n.dataset.scroll,n.scrollTop]),focus=document.activeElement?.dataset?.focus;
  root.replaceChildren(...(p?.status==='draft'?desk():shelf()).filter(Boolean));root.toggleAttribute('aria-busy',!!view.pending);
  for(const [k,n]of scroll){const at=root.querySelector(`[data-scroll="${k}"]`);if(at)at.scrollTop=n;}
  const want=view.focus??focus;view.focus=null;if(want)root.querySelector(`[data-focus="${CSS.escape(want)}"]`)?.focus({preventScroll:!view.reveal});

  function button(text,onclick,props={}){return el('button',{type:'button',class:'ghost-button',...props,disabled:!!view.pending||!!props.disabled,onclick,text});}
  function shelf(){
    const drafts=Album.drafts(state),start=Album.suggest(state);view.type??=start.type;
    return [el('div',{class:'as-shelf','data-scroll':'shelf'},
      drafts.length?el('h2',{text:'Unfinished projects'}):null,
      drafts.length?el('ul',{class:'as-drafts'},...drafts.map(d=>{const r=Album.evaluate(state,d);return el('li',{},el('button',{type:'button',class:'as-draft',onclick:()=>{view.id=d.id;onRender();}},artistryArt('cohesion',r?.tier.art??0),el('span',{},el('strong',{text:d.title||'Untitled project'}),el('small',{text:`${projectType(d.type).label} · ${d.items.filter(i=>i.kind==='song').length} songs${r?` · cohesion ${r.score}%`:''}`}))),
        button('Delete',()=>{if(confirm(`Delete the draft "${d.title||'Untitled project'}"? The songs stay.`))onAction(copy=>Album.remove(copy,d.id));}));})):null,
      start.songIds.length||!drafts.length?suggestion(start):null,
      el('h2',{text:'Or start from scratch'}),
      el('div',{class:'as-types',role:'radiogroup','aria-label':'Project type'},...PROJECT_TYPES.map(t=>el('button',{type:'button',role:'radio','aria-checked':String(view.type===t.id),class:'as-type',onclick:()=>{view.type=t.id;onRender();},'data-focus':`type-${t.id}`},el('strong',{text:t.label}),el('span',{text:t.blurb}),el('small',{text:`${t.min} to ${t.max} songs${t.catalogue?' already out':''}${!t.partner&&Album.suggestFor(state,t.id).length<t.min?` · you have ${Album.suggestFor(state,t.id).length}`:''}${t.commit||t.catalogue?'':' · doesn\'t count toward a label deal'}`})))),
      button('Open the desk',()=>onAction(copy=>Album.create(copy,{type:view.type}),made=>{view.id=made.id;}),{class:'ghost-button as-start'}))];
  }
  // One clear way in: the songs you have, in an order to argue with, or what it takes to get there.
  function suggestion(s){
    const label=projectType(s.type).label,name=/^EP$/.test(label)?'EP':label.toLowerCase(),plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
    if(!s.songIds.length){const next=s.written?['Record at the mic','mic']:['Write at the notebook','notebook'];
      return el('section',{class:'as-suggest'},el('span',{class:'eyebrow',text:'START HERE'}),el('h2',{text:`${plural(s.need,'more recorded song')} for an EP`}),el('div',{class:'as-have',role:'img','aria-label':`${s.have} of ${s.have+s.need} songs ready`},...Array.from({length:s.have+s.need},(_,i)=>el('i',{class:i<s.have?'on':''}))),
        el('p',{text:`You have ${s.have} of ${s.have+s.need} ready.${s.written?` ${plural(s.written,'written song')} ${s.written===1?'is':'are'} waiting to be recorded.`:''}`}),button(next[0],()=>onGo(next[1]),{class:'cta'}));}
    return el('section',{class:'as-suggest'},el('span',{class:'eyebrow',text:'START HERE'}),el('h2',{text:`Your songs make ${/^[AEIOU]/.test(label)?'an':'a'} ${name}`}),
      el('ol',{class:'as-preview'},...s.songIds.map(id=>state.songs.find(x=>x.id===id)).map((x,i)=>el('li',{},el('b',{text:pad(i+1)}),el('span',{text:x.title}),el('small',{text:`${C.songType(x).label} · ${x.quality}`})))),
      el('p',{text:`A first order to work from. Move the tracks around to raise its cohesion.${s.more>0?` ${plural(s.more,'more song')} would make a full album.`:''}`}),
      button('Put these on the desk',()=>onAction(copy=>Album.startSuggested(copy),made=>{view.id=made.id;}),{class:'cta'}));
  }
  function desk(){
    const t=projectType(p.type),report=Album.evaluate(state,p),tracks=report?.tracks??Album.tracksOf(state,p),pool=Album.catalogue(state,p),why=Album.releaseBlocked(state,p),missing=Album.contentBlocked(state,p),songs=p.items.filter(i=>i.kind==='song').length,act=(fn,after)=>onAction(copy=>fn(copy),after);
    const field=(label,control)=>el('label',{class:'as-field'},el('span',{text:label}),control);
    const select=(label,value,items,change)=>field(label,el('select',{'aria-label':label,'data-focus':label,disabled:!!view.pending,onchange:e=>change(e.target.value)},...items.map(([id,text])=>el('option',{value:id,text,selected:id===(value??'')}))));
    const setup=el('div',{class:'as-setup'},
      field('Title',el('input',{type:'text',maxlength:60,value:p.title,placeholder:'Untitled project','data-focus':'title',disabled:!!view.pending,onchange:e=>act(c=>Album.update(c,p.id,{title:e.target.value}))})),
      select('Project type',p.type,PROJECT_TYPES.map(x=>[x.id,x.label]),v=>act(c=>Album.update(c,p.id,{type:v}))),
      select('Shape',p.vision,[['focused','One clear sound'],['diverse','A wide range, on purpose']],v=>act(c=>Album.update(c,p.id,{vision:v}))),
      t.partner?select('Made with',p.partner,[['','Choose a producer'],...PRODUCERS.filter(x=>state.songs.some(s=>s.beat?.producer===x.id)).map(x=>[x.id,x.name])],v=>act(c=>Album.update(c,p.id,{partner:v}))):null);
    const songCard=s=>{const d=dnaOf(state,s);return el('li',{class:'as-song'},el('button',{type:'button',class:'as-add','data-drag-song':s.id,'data-focus':`add-${s.id}`,disabled:!!view.pending||songs>=t.max,'aria-label':`Add "${s.title}"`,onclick:()=>{if(!view.dragged)act(c=>Album.addSong(c,p.id,s.id),()=>{view.focus=`track-${s.id}`;});}},
      el('strong',{text:s.title}),el('small',{text:`${C.songType(s).label} · quality ${s.quality}${s.status==='released'?' · already out':''}`}),el('small',{text:`Energy ${d.energy} · feeling ${d.emotional}`})),el('button',{type:'button',class:'link-button',text:'Song DNA',onclick:()=>onSong(s.id)}));};
    const row=(item,i)=>{const x=tracks.find(k=>k.index===i),role=roleOf(x?.role??(item.kind==='interlude'?'interlude':'story')),song=item.kind==='song'?state.songs.find(s=>s.id===item.songId):null,key=song?`track-${song.id}`:`track-${item.id}`,edge=song&&['opener','closer'].includes(role.id);
      const shift=n=>act(c=>Album.move(c,p.id,i,i+n),()=>{view.focus=key;view.reveal=true;});
      return el('li',{class:`as-track${song&&p.singles.includes(song.id)?' is-single':''}`,'data-row':i},
        el('button',{type:'button',class:'as-plate',style:plate(role.art),'data-drag-row':i,'data-focus':key,disabled:!!view.pending,'aria-label':`Track ${i+1}, ${x?.title}, ${role.label}. Use the up and down arrows to move it.`,
          onkeydown:e=>{const n={ArrowUp:-1,ArrowDown:1}[e.key];if(n&&i+n>=0&&i+n<p.items.length){e.preventDefault();shift(n);}else if(['Delete','Backspace'].includes(e.key)){e.preventDefault();act(c=>Album.removeItem(c,p.id,i));}}},
          el('span',{class:'as-number',text:pad(i+1)}),el('span',{class:'as-name'},el('strong',{text:x?.title??'Unknown'}),el('small',{text:song?`${role.label}${song.status==='released'&&!t.catalogue?' · out now':''}`:'Interlude'}))),
        el('div',{class:'as-tools'},button('↑',()=>shift(-1),{'aria-label':`Move ${x?.title} earlier`,title:'Earlier',disabled:i===0}),button('↓',()=>shift(1),{'aria-label':`Move ${x?.title} later`,title:'Later',disabled:i===p.items.length-1}),
          song&&song.status==='recorded'&&!t.catalogue?button('★',()=>act(c=>Album.toggleSingle(c,p.id,song.id)),{'aria-pressed':String(p.singles.includes(song.id)),'aria-label':`Promote ${x?.title} as a single`,title:'Promote as a single'}):null,
          button('×',()=>act(c=>Album.removeItem(c,p.id,i)),{'aria-label':`Take ${x?.title} off`,title:'Take it off'}),
          song&&!edge?el('select',{class:'as-role','aria-label':`Role of ${x?.title}`,'data-focus':`role-${song.id}`,disabled:!!view.pending,onchange:e=>act(c=>Album.setRole(c,p.id,i,e.target.value))},el('option',{value:'',text:'Auto role',selected:!item.role}),...TRACK_ROLES.filter(r=>!['opener','closer','interlude'].includes(r.id)).map(r=>el('option',{value:r.id,text:r.label,selected:item.role===r.id}))):null));};
    const list=el('ol',{class:'as-list','aria-label':'Running order'},...p.items.map(row));
    const left=el('aside',{class:'as-pool','data-scroll':'pool','aria-label':'Your songs'},el('h2',{text:t.catalogue?'Your catalog':'Your songs'}),el('p',{class:'as-help',text:'Drag a song to the desk, or press it to add it to the end.'}),
      pool.length?el('ul',{},...pool.map(songCard)):el('p',{class:'as-help',text:t.catalogue?'A compilation needs songs that have been out for a year.':songs?'Every song you have is on the desk.':'Nothing recorded yet. Write at the notebook, record at the mic, then come back.'}),
      el('h2',{text:'Interludes'}),el('div',{class:'as-interludes'},...INTERLUDES.map(x=>button(`+ ${x.label}`,()=>act(c=>Album.addInterlude(c,p.id,x.id)),{disabled:p.items.filter(i=>i.kind==='interlude').length>=MAX_INTERLUDES}))));
    const middle=el('main',{class:'as-desk','data-scroll':'desk'},setup,
      p.items.length?list:el('div',{class:'as-empty'},el('p',{text:'The desk is clear. Put the first song down, or start from an order to work on.'}),Album.suggestFor(state,p.type).length?button('Suggest a first order',()=>act(c=>Album.fill(c,p.id)),{class:'cta'}):null),
      el('div',{class:'as-under'},el('span',{class:'as-needs',role:'status',text:missing?`Still needed · ${missing}`:'✓ Ready to come out'}),el('span',{text:`${songs} of ${t.sweet[0]} to ${t.sweet[1]} songs is the sweet spot`}),button('Reset sequence',()=>act(c=>Album.reset(c,p.id)),{disabled:!p.items.length})));
    const right=el('aside',{class:'as-report','data-scroll':'report','aria-label':'Project review'},
      report?cohesionBlock(report,{open:view.partsOpen??true}):el('p',{class:'as-help',text:'Cohesion appears once there is a song on the desk.'}),
      report?arcChart(report.line):null,
      report&&songs>=3?el('p',{class:'as-arc',text:report.arc?.label??'Still finding a shape'}):null,
      report?.notes.length?el('ul',{class:'as-notes'},...report.notes.map(n=>el('li',{text:n}))):null,
      el('p',{class:'as-help',text:t.blurb+(p.partner?` ${producerDefinition(p.partner)?.short} made ${tracks.filter(x=>x.producer===p.partner).length} of these.`:'')}),
      el('button',{type:'button',class:'cta',disabled:!!why||!!view.pending,onclick:()=>onRelease(p.id),text:'Release the project'}),Album.rolling(state,p)?null:button('Roll it out, or surprise them',()=>onRollout(p.id),{disabled:!songs}),why?el('p',{class:'as-help',text:why}):el('p',{class:'as-help',text:t.commit?'Uses your release action. Counts toward an album deal.':'Uses your release action. Doesn\'t count toward an album deal.'}),
      button('All projects',()=>{view.id=null;onRender();}));
    dragging(list,middle,left);
    return [left,middle,right];
  }
  // Pointer dragging for mouse, pen and touch. A touch has to start sideways or hold still, so the page can still scroll.
  function dragging(list,desk,pool){
    const start=(node,from,payload)=>{node.addEventListener('pointerdown',e=>{
      if(e.button||view.pending)return;const x0=e.clientX,y0=e.clientY,touch=e.pointerType==='touch';let live=false,ghost=null,at=null,hold=null;
      const marker=el('li',{class:'as-drop','aria-hidden':'true'});
      const begin=ev=>{live=true;clearTimeout(hold);view.dragged=true;try{node.setPointerCapture(e.pointerId);}catch{}ghost=node.cloneNode(true);ghost.classList.add('as-ghost');ghost.style.width=`${node.offsetWidth}px`;ghost.style.height=`${node.offsetHeight}px`;ghost.setAttribute('aria-hidden','true');ghost.removeAttribute('data-focus');root.append(ghost);node.classList.add('is-dragging');follow(ev);};
      const follow=ev=>{const base=root.getBoundingClientRect();ghost.style.transform=`translate(${ev.clientX-base.left-node.offsetWidth/2}px,${ev.clientY-base.top-node.offsetHeight/2}px)`;
        const box=desk.getBoundingClientRect(),over=ev.clientX>box.left&&ev.clientX<box.right&&ev.clientY>box.top-40&&ev.clientY<box.bottom+40;at=null;marker.remove();if(!over)return;
        if(ev.clientY>box.bottom-50)desk.scrollTop+=12;else if(ev.clientY<box.top+50)desk.scrollTop-=12;
        const rows=[...list.querySelectorAll('[data-row]')];let i=rows.findIndex(r=>{const b=r.querySelector('.as-plate').getBoundingClientRect();return ev.clientY<b.top+b.height/2;});if(i<0)i=rows.length;at=i;if(list.isConnected)list.insertBefore(marker,rows[i]??null);};
      const move=ev=>{if(ev.pointerId!==e.pointerId)return;if(!live){const dx=Math.abs(ev.clientX-x0),dy=Math.abs(ev.clientY-y0);if(touch){if(dy>8||dx>8&&dy>dx)return end();if(dx<10)return;}else if(dx+dy<6)return;begin(ev);}else{ev.preventDefault();follow(ev);}};
      const block=ev=>{if(live)ev.preventDefault();};
      const end=ev=>{clearTimeout(hold);removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',cancel);removeEventListener('touchmove',block);marker.remove();ghost?.remove();node.classList.remove('is-dragging');
        if(live){setTimeout(()=>{view.dragged=false;},0);if(ev?.type==='pointerup'&&at!=null)drop(payload,from,at);}};
      const cancel=()=>{at=null;end();};
      if(touch)hold=setTimeout(()=>begin(e),260);
      addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',cancel);addEventListener('touchmove',block,{passive:false});});};
    const drop=(songId,from,at)=>{if(from==null)onAction(c=>Album.addSong(c,p.id,songId,at),()=>{view.focus=`track-${songId}`;});else{const to=at>from?at-1:at;if(to!==from)onAction(c=>Album.move(c,p.id,from,to));}};
    for(const n of list.querySelectorAll('[data-drag-row]'))start(n,Number(n.dataset.dragRow),null);
    for(const n of pool.querySelectorAll('[data-drag-song]'))start(n,null,Number(n.dataset.dragSong));
  }
}
