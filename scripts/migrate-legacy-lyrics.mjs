// One-time, repeatable compatibility migration from the previously shipped JSON snapshot.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const base=new URL('../',import.meta.url),legacy=JSON.parse(readFileSync(new URL('assets/lyrics/legacy-snapshot.json',base),'utf8'));
const concepts={ambition:['ambition','personal-growth'],block:['community','nostalgia'],loyalty:['loyalty','friendship'],money:['financial-struggle','ambition']};
const level=[0,94,96,98],entries=[];
function add(group,old,type,extra={}){
  const tier=old.tier??0,requirement=group==='hooks'||group==='phrases'?'hitmaking':old.devices?.includes('odd')?'creativity':old.devices?.some(d=>['metaphor','double','punch'].includes(d))?'wordplay':old.devices?.includes('image')||group==='stories'?'storytelling':'lyricism';
  entries.push({id:`legacy-${group}-${old.id}`,packId:'legacy-001',type,lines:[old.text],styles:[],concepts:concepts[old.subject]??[],tones:[],eraFrom:1984,eraTo:null,
    rhymeScheme:old.end==='free'?'Free':'A',rhymeGroups:old.end&&old.end!=='free'?[old.end]:[],difficulty:Math.min(5,tier+1),requirements:tier?{[requirement]:level[tier]}:{},careerTriggers:[],explicit:false,status:'approved',
    motifs:old.motifs??[],devices:old.devices??[],approval:{basis:'Previously shipped original game content; compatibility migration'},legacy:{group,...old},...extra});
}
for(const row of legacy.LINES)add('lines',row,'bar');
for(const row of legacy.HOOKS)add('hooks',row,'hook');
for(const row of legacy.PHRASES)add('phrases',row,'hook',{sections:['hook','pre-chorus','bridge','ad-libs']});
for(const row of legacy.STORY_CARDS)add('stories',row,'story',{concepts:row.role==='conflict'?['financial-struggle','survival','pressure']:['ambition','personal-growth','family'],narrativeStage:row.role,tones:row.mood<0?['melancholy']:row.mood>0?['hopeful']:['reflective']});
for(const [i,[text,kind,power,truth]] of legacy.JABS.entries())add('jabs',{id:i,text,tier:0},'diss',{concepts:['competition','rivalry'],styles:['battle-rap'],tones:['defiant'],careerTriggers:['active-rivalry'],requirements:{wordplay:power>=2?45:0},eraFrom:text.includes('GPS')?1990:1984,extensions:{kind,power,truth}});
for(const [target,rows] of Object.entries(legacy.REPUTATION))for(const [i,[text,kind,power]]of rows.entries())add('reputation',{id:`${target}-${i}`,text,tier:0},'diss',{concepts:['rivalry','competition'],styles:['battle-rap'],careerTriggers:['active-rivalry'],targetId:target,extensions:{kind,power}});
const pack={version:1,id:'legacy-001',status:'approved',entries};
const target=new URL('assets/lyrics/packs/legacy-001.json',base),text=JSON.stringify(pack,null,2)+'\n';
if(existsSync(target)&&readFileSync(target,'utf8')!==text)throw new Error('The compatibility pack differs from its source snapshot. Refusing to overwrite content; review the migration explicitly.');
if(!existsSync(target))writeFileSync(target,text);
console.log(`Migrated ${entries.length} released passages with stable legacy references.`);
