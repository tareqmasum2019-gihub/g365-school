package com.g365.school;
import android.app.Activity; import android.content.Intent; import android.graphics.Color; import android.net.Uri; import android.os.Bundle;
import android.webkit.*; import java.io.*;
public class MainActivity extends Activity {
  WebView w; ValueCallback fcb;
  @Override protected void onActivityResult(int rq,int rs,Intent d){ if(rq==77&&fcb!=null){ fcb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(rs,d)); fcb=null; } else super.onActivityResult(rq,rs,d); }
  @Override protected void onCreate(Bundle b){
    super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#16254f"));
    w=new WebView(this); setContentView(w);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);
    w.setWebViewClient(new Client(this));
    w.setWebChromeClient(new Chrome(this));
    if(b!=null){ w.restoreState(b); return; }
    w.loadUrl("https://tareqmasum2019-gihub.github.io/g365-school/");
  }
  void loadBundled(){
    try{ InputStream in=getAssets().open("index.html"); ByteArrayOutputStream o=new ByteArrayOutputStream(); byte[] buf=new byte[8192]; int n; while((n=in.read(buf))>0) o.write(buf,0,n);
      w.loadDataWithBaseURL("https://g365.local/",o.toString("UTF-8"),"text/html","UTF-8",null);
    }catch(Exception e){ w.loadData("Error","text/plain","UTF-8"); }
  }
  @Override protected void onSaveInstanceState(Bundle o){ super.onSaveInstanceState(o); w.saveState(o); }
  @Override public void onBackPressed(){ if(w.canGoBack()) w.goBack(); else super.onBackPressed(); }
  static class Client extends WebViewClient {
    final MainActivity a; Client(MainActivity a){ this.a=a; }
    @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e){ if(r.isForMainFrame()) a.loadBundled(); }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
      Uri u=r.getUrl(); String h=u.getHost(); if(h!=null&&(h.equals("g365.local")||h.equals("tareqmasum2019-gihub.github.io")||h.equals("g365school.com")||h.equals("www.g365school.com"))) return false;
      try{ a.startActivity(new Intent(Intent.ACTION_VIEW,u)); }catch(Exception e){} return true; }
  }
}
