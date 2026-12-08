/* Tambahan 198: Unduh Excel material buffer (tab Buffer Paket).
   - BFU.satu(i)  : satu paket (sheet paket + Keterangan)
   - BFU.semua()  : semua paket (Ringkasan, Semua paket, satu sheet per paket, Keterangan)
   - BFU.edit()   : file ringkas yang bisa diedit di Excel lalu diimpor lewat tombol "Impor dari Excel" (hanya paket aktif).
   Memakai data yang sudah dimuat tab Buffer (BF.d), tanpa memanggil server. Status barang = status gabungan semua paket aktif (sama seperti tab Buffer). */
var BFU=(function(){
  var KET_STATUS="Dihitung gabungan semua paket AKTIF yang memakai barang itu, sama seperti di tab Buffer (Aman, Menipis, Kurang, Habis). Barang pada paket nonaktif yang tidak dipakai paket aktif tidak punya status.";
  function K(s){return String(s==null?"":s).trim().toUpperCase();}
  function p2(n){return String(n).padStart(2,"0");}
  function tgl(){var d=new Date();return d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate());}
  function nmFile(s){return String(s).replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,"-").replace(/\s+/g," ").trim().replace(/^[.\-\s]+|[.\-\s]+$/g,"").slice(0,60)||"paket";}
  function peta(){var m={};((window.BF&&BF.d&&BF.d.barang)||[]).forEach(function(b){m[K(b.kode)]=b;});return m;}
  var HEAD=["Kode Barang","Nama Barang","Satuan","Qty per set","Set buffer","Buffer total","Stok bebas","Stok fisik","Status","Juga dipakai paket"];
  function status(p,it,b){if(it.ada===false)return "Kode tidak ada di sheet Barang";if(b)return b.status||"";return p.aktif?"":"Paket nonaktif";}
  function baris(p,it,M){
    var b=M[K(it.kode)],ada=it.ada!==false;
    var lain=b?(b.paket||[]).map(function(x){return x.nama;}).filter(function(n){return n!==p.nama;}).join(", "):"";
    return [it.kode,it.nama||"",it.satuan||"",it.qty,p.set,it.butuh,ada?it.bebas:"",ada?it.fisik:"",status(p,it,b),lain];
  }
  function bawah(p,M){return p.items.filter(function(it){var b=M[K(it.kode)];return b&&(b.status==="Kurang"||b.status==="Habis");}).length;}
  function ringkasan(P,M){
    var r=[["Paket","Aktif","Set buffer","Jenis barang","Unit per set","Bisa dipenuhi (set)","Barang penghambat","Barang di bawah buffer","Diubah","Oleh"]];
    P.forEach(function(p){
      var ok=p.aktif&&p.bisaSet<p.set;
      r.push([p.nama,p.aktif?"Ya":"Tidak",p.set,p.jenis,p.unit,p.aktif?p.bisaSet:"",p.aktif?(ok?(p.bottleneck||""):"-"):"Paket nonaktif",p.aktif?bawah(p,M):"",p.diubah||"",p.oleh||""]);
    });
    return r;
  }
  function keterangan(){
    return [["Keterangan"],["Diunduh",new Date().toLocaleString("id-ID")],
      ["Buffer total","Qty per set x set buffer, untuk paket ini saja. Buffer barang yang dipakai beberapa paket dijumlahkan di tab Buffer."],
      ["Stok bebas","Stok Moka + Accurate dikurangi alokasi proyek dan permintaan berjalan. Stok Bekas tidak dihitung."],
      ["Stok fisik","Stok yang tercatat (Moka + Accurate, tanpa Stok Bekas), sebelum dikurangi alokasi dan permintaan berjalan."],
      ["Status",KET_STATUS],
      ["Bisa dipenuhi (set)","Berapa set paket yang masih bisa dipenuhi stok bebas setelah kebutuhan semua proyek aktif, dibatasi barang yang paling sedikit (Barang penghambat)."],
      ["Juga dipakai paket","Paket aktif lain yang memakai barang yang sama. Stok barang itu dibagi untuk semua paket tersebut."]];
  }
  function simpan(nama,lembar,jumlah,teks){
    var f=window.bfBuatXlsx&&window.bfSimpanBerkas;
    var ok=function(){toast(teks);};
    if(f){
      return bfBuatXlsx(lembar).then(function(u){bfSimpanBerkas(u,nama,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");ok();}).catch(function(e){
        if(typeof unduhBanyak==="function"&&unduhBanyak(nama,lembar.map(function(l){return {n:l.n,rows:l.rows};})))toast(teks+" (tanpa gaya header: "+(e&&e.message?e.message:e)+")");
        else toast("Gagal membuat Excel: "+(e&&e.message?e.message:e),true);
      });
    }
    if(typeof unduhBanyak==="function"&&unduhBanyak(nama,lembar.map(function(l){return {n:l.n,rows:l.rows};})))ok();
  }
  function nb(a,b,c){return window.NB&&NB.buat?NB.buat("xlsx",a,b,c):nmFile([a,b,c].filter(Boolean).join(" - "))+".xlsx";}
  function paket(){return (window.BF&&BF.d&&BF.d.paket)||[];}
  function satu(i){
    var p=paket()[i];if(!p){toast("Paket tidak ditemukan. Muat ulang tab Buffer.",true);return;}
    if(!p.items.length){toast("Paket ini belum berisi barang.",true);return;}
    var M=peta(),rows=[HEAD].concat(p.items.map(function(it){return baris(p,it,M);}));
    return simpan(nb("Material Buffer",p.nama),[{n:p.nama,rows:rows},{n:"Keterangan",rows:keterangan()}],p.items.length,"Excel paket "+p.nama+" siap: "+p.items.length+" barang.");
  }
  function semua(){
    var P=paket();if(!P.length){toast("Belum ada paket buffer.",true);return;}
    var M=peta(),gab=[["Paket","Aktif"].concat(HEAD)],n=0;
    P.forEach(function(p){p.items.forEach(function(it){gab.push([p.nama,p.aktif?"Ya":"Tidak"].concat(baris(p,it,M)));n++;});});
    var lembar=[{n:"Ringkasan",rows:ringkasan(P,M)},{n:"Semua paket",rows:gab}];
    P.forEach(function(p){if(p.items.length)lembar.push({n:p.nama,rows:[HEAD].concat(p.items.map(function(it){return baris(p,it,M);}))});});
    lembar.push({n:"Keterangan",rows:keterangan()});
    return simpan(nb("Material Buffer","Semua Paket"),lembar,n,"Excel semua paket siap: "+P.length+" paket, "+n+" baris barang.");
  }
  /** Susunan yang dibaca tombol "Impor dari Excel": blok "Kebutuhan <paket>", sel "... dikali N set", lalu Kode | Nama | Satuan | Qty. Hanya sheet pertama yang dibaca. */
  function barisEdit(P){
    var r=[["Petunjuk","Edit qty atau barang di Excel, lalu impor lewat tombol Impor dari Excel di tab Buffer. Paket yang namanya sama akan DITIMPA dan menjadi Aktif. Hanya paket aktif yang ada di file ini. Jangan urutkan, saring, atau ubah judul blok."],[]];
    P.forEach(function(p){
      if(!p.aktif||!p.items.length)return;
      r.push(["Kebutuhan "+p.nama,"","","Kebutuhan "+p.nama+" dikali "+p.set+" set"]);
      r.push(["Kode Barang","Nama Barang","Satuan","Qty"]);
      p.items.forEach(function(it){r.push([it.kode,it.nama||"",it.satuan||"",it.qty]);});
      r.push([]);
    });
    return r;
  }
  function edit(){
    var P=paket().filter(function(p){return p.aktif&&p.items.length;});
    if(!P.length){toast("Tidak ada paket aktif berisi barang.",true);return;}
    var n=P.reduce(function(s,p){return s+p.items.length;},0);
    return simpan(nb("Paket Buffer","Untuk Diedit"),[{n:"Format impor",rows:barisEdit(paket())}],n,"Excel untuk diedit siap: "+P.length+" paket aktif, "+n+" barang. Setelah diedit, impor lewat tombol Impor dari Excel.");
  }
  return {satu:satu,semua:semua,edit:edit,_barisEdit:barisEdit,_ringkasan:ringkasan,_baris:baris,_peta:peta};
})();
