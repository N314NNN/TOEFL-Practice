const Sentence = (() => {
  const clean = s => s.replace(/[‘’]/g, "'").trim().toLowerCase();

  function grade(q, chosen) {
    if (q.grading === 'manual' || !q.order) return null;
    return Array.isArray(chosen) && chosen.length === q.order.length &&
      new Set(chosen).size === chosen.length &&
      q.order.every((word, i) => Number.isInteger(chosen[i]) &&
        q.tiles[chosen[i]] != null && clean(q.tiles[chosen[i]]) === clean(word));
  }

  function attach(container, q, chosen = [], locked = false, onChange = () => {}) {
    function make(tag, cls, text = '') {
      const el = document.createElement(tag);
      el.className = 'snt-' + cls;
      if (tag === 'button') el.type = 'button';
      el.textContent = text;
      return el;
    }
    const task = make('section', 'task');
    task.lang = 'en';
    const line = make('div', 'line');
    const pool = make('div', 'pool');
    const slots = [], tiles = [], values = [];
    const parts = q.template.replace(/\s+([.,?!])/g, '$1').split(/_+/);
    line.append(parts[0]);
    for (const suffix of parts.slice(1)) {
      const index = slots.length;
      const id = chosen?.[index];
      const slot = make(locked ? 'span' : 'button', 'slot');
      slots.push(slot);
      values.push(Number.isInteger(id) && q.tiles[id] != null && !values.includes(id) ? id : null);
      // Keep punctuation on the same line as its word.
      const mark = suffix.match(/^[.,?!]+/)?.[0] || '';
      const group = make('span', 'group');
      group.append(slot, mark);
      line.append(group, suffix.slice(mark.length));
    }
    let current = values.indexOf(null);
    task.append(make('p', 'question', q.question), line);
    if (!locked) {
      q.tiles.forEach((word, i) => {
        const tile = make('button', 'tile', word);
        pool.append(tile);
        tiles.push(tile);
        connect(tile, () => i, () => {
          if (current !== -1) place(i, current);
        });
      });
      slots.forEach((el, i) => connect(el, () => values[i], () => selectSlot(i)));
      task.append(pool);
    }
    container.replaceChildren(task);
    refresh();

    function refresh() {
      slots.forEach((el, i) => {
        const word = q.tiles[values[i]] || '';
        el.textContent = word && !i && !parts[0].trim() ? word[0].toUpperCase() + word.slice(1) : word;
        if (!locked) {
          el.setAttribute('aria-label', 'Blank ' + (i + 1) + (word ? ', ' + word : ''));
          el.setAttribute('aria-pressed', String(i === current));
          el.classList.toggle('snt-filled', !!word);
        }
      });
      const focus = tiles.indexOf(document.activeElement);
      tiles.forEach((el, i) => { el.disabled = values.includes(i); });
      if (focus >= 0 && tiles[focus].disabled) {
        const next = tiles.slice(focus + 1).concat(tiles).find(el => !el.disabled);
        (current >= 0 && next || slots[values.indexOf(focus)]).focus({ preventScroll: true });
      }
    }

    function selectSlot(i) {
      const changed = values[i] !== null;
      current = i;
      values[i] = null;
      refresh();
      if (changed) onChange(values.slice());
    }

    function place(id, i) {
      const prev = values.indexOf(id);
      if (prev === i) return;
      if (prev >= 0) values[prev] = values[i];
      values[i] = id;
      current = values.indexOf(null, i + 1);
      if (current < 0) current = values.indexOf(null);
      refresh();
      onChange(values.slice());
    }

    // Pointer capture keeps mouse, pen, and touchscreen operations identical.
    function connect(el, getId, activate) {
      let pointer, ghost, target, dragged = false;
      el.addEventListener('click', e => {
        if (!dragged || e.detail === 0) activate();
      });
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary) return;
        dragged = false;
        if (getId() == null) return;
        pointer = e;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', e => {
        if (e.pointerId !== pointer?.pointerId) return;
        const x = e.clientX, y = e.clientY;
        if (!ghost) {
          if (Math.hypot(x - pointer.clientX, y - pointer.clientY) < 6) return;
          dragged = true;
          ghost = make('span', 'drag', el.textContent);
          ghost.setAttribute('aria-hidden', 'true');
          task.append(ghost);
        }
        ghost.style.left = x + 'px';
        ghost.style.top = y + 'px';
        target?.classList.remove('snt-over');
        target = document.elementFromPoint(x, y)?.closest('.snt-slot');
        if (!slots.includes(target)) target = null;
        target?.classList.add('snt-over');
      });
      function finish(e) {
        if (e.pointerId !== pointer?.pointerId) return;
        pointer = null;
        ghost?.remove();
        ghost = null;
        target?.classList.remove('snt-over');
        target = null;
        if (!dragged || e.type !== 'pointerup') return;
        const dest = document.elementFromPoint(e.clientX, e.clientY);
        const i = slots.indexOf(dest?.closest('.snt-slot'));
        if (i >= 0) place(getId(), i);
        else if (pool.contains(dest) && slots.includes(el)) selectSlot(slots.indexOf(el));
      }
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(event, finish);
    }
  }
  return { attach, grade };
})();
