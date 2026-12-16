const configured=()=>/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(SUPABASE_URL)&&SUPABASE_KEY.startsWith('sb_publishable_');
const siteReady=()=>configured()&&typeof TURNSTILE_SITE_KEY==='string'&&TURNSTILE_SITE_KEY.length>10&&!TURNSTILE_SITE_KEY.startsWith('REPLACE_');
class RequestError extends Error{constructor(status,code='unavailable'){super('服務暫時無法使用');this.status=status;this.code=code}}
async function api(path,body,token,method='POST'){
 if(!configured())throw new RequestError(0);const headers={'apikey':SUPABASE_KEY,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;
 let r;try{r=await fetch(SUPABASE_URL.replace(/\/$/,'')+path,{method,headers,body:method==='GET'?undefined:JSON.stringify(body??{}),cache:'no-store',signal:AbortSignal.timeout(20000)})}catch(e){throw new RequestError(0)}
 const data=await r.json().catch(()=>null);if(!r.ok)throw new RequestError(r.status,typeof data?.code==='string'?data.code:'unavailable');return data;
}
const rpc=(name,body={},token)=>api('/rest/v1/rpc/'+name,body,token);
