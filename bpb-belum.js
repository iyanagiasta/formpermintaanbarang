/* T253: unduh BPB yang belum diinput ke Accurate dari tab Accurate, sekali tekan tanpa mencentang dokumen.
   Mengikuti saringan di layar (Kesiapan, No PPBJ, tanggal, pencarian, bagian stok Accurate); tanpa saringan = semuanya, dibaca langsung dari server.
   T255: harga satuan FIFO, nilai bagian stok Accurate, dan dasar harganya (r.harga, sejajar dengan baris; server lama tidak mengirimnya), ditambah lembar Keterangan.
   Lembar: Siap diinput, Tertahan, Total per PPBJ. Lembar yang kosong tidak dibuat. Memakai api(), toast(), NB, PA, PAF, paTampil(), bfBuatXlsx(), bfSimpanBerkas() milik admin.html. */
var BBU=(function(){
  var DASAR=["Kode Barang","Nama Barang","Satuan","Jumlah","Sumber Stok","No BPB","No PPBJ"],GUD="Kode di Gudang";
  var KS=DASAR.concat(["Nama Proyek","Keterangan"]),KT=DASAR.concat(["Alasan Tertahan","Departemen Peminta","Nama Peminta","Tanggal Minta","Keperluan","Hari Sejak Keluar","Keterangan"]),KP=["No PPBJ","Nama Proyek","Kode Barang","Nama Barang","Satuan","Jumlah","Sumber Stok","No BPB (jumlah)"];
  var KH=["Harga Satuan (FIFO)","Nilai (stok Accurate)","Dasar Harga"],KN=["Nilai (stok Accurate)","Catatan Nilai"];
  /** Menyisipkan kolom harga sesudah kolom ke-n, pada judul dan setiap baris. */
  function sisip(L,n,x){return L.slice(0,n).concat(x,L.slice(n));}
  function geser(o,n,tambah){var b={};Object.keys(o).forEach(function(k){b[+k<n?k:+k+tambah]=o[k];});return b;}
  function idTgl(t){return String(t||"").split("-").reverse().join("/");}
  function ketHarga(H){return [["Hal","Penjelasan"],
    ["Data Accurate sampai",H.sampai?idTgl(H.sampai):"Belum ada data Accurate yang diunggah"],
    ["Harga Satuan (FIFO)","Pembelian yang paling dulu masuk dan belum habis dipakai lebih dulu, sama dengan cara Accurate menilai IA. Bila memakai dua harga beli, yang tertulis rata-ratanya; rinciannya di Dasar Harga."],
    ["Nilai (stok Accurate)","Hanya bagian yang keluar dari stok Accurate, supaya cocok dengan IA. Bagian Moka, Bekas, dan di luar stok tidak dihitung."],
    ["Perkiraan",(H.kira?H.kira+" baris. ":"Tidak ada. ")+"Barang masuknya belum ada di data Accurate yang diunggah, jadi memakai harga PO atau harga beli terakhir. Unggah ulang Mutasi per Gudang, Receive Item, PO Detail, dan Penyesuaian Stok untuk melengkapinya."],
    ["Bisa sedikit berbeda dengan IA","Harga di IA bergantung pada urutan IA diinput. Hitungan ini memakai urutan tanggal barang keluar."]];}
  function disaring(){return !!(PAF.tahan||PAF.ppbj||PAF.dari||PAF.sampai||PAF.q.trim()||PAF.acc);}
  function daftar(){return paTampil(Object.assign({},PAF,{status:"Belum",jenis:"Barang Keluar"}));}
  /** Kolom terakhir (kode gudang) hanya ditulis bila ada kode yang berbeda dengan Accurate. */
  function lembar(nama,judul,rows,o){var beda=rows.some(function(x){return x[x.length-1];});return {n:nama,o:o,rows:[beda?judul.concat(GUD):judul].concat(rows.map(function(x){return beda?x:x.slice(0,-1);}))};}
  function tombol(){return '<button class="gh" id="pabb" title="Excel berisi kode, nama, satuan, jumlah, harga FIFO, No BPB, dan No PPBJ. Mengikuti saringan di layar, tidak perlu mencentang dokumen.">Unduh BPB belum diinput ('+daftar().length+')</button>';}
  async function unduh(btn){
    var q=document.getElementById("paq");if(q&&q.value!==PAF.q){PAF.q=q.value;drawAccurate();btn=document.getElementById("pabb");}
    var sar=disaring(),b={action:"adminBpbBelumUnduh"};
    if(sar){b.keys=daftar().map(function(x){return x.key;});if(!b.keys.length){toast("Tidak ada BPB belum diinput yang cocok dengan saringan.",true);return;}}
    var t=btn.textContent;btn.disabled=true;btn.textContent="Menyiapkan...";
    try{
      var r=await api(b);
      if(!r.ok){toast(/tidak dikenal|unknown/i.test(r.msg||"")?"Server belum diperbarui (perlu Code.gs T253).":r.msg||"Gagal.",true);return;}
      if(!r.siap.length&&!r.tahan.length){toast("Tidak ada BPB yang belum diinput"+(sar?" pada saringan ini. Tekan Segarkan untuk memuat ulang daftar.":"."),!!sar);return;}
      var L=[],H=r.harga,ks=KS,kt=KT,kp=KP,siap=r.siap,tahan=r.tahan,total=r.total,oS={lebar:{0:24,1:40,4:26,5:18,6:20,7:38,8:44}},oT={bungkus:[11],lebar:{0:24,1:40,4:26,5:18,6:20,7:38,8:20,9:24,10:14,11:46,12:18,13:44}},oP={bungkus:[7],lebar:{0:20,1:38,2:24,3:40,6:26,7:38}};
      if(H){
        ks=sisip(KS,5,KH);kt=sisip(KT,5,KH);kp=sisip(KP,7,KN);siap=siap.map(function(x,i){return sisip(x,5,H.siap[i]);});tahan=tahan.map(function(x,i){return sisip(x,5,H.tahan[i]);});total=total.map(function(x,i){return sisip(x,7,H.total[i]);});
        [oS,oT].forEach(function(o){o.lebar=Object.assign(geser(o.lebar,5,3),{5:20,6:22,7:44});o.uang={5:2,6:1};});oT.bungkus=[14];oP.lebar=Object.assign(geser(oP.lebar,7,2),{7:22,8:34});oP.bungkus=[9];oP.uang={7:1};
      }
      if(siap.length)L.push(lembar("Siap diinput",ks,siap,oS));
      if(tahan.length)L.push(lembar("Tertahan",kt,tahan,oT));
      if(total.length)L.push({n:"Total per PPBJ",rows:[kp].concat(total),o:oP});
      if(H)L.push({n:"Keterangan",rows:ketHarga(H),o:{bungkus:[1],lebar:{0:32,1:100}}});
      var u=await bfBuatXlsx(L);
      bfSimpanBerkas(u,NB.buat("xlsx","BPB Belum Diinput Accurate",PAF.tahan==="siap"?"Siap Diinput":PAF.tahan==="tahan"?"Tertahan":"",PAF.ppbj&&PAF.ppbj!=="__kosong"?PAF.ppbj:"",NB.periode(PAF.dari,PAF.sampai)),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      toast("Excel siap: "+r.nSiap+" BPB siap diinput, "+r.nTahan+" tertahan"+(r.nLintas?", "+r.nLintas+" di antaranya lintas bulan (paling atas)":"")+"."+(H?" Harga FIFO dari data Accurate sampai "+(idTgl(H.sampai)||"-")+(H.kira?", "+H.kira+" baris masih perkiraan":"")+".":" Harga belum ikut (perlu Code.gs T255).")+(sar?" Mengikuti saringan di layar.":""));
    }catch(e){toast("Gagal mengunduh: "+(e&&e.message?e.message:"tidak terhubung ke server")+".",true);}
    finally{btn.disabled=false;btn.textContent=t;}
  }
  function pasang(){var b=document.getElementById("pabb");if(!b)return;b.onclick=function(){unduh(this);};
    b.onmousedown=function(e){e.preventDefault();};}   /* kotak cari tidak kehilangan fokus dulu: layar tidak digambar ulang sebelum tombol tertekan */
  return {tombol:tombol,pasang:pasang};
})();
