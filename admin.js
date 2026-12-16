function qrImageSource(value){
 if(typeof value!=='string')return '';
 let raw=value.trim();
 if(/^data:image\/svg\+xml(?:;[^,]*)?,/i.test(raw)){
   const comma=raw.indexOf(',');const meta=raw.slice(0,comma);raw=raw.slice(comma+1);
   try{if(/;base64$/i.test(meta))raw=new TextDecoder().decode(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)));else if(!raw.trim().startsWith('<'))raw=decodeURIComponent(raw);}catch{return '';}
 }
 raw=raw.trim();
 const doc=new DOMParser().parseFromString(raw,'image/svg+xml');
 if(doc.documentElement.localName!=='svg'||doc.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||doc.querySelector('parsererror'))return '';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(raw);
}
document.documentElement.lang='th';
const $=id=>document.getElementById(id);let token='',orders=[],busy=false, factorId='',lastActivity=0,sessionStart=0,sessionGeneration=0;
const fields=r=>[r.person,r.drink,r.size,r.sugar,r.ice,r.adds.join('、'),r.amount];
function render(data){orders=data.orders;const labels={attempt:'送單請求',rate_limited:'頻率限制',captcha_failed:'驗證失敗',invalid:'無效請求',duplicate:'疑似重複',accepted:'接受的請求（含重試）',backend_error:'後端拒絕或異常'};$('security-counts').textContent=Object.entries(labels).map(([k,v])=>v+'：'+(data.security?.[k]||0)).join('\n');$('audit-log').textContent=(data.audit||[]).map(r=>new Date(r.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'｜'+({clear:'清空',delete:'刪除',open:'開放',close:'截止',retention_cleanup:'到期清理'}[r.action]||'操作')+'｜'+r.affected+' 筆').join('\n')||'尚無紀錄';$('totals').textContent=`${new Set(orders.map(r=>r.person)).size} 人・${orders.length} 杯・NT$ ${orders.reduce((s,r)=>s+r.amount,0)}`;$('state').textContent=data.closed?'已截止收單':'收單中';const groups=new Map();for(const r of orders){const k=[r.drink,r.size,r.sugar,r.ice,r.adds.join('、')].filter(Boolean).join(' / ');groups.set(k,(groups.get(k)||0)+1)}$('merged').value='思宅 Si Jai｜12/24 14:00左右\n'+[...groups].map(([k,v])=>`${k} × ${v}杯`).join('\n')+'\n共 '+orders.length+' 杯，NT$'+orders.reduce((s,r)=>s+r.amount,0);$('rows').replaceChildren(...orders.map(r=>{const tr=document.createElement('tr');for(const v of fields(r)){const td=document.createElement('td');td.textContent=v;tr.append(td)}const td=document.createElement('td'),b=document.createElement('button');b.textContent='刪除';b.type='button';b.className='danger';b.disabled=!r.code;b.onclick=()=>{if(confirm(`確定刪除 ${r.person} 的 ${r.drink}？無法復原。`))removeOrders(r.code,false,'刪除')};td.append(b);tr.append(td);return tr}));document.documentElement.lang='zh-Hant';$('login').hidden=true;$('mfa').hidden=true;$('dashboard').hidden=false}
async function load(command='list'){if(!token||busy||deleting||!sessionStart)return;busy=true;const generation=sessionGeneration;try{const data=await rpc('christmas_admin_v26',{p_command:command},token);if(generation!==sessionGeneration)return;render(data);$('message').textContent='更新時間：'+new Date().toLocaleTimeString('zh-TW')}catch(e){if(generation===sessionGeneration){$('message').textContent='無法取得管理資料，請重新登入。';if(e.status===401||e.status===403)logout(false)}}finally{busy=false}}
function logout(clear=true){const old=token;sessionGeneration++;token='';factorId='';sessionStart=0;orders=[];$('dashboard').hidden=true;$('mfa').hidden=true;$('mfa-setup').hidden=true;$('mfa-secret').textContent='';$('mfa-qr').removeAttribute('src');$('otp').value='';$('password').value='';$('login').hidden=false;$('rows').replaceChildren();$('merged').value='';$('totals').textContent='';$('security-counts').textContent='';$('audit-log').textContent='';document.documentElement.lang='th';if(clear)$('message').textContent='ออกจากระบบแล้ว';if(old)api('/auth/v1/logout?scope=local',{},old).catch(()=>{})}
$('login').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;$('login-button').disabled=true;$('login-button').textContent='กำลังเข้าสู่ระบบ';$('message').textContent='';try{const r=await api('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('password').value});token=r.access_token;if(!token||!await rpc('christmas_admin_check_v26',{},token))throw Error();$('password').value='';lastActivity=Date.now();const user=await api('/auth/v1/user',null,token,'GET');const factor=(user.factors||[]).find(x=>x.factor_type==='totp'&&x.status==='verified');if(factor){factorId=factor.id;$('mfa-setup').hidden=true}else{const result=await api('/auth/v1/factors',{factor_type:'totp',friendly_name:'Christmas Station '+Date.now(),issuer:'Christmas Station'},token);factorId=result.id;if(!result.totp?.secret)throw Error();$('mfa-secret').textContent=result.totp.secret;const qr=qrImageSource(result.totp.qr_code);const img=$('mfa-qr');img.removeAttribute('src');img.hidden=!qr;img.onerror=()=>{img.hidden=true;};if(qr)img.src=qr;$('mfa-setup').hidden=false}if(!factorId)throw Error();$('login').hidden=true;$('mfa').hidden=false;$('otp').focus()}catch{logout(false);$('message').textContent='เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบข้อมูลและลองใหม่อีกครั้ง'}finally{busy=false;$('login-button').disabled=false;$('login-button').textContent='เข้าสู่ระบบ'}};
$('mfa-form').onsubmit=async e=>{e.preventDefault();if(busy||!token||!factorId)return;busy=true;$('mfa-verify').disabled=true;$('message').textContent='กำลังยืนยันตัวตน';let success=false;try{const challenge=await api('/auth/v1/factors/'+encodeURIComponent(factorId)+'/challenge',{},token);const r=await api('/auth/v1/factors/'+encodeURIComponent(factorId)+'/verify',{challenge_id:challenge.id,code:$('otp').value.trim()},token);if(!r.access_token)throw Error();token=r.access_token;const data=await rpc('christmas_admin_v26',{p_command:'list'},token);sessionStart=lastActivity=Date.now();$('mfa-secret').textContent='';$('mfa-qr').removeAttribute('src');$('otp').value='';render(data);$('message').textContent='';success=true}catch{$('message').textContent='ยืนยันไม่สำเร็จ กรุณาตรวจสอบรหัสและลองใหม่อีกครั้ง';$('otp').value=''}finally{busy=false;$('mfa-verify').disabled=false}if(success)await load()};
$('mfa-cancel').onclick=()=>{if(!busy)logout()};
for(const ev of ['pointerdown','keydown','touchstart'])document.addEventListener(ev,()=>{if(token)lastActivity=Date.now()},{passive:true});setInterval(()=>{if(token&&!busy&&!deleting&&(Date.now()-lastActivity>15*60000||(sessionStart&&Date.now()-sessionStart>55*60000)))logout()},10000);
$('refresh').onclick=()=>load();$('close').onclick=()=>{if(confirm('確認停止收單？'))load('close')};$('open').onclick=()=>load('open');$('logout').onclick=()=>{if(!busy&&!deleting)logout()};$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('merged').value);$('message').textContent='已複製店家訂單'}catch(e){$('merged').select();$('message').textContent='請手動複製已選取文字'}};
function csvCell(v){if(typeof v==='number'&&Number.isFinite(v))return String(v);let s=String(v).replace(/[\u0000-\u001f\u007f-\u009f]/g,' ');return '"'+("'"+s).replaceAll('"','""')+'"'}
$('export').onclick=()=>{const csv='\ufeff'+[['姓名','飲品','杯型','甜度','冰量','加料','金額'],...orders.map(fields)].map(r=>r.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='聖誕補給站訂單.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};setInterval(()=>{if(token&&$('clear-confirm').hidden)load()},15000);if(!configured())$('message').textContent='ยังไม่ได้ตั้งค่า Supabase';

function deleteStatus(text){$('delete-status').textContent=text;$('message').textContent=text}
let deleting=false;
async function removeOrders(code,clear,word){
 if(deleting)return;
 if(!token){deleteStatus('請重新登入。');return;}
 deleting=true; $('clear-run').disabled=true; $('clear-cancel').disabled=true; $('clear').disabled=true;
 deleteStatus('正在處理，請勿重複點擊…');
 try{
  while(busy)await new Promise(r=>setTimeout(r,100));
  if(!token)throw Error('登入已失效，請重新登入');
  busy=true;
  const n=await rpc('christmas_delete_v26',{p_code:code,p_clear:clear,p_confirm:word},token);
  $('clear-confirm').hidden=true;$('clear-word').value='';
  try{render(await rpc('christmas_admin_v26',{p_command:'list'},token));deleteStatus(`已刪除 ${n} 筆訂單。`)}catch(e){deleteStatus(`已刪除 ${n} 筆訂單，但統計更新失敗，請重新整理。`)}
 }catch(e){deleteStatus('刪除未確認，請重新整理統計；必要時重新登入。')}
 finally{busy=false;deleting=false;$('clear').disabled=false;$('clear-cancel').disabled=false;$('clear-run').disabled=$('clear-word').value.trim()!=='清空'}
}
$('clear').onclick=()=>{if(deleting)return;$('clear-word').value='';$('clear-run').disabled=true;$('clear-confirm').hidden=false;deleteStatus('');$('clear-word').focus()};
$('clear-word').oninput=()=>{$('clear-run').disabled=deleting||$('clear-word').value.trim()!=='清空'};
$('clear-cancel').onclick=()=>{$('clear-confirm').hidden=true;$('clear-word').value='';$('clear-run').disabled=true;deleteStatus('已取消清空')};
$('clear-run').onclick=()=>{if($('clear-word').value.trim()==='清空')removeOrders(null,true,'清空')};
