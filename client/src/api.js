export async function api(path,options={}){
 const method=options.method||'GET';
 const res=await fetch('/api'+path,{credentials:'same-origin',headers:{'Content-Type':'application/json'},...options,body:['GET','HEAD'].includes(method)?undefined:JSON.stringify(options.body??{})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok){const error=Error(data.error||'Unable to connect. Please try again.');error.status=res.status;throw error}
 return data;
}
