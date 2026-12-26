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
    if(!c){ c=ss.insertSheet("Control"); c.appendRow(["ক্লাস (যেমন Class 1)","আজ কত পাতা পর্যন্ত খোলা (শুধু সংখ্যা)","নোট"]); c.appendRow(["Class 1",10,"উদাহরণ — সংখ্যা বদলে দিন। ফাঁকা বা এই সারি না থাকলে সব পাতা খোলা"]); c.setFrozenRows(1); }
    let b=ss.getSheetByName("Block");
    if(!b){ b=ss.insertSheet("Block"); b.appendRow(["ID (যেমন G365-001)","নাম (মনে রাখার জন্য)","অবস্থা (বন্ধ / চালু)","নোট"]); b.setFrozenRows(1); }
    const o={}; let n=c.getLastRow();
    if(n>1){ c.getRange(2,1,n-1,2).getValues().forEach(r=>{ const k=String(r[0]).toLowerCase().replace(/\s+/g," ").trim(), v=Number(r[1]); if(k&&v>0) o[k]=Math.floor(v); }); }
    const id=String(e.parameter.id||"").trim().toUpperCase().replace(/\s+/g,""); let s="ok";
    n=b.getLastRow();
    if(id && n>1){ b.getRange(2,1,n-1,3).getValues().forEach(r=>{ if(String(r[0]).trim().toUpperCase().replace(/\s+/g,"")===id && /বন্ধ|block|off|stop/i.test(String(r[2]))) s="blocked"; }); }
    return ContentService.createTextOutput(JSON.stringify({o:o,s:s})).setMimeType(ContentService.MimeType.JSON);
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
function out(t){ return ContentService.createTextOutput(t); }
