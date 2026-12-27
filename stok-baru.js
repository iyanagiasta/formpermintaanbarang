/* T229: tampilan baru tab Stok & Harga (kanvas Stok.dc.html). Tampilan lama (admin.html drawStok + admin-hp.js) tetap ada sebagai cadangan.
   - Hanya tampilan: aksi server, pencarian (IDX.stokList), hitungan nilai, dan alat unggah (STOKALAT di admin.html) sama dengan yang lama.
   - Semua barang berasal dari indeks bersama (cari-indeks.js), jadi saringan, urutan, dan jumlahnya dihitung di browser. Bila indeks gagal, daftar lengkap diminta ke server.
   - Sebelum menyimpan koreksi atau harga, angka terbaru selalu diperiksa ke server (aturan yang dulu hanya ada di HP).
   - Kode rak ditulis apa adanya seperti di data; tingkat dan kolom hanya dipisah bila memang tertulis "tingkat"/"kolom".
   - Keadaan tiap tab Stok (boleh lebih dari satu) disimpan di elemen ruang tabnya (el.__stb). Gaya dasar memakai mutasi-baru.css (.mtb), tambahannya di stok-baru.css. */
var STB=(function(){
  "use strict";
  var W=window,D=document,B=MTB.bersama,nf=B.nf,rpn=B.rpn,PUTUS="Gagal terhubung ke server.",EPS=1e-9;
  var CHIP=[["semua","Semua"],["ada","Ada stok"],["kosong","Kosong"],["harga","Belum ada harga"],["bekas","Ada bekas"]];
  /* "buka" = membuka isi alat yang sama dengan tampilan lama; "langsung" = dikerjakan saat ditekan, juga sama dengan yang lama */
  var ALAT=[["unggah","Unggah stok","Excel atau CSV, satu file untuk satu sumber"],["hitung","Impor hasil hitung","Hasil opname dari Excel"],["harga","Unggah harga satuan","Kolom Kode Barang dan Harga"],
    ["po","Harga dari PDF pembelian","Purchase Order Detail Accurate"],["acc","Harga dari PDF daftar barang","Daftar Barang dan Jasa Accurate"],["jenis","Jenis dan kategori barang","Jasa, Persediaan, Non Persediaan"],
    ["nilai","Nilai pemakaian stok","Moka, Accurate, dan tiap proyek"],["rak","Tarik rak dari Cari Barang","Otomatis tiap pagi, tekan untuk sekarang",1],["sinkron","Sinkron ke Cari Barang","Otomatis tiap stok berubah, tekan untuk sekarang",1],["unduh","Unduh stok","Excel: Accurate, Moka, Bekas, atau semua"]];
  var KOL=[["rak","Rak",1],["nama","Barang",1],["0","Bekas",0],["1","Moka",0],["2","Accurate",0],["total","Total",0],["harga","Harga",0],["nilai","Nilai",0]];
  var KATA={rak:"rak",nama:"nama barang","0":"stok Bekas","1":"stok Moka","2":"stok Accurate",total:"total stok",harga:"harga",nilai:"nilai"};

  /* ---------- alat kecil ---------- */
  function sumb(){return typeof SUMB!=="undefined"&&SUMB.length?SUMB:["Bekas","Moka","Accurate"];}
  function kk(s){return String(s==null?"":s).trim().toLowerCase().replace(/[^a-z0-9]/g,"");}
  function kunci(k){return String(k==null?"":k).trim().toUpperCase();}
  function bul(x){return Math.round((Number(x)||0)*1000)/1000;}
  function lencana(kode){return W.OLH?W.OLH(kode):"";}
  function fokus(id){var e=D.getElementById(id);if(e)e.focus({preventScroll:true});return e;}
  /** Stok yang diketik. Titik diikuti tiga angka = ribuan ("1.500" = seribu lima ratus), koma = desimal. Bukan angka = NaN. */
  function stokAngka(x){var t=String(x==null?"":x).trim().replace(/\s/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".");return /^\d+(\.\d+)?$/.test(t)?Number(t):NaN;}
  /** Harga yang diketik, dibaca persis seperti server (hargaParse_ di Code.gs, T135). Huruf atau tanda minus = NaN. */
  function hargaAngka(v){
    var t=String(v==null?"":v).trim();if(!/\d/.test(t)||/[^\d.,\s]/.test(t.replace(/^rp\.?/i,"")))return NaN;t=t.replace(/^rp\.?/i,"").replace(/[^\d.,]/g,"");
    var ti=t.lastIndexOf("."),ko=t.lastIndexOf(",");
    if(ti>=0&&ko>=0){var dec=ti>ko?".":",";t=t.split(dec==="."?",":".").join("").replace(dec,".");}
    else if(/^\d{1,3}([.,]\d{3})+$/.test(t))t=t.replace(/[.,]/g,"");
    else{var sep=ti>=0?".":",",p=t.split(sep);if(p.length>2)return NaN;t=p.join(".");}
    return Number(t);
  }
  function hargaKirim(v){return String(v).trim().replace(/^rp\.?/i,"").replace(/[^\d.,]/g,"");}

  /* ---------- rak ---------- */
  function rakBersih(r){r=String(r==null?"":r).trim();return r.replace(/^rak(?:[\s.:-]+|(?=\d))/i,"").trim()||r;}
  function rakUrai(r){
    r=rakBersih(r);var m=/^(.*?)[\s,;|·/-]*\btingkat\s*[.:]?\s*([\w]+)(?:[\s,;|·/-]*\bkolom\s*[.:]?\s*([\w]+))?$/i.exec(r);
    return m&&m[1]?{r:m[1],t:m[2],k:m[3]||""}:{r:r,t:"",k:""};
  }
  function rakAnak(o){return [o.t?"tingkat "+esc(o.t):"",o.k?"kolom "+esc(o.k):""].filter(Boolean).join("<br>");}

  /* ---------- keadaan satu ruang tab ---------- */
  function S0(el){return {el:el,lebar:0,kl:"",q:"",chip:"ada",urut:{k:"rak",naik:true,sendiri:false},pilih:"",sheet:false,alat:false,buka:"",f:null,baru:null,token:0,antre:[],galat:"",sibuk:false,L:[],hasil:null,cad:null,mut:null,y:0};}
  function st(el){el=el||pane();if(!el.__stb){el.__stb=S0(el);pasang(el);}return el.__stb;}
  function aktif(){return TPL.baru("stok");}
  /** Isi ruang tab ini buatan kita, bukan cuplikan tampilan terakhir (tampil.js) atau tampilan lama. */
  function jadi(S){return !!S.akar&&S.el.contains(S.akar);}

  /* ---------- data ---------- */
  var IX={L:null,m:{}};
  /** Peta kode ke baris indeks; dibangun ulang hanya bila indeks berganti. */
  function peta(){var L=IDX.semua();if(IX.L!==L){IX={L:L,m:{}};L.forEach(function(b){IX.m[kunci(b.kode)]=b;});}return IX.m;}
  function adaIdx(){return !!(W.IDX&&IDX.ada());}
  function teksB(b){return b.nama+" "+b.kode;}
  /** Semua barang yang cocok dengan ketikan. Isi dan urutannya sama dengan tampilan lama; isi rak yang disebut ditaruh paling atas. */
  function hitung(S){
    var q=S.q.trim(),L,m=adaIdx()?peta():null,n0=kk(rakBersih(q)),kata=/^rak\b/i.test(q),R=[],ada={};
    if(m)L=IDX.stokList(kata?"":q,{hanyaStok:false,semua:true}).data.map(function(x){var b=m[kunci(x.kode)];x.rak=b?b.rak:"";return x;});
    else{L=(S.cad||[]);if(q&&!kata&&W.CARI&&CARI.tokens(q).length){var hs=CARI.saring(L,q,teksB,5000);L=hs.hasil;}}
    var brs=q&&n0;S.ketRak="";S.isiRak=false;
    if(brs){
      var semua=m&&!kata?IDX.semua().filter(function(b){return b.jasa!==1&&b.rak;}):L;
      R=semua.filter(function(b){return b.rak&&kk(rakBersih(b.rak))===n0;});
      if(!R.length&&kata)R=semua.filter(function(b){return b.rak&&kk(rakBersih(b.rak)).indexOf(n0)===0;});
      if(R.length){
        S.ketRak=nf(R.length)+" barang di rak "+rakBersih(q);S.isiRak=kata;
        if(!kata){R=R.map(function(b){ada[b.kode]=1;return {mirip:false,kode:b.kode,nama:b.nama,satuan:b.satuan,q:b.q.slice(),total:b.total,harga:b.harga,rak:b.rak};});L=R.concat(L.filter(function(x){return !ada[x.kode];}));}
        else L=R;
      }else if(kata)L=m?IDX.stokList(q,{hanyaStok:false,semua:true}).data.map(function(x){var b=m[kunci(x.kode)];x.rak=b?b.rak:"";return x;}):CARI.saring(L,q,teksB,5000).hasil;
    }
    var r={n:{}};CHIP.forEach(function(c){r.n[c[0]]=0;});
    L.forEach(function(b){CHIP.forEach(function(c){if(lolos(b,c[0]))r.n[c[0]]++;});});
    r.tanpa=r.n.harga;S.semua=L;S.hasil=r;saring(S);
  }
  /** "Belum ada harga" = berstok Moka atau Accurate tetapi harganya kosong, sama dengan angka di tampilan lama. */
  function lolos(b,c){return c==="ada"?b.total>0:c==="kosong"?!(b.total>0):c==="harga"?b.total>0&&b.harga==null&&b.q[1]+b.q[2]>0:c==="bekas"?b.q[0]>0:true;}
  var KOLA=null;function banding(a,b){if(!KOLA){try{KOLA=new Intl.Collator("id",{numeric:true,sensitivity:"base"});}catch(e){KOLA={compare:function(x,y){return x<y?-1:x>y?1:0;}};}}return KOLA.compare(a,b);}
  function nilai(b){return b.harga==null?null:(b.q[1]+b.q[2])*b.harga;}
  /** Selagi mencari nama, yang paling cocok di atas sampai judul kolom ditekan. Isi satu rak tetap diurutkan seperti biasa. */
  function relevan(S){return !!S.q.trim()&&!S.isiRak&&!S.urut.sendiri;}
  function saring(S){
    var r=S.hasil;r.moka=r.acc=r.nMoka=r.nAcc=0;   // angka ringkas = semua hasil pencarian; stok 0 atau minus hanya ikut di saringan Semua, sama dengan tampilan lama
    S.semua.forEach(function(b){if(S.chip!=="semua"&&!(b.total>0))return;r.moka+=b.q[1];r.acc+=b.q[2];if(b.harga!=null){r.nMoka+=b.q[1]*b.harga;r.nAcc+=b.q[2]*b.harga;}});
    var u=S.urut,k=u.k,arah=u.naik?1:-1,L=S.semua.filter(function(b){return lolos(b,S.chip);});
    if(!relevan(S)){
      var v=k==="rak"?function(b){return rakBersih(b.rak)||null;}:k==="nama"?function(b){return b.nama;}:k==="total"?function(b){return b.total;}:k==="harga"?function(b){return b.harga;}:k==="nilai"?nilai:function(b){return b.q[+k];};
      var H=L.map(function(b,i){return {b:b,v:v(b),i:i};}),teks=k==="rak"||k==="nama";
      H.sort(function(a,b){if(a.v==null||b.v==null)return a.v==null&&b.v==null?a.i-b.i:a.v==null?1:-1;return (teks?banding(a.v,b.v):a.v-b.v)*arah||(k==="rak"?banding(a.b.nama,b.b.nama):0)||a.i-b.i;});
      L=H.map(function(x){return x.b;});
    }
    S.L=L;
  }
  function baris(S,kode){
    var k=kunci(kode);if(!k)return null;if(adaIdx()){var b=peta()[k];if(b)return b;}
    return (S.cad||[]).filter(function(x){return kunci(x.kode)===k;})[0]||null;
  }
  /** Angka yang baru disimpan langsung dipakai di layar; indeks dari server menyusul sendiri (IDX.sesudahApi). */
  function tambal(S,kode,o){
    [adaIdx()?peta()[kunci(kode)]:null].concat((S.cad||[]).filter(function(x){return kunci(x.kode)===kunci(kode);})).forEach(function(b){if(!b)return;
      if(o.q){b.q=o.q.slice();b.total=bul(b.q[0]+b.q[1]+b.q[2]);}if("harga" in o)b.harga=o.harga>0?o.harga:null;});
  }
  async function muatCadangan(S){var r=await api({action:"adminStokList",q:"",hanyaStok:false,semua:true});if(!r||!r.ok)throw new Error((r&&r.msg)||"Gagal.");if(r.sumber)SUMB=r.sumber;S.cad=(r.data||[]).map(function(x){x.rak="";return x;});}
  /** Dipanggil loadStok: tab dibuka, dimuat ulang, atau sesudah alat menyimpan sesuatu. Isi lama tetap terlihat selama menunggu. */
  async function buka(paksa){
    var S=st(),e0=S.el.querySelector("#sq");if(!S.akar&&e0&&!e0.closest(".stb")){var h0=S.el.querySelector("#hs");S.q=e0.value||"";S.chip=h0&&!h0.checked?"semua":"ada";}   // sebelumnya tampilan lama
    S.el.classList.add("mtb-p");var my=S.muat=(S.muat||0)+1;S.galat="";if(paksa!==true&&!(S.f&&S.f.sibuk)){S.f=null;S.mut=null;S.sheet=false;}
    if(paksa===true&&jadi(S)){/* isian dan alat yang sedang dibuka tidak disentuh */}
    else if(adaIdx()||S.cad){hitung(S);gambar(S);}
    else if(!jadi(S))S.el.innerHTML='<div class="card msg">Memuat...</div>';
    S.sibuk=true;tandaSibuk(S);var ok=false,v0=adaIdx()?IDX.semua():null;
    try{if(W.IDX)ok=paksa===true?((await IDX.segarkan())||false):((await IDX.segar(60000))&&IDX.ada());}catch(e){ok=false;}
    if(my!==S.muat)return;
    var gagal=false;
    if(!adaIdx()){try{await muatCadangan(S);}catch(e){gagal=true;}}
    else if(paksa===true?!ok:IDX.umur()>60000)gagal=true;        // indeks lama masih ada, tetapi pembaruannya gagal
    if(my!==S.muat)return;
    S.sibuk=false;S.galat=gagal?PUTUS:"";
    if(!adaIdx()&&!S.cad){if(aktif()){S.el.innerHTML='<div class="mtb stb" data-tanpa-geser="1"><div class="m-pt" style="padding-top:20px">'+hPita(S)+'</div></div>';S.akar=S.el.firstElementChild;}return;}
    if(v0&&IDX.semua()===v0&&jadi(S)){tandaSibuk(S);bagian(S,"pt",hPita(S));gambarHit(S);return;}   // tidak ada yang berubah
    segarkan(S);
  }
  /** Sesudah data baru datang: daftar dan angka diganti, tetapi isian yang sedang dikerjakan tidak disentuh. */
  function segarkan(S){
    if(!aktif())return;hitung(S);
    if(!jadi(S)||!S.el.querySelector(".stb .m-tb")){if(!jadi(S)||!S.buka)gambar(S);else{tandaSibuk(S);bagian(S,"pt",hPita(S));}return;}
    tandaSibuk(S);bagian(S,"pt",hPita(S));gambarBaris(S);gambarIsi(S,true);
    if(S.f)sekarang(S);else gambarDus(S);
  }
  if(W.IDX)IDX.bagi(function(){   // indeks diperbarui dari mana pun (tab lain menyimpan, atau muat di belakang)
    try{var p=D.getElementById("pane"),S=p&&p.__stb;if(!S||!aktif()||!jadi(S)||S.sibuk||(S.f&&S.f.sibuk))return;if(S.idxL===IDX.semua()){gambarHit(S);return;}segarkan(S);}catch(e){/* abaikan */}
  });

  /* ---------- gambar: kerangka ---------- */
  function tandaSibuk(S){var m=S.el.querySelector(".stb");if(m){m.classList.toggle("sibuk",S.sibuk);m.setAttribute("aria-busy",S.sibuk?"true":"false");}}
  function kelas(S){var g=B.kelas(S),m=S.el.querySelector(".stb");if(m){m.classList.toggle("lbr",S.lebar>=1140);m.classList.toggle("sdg",S.kl==="w2"&&S.lebar<740);}return g;}
  function gambar(S){
    S.token++;S.antre=[];S.penuh=false;S.kl=B.susunan(S);if(adaIdx())S.idxL=IDX.semua();
    if(S.buka){gambarBuka(S);return;}
    var fk=B.ingatFokus(S);
    S.el.innerHTML='<div class="mtb stb" data-tanpa-geser="1"><div class="m-cr">'+hCari(S)+'</div><div class="m-br">'+hBaris(S)+'</div><div class="m-al">'+hAlat(S)+'</div><div class="m-pt">'+hPita(S)+'</div>'+
      '<div class="m-is"><div class="m-an'+(S.angka?" buka":"")+'">'+hAngka(S)+'</div><div class="dua"><div class="m-tb">'+hTabel(S)+'</div><div class="m-du"></div></div></div></div>';S.akar=S.el.firstElementChild;
    pastikanPilih(S,true);sesudah(S,fk);gambarDus(S);
  }
  function sesudah(S,fk){
    kelas(S);if(W.RAKA)W.RAKA.sapu(S.el);tandaSibuk(S);
    if(fk){var e=fk.id?D.getElementById(fk.id):null;
      if(!e&&fk.a)e=[].slice.call(S.el.querySelectorAll('[data-a="'+fk.a+'"]')).filter(function(x){return x.getAttribute("data-v")===fk.v;})[0];
      if(e&&S.el.contains(e)&&e!==D.activeElement){try{e.focus({preventScroll:true});if(fk.s!=null&&e.setSelectionRange)e.setSelectionRange(fk.s,fk.e);}catch(x){/* abaikan */}}}
    var b=S.el.querySelector(".srs"),o=b&&b.querySelector(".on");if(o&&b.scrollWidth>b.clientWidth)b.scrollLeft=Math.max(0,o.offsetLeft-b.offsetLeft-(b.clientWidth-o.offsetWidth)/2);
    B.sambung(S);
  }
  function bagian(S,k,h){var e=S.el.querySelector(".stb .m-"+k);if(!e)return;var fk=B.ingatFokus(S);e.innerHTML=h;sesudah(S,fk);}
  function gambarBaris(S){bagian(S,"br",hBaris(S));}
  function gambarAlat(S){gambarBaris(S);bagian(S,"al",hAlat(S));}
  function gambarHit(S){var e=S.el.querySelector(".stb .hit");if(e)e.innerHTML=hHitung(S);}
  function gambarIsi(S,tetap){
    if(adaIdx())S.idxL=IDX.semua();S.token++;S.antre=[];S.penuh=!!tetap&&S.el.querySelectorAll("tbody tr[data-k]").length>120;
    pastikanPilih(S,!tetap);bagian(S,"an",hAngka(S));bagian(S,"tb",hTabel(S));
  }
  /** Di layar lebar selalu ada satu barang di label kardus. Barang yang baru dikoreksi tetap di label walau keluar dari saringan. */
  function pastikanPilih(S,ganti){
    var ada=S.pilih&&S.L.some(function(b){return b.kode===S.pilih;});if(ada||(!ganti&&S.pilih&&baris(S,S.pilih)))return;
    if(S.f)return;S.pilih=S.L.length?S.L[0].kode:"";S.mut=null;
  }

  /* ---------- gambar: atas ---------- */
  var KACA='<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M27 27 37 37M17 31a14 14 0 1 1 0-28 14 14 0 0 1 0 28Z"></path></svg>';
  var SILANG='<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M9 9 31 31M31 9 9 31"></path></svg>';
  function hCari(S){return '<div class="crw"><input class="cari" id="sq" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="Cari barang atau rak" placeholder="Cari barang atau rak" value="'+esc(S.q)+'"><button type="button" class="kcc" data-a="kosongcari" aria-label="'+(S.q?"Kosongkan pencarian":"Cari")+'">'+(S.q?SILANG:KACA)+'</button></div>';}
  function hBaris(S){var r=S.hasil;
    return '<div class="brl"><div class="srs" role="group" aria-label="Saringan">'+CHIP.map(function(c){var on=S.chip===c[0];return '<button type="button" class="sr'+(on?" on":"")+'" data-a="chip" data-v="'+c[0]+'" aria-pressed="'+on+'">'+c[1]+' <span class="jm">'+nf(r.n[c[0]])+'</span></button>';}).join("")+'</div>'+
      '<button type="button" class="tb" data-a="segar">Segarkan</button><button type="button" class="tb" data-a="alat" aria-expanded="'+S.alat+'">'+(S.alat?"Tutup alat":"Impor dan unduh")+'</button></div>';}
  function hAlat(S){return S.alat?'<div class="alat">'+ALAT.filter(function(a){return a[0]!==S.buka;}).map(function(a){return '<button type="button" data-a="'+(a[3]?"langsung":"buka")+'" data-v="'+a[0]+'">'+a[1]+'<small>'+a[2]+'</small></button>';}).join("")+'</div>':"";}
  function jam(){var t=0;try{t=adaIdx()?IDX.waktu():0;}catch(e){t=0;}if(!t)return "";var d=new Date(t);return String(d.getHours()).padStart(2,"0")+"."+String(d.getMinutes()).padStart(2,"0");}
  function hPita(S){
    var h="",ada=adaIdx()||S.cad;
    if(S.galat)h+='<div class="pt gal" role="alert"><span>'+esc(S.galat)+(ada?" Yang tampil di bawah masih data sebelumnya"+(jam()?", jam "+jam():"")+".":" Periksa internet, lalu coba lagi.")+'</span><button type="button" class="tb" data-a="ulang">Coba lagi</button></div>';
    else if(ada&&!adaIdx())h+='<div class="pt" role="status"><span>Daftar cadangan dari server: kode rak tidak ikut termuat.</span><button type="button" class="tb" data-a="ulang">Muat lagi</button></div>';
    return h;
  }
  function hAngka(S){
    var r=S.hasil,on=S.chip==="harga",a=[[nf(r.moka),"Stok Moka","Nilai "+rpn(r.nMoka)],[nf(r.acc),"Stok Accurate","Nilai "+rpn(r.nAcc)],[rpn(r.nMoka+r.nAcc),"Total nilai persediaan (Moka + Accurate)",""]];
    return '<div class="ang stk">'+a.map(function(x){return '<div><b>'+x[0].replace(/\u00a0/g," ")+'</b><span>'+x[1]+'</span>'+(x[2]?'<small>'+x[2]+'</small>':"")+'</div>';}).join("")+
      '<button type="button" class="'+(on?"on":"")+'" data-a="chip" data-v="'+(on?"ada":"harga")+'" data-d="1" aria-pressed="'+on+'"><b>'+nf(r.tanpa)+'</b><span>Barang berstok belum ada harga</span></button></div>';
  }

  /* ---------- gambar: daftar ---------- */
  function hHitung(S){
    var u=S.urut,q=S.q.trim(),lain=S.hasil.n.semua-S.L.length,t=nf(S.L.length)+" barang"+(S.isiRak?" di rak "+esc(rakBersih(q)):"")+(relevan(S)?", yang paling cocok di atas":", urut "+KATA[u.k]+(u.k==="rak"||u.k==="nama"?(u.naik?"":" terbalik"):u.naik?" terkecil":" terbesar"));
    return '<span>'+(S.ketRak&&!S.isiRak?esc(S.ketRak)+". ":"")+t+'.'+(jam()?" Data jam "+jam()+".":"")+'</span><span class="hpr"> Nilai persediaan '+rpn(S.hasil.nMoka+S.hasil.nAcc)+(S.hasil.tanpa?", "+nf(S.hasil.tanpa)+" belum ada harga":"")+'. <button type="button" class="lnk" data-a="angka" aria-expanded="'+!!S.angka+'">'+(S.angka?"Tutup rincian":"Rincian nilai")+'</button></span>'+(S.chip==="harga"&&S.hasil.tanpa?' <button type="button" class="lnk" data-a="xharga">Unduh Excel untuk diisi</button>':"")+(q&&S.chip!=="semua"&&lain>0?' <button type="button" class="lnk" data-a="chip" data-v="semua" data-l="1">'+nf(lain)+' lagi di luar saringan '+esc(CHIP.filter(function(c){return c[0]===S.chip;})[0][1])+'</button>':"");
  }
  function hKosong(S){
    var q=S.q.trim(),n=S.hasil.n.semua,c=CHIP.filter(function(x){return x[0]===S.chip;})[0][1];
    if(!q)return '<div class="kosong">'+(S.chip==="harga"?"Semua barang berstok sudah punya harga.":"Tidak ada barang di saringan "+esc(c)+".")+'</div>';
    return '<div class="kosong">'+(n?"Tidak ada yang cocok di saringan "+esc(c)+", tetapi ada "+nf(n)+" barang di luar saringan itu.":'Tidak ada barang yang cocok dengan "'+esc(q)+'". Coba kata lain.')+(n?'<div style="margin-top:12px"><button type="button" class="tb" data-a="chip" data-v="semua">Lihat semua yang cocok</button></div>':"")+'</div>';
  }
  function hTabel(S){
    var u=S.urut,L=S.L,h='<div class="hit" role="status">'+hHitung(S)+'</div>';
    if(!L.length)return h+hKosong(S);
    h+='<table class="t kl"><thead><tr>'+KOL.map(function(k){var on=u.k===k[0]&&!relevan(S);return '<th scope="col" class="k-'+k[0]+(k[2]?" ki":"")+'" aria-sort="'+(on?(u.naik?"ascending":"descending"):"none")+'"><button type="button" data-a="urut" data-v="'+k[0]+'">'+k[1]+(on?'<span aria-hidden="true">'+(u.naik?" ↑":" ↓")+'</span>':"")+'</button></th>';}).join("")+'</tr></thead>'+
      B.badan(S,L.length,function(i){return hBarisB(S,L[i]);})+'</table>';
    return h+'<p class="kaki">'+hKaki(S)+'</p>';
  }
  function hKaki(S){
    var m=0,a=0,t=0;S.L.forEach(function(b){if(b.harga!=null){m+=b.q[1]*b.harga;a+=b.q[2]*b.harga;}else if(lolos(b,"harga"))t++;});
    return '<b>Yang tampil: '+nf(S.L.length)+' barang. Nilai Moka '+rpn(m)+', Accurate '+rpn(a)+', total '+rpn(m+a)+'.</b>'+(t?" "+nf(t)+" barang berstok belum ada harga, jadi belum terhitung.":"")+'<br>Nilai adalah stok Moka dan Accurate dikali harga satuan di sheet Harga. Perkiraan, bukan angka resmi Accurate atau Moka. Bekas tidak dinilai.';
  }
  function sel(x){return '<td class="ak'+(x<0?" mrt":x?"":" nol")+'">'+nf(x)+'</td>';}
  function hRak(r){if(!r)return '<span class="nol" aria-label="Belum ada rak">-</span>';var o=rakUrai(r),n=o.r.length,a=rakAnak(o);return '<span class="rkb"><span class="rk'+(n>9?" p2":n>5?" p1":"")+'">'+esc(o.r)+'</span>'+(a?'<span class="ank">'+a+'</span>':"")+'</span>';}
  function hBarisB(S,b){
    var on=b.kode===S.pilih&&(S.kl==="w1"||S.sheet),br=S.baru&&S.baru.kode===b.kode?S.baru.m:"",tanpa=lolos(b,"harga"),n=nilai(b);
    return '<tr data-k="'+esc(b.kode)+'"'+(on?' class="on"':"")+'><td class="ki k-rak">'+hRak(b.rak)+'</td><td class="ki"><button type="button" class="nmb" data-a="pilih" data-v="'+esc(b.kode)+'"><b>'+esc(b.nama)+'</b><span class="kc">'+esc(b.kode)+(b.satuan?", "+esc(b.satuan):"")+(tanpa?'<span class="hpk">Belum ada harga</span>':"")+'</span></button>'+lencana(b.kode)+'</td>'+
      sel(b.q[0])+sel(b.q[1])+sel(b.q[2])+'<td class="k-total">'+(b.total>0?'<span class="tot'+(br==="stok"?" baru":"")+'">'+nf(b.total)+'</span>':b.total<0?'<span class="tot mrt">'+nf(b.total)+'</span>':'<span class="kos'+(br==="stok"?" baru":"")+'">Kosong</span>')+'</td>'+
      '<td class="k-harga">'+(b.harga!=null?'<span class="'+(br==="harga"?"baru":"")+'">'+nf(Math.round(b.harga*100)/100)+'</span>':tanpa?'<button type="button" class="kun" data-a="isiharga" data-v="'+esc(b.kode)+'">Isi harga</button>':'<span class="nol">-</span>')+'</td><td class="k-nilai">'+(n==null?'<span class="nol">-</span>':nf(Math.round(n)))+'</td></tr>';
  }

  /* ---------- gambar: label kardus ---------- */
  function hr(a,b){return '<div class="hr"><span>'+a+'</span><b>'+b+'</b></div>';}
  function hDus(S){
    var b=baris(S,S.pilih);if(!b||!(S.kl==="w1"||S.sheet))return "";
    var o=rakUrai(b.rak),n=o.r.length,sm=sumb(),f=S.f,a=rakAnak(o);
    return (S.kl==="w1"?"":'<button type="button" class="tirai" data-a="tutup" tabindex="-1" aria-label="Tutup rincian"></button>')+'<aside class="dus'+(S.masuk?" masuk":"")+(f||S.mut?" kerja":"")+'" aria-label="Rincian barang"><div class="dl"><div class="kpd"><div class="rkd2">'+(o.r?'<div class="bsr'+(n>12?" p3":n>7?" p2":n>4?" p1":"")+'"><span class="sr-only">Rak </span>'+esc(o.r)+'</div>'+(a?'<div class="c tk">'+a+'</div>':""):'<div class="bsr p2">Belum ada rak</div>')+'</div><button type="button" class="tb tut" data-a="tutup" id="stb_tutup">Tutup</button></div>'+
      '<div class="nma"><b class="nm2">'+esc(b.nama)+'</b><div>'+esc(b.kode)+(b.satuan?", "+esc(b.satuan):"")+'</div>'+lencana(b.kode)+'</div>'+
      (f?hUbah(S,b,f):S.mut?hMutasi(S,b):
        '<div class="dkp"><button type="button" class="tb isi" data-a="ubahstok">Koreksi stok</button><button type="button" class="tb isi" data-a="ubahharga">Ubah harga</button><button type="button" class="tb" data-a="analisa">Analisa</button><button type="button" class="tb" data-a="mutasi">Mutasi barang</button></div><div class="spc"></div>'+
        sm.map(function(s,j){return hr(esc(s),nf(b.q[j]));}).join("")+hr("Total",nf(b.total))+hr("Harga satuan",b.harga==null?"Belum diisi":rpn2(b.harga))+hr("Nilai Moka",b.harga==null?"-":rpn(b.q[1]*b.harga))+hr("Nilai Accurate",b.harga==null?"-":rpn(b.q[2]*b.harga)))+'</div></aside>';
  }
  /** Harga dengan paling banyak dua angka di belakang koma (harga rata-rata pembelian kadang tidak bulat). */
  function rpn2(x){return "Rp\u00a0"+nf(Math.round(x*100)/100);}
  function hUbah(S,b,f){
    var sm=sumb(),stok=f.m==="stok",lama=stok?nf(b.q[f.si]):b.harga==null?"-":nf(Math.round(b.harga*100)/100);
    return '<div class="ubh"><div class="jdl">'+(stok?"Koreksi stok":"Ubah harga")+'</div>'+
      (stok?'<div class="psr" role="group" aria-label="Sumber stok">'+sm.map(function(s,j){var on=f.si===j;return '<button type="button" class="ps'+(on?" on":"")+'" data-a="sumber" data-v="'+j+'" aria-pressed="'+on+'">'+esc(s)+'</button>';}).join("")+'</div>':"")+
      '<div class="mjd"><div><div class="lbl">Sekarang</div><div class="c skr">'+lama+'</div></div><div aria-hidden="true" class="c pnh">→</div><label class="lbl">Menjadi'+(stok?"":" (Rp)")+'<input class="is c" id="stb_baru" type="text" inputmode="decimal" autocomplete="off" value="'+esc(f.baru)+'"></label></div>'+
      (stok?'<label class="lbl jrk">Alasan<input class="is" id="stb_alasan" type="text" maxlength="300" autocomplete="off" placeholder="Misalnya: hasil hitung ulang" value="'+esc(f.alasan)+'"></label><label class="lbl jrk">Harga baru, kosongkan bila tetap<input class="is" id="stb_harga" type="text" inputmode="decimal" autocomplete="off" placeholder="'+(b.harga==null?"Belum ada harga":"Sekarang "+rpn2(b.harga).replace(/\u00a0/g," "))+'" value="'+esc(f.harga)+'"></label>':"")+
      '<div class="ktu">'+(stok?"Isi saldo baru, bukan selisihnya. Alasan tercatat di Mutasi.":"Satu harga berlaku untuk Moka dan Accurate. Harga lama tersimpan di riwayat.")+'</div>'+
      '<div class="smp"><div class="glt">'+hGalat(f)+'</div><div class="tbs dua2"><button type="button" class="tb isi" id="stb_simpan" data-a="simpan"'+(f.sibuk?" disabled":"")+'>'+esc(teksSimpan(S,b,f))+'</button><button type="button" class="tb" data-a="batal">Batal</button></div></div><div class="rwy">'+hRiwayat(f)+'</div></div>';
  }
  function hGalat(f){return f.galat?'<div class="galk'+(f.ingat?" ing":"")+'" role="alert">'+esc(f.galat)+'</div>':"";}
  function hRiwayat(f){
    if(!f.riw||!f.riw.length)return "";
    return '<div class="lbl">Riwayat harga</div>'+f.riw.slice(0,5).map(function(x){return '<div class="rw"><b>'+(x.lama!=null?rpn2(x.lama)+" → ":"")+rpn2(x.baru)+'</b><br>'+esc(x.waktu)+(x.asal?", "+esc(x.asal):"")+(x.oleh?", "+esc(x.oleh):"")+'</div>';}).join("");
  }
  function teksSimpan(S,b,f){
    if(f.sibuk)return f.sibuk;var y=f.yakin?"Ya, simpan ":"Simpan ";
    if(f.m==="harga"){var h=hargaAngka(f.baru);return isNaN(h)?"Simpan":y+"harga "+rpn2(h).replace(/\u00a0/g," ");}
    var v=stokAngka(f.baru),l=b.q[f.si],hs=f.harga.trim()?hargaAngka(f.harga):NaN;if(isNaN(v))return "Simpan";
    var d=bul(v-l);return y+sumb()[f.si]+" dari "+nf(l)+" ke "+nf(v)+(d?" ("+(d>0?"+":"")+nf(d)+")":"")+(isNaN(hs)?"":", harga "+rpn2(hs).replace(/\u00a0/g," "));
  }
  function hMutasi(S,b){
    var m=S.mut,h='<div class="ubh"><div class="jdl">Mutasi barang</div>';
    if(m.galat)h+='<div class="galk" role="alert">'+esc(m.galat)+'</div>';
    else if(!m.data)h+='<p class="ktu">Mengambil catatan mutasi barang ini.</p>';
    else if(!m.data.rows.length)h+='<p class="ktu">Belum ada catatan mutasi.</p>';
    else h+=m.data.rows.slice(-6).reverse().map(function(r){return '<div class="rw"><b>'+(r.qty>0?"+":"")+nf(r.qty)+" "+esc(r.sumber)+", "+esc(({Serah:"barang keluar",Pembelian:"barang masuk"})[r.jenis]||String(r.jenis).toLowerCase())+'</b><br>'+esc(r.waktu)+(r.ref?", "+esc(r.ref):"")+(r.ket?"<br>"+esc(r.ket):"")+'<br>Saldo '+esc(r.sumber)+" "+nf(r.saldoSumber)+'</div>';}).join("")+(m.data.jumlah>6?'<p class="ktu">Enam terakhir dari '+nf(m.data.jumlah)+' catatan.</p>':"");
    return h+'<div class="tbs"><button type="button" class="tb isi" data-a="kartustok">Buka kartu stok lengkap</button><button type="button" class="tb" data-a="batal">Kembali</button></div></div>';
  }
  function gambarDus(S){
    var e=S.el.querySelector(".stb .m-du");if(!e)return;var fk=B.ingatFokus(S);e.innerHTML=hDus(S);S.masuk=false;tandaiBaris(S);
    if(fk&&fk.id){var x=D.getElementById(fk.id);if(x&&e.contains(x)&&x!==D.activeElement){x.focus({preventScroll:true});try{x.setSelectionRange(fk.s,fk.e);}catch(y){/* bukan isian teks */}}}
  }
  function barisDi(S,kode){return [].filter.call(S.el.querySelectorAll("tr[data-k]"),function(t){return t.getAttribute("data-k")===kode;})[0]||null;}
  function tandaiBaris(S){[].forEach.call(S.el.querySelectorAll("tr.on"),function(t){t.classList.remove("on");});if(S.pilih&&(S.kl==="w1"||S.sheet)){var t=barisDi(S,S.pilih);if(t)t.classList.add("on");}}
  /** Mengganti teks tombol, pesan, dan angka "Sekarang" tanpa menyentuh isian. */
  function sekarang(S){
    var f=S.f,b=f&&baris(S,f.kode),e=S.el.querySelector(".stb .ubh");if(!b||!e)return;
    var s=e.querySelector(".skr"),t=e.querySelector("#stb_simpan"),g=e.querySelector(".glt"),h=hGalat(f);
    if(s)s.textContent=f.m==="stok"?nf(b.q[f.si]):b.harga==null?"-":nf(Math.round(b.harga*100)/100);
    if(t){t.textContent=teksSimpan(S,b,f);t.disabled=!!f.sibuk;}if(g&&g.__h!==h){g.innerHTML=h;g.__h=h;if(h)try{g.scrollIntoView({block:"nearest"});}catch(x){/* abaikan */}}
  }

  /* ---------- memilih barang ---------- */
  function adaIsian(S){var f=S.f;return !!f&&(f.m==="stok"?!!(f.baru.trim()||f.alasan.trim()||f.harga.trim()):!!f.baru.trim());}
  /** Isian yang belum disimpan tidak dibuang diam-diam saat barang lain ditekan. */
  function bolehLepas(S){
    var f=S.f;if(!f)return true;if(f.sibuk){toast("Tunggu, sedang menyimpan.",true);return false;}
    if(adaIsian(S)&&!confirm("Isian untuk "+f.nama+" belum disimpan. Tinggalkan?"))return false;
    S.f=null;return true;
  }
  function pilih(S,kode,m){
    if(S.f&&S.f.kode===kode&&!m){if(S.kl!=="w1"&&!S.sheet){S.sheet=true;S.masuk=true;gambarDus(S);}return;}
    if(!bolehLepas(S))return;
    var lain=S.pilih!==kode;S.pilih=kode;S.mut=null;S.masuk=lain||S.kl!=="w1";S.sheet=S.kl!=="w1";
    if(m){mulaiUbah(S,m);return;}
    gambarDus(S);if(S.sheet)fokus("stb_tutup");
  }
  function tutup(S){if(!S.sheet||!bolehLepas(S))return;S.sheet=false;S.mut=null;var k=S.pilih;gambarDus(S);var t=barisDi(S,k),b=t&&t.querySelector(".nmb");if(b)b.focus({preventScroll:true});}
  function mulaiUbah(S,m){
    var b=baris(S,S.pilih);if(!b)return;var f=S.f={m:m,kode:b.kode,nama:b.nama,si:Math.max(0,sumb().indexOf("Accurate")),baru:"",alasan:"",harga:"",galat:"",yakin:"",sibuk:"",riw:null};S.mut=null;
    gambarDus(S);fokus("stb_baru");terlihat(S);
    api({action:"adminHargaRiwayatList",kode:b.kode}).then(function(r){if(S.f!==f||!r||!r.ok)return;f.riw=r.data||[];var e=S.el.querySelector(".stb .rwy");if(e)e.innerHTML=hRiwayat(f);},function(){/* riwayat hanya pelengkap */});
  }
  function bukaMutasi(S){
    var m=S.mut={kode:S.pilih,data:null,galat:""};gambarDus(S);terlihat(S);
    api({action:"adminKartuStok",kode:S.pilih,dari:"",sampai:""}).then(function(r){if(S.mut!==m)return;if(r&&r.ok)m.data=r;else m.galat=(r&&r.msg)||"Gagal.";gambarDus(S);},function(){if(S.mut!==m)return;m.galat=PUTUS+" Coba lagi.";gambarDus(S);});
  }

  /* ---------- menyimpan ---------- */
  /** Angka terbaru satu barang langsung dari server (daftar di layar bisa sudah lama). */
  async function terbaru(kode){
    var i,c=[{q:kode,limit:300},{q:"",semua:true}];
    for(i=0;i<2;i++){var r=await api(Object.assign({action:"adminStokList",hanyaStok:false},c[i]));if(!r||!r.ok)return null;var x=(r.data||[]).filter(function(y){return kunci(y.kode)===kunci(kode);})[0];if(x)return x;}
    return null;
  }
  function periksaIsian(b,f){
    var stok=f.m==="stok",v,h=null,hl=b.harga;
    if(stok){
      if(!f.baru.trim())return "Isi stok barunya dulu.";v=stokAngka(f.baru);if(isNaN(v))return "Isi stok dengan angka 0 atau lebih, contoh 12 atau 1,5.";
      if(f.harga.trim()){h=hargaAngka(f.harga);if(isNaN(h)||h<=0)return "Harga baru tidak terbaca. Tulis angka saja, contoh 15000 atau 15.000.";}
      if(Math.abs(v-b.q[f.si])<EPS)return h==null?"Angkanya sama dengan stok sekarang, tidak ada yang diubah.":"Stoknya sama. Untuk mengubah harga saja, pakai Ubah harga.";
      if(f.alasan.trim().length<3)return "Tulis alasannya dulu. Alasan ini masuk ke catatan Mutasi.";
    }else{
      if(!f.baru.trim())return "Isi harga barunya dulu.";h=hargaAngka(f.baru);if(isNaN(h))return "Harga tidak terbaca. Tulis angka saja, contoh 15000 atau 15.000.";
      if(Math.abs(h-(hl||0))<EPS)return "Harganya sama dengan harga sekarang, tidak ada yang diubah.";
    }
    if(h!=null){
      if(h>1e9)return "Harga lebih dari Rp 1 miliar per satuan. Periksa titik dan komanya.";
      var kj=f.m+"|"+h+"|"+hl;if(f.yakin!==kj&&((hl&&h>0&&(h/hl>=50||h/hl<=1/50))||h===0)){f.yakin=kj;f.ingat=1;return h===0?"Harga 0 berarti barang ini dianggap belum punya harga. Tekan sekali lagi bila memang itu maksudnya.":"Harga baru "+rpn2(h)+" berbeda sangat jauh dari harga sekarang "+rpn2(hl)+". Tekan sekali lagi bila memang benar.";}
    }
    return "";
  }
  async function simpan(S){
    var f=S.f,b=f&&baris(S,f.kode),stok=f&&f.m==="stok",r;if(!b||f.sibuk)return;
    f.ingat=0;f.galat=periksaIsian(b,f);if(f.galat){sekarang(S);return;}
    if(BUSY){f.galat="Masih ada penyimpanan lain yang berjalan. Tunggu sebentar, lalu coba lagi.";sekarang(S);return;}
    BUSY=true;f.sibuk="Memeriksa angka terbaru";sekarang(S);
    function gagal(m,ingat){BUSY=false;f.sibuk="";f.galat=m;f.ingat=ingat?1:0;if(S.f===f)sekarang(S);else toast(m,true);}
    try{r=await terbaru(f.kode);}catch(e){r=null;}
    if(!r){gagal("Angka terbaru belum bisa diperiksa, jadi belum ada yang disimpan. Periksa internet, lalu coba lagi.");return;}
    var lama=stok?b.q[f.si]:(b.harga||0),kini=stok?Number(r.q[f.si])||0:(r.harga||0),hBeda=stok&&f.harga.trim()&&Math.abs((r.harga||0)-(b.harga||0))>EPS;
    if(Math.abs(lama-kini)>EPS||hBeda){
      tambal(S,f.kode,{q:r.q,harga:r.harga||0});f.yakin="";hitung(S);gambarIsi(S,true);
      gagal(Math.abs(lama-kini)>EPS?(stok?"Stok "+sumb()[f.si]+" barang ini baru saja berubah dari "+nf(lama)+" menjadi "+nf(kini):"Harga barang ini baru saja berubah dari "+(lama?rpn2(lama):"kosong")+" menjadi "+(kini?rpn2(kini):"kosong"))+". Periksa lagi, lalu tekan Simpan.":"Harga barang ini baru saja berubah menjadi "+(r.harga?rpn2(r.harga):"kosong")+". Periksa lagi, lalu tekan Simpan.",1);return;
    }
    f.sibuk="Menyimpan";sekarang(S);var j,v=stok?stokAngka(f.baru):0,h=stok?(f.harga.trim()?hargaAngka(f.harga):null):hargaAngka(f.baru);
    try{j=await api(stok?{action:"adminKoreksi",kode:b.kode,sumber:sumb()[f.si],qty:String(v),alasan:f.alasan.trim(),harga:h==null?"":hargaKirim(f.harga)}:{action:"adminHarga",rows:[{kode:b.kode,nama:b.nama,harga:hargaKirim(f.baru)}]});}
    catch(e){gagal("Hubungan ke server terputus saat menyimpan, jadi belum pasti tersimpan. Tekan Segarkan dan lihat angkanya sebelum mengulang.");return;}
    if(!j||!j.ok||(!stok&&/dilewati/.test(j.msg||""))){gagal((j&&j.msg)||"Gagal menyimpan.");return;}
    BUSY=false;f.sibuk="";var q=(r.q||b.q).slice(),o={};if(stok){q[f.si]=v;o.q=q;}if(h!=null)o.harga=h;tambal(S,f.kode,o);
    toast(j.msg||"Tersimpan.");S.baru={kode:f.kode,m:f.m};clearTimeout(S.tb);S.tb=setTimeout(function(){S.baru=null;},1600);
    if(S.f===f)S.f=null;var i=S.L.findIndex(function(x){return x.kode===f.kode;}),ber=S.chip==="harga"&&f.m==="harga"?S.L[i+1]:null;
    hitung(S);if(S.buka||!S.el.querySelector(".stb .m-tb"))return;gambarBaris(S);gambarIsi(S,true);
    if(ber&&!S.f){S.pilih=ber.kode;S.masuk=true;mulaiUbah(S,"harga");var t=barisDi(S,ber.kode);if(t)try{t.scrollIntoView({block:"nearest"});}catch(e){/* abaikan */}}   // mengisi harga beruntun
    else if(!S.f){gambarDus(S);if(S.kl!=="w1")fokus("stb_tutup");}
  }

  /* ---------- alat ---------- */
  function hAlatIsi(n){
    if(n==="po"||n==="acc")return '<div id="'+(n==="po"?"hpbox":"hxbox")+'"></div>';
    if(n==="nilai")return W.NS?NS.kartu():"";
    if(n==="unduh")return '<div id="udbox"></div>';   // T244: unduh-stok.js
    return STOKALAT[n]();
  }
  /** Satu alat dibuka penuh. Isi, tombol, dan konfirmasinya sama dengan tampilan lama (STOKALAT, HP, HX, NS). */
  function gambarBuka(S){
    var a=ALAT.filter(function(x){return x[0]===S.buka;})[0];
    S.el.innerHTML='<div class="mtb stb" data-tanpa-geser="1"><div class="m-cr"><div class="crw"><div class="cari" role="heading" aria-level="2" tabindex="-1" id="stb_judul">'+esc(a[1])+'</div></div></div><div class="m-br"><div class="brl"><div class="srs"></div><button type="button" class="tb" data-a="alat" aria-expanded="'+S.alat+'">'+(S.alat?"Tutup alat":"Alat lain")+'</button><button type="button" class="tb" data-a="daftar">Kembali ke daftar</button></div></div><div class="m-al">'+hAlat(S)+'</div><div class="m-pt">'+hPita(S)+'</div></div><div class="stb-alat">'+hAlatIsi(S.buka)+'</div>';S.akar=S.el.firstElementChild;
    kelas(S);tandaSibuk(S);var n=S.buka;
    if(n==="po")HP.mount(D.getElementById("hpbox"),api,toast,loadStok);else if(n==="acc")HX.mount(D.getElementById("hxbox"),api,toast,loadStok);else if(n==="nilai"){if(W.NS)NS.pasang(api,toast);}
    else if(n==="unduh")UDS.mount(D.getElementById("udbox"),api,toast,{q:S.q,cocok:function(){return S.semua;},semua:function(){return S.cad;}});else stokAlatPasang();
    var d=S.el.querySelector(".stb-alat>div>details.card");if(d)d.open=true;
  }
  function keAtas(S){try{var y=S.el.getBoundingClientRect().top+(W.scrollY||0)-B.navT();if((W.scrollY||0)>y)W.scrollTo(0,Math.max(0,y));}catch(e){/* abaikan */}}
  async function langsung(S,b,n){
    if(b.disabled)return;
    var t=b.firstChild,t0=t.nodeValue;t.nodeValue=n==="rak"?"Menarik rak":"Menyinkronkan";await kirimAdmin(b,{action:n==="rak"?"adminTarikRak":"adminSinkron"},null);if(b.isConnected)t.nodeValue=t0;
  }
  async function excelHarga(b){
    b.disabled=true;try{var r=await api({action:"adminTanpaHarga"});if(!r.ok)toast(r.msg||"Gagal.",true);else{var m=adaIdx()?peta():{},L=(r.data||[]).filter(function(x){var y=m[kunci(x.kode)];return !y||y.jasa!==1;});if(L.length)stokExcelTanpaHarga(L);else toast("Semua barang berstok sudah punya harga.");}}catch(e){toast(PUTUS,true);}b.disabled=false;
  }

  /* ---------- tindakan ---------- */
  function ganti(S,o){   // saringan, urutan, atau kata cari berganti
    if(o.chip)S.chip=o.chip;if(o.urut)S.urut=o.urut;
    if("q" in o){S.q=o.q;if(!o.q.trim()&&!S.urut.sendiri)S.urut={k:"rak",naik:true,sendiri:false};}
    if("q" in o)hitung(S);else saring(S);
    gambarBaris(S);gambarIsi(S);if(!S.f)gambarDus(S);else tandaiBaris(S);
  }
  /** Letak halaman saat daftar tepat di bawah baris cari yang lengket. */
  function yDaftar(S){
    var m=S.el.querySelector(".stb .dua"),r=S.el.querySelector(".stb"),z=1;if(!m||!r)return -1;try{z=parseFloat(getComputedStyle(S.el).zoom)||1;}catch(e){z=1;}
    var a=parseFloat(r.style.getPropertyValue("--m-th"))||0;return Math.max(0,Math.round(m.getBoundingClientRect().top+(W.scrollY||0)-a*z-4));
  }
  /** Selagi mencari, hasil teratas harus terlihat (di HP papan ketik menutup separuh layar). */
  function keHasil(S){
    var m=S.el.querySelector(".stb .dua"),y=yDaftar(S);if(!m||y<0)return;var t=m.getBoundingClientRect().top;
    if((W.scrollY||0)>y||t>W.innerHeight*(S.kl==="w1"?.5:.3))W.scrollTo(0,y);
  }
  /** Isian di label kardus (layar lebar) dibawa ke atas bila tombol Simpan belum terlihat. */
  function terlihat(S){
    if(S.kl!=="w1")return;var d=S.el.querySelector(".stb .dus");if(!d)return;
    if(d.getBoundingClientRect().bottom>W.innerHeight-20){var y=yDaftar(S);if(y>(W.scrollY||0))W.scrollTo(0,y);}
  }
  function keDaftarAtas(S){var t=S.el.querySelector(".stb .m-is");if(!t)return;var y=S.el.getBoundingClientRect().top+(W.scrollY||0)-B.navT();if((W.scrollY||0)>y+20)W.scrollTo(0,Math.max(0,y));}
  var KLIK={
    kosongcari:function(S){var e=D.getElementById("sq");if(S.q||(e&&e.value)){clearTimeout(S.tk);if(e)e.value="";ganti(S,{q:""});ikon(S);keDaftarAtas(S);}fokus("sq");},
    chip:function(S,b,v){if(S.chip===v)return;ganti(S,{chip:v});keDaftarAtas(S);},
    segar:function(S,b){b.disabled=true;b.textContent="Memuat";buka(true).then(function(){var x=S.el.querySelector('.stb [data-a="segar"]');if(x){x.disabled=false;x.textContent="Segarkan";}});},
    ulang:function(){buka(true);},
    alat:function(S){S.alat=!S.alat;if(S.buka){var e=S.el.querySelector(".stb .m-al"),b=S.el.querySelector('.stb [data-a="alat"]');e.innerHTML=hAlat(S);b.setAttribute("aria-expanded",S.alat);b.textContent=S.alat?"Tutup alat":"Alat lain";kelas(S);}else{gambarAlat(S);if(S.alat)keDaftarAtas(S);}},
    buka:function(S,b,v){if(!bolehLepas(S))return;if(!S.buka)S.y=W.scrollY||0;S.buka=v;S.alat=false;S.sheet=false;S.mut=null;gambar(S);keAtas(S);fokus("stb_judul");},
    daftar:function(S){S.buka="";S.alat=false;hitung(S);gambar(S);try{W.scrollTo(0,S.y||0);}catch(e){/* abaikan */}fokus("sq");},
    angka:function(S){S.angka=!S.angka;var e=S.el.querySelector(".stb .m-an");if(e)e.classList.toggle("buka",S.angka);gambarHit(S);if(W.RAKA)W.RAKA.sapu(S.el);var b=S.el.querySelector('.stb [data-a="angka"]');if(b)b.focus({preventScroll:true});},
    langsung:langsung,xharga:function(S,b){excelHarga(b);},
    urut:function(S,b,v){var u=S.urut,on=u.k===v&&!relevan(S);ganti(S,{urut:{k:v,naik:on?!u.naik:v==="rak"||v==="nama",sendiri:true}});},
    pilih:function(S,b,v){pilih(S,v);},tutup:function(S){tutup(S);},isiharga:function(S,b,v){pilih(S,v,"harga");},
    ubahstok:function(S){mulaiUbah(S,"stok");},ubahharga:function(S){mulaiUbah(S,"harga");},
    analisa:function(S){var b=baris(S,S.pilih);if(b&&W.AB)AB.bukaDengan([{kode:b.kode,nama:b.nama}]);},
    mutasi:function(S){bukaMutasi(S);},kartustok:function(S){var b=baris(S,S.pilih);if(b)MTB.kartu(b.kode,b.nama);},
    batal:function(S){if(S.f&&S.f.sibuk){toast("Tunggu, sedang menyimpan.",true);return;}S.f=null;S.mut=null;gambarDus(S);if(S.kl!=="w1")fokus("stb_tutup");},
    sumber:function(S,b,v){var f=S.f;if(!f||f.sibuk)return;f.si=+v;f.galat="";f.yakin="";[].forEach.call(S.el.querySelectorAll(".stb .psr .ps"),function(x){var on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on);});sekarang(S);},
    simpan:function(S){simpan(S);}
  };
  function ikon(S){var b=S.el.querySelector(".stb .kcc");if(b){b.innerHTML=S.q?SILANG:KACA;b.setAttribute("aria-label",S.q?"Kosongkan pencarian":"Cari");}}
  function ketik(S,e){
    if(e.id==="sq"){clearTimeout(S.tk);S.tk=setTimeout(function(){if(S.buka||S.q===e.value||!e.isConnected)return;var ada=!!S.q;ganti(S,{q:e.value});if(ada!==!!S.q)ikon(S);if(S.q.trim())keHasil(S);else keDaftarAtas(S);},140);return;}
    var f=S.f;if(!f)return;var k={stb_baru:"baru",stb_alasan:"alasan",stb_harga:"harga"}[e.id];if(!k)return;f[k]=e.value;f.galat="";f.yakin="";sekarang(S);
  }
  function tombolKb(S,e){
    var t=e.target;
    if(e.key==="Escape"){
      if(S.f||S.mut){e.preventDefault();if(bolehLepas(S))KLIK.batal(S);}
      else if(S.sheet){e.preventDefault();tutup(S);}
      else if(S.alat){e.preventDefault();KLIK.alat(S);}
      else if(t.id==="sq"&&t.value){e.preventDefault();KLIK.kosongcari(S);}
      return;
    }
    if(t.id==="sq"){
      if(e.key==="Enter"){e.preventDefault();clearTimeout(S.tk);if(S.q!==t.value){var ada=!!S.q;ganti(S,{q:t.value});if(ada!==!!S.q)ikon(S);}if(S.kl!=="w1")t.blur();}
      else if(e.key==="ArrowDown"){var p=S.el.querySelector(".stb tbody .nmb");if(p){e.preventDefault();p.focus();if(S.kl==="w1")pilih(S,p.getAttribute("data-v"));}}
      return;
    }
    if(e.key==="Enter"&&/^stb_(baru|alasan|harga)$/.test(t.id)){e.preventDefault();if(t.id==="stb_baru"&&S.f&&S.f.m==="stok"&&!S.f.alasan.trim())fokus("stb_alasan");else simpan(S);return;}
    if((e.key==="ArrowDown"||e.key==="ArrowUp")&&t.classList.contains("nmb")){
      var r=t.closest("tr"),z=r&&(e.key==="ArrowDown"?r.nextElementSibling:r.previousElementSibling),b=z&&z.querySelector(".nmb");
      if(b){e.preventDefault();b.focus();if(S.kl==="w1"&&!S.f)pilih(S,z.getAttribute("data-k"));}else if(e.key==="ArrowUp"){e.preventDefault();fokus("sq");}
    }
  }
  function pasang(el){
    function kita(e){return el.__stb&&aktif()&&jadi(el.__stb)&&e.target.closest&&e.target.closest(".stb")?el.__stb:null;}
    el.addEventListener("click",function(e){
      var S=kita(e);if(!S)return;if(e.target.closest("[data-olb]"))return;var b=e.target.closest("[data-a]");
      if(b&&el.contains(b)){var f=KLIK[b.getAttribute("data-a")];if(f&&!b.disabled)f(S,b,b.getAttribute("data-v"));return;}
      var r=e.target.closest("tr[data-k]");if(r)pilih(S,r.getAttribute("data-k"));
    });
    el.addEventListener("input",function(e){var S=kita(e);if(S)ketik(S,e.target);});
    el.addEventListener("keydown",function(e){var S=kita(e);if(S)tombolKb(S,e);});
    if(!W.ResizeObserver)return;var L=0;
    new ResizeObserver(function(){var S=el.__stb,w=el.clientWidth;if(!S||!w||Math.abs(w-L)<2)return;L=w;if(!jadi(S)||!aktif()||pane()!==el)return;if(kelas(S)&&!S.buka){S.sheet=!!S.f&&S.kl!=="w1";gambarDus(S);}}).observe(el);
  }

  /* ---------- pindah tampilan ---------- */
  function nilaiEl(id,d){var e=D.getElementById(id);return e?(e.type==="checkbox"?e.checked:e.value):d;}
  function keBaru(){var q=nilaiEl("sq",""),hs=nilaiEl("hs",true),p=pane();var S=st(p);S.q=String(q||"");S.chip=hs?"ada":"semua";S.buka="";S.alat=false;S.akar=null;p.innerHTML="";buka();}
  function keLama(){var S=st(),q=S.q;S.f=null;S.muat=(S.muat||0)+1;S.token++;S.el.classList.remove("mtb-p");S.el.innerHTML='<input type="hidden" id="sq"><input type="checkbox" id="hs" hidden>';D.getElementById("sq").value=q;D.getElementById("hs").checked=S.chip!=="semua"&&S.chip!=="kosong";loadStok();}
  TPL.daftar("stok",{gayaSendiri:true,ganti:function(v){if(v)keBaru();else keLama();}});
  return {aktif:aktif,buka:buka,baca:{stok:stokAngka,harga:hargaAngka,rak:rakUrai}};
})();
