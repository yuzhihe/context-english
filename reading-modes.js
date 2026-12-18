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
})();

