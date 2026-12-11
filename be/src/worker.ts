import { Hono } from 'hono';
import { z, ZodError } from 'zod';
import type { D1Database } from '@cloudflare/workers-types';
import { provinceSchema, photoSchema, placeInputSchema, searchQuerySchema, type PlaceRecord, type Photo } from './domain/schemas.js';
import { D1PlaceRepository } from './repositories/d1PlaceRepository.js';
import { LocalPlaceProvider } from './providers/localPlaceProvider.js';
import { GooglePlacesProvider } from './providers/googlePlacesProvider.js';
import { ProviderError } from './providers/PlaceProvider.js';
import { buildPlan, planQuerySchema, PlanError } from './services/planner.js';
import { searchPlaces, extractProvince, CHEAP_MAX_VND, DEFAULT_RADIUS_KM, type Taxonomy } from './services/search.js';
import { suggestLocations } from './services/suggest.js';
import { coarsen, COARSE_PRECISION_KM } from './lib/geo.js';
import { slugify } from './lib/text.js';
import { checkPassword, createSessionToken, verifySessionToken, sessionCookie, clearSessionCookie, ADMIN_COOKIE, CSRF_HEADER } from './auth/adminAuth.js';
import provincesData from '../data/provinces.json' with { type: 'json' };
import taxonomyData from '../data/taxonomy.json' with { type: 'json' };
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';

type Limiter = { limit(input:{key:string}): Promise<{success:boolean}> };
export interface Bindings {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  ENABLE_GOOGLE?: string;
  GOOGLE_PLACES_API_KEY?: string;
  PUBLIC_LIMIT: Limiter;
  LOGIN_LIMIT: Limiter;
  GOOGLE_LIMIT: Limiter;
  PHOTO_LIMIT: Limiter;
}
const provinces = z.array(provinceSchema).parse(provincesData.provinces);
const taxonomy = taxonomyData as Taxonomy;
const app = new Hono<{Bindings:Bindings}>();
app.use('*', secureHeaders());
app.use('*', bodyLimit({maxSize:50*1024,onError:c=>c.json({error:'BODY_TOO_LARGE'},413)}));
app.use('*',async(c,next)=>{
  // Never log coordinates, cookies or query strings.
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control','private, no-store');
});
const limited = (name:'PUBLIC_LIMIT'|'LOGIN_LIMIT'|'GOOGLE_LIMIT'|'PHOTO_LIMIT') => async(c:import('hono').Context<{Bindings:Bindings}>,next:import('hono').Next)=>{
  // API has no public route; Cloudflare's trusted client IP is forwarded by the web Worker.
  const key = c.req.header('cf-connecting-ip') || 'unknown';
  if (!(await c.env[name].limit({key})).success) return c.json({error:'RATE_LIMITED',message:'Bạn thao tác quá nhanh.'},429);
  await next();
};
app.use('/api/places/*',limited('PUBLIC_LIMIT'));
app.use('/api/plan',limited('PUBLIC_LIMIT'));
app.use('/api/suggest',limited('PUBLIC_LIMIT'));
app.use('/api/google/places/*',limited('GOOGLE_LIMIT'));
app.use('/api/google/photo',limited('PHOTO_LIMIT'));
app.post('/api/admin/session',limited('LOGIN_LIMIT'));

async function data(env:Bindings) {
  const repo = new D1PlaceRepository(env.DB);
  const {results} = await env.DB.prepare('SELECT place_id,body FROM place_photos').all<{place_id:string;body:string}>();
  const photos:Record<string,Photo> = {};
  for (const row of results) photos[row.place_id] = photoSchema.parse(JSON.parse(row.body));
  const ctx = {provinces,taxonomy,photos};
  const provider = new LocalPlaceProvider(repo,()=>ctx);
  const google = env.ENABLE_GOOGLE === 'true' && env.GOOGLE_PLACES_API_KEY
    ? new GooglePlacesProvider({apiKey:env.GOOGLE_PLACES_API_KEY,provinces:()=>provinces,taxonomy:()=>taxonomy}) : undefined;
  return {repo,ctx,provider,google};
}
const slug = z.string().regex(/^[A-Za-z0-9_-]{2,320}$/);
const cached = 'public, max-age=60';
app.get('/api/health',async c=>{await c.env.DB.prepare('SELECT 1 FROM places LIMIT 1').all();return c.json({ok:true});});
app.get('/api/meta',async c=>{
  const {provider,google}=await data(c.env);
  return c.json({categories:taxonomy.categories,tags:taxonomy.tags,provider:provider.info,googleSearchAvailable:!!google,cheapMaxVnd:CHEAP_MAX_VND,defaultRadiusKm:DEFAULT_RADIUS_KM});
});
async function provinceList(env:Bindings) {
  const {repo,ctx}=await data(env);
  const counts=await repo.countByProvince();
  const records=await repo.scoped({published:true});
  return provinces.map(p=>{
    const byCategory=counts[p.slug]??{};
    const cover=records.find(r=>r.provinceSlug===p.slug&&ctx.photos[r.id]?.match==='place');
    const ph=cover&&ctx.photos[cover.id];
    return {...p,byCategory,placeCount:Object.values(byCategory).reduce((a,b)=>a+(b??0),0),
      coverPhoto:ph?{url:ph.thumbUrl,pageUrl:ph.pageUrl,author:ph.author,license:ph.license,licenseUrl:ph.licenseUrl,match:ph.match,source:ph.source}:null};
  });
}
app.get('/api/provinces',async c=>{c.header('Cache-Control',cached);return c.json({items:await provinceList(c.env)});});
app.get('/api/provinces/:slug',async c=>{
  const p=(await provinceList(c.env)).find(x=>x.slug===c.req.param('slug'));
  return p?c.json(p):c.json({error:'NOT_FOUND',message:'Không tìm thấy tỉnh/thành'},404);
});
async function search(env:Bindings, input:unknown) {
  const q=searchQuerySchema.parse(input);
  const {repo,ctx,provider}=await data(env);
  const province=q.province??(q.q?extractProvince(q.q,provinces).province:undefined);
  const near=q.near?{...coarsen(q.near.lat,q.near.lng),radiusKm:(q.radius??DEFAULT_RADIUS_KM)+COARSE_PRECISION_KM}:undefined;
  const records=await repo.scoped({published:true,province,categories:q.category,near});
  return {...searchPlaces(records,q,ctx),provider:provider.info};
}
app.get('/api/places/search',async c=>{if(!c.req.query('near')) c.header('Cache-Control',cached);return c.json(await search(c.env,c.req.query()));});
app.get('/api/provinces/:slug/places',async c=>{
  const province=c.req.param('slug');
  if(!provinces.some(p=>p.slug===province)) return c.json({error:'NOT_FOUND'},404);
  return c.json(await search(c.env,{...c.req.query(),province}));
});
app.get('/api/places/:slug',async c=>{
  const {provider}=await data(c.env);
  const p=await provider.getBySlug(slug.parse(c.req.param('slug')));
  return p?c.json({place:p,provider:provider.info}):c.json({error:'NOT_FOUND',message:'Không tìm thấy địa điểm'},404);
});
app.get('/api/plan',async c=>{
  const q=planQuerySchema.parse(c.req.query());
  const {repo,ctx,provider}=await data(c.env);
  const province=!q.from&&!q.near?q.province:undefined;
  const records=await repo.scoped({published:true,province});
  return c.json({plan:buildPlan(records,q,ctx),provider:provider.info});
});
app.get('/api/suggest',async c=>{
  const q=z.string().trim().min(1).max(60).parse(c.req.query('q'));
  const repo=new D1PlaceRepository(c.env.DB);
  return c.json({items:suggestLocations(q,await repo.scoped({published:true}),provinces)});
});
app.get('/api/photos',async c=>{
  const slugs=z.string().max(400).parse(c.req.query('slugs')??'').split(',').filter(Boolean).slice(0,20);
  const {repo,ctx}=await data(c.env);
  const photos:Record<string,unknown>={};
  for(const s of slugs){const p=await repo.findBySlug(s);const ph=p?.publicationStatus==='published'?ctx.photos[p.id]:undefined;
    if(ph)photos[s]={url:ph.thumbUrl,pageUrl:ph.pageUrl,author:ph.author,license:ph.license};}
  return c.json({photos});
});
app.get('/api/google/places/search',async c=>{
  const {google}=await data(c.env);
  if(!google)return c.json({error:'NOT_CONFIGURED',message:'Google Places chưa bật.'},503);
  const q=searchQuerySchema.parse(c.req.query());
  if(!q.q&&!q.province&&!q.category?.length)return c.json({error:'VALIDATION',message:'Hãy nhập tên, tỉnh hoặc danh mục.'},400);
  return c.json({...await google.search({...q,page:1,limit:Math.min(q.limit,20)}),provider:google.info});
});
app.get('/api/google/photo',async c=>{
  const {google}=await data(c.env);
  if(!google)return c.json({error:'NOT_CONFIGURED'},503);
  return c.redirect(await google.photoUri(z.string().max(1500).parse(c.req.query('name')),480),302);
});
const enabled=(env:Bindings)=>!!(env.ADMIN_PASSWORD&&env.ADMIN_PASSWORD.length>=12&&env.ADMIN_SESSION_SECRET&&env.ADMIN_SESSION_SECRET.length>=32);
function token(cookie:string|undefined) {
  try{return decodeURIComponent((cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith(ADMIN_COOKIE+'='))?.slice(ADMIN_COOKIE.length+1)??'');}catch{return undefined;}
}
const authenticated=(env:Bindings,cookie:string|undefined)=>enabled(env)&&verifySessionToken(token(cookie),env.ADMIN_SESSION_SECRET!);
app.get('/api/admin/session',c=>c.json({enabled:enabled(c.env),authenticated:authenticated(c.env,c.req.header('cookie'))}));
app.post('/api/admin/session',async c=>{
  if(!enabled(c.env))return c.json({error:'ADMIN_DISABLED'},503);
  if(c.req.header(CSRF_HEADER)!=='1')return c.json({error:'CSRF'},403);
  const body=await c.req.json<{password?:unknown}>();
  if(!checkPassword(body?.password,c.env.ADMIN_PASSWORD!))return c.json({error:'INVALID_CREDENTIALS',message:'Mật khẩu không đúng.'},401);
  c.header('Set-Cookie',sessionCookie(createSessionToken(c.env.ADMIN_SESSION_SECRET!),true));return c.json({authenticated:true});
});
app.delete('/api/admin/session',c=>{
  if(c.req.header(CSRF_HEADER)!=='1')return c.json({error:'CSRF'},403);
  c.header('Set-Cookie',clearSessionCookie+'; Secure');return c.json({authenticated:false});
});
app.use('/api/admin/places',adminGuard);
app.use('/api/admin/places/*',adminGuard);
async function adminGuard(c:import('hono').Context<{Bindings:Bindings}>,next:import('hono').Next){
  if(!enabled(c.env))return c.json({error:'ADMIN_DISABLED'},503);
  if(!authenticated(c.env,c.req.header('cookie')))return c.json({error:'UNAUTHORIZED'},401);
  if(c.req.method!=='GET'&&c.req.header(CSRF_HEADER)!=='1')return c.json({error:'CSRF'},403);
  await next();
}
app.get('/api/admin/places',async c=>{
  const items=(await new D1PlaceRepository(c.env.DB).list()).map(({id,slug,name,category,provinceSlug,publicationStatus,verificationStatus,isDemo,updatedAt})=>({id,slug,name,category,provinceSlug,publicationStatus,verificationStatus,isDemo,updatedAt})).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  return c.json({items});
});
app.get('/api/admin/places/:id',async c=>{
  const p=await new D1PlaceRepository(c.env.DB).findById(c.req.param('id'));
  return p?c.json({place:p}):c.json({error:'NOT_FOUND'},404);
});
async function record(repo:D1PlaceRepository,body:unknown,old?:PlaceRecord) {
  const input=placeInputSchema.parse(body);
  if(!provinces.some(p=>p.slug===input.provinceSlug))throw new ZodError([{code:'custom',path:['provinceSlug'],message:'Tỉnh/thành không tồn tại'}]);
  if(input.tags.some(t=>!(t in taxonomy.tags)))throw new ZodError([{code:'custom',path:['tags'],message:'Thẻ không hợp lệ'}]);
  let s=input.slug??old?.slug??slugify(input.name);
  const taken=await repo.findBySlug(s);
  if(taken&&taken.id!==old?.id){
    if(input.slug)throw new ZodError([{code:'custom',path:['slug'],message:'Slug đã được dùng'}]);
    s=s.slice(0,70).replace(/-$/,'')+'-'+crypto.randomUUID().slice(0,8);
  }
  const now=new Date().toISOString();
  return {...input,slug:s,id:old?.id??crypto.randomUUID(),osmHint:old?.osmHint??null,createdAt:old?.createdAt??now,updatedAt:now};
}
app.post('/api/admin/places',async c=>{
  const repo=new D1PlaceRepository(c.env.DB);
  return c.json({place:await repo.create(await record(repo,await c.req.json()))},201);
});
app.put('/api/admin/places/:id',async c=>{
  const repo=new D1PlaceRepository(c.env.DB),id=c.req.param('id'),old=await repo.findById(id);
  if(!old)return c.json({error:'NOT_FOUND'},404);
  return c.json({place:await repo.update(id,await record(repo,await c.req.json(),old))});
});
app.delete('/api/admin/places/:id',async c=>(await new D1PlaceRepository(c.env.DB).delete(c.req.param('id')))?c.body(null,204):c.json({error:'NOT_FOUND'},404));
app.notFound(c=>c.json({error:'NOT_FOUND',message:'Không có endpoint này'},404));
app.onError((e,c)=>{
  c.header('Cache-Control','private, no-store');
  if(e instanceof ZodError)return c.json({error:'VALIDATION',message:'Dữ liệu không hợp lệ',issues:e.issues.map(i=>({path:i.path,message:i.message}))},400);
  if(e instanceof SyntaxError)return c.json({error:'BAD_JSON',message:'JSON không hợp lệ'},400);
  if(e instanceof PlanError||e instanceof ProviderError)return new Response(JSON.stringify({error:'PROVIDER_OR_PLAN',message:e.message}),{status:e.status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});
  if(/UNIQUE constraint failed/i.test(e.message))return c.json({error:'CONFLICT',message:'Địa điểm đã tồn tại'},409);
  console.error('Worker request failed',e.name);
  return c.json({error:'INTERNAL',message:'Lỗi máy chủ, vui lòng thử lại.'},500);
});
export default app;
