import { backendFetch } from '@/lib/backend';
export const dynamic='force-dynamic';
async function proxy(request:Request){
  const url=new URL(request.url);
  const headers=new Headers(request.headers);
  headers.delete('host');headers.delete('content-length');
  const body=request.method==='GET'||request.method==='HEAD'?undefined:await request.arrayBuffer();
  const response=await backendFetch(url.pathname+url.search,{method:request.method,headers,body,redirect:'manual',cache:'no-store'},request);
  return new Response(response.body,{status:response.status,headers:response.headers});
}
export {proxy as GET,proxy as POST,proxy as PUT,proxy as DELETE,proxy as PATCH,proxy as HEAD};
