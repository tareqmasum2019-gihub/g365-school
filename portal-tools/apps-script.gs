// G365 School Admission → Google Sheet
const KEY = "g365-201f7a34066f";
const HEAD = ["সময়","শিক্ষার্থীর নাম","ক্লাস/প্রোগ্রাম","বয়স","স্কুল/কলেজ","অভিভাবক","WhatsApp নম্বর","Facebook","ঠিকানা","বিকাশ TrxID","যে নম্বর থেকে বিকাশ","অবস্থা"];
function doPost(e){
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try{
    const d = JSON.parse(e.postData.contents);
    if(d.key !== KEY) return out("bad key");
    if(d.act==="sub") return subSave(d);
    const name=String(d.name||"").trim().slice(0,100), phone=String(d.phone||"").trim().slice(0,20);
    if(!name || !/^(\+?88)?01[3-9]\d{8}$/.test(phone)) return out("invalid");
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if(sh.getLastRow()===0) sh.appendRow(HEAD);
    const n = sh.getLastRow();
    if(n>1){ // একই নাম+নম্বর আগে থাকলে আবার যোগ হবে না
      const rows = sh.getRange(2,1,n-1,7).getValues();
      for(const r of rows){ if(String(r[1])===name && String(r[6]).replace(/\D/g,"").slice(-11)===phone.replace(/\D/g,"").slice(-11)) return out("duplicate"); }
    }
    const c = s => "'"+String(s||"").trim().slice(0,200);
    sh.appendRow([new Date(), name, String(d.prog||"").slice(0,60), c(d.age), c(d.school), c(d.guardian), "'"+phone, c(d.fb), c(d.addr), c(d.trx), c(d.paynum), "নতুন"]);
    return out("ok");
  } catch(err){ return out("error"); }
  finally{ lock.releaseLock(); }
}
function doGet(e){
  /* 🔊 অডিও বাজানোর গণনা: ?pc=1 → মোট গণনা; ?play=1&k=..&id=..&pr=.. → ১ বাড়ায়। প্রতি ১০০ বারে আপনার ইমেইলে সারাংশ যায় */
  if(e && e.parameter && (e.parameter.play==="1" || e.parameter.pc==="1")){
    const P=PropertiesService.getScriptProperties();
    if(e.parameter.pc==="1") return jsonOut({c:JSON.parse(P.getProperty("PLAYC")||"{}"),t:Number(P.getProperty("PLAYT")||0)});
    const k=String(e.parameter.k||"").slice(0,60), pid=String(e.parameter.id||"").trim().toUpperCase().replace(/\s+/g,"").slice(0,30), pr=String(e.parameter.pr||"").slice(0,30);
    if(!k || !/^G365-/.test(pid)) return jsonOut({n:0,t:0});
    const lk=LockService.getScriptLock(); lk.waitLock(20000);
    try{
      const c=JSON.parse(P.getProperty("PLAYC")||"{}"); c[k]=(c[k]||0)+1; const t=Number(P.getProperty("PLAYT")||0)+1;
      P.setProperty("PLAYC",JSON.stringify(c)); P.setProperty("PLAYT",String(t));
      const ss=SpreadsheetApp.getActiveSpreadsheet(); let sh=ss.getSheetByName("Plays");
      if(!sh){ sh=ss.insertSheet("Plays"); sh.appendRow(["সময়","অডিও (ক্লাস | পাতা | অংশ)","ID","ক্লাস"]); }
      sh.appendRow([new Date(),k,"'"+pid,pr]);
      if(t%100===0){ try{ mailPlays(sh,c,t); }catch(_){} }
      return jsonOut({n:c[k],t:t});
    } finally{ lk.releaseLock(); }
  }
  if(e && e.parameter && e.parameter.live==="1"){
    const ss=SpreadsheetApp.getActiveSpreadsheet();
    let sh=ss.getSheetByName("Live");
    if(!sh){ sh=ss.insertSheet("Live"); sh.appendRow(["ক্লাস (যেমন Class 1; সবার জন্য: সব)","Kahoot লিংক","সময় (যেমন রাত ৮টা)","নোট"]); sh.setFrozenRows(1); }
    const n=sh.getLastRow(), rows=n>1?sh.getRange(2,1,n-1,4).getValues():[];
    const list=rows.filter(r=>/^https:\/\//.test(String(r[1]).trim())).map(r=>({c:String(r[0]).trim(),u:String(r[1]).trim(),w:String(r[2]).trim(),n:String(r[3]).trim()})).slice(-20);
    return ContentService.createTextOutput(JSON.stringify(list)).setMimeType(ContentService.MimeType.JSON);
  }
  if(e && e.parameter && e.parameter.ctl==="1"){
    const ss=SpreadsheetApp.getActiveSpreadsheet();
    let c=ss.getSheetByName("Control");
    if(!c){ c=ss.insertSheet("Control"); c.appendRow(["ক্লাস (যেমন Class 1)","বইয়ের নিচের ★ নম্বর অনুযায়ী আজ কত নম্বর পাতা পর্যন্ত খোলা (শুধু সংখ্যা)","নোট"]); c.appendRow(["Class 1",10,"উদাহরণ — সংখ্যা বদলে দিন। ফাঁকা বা এই সারি না থাকলে সব পাতা খোলা"]); c.setFrozenRows(1); }
    let b=ss.getSheetByName("Block");
    if(!b){ b=ss.insertSheet("Block"); b.appendRow(["ID (যেমন G365-001)","নাম (মনে রাখার জন্য)","অবস্থা (বন্ধ / চালু)","নোট"]); b.setFrozenRows(1); }
    const o={}, dd={}; let n=c.getLastRow();
    /* ১) রুটিন (Plan ট্যাব): ক্লাস | Day | কবে খুলবে (yyyy-mm-dd) | কত পাতা পর্যন্ত খোলা | নোট। প্রতিদিন সকাল ৬টায় পরের Day খোলে */
    let pl=ss.getSheetByName("Plan");
    if(!pl){ pl=ss.insertSheet("Plan"); pl.appendRow(["ক্লাস (যেমন Class 1)","Day","কবে খুলবে (yyyy-mm-dd)","কত নম্বর পাতা পর্যন্ত খোলা (বইয়ের নিচের ★ নম্বর)","নোট"]); pl.setFrozenRows(1); }
    const pn=pl.getLastRow();
    if(pn>1){
      const now=new Date(), tz="Asia/Dhaka";
      const nowKey=Utilities.formatDate(now,tz,"yyyy-MM-dd")+(Number(Utilities.formatDate(now,tz,"HH"))>=6?"~1":"~0"); /* ৬টার পর আজকের তারিখ খোলা */
      /* ছুটি (Holiday ট্যাব): ওই তারিখে ক্লাস নেই — পরের Day গুলো নিজে নিজে এক দিন করে পিছিয়ে যায় */
      let hs=ss.getSheetByName("Holiday");
      if(!hs){ hs=ss.insertSheet("Holiday"); hs.appendRow(["ছুটির তারিখ (yyyy-mm-dd)","ক্লাস (খালি = সব ক্লাস)","নোট"]); hs.appendRow(["2027-01-15","","উদাহরণ — এই তারিখে ক্লাস বন্ধ; পরের Day গুলো এক দিন পিছাবে"]); hs.setFrozenRows(1); }
      const hol={"*":{}}, hn=hs.getLastRow();
      if(hn>1){ hs.getRange(2,1,hn-1,3).getValues().forEach(r=>{
        if(/^\s*উদাহরণ/.test(String(r[2]))) return;
        let hd=r[0]; try{ hd=(hd instanceof Date)?Utilities.formatDate(hd,tz,"yyyy-MM-dd"):String(hd).trim().slice(0,10); }catch(_){ hd=""; }
        if(!/^\d{4}-\d{2}-\d{2}$/.test(hd)) return;
        const hk=String(r[1]).toLowerCase().replace(/\s+/g," ").trim()||"*"; (hol[hk]=hol[hk]||{})[hd]=1;
      }); }
      const by={};
      pl.getRange(2,1,pn-1,4).getValues().forEach(r=>{
        const k=String(r[0]).toLowerCase().replace(/\s+/g," ").trim(), pg=Math.floor(Number(r[3])), dn=Number(r[1]);
        let ds=r[2]; try{ ds=(ds instanceof Date)?Utilities.formatDate(ds,tz,"yyyy-MM-dd"):String(ds).trim().slice(0,10); }catch(_){ ds=""; }
        if(!k||!(pg>=0)||!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return;
        (by[k]=by[k]||[]).push({d:dn,t:ds,p:pg});
      });
      Object.keys(by).forEach(k=>{
        const L=by[k].sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:a.d-b.d); let cur=null, nxt=null;
        const H=Object.assign({},hol["*"],hol[k]||{});
        if(Object.keys(H).length){ let sh=0; L.forEach(x=>{ let e=addD(x.t,sh); while(H[e]){ sh++; e=addD(x.t,sh); } x.t=e; }); }
        L.forEach(x=>{ const open=(x.t+"~1")<=nowKey || (x.t+"~0")<nowKey; if(open) cur=x; else if(!nxt) nxt=x; });
        o[k]=cur?cur.p:0; dd[k]={n:cur?cur.d:0,t:nxt?nxt.t:"",tp:nxt?nxt.p:0,max:L[L.length-1].p};
      });
    }
    /* ২) হাতে বদলানো (Control ট্যাব) — রুটিনের চেয়ে এটা আগে চলে। "উদাহরণ" লেখা সারি ধরা হয় না */
    if(n>1){ c.getRange(2,1,n-1,3).getValues().forEach(r=>{ const k=String(r[0]).toLowerCase().replace(/\s+/g," ").trim(), v=Number(r[1]); if(k&&v>0&&!/^\s*উদাহরণ/.test(String(r[2]))){ o[k]=Math.floor(v); if(dd[k]) dd[k].man=1; } }); }
    const id=String(e.parameter.id||"").trim().toUpperCase().replace(/\s+/g,""); let s="ok";
    n=b.getLastRow();
    if(id && n>1){ b.getRange(2,1,n-1,3).getValues().forEach(r=>{ if(String(r[0]).trim().toUpperCase().replace(/\s+/g,"")===id && /বন্ধ|block|off|stop/i.test(String(r[2]))) s="blocked"; }); }
    return ContentService.createTextOutput(JSON.stringify({o:o,s:s,d:dd})).setMimeType(ContentService.MimeType.JSON);
  }
  if(e && e.parameter && e.parameter.sub==="1"){
    const id=String(e.parameter.id||"").trim().toUpperCase().replace(/\s+/g,""), ph=String(e.parameter.ph||"").replace(/\D/g,"").slice(-11);
    const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Submissions"); const list=[];
    if(sh && id && ph.length===11 && sh.getLastRow()>1){
      sh.getRange(2,1,sh.getLastRow()-1,11).getValues().forEach(r=>{
        if(String(r[1]).trim().toUpperCase()===id && String(r[9]).replace(/\D/g,"").slice(-11)===ph){
          let t=""; try{ t=Utilities.formatDate(new Date(r[0]),"Asia/Dhaka","dd/MM HH:mm"); }catch(_){}
          list.push({t:t,ty:String(r[4]),n:String(r[5]),m:String(r[7]),c:String(r[8]),k:String(r[10])});
        }
      });
    }
    return ContentService.createTextOutput(JSON.stringify(list.slice(-30).reverse())).setMimeType(ContentService.MimeType.JSON);
  }
  return out("G365 School admission endpoint");
}
function subSave(d){
  const id=String(d.id||"").trim().toUpperCase().replace(/\s+/g,"").slice(0,30), ph=String(d.ph||"").replace(/\D/g,"").slice(-11);
  if(!id || ph.length!==11) return out("invalid");
  const m=/^data:image\/jpeg;base64,(.+)$/.exec(String(d.img||""));
  if(!m || m[1].length>2800000) return out("bad image");
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  let sh=ss.getSheetByName("Submissions");
  if(!sh){ sh=ss.insertSheet("Submissions"); sh.appendRow(["সময়","ID","নাম","ক্লাস","ধরন","নোট","ছবি (লিংক)","নম্বর (এখানে লিখুন)","মন্তব্য","ফোন","cid"]); sh.setFrozenRows(1); }
  const n=sh.getLastRow(); const today=Utilities.formatDate(new Date(),"Asia/Dhaka","yyyyMMdd"); let cnt=0;
  if(n>1){ sh.getRange(2,1,n-1,2).getValues().forEach(r=>{ if(String(r[1]).trim().toUpperCase()===id && Utilities.formatDate(new Date(r[0]),"Asia/Dhaka","yyyyMMdd")===today) cnt++; }); }
  if(cnt>=15) return out("limit");
  const fs=DriveApp.getFoldersByName("G365 Submissions"); const folder=fs.hasNext()?fs.next():DriveApp.createFolder("G365 Submissions");
  const stamp=Utilities.formatDate(new Date(),"Asia/Dhaka","yyyyMMdd-HHmmss");
  const f=folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[1]),"image/jpeg",id+"_"+stamp+".jpg"));
  const c=s=>"'"+String(s||"").trim().slice(0,120);
  sh.appendRow([new Date(),id,c(d.name),c(d.prog),c(d.type),c(d.note),f.getUrl(),"","","'"+ph,String(d.cid||"").slice(0,30)]);
  return out("ok");
}
function addD(s,k){ const d=new Date(s+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+k); return d.toISOString().slice(0,10); }
function out(t){ return ContentService.createTextOutput(t); }
function jsonOut(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* প্রতি ১০০ বার বাজানোর পর আপনার (স্ক্রিপ্টের মালিকের) ইমেইলে সারাংশ */
function mailPlays(sh,c,t){
  const n=sh.getLastRow(), from=Math.max(2,n-99), rows=n>=2?sh.getRange(from,1,n-from+1,4).getValues():[];
  const byK={}, byS={}; rows.forEach(r=>{ byK[r[1]]=(byK[r[1]]||0)+1; const s=String(r[2]).replace(/'/g,""); byS[s]=(byS[s]||0)+1; });
  const top=o=>Object.keys(o).sort((a,b)=>o[b]-o[a]).map(k=>"• "+k+" — "+o[k]+" বার").join("\n");
  const all=Object.keys(c).sort((a,b)=>c[b]-c[a]).map(k=>"• "+k+" — "+c[k]+" বার").join("\n");
  const body="G365 School ক্লাসরুমে অডিও মোট "+t+" বার বাজানো হয়েছে।\n\n▶ শেষ ১০০ বারে কোন অডিও:\n"+top(byK)+"\n\n▶ শেষ ১০০ বারে কোন শিক্ষার্থী (ID):\n"+top(byS)+"\n\n▶ শুরু থেকে এখন পর্যন্ত মোট (অডিও অনুযায়ী):\n"+all+"\n\nপুরো তালিকা: "+SpreadsheetApp.getActiveSpreadsheet().getUrl()+" (Plays ট্যাব)";
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),"G365 School: অডিও "+t+" বার বাজানো হলো",body);
}
/* একবার চালিয়ে ইমেইল পাঠানোর অনুমতি (Authorize) দিয়ে নিন — Run বাটনে চাপুন */
function testPlayMail(){
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),"G365 School: ইমেইল পরীক্ষা","অডিও গণনার ইমেইল ঠিকমতো কাজ করছে।");
}
