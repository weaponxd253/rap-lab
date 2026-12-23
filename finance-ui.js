// The Money pages at the desk (finance.js has the rules): where it comes from, where it goes, and how much of it is yours.
import {el,fmt,money} from './ui.js';
import * as F from './finance.js';
import * as C from './career.js';
import * as V from './voice.js';
import {label} from './labels.js';

const full=n=>`${n<0?'−':''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`,pct=n=>`${Math.round(n*100)}%`;
const PAGES=[['home','Overview'],['reports','Reports'],['ledger','Every payment'],['royalties','Royalties'],['owed','Owed and owing'],['ahead','Ahead'],['company','Company']];
const art=(name,cls='money-icon')=>el('img',{class:cls,src:`assets/business/panels/${name}-icon.webp`,alt:'',loading:'lazy'});
const kindIcon=kind=>el('img',{class:'money-kind',src:F.icon(kind),alt:'',loading:'lazy'});
const cell=(k,v,cls=null)=>el('div',{},el('dt',{text:k}),el('dd',{class:cls,text:v}));
const card=(name,title,...kids)=>el('section',{class:'money-card'},el('header',{},art(name),el('h3',{text:title})),...kids);
const quiet=text=>el('p',{class:'muted',text});
const row=(kind,text,note,amount,cls='')=>el('li',{class:cls},kindIcon(kind),el('div',{},el('strong',{text}),note?el('span',{text:note}):null),el('b',{class:amount<0?'down':null,text:full(amount)}));

// view: {page, year, account, kind, more} kept by the caller. act(f, message): run a change, save and redraw.
export function renderMoney({state,view,onRender,act}){
  F.ensure(state);const f=state.finance,show=(page,extra={})=>()=>{Object.assign(view,{page,more:0},extra);onRender();};
  const pages=PAGES.filter(([id])=>id!=='company'||f.company);if(!pages.some(([id])=>id===view.page))view.page='home';
  const date=m=>C.dateLabel({startYear:state.startYear,month:m});
  const btn=(text,why,onclick)=>el('button',{type:'button',class:'ghost-button',text,disabled:!!why,title:why??'',onclick});

  // Cash in and out by month: in above the line, out below it. Colour repeats what the position already says.
  function flow(account='personal'){
    const last=state.month,from=Math.max(f.since,last-11),rows=[];for(let m=from;m<=last;m++)rows.push({m,...F.report(state,m,m,account)});
    const top=Math.max(1,...rows.flatMap(r=>[r.made,r.spent])),tip=el('p',{class:'money-tip',role:'status',text:'Touch or point at a month for its numbers.'});
    return el('figure',{class:'money-flow'},el('div',{class:'money-legend'},el('span',{class:'in',text:'Money in'}),el('span',{class:'out',text:'Money out'})),
      el('div',{class:'money-bars'},...rows.map(r=>{const say=()=>{tip.textContent=`${date(r.m)}: ${full(r.made)} in, ${full(r.spent)} out, ${full(r.net)} left.`;};
        return el('button',{type:'button',class:'money-bar','aria-label':`${date(r.m)}: ${full(r.made)} in, ${full(r.spent)} out`,onpointerenter:say,onfocus:say,onclick:say},
          el('span',{class:'up'},el('i',{style:{height:`${r.made/top*100}%`}})),el('span',{class:'dn'},el('i',{style:{height:`${r.spent/top*100}%`}})),el('small',{text:date(r.m).slice(0,1)}));})),tip,
      el('details',{},el('summary',{text:'Show as a table'}),el('table',{class:'money-table'},el('thead',{},el('tr',{},...['Month','In','Out','Left'].map(t=>el('th',{text:t})))),el('tbody',{},...rows.reverse().map(r=>el('tr',{},el('td',{text:date(r.m)}),...[r.made,r.spent,r.net].map(n=>el('td',{text:full(n)}))))))));
  }
  function keeps(){
    const k=F.whoKeeps(state);if(!k)return card('royalties','Who keeps what your music makes',quiet('Release something first. The split shows up with your first statement.'));
    const parts=[['kept',f.statements.some(s=>s.label&&s.month>state.month-13)?'Label or distributor':'Distributor'],['recouped','Paying off your advance'],['manager','Your manager'],['producers','Your producers'],['you','You']].filter(([id])=>k[id]>.0005);
    return card('royalties','Who keeps what your music makes',el('div',{class:'money-split',role:'img','aria-label':parts.map(([id,t])=>`${t} ${pct(k[id])}`).join(', ')},...parts.map(([id])=>el('i',{class:`part-${id}`,style:{flexGrow:String(k[id])}}))),
      el('ul',{class:'money-key'},...parts.map(([id,t])=>el('li',{},el('i',{class:`part-${id}`}),el('span',{text:t}),el('b',{text:pct(k[id])})))),
      quiet(`Your music brought in ${money(k.gross)} over the last ${k.months===1?'month':`${k.months} months`} with plays.`));
  }
  const VIEWS={
    home:()=>{
      const n=F.netWorth(state),r=F.report(state,state.month),before=f.track.at(-13),next=F.forecast(state),coming=F.receivables(state),parts=[['Cash',n.cash],...(f.company?[['Company account',n.company]]:[]),['Money owed to you',n.owed],['Masters you own',n.masters],['Songs you wrote',n.songs],...(n.merch?[['Merchandise and clothes',n.merch]]:[]),...(n.holdings?[['Investments',n.holdings]]:[]),...(n.homes?[['Homes you own',n.homes]]:[]),...(n.label?[['Your label\'s masters',n.label]]:[]),['What you owe',n.debts]];
      const soon=next.months[0];
      return el('div',{class:'money-grid'},
        card('net-worth','What you\'re worth',el('p',{class:'money-hero',text:money(n.total)}),before?quiet(`${n.total>=before[3]?'Up':'Down'} ${money(Math.abs(n.total-before[3]))} in a year.`):null,el('dl',{class:'money-lines'},...parts.map(([k,v])=>cell(k,money(v),v<0?'down':null)))),
        card('cash','Cash',el('p',{class:`money-hero ${state.cash<0?'down':''}`,text:money(state.cash)}),quiet(next.short?`Heading into the red in ${date(next.short.month)} if nothing new comes out.`:`About ${money(next.months.at(-1).end)} in six months if nothing new comes out.`),flow()),
        card('income',`In so far this month`,el('p',{class:'money-hero',text:money(r.made)}),r.income.length?el('ul',{class:'money-list'},...r.income.slice(0,4).map(x=>row(x.kind,x.label,null,x.amount))):quiet(`${V.term(state,'Plays')} pay out when the month ends.`)),
        card('expenses','Out so far this month',el('p',{class:'money-hero',text:money(r.spent)}),r.costs.length?el('ul',{class:'money-list'},...r.costs.slice(0,4).map(x=>row(x.kind,x.label,null,x.amount))):quiet('Nothing spent yet.'),quiet(`Every month: ${money(-soon.rent)} rent and living${soon.team?`, ${money(-soon.team)} on your team`:''}${soon.loans?`, ${money(-soon.loans)} on loans`:''}.`)),
        keeps(),
        card('debts','Owed and owing',el('dl',{class:'money-lines'},cell('Coming to you',money(coming.reduce((n,x)=>n+x.amount,0))),cell('You owe',money(-n.debts)),state.deal?cell('Advance still to earn back',money(state.deal.balance)):null),btn('See who and when',null,show('owed'))));
    },
    reports:()=>{
      const years=F.years(state),span=view.span??'month',account=f.company&&view.account==='company'?'company':'personal';
      const at=span==='year'?(years.includes(view.year)?view.year:years[0]):Math.min(state.month,Math.max(f.since,view.month??Math.max(f.since,state.month-1)));
      const r=span==='year'?F.yearReport(state,at,account):F.report(state,at,at,account);
      const pick=el('select',{'aria-label':span==='year'?'Year':'Month',onchange:e=>{view[span]=+e.target.value;onRender();}},...(span==='year'?years.map(y=>[y,y]):Array.from({length:state.month-f.since+1},(_,i)=>[state.month-i,date(state.month-i)])).map(([v,t])=>el('option',{value:v,selected:v===at,text:String(t)})));
      return el('div',{},el('div',{class:'money-filters'},el('label',{},document.createTextNode('Report'),el('select',{'aria-label':'Report',onchange:e=>{view.span=e.target.value;onRender();}},...[['month','Monthly'],['year','Annual']].map(([v,t])=>el('option',{value:v,selected:v===span,text:t})))),el('label',{},document.createTextNode(span==='year'?'Year':'Month'),pick),accountPick(account)),
        el('dl',{class:'stat-grid four'},cell('Started with',money(r.open),r.open<0?'down':null),cell('Money in',money(r.made)),cell('Money out',money(r.spent)),cell('Ended with',money(r.close),r.close<0?'down':null)),
        el('div',{class:'money-grid'},card('income','Where it came from',list(r.income)),card('expenses','Where it went',list(r.costs))),
        r.moves.length?card('cash','Moved, not earned or spent',list(r.moves)):null,
        span==='year'?quiet(`${r.net>=0?'A profit':'A loss'} of ${full(Math.abs(r.net))} for ${at}.`):null);
    },
    ledger:()=>{
      const account=f.company&&view.account==='company'?'company':'personal',kind=view.kind??'',all=F.entries(state,{account,kind:kind||null}).reverse(),size=40*(1+(view.more??0)),used=new Set(F.entries(state,{account}).map(e=>e.kind));
      return el('div',{},el('div',{class:'money-filters'},el('label',{},document.createTextNode('Kind'),el('select',{'aria-label':'Kind of payment',onchange:e=>{view.kind=e.target.value;view.more=0;onRender();}},el('option',{value:'',text:'Everything'}),...[...used].map(k=>el('option',{value:k,selected:k===kind,text:F.KINDS[k].label})))),accountPick(account)),
        quiet(`${all.length.toLocaleString('en-US')} payment${all.length===1?'':'s'} since ${date(f.since)}. ${f.before?`Before the books were opened you had earned ${money(f.before)}.`:''}`),
        el('ul',{class:'money-list'},...all.slice(0,size).map(e=>row(e.kind,e.note||F.KINDS[e.kind].label,`${date(e.month)}, week ${e.week+1} · ${F.KINDS[e.kind].label}`,e.amount))),
        all.length>size?btn(`Show ${Math.min(40,all.length-size)} more`,null,()=>{view.more=(view.more??0)+1;onRender();}):null);
    },
    royalties:()=>{
      const st=f.statements,best=[...state.songs].filter(s=>s.royalties>0).sort((a,b)=>b.royalties-a.royalties).slice(0,8);
      if(!st.length)return card('royalties','Royalty statements',quiet('Your first statement comes at the end of a month with plays.'));
      return el('div',{},keeps(),el('div',{class:'money-grid'},...st.slice(0,6).map(s=>card('royalties',date(s.month),el('dl',{class:'money-lines'},cell(V.term(state,'Plays'),fmt(s.plays)),cell('Your music made',full(s.gross)),cell(s.label?`Kept by ${label(s.label).short}`:'Kept by the distributor',full(-s.kept)),s.label&&s.older?cell('Of it, older songs outside the deal',full(s.older)):null,s.recouped?cell('Went to your advance',full(-s.recouped)):null,s.manager?cell('Your manager',full(-s.manager)):null,s.producers?cell('Your producers',full(-s.producers)):null,cell('Paid to you',full(s.paid))),
          s.songs.length?el('details',{},el('summary',{text:'By song'}),el('ul',{class:'money-list plain'},...s.songs.map(x=>el('li',{},el('div',{},el('strong',{text:state.songs.find(y=>String(y.id)===x.id)?.title??'An earlier song'}),el('span',{text:`${fmt(x.plays)} ${V.term(state,'plays')}`})),el('b',{text:full(x.amount)})))),quiet('Your share before your manager, producers and advance.')):null))),
        best.length?card('income','What each song has earned you',el('ul',{class:'money-list plain'},...best.map(s=>el('li',{},el('div',{},el('strong',{text:s.title}),el('span',{text:s.masters==='label'?'The label owns the master':s.masters==='shared'?'You share the master':'You own the master'})),el('b',{text:money(s.royalties)}))))):null);
    },
    owed:()=>{
      const d=F.debts(state),due=F.receivables(state),max=F.borrowLimit(state),amount=Math.min(max,view.loan??Math.max(500,Math.round(max/4/500)*500)),t=F.loanTerms(state,Math.max(500,amount)),why=F.loanBlocked(state,amount);
      return el('div',{class:'money-grid'},
        card('income','Owed to you',due.length?el('ul',{class:'money-list plain'},...due.map(x=>el('li',{},el('div',{},el('strong',{text:x.from}),el('span',{text:`${x.note} · ${x.state==='disputed'?'in dispute':x.state==='late'?`late, expected ${date(x.due)}`:`due ${date(x.due)}`}`})),el('b',{text:money(x.amount)})))):quiet('Nobody owes you anything right now.')),
        card('debts','Taxes',...d.bills.map(b=>el('div',{class:'money-bill'},el('strong',{text:`${b.year}${b.account==='company'?' · the company':''}: ${full(b.left)}`}),el('p',{class:'muted',text:b.plan?`${full(b.plan)} a month until it's paid.`:`Due ${date(b.due)}. ${full(b.income)} made, ${full(b.claimed)} claimed as costs.`}),
            el('div',{class:'money-actions'},btn('Pay it now',(b.account==='company'?F.covers(state,b.left):state.cash>=b.left)?null:'You don\'t have enough.',()=>act(()=>F.payTax(state,b.id),'Paid.')),b.plan?null:btn('Spread over a year (+5%)',null,()=>act(()=>F.spreadTax(state,b.id),'Spread over twelve months.'))))),
          el('dl',{class:'money-lines'},cell(`So far in ${F.yearOf(state)}`,money(d.taxSoFar.you)),f.company?cell('The company, so far',money(d.taxSoFar.company)):null),quiet('Each January brings one bill, due in April: what you made, less what it cost you to make it. If you can\'t pay by then, it\'s spread over a year for 10% more.')),
        card('debts','Loans',...d.loans.map(l=>el('div',{class:'money-bill'},el('strong',{text:`${l.home?'Mortgage: ':''}${full(l.left)} left of ${full(l.amount)}`}),el('p',{class:'muted',text:`${full(l.monthly)} a month at ${(l.rate*100).toFixed(1)}% a year.`}),btn('Pay it off',state.cash>=l.left?null:'You don\'t have enough.',()=>act(()=>F.repay(state,l.id),'Paid off.')))),
          max>=1000?el('label',{class:'money-loan'},el('span',{text:`Borrow ${full(amount)}`}),el('input',{type:'range',min:'500',max:String(max),step:'500',value:String(amount),'aria-label':'How much to borrow',onchange:e=>{view.loan=+e.target.value;onRender();}})):null,
          max>=1000?quiet(`${full(t.monthly)} a month for two years, ${full(t.total)} in all. It comes out whether or not you had a good month.`):null,btn('Take the loan',why,()=>act(()=>F.borrow(state,amount),'The money is in your account.')),why?quiet(why):null),
        state.deal?card('royalties','Your advance',el('p',{class:'money-hero',text:money(state.deal.balance)}),quiet(state.deal.balance?'Still to earn back before your royalties reach you. It comes out of your royalties, never out of your pocket, so it isn\'t counted as a debt.':'Earned back. Your royalties come to you now.')):null);
    },
    ahead:()=>{
      const p=F.forecast(state),cols=[['plays',V.term(state,'Plays')],['shows','Booked shows'],['merch','Merch and clothes'],['holdings','Investments'],['owed','Owed to you'],['rent','Rent and living'],['team','Your team'],['loans','Loans'],['tax','Tax'],['leak','Loose spending']].filter(([k])=>p.months.some(m=>m[k]));
      return card('forecast','The next six months, if nothing new comes out',p.short?el('p',{class:'down',text:`You'd run out of cash in ${date(p.short.month)}. A release, a show or a smaller life would change that.`}):quiet('You have enough to get through it.'),
        el('div',{class:'money-scroll'},el('table',{class:'money-table'},el('thead',{},el('tr',{},...['Month',...cols.map(([,t])=>t),'Cash after'].map(t=>el('th',{text:t})))),el('tbody',{},...p.months.map(m=>el('tr',{},el('td',{text:date(m.month)}),...cols.map(([k])=>el('td',{text:m[k]?money(m[k]):'·'})),el('td',{class:m.end<0?'down':null,text:money(m.end)})))))),
        p.setAside?quiet(`Keep about ${money(p.setAside)} aside for next year's tax bill. It isn't in this table until the bill arrives.`):null,quiet('Songs fade a little each month. New records, prices and moods aren\'t in here, because nobody can promise them.'));
    },
    company:()=>{
      const c=f.company,r=F.report(state,Math.max(c.opened,state.month-11),state.month,'company'),step=n=>[.1,.25,.5].map(x=>Math.round(n*x/1000)*1000).filter(x=>x>=1000);
      return el('div',{class:'money-grid'},card('business',state.imprint?.name??'Your company',el('p',{class:`money-hero ${c.cash<0?'down':''}`,text:money(c.cash)}),quiet('The company\'s money is separate from yours. It pays your artists and the bills of the label.'),
          el('div',{class:'money-actions'},...step(state.cash).map(n=>btn(`Put in ${money(n)}`,null,()=>act(()=>F.putIn(state,n),`${money(n)} moved to the company.`)))),el('div',{class:'money-actions'},...step(Math.max(0,c.cash)).map(n=>btn(`Take out ${money(n)}`,null,()=>act(()=>F.takeOut(state,n),`${money(n)} moved to you.`)))),
          el('label',{class:'money-check'},el('input',{type:'checkbox',checked:c.payout,onchange:e=>act(()=>F.setPayout(state,e.target.checked))}),el('span',{text:`Pay me anything above ${money(c.reserve)} each month`}))),
        card('forecast','The last twelve months',el('dl',{class:'money-lines'},cell('Made',money(r.made)),cell('Spent',money(r.spent)),cell('Profit',money(r.net),r.net<0?'down':null)),flow('company')),card('income','Where it came from',list(r.income)),card('expenses','Where it went',list(r.costs)));
    }
  };
  const list=rows=>rows.length?el('ul',{class:'money-list'},...rows.map(x=>row(x.kind,x.label,null,x.amount))):quiet('Nothing.');
  const accountPick=account=>f.company?el('label',{},document.createTextNode('Account'),el('select',{'aria-label':'Account',onchange:e=>{view.account=e.target.value;view.kind='';onRender();}},...[['personal','Yours'],['company',state.imprint?.name??'The company']].map(([v,t])=>el('option',{value:v,selected:v===account,text:t})))):null;
  return el('div',{class:'money'},el('nav',{class:'money-nav','aria-label':'Money pages'},...pages.map(([id,t])=>el('button',{type:'button','aria-current':view.page===id?'page':null,text:t,onclick:show(id)}))),VIEWS[view.page]());
}
