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
  assert.ok(app.innerHTML.includes(isJapanese?'サンプル問題':'示例卷'));
  assert.equal(types.length,12);
  assert.equal(qs.size,24);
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
      const v=q.tiles?q.order.map(word=>q.tiles.indexOf(word)):q.answer;
      assert.equal(grade(q,v),true);
      assert.equal(grade(q,''),false);
      answers[q.uid]=v;
    }
    mark(u,u.items);
    assert.ok(done(u));
  }
  assert.equal(total(units).right,20);
  const first=units[0],q=first.items[0];
  startOver([q]);answers[q.uid]='xxx';mark(first,[q]);
  assert.equal(mistakes(first).length,1);
  startOver([q]);answers[q.uid]=q.answer;mark(first,[q]);
  assert.equal(mistakes(first).length,0);
  assert.equal(JSON.parse(localStorage.getItem(storageKey)).results[q.uid],true);
  console.log(uiLang,'PASS: original sample, all task types, grading, retries and persistence');
`,env);
}
