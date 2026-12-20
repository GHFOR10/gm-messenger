'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10), now=()=>Date.now();
const hash=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return 'h'+h.toString(36)};
const COLORS=['#e17076','#7bc862','#65aadd','#a695e7','#ee7aae','#6ec9cb','#faa774'];
const color=id=>COLORS[[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
const fmtT=t=>new Date(t).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'});
const fmtD=t=>{const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?fmtT(t):d.toLocaleDateString('fa-IR')};

function seed(){const t=now();
 const U=(id,username,name,pass,o={})=>({id,username,name,pass:hash(pass),verified:false,banned:false,online:false,lastSeen:t-36e5,bio:'',role:'user',...o});
 const users=[U('u_gm','gm','GM | غفور مدیرزاده','gm1234',{verified:true,online:true,role:'admin',bio:'سازنده پیام‌رسان'}),
  U('u_sara','sara','سارا محمدی','demo123',{online:true,bio:'سلام! 🌸'}),
  U('u_ali','ali','علی رضایی','demo123',{online:true}),
  U('u_reza','reza','رضا کریمی','demo123',{lastSeen:t-72e5}),
  U('u_mina','mina','مینا احمدی','demo123',{verified:true,lastSeen:t-18e5,bio:'خبرنگار'})];
 const chats=[{id:'c_sara',type:'private',members:['u_gm','u_sara']},
  {id:'c_ali',type:'private',members:['u_gm','u_ali']},
  {id:'c_group',type:'group',title:'گروه دوستان',members:['u_gm','u_sara','u_ali','u_reza','u_mina']},
  {id:'c_chan',type:'channel',title:'کانال GM',members:['u_gm','u_sara','u_ali','u_reza','u_mina']}];
 const M=(id,chatId,sender,text,dt,o={})=>({id,chatId,sender,text,time:t-dt,edited:false,deleted:false,replyTo:null,reactions:{},readBy:['u_gm','u_sara','u_ali'],...o});
 const messages=[M('m1','c_sara','u_sara','سلام GM! پیام‌رسانت خیلی شبیه تلگرام شده 😍',36e5),
  M('m2','c_sara','u_gm','سلام سارا! تازه ساختمش، تستش کن 🌸',35e5),
  M('m3','c_sara','u_sara','تیک آبی و ری‌اکشن هم داره؟',34e5,{reactions:{'❤️':['u_gm']}}),
  M('m4','c_ali','u_ali','داداش گروه رو ساختی؟',72e5),
  M('m5','c_group','u_mina','سلام به همه 👋',54e5),
  M('m6','c_group','u_reza','سلام! این پیام‌رسان جدیده؟',53e5),
  M('m7','c_chan','u_gm','به کانال رسمی GM خوش آمدید 📣',864e5)];
 return {users,chats,messages,reports:[{id:'r1',reporter:'u_sara',targetUser:'u_reza',messageId:'m6',reason:'اسپم',status:'open',time:t-5e5}]};
}
let DB; try{DB=JSON.parse(localStorage.getItem('gm_db'))||seed()}catch(e){DB=seed()}
let meId=localStorage.getItem('gm_session'), activeChat=null, replyTo=null, editing=null, searchQ='', typingUser=null;
if(localStorage.getItem('gm_theme')==='light')document.body.classList.add('light');
const me=()=>DB.users.find(u=>u.id===meId), user=id=>DB.users.find(u=>u.id===id);
function save(){localStorage.setItem('gm_db',JSON.stringify(DB)); if(window.__fbSave)window.__fbSave(DB)}
function chatTitle(c){if(c.type!=='private')return c.title;const o=user(c.members.find(m=>m!==meId));return o?o.name:'کاربر حذف‌شده'}
function chatPeer(c){return c.type==='private'?user(c.members.find(m=>m!==meId)):null}
function chatMsgs(id){return DB.messages.filter(m=>m.chatId===id&&!m.deleted)}
function lastMsg(id){const m=chatMsgs(id);return m[m.length-1]}
function unread(c){return chatMsgs(c.id).filter(m=>m.sender!==meId&&!m.readBy.includes(meId)).length}
function avatar(name,id,sm=''){return `<div class="av ${sm}" style="background:${color(id)}">${esc((name||'?').trim()[0]||'?')}</div>`}
function vTick(u){return u&&u.verified?' <span class="verified" title="حساب تأییدشده">✔</span>':''}
function presence(u){if(!u)return'';return u.online?'<span style="color:var(--accent)">آنلاین</span>':'آخرین بازدید '+fmtD(u.lastSeen)}

/* ---------- Auth ---------- */
let authTab='login', authErr='';
function renderAuth(){
 $('#root').innerHTML=`<div class="auth"><div class="logo">✈️</div><h1>پیام‌رسان GM</h1>
 <p style="text-align:center;color:var(--muted)">${window.GM_ADMIN?'پنل ادمین — فقط مدیر':'مثل تلگرام، ساخته‌ی GM'}</p>
 <div class="tabs"><button class="${authTab==='login'?'on':''}" onclick="authTab='login';render()">ورود</button>
 <button class="${authTab==='reg'?'on':''}" onclick="authTab='reg';render()">ثبت‌نام</button></div>
 <form onsubmit="return doAuth(event)">
 ${authTab==='reg'?'<input id="a_name" placeholder="نام نمایشی" required>':''}
 <input id="a_user" placeholder="نام کاربری (انگلیسی)" required autocomplete="username">
 <input id="a_pass" type="password" placeholder="رمز عبور" required autocomplete="current-password">
 <div class="err">${esc(authErr)}</div><button>${authTab==='reg'?'ساخت حساب':'ورود'}</button></form>
 <div class="demo">🧪 <b>حساب‌های دمو برای تست:</b><br>
 👑 ادمین: <b dir="ltr">gm / gm1234</b><br>👤 کاربر: <b dir="ltr">sara / demo123</b>
 <br><button class="small" style="margin-top:6px" onclick="quickLogin()">ورود سریع به‌عنوان ادمین</button></div>
 <p style="text-align:center;font-size:12px;color:var(--muted)">${fbConfig()?'🟢 متصل به Firebase (چند دستگاه)':'🟡 حالت دمو محلی — داده‌ها فقط در همین مرورگرند'}<br>
 <a href="#" onclick="setupFirebase();return false">اتصال به Firebase برای استفاده واقعی چندنفره</a></p></div>`;
}
function quickLogin(){$('#a_user').value='gm';$('#a_pass').value='gm1234';doAuth()}
function doAuth(e){if(e)e.preventDefault();
 const un=$('#a_user').value.trim().toLowerCase(), pw=$('#a_pass').value;
 if(authTab==='reg'){const name=$('#a_name').value.trim();
  if(DB.users.some(u=>u.username===un)){authErr='این نام کاربری گرفته شده';render();return false}
  const u={id:'u_'+uid(),username:un,name,pass:hash(pw),verified:false,banned:false,online:true,lastSeen:now(),bio:'',role:'user'};
  DB.users.push(u);DB.chats.forEach(c=>{if(c.type!=='private'&&!c.members.includes(u.id))c.members.push(u.id)});
  meId=u.id;save();
 }else{const u=DB.users.find(u=>u.username===un&&u.pass===hash(pw));
  if(!u){authErr='نام کاربری یا رمز اشتباه است';render();return false}
  if(u.banned){authErr='حساب شما مسدود شده است 🚫';render();return false}
  meId=u.id;u.online=true;save();}
 localStorage.setItem('gm_session',meId);authErr='';render();return false}
function logout(){const u=me();if(u){u.online=false;u.lastSeen=now();save()}meId=null;activeChat=null;localStorage.removeItem('gm_session');render()}

/* ---------- Messenger ---------- */
function myChats(){let cs=DB.chats.filter(c=>c.members.includes(meId));
 // private chats with every other user (create on demand in list)
 DB.users.filter(u=>u.id!==meId).forEach(u=>{if(!cs.some(c=>c.type==='private'&&c.members.includes(u.id)))
  cs.push({id:'tmp_'+u.id,type:'private',members:[meId,u.id]})});
 if(searchQ)cs=cs.filter(c=>chatTitle(c).includes(searchQ)||(chatPeer(c)?.username||'').includes(searchQ.toLowerCase()));
 return cs.sort((a,b)=>((lastMsg(b.id)?.time||0)-(lastMsg(a.id)?.time||0)))}
function openChat(id){let c=DB.chats.find(x=>x.id===id);
 if(!c&&id.startsWith('tmp_')){c={id:'c_'+uid(),type:'private',members:[meId,id.slice(4)]};DB.chats.push(c)}
 activeChat=c.id;replyTo=null;editing=null;
 chatMsgs(c.id).forEach(m=>{if(!m.readBy.includes(meId))m.readBy.push(meId)});save();render();
 const box=$('#msgs');if(box)box.scrollTop=box.scrollHeight}
function renderApp(){
 const u=me(), c=DB.chats.find(x=>x.id===activeChat);
 const list=myChats().map(ch=>{const lm=lastMsg(ch.id),p=chatPeer(ch),un=unread(ch);
  const ticks=lm&&lm.sender===meId?`<span class="tick">${lm.readBy.length>1?'✓✓':'✓'}</span> `:'';
  return `<div class="chatitem ${ch.id===activeChat?'on':''}" onclick="openChat('${ch.id}')">
   <div style="position:relative">${avatar(chatTitle(ch),ch.id)}${p&&p.online?'<span class="dot"></span>':''}</div>
   <div class="ci-main"><div class="ci-top"><span class="ci-name">${ch.type==='channel'?'📣 ':ch.type==='group'?'👥 ':''}${esc(chatTitle(ch))}${vTick(p)}</span>
   <span class="ci-time">${lm?fmtD(lm.time):''}</span></div>
   <div class="ci-top"><span class="ci-last">${lm?ticks+esc(lm.text):'شروع گفتگو…'}</span>${un?`<span class="badge">${un}</span>`:''}</div></div></div>`}).join('');
 let main;
 if(!c)main=`<div class="main ${innerWidth<=760?'hide':''}"><div class="empty">✈️<br>یک گفتگو را انتخاب کنید<br><span style="font-size:12px">پیام‌رسان GM — مثل تلگرام</span></div></div>`;
 else{const p=chatPeer(c);
  const sub=typingUser&&c.type==='private'?'<span class="typing">در حال نوشتن…</span>':
   c.type==='private'?presence(p):c.members.length+' عضو';
  const msgs=chatMsgs(c.id).map(m=>msgHtml(m,c)).join('');
  const canPost=c.type!=='channel'||me().role==='admin';
  main=`<div class="main">
   <div class="chat-head"><button class="ghost" onclick="activeChat=null;render()">→</button>
    ${avatar(chatTitle(c),c.id,'sm')}
    <div class="grow" style="cursor:pointer" onclick="showProfile('${p?p.id:''}','${c.id}')">
     <b>${esc(chatTitle(c))}${vTick(p)}</b><div class="sub">${sub}</div></div>
    ${p?`<button class="ghost" onclick="reportUser('${p.id}')" title="ریپورت کاربر">🚩</button>`:''}
   </div>
   <div class="msgs" id="msgs">${msgs||'<div class="empty">هنوز پیامی نیست؛ اولین پیام را بفرستید 👋</div>'}</div>
   ${replyTo?(()=>{const rm=DB.messages.find(m=>m.id===replyTo)||{};return `<div class="replying"><span class="reply-bar"></span><span class="reply-info"><b>↩ پاسخ به ${esc(user(rm.sender)?.name||'')}</b><br>${esc(rm.deleted?'پیام حذف‌شده':rm.text||'')}</span><button class="ghost small" onclick="replyTo=null;render()">✕</button></div>`})():''}
   ${editing?`<div class="replying"><span>✏️ در حال ویرایش پیام</span><button class="ghost small" onclick="editing=null;render()">✕</button></div>`:''}
   ${canPost?`<div class="composer"><textarea id="composer" rows="1" placeholder="پیام…" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendMsg()}"></textarea>
    <button class="send" onclick="sendMsg()">➤</button></div>`
   :'<div class="composer" style="justify-content:center;color:var(--muted)">فقط مدیر کانال می‌تواند پیام بفرستد</div>'}
  </div>`}
 $('#root').innerHTML=`<div class="app">
  <aside class="side ${c&&innerWidth<=760?'hide':''}">
   <div class="side-head">
    <div class="me">${avatar(u.name,u.id,'sm')}<b>${esc(u.name)}${vTick(u)}</b>
     <button class="ghost" onclick="toggleTheme()" title="تم">🌙</button>
     <button class="ghost" onclick="showSettings()" title="تنظیمات">⚙️</button>
     <button class="ghost" onclick="logout()" title="خروج">⏻</button></div>
    <input placeholder="🔍 جستجو…" value="${esc(searchQ)}" oninput="searchQ=this.value;render();const i=document.querySelector('.side-head input');i.focus();i.setSelectionRange(i.value.length,i.value.length)">
    <div class="row"><button class="small" onclick="newGroup()">👥 گروه جدید</button>
    ${u.role==='admin'?'<button class="small" onclick="location.href=\'admin.html\'">👑 پنل ادمین</button>':''}</div>
   </div><div class="chatlist">${list}</div>
  </aside>${main}</div>`;
 const box=$('#msgs');if(box)box.scrollTop=box.scrollHeight;
 const comp=$('#composer');if(comp&&(replyTo||editing))comp.focus();
 initSwipe();
}
/* Telegram-style swipe-to-reply: drag a bubble sideways, release past the
   threshold to reply. Vertical scrolling is left alone; a long-press
   (no movement) opens the message actions instead. */
function initSwipe(){
 document.querySelectorAll('.msg[data-mid]').forEach(el=>{
  let sx=0,sy=0,dx=0,dragging=false,locked=null,longTimer=null,longFired=false;
  const icon=el.querySelector('.swipe-icon');
  const reset=()=>{el.style.transition='transform .18s ease';el.style.transform='';
   el.classList.remove('swipe-ready');if(icon)icon.style.opacity=0;dx=0;dragging=false;locked=null};
  el.addEventListener('pointerdown',e=>{
   if(e.target.closest('button,.react'))return;
   sx=e.clientX;sy=e.clientY;dx=0;dragging=true;locked=null;longFired=false;
   el.style.transition='none';
   clearTimeout(longTimer);
   longTimer=setTimeout(()=>{if(dragging&&Math.abs(dx)<8){longFired=true;
    document.querySelectorAll('.msg.show-actions').forEach(x=>{if(x!==el)x.classList.remove('show-actions')});
    el.classList.toggle('show-actions');if(navigator.vibrate)navigator.vibrate(15)}},500);
  });
  el.addEventListener('pointermove',e=>{
   if(!dragging)return;
   const mx=e.clientX-sx,my=e.clientY-sy;
   if(locked===null&&(Math.abs(mx)>10||Math.abs(my)>10))
    locked=Math.abs(mx)>Math.abs(my)?'x':'y';
   if(locked!=='x'){if(locked==='y')clearTimeout(longTimer);return}
   clearTimeout(longTimer);
   dx=mx;
   const capped=Math.sign(dx)*Math.min(Math.abs(dx)*0.85,90);
   el.style.transform=`translateX(${capped}px)`;
   const ready=Math.abs(dx)>=55;
   el.classList.toggle('swipe-ready',ready);
   if(icon){icon.style.opacity=Math.min(Math.abs(dx)/55,1);
    icon.style[dx<0?'right':'left']='-34px';icon.style[dx<0?'left':'right']='auto';
    icon.style.transform=`scale(${ready?1.25:0.9})`}
   if(ready&&!el.dataset.buzzed){el.dataset.buzzed=1;if(navigator.vibrate)navigator.vibrate(10)}
   if(!ready)delete el.dataset.buzzed;
  });
  const end=()=>{clearTimeout(longTimer);if(!dragging)return;
   const shouldReply=locked==='x'&&Math.abs(dx)>=55&&!longFired;
   const mid=el.dataset.mid;reset();delete el.dataset.buzzed;
   if(shouldReply){replyTo=mid;editing=null;render()}};
  el.addEventListener('pointerup',end);
  el.addEventListener('pointercancel',()=>{clearTimeout(longTimer);reset()});
 });
}
function msgHtml(m,c){const s=user(m.sender),mine=m.sender===meId;
 const rep=m.replyTo?DB.messages.find(x=>x.id===m.replyTo):null;
 const reacts=Object.entries(m.reactions).filter(([,v])=>v.length)
  .map(([e,v])=>`<span class="react ${v.includes(meId)?'me':''}" onclick="react('${m.id}','${e}')">${e} ${v.length}</span>`).join('');
 const ticks=mine?`<span class="tick">${m.readBy.length>1?'✓✓':'✓'}</span>`:'';
 return `<div class="msg ${mine?'mine':''}" data-mid="${m.id}"><span class="swipe-icon">↩</span>
  ${c.type!=='private'&&!mine?`<div class="sender">${esc(s?s.name:'?')}${vTick(s)}</div>`:''}
  ${rep?`<div class="replybox">${esc(user(rep.sender)?.name||'')}: ${esc(rep.deleted?'پیام حذف‌شده':rep.text)}</div>`:''}
  <div class="txt">${esc(m.text)}</div>${reacts?`<div class="reacts">${reacts}</div>`:''}
  <div class="meta">${m.edited?'ویرایش‌شده · ':''}${fmtT(m.time)} ${ticks}</div>
  <div class="msg-actions">
   <button onclick="react('${m.id}','❤️')">❤️</button><button onclick="react('${m.id}','👍')">👍</button>
   <button onclick="react('${m.id}','😂')">😂</button><button onclick="react('${m.id}','🔥')">🔥</button>
   <button onclick="replyTo='${m.id}';render()">↩ پاسخ</button>
   ${mine?`<button onclick="startEdit('${m.id}')">✏️ ویرایش</button><button onclick="delMsg('${m.id}')">🗑 حذف</button>`
        :`<button onclick="reportMsg('${m.id}')">🚩 ریپورت</button>`}
  </div></div>`}
function sendMsg(){const ta=$('#composer'),text=ta.value.trim();if(!text)return;
 if(editing){const m=DB.messages.find(x=>x.id===editing);if(m){m.text=text;m.edited=true}editing=null;save();render();return}
 const c=DB.chats.find(x=>x.id===activeChat);
 DB.messages.push({id:'m_'+uid(),chatId:c.id,sender:meId,text,time:now(),edited:false,deleted:false,replyTo,reactions:{},readBy:[meId]});
 replyTo=null;save();render();
 // simulated reply in demo private chats
 const p=chatPeer(c);
 if(p&&!fbConfig()){setTimeout(()=>{typingUser=p.id;render()},700);
  setTimeout(()=>{typingUser=null;
   DB.messages.forEach(m=>{if(m.chatId===c.id&&!m.readBy.includes(p.id))m.readBy.push(p.id)});
   const replies=['چه جالب! 😍','آره دقیقاً 👍','باشه، حتماً 🌸','😂😂','ممنون که گفتی 🙏','عالیه! ادامه بده 🔥'];
   DB.messages.push({id:'m_'+uid(),chatId:c.id,sender:p.id,text:replies[Math.floor(Math.random()*replies.length)],time:now(),edited:false,deleted:false,replyTo:null,reactions:{},readBy:[p.id,meId]});
   save();render()},2200)}}
function startEdit(id){editing=id;render();const m=DB.messages.find(x=>x.id===id);const ta=$('#composer');if(ta&&m){ta.value=m.text;ta.focus()}}
function delMsg(id){if(!confirm('پیام حذف شود؟'))return;const m=DB.messages.find(x=>x.id===id);if(m)m.deleted=true;save();render()}
function react(id,e){const m=DB.messages.find(x=>x.id===id);if(!m)return;m.reactions[e]=m.reactions[e]||[];
 const i=m.reactions[e].indexOf(meId);i>=0?m.reactions[e].splice(i,1):m.reactions[e].push(meId);save();render()}
function newGroup(){const title=prompt('نام گروه:');if(!title)return;
 const c={id:'c_'+uid(),type:'group',title,members:DB.users.map(u=>u.id)};DB.chats.push(c);save();openChat(c.id)}
function toggleTheme(){document.body.classList.toggle('light');
 localStorage.setItem('gm_theme',document.body.classList.contains('light')?'light':'dark')}
function modal(html){const o=document.createElement('div');o.className='overlay';o.id='ov';
 o.innerHTML=`<div class="modal">${html}</div>`;o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o)}
function closeModal(){$('#ov')?.remove()}
function showProfile(uid2,cid){const u=user(uid2),c=DB.chats.find(x=>x.id===cid);
 if(!u){modal(`<h2>${esc(chatTitle(c))}</h2><div class="kv">اعضا: <b>${c.members.length}</b><br>${c.members.map(m=>esc(user(m)?.name||'')).join('، ')}</div><button onclick="closeModal()">بستن</button>`);return}
 modal(`<div style="text-align:center">${avatar(u.name,u.id)}<h2>${esc(u.name)}${vTick(u)}</h2>
 <div class="kv">@${esc(u.username)}<br>${presence(u)}${u.bio?'<br>'+esc(u.bio):''}</div></div>
 <button class="danger" onclick="closeModal();reportUser('${u.id}')">🚩 ریپورت این کاربر</button>
 <button class="ghost" onclick="closeModal()">بستن</button>`)}
function showSettings(){const u=me();
 modal(`<h2>⚙️ تنظیمات</h2><label>نام نمایشی<input id="s_name" value="${esc(u.name)}"></label>
 <label>بیو<input id="s_bio" value="${esc(u.bio||'')}"></label>
 <label>رمز جدید (خالی = بدون تغییر)<input id="s_pass" type="password"></label>
 <div class="kv">نام کاربری: <b dir="ltr">@${esc(u.username)}</b> ${u.verified?'· ✔ تأییدشده':''}</div>
 <button onclick="saveSettings()">ذخیره</button>
 <button class="ghost" onclick="closeModal();setupFirebase()">🔥 اتصال Firebase (چند دستگاه)</button>
 <button class="ghost" onclick="if(confirm('همه داده‌های دمو پاک و از اول ساخته شود؟')){localStorage.removeItem('gm_db');localStorage.removeItem('gm_session');location.reload()}">♻️ ریست دمو</button>`)}
function saveSettings(){const u=me();u.name=$('#s_name').value.trim()||u.name;u.bio=$('#s_bio').value;
 const p=$('#s_pass').value;if(p)u.pass=hash(p);save();closeModal();render()}
function reportUser(target){const reason=prompt('دلیل ریپورت کاربر:','اسپم / مزاحمت');if(!reason)return;
 DB.reports.push({id:'r_'+uid(),reporter:meId,targetUser:target,messageId:null,reason,status:'open',time:now()});
 save();alert('ریپورت ثبت شد و برای مدیر ارسال شد 🚩')}
function reportMsg(mid){const m=DB.messages.find(x=>x.id===mid);const reason=prompt('دلیل ریپورت پیام:','محتوای نامناسب');if(!reason)return;
 DB.reports.push({id:'r_'+uid(),reporter:meId,targetUser:m.sender,messageId:mid,reason,status:'open',time:now()});
 save();alert('ریپورت ثبت شد و برای مدیر ارسال شد 🚩')}

/* ---------- Admin panel ---------- */
function renderAdmin(){const u=me();
 if(u.role!=='admin'){$('#root').innerHTML=`<div class="auth"><div class="logo">🚫</div><h1>دسترسی ندارید</h1>
  <p style="text-align:center;color:var(--muted)">پنل ادمین فقط برای مدیر است.</p>
  <button style="width:100%" onclick="location.href='index.html'">بازگشت به پیام‌رسان</button>
  <button class="ghost" style="width:100%" onclick="logout()">خروج و ورود با حساب ادمین</button></div>`;return}
 const open=DB.reports.filter(r=>r.status==='open');
 const userRows=DB.users.map(x=>`<tr><td><div class="row" style="justify-content:flex-start">${avatar(x.name,x.id,'sm')}
   <span><b>${esc(x.name)}</b>${vTick(x)}<br><span class="sub" dir="ltr">@${esc(x.username)}</span></span></div></td>
  <td>${x.role==='admin'?'<span class="pill blue">مدیر</span>':'کاربر'} ${x.banned?'<span class="pill red">مسدود</span>':''} ${x.online?'<span class="pill green">آنلاین</span>':''}</td>
  <td><div class="row" style="flex-wrap:wrap">
   <button class="small" onclick="adminTick('${x.id}')">${x.verified?'حذف تیک آبی':'✔ دادن تیک آبی'}</button>
   ${x.id!==meId?`<button class="small ${x.banned?'':'danger'}" onclick="adminBan('${x.id}')">${x.banned?'رفع مسدودی':'🚫 مسدود کردن'}</button>`:''}
  </div></td></tr>`).join('');
 const repRows=open.length?open.map(r=>{const m=r.messageId?DB.messages.find(x=>x.id===r.messageId):null;
  return `<tr><td>${esc(user(r.reporter)?.name||'?')}</td><td><b>${esc(user(r.targetUser)?.name||'?')}</b>${vTick(user(r.targetUser))}</td>
  <td>${esc(r.reason)}${m?`<br><span class="sub">پیام: «${esc(m.deleted?'(حذف‌شده)':m.text)}»</span>`:''}</td>
  <td>${fmtD(r.time)}</td><td><div class="row" style="flex-wrap:wrap">
   ${m&&!m.deleted?`<button class="small danger" onclick="adminDelMsg('${m.id}')">🗑 حذف پیام</button>`:''}
   <button class="small" onclick="adminBan('${r.targetUser}')">🚫 مسدود کاربر</button>
   <button class="small" onclick="adminResolve('${r.id}')">✅ رسیدگی شد</button></div></td></tr>`}).join('')
  :'<tr><td colspan="5" style="text-align:center;color:var(--muted)">ریپورت بازی نیست 🎉</td></tr>';
 const recent=[...DB.messages].filter(m=>!m.deleted).slice(-15).reverse().map(m=>`<tr>
  <td>${esc(user(m.sender)?.name||'?')}</td><td>${esc(m.text)}</td><td>${fmtD(m.time)}</td>
  <td><button class="small danger" onclick="adminDelMsg('${m.id}')">🗑 حذف</button></td></tr>`).join('');
 $('#root').innerHTML=`<div class="admin">
  <div class="row"><h1 style="flex:1">👑 پنل ادمین GM</h1>
   <button class="ghost" onclick="toggleTheme()">🌙 تم</button>
   <button onclick="location.href='index.html'">✈️ پیام‌رسان</button>
   <button class="ghost" onclick="logout()">خروج</button></div>
  <div class="cards">
   <div class="card"><b>${DB.users.length}</b>کاربر</div>
   <div class="card"><b>${DB.users.filter(x=>x.online).length}</b>آنلاین</div>
   <div class="card"><b>${DB.messages.filter(m=>!m.deleted).length}</b>پیام</div>
   <div class="card"><b>${DB.chats.length}</b>گفتگو</div>
   <div class="card"><b>${open.length}</b>ریپورت باز</div>
   <div class="card"><b>${DB.users.filter(x=>x.verified).length}</b>تیک آبی ✔</div>
  </div>
  <div class="section"><h2>📣 پیام همگانی</h2>
   <div class="row"><input id="bc" placeholder="پیام به همه کاربران (در کانال GM منتشر می‌شود)…">
   <button onclick="adminBroadcast()">ارسال</button></div></div>
  <div class="section"><h2>🚩 ریپورت‌ها (${open.length} باز)</h2>
   <table><tr><th>گزارش‌دهنده</th><th>کاربر متخلف</th><th>دلیل</th><th>زمان</th><th>اقدام</th></tr>${repRows}</table></div>
  <div class="section"><h2>👥 کاربران — تیک آبی و مسدودی</h2>
   <table><tr><th>کاربر</th><th>وضعیت</th><th>اقدام</th></tr>${userRows}</table></div>
  <div class="section"><h2>💬 آخرین پیام‌ها</h2>
   <table><tr><th>فرستنده</th><th>متن</th><th>زمان</th><th></th></tr>${recent}</table></div>
 </div>`}
function adminTick(id){const u=user(id);u.verified=!u.verified;save();render()}
function adminBan(id){const u=user(id);if(!u||u.id===meId)return;
 if(!u.banned&&!confirm('کاربر «'+u.name+'» مسدود شود؟'))return;u.banned=!u.banned;if(u.banned)u.online=false;save();render()}
function adminResolve(id){const r=DB.reports.find(x=>x.id===id);if(r)r.status='resolved';save();render()}
function adminDelMsg(id){const m=DB.messages.find(x=>x.id===id);if(m)m.deleted=true;save();render()}
function adminBroadcast(){const t=$('#bc').value.trim();if(!t)return;
 let ch=DB.chats.find(c=>c.type==='channel');if(!ch){ch={id:'c_'+uid(),type:'channel',title:'کانال GM',members:DB.users.map(u=>u.id)};DB.chats.push(ch)}
 DB.messages.push({id:'m_'+uid(),chatId:ch.id,sender:meId,text:'📣 '+t,time:now(),edited:false,deleted:false,replyTo:null,reactions:{},readBy:[meId]});
 save();alert('پیام همگانی در کانال منتشر شد 📣');render()}

/* ---------- Firebase (real multi-device backend) ---------- */
function fbConfig(){try{return JSON.parse(localStorage.getItem('gm_fb'))}catch(e){return null}}
function setupFirebase(){modal(`<h2>🔥 اتصال به Firebase</h2>
 <div class="kv">گیت‌هاب به‌تنهایی پیام ذخیره نمی‌کند؛ برای اینکه پیام‌ها بین گوشی‌های مختلف واقعی ردوبدل شوند، یک پروژه رایگان Firebase بساز (۵ دقیقه):<br>
 ۱) برو به <b dir="ltr">console.firebase.google.com</b> و پروژه بساز.<br>
 ۲) از منوی Build گزینه <b>Firestore Database</b> را بزن و Create database (حالت test) را انتخاب کن.<br>
 ۳) در Project settings یک Web app اضافه کن و مقادیر config را اینجا بچسبان:</div>
 <textarea id="fb_cfg" rows="6" dir="ltr" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${esc(localStorage.getItem('gm_fb')||'')}</textarea>
 <button onclick="saveFirebase()">اتصال</button>
 <button class="ghost" onclick="localStorage.removeItem('gm_fb');alert('قطع شد؛ حالت دمو محلی فعال است');location.reload()">قطع اتصال / حالت دمو</button>
 <button class="ghost" onclick="closeModal()">بستن</button>`)}
function saveFirebase(){try{const c=JSON.parse($('#fb_cfg').value);
 if(!c.apiKey||!c.projectId)throw 0;localStorage.setItem('gm_fb',JSON.stringify(c));alert('ذخیره شد؛ در حال اتصال…');location.reload()}
 catch(e){alert('config معتبر نیست؛ کل متن JSON را بچسبان')}}
function initFirebase(){const cfg=fbConfig();if(!cfg)return;
 const load=src=>new Promise(r=>{const s=document.createElement('script');s.src=src;s.onload=r;document.head.appendChild(s)});
 Promise.all([load('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js'),
              load('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js')]).then(()=>{
  firebase.initializeApp(cfg);const ref=firebase.firestore().collection('gm_messenger').doc('state');
  let first=true,applying=false;
  window.__fbSave=db=>{if(!applying)ref.set({json:JSON.stringify(db),updated:now()}).catch(()=>{})};
  ref.onSnapshot(snap=>{if(snap.exists){const remote=JSON.parse(snap.data().json);
     if(JSON.stringify(remote)!==JSON.stringify(DB)){applying=true;DB=remote;
      localStorage.setItem('gm_db',JSON.stringify(DB));render();applying=false}}
    else if(first){ref.set({json:JSON.stringify(DB),updated:now()}).catch(()=>{})}
    first=false},()=>{})}).catch(()=>{})}

function render(){if(!me())renderAuth();else if(window.GM_ADMIN)renderAdmin();else renderApp()}
render();initFirebase();
