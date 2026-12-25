/* T226 dan T227: tampilan lama atau baru, dipilih SENDIRI-SENDIRI untuk tiap tab admin.
   - Satu tombol di kepala halaman, hanya mengubah tab yang sedang dibuka. Sesudah ditekan ada tautan "Terapkan ke semua tab" (bisa diurungkan).
   - Gaya baru = <html data-adb> + admin-baru.css. Karena hanya satu tab yang terlihat, tanda itu cukup dipasang ulang setiap pindah tab
     (dipanggil admin-nav.js sebelum ruang tab ditukar, jadi tidak berkedip). Isi tab, data, dan server tidak disentuh.
   - Tab yang susunannya juga berbeda (sekarang Mutasi) mendaftar lewat TPL.daftar(tab,{ganti:function(baru){...},gayaSendiri:true}): ganti dipanggil saat pilihannya
     berganti; gayaSendiri = tampilan barunya memakai berkas gaya sendiri, jadi tanda data-adb tidak dipasang (lebih ringan untuk tabel 1.000 baris).
   - Diingat di browser: localStorage sctk_tampilan_tab = {"accurate":"lama",...}; yang belum dipilih mengikuti sctk_admin_tampilan ("lama" | "baru", bawaan baru).
     Kunci T225 sctk_mutasi_tampilan hanya dibaca, lalu dibuang saat pilihan pertama disimpan.
   - Jendela browser lain memakai pilihan baru sesudah dimuat ulang, supaya tab yang sedang dikerjakan di sana tidak berubah sendiri. */
var TPL=(function(){
  "use strict";
  var W=window,D=document,h=D.documentElement,KS="sctk_admin_tampilan",KT="sctk_tampilan_tab",KM="sctk_mutasi_tampilan",LUAR={pembelian:1,realisasi:1,label:1},SUSUN={},bisa=false,P,jeda=null,kabarTab="";
  try{bisa=!!(W.CSS&&CSS.supports&&CSS.supports("selector(&)")&&CSS.supports("selector(:not(.a,.b))"));}catch(e){bisa=false;}

  /* ---------- pilihan ---------- */
  function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function baca(){var o={semua:ls(KS)==="lama"?"lama":"baru",tab:{}},m;try{m=JSON.parse(ls(KT)||"{}");}catch(e){m=null;}
    if(m&&typeof m==="object")Object.keys(m).forEach(function(t){if(m[t]==="lama"||m[t]==="baru")o.tab[t]=m[t];});
    if(!o.tab.mutasi&&ls(KM)==="lama")o.tab.mutasi="lama";return o;}
  function simpan(o){try{localStorage.setItem(KS,o.semua);localStorage.setItem(KT,JSON.stringify(o.tab));localStorage.removeItem(KM);return true;}catch(e){return false;}}
  /** Bila simpanan browser penuh (cuplikan tab, tampil.js), cuplikan dibuang dulu lalu dicoba lagi. Bila tetap ditolak, pilihan berlaku sampai halaman ditutup. */
  function tulis(o){if(simpan(o))return;try{W.TAMPIL.bersih();}catch(e){/* tanpa cuplikan */}simpan(o);}
  function salin(o){return {semua:o.semua,tab:Object.assign({},o.tab)};}
  P=baca();
  function pilihan(t,o){o=o||P;return o.tab[t]||o.semua;}
  function baru(t){return pilihan(t)==="baru";}
  /** Tab yang punya tampilan baru. Pengadaan, Realisasi, dan Label membuka halaman lain: belum punya. */
  function punya(t){return !!t&&!LUAR[t]&&(bisa||!!SUSUN[t]);}

  /* ---------- tab yang sedang dibuka ---------- */
  function ruang(){try{var n=W.NAVT;return (n&&n.inst()[n.aktif()])||null;}catch(e){return null;}}   // bukan W.TAB: nilainya dipinjam sebentar saat tab di belakang memproses jawaban server
  function tab(){var x=ruang();return x?x.t:String(W.TAB||(location.hash||"").replace("#","")||"pantau");}
  function nama(t){try{return String(W.namaTab?W.namaTab(t):t)||t;}catch(e){return t;}}
  /** Memasang tampilan pilihan tab t pada halaman dan menyesuaikan tombolnya. */
  function pasang(t){
    t=t||tab();var ada=punya(t),on=ada&&baru(t),b=D.getElementById("adbbtn");
    if(on&&bisa&&!(SUSUN[t]&&SUSUN[t].gayaSendiri))h.setAttribute("data-adb","1");else h.removeAttribute("data-adb");
    if(W.RAKA)W.RAKA.pasang(on&&bisa);   // T228: kepala, menu samping, dan angka ringkas bertema rak
    if(W.SSN)W.SSN.pasang();   // T230: susunan baru tiap tab, atau dikembalikan ke tempat asalnya
    if(kabarTab&&kabarTab!==t)tutupKabar();
    if(!b)return;
    var tx=on?"Tampilan lama":"Tampilan baru",tt="Tab "+nama(t)+" sekarang memakai tampilan "+(on?"baru":"lama")+". Tekan untuk memakai "+tx.toLowerCase()+" di tab ini saja. Diingat di browser ini.",ds=ada?"":"none";
    if(b.style.display!==ds)b.style.display=ds;if(b.textContent!==tx)b.textContent=tx;if(b.title!==tt)b.title=tt;
    taruh();
  }

  /* ---------- mengganti ---------- */
  /** Sesudah pilihan berubah: tab yang terlihat langsung berganti; ruang lain yang susunannya ikut berubah dimuat ulang saat dibuka. */
  function terapkan(dulu){
    var x=ruang(),t=tab(),ubah=function(k){return !!SUSUN[k]&&pilihan(k,dulu)!==pilihan(k);};pasang(t);
    try{var a=(W.NAVT&&W.NAVT.inst())||{};Object.keys(a).forEach(function(id){var y=a[id];
      if(y.bingkai){try{y.frame.contentWindow.TPL.ikut(P);}catch(e){/* bingkai belum siap: membaca sendiri saat dimuat */}}
      else if(y!==x&&ubah(y.t))y.dimuat=0;});}catch(e){/* tanpa tab ganda */}
    if(ubah(t)&&!(x&&x.bingkai))SUSUN[t].ganti(baru(t));
    try{W.dispatchEvent(new Event("resize"));}catch(e){/* abaikan */}   // kolom beku tabel diukur ulang
  }
  function ganti(){
    var t=tab();if(!punya(t)||!D.getElementById("pane"))return;var dulu=salin(P),v=baru(t)?"lama":"baru",o=baca();
    P.tab[t]=v;o.tab[t]=v;tulis(o);terapkan(dulu);
    kabarkan("Tab "+nama(t)+" memakai tampilan "+v+".","Terapkan ke semua tab",function(){semua(v);});
  }
  function semua(v){
    var dulu=salin(P);P={semua:v,tab:{}};tulis(P);terapkan(dulu);
    kabarkan("Semua tab memakai tampilan "+v+".","Urungkan",function(){var kini=salin(P);P=dulu;tulis(P);terapkan(kini);kabarkan("Pilihan tiap tab dikembalikan.");});
  }
  /** Dipanggil halaman induk untuk halaman di dalam bingkai (tab kedua dari menu yang sama). */
  function ikut(o){var t=tab(),dulu=pilihan(t);P=salin(o);pasang(t);if(SUSUN[t]&&dulu!==pilihan(t))SUSUN[t].ganti(baru(t));}

  /* ---------- kabar singkat di bawah kepala halaman ---------- */
  function tutupKabar(){clearTimeout(jeda);kabarTab="";var k=D.getElementById("adbinfo");if(k)k.remove();}
  function kabarkan(teks,tombol,fn){
    var fokus=D.activeElement&&D.activeElement.closest&&!!D.activeElement.closest("#adbinfo");tutupKabar();
    var k=D.createElement("div"),s=D.createElement("span"),top=D.querySelector(".top"),b,x=D.createElement("button");
    k.id="adbinfo";k.className="noprint";k.setAttribute("role","status");s.textContent=teks;k.appendChild(s);kabarTab=tab();
    if(tombol){b=D.createElement("button");b.type="button";b.className="lj";b.textContent=tombol;b.onclick=fn;k.appendChild(b);}
    x.type="button";x.className="x";x.setAttribute("aria-label","Tutup kabar");x.textContent="\u00d7";x.onclick=function(){tutupKabar();var a=D.getElementById("adbbtn");if(a)a.focus({preventScroll:true});};k.appendChild(x);
    k.style.top=Math.max(8,Math.round((top?top.getBoundingClientRect().bottom:0)+8))+"px";D.body.appendChild(k);if(fokus)(b||x).focus({preventScroll:true});
    function tahan(){clearTimeout(jeda);}function hitung(){clearTimeout(jeda);jeda=setTimeout(tutupKabar,9000);}
    k.addEventListener("mouseenter",tahan);k.addEventListener("focusin",tahan);k.addEventListener("mouseleave",hitung);k.addEventListener("focusout",hitung);hitung();
  }

  /* ---------- letak tombol ---------- */
  // Di komputer tombol kepala berderet dari kanan: tema, Halaman Utama, lonceng. Tombol ini di kiri yang paling kiri.
  function taruh(){
    var b=D.getElementById("adbbtn");if(!b)return;var tm=D.getElementById("tema"),r="",kiri=1e9;
    if(tm&&getComputedStyle(tm).position==="absolute"){[tm,D.querySelector(".top .homebtn"),D.getElementById("ntfbtn")].forEach(function(e){if(!e)return;var k=e.getBoundingClientRect();if(k.width&&k.left<kiri)kiri=k.left;});
      if(kiri<1e9)r=Math.max(12,Math.round(W.innerWidth-kiri+8))+"px";}
    if(b.style.right!==r)b.style.right=r;
  }
  function mulai(){
    var top=D.querySelector(".top");if(!top||D.getElementById("adbbtn"))return;
    var b=D.createElement("button");b.type="button";b.id="adbbtn";b.className="tg";b.onclick=ganti;top.appendChild(b);pasang();
    W.addEventListener("resize",taruh);
    // lonceng memasang diri belakangan dan lebarnya berubah saat angkanya berubah
    try{new MutationObserver(taruh).observe(top,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["style"]});}catch(e){/* letak awal saja */}
  }
  pasang();
  if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",mulai);else mulai();
  return {baru:baru,pasang:pasang,ikut:ikut,daftar:function(t,o){SUSUN[t]=o;}};
})();
