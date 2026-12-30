const types=Object.keys(bank.item_counts);
const sections={R:'Reading',L:'Listening',W:'Writing',S:'Speaking'};
const cn={R:tr('阅读'),L:tr('听力'),W:tr('写作'),S:tr('口语')};
const units=[], byId=new Map(), lists=new Map(), qs=new Map();
for(const set of bank.sets){
  function add(part,kind,src,items,module=0){
    const id=items[0].uid,task=items[0].task,type=types.indexOf(task);
    const u={id,set,part,module,kind,src,items,task,type,page:src.page||items[0].page};
    units.push(u); byId.set(id,u);
    for(const q of items)qs.set(q.uid,q);
    for(const key of [set.id,set.id+part,'t'+type]){
      if(!lists.has(key))lists.set(key,[]);
      lists.get(key).push(u);
    }
  }
  for(const m of set.reading){
    add('R','cloze',m.cloze,m.cloze.blanks,m.module);
    for(const g of m.groups)add('R','passage',g,g.questions,m.module);
  }
  for(const m of set.listening){
    for(const q of m.responses)add('L','response',q,[q],m.module);
    for(const g of m.groups)add('L','listen',g,g.questions,m.module);
  }
  for(const q of set.writing.build)add('W','build',q,[q]);
  for(const k of ['email','discussion'])add('W',k,set.writing[k],[set.writing[k]]);
  for(const k of ['repeat','interview']){
    const g=set.speaking[k];
    for(const q of g.questions)add('S',k,g,[q]);
  }
}
const storageKey='toefl.practice.original.v1.'+bank.title;
let cache={},volatile=false;
try{cache=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{volatile=true}
const answers=cache.answers??={}, results=cache.results??={}, drafts=cache.drafts??={},
      last=cache.last??={}, clocks=cache.clocks??={}, historyLog=cache.history??=[];
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(cache))}
  catch{volatile=true}
  if(volatile && !document.querySelector('#storageError')){
    const err=document.createElement('div');
    err.id='storageError';err.setAttribute('role','alert');err.textContent=tr('浏览器存储不可用');
    document.body.prepend(err);
  }
}
const number=q=>Number(q.uid.slice(-2));
function range(u,items=u.items){
  return items.length>1?number(items[0])+'–'+number(items[items.length-1]):String(number(items[0]));
}
function grade(q,v){
  if(q.grading==='suffix')return String(v||'').trim().toLowerCase()===q.answer.toLowerCase();
  if(q.grading==='choice')return v===q.answer;
  if(q.grading==='compare_with_key')return Sentence.grade(q,v);
  return null;
}
function filled(q,v=answers[q.uid]){
  if(q.tiles)return Array.isArray(v)&&v.length>0&&v.every(Number.isInteger);
  return !!String(v||'').trim();
}
const checked=q=>Object.hasOwn(results,q.uid)&&!drafts[q.uid];
const done=u=>u.items.every(checked);
const attempted=u=>u.items.some(q=>q.uid in answers||q.uid in results);
const mistakes=u=>u.items.filter(q=>results[q.uid]===false);
function mark(u,items){
  const now=Math.max(Date.now(),(historyLog[0]?.time||0)+1), ids=[], scores=[];
  for(const q of items){
    const id=q.uid,flag=grade(q,answers[id]);
    results[id]=flag; delete drafts[id]; ids.push(id);scores.push(flag);
  }
  historyLog.unshift({unit:u.id,ids,scores,time:now,values:items.map(q=>answers[q.uid]??'')});
  if(historyLog.length>600)historyLog.length=600;
  save();
}
function startOver(items){
  for(const q of items){
    delete answers[q.uid];drafts[q.uid]=true;
    if(q.minutes)delete clocks[q.uid];
  }
  save();
}
function resume(key){
  const list=lists.get(key);
  const prev=list.find(x=>x.id===last[key]);
  const next=prev&& !done(prev)?prev:list.find(u=>!done(u));
  return next||prev||list[0];
}
function label(u){
  return sections[u.part]+(u.module?' '+u.module:'')+' · '+range(u);
}
function total(list){
  let sum=0,submitted=0,wrong=0,right=0;
  for(const u of list)for(const q of u.items){
    sum++;if(!checked(q))continue;
    submitted++;
    if(results[q.uid]===true)right++;
    if(results[q.uid]===false)wrong++;
  }
  return {sum,submitted,wrong,right};
}
