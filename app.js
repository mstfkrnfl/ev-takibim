'use strict';
const $=id=>document.getElementById(id);
const KEY='ev-takibim-v1';
const names={bill:'Fatura',subscription:'Abonelik',task:'Ev işi'};
const icons={bill:'🧾',subscription:'🔁',task:'🛠️'};
const repeats={none:'',monthly:'Her ay',yearly:'Her yıl'};
const money=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:2});
const datefmt=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',year:'numeric'});
const fmtDate=d=>datefmt.format(new Date(d+'T12:00:00'));
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'1900-01-01'||s>'2200-12-31')return false;const d=new Date(s+'T12:00:00');return !Number.isNaN(+d)&&localDate(d)===s}
function days(d){return Math.round((Date.parse(d+'T00:00:00Z')-Date.parse(localDate()+'T00:00:00Z'))/86400000)}
function advance(d,repeat){const [y,m,day]=d.split('-').map(Number);const start=new Date(y, m-1+(repeat==='yearly'?12:1),1,12);const max=new Date(start.getFullYear(),start.getMonth()+1,0,12).getDate();start.setDate(Math.min(day,max));return localDate(start)}
function valid(x){return x&&typeof x.id==='string'&&/^[a-zA-Z0-9_-]{8,90}$/.test(x.id)&&['bill','subscription','task'].includes(x.type)&&typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<=100&&Number.isInteger(x.amountCents)&&x.amountCents>=0&&x.amountCents<=10000000000&&(x.type!=='task'||x.amountCents===0)&&validDate(x.due)&&['none','monthly','yearly'].includes(x.repeat)&&typeof x.note==='string'&&x.note.length<=500&&typeof x.done==='boolean'&&(x.done?validDate(x.completed):x.completed==='')&&typeof x.series==='string'&&/^[a-zA-Z0-9_-]{8,60}$/.test(x.series)}
function clean(x){return {id:x.id,type:x.type,name:x.name.trim(),amountCents:x.amountCents,due:x.due,repeat:x.repeat,note:x.note,done:x.done,completed:x.completed,series:x.series}}
function readLocal(){try {let a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(valid).map(clean):[]}catch{return []}}
function uuid(){return crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
let rows=readLocal(),kind='all',editing=null,user=null,cloud=null,unsubscribe=null,ready=true;
function flag(message,error=false){$('notice').textContent=message;$('notice').classList.toggle('error',error)}
function modeMessage(){flag(user?'Bulut hesabı bağlı; kayıtlar güncelleniyor.':window.EV_FIREBASE_CONFIG?'Yerel mod: Kayıtlar yalnızca bu cihazda saklanır.':'Yerel mod: Senkronizasyon henüz kurulmadı.')}
function showError(e){flag('İşlem tamamlanamadı: '+(e?.code==='permission-denied'?'Veritabanı erişim izni yok.':e?.message||'Tekrar deneyin.'),true)}
function storeLocal(next){localStorage.setItem(KEY,JSON.stringify(next));rows=next;render()}
function ref(id){return cloud.fs.doc(cloud.db,'evTakibim',user.uid,'kayitlar',id)}
function checkReady(){if(user&&!ready)throw Error('Bulut verileri henüz hazır değil. Biraz bekleyip tekrar deneyin.')}
async function save(x){if(!valid(x))throw Error('Geçersiz kayıt bilgileri.');checkReady();if(user){await cloud.fs.setDoc(ref(x.id),clean(x));}else{storeLocal([...rows.filter(t=>t.id!==x.id),clean(x)])}}
async function remove(id){checkReady();if(user)await cloud.fs.deleteDoc(ref(id));else storeLocal(rows.filter(t=>t.id!==id))}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function mini(txt,fn,cls=''){const b=el('button','mini '+cls,txt);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await fn()}catch(e){showError(e)}finally{b.disabled=false}});return b}
const tableStyle=el('style');tableStyle.textContent=`
.record-group{border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden;margin-bottom:8px;min-width:0}
.group-head{padding:14px 16px;background:#e8f0e6;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.group-head h3{font-size:17px;color:var(--green);margin:0}.group-summary{font-size:12px;color:#415e50;display:flex;flex-wrap:wrap;gap:8px 14px}.group-summary strong{color:var(--green)}
.table-scroll{overflow-x:auto}.record-table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}.record-table th,.record-table td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:middle}.record-table thead th{font-size:11px;color:var(--muted);font-weight:700;background:#f7faf5;white-space:nowrap}.record-table td{overflow-wrap:anywhere}.record-table td.money-cell{text-align:right;white-space:nowrap}.record-table .badge{margin:0;white-space:nowrap}.record-table .row-buttons{margin:0}.record-table .record-name{font-weight:700;font-size:14px}.record-table .table-empty{text-align:center;padding:23px;color:var(--muted)}.group-total{padding:11px 15px;font-size:13px;text-align:right;color:var(--green);font-weight:700;background:#f7faf5}
@media(max-width:660px){.table-scroll{overflow:visible}.record-table,.record-table tbody{display:block}.record-table thead{position:absolute;width:1px;height:1px;clip:rect(0,0,0,0);overflow:hidden}.record-table tbody tr{display:grid;grid-template-columns:1fr 1fr;padding:10px 12px;gap:6px 10px;border-bottom:1px solid var(--line)}.record-table td{display:block;padding:0;border:0}.record-table td::before{content:attr(data-label);font-size:11px;color:var(--muted);display:block;margin-bottom:3px}.record-table td.name-cell,.record-table td.action-cell,.record-table td.table-empty{grid-column:1/-1}.record-table td.name-cell::before,.record-table td.action-cell::before,.record-table td.table-empty::before{display:none}.record-table td.money-cell{text-align:left}.record-table .row-buttons{justify-content:flex-start}.group-head{padding:12px}.group-summary{gap:5px 12px}.group-total{text-align:left}}
`;document.head.append(tableStyle);
function showTable(list,type,items,today,month){
 const section=el('section','record-group'),title={bill:'Faturalar',subscription:'Abonelikler',task:'Ev işleri / bakım'}[type];
 const head=el('div','group-head');const heading=el('h3','',icons[type]+' '+title+' ('+items.length+')');head.append(heading);
 const sum=arr=>money.format(arr.reduce((s,x)=>s+x.amountCents,0)/100);
 if(type!=='task'){
  const summary=el('div','group-summary');const all=rows.filter(x=>x.type===type);for(const [label,value] of [['Bu ay ödenecek',sum(all.filter(x=>!x.done&&x.due.startsWith(month)))],['Bu ay ödenen',sum(all.filter(x=>x.done&&x.completed.startsWith(month)))]]){const part=el('span','',label+': ');part.append(el('strong','',value));summary.append(part)}head.append(summary);
 }
 section.append(head);const scroll=el('div','table-scroll'),table=el('table','record-table');table.setAttribute('aria-label',title);
 const headers=type==='task'?['Kayıt','Son tarih','Durum','İşlemler']:['Kayıt','Son tarih','Durum','Tutar','İşlemler'];const thead=el('thead'),headerRow=el('tr');for(const label of headers){const th=el('th','',label);th.scope='col';headerRow.append(th)}thead.append(headerRow);table.append(thead);
 const tbody=el('tbody');if(!items.length){const tr=el('tr'),td=el('td','table-empty','Bu görünümde kayıt yok.');td.colSpan=headers.length;tr.append(td);tbody.append(tr)}
 for(const x of items){const tr=el('tr');const cell=(label,cls='')=>{const td=el('td',cls);td.dataset.label=label;tr.append(td);return td};
  const body=cell('Kayıt','name-cell');body.append(el('div','record-name',x.name));if(x.repeat!=='none')body.append(el('div','sub',repeats[x.repeat]));if(x.note)body.append(el('div','sub',x.note));
  cell('Son tarih').append(el('span','',fmtDate(x.due)));const status=cell('Durum');const d=days(x.due),b=x.done?['ok',type==='task'?'Tamamlandı':'Ödendi']:d<0?['late','Gecikti']:d===0?['soon','Bugün']:d<=7?['soon',d+' gün kaldı']:['','Bekliyor'];status.append(el('span','badge '+b[0],b[1]));if(x.done)status.append(el('div','sub',fmtDate(x.completed)));
  if(type!=='task')cell('Tutar','money-cell').append(el('strong','',money.format(x.amountCents/100)));const buttons=el('div','row-buttons');
  buttons.append(mini(x.done?'Geri al':type==='task'?'Tamamla':'Ödendi',()=>save({...x,done:!x.done,completed:!x.done?today:''})));
  if(x.done&&x.repeat!=='none'){const due=advance(x.due,x.repeat),id=x.series+'_'+due;if(!rows.some(t=>t.id===id))buttons.append(mini('Sonraki dönem',()=>{if(!validDate(due))throw Error('Sonraki dönem tarih aralığı dışında.');return save({...x,id,due,done:false,completed:''})}));}
  buttons.append(mini('Düzenle',()=>openEditor(x)),mini('Sil',()=>{if(confirm(x.name+' kaydı silinsin mi?'))return remove(x.id)},'warn'));cell('İşlemler','action-cell').append(buttons);tbody.append(tr);
 }
 table.append(tbody);scroll.append(table);section.append(scroll);if(type!=='task')section.append(el('div','group-total','Görünen toplam: '+sum(items)));list.append(section);
}
function render(){
 const today=localDate(), month=today.slice(0,7);
 $('pending').textContent=money.format(rows.filter(x=>x.type!=='task'&&!x.done&&x.due.startsWith(month)).reduce((s,x)=>s+x.amountCents,0)/100);
 $('paid').textContent=money.format(rows.filter(x=>x.type!=='task'&&x.done&&x.completed.startsWith(month)).reduce((s,x)=>s+x.amountCents,0)/100);
 $('soon').textContent=rows.filter(x=>!x.done&&days(x.due)<=7).length;
 $('dateLine').textContent=new Intl.DateTimeFormat('tr-TR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())+' · '+rows.filter(x=>!x.done).length+' bekleyen kayıt';
 const q=$('search').value.trim().toLocaleLowerCase('tr'),f=$('filter').value;
 let filtered=rows.filter(x=>(kind==='all'||x.type===kind)&&(!q||[x.name,x.note,names[x.type]].some(s=>s.toLocaleLowerCase('tr').includes(q)))&&(f==='all'||(f==='open'&&!x.done)||(f==='done'&&x.done)||(f==='late'&&!x.done&&x.due<today))).sort((a,b)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due)||a.name.localeCompare(b.name,'tr'));
 $('count').textContent='('+filtered.length+')';const list=$('list');list.replaceChildren();
 for(const type of ['bill','subscription','task'])if(kind==='all'||kind===type)showTable(list,type,filtered.filter(x=>x.type===type),today,month);
}
function openEditor(x=null){editing=x;$('editorTitle').textContent=x?'Kaydı düzenle':'Yeni kayıt';$('type').value=x?.type||'bill';$('name').value=x?.name||'';$('itemAmount').value=x?String(x.amountCents/100):'';$('due').value=x?.due||localDate();$('repeat').value=x?.repeat||'none';$('note').value=x?.note||'';adjust();$('editor').showModal()}
function adjust(){const t=$('type').value;$('amountWrap').hidden=t==='task';$('itemAmount').required=false}
$('add').onclick=()=>openEditor();$('cancel').onclick=()=>$('editor').close();$('type').onchange=adjust;
$('form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{const type=$('type').value,series=editing?.series||uuid(),due=$('due').value;
 const x={id:editing?.id||series+'_'+due,type,name:$('name').value.trim(),amountCents:type==='task'?0:Math.round(Number($('itemAmount').value||0)*100),due,repeat:$('repeat').value,note:$('note').value.trim(),done:editing?.done||false,completed:editing?.completed||'',series};await save(x);$('editor').close()}catch(err){showError(err)}finally{button.disabled=false}};
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{kind=t.dataset.type;document.querySelectorAll('.tab').forEach(b=>{b.classList.toggle('active',b===t);b.setAttribute('aria-pressed',String(b===t))});render()});$('search').oninput=render;$('filter').onchange=render;
$('export').onclick=()=>{if(user&&!ready){flag('Bulut kayıtları henüz yüklenmedi.',true);return}const a=document.createElement('a');const blob=new Blob([JSON.stringify({app:'Ev Takibim',version:1,records:rows},null,2)],{type:'application/json'});a.href=URL.createObjectURL(blob);a.download='ev-takibim-yedek-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('import').onclick=()=>$('backupFile').click();
$('backupFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>2e6)throw Error('Yedek çok büyük.');const data=JSON.parse(await f.text());if(data.app!=='Ev Takibim'||data.version!==1||!Array.isArray(data.records)||data.records.length>2000||!data.records.every(valid))throw Error('Geçerli bir Ev Takibim yedeği seçin.');checkReady();const present=new Set(rows.map(x=>x.id)),fresh=[];for(const x of data.records){if(!present.has(x.id)){fresh.push(clean(x));present.add(x.id)}}if(!fresh.length){flag('Yedekte eklenecek yeni kayıt yok.');return}if(!confirm(fresh.length+' yeni kayıt eklensin mi? Var olanlar değiştirilmez.'))return;if(user){for(let i=0;i<fresh.length;i+=400){const batch=cloud.fs.writeBatch(cloud.db);for(const x of fresh.slice(i,i+400))batch.set(ref(x.id),x);await batch.commit()}}else storeLocal([...rows,...fresh]);flag(fresh.length+' kayıt eklendi.')}catch(err){showError(err)}};
$('accountBtn').onclick=()=>$('account').showModal();$('accountClose').onclick=()=>$('account').close();$('help').onclick=()=>$('helpDialog').showModal();$('helpClose').onclick=()=>$('helpDialog').close();
function authMessage(msg){$('authError').textContent=msg}
function loginError(e){const map={'auth/invalid-credential':'E-posta veya şifre hatalı.','auth/invalid-email':'E-posta geçerli değil.','auth/email-already-in-use':'Bu e-posta zaten kayıtlı.','auth/weak-password':'En az 6 karakterli bir şifre kullanın.','auth/network-request-failed':'İnternet bağlantısını kontrol edin.'};authMessage(map[e.code]||'Giriş işlemi tamamlanamadı. '+(e.code||''))}
async function authAction(action){if(!cloud)return;authMessage('İşlem sürüyor…');try{await action();authMessage('');}catch(e){loginError(e)}}
$('login').onsubmit=e=>{e.preventDefault();authAction(()=>cloud.auth.signInWithEmailAndPassword(cloud.session,$('email').value.trim(),$('password').value))};
$('register').onclick=()=>{if($('login').reportValidity())authAction(()=>cloud.auth.createUserWithEmailAndPassword(cloud.session,$('email').value.trim(),$('password').value))};
$('reset').onclick=()=>{if(!$('email').reportValidity())return;authAction(async()=>{await cloud.auth.sendPasswordResetEmail(cloud.session,$('email').value.trim())}).then(()=>{if(!$('authError').textContent)authMessage('Şifre sıfırlama e-postası istendi.')})};
$('logout').onclick=()=>authAction(()=>cloud.auth.signOut(cloud.session));
async function connect(){const config=window.EV_FIREBASE_CONFIG;if(!config?.apiKey||!config?.projectId)return;try{
 const base='https://www.gstatic.com/firebasejs/11.10.0/';const [app,auth,fs]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);const firebase=app.initializeApp(config);cloud={auth,fs,session:auth.getAuth(firebase),db:fs.getFirestore(firebase)};$('notConfigured').hidden=true;
 auth.onAuthStateChanged(cloud.session,u=>{if(unsubscribe)unsubscribe();unsubscribe=null;user=u;ready=!u;rows=u?[]:readLocal();$('authForm').hidden=!!u;$('signedIn').hidden=!u;$('signedEmail').textContent=u?.email||'';$('accountBtn').textContent=u?'☁ Hesabım':'☁ Giriş yap';$('password').value='';modeMessage();render();if(u){unsubscribe=fs.onSnapshot(fs.collection(cloud.db,'evTakibim',u.uid,'kayitlar'),{includeMetadataChanges:true},s=>{if(user?.uid!==u.uid)return;rows=s.docs.map(d=>d.data()).filter(valid).map(clean);ready=!s.metadata.fromCache||ready;flag(s.metadata.hasPendingWrites?'Değişiklikler gönderiliyor…':s.metadata.fromCache?'Çevrimdışı: bulut doğrulanamadı.':'Bulut hesabı senkronize.');render()},e=>{ready=false;showError(e)})}});
 }catch(e){flag('Bulut bağlantısı başlatılamadı. Yerel mod kullanılabilir.',true)}}
render();connect();window.addEventListener('storage',e=>{if(e.key===KEY&&!user){rows=readLocal();render()}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
