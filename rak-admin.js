/* T228: tema rak dan dus 3D untuk kerangka admin. Berlaku hanya bila tab yang dibuka memakai tampilan baru (admin-baru.js, TPL).
   - <html data-rak> menyalakan rak-admin.css: kepala putih, menu samping berbentuk rak, angka ringkas menjadi dus 3D, rincian berbingkai kardus.
   - Kotak cari menu dipindahkan ke kepala halaman (elemen yang sama, jadi Ctrl+K, saran, dan pencariannya tetap). Di tampilan lama ia dikembalikan ke menu samping.
   - Angka ringkas: isi dan urutan angka tidak diubah. Berkas ini hanya memberi kelas warna, mengukur letak dus (supaya sisi dan papan raknya tepat),
     dan memasang pintasan tekan bila angka itu memang punya daftar atau saringan di tab yang sama.
   - Arti warna dus: kuning = perlu dikerjakan admin, cokelat = menunggu atau belum mendesak, putih = nol, aman, atau selesai, biru = keterangan saja.
   Tidak menyentuh data dan server. */
var RAKA=(function(){
  "use strict";
  var W=window,D=document,h=D.documentElement,nyala=false,amati=null,ukurUlang=null,jadwal=0,SUDAH={},
    KEL=".sum,.rk-sum,.bst-sum,.mac-sum,.ts-sum,.ang,.ef .kartu";

  /* ---------- arti warna ---------- */
  var NOL=/^(rp\s*)?[+\-\u2212\u2013]?\s*0([.,]0+)?(\s*(hari|%))?$/i,
    KET=/^(nilai|total|perkiraan|estimasi|qty|lebih \(|kurang \(|dokumen tertua|yang tertua|harga berubah|periode)/i,
    AMAN=/^(aman$|sesuai|sudah sesuai|sudah diinput|sudah dijelaskan|sudah datang|harga sama|tercakup|akurasi)/i,
    KERJA=/belum ada (no|harga|rab|kebutuhan|ppbj|penjelasan|berita)|ppbj belum ada|24 jam|tanpa (harga|no ppbj|ppbj|email)|belum (berketerangan|disesuaikan|diajukan|ber-bast)|lewat batas|^sudah lewat|\u2264 30 hari$|di bawah buffer|(barang|proyek) kurang|barang mati$|perlu |peringatan|tertahan|bermasalah|nilai ia berubah|ada tambahan|tidak cukup|^kurangi |^tambah /i,
    TUNGGU=/^menunggu|menunggu po|dipesan|akan datang|sudah diajukan|menipis|stok terbatas|\u2264 (60|90) hari|dalam persetujuan|ada barang kurang/i;
  function rapi(s){return String(s||"").replace(/\s+/g," ").trim();}
  function angka(k){var b=k.querySelector("b");return rapi(b?b.textContent:"");}
  /** Panjang angka utamanya saja, tanpa keterangan naik/turun yang menempel (tab Laporan). */
  function panjang(k){var b=k.querySelector("b"),t=b&&b.firstChild&&b.firstChild.nodeType===3?rapi(b.firstChild.nodeValue):"";return (t||angka(k)).length||1;}
  function label(k){var s=k.querySelector("span");if(s)return rapi(s.textContent);var b=k.querySelector("b");return rapi(b?k.textContent.slice(b.textContent.length):k.textContent);}
  /** Warna dus satu angka. Daftar Kerja sudah punya tingkat dari server; tab lain dibaca dari keterangannya. */
  function warna(k){
    var c=k.classList,l,n=angka(k);
    if(c.contains("sm"))return c.contains("nol")?"putih":c.contains("merah")?"kuning mendesak":c.contains("kuning")?"kuning":"kardus";
    if(!n||n==="-"||NOL.test(n))return "putih";
    l=label(k);if(KET.test(l))return "biru";if(AMAN.test(l))return "putih";if(/ada barang kurang/i.test(l))return "kuning";
    return KERJA.test(l)?"kuning":TUNGGU.test(l)?"kardus":"biru";
  }

  /* ---------- tekan dus ---------- */
  /** Tujuan menekan dus: daftar di bawahnya (Daftar Kerja) atau tombol saringan yang memang sudah ada di tab itu. Tanpa padanan, dus tidak bisa ditekan. */
  var SARING={"menunggu persetujuan":'[data-chip="setuju"]',"ppbj belum ada":'[data-chip="ppbj"]',
    "belum disesuaikan ke accurate":'[data-ps="Belum"]',"sudah diinput":'[data-ps="Sudah"]',
    "aman":'[data-bff="aman"]',"menipis":'[data-bff="menipis"]',"di bawah buffer":'[data-bff="kurang"]',"jenis barang dipantau":'[data-bff="semua"]',
    "belum ada kebutuhan (rab)":'[data-krf="tanpa"]',"proyek menunggu po":'[data-krf="obelum"]',"proyek barang dipesan, belum datang":'[data-krf="odipesan"]',"peringatan: order tanpa po lewat batas":'[data-krf="operingatan"]'};
  function tujuan(k){
    var p=k.closest("#pane"),l=label(k).toLowerCase();if(!p)return null;
    if(k.classList.contains("sm")){if(k.classList.contains("nol"))return null;
      var c=[].filter.call(p.querySelectorAll(".lp .card.kj"),function(x){var b=x.querySelector("b");return b&&rapi(b.textContent).toLowerCase()===l;})[0];
      return c?function(){try{c.scrollIntoView({behavior:h.classList.contains("reduce")?"auto":"smooth",block:"start"});}catch(e){c.scrollIntoView();}}:null;}
    var s=SARING[l]||SARING[l.replace(/\s*\(.*$/,"")];if(!s||!p.querySelector(s))return null;
    return function(){var b=(k.closest("#pane")||D).querySelector(s);if(b)b.click();};
  }
  function bisaTekan(k){
    if(k.tagName==="BUTTON"||k.hasAttribute("data-sm")||k.getAttribute("role")==="button"){k.classList.add("tkn");return;}
    if(!tujuan(k))return;
    k.classList.add("tkn");k.setAttribute("role","button");k.tabIndex=0;
    k.addEventListener("click",function(){var f=nyala&&!k.hasAttribute("data-hp")&&tujuan(k);if(f)f();});
    k.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&nyala&&!k.hasAttribute("data-hp")){var f=tujuan(k);if(f){e.preventDefault();f();}}});
  }

  /* ---------- letak dus ---------- */
  function ukuran(n){return n<=3?1:n<=5?.82:n<=8?.66:n<=15?.54:.42;}
  /** Titik pandang tiap dus = tengah rak, jadi dus kiri memperlihatkan sisi kanannya dan sebaliknya (sama dengan rak di halaman depan). Papan dan lantai rak digambar per baris dus. */
  /** T230: di susunan baru jumlah dus per baris dibuat rata, tidak ada satu dus tertinggal sendirian. r1 = cukup satu baris, rn = beberapa baris sama banyak. */
  function rata(el,A,w){
    var L=w-68,j=0,pj=0,C=A.map(function(k){var n=+k.style.getPropertyValue("--pj")||1,u=+k.style.getPropertyValue("--uk")||1,b=Math.max(148,n*56*u*.47+30);j+=b;if(b>170)pj=1;return b;}),t=j+(C.length-1)*22,lb=w>=560&&C.length>1,satu=lb&&t<=L*(pj?1.03:1.2);
    el.classList.toggle("r1",satu);el.classList.toggle("rn",lb&&!satu);if(lb&&!satu)el.style.setProperty("--per",Math.ceil(C.length/Math.ceil(t/L)));
  }
  function ukur(el){
    var w=el.clientWidth;if(!w)return;var A=[].filter.call(el.children,function(k){return k.offsetWidth;}),P=[],i,k,x,l;
    if(el.closest(".sn")&&!el.classList.contains("kjs"))rata(el,A,w);
    for(i=0;i<A.length;i++){k=A[i];x=k.offsetLeft;l=k.offsetWidth;A[i]={k:k,c:x+l/2,x:x,a:k.offsetTop,b:k.offsetTop+k.offsetHeight};}
    A.forEach(function(o){var s=o.k.style;s.setProperty("--kx",Math.round(w/2-o.x)+"px");s.setProperty("--sisi",o.c<w/2?"100%":"0px");s.zIndex=String(1000-Math.round(Math.abs(o.c-w/2)));
      // satu papan untuk dus yang bawahnya sejajar; dus yang ditumpuk di atas dus lain tidak diberi papan
      if(!P.some(function(b){return Math.abs(b-o.b)<=4;})&&!A.some(function(q){return q.a>=o.b-1&&q.a-o.b<8;}))P.push(o.b);});
    el.style.setProperty("--papan",P.map(function(b){return "linear-gradient(var(--rk-y),var(--rk-y)) 0 "+b+"px/100% 10px no-repeat,linear-gradient(var(--rk-l),var(--rk-l)) 0 "+(b-19)+"px/100% 19px no-repeat";}).join(","));
  }
  function hias(el){
    el.__rak=1;var kunci=NAVid()+"|"+el.className.split(" ")[0],baru=!SUDAH[kunci];SUDAH[kunci]=1;
    [].forEach.call(el.children,function(k,i){
      k.classList.remove("kuning2","kardus2","putih2","biru2","mendesak");
      warna(k).split(" ").forEach(function(c){k.classList.add(c==="mendesak"?c:c+"2");});
      var n=panjang(k);k.style.setProperty("--uk",ukuran(n));k.style.setProperty("--pj",n);k.style.setProperty("--ur",Math.min(i,12));bisaTekan(k);});
    if(el.classList.contains("kjs")&&el.parentNode)el.parentNode.classList.add("rk-kerja");
    el.classList.add("rkd");el.classList.toggle("taruh",baru);
    if(baru)setTimeout(function(){el.classList.remove("taruh");},1400);
    ukur(el);if(ukurUlang)ukurUlang.observe(el);
  }
  function NAVid(){try{return String(W.NAVT.aktif());}catch(e){return "";}}
  /** Mencari angka ringkas yang baru digambar di tab yang terlihat. Dipanggil sesudah isi tab berubah; murah karena hanya mencari beberapa kelas. */
  function sapu(r){if(!r)jadwal=0;if(!nyala)return;var p=r||D.getElementById("pane");if(!p)return;
    [].forEach.call(p.querySelectorAll(KEL),function(el){if(!el.__rak&&el.children.length&&!el.closest(".ppdl,.dus"))hias(el);});}
  function nanti(){if(!jadwal){jadwal=1;Promise.resolve().then(function(){sapu();});}}
  function lepas(){[].forEach.call(D.querySelectorAll(".rk-kerja"),function(e){e.classList.remove("rk-kerja");});[].forEach.call(D.querySelectorAll(".rkd"),function(el){el.classList.remove("rkd","taruh","r1","rn");el.style.removeProperty("--per");if(!el.getAttribute("style"))el.removeAttribute("style");el.__rak=0;if(ukurUlang)ukurUlang.unobserve(el);
    [].forEach.call(el.children,function(k){k.style.zIndex="";});});}

  /* ---------- kotak cari di kepala halaman ---------- */
  function cari(){
    var m=D.querySelector(".mcari"),top=D.querySelector(".top"),kotak=D.getElementById("mnbox"),i=D.getElementById("qcepat");if(!m||!top||!kotak||h.classList.contains("bingkai"))return;
    var fokus=D.activeElement===i;
    if(nyala){if(m.parentNode!==top)top.insertBefore(m,top.querySelector("button,.mcari"));if(i)i.placeholder="Cari menu, barang, atau No PPBJ";}
    else if(m.parentNode!==kotak){kotak.insertBefore(m,D.getElementById("tabs"));if(i)i.placeholder="Cari menu / barang / PPBJ";}
    if(fokus&&i)i.focus({preventScroll:true});
  }

  /* ---------- nyala dan mati ---------- */
  function pasang(on){
    var ganti=on!==nyala;nyala=on;
    if(on)h.setAttribute("data-rak","1");else h.removeAttribute("data-rak");
    cari();
    if(on){
      if(!ukurUlang&&W.ResizeObserver)ukurUlang=new ResizeObserver(function(a){a.forEach(function(x){if(!x.target.isConnected)ukurUlang.unobserve(x.target);else if(x.target.classList.contains("rkd"))ukur(x.target);});});
      if(!amati){var app=D.getElementById("app");if(app){amati=new MutationObserver(nanti);amati.observe(app,{childList:true,subtree:true});}}
      nanti();   // sesudah ruang tab ditukar (admin-nav.js memanggil pasang sebelum menukar), tetap sebelum layar digambar
    }else{if(amati){amati.disconnect();amati=null;}if(ganti)lepas();}
    if(ganti)try{W.dispatchEvent(new Event("resize"));}catch(e){/* letak tombol kepala dihitung ulang saat ukuran layar berubah */}
  }
  if(D.fonts&&D.fonts.ready)D.fonts.ready.then(function(){if(nyala)[].forEach.call(D.querySelectorAll(".rkd"),ukur);});
  return {pasang:pasang,sapu:sapu,warna:warna};
})();
