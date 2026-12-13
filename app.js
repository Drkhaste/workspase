try{var t=JSON.parse(localStorage.getItem("dw_theme"));if(t&&t!=="auto")document.documentElement.dataset.theme=t}catch(e){}

// ===== تنظیمات پیش‌فرض: می‌توانید repo را همین‌جا بنویسید (توکن را همیشه در برنامه وارد کنید) =====
const DEFAULTS={repo:'Drkhaste/workspasedb',branch:'main',dir:'.pairdesk',token:''};
// ===========================================================================================
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ico=(n,c='')=>`<svg class="ic ${c}"><use href="#i-${n}"/></svg>`;
const PREFK=new Set(['dw_theme','dw_acc','dw_fu','dw_fr','dw_mode','dw_dir']),SP='.sys/settings.json';let prefT=0,prefMute=0;
const ptime=s=>{try{return JSON.parse(s).t||0}catch(e){return 0}};
const syncRecordTime=s=>{try{const o=JSON.parse(s);return Number(o.updatedAt||o.t||0)}catch(e){return 0}};
const WORKSPACE_TASKS_PATH='.sys/workspace/tasks.json';
function mergeWorkspaceTasks(localText,remoteText){
 try{
  const a=JSON.parse(localText),b=JSON.parse(remoteText);
  if(a.schema!=='pairdesk.tasks'||b.schema!=='pairdesk.tasks'||a.version!==1||b.version!==1)return null;
  const tasks=new Map();
  for(const t of [...(a.tasks||[]),...(b.tasks||[])]){
   if(!t||!t.id)continue;
   const old=tasks.get(t.id);
   if(!old||Number(t.updatedAt||0)>Number(old.updatedAt||0)||(Number(t.updatedAt||0)===Number(old.updatedAt||0)&&String(t.updatedBy||'')>String(old.updatedBy||'')))tasks.set(t.id,t);
  }
  const deleted=new Map();
  for(const d of [...(a.deleted||[]),...(b.deleted||[])])if(d&&d.id)deleted.set(d.id,Math.max(deleted.get(d.id)||0,Number(d.deletedAt)||0));
  const kept=[...tasks.values()].filter(t=>(deleted.get(t.id)||0)<Number(t.updatedAt||0));
  kept.sort((x,y)=>Number(y.updatedAt||0)-Number(x.updatedAt||0));
  return JSON.stringify({schema:'pairdesk.tasks',version:1,updatedAt:Math.max(Number(a.updatedAt)||0,Number(b.updatedAt)||0),tasks:kept,deleted:[...deleted].map(([id,deletedAt])=>({id,deletedAt}))});
 }catch(e){return null}
}

function mergeQuickNotesIndex(localText,remoteText){try{const a=JSON.parse(localText),b=JSON.parse(remoteText);if(a.schema!=='desk.quick-notes'||b.schema!=='desk.quick-notes'||a.version!==2||b.version!==2)return null;const tabs=new Map();for(const t of [...(a.tabs||[]),...(b.tabs||[])]){if(!t||!t.id)continue;const old=tabs.get(t.id);if(!old)tabs.set(t.id,{...t,noteIds:[...new Set(t.noteIds||[])]});else{const newer=Number(t.updatedAt||0)>Number(old.updatedAt||0)?t:old;tabs.set(t.id,{...old,...newer,noteIds:[...new Set([...(old.noteIds||[]),...(t.noteIds||[])])] ,createdAt:Math.min(Number(old.createdAt)||Date.now(),Number(t.createdAt)||Date.now()),updatedAt:Math.max(Number(old.updatedAt)||0,Number(t.updatedAt)||0)})}}const dels=new Map();for(const d of [...(a.deletedTabs||[]),...(b.deletedTabs||[])])if(d&&d.id)dels.set(d.id,Math.max(dels.get(d.id)||0,Number(d.deletedAt)||0));const kept=[...tabs.values()].filter(t=>(dels.get(t.id)||0)<(Number(t.updatedAt)||0));kept.sort((x,y)=>(Number(x.order)||0)-(Number(y.order)||0));const activeSource=Number(a.updatedAt||0)>=Number(b.updatedAt||0)?a:b;const active=kept.some(t=>t.id===activeSource.activeTabId)?activeSource.activeTabId:(kept[0]?.id||'');return JSON.stringify({schema:'desk.quick-notes',version:2,updatedAt:Math.max(Number(a.updatedAt)||0,Number(b.updatedAt)||0),activeTabId:active,deletedTabs:[...dels].map(([id,deletedAt])=>({id,deletedAt})),tabs:kept})}catch(e){return null}}
const ls=(k,v)=>{try{return v===undefined?JSON.parse(localStorage.getItem(k)):(localStorage.setItem(k,JSON.stringify(v)),PREFK.has(k)&&prefDirty(),true)}catch(e){return v===undefined?null:false}};
const dirname=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const base=p=>p.slice(p.lastIndexOf('/')+1);
const nice=p=>base(p).replace(/\.(md|txt)$/i,'');
const TR='.trash/';

// ===== حالت برنامه (محلی‌اول؛ هر تغییر فوراً روی دستگاه ذخیره می‌شود) =====
let D=ls('dw2');
if(!D){const o=ls('dw_files');D={files:{},tomb:{}};if(o)for(const p in o)D.files[p]={c:o[p].c,sha:o[p].sha||'',d:!o[p].sha};
 else{D.files={'به‌خانه خوش آمدید.md':{c:'# خوش آمدید\n\nاین یک فضای کار مشترک برای همکاری دو نفر روی توسعهٔ نرم‌افزار است.\n\n- روی آیکون‌ها دابل‌کلیک کنید\n- راست‌کلیک (یا نگه‌داشتن انگشت) منو را باز می‌کند\n- هر چیزی که حذف شود به **سطل زباله** می‌رود\n',sha:'',d:true},'نمونه/یادداشت اول.md':{c:'## یادداشت نمونه\n\n> هر فایل مارک‌داون است.\n\n`کد` و **متن پررنگ** هم کار می‌کند.',sha:'',d:true}}}}
const savedCfg=ls('dw_cfg')||{};
const S={files:D.files,tomb:D.tomb||{},cfg:{...DEFAULTS,...savedCfg,repo:DEFAULTS.repo,branch:String(savedCfg.branch||DEFAULTS.branch),dir:DEFAULTS.dir,token:String(savedCfg.token||'')},lock:false,err:false,typing:0};
function persist(){if(!ls('dw2',{files:S.files,tomb:S.tomb}))toast('حافظه دستگاه پر است! از تنظیمات پشتیبان بگیرید',null,null,6000);status()}
const pending=()=>Object.values(S.files).filter(f=>f.d).length+Object.keys(S.tomb).length;
const on=()=>!!S.cfg.repo&&!!S.cfg.token;
function status(){const n=pending();let c='',t;if(!on()){t=n?'فقط محلی':'محلی (بدون گیت‌هاب)'}else if(S.lock){c='busy';t='در حال همگام‌سازی…'}else if(S.err){c='err';t='خطا — دوباره تلاش می‌شود'}else if(n){c='busy';t=n+' تغییر در انتظار ارسال'}else{c='ok';t='همگام با گیت‌هاب'}
 const d=$('#dot');if(d)d.className=c;document.querySelectorAll('.syb').forEach(e=>{e.dataset.s=c;e.title=t});const si=$('[data-app=st]');if(si)si.title=t}
let tmo;const sched=()=>{status();if(!on())return;clearTimeout(tmo);tmo=setTimeout(sync,1500)};

// ===== درخت =====
function listDir(d){const pre=d?d+'/':'';const dirs=new Set(),files=[];for(const p in S.files){if(p.startsWith(TR)||!p.startsWith(pre)||(d===''&&(p.startsWith('.hl/')||p.startsWith('.sys/'))) )continue;const r=p.slice(pre.length),i=r.indexOf('/');if(i>=0)dirs.add(pre+r.slice(0,i));else if(r!=='.keep')files.push(p)}
 const c=(a,b)=>base(a).localeCompare(base(b),'fa');return{dirs:[...dirs].sort(c),files:files.sort(c)}}
const under=d=>Object.keys(S.files).filter(p=>p.startsWith(d+'/'));
const vis=p=>!p.startsWith(TR)&&!p.startsWith('.hl/')&&!p.startsWith('.sys/')&&!p.endsWith('/.keep')&&p!=='.keep';

// ===== عملیات فایل (هرگز حذف مستقیم نداریم؛ حذف = رفتن به سطل) =====
function saveFile(p,c){let f=S.files[p];if(!f){f=S.files[p]={c:'',sha:''};if(S.tomb[p]){f.sha=S.tomb[p];delete S.tomb[p]}}f.c=c;f.d=true;persist();sched()}
function mv1(o,n){const f=S.files[o];if(!f)return;let sha='';if(S.tomb[n]){sha=S.tomb[n];delete S.tomb[n]}S.files[n]={c:f.c,sha,d:true};if(f.sha)S.tomb[o]=f.sha;delete S.files[o];}
function move(o,n,isDir){const l=isDir?under(o):[o];l.forEach(x=>mv1(x,n+x.slice(o.length)));const fix=x=>x===o||x.startsWith(o+'/')?n+x.slice(o.length):x;try{const icons=folderIconData(),next={};let changed=false;for(const[k,v]of Object.entries(icons)){const nk=fix(k);next[nk]=v;if(nk!==k)changed=true}if(changed)setSysJson(FOLDER_ICON_PATH,{schema:'desk.folder-icons',version:1,updatedAt:Date.now(),icons:next})}catch(e){}wins.forEach(w=>{if(w.k==='ed'&&w.path)w.path=fix(w.path)});persist();sched();renderAll()}
function trash(p,isDir){const l=isDir?under(p):[p];l.forEach(x=>{if(base(x)==='.keep'){if(S.files[x].sha)S.tomb[x]=S.files[x].sha;delete S.files[x];return}let n=TR+x;if(S.files[n])n=n.replace(/(\.\w+)?$/,m=>' ~'+Date.now()%1e6+m);mv1(x,n)});persist();sched()}
function restore(t){let n=t.slice(TR.length).replace(/ ~\d+(\.\w+)?$/,'$1');if(S.files[n])n=n.replace(/(\.\w+)?$/,m=>' (بازیابی)'+m);mv1(t,n);persist();sched();return n}
function purge(p){const f=S.files[p];if(f&&f.sha)S.tomb[p]=f.sha;delete S.files[p];}
function uniq(p){return !S.files[p]&&!under(p).length}

// ===== گیت‌هاب =====
const enc=s=>btoa(unescape(encodeURIComponent(s))),dec=s=>decodeURIComponent(escape(atob(s.replace(/\s/g,''))));
const rp=p=>(S.cfg.dir?S.cfg.dir+'/':'')+p,rurl=p=>rp(p).split('/').map(encodeURIComponent).join('/');
async function gh(path='',method='GET',body){
 const c=S.cfg;
 if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(c.repo))throw new Error('آدرس مخزن باید به شکل owner/repository باشد');
 const endpoint=`https://api.github.com/repos/${c.repo}${path?'/'+path:''}`;
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);let r;
 try{
  r=await fetch(endpoint,{method,mode:'cors',credentials:'omit',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10',...(body?{'Content-Type':'application/json'}:{}),...(c.token?{Authorization:'Bearer '+c.token}:{})},body:body&&JSON.stringify(body),cache:'no-store',signal:ctl.signal});
 }catch(e){
  if(e&&e.name==='AbortError'){const x=new Error('GitHub request timed out');x.timeout=true;throw x}
  const x=new Error(e&&e.message?e.message:'Network request failed');x.network=true;x.causeName=e&&e.name||'Error';throw x;
 }finally{clearTimeout(timer)}
 const data=r.status===204?null:await r.json().catch(()=>null);
 if(!r.ok){const msg=data&&data.message||('HTTP '+r.status),e=new Error(msg);e.status=r.status;e.rateLimited=r.status===403&&(r.headers.get('x-ratelimit-remaining')==='0'||/rate limit/i.test(msg));e.retryAfter=r.headers.get('retry-after');throw e}
 return data;
}
function githubErrorText(e,phase='sync'){
 if(e&&e.network)return 'مرورگر به api.github.com وصل نشد. این خطا پاسخِ توکن نیست؛ اتصال اینترنت، DNS/VPN، فایروال یا افزونه‌های مسدودکننده را بررسی کنید. جزئیات مرورگر: '+String(e.message||'Network request failed');
 if(e&&e.timeout)return 'اتصال به GitHub بیش از ۲۰ ثانیه طول کشید. اینترنت یا دسترسی شبکه به api.github.com را بررسی کنید.';
 if(e&&e.status===401)return 'GitHub توکن را نپذیرفت: توکن اشتباه، منقضی یا لغوشده است.';
 if(e&&e.status===403&&e.rateLimited)return 'محدودیت درخواست GitHub پر شده است؛ کمی بعد دوباره تلاش کنید.';
 if(e&&e.status===403)return 'GitHub دسترسی را رد کرد. در Fine-grained Token مخزن workspasedb را انتخاب کنید و Contents را روی Read and write بگذارید؛ همچنین دسترسی توکن را در صورت نیاز تأیید کنید.';
 if(e&&e.status===404)return phase==='repo'?'مخزن پیدا نشد یا این توکن به آن دسترسی ندارد. مالک Drkhaste و مخزن workspasedb و بخش Repository access توکن را بررسی کنید.':'شاخه یا محتوای مخزن پیدا نشد. شاخهٔ پیش‌فرض و دسترسی Contents: Read را بررسی کنید.';
 if(e&&e.status===409)return 'مخزن هنگام همگام‌سازی تغییر کرده است؛ دوباره تلاش کنید.';
 if(e&&e.status===422)return 'GitHub تغییر را نپذیرفت. احتمالاً نسخهٔ فایل در مخزن عوض شده؛ دوباره همگام‌سازی کنید.';
 return 'همگام‌سازی انجام نشد: '+String(e&&e.message||'خطای نامشخص');
}
async function verifyGithubConnection(){
 let meta;try{meta=await gh('')}catch(e){e.phase='repo';throw e}
 if(!meta||!meta.default_branch)throw new Error('GitHub پاسخ معتبر برای مخزن برنگرداند');
 const branch=String(meta.default_branch);
 try{const tree=await gh(`git/trees/${encodeURIComponent(branch)}?recursive=1`);if(!tree||!Array.isArray(tree.tree))throw new Error('ساختار شاخه از GitHub قابل خواندن نیست')}
 catch(e){e.phase='tree';throw e}
 S.cfg.branch=branch;ls('dw_cfg',S.cfg);
 return {name:meta.full_name||S.cfg.repo,branch};
}
const pre=()=>S.cfg.dir?S.cfg.dir+'/':'';
const isText=p=>!/\.(png|jpe?g|gif|webp|ico|bmp|avif|pdf|zip|gz|7z|rar|tar|woff2?|ttf|otf|eot|mp[34]|mov|avi|webm|exe|dll|bin|so|dylib|class|jar|apk|psd)$/i.test(p);
async function pull(){const t=await gh(`git/trees/${S.cfg.branch}?recursive=1`);const P=pre(),rem={};
 t.tree.forEach(x=>{if(x.type==='blob'&&x.path.startsWith(P)&&isText(x.path)&&(x.size||0)<900000)rem[x.path.slice(P.length)]=x.sha});
 const need=[];for(const r in rem){const L=S.files[r];if(S.tomb[r]&&S.tomb[r]===rem[r])continue;if(!L||L.sha!==rem[r])need.push(r)}
 const got={};await Promise.all(need.map(async r=>{got[r]=dec((await gh('git/blobs/'+rem[r])).content)}));
 let conf=0;
 for(const r in rem){if(S.tomb[r]){if(S.tomb[r]===rem[r])continue;delete S.tomb[r]}const L=S.files[r];
  if(!L)S.files[r]={c:got[r],sha:rem[r],d:false};
  else if(L.sha!==rem[r]){if(!L.d){L.c=got[r];L.sha=rem[r]}else if(got[r]===L.c){L.sha=rem[r];L.d=false}else if(r===QN_INDEX){const merged=mergeQuickNotesIndex(L.c,got[r]);L.sha=rem[r];if(merged){L.c=merged;L.d=merged!==got[r]}else if(syncRecordTime(got[r])>syncRecordTime(L.c)){L.c=got[r];L.d=false}}else if(r===WORKSPACE_TASKS_PATH){const merged=mergeWorkspaceTasks(L.c,got[r]);L.sha=rem[r];if(merged){L.c=merged;L.d=merged!==got[r]}else if(syncRecordTime(got[r])>syncRecordTime(L.c)){L.c=got[r];L.d=false}}else if(r===SP||r.startsWith('.sys/wallpapers/')||r.startsWith('.sys/quick-notes/')||r.startsWith('.hl/')){const rt=syncRecordTime(got[r]),lt=syncRecordTime(L.c);L.sha=rem[r];if(rt>lt){L.c=got[r];L.d=false}}else{let cp=r.replace(/(\.\w+)?$/,m=>' (نسخه دیگر)'+m);while(S.files[cp])cp=cp.replace(/(\.\w+)?$/,m=>'+'+m);S.files[cp]={c:got[r],sha:'',d:true};L.sha=rem[r];conf++}}}
 if(!t.truncated)for(const p in S.files){const L=S.files[p];if(!(p in rem)&&L.sha){if(L.d)L.sha='';else delete S.files[p]}}
 await migrateStructuredData();persist();ls('dw_conn',connKey());pullPrefs();applyWallpaper();renderAll();if(conf)toast(conf+' فایل هم‌زمان ویرایش شده بود؛ هر دو نسخه نگه داشته شد',null,null,5000)}
async function flush(){for(const p of Object.keys(S.files)){const f=S.files[p];if(!f||!f.d)continue;const c0=f.c;
  try{const r=await gh('contents/'+rurl(p),'PUT',{message:'update '+p,content:enc(c0),branch:S.cfg.branch,sha:f.sha||undefined});f.sha=r.content.sha;if(f.c===c0)f.d=false;persist()}
  catch(e){if(e.status===409||e.status===422){e.conflict=true}throw e}}
 for(const p of Object.keys(S.tomb)){try{await gh('contents/'+rurl(p),'DELETE',{message:'delete '+p,sha:S.tomb[p],branch:S.cfg.branch});delete S.tomb[p]}catch(e){if(e.status===404||e.status===422||e.status===409)delete S.tomb[p];else throw e}persist()}}
async function sync(manual){if(!on()){if(manual)toast('برای همگام‌سازی، توکن GitHub را در تنظیمات وارد کنید؛ داده‌ها فعلاً روی همین دستگاه می‌مانند');return false}
 if(needsLink()&&!S.linking){if(manual)S.linkFail=false;const previous=ls('dw_conn');if(previous&&previous!==connKey()){for(const f of Object.values(S.files)){if(f){f.sha='';f.d=true}}S.tomb={};persist()}ls('dw_conn',connKey())}
 if(S.lock){S.again=1;return false}S.lock=true;S.err=false;status();
 try{await pull();if(S.cfg.token){try{await flush()}catch(e){if(!e.conflict)throw e;await pull();await flush()}}else if(manual&&pending())toast('برای ارسال تغییرات توکن لازم است')}
 catch(e){S.err=true;S.lastError=e;if(manual||e.status===401||e.status===403||e.status===404||e.timeout||e.network){
  toast(githubErrorText(e,e.phase==='repo'?'repo':'sync'),null,null,7000);
 }}
 finally{S.lock=false;status();if(S.again){S.again=0;sched()}else if(S.err){clearTimeout(tmo);tmo=setTimeout(sync,30000)}}
 if(manual&&!S.err&&on())toast('همگام شد');
 return !S.err;
}

// ===== دیالوگ، منو، توست =====
function toast(m,al,fn,ms=2600){const e=$('#toast');e.innerHTML='<span>'+esc(m)+'</span>'+(al?`<button>${al}</button>`:'');e.style.display='flex';if(al)e.querySelector('button').onclick=()=>{e.style.display='none';fn()};clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',al?5500:ms)}
function dlg(title,o={}){return new Promise(res=>{const ov=$('#ov');ov.innerHTML=`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dw-dialog-title"><h3 id="dw-dialog-title">${esc(title)}</h3>${o.msg?`<p>${esc(o.msg)}</p>`:''}${o.value!==undefined?`<input id="di" value="${esc(o.value)}" autocomplete="off">`:''}<div class="row"><button id="dn">لغو</button><button id="dk" class="ok ${o.danger?'r':''}">${o.ok||'تأیید'}</button></div></div>`;ov.style.display='flex';
 const i=$('#di');const done=v=>{ov.style.display='none';ov.innerHTML='';res(v)};$('#dn').onclick=()=>done(null);$('#dk').onclick=()=>done(i?i.value.trim()||null:true);ov.onpointerdown=e=>{if(e.target===ov)done(null)};if(i){i.focus();i.select();i.onkeydown=e=>{if(e.key==='Enter')$('#dk').click();if(e.key==='Escape')done(null)}}})}
const ctx=$('#ctx');let ctxAt=0,lpAt=0;
function menu(x,y,items){ctx.innerHTML=items.map((it,i)=>it==='-'?'<hr>':`<button data-i="${i}" class="${it.r?'r':''}">${ico(it.i)}<span>${it.t}</span></button>`).join('');ctx.style.display='block';const w=ctx.offsetWidth,h=ctx.offsetHeight;ctx.style.left=Math.max(6,Math.min(x,innerWidth-w-6))+'px';ctx.style.top=Math.max(6,Math.min(y,innerHeight-h-6))+'px';ctxAt=Date.now();
 ctx.onclick=e=>{const b=e.target.closest('button');if(!b)return;ctx.style.display='none';items[b.dataset.i].f()}}
addEventListener('pointerdown',e=>{if(!ctx.contains(e.target))ctx.style.display='none'},true);addEventListener('keydown',e=>{if(e.key==='Escape')ctx.style.display='none'});
function ctxBind(el,get){let tm,sx,sy;el.addEventListener('contextmenu',e=>{e.preventDefault();if(Date.now()-ctxAt<800)return;get(e,e.clientX,e.clientY)});
 el.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;sx=e.clientX;sy=e.clientY;tm=setTimeout(()=>{lpAt=Date.now();get(e,sx,sy);navigator.vibrate&&navigator.vibrate(12)},480)});
 ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,()=>clearTimeout(tm)));el.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)>8||Math.abs(e.clientY-sy)>8)clearTimeout(tm)})}
const isTouch=()=>matchMedia('(pointer:coarse)').matches;

// ===== کتابخانه‌ها و فونت‌ها (بارگذاری تنبل از CDN) =====
const CDN='https://cdnjs.cloudflare.com/ajax/libs/',_ld={};
const loadJS=u=>_ld[u]||(_ld[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete _ld[u];s.remove();no(new Error('بارگذاری کتابخانه ناموفق بود (اینترنت را بررسی کنید): '+u))};document.head.appendChild(s)}));
const loadCSS=u=>{if(_ld[u])return;_ld[u]=1;const l=document.createElement('link');l.rel='stylesheet';l.href=u;l.onerror=()=>{delete _ld[u];console.error('بارگذاری CSS ناموفق بود:',u)};document.head.appendChild(l)};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?(t==='dark'||t==='midnight'):matchMedia('(prefers-color-scheme:dark)').matches};
const fa=n=>n.toLocaleString('fa-IR');
const LIBS={katex:'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min',hljs:CDN+'highlight.js/11.9.0/highlight.min.js',mermaid:CDN+'mermaid/11.4.0/mermaid.min.js'};
const mcache={};let mid=0;
async function enhance(el,dark){
 if(dark===undefined)dark=isDark();const jobs=[];
 if(el.querySelector('.mj:not([data-r])'))jobs.push((async()=>{loadCSS(LIBS.katex+'.css');await loadJS(LIBS.katex+'.js');el.querySelectorAll('.mj:not([data-r])').forEach(n=>{try{n.innerHTML=katex.renderToString(n.textContent,{displayMode:n.dataset.d==='1',throwOnError:false});n.dataset.r=1}catch(e){}})})());
 if(el.querySelector('pre code[data-l]:not([data-h])'))jobs.push((async()=>{await loadJS(LIBS.hljs);el.querySelectorAll('pre code[data-l]:not([data-h])').forEach(c=>{c.dataset.h=1;try{const l=c.dataset.l;if(hljs.getLanguage(l))c.innerHTML=hljs.highlight(c.textContent,{language:l,ignoreIllegals:true}).value}catch(e){}})})());
 if(el.querySelector('.mm:not([data-r])'))jobs.push((async()=>{await loadJS(LIBS.mermaid);for(const n of el.querySelectorAll('.mm:not([data-r])')){const src=n.textContent,k=dark+src;if(mcache[k]){n.innerHTML=mcache[k];n.dataset.r=1;continue}
   const id='mm'+(++mid);try{mermaid.initialize({startOnLoad:false,theme:dark?'dark':'default',securityLevel:'strict',fontFamily:'Vazirmatn,sans-serif'});const r=await mermaid.render(id,src);mcache[k]=r.svg;n.innerHTML=r.svg;n.dataset.r=1}
   catch(e){const x=document.getElementById('d'+id);x&&x.remove();n.dataset.r=1;n.innerHTML='<pre style="color:var(--red);white-space:pre-wrap;direction:ltr">'+esc(String(e.message||e).slice(0,240))+'</pre>'}}})());
 await Promise.allSettled(jobs)}
const toggleTask=(src,ln,on)=>{const L=src.split('\n');if(L[ln]===undefined)return src;L[ln]=L[ln].replace(/\[( |x|X)\]/,on?'[x]':'[ ]');return L.join('\n')};
async function exportPDF(title,src,path){toast('در حال آماده‌سازی PDF…');let pa=$('#pa');if(!pa){pa=document.createElement('div');pa.id='pa';document.body.appendChild(pa)}
 pa.innerHTML=`<article class="md" dir="${MDIR}">${md(src)}</article>`;await Promise.race([enhance(pa,false),new Promise(r=>setTimeout(r,8000))]);
 await Promise.all([...pa.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,5000)})));
 const t=document.title;document.title=title;const done=()=>{document.title=t;pa.innerHTML='';removeEventListener('afterprint',done)};addEventListener('afterprint',done);
 $('#toast').style.display='none';setTimeout(()=>print(),150)}
document.addEventListener('error',e=>{const i=e.target;if(!(i instanceof HTMLImageElement)||!i.closest('.md')||i.closest('#lb'))return;const a=document.createElement('a');a.className='imgerr';a.href=i.src;a.target='_blank';a.rel='noopener';a.innerHTML=ico('image')+'<span>تصویر بارگذاری نشد — باز کردن لینک</span>';(i.closest('figure')||i).replaceWith(a)},true);
document.addEventListener('click',e=>{const i=e.target.closest('.md img');if(!i||i.closest('#pa'))return;let l=$('#lb');if(!l){l=document.createElement('div');l.id='lb';l.onclick=()=>l.style.display='none';document.body.appendChild(l)}l.innerHTML='<img src="'+i.src+'">';l.style.display='flex'});

// ===== مارک‌داون =====
const IMGX=/\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|tiff?)(?:[?#][^\s)"<]*)?$/i,isImg=u=>IMGX.test(u)||/[?&](format|fm)=(jpe?g|png|webp|gif|avif)/i.test(u),imgTag=(alt,src)=>`<img alt="${alt}" src="${src}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
let MDIR='rtl';
const COT={note:'یادداشت',tip:'نکته',important:'مهم',warning:'هشدار',caution:'احتیاط',info:'اطلاعات',success:'موفقیت',question:'سؤال',example:'مثال',definition:'تعریف',summary:'خلاصه'};
function md(src){
 const code=[],fn={},fo=[];
 const stash=(m,l,c)=>{code.push({l,c});return'\u0000c'+(code.length-1)+'\u0000'+'\n'.repeat(m.split('\n').length-1)};
 // Protect fenced code first, then both common display-math syntaxes.
 // Markdown math may be written as $$...$$ or \\[...\\].
 const s=esc(src)
  .replace(/```([^\n]*)\n([\s\S]*?)```/g,(m,l,c)=>stash(m,l.trim().toLowerCase(),c))
  .replace(/\$\$([\s\S]+?)\$\$/g,(m,c)=>stash(m,'$$',c.trim()))
  .replace(/\\\[([\s\S]+?)\\\]/g,(m,c)=>stash(m,'$$',c.trim()));
 const L0=s.split('\n').map(l=>{const m=l.match(/^\[\^([^\]\s]+)\]:\s*(.*)$/);if(m){fn[m[1]]=m[2];return''}return l});
 const inl=t=>{const cd=[],mt=[];
  t=t.replace(/`([^`]+)`/g,(m,c)=>{cd.push(c);return'\u0001'+(cd.length-1)+'\u0001'})
   // Protect LaTeX delimiters before Markdown's backslash-escape handling.
   .replace(/\\\(([^\n]+?)\\\)/g,(m,c)=>{mt.push(c);return'\u0002'+(mt.length-1)+'\u0002'})
   .replace(/\\([\\*_{}\[\]()#+\-.!~|$=^])/g,(m,c)=>'&#'+c.charCodeAt(0)+';')
   .replace(/(^|[^$\w])\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?![\d\w])/g,(m,a,c)=>{mt.push(c);return a+'\u0002'+(mt.length-1)+'\u0002'})
   .replace(/!\[([^\]]*)\]\(((?:https?:)?\/\/[^)\s]+|data:image\/[^)\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g,(m,a,u)=>imgTag(a,u))
   .replace(/\[\^([^\]\s]+)\]/g,(m,id)=>{if(!(id in fn))return m;let n=fo.indexOf(id)+1;if(!n){fo.push(id);n=fo.length}return`<sup class="fr">${n}</sup>`})
   .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/__([^_]+)__/g,'<b>$1</b>').replace(/~~([^~]+)~~/g,'<s>$1</s>').replace(/==([^=]+)==/g,'<mark>$1</mark>')
   .replace(/\*([^*\n]+)\*/g,'<i>$1</i>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?)\]]|$)/g,'$1<i>$2</i>')
   .replace(/\^([^\s^]+)\^/g,'<sup>$1</sup>').replace(/~([^\s~]+)~/g,'<sub>$1</sub>')
   .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/\/|mailto:)[^)\s]+)\)/g,(m,t,u)=>!/^mailto:/.test(u)&&isImg(u)?imgTag(t.replace(/<[^>]*>/g,''),u):`<a href="${u}" target="_blank" rel="noopener">${t}</a>`)
   .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,(m,a,u)=>{const tail=(u.match(/[.,;:!?،؛]+$/)||[''])[0];if(tail)u=u.slice(0,-tail.length);return a+(isImg(u)?imgTag('',u):`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)+tail});
  return t.replace(/\u0002(\d+)\u0002/g,(m,i)=>`<span class="mj" data-d="0">${mt[i]}</span>`).replace(/\u0001(\d+)\u0001/g,(m,i)=>`<code>${cd[i]}</code>`)};
 const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
 function R(L,top){let o='',li=null,pa=[];
  const fp=()=>{if(!pa.length)return;const h=inl(pa.join('\n')).replace(/\n/g,'<br>');pa=[];const parts=h.split('<br>');if(parts.every(x=>/^<img [^>]*>$/.test(x)))o+=parts.map(x=>{const a=/alt="([^"]+)"/.exec(x);return`<figure>${x}${a?`<figcaption dir="${MDIR}">${a[1]}</figcaption>`:''}</figure>`}).join('');else o+=`<p dir="${MDIR}">${h}</p>`},fl=()=>{if(li){o+=`</${li}>`;li=null}};
  for(let i=0;i<L.length;i++){const ln=L[i];let m;
   if(m=ln.match(/^\u0000c(\d+)\u0000$/)){fp();fl();const e=code[m[1]];o+=e.l==='$$'?`<div class="mj" data-d="1">${e.c}</div>`:e.l==='mermaid'?`<div class="mm">${e.c}</div>`:`<div class="cb">${e.l?`<span class="cl2">${e.l}</span>`:''}<pre><code${e.l?` data-l="${e.l}"`:''}>${e.c}</code></pre></div>`}
   else if(m=ln.match(/^(#{1,6})\s+(.*)/)){fp();fl();o+=`<h${m[1].length} dir="${MDIR}">${inl(m[2])}</h${m[1].length}>`}
   else if(/^(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)){fp();fl();o+='<hr>'}
   else if(ln.startsWith('&gt;')){fp();fl();const q=[];let j=i;while(j<L.length&&L[j].startsWith('&gt;')){q.push(L[j].replace(/^&gt;\s?/,''));j++}i=j-1;const c=q[0].match(/^\[!(\w+)\]\s*(.*)$/);
    o+=c?`<div class="co ${c[1].toLowerCase()}" dir="${MDIR}"><div class="ct">${c[2]?inl(c[2]):COT[c[1].toLowerCase()]||esc(c[1])}</div>${R(q.slice(1),false)}</div>`:`<blockquote dir="${MDIR}">${R(q,false)}</blockquote>`}
   else if(ln.trim().startsWith('|')&&L[i+1]&&/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(L[i+1])){fp();fl();const al=cells(L[i+1]).map(c=>/^:-+:$/.test(c)?'center':/-:$/.test(c)?'right':/^:-/.test(c)?'left':'');let j=i+2;const rows=[];while(j<L.length&&L[j].trim().startsWith('|')){rows.push(cells(L[j]));j++}
    const st=k=>al[k]?` style="text-align:${al[k]}"`:'';
    o+=`<div class="tw" dir="${MDIR}"><table><thead><tr>`+cells(ln).map((c,k)=>`<th dir="${MDIR}"${st(k)}>${inl(c)}</th>`).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,k)=>`<td dir="${MDIR}"${st(k)}>${inl(c)}</td>`).join('')+'</tr>').join('')+'</tbody></table></div>';i=j-1}
   else if(m=ln.match(/^(\s*)([-*]|\d+\.)\s+(\[[ xX]\]\s+)?(.*)/)){fp();const t=/\d/.test(m[2])?'ol':'ul';if(li!==t){fl();o+=`<${t} dir="${MDIR}">`;li=t}const lv=Math.floor(m[1].replace(/\t/g,'  ').length/2);
    o+=`<li${m[3]?' class="tk"':''} style="margin-inline-start:${lv*1.4}em">${m[3]?`<input type="checkbox" ${top?`data-ln="${i}"`:'disabled'} ${/x/i.test(m[3])?'checked':''}> `:''}${inl(m[4])}</li>`}
   else if(!ln.trim()){fp();fl()}else{fl();pa.push(ln)}}
  fp();fl();return o}
 let out=R(L0,true);
 if(fo.length)out+=`<section class="fns" dir="${MDIR}"><hr><ol>`+fo.map(id=>`<li dir="${MDIR}">${inl(fn[id])}</li>`).join('')+'</ol></section>';
 return out}

// ===== پنجره‌ها (همیشه تمام‌صفحه) =====
const wins=[];const TITLES={fm:'مدیریت فایل',ed:'ویرایشگر فایل',st:'تنظیمات',tr:'سطل زباله',qn:'یادداشت سریع',tm:'مدیریت تسک‌ها'};
function focusWin(w){wins.forEach(x=>x.el.classList.toggle('top',x===w));wins.push(wins.splice(wins.indexOf(w),1)[0]);titleBar()}
function titleBar(){}
function closeWin(w){w.beforeClose&&w.beforeClose();w.el.remove();wins.splice(wins.indexOf(w),1);const t=wins[wins.length-1];if(t){t.el.classList.add('top');t.render&&t.render()}titleBar()}
function makeWin(k,html,cls=''){const w={k,el:document.createElement('section')};w.el.className='win '+cls;w.el.tabIndex=-1;
 w.el.innerHTML=html.replace('<div class="hb">',`<div class="hb"><button class="cl" data-x title="بستن" aria-label="بستن پنجره"><span>${ico('close')}</span></button>`);$('#icons').before(w.el);wins.push(w);w.el.addEventListener('click',e=>{if(e.target.closest('[data-x]'))closeWin(w)});focusWin(w);return w}
function installScrollNav(w,selector){if(w._scrollNav){w._scrollNav.selector=selector;return w._scrollNav.el}const nav=document.createElement('div');nav.className='scroll-nav';nav.innerHTML=`<button type="button" data-scroll="top" title="رفتن به ابتدای صفحه" aria-label="رفتن به ابتدای صفحه">${ico('up')}</button><button type="button" class="down" data-scroll="bottom" title="رفتن به انتهای صفحه" aria-label="رفتن به انتهای صفحه">${ico('up')}</button>`;w.el.appendChild(nav);let active=null,timer=0;const state={el:nav,selector};w._scrollNav=state;const onScroll=e=>{const t=e.target;if(!t||!t.matches||!t.matches(state.selector))return;active=t;nav.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>nav.classList.remove('visible'),1000)};w.el.addEventListener('scroll',onScroll,true);nav.addEventListener('click',e=>{const b=e.target.closest('[data-scroll]');if(!b||!active)return;const top=b.dataset.scroll==='top'?0:active.scrollHeight;active.scrollTo({top,behavior:'smooth'});nav.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>nav.classList.remove('visible'),1000)});const prior=w.beforeClose;w.beforeClose=()=>{clearTimeout(timer);w.el.removeEventListener('scroll',onScroll,true);prior&&prior()};return nav}
function openApp(k,opt){if(k==='ed'&&opt)touchRecent(opt);const ex=wins.find(w=>w.k===k&&(k!=='ed'||w.path===opt));if(ex){focusWin(ex);ex.render&&ex.render();return ex}return({fm:openFM,ed:openED,st:openST,tr:openTR,qn:openQuickNotes,tm:openTaskManager})[k](opt)}
function renderAll(){wins.forEach(w=>w.render&&w.render())}

// ===== آیکون اختصاصی پوشه‌ها =====
const FOLDER_ICON_PATH='.sys/folder-icons.json';
const FOLDER_ICON_CATS=[["gen","عمومی"],["edu","تحصیل و پزشکی"],["work","کار و مالی"],["dev","برنامه‌نویسی"],["media","رسانه"],["life","زندگی و طبیعت"]];
const FOLDER_ICON_DEFS=[["folder","پوشه","gen"],["folder-open","پوشهٔ باز","gen"],["file","فایل","gen"],["star","ستاره","gen"],["heart","قلب","gen"],["bookmark","نشانک","gen"],["flag","پرچم","gen"],["pin","مکان","gen"],["tag","برچسب","gen"],["home","خانه","gen"],["inbox","صندوق ورودی","gen"],["archive","بایگانی","gen"],["clock","ساعت","gen"],["calendar","تقویم","gen"],["bell","زنگ","gen"],["lock","قفل","gen"],["key","کلید","gen"],["shield","سپر","gen"],["pencil","مداد","gen"],["quick","یادداشت سریع","gen"],["gear","تنظیمات","gen"],["bolt","رعد","gen"],["flame","شعله","gen"],["smile","لبخند","gen"],["book","کتاب","edu"],["notebook","دفترچه","edu"],["graduation","دانشجو","edu"],["flask","آزمایشگاه","edu"],["atom","اتم","edu"],["sigma","سیگما","edu"],["lightbulb","ایده","edu"],["calculator","ماشین‌حساب","edu"],["globe","کره زمین","edu"],["language","زبان","edu"],["help","پرسش","edu"],["layers","لایه‌ها","edu"],["dna","دی‌ان‌ای","edu"],["microscope","میکروسکوپ","edu"],["stethoscope","گوشی پزشکی","edu"],["pulse","ضربان قلب","edu"],["pill","قرص","edu"],["drop","قطره (خون)","edu"],["tooth","دندان","edu"],["thermometer","دماسنج","edu"],["medcross","صلیب پزشکی","edu"],["briefcase-medical","کیف پزشکی","edu"],["briefcase","کیف کار","work"],["target","هدف","work"],["chart-bar","نمودار میله‌ای","work"],["pie","نمودار دایره‌ای","work"],["trending","روند رو به رشد","work"],["wallet","کیف پول","work"],["coin","سکه","work"],["users","افراد","work"],["mail","ایمیل","work"],["phone","تلفن","work"],["chat","گفتگو","work"],["clipboard","کلیپ‌بورد","work"],["checklist","چک‌لیست","work"],["rocket","موشک","work"],["box","بسته","work"],["trophy","جام","work"],["code","کد","dev"],["codefolder","پوشهٔ کد","dev"],["terminal","ترمینال","dev"],["database","پایگاه داده","dev"],["server","سرور","dev"],["cpu","پردازنده","dev"],["bug","باگ","dev"],["git-branch","گیت","dev"],["cloud","ابر","dev"],["braces","آکولاد","dev"],["web","وب","dev"],["mobile","موبایل","dev"],["sparkles","هوش مصنوعی","dev"],["hash","هشتگ","dev"],["diagram","دیاگرام","dev"],["image","تصویر","media"],["camera","دوربین","media"],["music","موسیقی","media"],["video","ویدیو","media"],["mic","میکروفون","media"],["headphones","هدفون","media"],["palette","پالت رنگ","media"],["gamepad","بازی","media"],["monitor","نمایشگر","media"],["leaf","برگ","life"],["tree","درخت","life"],["mountain","کوه","life"],["sun","خورشید","life"],["moon","ماه","life"],["compass","قطب‌نما","life"],["map","نقشه","life"],["paw","ردپا","life"],["coffee","قهوه","life"],["utensils","غذا","life"],["cart","سبد خرید","life"],["gift","هدیه","life"],["car","خودرو","life"],["send","ارسال","life"],["dumbbell","ورزش","life"]];
const FOLDER_ICON_SET=FOLDER_ICON_DEFS.map(d=>d[0]);
const FOLDER_ICON_COLORS=['#64748b','#475569','#78716c','#92400e','#ea580c','#ca8a04','#65a30d','#16a34a','#0d9488','#0891b2','#2563eb','#4f46e5','#7c3aed','#c026d3','#db2777','#dc2626'];
function folderIconData(){try{const o=JSON.parse(S.files[FOLDER_ICON_PATH]?.c||'null');return o&&o.schema==='desk.folder-icons'?o.icons||{}:{}}catch(e){return{}}}
function folderIconMeta(path){return folderIconData()[path]||{icon:'folder',color:''}}
function folderIco(path){const v=folderIconMeta(path),c=/^#[0-9a-f]{3,8}$/i.test(v.color||'')?v.color:'';return `<svg class="ic" style="${c?'color:'+c:''}" aria-hidden="true"><use href="#i-${FOLDER_ICON_SET.includes(v.icon)?v.icon:'folder'}"/></svg>`}
function saveFolderIcon(path,icon,color){const icons=folderIconData();if(icon==='folder'&&!color)delete icons[path];else icons[path]={icon,color};setSysJson(FOLDER_ICON_PATH,{schema:'desk.folder-icons',version:1,updatedAt:Date.now(),icons});persist();sched();renderAll()}
function chooseFolderIcon(path){
 const old=folderIconMeta(path);let icon=FOLDER_ICON_SET.includes(old.icon)?old.icon:'folder',color=/^#[0-9a-f]{3,8}$/i.test(old.color||'')?old.color:'',q='';
 const def=k=>FOLDER_ICON_DEFS.find(d=>d[0]===k)||[];
 let cat=def(icon)[2]||'gen';const ov=$('#ov');
 const nz=t=>String(t).replace(/ي/g,'ی').replace(/ك/g,'ک').toLowerCase();
 const list=()=>q?FOLDER_ICON_DEFS.filter(d=>nz(d[1]).includes(nz(q))||d[0].includes(nz(q))):FOLDER_ICON_DEFS.filter(d=>d[2]===cat);
 const gridH=()=>{const a=list();return a.length?a.map(d=>`<button class="folder-icon-choice" data-fi="${d[0]}" title="${d[1]}" aria-label="${d[1]}">${ico(d[0])}</button>`).join(''):'<div class="fi-empty">آیکونی پیدا نشد</div>'};
 const paint=()=>{
  const pv=$('#fi-prev',ov);pv.innerHTML=ico(icon);pv.style.color=color||'';pv.title=def(icon)[1]||'';
  ov.querySelectorAll('.fi-tab').forEach(x=>x.classList.toggle('on',!q&&x.dataset.fcat===cat));
  $('#fi-tabs',ov).classList.toggle('dim',!!q);
  ov.querySelectorAll('.folder-icon-color:not(.custom)').forEach(x=>x.classList.toggle('on',x.dataset.fc===color));
  const cu=$('.folder-icon-color.custom',ov),isC=!!color&&!FOLDER_ICON_COLORS.includes(color);cu.classList.toggle('on',isC);cu.style.background=isC?color:'';
  ov.querySelectorAll('.folder-icon-choice').forEach(x=>x.classList.toggle('on',x.dataset.fi===icon))};
 const rg=()=>{$('.folder-icon-grid',ov).innerHTML=gridH();paint()};
 ov.innerHTML=`<div class="dlg fi-dlg" role="dialog" aria-modal="true"><div class="fi-top"><div class="fi-prev" id="fi-prev"></div><div><h3>شخصی‌سازی آیکون پوشه</h3><p>${esc(base(path))}</p></div></div><input class="fi-search" placeholder="جستجوی آیکون…" autocomplete="off"><div class="fi-tabs" id="fi-tabs">${FOLDER_ICON_CATS.map(c=>`<button class="fi-tab" data-fcat="${c[0]}">${c[1]}</button>`).join('')}</div><div class="folder-icon-grid"></div><div class="sec">رنگ آیکون</div><div class="folder-icon-colors"><button class="folder-icon-color" data-fc="" style="background:linear-gradient(135deg,#94a3b8,#e2e8f0)" title="پیش‌فرض"></button>${FOLDER_ICON_COLORS.map(c=>`<button class="folder-icon-color" data-fc="${c}" style="background:${c}" title="${c}"></button>`).join('')}<label class="folder-icon-color custom" title="رنگ دلخواه"><input type="color" data-fcc value="${/^#[0-9a-f]{6}$/i.test(color)?color:'#2563eb'}"></label></div><div class="row"><button id="dn">لغو</button><button id="fi-reset">بازنشانی</button><button id="fi-save" class="ok">ذخیره</button></div></div>`;
 rg();ov.style.display='flex';
 const sel=$('.folder-icon-choice.on',ov);sel&&sel.scrollIntoView({block:'nearest'});
 const closeD=()=>{ov.style.display='none';ov.innerHTML='';ov.onclick=null;ov.oninput=null};
 ov.onclick=e=>{const t=e.target,b=t.closest('[data-fi],[data-fc],[data-fcat]');
  if(b){if(b.dataset.fi!==undefined){icon=b.dataset.fi;paint()}
   else if(b.dataset.fcat!==undefined){cat=b.dataset.fcat;q='';$('.fi-search',ov).value='';rg()}
   else{color=b.dataset.fc;paint()}return}
  if(t.id==='dn'||t===ov){closeD();return}
  if(t.id==='fi-reset'){saveFolderIcon(path,'folder','');closeD()}
  else if(t.id==='fi-save'){saveFolderIcon(path,icon,color);closeD()}};
 ov.oninput=e=>{const t=e.target;if(t.classList.contains('fi-search')){q=t.value.trim();rg()}else if(t.dataset.fcc!==undefined){color=t.value;paint()}};
}
// ===== مدیریت فایل =====
function openFM(){const w=makeWin('fm',`<div class="hb"><button class="b up" data-a="up" title="بازگشت (پوشه بالاتر)"><span class="ud">${ico('up')}</span><span class="um">${ico('back')}<b>بازگشت</b></span></button><div class="crumbs"><div class="cr"></div></div><div class="ttl"></div><button class="b" data-a="nf" title="پوشه جدید">${ico('folderplus')}</button><button class="b" data-a="nn" title="فایل جدید">${ico('fileplus')}</button><button class="b" data-a="qp" title="جستجو و پرش سریع (Ctrl+P)">${ico('search')}</button><button class="b" data-a="mn" title="ورود و خروج (zip)">${ico('dots')}</button><button class="b syb" data-a="rf" title="همگام‌سازی">${ico('refresh')}</button></div><div class="pb"></div><div class="bd"><div class="side"></div><div class="main" tabindex="0"></div></div>`,'fm');
 w.cwd='';w.sel=null;const side=$('.side',w.el),main=$('.main',w.el),cr=$('.cr',w.el);
 const crumbs=()=>{const ps=w.cwd?w.cwd.split('/'):[];let a='';return`<button class="b ${ps.length?'':'l'}" data-go="">${ico('folder')}<span>همه</span></button>`+ps.map((x,i)=>{a+=(i?'/':'')+x;return`<button class="b ${i===ps.length-1?'l':''}" data-go="${esc(a)}">${esc(x)}</button>`}).join('')};
 const tree=(d,dep)=>listDir(d).dirs.map(p=>`<div class="tr ${p===w.cwd?'sel':''}" data-go="${esc(p)}" data-p="${esc(p)}" data-t="d" style="padding-inline-start:${9+dep*14}px">${folderIco(p)}<span>${esc(base(p))}</span></div>`+tree(p,dep+1)).join('');
 w.render=()=>{if(w.cwd&&!under(w.cwd).length)w.cwd=dirname(w.cwd);if(w.sel&&!w.sel.startsWith(w.cwd+(w.cwd?'/':'')))w.sel=null;
  cr.innerHTML=crumbs();{const ps=w.cwd?w.cwd.split('/'):[];let a='';$('.pb',w.el).innerHTML='<button data-go="">همه</button>'+ps.map((x,i)=>{a+=(i?'/':'')+x;return`<i>›</i><button class="${i===ps.length-1?'l':''}" data-go="${esc(a)}">${esc(x)}</button>`}).join('');$('.ttl',w.el).textContent=w.cwd?base(w.cwd):'همه فایل‌ها'}side.innerHTML=`<div class="tr ${w.cwd===''?'sel':''}" data-go="">${ico('folder')}<span>همه فایل‌ها</span></div>`+tree('',1);
  const l=listDir(w.cwd),it=[...l.dirs.map(p=>[p,'d']),...l.files.map(p=>[p,'f'])];
  main.innerHTML=it.length?`<div class="grid">${it.map(([p,t])=>`<div class="it ${t} ${w.sel===p?'sel':''}" data-p="${esc(p)}" data-t="${t}">${t==='d'?folderIco(p):ico('file')}<span>${esc(t==='d'?base(p):nice(p))}</span></div>`).join('')}</div>`:`<div class="empty">${ico('folder')}<div>این پوشه خالی است</div><div style="font-size:12px">راست‌کلیک کنید یا انگشت را نگه دارید</div></div>`;
  $('[data-a=up]',w.el).disabled=!w.cwd};
 const open=(p,t)=>{if(t==='d'){w.cwd=p;w.sel=null;w.render()}else openApp('ed',p)};
 const rename=async(p,t)=>{const n=await dlg('تغییر نام',{value:t==='f'?nice(p):base(p),ok:'تغییر'});if(!n||n.includes('/'))return;const d=dirname(p),np=(d?d+'/':'')+(t==='f'&&!/\.(md|txt)$/i.test(n)?n+'.md':n);if(np===p)return;if(!uniq(np))return toast('این نام قبلاً وجود دارد');move(p,np,t==='d');w.sel=null;w.render()};
 const del=(p,t)=>{trash(p,t==='d');w.sel=null;renderAll();toast(`«${t==='d'?base(p):nice(p)}» به سطل زباله رفت`,'بازگردانی',()=>{const k=Object.keys(S.files).filter(x=>x.startsWith(TR+p)&&(x===TR+p||x.startsWith(TR+p+'/')||x.startsWith(TR+p+' ~')));k.forEach(restore);renderAll()})};
 const mkF=async()=>{const n=await dlg('پوشه جدید',{value:'پوشه جدید',ok:'ساخت'});if(!n||n.includes('/'))return;if(!w.cwd&&(n==='.hl'||n==='.sys'))return toast('این نام رزرو است');const p=(w.cwd?w.cwd+'/':'')+n;if(!uniq(p))return toast('این نام قبلاً وجود دارد');saveFile(p+'/.keep','\n');w.render()};
 const mkN=async()=>{const n=await dlg('فایل جدید',{value:'یادداشت جدید',ok:'ساخت'});if(!n||n.includes('/'))return;const p=(w.cwd?w.cwd+'/':'')+(/\.(md|txt)$/i.test(n)?n:n+'.md');if(S.files[p])return toast('این نام قبلاً وجود دارد');saveFile(p,'# '+n.replace(/\.(md|txt)$/i,'')+'\n\n');w.render();openApp('ed',p)};
 const fmMenu=b=>{const r=b.getBoundingClientRect();menu(r.left,r.bottom+4,[{i:'upload',t:'ورود فایل یا zip…',f:()=>pickImport(w.cwd,w)},{i:'upload',t:'ورود پوشه…',f:()=>pickImport(w.cwd,w,true)},'-',{i:'zip',t:'دانلود zip از این پوشه',f:()=>zipNotes(w.cwd)},{i:'zip',t:'دانلود zip از همه یادداشت‌ها',f:()=>zipNotes('')}])};
 const act={up:()=>{w.cwd=dirname(w.cwd);w.sel=null;w.render()},nf:mkF,nn:mkN,rf:()=>sync(1),qp:()=>{},mn:b=>fmMenu(b)};
 w.el.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a)return act[a.dataset.a](a);const g=e.target.closest('[data-go]');if(g){w.cwd=g.dataset.go;w.sel=null;return w.render()}
  const i=e.target.closest('.it');if(i){const p=i.dataset.p,t=i.dataset.t,now=Date.now();if(isTouch()||(w.lc&&w.lc.p===p&&now-w.lc.t<450)){w.lc=null;return open(p,t)}w.lc={p,t:now};w.sel=p;main.querySelectorAll('.it.sel').forEach(x=>x.classList.remove('sel'));i.classList.add('sel')}else if(e.target.closest('.main')){w.sel=null;w.lc=null;main.querySelectorAll('.it.sel').forEach(x=>x.classList.remove('sel'))}});
 
 main.addEventListener('keydown',e=>{if(!w.sel)return;const t=w.sel in S.files?'f':'d';if(e.key==='Delete')del(w.sel,t);if(e.key==='F2')rename(w.sel,t);if(e.key==='Enter')open(w.sel,t)});
 w.el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){const t=e.target.closest('.it');if(t)t.draggable=true}});
 w.el.addEventListener('dragstart',e=>{const i=e.target.closest('.it');if(i){e.dataTransfer.setData('text/plain',i.dataset.p);e.dataTransfer.effectAllowed='move'}});
 const dest=e=>{const i=e.target.closest('.it[data-t=d]'),g=e.target.closest('[data-go]');return i?i.dataset.p:g?g.dataset.go:null};
 w.el.addEventListener('dragover',e=>{const fl=hasFiles(e);if(fl||dest(e)!==null){e.preventDefault();w.el.querySelectorAll('.dz').forEach(x=>x.classList.remove('dz'));const t=e.target.closest('.it[data-t=d]')||e.target.closest('[data-go]');if(t)t.classList.add('dz');else if(fl)main.classList.add('dov')}});
 w.el.addEventListener('dragleave',e=>{if(!w.el.contains(e.relatedTarget)){main.classList.remove('dov');w.el.querySelectorAll('.dz').forEach(x=>x.classList.remove('dz'))}});
 w.el.addEventListener('drop',async e=>{main.classList.remove('dov');if(hasFiles(e)){e.preventDefault();const d=dest(e),it=await readDT(e.dataTransfer);await importInto(it,d===null?w.cwd:d,NOTE_RE);w.render();return}
  const d=dest(e);if(d===null)return;e.preventDefault();const src=e.dataTransfer.getData('text/plain');if(!src||dirname(src)===d||d===src||d.startsWith(src+'/'))return w.render();const isD=!(src in S.files),n=(d?d+'/':'')+base(src);if(!uniq(n)){toast('در مقصد همین نام وجود دارد');return w.render()}move(src,n,isD);w.render()});
 w.el.addEventListener('dragend',()=>w.render());
 const items=(p,t)=>p?[{i:'open',t:'باز کردن',f:()=>open(p,t)},...(t==='f'?[{i:'dl',t:'دانلود فایل',f:()=>downloadTextFile(p)}]:[{i:'zip',t:'دانلود پوشه به‌صورت ZIP',f:()=>zipNotes(p)},{i:'star',t:'انتخاب آیکون پوشه…',f:()=>chooseFolderIcon(p)}]),{i:'edit',t:'تغییر نام',f:()=>rename(p,t)},'-',{i:'trash',t:'انتقال به سطل زباله',r:1,f:()=>del(p,t)}]:[{i:'folderplus',t:'پوشه جدید',f:mkF},{i:'fileplus',t:'فایل جدید',f:mkN},'-',{i:'upload',t:'ورود فایل یا zip…',f:()=>pickImport(w.cwd,w)},{i:'zip',t:'دانلود zip از این پوشه',f:()=>zipNotes(w.cwd)},{i:'refresh',t:'همگام‌سازی',f:()=>sync(1)}];
 ctxBind(main,(e,x,y)=>{const i=e.target.closest('.it');if(i){w.sel=i.dataset.p;w.render();menu(x,y,items(i.dataset.p,i.dataset.t))}else menu(x,y,items())});
 ctxBind(side,(e,x,y)=>{const i=e.target.closest('[data-p]');menu(x,y,i?items(i.dataset.p,'d'):items())});
 w.render();return w}

// ===== ویرایشگر مارک‌داون =====
function openED(p){
 const TB=[['bold','پررنگ (Ctrl+B)',()=>wrap('**','**','متن')],['italic','کج (Ctrl+I)',()=>wrap('*','*','متن')],['strike','خط‌خورده',()=>wrap('~~','~~','متن')],['mark','هایلایت',()=>wrap('==','==','متن')],'-',
  ['heading','عنوان',()=>lines(L=>{const m=L[0].match(/^(#{1,6})\s/),l=m?m[1].length:0,n=l>=3?0:l+1;return L.map(x=>(n?'#'.repeat(n)+' ':'')+x.replace(/^#{1,6}\s/,''))})],['quote','نقل‌قول',()=>tog('> ')],['code','کد درون‌خطی',()=>wrap('`','`','کد')],['codeblock','بلوک کد',()=>blk('```js\n','\n```','کد')],'-',
  ['ul','فهرست',()=>tog('- ')],['ol','فهرست شماره‌دار',()=>lines(L=>L.every(x=>/^\d+\.\s/.test(x))?L.map(x=>x.replace(/^\d+\.\s/,'')):L.map((x,i)=>(i+1)+'. '+x.replace(/^\d+\.\s/,'')))],['task','چک‌لیست',()=>tog('- [ ] ')],'-',
  ['link','پیوند (Ctrl+K)',()=>link()],['image','تصویر از لینک',()=>img()],['table','جدول',()=>ins('\n| عنوان | عنوان |\n| --- | --- |\n| متن | متن |\n')],['more','بیشتر…',b=>more(b)]];
 const w=makeWin('ed',`<div class="hb"><div class="seg"><button class="b" data-m="edit" title="نوشتن">${ico('edit')}</button><button class="b dsk" data-m="split" title="دو ستونه">${ico('cols')}</button><button class="b" data-m="view" title="پیش‌نمایش">${ico('eye')}</button></div><div class="ttl"></div><button class="b" data-a="dl" title="دانلود فایل Markdown">${ico('dl')}</button><button class="b" data-a="pdf" title="خروجی PDF">${ico('pdf')}</button></div><div class="tb">${TB.map((t,i)=>t==='-'?'<i class="sp"></i>':`<button class="b" data-t="${i}" title="${t[1]}">${ico(t[0])}</button>`).join('')}</div><div class="ep"><textarea class="ed" dir="rtl" spellcheck="false" placeholder="بنویسید… (Markdown)"></textarea><div class="md pv" dir="rtl"></div></div><div class="sbar"><span class="sv"></span><span class="ps"></span><span class="ws"></span></div>`,'ed');
 w.path=p;const ta=$('textarea',w.el),pv=$('.pv',w.el),ttl=$('.ttl',w.el);ta.dir=pv.dir=MDIR;ta.value=(S.files[p]||{}).c||'';let tm,pt,st='ذخیره شد',mode=ls('dw_mode')||(innerWidth>760?'split':'edit');
 function rep(a,b,t,sa,sb){ta.focus();ta.setSelectionRange(a,b);if(!(t&&document.execCommand('insertText',false,t))){ta.setRangeText(t,a,b,'end');ta.dispatchEvent(new Event('input'))}ta.setSelectionRange(sa===undefined?a+t.length:sa,sb===undefined?a+t.length:sb)}
 const sel=()=>[ta.selectionStart,ta.selectionEnd];
 function wrap(l,r,ph){const[s,e]=sel(),v=ta.value,t=v.slice(s,e)||ph;if(s!==e&&v.slice(s-l.length,s)===l&&v.slice(e,e+r.length)===r)rep(s-l.length,e+r.length,t,s-l.length,s-l.length+t.length);else rep(s,e,l+t+r,s+l.length,s+l.length+t.length)}
 function blk(l,r,ph){const[s,e]=sel(),t=ta.value.slice(s,e)||ph,pre=s&&ta.value[s-1]!=='\n'?'\n':'',o=s+pre.length+l.length;rep(s,e,pre+l+t+r+'\n',o,o+t.length)}
 function ins(t){const[s,e]=sel();rep(s,e,t)}
 function lines(fn){const v=ta.value,[s,e]=sel(),a=s?v.lastIndexOf('\n',s-1)+1:0;let b=v.indexOf('\n',e);if(b<0)b=v.length;const out=fn(v.slice(a,b).split('\n')).join('\n');rep(a,b,out,a,a+out.length)}
 const tog=p=>lines(L=>L.every(x=>x.startsWith(p))?L.map(x=>x.slice(p.length)):L.map(x=>p+x));
 function link(){const[s,e]=sel(),t=ta.value.slice(s,e)||'متن',u='https://';rep(s,e,`[${t}](${u})`,s+t.length+3,s+t.length+3+u.length)}
 function img(){const[s,e]=sel(),t=ta.value.slice(s,e)||'توضیح تصویر',u='https://';rep(s,e,`![${t}](${u})`,s+t.length+4,s+t.length+4+u.length)}
 function callout(t){const[s,e]=sel(),pre=`\n> [!${t}]\n> `;rep(s,e,pre+'متن\n',s+pre.length,s+pre.length+3)}
 function foot(){const n=(ta.value.match(/^\[\^\d+\]:/gm)||[]).length+1,[s,e]=sel();rep(ta.value.length,ta.value.length,`\n\n[^${n}]: متن پاورقی`);rep(s,e,`[^${n}]`)}
 function more(b){const r=b.getBoundingClientRect();menu(r.left,r.bottom+4,[{i:'info',t:'کادر یادداشت',f:()=>callout('NOTE')},{i:'info',t:'کادر نکته',f:()=>callout('TIP')},{i:'info',t:'کادر هشدار',f:()=>callout('WARNING')},{i:'info',t:'کادر مهم',f:()=>callout('IMPORTANT')},{i:'info',t:'کادر تعریف',f:()=>callout('DEFINITION')},{i:'info',t:'کادر مثال',f:()=>callout('EXAMPLE')},{i:'info',t:'کادر خلاصه',f:()=>callout('SUMMARY')},'-',
  {i:'sigma',t:'فرمول (بلوکی)',f:()=>blk('$$\n','\n$$','E = mc^2')},{i:'sigma',t:'فرمول درون‌خطی',f:()=>wrap('$','$','x^2')},{i:'diagram',t:'نمودار (Mermaid)',f:()=>blk('```mermaid\n','\n```','graph TD\n  A[شروع] --> B[پایان]')},{i:'plus',t:'پاورقی',f:foot},{i:'hr',t:'خط جداکننده',f:()=>ins('\n---\n')}])}
 function prev(){if(mode!=='edit'){pv.innerHTML=md(ta.value);enhance(pv)}}
 function stat(){const v=ta.value,wc=(v.match(/\S+/g)||[]).length,pos=ta.selectionStart,bf=v.slice(0,pos);$('.ws',w.el).textContent=`${fa(wc)} کلمه · ${fa(v.length)} نویسه · ${fa(Math.max(1,Math.ceil(wc/200)))} دقیقه مطالعه`;$('.ps',w.el).textContent=`خط ${fa(bf.split('\n').length)}، ستون ${fa(pos-bf.lastIndexOf('\n'))}`;$('.sv',w.el).textContent=st}
 function setMode(m){if(innerWidth<=760&&m==='split')m='edit';mode=m;ls('dw_mode',m);w.el.classList.remove('m-edit','m-split','m-view');w.el.classList.add('m-'+m);w.el.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m));prev()}
 function put(){clearTimeout(tm);tm=0;if(S.files[w.path]&&S.files[w.path].c!==ta.value)saveFile(w.path,ta.value);st='ذخیره شد';stat()}
 w.render=()=>{w.title=nice(w.path);if(!S.files[w.path]&&!tm)return closeWin(w);if(ta.dir!==MDIR){ta.dir=pv.dir=MDIR;prev()}const f=S.files[w.path];if(f&&!tm&&Date.now()-S.typing>2500&&ta.value!==f.c){ta.value=f.c;prev()}ttl.textContent=w.title;stat();titleBar()};
 ta.oninput=()=>{S.typing=Date.now();st='در حال ذخیره…';stat();clearTimeout(tm);tm=setTimeout(put,500);clearTimeout(pt);pt=setTimeout(prev,150)};
 ['keyup','click','focus','select'].forEach(ev=>ta.addEventListener(ev,stat));
 ta.addEventListener('scroll',()=>{if(mode==='split'){const r=ta.scrollTop/((ta.scrollHeight-ta.clientHeight)||1);pv.scrollTop=r*(pv.scrollHeight-pv.clientHeight)}});
 pv.addEventListener('change',e=>{const c=e.target.closest('input[data-ln]');if(c){ta.value=toggleTask(ta.value,+c.dataset.ln,c.checked);ta.dispatchEvent(new Event('input'))}});
 ta.addEventListener('keydown',e=>{const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='b'){e.preventDefault();wrap('**','**','متن')}else if(mod&&k==='i'){e.preventDefault();wrap('*','*','متن')}else if(mod&&k==='k'){e.preventDefault();link()}else if(mod&&k==='s'){e.preventDefault();put();sync(1)}
  else if(e.key==='Tab'){e.preventDefault();const[s,e2]=sel();if(s===e2&&!e.shiftKey)rep(s,s,'  ');else lines(L=>L.map(x=>e.shiftKey?x.replace(/^ {1,2}/,''):'  '+x))}
  else if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&ta.selectionStart===ta.selectionEnd){const v=ta.value,s=ta.selectionStart,ls0=s?v.lastIndexOf('\n',s-1)+1:0,line=v.slice(ls0,s),m=line.match(/^(\s*)([-*]|(\d+)\.)\s+(\[[ xX]\]\s+)?/);
   if(m){e.preventDefault();if(!line.slice(m[0].length).trim())rep(ls0,s,'');else rep(s,s,'\n'+m[1]+(m[3]?(+m[3]+1)+'.':m[2])+' '+(m[4]?'[ ] ':''))}}});
 $('.tb',w.el).addEventListener('pointerdown',e=>e.preventDefault());
 w.el.addEventListener('click',e=>{const t=e.target.closest('[data-t]');if(t){TB[t.dataset.t][2](t);return}const m=e.target.closest('[data-m]');if(m){setMode(m.dataset.m);if(m.dataset.m!=='view'&&!isTouch())ta.focus();return}if(e.target.closest('[data-a=pdf]'))exportPDF(w.title,ta.value,w.path);else if(e.target.closest('[data-a=dl]'))downloadTextFile(w.path)});
 w.beforeClose=()=>{if(tm)put()};installScrollNav(w,'.ed,.pv');
 setMode(mode);w.render();setTimeout(()=>{if(!isTouch()&&mode!=='view')ta.focus()},60);return w}

// ===== یادداشت سریع: تب‌های نامحدود + کارت ۵۰ کلمه‌ای + Markdown =====
const QN_LEGACY='.sys/quick-notes.json',QN_INDEX='.sys/quick-notes/index.json',QN_NOTE_PREFIX='.sys/quick-notes/notes/';
function qnId(){return 'q'+Math.random().toString(36).slice(2,9)+Date.now().toString(36)}
function qnNotePath(id){return QN_NOTE_PREFIX+String(id).replace(/[^a-zA-Z0-9_-]/g,'')+'.json'}
function setSysJson(path,obj){const c=JSON.stringify(obj),old=S.files[path];if(old&&old.c===c)return false;let sha=old?.sha||'';if(S.tomb[path]){sha=S.tomb[path];delete S.tomb[path]}S.files[path]={c,sha,d:true};return true}
function removeSysFile(path){const f=S.files[path];if(!f)return false;if(f.sha)S.tomb[path]=f.sha;delete S.files[path];return true}
function qnLoad(){
 let idx=null;try{idx=JSON.parse(S.files[QN_INDEX]?.c||'null')}catch(e){}
 if(idx&&idx.schema==='desk.quick-notes'&&idx.version===2&&Array.isArray(idx.tabs)){
  const tabs=idx.tabs.filter(t=>t&&typeof t.id==='string').map(t=>{const notes=(Array.isArray(t.noteIds)?t.noteIds:[]).map(id=>{try{const o=JSON.parse(S.files[qnNotePath(id)]?.c||'null');if(!o||o.schema!=='desk.quick-note'||o.version!==2||o.id!==id)return null;return{id:o.id,title:String(o.title||'بدون عنوان'),content:String(o.content||''),created:Number(o.createdAt)||Date.now(),updated:Number(o.updatedAt)||Date.now(),createdAt:Number(o.createdAt)||Date.now(),updatedAt:Number(o.updatedAt)||Date.now()}}catch(e){return null}}).filter(Boolean);return{id:t.id,name:String(t.name||'عمومی'),createdAt:Number(t.createdAt)||Date.now(),updatedAt:Number(t.updatedAt)||Date.now(),notes}});
  if(!tabs.length)tabs.push({id:qnId(),name:'عمومی',createdAt:Date.now(),updatedAt:Date.now(),notes:[]});const active=idx.activeTabId||idx.active||tabs[0].id;const deletedTabs=Array.isArray(idx.deletedTabs)?idx.deletedTabs.filter(x=>x&&typeof x.id==='string'&&Number(x.deletedAt)>0):[];return{active:tabs.some(t=>t.id===active)?active:tabs[0].id,tabs,deletedTabs};
 }
 let legacy;try{legacy=JSON.parse(S.files[QN_LEGACY]?.c||'null')}catch(e){}
 if(!legacy||!Array.isArray(legacy.tabs))legacy={active:'',tabs:[{id:qnId(),name:'عمومی',notes:[]}]};
 const tabs=legacy.tabs.filter(t=>t&&typeof t.id==='string'&&Array.isArray(t.notes)).map(t=>({id:t.id,name:String(t.name||'عمومی'),createdAt:Number(t.createdAt)||Date.now(),updatedAt:Number(t.updatedAt)||Date.now(),notes:t.notes.filter(n=>n&&typeof n.id==='string'&&typeof n.content==='string').map(n=>({id:n.id,title:String(n.title||'بدون عنوان'),content:n.content,created:Number(n.createdAt||n.created)||Date.now(),updated:Number(n.updatedAt||n.updated)||Date.now(),createdAt:Number(n.createdAt||n.created)||Date.now(),updatedAt:Number(n.updatedAt||n.updated)||Date.now()}))}));
 if(!tabs.length)tabs.push({id:qnId(),name:'عمومی',createdAt:Date.now(),updatedAt:Date.now(),notes:[]});const active=legacy.active||legacy.activeTabId||tabs[0].id;return{active:tabs.some(t=>t.id===active)?active:tabs[0].id,tabs,deletedTabs:[]};
}
function qnSave(d){
 const now=Date.now(),active=d.active||d.tabs[0]?.id||'';let changed=false;const keep=new Set();
 const tabs=d.tabs.map((t,i)=>{const noteIds=[];t.createdAt=Number(t.createdAt)||now;t.updatedAt=now;for(const n of t.notes){if(!n.id)n.id=qnId();const path=qnNotePath(n.id);keep.add(path);const createdAt=Number(n.createdAt||n.created)||now,updatedAt=Number(n.updatedAt||n.updated)||now;changed=setSysJson(path,{schema:'desk.quick-note',version:2,id:n.id,title:String(n.title||'بدون عنوان'),content:String(n.content||''),format:'markdown',createdAt,updatedAt})||changed;n.createdAt=createdAt;n.updatedAt=updatedAt;n.created=createdAt;n.updated=updatedAt;noteIds.push(n.id)}return{id:t.id,name:String(t.name||'عمومی'),createdAt:t.createdAt,updatedAt:t.updatedAt,order:i,noteIds}});
 for(const path of Object.keys(S.files))if(path.startsWith(QN_NOTE_PREFIX)&&path.endsWith('.json')&&!keep.has(path))changed=removeSysFile(path)||changed;
 const deletedTabs=(Array.isArray(d.deletedTabs)?d.deletedTabs:[]).filter(x=>x&&typeof x.id==='string'&&Number(x.deletedAt)>0);changed=setSysJson(QN_INDEX,{schema:'desk.quick-notes',version:2,updatedAt:now,activeTabId:active,deletedTabs,tabs})||changed;
 if(S.files[QN_LEGACY])changed=removeSysFile(QN_LEGACY)||changed;
 d.active=active;if(changed){persist();sched()}
}
function qnExcerpt(s,max=50){const plain=String(s||'').replace(/```[\s\S]*?```/g,' کد ').replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^\s{0,3}#{1,6}\s/gm,'').replace(/^\s*>\s?/gm,'').replace(/^\s*[-*+]\s+/gm,'').replace(/^\s*\d+\.\s+/gm,'').replace(/[*_~`=]/g,'').replace(/\s+/g,' ').trim(),a=plain.split(' ').filter(Boolean);return a.slice(0,max).join(' ')+(a.length>max?' …':'')}
function openQuickNotes(){const d=qnLoad();if(!S.files[QN_INDEX])qnSave(d);const w=makeWin('qn',`<div class="hb"><div class="ttl">یادداشت سریع<small>یادداشت‌های کوتاه با پیش‌نمایش Markdown</small></div><button class="b" data-qadd title="یادداشت جدید">${ico('plus')}<span>یادداشت جدید</span></button></div><div class="qn-tabs"></div><div class="qn-main"></div>`,'qn');const tabsEl=$('.qn-tabs',w.el),main=$('.qn-main',w.el);let editTimer=0,editing=null;w.data=d;w.active=d.active;w.view=null;w.mode='cards';
 const tab=()=>w.data.tabs.find(t=>t.id===w.active)||w.data.tabs[0];
 const persist=()=>{w.data.active=w.active;qnSave(w.data)};
 const note=()=>tab()?.notes.find(n=>n.id===w.view);
 const drawTabs=()=>{tabsEl.innerHTML=w.data.tabs.map(t=>`<div class="qn-tab-wrap ${t.id===w.active?'on':''}"><button class="qn-tab" data-qtab="${esc(t.id)}" title="${esc(t.name)}">${esc(t.name)}</button><button class="qn-tab-more" data-qtab-more="${esc(t.id)}" aria-label="گزینه‌های تب ${esc(t.name)}" title="تنظیمات تب">⋯</button></div>`).join('')+`<button class="qn-add-tab" data-qnewtab>${ico('plus')} تب جدید</button>`};
 const cards=()=>{const t=tab();if(!t)return;const q=($('.qn-search',main)?.value||'').trim().toLowerCase(),arr=t.notes.filter(n=>!q||(n.title+' '+n.content).toLowerCase().includes(q));main.innerHTML=`<div class="qn-tools"><input class="qn-search" placeholder="جستجو در این تب…" value="${esc(q)}"><button class="btn" data-qadd>${ico('plus')} یادداشت جدید</button></div>${arr.length?`<div class="qn-cards">${arr.map(n=>`<article class="qn-card" data-qnote="${esc(n.id)}"><h3>${esc(n.title||'بدون عنوان')}</h3><div class="qn-excerpt" dir="auto">${esc(qnExcerpt(n.content,50)||'برای نوشتن یادداشت کلیک کنید…')}</div><div class="qn-meta"><span>${n.updated?'آخرین تغییر: '+new Date(n.updated).toLocaleDateString('fa-IR'):'یادداشت تازه'}</span><span>${fa((n.content.match(/\S+/g)||[]).length)} کلمه</span></div></article>`).join('')}</div>`:`<div class="qn-empty">${ico('quick')}<b>${q?'نتیجه‌ای پیدا نشد':'این تب هنوز یادداشتی ندارد'}</b><span>با «یادداشت جدید» اولین یادداشت را بسازید.</span><button class="btn" data-qadd>${ico('plus')} ساخت یادداشت</button></div>`}`;};
 const detail=()=>{const n=note();if(!n){w.view=null;cards();return}main.innerHTML=`<div class="qn-detail"><div class="qn-detail-head"><button class="b" data-qback>${ico('open')} بازگشت</button><h1 dir="auto">${esc(n.title||'بدون عنوان')}</h1><div class="qn-detail-actions"><button class="b" data-qtotask title="تبدیل به تسک">${ico('task')} تسک</button><button class="b" data-qdownload title="دانلود Markdown">${ico('dl')}</button><button class="b" data-qedit title="ویرایش">${ico('edit')}</button><button class="b r" data-qdelete title="حذف">${ico('trash')}</button></div></div><article class="md qn-content" dir="${MDIR}">${md(n.content||'')}</article></div>`;enhance($('.qn-content',main));};
 const render=()=>{drawTabs();if(w.mode==='edit')return;w.mode=w.view?'detail':'cards';w.view?detail():cards()};
 const flushEdit=()=>{clearTimeout(editTimer);editTimer=0;if(!editing)return;const n=tab()?.notes.find(x=>x.id===editing.id);if(!n)return;n.title=editing.title.value.trim()||'بدون عنوان';n.content=editing.body.value;n.updated=n.updatedAt=Date.now();persist();};
 const previewEdit=()=>{if(!editing)return;const n=tab()?.notes.find(x=>x.id===editing.id);if(!n)return;const h=$('.qn-preview',main);if(h){h.innerHTML=md(editing.body.value);enhance(h)}};
 const edit=(n)=>{flushEdit();w.view=n.id;w.mode='edit';const fresh=tab().notes.find(x=>x.id===n.id);main.innerHTML=`<div class="qn-editor"><div class="qn-editor-top"><button class="b" data-qback>${ico('open')} بازگشت</button><input class="qn-title-input" placeholder="عنوان یادداشت" value="${esc(fresh.title||'')}"><button class="btn g" data-qtotask>${ico('task')} تبدیل به تسک</button><button class="btn" data-qsave>ذخیره</button></div><div class="qn-format"><button data-qfmt="bold" title="پررنگ">B</button><button data-qfmt="italic" title="کج"><i>I</i></button><button data-qfmt="heading">عنوان</button><button data-qfmt="ul">فهرست</button><button data-qfmt="quote">نقل‌قول</button><button data-qfmt="code">کد</button><span class="qn-format-sp"></span><button data-qpreview>پیش‌نمایش</button></div><div class="qn-edit-grid"><textarea class="qn-ed" dir="${MDIR}" spellcheck="false" placeholder="یادداشت خود را با Markdown بنویسید…">${esc(fresh.content||'')}</textarea><div class="qn-preview md" dir="${MDIR}"></div></div><div class="qn-editor-foot"><span class="qn-save-status">ذخیرهٔ خودکار فعال است</span><span class="qn-word-count"></span></div></div>`;editing={id:n.id,title:$('.qn-title-input',main),body:$('.qn-ed',main)};const body=editing.body,title=editing.title;const update=()=>{const z=tab().notes.find(x=>x.id===editing.id);z.title=title.value.trim()||'بدون عنوان';z.content=body.value;$('.qn-word-count',main).textContent=fa((body.value.match(/\S+/g)||[]).length)+' کلمه';$('.qn-save-status',main).textContent='در حال ذخیره…';previewEdit();clearTimeout(editTimer);editTimer=setTimeout(()=>{flushEdit();$('.qn-save-status',main).textContent='ذخیره شد'},650)};body.addEventListener('input',update);title.addEventListener('input',update);$('.qn-word-count',main).textContent=fa((body.value.match(/\S+/g)||[]).length)+' کلمه';previewEdit();installScrollNav(w,'.qn-main,.qn-ed,.qn-preview');};
 const addNote=()=>{const t=tab(),now=Date.now(),n={id:qnId(),title:'یادداشت جدید',content:'',created:now,updated:now,createdAt:now,updatedAt:now};t.notes.unshift(n);persist();w.view=n.id;edit(n)};
 w.render=render;
 w.el.addEventListener('click',async e=>{const b=e.target.closest('button');if(b){if(b.matches('[data-qadd]'))return addNote();if(b.matches('[data-qtotask]')){flushEdit();const n=note();if(n)createTaskFromQuickNote(n);return}if(b.matches('[data-qnewtab]')){const name=await dlg('تب جدید',{value:'تب جدید',ok:'ساخت'});if(!name)return;const t={id:qnId(),name,notes:[]};w.data.tabs.push(t);w.active=t.id;w.view=null;persist();return render()}if(b.dataset.qtab){flushEdit();w.active=b.dataset.qtab;w.view=null;editing=null;w.mode='cards';persist();return render()}if(b.dataset.qtabMore){const t=w.data.tabs.find(x=>x.id===b.dataset.qtabMore);if(!t)return;const r=b.getBoundingClientRect();return menu(r.left,r.bottom+4,[{i:'edit',t:'تغییر نام تب',f:async()=>{const n=await dlg('تغییر نام تب',{value:t.name,ok:'ذخیره'});if(n){t.name=n;persist();render()}}},{i:'trash',t:'حذف تب و یادداشت‌های آن',r:1,f:async()=>{if(!(await dlg('حذف تب',{msg:`تب «${t.name}» و همهٔ یادداشت‌های داخل آن حذف شوند؟`,ok:'حذف',danger:1})))return;w.data.deletedTabs=[...(w.data.deletedTabs||[]),{id:t.id,deletedAt:Date.now()}];w.data.tabs=w.data.tabs.filter(x=>x.id!==t.id);if(!w.data.tabs.length)w.data.tabs=[{id:qnId(),name:'عمومی',notes:[]}];if(w.active===t.id)w.active=w.data.tabs[0].id;w.view=null;editing=null;persist();render()}}])}if(b.matches('[data-qback]')){flushEdit();editing=null;w.view=null;w.mode='cards';return render()}if(b.matches('[data-qedit]')){const n=note();if(n)return edit(n)}if(b.matches('[data-qsave]')){flushEdit();$('.qn-save-status',main).textContent='ذخیره شد';toast('یادداشت ذخیره شد');return}if(b.matches('[data-qdelete]')){const n=note();if(n&&await dlg('حذف یادداشت',{msg:'این یادداشت حذف شود؟',ok:'حذف',danger:1})){tab().notes=tab().notes.filter(x=>x.id!==n.id);persist();w.view=null;editing=null;render()}return}if(b.matches('[data-qdownload]')){const n=note();if(n)dlBlob(new Blob([n.content||''],{type:'text/markdown;charset=utf-8'}),(n.title||'note').replace(/[\\/:*?"<>|]/g,'_')+'.md');return}if(b.matches('[data-qpreview]')){const g=$('.qn-edit-grid',main);g.classList.toggle('preview-mode');b.textContent=g.classList.contains('preview-mode')?'بازگشت به نوشتن':'پیش‌نمایش';return}if(b.dataset.qfmt){const ta=$('.qn-ed',main),s=ta.selectionStart,en=ta.selectionEnd,txt=ta.value.slice(s,en)||'متن',map={bold:['**','**'],italic:['*','*'],heading:['## ',''],ul:['- ',''],quote:['> ',''],code:['`','`']},pair=map[b.dataset.qfmt];if(pair){const out=pair[0]+txt+pair[1];ta.setRangeText(out,s,en,'end');ta.dispatchEvent(new Event('input'));ta.focus()}return}}
  const card=e.target.closest('[data-qnote]');if(card){flushEdit();w.view=card.dataset.qnote;editing=null;w.mode='detail';return render()}});
 main.addEventListener('input',e=>{if(e.target.matches('.qn-search')){const q=e.target.value;cards();const n=$('.qn-search',main);if(n){n.focus();n.setSelectionRange(q.length,q.length)}}});
 ctxBind(tabsEl,(e,x,y)=>{const b=e.target.closest('[data-qtab]'),t=b&&w.data.tabs.find(x=>x.id===b.dataset.qtab);if(t)menu(x,y,[{i:'edit',t:'تغییر نام تب',f:async()=>{const n=await dlg('تغییر نام تب',{value:t.name,ok:'ذخیره'});if(n){t.name=n;persist();render()}}},{i:'trash',t:'حذف تب',r:1,f:async()=>{if(await dlg('حذف تب',{msg:'همه یادداشت‌های این تب حذف شوند؟',ok:'حذف',danger:1})){w.data.deletedTabs=[...(w.data.deletedTabs||[]),{id:t.id,deletedAt:Date.now()}];w.data.tabs=w.data.tabs.filter(x=>x.id!==t.id);if(!w.data.tabs.length)w.data.tabs=[{id:qnId(),name:'عمومی',notes:[]}];w.active=w.data.tabs[0].id;w.view=null;persist();render()}}}])});
 installScrollNav(w,'.qn-main,.qn-ed,.qn-preview');
 const prior=w.beforeClose;w.beforeClose=()=>{flushEdit();clearTimeout(editTimer);prior&&prior()};render();return w}


// ===== PairDesk: تسک‌منیجر مشترک + تقویم شمسی =====
const PD_JALALI = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const PD_MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const PD_WEEKDAYS=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const pdDigits=s=>String(s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const pdFa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const pdIso=d=>`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
function pdDateFromIso(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):new Date()}
function pdJParts(date){const d=date instanceof Date?date:pdDateFromIso(date);const parts=PD_JALALI.formatToParts(d),v={};for(const p of parts)if(p.type==='year'||p.type==='month'||p.type==='day')v[p.type]=Number(p.value);return{year:v.year,month:v.month,day:v.day}}
function pdJalaliLabel(iso){if(!iso)return'بدون موعد';const p=pdJParts(iso);return`${pdFa(p.year)}/${pdFa(String(p.month).padStart(2,'0'))}/${pdFa(String(p.day).padStart(2,'0'))}`}
function pdJalaliToIso(raw){
 const clean=pdDigits(String(raw||'').trim()).replace(/[.\-]/g,'/');const m=/^(\d{4})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})$/.exec(clean);if(!m)return null;
 const jy=+m[1],jm=+m[2],jd=+m[3];if(jm<1||jm>12||jd<1||jd>31)return null;
 const start=new Date(Date.UTC(jy+621,0,1));
 for(let i=0;i<380;i++){const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);const p=pdJParts(d);if(p.year===jy&&p.month===jm&&p.day===jd)return pdIso(d)}return null;
}
function pdMonthFirst(date){const d=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));for(let i=0;i<33;i++){if(pdJParts(d).day===1)return d;d.setUTCDate(d.getUTCDate()-1)}return d}
function pdShiftMonth(first,delta){const d=new Date(first);d.setUTCDate(d.getUTCDate()+delta*32);return pdMonthFirst(d)}
function pdTodayIso(){return pdIso(new Date(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())))}
const pdUser=()=>String(ls('pd_identity')||'همکار').trim()||'همکار';
const pdTaskId=()=>'task-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
function pdTaskData(){
 let d;try{d=JSON.parse(S.files[WORKSPACE_TASKS_PATH]?.c||'null')}catch(e){}
 if(!d||d.schema!=='pairdesk.tasks'||d.version!==1||!Array.isArray(d.tasks))d={schema:'pairdesk.tasks',version:1,updatedAt:Date.now(),tasks:[],deleted:[]};
 d.tasks=d.tasks.filter(t=>t&&typeof t.id==='string'&&typeof t.title==='string');d.deleted=Array.isArray(d.deleted)?d.deleted:[];return d;
}
function pdSaveTasks(d){d.schema='pairdesk.tasks';d.version=1;d.updatedAt=Date.now();setSysJson(WORKSPACE_TASKS_PATH,d);persist();sched()}
const pdStatusLabel=s=>s==='done'?'انجام‌شده':s==='doing'?'در حال انجام':'برای انجام';
const pdPriorityLabel=p=>p==='high'?'زیاد':p==='low'?'کم':'معمولی';
function pdTaskDueText(t){if(!t.dueDate)return'بدون موعد';const today=pdTodayIso();if(t.dueDate===today)return'امروز';if(t.dueDate<today)return'گذشته · '+pdJalaliLabel(t.dueDate);return pdJalaliLabel(t.dueDate)}
function pdTaskSort(a,b){if(a.status==='done'&&b.status!=='done')return 1;if(b.status==='done'&&a.status!=='done')return-1;const ad=a.dueDate||'9999-99-99',bd=b.dueDate||'9999-99-99';if(ad!==bd)return ad.localeCompare(bd);return Number(b.updatedAt||0)-Number(a.updatedAt||0)}
function openTaskManager(){
 const w=makeWin('tm',`<div class="hb"><div class="ttl">تسک‌منیجر مشترک<small>برنامه‌ریزی مشترک دو همکار</small></div><div class="tm-head-actions"><div class="tm-switch"><button data-tm-view="list" class="on">فهرست تسک‌ها</button><button data-tm-view="calendar">تقویم شمسی</button></div><button class="btn" data-tm-add>${ico('plus')} تسک جدید</button></div></div><div class="tm-main"></div>`,'tm');
 const main=$('.tm-main',w.el);const state={view:'list',filter:'open',query:'',month:pdMonthFirst(pdDateFromIso(pdTodayIso())),selected:pdTodayIso()};
 const all=()=>pdTaskData().tasks;
 const openForm=(seed={},editId=null)=>{
  $('.tm-form-backdrop',main)?.remove();const d=all().find(t=>t.id===editId)||null;const v=d||seed||{};
  const box=document.createElement('div');box.className='tm-form-backdrop';
  box.innerHTML=`<form class="tm-form" dir="rtl"><div class="tm-form-head"><b>${d?'ویرایش تسک':'تسک جدید'}</b><button type="button" class="tm-form-close" data-tm-cancel aria-label="بستن">×</button></div>
   <label>عنوان تسک<input name="title" maxlength="180" required autofocus value="${esc(v.title||'') }" placeholder="مثلاً پیاده‌سازی صفحه ورود"></label>
   <label>توضیحات<textarea name="description" rows="4" placeholder="جزئیات، لینک‌ها یا نکات لازم…">${esc(v.description||'')}</textarea></label>
   <div class="tm-form-grid"><div class="tm-date-field"><label for="tm-due">موعد (شمسی)</label><span class="tm-date-control"><input id="tm-due" name="due" value="${esc(v.dueDate?pdJalaliLabel(v.dueDate):'')}" placeholder="انتخاب تاریخ" inputmode="none" readonly aria-haspopup="dialog" aria-expanded="false">${ico('calendar')}</span><div class="tm-date-popover" role="dialog" aria-label="انتخاب تاریخ شمسی" hidden></div></div>
   <label>وضعیت<select name="status"><option value="todo"${(v.status||'todo')==='todo'?' selected':''}>برای انجام</option><option value="doing"${v.status==='doing'?' selected':''}>در حال انجام</option><option value="done"${v.status==='done'?' selected':''}>انجام‌شده</option></select></label>
   <label>اولویت<select name="priority"><option value="normal"${(v.priority||'normal')==='normal'?' selected':''}>معمولی</option><option value="high"${v.priority==='high'?' selected':''}>زیاد</option><option value="low"${v.priority==='low'?' selected':''}>کم</option></select></label>
   <label>مسئول<input name="assignee" maxlength="80" value="${esc(v.assignee||pdUser())}" placeholder="نام همکار یا هر دو"></label></div>
   <div class="tm-form-foot"><small>ثبت‌کننده: ${esc(d?.createdBy||pdUser())}</small><span><button type="button" class="btn g" data-tm-cancel>انصراف</button><button type="submit" class="btn">${d?'ذخیره تغییرات':'ایجاد تسک'}</button></span></div></form>`;
  main.appendChild(box);const form=$('.tm-form',box);const dateInput=$('input[name=due]',form),datePicker=$('.tm-date-popover',form);let pickerMonth=pdMonthFirst(pdDateFromIso(v.dueDate||pdTodayIso()));
  const closeDatePicker=()=>{datePicker.hidden=true;dateInput.setAttribute('aria-expanded','false')};
  const renderDatePicker=()=>{
   const first=pdMonthFirst(pickerMonth),parts=pdJParts(first),next=pdShiftMonth(first,1),count=Math.round((next-first)/86400000),offset=(first.getUTCDay()+1)%7,selected=pdJalaliToIso(dateInput.value)||'';
   const cells=[];for(let i=0;i<42;i++){const day=i-offset+1;if(day<1||day>count){cells.push('<span class="tm-date-day empty" aria-hidden="true"></span>');continue}const date=new Date(first);date.setUTCDate(day);const iso=pdIso(date),cls=['tm-date-day',iso===selected?'selected':'',iso===pdTodayIso()?'today':''].filter(Boolean).join(' ');cells.push(`<button type="button" class="${cls}" data-pd-date="${iso}" aria-pressed="${iso===selected?'true':'false'}">${pdFa(day)}</button>`)}
   datePicker.innerHTML=`<div class="tm-date-head"><button type="button" data-date-prev aria-label="ماه قبل">‹</button><b>${PD_MONTHS[parts.month-1]} ${pdFa(parts.year)}</b><button type="button" data-date-next aria-label="ماه بعد">›</button></div><div class="tm-date-weekdays">${PD_WEEKDAYS.map(x=>`<span>${x}</span>`).join('')}</div><div class="tm-date-days">${cells.join('')}</div><div class="tm-date-foot"><button type="button" data-date-clear>پاک کردن تاریخ</button><button type="button" class="today" data-date-today>امروز</button></div>`;
   datePicker.hidden=false;dateInput.setAttribute('aria-expanded','true');
  };
  form.addEventListener('click',e=>{
   if(e.target.closest('.tm-date-control')){e.preventDefault();if(datePicker.hidden){const current=pdJalaliToIso(dateInput.value);if(current)pickerMonth=pdMonthFirst(pdDateFromIso(current));renderDatePicker()}else closeDatePicker();return}
   if(e.target.closest('[data-date-prev]')){pickerMonth=pdShiftMonth(pickerMonth,-1);renderDatePicker();return}
   if(e.target.closest('[data-date-next]')){pickerMonth=pdShiftMonth(pickerMonth,1);renderDatePicker();return}
   const day=e.target.closest('[data-pd-date]');if(day){dateInput.value=pdJalaliLabel(day.dataset.pdDate);closeDatePicker();return}
   if(e.target.closest('[data-date-today]')){const today=pdTodayIso();dateInput.value=pdJalaliLabel(today);pickerMonth=pdMonthFirst(pdDateFromIso(today));closeDatePicker();return}
   if(e.target.closest('[data-date-clear]')){dateInput.value='';closeDatePicker();return}
   if(!e.target.closest('.tm-date-field'))closeDatePicker();
  });
  form.addEventListener('keydown',e=>{if(e.key==='Escape'&&!datePicker.hidden){closeDatePicker();e.stopPropagation()}});
  $('input[name=title]',form).focus();
  box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-tm-cancel]'))box.remove()});
  form.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(form),title=String(fd.get('title')||'').trim();if(!title){toast('عنوان تسک را وارد کنید');return}
   const dateRaw=String(fd.get('due')||'').trim();const dueDate=dateRaw?pdJalaliToIso(dateRaw):null;if(dateRaw&&!dueDate){toast('تاریخ شمسی معتبر نیست؛ نمونه: ۱۴۰۵/۰۹/۲۲');return}
   const now=Date.now(),doc=pdTaskData(),old=doc.tasks.find(t=>t.id===editId);const task={...(old||{}),id:old?.id||pdTaskId(),title,description:String(fd.get('description')||'').trim(),dueDate,status:String(fd.get('status')||'todo'),priority:String(fd.get('priority')||'normal'),assignee:String(fd.get('assignee')||pdUser()).trim()||pdUser(),createdAt:old?.createdAt||now,createdBy:old?.createdBy||pdUser(),updatedAt:now,updatedBy:pdUser()};
   doc.tasks=doc.tasks.filter(t=>t.id!==task.id);doc.tasks.push(task);doc.deleted=doc.deleted.filter(x=>x.id!==task.id);pdSaveTasks(doc);box.remove();state.filter='all';render();toast(old?'تسک به‌روزرسانی شد':'تسک ایجاد شد');
  });
 };
 const taskCard=t=>`<article class="tm-task ${t.status==='done'?'is-done':''}" data-task="${esc(t.id)}"><button class="tm-check ${t.status==='done'?'on':''}" data-task-toggle="${esc(t.id)}" title="تغییر وضعیت">${t.status==='done'?ico('check'):''}</button><div class="tm-task-body"><div class="tm-task-title">${esc(t.title)}</div>${t.description?`<p>${esc(qnExcerpt(t.description,26))}</p>`:''}<div class="tm-task-meta"><span>${ico('calendar')} ${pdTaskDueText(t)}</span><span>${ico('users')} ${esc(t.assignee||'بدون مسئول')}</span><span>${pdStatusLabel(t.status)}</span></div></div><span class="tm-priority ${esc(t.priority||'normal')}">${pdPriorityLabel(t.priority)}</span><button class="tm-icon-btn" data-task-edit="${esc(t.id)}" title="ویرایش">${ico('edit')}</button><button class="tm-icon-btn danger" data-task-delete="${esc(t.id)}" title="حذف">${ico('trash')}</button></article>`;
 const renderList=()=>{
  const doc=pdTaskData(),counts={all:doc.tasks.length,open:doc.tasks.filter(t=>t.status==='todo').length,doing:doc.tasks.filter(t=>t.status==='doing').length,done:doc.tasks.filter(t=>t.status==='done').length};
  let arr=[...doc.tasks].sort(pdTaskSort);if(state.filter==='open')arr=arr.filter(t=>t.status==='todo');else if(state.filter==='doing')arr=arr.filter(t=>t.status==='doing');else if(state.filter==='done')arr=arr.filter(t=>t.status==='done');
  if(state.query)arr=arr.filter(t=>(t.title+' '+(t.description||'')+' '+(t.assignee||'')).toLowerCase().includes(state.query.toLowerCase()));
  main.innerHTML=`<div class="tm-overview"><div><small>کل تسک‌ها</small><b>${pdFa(counts.all)}</b></div><div><small>برای انجام</small><b>${pdFa(counts.open)}</b></div><div><small>در حال انجام</small><b>${pdFa(counts.doing)}</b></div><div><small>تمام‌شده</small><b>${pdFa(counts.done)}</b></div></div><div class="tm-toolbar"><input class="tm-search" placeholder="جستجو در عنوان، توضیحات یا مسئول…" value="${esc(state.query)}"><div class="tm-filters">${[['all','همه'],['open','برای انجام'],['doing','در حال انجام'],['done','انجام‌شده']].map(([k,l])=>`<button data-tm-filter="${k}" class="${state.filter===k?'on':''}">${l}</button>`).join('')}</div></div><div class="tm-task-list">${arr.length?arr.map(taskCard).join(''):`<div class="tm-empty">${ico('task')}<b>${state.query?'تسکی مطابق جستجو پیدا نشد':'فعلاً تسکی در این فیلتر نیست'}</b><span>کارهای پروژه را اینجا ثبت کنید یا یک یادداشت سریع را به تسک تبدیل کنید.</span><button class="btn" data-tm-add>${ico('plus')} ایجاد اولین تسک</button></div>`}</div>`;
 };
 const renderCalendar=()=>{
  const start=new Date(state.month),parts=pdJParts(start),firstDow=(start.getUTCDay()+1)%7,days=[];const tasks=all();
  for(let i=0;i<42;i++){const d=new Date(start);d.setUTCDate(d.getUTCDate()+i-firstDow);const iso=pdIso(d),jp=pdJParts(d),same=jp.month===parts.month&&jp.year===parts.year,items=tasks.filter(t=>t.dueDate===iso);days.push(`<button class="tm-day ${same?'':'muted'} ${iso===state.selected?'selected':''} ${iso===pdTodayIso()?'today':''}" data-tm-date="${iso}"><span>${pdFa(jp.day)}</span>${items.length?`<i>${pdFa(items.length)}</i>`:''}</button>`)}
  const dayTasks=tasks.filter(t=>t.dueDate===state.selected).sort(pdTaskSort);
  main.innerHTML=`<div class="tm-calendar-bar"><button data-tm-month="-1" title="ماه قبل">‹</button><b>${PD_MONTHS[parts.month-1]} ${pdFa(parts.year)}</b><button data-tm-month="1" title="ماه بعد">›</button><button class="tm-today" data-tm-today>امروز</button></div><div class="tm-calendar-grid"><div class="tm-weekdays">${PD_WEEKDAYS.map(x=>`<span>${x}</span>`).join('')}</div><div class="tm-days">${days.join('')}</div></div><div class="tm-day-agenda"><div class="tm-agenda-head"><div><small>برنامهٔ روز انتخاب‌شده</small><b>${pdJalaliLabel(state.selected)}</b></div><button class="btn" data-tm-add-due>${ico('plus')} افزودن تسک برای این روز</button></div><div class="tm-task-list">${dayTasks.length?dayTasks.map(taskCard).join(''):`<div class="tm-empty compact">برای این روز تسکی ثبت نشده است.</div>`}</div></div>`;
 };
 const render=()=>{w.el.querySelectorAll('[data-tm-view]').forEach(b=>b.classList.toggle('on',b.dataset.tmView===state.view));if(state.view==='calendar')renderCalendar();else renderList()};
 w.render=render;w.createTask=seed=>{state.view='list';render();openForm(seed||{},null)};
 main.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.matches('[data-tm-add]')){openForm({});return}
  if(b.matches('[data-tm-add-due]')){openForm({dueDate:state.selected});return}
  if(b.dataset.tmFilter){state.filter=b.dataset.tmFilter;render();return}
  if(b.dataset.tmDate){state.selected=b.dataset.tmDate;render();return}
  if(b.dataset.tmMonth){state.month=pdShiftMonth(state.month,Number(b.dataset.tmMonth));render();return}
  if(b.matches('[data-tm-today]')){state.month=pdMonthFirst(pdDateFromIso(pdTodayIso()));state.selected=pdTodayIso();render();return}
  if(b.dataset.taskToggle){const d=pdTaskData(),t=d.tasks.find(x=>x.id===b.dataset.taskToggle);if(t){t.status=t.status==='done'?'todo':'done';t.updatedAt=Date.now();t.updatedBy=pdUser();pdSaveTasks(d);render()}return}
  if(b.dataset.taskEdit){openForm({},b.dataset.taskEdit);return}
  if(b.dataset.taskDelete){const id=b.dataset.taskDelete;if(await dlg('حذف تسک',{msg:'این تسک از فهرست حذف شود؟ حذف در فضای مشترک نیز همگام می‌شود.',ok:'حذف',danger:1})){const d=pdTaskData(),now=Date.now();d.tasks=d.tasks.filter(t=>t.id!==id);d.deleted=[...d.deleted.filter(x=>x.id!==id),{id,deletedAt:now,deletedBy:pdUser()}];pdSaveTasks(d);render();toast('تسک حذف شد')}return}
 });
 main.addEventListener('input',e=>{if(e.target.matches('.tm-search')){state.query=e.target.value;const cursor=e.target.selectionStart;render();const i=$('.tm-search',main);i?.focus();if(i)i.setSelectionRange(cursor,cursor)}});
 w.el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||main.contains(b))return;if(b.matches('[data-tm-add]')){openForm({});return}if(b.matches('[data-tm-view]')){state.view=b.dataset.tmView;render()}});
 render();return w;
}
function createTaskFromQuickNote(n){const w=openApp('tm');if(!w)return;w.createTask({title:n.title||'تسک از یادداشت',description:n.content||'',assignee:pdUser()});}

// ===== سطل زباله =====
function openTR(){const w=makeWin('tr',`<div class="hb"><div class="ttl">سطل زباله<small>فایل‌ها تا وقتی «حذف همیشگی» نزنید امن می‌مانند</small></div><button class="b r" data-a="em">${ico('trash')}<span>خالی کردن</span></button></div><div class="main"></div>`);const main=$('.main',w.el);
 const list=()=>Object.keys(S.files).filter(p=>p.startsWith(TR)).sort();
 w.render=()=>{const l=list();$('[data-a=em]',w.el).disabled=!l.length;main.innerHTML=l.length?l.map(p=>`<div class="row2" data-p="${esc(p)}">${ico('file')}<span class="n" dir="auto">${esc(p.slice(TR.length).replace(/ ~\d+(\.\w+)?$/,'$1'))}</span><button class="b" data-r title="بازگردانی">${ico('undo')}</button><button class="b r" data-k title="حذف همیشگی">${ico('close')}</button></div>`).join(''):`<div class="empty">${ico('trash')}<div>سطل زباله خالی است</div></div>`};
 const rest=p=>{const n=restore(p);renderAll();toast('بازگردانی شد: '+nice(n))},kill=async p=>{if(await dlg('حذف همیشگی',{msg:'این فایل برای همیشه حذف شود؟ (فقط در تاریخچه گیت می‌ماند)',ok:'حذف',danger:1})){purge(p);persist();sched();w.render()}};
 w.el.addEventListener('click',async e=>{const r=e.target.closest('.row2'),a=e.target.closest('[data-a]');if(a){if(await dlg('خالی کردن سطل',{msg:'همه فایل‌های سطل برای همیشه حذف شوند؟',ok:'خالی کردن',danger:1})){list().forEach(purge);persist();sched();w.render()}}else if(r){if(e.target.closest('[data-r]'))rest(r.dataset.p);else if(e.target.closest('[data-k]'))kill(r.dataset.p)}});
 ctxBind(main,(e,x,y)=>{const r=e.target.closest('.row2');if(r)menu(x,y,[{i:'undo',t:'بازگردانی',f:()=>rest(r.dataset.p)},{i:'trash',t:'حذف همیشگی',r:1,f:()=>kill(r.dataset.p)}])});
 w.render();return w}

// ===== ورود/خروج فایل: zip و درگ‌ودراپ =====
const NOTE_RE=/\.(md|markdown|txt)$/i;
const IMPORT_MAX_FILES=250,IMPORT_MAX_CHARS=4*1024*1024;
const safeRelPath=raw=>{
 if(typeof raw!=='string')return null;
 const rel=raw.replace(/\\/g,'/').replace(/^\/+/,'');
 if(!rel||rel.length>512||/[\u0000-\u001f\u007f]/.test(rel))return null;
 const parts=rel.split('/');
 const blocked=new Set(['__proto__','prototype',...Object.getOwnPropertyNames(Object.prototype)]);
 if(parts.some(x=>!x||x==='.'||x==='..'||x.length>128||blocked.has(x)))return null;
 if(/^[a-z]:/i.test(parts[0]))return null;
 return rel
};
const hasFiles=e=>[...((e.dataTransfer&&e.dataTransfer.types)||[])].includes('Files');
const needZip=()=>loadJS(CDN+'jszip/3.10.1/jszip.min.js');
function touchRecent(p){const r=(ls('dw_recent')||[]).filter(x=>x!==p);r.unshift(p);ls('dw_recent',r.slice(0,12))}
async function readDT(dt){const items=[...(dt.items||[])],ents=items.map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),out=[];
 if(!ents.length)return[...dt.files].map(f=>({rel:f.name,file:f}));
 const walk=async(en,pre)=>{if(en.isFile){await new Promise(r=>en.file(f=>{out.push({rel:pre+en.name,file:f});r()},r))}
  else if(en.isDirectory){const rd=en.createReader();let all=[];for(;;){const b=await new Promise((r,j)=>rd.readEntries(r,j));if(!b.length)break;all=all.concat(b)}for(const c of all)await walk(c,pre+en.name+'/')}};
 for(const e of ents)await walk(e,'');return out}
async function expand(items,re){const out=[];let skip=0,total=0,full=false;
 const add=(rel,text)=>{if(out.length>=IMPORT_MAX_FILES||total+text.length>IMPORT_MAX_CHARS){skip++;full=true;return false}total+=text.length;out.push({rel,text});return true};
 for(const it of items){
  if(full){skip++;continue}
  if(/\.zip$/i.test(it.rel)){try{if(it.file.size>20*1024*1024){skip++;continue}await needZip();const z=await JSZip.loadAsync(it.file);let scanned=0;for(const[name,en]of Object.entries(z.files)){if(++scanned>500){skip++;break}if(en.dir||/(^|\/)(__MACOSX\/|\.DS_Store$)/.test(name))continue;if(out.length>=IMPORT_MAX_FILES||!isText(name)||(re&&!re.test(name))){skip++;continue}const txt=await en.async('string');if(txt.length>900000||txt.slice(0,8000).includes('\u0000')){skip++;continue}if(!add(name,txt))break}}catch(e){skip++;toast('خواندن zip ممکن نشد (فایل خراب یا بزرگ‌تر از حد مجاز است)')}continue}
  if(!isText(it.rel)||(re&&!re.test(it.rel))||it.file.size>900000||out.length>=IMPORT_MAX_FILES){skip++;continue}
  const txt=await it.file.text();if(txt.slice(0,8000).includes('\u0000')){skip++;continue}add(it.rel,txt)}
 return{out,skip}}
async function importInto(items,dest,re,raw){const{out,skip}=await expand(items,re);let n=0,same=0,invalid=0;
 const store=(p,c)=>{let f=S.files[p];if(!f){f=S.files[p]={c:'',sha:''};if(S.tomb[p]){f.sha=S.tomb[p];delete S.tomb[p]}}f.c=c;f.d=true};
 for(const o of out){let rel=safeRelPath(o.rel);if(!rel||base(rel)==='.keep'){invalid++;continue}
  if(/^\.trash(\/|$)/.test(rel)){invalid++;continue}
  if(!dest&&!raw&&/^(\.hl|\.sys|\.trash)(\/|$)/.test(rel)){invalid++;continue}
  
  let p=(dest?dest+'/':'')+rel;const ex=S.files[p];
  if(ex){if(ex.c===o.text){same++;continue}const p0=p.replace(/(\.\w+)?$/,m=>' (وارد شده)'+m);p=p0;let k=2;while(S.files[p]){p=p0.replace(/(\.\w+)?$/,m=>' '+k+m);k++}}
  store(p,o.text);n++}
 if(n){persist();sched()}renderAll();toast(`${fa(n)} فایل وارد شد`+(same?` · ${fa(same)} تکراری`:'')+((skip+invalid)?` · ${fa(skip+invalid)} مورد نادیده گرفته شد (مسیر، نوع یا اندازه نامعتبر)`:''),null,null,5500);return n}
function pickImport(dest,win,folder,any,raw){const i=document.createElement('input');i.type='file';i.multiple=true;if(folder)i.webkitdirectory=true;else if(raw)i.accept='.zip';else if(!any)i.accept='.md,.markdown,.txt,.zip';
 i.onchange=async()=>{const items=[...i.files].map(f=>({rel:f.webkitRelativePath||f.name,file:f}));await importInto(items,dest,any?null:NOTE_RE,raw);win&&win.render&&win.render()};i.click()}
async function zipNotes(dir){try{await needZip();const z=new JSZip(),pre=dir?dir+'/':'';let n=0;for(const p in S.files){if(!vis(p)||!p.startsWith(pre))continue;z.file(p.slice(pre.length),S.files[p].c);n++}if(!n)return toast('فایلی برای فشرده‌سازی نیست');dlBlob(await z.generateAsync({type:'blob',compression:'DEFLATE'}),(dir?base(dir):'notes')+'.zip')}catch(e){toast('ساخت zip ممکن نشد؛ اتصال اینترنت را بررسی کنید')}}
async function zipAll(){try{await needZip();const z=new JSZip();let n=0;for(const p in S.files){if(p.startsWith(TR)||base(p)==='.keep')continue;z.file(p,S.files[p].c);n++}if(!n)return toast('فایلی نیست');dlBlob(await z.generateAsync({type:'blob',compression:'DEFLATE'}),'backup-'+new Date().toISOString().slice(0,10)+'.zip')}catch(e){toast('ساخت zip ممکن نشد؛ اتصال اینترنت را بررسی کنید')}}
async function newNote(){const n=await dlg('یادداشت جدید',{value:'یادداشت جدید',ok:'ساخت'});if(!n||n.includes('/'))return;const p=/\.(md|txt)$/i.test(n)?n:n+'.md';if(S.files[p])return toast('این نام قبلاً وجود دارد');saveFile(p,'# '+n.replace(/\.(md|txt)$/i,'')+'\n\n');renderAll();openApp('ed',p)}

// ===== پالت جستجو و پرش سریع (Ctrl+P) =====
const setLook=t=>{ls('dw_theme',t);applyLook();renderAll()};
const CMDS=()=>[['task','باز کردن تسک‌منیجر و تقویم',()=>openApp('tm')],['folder','باز کردن مدیریت فایل',()=>openApp('fm')],['quick','یادداشت سریع',()=>openApp('qn')],['fileplus','یادداشت جدید…',()=>newNote()],['refresh','همگام‌سازی با گیت‌هاب',()=>sync(1)],['trash','سطل زباله',()=>openApp('tr')],['gear','تنظیمات',()=>openApp('st')],
 ['sun','تم روشن',()=>setLook('light')],['moon','تم تیره',()=>setLook('dark')],['book','تم سپیا',()=>setLook('sepia')],['moon','تم آبی شب',()=>setLook('midnight')],['refresh','تم خودکار',()=>setLook('auto')],
 ['zip','پشتیبان zip از همه فایل‌ها',()=>zipAll()],['upload','ورود فایل یا zip…',()=>pickImport('')]];
let qpSel=0,qpItems=[];
const qpAll=()=>Object.keys(S.files).filter(vis).map(p=>({p,k:'n'}));
function fz(q,t){q=q.toLowerCase();t=t.toLowerCase();const i=t.indexOf(q);if(i>=0)return 100-i*.5-(t.length-q.length)*.1;let j=0,g=0,last=-1;for(let k=0;k<t.length&&j<q.length;k++)if(t[k]===q[j]){if(last>=0)g+=k-last-1;last=k;j++}return j===q.length?40-g*.5-t.length*.05:-1}
function qpBuild(q){const items=[];const open=p=>()=>openApp('ed',p);
 const fi=(x,sec,sub)=>({sec,ic:'file',t:nice(x.p),s:sub||dirname(x.p),f:open(x.p),fe:null});
 const cm=c=>({sec:'دستورها',ic:c[0],t:c[1],s:'',f:c[2]});
 if(q.startsWith('>')){const r=q.slice(1).trim();CMDS().forEach(c=>{if(!r||fz(r,c[1])>=0)items.push(cm(c))});return items}
 if(!q.trim()){(ls('dw_recent')||[]).forEach(p=>{if(S.files[p]&&vis(p))items.push(fi({p},'اخیر'))});CMDS().slice(0,7).forEach(c=>items.push(cm(c)));return items}
 const sc=qpAll().map(x=>({x,s:Math.max(fz(q,nice(x.p))*1.4,fz(q,x.p))})).filter(r=>r.s>=0).sort((a,b)=>b.s-a.s).slice(0,30);sc.forEach(r=>items.push(fi(r.x,'فایل‌ها')));
 if(q.trim().length>=2){const ql=q.toLowerCase(),seen=new Set(sc.map(r=>r.x.p));let n=0;for(const x of qpAll()){if(n>=12)break;if(seen.has(x.p))continue;const c=S.files[x.p].c,i=c.toLowerCase().indexOf(ql);if(i>=0){n++;items.push(fi(x,'در متن',c.slice(Math.max(0,i-20),i+50).replace(/\s+/g,' ')))}}}
 CMDS().forEach(c=>{if(fz(q,c[1])>=0)items.push(cm(c))});return items}
function qpRender(){const q=$('#qin').value;qpItems=qpBuild(q).slice(0,60);if(qpSel>=qpItems.length)qpSel=0;let sec='',h='';
 qpItems.forEach((it,i)=>{if(it.sec!==sec){sec=it.sec;h+=`<div class="qs">${sec}</div>`}h+=`<div class="qr ${i===qpSel?'on':''}" data-i="${i}">${ico(it.ic)}<span class="t" dir="auto">${esc(it.t)}</span>${it.s?`<span class="s" dir="auto">${esc(it.s)}</span>`:''}</div>`});
 $('.ql',$('#qp')).innerHTML=h||'<div class="qs" style="padding:18px 12px">نتیجه‌ای پیدا نشد</div>'}
function qpClose(){const o=$('#qp');if(o)o.style.display='none'}
function qpRun(i,ed){const it=qpItems[i];if(!it)return;qpClose();setTimeout(()=>(ed&&it.fe?it.fe:it.f)(),0)}
function qpOpen(init){let o=$('#qp');if(!o){o=document.createElement('div');o.id='qp';o.innerHTML=`<div class="qc"><div class="qi">${ico('search')}<input id="qin" placeholder="جستجوی فایل یا متن…   ( > برای دستورها )" autocomplete="off"></div><div class="ql"></div><div class="qh">↑↓ حرکت · Enter باز کردن · Shift+Enter ویرایش · Esc بستن</div></div>`;document.body.appendChild(o);
  o.addEventListener('pointerdown',e=>{if(e.target===o)qpClose()});$('#qin').addEventListener('input',()=>{qpSel=0;qpRender()});
  $('#qin').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=qpItems.length;if(!n)return;qpSel=(qpSel+(e.key==='ArrowDown'?1:n-1))%n;qpRender();const el=$('.qr.on',o);el&&el.scrollIntoView({block:'nearest'})}else if(e.key==='Enter'){e.preventDefault();qpRun(qpSel,e.shiftKey)}else if(e.key==='Escape'){e.preventDefault();qpClose()}});
  $('.ql',o).addEventListener('click',e=>{const r=e.target.closest('.qr');if(r)qpRun(+r.dataset.i)})}
 o.style.display='flex';const i=$('#qin');i.value=init||'';qpSel=0;qpRender();i.focus()}
document.addEventListener('click',e=>{if(e.target.closest('[data-a=qp]')){e.stopPropagation();qpOpen()}},true);
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='p'){e.preventDefault();e.stopPropagation();const o=$('#qp');if(o&&o.style.display==='flex'&&!e.shiftKey)qpClose();else qpOpen(e.shiftKey?'>':'')}},true);

// ===== اشاره‌ها: برگشت (لبه صفحه و دکمه/اشاره برگشت سیستم)، ورق زدن در مشاهده، کشیدن به پایین برای همگام‌سازی =====
let lastBack=0;
function doBack(){const ov=$('#ov');if(ov&&ov.style.display==='flex'){const d=$('#dn');d&&d.click();return true}
 if(window.__mbClose&&window.__mbClose())return true;
 if(ctx.style.display==='block'){ctx.style.display='none';return true}
 const qp=$('#qp');if(qp&&qp.style.display==='flex'){qpClose();return true}
 const lb=$('#lb');if(lb&&lb.style.display==='flex'){lb.style.display='none';return true}
 const w=wins[wins.length-1];if(!w)return false;
 if(w.k==='fm'&&w.cwd){w.cwd=dirname(w.cwd);w.sel=null;w.render();return true}
 if(wins.length>1||w.k==='ed'||w.k==='st'||w.k==='tr'){closeWin(w);return true}
 return false}
function goBack(){if(Date.now()-lastBack<500)return true;const r=doBack();if(r)lastBack=Date.now();return r}
try{history.replaceState({dw:0},'');history.pushState({dw:1},'');addEventListener('popstate',()=>{if(goBack())history.pushState({dw:1},'');else history.back()})}catch(e){}
let tg=null,ptr=null;
const ptrEl=()=>ptr||(ptr=(()=>{const d=document.createElement('div');d.id='ptr';d.innerHTML=ico('refresh');document.body.appendChild(d);return d})());
addEventListener('touchstart',e=>{if(e.touches.length!==1){tg=null;return}const t=e.touches[0];tg={x:t.clientX,y:t.clientY,t:Date.now(),tar:e.target,edge:t.clientX<26||t.clientX>innerWidth-26};
 const c=e.target.closest&&e.target.closest('.fm .main');if(c&&c.scrollTop<=0)tg.ptr=c},{passive:true});
addEventListener('touchmove',e=>{if(!tg||!tg.ptr)return;const t=e.touches[0],dy=t.clientY-tg.y,dx=Math.abs(t.clientX-tg.x);const p=ptrEl();if(dy>8&&dx<dy*.7){p.style.opacity=Math.min(1,dy/90);p.style.transform='translateY('+Math.min(dy/2,56)+'px)'}else p.style.opacity=0},{passive:true});
addEventListener('touchend',e=>{if(!tg)return;const t=e.changedTouches[0],dx=t.clientX-tg.x,dy=t.clientY-tg.y,dt=Date.now()-tg.t,ax=Math.abs(dx),ay=Math.abs(dy),g=tg;tg=null;if(ptr){ptr.style.opacity=0;ptr.style.transform=''}
 if(g.ptr&&dy>90&&ax<dy*.7&&dt<1800){sync(1);return}
 if(g.edge&&ax>70&&ay<55&&dt<700&&!(g.tar.closest&&g.tar.closest('.cmh,textarea,input'))){goBack();return}
},{passive:true});
// ادیتور و نوار ابزار بالای کیبورد (موبایل): پنجره با ارتفاع قابل‌دیدن صفحه هماهنگ می‌شود
if(window.visualViewport){const vv=visualViewport,f=()=>{const ae=document.activeElement,typing=ae&&(/INPUT|TEXTAREA/.test(ae.tagName));const kb=typing&&vv.scale<1.05?Math.max(0,innerHeight-vv.height-vv.offsetTop):0;document.documentElement.style.setProperty('--kb',kb+'px');wins.forEach(w=>w.refresh&&w.refresh())};vv.addEventListener('resize',f);vv.addEventListener('scroll',f)}

// ===== همگام‌سازی تنظیمات بین دستگاه‌ها (فایل .sys/settings.json داخل همان مخزن) =====
function prefDirty(){if(prefMute)return;clearTimeout(prefT);prefT=setTimeout(savePrefs,800)}
function readPrefs(){const p={};for(const k of PREFK){const v=ls(k);if(v!==null&&v!==undefined)p[k]=v}return p}
function savePrefs(){const p=readPrefs(),t=Date.now();try{localStorage.setItem('dw_pt',JSON.stringify(t))}catch(e){}saveFile(SP,JSON.stringify({v:1,t,p}))}
function pullPrefs(){const f=S.files[SP];if(!f){if(Object.keys(readPrefs()).length)savePrefs();return}
 let o;try{o=JSON.parse(f.c)}catch(e){return}if(!o||!o.p)return;
 if(!(o.t>(ls('dw_pt')||0))){if(f.d===false&&Object.keys(readPrefs()).length&&JSON.stringify(o.p)!==JSON.stringify(readPrefs())&&(ls('dw_pt')||0)>o.t)savePrefs();return}
 prefMute++;try{for(const k of PREFK){if(k in o.p)localStorage.setItem(k,JSON.stringify(o.p[k]));else localStorage.removeItem(k)}localStorage.setItem('dw_pt',JSON.stringify(o.t))}catch(e){}finally{prefMute--}
 applyLook()}

// ===== اتصال به گیت‌هاب: فقط محتوای مخزن نمایش داده می‌شود، نه فایل‌های خام محلی =====
const connKey=()=>S.cfg.repo+'@'+S.cfg.branch+'/'+S.cfg.dir;
const userFiles=()=>Object.keys(S.files).filter(p=>!p.startsWith('.sys/')&&!p.startsWith('.hl/')&&!p.startsWith(TR)&&base(p)!=='.keep');
const needsLink=()=>on()&&!!S.cfg.token&&ls('dw_conn')!==connKey();
async function connectFresh(){const n=userFiles().length;
 if(n){const k=await dlg('اتصال به گیت‌هاب',{msg:`فقط محتوای مخزن نمایش داده می‌شود. ${fa(n)} فایل محلی که در گیت‌هاب نیست از نمایش کنار می‌رود (یک نسخه برای بازیابی در تنظیمات نگه داشته می‌شود).`,ok:'اتصال'});if(!k){S.linkFail=true;status();return}}
 const snap={files:S.files,tomb:S.tomb};S.files={};S.tomb={};persist();renderAll();
 for(let i=0;i<60&&S.lock;i++)await new Promise(r=>setTimeout(r,100));
 await sync(1);
 if(ls('dw_conn')!==connKey()){S.files=snap.files;S.tomb=snap.tomb;S.linkFail=true;persist();renderAll();status();toast('اتصال ناموفق بود؛ فایل‌های محلی سر جایشان ماندند',null,null,5000);return}
 if(n&&!ls('dw_prelink',{t:Date.now(),files:snap.files}))dlBlob(new Blob([JSON.stringify(snap.files)],{type:'application/json'}),'local-before-link.json');
 toast('به گیت‌هاب وصل شد؛ فقط محتوای مخزن نمایش داده می‌شود',null,null,4500)}
// بعد از فشار طولانی (منوی راست‌کلیک) کلیک پایانی نباید آیتم را باز کند
document.addEventListener('click',e=>{if(Date.now()-lpAt<650&&!e.target.closest('#ctx')){e.stopPropagation();e.preventDefault()}},true);

// ===== ظاهر: تم، رنگ تأکید و فونت =====
const FONTS={vazir:['وزیرمتن','Vazirmatn:wght@400;500;600;700','Vazirmatn'],naskh:['نوتو نسخ (کتابی)','Noto+Naskh+Arabic:wght@400;700','Noto Naskh Arabic'],nsans:['نوتو سنس عربی','Noto+Sans+Arabic:wght@400;500;700','Noto Sans Arabic'],plex:['آی‌بی‌ام پلکس','IBM+Plex+Sans+Arabic:wght@400;500;700','IBM Plex Sans Arabic'],cairo:['کایرو','Cairo:wght@400;600;700','Cairo'],tajawal:['تجوال','Tajawal:wght@400;500;700','Tajawal'],amiri:['امیری (ادبی)','Amiri:wght@400;700','Amiri'],lalezar:['لالزار (تیتری)','Lalezar','Lalezar'],sys:['فونت سیستم',0,'']};
const THEMES=[['auto','خودکار','linear-gradient(100deg,#fff 50%,#17171a 50%)','#2563eb'],['light','روشن','#fff','#18181b'],['dark','تیره','#17171a','#f4f4f5'],['sepia','سپیا','#f6efe0','#3e3226'],['midnight','آبی شب','#0f1729','#e6ebf7']];
const ACC=['#2563eb','#7c3aed','#059669','#ea580c','#e11d48','#0d9488'];
const fontStack=k=>{const f=FONTS[k]||FONTS.vazir;return f[2]?`'${f[2]}',Vazirmatn,system-ui,Tahoma,sans-serif`:'system-ui,Tahoma,sans-serif'};
const useFont=k=>{const f=FONTS[k]||FONTS.vazir;if(!f[1])return;const id='pairdesk-font-'+k;if(document.getElementById(id))return;const l=document.createElement('link');l.id=id;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+f[1]+'&display=swap';l.onerror=()=>{l.remove()};document.head.appendChild(l)};
function applyLook(){MDIR=ls('dw_dir')||'rtl';const R=document.documentElement,t=ls('dw_theme')||'auto',a=ls('dw_acc'),fu=ls('dw_fu')||'vazir',fr=ls('dw_fr')||'vazir';
 if(t==='auto')delete R.dataset.theme;else R.dataset.theme=t;
 if(a){R.style.setProperty('--ac',a);R.style.setProperty('--acbg','color-mix(in srgb,'+a+' 16%,transparent)')}else{R.style.removeProperty('--ac');R.style.removeProperty('--acbg')}
 useFont(fu);useFont(fr);R.style.setProperty('--font',fontStack(fu));R.style.setProperty('--fontr',fontStack(fr));
 const m=$('meta[name=theme-color]');if(m)m.content=getComputedStyle(R).getPropertyValue('--bg').trim()||'#ffffff'}
const WP_DEFAULT={url:'',fit:'cover',x:50,y:50,zoom:100,pattern:'none',patternColor:'#64748b'};
const wpKey=device=>'dw_wall_'+device,wpPath=device=>'.sys/wallpapers/'+device+'.json';
function wpGet(device){
 const f=S.files[wpPath(device)];if(f){try{const o=JSON.parse(f.c);if(o&&o.schema==='desk.wallpaper'&&o.version===1){const d=o.display||{},a=o.asset||{};return{url:String(a.url||''),fit:d.fit||'cover',x:Number(d.x??50),y:Number(d.y??50),zoom:Number(d.zoom??100),pattern:d.pattern||'none',patternColor:d.patternColor||'#64748b',updatedAt:Number(o.updatedAt)||0}}}catch(e){}}
 const v=ls(wpKey(device));return{...WP_DEFAULT,...(v&&typeof v==='object'?v:{})}
}
function wpStore(device,v){const url=String(v.url||'');const doc={schema:'desk.wallpaper',version:1,device,updatedAt:Date.now(),asset:{type:url.startsWith('data:')?'embedded-image':url?'remote-url':'empty',url},display:{fit:v.fit||'cover',x:Number(v.x??50),y:Number(v.y??50),zoom:Number(v.zoom??100),pattern:v.pattern||'none',patternColor:v.patternColor||'#64748b'}};try{if(!setSysJson(wpPath(device),doc)){applyWallpaper();return true}localStorage.removeItem(wpKey(device));persist();sched();applyWallpaper();return true}catch(e){toast('فضای ذخیره‌سازی کافی نیست؛ تصویر کوچک‌تری انتخاب کنید',null,null,4500);return false}}
const WP_PATTERNS=[
 ['none','بدون بافت','none','32px 32px'],['dots','نقطه‌ای','radial-gradient(var(--wp-pattern-color) 1.2px,transparent 1.4px)','18px 18px'],
 ['grid','شبکه مینیمال','linear-gradient(var(--wp-pattern-color) 1px,transparent 1px),linear-gradient(90deg,var(--wp-pattern-color) 1px,transparent 1px)','28px 28px'],
 ['diagonal','خطوط مورب','repeating-linear-gradient(135deg,transparent 0 9px,var(--wp-pattern-color) 10px 11px,transparent 12px 20px)','28px 28px'],
 ['cross','چهارخانه','linear-gradient(45deg,transparent 46%,var(--wp-pattern-color) 48%,var(--wp-pattern-color) 52%,transparent 54%),linear-gradient(-45deg,transparent 46%,var(--wp-pattern-color) 48%,var(--wp-pattern-color) 52%,transparent 54%)','26px 26px'],
 ['rings','حلقه‌ها','radial-gradient(circle,transparent 52%,var(--wp-pattern-color) 54%,transparent 58%)','38px 38px'],
 ['waves','موجی','repeating-radial-gradient(ellipse at 0 100%,transparent 0 12px,var(--wp-pattern-color) 13px 14px,transparent 15px 26px)','52px 34px'],
 ['diamonds','لوزی','linear-gradient(45deg,transparent 47%,var(--wp-pattern-color) 49%,transparent 51%),linear-gradient(-45deg,transparent 47%,var(--wp-pattern-color) 49%,transparent 51%)','30px 30px'],
 ['topo','توپوگرافی','repeating-radial-gradient(ellipse at 50% 50%,transparent 0 8px,var(--wp-pattern-color) 9px 10px,transparent 11px 18px)','70px 54px'],
 ['blueprint','بلوپرینت','linear-gradient(var(--wp-pattern-color) 1px,transparent 1px),linear-gradient(90deg,var(--wp-pattern-color) 1px,transparent 1px)','24px 24px']
];
function wpPatternStyle(v){const p=WP_PATTERNS.find(x=>x[0]===(v.pattern||'none'))||WP_PATTERNS[0];return{image:p[2]==='none'?'none':p[2],size:p[3],color:v.patternColor||'#64748b'}}
function applyWallpaperDraft(v,device){if(device!==(innerWidth<=760?'mobile':'desktop'))return;const el=$('#wallpaper-layer');if(!el)return;el.style.backgroundImage=v.url?'url('+JSON.stringify(v.url)+')':'none';el.style.backgroundSize=v.fit==='contain'?'contain':v.fit==='width'?'100% auto':v.fit==='original'?'auto':'cover';const pat=wpPatternStyle(v);el.style.setProperty('--wp-pattern',pat.image);el.style.setProperty('--wp-pattern-size',pat.size);el.style.setProperty('--wp-pattern-color',pat.color);el.style.setProperty('--wp-pattern-opacity',pat.image==='none'?'0':'.34');el.style.backgroundPosition=(+v.x||0)+'% '+(+v.y||0)+'%';el.style.transform='scale('+Math.max(50,Math.min(200,+v.zoom||100))/100+')';el.style.opacity='1'}
function applyWallpaper(){const device=innerWidth<=760?'mobile':'desktop';applyWallpaperDraft(wpGet(device),device)}
function wallpaperPreviewHtml(device){const v=wpGet(device);return`<div class="sec">والپیپر صفحهٔ اصلی</div><div class="wp-switch"><button type="button" data-wp-device="desktop" class="${device==='desktop'?'on':''}">دسکتاپ</button><button type="button" data-wp-device="mobile" class="${device==='mobile'?'on':''}">موبایل</button></div><div class="wp-preview" style="--wp-pattern:${wpPatternStyle(v).image};--wp-pattern-size:${wpPatternStyle(v).size};--wp-pattern-color:${wpPatternStyle(v).color};--wp-pattern-opacity:${v.pattern&&v.pattern!=='none'?'.34':'0'}">${v.url?`<img id="wp-preview-img" src="${esc(v.url)}" alt="پیش‌نمایش والپیپر" style="object-fit:${v.fit==='width'?'contain':v.fit==='original'?'none':v.fit};object-position:${+v.x}% ${+v.y}%;transform:scale(${Math.max(50,Math.min(200,+v.zoom||100))/100})">`:'هنوز تصویری انتخاب نشده'}</div><div class="sec">بافت پس‌زمینه</div><div class="wp-patterns">${WP_PATTERNS.map(p=>`<button type="button" class="wp-pattern ${v.pattern===p[0]?'on':''}" data-wp-pattern="${p[0]}" style="--p:${p[2]==='none'?'none':p[2].replace(/var\(--wp-pattern-color\)/g,v.patternColor||'#64748b')};--ps:${p[3]}"><span>${p[1]}</span></button>`).join('')}</div><div class="fld"><label for="wp-pattern-color">رنگ بافت</label><input id="wp-pattern-color" type="color" value="${esc(v.patternColor||'#64748b')}" style="width:54px;height:38px;padding:3px;direction:ltr"></div><div class="wp-row"><button class="btn" type="button" id="wp-upload">${ico('upload')} انتخاب تصویر</button><button class="btn g" type="button" id="wp-clear">حذف تصویر</button><input type="file" id="wp-file" accept="image/*" hidden></div><div class="fld"><label for="wp-url">یا لینک مستقیم تصویر</label><div class="wp-url"><input id="wp-url" type="url" placeholder="https://example.com/wallpaper.jpg" value="${v.url.startsWith('data:')?'':esc(v.url)}"><button class="btn g" type="button" id="wp-apply-url">اعمال لینک</button></div></div><div class="fld"><label for="wp-fit">نحوهٔ نمایش و اندازه</label><select id="wp-fit" class="sq"><option value="cover" ${v.fit==='cover'?'selected':''}>پوشش کامل صفحه (کراپ خودکار)</option><option value="contain" ${v.fit==='contain'?'selected':''}>نمایش کامل تصویر</option><option value="width" ${v.fit==='width'?'selected':''}>هم‌اندازه با عرض صفحه</option><option value="original" ${v.fit==='original'?'selected':''}>اندازهٔ اصلی تصویر</option></select></div><div class="wp-range"><label for="wp-x">موقعیت افقی / کراپ</label><b id="wp-x-v">${fa(+v.x)}٪</b><input id="wp-x" type="range" min="0" max="100" value="${+v.x}"></div><div class="wp-range"><label for="wp-y">موقعیت عمودی / کراپ</label><b id="wp-y-v">${fa(+v.y)}٪</b><input id="wp-y" type="range" min="0" max="100" value="${+v.y}"></div><div class="wp-range"><label for="wp-zoom">بزرگ‌نمایی</label><b id="wp-zoom-v">${fa(+v.zoom)}٪</b><input id="wp-zoom" type="range" min="50" max="200" value="${+v.zoom}"></div><div class="wp-hint">والپیپر و تنظیمات کراپ در فایل سیستمیِ نسخه‌دار ذخیره و از طریق مخزن GitHub بین دستگاه‌ها همگام می‌شوند. تصویر آپلودی پیش از ذخیره فشرده می‌شود؛ تا پایان همگام‌سازی، دستگاه‌های دیگر نسخه قبلی را نمایش می‌دهند.</div>`}
function compressWallpaper(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/'))return reject(new Error('not image'));if(file.size>25*1024*1024)return reject(new Error('too large'));const finish=img=>{try{let out='';for(const max of [1800,1500,1200]){const scale=Math.min(1,max/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);for(const q of [.78,.68,.58,.48]){out=c.toDataURL('image/jpeg',q);if(out.length<=680000){resolve(out);img.close&&img.close();return}}}throw new Error('compressed image too large')}catch(e){img.close&&img.close();reject(e)}};if(window.createImageBitmap){createImageBitmap(file).then(finish,reject)}else{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>finish(im);im.onerror=reject;im.src=r.result};r.onerror=reject;r.readAsDataURL(file)}})}
function look(){const dr=ls('dw_dir')||'rtl',t=ls('dw_theme')||'auto',a=ls('dw_acc'),fu=ls('dw_fu')||'vazir',fr=ls('dw_fr')||'vazir';
 const fl=(g,cur)=>Object.entries(FONTS).map(([k,f])=>`<button class="fo ${k===cur?'on':''}" data-fo="${g}:${k}" style="font-family:${fontStack(k)}"><span>نمونه متن فارسی ۱۲۳</span><small>${f[0]}</small></button>`).join('');
 return`<div class="sec">تم برنامه</div><div class="swg">${THEMES.map(([k,n,x,y])=>`<button class="sw ${k===t?'on':''}" data-th="${k}" style="--a:${x};--b:${y}"><i>Aa</i><span>${n}</span></button>`).join('')}</div><div class="sec">رنگ تأکید</div><div class="acs"><button class="ac ${a?'':'on'}" data-ac="" title="پیش‌فرض تم" style="--c:conic-gradient(#2563eb,#7c3aed,#e11d48,#ea580c,#059669,#2563eb)"></button>${ACC.map(c=>`<button class="ac ${a===c?'on':''}" data-ac="${c}" style="--c:${c}"></button>`).join('')}</div><div class="sec">فونت برنامه</div><div class="fl">${fl('u',fu)}</div><div class="sec">فونت یادداشت‌ها و ادیتور</div><div class="fl">${fl('r',fr)}</div><div class="sec">جهت متن یادداشت‌ها (ادیتور و پیش‌نمایش)</div><div class="fl"><button class="fo ${dr==='rtl'?'on':''}" data-dr="rtl"><span>راست‌چین کامل (پیش‌فرض)</span></button><button class="fo ${dr==='auto'?'on':''}" data-dr="auto"><span>خودکار (فارسی راست، انگلیسی چپ)</span></button></div><small style="margin-bottom:12px">همه تنظیمات ظاهر روی همه دستگاه‌هایی که به همین مخزن وصل‌اند همگام می‌شود.</small><hr>`}

// ===== تنظیمات =====
function openST(){const c=S.cfg;const fl=(id,l,v,ph='',t='text',h='')=>`<div class="fld"><label>${l}</label><input id="${id}" type="${t}" value="${esc(v)}" placeholder="${ph}" autocomplete="off">${h?`<small>${h}</small>`:''}</div>`;
 const w=makeWin('st',`<div class="hb"><div class="ttl">تنظیمات</div></div><div class="set"><div id="look">${look()}</div><div id="wallpaper-settings"></div><div class="sec">پروفایل همکار</div>${fl('s2','نام نمایشی شما',String(ls('pd_identity')||''),'مثلاً آرش')}<small>این نام فقط برای نمایش مسئول تسک‌هاست و نام کاربری GitHub یا بخشی از ورود به مخزن نیست.</small><div class="sec">همگام‌سازی با گیت‌هاب</div><div class="pd-repo-info"><b>Drkhaste/workspasedb</b><small>شاخهٔ پیش‌فرض مخزن به‌صورت خودکار تشخیص داده می‌شود · مسیر دادهٔ مشترک ثابت است.</small></div>${fl('s1','توکن GitHub',c.token,'github_pat_…','password','برای هر دو همکار، یک توکن با دسترسی Contents: Read and write به همین ریپو لازم است. توکن در localStorage همین مرورگر و بدون رمزنگاری ذخیره می‌شود؛ روی دستگاه مشترک وارد نکنید.')}<button class="btn" id="s5">ذخیره، بررسی اتصال و همگام‌سازی</button> <button class="btn g" id="s6">قطع اتصال</button><div id="pd-sync-help" class="pd-sync-help" role="status" aria-live="polite"></div><hr><b>پشتیبان‌گیری</b><small>یک نسخه کامل از همه یادداشت‌ها (از جمله هنوز-ارسال‌نشده‌ها) روی دستگاه شما.</small><br><button class="btn g" id="s7">${ico('dl')} دانلود پشتیبان</button> <button class="btn g" id="s8">بازیابی از پشتیبان</button><input type="file" id="s9" accept=".json" hidden><br><button class="btn g" id="s10">${ico('zip')} پشتیبان zip</button> <button class="btn g" id="s11">بازیابی از zip</button>${ls('dw_prelink')?`<br><button class="btn g" id="s12">بازیابی فایل‌های محلیِ قبل از اتصال (${fa(Object.keys(ls('dw_prelink').files||{}).length)})</button>`:''}</div>`);
 w.render=()=>{};let wpDevice='desktop',wpDraft=null,wpSaveTimer=0,wpDirty=false;w.beforeClose=()=>flushWP();const wpHost=$('#wallpaper-settings',w.el);const flushWP=()=>{clearTimeout(wpSaveTimer);if(wpDirty&&wpDraft){wpStore(wpDevice,wpDraft);wpDirty=false}};const drawWP=()=>{wpDraft=wpGet(wpDevice);wpDirty=false;wpHost.innerHTML=wallpaperPreviewHtml(wpDevice);const im=$('#wp-preview-img',wpHost);if(im)im.onerror=()=>toast('تصویر از این لینک بارگیری نشد یا لینک مستقیم نیست',null,null,4000)};drawWP();wpHost.addEventListener('click',async e=>{const d=e.target.closest('[data-wp-device]');if(d){flushWP();wpDevice=d.dataset.wpDevice;drawWP();return}const pat=e.target.closest('[data-wp-pattern]');if(pat){wpDraft={...wpDraft,pattern:pat.dataset.wpPattern};wpStore(wpDevice,wpDraft);wpDirty=false;drawWP();return}if(e.target.closest('#wp-upload')){$('#wp-file',wpHost).click();return}if(e.target.closest('#wp-clear')){wpDraft={...wpDraft,url:''};wpStore(wpDevice,wpDraft);wpDirty=false;drawWP();return}if(e.target.closest('#wp-apply-url')){const inp=$('#wp-url',wpHost),raw=inp.value.trim();if(!raw)return toast('لینک تصویر را وارد کنید');try{const u=new URL(raw,location.href);if(!['http:','https:'].includes(u.protocol)||(location.protocol==='https:'&&u.protocol!=='https:'))throw 0;wpDraft={...wpDraft,url:u.href};if(wpStore(wpDevice,wpDraft)){wpDirty=false;drawWP();toast('والپیپر برای همگام‌سازی ذخیره شد')}}catch(_){toast('لینک تصویر معتبر نیست؛ از آدرس HTTP یا HTTPS استفاده کنید')}return}});wpHost.addEventListener('change',async e=>{if(e.target.id==='wp-file'){const f=e.target.files&&e.target.files[0];if(!f)return;try{const data=await compressWallpaper(f);wpDraft={...wpDraft,url:data};if(wpStore(wpDevice,wpDraft)){wpDirty=false;drawWP();toast('والپیپر ذخیره شد؛ برای دستگاه‌های دیگر همگام‌سازی می‌شود')}}catch(_){toast('تصویر معتبر یا قابل فشرده‌سازی نیست؛ حجم فایل باید کمتر از ۲۵ مگابایت باشد',null,null,4500)}finally{e.target.value=''}return}if(e.target.id==='wp-pattern-color'){wpDraft={...wpDraft,patternColor:e.target.value};wpStore(wpDevice,wpDraft);wpDirty=false;drawWP();return}if(e.target.id==='wp-fit'||/^wp-(x|y|zoom)$/.test(e.target.id))updateWPControl(e.target,true)});wpHost.addEventListener('input',e=>{if(/^wp-(x|y|zoom)$/.test(e.target.id))updateWPControl(e.target,false)});function updateWPControl(el,immediate){if(!wpDraft)wpDraft=wpGet(wpDevice);if(el.id==='wp-fit')wpDraft.fit=el.value;else wpDraft[el.id.slice(3)]=+el.value;const v=wpDraft,label=$('#'+el.id+'-v',wpHost);if(label)label.textContent=fa(+el.value)+'٪';const img=$('#wp-preview-img',wpHost);if(img){img.style.objectFit=v.fit==='width'?'contain':v.fit==='original'?'none':v.fit;img.style.objectPosition=v.x+'% '+v.y+'%';img.style.transform='scale('+v.zoom/100+')'}applyWallpaperDraft(v,wpDevice);wpDirty=true;if(immediate)flushWP();else{clearTimeout(wpSaveTimer);wpSaveTimer=setTimeout(flushWP,700)}};$('#s10',w.el).onclick=zipAll;$('#s11',w.el).onclick=()=>pickImport('',null,false,true,true);{const b=$('#s12',w.el);if(b)b.onclick=async()=>{const bk=ls('dw_prelink');if(!bk)return;await importInto(Object.entries(bk.files).map(([p,f])=>({rel:p,file:{size:f.c.length,text:async()=>f.c}})),'',null,true);toast('فایل‌های محلی قبل از اتصال بازیابی شدند')}};Object.keys(FONTS).forEach(useFont);w.el.addEventListener('click',e=>{const t=e.target.closest('[data-th],[data-ac],[data-fo],[data-dr]');if(!t)return;if(t.dataset.th!==undefined)ls('dw_theme',t.dataset.th);else if(t.dataset.ac!==undefined)ls('dw_acc',t.dataset.ac||null);else if(t.dataset.dr!==undefined)ls('dw_dir',t.dataset.dr);else{const[g,k]=t.dataset.fo.split(':');ls(g==='u'?'dw_fu':'dw_fr',k)}applyLook();$('#look',w.el).innerHTML=look();renderAll()});$('#s5',w.el).onclick=async()=>{
  const button=$('#s5',w.el),help=$('#pd-sync-help',w.el),token=$('#s1',w.el).value.trim(),identity=$('#s2',w.el).value.trim();
  if(!token){toast('توکن GitHub را وارد کنید');$('#s1',w.el).focus();return}
  S.linkFail=false;S.cfg={...DEFAULTS,branch:S.cfg.branch||DEFAULTS.branch,token};
  if(identity)ls('pd_identity',identity);else localStorage.removeItem('pd_identity');
  ls('dw_cfg',S.cfg);status();button.disabled=true;button.textContent='در حال بررسی اتصال…';if(help)help.textContent='ابتدا دسترسی به مخزن و شاخهٔ پیش‌فرض بررسی می‌شود؛ سپس همگام‌سازی انجام خواهد شد.';
  try{
   const info=await verifyGithubConnection();
   if(help)help.textContent='دسترسی خواندن تأیید شد: '+info.name+' · شاخهٔ '+info.branch+'؛ در حال همگام‌سازی…';
   while(S.lock)await new Promise(resolve=>setTimeout(resolve,150));
   const ok=await sync(1);
   if(ok){if(help)help.textContent='اتصال و همگام‌سازی موفق بود.';closeWin(w)}
   else if(help)help.textContent=githubErrorText(S.lastError||new Error('همگام‌سازی کامل نشد'));
  }catch(e){S.err=true;status();if(help)help.textContent=githubErrorText(e,e.phase==='repo'?'repo':'sync');toast(githubErrorText(e,e.phase==='repo'?'repo':'sync'),null,null,8000)}
  finally{button.disabled=false;button.textContent='ذخیره، بررسی اتصال و همگام‌سازی'}
 };
 $('#s6',w.el).onclick=()=>{S.cfg={...DEFAULTS,token:''};ls('dw_cfg',S.cfg);status();toast('همگام‌سازی قطع شد؛ داده‌ها روی دستگاه باقی می‌مانند')};
 $('#s7',w.el).onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({files:S.files,tomb:S.tomb},null,1)],{type:'application/json'}));a.download='pairdesk-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click()};
 $('#s8',w.el).onclick=()=>$('#s9',w.el).click();
 $('#s9',w.el).onchange=async e=>{try{const file=e.target.files&&e.target.files[0];if(!file) return;if(file.size>20*1024*1024)throw new Error('backup too large');const j=JSON.parse(await file.text());if(!j.files||typeof j.files!=='object'||Array.isArray(j.files))throw new Error('invalid backup');let n=0,skip=0;for(const[p0,o]of Object.entries(j.files)){const p=safeRelPath(p0);if(!p||!o||typeof o.c!=='string'){skip++;continue}if(!S.files[p]){S.files[p]={c:o.c,sha:'',d:true};n++}else if(S.files[p].c!==o.c){let cp=p.replace(/(\.\w+)?$/,m=>' (از پشتیبان)'+m);while(S.files[cp])cp=cp.replace(/(\.\w+)?$/,m=>'+'+m);S.files[cp]={c:o.c,sha:'',d:true};n++}}persist();sched();renderAll();toast(n+' فایل بازیابی شد'+(skip?' · '+skip+' مورد نامعتبر نادیده گرفته شد':'')+' (موجودها دست‌نخورده ماندند)')}catch(_){toast('فایل پشتیبان معتبر نیست')}finally{e.target.value=''}};
 return w}

// ===== دسکتاپ =====
const ICONS=[['tm','task','تسک‌منیجر و تقویم','#2563eb'],['fm','folder','مدیریت فایل','#64748b'],['qn','quick','یادداشت سریع','#0891b2'],['tr','trash','سطل زباله','#71717a'],['st','gear','تنظیمات','#7c3aed']];
$('#icons').innerHTML=ICONS.map(([k,i,t,c])=>`<button type="button" class="di" data-app="${k}" aria-label="${esc(t)}" aria-pressed="false"><div class="gl" style="--t:${c}">${ico(i)}${k==='st'?'<i id="dot"></i>':''}</div><span>${t}</span></button>`).join('');
const selIcon=k=>document.querySelectorAll('.di').forEach(d=>{const active=d.dataset.app===k;d.classList.toggle('sel',active);d.setAttribute('aria-pressed',String(active))});
$('#icons').addEventListener('click',e=>{const d=e.target.closest('.di');if(!d)return;if(isTouch()||e.detail===0)return openApp(d.dataset.app);selIcon(d.dataset.app)});
$('#icons').addEventListener('dblclick',e=>{const d=e.target.closest('.di');if(d)openApp(d.dataset.app)});
$('#desk').addEventListener('pointerdown',()=>selIcon(null));
let IP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();IP=e});
const deskMenu=(x,y,k)=>menu(x,y,k?[{i:'open',t:'باز کردن',f:()=>openApp(k)}]:[{i:'task',t:'تسک‌منیجر و تقویم',f:()=>openApp('tm')},{i:'folder',t:'مدیریت فایل',f:()=>openApp('fm')},{i:'quick',t:'یادداشت سریع',f:()=>openApp('qn')},'-',{i:'refresh',t:'همگام‌سازی',f:()=>sync(1)},{i:'gear',t:'تنظیمات',f:()=>openApp('st')},...(IP?['-',{i:'dl',t:'نصب برنامه',f:()=>{IP.prompt();IP=null}}]:[])]);
ctxBind($('#icons'),(e,x,y)=>{const d=e.target.closest('.di');if(d){selIcon(d.dataset.app);deskMenu(x,y,d.dataset.app)}else deskMenu(x,y)});
ctxBind($('#desk'),(e,x,y)=>deskMenu(x,y));
const tick=()=>$('#clk').textContent=new Date().toLocaleDateString('fa-IR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});tick();setInterval(tick,60000);
$('#pd-new-task').onclick=()=>{const w=openApp('tm');w&&w.createTask&&w.createTask({})};

// ===== ایمنی داده =====
addEventListener('beforeunload',e=>{wins.forEach(w=>w.beforeClose&&w.beforeClose());if(pending()&&on()){e.preventDefault();e.returnValue=''}});
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')wins.forEach(w=>w.beforeClose&&w.beforeClose());else if(on())sync()});
addEventListener('online',()=>sync());
setInterval(()=>{if(on()&&Date.now()-S.typing>5000)sync()},90000);
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){let hadCtl=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadCtl){hadCtl=true;return}const ae=document.activeElement;if(Date.now()-S.typing>4000&&!(ae&&/TEXTAREA|INPUT/.test(ae.tagName)))location.reload();else toast('نسخه جدید آماده است؛ برنامه را دوباره باز کنید',null,null,6000)});
 navigator.serviceWorker.register('sw.js').then(r=>{addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})})}).catch(()=>{})}
async function migrateStructuredData(){let changed=false;
 // Quick notes: migrate the old bundled file into an index plus independent note records.
 if(S.files[QN_LEGACY]&&!S.files[QN_INDEX]){const d=qnLoad();qnSave(d);changed=true}
 // Wallpaper: import device-local preferences once, then keep the synced system file authoritative.
 for(const device of ['desktop','mobile']){const path=wpPath(device),old=ls(wpKey(device));if(!S.files[path]&&old&&old.url){let url=String(old.url);if(url.startsWith('data:')&&url.length>680000){try{const blob=await(await fetch(url)).blob();url=await compressWallpaper(blob)}catch(e){toast('والپیپر قدیمی بیش از حد حجیم بود و قابل مهاجرت نیست؛ آن را دوباره آپلود کنید',null,null,5000);continue}}setSysJson(path,{schema:'desk.wallpaper',version:1,device,updatedAt:Date.now(),asset:{type:url.startsWith('data:')?'embedded-image':'remote-url',url},display:{fit:old.fit||'cover',x:Number(old.x??50),y:Number(old.y??50),zoom:Number(old.zoom??100)}});changed=true}try{localStorage.removeItem(wpKey(device))}catch(e){}}
 if(changed){persist();sched()}applyWallpaper();
}
try{localStorage.removeItem('dw_todo');localStorage.removeItem('dw_pomo')}catch(e){}
applyLook();addEventListener('resize',applyWallpaper,{passive:true});if(!on()&&!S.files[SP]&&Object.keys(readPrefs()).length)savePrefs();if(on()&&!ls('dw_conn')&&Object.values(S.files).some(f=>f.sha))ls('dw_conn',connKey());
(async()=>{await migrateStructuredData();applyWallpaper();persist();if(on())sync()})();
