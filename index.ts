import {createClient} from 'npm:@supabase/supabase-js@2';
Deno.serve(async req=>{
 const secret=Deno.env.get('DELIVERY_SECRET');if(!secret||req.method!=='POST'||req.headers.get('authorization')!=='Bearer '+secret)return new Response('Unauthorized',{status:401});
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const {data,error}=await db.from('capsules').select('*').is('sent_at',null).lte('due_at',new Date().toISOString()).limit(50);
 if(error)return new Response('Database error',{status:500});let failed=0;
 for(const row of data){try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+Deno.env.get('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':'delivery-'+row.id},body:JSON.stringify({from:Deno.env.get('FROM_EMAIL'),to:[row.recipient],subject:'A letter from your past — Happy Anniversary!',text:`From ${row.sender}\n${row.kind}\n\n${row.message}\n\nTogether, Always.`})});if(!r.ok){failed++;continue}const {error}=await db.from('capsules').update({sent_at:new Date().toISOString()}).eq('id',row.id);if(error)failed++}catch{failed++}}
 return Response.json({processed:data.length,failed},{status:failed?500:200});
});
