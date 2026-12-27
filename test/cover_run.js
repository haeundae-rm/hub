// 👆 덮인 단추 찾기 (12/27 주간 식단표 ‹ › 가 날짜 글줄에 덮여 안 눌리던 일): 화면마다 모든 단추 · 칸의 25점을 짚어 맨 위에 있는 것이 자기 자신인지 — node test/cover_run.js [화면]
//   가명 · 만든 자료. PC 네 폭 + 휴대폰 두 폭. 3점 넘게 덮이면 실패
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const HUB=path.join(__dirname,'..'),RM=path.join(HUB,'..','rm'),BASE='https://haeundae-rm.github.io/',D='2026-12-27',at=(h,d)=>Date.parse((d||D)+'T'+h+':00+09:00');
const rd=f=>fs.readFileSync(HUB+'/test/'+f,'utf8');
const F=(f,a,z)=>{const s=rd(f);const i=s.indexOf(a);return s.slice(i,s.indexOf('\n'+z,i));};
const base=new Function(F('home_fit_run.js','const D = ','(async () =>')+';return seed')();
const mn=new Function('base','D','at',F('mnav_run.js','function seed()','(async () =>')+';return seed()')(base,D,at);
const N=i=>'메이드'+i;
const w2=new Function('D','at','N',F('wide_run.js','function seed()','const PAGES')+';return seed()')(D,at,N);
const w3=new Function('D','at','N',F('wide3_run.js','function seed()','// [주소')+';return seed()')(D,at,N);
const jb=new Function('base','D','at',F('jbr_mobile_run.js','function seed()','(async () =>')+';return seed()')(base,D,at);
const S={...w3,...w2,...mn,['jbr/'+D]:jb['jbr/'+D]};
const days={};for(let i=0;i<14;i++){const d=new Date(Date.parse('2026-12-21')+i*864e5).toISOString().slice(0,10);days[d]={b:['쌀밥','미역국'],l:['비빔밥'],d:['쌀밥']};}
S['meta/meals']={days,notes:[],at:at('08:00')};
for(let i=0;i<14;i++)S['notices/hub-'+i]={src:'hub',title:'시험 공지 '+i,body:'',from:'2026-12-01',to:'2026-12-31'};
const PAGES=['','#field','#work/now','#work/up','#work/dirty','#hk','#cs','#quality','#meal','#stock','#apps','#people','#close','#close/notes','#close/sup','#close/hand','keys/','clock/','lost/','exitw/','sign/','sign/#r/q0','night/','leave/','talk/','forms/','insp/','misched/','misched/cashier.html','floors/','subul/','sched/','rmsched/','jbr/'].filter(x=>!process.argv[2]||x===process.argv[2]);
const audit=()=>{const out=[];let n=0;const sel='button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[data-go],[data-t],[data-tab],[tabindex="0"],.c[data-i]';
 const sx=scrollX,sy=scrollY;
 for(const e of document.querySelectorAll(sel)){const cs=getComputedStyle(e);if(!e.checkVisibility()||e.tagName==='MAIN'||cs.visibility==='hidden'||cs.pointerEvents==='none'||e.disabled||+cs.opacity===0)continue;let r=e.getBoundingClientRect();if(r.width<6||r.height<6)continue;
  e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});if(innerWidth<900&&document.querySelector('.c.cur'))scrollBy(0,Math.max(0,Math.min(innerHeight*.2,e.getBoundingClientRect().top-150)));   // 아래 입력 칸이 떠 있으면 그 위로 올려서 봄
  r=[...e.getClientRects()].sort((a,b)=>b.width*b.height-a.width*a.height)[0];if(!r)continue;n++;let bad=0,tot=0;const by={};
  for(const fy of [.15,.32,.5,.68,.85])for(const fx of [.1,.3,.5,.7,.9]){const x=r.left+r.width*fx,y=r.top+r.height*fy;tot++;const h=document.elementFromPoint(x,y);
   if(h&&(e.contains(h)||h.contains(e)))continue;const l=h&&h.closest&&h.closest('label');if(l&&(l.control===e||l.contains(e)))continue;if(l&&e.id&&l.htmlFor===e.id)continue;
   bad++;const k=h?h.tagName.toLowerCase()+(h.id?'#'+h.id:'')+'.'+String(h.className&&h.className.baseVal!==undefined?h.className.baseVal:h.className).slice(0,40):'화면밖';by[k]=(by[k]||0)+1;}
  if(bad>=3){const m=e.closest('[id]');out.push({el:e.tagName.toLowerCase()+'.'+String(e.className).slice(0,40)+(m?' in #'+m.id:''),tx:(e.innerText||e.getAttribute('aria-label')||e.placeholder||'').replace(/\s+/g,' ').slice(0,24),bad:bad+'/'+tot,by,box:[r.left,r.top,r.width,r.height].map(Math.round)});}}
 scrollTo(sx,sy);return{n,out};};
(async()=>{const b=await chromium.launch();const errs=[],seen={};let total=0,states=0;
 async function open(u,w,h){const ph=w<900;const c=await b.newContext({locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:{width:w,height:h},isMobile:ph,hasTouch:ph});
  await c.addInitScript(s=>{window.__seed=s;window.__live=1;window.__hubFast=1;['hub_pin_ok','hub_pin_ok_close','hub_pin_ok_insp'].forEach(k=>sessionStorage.setItem(k,'9999999999999'));sessionStorage.setItem('fu',JSON.stringify({uid:'iw2orXgIgPgTbLUQa0b41XJ9Dvd2',anon:false,email:'unieshaeundae+admin@gmail.com'}));},S);
  await c.route('**/*',r=>{const x=r.request().url();if(!x.startsWith(BASE))return r.fulfill({status:200,contentType:'text/css',body:''});
   const[app,...y]=x.slice(BASE.length).split('?')[0].split('#')[0].split('/');let f=y.join('/')||'index.html';if(f.endsWith('/'))f+='index.html';
   const file=app==='rm'&&f==='app/store.js'?HUB+'/test/fake_store.js':path.join(app==='rm'?RM:app==='hub'?HUB:'/nope',f);if(!fs.existsSync(file)||fs.statSync(file).isDirectory())return r.fulfill({status:404,body:''});
   const ty={'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'}[path.extname(file)]||'application/json';r.fulfill({status:200,contentType:ty+(ty==='image/png'?'':'; charset=utf-8'),body:fs.readFileSync(file)});});
  await c.clock.install({time:at('10:23')});const p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>errs.push(w+' '+u+' '+String(e).slice(0,120)));
  await p.goto(BASE+'hub/'+u);await p.clock.runFor(3000);await p.waitForTimeout(250);await p.clock.runFor(2000);return p;}
 const go=async p=>{await p.clock.runFor(900);await p.waitForTimeout(80);};
 const SZ=[[360,740],[390,844],[1000,720],[1093,720],[1288,720],[1440,738]];
 const jobs=[];for(const s of SZ)for(const u of PAGES)jobs.push([s,u]);
 const cov={};
 const rec=async(p,w,u,st)=>{const r=await p.evaluate(audit);total+=r.n;states++;(cov[u]=cov[u]||{})[st]=(cov[u][st]||0)+r.n;for(const o of r.out){const k=[u,o.el,Object.keys(o.by).join('|')].join(' ~ ');(seen[k]=seen[k]||{...o,st,ws:new Set,c:0}).ws.add(w);seen[k].c++;}};
 async function job([[w,h],u]){let p;try{p=await open(u,w,h);await rec(p,w,u,'처음');
   const TAB='#tabs button,.hm-tabs button,.tabs button,[role=tab],nav button[data-tab]';const n=await p.locator(TAB).count();
   for(let i=0;i<Math.min(n,8);i++){try{const t=p.locator(TAB).nth(i);if(!await t.isVisible())continue;const nm=(await t.innerText()).slice(0,12);await t.click({timeout:1500});await go(p);await rec(p,w,u,'탭:'+nm);}catch(e){errs.push(w+' '+u+' tab'+i+' '+String(e).split('\n')[0].slice(0,90));}}
   if(u==='jbr/'){await p.context().close();p=await open(u,w,h);await p.locator('.c[data-i]').nth(40).click();await go(p);await rec(p,w,u,'방 고름');}
  }catch(e){errs.push(w+' '+u+' !! '+String(e).split('\n')[0].slice(0,150));}finally{if(p)await p.context().close().catch(()=>{});}}
 const q=jobs.slice();await Promise.all([0,1,2,3].map(async()=>{while(q.length)await job(q.shift());}));
 await b.close();
 // 열린 「내보내기」 목록이 뒤 단추를 덮는 것 · 카드 전체를 누르는 칸 위의 작은 단추는 정상
 const bad=Object.entries(seen).filter(([k,o])=>!/xmenu/.test(k)&&!(/linkbtn/.test(k)&&/big-btn sec/.test(k)));
 for(const[k,o]of bad)console.log('  ❌',k,[...o.ws].join(','),o.st,'「'+o.tx+'」',o.bad,o.box.join(' '));
 for(const e of new Set(errs))console.log('  ⚠',e);
 console.log('화면 '+states+' · 단추와 칸 '+total+' · 덮인 것 '+bad.length+' · 오류 '+errs.length);process.exit(bad.length||errs.length?1:0);})();
