/* T234: tampilan baru halaman Minta TTD, "Meja stempel" (modul MJS). Dimuat minta-ttd.html hanya bila tampilan baru dipilih, SEBELUM minta-ttd.js.
   - Isi halaman diganti di sini dengan id yang sama, jadi pembacaan PDF, pengiriman, kode, alasan unggah ulang, dan riwayat admin tetap dikerjakan minta-ttd.js.
   - Halaman PPBJ digambar pdf.js di atas meja, kotak Bagian Gudang disorot. minta-ttd.js memberi kabar lewat TTDH(kejadian, data).
   - Gambar tanda tangan tidak pernah dikirim terpisah: stempel di layar hanya tulisan, lalu halaman hasil dari server yang ditampilkan. */
var MJS=(function(){
  "use strict";
  var D=document,W=window,L=null,no=0,ang=0;
  function $(i){return D.getElementById(i);}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function px(n){return n.toFixed(1)+"px";}
  function kerangka(){
    var roda="";for(var i=0;i<3;i++){roda+='<span class="rd"><span class="pt">';for(var j=-1;j<10;j++)roda+="<i>"+(j<0?"":j)+"</i>";roda+="</span></span>";}
    var h=D.createElement("div");h.className="hal mejah";
    h.innerHTML=HB.kepala("Minta TTD Staff Gudang",'<div class="pth"><button id="tabMinta" class="on" type="button">Minta TTD</button><button id="tabRiwayat" type="button">Riwayat (admin)</button></div>')+
     '<section id="pMinta"><input id="berkas" type="file" accept="application/pdf,.pdf"><label class="bsr" for="berkas" id="mj-jd">Pilih PDF PPBJ</label><div id="baca" class="psn" role="status"></div>'+
     '<div class="mjg"><div class="mj"><div class="alas" id="mj-alas" tabindex="0" aria-label="Halaman PPBJ"><div class="ker kos" id="mj-ker"><label for="berkas"><b>Taruh PPBJ di sini</b><span>Tekan untuk memilih, atau seret PDF asli dari sistem ke meja ini. Foto dan hasil scan tidak bisa dibaca.</span></label></div></div><i class="tepi" aria-hidden="true"></i></div>'+
     '<div class="smp" id="fMinta"><div class="g2"><label class="is">Nama<input id="nama" maxlength="60" autocomplete="name"></label><label class="is">Departemen<input id="dept" maxlength="60" autocomplete="organization"></label></div>'+
     '<div class="stp" id="mj-stp"><i class="gg" aria-hidden="true"></i><div class="bd"><label for="kodeAkses">Kode dari Staff Gudang</label><div class="rds">'+roda+'<input id="kodeAkses" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" aria-label="Kode dari Staff Gudang, 3 angka"></div></div><i class="kr" aria-hidden="true"></i></div>'+
     '<p class="cat2">Tiga angka. Kode berganti setiap kali satu PPBJ selesai ditandatangani.</p>'+
     '<div id="alasanBox" hidden><p class="err" id="alasanMsg"></p><label class="is">Alasan unggah ulang (wajib)<textarea id="alasan" rows="2" maxlength="300"></textarea></label></div>'+
     '<button id="kirim" class="tp utm" type="button" disabled>Bubuhkan tanda tangan</button><div id="status" class="note" role="status"></div></div><div id="hasil" role="status"></div></div>'+
     '<p class="cat2 kaki">Tanda tangan berupa gambar elektronik dengan kode verifikasi, bukan tanda tangan digital bersertifikat. Lampiran lain tidak ditandatangani. Setiap permintaan tercatat dan diberitahukan ke Staff Gudang.</p></section>'+
     '<section id="pRiwayat" hidden><div class="masuk" id="masuk" hidden><h2>Riwayat untuk admin</h2><label class="is">Kode admin<input id="pin" type="password" autocomplete="off"></label><button id="btnMasuk" class="tp utm" type="button">Masuk</button><div id="masukMsg" class="err"></div></div>'+
     '<div id="isiRiwayat" hidden><input id="q" class="bsr" placeholder="Cari No PPBJ, nama, proyek" aria-label="Cari riwayat"><div id="ringkas" class="psn"></div><div class="alt"><button id="btnKode" type="button" class="tp">Lihat kode TTD sekarang</button><button id="btnKodeGanti" type="button" class="tp">Ganti kode</button><button id="btnUji" type="button" class="tp">Uji pengolah PDF</button><button id="btnKeluar" type="button" class="tp">Keluar</button></div><div id="kodeBox"></div><div id="ujiHasil"></div><div id="daftar"></div></div></section>';
    [].slice.call(D.body.children).forEach(function(e){if(e.tagName!=="SCRIPT"&&e.id!=="toast")e.remove();});
    D.body.className="";D.body.insertBefore(h,D.body.firstChild);HB.pasang();
    var k=$("kodeAkses");k.addEventListener("input",function(){setTimeout(roda3,0);});
    var a=$("mj-alas");["dragover","dragenter"].forEach(function(n){a.addEventListener(n,function(e){e.preventDefault();a.classList.add("seret");});});["dragleave","drop"].forEach(function(n){a.addEventListener(n,function(){a.classList.remove("seret");});});
    a.addEventListener("drop",function(e){e.preventDefault();var f=e.dataTransfer&&e.dataTransfer.files;if(!f||!f.length)return;var b=$("berkas");try{b.files=f;}catch(x){return;}b.dispatchEvent(new Event("change"));});
    var t=0,lw=innerWidth;W.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){if(innerWidth!==lw&&L){lw=innerWidth;gambarHal(L.buf,L.hal,L.kotak,L.jadi);}},200);});
  }
  /** Roda angka mengikuti isi kotak kode. */
  function roda3(){var v=$("kodeAkses").value;[].forEach.call(D.querySelectorAll(".rd"),function(r,i){var c=v.charAt(i);r.firstChild.style.transform="translateY("+(-(c===""?0:+c+1)*100/11)+"%)";r.classList.toggle("on",i===Math.min(v.length,2));});}
  function kosong(){
    L=null;no++;var k=$("mj-ker");if(!k)return;D.body.classList.remove("selesai");
    k.className="ker kos";k.style.width=k.style.height="";k.innerHTML='<label for="berkas"><b>Taruh PPBJ di sini</b><span>Tekan untuk memilih, atau seret PDF asli dari sistem ke meja ini. Foto dan hasil scan tidak bisa dibaca.</span></label>';
    $("mj-jd").textContent="Pilih PDF PPBJ";
  }
  /** Menggambar halaman yang memuat kotak Bagian Gudang, lalu menggeser meja sampai kotaknya terlihat. */
  async function gambarHal(buf,hal,kotak,jadi){
    var ini=++no,a=$("mj-alas"),k=$("mj-ker");L={buf:buf,hal:hal,kotak:kotak,jadi:jadi};
    var doc=await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0)),verbosity:0}).promise,p=await doc.getPage(hal),v1=p.getViewport({scale:1}),lb=a.clientWidth-(HB.hp()?24:64),
      sk=Math.max(lb/v1.width,HB.hp()?1.05:.9),v=p.getViewport({scale:sk}),r=Math.min(2,W.devicePixelRatio||1),c=D.createElement("canvas");
    c.width=Math.round(v.width*r);c.height=Math.round(v.height*r);c.style.width=px(v.width);c.style.height=px(v.height);c.setAttribute("role","img");c.setAttribute("aria-label","Halaman "+hal+" PPBJ"+(jadi?", sudah ditandatangani":", kotak Bagian Gudang disorot"));
    await p.render({canvasContext:c.getContext("2d"),canvas:c,viewport:p.getViewport({scale:sk*r})}).promise;if(ini!==no)return;
    k.className="ker";k.style.width=px(v.width);k.style.height=px(v.height);k.innerHTML="";k.appendChild(c);
    var s=D.createElement("div");s.className="srt"+(jadi?" jadi":"");s.id="mj-srt";s.style.cssText="left:"+px((kotak.kiri-4)*sk)+";top:"+px((kotak.atas-4)*sk)+";width:"+px((kotak.kanan-kotak.kiri+8)*sk)+";height:"+px((kotak.bawah-kotak.atas+8)*sk);
    if(!jadi)s.innerHTML="<span>Tanda tangan di sini</span>";k.appendChild(s);keKotak(false);
  }
  function keKotak(halus){var a=$("mj-alas"),s=$("mj-srt");if(!s)return;var o={left:s.offsetLeft+s.offsetWidth/2-a.clientWidth/2+$("mj-ker").offsetLeft,top:s.offsetTop+s.offsetHeight/2-a.clientHeight*.56+$("mj-ker").offsetTop,behavior:halus&&!HB.diam()?"smooth":"auto"};a.scrollTo(o);}
  /* ---------- stempel di atas kertas ---------- */
  function naikkan(){
    $("mj-stp").classList.add("pakai");var s=$("mj-srt");if(!s)return;keKotak(true);if(HB.hp())$("mj-alas").scrollIntoView({block:"center",behavior:HB.diam()?"auto":"smooth"});
    var t=D.createElement("div");t.className="stp di";t.id="mj-di";t.setAttribute("aria-hidden","true");t.innerHTML='<i class="gg"></i><div class="bd"></div><i class="kr"></i>';t.style.left=px(s.offsetLeft+s.offsetWidth/2);t.style.top=px(s.offsetTop+s.offsetHeight/2);$("mj-ker").appendChild(t);
  }
  function turunkan(){$("mj-stp").classList.remove("pakai");var t=$("mj-di");if(t)t.remove();}
  function tekan(r){
    var t=$("mj-di"),s=$("mj-srt"),j=HB.diam()?0:420;if(t)t.classList.add("tekan");
    setTimeout(function(){if(s){s.className="srt jadi";s.innerHTML='<b class="cp">Sudah ditandatangani<small>'+esc(r.waktu)+"</small></b>";}},j);
    setTimeout(function(){turunkan();var b=atob(r.pdf||""),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);if(L&&u.length)gambarHal(u.buffer,L.hal,L.kotak,true).catch(function(){});},j?1500:0);
  }
  /** Kabar dari minta-ttd.js. */
  function kabar(n,d){
    if(n==="pilih"){ang++;kosong();}
    else if(n==="baca"){$("mj-jd").textContent=d.baca.nomor;if(d.baca.kotak)gambarHal(d.buf,d.baca.hal,d.baca.kotak,false).catch(function(){});}
    else if(n==="kirim")naikkan();
    else if(n==="gagal"){turunkan();roda3();}
    else if(n==="jadi"){tekan(d);roda3();D.body.classList.add("selesai");$("mj-jd").textContent=d.nomor;
      var b=D.createElement("button");b.type="button";b.className="tp";b.textContent="PPBJ berikutnya";b.onclick=function(){$("hasil").innerHTML="";kosong();$("berkas").focus();};var a=D.querySelector("#hasil .act");if(a)a.appendChild(b);}
  }
  kerangka();
  return {kabar:kabar,roda:roda3};
})();
var TTDH=MJS.kabar;
