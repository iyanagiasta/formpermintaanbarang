/* T225: tampilan baru tab Mutasi (percobaan). Tampilan lama (admin.html drawMutasi + admin-mutasi.js) tetap ada sebagai cadangan.
   - Hanya tampilan: aksi server, saringan (MF), hasil (MR, MUT), jenis tampilan (MVIEW), dan saringan tersimpan (sctk_mpreset) sama dengan yang lama.
   - Keadaan tiap tab Mutasi (admin-nav: boleh lebih dari satu) disimpan di elemen ruang tabnya (el.__mtb), bukan di satu tempat bersama.
   - Pindah tampilan: localStorage lewat tombol di kepala halaman (admin-baru.js, TPL; T227). Pilihannya diingat per tab.
   Memakai dari admin.html: api, esc, toast, pane, prediksi, cariNorm, ensureProyek, unduhXlsx, OLH; dari admin-mutasi.js: MX.parse, MX.catatan. */
var MTB=(function(){
  "use strict";
  var W=window,D=document,KP="sctk_mpreset";
  var JN=["Serah","Pembelian","Pengembalian","Opname","Koreksi","Unggah Stok","Unggah Stok (dinolkan)"],JL={Serah:"Barang keluar",Pembelian:"Barang masuk"};
  var ALAT=[["kartu","Kartu stok","Riwayat dan saldo satu barang"],["lap","Laporan persediaan","Awal, masuk, keluar, akhir semua barang"],["tgl","Stok per tanggal","Stok pada hari tertentu"],["periksa","Pemeriksaan","Cari catatan yang janggal, segel bulanan"],["analisis","Analisis stok","Calon beli, barang tidur, usulan opname"],["ringkas","Ringkasan dan perbandingan","Teks siap kirim, dibanding waktu sebelumnya"],["tautan","Tautan baca untuk atasan","Lihat saja, tanpa kode admin"],["excel","Unduh Excel","Sesuai saringan yang terpasang"]];
  var LIHAT=[["rinci","Rincian","Rincian"],["dept","Per departemen","Dept"],["proyek","Per proyek","Proyek"],["barang","Per barang","Barang"]];
  var PUTUS="Gagal terhubung ke server.",AWALN=120,POTONG=250;

  /* ---------- alat kecil ---------- */
  function p2(n){return String(n).padStart(2,"0");}
  function iso(d){return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());}
  function hari(n){var t=new Date();return iso(new Date(t.getFullYear(),t.getMonth(),t.getDate()-n));}
  function tg(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(s||"");}
  function nf(x){x=Number(x)||0;var a=String(Math.abs(Math.round(x*1000)/1000)).split(".");return (x<0&&a.join("")!=="0"?"−":"")+a[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+(a[1]?","+a[1]:"");}
  function tn(x){return (x>0?"+":"")+nf(x);}
  function ru(x){return x==null?"-":nf(Math.round(x));}
  function rpn(x){return x==null?"-":(Math.round(x)<0?"−":"")+"Rp\u00a0"+nf(Math.abs(Math.round(x)));}
  function lipat(t){return String(t).replace(/\u00a0/g," ");}   // angka besar boleh turun baris sesudah "Rp" bila ruangnya sempit
  function jl(j){return JL[j]||j;}
  function arah(m){return m.jenis==="Serah"&&m.qty<0?"keluar":(m.jenis==="Pembelian"||m.jenis==="Pengembalian")&&m.qty>0?"masuk":"adj";}
  function lsAmbil(k,d){try{var v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}}
  function lsTaruh(k,v){try{localStorage.setItem(k,v);}catch(e){/* penyimpanan browser mati: pilihan tidak diingat */}}
  function jam(){var t=new Date();return p2(t.getHours())+"."+p2(t.getMinutes());}
  function lencana(kode){return W.OLH?W.OLH(kode):"";}
  function satuan(kode){var k=String(kode||"").trim().toUpperCase();try{if(!W.IDX||!IDX.ada())return "";if(satuan.L!==IDX.semua()){satuan.L=IDX.semua();satuan.m={};satuan.L.forEach(function(b){satuan.m[String(b.kode).trim().toUpperCase()]=b.satuan||"";});}return satuan.m[k]||"";}catch(e){return "";}}
  function salin(teks,ok){
    function fb(){var t=D.createElement("textarea"),b=false;t.value=teks;t.style.cssText="position:fixed;opacity:0";D.body.appendChild(t);t.select();try{b=D.execCommand("copy");}catch(e){b=false;}t.remove();return b;}
    function lain(){var b=fb();toast(b?ok:"Tidak bisa menyalin otomatis. Salin manual dari kotaknya.",!b);}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(teks).then(function(){toast(ok);},lain);else lain();
  }
  function waktu(k){var t=new Date(),y=t.getFullYear(),m=t.getMonth();
    return {hari:[hari(0),hari(0)],"7":[hari(6),hari(0)],"30":[hari(29),hari(0)],bulan:[iso(new Date(y,m,1)),hari(0)],lalu:[iso(new Date(y,m-1,1)),iso(new Date(y,m,0))],tahun:[iso(new Date(y,0,1)),hari(0)],semua:["",""]}[k];}
  var NW={hari:"Hari ini","7":"7 hari","30":"30 hari",bulan:"Bulan ini",lalu:"Bulan lalu",tahun:"Tahun ini",semua:"Semua riwayat"};
  function perCocok(daftar,o){var i,w;if(o.per&&daftar.indexOf(o.per)>=0){w=waktu(o.per);if(w[0]===(o.dari||"")&&w[1]===(o.sampai||""))return o.per;}
    for(i=0;i<daftar.length;i++){w=waktu(daftar[i]);if(w[0]===(o.dari||"")&&w[1]===(o.sampai||""))return daftar[i];}return "";}
  function rentang(a,b){return a||b?(tg(a)||"awal")+" sampai "+(b?tg(b):"hari ini"):"seluruh riwayat";}

  /* ---------- keadaan satu ruang tab ---------- */
  function S0(el){return {el:el,lebar:0,ketik:MF.q||"",lokal:"",baca:"",kart:"",pilih:-1,sheet:false,geser:0,sar:false,alat:false,kb:false,kbq:"",kbi:-1,nmp:"",galat:"",putus:false,sibuk:false,seq:0,per:"bulan",jam:"",salahTgl:"",yUtama:0,token:0,antre:[],
    kartu:{kode:"",nama:"",per:"semua",dari:"",sampai:"",data:null},lap:{per:"bulan",dari:"",sampai:"",q:"",data:null},tgl:{tanggal:hari(1),q:"",data:null},periksa:{per:"30",dari:"",sampai:"",data:null,luas:{}},
    analisis:{tidur:"90",habis:"14",jendela:"90",data:null},ringkas:{per:"",dari:"",sampai:"",f:null,data:null,teks:null},tautan:{m:"bulan",nama:"",hasil:null}};}
  function st(el){el=el||pane();if(!el.__mtb){el.__mtb=S0(el);pasang(el);}return el.__mtb;}
  function aktif(){return TPL.baru("mutasi");}
  function dalamAlat(){return MVIEW!=="excel"&&ALAT.some(function(a){return a[0]===MVIEW;});}
  function T(S){return S[MVIEW];}
  function mfAwal(){if(!MF.dari){var w=waktu("bulan");MF.dari=w[0];MF.sampai=w[1];}}
  /** Saringan milik data yang sedang tampil. Bila server gagal, ini tetap saringan lama supaya angka tidak diberi keterangan waktu yang salah. */
  function fd(S){return S.fd&&S.fdR===MR?S.fd:MF;}
  function opsi(){return (MR&&MR.opsi)||{dept:[],proyek:[]};}
  function preset(){try{return JSON.parse(lsAmbil(KP,"[]"))||[];}catch(e){return [];}}
  function nSaring(){return ["jenis","arah","sumber","dept","proyek"].filter(function(k){return MF[k];}).length;}
  /** Saringan termasuk yang masih diketik di kotak cari (belum ditekan Enter), sama seperti tampilan lama yang membaca kotaknya langsung. */
  function mfKini(S){var f=Object.assign({},MF),q=S.ketik.trim();if(q!==f.q){f.q=q;if(W.MX)MX.parse(f,opsi());}return f;}
  function namaProyek(k){if(!namaProyek.m||namaProyek.d!==W.PROC){namaProyek.d=W.PROC;namaProyek.m={};(W.PROC||[]).forEach(function(p){namaProyek.m[String(p.ppbj).trim().toUpperCase()]=p.ket||"";});}return namaProyek.m[String(k||"").trim().toUpperCase()]||"";}

  /* ---------- ambil data ---------- */
  function minta(S,b,ok){
    var my=++S.seq;S.sibuk=true;tandaSibuk(S);
    function gagal(m,putus){if(my!==S.seq)return;S.sibuk=false;S.galat=m;S.putus=!!putus;segarkan(S);}
    var p;try{p=api(b);}catch(e){p=Promise.reject(e);}
    return Promise.resolve(p).then(function(r){
      if(my!==S.seq)return;                                  // jawaban usang: sudah ada permintaan yang lebih baru
      if(!r||!r.ok){gagal((r&&r.msg)||"Gagal.");return;}
      S.sibuk=false;S.galat="";S.putus=false;ok(r);
    },function(){gagal(PUTUS,true);});
  }
  function tandaSibuk(S){var m=S.el.querySelector(".mtb");if(m){m.classList.toggle("sibuk",S.sibuk);m.setAttribute("aria-busy",S.sibuk?"true":"false");}}
  function muatUtama(S){
    mfAwal();clearTimeout(S.tm);S.ketik=MF.q||"";S.lokal="";S.baca="";
    if(MF.dari&&MF.sampai&&MF.dari>MF.sampai){S.salahTgl="Tanggal Dari lebih akhir daripada Sampai.";S.sar=true;gambar(S);return Promise.resolve();}
    S.salahTgl="";
    var f=Object.assign({},MF);
    return minta(S,Object.assign({action:"adminMutasi",limit:1000},f),function(r){
      MUT=r.data||[];MR=r;S.fd=f;S.fdR=r;S.jam=jam();S.pilih=-1;S.sheet=false;
      if(typeof ensureProyek==="function"&&!W.PROC)ensureProyek().then(function(){if(!dalamAlat()&&MR)gambarIsi(S);});
      segarkan(S);
      if(W.CARI&&typeof cariNorm==="function"&&MUT.length>150)siapkanCari(S);
    });
  }
  /** Saringan berubah: tunggu sebentar supaya beberapa perubahan beruntun hanya menjadi satu permintaan. */
  function muatNanti(S){clearTimeout(S.tm);S.sibuk=true;tandaSibuk(S);S.tm=setTimeout(function coba(){if(pane()!==S.el){S.tm=setTimeout(coba,500);return;}muatUtama(S);},350);}
  function muatAlat(S){
    var n=MVIEW,t=S[n],b;clearTimeout(S.tm);S.salahTgl="";
    if("dari" in t&&t.dari&&t.sampai&&t.dari>t.sampai){S.salahTgl="Tanggal Dari lebih akhir daripada Sampai.";gambar(S);return Promise.resolve();}
    if(n==="kartu"){if(!t.kode){gambar(S);return Promise.resolve();}b={action:"adminKartuStok",kode:t.kode,dari:t.dari,sampai:t.sampai};}
    else if(n==="lap")b={action:"adminMutasiLaporan",dari:t.dari,sampai:t.sampai};
    else if(n==="tgl")b={action:"adminStokPada",tanggal:t.tanggal};
    else if(n==="periksa")b={action:"adminMutasiPeriksa",dari:t.dari,sampai:t.sampai};
    else if(n==="analisis")b={action:"adminMutasiAnalisis",hariTidur:Number(t.tidur)||90,hariHabis:Number(t.habis)||14,jendela:Number(t.jendela)||90};
    else if(n==="ringkas")b=Object.assign({action:"adminMutasiRingkas"},t.f,{dari:t.dari,sampai:t.sampai});
    else {gambar(S);return Promise.resolve();}
    var w="dari" in t?{dari:t.dari,sampai:t.sampai}:null;return minta(S,b,function(r){t.data=r;t.fd=w;if(n==="ringkas")t.teks=null;if(n==="kartu"&&r.info)t.nama=r.info.nama;S.jam=jam();if(MVIEW===n)segarkan(S);});
  }
  /** Dipanggil loadMutasi (goTab, muat ulang): data diambil baru, isi lama tetap terlihat selama menunggu. */
  function buka(){
    var S=st();mfAwal();S.el.classList.add("mtb-p");   // ruang ini memakai gayanya sendiri, dilewati admin-baru.css
    if(!S.el.querySelector(".mtb")||(!MR&&!dalamAlat()))S.el.innerHTML='<div class="card msg">Memuat...</div>';   // tampil.js mengganti dengan tampilan terakhir atau kerangka
    if(dalamAlat()){if(MVIEW==="ringkas"&&!S.ringkas.f)siapRingkas(S);periodeAwal(S);return muatAlat(S);}
    return muatUtama(S);
  }
  function periodeAwal(S){var t=T(S);if(t&&"dari" in t&&!t.dari&&t.per&&t.per!=="semua"){var w=waktu(t.per);t.dari=w[0];t.sampai=w[1];}}
  function siapRingkas(S){var f=mfKini(S);S.ringkas={per:S.per,dari:f.dari,sampai:f.sampai,f:f,data:null,teks:null};}
  function keAlat(S,n,kode,nama){
    if(n==="excel"){S.alat=false;gambarAlat(S);excelUtama(S);return;}
    if(!dalamAlat())S.yUtama=W.scrollY||0;
    if(n==="kartu"){var t=S.kartu,m=MUT[S.pilih];if(kode){t.kode=kode;t.nama=nama||kode;t.data=null;t.fd=null;t.per="semua";t.dari="";t.sampai="";}else if(!t.kode&&m){t.kode=m.kode;t.nama=m.nama;t.data=null;}}
    if(n==="ringkas")siapRingkas(S);
    if(n==="tautan")S.tautan.hasil=null;
    if(n==="tautan"||n==="ringkas")S.fAlat=mfKini(S);
    MVIEW=n;S.alat=false;S.sar=false;S.kb=false;S.sheet=false;S.galat="";S.salahTgl="";S.seq++;S.sibuk=false;periodeAwal(S);
    gambar(S);keAtas(S);
    if(n!=="tautan"&&!S[n].data)muatAlat(S);
  }
  function keUtama(S){
    MVIEW="rinci";S.galat="";S.salahTgl="";S.seq++;S.sibuk=false;S.alat=false;
    if(!MR){buka();return;}
    gambar(S,true);try{W.scrollTo(0,S.yUtama||0);}catch(e){/* abaikan */}
  }
  function keAtas(S){try{var y=S.el.getBoundingClientRect().top+(W.scrollY||0)-navT();if((W.scrollY||0)>y)W.scrollTo(0,Math.max(0,y));}catch(e){/* abaikan */}}
  function navT(){var n=D.getElementById("navtabs");if(!n)return 0;try{return getComputedStyle(n).position==="sticky"?n.getBoundingClientRect().height:0;}catch(e){return 0;}}

  /* ---------- gambar: kerangka ---------- */
  function gambar(S,penuh){
    S=S||st();S.kl=susunan(S);var alat=dalamAlat(),fk=ingatFokus(S);
    S.token++;S.antre=[];S.penuh=!!penuh;S.el.classList.add("mtb-p");
    S.el.innerHTML='<div class="mtb" data-tanpa-geser="1"><div class="m-cr">'+(alat?hJudul(S):hCari(S))+'</div><div class="m-br">'+(alat?hBarisAlat(S):hBaris(S))+'</div><div class="m-al">'+hAlat(S)+'</div><div class="m-pt">'+hPita(S)+'</div><div class="m-sr">'+(alat?hSaringAlat(S):hSaring(S))+'</div><div class="m-is">'+(alat?hIsiAlat(S):hIsi(S))+'</div></div>';
    sesudah(S,fk);pasangSaran(S);
  }
  /** Sesudah data datang. Bila orang sedang mengetik di saringan, panel saringan dibiarkan supaya ketikannya tidak hilang. */
  function segarkan(S){
    var a=D.activeElement,sr=S.el.querySelector(".mtb>.m-sr"),alat=dalamAlat();
    if(sr&&a&&sr.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName)&&!!S.el.querySelector("#mtb_cari")===!alat){S.token++;S.antre=[];S.penuh=false;gambarBaris(S);gambarPita(S);gambarIsi(S);return;}
    gambar(S);
  }
  function bagian(S,k,h){var e=S.el.querySelector(".mtb>.m-"+k);if(!e)return;var fk=ingatFokus(S);e.innerHTML=h;sesudah(S,fk);}
  function gambarBaris(S){bagian(S,"br",dalamAlat()?hBarisAlat(S):hBaris(S));}
  function gambarAlat(S){gambarBaris(S);bagian(S,"al",hAlat(S));}
  function gambarPita(S){bagian(S,"pt",hPita(S));}
  function gambarSaring(S){gambarBaris(S);bagian(S,"sr",dalamAlat()?hSaringAlat(S):hSaring(S));}
  function gambarIsi(S){S.token++;S.antre=[];S.penuh=false;bagian(S,"is",dalamAlat()?hIsiAlat(S):hIsi(S));}
  function ingatFokus(S){var a=D.activeElement;if(!a||!S.el.contains(a))return null;var o={id:a.id,a:a.getAttribute("data-a"),v:a.getAttribute("data-v")};try{o.s=a.selectionStart;o.e=a.selectionEnd;}catch(e){/* bukan isian teks */}return o;}
  function sesudah(S,fk){
    kelas(S);if(W.RAKA)W.RAKA.sapu(S.el);tandaSibuk(S);geserWaktu(S);   // dus angka disusun sekarang, supaya tinggi halaman sudah tetap sebelum posisi gulir dikembalikan
    if(fk){var e=fk.id?D.getElementById(fk.id):null;
      if(!e&&fk.a)e=[].slice.call(S.el.querySelectorAll('[data-a="'+fk.a+'"]')).filter(function(x){return x.getAttribute("data-v")===fk.v;})[0];
      if(e&&S.el.contains(e)&&e!==D.activeElement){try{e.focus({preventScroll:true});if(fk.s!=null&&e.setSelectionRange)e.setSelectionRange(fk.s,fk.e);}catch(x){/* abaikan */}}}
    sambung(S);
  }
  function susunan(S){var w=S.el.clientWidth;if(w>0)S.lebar=w;else w=S.lebar||(W.innerWidth-(W.innerWidth>860?242:28));return w>=960?"w1":w>=620?"w2":"w3";}
  /** Lebar ruang tab menentukan susunan (bukan lebar layar: ada menu samping dan mode baca). */
  function kelas(S){
    var m=S.el.querySelector(".mtb");if(!m)return false;var k=susunan(S),ganti=!!S.kl&&S.kl!==k;S.kl=k;
    ["w1","w2","w3"].forEach(function(x){m.classList.toggle(x,x===k);});
    var z=1;try{z=parseFloat(getComputedStyle(S.el).zoom)||1;}catch(e){z=1;}
    var a=navT()/z,cr=m.querySelector(".m-cr"),br=m.querySelector(".m-br"),hc=cr?cr.getBoundingClientRect().height/z:0,hb=br?br.getBoundingClientRect().height/z:0;
    m.style.setProperty("--m-top",a+"px");m.style.setProperty("--m-brt",(a+hc-.5)+"px");m.style.setProperty("--m-th",(a+hc+(k==="w3"?0:hb)-1)+"px");
    return ganti;
  }
  function amatiLebar(el){
    if(!W.ResizeObserver)return;var L=0;
    new ResizeObserver(function(){var S=el.__mtb,w=el.clientWidth;if(!S||!w||Math.abs(w-L)<2)return;L=w;if(el.querySelector(".mtb")&&aktif()&&kelas(S)&&pane()===el){S.sheet=false;if(!dalamAlat())gambarIsi(S);}}).observe(el);
  }
  /** Waktu yang terpilih selalu terlihat walau baris waktunya bergeser (HP). */
  function geserWaktu(S){var b=S.el.querySelector(".srs"),o=b&&b.querySelector(".on");if(o&&b.scrollWidth>b.clientWidth)b.scrollLeft=Math.max(0,o.offsetLeft-b.offsetLeft-(b.clientWidth-o.offsetWidth)/2);}
  /** Baris tabel yang banyak disambung bertahap supaya layar langsung tampil. */
  function sambung(S){
    var q=S.antre;S.antre=[];var tk=S.token;
    q.forEach(function(x){
      var i=x.mulai;(function lanjut(){
        if(tk!==S.token)return;var tb=S.el.querySelector('tbody[data-tb="'+x.id+'"]');if(!tb||i>=x.n)return;
        var h="",z=Math.min(x.n,i+POTONG);for(;i<z;i++)h+=x.f(i);tb.insertAdjacentHTML("beforeend",h);
        if(i<x.n)setTimeout(lanjut,12);
      })();
    });
  }
  var nTb=0;
  /** Badan tabel: AWALN baris pertama langsung, sisanya antre. f(i) = HTML baris ke-i. */
  function badan(S,n,f){var id="b"+(++nTb),h="",z=S.penuh?n:Math.min(n,AWALN);for(var i=0;i<z;i++)h+=f(i);if(z<n)S.antre.push({id:id,n:n,mulai:z,f:f});return '<tbody data-tb="'+id+'">'+h+'</tbody>';}

  /* ---------- gambar: atas ---------- */
  var KACA='<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M27 27 37 37M17 31a14 14 0 1 1 0-28 14 14 0 0 1 0 28Z"></path></svg>';
  function sempit(S){return S.kl==="w3"||(!S.kl&&W.innerWidth<660);}
  function hCari(S){return '<div class="crw"><input class="cari" id="mtb_cari" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="Cari barang, dokumen, atau tulis kalimat" placeholder="'+(sempit(S)?"Cari atau tulis kalimat":"Cari, atau tulis: keluar minggu ini RM")+'" value="'+esc(S.ketik)+'"><button type="button" class="kcc" data-a="cari" aria-label="Cari di semua catatan" title="Cari di semua catatan (Enter)">'+KACA+'</button></div>';}
  function hJudul(S){
    if(MVIEW==="kartu")return '<div class="crw"><input class="cari" id="mtb_cari_kartu" type="text" autocomplete="off" spellcheck="false" aria-label="Cari barang untuk kartu stok" placeholder="'+(sempit(S)?"Kartu stok barang":"Kartu stok, ketik nama atau kode barang")+'" value=""></div>';
    return '<div class="crw"><div class="cari" role="heading" aria-level="2">'+esc((ALAT.filter(function(a){return a[0]===MVIEW;})[0]||["",""])[1])+'</div></div>';
  }
  function tbPer(daftar,o,lain){var c=perCocok(daftar,o);
    return daftar.map(function(k){return '<button type="button" class="sr'+(c===k?" on":"")+'" data-a="per" data-v="'+k+'" aria-pressed="'+(c===k)+'">'+NW[k]+'</button>';}).join("")+
      '<button type="button" class="sr'+(c?"":" on")+'" data-a="tanggal" data-v="1" aria-pressed="'+(!c)+'">'+(c?"Pilih tanggal":esc(tg(o.dari)||"awal")+" - "+esc(tg(o.sampai)||"hari ini"))+'</button>'+(lain||"");}
  function hBaris(S){var n=nSaring();
    return '<div class="brl"><div class="srs" role="group" aria-label="Waktu">'+tbPer(["hari","7","bulan","lalu","tahun"],{per:S.per,dari:MF.dari,sampai:MF.sampai})+'</div>'+
      '<button type="button" class="tb'+(n?" isi":"")+'" data-a="saring" aria-expanded="'+S.sar+'">Saringan'+(n?" ("+n+")":"")+'</button><button type="button" class="tb" data-a="alat" aria-expanded="'+S.alat+'">'+(S.alat?"Tutup alat":"Laporan dan alat")+'</button>'+'</div>';}
  function hBarisAlat(S){var t=T(S),h="";
    if(MVIEW==="kartu")h=tbPer(["bulan","lalu","30","tahun","semua"],t);
    else if(MVIEW==="lap"||MVIEW==="periksa")h=tbPer(["bulan","lalu","30","tahun"],t);
    else if(MVIEW==="ringkas")h=tbPer(["hari","7","bulan","lalu","tahun"],t);
    else if(MVIEW==="tgl")h=tglCepat().map(function(x){var on=t.tanggal===x[1];return '<button type="button" class="sr'+(on?" on":"")+'" data-a="tcepat" data-v="'+x[1]+'" aria-pressed="'+on+'">'+x[0]+'</button>';}).join("");
    return '<div class="brl"><div class="srs" role="group" aria-label="Waktu">'+h+'</div><button type="button" class="tb" data-a="alat" aria-expanded="'+S.alat+'">'+(S.alat?"Tutup alat":"Alat lain")+'</button><button type="button" class="tb" data-a="utama">Kembali ke Mutasi</button></div>';}
  function tglCepat(){var t=new Date();return [["Kemarin",hari(1)],["Akhir bulan lalu",iso(new Date(t.getFullYear(),t.getMonth(),0))],["Akhir tahun lalu",iso(new Date(t.getFullYear()-1,11,31))]];}
  function hAlat(S){return S.alat?'<div class="alat">'+ALAT.filter(function(a){return !dalamAlat()||(a[0]!=="excel"&&a[0]!==MVIEW);}).map(function(a){return '<button type="button" data-a="kealat" data-v="'+a[0]+'">'+a[1]+'<small>'+a[2]+'</small></button>';}).join("")+'</div>':"";}
  function hPita(S){
    var h="",ada=dalamAlat()?(T(S)&&T(S).data):MR;
    if(S.salahTgl)h+='<div class="pt gal" role="alert"><span>'+esc(S.salahTgl)+'</span></div>';
    if(S.galat)h+='<div class="pt gal" role="alert"><span>'+esc(S.galat)+(ada?" Yang tampil di bawah masih data sebelumnya"+(dalamAlat()?(T(S).fd?" ("+rentang(T(S).fd.dari,T(S).fd.sampai)+")":""):" ("+rentang(fd(S).dari,fd(S).sampai)+")")+(S.jam?", jam "+S.jam:"")+".":(S.putus?" Periksa internet, lalu coba lagi.":""))+'</span><button type="button" class="tb" data-a="ulang">Coba lagi</button></div>';
    if(dalamAlat())return h;
    if(S.baca)h+='<div class="pt" role="status"><span><b>Terbaca:</b> '+esc(S.baca)+'.</span><button type="button" class="tb" data-a="cari">Tampilkan</button></div>';
    else if(S.lokal)h+='<div class="pt" role="status"><span>'+(MVIEW==="rinci"?"Menyaring "+nf(MUT.length)+" catatan yang sudah dimuat.":"Tekan Enter untuk mencari.")+'</span><button type="button" class="tb" data-a="cari">Cari di semua catatan</button></div>';
    else if(W.MX&&MX.catatan)h+='<div class="pt"><span><b>Dibaca dari kalimat Anda:</b> '+esc(MX.catatan)+'</span><button type="button" class="lnk" data-a="reset">Kosongkan saringan</button></div>';
    return h;
  }

  /* ---------- gambar: saringan ---------- */
  function op(a,v,sm,lab){var L=a.slice();if(v&&L.indexOf(v)<0)L.push(v);return '<option value="">'+sm+'</option>'+L.map(function(x){return '<option value="'+esc(x)+'"'+(x===v?" selected":"")+'>'+esc(lab?lab(x):x)+'</option>';}).join("");}
  function isT(id,lab,v,k){return '<label>'+lab+'<input class="is" type="date" id="mtb_saring_'+id+'" data-a="'+k+'" data-v="'+id+'" value="'+esc(v)+'"></label>';}
  function hSaring(S){
    if(!S.sar)return "";
    return '<section class="sar" aria-label="Saringan"><div class="grd">'+isT("dari","Dari",MF.dari,"tglf")+isT("sampai","Sampai",MF.sampai,"tglf")+
      '<label>Jenis<select class="is" data-a="f" data-v="jenis">'+op(JN,MF.jenis,"Semua jenis",jl)+'</select></label>'+
      '<label>Arah<select class="is" data-a="f" data-v="arah">'+op(["masuk","keluar"],MF.arah,"Masuk dan keluar",function(x){return x==="masuk"?"Stok bertambah (+)":"Stok berkurang (−)";})+'</select></label>'+
      '<label>Sumber stok<select class="is" data-a="f" data-v="sumber">'+op(typeof SUMB!=="undefined"?SUMB:["Bekas","Moka","Accurate"],MF.sumber,"Semua sumber")+'</select></label>'+
      '<label>Departemen<select class="is" data-a="f" data-v="dept">'+op(opsi().dept||[],MF.dept,"Semua departemen")+'</select></label>'+
      '<div class="kb"><div class="lbl" id="mtb_lbproyek">Proyek atau PPBJ</div><button type="button" class="is kbt" id="mtb_kb" data-a="kb" aria-haspopup="listbox" aria-expanded="'+S.kb+'" aria-labelledby="mtb_lbproyek mtb_kb">'+esc(teksProyek())+'</button>'+(S.kb?hKb(S):"")+'</div></div>'+
      '<div class="barisf"><b>Saringan tersimpan</b>'+(preset().map(function(p,i){return '<span class="prs"><button type="button" class="tb" data-a="pakai" data-v="'+i+'">'+esc(p.n)+'</button><button type="button" class="lnk" style="min-height:44px" data-a="hapusp" data-v="'+i+'" aria-label="Hapus saringan '+esc(p.n)+'">Hapus</button></span>';}).join("")||'<span>Belum ada.</span>')+'</div>'+
      '<div class="barisf"><label class="lbl" style="flex:1 1 200px;max-width:320px">Simpan saringan ini dengan nama<input class="is" id="mtb_saring_nama" maxlength="40" value="'+esc(S.nmp)+'" autocomplete="off"></label><button type="button" class="tb" data-a="simpanp">Simpan</button><button type="button" class="tb" data-a="reset">Kosongkan saringan</button></div></section>';
  }
  function teksProyek(){if(!MF.proyek)return "Semua proyek";var a=(opsi().proyek||[]).filter(function(x){return x.toLowerCase()===MF.proyek.toLowerCase();}).length;return a?MF.proyek+(namaProyek(MF.proyek)?", "+namaProyek(MF.proyek):""):'Yang memuat "'+MF.proyek+'"';}
  /** Server mencocokkan proyek dengan "memuat", jadi memilih satu nomor ikut membawa nomor turunannya (mis. akhiran _2). */
  function ikut(q){q=String(q).toLowerCase();return (opsi().proyek||[]).filter(function(x){return x.toLowerCase().indexOf(q)>=0;}).length;}
  function kbIsi(S){
    var P=opsi().proyek||[],q=S.kbq.trim(),L=[["",'Semua proyek',""]];
    if(q){var n=ikut(q);if(n)L=[[q,'Semua yang memuat "'+q+'"',n+" proyek"]];else L=[];}
    var c=!q?P:P.filter(function(x){return (x+" "+namaProyek(x)).toLowerCase().indexOf(q.toLowerCase())>=0;});
    if(q&&!c.length&&W.CARI)c=CARI.saring(P,q,function(x){return x+" "+namaProyek(x);},60).hasil;
    S.kbn=c.length;c.slice(0,60).forEach(function(x){var n=ikut(x);L.push([x,x,[namaProyek(x),n>1?"termasuk "+(n-1)+" nomor turunannya":""].filter(Boolean).join(", ")]);});
    return S.kbL=L;
  }
  function hKbl(S){var L=kbIsi(S);return L.map(function(x,i){var on=x[0]===MF.proyek;return '<button type="button" role="option" aria-selected="'+on+'" class="'+(on?"on ":"")+(i===S.kbi?"ak":"")+'" data-a="kbp" data-v="'+esc(x[0])+'">'+esc(x[1])+(x[2]?'<small>'+esc(x[2])+'</small>':"")+'</button>';}).join("")+(L.length?"":'<p>Tidak ada proyek yang cocok.</p>')+(S.kbn>60?'<p>'+(S.kbn-60)+' proyek lain. Ketik untuk mencari.</p>':"");}
  function hKb(S){return '<div class="kbp"><input class="is" style="margin:0" id="mtb_cari_proyek" type="text" autocomplete="off" spellcheck="false" placeholder="Cari nomor atau nama proyek" aria-label="Cari nomor atau nama proyek" value="'+esc(S.kbq)+'"><div class="kbl" role="listbox" aria-label="Proyek">'+hKbl(S)+'</div></div>';}
  function hSaringAlat(S){var t=T(S);if(!S.sar||!t||!("dari" in t))return "";return '<section class="sar" aria-label="Pilih tanggal"><div class="grd">'+isT("dari","Dari",t.dari,"tgla")+isT("sampai","Sampai",t.sampai,"tgla")+'</div></section>';}

  /* ---------- gambar: isi utama ---------- */
  /** Teks tiap catatan untuk disaring selagi mengetik (sama isinya dengan yang disaring tampilan lama). */
  function teksCari(S){
    if(S.hayD===MUT)return;S.hayD=MUT;
    S.hay=MUT.map(function(m){var a=[m.waktu,m.kode,m.nama,m.jenis,jl(m.jenis),m.sumber,m.ref,m.dept,m.proyek,m.ket,m.oleh].join(" "),b=cariNorm(a);return [a,b,b.replace(/[^a-z0-9]/g,"")];});
  }
  /** Sesudah daftar tampil, mesin cari dipanaskan sedikit demi sedikit supaya ketikan pertama tidak tersendat. */
  function siapkanCari(S){
    var D0=MUT,i=0,q=CARI.tokens("siap");teksCari(S);var H=S.hay;
    (function lanjut(){if(S.hayD!==D0||i>=H.length)return;for(var z=Math.min(H.length,i+60);i<z;i++)CARI.skor(H[i][0],q);setTimeout(lanjut,30);})();
  }
  function barisLokal(S){
    var L=MUT.map(function(m,i){return i;});
    if(S.kart==="adj")L=L.filter(function(i){return arah(MUT[i])==="adj";});else if(S.kart==="nol")L=L.filter(function(i){return MUT[i].sumber!=="Bekas"&&MUT[i].harga==null;});
    if(S.lokal&&MVIEW==="rinci"){
      teksCari(S);
      var tok=cariNorm(S.lokal).split(/\s+/).filter(Boolean),qk=CARI.tokens(S.lokal);
      L=L.filter(function(i){var h=S.hay[i];return tok.every(function(t){var s=t.replace(/[^a-z0-9]/g,"");return h[1].indexOf(t)>=0||(s!==""&&h[2].indexOf(s)>=0);})||(qk.length&&!!CARI.skor(h[0],qk));});
    }
    return L;
  }
  function hIsi(S){
    if(!MR)return S.sibuk?"":'<div class="kosong">Belum ada catatan yang bisa ditampilkan.</div>';
    var r=MR,rinci=MVIEW==="rinci",L=S.baris=barisLokal(S),F=fd(S),klr=F.jenis==="Serah"&&F.arah==="keluar",msk=!F.jenis&&F.arah==="masuk";
    var A=[["semua",nf(r.total),"Catatan",false],["keluar",rpn(r.nilaiKeluar),"Nilai keluar",klr],["masuk",rpn(r.nilaiMasuk),"Nilai masuk",msk],["adj",rpn(r.nilaiPenyesuaian),"Penyesuaian bersih",S.kart==="adj"],["nol",nf(r.tanpaHarga),"Tanpa harga",S.kart==="nol"]];
    var h='<div class="ang pok">'+A.map(function(a){return '<button type="button" class="'+(a[3]?"on":"")+'" data-a="kartu" data-v="'+a[0]+'" aria-pressed="'+a[3]+'"><b>'+lipat(a[1])+'</b>'+a[2]+'</button>';}).join("")+'</div>';
    var J=Object.keys(r.ringkas||{}).sort(function(a,b){var x=JN.indexOf(a),y=JN.indexOf(b);return (x<0?99:x)-(y<0?99:y);});
    h+='<div class="jns">'+J.map(function(j){return '<button type="button" class="lnk'+(F.jenis===j?" on":"")+'" data-a="jenis" data-v="'+esc(j)+'">'+esc(jl(j))+" "+nf(r.ringkas[j].n)+'</button>';}).join("")+'</div>';
    h+='<div class="unds"><button type="button" class="tb" data-a="sumber" data-v="Moka">Unduh Mutasi Moka</button><button type="button" class="tb" data-a="sumber" data-v="Accurate">Unduh Mutasi Accurate</button><span>Mengikuti waktu yang dipilih saja, saringan lain tidak dipakai.</span></div>';   // T251
    if(S.pilih<0||L.indexOf(S.pilih)<0)S.pilih=S.kl==="w1"&&L.length?L[0]:-1;
    h+='<div class="dua'+(rinci?"":" satu")+'"><div><div class="lht" role="group" aria-label="Cara melihat">'+LIHAT.map(function(x){var on=MVIEW===x[0];return '<button type="button" class="ps'+(on?" on":"")+'" data-a="lihat" data-v="'+x[0]+'" aria-pressed="'+on+'">'+(sempit(S)?x[2]:x[1])+'</button>';}).join("")+'</div>'+
      '<div class="hit" role="status">'+hHitung(S,L)+'</div>'+(rinci?hRinci(S,L):hKelompok(S))+
      '<p class="kaki">'+(rinci?"Tanda ≈ berarti harga perkiraan, memakai harga barang sekarang karena transaksi lama belum merekam harga. Stok Bekas tidak dinilai. Daftar memuat paling banyak 1.000 catatan terbaru; unduh Excel untuk semuanya.":"Dihitung dari seluruh "+nf(r.total)+" catatan sesuai saringan, 30 teratas menurut nilai. Nilai minus berarti barang keluar. Stok Bekas tidak dinilai. Klik satu baris untuk melihat rinciannya.")+'</p></div>'+(rinci?'<div class="m-du">'+hDus(S)+'</div>':"")+'</div>';
    return h;
  }
  function hHitung(S,L){
    var r=MR,F=fd(S),f=ketSaring(F);if(F.q)f.push('kata "'+F.q+'"');
    var lokal=S.kart||(S.lokal&&MVIEW==="rinci");
    return (lokal?nf(L.length)+" dari "+nf(MUT.length)+" catatan yang dimuat, ":nf(r.total)+" catatan, ")+esc(rentang(F.dari,F.sampai))+(f.length?". Disaring: "+esc(f.join(", ")):"")+(S.kart?". Hanya "+(S.kart==="adj"?"penyesuaian":"yang tanpa harga"):"")+"."+
      (r.total>MUT.length&&MVIEW==="rinci"?" Yang dimuat "+nf(MUT.length)+" catatan terbaru.":"")+(f.length||S.kart?' <button type="button" class="lnk" data-a="reset">Kosongkan saringan</button>':"");
  }
  function kosong(t){return '<div class="kosong">'+t+'</div>';}
  function hRinci(S,L){
    if(!L.length)return kosong(S.lokal?"Tidak ada yang cocok di catatan yang sudah dimuat. Tekan Enter untuk mencari di semua catatan pada waktu ini.":"Tidak ada catatan yang cocok. Pilih waktu yang lebih panjang atau kosongkan saringan.");
    var th=fd(S).dari.slice(0,4)!==String(new Date().getFullYear());
    return '<table class="t kl"><thead><tr><th scope="col" class="ki wkt" style="width:'+(th?88:72)+'px">Waktu</th><th scope="col" class="ki">Barang</th><th scope="col" class="ki jen" style="width:24%">Jenis</th><th scope="col" style="width:86px">Jumlah</th><th scope="col" class="nil" style="width:78px">Saldo</th><th scope="col" class="nil" style="width:116px">Nilai Rp</th></tr></thead>'+
      badan(S,L.length,function(n){
        var i=L[n],m=MUT[i],on=i===S.pilih&&(S.kl==="w1"||S.sheet),w=String(m.waktu),t=th?w.slice(0,6)+w.slice(8,10):w.slice(0,5),j=w.slice(11);
        return '<tr data-i="'+i+'"'+(on?' class="on"':"")+'><td class="ki wkt">'+esc(t)+'<span class="kc">'+esc(j)+'</span></td><td class="ki"><button type="button" class="nmb" data-a="pilih" data-v="'+i+'">'+esc(m.nama)+'<span class="kc skt">'+esc(m.kode)+'</span><span class="kc hpk">'+esc(m.kode)+", "+esc(t)+" "+esc(j)+"<br>"+esc(jl(m.jenis))+(m.ref?", "+esc(m.ref):"")+'</span></button>'+lencana(m.kode)+'</td>'+
          '<td class="ki jen">'+esc(jl(m.jenis))+'<span class="kc">'+esc([m.ref||"tanpa dokumen",m.dept,m.sumber].filter(Boolean).join(", "))+'</span></td><td><span class="tot">'+tn(m.qty)+'</span></td><td class="nil">'+(m.saldo===""||m.saldo==null?"-":nf(m.saldo))+'</td><td class="nil">'+nilaiSel(m)+'</td></tr>';
      })+'</table>';
  }
  function nilaiSel(m){return m.sumber==="Bekas"?'<span class="kc">tidak dinilai</span>':m.harga==null?'<span class="kun">Tanpa harga</span>':(m.est?"≈ ":"")+ru(m.nilai);}
  function hKelompok(S){
    var L=(MR.rekap||{})[MVIEW]||[],brg=MVIEW==="barang";if(!L.length)return kosong("Tidak ada catatan yang cocok. Pilih waktu yang lebih panjang atau kosongkan saringan.");
    return '<table class="t kl"><thead><tr><th scope="col" class="ki">'+({dept:"Departemen",proyek:"Proyek atau PPBJ",barang:"Barang"})[MVIEW]+'</th><th scope="col" class="nil" style="width:100px">Catatan</th><th scope="col" style="width:130px">Jumlah bersih</th><th scope="col" class="nil" style="width:160px">Nilai bersih Rp</th></tr></thead>'+
      badan(S,L.length,function(i){var x=L[i],k=brg?x.kode:MVIEW==="proyek"?namaProyek(x.k):"";
        return '<tr data-k="'+esc(x.k)+'"><td class="ki"><button type="button" class="nmb" data-a="kelompok" data-v="'+esc(x.k)+'">'+esc(x.k)+(k?'<span class="kc">'+esc(k)+'</span>':"")+'<span class="kc hpk">'+nf(x.n)+" catatan, "+rpn(x.nilai)+'</span></button>'+(brg&&x.kode?lencana(x.kode):"")+'</td><td class="nil">'+nf(x.n)+'</td><td><span class="tot">'+tn(x.qty)+'</span></td><td class="nil">'+ru(x.nilai)+'</td></tr>';})+'</table>';
  }
  function hDus(S){
    var m=MUT[S.pilih],nyata=S.kl==="w1"||S.sheet;if(!m||!nyata)return "";
    var s=satuan(m.kode),np=namaProyek(m.proyek),R=[["Dokumen",m.ref||"Tanpa dokumen"],["Sumber stok",m.sumber],["Saldo "+m.sumber,m.saldo===""||m.saldo==null?"-":nf(m.saldo)+(s?" "+s:"")],["Harga satuan",m.harga==null?"Belum diisi":(m.est?"≈ ":"")+rpn(m.harga)],["Nilai",m.sumber==="Bekas"?"Tidak dinilai":m.harga==null?"-":(m.est?"≈ ":"")+rpn(m.nilai)],["Departemen",m.dept||"-"],["Proyek",(m.proyek||"-")+(np?", "+np:"")]];
    return (S.kl==="w1"?"":'<button type="button" class="tirai" data-a="tutup" tabindex="-1" aria-label="Tutup rincian"></button>')+'<aside class="dus masuk" aria-label="Rincian catatan"><div class="dl"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px"><div style="min-width:0"><div class="bsr">'+tn(m.qty)+'</div><div style="font-weight:600;margin-top:2px">'+esc((s?s+", ":"")+jl(m.jenis).toLowerCase())+'</div></div><button type="button" class="tb tut" data-a="tutup" id="mtb_tutup">Tutup</button></div>'+
      '<div class="nm2">'+esc(m.nama)+'</div><div>'+esc(m.kode)+", "+esc(m.waktu)+'</div>'+lencana(m.kode)+'<div class="dkp"><button type="button" class="tb isi" data-a="kekartu" data-v="'+esc(m.kode)+'" data-n="'+esc(m.nama)+'">Kartu stok</button><button type="button" class="tb" data-a="bukti" data-v="'+esc(m.ref)+'"'+(m.ref?"":" disabled")+'>Buka bukti</button></div><div class="bkg"></div><div style="height:14px"></div>'+R.map(function(x){return '<div class="hr"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>';}).join("")+
      '<div class="ktr">'+(m.ket?esc(m.ket)+". ":"")+(m.oleh?"Dicatat "+esc(m.oleh)+".":"")+'</div></div></aside>';
  }
  function gambarDus(S){var e=S.el.querySelector(".m-du");if(!e)return;e.innerHTML=hDus(S);[].forEach.call(S.el.querySelectorAll("tr.on"),function(t){t.classList.remove("on");});if(S.kl==="w1"||S.sheet){var t=S.el.querySelector('tr[data-i="'+S.pilih+'"]');if(t)t.classList.add("on");}}
  function pilih(S,i){S.pilih=i;S.sheet=S.kl!=="w1";gambarDus(S);if(S.sheet){var b=D.getElementById("mtb_tutup");if(b)b.focus({preventScroll:true});}}
  function tutup(S){if(!S.sheet)return;S.sheet=false;var i=S.pilih;gambarDus(S);var b=S.el.querySelector('tr[data-i="'+i+'"] .nmb');if(b)b.focus({preventScroll:true});}

  /* ---------- alat: bagian bersama ---------- */
  function strip(a,tiga){return '<div class="ang'+(tiga?" a3":"")+'">'+a.map(function(x){return '<div><b'+(x[2]?' class="'+x[2]+'"':"")+'>'+lipat(x[0])+'</b>'+x[1]+'</div>';}).join("")+'</div>';}
  function jd(j,k,t){return '<div class="jd"><h2>'+esc(j)+(k?'<small>'+esc(k)+'</small>':"")+'</h2>'+(t?'<button type="button" class="tb" data-a="'+t[0]+'" data-v="'+(t[2]||"")+'"'+(t[3]?" disabled":"")+'>'+esc(t[1])+'</button>':"")+'</div>';}
  /** Tabel alat. K = [[judul, lebar, kelas]], f(i) = {c:"mr", s:[isi HTML sel]}. Di HP tiap baris menjadi kartu (data-l = judul kolom). */
  function tabel(S,K,n,f){return '<table class="t lain"><thead><tr>'+K.map(function(k){return '<th scope="col" class="'+(k[2]||"").replace(/ (pj|tl)/g,"")+'" style="width:'+(k[1]||"auto")+'">'+k[0]+'</th>';}).join("")+'</tr></thead>'+badan(S,n,function(i){var b=f(i);return '<tr'+(b.c?' class="'+b.c+'"':"")+'>'+b.s.map(function(x,j){return '<td class="'+(K[j][2]||"")+(x==="-"?" nol":"")+'" data-l="'+esc(K[j][0])+'">'+x+'</td>';}).join("")+'</tr>';})+'</table>';}
  function brg(kode,nama,ket){return '<button type="button" class="nmb" data-a="kekartu" data-v="'+esc(kode)+'" data-n="'+esc(nama)+'" title="Buka Kartu stok barang ini">'+esc(nama)+'</button><span class="kc">'+esc(kode)+(ket?", "+esc(ket):"")+'</span>'+lencana(kode);}
  function kc(t){return '<span class="kc">'+t+'</span>';}
  function ang(x){return x?nf(x):"-";}
  function isSaring(S){var t=T(S);return '<label class="lbl" style="max-width:420px;margin-bottom:14px">Saring nama atau kode barang<input class="is" id="mtb_saring_barang" autocomplete="off" value="'+esc(t.q)+'"></label>';}
  function saringBrg(L,q){q=String(q||"").toLowerCase().trim();if(!q)return L;var h=L.filter(function(x){return (x.nama+" "+x.kode).toLowerCase().indexOf(q)>=0;});return h.length||!W.CARI?h:L.filter(function(x){return CARI.cocok(x.nama+" "+x.kode,q);});}
  function hIsiAlat(S){return ({kartu:vKartu,lap:vLap,tgl:vTgl,periksa:vPeriksa,analisis:vAnalisis,ringkas:vRingkas,tautan:vTautan})[MVIEW](S);}
  function tunggu(S,t){return t&&t.data?"":S.sibuk?kosong("Sedang dihitung dari seluruh catatan mutasi."):S.galat||S.salahTgl?"":kosong("Belum dihitung.");}

  /* ---------- 1. kartu stok ---------- */
  function vKartu(S){
    var t=S.kartu,r=t.data;if(!t.kode)return kosong("Ketik nama atau kode barang di atas, lalu pilih dari daftar yang muncul.");
    if(!r)return '<div class="jda">'+esc(t.nama)+'</div>'+tunggu(S,t);
    var i=r.info,sat=i.satuan?" "+esc(i.satuan):"",hs=r.akhirSemua!=null?r.akhirSemua:r.stokKini-r.selisihKini,h;
    h='<div class="jda">'+esc(i.nama)+", "+esc(i.kode)+'</div>'+lencana(i.kode)+'<div class="kta">'+(r.tanpaRiwayat?'<span class="mrt">Belum ada catatan mutasi untuk barang ini.</span>':r.cocok===true?'<span class="hjt">Cocok dengan stok sistem sekarang, '+nf(r.stokKini)+sat+'.</span>':r.cocok===false?'<span class="mrt">Hasil mutasi '+nf(hs)+" tidak sama dengan stok sistem "+nf(r.stokKini)+", selisih "+tn(r.selisihKini)+sat+'.</span>':"")+
      (r.tanpaRiwayat?"":r.lompat?' <span class="mrt">Saldo melompat '+r.lompat+' kali, lihat baris merah.</span>':" Saldo tidak ada yang melompat.")+" Harga satuan "+(i.harga!=null?rpn(i.harga):"belum diisi")+'.</div>';
    h+=strip([[nf(r.awal),"Saldo awal"],[nf(r.masuk),"Masuk"],[nf(r.keluar),"Keluar"],[tn(r.penyesuaian),"Penyesuaian"],[nf(r.akhir),"Saldo akhir"]])+hGrafik(r,t.fd||t);
    var F=t.fd||t,c=perCocok(["bulan","lalu","30","tahun","semua"],{per:t.per,dari:F.dari,sampai:F.sampai}),R=r.rows,n=R.length;
    h+=jd(c==="semua"?"Semua riwayat":"Riwayat "+(c?NW[c].toLowerCase():rentang(F.dari,F.sampai)),"Terbaru di atas."+(r.terpotong?" Hanya 1.500 catatan terbaru yang tampil; unduh Excel untuk semuanya.":""),["xkartu","Unduh Excel","",!n]);
    if(!n)return h+kosong("Tidak ada catatan pada waktu ini.");
    return h+tabel(S,[["Waktu","118px","ki"],["Jenis dan dokumen","auto","ki pj tl"],["Masuk","9%"],["Keluar","9%"],["Saldo","10%"],["Sumber","13%","ki"],["Bukti","76px","ki tl"]],n,function(a){var m=R[n-1-a],w=String(m.waktu);
      return {c:m.lompat?"mr":"",s:[esc(w.slice(0,10))+kc(esc(w.slice(11))),esc(jl(m.jenis))+kc(esc([m.ref,m.dept,m.proyek,m.ket,m.oleh?"oleh "+m.oleh:""].filter(Boolean).join(", ")))+(m.lompat?'<span class="mrt">Saldo melompat '+tn(m.lompat)+' tanpa transaksi yang menjelaskan</span>':""),m.qty>0?nf(m.qty):"-",m.qty<0?nf(-m.qty):"-",'<b style="font-weight:600">'+nf(m.saldo)+'</b>',esc(m.sumber)+kc("sisa "+nf(m.saldoSumber)),m.ref?'<button type="button" class="nmb" data-a="bukti" data-v="'+esc(m.ref)+'">Bukti</button>':"-"]};});
  }
  function msDari(w){var m=/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?/.exec(String(w));return m?new Date(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)).getTime():0;}
  function hGrafik(r,t){
    var R=r.rows;if(R.length<2)return "";
    var a=msDari(R[0].waktu),z=t.sampai?new Date(t.sampai+"T23:59").getTime():Date.now();if(!(z>a))z=msDari(R[R.length-1].waktu)+1;if(!(z>a))return "";
    var mx=R.reduce(function(s,m){return Math.max(s,m.saldo);},0)||1,mn=R.reduce(function(s,m){return Math.min(s,m.saldo);},0),X=function(ms){return Math.round((ms-a)/(z-a)*100000)/100;},Y=function(v){return Math.round((112-(v-mn)/(mx-mn)*104)*100)/100;};
    var d="M0 "+Y(R[0].saldo),lp="";R.forEach(function(m,i){if(!i)return;var x=Math.max(0,Math.min(1000,X(msDari(m.waktu))));d+="H"+x+"V"+Y(m.saldo);if(m.lompat)lp+='<line class="lp" x1="'+x+'" x2="'+x+'" y1="0" y2="120"></line>';});d+="H1000";
    var k=nf(mx),ak=R[R.length-1].saldo;
    return '<figure class="grf"><figcaption><span>'+esc(String(R[0].waktu).slice(0,10))+'</span><span style="text-align:right">Saldo '+nf(ak)+" pada "+esc(t.sampai?tg(t.sampai):tg(hari(0)))+", tertinggi "+k+(lp?", garis merah = saldo melompat":"")+'</span></figcaption><svg viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label="Naik turun saldo '+esc(r.info.nama)+", tertinggi "+k+", terakhir "+nf(ak)+'"><path class="ar" d="'+d+"V"+Y(mn)+'H0Z"></path><path class="gr" d="'+d+'"></path>'+lp+'</svg></figure>';
  }

  /* ---------- 2. laporan persediaan ---------- */
  function vLap(S){
    var t=S.lap,r=t.data;if(!r)return tunggu(S,t);
    var L=saringBrg(r.rows,t.q);
    return '<div class="kta">Saldo awal ditambah masuk, dikurangi keluar, ditambah penyesuaian. '+esc(rentang(r.dari,r.sampai))+". "+esc(r.catatan)+(r.tanpaHarga?" "+nf(r.tanpaHarga)+" barang belum punya harga, jadi nilainya tidak terhitung.":"")+(r.takJelas?' <span class="mrt">'+nf(r.takJelas)+" barang punya selisih yang tidak dijelaskan transaksi (baris merah). Lihat Pemeriksaan.</span>":"")+'</div>'+
      strip([[rpn(r.nilai.awal),"Nilai saldo awal"],[rpn(r.nilai.masuk),"Nilai masuk"],[rpn(r.nilai.keluar),"Nilai keluar"],[rpn(r.nilai.adj),"Penyesuaian bersih"],[rpn(r.nilai.akhir),"Nilai saldo akhir"]])+isSaring(S)+'<div class="m-tb">'+tLap(S,L)+'</div>';
  }
  function tLap(S,L){var r=S.lap.data;
    return jd((S.lap.q.trim()?nf(L.length)+" dari ":"")+nf(r.total)+" barang",(r.terpotong?"Hanya 3.000 barang pertama yang tampil; unduh Excel untuk semuanya. ":"")+"Klik nama barang untuk membuka Kartu stok.",["xlap","Unduh Excel"])+(L.length?tabel(S,[["Barang","auto","ki"],["Awal","9%"],["Masuk","9%"],["Keluar","9%"],["Penyesuaian","12%"],["Akhir","9%"],["Nilai akhir Rp","15%"]],L.length,function(i){var x=L[i];
      return {c:x.takJelas?"mr":"",s:[brg(x.kode,x.nama,x.satuan)+(x.takJelas?'<span class="mrt">Selisih tak terjelaskan '+tn(x.takJelas)+'</span>':""),nf(x.awal),ang(x.masuk),ang(x.keluar),x.adj?tn(x.adj):"-",'<b style="font-weight:600">'+nf(x.akhir)+'</b>',x.harga==null?'<span class="kun">Tanpa harga</span>':ru(x.nAkhir)]};}):kosong(S.lap.q.trim()?"Tidak ada barang yang cocok.":"Tidak ada barang bergerak pada waktu ini."));}

  /* ---------- 3. stok per tanggal ---------- */
  function vTgl(S){
    var t=S.tgl,r=t.data,h='<label class="lbl" style="max-width:260px;margin-bottom:14px">Tanggal lain<input class="is" type="date" id="mtb_saring_tanggal" data-a="tgltgl" value="'+esc(t.tanggal)+'" max="'+hari(0)+'"></label>';
    if(!r)return h+tunggu(S,t);
    var L=saringBrg(r.rows,t.q);
    return h+'<div class="jda">Stok pada akhir hari '+esc(tg(r.tanggal))+'</div><div class="kta">'+nf(r.total)+" barang berstok, nilai "+rpn(r.nilai)+" (Moka dan Accurate, memakai harga sekarang; stok Bekas tidak dinilai)."+(r.catatan?' <b style="font-weight:600">'+esc(r.catatan)+'</b>':"")+'</div>'+isSaring(S)+'<div class="m-tb">'+tTgl(S,L)+'</div>';
  }
  function tTgl(S,L){var r=S.tgl.data;
    return jd((S.tgl.q.trim()?nf(L.length)+" dari ":"")+nf(r.total)+" barang",r.terpotong?"Hanya 3.000 barang pertama yang tampil; unduh Excel untuk semuanya.":"",["xtgl","Unduh Excel"])+(L.length?tabel(S,[["Barang","auto","ki"],["Bekas","9%"],["Moka","9%"],["Accurate","10%"],["Total","9%"],["Sekarang","11%"],["Nilai Rp","14%"]],L.length,function(i){var x=L[i],b=Math.round((x.kini-x.total)*1000)/1000;
      return {s:[brg(x.kode,x.nama,x.satuan),ang(x.q[0]),ang(x.q[1]),ang(x.q[2]),'<b style="font-weight:600">'+nf(x.total)+'</b>',nf(x.kini)+(b?kc(tn(b)):""),ru(x.nilai)]};}):kosong(S.tgl.q.trim()?"Tidak ada barang yang cocok.":"Tidak ada stok pada tanggal ini."));}

  /* ---------- 4. pemeriksaan dan segel ---------- */
  var JP=[["lompat","Saldo melompat",1,"Saldo barang tidak nyambung dengan transaksi sebelumnya. Bisa berarti ada transaksi yang tidak tercatat atau data diubah langsung di spreadsheet."],["sinkron","Stok tidak sama dengan mutasi",1,"Stok di sheet Stok berbeda dengan saldo akhir menurut catatan mutasi."],
    ["keluarTanpaDok","Keluar tanpa dokumen",0,"Barang keluar yang tidak punya nomor dokumen."],["adjBesar","Koreksi atau opname besar",0,""],["lonjakHarga","Harga beli melonjak",0,""],["tanpaHarga","Transaksi tanpa harga",0,"Transaksi Moka atau Accurate yang belum punya harga, jadi nilainya belum terhitung. Isi harga di Stok & Harga."],["qtyJanggal","Jumlah keluar tak lazim",0,""]];
  function ketP(j,r){return j[0]==="adjBesar"?"Bernilai "+rpn(r.batasKoreksi)+" atau lebih. Batasnya diatur di sheet Pengaturan (Batas Koreksi Besar).":j[0]==="lonjakHarga"?"Berubah lebih dari "+nf(r.lonjakPersen)+"% dari pembelian sebelumnya.":j[0]==="qtyJanggal"?"Lebih dari "+nf(r.batasQtyJanggal)+" kali pengambilan yang biasa untuk barang itu.":j[3];}
  function vPeriksa(S){
    var t=S.periksa,r=t.data;if(!r)return tunggu(S,t);
    var wj=r.hitung.lompat+r.hitung.sinkron+r.segelBerubah,info=0;JP.forEach(function(j){if(!j[2])info+=r.hitung[j[0]]||0;});
    var h='<div class="jda '+(wj?"mrt":"hjt")+'">'+(wj?"Perlu dicek, "+nf(wj)+" temuan penting":"Data mutasi utuh")+'</div><div class="kta">'+(wj?"Saldo melompat "+nf(r.hitung.lompat)+", stok tidak sama "+nf(r.hitung.sinkron)+", segel berubah "+nf(r.segelBerubah)+".":"Tidak ada saldo yang melompat, stok sama dengan hasil mutasi, dan semua segel bulanan utuh.")+" Temuan lain untuk dilihat: "+nf(info)+". Tiga pemeriksaan penting membaca seluruh "+nf(r.jumlahMutasi)+" catatan; temuan lain hanya "+esc(rentang(r.dari,r.sampai))+"."+
      (r.baruSegel?" "+nf(r.baruSegel)+" bulan yang sudah lewat baru saja disegel otomatis.":"")+(r.tanpaRiwayat?" "+nf(r.tanpaRiwayat)+" barang berstok tidak punya catatan mutasi sama sekali, jadi tidak ikut diperiksa.":"")+'</div><button type="button" class="tb" data-a="ulang">Periksa lagi</button>';
    JP.forEach(function(j){h+=hTemuan(S,j,r);});
    var blm=r.segel.filter(function(x){return x.status==="belum";}).length,G=r.segel;
    h+=jd("Segel bulanan"+(r.segelBerubah?", "+nf(r.segelBerubah)+" berubah":""),"Segel menyimpan sidik data satu bulan (sheet SegelMutasi), supaya baris yang diubah atau dihapus sesudahnya ketahuan. Bulan berjalan disegel setelah berakhir.",blm?["segel","Segel "+blm+" bulan yang belum"]:null);
    return h+(G.length?tabel(S,[["Bulan","15%","ki"],["Keadaan","auto","ki pj"],["Catatan sekarang","13%"],["Saat disegel","13%"],["Disegel","21%","ki"],["Sidik","17%","ki"]],G.length,function(i){var x=G[i];
      return {c:x.status==="berubah"?"mr":"",s:['<b style="font-weight:600">'+esc(namaBulan(x.periode))+'</b>',x.status==="utuh"?'<span class="hjt">Utuh</span>':x.status==="berubah"?'<span class="mrt">Berubah setelah disegel</span>':'<span class="kun">Belum disegel</span>',nf(x.baris),x.barisSegel==null?"-":nf(x.barisSegel),esc(x.disegel||"-")+(x.oleh?kc(esc(x.oleh)):""),esc(x.sidik||"-")]};}):kosong("Belum ada bulan yang bisa disegel."));
  }
  function namaBulan(p){var m=/^(\d{4})-(\d{2})$/.exec(p);return m?["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][+m[2]-1]+" "+m[1]:p;}
  function hTemuan(S,j,r){
    var k=j[0],n=r.hitung[k]||0,D0=r.daftar[k]||[],luas=S.periksa.luas[k],L=luas?D0:D0.slice(0,10);
    var h=jd(j[1]+", "+nf(n),ketP(j,r)+(n>D0.length?" Yang bisa ditampilkan "+nf(D0.length)+" dari "+nf(n)+".":""),D0.length>10?["luas",luas?"Tampilkan 10 saja":"Tampilkan semua "+D0.length,k]:null);
    if(!n)return h+kosong("Tidak ada.");
    var m=j[2]?"mr":"",w=function(x){return esc(String(x.waktu||"").slice(0,10))+kc(esc([String(x.waktu||"").slice(11),jl(x.jenis),x.sumber,x.ref].filter(Boolean).join(", ")));};
    if(k==="sinkron")return h+tabel(S,[["Barang","auto","ki"],["Sumber","16%","ki"],["Menurut mutasi","16%"],["Stok sistem","14%"],["Selisih","12%"]],L.length,function(i){var x=L[i];return {c:m,s:[brg(x.kode,x.nama),esc(x.sumber),nf(x.mutasi),nf(x.stok),'<b style="font-weight:600">'+tn(x.selisih)+'</b>']};});
    var K=[["Barang","auto","ki"],["Waktu","30%","ki"],["Jumlah","11%"]],E={lompat:["Selisih",function(x){return '<b style="font-weight:600">'+tn(x.selisih)+'</b>';}],adjBesar:["Nilai Rp",function(x){return ru(x.nilai);}],qtyJanggal:["Biasanya",function(x){return nf(x.biasanya);}],lonjakHarga:["Harga beli",function(x){return rpn(x.sebelumnya)+" menjadi "+rpn(x.harga)+kc(tn(x.persen)+"%");}]}[k];
    if(E)K.push([E[0],k==="lonjakHarga"?"26%":"16%"]);
    return h+tabel(S,K,L.length,function(i){var x=L[i],s=[brg(x.kode,x.nama),w(x),tn(x.qty)];if(E)s.push(E[1](x));return {c:m,s:s};});
  }

  /* ---------- 5. analisis ---------- */
  function vAnalisis(S){
    var t=S.analisis,r=t.data,h='<div class="grd" style="max-width:860px;margin-bottom:10px;align-items:end">'+[["tidur","Barang tidur, lebih dari hari"],["habis","Hampir habis, kurang dari hari"],["jendela","Pemakaian dari hari terakhir"]].map(function(x){return '<label>'+x[1]+'<input class="is" id="mtb_saring_'+x[0]+'" data-a="an" data-v="'+x[0]+'" inputmode="numeric" autocomplete="off" value="'+esc(t[x[0]])+'"></label>';}).join("")+'<button type="button" class="tb isi" style="min-height:50px" data-a="hitung">Hitung</button></div>';
    if(!r)return h+tunggu(S,t);
    h+='<div class="kta">'+esc(r.catatan)+" Semua angka hari adalah perkiraan. Jasa tidak ikut dihitung.</div>"+strip([[nf(r.nCalon),"Calon beli, habis kurang dari "+nf(r.hariHabis)+" hari"],[nf(r.nTidur),"Barang tidur, lebih dari "+nf(r.hariTidur)+" hari"],[rpn(r.nilaiTidur),"Nilai yang mengendap"+(r.tidurTanpaHarga?", "+nf(r.tidurTanpaHarga)+" barang tanpa harga":"")]],true);
    var B=r.calonBeli;h+=jd("Calon beli, "+nf(r.nCalon),"Diperkirakan habis dalam kurang dari "+nf(r.hariHabis)+" hari."+(r.nCalon>B.length?" Menampilkan "+nf(B.length)+" yang paling cepat habis.":""))+(B.length?tabel(S,[["Barang","auto","ki"],["Stok","12%"],["Pakai per hari","14%"],["Cukup untuk","15%"],["Usul beli 30 hari","17%"]],B.length,function(i){var x=B[i];return {s:[brg(x.kode,x.nama,x.satuan),nf(x.stok),nf(x.perHari),'<span class="mrt">'+nf(x.hari)+" hari</span>",nf(x.usul)]};}):kosong("Tidak ada barang yang diperkirakan habis dalam waktu dekat."));
    var U=r.tidur;h+=jd("Barang tidur, "+nf(r.nTidur),"Tidak keluar lebih dari "+nf(r.hariTidur)+" hari."+(r.nTidur>U.length?" Menampilkan "+nf(U.length)+" dengan nilai terbesar; Excel memuat semuanya.":""),["xtidur","Unduh Excel","",!U.length])+(U.length?tabel(S,[["Barang","auto","ki"],["Stok","12%"],["Terakhir keluar","30%","ki"],["Nilai Rp","16%"]],U.length,function(i){var x=U[i];return {s:[brg(x.kode,x.nama,x.satuan),nf(x.stok),x.terakhir?esc(x.terakhir)+kc(nf(x.umur)+" hari lalu"):"Belum pernah keluar",ru(x.nilai)]};}):kosong("Tidak ada barang tidur."));
    var C=r.cepat;h+=jd("Paling sering keluar","Dalam "+nf(r.jendela)+" hari terakhir.")+(C.length?tabel(S,[["Barang","auto","ki"],["Kali keluar","11%"],["Jumlah","12%"],["Per hari","11%"],["Stok","12%"],["Cukup untuk","14%"]],C.length,function(i){var x=C[i];return {s:[brg(x.kode,x.nama,x.satuan),nf(x.kali),nf(x.jumlah),nf(x.perHari),nf(x.stok),x.hari==null?"-":nf(x.hari)+" hari"]};}):kosong("Belum ada barang keluar pada waktu ini."));
    var O=r.opname;return h+jd("Usulan opname minggu ini","Urutan: nilai stok besar, sering selisih atau koreksi, lama tidak dihitung, dan saldo yang pernah melompat.",O.length?["salinop","Salin daftar"]:null)+(O.length?tabel(S,[["Barang","auto","ki"],["Stok sistem","13%"],["Nilai stok Rp","16%"],["Alasan","36%","ki pj"]],O.length,function(i){var x=O[i];return {s:[brg(x.kode,x.nama,x.satuan),nf(x.stok),ru(x.nilai),esc(x.alasan||"-")]};}):kosong("Belum ada barang berstok."));
  }

  /* ---------- 6. ringkasan ---------- */
  function ketSaring(f){var a=[];if(f.jenis)a.push(jl(f.jenis));if(f.arah)a.push(f.arah==="masuk"?"stok bertambah":"stok berkurang");["sumber","dept","proyek"].forEach(function(k){if(f[k])a.push(f[k]);});return a;}
  function vRingkas(S){
    var t=S.ringkas,r=t.data;if(!r)return tunggu(S,t);
    var a=ketSaring(t.f);if(t.f.q)a.push('kata "'+t.f.q+'"');
    var h='<div class="kta">'+esc(rentang((t.fd||t).dari,(t.fd||t).sampai))+". Saringan yang ikut: "+(a.length?esc(a.join(", ")):"tidak ada")+'.</div><div style="max-width:860px"><textarea class="srt" id="mtb_saring_ringkas" aria-label="Teks ringkasan">'+esc(t.teks==null?r.teks:t.teks)+'</textarea><button type="button" class="tb isi" style="margin-top:10px" data-a="salinr">Salin ringkasan</button></div>',b=r.banding;
    if(b){var Z=[["Catatan",b.n,nf],["Nilai barang keluar",b.keluar,rpn],["Nilai barang masuk",b.masuk,rpn]];
      h+=jd("Dibanding "+rentang(b.dari,b.sampai),"Jumlah hari yang sama, tepat sebelumnya.")+tabel(S,[["Ukuran","auto","ki"],["Sekarang","22%"],["Sebelumnya","22%"],["Berubah","16%"]],3,function(i){var x=Z[i];return {s:[x[0],x[2](x[1].sekarang),x[2](x[1].lalu),x[1].persen==null?"-":tn(x[1].persen)+"%"]};});}
    return h;
  }
  /* ---------- 7. tautan baca ---------- */
  function vTautan(S){
    var t=S.tautan,f=S.fAlat||(S.fAlat=mfKini(S)),a=ketSaring(f),x=t.hasil;
    return '<section class="dus biasa" aria-label="Tautan baca"><div class="dl"><div style="display:flex;padding-left:2px;margin-bottom:14px">'+[["bulan","Bulan berjalan"],["tetap","Tanggal tetap"]].map(function(u){var on=t.m===u[0];return '<button type="button" class="ps'+(on?" on":"")+'" data-a="ttm" data-v="'+u[0]+'" aria-pressed="'+on+'">'+u[1]+'</button>';}).join("")+'</div>'+
      '<div style="margin-bottom:6px">'+(t.m==="bulan"?"Penerima selalu melihat bulan yang sedang berjalan.":"Penerima melihat "+esc(rentang(f.dari,f.sampai))+" saja, sesuai waktu di Mutasi.")+" Hanya membaca dan mengunduh Excel, tidak bisa mengubah. Tidak ada email yang dikirim.</div>"+
      '<div style="margin-bottom:12px">Saringan yang ikut: '+(a.length?esc(a.join(", ")):"tidak ada")+"."+(f.q?" Kata cari tidak ikut.":"")+'</div><label class="lbl">Nama penerima<input class="is" id="mtb_saring_penerima" maxlength="60" autocomplete="off" placeholder="Misalnya: Contoh Manager Gudang" value="'+esc(t.nama)+'"></label>'+(S.salahNama?'<div class="galk" role="alert">'+esc(S.salahNama)+'</div>':"")+
      (x?'<div class="tau" role="status"><b style="font-weight:600">Tautan untuk '+esc(x.untuk)+'</b><br>'+esc(x.link)+'<br>Berlaku sampai '+esc(x.sampai)+". Bisa dicabut dari Laporan Atasan. Salin sekarang, tautan lengkap tidak ditampilkan lagi.</div>":"")+
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px"><button type="button" class="tb'+(x?"":" isi")+'" style="flex:1 1 180px;min-height:54px" data-a="buat">Buat tautan</button>'+(x?'<button type="button" class="tb isi" style="flex:1 1 180px;min-height:54px" data-a="salint">Salin tautan</button>':"")+'</div></div></section>';
  }
  function buatTautan(S,b){
    var t=S.tautan,f=S.fAlat,nama=t.nama.trim();if(!nama){S.salahNama="Isi nama penerima dulu.";gambarIsi(S);var e=D.getElementById("mtb_saring_penerima");if(e)e.focus();return;}
    S.salahNama="";b.disabled=true;
    api({action:"adminMutasiTautan",label:nama,dari:t.m==="bulan"?"@bulan":f.dari,sampai:f.sampai,jenis:f.jenis,arah:f.arah,sumber:f.sumber,dept:f.dept,proyek:f.proyek}).then(function(r){
      if(!r.ok){b.disabled=false;S.salahNama=r.msg||"Gagal.";}else t.hasil={untuk:nama,link:r.link,sampai:r.sampai};if(MVIEW==="tautan")gambarIsi(S);
    },function(){S.salahNama=PUTUS+" Tautan belum dibuat.";if(MVIEW==="tautan")gambarIsi(S);});
  }

  /* ---------- Excel: isi sama dengan tampilan lama ---------- */
  function unduh(b,p,ok){if(b)b.disabled=true;var t=b&&b.textContent;if(b&&b.classList.contains("tb"))b.textContent="Menyiapkan...";
    function beres(){if(b){b.disabled=false;b.textContent=t;}}
    return Promise.resolve().then(function(){return api(p);}).then(function(u){beres();if(!u.ok){toast(u.msg||"Gagal.",true);return;}if(ok(u)===false)return;},function(){beres();toast(PUTUS+" Excel belum diunduh.",true);});}
  function kos(x){return x==null?"":x;}
  function excelUtama(S){
    var f=mfKini(S),k=S.kart;toast("Menyiapkan Excel sesuai saringan...");
    return unduh(null,Object.assign({action:"adminMutasi",unduh:true},f),function(u){
      var L=(u.data||[]).filter(function(m){return k==="adj"?arah(m)==="adj":k==="nol"?m.sumber!=="Bekas"&&m.harga==null:true;});
      var rows=[["Waktu","Kode","Nama","Jenis","Sumber","Qty","Harga Satuan","Nilai","Harga Perkiraan?","Saldo","Referensi","Departemen","Proyek","Keterangan","Oleh"]].concat(L.map(function(m){return [m.waktu,m.kode,m.nama,m.jenis,m.sumber,m.qty,kos(m.harga),kos(m.nilai),m.est?"ya":"",m.saldo,m.ref,m.dept,m.proyek,m.ket,m.oleh];}));
      if(unduhXlsx(NB.buat("xlsx","Mutasi Gudang",NB.periode(f.dari,f.sampai)),"Mutasi",rows,[18,14,36,14,10,8,12,14,10,8,18,14,18,30,12])!==false)toast("Unduhan siap: "+nf(L.length)+" baris.");
    });
  }
  function excelKartu(S,b){var s=S.kartu;unduh(b,{action:"adminKartuStok",kode:s.kode,dari:s.dari,sampai:s.sampai,unduh:true},function(u){
    var rows=[["Kartu Stok",u.info.nama,u.info.kode,"Periode",s.dari?tg(s.dari)+" s.d. "+tg(s.sampai||hari(0)):"Seluruh riwayat"],["Saldo awal",u.awal,"Masuk",u.masuk,"Keluar",u.keluar,"Penyesuaian",u.penyesuaian,"Saldo akhir",u.akhir],[],["Waktu","Jenis","Sumber","Qty","Saldo","Saldo Sumber","Referensi","Departemen","Proyek","Keterangan","Oleh","Harga","Lompatan Saldo"]].concat(u.rows.map(function(m){return [m.waktu,m.jenis,m.sumber,m.qty,m.saldo,m.saldoSumber,m.ref,m.dept,m.proyek,m.ket,m.oleh,kos(m.harga),m.lompat||""];}));
    unduhXlsx(NB.buat("xlsx","Kartu Stok",u.info.kode),"Kartu Stok",rows,[18,14,10,10,10,12,18,14,18,30,12,10,12]);});}
  function excelLap(S,b){var s=S.lap;unduh(b,{action:"adminMutasiLaporan",dari:s.dari,sampai:s.sampai,unduh:true},function(u){
    var rows=[["Laporan Mutasi Persediaan",tg(u.dari)+" s.d. "+tg(u.sampai)],[u.catatan],[],["Kode","Nama Barang","Satuan","Saldo Awal","Masuk","Keluar","Penyesuaian","Saldo Akhir","Selisih Tak Terjelaskan","Harga","Nilai Awal","Nilai Masuk","Nilai Keluar","Nilai Penyesuaian","Nilai Akhir"]].concat(u.rows.map(function(x){return [x.kode,x.nama,x.satuan,x.awal,x.masuk,x.keluar,x.adj,x.akhir,x.takJelas||"",kos(x.harga),kos(x.nAwal),x.nMasuk,x.nKeluar,x.nAdj,kos(x.nAkhir)];}));
    rows.push([],["TOTAL NILAI","","","","","","","","","",u.nilai.awal,u.nilai.masuk,u.nilai.keluar,u.nilai.adj,u.nilai.akhir]);
    unduhXlsx(NB.buat("xlsx","Laporan Persediaan",NB.periode(u.dari,u.sampai)),"Persediaan",rows,[16,40,8,11,11,11,11,11,12,11,14,14,14,14,14]);});}
  function excelTgl(S,b){unduh(b,{action:"adminStokPada",tanggal:S.tgl.tanggal,unduh:true},function(u){
    var rows=[["Stok per tanggal",tg(u.tanggal)],[u.catatan||""],[],["Kode","Nama Barang","Satuan","Bekas","Moka","Accurate","Total","Harga","Nilai (Moka+Accurate)","Stok Sekarang"]].concat(u.rows.map(function(x){return [x.kode,x.nama,x.satuan,x.q[0],x.q[1],x.q[2],x.total,kos(x.harga),kos(x.nilai),x.kini];}));
    unduhXlsx(NB.buat("xlsx","Stok per Tanggal",u.tanggal),"Stok",rows,[16,40,8,10,10,10,10,12,16,12]);});}
  function excelTidur(S,b){var r=S.analisis.data;unduh(b,{action:"adminMutasiAnalisis",hariTidur:r.hariTidur,hariHabis:r.hariHabis,jendela:r.jendela,unduh:true},function(u){
    unduhXlsx("barang_tidur_"+hari(0)+".xlsx","Barang Tidur",[["Kode","Nama Barang","Satuan","Stok","Terakhir Keluar","Umur (hari)","Nilai"]].concat(u.tidur.map(function(x){return [x.kode,x.nama,x.satuan,x.stok,x.terakhir,kos(x.umur),kos(x.nilai)];})),[16,40,8,10,14,10,14]);});}

  /* ---------- tindakan ---------- */
  function bukti(S,b,ref){
    var w=W.open("","_blank"),k=S.el.querySelector(".bkg");b.disabled=true;if(k)k.textContent="";   // jendela dibuka saat klik supaya tidak dianggap pop-up
    function gagal(m){if(w)w.close();b.disabled=false;if(k&&k.isConnected){var x=D.createElement("div");x.className="galk";x.setAttribute("role","alert");x.textContent=m;k.appendChild(x);}else toast(m,true);}
    api({action:"adminCetakLink",ref:ref}).then(function(x){if(x.ok&&x.url){b.disabled=false;if(w)w.location.href=x.url;else W.location.href=x.url;}else gagal(x.msg||"Gagal membuka bukti.");},function(){gagal(PUTUS);});
  }
  function kirim(S,q,polos){MF.q=String(q||"").trim();if(W.MX)MX.catatan=polos?"":MX.parse(MF,opsi());S.kart="";S.per="";S.ketik=MF.q;bagian(S,"cr",hCari(S));pasangSaran(S);if(S.kl!=="w1"&&D.activeElement&&S.el.contains(D.activeElement))D.activeElement.blur();muatUtama(S);}
  function kosongkan(S){if(W.MX)MX.catatan="";var w=waktu("bulan");MF={dari:w[0],sampai:w[1],jenis:"",sumber:"",arah:"",dept:"",proyek:"",q:""};S.per="bulan";S.kart="";S.ketik="";S.kbq="";S.kb=false;muatUtama(S);}
  function ulang(S){S.galat="";gambarPita(S);if(dalamAlat())muatAlat(S);else muatUtama(S);}
  function setPer(S,k){var w=waktu(k);if(dalamAlat()){var t=T(S);t.per=k;t.dari=w[0];t.sampai=w[1];S.sar=false;gambarSaring(S);muatAlat(S);}else{S.per=k;MF.dari=w[0];MF.sampai=w[1];gambarSaring(S);muatUtama(S);}}
  function keLama(S){if(MVIEW==="ringkas"||MVIEW==="tautan")MVIEW="rinci";var k=S.kartu;S.seq++;S.el.innerHTML="";S.el.classList.remove("mtb-p");if(MVIEW==="kartu"&&k.kode&&W.MX){MX.bukaKartu(k.kode,k.nama);return;}if(MR||(W.MX&&MX.ada(MVIEW)))gambarLama();else loadMutasi(true);}
  function gambarLama(){if(!MR&&W.MX&&MX.ada(MVIEW))MX.gambar();else drawMutasi();}
  function keBaru(){var S=st();S.ketik=MF.q||"";S.per="";if(dalamAlat()){periodeAwal(S);gambar(S);if(!S[MVIEW].data)muatAlat(S);}else if(MR)gambar(S);else buka();}
  var KLIK={
    cari:function(S){var e=D.getElementById("mtb_cari");kirim(S,e?e.value:S.ketik);},
    per:function(S,b,v){setPer(S,v);},
    tanggal:function(S){S.sar=dalamAlat()?!S.sar:true;S.alat=false;gambarAlat(S);gambarSaring(S);var e=D.getElementById("mtb_saring_dari");if(e)e.focus();},
    tcepat:function(S,b,v){S.tgl.tanggal=v;gambarBaris(S);muatAlat(S);},
    saring:function(S){S.sar=!S.sar;S.kb=false;S.alat=false;gambarAlat(S);gambarSaring(S);},
    alat:function(S){S.alat=!S.alat;S.sar=false;gambarSaring(S);gambarAlat(S);},
    kealat:function(S,b,v){keAlat(S,v);},utama:function(S){keUtama(S);},
    reset:function(S){kosongkan(S);},ulang:function(S){ulang(S);},
    kb:function(S){S.kb=!S.kb;S.kbq="";S.kbi=-1;gambarSaring(S);var e=D.getElementById("mtb_cari_proyek");if(e)e.focus({preventScroll:true});},
    kbp:function(S,b,v){MF.proyek=v;S.kb=false;S.kbq="";gambarSaring(S);var e=D.getElementById("mtb_kb");if(e)e.focus({preventScroll:true});muatNanti(S);},
    pakai:function(S,b,v){var p=preset()[+v];if(!p)return;if(W.MX)MX.catatan="";Object.assign(MF,p.f);S.kart="";S.ketik=MF.q||"";toast("Saringan "+p.n+" dipasang.");muatUtama(S);},
    hapusp:function(S,b,v){var a=preset(),p=a.splice(+v,1)[0];lsTaruh(KP,JSON.stringify(a));gambarSaring(S);if(p)toast("Saringan "+p.n+" dihapus.");},
    simpanp:function(S){var n=S.nmp.trim();if(!n){toast("Isi nama saringan dulu.",true);var e=D.getElementById("mtb_saring_nama");if(e)e.focus();return;}var a=preset().filter(function(p){return p.n!==n;}),f=mfKini(S);delete f.dari;delete f.sampai;a.push({n:n,f:f});lsTaruh(KP,JSON.stringify(a));S.nmp="";gambarSaring(S);toast("Saringan "+n+" tersimpan.");},
    kartu:function(S,b,v){   // sama dengan kartu angka lama; penyesuaian dan tanpa harga menyaring catatan yang dimuat
      if(W.MX)MX.catatan="";
      if(v==="adj"||v==="nol"){S.kart=S.kart===v?"":v;MVIEW="rinci";S.pilih=-1;gambarPita(S);gambarIsi(S);return;}
      var on=v==="keluar"?MF.jenis==="Serah"&&MF.arah==="keluar":v==="masuk"?!MF.jenis&&MF.arah==="masuk":false;S.kart="";MVIEW="rinci";
      if(v==="keluar"&&!on){MF.jenis="Serah";MF.arah="keluar";}else if(v==="masuk"&&!on){MF.jenis="";MF.arah="masuk";}else{MF.jenis="";MF.arah="";}muatUtama(S);},
    jenis:function(S,b,v){MF.jenis=MF.jenis===v?"":v;S.kart="";muatUtama(S);},
    sumber:function(S,b,v){var f=fd(S);MSB.unduh(v,f.dari,f.sampai,b);},
    lihat:function(S,b,v){MVIEW=v;if(v!=="rinci")S.kart="";S.sheet=false;gambarPita(S);gambarIsi(S);},
    kelompok:function(S,b,v){
      if(v.charAt(0)==="("){toast("Catatan ini tidak punya "+(MVIEW==="dept"?"departemen":"proyek")+", jadi tidak bisa disaring.",true);return;}
      if(MVIEW==="dept")MF.dept=v;else if(MVIEW==="proyek")MF.proyek=v;else MF.q=v;MVIEW="rinci";if(W.MX)MX.catatan="";muatUtama(S);},
    pilih:function(S,b,v){pilih(S,+v);},tutup:function(S){tutup(S);},
    kekartu:function(S,b,v){keAlat(S,"kartu",v,b.getAttribute("data-n"));},
    bukti:function(S,b,v){bukti(S,b,v);},
    luas:function(S,b,v){S.periksa.luas[v]=!S.periksa.luas[v];gambarIsi(S);},
    segel:function(S,b){b.disabled=true;api({action:"adminMutasiSegel",aksi:"segel"}).then(function(x){if(!x.ok){b.disabled=false;toast(x.msg||"Gagal.",true);return;}toast(nf(x.baru)+" bulan disegel.");muatAlat(S);},function(){b.disabled=false;toast(PUTUS,true);});},
    hitung:function(S){var t=S.analisis,sl=["tidur","habis","jendela"].some(function(k){return !/^\d{1,3}$/.test(String(t[k]).trim())||Number(t[k])<1;});if(sl){toast("Isi angka hari, 1 sampai 999.",true);return;}muatAlat(S);},
    salinop:function(S){var r=S.analisis.data;salin("Usulan opname bergilir ("+tg(hari(0))+"):\n"+r.opname.slice(0,10).map(function(x,i){return (i+1)+". "+x.nama+" ("+x.kode+") - stok "+fmtN(x.stok)+" "+(x.satuan||"")+(x.alasan?" - "+x.alasan:"");}).join("\n"),"Daftar opname tersalin.");},
    salinr:function(S){var t=S.ringkas;salin(t.teks==null?t.data.teks:t.teks,"Ringkasan tersalin.");},
    ttm:function(S,b,v){S.tautan.m=v;S.tautan.hasil=null;gambarIsi(S);},buat:function(S,b){buatTautan(S,b);},salint:function(S){salin(S.tautan.hasil.link,"Tautan tersalin.");},
    xkartu:excelKartu,xlap:excelLap,xtgl:excelTgl,xtidur:excelTidur
  };
  var THN=/^(19|20)\d{2}-\d{2}-\d{2}$/;
  function ubah(S,e){
    var a=e.getAttribute("data-a"),v=e.getAttribute("data-v"),x=e.value;
    if(a==="f"){MF[v]=x;S.kart="";gambarBaris(S);muatNanti(S);}
    else if(a==="tglf"){if(!THN.test(x))return;MF[v]=x;S.per="";gambarBaris(S);muatNanti(S);}
    else if(a==="tgla"){if(x&&!THN.test(x))return;var t=T(S);if(!x&&MVIEW!=="kartu")return;t[v]=x;t.per="";gambarBaris(S);clearTimeout(S.tm);S.tm=setTimeout(function(){if(pane()===S.el)muatAlat(S);},350);}
    else if(a==="tgltgl"){if(!THN.test(x))return;if(x>hari(0)){toast("Tanggal tidak boleh sesudah hari ini.",true);return;}S.tgl.tanggal=x;gambarBaris(S);muatAlat(S);}
  }
  function ketik(S,e){
    if(e.id==="mtb_cari"){
      S.ketik=e.value;clearTimeout(S.tk);
      S.tk=setTimeout(function(){
        if(dalamAlat()||!MR||pane()!==S.el)return;var q=S.ketik.trim();
        if(!q&&MF.q){kirim(S,"",true);return;}                // kotak dikosongkan: kata cari dilepas
        var f=Object.assign({},MF,{q:q});S.baca=q&&q!==MF.q&&W.MX?MX.parse(f,opsi()):"";S.lokal=q&&q!==MF.q&&!S.baca?q:"";
        gambarPita(S);gambarIsi(S);
      },140);
    }
    else if(e.id==="mtb_cari_proyek"){S.kbq=e.value;S.kbi=-1;var l=S.el.querySelector(".kbl");if(l)l.innerHTML=hKbl(S);}
    else if(e.id==="mtb_saring_nama")S.nmp=e.value;
    else if(e.id==="mtb_saring_penerima"){S.tautan.nama=e.value;S.salahNama="";}
    else if(e.id==="mtb_saring_ringkas")S.ringkas.teks=e.value;
    else if(e.id==="mtb_saring_barang"){var t=T(S);t.q=e.value;clearTimeout(S.tk);S.tk=setTimeout(function(){var w=S.el.querySelector(".m-tb");if(!w||!t.data)return;S.token++;S.antre=[];S.penuh=false;w.innerHTML=(MVIEW==="lap"?tLap:tTgl)(S,saringBrg(t.data.rows,t.q));sambung(S);},120);}
    else if(e.getAttribute("data-a")==="an")S.analisis[e.getAttribute("data-v")]=e.value;
  }
  function tombolKb(S,e){
    var t=e.target;
    if(e.key==="Escape"){if(S.kb){e.preventDefault();e.stopPropagation();KLIK.kb(S);var k=D.getElementById("mtb_kb");if(k)k.focus();}else if(S.sheet){e.preventDefault();tutup(S);}return;}
    if(t.id==="mtb_cari"&&e.key==="Enter"){e.preventDefault();clearTimeout(S.tk);kirim(S,t.value);return;}
    if(t.id==="mtb_saring_nama"&&e.key==="Enter"){e.preventDefault();KLIK.simpanp(S);return;}
    if(t.getAttribute("data-a")==="an"&&e.key==="Enter"){e.preventDefault();KLIK.hitung(S);return;}
    if(t.id==="mtb_cari_proyek"){
      var L=S.kbL||[];
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();S.kbi=Math.max(0,Math.min(L.length-1,S.kbi+(e.key==="ArrowDown"?1:-1)));var l=S.el.querySelector(".kbl");l.innerHTML=hKbl(S);var a=l.querySelector(".ak");if(a)a.scrollIntoView({block:"nearest"});}
      else if(e.key==="Enter"){e.preventDefault();var x=L[S.kbi>=0?S.kbi:0];if(x)KLIK.kbp(S,null,x[0]);}
      return;
    }
    if((e.key==="ArrowDown"||e.key==="ArrowUp")&&t.classList.contains("nmb")){var r=t.closest("tr"),z=r&&(e.key==="ArrowDown"?r.nextElementSibling:r.previousElementSibling),b=z&&z.querySelector(".nmb");if(b){e.preventDefault();b.focus();if(z.hasAttribute("data-i")&&S.kl==="w1")pilih(S,+z.getAttribute("data-i"));}}
  }
  function pasangSaran(S){
    var a=S.el.querySelector("#mtb_cari"),k=S.el.querySelector("#mtb_cari_kartu");if(typeof prediksi!=="function")return;
    if(a)prediksi(a,function(){clearTimeout(S.tk);kirim(S,a.value,true);});      // nama barang yang dipilih tidak dibaca sebagai kalimat
    if(k)prediksi(k,function(x){keAlat(S,"kartu",x.kode,x.nama);});
  }
  function pasang(el){
    function kita(e){return el.__mtb&&aktif()&&el.querySelector(".mtb")&&e.target.closest?el.__mtb:null;}
    el.addEventListener("click",function(e){
      var S=kita(e);if(!S)return;var b=e.target.closest("[data-a]");
      if(S.kb&&!e.target.closest(".kb")){S.kb=false;gambarSaring(S);if(b&&!b.isConnected)return;}
      if(b&&el.contains(b)){var f=KLIK[b.getAttribute("data-a")];if(f&&!b.disabled&&b.tagName==="BUTTON"){f(S,b,b.getAttribute("data-v"));return;}if(b.tagName!=="TR")return;}
      if(e.target.closest("[data-olb]"))return;
      var r=e.target.closest("tr[data-i]");if(r){pilih(S,+r.getAttribute("data-i"));return;}
      r=e.target.closest("tr[data-k]");if(r)KLIK.kelompok(S,r,r.getAttribute("data-k"));
    });
    el.addEventListener("input",function(e){var S=kita(e);if(S)ketik(S,e.target);});
    el.addEventListener("change",function(e){var S=kita(e);if(S)ubah(S,e.target);});
    el.addEventListener("keydown",function(e){var S=kita(e);if(S)tombolKb(S,e);});
    amatiLebar(el);
  }
  TPL.daftar("mutasi",{gayaSendiri:true,ganti:function(v){if(v)keBaru();else keLama(st());}});
  /** T229: dibuka dari tab lain (Stok & Harga): Kartu stok satu barang, mengikuti tampilan yang dipilih di tab Mutasi. */
  function kartuDari(kode,nama){(W.bukaTab||goTab)("mutasi");if(aktif()){mfAwal();keAlat(st(),"kartu",kode,nama);}else if(W.MX)MX.bukaKartu(kode,nama);}
  return {aktif:aktif,buka:buka,gambar:function(){gambar(st());},kartu:kartuDari,bersama:{nf:nf,rpn:rpn,navT:navT,kelas:kelas,susunan:susunan,badan:badan,sambung:sambung,ingatFokus:ingatFokus}};   // bersama: dipakai stok-baru.js
})();
