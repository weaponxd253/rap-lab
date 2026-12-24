// The wardrobe page (wardrobe.js has the rules). What you see on the left is the artist exactly as the game draws them.
// Trying on is free, for things you don't own too: view.draft is what's on in the mirror, and nothing is kept until you say so.
import * as Makeup from './makeup.js';
import {makeupFields} from './makeup-ui.js';
import {el,money} from './ui.js';
import * as W from './wardrobe.js';
import * as Shops from './shops.js';
import * as Fashion from './fashion.js';
import * as Spon from './sponsors.js';
import {imagePage} from './fashion-ui.js';
import {ready,thumb} from './artist-wear.js';
import {lookFor,SPRITE} from './looks.js';

const ICON=n=>el('img',{class:'wd-icon',src:`assets/fashion/icons/${n}.webp`,alt:''}),usd=n=>`$${n.toLocaleString('en-US')}`;
export const fresh=()=>({tab:'clothes',occasion:'everyday',kind:'top',show:'all',era:'',brand:'',rarity:'',draft:null,open:null,who:null});
const hex=c=>W.COLOURS[c]?.[1]??null;

// act(run, message): change, save and redraw. onRender: redraw only.
// side: what stands next to the mirror, when it isn't the wardrobe's own pages (shops-ui.js). toBarber: the way to the chair.
export function renderWardrobe({state,view,act,onRender,side=null,toBarber=null,portrait=null}){
  const now=W.outfit(state,view.occasion),on=view.draft??now,who=view.who??W.body(state),occ=W.OCCASIONS[view.occasion],dirty=!!view.draft&&!W.same(view.draft,now),need=W.missing(state,on);
  const set=change=>{Object.assign(view,change);onRender();},wearing=x=>on[x.kind]?.id===x.id;
  const btn=(text,run,{why=null,sub=null,cls='',icon=null}={})=>el('button',{type:'button',class:`choice small ${cls}`,disabled:!!why,onclick:run},icon?ICON(icon):null,el('span',{class:'wd-words'},el('strong',{text}),why||sub?el('span',{text:why??sub}):null));

  // ---------- the mirror ----------
  const walk=el('div',{class:'wd-walk',role:'img','aria-label':`You, walking, in ${W.item(on.top.id).name}`}),face=el('div',{class:'wd-face',role:'img','aria-label':'Your portrait'});
  const build={...state.build};const w=W.painted(state,on,who);if(w)build.wear=w;else delete build.wear;
  const show=l=>{walk.style.backgroundImage=`url("${l.sprite}")`;face.style.backgroundImage=`url("${l.portraits}")`;walk.style.backgroundSize=`${SPRITE.columns*100}% 400%`;};
  show(view.last??lookFor(build));walk.classList.add('busy');void ready(build).then(l=>{view.last=l;show(l);walk.classList.remove('busy');});
  const a=W.reads(now),b=W.reads(on);
  const bars=el('ul',{class:'wd-reads','aria-label':'How it reads'},...Object.entries(W.READS).map(([k,label])=>{const d=Math.round((b[k]-a[k])*10)/10;
    return el('li',{},el('span',{text:label}),el('div',{class:'wd-bar'},el('i',{style:{width:`${b[k]*10}%`}}),dirty?el('b',{style:{left:`${a[k]*10}%`}}):null),el('em',{class:d>0?'up':d<0?'down':'',text:dirty&&d?`${b[k].toFixed(1)} (${d>0?'+':'−'}${Math.abs(d).toFixed(1)})`:b[k].toFixed(1)}));}));
  const fit=W.suits(on,view.occasion),fitWas=W.suits(now,view.occasion);
  const cost=need.reduce((n,x)=>n+(W.stock(state,x)?Shops.price(state,x):0),0),gone=need.find(x=>!W.stock(state,x));
  const keep=()=>act(()=>{for(const x of need)Shops.buy(state,x.id);W.wear(state,on,view.occasion);},()=>{view.draft=null;return need.length?`Bought for ${usd(cost)}. It's on.`:view.occasion==='everyday'?'You\'re wearing it.':`You'll wear it ${occ.on}.`;});
  const mirror=el('section',{class:`wd-mirror${view.tab==='you'&&!side?' near':''}`,'aria-label':'The mirror'},
    el('div',{class:'wd-glass'},walk,face),
    el('div',{class:'wd-say'},el('strong',{text:W.summary(on)}),el('span',{class:'muted',text:`${occ.on[0].toUpperCase()+occ.on.slice(1)}: ${fit.word}${dirty&&fit.word!==fitWas.word?`, was ${fitWas.word}`:''}`})),bars,
    dirty?el('div',{class:'wd-keep'},btn(need.length?`Buy and wear · ${usd(cost)}`:view.occasion==='everyday'?'Wear it':`Wear it ${occ.on}`,keep,{cls:'primary',icon:need.length?'sale':'worn',why:gone?`${gone.name}: not in the shops this season.`:state.cash<cost?`That's ${usd(cost)}. You have ${money(state.cash)}.`:null,sub:need.length>1?need.map(x=>x.name).join(', '):'No action, no energy'}),
      el('button',{type:'button',class:'ghost-button',text:'Put it back',onclick:()=>set({draft:null,open:null})})):null);

  // ---------- clothes ----------
  const seg=(items,key,label)=>el('div',{class:'ng-seg wd-seg',role:'radiogroup','aria-label':label},...items.map(([id,text])=>el('button',{type:'button',role:'radio','aria-checked':String(view[key]===id),text,onclick:()=>set({[key]:id,open:null})})));
  const pick=(label,key,items)=>el('label',{class:'wd-pick'},el('span',{text:label}),el('select',{onchange:e=>set({[key]:e.target.value})},...items.map(([v,t])=>el('option',{value:v,selected:String(view[key])===String(v),text:t}))));
  const status=x=>W.owns(state,x.id)?'Yours':W.stock(state,x)?`${Shops.price(state,x)?usd(Shops.price(state,x)):'On the house'}${W.stock(state,x)==='vintage'?' · vintage':''}`:'Not in the shops now';
  function card(x){
    const mine=W.owns(state,x.id),worn=wearing(x),c=worn?on[x.kind].c:x.colours[0]??null,open=view.open===x.id,era=W.eraOf(x);
    const pic=el('span',{class:`wd-pic k-${x.kind}`});void thumb(x.kind,x.shape,hex(c)).then(u=>{pic.style.backgroundImage=`url("${u}")`;}).catch(()=>{});
    const put=c2=>set({draft:W.withItem(on,x.id,c2),open:x.id});
    return el('li',{class:`wd-card${open?' open':''}${worn?' on':''}`},
      el('button',{type:'button',class:'wd-try','aria-pressed':String(worn),onclick:()=>worn?set({open:open?null:x.id}):put(c),'aria-label':`${worn?'On':'Try on'}: ${x.name}, ${status(x)}`},pic,
        el('span',{class:'wd-name'},el('strong',{text:x.name}),W.engraving(state,x.id)?el('span',{text:`“${W.engraving(state,x.id)}”`}):null,el('span',{class:'muted',text:[x.price?x.brand:null,era?.label,x.rarity!=='common'?W.RARITY[x.rarity].label:null].filter(Boolean).join(' · ')||'From the start'}),
          el('span',{class:mine?'wd-own':'wd-cost'},ICON(worn&&mine?'worn':mine?'owned':W.stock(state,x)?'sale':'locked'),document.createTextNode(worn&&mine?'Wearing':status(x))),Fashion.inFashion(state,x.id)?el('span',{class:'fa-in',text:'In fashion'}):null,Spon.sponsored(state,x)?el('span',{class:'fa-in',text:'Your sponsor'}):null)),
      el('button',{type:'button',class:'wd-star','aria-pressed':String(W.isFav(state,x.id)),'aria-label':`${W.isFav(state,x.id)?'Remove from':'Add to'} favorites: ${x.name}`,text:W.isFav(state,x.id)?'★':'☆',onclick:()=>act(()=>W.favourite(state,x.id))}),
      worn&&(x.colours.length>1||x.id.startsWith('start-')&&x.colours.length)?el('div',{class:'wd-colours',role:'radiogroup','aria-label':`Color of the ${x.name.toLowerCase()}`},...x.colours.map(q=>el('button',{type:'button',class:'wd-dot',role:'radio','aria-checked':String(on[x.kind].c===q),title:W.colourName(q),'aria-label':W.colourName(q),style:{background:hex(q)??W.AS_MADE},onclick:()=>put(q)})),el('span',{class:'muted',text:W.colourName(on[x.kind].c)})):null,
      worn&&['hat','chain'].includes(x.kind)&&!(x.kind==='hat'&&W.hatStays(state))?el('button',{type:'button',class:'ghost-button',text:'Take it off',onclick:()=>set({draft:W.without(on,x.kind),open:null})}):null);
  }
  function clothes(){
    const no=view.kind==='hat'?W.ITEMS.filter(x=>x.kind==='hat').map(x=>W.hatBlocked(state,x.id)).find(Boolean):null,list=W.ITEMS.filter(x=>x.kind===view.kind&&!W.hatBlocked(state,x.id)&&(W.owns(state,x.id)||W.stock(state,x))&&(view.show==='all'||view.show==='own'&&W.owns(state,x.id)||view.show==='shop'&&!W.owns(state,x.id)||view.show==='fav'&&W.isFav(state,x.id))
      &&(!view.era||W.eraOf(x)?.label===view.era)&&(!view.brand||x.brand===view.brand)&&(!view.rarity||x.rarity===view.rarity)).sort((x,y)=>W.owns(state,y.id)-W.owns(state,x.id)||y.from-x.from||W.price(state,x)-W.price(state,y));
    const seen=W.ERAS.filter(e=>e.from<=state.startYear+Math.floor(state.month/12)),closed=W.covers(on);
    return [seg(Object.entries(W.KINDS),'kind','Kind of clothes'),
      el('div',{class:'wd-filters'},seg([['all','All'],['own','Yours'],['shop','For sale'],['fav','Favorites']],'show','Show'),
        pick('Era','era',[['','Any era'],...seen.map(e=>[e.label,e.label])]),pick('Brand','brand',[['','Any brand'],...W.BRANDS.map(x=>[x,x])]),pick('Rarity','rarity',[['','Any'],...Object.entries(W.RARITY).map(([k,x])=>[k,x.label])])),
      closed&&['tee','chain'].includes(view.kind)?el('p',{class:'muted',text:view.kind==='chain'?'A chain shows with a jacket or an open shirt.':W.item(on.top.id).shape==='tee'?'You\'re wearing a T-shirt on its own. This goes under a jacket or shirt.':'A closed hoodie shows only the collar of a T-shirt.'}):null,
      no?el('p',{class:'muted',text:W.readyMade(who.face??state.build.look)?no:`${no} The barber can change your hair.`}):null,
      list.length?el('ul',{class:'wd-list'},...list.map(card)):no?null:el('p',{class:'muted',text:'Nothing here with those filters.'}),
      el('p',{class:'muted',text:'Looking, trying on and buying cost no action and no energy. Limited and rare pieces change with the seasons, and old ones come back as vintage.'})];
  }

  // ---------- outfits ----------
  const wearSaved=x=>act(()=>W.wear(state,x.outfit,view.occasion),()=>{view.draft=null;return `${x.name} is on.`;});
  function outfits(){
    const saved=W.view(state).saved,input=el('input',{type:'text',maxlength:28,placeholder:'Name this outfit','aria-label':'Name this outfit'});
    return [el('p',{class:'muted',text:'Pick when it\'s for, then dress for it. Anything you haven\'t set wears your everyday outfit.'}),
      el('ul',{class:'wd-occ'},...Object.entries(W.OCCASIONS).map(([id,o])=>{const s=W.suits(W.outfit(state,id),id);return el('li',{},el('button',{type:'button','aria-pressed':String(view.occasion===id),onclick:()=>set({occasion:id,draft:null,open:null})},
        el('img',{src:`assets/fashion/occasions/${id}.webp`,alt:'',loading:'lazy'}),el('span',{},el('strong',{text:o.label}),el('span',{class:'muted',text:o.where}),el('span',{class:'wd-own',text:`${id==='everyday'||W.hasOwn(state,id)?'Has its own outfit':'Wears everyday'} · ${s.word}`}))));})),
      el('div',{class:'wd-row'},btn(`Pick my best ${occ.on}`,()=>set({draft:W.suggest(state,view.occasion)}),{icon:'swap',sub:'Shows it in the mirror first'}),
        btn('Dress me for every occasion',()=>act(()=>W.dressAll(state),()=>{view.draft=null;return 'All set. Your everyday outfit stays as it is.';}),{icon:'outfit',sub:'From what you own'}),
        btn(view.occasion==='everyday'?'Back to the clothes I started in':'Wear my everyday outfit here',()=>act(()=>W.restore(state,view.occasion),()=>{view.draft=null;return 'Back to basics.';}),{icon:'owned',why:W.hasOwn(state,view.occasion)?null:view.occasion==='everyday'?'You\'re wearing them.':'It already does.'})),
      el('h3',{text:'Saved outfits'}),
      el('form',{class:'wd-save',onsubmit:e=>{e.preventDefault();const n=input.value;act(()=>W.saveOutfit(state,n,on),x=>`Saved as ${x.name}.`);}},input,el('button',{type:'submit',class:'ghost-button',text:'Save what\'s in the mirror'})),
      saved.length?el('ul',{class:'wd-saved'},...saved.map(x=>el('li',{},el('div',{},el('strong',{text:x.name}),el('span',{class:'muted',text:`${W.summary(x.outfit)}. ${[x.outfit.top,x.outfit.legs].map(p=>W.item(p.id).name).join(', ')}`})),
        el('button',{type:'button',class:'ghost-button',text:'See it',onclick:()=>set({draft:x.outfit})}),el('button',{type:'button',class:'ghost-button',text:'Wear it',onclick:()=>wearSaved(x)}),el('button',{type:'button',class:'ghost-button','aria-label':`Delete ${x.name}`,text:'Delete',onclick:()=>{if(confirm(`Delete the outfit ${x.name}? You keep the clothes.`))act(()=>W.dropOutfit(state,x.name),'Deleted.');}})))):el('p',{class:'muted',text:`Room for ${W.SAVED}. Save one and it's a click away.`})];
  }

  // ---------- you ----------
  function you(){
    const own=W.body(state),change=c=>set({who:{...who,...c}}),changed=Object.keys(who).some(k=>k==='makeup'?!Makeup.same(who[k],own[k]):who[k]!==own[k]),face=who.face??state.build.look;
    const dots=(label,key,items)=>el('fieldset',{class:'wd-body'},el('legend',{text:label}),el('button',{type:'button',class:'wd-asis',role:'radio','aria-checked':String(who[key]===null),text:'As drawn',onclick:()=>change({[key]:null})}),...items.map(([v,t])=>el('button',{type:'button',class:'wd-dot',role:'radio','aria-checked':String(who[key]===v),title:t,'aria-label':t,style:{background:v},onclick:()=>change({[key]:v})})));
    const words=(label,key,items)=>el('fieldset',{class:'wd-body'},el('legend',{text:label}),...items.map(x=>{const cur=who[key]??(W.FACES.find(f=>f.id===state.build.look)?.id??'hoodie');return el('button',{type:'button',class:'wd-asis',role:'radio','aria-checked':String(cur===x.id),text:x.label,onclick:()=>change({[key]:x.id,...(x.plain?{}:{hair:null})})});}));
    return [words('Face','face',W.facesLike(who.face??state.build.look)),dots('Skin tone','skin',W.SKINS.map((s,i)=>[s,`Tone ${i+1} of ${W.SKINS.length}`])),
      ...(Makeup.canWear(face)?[el('h3',{text:'Makeup'}),el('div',{class:'wd-row'},el('button',{type:'button',class:'wd-asis','aria-pressed':String(!who.makeup),text:'None',onclick:()=>change({makeup:null})}),...Makeup.LOOKS.map(l=>el('button',{type:'button',class:'wd-asis','aria-pressed':String(Makeup.same(who.makeup,l.makeup)),text:l.label,onclick:()=>change({makeup:Makeup.tidy(l.makeup)})}))),
        ...makeupFields({now:who.makeup,put:m=>change({makeup:m})})]:[]),
      el('div',{class:'wd-row'},btn('Keep this',()=>act(()=>W.setBody(state,who),()=>{view.who=null;return 'That\'s you.';}),{cls:'primary',why:changed?null:'Nothing changed yet.'}),el('button',{type:'button',class:'ghost-button',text:'Undo',disabled:!changed,onclick:()=>set({who:null})})),
      el('div',{class:'wd-row'},btn('Go to the barber',toBarber,{icon:'swap',sub:'For a new cut or color'})),
      el('p',{class:'muted',text:'Free, any time. It shows in every room, on every stage and in every conversation.'})];
  }
  if(side)return el('div',{class:'wd'},mirror,el('section',{class:'wd-side'},...side({card}).filter(Boolean)));
  const tabs=el('div',{class:'hub-tabs'},...[['clothes','Clothes'],['outfits','Outfits'],['you','You'],['image','Image']].map(([id,text])=>el('button',{type:'button',class:`hub-tab${view.tab===id?' on':''}`,'aria-pressed':String(view.tab===id),text,onclick:()=>set({tab:id})})));
  return el('div',{class:'wd'},mirror,el('section',{class:'wd-side'},tabs,view.occasion!=='everyday'&&view.tab==='clothes'?el('p',{class:'wd-for'},el('span',{text:`Dressing for: ${occ.label}`}),el('button',{type:'button',class:'ghost-button',text:'Back to everyday',onclick:()=>set({occasion:'everyday',draft:null})})):null,...({clothes,outfits,you,image:()=>imagePage({state,act,face:portrait,view,onRender})}[view.tab]()).filter(Boolean)));
}
