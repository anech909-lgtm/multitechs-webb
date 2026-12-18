import {randomUUID, createHash} from 'node:crypto';
import {countryCodes} from '../mts-v8-countries.mjs';
const regions=new Intl.DisplayNames(['en'],{type:'region'});
const countryNames=new Set(countryCodes.map(c=>regions.of(c)));

const RECIPIENT='info@multitechssolutions.com';
const limits={name:150,email:254,company:180,phone:80,website:254,country:120,service:130,timeline:80,budget:80,partnership_model:140,engagement:100,requirements:5000};
const labels={name:'Full name',email:'Work email',company:'Organisation',phone:'Telephone',website:'Website',country:'Country or region',service:'Service',timeline:'Preferred start',budget:'Indicative budget',partnership_model:'Partnership model',engagement:'Expected relationship',requirements:'Requirements'};
const cap=24*1024;
const hits=new Map(),recent=new Map();
const hash=value=>createHash('sha256').update(value).digest('hex');
const err=(message,status=422)=>({ok:false,message,status});
const emailValid=s=>/^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(s);
const safeLine=s=>s.replace(/[\u0000-\u001f\u007f]/g,' ').trim();
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function prune(map,now){for(const [k,v] of map)if(v.expires<now)map.delete(k)}
function response(request,result){
 const status=result.status||200;
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 if((request.headers.get('accept')||'').includes('application/json')){
  const {status:_,...payload}=result;
  return Response.json(payload,{status,headers});
 }
 const link=result.kind==='partnership'?'/partnerships/#application':'/contact/#enquiry';
 if(result.ok)return new Response(null,{status:303,headers:{...headers,Location:'/thank-you/'}});
 return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Enquiry status | Multi Techs Solutions</title><link rel="stylesheet" href="/mts-v5-design.css"><link rel="stylesheet" href="/mts-v7-polish.css"></head><body><main class="wrap" style="padding:60px 0"><h1>We could not confirm your enquiry.</h1><p>'+escape(result.message)+'</p><p><a class="btn" href="'+link+'">Return to form</a></p><p>Email <a href="mailto:'+RECIPIENT+'">'+RECIPIENT+'</a> or call <a href="tel:+923146397153">+92 314 6397153</a>.</p></main></body></html>',{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}
export function validate(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return err('Invalid form data.');
 const kind=raw.kind;if(kind!=='contact'&&kind!=='partnership')return err('Please select a valid enquiry type.');
 if(raw._honey)return err('Please complete the form manually.');
 if(raw.privacy_acknowledged!=='yes')return err('Please acknowledge the privacy notice.');
 const keys=kind==='partnership'?['name','email','company','phone','website','country','partnership_model','engagement','requirements']:['name','email','company','phone','website','country','service','timeline','budget','requirements'];
 const required=kind==='partnership'?['name','email','company','country','partnership_model','engagement','requirements']:['name','email','company','country','service','requirements'];
 const data={};
 for(const key of keys){const value=raw[key]??'';if(typeof value!=='string'||value.length>limits[key])return err('Please check the '+labels[key].toLowerCase()+' field.');data[key]=key==='requirements'?value.replace(/\u0000/g,'').trim():safeLine(value)}
 for(const key of required)if(!data[key])return err('Please provide '+labels[key].toLowerCase()+'.');
 if(!countryNames.has(data.country))return err('Please select a valid country or region.');
 if(data.requirements.length<15)return err('Please provide at least 15 characters describing your requirement.');
 if(!emailValid(data.email))return err('Please enter a valid work email address.');
 if(data.website){try{const u=new URL(data.website);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error()}catch{return err('Please enter a website URL beginning with https:// or http://.')}}
 return {ok:true,kind,data};
}
async function smtpSend({kind,data,reference}){
 const {MTS_SMTP_HOST:host,MTS_SMTP_PORT:portString,MTS_SMTP_USER:user,MTS_SMTP_PASSWORD:pass}=process.env;
 const port=Number(portString||465);
 if(!host||!user||!pass||![465,587].includes(port)||!emailValid(user))throw Object.assign(new Error('Configured mail service unavailable'),{code:'CONFIG'});
 const nodemailer=(await import('nodemailer')).default;
 const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port===587,auth:{user,pass},tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},connectionTimeout:8000,greetingTimeout:7000,socketTimeout:12000,disableFileAccess:true,disableUrlAccess:true});
 const subject='['+reference+'] '+(kind==='partnership'?'Partnership application':'Project enquiry')+' | Multi Techs Solutions';
 try{
  const info=await transport.sendMail({from:{name:'Multi Techs Solutions Website',address:user},to:RECIPIENT,replyTo:data.email,subject,text:subject+'\n\n'+Object.entries(data).filter(([,v])=>v).map(([k,v])=>labels[k]+': '+v).join('\n\n'),signal:AbortSignal.timeout(19000)});
  if(!info.accepted?.some(x=>String(x).toLowerCase()===RECIPIENT))throw Object.assign(new Error('Mail recipient was not accepted'),{code:'RECIPIENT'});
  return true;
 }finally{transport.close()}
}
const smtpConfigured=()=>Boolean(process.env.MTS_SMTP_HOST&&process.env.MTS_SMTP_USER&&process.env.MTS_SMTP_PASSWORD);
async function storeEnquiry(record){
 const token=process.env.MTS_ENQUIRIES_READ_WRITE_TOKEN;
 if(!token)throw Object.assign(new Error('Private inbox not configured'),{code:'STORE_CONFIG'});
 const {put,head}=await import('@vercel/blob');
 const prefix=process.env.VERCEL_ENV==='production'?'enquiries':'qa-preview';
 const path=prefix+'/'+record.kind+'/'+record.reference+'.json';
 try{
  await put(path,JSON.stringify(record,null,2),{access:'private',token,contentType:'application/json',addRandomSuffix:false,allowOverwrite:false,abortSignal:AbortSignal.timeout(10000)});
  return {stored:true,already:false};
 }catch(error){
  // A duplicate or uncertain response can only be accepted if the original object exists.
  try{await head(path,{token,abortSignal:AbortSignal.timeout(4000)});return {stored:true,already:true}}
  catch{throw Object.assign(new Error('Private inbox could not confirm storage'),{code:'STORE_UNCONFIRMED'})}
 }
}
export async function handle(request,{store=storeEnquiry,send=smtpSend,mailEnabled=smtpConfigured()}={}){
 if(request.method!=='POST')return response(request,err('This endpoint accepts enquiries submitted through the website.',405));
 let requestURL;try{requestURL=new URL(request.url);const origin=new URL(request.headers.get('origin')||request.headers.get('referer')||'');if(origin.origin!==requestURL.origin)return response(request,err('Please submit the form from our website.',403))}catch{return response(request,err('Please submit the form from our website.',403))}
 if(Number(request.headers.get('content-length')||0)>cap)return response(request,err('The enquiry is too long.',413));
 const now=Date.now();prune(hits,now);prune(recent,now);
 const ip=hash((request.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim());
 const hit=hits.get(ip)||{count:0,expires:now+10*60*1000};hit.count++;hits.set(ip,hit);
 if(hit.count>12)return response(request,err('Too many attempts. Please wait or contact us directly.',429));
 let raw;
 try{
  const type=(request.headers.get('content-type')||'').split(';')[0].trim();
  if(type!=='application/x-www-form-urlencoded'&&type!=='application/json')return response(request,err('Unsupported form format.',415));
  const reader=request.body?.getReader();if(!reader)throw Error('Missing body');let length=0,parts=[];
  for(;;){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>cap){await reader.cancel();return response(request,err('The enquiry is too long.',413))}parts.push(Buffer.from(value))}
  const body=Buffer.concat(parts).toString('utf8');
  raw=type==='application/json'?JSON.parse(body):Object.fromEntries(new URLSearchParams(body));
 }catch{return response(request,err('Please check your form data.'))}
 const verified=validate(raw);if(!verified.ok)return response(request,{...verified,kind:raw?.kind});
 const supplied=typeof raw.request_id==='string'&&/^[a-f0-9-]{36}$/i.test(raw.request_id)?raw.request_id:randomUUID();
 const key=hash(verified.kind+'\0'+supplied+'\0'+JSON.stringify(verified.data));
 const reference='MTS-'+key.slice(0,20).toUpperCase();
 const previous=recent.get(key);
 if(previous?.state==='accepted')return response(request,{ok:true,reference,status:200,kind:verified.kind});
 if(previous?.state==='sending')return response(request,{...err('Your earlier request is still being processed. Please wait briefly before trying again.',409),kind:verified.kind});
 recent.set(key,{state:'sending',reference,expires:now+10*60*1000});
 const record={kind:verified.kind,data:verified.data,reference,receivedAt:new Date().toISOString(),privacyAcknowledged:true,mailNotification:mailEnabled?'optional-notification':'not-configured'};
 let saved=false,already=false,mailed=false;
 try{const r=await store(record);saved=r?.stored===true;already=r?.already===true}catch(error){console.error('MTS private inbox',reference,error?.code==='STORE_CONFIG'?'STORE_CONFIG':'STORE_FAILED')}
 if(mailEnabled&&saved&&!already){
  try{mailed=await send(record)===true}catch{console.error('MTS optional email notification',reference,'NOT_CONFIRMED')}
 }
 if(saved){
  recent.set(key,{state:'accepted',reference,expires:now+10*60*1000});
  return response(request,{ok:true,reference,status:200,kind:verified.kind,emailNotification:mailed?'accepted':'not-confirmed'});
 }
 recent.delete(key);
 return response(request,{...err('We could not confirm receipt. Your details remain in the form. You may retry or contact us directly. Reference: '+reference+'.',503),kind:verified.kind});
}
export default {fetch:request=>handle(request)};
