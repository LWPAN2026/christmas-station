const $=id=>document.getElementById(id);let token='',orders=[],busy=false;
const fields=r=>[r.person,r.drink,r.size,r.sugar,r.ice,r.adds.join('、'),r.amount];
function render(data){orders=data.orders;$('totals').textContent=`${new Set(orders.map(r=>r.person)).size} 人・${orders.length} 杯・NT$ ${orders.reduce((s,r)=>s+r.amount,0)}`;$('state').textContent=data.closed?'已截止收單':'收單中';const groups=new Map();for(const r of orders){const k=[r.drink,r.size,r.sugar,r.ice,r.adds.join('、')].filter(Boolean).join(' / ');groups.set(k,(groups.get(k)||0)+1)}$('merged').value='思宅 Si Jai｜12/24 下午\n'+[...groups].map(([k,v])=>`${k} × ${v}杯`).join('\n')+'\n共 '+orders.length+' 杯，NT$'+orders.reduce((s,r)=>s+r.amount,0);$('rows').replaceChildren(...orders.map(r=>{const tr=document.createElement('tr');for(const v of fields(r)){const td=document.createElement('td');td.textContent=v;tr.append(td)}const td=document.createElement('td'),b=document.createElement('button');b.textContent='刪除';b.type='button';b.style.background='#a33b36';b.style.width='auto';b.disabled=!r.code;b.onclick=()=>{if(confirm(`確定刪除 ${r.person} 的 ${r.drink}？無法復原。`))removeOrders(r.code,false,'刪除')};td.append(b);tr.append(td);return tr}));$('login').hidden=true;$('dashboard').hidden=false}
async function load(command='list'){if(!token||busy||deleting)return;busy=true;try{render(await rpc('christmas_admin',{p_command:command},token));$('message').textContent='更新時間：'+new Date().toLocaleTimeString('zh-TW')}catch(e){$('message').textContent=e.message+'；如登入已過期，請重新登入。';if(command==='list'){logout(false)}}finally{busy=false}}
function logout(clear=true){token='';orders=[];$('dashboard').hidden=true;$('login').hidden=false;$('rows').replaceChildren();$('merged').value='';$('totals').textContent='';if(clear)$('message').textContent='已登出'}
$('login').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{const r=await api('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('password').value});token=r.access_token;if(!token)throw Error('登入失敗');$('password').value=''}catch(e){$('message').textContent=e.message;token=''}finally{busy=false}if(token)await load()};
$('refresh').onclick=()=>load();$('close').onclick=()=>{if(confirm('確認停止收單？'))load('close')};$('open').onclick=()=>load('open');$('logout').onclick=()=>logout();$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('merged').value);$('message').textContent='已複製店家訂單'}catch(e){$('merged').select();$('message').textContent='請手動複製已選取文字'}};
function csvCell(v){let s=String(v);if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('export').onclick=()=>{const csv='\ufeff'+[['姓名','飲品','杯型','甜度','冰量','加料','金額'],...orders.map(fields)].map(r=>r.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='聖誕補給站訂單.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};setInterval(()=>{if(token&&$('clear-confirm').hidden)load()},15000);if(!configured())$('message').textContent='尚未設定 Supabase，請參考 README。';

function deleteStatus(text){$('delete-status').textContent=text;$('message').textContent=text}
let deleting=false;
async function removeOrders(code,clear,word){
 if(deleting)return;
 if(!token){deleteStatus('請重新登入管理後台。');return;}
 deleting=true; $('clear-run').disabled=true; $('clear-cancel').disabled=true; $('clear').disabled=true;
 deleteStatus('正在處理，請勿重複點擊…');
 try{
  while(busy)await new Promise(r=>setTimeout(r,100));
  if(!token)throw Error('登入已失效，請重新登入');
  busy=true;
  const n=await rpc('christmas_delete_orders',{p_code:code,p_clear:clear,p_confirm:word},token);
  $('clear-confirm').hidden=true;$('clear-word').value='';
  try{render(await rpc('christmas_admin',{p_command:'list'},token));deleteStatus(`已刪除 ${n} 筆訂單。`)}catch(e){deleteStatus(`已刪除 ${n} 筆訂單，但統計更新失敗：${e.message}`)}
 }catch(e){deleteStatus('刪除未確認：'+e.message+'。請檢查資料庫 SQL 是否已更新，並重新整理統計。')}
 finally{busy=false;deleting=false;$('clear').disabled=false;$('clear-cancel').disabled=false;$('clear-run').disabled=$('clear-word').value.trim()!=='清空'}
}
$('clear').onclick=()=>{if(deleting)return;$('clear-word').value='';$('clear-run').disabled=true;$('clear-confirm').hidden=false;deleteStatus('');$('clear-word').focus()};
$('clear-word').oninput=()=>{$('clear-run').disabled=deleting||$('clear-word').value.trim()!=='清空'};
$('clear-cancel').onclick=()=>{$('clear-confirm').hidden=true;$('clear-word').value='';$('clear-run').disabled=true;deleteStatus('已取消清空')};
$('clear-run').onclick=()=>{if($('clear-word').value.trim()==='清空')removeOrders(null,true,'清空')};
