/* T251: unduh Mutasi per sumber stok (Moka atau Accurate) dari tab Mutasi, tampilan lama dan baru.
   Lembar Ringkasan = satu baris per barang beserta barang keluar ke BPB mana saja; lembar Rincian = satu baris per transaksi.
   Hanya mengikuti masa (Dari, Sampai), bukan saringan lain, supaya Awal dan Akhir tetap benar. Memakai api(), toast(), NB, bfBuatXlsx(), bfSimpanBerkas() milik admin.html. */
var MSB=(function(){
  var KR=["Kode","Nama Barang","Awal","Masuk","Keluar","Akhir","Keluar ke mana"],KD=["Tanggal","Kode","Nama Barang","Jenis","Masuk","Keluar","Saldo","No BPB/Dokumen","Proyek","No PPBJ","Departemen","Keterangan"];
  async function unduh(sumber,dari,sampai,btn){
    if(dari&&sampai&&dari>sampai){toast("Tanggal Dari lebih akhir daripada Sampai.",true);return;}
    var t=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent="Menyiapkan...";}
    try{
      var r=await api({action:"adminMutasiSumberUnduh",sumber:sumber,dari:dari||"",sampai:sampai||""});
      if(!r.ok){toast(/tidak dikenal|unknown/i.test(r.msg||"")?"Server belum diperbarui (perlu Code.gs T251).":r.msg||"Gagal.",true);return;}
      if(!r.ring.length){toast("Tidak ada mutasi stok "+sumber+" pada masa ini.",true);return;}
      var tak=r.ring.some(function(x){return x[7]!==0;});
      var R=[tak?KR.concat("Selisih tak terjelaskan"):KR].concat(r.ring.map(function(x){return tak?x:x.slice(0,7);})),D=[KD].concat(r.rinci);
      var u=await bfBuatXlsx([{n:"Ringkasan",rows:R,o:{bungkus:[1,6],lebar:{1:38,6:70}}},{n:"Rincian",rows:D,o:{lebar:{0:17,2:38,8:38,11:44}}}]);
      bfSimpanBerkas(u,NB.buat("xlsx","Mutasi Stok "+sumber,NB.periode(r.dari,r.sampai)),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      toast("Mutasi stok "+sumber+" siap: "+r.ring.length+" barang, "+r.rinci.length+" transaksi."+(tak?" Ada saldo yang tidak dijelaskan transaksi, lihat kolom terakhir.":""));
    }catch(e){toast("Gagal mengunduh: "+(e&&e.message?e.message:"tidak terhubung ke server")+".",true);}
    finally{if(btn){btn.disabled=false;btn.textContent=t;}}
  }
  return {unduh:unduh};
})();
