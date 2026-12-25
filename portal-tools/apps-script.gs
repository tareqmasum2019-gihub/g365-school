// G365 School Admission → Google Sheet
const KEY = "g365-201f7a34066f";
const HEAD = ["সময়","শিক্ষার্থীর নাম","ক্লাস/প্রোগ্রাম","বয়স","স্কুল/কলেজ","অভিভাবক","WhatsApp নম্বর","Facebook","ঠিকানা","বিকাশ TrxID","যে নম্বর থেকে বিকাশ","অবস্থা"];
function doPost(e){
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try{
    const d = JSON.parse(e.postData.contents);
    if(d.key !== KEY) return out("bad key");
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
  return out("G365 School admission endpoint");
}
function out(t){ return ContentService.createTextOutput(t); }
