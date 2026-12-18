const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const lf=s=>s.replace(/\r\n/g,'\n');
const read=f=>lf(fs.readFileSync(path.join(root,f),'utf8'));
const ref=process.env.CE_BASE_REF || '6a1f099971bce8040726f98bada8a2d0df7ab440';
const base=f=>lf(process.env.CE_BASE_DIR?fs.readFileSync(path.join(process.env.CE_BASE_DIR,f),'utf8'):execFileSync('git',['-C',root,'--no-pager','show',ref+':'+f],{encoding:'utf8'}));
let count=0;function check(ok,label){assert.ok(ok,label);count++;console.log('PASS '+label)}
let headers=new Set(),clears=new Set();
for(let i=1;i<=25;i++){
 const f=`articles/${String(i).padStart(2,'0')}/index.html`,s=read(f),old=base(f);
 const header=s.match(/<header class="mobile-toc-head"><h2 class="mode-heading".*?<\/header>/s)?.[0];
 check(!!header&&header.includes('关闭阅读模式'),f+' shared mode close');headers.add(header);
 const chip=s.match(/<button class="context-clear".*?<\/button>/s)?.[0];clears.add(chip);
 const body=source=>source.slice(source.indexOf('<div class="article-content">'),source.indexOf('</article>'));
 check(body(s)===body(old),f+' article content and usage markup unchanged');
 check((s.match(/<title>(.*?)<\/title>/)?.[1]||'').endsWith(' · Context English'),f+' title');
 const brand=source=>[...source.matchAll(/<a class="site-name"[^>]*>.*?<\/a>/gs)].map(m=>m[0]);
 check(JSON.stringify(brand(s))===JSON.stringify(brand(old)),f+' brand unchanged');
}
check(headers.size===1&&clears.size===1,'identical shared markup across all 25 articles');
check(read('runtime-config.js')===base('runtime-config.js'),'backend configuration unchanged');
const transitionOptIn = '  <style>@view-transition { navigation: auto; }</style>';
const expectedHome=base('index.html')
  .replace(/<link rel="icon" [^>]*>/,'<link rel="icon" type="image/svg+xml" href="assets/ce-wordmark.svg">')
  .replace('  <meta charset="utf-8">',`$&\n${transitionOptIn}`)
  .replace(/(<link href="https:\/\/fonts\.googleapis\.com\/[^"]+" rel="stylesheet")>/,`$1 media="print" onload="this.onload=null;this.media='all'">`);
check(read('index.html')===expectedHome,'homepage changes limited to icon, transition opt-in and nonblocking font request');
for(const folder of ['favorites','sentences','vocabulary',...Array.from({length:25},(_,i)=>`articles/${String(i+1).padStart(2,'0')}`)]){
 const html=read(`${folder}/index.html`);
 const prefix=folder.startsWith('articles/')?'../../':'../';
 check(html.includes(`rel="icon" type="image/svg+xml" href="${prefix}assets/ce-wordmark.svg"`) && !html.includes('href="data:image/svg+xml'),folder+' shared ce favicon');
}
check(read('sentences/index.html').includes('<title>句子收藏 · Context English</title>'),'sentence title');
for(const f of ['app.js','services.js','reading-modes.js','assets/chapter.js']){new (require('node:vm').Script)(read(f),{filename:f});check(true,f+' syntax');}
const readerCSS=read('styles.css');
check(/\.usage-band\s*\{[^}]*counter-reset:example/.test(readerCSS) &&
      /\.collocations li:not\(\.guidance\)\s*\{[^}]*counter-increment:example/.test(readerCSS) &&
      /\.collocations strong\s*\{[^}]*var\(--reading-adjustment\)/.test(readerCSS),
      'usage notes number phrases only and follow reading size');
check(!/899px|900px|innerWidth\s*[<>]=?\s*900/.test(read('services.css')+read('services.js')),'AI breakpoint unified at 1024');
console.log(`RESULT ${count} PASS, 0 FAIL`);
