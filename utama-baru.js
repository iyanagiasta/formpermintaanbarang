/* T231: tampilan baru Halaman Utama (modul UTB). Hanya dimuat dashboard.html bila tampilan baru dipilih.
   - Nama, penjelasan, dan akses tiap menu dibaca dari kartu() di dashboard.html, jadi sumbernya tetap satu. Menu baru yang belum punya tempat di LORONG masuk ke lorong terakhir.
   - Kode akses, pindah halaman, dan keluar memakai buka(), pastikan...(), dan keluar() yang sama dengan tampilan lama.
   - Pencarian memakai aksi yang sudah ada: barang, stok, sinonim, bot (rak), orderPetaPublik. Tidak ada PO, PPBJ, vendor, harga, atau nama proyek.
   - Angka dan grafik admin memakai aksi menu (pin), sama dengan tampilan lama.
   - T232: dus BPB yang dikirim dari perangkat ini (dus-bpb.js) ada di rak paling atas lorong Pegawai, dengan empat stempel persetujuan (aksi baca bpbDusBaca). Nomor BPB juga bisa diketik di kotak cari.
   - T233: lorong PIC dan Atasan memuat BPB yang menunggu stempel (kode pribadi, atau kode admin untuk semua), dan lorong Admin punya Tutup hari.
   - Bila berkas ini gagal, dashboard.html kembali ke tampilan lama (ubGagal). */
var UTB=(function(){
  "use strict";
  var W=window,D=document,H=D.documentElement,A=null,X={},
    s={w:0,h:0,l:0,kata:"",buka:"",lembar:null},LR=[],G=0,MENU={},PG=[],ADA={data:null,galat:"",muat:false},DT=null,DTw=0,BR=null,PESAN="",tPesan=0,awalan=true,cam={x:0,y:0,tx:0,ty:0},r1=0,r2=0,cincin=[],kembali=null;

  /* kode dus, nama pendek di HP, warna, lebar, kalimat singkat */
  var DUS={
   minta:["BPB","","kuning",2.05,"Buat permintaan pengambilan barang. Persetujuan lewat email, tanpa kertas."],
   cari:["CARI","","biru",1.15,"Lokasi rak, foto, stok, dan proyek yang memakai barang itu."],
   kembali:["BPK","Pengembalian","",1.1,"Kembalikan barang sisa proyek. Stok bertambah setelah gudang menerimanya."],
   pinjam:["PJ","Peminjaman","putih",1.05,"Pinjam barang untuk sementara. Wajib isi tanggal rencana kembali."],
   tanya:["TANYA","","",1.15,"Tanya dengan bahasa sehari-hari: stok, kabar pesanan, dan status BPB Anda."],
   boq:["BOQ","","putih",1,"Buat BOQ pekerjaan, cari BOQ lama, lalu ajukan."],
   masterbarang:["BARU","Barang baru","biru",1.1,"Ajukan barang baru yang belum ada di daftar."],
   mintattd:["TTD","Minta TTD","",1,"Unggah PDF PPBJ, tanda tangan Staff Gudang langsung dibubuhkan. Tanpa kode."],
   tutorial:["VIDEO","","putih",1.1,"Video singkat cara memakai sistem ini."],
   riwayat:["ACC","","kuning",1.4,"Permintaan yang menunggu keputusan Anda dan yang sudah Anda putuskan."],
   kebutuhan:["CEK","Kebutuhan proyek","",1.1,"Unggah kebutuhan proyek baru: pakai stok atau perlu beli."],
   proyek:["PPBJ","Cek PPBJ","putih",1.3,"Simpan RAB per No PPBJ, lalu cek barang yang sudah keluar dan kembali."],
   beli:["BELI","Pembelian","biru",1.2,"Ajukan pembelian UMO atau PPBJ. Persetujuan lewat email."],
   realisasi:["NOTA","Realisasi","",1.2,"Catat belanja yang sudah disetujui, lalu tutup realisasinya."],
   label:["LABEL","Label barcode","putih",1.3,"Cetak label berisi nama barang dan barcode."],
   terimabarang:["TERIMA","","kuning",1.6,"Catat barang datang: Baik, Rusak, atau Salah kirim, beserta foto surat jalan."],
   tandaserah:["SERAH","Penyerahan","",1.4,"Catat waktu barang diserahkan ke peminta. Stok tidak berubah."],
   kimia:["KIMIA","Bahan kimia","biru",1.3,"Catat stok akhir, penerimaan, dan foto tangki bahan kimia tiap bulan."],
   pembelianku:["PO","","putih",1,"Unggah PO dari Accurate, antrean kerja, dan klaim vendor."],
   gabungpdf:["PDF","","",1.1,"Gabungkan foto, gambar, PDF, dan Excel menjadi satu PDF."],
   manager:["MANAGER","","biru",1.6,"Ringkasan khusus baca untuk Manager Gudang."],
   admin:["ADMIN","","kuning",1.7,"Semua tab admin: Daftar Kerja, stok, proyek, laporan, dan data."],
   perjalanan:["PERJALANAN","","",1.35,"Susun bahan presentasi: jurnal, foto, dan ukuran keberhasilan."],
   ekspor:["EKSPOR","Ekspor data","putih",1.05,"Unduh salinan semua data dalam paket ZIP."]};
  var NAMA={boq:"Bill of Quantity"};
  var LORONG=[
   {n:"Pegawai",h:"Pegawai",r:[["minta","cari","kembali","pinjam"],["tanya","boq","masterbarang","mintattd","tutorial"]]},
   {n:"PIC dan Atasan",h:"PIC, Atasan",r:[["riwayat","kebutuhan","proyek"],["beli","realisasi","label"]]},
   {n:"Gudang dan Pengadaan",h:"Gudang",r:[["terimabarang","tandaserah","kimia"],["pembelianku","gabungpdf","manager"]]}];
  var LADM={n:"Admin",h:"Admin",adm:true,r:[["admin","perjalanan","ekspor","tutuphari"]]};

  /* ---------- alat kecil ---------- */
  function px(n){return n.toFixed(1)+"px";}
  function hp(){return s.w<=960;}
  function diam(){return H.classList.contains("reduce");}
  function el(id){return D.getElementById(id);}
  function angka(n){return (Math.round((Number(n)||0)*100)/100).toLocaleString("id-ID");}
  function simpan(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}
  function ambilL(k){try{return localStorage.getItem(k)||"";}catch(e){return "";}}
  function ambil(k){try{return sessionStorage.getItem(k)||"";}catch(e){return "";}}
  var kv=D.createElement("canvas").getContext("2d"),UK={};
  function lebar(t,f){var k=f+t,v=UK[k];if(v===undefined){kv.font=f;v=UK[k]=kv.measureText(t).width;}return v;}
  function lKode(t){return lebar(t,'700 100px "Barlow Condensed","Arial Narrow","Roboto Condensed",sans-serif')/100;}
  /** Banyak baris teks bila dibungkus selebar l. */
  function baris(t,l,uk){var f='600 '+uk+'px "Barlow","Segoe UI",Roboto,Arial,sans-serif',b=1,x=0,sp=lebar(" ",f);String(t).split(/\s+/).forEach(function(q){var w=lebar(q,f);if(x&&x+sp+w>l){b++;x=w;}else x+=(x?sp:0)+w;});return b;}

  /* ---------- menu ---------- */
  function bacaMenu(){
    var d=D.createElement("div"),tahu={};MENU={};d.innerHTML=kartu();
    d.querySelectorAll(".big").forEach(function(b){var a=b.getAttribute("data-aksi"),x=DUS[a]||[],n=b.querySelector("b").textContent;
      MENU[a]={aksi:a,kode:x[0]||n.split(" ")[0].toUpperCase().slice(0,10),nama:NAMA[a]||n,pendek:x[1]||NAMA[a]||n,warna:x[2]||"",bobot:x[3]||1.1,singkat:x[4]||b.querySelector("small").textContent,ket:b.querySelector("small").textContent,akses:b.getAttribute("data-akses")||""};});
    if(ADM())MENU.tutuphari={aksi:"tutuphari",kode:"TUTUP",nama:"Tutup hari",pendek:"Tutup hari",warna:"biru",bobot:1.15,singkat:"Pintu gudang turun dengan ringkasan hari ini.",ket:"Ringkasan hari ini dari data gudang: yang terjadi dan yang masih tersisa. Tidak mengunci dan tidak mengubah data.",akses:"khusus admin"};
    LR=LORONG.concat(ADM()?[LADM]:[]).map(function(l){return {n:l.n,h:l.h,adm:l.adm,r:l.r.map(function(r){return r.filter(function(a){tahu[a]=1;return MENU[a];});})};});
    Object.keys(MENU).forEach(function(a){if(!tahu[a])LR[LR.length-1].r[LR[LR.length-1].r.length-1].push(a);});
  }

  /* ---------- pekerjaan admin ---------- */
  /* jenis: kerja = dikerjakan admin (ikut menentukan rak kosong), desak = kerja dengan pita merah, tunggu = menunggu orang lain */
  function kerja(){
    var g=ADA.data&&ADA.data.ringkas,a=[["siapSerah","Siap diserahkan","kerja","serah"],["ppbjBelum","PPBJ belum diisi","desak","pantau"],["opname","Selisih opname","kerja","opname"],["kembaliTerima","Pengembalian siap diterima","kerja","terima"]];
    if(!g||g.bufferAda)a.push(["bufferKurang","Di bawah buffer","desak","buffer"]);
    a.push(["menunggu","Menunggu persetujuan","tunggu","pantau"]);
    return a.map(function(x){var n=g?Number(g[x[0]])||0:null;return {k:x[0],nama:x[1]+(x[0]==="bufferKurang"&&g&&g.bufferMenipis>0?" (+"+g.bufferMenipis+" menipis)":""),jenis:x[2],n:n,href:"admin.html#"+x[3]};});
  }
  function rakKosong(){return !!(ADA.data&&ADA.data.ringkas)&&kerja().every(function(k){return k.jenis==="tunggu"||!k.n;});}
  /** Satu dus mewakili berapa pekerjaan, sama untuk semua tumpukan supaya tingginya bisa dibandingkan (paling banyak 12 dus per tumpukan). */
  function perDus(L){var m=Math.max.apply(null,L.map(function(k){return k.n||0;}).concat([1]));return [1,2,5,10,20,50,100,200,500,1000].filter(function(k){return Math.ceil(m/k)<=12;})[0]||Math.ceil(m/12);}

  /* ---------- hitung letak ---------- */
  function ukuran(){
    var p=hp(),tepi=p?16:Math.max(40,(s.w-Math.max(1180,Math.min(1360,s.w*.72)))/2);
    return {hp:p,tepi:tepi,rw:s.w-tepi*2-(p?32:60),atas:p?(PG.length||ambilL("sctk_ub_pgm")?230:198):246};
  }
  /** Baris satu lorong: tiap baris {b: bobot tinggi, i: isi}. */
  function barisLorong(l,p){
    if(l.adm){
      var K=kerja().map(function(k){return {tum:k,bobot:1};}),m=l.r[0].map(function(a){return MENU[a];});
      if(!p)return [{b:1.22,i:K,sisi:46,g:14},{b:.88,i:m,rata:.86}];
      return [{b:1.1,i:m.slice(0,1)},{b:.95,i:m.slice(1,3)}].concat(m.length>3?[{b:.8,i:m.slice(3)}]:[]).concat([0,2,4].map(function(i){return {b:1.12,i:K.slice(i,i+2),min:2,sisi:s.w>600?40:0};}));
    }
    var A0=l.r[0].indexOf("minta")>=0?barisDus(p):l.r[0].indexOf("riwayat")>=0?barisTunggu(p):[];
    if(!p)return A0.concat(l.r.map(function(r,i){return {b:A0.length?(i?.94:1.06):i?.88:1.12,i:r.map(function(a){return MENU[a];})};}));
    var d=l.r[0].concat(l.r[1]).map(function(a){return MENU[a];}),o=[{b:1.12,i:[d[0]]}];
    for(var i=1;i<d.length;i+=2)o.push({b:1,i:d.slice(i,i+2)});
    return A0.concat(o);
  }
  /** Rak paling atas lorong Pegawai: dus BPB milik perangkat ini. */
  function barisDus(p){
    var D=dusAda(),n=D.length,m=p?2:ukuran().rw<950?2:3;if(!n)return [];
    var L=D.slice(0,n>m?2:m).map(function(d){return {dus:d,bobot:1};}),lagi={lagi:n-2,bobot:.5};
    if(!p)return [{b:.92,dus:true,i:n>m?L.concat([lagi]):L,min:n>m?0:m}];
    return L.map(function(x){return {b:.95,dus:true,i:[x]};}).concat(n>m?[{b:.5,dus:true,i:[lagi]}]:[]);
  }
  function barisHasil(p){
    var sj=!!(BR.dus&&BR.dus.length&&!BR.h.length),per=sj?(p?1:2):p?2:4,n=p?6:8,L=(BR.dus||[]).map(function(d){return {dus:d,bobot:1};}).concat(BR.h.map(function(b){return {brg:b,bobot:1};})).slice(0,n),R=[];
    if(!L.length&&!BR.nomor)L=[Object.assign({},MENU.masterbarang||{},{bobot:1})].filter(function(x){return x.aksi;});
    for(var i=0;i<Math.max(p?2:1,Math.ceil(L.length/per));i++)R.push({b:p?1.22:1,i:L.slice(i*per,i*per+per),min:sj?per:p?2:3.6});
    return R;
  }
  function tinggiRak(R,u){
    if(u.hp)return Math.max(2.4,R.reduce(function(a,r){return a+r.b;},0))*138;
    if(R[0]&&R[0].dus)return Math.max(432,Math.min(690,s.h-u.atas-(s.h<860?90:150)));
    return Math.max(330,Math.min(590,s.h-u.atas-190));
  }
  function stokKata(b){
    var t=b.stok===null?"Stok belum terbaca":b.bebas>0?"Stok bebas "+angka(b.bebas)+" "+b.sat:b.total>0?"Stok bebas habis":"Kosong";
    return t+(b.order?", sedang diorder":"");
  }
  /** Isi satu rak menjadi HTML. c = pantulan (tanpa tombol dan tautan). */
  function isiRak(R,tot,u,aktif,c){
    var p=u.hp,rw=u.rw,jb=R.reduce(function(a,r){return a+r.b;},0),bersih=tot-15*R.length,y=0,h="",no=0,nt=0,L=[];
    R.forEach(function(r){r.i.forEach(function(b){if(b.tum)L.push(b.tum);});});var kd=L.length?perDus(L):1,TM=L.length?ukurTumpuk(R,L,kd,bersih/jb,rw,p):null;
    R.forEach(function(r,i){
      var T=bersih*r.b/jb,g=r.g||(p?14:32),sp=r.sisi||0,br=r.i.reduce(function(a,b){return a+b.bobot;},0),sisa=rw-sp*2-g*(r.i.length+1),x=g+sp;
      r.i.forEach(function(b,j){
        var w=sisa*b.bobot/Math.max(br,r.min||0),dl=(no++*.045).toFixed(2)+"s";
        if(r.min&&r.min>br)w=(rw-g*(r.min+1))*b.bobot/r.min;
        if(b.tum){h+=tumpuk(b.tum,x,y,w,T,kd,TM,c,dl);nt++;}
        else{
          var t=T*((p?[.93,.88,.84,.92,.86]:[.86,.76,.82,.72,.8])[(i*2+j)%5])-(p?2:4);if(b.brg||b.dus)t=T*(p?.9:.84);if(r.dus)t=T*(b.ajak!==undefined?(p?.88:.72):b.lagi?.72:.9);if(r.rata)t=T*r.rata;
          h+=b.dus?dusBpb(b.dus,x,y+T-t,w,t,aktif,c,dl,b.tg):b.org?dusOrang(b.org,x,y+T-t,w,t,aktif,c,dl):b.ajak!==undefined?dusAjak(b,x,y+T-t,w,t,aktif,c,dl):b.lagi?dusLagi(b.lagi,x,y+T-t,w,t,aktif,c,dl,b.jenis):b.brg?dusBarang(b.brg,x,y+T-t,w,t,p,aktif,c):dusMenu(b,x,y+T-t,w,t,p,aktif,c,dl);
        }
        x+=w+g;
      });
      if(L.length&&nt===L.length&&r.i[0]&&r.i[0].tum&&!p&&rakKosong()&&!c){var lw=(rw-150)/L.length*(L.length-1)-60,f=Math.min(60,lw/lKode("Rak kosong, pekerjaan selesai"));h+='<div class="beres" style="left:84px;top:'+px(y+T-f-26)+';font-size:'+f.toFixed(0)+'px">Rak kosong, pekerjaan selesai</div>';}
      y+=T;h+='<div class="pp" style="top:'+px(y)+'"><i></i></div>';y+=15;
    });
    return h;
  }
  var SISI='<i class="ka"></i><i class="ki"></i><i class="at"></i><i class="bw"></i>',
    TANDA='<svg class="tnd" aria-hidden="true" viewBox="0 0 84 40" fill="none" stroke="#14182b" stroke-width="4"><path d="M14 34V8M5 17 14 7 23 17M42 34V8M33 17 42 7 51 17M0 37H56M64 6H80V30Q80 37 72 37T64 30Z"/></svg>';
  function kotak(o){
    var gaya="left:"+px(o.x)+";top:"+px(o.y)+";width:"+px(o.w)+";height:"+px(o.h)+(o.dl?";animation-delay:"+o.dl:""),
      isi='<span class="pita"></span><b class="sk" style="font-size:'+o.fs.toFixed(0)+'px">'+esc(o.kode)+'</b><span class="lbl" style="font-size:'+o.fl+"px"+(o.kanan>12?";right:"+o.kanan+"px":"")+'">'+(o.info?"<span>"+esc(o.nama)+"</span>":esc(o.nama))+(o.info?"<em>"+esc(o.info)+"</em>":"")+"</span>"+(o.ekor||"");
    return '<div class="bk '+o.kelas+'" style="'+gaya+'">'+SISI+(o.c?'<div class="dp">'+isi+"</div>":'<button type="button" class="dp" '+o.atr+' aria-label="'+esc(o.aria)+'"'+(o.aktif?"":' tabindex="-1"')+">"+isi+"</button>")+"</div>";
  }
  function dusMenu(b,x,y,w,h,p,aktif,c,dl){
    var utm=b.aksi==="minta",fl=p||w<190?16:18,nm=p?b.pendek:b.nama,sempit=p||w<350,aj=utm?(sempit?100:154):0,bs=baris(nm,w-26-aj,fl),
      fs=Math.max(20,Math.min((h-9-13-14-bs*fl*1.18)*1.12,(w-26-(utm?(sempit?aj:100):0))/lKode(b.kode),p?92:150));
    return kotak({x:x,y:y,w:w,h:h,kode:b.kode,nama:nm,fs:fs,fl:fl,kelas:b.warna+(s.buka===b.aksi&&!c?" buka":""),aria:b.nama,atr:'data-aksi="'+esc(b.aksi)+'"',aktif:aktif,c:c,dl:dl,
      ekor:utm?'<span class="aj">'+(sempit?"Buat":"Buat form")+' <span aria-hidden="true">&rarr;</span></span>'+(sempit||h<128?"":TANDA):"",kanan:aj+12});
  }
  /* ---------- T232: dus BPB dan stempelnya ---------- */
  var SEMPAT=["PIC","Atasan","Staff","Manager"],SINGKAT=["PIC","Atasan","Staff","Mgr"],CAP={},SOROT="";
  function nomorDus(d){var m=/(\d+)\s*$/.exec(d.nomor||"");return m?m[1]:d.nomor||"?";}
  function kiniDus(d){var t=d.tahap.filter(function(x){return x.k==="tunggu"||x.k==="tolak";})[0];return d.st==="lengkap"?"Stempel lengkap":t?(t.k==="tolak"?"Ditolak ":"Menunggu ")+t.peran:"Diproses";}
  function lama(ms){var m=Math.max(0,Math.round((Date.now()-ms)/6e4));return m<60?m+" menit":m<2880?Math.round(m/60)+" jam":Math.round(m/1440)+" hari";}
  function pukul(ms,th){var d=new Date(ms),o={day:"numeric",month:"short"};if(th||d.getFullYear()!==new Date().getFullYear())o.year="numeric";return d.toLocaleDateString("id-ID",o)+" pukul "+("0"+d.getHours()).slice(-2)+"."+("0"+d.getMinutes()).slice(-2);}
  function cap(d,i,tulis){var t=d.tahap[i],k=t.k==="lewat"?"ok":t.k;return '<span class="cap c-'+k+(CAP[d.id]&&CAP[d.id].indexOf(i)>=0?" baru":"")+'">'+(!tulis?"":tulis===2?(k==="ok"||k==="tolak"?"":SINGKAT[i]):SEMPAT[i])+"</span>";}
  function arNomor(d){return "BPB "+nomorDus(d)+", "+d.dept+". "+kiniDus(d)+". Sudah disetujui: "+(d.tahap.filter(function(t){return t.k==="ok";}).map(function(t){return t.peran;}).join(", ")||"belum ada")+".";}
  function dusBpb(d,x,y,w,h,aktif,c,dl,tg){
    var lb=w>=240,bs=h>=200&&w>=460,ch=bs?50:32,no=nomorDus(d),fl=16,um=tg?umur(sejakTg(d)):0,st4=[0,1,2,3].map(function(i){return cap(d,i,lb&&(w<300?2:1));}).join(""),kini=tg?(w<300?"":"Menunggu ")+lama(sejakTg(d)):w<300?kiniDus(d).replace(/ Gudang$/,""):kiniDus(d),fs,lbl;
    if(lb){fs=Math.max(26,Math.min((h-9-10-ch-24)*(bs?1:1.16),bs?130:58,(w-40-lebar(kini,"600 "+(bs?22:16)+'px "Barlow","Segoe UI",Roboto,Arial,sans-serif')-4)/lKode(no)));lbl='<span class="lbl dk" style="left:'+px(28+fs*lKode(no))+'"><span>'+esc(kini)+"</span><em>"+esc(d.dept)+"</em></span>";}
    else{var b=baris(kini,w-26,fl)+1;fs=Math.max(24,Math.min((h-9-13-22-14-26-b*fl*1.18)*1.12,(w-26)/lKode(no),80));lbl='<span class="lbl" style="font-size:'+fl+'px">'+esc(kini)+"<em>"+esc(d.dept)+"</em></span>";}
    var isi='<span class="pita"></span><b class="sk" style="font-size:'+fs.toFixed(0)+'px">'+esc(no)+"</b>"+lbl+'<span class="caps">'+st4+"</span>";
    return '<div class="bk dusb '+(lb?bs?"lb bs ":"lb ":"sp ")+(d.st==="jalan"?(um?"kuning umur"+um:""):d.st==="ditolak"?"putih tolak":"putih")+(SOROT===d.id&&!c&&!tg?" buka":"")+'" style="left:'+px(x)+";top:"+px(y)+";width:"+px(w)+";height:"+px(h)+(dl?";animation-delay:"+dl:"")+'">'+SISI+(c?'<div class="dp">'+isi+"</div>":'<button type="button" class="dp" data-'+(tg?"tg":"dus")+'="'+esc(d.id)+'" aria-label="'+esc(arNomor(d)+(tg?" Menunggu Anda "+lama(sejakTg(d))+".":""))+'"'+(aktif?"":' tabindex="-1"')+">"+isi+"</button>")+"</div>";
  }
  function dusLagi(n,x,y,w,h,aktif,c,dl,jn){return '<div class="bk kosong lagi" style="left:'+px(x)+";top:"+px(y)+";width:"+px(w)+";height:"+px(h)+";animation-delay:"+dl+'">'+(c?'<div class="dp"></div>':'<button type="button" class="dp" data-lagi="'+(jn||1)+'"'+(aktif?"":' tabindex="-1"')+">"+n+(jn&&TG.d.admin?" orang lagi":" dus lagi")+"</button>")+"</div>";}
  function dusAda(){return W.DUSB&&st("sctk_kode")&&!DUSB.mati()?DUSB.daftar():[];}
  var dusJalan=false,dusW=0,dusLuar=null;
  /** Status terbaru dari server. Dus sudah tampil dulu memakai status terakhir yang tersimpan. */
  async function muatDus(){
    var L=dusAda();if(!L.length||dusJalan)return;dusJalan=true;dusW=Date.now();
    try{var r=await api({action:"bpbDusBaca",kode:st("sctk_kode"),ids:L.map(function(d){return d.id;})});
      if(r&&r.ok){CAP=DUSB.segar(r.data);X.dusGagal=false;}else if(r&&/Aksi tidak dikenal/.test(r.msg||""))DUSB.mati(1);else X.dusGagal=true;}
    catch(e){X.dusGagal=true;}
    dusJalan=false;if(s.l===0&&!s.kata&&!s.buka){awalan=false;gambar();}
    if(Object.keys(CAP).length)setTimeout(function(){CAP={};},2600);
  }
  /** Nomor BPB yang diketik di kotak cari: {n: angka, saja: true bila jelas BPB}. */
  function bacaNomor(q){var m=/^(bpb)?[\s\/.\-]*(sctk)?[\s\/.\-]*0*(\d{1,5})$/i.exec(q);return m&&(m[1]||m[2]||/^\d{3,5}$/.test(q))?{n:m[3],saja:!!(m[1]||m[2])}:null;}
  async function cariDus(n){if(DUSB.mati())return "mati";var r=await api({action:"bpbDusBaca",kode:st("sctk_kode"),cari:n});if(r&&r.ok)return r.data||[];if(r&&/Aksi tidak dikenal/.test(r.msg||"")){DUSB.mati(1);return "mati";}if(r&&/kode|percobaan/i.test(r.msg||"")){st("sctk_kode",null);throw {kode:true};}throw {};}
  function dusCari(id){var L=(BR&&BR.dus||[]).concat(dusLuar?[dusLuar]:[],dusAda());return L.filter(function(d){return d.id===id;})[0];}
  /** Perjalanan satu BPB: siapa sudah menyetujui, jam berapa, dan sekarang menunggu siapa. */
  function labelDus(id,tg){
    var d=tg?tgCari(id):dusCari(id);if(!d)return;if(!tg)dusLuar=d;var ad=!tg&&DUSB.ada(id),tl=d.tahap.filter(function(t){return t.k==="tolak";})[0];
    buka2("Perjalanan BPB "+nomorDus(d),'<div class="lbg"><p class="krm">'+esc(d.nomor)+", "+esc(d.dept)+". Dikirim "+(tg?"oleh "+esc(d.by)+", ":"")+esc(pukul(d.kirim))+".</p>"+(tg?isiTg(d):"")+'<ol class="thp">'+d.tahap.map(function(t,i){
      var k=t.k,j=k==="ok"?"Disetujui "+pukul(t.w):k==="tolak"?"Ditolak "+pukul(t.w):k==="tunggu"?"Menunggu sejak "+pukul(d.sejak||d.kirim)+" ("+lama(d.sejak||d.kirim)+")":k==="lewat"?"Selesai":"Belum sampai di sini";
      return '<li class="t-'+k+'">'+cap(d,i,true)+"<div><b>"+esc(t.peran)+"</b>"+(t.nama&&t.nama.toLowerCase()!==t.peran.toLowerCase()?"<span>"+esc(t.nama)+"</span>":"")+"<small>"+esc(j)+"</small></div></li>";}).join("")+"</ol>"+(tg?(TG.d.admin?"<p>Stempel diberikan oleh "+esc(d.siapa||"penyetujunya")+" sendiri.</p></div>":"</div>"):
      "<p>"+(d.st==="ditolak"?"Hubungi "+esc(tl&&tl.nama||"penyetujunya")+" untuk alasannya, atau buat permintaan baru.":d.st==="lengkap"?"Keempat stempel sudah lengkap."+(ad?" Dus ini hilang sendiri 3 hari sesudahnya; nomornya tetap bisa dicari.":""):"Penyetuju menerima permintaan ini lewat email. Stempel terisi sendiri setelah disetujui.")+(X.dusGagal&&ad?" Status terbaru belum bisa dimuat, ini yang terakhir diketahui.":"")+"</p>"+
      '<div class="aks" style="margin-top:20px">'+(ad?'<button type="button" class="tp" data-lepas="'+esc(d.id)+'">Berhenti memantau</button>':'<button type="button" class="tp utm" data-taruh="'+esc(d.id)+'">Pantau di Halaman Utama</button>')+"</div></div>"));
  }
  /** T233: isi permintaan dan tombol memutuskan, untuk penyetujunya. */
  function isiTg(d){
    return (d.link?'<div class="aks" style="margin-bottom:18px"><a class="tp utm" data-putus="'+esc(d.id)+'" href="'+esc(d.link)+'" target="_blank" rel="noopener">Buka dan putuskan</a></div>':"")+(d.alasan?'<p class="als">'+esc(d.alasan)+"</p>":"")+'<ul class="brt">'+(d.barang||[]).map(function(b){return "<li><span>"+esc(b.nama)+"</span><b>"+angka(b.jml)+" "+esc(b.sat)+"</b></li>";}).join("")+(d.nBarang>(d.barang||[]).length?"<li><span>dan "+(d.nBarang-d.barang.length)+" barang lain</span></li>":"")+"</ul>";
  }
  function daftarDus(){buka2("Dus di perangkat ini",dusAda().map(function(d){return '<button type="button" class="brs" data-bukadus="'+esc(d.id)+'"><b>'+esc(nomorDus(d))+"</b><span><strong>"+esc(kiniDus(d))+"</strong>"+esc(d.dept)+", dikirim "+esc(pukul(d.kirim))+"</span></button>";}).join(""));}
  /* ---------- T233: BPB yang menunggu stempel (lorong PIC dan Atasan) ---------- */
  /* Kode pribadi disimpan di sessionStorage (sctk_stempel): hilang saat browser ditutup (Iyan, 25 Des 2026). Kode admin: semua dus yang menunggu, dikelompokkan per penyetuju, tanpa tautan persetujuan.
     Code.gs lama (belum ada dusTungguBaca): dipakai riwayatSetuju dan adminPengingatDaftar yang isinya sama. */
  var TG={d:null,galat:"",muat:false,w:0,buka:""};
  function pinAdm(){return st("sctk_admin",undefined,true);}
  function kodeTg(){return st("sctk_stempel",undefined,true);}
  function pinTg(){return kodeTg()&&TG.d&&TG.d.admin?kodeTg():pinAdm();}
  function norm(t){return String(t||"").trim().toLowerCase().replace(/\s+/g," ");}
  function keMs(t){var m=/^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)/.exec(t||"");return m?new Date(+m[3],m[2]-1,+m[1],+m[4],+m[5]).getTime():0;}
  /** b = {kode} atau {pin}. */
  async function ambilTunggu(b){
    var r=null;if(!ambil("sctk_tg_lama")){r=await api(Object.assign({action:"dusTungguBaca"},b));if(!r||r.ok||!/Aksi tidak dikenal/.test(r.msg||""))return r;simpan("sctk_tg_lama","1");}
    var dus=function(id,nomor,dept,kirim,sejak,peran,siapa,sudah,x){var i=["PIC","Atasan","Staff Gudang","Manager Gudang"].indexOf(peran.replace(" Langsung",""));
      return Object.assign({id:id,nomor:nomor,dept:dept,kirim:kirim,sejak:sejak,st:"jalan",akhir:0,peran:peran,siapa:siapa,tahap:["PIC","Atasan","Staff Gudang","Manager Gudang"].map(function(p,j){var t=sudah(j)||{};return {peran:p,nama:j===i?siapa:j<i?t.nama||"":"",w:j<i?keMs(t.waktu):0,k:j<i?"ok":j===i?"tunggu":"belum"};})},x);};
    if(b.pin){r=await api({action:"adminPengingatDaftar",pin:b.pin});if(!r||!r.ok)return r;var o={ok:true,admin:true,nama:"",data:[],batas:r.batas,hariTautan:r.hariTautan,ingat:{}};
      (r.orang||[]).forEach(function(g){if(g.terakhir)o.ingat[g.key]=g.terakhir;g.items.forEach(function(e){if(e.jenis!=="Permintaan")return;
        o.data.push(dus(e.id,e.doc,e.dept,keMs(e.kirim),(e.riwayat||[]).reduce(function(m,t){return Math.max(m,keMs(t.waktu));},0)||keMs(e.kirim),g.peran,g.terdaftar?g.nama:"",function(j){return (e.riwayat||[]).filter(function(t){return t.tahap===["PIC","Atasan","Staff Gudang","Manager Gudang"][j];})[0];},{by:e.pemohon,ppbj:e.ppbj,alasan:e.alasan,barang:e.barang,nBarang:e.nItem,sapaan:g.sapaan}));});});
      o.data.sort(function(x,y){return x.sejak-y.sejak;});return o;}
    r=await api({action:"riwayatSetuju",kode:b.kode,hari:1});if(!r||!r.ok)return r;
    return {ok:true,admin:false,nama:r.nama,peran:r.peran,data:(r.menunggu||[]).map(function(e){return dus(e.id,e.doc,e.dept,e.ts,(e.tahap||[]).reduce(function(m,t){return Math.max(m,keMs(t.waktu));},0)||e.ts,(e.menunggu||{}).peran||"",r.nama,function(j){return (e.tahap||[])[j];},{by:e.pemohon,ppbj:e.ppbj,alasan:e.alasan,barang:(e.items||[]).map(function(i){return {nama:i.nama,jml:i.qty,sat:i.sat};}),nBarang:(e.items||[]).length,link:e.link});})};
  }
  function lorongTg(){return !!(LR[s.l]&&LR[s.l].r[0].indexOf("riwayat")>=0);}
  function gambarTg(){if(lorongTg()&&!s.kata&&!s.buka){awalan=false;gambar();}}
  async function muatTunggu(){
    var k=kodeTg(),p=pinAdm();if((!k&&!p)||TG.muat)return;TG.muat=true;TG.galat="";TG.w=Date.now();var b=TG.buka;TG.buka="";if(!TG.d)gambarTg();
    try{var r=await ambilTunggu(k?{kode:k}:{pin:p});
      if((k||"")!==(kodeTg()||"")||(p||"")!==(pinAdm()||"")){TG.muat=false;return muatTunggu();}   /* kode berganti selama memuat */
      if(r&&r.ok)TG.d=r;else{TG.d=null;if(k&&/kode/i.test(r&&r.msg||"")&&!/percobaan/i.test(r.msg))st("sctk_stempel",null,true);else TG.galat=(r&&r.msg)||"Daftar belum bisa dimuat.";}}
    catch(e){TG.galat="Daftar belum bisa dimuat. Periksa internet.";}
    TG.muat=false;gambarTg();
    if(b&&TG.d&&!TG.galat&&!TG.d.data.some(function(d){return d.id===b.id;}))kabar("BPB "+b.no+" sudah tidak menunggu Anda. "+(TG.d.data.length?"Tinggal "+TG.d.data.length+" lagi.":"Tidak ada lagi yang menunggu."),6000);
  }
  async function masukTg(){
    var hasil=null,v=await mintaKode("Masukkan kode pribadi","Kode yang terdaftar atas nama Anda. Diingat hanya sampai browser ditutup.",async function(x){hasil=await ambilTunggu({kode:x});return hasil;});
    if(v&&hasil){st("sctk_stempel",v,true);TG={d:hasil,galat:"",muat:false,w:Date.now(),buka:""};PESAN="";gambarTg();kepala();}
  }
  function umur(ms){var j=(Date.now()-ms)/36e5;return j>=48?2:j>=24?1:0;}
  function sejakTg(d){return d.sejak||d.kirim;}
  /** Kelompok per penyetuju, untuk kode admin. Yang terlama di depan. */
  function orangTg(){
    var m={},o=[];(TG.d&&TG.d.data||[]).forEach(function(d){var k=d.peran+"|"+norm(d.siapa)+(d.siapa?"":"|"+norm(d.dept));if(!m[k]){m[k]={k:k,nama:d.siapa||"Belum terdaftar",ada:!!d.siapa,peran:d.peran,sapaan:d.sapaan||"Bapak",dept:d.dept,L:[]};o.push(m[k]);}m[k].L.push(d);});
    o.forEach(function(g){g.sejak=sejakTg(g.L[0]);});return o;
  }
  /** Rak paling atas lorong PIC dan Atasan. */
  function barisTunggu(p){
    var papanTg=function(a,t1,t2){return [{b:p?1.2:.92,dus:true,i:[{ajak:a,t1:t1,t2:t2,bobot:1}]}];};
    if(!TG.d)return TG.galat?papanTg("muat",TG.galat,"Coba lagi"):kodeTg()||pinAdm()?papanTg("","Memuat BPB yang menunggu stempel...",""):papanTg("kode","BPB yang menunggu stempel Anda","Masukkan kode pribadi");
    var adm=TG.d.admin,L=adm?orangTg().map(function(g){return {org:g,bobot:1};}):TG.d.data.map(function(d){return {dus:d,tg:true,bobot:1};}),n=L.length,m=p?2:ukuran().rw<950?2:3;
    if(!n)return papanTg("muat",adm?"Tidak ada BPB yang menunggu stempel":"Tidak ada BPB yang menunggu stempel Anda","Periksa lagi");
    var k=n>m?2:n,T=L.slice(0,k),lagi={lagi:n-k,jenis:"tg",bobot:.5};
    if(!p)return [{b:.92,dus:true,i:n>k?T.concat([lagi]):T,min:n>k?0:m}];
    return T.map(function(x){return {b:.95,dus:true,i:[x]};}).concat(n>k?[{b:.5,dus:true,i:[lagi]}]:[]);
  }
  function dusAjak(o,x,y,w,h,aktif,c,dl){
    var isi="<b>"+esc(o.t1)+"</b>"+(o.t2?"<span>"+esc(o.t2)+"</span>":"");
    return '<div class="bk kosong ajak'+(o.ajak==="kode"?" utama":"")+'" style="left:'+px(x)+";top:"+px(y)+";width:"+px(w)+";height:"+px(h)+";animation-delay:"+dl+'">'+(c?'<div class="dp"></div>':'<button type="button" class="dp" data-ajak="'+o.ajak+'"'+(o.ajak?"":" disabled")+(aktif?"":' tabindex="-1"')+">"+isi+"</button>")+"</div>";
  }
  /** Satu penyetuju: jumlah BPB, nama, dan nomor BPB-nya (susunannya sama dengan dus BPB). */
  function dusOrang(g,x,y,w,h,aktif,c,dl){
    var bs=h>=200&&w>=460,ch=bs?50:32,no=String(g.L.length),u=umur(g.sejak),pr=g.peran.replace(" Langsung",""),ket=(w<300?pr+", ":pr+", terlama ")+lama(g.sejak),N=g.L.slice(0,g.L.length>4?3:4).map(function(d){return '<span class="cap c-no">'+esc(nomorDus(d))+"</span>";}).join("")+(g.L.length>4?'<span class="cap c-no">+'+(g.L.length-3)+"</span>":""),
      fs=Math.max(26,Math.min((h-9-10-ch-24)*(bs?1:1.16),bs?130:58)),isi='<span class="pita"></span><b class="sk" style="font-size:'+fs.toFixed(0)+'px">'+no+'</b><span class="lbl dk" style="left:'+px(28+fs*lKode(no))+'"><span>'+esc(g.nama)+"</span><em>"+esc(ket)+'</em></span><span class="caps">'+N+"</span>";
    return '<div class="bk dusb '+(bs?"lb bs ":"lb ")+(u?"kuning umur"+u:"")+'" style="left:'+px(x)+";top:"+px(y)+";width:"+px(w)+";height:"+px(h)+";animation-delay:"+dl+'">'+SISI+(c?'<div class="dp">'+isi+"</div>":'<button type="button" class="dp" data-org="'+esc(g.k)+'" aria-label="'+esc(g.nama+", "+g.peran+", "+no+" BPB menunggu, terlama "+lama(g.sejak))+'"'+(aktif?"":' tabindex="-1"')+">"+isi+"</button>")+"</div>";
  }
  function kalimatTg(){
    if(!TG.d)return "";var n=TG.d.data.length,p=hp(),g=kodeTg()?'<button type="button" data-t="kodetg">Ganti kode</button>':"";
    if(TG.d.admin)return (n?n+" BPB menunggu "+orangTg().length+" penyetuju."+(p?"":" Kuning: lewat 24 jam. Pita merah: lewat 48 jam."):"Semua BPB sudah distempel.")+g;
    return (p?"":esc(TG.d.nama)+": ")+(n?n+" BPB menunggu Anda."+(p?"":" Kuning: lewat 24 jam. Pita merah: lewat 48 jam."):"tidak ada yang menunggu.")+g;
  }
  function tgCari(id){return (TG.d&&TG.d.data||[]).filter(function(d){return d.id===id;})[0];}
  function brsTg(d){return '<button type="button" class="brs" data-bukatg="'+esc(d.id)+'"><b>'+esc(nomorDus(d))+"</b><span><strong>Menunggu "+esc(lama(sejakTg(d)))+"</strong>"+esc(d.by)+", "+esc(d.dept)+"<small>"+esc(d.barang&&d.barang[0]?d.barang[0].nama+(d.nBarang>1?" dan "+(d.nBarang-1)+" barang lain":""):"")+"</small></span></button>";}
  function daftarTg(){
    if(!TG.d.admin)return buka2("Menunggu stempel Anda",TG.d.data.map(brsTg).join(""));
    buka2("Menunggu stempel",orangTg().map(function(g){return '<button type="button" class="brs" data-bukaorg="'+esc(g.k)+'"><b>'+g.L.length+" BPB</b><span><strong>"+esc(g.nama)+"</strong>"+esc(g.peran)+", terlama "+esc(lama(g.sejak))+"</span></button>";}).join(""));
  }
  function labelOrang(k){
    var g=orangTg().filter(function(x){return x.k===k;})[0];if(!g)return;var w=TG.d.ingat&&TG.d.ingat[g.peran+"|"+norm(g.nama)];
    buka2(g.nama,'<div class="lbg"><p class="krm">'+esc(g.peran)+(g.ada?"":" "+esc(g.dept))+", "+g.L.length+" BPB menunggu."+(w?" Terakhir diingatkan "+esc(w)+".":"")+"</p>"+(g.ada?'<div class="aks"><button type="button" class="tp utm" data-pesan="'+esc(k)+'">Siapkan pesan pengingat</button></div><div id="ub-psntg"></div>':"<p>Nama penyetujunya belum ada di sheet Pengguna, jadi pesan belum bisa disiapkan.</p>")+"</div><div style=\"margin-top:20px\">"+g.L.map(brsTg).join("")+"</div>");
  }
  /** Pesan pengingat WhatsApp: kalimat dan tautan gabungannya sama dengan Kotak Pengingat di Daftar Kerja (pengingat-wa.js, adminPengingatTautan). */
  async function pesanTg(k,tb){
    var g=orangTg().filter(function(x){return x.k===k;})[0],o=el("ub-psntg");if(!g||!o)return;tb.disabled=true;o.innerHTML="<p>Menyiapkan tautan persetujuannya...</p>";
    try{
      if(!W.PWX)await new Promise(function(ya,tidak){var t=D.createElement("script");t.src="pengingat-wa.js";t.onload=ya;t.onerror=tidak;D.head.appendChild(t);});
      var G={nama:g.nama,peran:g.peran,sapaan:g.sapaan,items:g.L.map(function(d){return {doc:d.nomor,dept:d.dept,pemohon:d.by,jenis:"Permintaan",lama:lama(sejakTg(d)),hari:Math.round((Date.now()-sejakTg(d))/864e4)/10};})},R={batas:TG.d.batas||2,hariTautan:TG.d.hariTautan||2,maksBarang:5},teks=function(l){return PWX.gab(R,G,l,new Date(),"ringkas");};
      var r=await api({action:"adminPengingatTautan",pin:pinTg(),jenis:"gabungan",nama:g.nama,peran:g.peran,docs:G.items.map(function(x){return x.doc;}),n:G.items.length,isi:teks("[tautan]").slice(0,4000)});
      if(!r||!r.ok)throw r;if(TG.d.ingat)TG.d.ingat[g.peran+"|"+norm(g.nama)]=r.w||"";
      if(!D.contains(o))return;o.innerHTML='<label for="ub-ta">Pesan untuk WhatsApp, boleh diubah dulu</label><textarea id="ub-ta" rows="9"></textarea><div class="aks"><button type="button" class="tp utm" data-salin="1">Salin pesan</button></div><p>Tautan berlaku sampai '+esc(r.sampai||"")+". Tautan gabungan lama untuk orang ini sudah tidak berlaku.</p>";el("ub-ta").value=teks(r.link);tb.style.display="none";o.querySelector("[data-salin]").focus();
    }catch(e){if(D.contains(o))o.innerHTML="<p>"+esc((e&&e.msg)||"Tautan gagal dibuat. Periksa internet lalu coba lagi.")+"</p>";tb.disabled=false;}
  }
  function salinTeks(t,tb,ta){
    var beres=function(b){tb.textContent=b?"Tersalin":"Blok teksnya lalu salin sendiri";setTimeout(function(){if(D.contains(tb))tb.textContent=tb.getAttribute("data-awal");},2600);},cara2=function(){var a=ta||D.createElement("textarea"),b=false;if(!ta){a.value=t;X.lmb.appendChild(a);}a.select();try{b=D.execCommand("copy");}catch(e){}if(!ta)a.remove();beres(b);};
    if(!tb.getAttribute("data-awal"))tb.setAttribute("data-awal",tb.textContent);
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){beres(true);},cara2);else cara2();
  }

  /* ---------- T233: Tutup hari (khusus admin): pintu gulung turun membawa ringkasan. Tidak mengunci dan tidak mengubah data. ---------- */
  var PT=null;
  async function pintu(){
    kembali=D.activeElement;s.lembar=true;PT=null;var tgl=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    X.lmb.innerHTML='<div class="pintu" role="dialog" aria-modal="true" aria-label="Tutup hari"><div class="daun"><div class="cat"><h2>Hari ini di gudang</h2><p class="tg1">'+esc(tgl)+'</p><div id="ub-hari" role="status"><p>Menghitung hari ini...</p></div></div><div class="gng"><button type="button" class="tp utm" data-lb="naik">Buka pintu lagi</button><button type="button" class="tp" data-salinhari="1" hidden>Salin ringkasan</button></div><i class="bibir" aria-hidden="true"></i></div></div>';
    X.hal.inert=true;X.lmb.querySelector("[data-lb=naik]").focus({preventScroll:true});
    var r=null;try{var a=await Promise.all([api({action:"adminTutupHariBaca",pin:pinAdm()}),ADA.data?null:angkaAdmin()]);r=a[0];}catch(e){}
    var o=el("ub-hari");if(!o)return;var lawas=r&&!r.ok&&/Aksi tidak dikenal/.test(r.msg||"");
    if(!r||(!r.ok&&!lawas)){o.innerHTML="<p>"+esc(r&&r.msg||"Ringkasan belum bisa dimuat. Periksa internet lalu coba lagi.")+'</p><button type="button" class="tp" data-aksiulang="1">Coba lagi</button>';return;}
    var g=ADA.data&&ADA.data.grafik,H14=g&&g.hari||[],B=[],S0=[];
    if(lawas){B.push([H14.length?H14[H14.length-1].n:0,"BPB masuk"]);}
    else{var st4=r.stempel||[0,0,0,0],js=st4[0]+st4[1]+st4[2]+st4[3];
      B=[[r.masuk,"BPB masuk"],[js,"Stempel diberikan",js?["PIC","Atasan","Staff Gudang","Manager Gudang"].map(function(p,i){return st4[i]?p+" "+st4[i]:"";}).filter(Boolean).join(", "):""],[r.lengkap,"BPB lengkap stempelnya"]];
      if(r.ditolak)B.push([r.ditolak,"BPB ditolak"]);
      [["keluar","Dokumen barang keluar"],["datang","Penerimaan barang"],["kembali","Pengembalian diterima"]].forEach(function(x){var q=r[x[0]]||{dok:0,jenis:0};if(q.dok||x[0]==="keluar")B.push([q.dok,x[1],q.jenis?angka(q.jenis)+" jenis barang":""]);});
      if(r.lewat)S0.push([r.lewat,"BPB menunggu stempel lebih dari 48 jam"]);}
    var ks=ADA.data?kerja().filter(function(k){return k.jenis!=="tunggu"&&k.n;}).map(function(k){return [k.n,k.nama];}):[];
    PT={tgl:tgl,B:B,S:ks.concat(S0),kosong:!!ADA.data&&rakKosong(),tahu:!!ADA.data};
    var dl=function(L){return "<ul>"+L.map(function(x){return "<li><b>"+angka(x[0])+"</b><span>"+esc(x[1])+(x[2]?"<small>"+esc(x[2])+"</small>":"")+"</span></li>";}).join("")+"</ul>";};
    o.innerHTML='<div class="ph"><section><h3>Yang terjadi hari ini</h3>'+dl(B)+(lawas?"<p>Rincian lain muncul setelah Code.gs terbaru dipasang.</p>":"")+"</section><section><h3>Masih tersisa</h3>"+(PT.kosong?'<p class="krs">Rak kosong, pekerjaan selesai.</p>':"")+(PT.S.length?dl(PT.S):"")+(!PT.tahu?"<p>Daftar pekerjaan belum bisa dimuat.</p>":"")+"</section></div>";
    X.lmb.querySelector("[data-salinhari]").hidden=false;
  }
  function teksHari(){return "Ringkasan gudang, "+PT.tgl+"\n\nYang terjadi hari ini:\n"+PT.B.map(function(x){return "- "+angka(x[0])+" "+x[1]+(x[2]?" ("+x[2]+")":"");}).join("\n")+"\n\nMasih tersisa:\n"+((PT.kosong?["- Rak kosong, pekerjaan selesai"]:[]).concat(PT.S.map(function(x){return "- "+x[1]+": "+angka(x[0]);})).join("\n")||"- Daftar pekerjaan belum bisa dimuat");}
  function pintuNaik(){var p=X.lmb.querySelector(".pintu");if(!p||diam())return tutup();p.classList.add("naik");setTimeout(tutup,520);}

  function dusBarang(b,x,y,w,h,p,aktif,c){
    var fl=p||w<190?16:18,info=stokKata(b),maks=h<150&&!p?1:2,bs=Math.min(maks,baris(b.nama,w-26,fl))+baris(info,w-26,fl),kode=b.rak?b.rak.replace(/^rak\s+/i,""):"Rak ?";
    var fs=Math.max(22,Math.min((h-9-13-14-bs*fl*1.18)*1.12,(w-26)/lKode(kode),p?80:120));
    return kotak({x:x,y:y,w:w,h:h,kode:kode,nama:b.nama,info:info,fs:fs,fl:fl,kelas:(b.bebas>0||b.stok===null?"":"kosong ")+" jp"+maks,aria:b.nama+", "+(b.rak?"rak "+b.rak:"rak belum tercatat")+", "+info,atr:'data-brg="'+esc(b.key)+'"',aktif:aktif,c:c});
  }
  /** Ukuran satu dus, sama untuk semua tumpukan: tumpukan tertinggi memenuhi raknya. */
  function ukurTumpuk(R,L,kd,sat,rw,p){
    var S=p?30:44,uk=p?15:16,tk=Math.max(2,Math.ceil(Math.max.apply(null,L.map(function(k){return Math.ceil((k.n||0)/kd);}))/3));
    R.forEach(function(r){if(!r.i[0]||!r.i[0].tum)return;var bn=Math.max(r.i.length,r.min||0),w=(rw-(r.sisi||0)*2-(r.g||14)*(bn+1))/bn,bs=Math.max.apply(null,r.i.map(function(b){return baris(b.tum.nama,w-16,w<122?14:uk);}));
      S=Math.min(S,Math.floor((sat*r.b-((p?38:48)*.9+bs*uk*1.15+16))/tk),Math.floor((w-14)/3)-3);});
    return Math.max(8,S);
  }
  function tumpuk(k,x,y,w,T,kd,S,c,dl){
    var n=k.n?Math.ceil(k.n/kd):0,h="",i,t;
    for(i=0;i<3;i++){t=Math.floor(n/3)+(n%3>i?1:0);if(!t)continue;
      h+='<div class="tb" style="animation-delay:'+(.06*i+parseFloat(dl)*.7).toFixed(2)+"s;left:"+px(8+i*(S+4)+(i===1?1:0))+";width:"+S+"px;height:"+(t*S)+"px;--s:"+S+'px"><i class="r"></i><i class="n"></i><i class="a"></i><i class="m"></i><i class="g" style="background:repeating-linear-gradient(0deg,var(--b) 0 2px,transparent 2px '+S+'px)"></i></div>';}
    var gy="left:"+px(x)+";top:"+px(y)+";width:"+px(w)+";height:"+px(T)+";animation-delay:"+dl,is=h+'<span class="ts"><b>'+(k.n===null?"&ndash;":angka(k.n))+"</b><span>"+esc(k.nama)+"</span></span>",kl="tum "+(k.n?k.jenis:"nol")+(w<122?" kcl":"");
    return c?'<div class="'+kl+'" style="'+gy+'">'+is+"</div>":'<a class="'+kl+'" data-tum="'+k.k+'" href="'+k.href+'" style="'+gy+'" aria-label="'+esc((k.n===null?"":angka(k.n)+" ")+k.nama)+'">'+is+"</a>";
  }

  /* ---------- gambar ---------- */
  function kerangka(){
    var I={bulan:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',surya:'<path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',hidup:'<path d="M2 9c3-4 6-4 10 0s7 4 10 0M2 16c3-4 6-4 10 0s7 4 10 0"/>',mati:'<path d="M8 5v14M16 5v14"/>'};
    X.ik=function(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+I[n]+"</svg>";};
    A=el("ub");if(!A){A=D.createElement("div");A.id="ub";D.body.insertBefore(A,D.body.firstChild);}
    A.innerHTML='<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="riakair" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.11" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></svg>'+
     '<div id="ub-hal"><div class="adg"><div class="kpl"><header><img src="logo-transparan.png" width="46" height="46" alt="Logo PT Sarana Catur Tirta Kelola"><h1>Gudang SCTK<small>PT Sarana Catur Tirta Kelola</small></h1>'+
     '<button type="button" class="kel" data-t="tema"></button><button type="button" class="kel" data-t="gerak"></button><button type="button" class="kel tl" data-t="lama">Tampilan lama</button><span class="sela"></span><button type="button" class="kel" data-t="keluar">Keluar</button></header>'+
     '<div class="cr"><div class="ct" style="position:relative"><input class="tny" id="ub-cari" type="search" aria-label="Cari barang" placeholder="Butuh barang apa?" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="kaca" data-t="cari"></button></div><div id="ub-papan"></div></div>'+
     '<div class="psn" id="ub-psn" role="status"></div><div id="ub-um"></div></div>'+
     '<main class="pang" aria-label="Menu"><div class="dunia"><div class="jalan"></div></div></main>'+
     '<div class="cermin" aria-hidden="true"><div class="bl"><div class="pang"><div class="dunia"><div class="jalan"></div></div></div></div><canvas></canvas></div>'+
     '<nav class="lrg" aria-label="Lorong menu"></nav><div class="kak"><button type="button" class="kc" data-t="jelas"></button><button type="button" class="kc tl2" data-t="lama">Tampilan lama</button><button type="button" class="kc" data-t="main">Main sebentar</button></div></div><div class="bwh" hidden></div></div><div id="ub-lmb"></div><div id="tip" hidden></div>';
    var q=function(k){return A.querySelector(k);};
    X.hal=el("ub-hal");X.adg=q(".adg");X.kpl=q(".kpl");X.psn=el("ub-psn");X.inp=el("ub-cari");X.ct=q(".ct");X.pp=el("ub-papan");X.um=el("ub-um");X.m=q("main");X.c=q(".cermin");X.cp=q(".cermin .pang");X.nav=q("nav");X.kak=q(".kak");X.bwh=q(".bwh");X.lmb=el("ub-lmb");X.cv=q("canvas");X.tip=el("tip");
    /* pantulan = satu bidang datar yang ikut miring bersama rak (utama-baru.css): lebih ringan, dan peramban tidak salah menyusun sisi dus */
    X.d=[q("main .dunia"),q(".cermin .dunia")];X.j=X.d.map(function(d){return d.firstElementChild;});
    pasang();
  }
  function hasilAda(){return !!(BR&&s.kata.trim().length>1);}
  function gambar(){
    var u=ukuran(),p=u.hp;G=u.rw+(p?110:120);
    if(s.l>=LR.length)s.l=0;
    var R=LR.map(function(l,i){return hasilAda()&&i===s.l?barisHasil(p):barisLorong(l,p);}),t=tinggiRak(R[s.l],u),dasar=u.atas+t,ln=p?176:R[s.l][0]&&R[s.l][0].dus?90:160,adm=!!LR[s.l].adm&&!hasilAda(),lantai=adm?ln:Math.max(ln,s.h-dasar);
    X.adg.style.height=px(dasar+lantai);X.m.style.height=X.cp.style.height=px(dasar);X.m.style.perspective=X.cp.style.perspective=px(Math.max(1300,u.rw*1.16));X.c.style.top=px(dasar);X.c.style.height=px(lantai);
    X.d.forEach(function(d){d.style.cssText="left:"+px((s.w-u.rw)/2)+";top:"+px(u.atas)+";width:"+px(u.rw)+";height:"+px(t);});kamera();
    var rak=function(i,c){var ti=i===s.l?t:tinggiRak(R[i],u);return '<div class="rak'+(i===s.l?"":" sembunyi")+'" data-l="'+i+'" style="left:'+px(i*G)+";width:"+px(u.rw)+";height:"+px(ti)+'">'+'<div class="blk"></div><div class="tg" style="left:-16px;height:'+px(ti+26)+'"><i></i></div><div class="tg kn" style="left:'+px(u.rw)+";height:"+px(ti+26)+'"><i></i></div>'+isiRak(R[i],ti,u,i===s.l,c)+"</div>";};
    X.m.classList.toggle("awal",awalan);X.cp.classList.toggle("awal",awalan);
    X.j[0].innerHTML=LR.map(function(l,i){return rak(i,false);}).join("");
    X.j[1].innerHTML=H.classList.contains("ringan")?"":LR.map(function(l,i){return rak(i,true);}).join("");
    X.j.forEach(function(j){j.style.transform="translate3d("+(-s.l*G)+"px,0,0)";});
    [X.kpl,X.nav,X.kak].forEach(function(e){e.style.left=e.style.right=px(u.tepi);});
    X.nav.style.bottom=p?"64px":lantai<100?"12px":"18px";X.kak.style.bottom=lantai<100?"12px":"18px";X.nav.style.gap=p?(LR.length>3?"4px":"14px"):s.w<1100?"24px":"44px";
    X.nav.innerHTML=LR.map(function(l,i){return '<button type="button" class="lr" data-lr="'+i+'" aria-pressed="'+(i===s.l)+'" style="font-size:'+(p?(s.w<380?17:20):26)+'px">'+esc(p?l.h:l.n)+"</button>";}).join("");
    X.inp.style.fontSize=p?(s.w<380?"37px":"40px"):s.w<1100?"68px":"88px";
    kepala();papan();pesan();bawah(adm);
  }
  function kepala(){
    var g=H.getAttribute("data-tema")==="gelap",k=diam(),L=!hp(),a=function(t){return A.querySelector('[data-t="'+t+'"]');},b=a("tema");
    b.innerHTML=X.ik(g?"surya":"bulan")+(L?"<span>"+(g?"Mode terang":"Mode gelap")+"</span>":"");b.setAttribute("aria-label",g?"Mode terang":"Mode gelap");
    b=a("gerak");b.innerHTML=X.ik(k?"mati":"hidup")+(L?"<span>"+(k?"Gerak: mati":"Gerak: hidup")+"</span>":"");b.setAttribute("aria-label",k?"Gerak: mati":"Gerak: hidup");
    a("keluar").hidden=!(st("sctk_kode")||st("sctk_pic")||st("sctk_admin",undefined,true)||st("sctk_mgr",undefined,true)||st("sctk_stempel",undefined,true));a("keluar").style.display=a("keluar").hidden?"none":"";
    a("jelas").textContent=L?"Penjelasan menu":"Penjelasan";
    b=a("cari");var ada=!!s.kata;b.setAttribute("aria-label",ada?"Kosongkan pencarian":"Cari barang");
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="'+(ada?"M8 8 32 32M32 8 8 32":"M27 27 37 37M17 31a14 14 0 1 1 0-28 14 14 0 0 1 0 28Z")+'"/></svg>';
  }
  /** Papan pengumuman: yang penting lebih dulu, sisanya di lembar. */
  function papan(){
    var L=PG.slice().sort(function(a,b){return (b.penting?1:0)-(a.penting?1:0);}),x=L[0],p=hp();
    X.ct.style.width=p||!x?"100%":"calc(100% - 350px)";
    var lagi=L.length>1?(L.length-1)+" pengumuman lagi":x&&(x.isi||x.tautan)?"Baca selengkapnya":"";
    var pp=!p&&x?'<button type="button" class="papan'+(x.penting?" ptg":"")+'" data-t="umum"><b>'+esc(x.judul)+"</b>"+(lagi?"<span>"+lagi+"</span>":"")+"</button>":"";
    if(X.pp.getAttribute("data-i")!==pp){X.pp.innerHTML=pp;X.pp.setAttribute("data-i",pp);}
    X.um.innerHTML=p&&x&&!s.kata?'<button type="button" class="um'+(x.penting?" ptg":"")+'" data-t="umum">'+esc(x.judul)+(L.length>1?" (+"+(L.length-1)+")":"")+"</button>":"";
  }
  function salam(){var n=new Date(),j=n.getHours();return (j<11?"Selamat pagi":j<15?"Selamat siang":j<18?"Selamat sore":"Selamat malam")+". "+n.toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+".";}
  /** Kalimat di bawah kotak cari. PESAN (sementara) menang atas keadaan. */
  function pesan(tunjuk){
    var h="";
    if(PESAN)h=PESAN;
    else if(s.kata.trim().length>1){
      if(BR&&BR.tanya)h="Ketik nomornya juga, misalnya BPB 0123.";
      else if(BR&&BR.nomor&&!BR.h.length)h=BR.dus.length?"BPB "+esc(BR.nomor)+(BR.dus.length>1?" ada di "+BR.dus.length+" tahun, yang terbaru di kiri.":" ditemukan.")+(hp()?" Tekan dusnya.":" Tekan dusnya untuk melihat perjalanannya."):BR.dusMati?"Pencarian nomor BPB belum aktif di server.":"BPB "+esc(BR.nomor)+" tidak ditemukan.";
      else if(BR){var n=BR.h.length,m=hp()?6:8;h=n?n+(BR.h.length>=200?" lebih":"")+" barang"+(n>m?", ini "+m+" teratas":"")+(hp()?". Huruf besar: rak.":". Huruf besar adalah raknya, tekan dusnya untuk stok dan permintaan."):"Tidak ada di daftar. Ajukan sebagai barang baru.";}
      else h=X.kode?'Pencarian memerlukan kode akses.<button type="button" data-t="kode">Masukkan kode</button>':X.gagal?'Daftar barang belum bisa dimuat.<button type="button" data-t="ulang">Coba lagi</button>':(X.nomor?"Mencari nomor BPB...":"Memuat daftar barang...");
    }
    else if(tunjuk&&MENU[tunjuk])h=esc(MENU[tunjuk].nama+": "+MENU[tunjuk].singkat)+(ADM()&&MENU[tunjuk].akses?" ("+esc(MENU[tunjuk].akses)+")":"");
    else if(tunjuk&&/^PB-/.test(tunjuk)&&dusCari(tunjuk)){var dt=dusCari(tunjuk);h=esc("BPB "+nomorDus(dt)+": "+kiniDus(dt)+(dt.st==="jalan"?" sejak "+pukul(dt.sejak||dt.kirim)+" ("+lama(dt.sejak||dt.kirim)+")":"")+". Tekan untuk melihat perjalanannya.");}
    else if(tunjuk&&/^PB-/.test(tunjuk)&&tgCari(tunjuk)){var dg=tgCari(tunjuk);h=esc("BPB "+nomorDus(dg)+" dari "+dg.by+", "+dg.dept+". Menunggu sejak "+pukul(sejakTg(dg))+".");}
    else if(LR[s.l]&&LR[s.l].adm){
      if(ADA.galat)h=esc(ADA.galat)+'<button type="button" data-t="angka">Coba lagi</button>';
      else if(!ADA.data)h="Memuat angka gudang...";
      else{var K=kerja(),d=perDus(K);h=rakKosong()?"Rak kosong, pekerjaan selesai.":d===1?"Satu dus satu pekerjaan. Pita merah: mendesak.":"Satu dus "+d+" pekerjaan. Pita merah: mendesak.";}
    }
    else if(lorongTg()&&TG.d)h=kalimatTg();
    else h=esc(salam());
    if(X.psn.innerHTML!==h)X.psn.innerHTML=h;
  }
  function kabar(t,ms){PESAN=esc(t);pesan();clearTimeout(tPesan);if(ms)tPesan=setTimeout(function(){PESAN="";pesan();},ms);}

  /* ---------- bagian bawah lorong Admin ---------- */
  function bawah(tampil){
    X.bwh.hidden=!tampil;if(!tampil)return;X.bwh.style.maxWidth=px(s.w-ukuran().tepi*2);
    var r=ADA.data,h="";if(!r){X.bwh.innerHTML="";return;}
    var g=r.ringkas||{},F=[["Proyek mengikat stok",g.proyekAktif,"proyek"],["Barang stok bebas habis",g.stokHabis,"stok"]];
    if(g.kuota>=0)F.push(["Sisa kuota email hari ini",g.kuota,"sistem",g.kuota<20]);
    h='<ul class="ktr">'+F.map(function(f){return '<li><a href="admin.html#'+f[2]+'"'+(f[3]?' class="mrh"':"")+"><b>"+angka(f[1])+"</b><span>"+f[0]+(f[3]?" (hampir habis)":"")+"</span></a></li>";}).join("")+"</ul>"+(r.grafik?grafik(r.grafik):"");
    var utama={"riwayat-setuju.html":1,"index.html":1,"gudang.html":1,"kebutuhan.html":1,"proyek.html":1,"pembelian.html":1,"admin.html":1,"pengembalian.html":1,"pinjam.html":1},D2=r.data||[];
    [["Menu lainnya",D2.filter(function(m){return !utama[m.link]&&m.untuk!=="Admin";})],["Menu Admin",D2.filter(function(m){return m.untuk==="Admin";})]].forEach(function(x){if(x[1].length)h+='<div class="mnt"><h2>'+x[0]+"</h2>"+x[1].map(function(m){return '<a href="'+esc(m.link)+'"'+(/^https?:/i.test(m.link)?' target="_blank" rel="noopener"':"")+"><b>"+esc(m.judul)+"</b>"+(m.ket?"<span>"+esc(m.ket)+"</span>":"")+"</a>";}).join("")+"</div>";});
    X.bwh.innerHTML=h;
  }
  function grafik(g){
    var H14=g.hari||[],mx=Math.max.apply(null,H14.map(function(x){return x.n;}).concat([1])),tot=H14.reduce(function(a,x){return a+x.n;},0),ip=-1;
    H14.forEach(function(x,i){if(x.n&&(ip<0||x.n>H14[ip].n))ip=i;});
    var ak=H14.length-1,b1='<section><h2>Permintaan per hari</h2><p>14 hari terakhir, '+tot+" permintaan</p>"+(tot?'<div class="hr14">'+H14.map(function(x,i){var t=x.n/mx*82;return '<div tabindex="0" role="img" aria-label="'+esc(x.label)+": "+x.n+' permintaan" data-tip="'+esc(x.label)+": "+x.n+' permintaan"><i style="height:'+(x.n?Math.max(t,2).toFixed(1):0)+'%"></i>'+(i===ip||i===ak?'<em style="bottom:calc('+t.toFixed(1)+'% + 6px)">'+x.n+"</em>":"")+"</div>";}).join("")+'</div><div class="tgl14" aria-hidden="true">'+H14.map(function(x,i){return "<span>"+((ak-i)%(hp()?4:2)===0?esc(x.label):"")+"</span>";}).join("")+'</div><details class="tbl"><summary>Lihat angkanya</summary><table><tr><th>Tanggal</th><th>Permintaan</th></tr>'+H14.map(function(x){return "<tr><td>"+esc(x.label)+"</td><td>"+x.n+"</td></tr>";}).join("")+"</table></details>":'<p class="kosg">Belum ada permintaan 14 hari terakhir.</p>')+"</section>";
    var S=g.status||[],ts=S.reduce(function(a,x){return a+x.n;},0),b2='<section><h2>Status permintaan</h2><p>30 hari terakhir, '+ts+" permintaan</p>"+(ts?'<div class="sts" aria-hidden="true">'+S.map(function(x,i){return x.n?'<i class="w'+i+'" style="flex:'+x.n+' 1 0" data-tip="'+esc(x.nama)+": "+x.n+'"></i>':"";}).join("")+'</div><ul class="stl">'+S.map(function(x,i){return '<li><i class="w'+i+'"></i>'+esc(x.nama)+"<b>"+x.n+"</b></li>";}).join("")+"</ul>":'<p class="kosg">Belum ada permintaan 30 hari terakhir.</p>')+"</section>";
    function btg(a){if(!a||!a.length)return '<p class="kosg">Belum ada data.</p>';var m=a[0].n||1;return '<ul class="btg">'+a.map(function(x){return '<li><span title="'+esc(x.nama)+'">'+esc(x.nama)+'</span><u style="width:'+Math.max(1,x.n/m*100).toFixed(1)+'%"></u><b>'+angka(x.n)+"</b></li>";}).join("")+"</ul>";}
    return '<div class="grf">'+b1+b2+'<section><h2>Barang paling banyak keluar</h2><p>Jumlah diserahkan, 30 hari terakhir</p>'+btg(g.keluar)+'</section><section><h2>Permintaan per departemen</h2><p>30 hari terakhir</p>'+btg(g.dept)+"</section></div>";
  }
  async function angkaAdmin(){
    var pin=st("sctk_admin",undefined,true);if(!pin||ADA.muat)return;
    ADA.muat=true;ADA.galat="";
    try{var r=await api({action:"menu",pin:pin});if(r&&r.ok)ADA.data=r;else ADA.galat=(r&&r.msg)||"Angka belum bisa dimuat.";}
    catch(e){ADA.galat="Angka belum bisa dimuat. Periksa internet.";}
    ADA.muat=false;if(!ADM()||s.kata)return;
    awalan=false;X.m.classList.toggle("datang",!!ADA.data);X.cp.classList.toggle("datang",!!ADA.data);gambar();setTimeout(function(){X.m.classList.remove("datang");X.cp.classList.remove("datang");},1400);
  }

  /* ---------- cari barang ---------- */
  function kunci(k){return String(k==null?"":k).trim().toUpperCase();}
  function muatBarang(){
    if(DT&&Date.now()-DTw<300000)return DT;
    var kode=st("sctk_kode"),aman=function(p){return p.catch(function(){return null;});};DTw=Date.now();
    var janji=DT=Promise.all([api({action:"barang"}),api({action:"stok",kode:kode}),aman(api({action:"sinonim"})),aman(api({action:"bot",jenis:"rak",kode:kode})),aman(api({action:"orderPetaPublik",kode:kode}))]).then(function(r){
      if(r[1]&&r[1].ok===false){st("sctk_kode",null);throw {kode:true};}
      if(!r[0]||!r[0].items)throw {};
      try{if(r[2]&&r[2].ok&&r[2].barang)CARI.sinonim(r[2].barang);}catch(e){}
      var sm=r[1]&&r[1].ok?r[1].data||{}:null,rk=r[3]&&r[3].ok&&r[3].rak||{},od={};if(r[4]&&r[4].ok)(r[4].kode||[]).forEach(function(k){od[kunci(k)]=1;});
      return r[0].items.filter(function(b){return b.jenis!=="Jasa";}).map(function(b){var k=kunci(b.kode),q=sm&&sm[k]||[0,0,0,0];
        return {key:k||kunci(b.nama),kode:String(b.kode||"").trim(),nama:b.nama,sat:b.satuan||"",stok:sm?1:null,total:q[0]+q[1]+q[2],bebas:Math.max(0,q[3]||0),rak:rk[k]?String(rk[k][0]):"",gudang:rk[k]?String(rk[k][1]||""):"",order:!!od[k]};});
    });
    janji.catch(function(){if(DT===janji)DT=null;});
    return janji;
  }
  var urut=0;
  async function cari(){
    var q=s.kata.trim(),no=++urut;X.gagal=X.kode=false;
    if(q.length<2){if(BR){BR=null;gambar();}else{kepala();papan();pesan();}return;}
    if(!st("sctk_kode")){X.kode=true;BR=null;gambar();return;}
    var nb=W.DUSB?bacaNomor(q):null;X.nomor=!!(nb&&nb.saja);
    if(/^bpb[\s\/]*(sctk)?[\s\/]*$/i.test(q)){BR={q:q,h:[],dus:[],nomor:" ",tanya:true};gambar();return;}
    if(!BR){kepala();papan();pesan();}
    try{var dp=nb?cariDus(nb.n):null;if(dp&&!nb.saja)dp=dp.catch(function(){return [];});
      var L=nb&&nb.saja?[]:await muatBarang(),D=dp?await dp:[];if(no!==urut)return;
      var h=nb&&nb.saja?{hasil:[]}:CARI.saring(L,q,function(b){return b.nama+" "+b.kode;},200);BR={q:q,h:h.hasil,dus:D==="mati"?[]:D,dusMati:D==="mati",nomor:nb&&(nb.saja||D.length)?("000"+nb.n).slice(-Math.max(4,nb.n.length)):""};gambar();}
    catch(e){if(no!==urut)return;BR=null;X.kode=!!(e&&e.kode);X.gagal=!X.kode;gambar();}
  }
  function kosongkan(){s.kata="";X.inp.value="";BR=null;urut++;X.kode=X.gagal=false;PESAN="";}
  async function mintaKodeCari(){if(await pastikanPegawai()){cari();X.inp.focus();}}
  function labelBarang(key){
    var b=BR&&BR.h.filter(function(x){return x.key===key;})[0];if(!b)return;
    var ta=b.stok!==null&&b.total>b.bebas;
    buka2(b.nama,'<div class="lbg">'+(b.rak?'<div class="rk">'+esc(b.rak.replace(/^rak\s+/i,""))+"<small>"+esc("Rak"+(b.gudang?", "+b.gudang:""))+"</small></div>":'<div class="rk tanpa">Rak belum tercatat</div>')+
      "<dl><dt>Kode</dt><dd>"+esc(b.kode||"-")+"</dd><dt>Stok bebas</dt><dd>"+(b.stok===null?"Belum terbaca":angka(b.bebas)+" "+esc(b.sat))+"</dd>"+(ta?"<dt>Ada di gudang</dt><dd>"+angka(b.total)+" "+esc(b.sat)+"</dd>":"")+(b.order?"<dt>Pesanan</dt><dd>Sedang diorder</dd>":"")+"</dl>"+
      '<div class="aks"><button type="button" class="tp utm" data-minta="'+esc(b.kode)+'">Buat permintaan</button><button type="button" class="tp" data-lb="cari">Buka Cari Barang</button></div><p>'+(ta?"Selisihnya sudah disiapkan untuk proyek atau permintaan lain. ":"")+"Foto barang dan proyek yang memakainya ada di Cari Barang.</p></div>");
  }

  /* ---------- lembar ---------- */
  function buka2(judul,isi){
    kembali=D.activeElement;s.lembar=true;
    X.lmb.innerHTML='<div class="lmb" role="dialog" aria-modal="true" aria-label="'+esc(judul)+'"><div><div class="lkp"><h2>'+esc(judul)+'</h2><button type="button" class="tp" data-lb="tutup">Tutup</button></div>'+isi+"</div></div>";
    X.hal.inert=true;X.lmb.querySelector("[data-lb=tutup]").focus();
  }
  function tutup(){if(!s.lembar)return;s.lembar=null;X.lmb.innerHTML="";X.hal.inert=false;if(kembali&&D.contains(kembali)&&kembali.focus)kembali.focus();}
  function jelas(){
    var U=[];LR.forEach(function(l){l.r.forEach(function(r){r.forEach(function(a){U.push(a);});});});
    buka2("Penjelasan menu",U.map(function(a){var m=MENU[a];return '<button type="button" class="brs" data-lbaksi="'+esc(a)+'"><b>'+esc(m.kode)+"</b><span><strong>"+esc(m.nama)+"</strong>"+esc(m.ket)+(ADM()&&m.akses?"<small>Akses: "+esc(m.akses)+"</small>":"")+"</span></button>";}).join(""));
  }
  function umum(){
    buka2("Pengumuman",PG.map(function(u){var ex=/^https?:/i.test(u.tautan||"");return '<div class="lum'+(u.penting?" ptg":"")+'"><h3>'+esc(u.judul)+"</h3>"+(u.isi?"<p>"+esc(u.isi)+"</p>":"")+(u.berakhir?"<small>Berlaku sampai "+esc(tglId(u.berakhir))+"</small>":"")+(u.tautan?'<a class="tp" href="'+esc(u.tautan)+'"'+(ex?' target="_blank" rel="noopener"':"")+">Buka tautan</a>":"")+"</div>";}).join(""));
  }

  /* ---------- gerak ---------- */
  function kamera(){var g=hp()?.7:1,t="rotateY("+(cam.x*13*g).toFixed(2)+"deg) rotateX("+(-cam.y*6).toFixed(2)+"deg)";X.d.forEach(function(d){d.style.transform=t;});}
  function putar(){if(diam()||r1)return;var f=function(){cam.x+=(cam.tx-cam.x)*.09;cam.y+=(cam.ty-cam.y)*.09;kamera();r1=Math.abs(cam.tx-cam.x)+Math.abs(cam.ty-cam.y)>.002?requestAnimationFrame(f):0;};r1=requestAnimationFrame(f);}
  function riak(x){
    if(diam()||H.classList.contains("ringan"))return;for(var i=0;i<3;i++)cincin.push({x:x,r:-i*26,a:1});if(r2)return;
    var f=function(){var c=X.cv,w=c.clientWidth,h=c.clientHeight,g=c.getContext("2d");if(c.width!==w||c.height!==h){c.width=w;c.height=h;}g.clearRect(0,0,w,h);
      cincin=cincin.filter(function(o){o.r+=3.4;o.a=1-o.r/430;if(o.a<=0)return false;if(o.r>0){g.strokeStyle="rgba(214,232,244,"+(o.a*.75).toFixed(3)+")";g.lineWidth=1+o.a*2.5;g.beginPath();g.ellipse(o.x*w,h*.3,o.r,o.r*.17,0,0,7);g.stroke();}return true;});
      r2=cincin.length?requestAnimationFrame(f):0;};r2=requestAnimationFrame(f);
  }
  function pindah(i){
    var a=s.l,ada=!!s.kata;if(a===i&&!ada)return;
    kosongkan();s.l=i;awalan=false;simpan("sctk_lorong",i+(ADM()?"a":"p"));gambar();if(lorongTg()&&Date.now()-TG.w>6e4)muatTunggu();
    if(a===i||diam())return;riak(i>a?.7:.3);
    /* lorong asal ikut terlihat selama berjalan, lalu disembunyikan lagi */
    var lama=[].slice.call(A.querySelectorAll('.rak[data-l="'+a+'"]')),m="translate3d("+(-(a+i)/2*G)+"px,0,-360px)";
    lama.forEach(function(e){e.classList.remove("sembunyi");});
    X.j.forEach(function(j,n){if(!j.animate){lama.forEach(function(e){e.classList.add("sembunyi");});return;}var an=j.animate([{transform:"translate3d("+(-a*G)+"px,0,0)"},{transform:m},{transform:"translate3d("+(-i*G)+"px,0,0)"}],{duration:900,easing:"cubic-bezier(.5,0,.2,1)"});if(!n)an.onfinish=an.oncancel=function(){if(s.l!==a)lama.forEach(function(e){e.classList.add("sembunyi");});};});
  }
  /** PC atau HP yang berat menggambar 3D: pantulan dimatikan sendiri (kecuali Gerak dipilih "hidup" oleh pemakai). */
  function ukurBerat(){
    if(diam()||H.classList.contains("ringan")||st("sctk_gerak")==="penuh")return;
    var a=[],t0=0,f=function(t){if(t0)a.push(t-t0);t0=t;if(D.hidden)return;if(a.length<45)return requestAnimationFrame(f);a.sort(function(x,y){return x-y;});if(a[22]>34){H.classList.add("ringan");simpan("sctk_ringan","1");X.j[1].innerHTML="";}};
    setTimeout(function(){requestAnimationFrame(f);},500);
  }

  /* ---------- tekan dan ketik ---------- */
  async function jalankan(aksi){
    if(!aksi||s.buka)return;if(aksi==="tutuphari")return pintu();var b=A.querySelector('main .dp[data-aksi="'+aksi+'"]'),k=b&&b.parentNode;
    s.buka=aksi;if(k)k.classList.add("buka");if(MENU[aksi])kabar("Membuka "+MENU[aksi].nama+"...",0);
    try{await buka(aksi,b);}catch(e){kabar("Gagal terhubung ke server. Periksa internet lalu coba lagi.",5000);}
    s.buka="";A.querySelectorAll(".bk.buka").forEach(function(e){e.classList.remove("buka");});if(/^Membuka/.test(PESAN)){PESAN="";pesan();}
    kepala();
  }
  function tombol(t){
    if(t==="tema"){var g=H.getAttribute("data-tema")==="gelap"?"terang":"gelap";H.setAttribute("data-tema",g);try{localStorage.setItem("sctk_tema",g);}catch(e){}kepala();}
    else if(t==="gerak"){var k=!diam();H.classList.toggle("reduce",k);if(!k&&H.classList.contains("ringan")){H.classList.remove("ringan");simpan("sctk_ringan","");}try{localStorage.setItem("sctk_gerak",k?"kurang":"penuh");}catch(e){}cam={x:0,y:0,tx:0,ty:0};awalan=false;gambar();}
    else if(t==="lama")ubPilih("lama");
    else if(t==="keluar"){TG={d:null,galat:"",muat:false,w:0,buka:""};keluar();kabar("Anda sudah keluar.",3000);}
    else if(t==="cari"){if(s.kata){kosongkan();awalan=false;gambar();}X.inp.focus();}
    else if(t==="kode")mintaKodeCari();
    else if(t==="ulang"){DT=null;cari();}
    else if(t==="kodetg")masukTg();
    else if(t==="angka"){ADA.galat="";pesan();angkaAdmin();}
    else if(t==="umum")umum();
    else if(t==="jelas")jelas();
    else if(t==="main"){var m=el("gm-buka");if(m)m.click();}
  }
  function pasang(){
    var x0=null,y0=0,geser=false,tk=null,sentuh=!!(W.matchMedia&&matchMedia("(hover:none)").matches);
    A.querySelector(".kpl img").onclick=A.querySelector(".kpl h1").onclick=ketukRahasia;
    A.addEventListener("click",function(e){
      var t=e.target,b;
      if(geser){geser=false;e.preventDefault();return;}
      if(t.classList.contains("lmb"))return tutup();
      if((b=t.closest("[data-lb=naik]")))return pintuNaik();
      if((b=t.closest("[data-aksiulang]"))){tutup();pintu();return;}
      if((b=t.closest("[data-salinhari]")))return salinTeks(teksHari(),b);
      if((b=t.closest("[data-salin]")))return salinTeks(el("ub-ta").value,b,el("ub-ta"));
      if((b=t.closest("[data-pesan]")))return pesanTg(b.getAttribute("data-pesan"),b);
      if((b=t.closest("[data-putus]"))){var dp=tgCari(b.getAttribute("data-putus"));TG.buka={id:dp.id,no:nomorDus(dp)};TG.w=0;setTimeout(tutup,60);return;}
      if((b=t.closest("[data-bukatg]"))){tutup();labelDus(b.getAttribute("data-bukatg"),true);return;}
      if((b=t.closest("[data-bukaorg]"))){tutup();labelOrang(b.getAttribute("data-bukaorg"));return;}
      if((b=t.closest("[data-lb]"))){tutup();if(b.getAttribute("data-lb")==="cari")jalankan("cari");return;}
      if((b=t.closest("[data-bukadus]"))){tutup();labelDus(b.getAttribute("data-bukadus"));return;}
      if((b=t.closest("[data-lepas]"))){DUSB.lepas(b.getAttribute("data-lepas"));tutup();awalan=false;gambar();kabar("BPB ini tidak dipantau lagi. Nomornya tetap bisa dicari.",4000);return;}
      if((b=t.closest("[data-taruh]"))){var dt=dusCari(b.getAttribute("data-taruh"));if(dt)DUSB.simpan({id:dt.id,nomor:dt.nomor,dept:dt.dept,d:dt,tetap:dt.st!=="jalan"});tutup();s.l=0;simpan("sctk_lorong","0"+(ADM()?"a":"p"));kosongkan();awalan=false;sorot(b.getAttribute("data-taruh"),"Dus ditaruh di rak perangkat ini.");return;}
      if((b=t.closest("[data-minta]"))){location.href="index.html?dari=utama&isi="+encodeURIComponent(b.getAttribute("data-minta")+":");return;}
      if((b=t.closest("[data-lbaksi]"))){var a=b.getAttribute("data-lbaksi");tutup();jalankan(a);return;}
      if((b=t.closest("[data-t]")))return tombol(b.getAttribute("data-t"));
      if((b=t.closest("[data-lr]")))return pindah(+b.getAttribute("data-lr"));
      if((b=t.closest("main .bk"))){b=b.querySelector(".dp");if(b.hasAttribute("data-brg"))labelBarang(b.getAttribute("data-brg"));else if(b.hasAttribute("data-dus"))labelDus(b.getAttribute("data-dus"));else if(b.hasAttribute("data-tg"))labelDus(b.getAttribute("data-tg"),true);else if(b.hasAttribute("data-org"))labelOrang(b.getAttribute("data-org"));else if(b.hasAttribute("data-ajak")){var aj=b.getAttribute("data-ajak");if(aj==="kode")masukTg();else if(aj==="muat")muatTunggu();}else if(b.hasAttribute("data-lagi")){if(b.getAttribute("data-lagi")==="tg")daftarTg();else daftarDus();}else jalankan(b.getAttribute("data-aksi"));}
    });
    function tunjuk(e){var b=e.target.closest&&e.target.closest("main .bk"),d=b&&b.querySelector("[data-aksi],[data-dus],[data-tg]");if(!PESAN&&!hp())pesan(d?d.getAttribute("data-aksi")||d.getAttribute("data-dus")||d.getAttribute("data-tg"):"");
      var c=e.target.closest&&e.target.closest("[data-tip]");if(c){var r=c.getBoundingClientRect();X.tip.textContent=c.getAttribute("data-tip");X.tip.hidden=false;var w=X.tip.offsetWidth;X.tip.style.left=px(Math.max(8,Math.min(s.w-w-8,r.left+r.width/2-w/2)));X.tip.style.top=px(Math.max(8,r.top-38));}else X.tip.hidden=true;}
    A.addEventListener("pointerover",tunjuk);A.addEventListener("focusin",tunjuk);A.addEventListener("focusout",function(){X.tip.hidden=true;});
    X.inp.addEventListener("focus",function(){if(st("sctk_kode"))muatBarang().catch(function(){});});   /* daftar barang disiapkan sebelum huruf pertama */
    X.inp.addEventListener("input",function(){s.kata=X.inp.value;PESAN="";awalan=false;clearTimeout(tk);tk=setTimeout(cari,st("sctk_kode")?120:350);if(!s.kata)cari();});
    X.inp.addEventListener("keydown",function(e){
      if(e.key==="Escape"&&s.kata){e.preventDefault();kosongkan();awalan=false;gambar();}
      else if(e.key==="Enter"){e.preventDefault();if(X.kode||(!st("sctk_kode")&&s.kata.trim().length>1))mintaKodeCari();else if(BR&&BR.q===s.kata.trim()){if(BR.dus&&BR.dus[0])labelDus(BR.dus[0].id);else if(BR.h[0])labelBarang(BR.h[0].key);}}});
    X.adg.addEventListener("pointermove",function(e){if(e.pointerType==="touch"||sentuh||(!e.movementX&&!e.movementY))return;var q=X.adg.getBoundingClientRect();cam.tx=(e.clientX-q.left)/q.width-.5;cam.ty=(e.clientY-q.top)/q.height-.5;putar();});
    X.adg.addEventListener("pointerdown",function(e){geser=false;riak(e.clientX/s.w);x0=e.pointerType==="touch"&&e.target!==X.inp?e.clientX:null;y0=e.clientY;});
    X.adg.addEventListener("pointerup",function(e){if(x0===null)return;var dx=e.clientX-x0,dy=e.clientY-y0;x0=null;if(Math.abs(dx)<60||Math.abs(dy)>45||s.kata)return;var i=s.l+(dx<0?1:-1);if(i>=0&&i<LR.length){geser=true;setTimeout(function(){geser=false;},350);pindah(i);}});
    X.adg.addEventListener("pointercancel",function(){x0=null;});
    D.addEventListener("keydown",function(e){if(!s.lembar)return;if(e.key==="Escape")tutup();else if(e.key==="Tab"){var F=[].filter.call(X.lmb.querySelectorAll("button,a[href],textarea"),function(f){return !f.disabled&&f.offsetParent!==null;}),a=F[0],z=F[F.length-1];if(e.shiftKey&&D.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&D.activeElement===z){e.preventDefault();a.focus();}}});
    var tu=0;W.addEventListener("resize",function(){clearTimeout(tu);tu=setTimeout(function(){if(innerWidth!==s.w||(innerWidth>960&&innerHeight!==s.h)){s.w=lebarHal();s.h=innerHeight;awalan=false;gambar();}},80);});
    /* kembali lewat tombol Back: halaman dari simpanan browser bisa basi (baru masuk admin, baru keluar) */
    D.addEventListener("visibilitychange",function(){if(!D.hidden&&Date.now()-dusW>6e4)muatDus();if(!D.hidden&&lorongTg()&&Date.now()-TG.w>6e4)muatTunggu();});
    W.addEventListener("pageshow",function(e){if(e.persisted){s.buka="";PESAN="";awal();}});
  }
  function sorot(id,t){SOROT=id;gambar();kabar(t,5000);setTimeout(function(){SOROT="";A.querySelectorAll(".dusb.buka").forEach(function(e){e.classList.remove("buka");});},2600);}
  function lebarHal(){return D.documentElement.clientWidth||innerWidth;}

  /* ---------- mulai ---------- */
  async function umumMuat(){try{var r=await api({action:"pengumuman"});PG=r&&r.ok&&r.data||[];var ad=PG.length?"1":"",ub=ad!==ambilL("sctk_ub_pgm");try{localStorage.setItem("sctk_ub_pgm",ad);}catch(e1){}if(ub&&hp()){awalan=false;gambar();}else papan();}catch(e){}}
  function awal(){
    if(!A){if(ambil("sctk_ringan"))H.classList.add("ringan");kerangka();ukurBerat();
      if(D.fonts&&D.fonts.load)Promise.all([D.fonts.load('700 40px "Barlow Condensed"'),D.fonts.load('600 16px "Barlow"')]).then(function(){UK={};var a=awalan;gambar();awalan=a;}).catch(function(){});
      riak(.3);setTimeout(function(){riak(.72);},420);setTimeout(function(){awalan=false;X.m.classList.remove("awal");X.cp.classList.remove("awal");},1900);}
    kosongkan();ADA={data:null,galat:"",muat:false};bacaMenu();
    var m=/^(\d)([ap])$/.exec(ambil("sctk_lorong")),adm=ADM();s.l=m&&(m[2]==="a")===adm&&+m[1]<LR.length?+m[1]:adm?LR.length-1:0;
    s.w=lebarHal();s.h=innerHeight;
    var dq="";try{dq=new URLSearchParams(location.search).get("dus")||"";if(dq)history.replaceState(null,"",location.pathname);}catch(e){}
    if(dq&&dusAda().some(function(d){return d.id===dq;})){s.l=0;sorot(dq,"Ini dus permintaan Anda. Tekan untuk melihat perjalanannya.");}else gambar();
    umumMuat();if(adm)angkaAdmin();muatDus();TG={d:null,galat:"",muat:false,w:0,buka:""};if(lorongTg()){gambar();muatTunggu();}
  }
  return {awal:awal,keadaan:s};
})();
