import {createClient} from 'npm:@supabase/supabase-js@2';
const origin=Deno.env.get('SITE_ORIGIN')||'';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Vary':'Origin'};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 if(Date.now()<Date.parse('2026-12-04T18:30:00Z')||Date.now()>=Date.parse('2027-12-04T18:30:00Z'))return reply({error:'Letter window is closed'},403);
 try{
 const raw=await req.text();if(raw.length>50000)return reply({error:'Letter too large'},400);
 const {sender,kind,email,recipient,message}=JSON.parse(raw);
 if([sender,kind,email,recipient,message].some(x=>typeof x!=='string'||!x.trim())||sender.length>80||kind.length>80||message.length>10000)return reply({error:'Invalid letter'},400);
 const allowed=(Deno.env.get('ALLOWED_EMAILS')||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
 if(!allowed.includes(email.toLowerCase())||!allowed.includes(recipient.toLowerCase()))return reply({error:'Use an email approved by the website owner'},403);
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const {count,error:countError}=await db.from('capsules').select('id',{count:'exact',head:true}).eq('email',email.toLowerCase());
 if(countError)return reply({error:'Storage unavailable'},503);
 if((count??0)>=5)return reply({error:'Letter limit reached; contact the owner'},429);
 const {data,error}=await db.from('capsules').insert({sender,kind,email:email.toLowerCase(),recipient:recipient.toLowerCase(),message}).select('id').single();
 if(error)return reply({error:'Storage failed'},503);
 let confirmed=false;try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+Deno.env.get('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':'confirmation-'+data.id},body:JSON.stringify({from:Deno.env.get('FROM_EMAIL'),to:[email],subject:'Your anniversary time capsule is sealed',text:'Your letter has been saved and is scheduled for 5 December 2027, 12:00 AM IST. Reference: '+data.id})});confirmed=r.ok}catch{ /* saved even if email fails */ }
 return reply({id:data.id,confirmed});
 }catch{return reply({error:'Unable to process request'},400)}
});
