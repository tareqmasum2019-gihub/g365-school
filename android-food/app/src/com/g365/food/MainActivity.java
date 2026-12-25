package com.g365.food;
import android.app.Activity; import android.content.Intent; import android.graphics.Color; import android.net.Uri; import android.os.Bundle;
import android.webkit.*;
public class MainActivity extends Activity {
  static final String URL="https://tareqmasum2019-gihub.github.io/g365-school/food/";
  WebView w; long paused=0;
  @Override protected void onCreate(Bundle b){
    super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#0E5A2D"));
    w=new WebView(this); setContentView(w);
    WebSettings s=w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);
    s.setJavaScriptCanOpenWindowsAutomatically(true); s.setCacheMode(WebSettings.LOAD_DEFAULT);
    CookieManager cm=CookieManager.getInstance(); cm.setAcceptCookie(true); cm.setAcceptThirdPartyCookies(w,true);
    w.clearCache(true);
    w.setWebViewClient(new Client(this));
    if(b!=null){ w.restoreState(b); return; }
    w.loadUrl(URL);
  }
  void offline(){
    String h="<meta name=viewport content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;text-align:center;padding:48px 20px;background:#f5f7f3;color:#17261c'>"
      +"<div style='font-size:54px'>📶</div><h2 style='color:#0E5A2D'>ইন্টারনেট সংযোগ নেই</h2><p>ইন্টারনেট চালু করে নিচের বাটনে চাপুন।</p>"
      +"<a href='"+URL+"' style='display:inline-block;margin-top:16px;padding:14px 26px;background:#0E5A2D;color:#fff;border-radius:12px;text-decoration:none;font-weight:bold'>আবার চেষ্টা করুন</a></body>";
    w.loadDataWithBaseURL("https://tareqmasum2019-gihub.github.io/",h,"text/html","UTF-8",null);
  }
  @Override protected void onPause(){ super.onPause(); paused=System.currentTimeMillis(); }
  @Override protected void onResume(){ super.onResume(); if(paused>0&&System.currentTimeMillis()-paused>10*60*1000){ w.clearCache(true); w.loadUrl(URL); } paused=0; }
  @Override protected void onSaveInstanceState(Bundle o){ super.onSaveInstanceState(o); w.saveState(o); }
  @Override public void onBackPressed(){ if(w.canGoBack()) w.goBack(); else super.onBackPressed(); }
  static class Client extends WebViewClient {
    final MainActivity a; Client(MainActivity a){ this.a=a; }
    @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e){ if(r.isForMainFrame()) a.offline(); }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
      Uri u=r.getUrl(); String h=u.getHost(); String sc=u.getScheme();
      if(("https".equals(sc)||"http".equals(sc))&&h!=null&&(h.equals("tareqmasum2019-gihub.github.io")||h.equals("g365school.com")||h.equals("www.g365school.com"))) return false;
      if("data".equals(sc)||"about".equals(sc)||"blob".equals(sc)) return false;
      try{ a.startActivity(new Intent(Intent.ACTION_VIEW,u)); }catch(Exception e){} return true; }
  }
}
