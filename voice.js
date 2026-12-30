const Voice = (() => {
  const clips = new Map();
  let current = null;
  let opening;

  function database() {
    if (!opening) {
      opening = new Promise((resolve, reject) => {
        const req = indexedDB.open('practice-original-voice', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('clips');
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => { db.close(); opening = null; };
          resolve(db);
        };
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(new Error('IndexedDB blocked'));
      }).catch(err => { opening = null; throw err; });
    }
    return opening;
  }

  async function store(uid, blob) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('clips', blob ? 'readwrite' : 'readonly');
      const table = tx.objectStore('clips');
      const req = blob ? table.put(blob, uid) : table.get(uid);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }

  function css() {
    if (document.getElementById('voice-css')) return;
    const styles = document.createElement('style');
    styles.id = 'voice-css';
    styles.textContent = [
      '.voice-line,.voice-clip{display:flex;align-items:center;flex-wrap:wrap;gap:1em}',
      '.voice-line button{min-width:6em}',
      '.voice-line time{font-size:1.12em;font-variant-numeric:tabular-nums;line-height:1}',
      '.voice-line output{font-size:.84em;color:#913b2c}',
      '.voice-clip{margin-top:1.15em;gap:.6em;max-width:26em}',
      '.voice-clip[hidden]{display:none}',
      '.voice-clip audio{display:block;flex:1 1 auto;width:0;min-width:0;height:40px}',
      '.voice-clip a{display:grid;place-items:center;color:var(--ink);width:36px;height:36px}'
    ].join('\n');
    document.head.append(styles);
  }

  function detach() {
    if (!current) return;
    const old = current;
    current = null;
    old.dispose();
  }

  function attach(container, uid, onSaved, limitSeconds = 0, previousId = null, readOnly = false) {
    detach();
    css();
    container.innerHTML =
      '<div class="voice-line"><button type="button" class="primary">' + tr('录音') + '</button>' +
      '<time></time><output role="status"></output></div>' +
      '<div class="voice-clip" hidden><audio controls preload="metadata" aria-label="' + tr('我的录音') + '"></audio>' +
      '<a aria-label="' + tr('下载录音') + '"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg></a></div>';
    const get = tag => container.querySelector(tag);
    const button = get('button'), time = get('time'), status = get('output');
    if (readOnly) {
      button.hidden = true;
      button.style.display = time.style.display = 'none';
    }
    const clip = get('.voice-clip'), player = get('audio'), link = get('a');
    const limit = Math.max(0, Number(limitSeconds) || 0);
    let recorder, timer, cutoff, url, busy = false, started;
    const session = current = { uid, preview, dispose() {
      stop();
      player.pause();
      if (url) URL.revokeObjectURL(url);
      button.onclick = null;
    } };
    const active = () => current === session;
    const show = seconds => {
      const two = n => String(n).padStart(2, '0');
      time.textContent = two(Math.floor(seconds / 60)) + ':' + two(seconds % 60);
    };
    function preview(blob) {
      if (!active() || !blob || !blob.size) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      link.download = uid + (/mp4/i.test(blob.type) ? '.m4a' : /ogg/i.test(blob.type) ? '.ogg' : '.webm');
      player.src = link.href = url;
      clip.hidden = busy;
      if (!busy) button.textContent = tr('重录');
    }
    function reset(error) {
      busy = button.disabled = false;
      button.textContent = url ? tr('重录') : tr('录音');
      clip.hidden = !url;
      status.textContent = error || '';
    }
    function release(stream) {
      clearTimeout(cutoff);
      clearInterval(timer);
      if (stream) stream.getTracks().forEach(track => track.stop());
    }
    function stop() {
      if (!recorder || recorder.state === 'inactive') return;
      button.disabled = true;
      recorder.stop();
      release(recorder.stream);
    }
    async function record() {
      if (busy || !active()) return;
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        status.textContent = tr('浏览器无法录音');
        return;
      }
      status.textContent = '';
      busy = button.disabled = clip.hidden = true;
      player.pause();
      let stream;
      try {
        stopSpeech();
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active()) { release(stream); return; }
        document.querySelectorAll('audio,video').forEach(el => el.pause());
        const parts = [];
        const rec = recorder = new MediaRecorder(stream);
        let failed = false;
        rec.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
        rec.onerror = () => { failed = true; release(stream); };
        rec.onstop = () => {
          release(stream);
          recorder = null;
          if (failed || !parts.length) { reset(tr('录音失败')); return; }
          const blob = new Blob(parts, { type: parts[0].type || rec.mimeType });
          // Keep a playable copy even when private browsing disallows storage.
          const clipId = uid + '-' + Date.now();
          clips.set(clipId, blob);
          reset();
          if (current?.uid === uid && !readOnly) preview(blob);
          store(clipId, blob).then(()=>clips.delete(clipId)).catch(() => {
            if (active() && clips.get(clipId) === blob) status.textContent = tr('录音仅本次可用');
          });
          if (onSaved) onSaved(uid,clipId);
        };
        rec.start();
        started = performance.now();
        show(limit);
        button.disabled = false;
        button.textContent = tr('停止');
        timer = setInterval(() => {
          const elapsed = Math.floor((performance.now() - started) / 1000);
          show(limit ? Math.max(0, limit - elapsed) : elapsed);
        }, 200);
        if (limit) cutoff = setTimeout(() => { show(0); stop(); }, limit * 1000);
      } catch (err) {
        release(stream);
        recorder = null;
        reset(err.name === 'NotAllowedError' ? tr('麦克风未授权') :
          err.name === 'NotFoundError' ? tr('未找到麦克风') : tr('无法启动录音'));
      }
    }
    show(limit);
    button.onclick = () => recorder ? stop() : record();
    if (!previousId) return;
    if (clips.has(previousId)) preview(clips.get(previousId));
    else store(previousId).then(blob => {
      if (url || busy || !active()) return;
      if (blob) preview(blob);
      else status.textContent=tr('未找到录音');
    }).catch(() => {
      if (active() && !busy && !url) status.textContent = tr('录音存储不可用');
    });
  }

  return { attach, detach };
})();
