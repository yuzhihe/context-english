const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const base=f=>process.env.CE_BASE_DIR?fs.readFileSync(path.join(process.env.CE_BASE_DIR,f),'utf8'):execFileSync('git',['show','6a1f099971bce8040726f98bada8a2d0df7ab440:'+f],{cwd:root,encoding:'utf8'});
let count=0;function check(ok,label){assert.ok(ok,label);count++;console.log('PASS '+label)}
let headers=new Set(),clears=new Set();
for(let i=1;i<=23;i++){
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
check(headers.size===1&&clears.size===1,'identical shared markup across all 23 articles');
check(read('runtime-config.js')===base('runtime-config.js'),'backend configuration unchanged');
check(read('index.html')===base('index.html'),'homepage content and branding unchanged');
check(read('sentences/index.html').includes('<title>神秘句子 · Context English</title>'),'sentence title');
for(const f of ['app.js','services.js','reading-modes.js']){new (require('node:vm').Script)(read(f),{filename:f});check(true,f+' syntax');}
const usageRules=source=>[...source.matchAll(/[^{}]*\{[^{}]*\}/g)].map(m=>m[0]).filter(x=>/^[^{]*(?:\.usage-band|\.collocations)[^{]*\{/.test(x));
check(JSON.stringify(usageRules(read('styles.css')))===JSON.stringify(usageRules(base('styles.css'))),'usage band CSS rules unchanged');
check(!/899px|900px|innerWidth\s*[<>]=?\s*900/.test(read('services.css')+read('services.js')),'AI breakpoint unified at 1024');
console.log(`RESULT ${count} PASS, 0 FAIL`);
