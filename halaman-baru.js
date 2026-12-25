/* T234: pilihan Tampilan lama / Tampilan baru untuk halaman di luar Halaman Utama dan admin (Minta TTD, Pengajuan Master Barang, Manager Gudang). Modul HB, dimuat di <head>.
   Pilihan diingat per halaman di perangkat (localStorage sctk_tampilan_halaman). Untuk mengembalikan SEMUA orang ke tampilan lama: ganti BAWAAN menjadi "lama".
   Gaya tampilan lama ditandai class "gl" dan dimatikan (media) saat tampilan baru dipakai, jadi keduanya tidak saling memengaruhi. */
var HB=(function(){
  "use strict";
  var BAWAAN="baru",K="sctk_tampilan_halaman",D=document,H=D.documentElement,nm=(location.pathname.split("/").pop()||"").replace(/\.html$/,""),p="";
  function simpanan(){try{return JSON.parse(localStorage.getItem(K)||"{}")||{};}catch(e){return {};}}
  try{p=new URLSearchParams(location.search).get("tampilan")||"";}catch(e){}
  if(p!=="lama"&&p!=="baru")p=simpanan()[nm]||BAWAAN;
  var baru=p==="baru";
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k)||"";localStorage.setItem(k,v);}catch(e){}return "";}
  function pilih(v){var o=simpanan();o[nm]=v;var ok=false;try{localStorage.setItem(K,JSON.stringify(o));ok=true;}catch(e){}location.replace(location.pathname+(ok?"":"?tampilan="+v)+location.hash);}
  /* berkas tampilan baru gagal dimuat atau galat: buka tampilan lama tanpa mengubah pilihan */
  function gagal(){if(!baru)return;baru=false;location.replace(location.pathname+"?tampilan=lama"+location.hash);}
  if(baru){
    H.setAttribute("data-baru","1");H.setAttribute("data-tema",ls("sctk_tema")==="gelap"?"gelap":"terang");
    var g=ls("sctk_gerak");if(g==="kurang"||(g!=="penuh"&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))H.classList.add("reduce");
  }
  function matikan(){[].forEach.call(D.querySelectorAll(".gl"),function(e){e.media="not all";});}
  function ik(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+(n==="surya"?"M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19":"M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z")+'"/></svg>';}
  function temaTombol(b){var g=H.getAttribute("data-tema")==="gelap";b.innerHTML=ik(g?"surya":"bulan")+"<span>"+(g?"Mode terang":"Mode gelap")+"</span>";b.setAttribute("aria-label",g?"Mode terang":"Mode gelap");}
  /** Kepala halaman tampilan baru. kanan = HTML tambahan di sisi kanan. */
  function kepala(judul,kanan){return '<header class="hd"><a class="pul" href="dashboard.html"><img src="logo-transparan.png" width="46" height="46" alt=""><span><b>'+judul+"</b><small>Kembali ke Halaman Utama</small></span></a>"+'<button type="button" class="kel" data-hb="tema"></button><button type="button" class="kel" data-hb="lama">Tampilan lama</button><span class="sela"></span>'+(kanan||"")+"</header>";}
  function pasang(){
    if(!baru){var w=D.querySelector(".wrap"),b=D.createElement("div");if(!w)return;b.className="hb-baru nop";b.style.cssText="max-width:1400px;margin:0 auto;padding:10px 16px 0;text-align:right";b.innerHTML='<button type="button" class="gh" data-hb="baru">Tampilan baru</button>';w.parentNode.insertBefore(b,w);b.firstChild.onclick=function(){pilih("baru");};return;}
    var t=D.querySelector('[data-hb="tema"]');if(t){temaTombol(t);t.onclick=function(){var v=H.getAttribute("data-tema")==="gelap"?"terang":"gelap";H.setAttribute("data-tema",v);ls("sctk_tema",v);temaTombol(t);};}
    var l=D.querySelector('[data-hb="lama"]');if(l)l.onclick=function(){pilih("lama");};
  }
  /** Lebar teks huruf besar (Barlow Condensed) per 1px ukuran huruf. */
  var kv=null,UK={};function lebar(t){if(UK[t]===undefined){kv=kv||D.createElement("canvas").getContext("2d");kv.font='700 100px "Barlow Condensed","Arial Narrow","Roboto Condensed",sans-serif';UK[t]=kv.measureText(t).width/100;}return UK[t];}
  if(D.fonts&&D.fonts.load&&baru)D.fonts.load('700 40px "Barlow Condensed"').then(function(){UK={};}).catch(function(){});
  var SISI='<i class="ka"></i><i class="ki"></i><i class="at"></i>';
  /** Satu tingkat rak berisi dus (HTML dus dari pemanggil). */
  function rak(isi,kelas){return '<div class="rk '+(kelas||"")+'"><div class="tkt"><i class="blk"></i><i class="tg"></i><i class="tg kn"></i>'+isi+'<i class="pp"><i></i></i></div></div>';}
  return {baru:baru,pilih:pilih,gagal:gagal,matikan:matikan,kepala:kepala,pasang:pasang,lebar:lebar,SISI:SISI,rak:rak,diam:function(){return H.classList.contains("reduce");},hp:function(){return innerWidth<=700;}};
})();
