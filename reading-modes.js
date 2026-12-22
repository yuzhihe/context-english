(() => {
  const controls=document.querySelector('.mode-controls');
  if(!controls)return;
  const $=s=>document.querySelector(s), sections=[...document.querySelectorAll('.part-section')];
  const modeDialog=$('.mobile-mode-dialog'), desktopHost=$('.desktop-modes');
  const desktop=window.matchMedia('(min-width: 1024px)');
  controls.querySelector('.mode-heading').removeAttribute('autofocus');
  function placeControls(){
    const wasOpen=modeDialog.open;
    const move=()=>{
      (desktop.matches?desktopHost:modeDialog.querySelector('.mobile-mode-sheet')).append(controls);
      if(wasOpen&&desktop.matches)controls.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    };
    if(wasOpen){modeDialog.addEventListener('close',move,{once:true});window.closeOverlay(modeDialog);}else move();
  }
  placeControls();desktop.addEventListener('change',placeControls);
  let mode='weave';
  const prefKey='context-reading-display-v1';
  let savedPrefs={};
  try { savedPrefs=JSON.parse(localStorage.getItem(prefKey))||{}; } catch {}
  let recallContext=['weave','english'].includes(savedPrefs.context)?savedPrefs.context:'weave';
  const persistDisplay=()=>{try{localStorage.setItem(prefKey,JSON.stringify({translation:isEnabled($('#show-translation')),hints:isEnabled($('#show-hints')),context:recallContext}));}catch{}};
  const contextButtons=[...controls.querySelectorAll('[data-recall-context]')];
  const isEnabled=button=>button.getAttribute('aria-checked')==='true';
  const toggleOption=button=>{
    const enabled=!isEnabled(button);
    button.setAttribute('aria-checked',String(enabled));
    return enabled;
  };
  $('#show-translation').setAttribute('aria-checked',String(savedPrefs.translation!==false));
  document.body.classList.toggle('english-only',savedPrefs.translation===false);
  $('#show-hints').setAttribute('aria-checked',String(savedPrefs.hints!==false));
  contextButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.recallContext===recallContext)));
  // Revealed answers intentionally remain in memory for this page visit only.
  const revealed=new Set();
  const visiblePanel=section=>section.querySelector('[data-panel]:not([hidden])');
  const paragraphs=panel=>[...panel.querySelectorAll(':scope > p:not(.translation)')];
  const sourceMode=panel=>panel.dataset.panel==='recall'?recallContext:panel.dataset.panel;
  function capturePosition(){
    const line=Math.max(96,$('.site-header').getBoundingClientRect().bottom+24);
    const section=sections.filter(node=>node.getBoundingClientRect().top<=line+4).at(-1)||sections[0];
    const panel=visiblePanel(section), ps=paragraphs(panel);
    let chosen={part:section.id,paragraph:0,mode:sourceMode(panel)};
    const nodes=[...ps,...section.querySelectorAll('[data-study-block]')];
    for(const node of nodes){
      if(!node.getClientRects().length||node.getBoundingClientRect().top>line+4)continue;
      chosen={part:section.id,paragraph:node.hasAttribute('data-study-block')?Math.max(0,ps.length-1):ps.indexOf(node),mode:sourceMode(panel),...(node.hasAttribute('data-study-block')?{studyBlock:Number(node.dataset.studyBlock)}:{})};
    }
    return chosen;
  }
  function resolvePosition(position){
    const section=document.getElementById(position?.part);if(!section||!sections.includes(section))return null;
    if(Number.isInteger(position.studyBlock))return section.querySelector(`[data-study-block="${position.studyBlock}"]`)||section;
    const target=visiblePanel(section), targetParagraphs=paragraphs(target), index=Number(position.paragraph);
    if(!Number.isInteger(index)||index<0||!targetParagraphs[index])return section;
    if(position.mode&&position.mode!==sourceMode(target)){
      const source=section.querySelector(`[data-panel="${position.mode==='english'?'english':'weave'}"]`), sourceParagraphs=paragraphs(source);
      if(sourceParagraphs.length!==targetParagraphs.length){
        const signature=node=>[...node?.querySelectorAll('[data-term]')||[]].map(w=>w.dataset.term.toLowerCase()).sort().join('|');
        const key=signature(sourceParagraphs[index]);
        const corresponding=key&&targetParagraphs.find(node=>signature(node)===key);
        return corresponding||section;
      }
    }
    return targetParagraphs[index];
  }
  window.readerPosition={capture:capturePosition,resolve:resolvePosition};
  // Keep the paragraph at the reading line in place when a display preference
  // changes the height of every translated paragraph or hint above it.
  function redisplay(update) {
    const position = capturePosition();
    const anchor = resolvePosition(position);
    const before = anchor?.getBoundingClientRect().top;
    const reading = $('.article-hero').getBoundingClientRect().bottom < 96;
    update();
    if (!reading || !Number.isFinite(before)) return;
    const target = resolvePosition(position);
    if (target) window.scrollBy({top:target.getBoundingClientRect().top-before,behavior:'instant'});
  }
  const reset = $('#reset-recall');
  const count = document.createElement('output');
  count.className = 'recall-count';
  count.setAttribute('aria-label','本幕已揭示词数');
  reset.before(count);
  function showCount(){
    count.textContent = '已揭示 ' + revealed.size + ' / ' + document.querySelectorAll('.recall-blank').length;
    reset.disabled = !revealed.size;
  }
  function renderRecall(){
    window.closeWordPopover?.(false,true);
    const context=recallContext;
    sections.forEach((section,index)=>{
      const source=section.querySelector(`[data-panel="${context}"]`), panel=section.querySelector('[data-panel="recall"]');
      panel.replaceChildren(); panel.classList.toggle('weave-story',context==='weave');
      const paragraphs=context==='english'?[...source.querySelectorAll('p.english')]:[...source.children];
      let targetIndex=0;
      paragraphs.forEach(p=>{
        const copy=p.cloneNode(true);
        copy.querySelectorAll('.vocab').forEach(word=>{
          const term=word.dataset.term, key=`${index}:${term}:${targetIndex++}`;
          const cleanedHint=word.dataset.definition.replace(/（[^）]*[A-Za-z][^）]*）/g,'').replace(/\([^)]*[A-Za-z][^)]*\)/g,'');
          const hint=cleanedHint.toLowerCase().includes(term.toLowerCase())?'想一想':cleanedHint;
          const button=document.createElement('button');button.type='button';button.className='recall-blank';button.dataset.term=term;
          // Reuse the inline span so a revealed phrase wraps, speaks and saves
          // exactly like the corresponding term in reading mode.
          const show=()=>{
            word.classList.remove('is-word-active');
            word.classList.add('recall-blank','is-revealed');
            word.textContent=term;
            word.setAttribute('aria-label',term);
            word.removeAttribute('aria-expanded');
            window.bindVocabularyWord(word);
          };
          if(revealed.has(key)){show();return;}
          const hints=isEnabled($('#show-hints'));
          button.textContent=hints?hint:'______';
          button.setAttribute('aria-label',hints?'揭示答案：'+hint:'揭示答案');
          button.onclick=()=>{
            const focused=document.activeElement===button;
            revealed.add(key);
            show();
            button.replaceWith(word);
            if(focused)word.focus({preventScroll:true});
            showCount();
          };
          word.replaceWith(button);
        });panel.append(copy);
      });
    });
    showCount();
  }
  function switchMode(next,initial=false){
    if(next===mode&&!initial)return;
    const readingLine=Math.max(96,$('.site-header').getBoundingClientRect().bottom+24);
    const position=capturePosition();
    const below=$('.article-hero').getBoundingClientRect().bottom<readingLine;
    const section=document.getElementById(position.part);
    const headingTop=section.getBoundingClientRect().top;
    const atHeading=resolvePosition(position).getBoundingClientRect().top>readingLine+4;
    mode=next;document.body.dataset.readingMode=mode;
    const names={weave:['三明治','三明治阅读'],english:['英文','英文阅读'],recall:['回忆','回忆练习']};
    $('.mobile-mode-label').textContent=names[mode][0];
    $('.mobile-mode-open').setAttribute('aria-label',`阅读模式，当前${names[mode][1]}`);
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==mode);
    // The sheet must keep its outgoing height until it has slid off screen.
    const showOptions=()=>{
      $('#translation-option').hidden=mode!=='english';
      $('#recall-options').hidden=mode!=='recall';
    };
    if(modeDialog.open)modeDialog.addEventListener('close',showOptions,{once:true});
    else showOptions();
    if(mode==='recall')renderRecall();
    if(window.closeWordPopover)window.closeWordPopover();else document.querySelector('.popover-close')?.click();
    try{localStorage.setItem('context-reading-mode',mode);}catch{}
    if(!initial&&below&&atHeading){
      window.scrollBy({top:section.getBoundingClientRect().top-headingTop,behavior:'instant'});
    }else if(!initial&&below){
      const target=resolvePosition(position);
      if(target){
        const margin=target.style.scrollMarginTop;
        target.style.scrollMarginTop=`${readingLine}px`;
        target.scrollIntoView({block:'start',behavior:'instant'});
        target.style.scrollMarginTop=margin;
      }
    }
    window.dispatchEvent(new Event('scroll'));
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{switchMode(b.dataset.mode);if(modeDialog.open)modeDialog.dispatchEvent(new Event('dismiss'));});
  $('#show-translation').onclick=()=>redisplay(()=>{
    document.body.classList.toggle('english-only',!toggleOption($('#show-translation')));
    persistDisplay();
  });
  contextButtons.forEach(button=>button.onclick=()=>{
    if(recallContext===button.dataset.recallContext)return;
    redisplay(()=>{
      recallContext=button.dataset.recallContext;
      contextButtons.forEach(option=>option.setAttribute('aria-pressed',String(option===button)));
      revealed.clear();renderRecall();persistDisplay();
    });
  });
  $('#show-hints').onclick=()=>redisplay(()=>{toggleOption($('#show-hints'));renderRecall();persistDisplay();});
  reset.onclick=()=>redisplay(()=>{revealed.clear();renderRecall();});
  let saved='weave';try{saved=localStorage.getItem('context-reading-mode')||saved;}catch{}
  switchMode(['weave','english','recall'].includes(saved)?saved:'weave',true);

  // Per-part English Read-Along using browser speechSynthesis (active in English mode only).
  (() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const seg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
    const rates = [0.8, 1.0, 1.2];
    let rateIdx = 1;
    let activePart = null;
    let queue = [];
    let cursor = 0;
    let activeBar = null;
    let activeSpan = null;
    let tokenId = 0;

    function clearHighlight() {
      if (!activeSpan) return;
      const parent = activeSpan.parentNode;
      if (parent) {
        while (activeSpan.firstChild) parent.insertBefore(activeSpan.firstChild, activeSpan);
        activeSpan.remove();
        parent.normalize();
      }
      activeSpan = null;
    }

    const RA_PLAY_ICON = '<svg class="is-fill" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    const RA_STOP_ICON = '<svg class="is-fill" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>';
    const RA_PREV_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
    const RA_NEXT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>';

    function stopAll() {
      tokenId++;
      try { synth.cancel(); } catch {}
      clearHighlight();
      if (activeBar) {
        const play = activeBar.querySelector('.ra-play');
        play.setAttribute('aria-pressed', 'false');
        play.setAttribute('aria-label', '朗读本节');
        play.innerHTML = RA_PLAY_ICON + '<span>朗读本节</span>';
        const steps = activeBar.querySelector('.ra-step-group');
        steps?.classList.remove('is-open');
        steps?.setAttribute('aria-hidden', 'true');
        if (steps) steps.inert = true;
      }
      activePart = null;
      activeBar = null;
      queue = [];
      cursor = 0;
    }
    window.stopReadAlong = stopAll;

    function collectSentences(section) {
      const panel = section.querySelector('[data-panel="english"]');
      if (!panel) return [];
      const items = [];
      for (const p of panel.querySelectorAll('p.english')) {
        const text = p.textContent || '';
        const parts = seg
          ? [...seg.segment(text)].map(s => ({ text: s.segment.trim(), start: s.index, end: s.index + s.segment.length }))
          : [...text.matchAll(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)].map(m => ({ text: m[0].trim(), start: m.index, end: m.index + m[0].length }));
        for (const part of parts) {
          if (part.text.length > 1) items.push({ p, ...part });
        }
      }
      return items;
    }

    function highlightItem(item) {
      clearHighlight();
      if (!item?.p) return;
      const walker = document.createTreeWalker(item.p, NodeFilter.SHOW_TEXT);
      let pos = 0, startNode = null, startOff = 0, endNode = null, endOff = 0;
      let node;
      while ((node = walker.nextNode())) {
        const len = node.nodeValue.length;
        if (!startNode && pos + len > item.start) { startNode = node; startOff = Math.max(0, item.start - pos); }
        if (pos + len >= item.end) { endNode = node; endOff = Math.max(0, item.end - pos); break; }
        pos += len;
      }
      if (!startNode || !endNode) return;
      try {
        const range = document.createRange();
        range.setStart(startNode, startOff);
        range.setEnd(endNode, endOff);
        const span = document.createElement('span');
        span.className = 'is-reading-sentence';
        if (startNode === endNode) {
          range.surroundContents(span);
          activeSpan = span;
        }
        item.p.classList.add('is-reading-para');
        setTimeout(() => item.p.classList.remove('is-reading-para'), 1200);
        const r = item.p.getBoundingClientRect();
        if (r.top < 80 || r.bottom > innerHeight - 60) {
          item.p.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      } catch {
        // Fallback: paragraph highlight only when sentence crosses inline vocab spans.
        item.p.classList.add('is-reading-para');
      }
    }

    function pickVoice() {
      const voices = synth.getVoices?.() || [];
      return voices.find(v => /en[-_]US/i.test(v.lang) && /natural|neural|samantha|ava|aria|google/i.test(v.name))
        || voices.find(v => /en[-_]US/i.test(v.lang))
        || voices.find(v => /^en/i.test(v.lang))
        || null;
    }

    function speakCurrent(id) {
      if (id !== tokenId || !activePart || cursor < 0 || cursor >= queue.length) {
        if (id === tokenId) stopAll();
        return;
      }
      const item = queue[cursor];
      highlightItem(item);
      const utter = new SpeechSynthesisUtterance(item.text);
      const voice = pickVoice();
      if (voice) utter.voice = voice;
      utter.lang = 'en-US';
      utter.rate = rates[rateIdx];
      utter.onend = () => {
        if (id !== tokenId) return;
        cursor++;
        speakCurrent(id);
      };
      utter.onerror = () => { if (id === tokenId) stopAll(); };
      synth.speak(utter);
    }

    function start(section, bar) {
      stopAll();
      const items = collectSentences(section);
      if (!items.length) return;
      activePart = section;
      activeBar = bar;
      queue = items;
      cursor = 0;
      const play = bar.querySelector('.ra-play');
      play.setAttribute('aria-pressed', 'true');
      play.setAttribute('aria-label', '停止朗读');
      play.innerHTML = RA_STOP_ICON + '<span>停止</span>';
      const steps = bar.querySelector('.ra-step-group');
      if (steps) {
        steps.inert = false;
        steps.setAttribute('aria-hidden', 'false');
        steps.classList.add('is-open');
      }
      speakCurrent(++tokenId);
    }

    for (const section of sections) {
      const heading = section.querySelector('h2');
      if (!heading || !section.querySelector('[data-panel="english"] p.english')) continue;
      const bar = document.createElement('div');
      bar.className = 'read-along-bar';
      bar.innerHTML =
        `<button type="button" class="ra-btn ra-play" aria-pressed="false" aria-label="朗读本节">${RA_PLAY_ICON}<span>朗读本节</span></button>` +
        `<span class="ra-step-group" aria-hidden="true" inert>` +
        `<button type="button" class="ra-btn ra-prev" aria-label="上一句" title="上一句">${RA_PREV_ICON}</button>` +
        `<button type="button" class="ra-btn ra-next" aria-label="下一句" title="下一句">${RA_NEXT_ICON}</button>` +
        `</span>` +
        '<button type="button" class="ra-btn ra-rate" aria-label="切换朗读语速" title="切换语速">1.0×</button>';
      heading.after(bar);
      bar.querySelector('.ra-play').addEventListener('click', () => {
        if (activePart === section) stopAll();
        else start(section, bar);
      });
      bar.querySelector('.ra-prev').addEventListener('click', () => {
        if (activePart !== section) return;
        cursor = Math.max(0, cursor - 1);
        try { synth.cancel(); } catch {}
        speakCurrent(++tokenId);
      });
      bar.querySelector('.ra-next').addEventListener('click', () => {
        if (activePart !== section) return;
        cursor = Math.min(queue.length - 1, cursor + 1);
        try { synth.cancel(); } catch {}
        speakCurrent(++tokenId);
      });
      bar.querySelector('.ra-rate').addEventListener('click', (e) => {
        rateIdx = (rateIdx + 1) % rates.length;
        const label = rates[rateIdx].toFixed(1) + '×';
        document.querySelectorAll('.ra-rate').forEach(b => b.textContent = label);
        if (activePart === section) {
          try { synth.cancel(); } catch {}
          speakCurrent(++tokenId);
        }
        e.currentTarget.focus({ preventScroll: true });
      });
    }

    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', stopAll));
    addEventListener('pagehide', stopAll);
  })();
})();

