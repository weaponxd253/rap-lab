// Inside the shops (shops.js has the rules). The mirror and the clothes cards are the wardrobe's own, so a piece looks the same in both.
import {el} from './ui.js';
import * as W from './wardrobe.js';
import * as S from './shops.js';
import {renderWardrobe,fresh as freshMirror} from './wardrobe-ui.js';

const usd=n=>`$${n.toLocaleString('en-US')}`;
export const fresh=()=>({at:null,said:null,metal:'silver',words:'',occasion:'performance',mirror:freshMirror()});
const icon=n=>`assets/fashion/icons/${n}.webp`;
const cost='1 action · 5 energy';

// ---------- the street ----------
export function renderStreet({state,open}){
  return el('ul',{class:'sh-street'},...Object.entries(S.SHOPS).map(([id,s])=>{
    const n=S.shelf(state,id).length,o=S.offer(state,id),ready=id==='jeweler'&&S.orderReady(state),word=ready?'Your chain is ready':o?(o.off===1?'Something for you':'An offer this month'):n?`${n} to look at`:id==='barber'?'Walk in any time':id==='studio'?'By appointment':'Nothing new this season';
    return el('li',{},el('button',{type:'button',class:'sh-card','data-shop':id,onclick:()=>open(id)},el('img',{src:`assets/fashion/shops/${id}.webp`,alt:'',loading:'lazy'}),
      el('span',{class:'sh-card-words'},el('strong',{text:s.label}),el('span',{class:'muted',text:s.kind}),el('span',{class:ready||o?'sh-hot':'',text:word}))));}));
}

// ---------- one shop ----------
export function renderShop({state,view,act,face,onRender}){
  const id=view.at,s=S.SHOPS[id],k=s.keeper,known=S.standing(state,id),set=c=>{Object.assign(view,c);onRender();},m=view.mirror;
  const topic=S.topic(state,id),shut=S.talkBlocked(state,id);
  const scene=el('section',{class:'sh-scene',style:{backgroundImage:`url("assets/fashion/shops/${id}.webp")`},'aria-label':s.kind},
    el('div',{class:'sh-sign'},el('strong',{text:s.kind}),el('span',{text:s.line})),
    k?face(k.portraits,view.said?view.said.pleased?'pleased':'skeptical':'neutral','sh-face'):null);
  const talk=k?el('section',{class:'sh-talk','aria-live':'polite'},el('div',{},el('strong',{text:k.name}),el('span',{class:'muted',text:` · ${k.title} · ${S.standingWord(known)}${S.discount(state,id)?` · ${Math.round(S.discount(state,id)*100)}% off for you`:''}`})),
    el('p',{text:view.said?`“${view.said.back}”`:shut?'“Good to see you. Look around.”':`“${topic.ask}”`}),view.said?.tip?el('p',{class:'sh-tip',text:`“${view.said.tip}”`}):null,
    shut?null:el('div',{class:'sh-answers'},...topic.say.map((a,i)=>el('button',{type:'button',class:'ghost-button',text:a.text,onclick:()=>act(()=>S.talk(state,id,i),r=>{view.said=r;return null;})})))):null;
  const o=S.offer(state,id),ox=o&&W.item(o.id),mirror=side=>renderWardrobe({state,view:m,onRender,act:(run,done)=>act(run,done),side});
  const btn=(text,sub,run,why,cls='')=>el('button',{type:'button',class:`choice small ${cls}`,disabled:!!why,onclick:run},el('span',{class:'wd-words'},el('strong',{text}),el('span',{text:why??sub})));

  function shelves({card}){
    const list=S.shelf(state,id).sort((a,b)=>(a.id===o?.id?-1:0)-(b.id===o?.id?-1:0)||b.from-a.from),mine=W.ITEMS.filter(x=>s.sells(x)&&W.owns(state,x.id)&&(m.open===x.id||W.outfit(state)[x.kind]?.id===x.id&&x.price)),kept=S.kept(state,id),coming=S.coming(state,id);
    return [o?el('p',{class:'sh-offer'},el('strong',{text:ox.name}),document.createTextNode(` · ${o.why}`)):null,
      list.length||mine.length?el('ul',{class:'wd-list'},...list.map(card),...mine.map(card)):el('p',{class:'muted',text:'You own everything they have this season. Come back when it changes.'}),
      ...coming.map(x=>el('p',{class:'sh-later',text:`${x.item.name}: only in ${x.city} for now. It gets here in ${x.year}.`})),
      ...kept.map(()=>el('p',{class:'sh-later'},el('img',{class:'wd-icon',src:icon('locked'),alt:''}),document.createTextNode(k?`${k.name.split(' ')[0]} keeps something in the back for regulars.`:'There\'s something in the back for regulars. Keep buying here and they\'ll show you.'))),
      id==='jeweler'?made():null,el('p',{class:'muted',text:'Looking, trying on and buying cost no action and no energy.'})];
  }
  function made(){
    const w=S.order(state);
    if(w)return el('section',{class:'sh-made'},el('h3',{text:'Made for you'}),el('p',{text:`${S.METALS[w.metal].label}${w.engraving?`, engraved “${w.engraving}”`:''}. ${S.orderReady(state)?'It\'s ready.':'Marco needs until next month.'}`}),
      S.orderReady(state)?btn('Pick it up','Paid for already',()=>act(()=>S.collect(state),r=>{m.draft=W.withItem(W.outfit(state,m.occasion),r.item.id);m.open=r.item.id;return `${r.item.name}. It's yours.`;}),null,'primary'):null);
    const p=S.orderPrice(state,view.metal),input=el('input',{type:'text',maxlength:18,value:view.words,placeholder:'A few words, if you like','aria-label':'Engraving',oninput:e=>{view.words=e.target.value;}});
    return el('section',{class:'sh-made'},el('h3',{text:'Have a chain made'}),el('p',{class:'muted',text:'Sit down with Marco, choose the metal and what goes on the clasp. It takes him a month.'}),
      el('div',{class:'ng-seg wd-seg',role:'radiogroup','aria-label':'Metal'},...Object.entries(S.METALS).map(([mk,x])=>el('button',{type:'button',role:'radio','aria-checked':String(view.metal===mk),text:`${x.label} · ${usd(S.orderPrice(state,mk))}`,onclick:()=>set({metal:mk})}))),
      el('label',{class:'sh-words'},el('span',{text:'Engraving'}),input),
      btn(`Order it · ${usd(p)}`,cost,()=>act(()=>S.commission(state,view.metal,view.words),()=>{view.words='';return 'He\'ll have it ready next month.';}),S.orderBlocked(state,view.metal),'primary'));
  }
  function chair(){
    const now=W.body(state),who=m.who??now,hair=who.hair??W.ownHair(state,who),change=c=>{m.who={...who,...c};onRender();},p=S.cutPrice(state,hair,who.hairColor),why=S.cutBlocked(state,hair,who.hairColor);
    return [el('fieldset',{class:'wd-body'},el('legend',{text:'The cut'}),...W.cutChoices(state,who).map(h=>el('button',{type:'button',class:'wd-asis',role:'radio','aria-checked':String(hair===h.id),text:h.label,onclick:()=>change({hair:h.id})})),W.readyMade(who.face??state.build.look)?el('p',{class:'muted',text:'This cut is part of this artist, so it stays. The color is yours to change.'}):null),
      el('fieldset',{class:'wd-body'},el('legend',{text:'The color'}),el('button',{type:'button',class:'wd-asis',role:'radio','aria-checked':String(who.hairColor==null),text:'Natural',onclick:()=>change({hairColor:null})}),
        ...W.HAIR_COLOURS.map(h=>el('button',{type:'button',class:'wd-dot',role:'radio','aria-checked':String(who.hairColor===h.hex),title:h.label,'aria-label':h.label,style:{background:h.hex},onclick:()=>change({hairColor:h.hex})}))),
      W.outfit(state).hat?el('p',{class:'muted',text:'You\'re wearing a hat, so most of it is covered.'}):null,
      btn(why&&!p?'Sit in the chair':`Sit in the chair · ${usd(p)}`,'No action, no energy',()=>act(()=>S.cut(state,hair,who.hairColor),()=>{m.who=null;return 'Fresh.';}),why,'primary'),
      m.who?el('button',{type:'button',class:'ghost-button',text:'Never mind',onclick:()=>{m.who=null;onRender();}}):null];
  }
  function session(){
    const last=S.styled(state),why=S.styleBlocked(state,view.occasion),occ=W.OCCASIONS[view.occasion];
    return [el('p',{text:'Tell Nia what it\'s for. She builds the outfit from what you own and up to three pieces that are out now. You decide whether to buy them.'}),
      el('div',{class:'ng-seg wd-seg',role:'radiogroup','aria-label':'What it\'s for'},...Object.entries(W.OCCASIONS).map(([oid,x])=>el('button',{type:'button',role:'radio','aria-checked':String(view.occasion===oid),text:x.label,onclick:()=>set({occasion:oid})}))),
      el('p',{class:'muted',text:`People will notice: ${Object.entries(S.moves(view.occasion)).map(([key,n])=>`${{street:'street credibility',mainstream:'mainstream appeal',industry:'industry reputation',sentiment:'public sentiment'}[key]} +${n}`).join(', ')}.`}),
      btn(`Book a session · ${usd(S.styleFee(state))}`,cost,()=>act(()=>S.style(state,view.occasion),r=>{m.occasion=r.occasion;m.draft=r.outfit;return `She has something for you to wear ${occ.on}. It's in the mirror.`;}),why,'primary'),
      last?el('button',{type:'button',class:'ghost-button',text:`See what she picked for you to wear ${W.OCCASIONS[last.occasion].on}`,onclick:()=>{m.occasion=last.occasion;m.draft=last.outfit;onRender();}}):null];
  }
  return el('div',{class:'sh'},scene,talk,mirror(id==='barber'?chair:id==='studio'?session:shelves));
}
