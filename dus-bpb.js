/* T232: dus BPB yang disimpan di perangkat ini (modul DUSB). Dipakai form Permintaan (index.html) untuk menyimpan dan Halaman Utama (utama-baru.js) untuk menampilkan.
   Kode pegawai dipakai bersama, jadi dus dikenali dari PERANGKAT pengirim, bukan dari orangnya. Yang disimpan: ID dan nomor BPB, departemen, dan status terakhir dari server.
   Tidak menyimpan nama pemohon, No PPBJ, alasan, atau barang. */
var DUSB=(function(){
  "use strict";
  var K="sctk_dus",KM="sctk_dus_mati",MAKS=12,HILANG=3*864e5,TUA=90*864e5;   /* HILANG: dus selesai atau ditolak hilang sesudah 3 hari (Iyan, 25 Des 2026) */
  function baca(){try{var a=JSON.parse(localStorage.getItem(K)||"[]");return Array.isArray(a)?a.filter(function(x){return x&&/^PB-[\w-]{6,40}$/.test(x.id);}):[];}catch(e){return [];}}
  function tulis(a){try{localStorage.setItem(K,JSON.stringify(a.slice(0,MAKS)));}catch(e){}}
  function habis(x){var d=x.d,n=Date.now();if(d&&d.st!=="jalan"&&!x.tetap)return n-(d.akhir||d.kirim||x.t||0)>HILANG;return n-(x.t||0)>TUA;}
  /** Menyimpan satu dus. d = status dari server (boleh kosong: baru dikirim). tetap = ditaruh sendiri lewat pencarian. */
  function simpan(o){
    if(!o||!/^PB-[\w-]{6,40}$/.test(o.id||""))return false;
    var a=baca().filter(function(x){return x.id!==o.id&&!habis(x);});
    a.unshift({id:o.id,nomor:String(o.nomor||""),dept:String(o.dept||""),t:o.t||Date.now(),d:o.d||null,tetap:o.tetap?1:0});tulis(a);return true;
  }
  function lepas(id){tulis(baca().filter(function(x){return x.id!==id;}));}
  /** Dus yang tampil: yang masih berjalan dulu, lalu yang terbaru. Yang belum pernah dibaca server dianggap menunggu PIC (baru dikirim). */
  function daftar(){
    return baca().filter(function(x){return !habis(x);}).map(function(x){return x.d||{id:x.id,nomor:x.nomor,dept:x.dept,kirim:x.t,st:"jalan",sejak:x.t,akhir:0,tahap:["PIC","Atasan","Staff Gudang","Manager Gudang"].map(function(p,i){return {peran:p,nama:"",w:0,k:i?"belum":"tunggu"};})};})
      .sort(function(a,b){return (a.st==="jalan"?0:1)-(b.st==="jalan"?0:1)||b.kirim-a.kirim;});
  }
  /** Memasukkan jawaban server. Mengembalikan {id:[tahap yang baru distempel]} sejak terakhir dilihat di perangkat ini. */
  function segar(data){
    var m={},baru={};(data||[]).forEach(function(d){m[d.id]=d;});
    tulis(baca().filter(function(x){return m[x.id]||Date.now()-(x.t||0)<3e5;}).map(function(x){
      var d=m[x.id];if(!d)return x;var l=x.d;
      if(l&&l.tahap)d.tahap.forEach(function(t,i){if((t.k==="ok"||t.k==="tolak")&&l.tahap[i]&&l.tahap[i].k!==t.k)(baru[x.id]=baru[x.id]||[]).push(i);});
      x.d=d;x.nomor=d.nomor;x.dept=d.dept;return x;}).filter(function(x){return !habis(x);}));
    return baru;
  }
  function ada(id){return baca().some(function(x){return x.id===id;});}
  /* server belum memuat aksi bpbDusBaca (Code.gs lama): jangan bertanya lagi selama satu jam, dan jangan menampilkan status yang tidak diketahui */
  function mati(v){try{if(v!==undefined){if(v)localStorage.setItem(KM,String(Date.now()));else localStorage.removeItem(KM);}return Date.now()-Number(localStorage.getItem(KM)||0)<36e5;}catch(e){return false;}}
  return {simpan:simpan,lepas:lepas,daftar:daftar,segar:segar,ada:ada,mati:mati,HILANG:HILANG};
})();
