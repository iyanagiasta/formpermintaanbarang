/* T253: unduh BPB yang belum diinput ke Accurate dari tab Accurate, sekali tekan tanpa mencentang dokumen.
   Mengikuti saringan di layar (Kesiapan, No PPBJ, tanggal, pencarian, bagian stok Accurate); tanpa saringan = semuanya, dibaca langsung dari server.
   Lembar: Siap diinput, Tertahan, Total per PPBJ. Lembar yang kosong tidak dibuat. Memakai api(), toast(), NB, PA, PAF, paTampil(), bfBuatXlsx(), bfSimpanBerkas() milik admin.html. */
var BBU=(function(){
  var DASAR=["Kode Barang","Nama Barang","Satuan","Jumlah","Sumber Stok","No BPB","No PPBJ"],GUD="Kode di Gudang";
  var KS=DASAR.concat(["Nama Proyek","Keterangan"]),KT=DASAR.concat(["Alasan Tertahan","Departemen Peminta","Nama Peminta","Tanggal Minta","Keperluan","Hari Sejak Keluar","Keterangan"]),KP=["No PPBJ","Nama Proyek","Kode Barang","Nama Barang","Satuan","Jumlah","Sumber Stok","No BPB (jumlah)"];
  function disaring(){return !!(PAF.tahan||PAF.ppbj||PAF.dari||PAF.sampai||PAF.q.trim()||PAF.acc);}
  function daftar(){return paTampil(Object.assign({},PAF,{status:"Belum",jenis:"Barang Keluar"}));}
  /** Kolom terakhir (kode gudang) hanya ditulis bila ada kode yang berbeda dengan Accurate. */
  function lembar(nama,judul,rows,o){var beda=rows.some(function(x){return x[x.length-1];});return {n:nama,o:o,rows:[beda?judul.concat(GUD):judul].concat(rows.map(function(x){return beda?x:x.slice(0,-1);}))};}
  function tombol(){return '<button class="gh" id="pabb" title="Excel berisi kode, nama, satuan, jumlah, No BPB, dan No PPBJ. Mengikuti saringan di layar, tidak perlu mencentang dokumen.">Unduh BPB belum diinput ('+daftar().length+')</button>';}
  async function unduh(btn){
    var q=document.getElementById("paq");if(q&&q.value!==PAF.q){PAF.q=q.value;drawAccurate();btn=document.getElementById("pabb");}
    var sar=disaring(),b={action:"adminBpbBelumUnduh"};
    if(sar){b.keys=daftar().map(function(x){return x.key;});if(!b.keys.length){toast("Tidak ada BPB belum diinput yang cocok dengan saringan.",true);return;}}
    var t=btn.textContent;btn.disabled=true;btn.textContent="Menyiapkan...";
    try{
      var r=await api(b);
      if(!r.ok){toast(/tidak dikenal|unknown/i.test(r.msg||"")?"Server belum diperbarui (perlu Code.gs T253).":r.msg||"Gagal.",true);return;}
      if(!r.siap.length&&!r.tahan.length){toast("Tidak ada BPB yang belum diinput"+(sar?" pada saringan ini. Tekan Segarkan untuk memuat ulang daftar.":"."),!!sar);return;}
      var L=[];
      if(r.siap.length)L.push(lembar("Siap diinput",KS,r.siap,{lebar:{0:24,1:40,4:26,5:18,6:20,7:38,8:44}}));
      if(r.tahan.length)L.push(lembar("Tertahan",KT,r.tahan,{bungkus:[11],lebar:{0:24,1:40,4:26,5:18,6:20,7:38,8:20,9:24,10:14,11:46,12:18,13:44}}));
      if(r.total.length)L.push({n:"Total per PPBJ",rows:[KP].concat(r.total),o:{bungkus:[7],lebar:{0:20,1:38,2:24,3:40,6:26,7:38}}});
      var u=await bfBuatXlsx(L);
      bfSimpanBerkas(u,NB.buat("xlsx","BPB Belum Diinput Accurate",PAF.tahan==="siap"?"Siap Diinput":PAF.tahan==="tahan"?"Tertahan":"",PAF.ppbj&&PAF.ppbj!=="__kosong"?PAF.ppbj:"",NB.periode(PAF.dari,PAF.sampai)),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      toast("Excel siap: "+r.nSiap+" BPB siap diinput, "+r.nTahan+" tertahan"+(r.nLintas?", "+r.nLintas+" di antaranya lintas bulan (paling atas)":"")+"."+(sar?" Mengikuti saringan di layar.":""));
    }catch(e){toast("Gagal mengunduh: "+(e&&e.message?e.message:"tidak terhubung ke server")+".",true);}
    finally{btn.disabled=false;btn.textContent=t;}
  }
  function pasang(){var b=document.getElementById("pabb");if(!b)return;b.onclick=function(){unduh(this);};
    b.onmousedown=function(e){e.preventDefault();};}   /* kotak cari tidak kehilangan fokus dulu: layar tidak digambar ulang sebelum tombol tertekan */
  return {tombol:tombol,pasang:pasang};
})();
