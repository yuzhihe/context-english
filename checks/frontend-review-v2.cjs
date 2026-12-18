// Run against a local server only. API responses are mocked; external network is blocked.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:8811';
let passed=0;
const ok=(condition,label)=>{assert.ok(condition,label);passed++;console.log('PASS '+label)};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const errors=[];
 async function setup(width,theme,logged=false,fast=false){
  const c=await browser.newContext({viewport:{width,height:844},hasTouch:width<1024});
  await c.addInitScript(({theme,logged,fast})=>{
   localStorage.setItem('context-theme',theme);
   if(logged)sessionStorage.setItem('context-session','test-token');
   if(fast){const original=setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,[15000,45000].includes(ms)?80:ms,...args);}
  },{theme,logged,fast});
  const mock={holdAI:false,holdLogout:false,holdLogin:false,sessionDelay:0,cloud:null,requests:[],user:logged?{email:'reader@example.test'}:null};
  await c.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin)return r.abort();
   if(!u.pathname.startsWith('/api/'))return r.continue();
   const endpoint=u.pathname.slice(5),body=r.request().postDataJSON();mock.requests.push({endpoint,body});
   const state=mock.cloud||{progress:{},preferences:{theme,size:'normal',updatedAt:1},lastArticle:null};
   if(endpoint==='ai'&&mock.holdAI||endpoint==='logout'&&mock.holdLogout||endpoint==='login'&&mock.holdLogin)return;
   if(endpoint==='session'&&mock.sessionDelay)await new Promise(done=>setTimeout(done,mock.sessionDelay));
   let data={user:mock.user,state};
   if(endpoint==='login'){mock.user={email:'reader@example.test'};data={token:'login-token',user:mock.user,state,expiresAt:Date.now()+3600000};}
   if(endpoint==='state')data={state:body};
   if(endpoint==='ai')data={result:{reply:'测试回复'}};
   await r.fulfill({json:data}).catch(()=>{});
  });
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  return {c,p,mock};
 }
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 async function open(p,selector){await p.locator(selector).evaluateAll(nodes=>nodes.find(n=>n.getClientRects().length).click());await pause(420);}
 async function drag(p,selector,distance){await p.locator(selector).evaluate((handle,distance)=>{
  const r=handle.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const fire=(type,dy,t)=>{const touch=new Touch({identifier:1,target:handle,clientX:x,clientY:y+dy});const e=new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[touch],changedTouches:[touch]});Object.defineProperty(e,'timeStamp',{value:t});handle.dispatchEvent(e)};
  fire('touchstart',0,1);fire('touchmove',16,50);fire('touchmove',distance,300);fire('touchend',distance,500);
 },distance);}
 for(const width of [390,1440])for(const theme of ['light','dark']){
  const {c,p,mock}=await setup(width,theme,true);const label=`${width}/${theme}`;
  await p.goto(origin+'/articles/01/index.html');await pause(100);
  ok((await p.title()).endsWith(' · Context English'),label+' #15 article title');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' no horizontal overflow');
  ok(await p.evaluate(()=>{
    const style=getComputedStyle(document.documentElement);
    const luminance=key=>style.getPropertyValue(key).trim().match(/[a-f0-9]{2}/gi).reduce((sum,pair,i)=>{
      const c=parseInt(pair,16)/255;
      return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    },0);
    const a=luminance('--ink-3'),b=luminance('--bg');
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
  }),label+' #12 tertiary text contrast');
  ok(await p.evaluate(theme=>document.querySelector('.theme-segments [aria-pressed=true]')?.dataset.themeChoice===theme,theme),label+' #06 restored theme selection');
  if(width===390){
   for(const [trigger,dialog] of [['.mobile-toc-open','.mobile-toc-dialog'],['.mobile-mode-open','.mobile-mode-dialog']]){
    await open(p,trigger);await drag(p,dialog+' .ov-handle',50);await pause(250);
    ok(await p.locator(dialog).evaluate(d=>d.open&&!d.style.translate),label+' #21 short drag springs back '+dialog);
    await drag(p,dialog+' .ov-handle',300);
    ok(await p.locator(dialog).evaluate(d=>d.open&&d.classList.contains('closing')&&getComputedStyle(d).animationDirection==='reverse'),label+' #21 long drag reverses before close '+dialog);
    await pause(470);ok(await p.locator(dialog).evaluate(d=>!d.open),label+' #21 drag closes '+dialog);
    ok(await p.locator(trigger).evaluate(d=>d===document.activeElement),label+' #22 restores opener '+dialog);
   }
   await open(p,'.mobile-mode-open');
   await drag(p,'.mobile-mode-sheet .mode-list',300);await pause(100);
   ok(await p.locator('.mobile-mode-dialog').evaluate(d=>d.open&&!d.classList.contains('closing')),label+' #21 content gesture cannot dismiss');
   await p.locator('.mobile-mode-dialog .ov-close').click();await pause(450);
   ok(await p.locator('.mobile-mode-open').evaluate(d=>d===document.activeElement),label+' #22 close button focus');
  }else{
   ok(await p.locator('.desktop-toc .toc-label').first().evaluate(d=>getComputedStyle(d).fontFamily===getComputedStyle(document.querySelector('.article-hero h1')).fontFamily &&
      getComputedStyle(document.querySelector('.desktop-toc p')).fontFamily.includes('sans-serif')),label+' #13 chapter names use display type, navigation labels use UI type');
   ok(await p.locator('.desktop-modes .ov-close').evaluate(d=>!d.getClientRects().length),label+' mode sheet close hidden on desktop');
  }
  await open(p,'.settings-open');
  ok(await p.locator('.theme-segments [data-theme-choice]').count()===3,label+' #23 three-way theme segments');
  ok(await p.locator('.font-size-control [data-reading-size]').evaluateAll(buttons=>buttons.length===3&&buttons.every(d=>{
    const box=d.getBoundingClientRect(), panel=d.closest('dialog').getBoundingClientRect();
    return box.width>=44&&box.height>=44&&box.left>=panel.left&&box.right<=panel.right;
  })),label+' #23 size buttons have 44px targets and fit the header popover');
  await p.keyboard.press('Escape');await pause(230);
  await p.locator('[data-mode="english"]').evaluate(d=>d.click());
  await p.locator('#show-translation').evaluate(d=>d.click());
  await p.locator('[data-mode="recall"]').evaluate(d=>d.click());
  await p.locator('[data-recall-context="english"]').evaluate(d=>d.click());
  await p.locator('#show-hints').evaluate(d=>d.click());
  await p.locator('.recall-blank').first().evaluate(d=>d.click());await p.reload();await pause(100);
  ok(await p.evaluate(()=>document.body.dataset.readingMode==='recall'&&document.body.classList.contains('english-only')&&document.querySelector('#show-hints').getAttribute('aria-checked')==='false'&&document.querySelector('[data-recall-context="english"]').getAttribute('aria-pressed')==='true'),label+' #16 display preferences survive reload');
  ok(await p.locator('.recall-blank.is-revealed').count()===0,label+' #16 practice answers reset on reload');
  await p.locator('[data-mode="weave"]').evaluate(d=>d.click());
  const vocab=p.locator('[data-panel="weave"] .vocab').first();await vocab.evaluate(d=>d.click());await pause(250);
  await p.evaluate(()=>{window.closeWordPopover();document.querySelector('[data-panel="weave"] .vocab').click()});await pause(350);
  ok(await p.locator('.word-popover').evaluate(d=>d.open),label+' #05 reopened word survives old animation');
  await p.evaluate(()=>window.closeWordPopover(false,true));
  await p.locator('#part-2 [data-study-block="2"]').evaluate(d=>d.scrollIntoView({block:'start',behavior:'instant'}));await pause(700);
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('context-reading-anchors:reader@example.test'))?.['01']?.studyBlock===2),label+' #08 records usage block');
  const before=await p.locator('.article-hero h1').evaluate(d=>getComputedStyle(d).fontFamily);
  ok(before.includes('Newsreader'),label+' #13 content title retains serif');
  await open(p,'.assistant-open');
  await p.evaluate(()=>{const para=document.querySelector('[data-panel="weave"] p');const range=document.createRange();range.selectNodeContents(para);const sel=getSelection();sel.removeAllRanges();sel.addRange(range)});await pause(120);
  ok(await p.locator('.chat-reference').evaluate(d=>!d.hidden),label+' #09 scope chip visible');
  await p.locator('#assistant-question').fill('解释这段');await p.locator('.chat-send').click();await pause(150);
  ok(await p.locator('.context-quote').textContent()!=='整篇文章',label+' #09 reference survives send');
  await p.locator('.context-clear').click();
  ok(await p.locator('.context-quote').textContent()==='整篇文章',label+' #09 explicit whole-article scope');
  await p.locator('#assistant-question').fill('整篇问题');await p.locator('.chat-send').click();await pause(100);
  ok(!mock.requests.filter(r=>r.endpoint==='ai').at(-1).body.part,label+' #09 clear removes request scope');
  mock.holdAI=true;await p.locator('#assistant-question').fill('慢请求');await p.locator('.chat-send').click();await pause(50);
  ok(await p.locator('.chat-send').textContent()==='停止',label+' #03 stop replaces send');
  await p.locator('.chat-send').click();await pause(100);
  ok(await p.locator('.chat-messages').textContent().then(t=>t.includes('已停止回答')),label+' #03 stop cancels request');
  if(width===390){await p.setViewportSize({width:390,height:350});await pause(150);
   ok(await p.locator('.assistant-panel').evaluate(d=>d.classList.contains('chat-compact')),label+' #25 compact after resize');
   ok(await p.locator('.chat-send').evaluate(d=>{const r=d.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}),label+' #25 send visible on short screen');
   await p.setViewportSize({width:390,height:844});}
  await p.locator('.chat-close').click();await pause(450);
  await p.goto(origin+'/articles/11/index.html');await p.locator('[data-mode="english"]').evaluate(d=>d.click());
  await p.locator('#part-4 [data-panel="english"] p.english').nth(5).evaluate(d=>d.scrollIntoView({block:'start',behavior:'instant'}));
  await p.locator('[data-mode="weave"]').evaluate(d=>d.click());
  ok(await p.locator('#part-4').evaluate(d=>Math.abs(d.getBoundingClientRect().top-(document.querySelector('.site-header').getBoundingClientRect().bottom+24))<5),label+' #02 missing paragraph stays at section start');
  ok(!mock.requests.filter(r=>r.endpoint==='state').some(r=>JSON.stringify(r.body).includes('translation')||JSON.stringify(r.body).includes('studyBlock')),label+' #08/#16 backend payload unchanged');
  await c.close();
 }
 // Delayed restoration and login must not move a reader who already interacted.
 for(const width of [390,1440])for(const theme of ['light','dark']){
  const {c,p,mock}=await setup(width,theme,false);mock.cloud={progress:{'01':{part:'part-1',paragraph:0,updatedAt:1}},preferences:null,lastArticle:'01'};
  await p.goto(origin+'/articles/01/index.html');await pause(50);
  await p.locator('#part-2').evaluate(d=>d.scrollIntoView({behavior:'instant'}));await p.mouse.wheel(0,1);await pause(60);
  await open(p,'.account-open');await p.locator('#auth-email').fill('reader@example.test');await p.locator('#auth-password').fill('password');const y=await p.evaluate(()=>scrollY);
  await p.locator('.auth-submit').click();await pause(100);
  ok(Math.abs(await p.evaluate(()=>scrollY)-y)<10,`${width}/${theme} #07 login retains position`);
  ok(!await p.locator('.resume-position').count(),`${width}/${theme} #07 no late prompt once reading`);
  mock.holdLogout=true;await pause(450);await open(p,'.account-open');await p.locator('.account-logout').click();await pause(100);
  ok(await p.evaluate(()=>!sessionStorage.getItem('context-session')&&document.querySelector('.account-label').textContent==='登录'),`${width}/${theme} #04 local logout without network`);
  await c.close();
 }
 const initial=await setup(390,'light',true);initial.mock.cloud={progress:{'01':{part:'part-2',paragraph:0,updatedAt:1}},preferences:null,lastArticle:'01'};
 await initial.p.goto(origin+'/articles/01/index.html');await pause(150);
 const hint=initial.p.locator('.resume-position');
 await hint.waitFor();
 ok(await initial.p.evaluate(()=>scrollY===0),'#07 saved progress keeps the cover visible');
 await hint.click();
 await initial.p.waitForFunction(()=>window.readerPosition.capture().part==='part-2');
 ok(true,'#07 only a click resumes the saved part');
 await initial.p.goto(origin+'/articles/01/index.html');
 await hint.waitFor();
 await hint.waitFor({state:'detached',timeout:7500});
 ok(await initial.p.evaluate(()=>scrollY===0),'#07 ignored hint fades without scrolling');
 await initial.c.close();
 const delayed=await setup(390,'dark',true);delayed.mock.sessionDelay=500;delayed.mock.cloud={progress:{'01':{part:'part-1',paragraph:0,updatedAt:1}},preferences:null,lastArticle:'01'};
 await delayed.p.goto(origin+'/articles/01/index.html');await delayed.p.locator('#part-2').evaluate(d=>d.scrollIntoView({behavior:'instant'}));await delayed.p.mouse.wheel(0,1);await pause(650);
 ok(await delayed.p.evaluate(()=>window.readerPosition.capture().part==='part-2'),'#07 late session response does not interrupt reading');
 ok(await delayed.p.locator('.resume-position').count()===0,'#07 no late hint after scrolling');
 await delayed.p.setViewportSize({width:1023,height:844});await open(delayed.p,'.assistant-open');
 ok(await delayed.p.locator('.assistant-panel').evaluate(d=>Math.abs(d.getBoundingClientRect().width-innerWidth)<1&&document.documentElement.classList.contains('chat-lock')),'#10 1023px uses mobile sheet');
 await delayed.p.setViewportSize({width:1024,height:844});await pause(250);
 ok(await delayed.p.locator('.assistant-panel').evaluate(d=>d.getBoundingClientRect().width<400&&!document.documentElement.classList.contains('chat-lock')),'#10 1024px uses desktop rail');await delayed.c.close();
 const {c,p,mock}=await setup(390,'light',true,true);mock.holdAI=true;await p.goto(origin+'/articles/01/index.html');await open(p,'.assistant-open');await p.locator('#assistant-question').fill('超时测试');await p.locator('.chat-send').click();await pause(160);
 ok(await p.locator('.chat-messages').textContent().then(t=>t.includes('AI 回复超时')), '#03 AI timeout and retry');
 await p.locator('.chat-close').click();await pause(430);mock.holdLogout=true;await open(p,'.account-open');await p.locator('.account-logout').click();await pause(420);mock.holdLogin=true;await open(p,'.account-open');await p.locator('#auth-email').fill('reader@example.test');await p.locator('#auth-password').fill('password');await p.locator('.auth-submit').click();await pause(160);
 ok(await p.locator('.auth-status').textContent().then(t=>t.includes('超时')),'#03 login timeout feedback');
 ok(await p.locator('.auth-submit').isEnabled(),'#03 login retry enabled');await c.close();
 ok(errors.length===0,'no uncaught page errors: '+errors.join('; '));
 await browser.close();console.log(`RESULT ${passed} PASS, 0 FAIL`);
})().catch(e=>{console.error(e);process.exit(1)});
