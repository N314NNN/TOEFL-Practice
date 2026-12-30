const $=(selector,base=document)=>base.querySelector(selector), $$=(selector,base=document)=>Array.from(base.querySelectorAll(selector));
const app=$('#app'), dialog=$('#index');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const join=(xs,fn)=>xs.map(fn).join('');
const pad=n=>String(n).padStart(2,'0');
const timeFmt=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const iconPaths={
  right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',
  cross:'M5 5l14 14M19 5 5 19',check:'M4 13l5 5L20 6',
  grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',shrink:'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  play:'M7 4v16l13-8z',pause:'M7 4v16M17 4v16',reset:'M5 10a8 8 0 1 1 1 7M5 4v6h6',
  down:'M5 9l7 7 7-7',pdf:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6',
  save:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5'
};
function icon(name,size=19){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]}"/></svg>`;
}
function action(cmd,body,cls='',label=''){
  return `<button type="button" class="${cls}" data-do="${cmd}"${label?' aria-label="'+esc(label)+'"':''}>${body}</button>`;
}
const link=(url,body,cls='',name='')=>`<a href="#${url}" class="${cls}"${name?' aria-label="'+esc(name)+'"':''}>${body}</a>`;
const route=(key,u)=>'p/'+key+'/'+(u||resume(key)).id;
const rowLead='<span class="dots"></span>';
const superTitle='<span class="mark" lang="en">TOEFL <i>iBT</i></span>';
const names={sets:tr('套题练习'),special:tr('专项练习'),errors:tr('错题本'),record:tr('练习记录')};
const partNames=Object.keys(sections);
const count=x=>x?`<span class="numeral">${x}</span>`:'';
let active=null, release=()=>{},wrongList=[];
function directory(tab){
  if(!Object.hasOwn(names,tab))tab='sets';
  document.title='TOEFL iBT · '+names[tab];
  const nav=join(Object.keys(names),k=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}>${names[k]}</a>`);
  app.innerHTML=`<div class="directory"><h1>${superTitle}</h1><nav class="tabs">${nav}</nav><div class="contents ${tab}">${({sets:setPage,special:taskPage,errors:errorPage,record:logPage})[tab]()}</div></div>`;
}
function setPage(){
  const groups=[...new Set(bank.sets.map(s=>s.group||(s.id.startsWith('T')?tr('教师版'):tr('学生版'))))];
  return join(groups,(group,i)=>{
    const rows=bank.sets.filter(x=>(x.group||(x.id.startsWith('T')?tr('教师版'):tr('学生版')))===group);
    return `<section><h2><span>${['I','II','III','IV'][i]||i+1}</span>${esc(group)}</h2>${join(rows,set=>{
      const all=lists.get(set.id);
      const progress=total(all);
      const started=all.some(attempted);
      return `<div class="toc">
        ${link(route(set.id),`<span>${esc(set.name || ('Practice Test '+set.id.slice(1)))}</span>${started?count(progress.submitted+'/'+progress.sum):''}${rowLead}`,'test',set.title)}
        <div class="parts">${join(partNames,p=>{
          const items=lists.get(set.id+p),state=items.every(done)?'finished':items.some(attempted)?'underway':'';
          return link(route(set.id+p),cn[p],state,set.title+' '+cn[p]);
        })}</div>
        ${link(route(set.id),icon('right',20),'start',set.title+(' '+(started?tr('继续'):tr('开始'))))}
      </div>`;
    })}</section>`;
  });
}
function taskPage(){
  return join(partNames,(p,i)=>`<section><h2><span>${['I','II','III','IV'][i]}</span>${cn[p]}</h2>${join(types,(t,k)=>{
    const list=lists.get('t'+k);
    if(!list||list[0].part!==p)return '';
    const {sum,submitted}=total(list);
    return link(route('t'+k),`<span>${esc(t)}</span>${rowLead}${count(submitted?submitted+' / '+sum:sum)}${icon('right')}`,'taskrow');
  })}</section>`);
}
function errorPage(){
  wrongList=units.filter(x=>mistakes(x).length);
  if(!wrongList.length)return '<p class="empty">' + tr('暂无错题') + '</p>';
  return join(bank.sets,set=>{
    const list=wrongList.filter(u=>u.set===set);
    return !list.length?'':`<section><h2>${esc(set.title)}</h2>${join(list,u=>link(route('wrong',u),`<span>${esc(u.task)}</span>${rowLead}${count((u.module?'M'+u.module+' · ':'')+mistakes(u).map(number).join(', '))}${icon('right')}`,'taskrow'))}</section>`;
  });
}
function logPage(){
  if(!historyLog.length)return '<p class="empty">' + tr('暂无记录') + '</p>';
  let prev='';
  return join(historyLog,h=>{
    const u=byId.get(h.unit);if(!u)return '';
    const d=new Date(h.time),date=d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate());
    const heading=prev!==date?`<h2>${date}</h2>`:'';
    prev=date;
    const n=h.scores.filter(x=>x!==null).length;
    const score=n?h.scores.filter(Boolean).length+' / '+n:u.part==='S'?tr('录音'):u.kind==='build'?tr('核对'):words(h.values[0])+' words';
    return heading+link('log/'+h.time,`<time>${pad(d.getHours())}:${pad(d.getMinutes())}</time><span>${esc(u.set.title)}<span class="loglabel">${label(u)}</span></span>${rowLead}${count(score)}${icon('right')}`,'taskrow logrow');
  });
}
function render(event,review=null){
  if(dialog.open)dialog.close();
  stopSpeech();release();release=()=>{};Voice.detach();active=null;
  $$('audio,video',app).forEach(m=>m.pause());
  const [page,key,id]=location.hash.slice(1).split('/');
  if(page==='p'&&byId.has(id)&&(lists.has(key)||key==='wrong')){
    const u=byId.get(id),isWrong=key==='wrong';
    if(isWrong&&!wrongList.includes(u))wrongList=units.filter(x=>mistakes(x).length);
    const list=isWrong?wrongList:lists.get(key);
    if(!list.includes(u))directory(isWrong?'errors':'sets');
    else{
      const bad=isWrong?mistakes(u):[];
      if(!isWrong)last[key]=id;
      showUnit(key,list,u,review|| (bad.length?bad:u.items),null,Boolean(!review&&bad.length&&bad.every(checked)));
    }
  }else if(page==='log'){
    const h=historyLog.find(x=>String(x.time)===key);
    if(h&&byId.has(h.unit))showUnit('log',[],byId.get(h.unit),h.ids.map(x=>qs.get(x)),h);
    else directory('record');
  }else directory(page);
  window.scrollTo(0,0);
}
function returnTab(key){return key==='log'?'record':key==='wrong'?'errors':key[0]==='t'?'special':'sets'}
function showUnit(key,list,u,items,h=null,fresh=false){
  const locked=!!h||(!fresh&&items.every(checked));
  const index=list.indexOf(u),src=u.src,q=items[0];
  const back=returnTab(key);
  const val=h?Object.fromEntries(h.ids.map((x,i)=>[x,h.values[i]])):fresh?{}:answers;
  const scores=h?Object.fromEntries(h.ids.map((x,i)=>[x,h.scores[i]])):results;
  const selected={key,list,u,items,h,index,locked,val,scores,fresh};
  active=selected;
  const title=sections[u.part]+(u.module?' · Module '+u.module:'');
  document.title=title+' · '+u.set.title;
  const fs=document.fullscreenEnabled?action('full',icon(document.fullscreenElement?'shrink':'expand'),'square',tr('全屏')):'';
  const pages=total(lists.get(u.set.id+u.part).filter(x=>x.module===u.module)).sum;
  const grid=h?'':action('grid',`<span>${range(u)} / ${pages}</span>${icon('grid',18)}`,'gridbtn',tr('答题卡'));
  const top=`<header class="bar">
    ${link(back,icon('left',19)+'<span>'+esc(u.set.title)+'</span>','back',backLabel(names[back]))}
    <div class="running" lang="en">${title}</div><div class="tools">${grid}${fs}</div>
  </header>`;
  let content='';
  if(u.kind==='cloze')content=heading(u.task)+cloze(selected);
  if(u.kind==='passage')content=`<div class="split">${passage(src)}<section class="questions">${choices(selected)}</section></div>`;
  if(u.kind==='response'||u.kind==='listen')content=listening(selected);
  if(u.kind==='build')content=heading(u.task)+'<div id="tiles"></div>'+(locked?`<div class="answerkey ${tone(scores[q.uid])}">${symbol(scores[q.uid])}<span>${esc(q.key)}</span></div>`:'');
  if(q.minutes)content=essay(selected);
  if(u.part==='S')content=speaking(selected);
  if(locked && u.kind!=='passage' && u.part!=='L')content+=reviewNotes(items);
  const footer=navBar(selected,back);
  app.innerHTML=`<article class="sheet ${u.kind}">${top}<div class="exercise" lang="en">${content}</div>${footer}</article>`;
  if(u.kind==='build')Sentence.attach($('#tiles'),q,val[q.uid]||[],locked,v=>update(q.uid,v));
  if(!locked&&u.kind==='cloze')mountBlanks();
  if(q.minutes&&!locked)mountWriter(q);
  if(u.part==='S'){
    Voice.attach($('#voice'),q.uid,(uid,clipId)=>{
      answers[uid]=clipId;mark(u,[q]);
      if(active?.u===u&&!active.h){
        active.locked=true;
        const bar=$('footer');bar.outerHTML=navBar(active,back);
        if(!$('.script'))$('.speakingTask').insertAdjacentHTML('beforeend',scriptBox(q.text,'speechText'));
        if(!$('.notes'))$('.exercise').insertAdjacentHTML('beforeend',reviewNotes([q]));
      }
    },q.seconds??(u.kind==='interview'?45:0),val[q.uid],!!h);
  }
  mountMedia();
  save();
}
const heading=text=>`<h1>${esc(text)}</h1>`;
const tone=flag=>flag===true?'right':flag===false?'wrong':'';
const symbol=flag=>flag===null?'<span class="manual" lang="' + uiLang + '">' + tr('原卷答案') + '</span>':icon(flag?'check':'cross',18);
function update(uid,v){
  if(active?.fresh){
    startOver(active.items);active.fresh=false;active.val=answers;
  }
  answers[uid]=v;save();
  const btn=$('[data-do=submit]');
  if(btn)btn.disabled=!canSubmit(active);
}
function canSubmit({items,u,fresh}){
  return !fresh&&(u.kind==='build'&&items[0].grading==='manual'||items.some(q=>filled(q)));
}
function navBar(s,back){
  const {key,u,items,index,list,locked,h,scores}=s;
  const scored=items.filter(q=>scores[q.uid]!=null);
  const summary=locked&&scored.length?`<span class="score">${scored.filter(q=>scores[q.uid]).length} / ${scored.length}</span>`:'';
  const pdf=locked&&u.set.pdf&&u.page?`<a class="pdf" href="${esc(encodeURI(u.set.pdf))}#page=${u.page}" target="_blank" rel="noopener" aria-label="${pageLabel(u.page)}">${icon('pdf',17)}<span>p. ${u.page}</span></a>`:'';
  const prev=index>0?link(route(key,list[index-1]),icon('left',16)+tr('上一页'),'prev'):'';
  let next=index>=0&&index<list.length-1?link(route(key,list[index+1]),tr('下一页')+icon('right',16),locked?'primary':'next'):link(back,tr('返回目录'),locked?'primary':'next');
  let btn='';
  if(h){
    next=link(route(u.set.id+u.part,u),tr('原题')+icon('right',16),'primary');
  }else if(locked&&u.part!=='S'){
    btn=action('retry',tr('重做'),'plain');
  }else if(!locked&&u.part!=='S'){
    btn=`<button type="button" class="primary" data-do="submit"${canSubmit(s)?'':' disabled'}>${tr('提交')}</button>`;
  }
  return `<footer><div>${prev}${pdf}</div><div>${summary}${btn}${next}</div></footer>`;
}
function cloze({u,items,locked,val,scores}){
  let i=0;
  const body=esc(u.src.text).replace(/([a-zA-Z]+)(_+)/g,(_,prefix,holes)=>{
    const q=u.items[i++],v=esc(val[q.uid]);
    if(!items.includes(q))return esc(q.prefix+q.answer);
    if(locked){
      const ok=scores[q.uid];
      return `<span class="word ${tone(ok)}">${prefix}${!ok&&v?'<del>'+v+'</del>':''}<ins>${esc(q.answer)}</ins></span>`;
    }
    return `<span class="word">${prefix}<span class="slots" style="--n:${holes.length}"><input class="gap" type="text" value="${v}" data-uid="${q.uid}" maxlength="${holes.length}" aria-label="Blank ${q.id}" spellcheck="false" autocomplete="off" autocapitalize="none" autocorrect="off"><span class="strokes" aria-hidden="true">${'<i></i>'.repeat(holes.length)}</span></span></span>`;
  });
  return `<div class="clozetext">${body}</div>`;
}
function mountBlanks(){
  const blanks=$$('.gap');
  blanks.forEach((field,i)=>{
    field.oninput=e=>{
      if(e.isComposing)return;
      const v=field.value.replace(/[^a-z]/gi,'').slice(0,field.maxLength);
      if(v!==field.value)field.value=v;
      update(field.dataset.uid,v);
      if(v.length===field.maxLength&&e.inputType!=='deleteContentBackward'&&blanks[i+1]&&!blanks[i+1].value)blanks[i+1].focus();
    };
    field.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();blanks[i+1]?.focus()}
      if(e.key==='Backspace'&&!field.value&&i){e.preventDefault();blanks[i-1].focus()}
    };
  });
}
function passage(g){
  const email=/email/i.test(g.title);
  const lead=join(g.passage,(p,i)=>{
    const text=esc(p).replace(/\[([A-D])\]/g,'<b class="insert">[$1]</b>');
    if(email&&/^(From|To|Subject|Date):/.test(p))return '<div class="envelope">'+text.replace(/^(\w+):/,'<b>$1:</b>')+'</div>';
    if(!i&&!email&&p.length<57&&!/[.?!]$/.test(p))return '<h3>'+text+'</h3>';
    return '<p>'+text+'</p>';
  });
  return `<section class="source">${heading(g.title)}${lead}</section>`;
}
function reviewNotes(items){
  const body=join(items,q=>{
    const note=q.explanation || (isJapanese?q.explanation_ja:q.explanation_zh);
    if(q.sample)return '<p lang="en">'+esc(q.sample)+'</p>';
    if(!note)return '';
    const mark=q.prefix?q.prefix+q.answer:q.answer;
    return '<p>'+(mark?'<b lang="en">'+number(q)+'. '+esc(mark)+'</b>　':'')+esc(note)+'</p>';
  });
  return body?'<details class="notes" lang="'+uiLang+'"><summary>'+tr(items[0].sample?'参考作答':'答案解析')+' '+icon('down',14)+'</summary>'+body+'</details>':'';
}
function choices({items,u,val,locked,scores}){
  return join(items,q=>{
    const prompt=u.kind==='response'?'':esc(q.prompt);
    const alternatives=join(Object.entries(q.choices),([key,text])=>{
      const on=val[q.uid]===key,correct=locked&&key===q.answer;
      const c=correct?'right':on&&locked?'wrong':on?'selected':'';
      return `<label class="option ${c}"><input type="radio" name="${q.uid}" value="${key}" ${on?'checked':''} ${locked?'disabled':''}><span class="letter">${key}</span><span>${esc(text)}</span>${correct?icon('check',16):on&&locked?icon('cross',16):''}</label>`;
    });
    return `<section class="question">${prompt?`<h3><span>${q.id}.</span><span>${prompt}</span></h3>`:''}${alternatives}${locked?reviewNotes([q]):''}</section>`;
  });
}
function scriptBox(t,id='transcript'){
  return `<details class="script" id="${id}"><summary lang="${uiLang}">${tr('原文')} ${icon('down',14)}</summary><p>${esc(t)}</p></details>`;
}
function player(source){
  if(!source)return speechPlayer();
  const url=esc(encodeURI(source).replaceAll('#','%23').replaceAll('?','%3F'));
  if(/\.mp4$/i.test(source))return `<video aria-label="${tr('题目视频')}" preload="metadata" controls playsinline src="${url}"></video>`;
  return `<div class="player"><audio aria-label="${tr('题目录音')}" preload="metadata" src="${url}"></audio>${action('play',icon('play',21),'sound',tr('播放'))}<time class="elapsed">00:00</time><input type="range" aria-label="${tr('播放进度')}" value="0" min="0" max="1" step="0.05"><time class="duration">–:–</time>${action('rate','1×','rate',tr('播放速度'))}</div>`;
}
function mountMedia(){
  if($('.speech'))mountSpeech(active);
  for(const box of $$('.player')){
    const a=$('audio',box),bar=$('input',box),btn=$('.sound',box),rate=$('.rate',box);
    function repaint(){
      const on=!a.paused;
      btn.innerHTML=icon(on?'pause':'play',21);btn.setAttribute('aria-label',on?tr('暂停'):tr('播放'));
      if(!isFinite(a.duration))return;
      bar.max=a.duration;bar.value=a.currentTime;
      $('.duration',box).textContent=timeFmt(Math.ceil(a.duration));
      $('.elapsed',box).textContent=timeFmt(Math.floor(a.currentTime));
    }
    function failure(){btn.disabled=true;$('.duration',box).textContent=tr('无法播放')}
    a.onloadedmetadata=a.ondurationchange=a.onplay=a.onpause=a.onended=repaint;
    a.ontimeupdate=()=>{bar.value=a.currentTime;$('.elapsed',box).textContent=timeFmt(Math.floor(a.currentTime))};
    a.onerror=failure;
    bar.oninput=()=>{if(a.readyState)a.currentTime=Number(bar.value)};
    btn.onclick=()=>{if(a.paused)a.play().catch(err=>{if(err.name!=='AbortError')failure()});else a.pause()};
    rate.onclick=()=>{
      const speeds=[1,1.25,1.5,.75];
      a.playbackRate=speeds[(speeds.indexOf(a.playbackRate)+1)%speeds.length];
      rate.textContent=a.playbackRate+'×';
    };
    if(a.error)failure();else repaint();
  }
  for(const media of $$('audio,video'))media.addEventListener('play',()=>{
    for(const el of $$('audio,video'))if(el!==media)el.pause();
    stopSpeech();
  });
}
function listening(s){
  const g=s.u.src,single=s.u.kind==='response';
  return `<div class="audioTask">${heading(single?s.u.task:g.title)}${player(g.media?.at(-1))}${s.locked?scriptBox(single?g.prompt:g.transcript):''}</div><section class="questions">${choices(s)}</section>`;
}
function speaking({u,items,locked,h}){
  const q=items[0],scene=u.src.scenario.replace(/\s*(?:Listen to (?:your|the) |The researcher will ask )[\s\S]*/i,'');
  return `<div class="speakingTask">${heading(u.task)}<p>${esc(scene)}</p>${player(q.media)}<div id="voice" lang="${uiLang}"></div>${locked?scriptBox(q.text,'speechText'):''}</div>`;
}
function words(t){return (String(t||'').trim().match(/\S+/g)||[]).length}
function essay({u,items,locked,val}){
  const q=items[0],email=u.kind==='email',v=val[q.uid]||'';
  let topic,fields='';
  if(email){
    topic=`<p>${esc(q.scenario)}</p><p>${esc(q.instruction)}</p><ul>${join(q.requirements,t=>'<li>'+esc(t)+'</li>')}</ul>`;
    fields=`<div class="envelope"><b>To:</b> ${esc(q.recipient)}</div><div class="envelope"><b>Subject:</b> ${esc(q.subject)}</div>`;
  }else{
    topic=`<p>${esc(q.class)}</p><h3>${esc(q.professor)}</h3><p>${esc(q.topic)}</p><h3>Student 1</h3><p>${esc(q.student1)}</p><h3>Student 2</h3><p>${esc(q.student2)}</p>`;
  }
  const timer=locked?'':`<div class="clock">${action('time',icon('play',16),'clockBtn',tr('计时'))}<time>${timeFmt(q.minutes*60)}</time>${action('reset',icon('reset',15),'resetClock',tr('计时复位'))}</div>`;
  const wordcount=words(v);
  return `<div class="split"><section class="source">${heading(u.task)}${topic}</section><section class="writer">
    <div class="wordbar">${timer}<span id="count">${wordcount} word${wordcount===1?'':'s'}</span>${action('download',icon('save',17),'download',tr('导出作文'))}</div>
    ${fields}<textarea id="composition" aria-label="${esc(q.task)}" spellcheck="false" autocorrect="off" autocapitalize="none" ${locked?'readonly':''}>${esc(v)}</textarea></section></div>`;
}
function mountWriter(q){
  const box=$('#composition'),count=$('#count'),timer=$('.clock time'),start=$('.clockBtn');
  const max=q.minutes*60, get=()=>clocks[q.uid]??max;
  let end=0,handle;
  function draw(){
    const n=get();timer.textContent=timeFmt(n);timer.classList.toggle('wrong',!n);
    start.innerHTML=icon(end?'pause':'play',16);start.setAttribute('aria-label',end?tr('暂停'):tr('开始计时'));
    start.disabled=n===0;
  }
  function stop(){clearInterval(handle);end=0;draw();save()}
  function run(){
    if(!get())return;
    end=Date.now()+get()*1000;draw();
    handle=setInterval(()=>{
      const newVal=Math.max(0,Math.ceil((end-Date.now())/1000));
      if(get()===newVal)return;
      clocks[q.uid]=newVal;if(!newVal)stop();else{draw();save()}
    },250);
  }
  start.onclick=()=>end?stop():run();
  $('.resetClock').onclick=()=>{clocks[q.uid]=max;stop()};
  box.oninput=()=>{
    if(!end&&get()===max)run();
    const n=words(box.value);
    count.textContent=n+(n===1?' word':' words');update(q.uid,box.value);
  };
  release=stop;draw();
}
function showIndex(s){
  let header='';
  const rows=join(s.list,u=>{
    const group=esc(u.set.title)+'　'+sections[u.part]+(u.module?' '+u.module:'');
    const newGroup=header!==group;header=group;
    const state=done(u)?mistakes(u).length?'wrong':'right':'';
    const linkHTML=link(route(s.key,u),`<span>${range(u)}</span><span>${esc(u.task)}</span>${state?icon(state==='wrong'?'cross':'check',16):attempted(u)?'<i>·</i>':''}`,'entry '+state+(s.u===u?' current':''));
    return (newGroup?`<h3>${group}</h3>`:'')+linkHTML;
  });
  dialog.innerHTML=`<div class="dialoghead"><strong>${tr('答题卡')}</strong>${action('close',icon('cross'),'square',tr('关闭'))}</div><div class="entries">${rows}</div>`;
  dialog.showModal();
  $('.current',dialog)?.scrollIntoView({block:'center'});
}
function download(){
  const file=new Blob([$('#composition').value],{type:'text/plain;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=active.u.id+'.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function dispatch(e){
  const btn=e.target.closest('button[data-do]');
  if(!btn||btn.disabled||!active)return;
  const {u,items,locked,key}=active;
  switch(btn.dataset.do){
    case 'submit':
      if(!locked&&canSubmit(active)){mark(u,items);render(null,items)}
      break;
    case 'retry':
      if(locked){startOver(items);render();$('.gap, textarea')?.focus({preventScroll:true})}
      break;
    case 'download':download();break;
    case 'full':
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      else document.documentElement.requestFullscreen().catch(()=>{});
      break;
    case 'grid':showIndex(active);break;
    case 'close':dialog.close();break;
  }
}
document.addEventListener('click',dispatch);
dialog.addEventListener('click',e=>{
  if(e.target.closest('a'))dialog.close();
  if(e.target===dialog){
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  }
});
document.addEventListener('fullscreenchange',()=>{
  const b=$('[data-do=full]');
  if(b){b.innerHTML=icon(document.fullscreenElement?'shrink':'expand');b.setAttribute('aria-label',document.fullscreenElement?tr('退出全屏'):tr('全屏'))}
});
app.addEventListener('change',e=>{
  const field=e.target;
  if(field.type!=='radio'||!active||active.locked)return;
  for(const label of $$('.option',field.closest('.question')))label.classList.toggle('selected',label.contains(field));
  update(field.name,field.value);
});
window.addEventListener('hashchange',render);
window.addEventListener('pagehide',()=>{stopSpeech();release();Voice.detach();save()});
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
render();
