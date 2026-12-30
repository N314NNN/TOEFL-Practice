// Optional on-device playback when a practice item has no recorded track.
let stopSpeech=()=>{};
function speechPlayer(){
  return `<div class="speech">${action('read',icon('play',21),'sound',tr('朗读'))}${action('rate','1×','rate',tr('播放速度'))}<output role="status"></output></div>`;
}
function mountSpeech({u,items}){
  const box=$('.speech'),button=$('.sound',box),speed=$('.rate',box),error=$('output',box);
  const engine=window.speechSynthesis;
  const text=u.part==='S'?items[0].text:u.kind==='response'?u.src.prompt:u.src.transcript;
  let run=0,playing=false,rate=1;
  function done(){
    playing=false;
    button.innerHTML=icon('play',21);
    button.setAttribute('aria-label',tr('朗读'));
  }
  function cancel(){
    run++;
    if(playing&&engine)engine.cancel();
    done();
  }
  stopSpeech=cancel;
  function failed(){
    if(!box.isConnected)return;
    done();
    error.textContent=tr('本地英语语音不可用');
    if(!$('.script'))box.insertAdjacentHTML('afterend',scriptBox(text));
  }
  function read(waitForVoices=true){
    if(!engine||!window.SpeechSynthesisUtterance)return failed();
    const voices=engine.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang))
      .sort((a,b)=>Number(/^en[-_]US/i.test(b.lang))-Number(/^en[-_]US/i.test(a.lang)));
    if(!voices.length&&waitForVoices){
      const pending=++run;
      setTimeout(()=>{if(pending===run&&box.isConnected)read(false)},450);
      return;
    }
    if(!voices.length)return failed();
    error.textContent='';
    $$('audio,video').forEach(m=>m.pause());
    const session=++run;
    playing=true;
    button.innerHTML=icon('pause',21);
    button.setAttribute('aria-label',tr('停止朗读'));
    // Short utterances also work on engines that stop after a long paragraph.
    const parts=text.split(/\n+/).filter(s=>s.trim()).flatMap(s=>{
      const second=/^Man:/i.test(s);
      const line=s.replace(/^(Man|Woman|Speaker \d|Professor|Student):\s*/i,'');
      return line.split(/(?<=[.!?])\s+(?=[A-Z])/).map(chunk=>({line:chunk,second}));
    });
    function speak(i){
      if(run!==session)return;
      if(i===parts.length)return done();
      const {line,second}=parts[i];
      const utterance=new SpeechSynthesisUtterance(line);
      utterance.voice=voices[second&&voices.length>1?1:0];
      if(voices.length===1&&second)utterance.pitch=.9;
      utterance.lang=utterance.voice.lang;
      utterance.rate=rate;
      utterance.onend=()=>speak(i+1);
      utterance.onerror=()=>{if(session===run)failed()};
      engine.speak(utterance);
    }
    speak(0);
  }
  button.onclick=()=>playing?cancel():read();
  speed.onclick=()=>{
    const speeds=[1,1.25,1.5,.75];
    rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];speed.textContent=rate+'×';
    if(playing){cancel();read()}
  };
  if(engine)engine.getVoices();
}
