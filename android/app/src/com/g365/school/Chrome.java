package com.g365.school;
import android.webkit.*;
public class Chrome extends WebChromeClient {
  final MainActivity a; Chrome(MainActivity a){ this.a=a; }
  @Override public boolean onShowFileChooser(WebView v, ValueCallback cb, FileChooserParams p){
    if(a.fcb!=null) a.fcb.onReceiveValue(null); a.fcb=cb;
    try{ a.startActivityForResult(p.createIntent(),77); }catch(Exception e){ a.fcb=null; return false; }
    return true; }
}
