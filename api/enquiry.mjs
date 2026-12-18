import {randomUUID, createHash} from 'node:crypto';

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
 const required=kind==='partnership'?['name','email','company','country','partnership_model','engagement','requirements']:['name','email','company','service','requirements'];
 const data={};
 for(const key of keys){const value=raw[key]??'';if(typeof value!=='string'||value.length>limits[key])return err('Please check the '+labels[key].toLowerCase()+' field.');data[key]=key==='requirements'?value.replace(/\u0000/g,'').trim():safeLine(value)}
 for(const key of required)if(!data[key])return err('Please provide '+labels[key].toLowerCase()+'.');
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
export async function handle(request,send=smtpSend){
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
 const key=hash(verified.kind+'\0'+JSON.stringify(verified.data));
 const previous=recent.get(key);
 if(previous?.state==='accepted')return response(request,{ok:true,reference:previous.reference,status:200,kind:verified.kind});
 if(previous)return response(request,{...err('We could not confirm the previous attempt yet. Please contact us directly before resubmitting.',409),kind:verified.kind});
 const reference='MTS-'+randomUUID().slice(0,8).toUpperCase();
 recent.set(key,{state:'sending',reference,expires:now+10*60*1000});
 try{
  const accepted=await send({...verified,reference});
  if(accepted!==true)throw Object.assign(new Error('Not accepted'),{code:'NOT_ACCEPTED'});
  recent.set(key,{state:'accepted',reference,expires:now+10*60*1000});
  return response(request,{ok:true,reference,status:200,kind:verified.kind});
 }catch(error){
  // No user-submitted data or SMTP secrets in diagnostics. A timeout can be ambiguous.
  console.error('MTS enquiry delivery',reference,typeof error?.code==='string'?error.code:'FAILED');
  if(error?.code==='CONFIG')recent.delete(key);else recent.set(key,{state:'unconfirmed',reference,expires:now+10*60*1000});
  return response(request,{...err('We could not confirm delivery of your enquiry. Your details remain in the form. Please copy your enquiry or contact us directly. Reference: '+reference+'.',503),kind:verified.kind});
 }
}
export default {fetch:request=>handle(request)};
