// usage: node build.js data.json out.html   data.json = {students:[...],exams:[...],updates:[...]}
const fs=require('fs'); const {webcrypto:c}=require('crypto'); const IT=120000;
const b64=u=>Buffer.from(u).toString('base64');
const sha16=async s=>Buffer.from(await c.subtle.digest('SHA-256',new TextEncoder().encode(s))).subarray(0,8).toString('hex');
const BID=String(Date.now());
const normPh=p=>String(p||'').replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[\s-]/g,'').replace(/^\+?88/,'');
async function enc(id,phone,obj){
  const salt=c.getRandomValues(new Uint8Array(16)), iv=c.getRandomValues(new Uint8Array(12));
  const km=await c.subtle.importKey('raw',new TextEncoder().encode(id+'|'+phone),'PBKDF2',false,['deriveKey']);
  const key=await c.subtle.deriveKey({name:'PBKDF2',salt,iterations:IT,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt']);
  const ct=await c.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));
  return {s:b64(salt),i:b64(iv),c:b64(new Uint8Array(ct))};
}
(async()=>{
  const [,, inp, out]=process.argv; const D=JSON.parse(fs.readFileSync(inp,'utf8'));
  const students=D.students||[], exams=(D.exams||[]).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')), ups=(D.updates||[]).slice().sort((a,b)=>String(b.id).localeCompare(String(a.id)));
  const today=new Date(Date.now()+6*3600e3).toISOString().slice(0,10);
  const rec={}, cnt={}, nm={}, byph={}; let n=0;
  for(const s of students){
    const ph=normPh(s.phone); if(!s.id||!/^01[3-9]\d{8}$/.test(ph)) continue;
    const ex=[];
    for(const e of exams){ if(e.prog!==s.prog) continue; const rows=e.rows||[];
      const row=rows.find(r=>r.sid===s.id)||rows.find(r=>(s.nicks||[]).includes(r.nick));
      if(row) ex.push({t:e.title,d:e.date,r:row.rank,of:Math.max(rows.length,...rows.map(r=>+r.rank||0)),s:row.score,c:row.correct,i:row.incorrect});
      else ex.push({t:e.title,d:e.date,a:1}); }
    const up=ups.filter(u=>!u.prog||u.prog===s.prog).map(u=>({d:u.date,p:u.prog||'',t:u.text}));
    const payload={id:s.id,n:s.name,p:s.prog,j:s.joined||'',fee:s.paid||{},ex,up};
    rec[await sha16('g365|'+s.id.toUpperCase())]=await enc(s.id.toUpperCase(),ph,payload); (byph[ph]=byph[ph]||[]).push(s.id.toUpperCase()); n++;
    { const m=/^G365-([A-Z0-9]+)-(\d+)$/i.exec(s.id); if(m&&m[1].toUpperCase()!=='DEMO'){ const c=m[1].toUpperCase(); cnt[c]=Math.max(cnt[c]||0,+m[2]); nm[c]=s.prog||c; } }
  }
  const phx={}; for(const p of Object.keys(byph)) phx[await sha16('g365ph|'+p)]=await enc('PH',p,{ids:byph[p]});
  const html=fs.readFileSync(__dirname+'/template.html','utf8').replace('__GDATA__',()=>JSON.stringify({it:IT,gen:today,rec,ph:phx,cnt,nm,bid:BID}));
  fs.writeFileSync(out,html); fs.writeFileSync(require('path').join(require('path').dirname(require('path').resolve(out)),'version.txt'),BID); console.log('records',n,'bytes',html.length);
})();
