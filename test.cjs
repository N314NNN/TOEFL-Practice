// Run with Node.js 18+ from a source checkout.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname,name),"utf8");
for(const lang of ["zh-CN","ja"]){
const scripts = [...read(lang==="ja"?"index-ja.html":"index.html").matchAll(/<script src="([^"]+)"/g)].map(m=>read(m[1]));
let stored;
const el = {addEventListener(){},querySelectorAll(){return []},querySelector(){return el}};
const env = {
  document:{...el,documentElement:{lang}}, window:{addEventListener(){},scrollTo(){}}, location:{hash:""},
  localStorage:{getItem(){return stored},setItem(k,v){stored=v}}, assert, console
};
vm.runInNewContext(scripts.join("\n")+`
  assert.ok(app.innerHTML.includes(isJapanese?'模擬テスト':'套题练习'));
  assert.ok(app.innerHTML.includes(isJapanese?'オリジナル模試':'原创模拟卷'));
  assert.equal(types.length,12);
  assert.equal(bank.sets.length,7);
  assert.equal(qs.size,679);
  assert.equal(units.length,378);
  for(const set of bank.sets){
    assert.ok(app.innerHTML.includes(set.name));
    assert.equal(total(lists.get(set.id)).sum,97);
    for(const [part,n] of Object.entries({R:40,L:34,W:12,S:11})){
      assert.equal(total(lists.get(set.id+part)).sum,n);
    }
    assert.deepEqual(set.listening.map(m=>m.responses.length+m.groups.reduce((a,g)=>a+g.questions.length,0)),[18,16]);
    assert.ok(set.speaking.repeat.questions.every(q=>[8,10,12].includes(q.seconds)));
    assert.ok(set.speaking.interview.questions.every(q=>q.seconds===45));
  }
  for(const tab of Object.keys(names)){
    directory(tab);
    assert.ok(!app.innerHTML.includes('undefined'));
  }
  for(const [i,t] of types.entries()){
    assert.equal(total(lists.get('t'+i)).sum,bank.item_counts[t]);
  }
  for(const u of units){
    const ctx={u,items:u.items,locked:false,val:answers,scores:results};
    if(u.kind==='cloze') assert.equal(cloze(ctx).split('<input').length-1,10);
    if(u.part==='L') assert.ok(listening(ctx).includes('class="speech"'));
    if(u.part==='S') assert.ok(speaking(ctx).includes('class="speech"'));
    if(u.items[0].minutes) assert.ok(essay(ctx).includes('<textarea'));
    for(const q of u.items){
      if(q.grading==='manual'){assert.equal(grade(q,''),null);continue}
      if(q.choices) assert.ok(q.choices[q.answer]);
      if(q.length) assert.equal(q.answer.length,q.length);
      const used=new Set();
      const v=q.tiles?q.order.map(word=>{
        const i=q.tiles.findIndex((w,i)=>!used.has(i)&&w===word);used.add(i);return i;
      }):q.answer;
      const notes=reviewNotes([q]);
      assert.ok(notes.includes(isJapanese?'解説':'答案解析'));
      assert.ok(notes.includes(esc(isJapanese?q.explanation_ja:q.explanation_zh)));
      if(q.choices){
        const paper=choices({...ctx,items:[q]});
        assert.ok(!paper.includes('class="notes"'));
        assert.ok(choices({...ctx,items:[q],locked:true}).includes(notes));
      }
      assert.equal(grade(q,v),true);
      assert.equal(grade(q,''),false);
      answers[q.uid]=v;
    }
    mark(u,u.items);
    assert.ok(done(u));
  }
  assert.equal(total(units).right,588);
  for(const set of bank.sets) assert.equal(total(lists.get(set.id)).right,84);
  const first=units[0],q=first.items[0];
  startOver([q]);answers[q.uid]='xxx';mark(first,[q]);
  assert.equal(mistakes(first).length,1);
  startOver([q]);answers[q.uid]=q.answer;mark(first,[q]);
  assert.equal(mistakes(first).length,0);
  assert.equal(JSON.parse(localStorage.getItem(storageKey)).results[q.uid],true);
  console.log(uiLang,'PASS: seven tests, all task types, grading, retries and persistence');
`,env);
}
