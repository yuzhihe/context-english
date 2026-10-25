(() => {
  const controls=document.querySelector('.mode-controls');
  if(!controls)return;
  const $=s=>document.querySelector(s), sections=[...document.querySelectorAll('.part-section')];
  const modeDialog=$('.mobile-mode-dialog'), desktopHost=$('.desktop-modes');
  const desktop=window.matchMedia('(min-width: 1200px)');
  function placeControls(){
    const wasOpen=modeDialog.open;
    if(wasOpen)modeDialog.close();
    (desktop.matches?desktopHost:modeDialog.querySelector('.mobile-mode-sheet')).append(controls);
    if(wasOpen&&desktop.matches)controls.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  placeControls();desktop.addEventListener('change',placeControls);
  let mode='weave';
  let recallContext='weave';
  const contextButtons=[...controls.querySelectorAll('[data-recall-context]')];
  const isEnabled=button=>button.getAttribute('aria-checked')==='true';
  const toggleOption=button=>{
    const enabled=!isEnabled(button);
    button.setAttribute('aria-checked',String(enabled));
    return enabled;
  };
  const revealed=new Set();
  function renderRecall(){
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
          const show=()=>{button.textContent=term;button.setAttribute('aria-label',term);button.classList.add('is-revealed');};
          if(revealed.has(key))show();else{button.textContent=isEnabled($('#show-hints'))?hint:'______';button.setAttribute('aria-label',`揭示答案${isEnabled($('#show-hints'))?'：'+hint:''}`);}
          button.onclick=()=>{revealed.add(key);show();};word.replaceWith(button);
        });panel.append(copy);
      });
    });
  }
  function switchMode(next,initial=false){
    if(next===mode&&!initial)return;
    const readingLine=$('.site-header').getBoundingClientRect().bottom+20;
    let anchor=sections[0],paragraphIndex=0;
    // Fragment alignment can land a fraction of a pixel below the reading line.
    for(const section of sections)if(section.getBoundingClientRect().top<=readingLine+4)anchor=section;
    const oldPanel=anchor.querySelector(`[data-panel="${mode}"]`);
    [...oldPanel.querySelectorAll(':scope > p:not(.translation)')].forEach((p,i)=>{if(p.getBoundingClientRect().top<=readingLine)paragraphIndex=i;});
    const below=window.scrollY>$('.article-hero').offsetHeight;
    mode=next;document.body.dataset.readingMode=mode;
    const names={weave:['三明治','三明治阅读'],english:['英文','英文阅读'],recall:['回忆','回忆练习']};
    $('.mobile-mode-label').textContent=names[mode][0];
    $('.mobile-mode-open').setAttribute('aria-label',`阅读模式，当前${names[mode][1]}`);
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==mode);
    $('#translation-option').hidden=mode!=='english';$('#recall-options').hidden=mode!=='recall';
    if(mode==='recall')renderRecall();
    if(window.closeWordPopover)window.closeWordPopover();else document.querySelector('.popover-close')?.click();
    try{localStorage.setItem('context-reading-mode',mode);}catch{}
    if(!initial&&below){const panel=anchor.querySelector(`[data-panel="${mode}"]`);const target=panel.querySelectorAll(':scope > p:not(.translation)')[paragraphIndex]||anchor;window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-readingLine),behavior:'instant'});}
    window.dispatchEvent(new Event('scroll'));
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{switchMode(b.dataset.mode);if(modeDialog.open)modeDialog.dispatchEvent(new Event('dismiss'));});
  $('#show-translation').onclick=()=>document.body.classList.toggle('english-only',!toggleOption($('#show-translation')));
  contextButtons.forEach(button=>button.onclick=()=>{
    if(recallContext===button.dataset.recallContext)return;
    recallContext=button.dataset.recallContext;
    contextButtons.forEach(option=>option.setAttribute('aria-pressed',String(option===button)));
    revealed.clear();renderRecall();
  });
  $('#show-hints').onclick=()=>{toggleOption($('#show-hints'));renderRecall();};
  $('#reset-recall').onclick=()=>{revealed.clear();renderRecall();};
  let saved='weave';try{saved=localStorage.getItem('context-reading-mode')||saved;}catch{}
  switchMode(['weave','english','recall'].includes(saved)?saved:'weave',true);
})();
