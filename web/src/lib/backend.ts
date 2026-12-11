import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { backendUrl } from '@/config/env';

type ApiBinding = { fetch(request:Request):Promise<Response> };
export async function backendFetch(path:string, init?:RequestInit, incoming?:Request):Promise<Response>{
  let service:ApiBinding|undefined;
  try {
    const {env}=getCloudflareContext();
    service=(env as unknown as {API?:ApiBinding}).API;
  } catch { /* Ordinary next dev uses local backend. */ }
  const headers=new Headers(init?.headers);
  if(incoming){
    const ip=incoming.headers.get('cf-connecting-ip');
    headers.delete('host');headers.delete('content-length');
    if(ip)headers.set('cf-connecting-ip',ip);
  }
  if(service)return service.fetch(new Request('https://didaudi-api.internal'+path,{...init,headers}));
  return fetch(backendUrl()+path,{...init,headers});
}
