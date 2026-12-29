/* T250: tombol "Barang sudah kembali" untuk BPB yang ditolak setelah barang keluar (admin; Pantauan BPB dan Daftar Kerja).
   TKB.buka(id, selesai): pratinjau per sumber, lalu simpan. TKB.urungkan(idRiwayat, doc, selesai). Stok tidak pernah kembali sendiri saat BPB ditolak.
   Memakai api(), toast(), esc() milik admin.html. */
var TKB=(function(){
  var SB=[["bekas","Bekas"],["moka","Moka"],["accurate","Accurate"]];
  function f(n){return String(Math.round(Number(n)*1000)/1000).replace(".",",");}
  function kotak(){var o=document.getElementById("tkbmod");if(!o){o=document.createElement("div");o.id="tkbmod";o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:10px";o.innerHTML='<div class="card" role="dialog" aria-modal="true" aria-label="Barang sudah kembali" style="max-width:640px;width:100%;max-height:92vh;overflow:auto;margin:0"></div>';document.body.appendChild(o);o.onclick=function(e){if(e.target===o)tutup();};}return o.firstChild;}
  function tutup(){var o=document.getElementById("tkbmod");if(o)o.remove();}
  function catat(L,g){return L.map(function(t){return '<div class="note" style="border-left:3px solid var('+g+');padding-left:8px;margin:8px 0">'+esc(t)+'</div>';}).join("");}
  async function buka(id,selesai){
    var k=kotak();k.innerHTML='<div class="note">Memeriksa barang yang masih tercatat keluar...</div>';
    var r;try{r=await api({action:"adminTolakKembaliCek",id:id});}catch(e){r={ok:false,msg:"Gagal terhubung ke server."};}
    if(!document.getElementById("tkbmod"))return;
    if(!r.ok){tutup();toast(/tidak dikenal|unknown/i.test(r.msg||"")?"Server belum diperbarui (perlu Code.gs T250).":r.msg||"Gagal.",true);return;}
    var pakai=SB.filter(function(s){return r.total[s[0]]>0;}),luar=r.total.lain>0,kol=pakai.map(function(s){return s;});if(luar)kol.push(["lain","Di luar stok"]);
    k.innerHTML='<b>Barang '+esc(r.doc)+' sudah kembali</b><div class="note">Pastikan semua barang di bawah ini sudah ada di gudang. Bila baru sebagian yang kembali, pakai Pengembalian Barang.</div>'+
      '<div class="tw"><table><thead><tr><th>Barang</th>'+kol.map(function(s){return '<th>'+s[1]+'</th>';}).join("")+'</tr></thead><tbody>'+r.items.map(function(x){
        return '<tr><td data-l="Barang"><b>'+esc(x.nama)+'</b><small>'+esc(x.kode)+'</small>'+(x.kembali>0?'<small>'+f(x.kembali)+' dari '+f(x.semula)+' sudah kembali lewat Pengembalian Barang</small>':'')+'</td>'+kol.map(function(s){return '<td data-l="'+s[1]+'">'+(x[s[0]]>0?'<b>'+f(x[s[0]])+'</b> '+esc(x.satuan||""):'-')+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>'+
      '<div class="note">Kembali ke stok: '+(pakai.length?pakai.map(function(s){return '<b>'+s[1]+' '+f(r.total[s[0]])+'</b>';}).join(", "):"tidak ada")+'. Qty BPB menjadi 0 dan tercatat di Mutasi.</div>'+
      catat(r.info||[],"--line")+catat(r.warn||[],"--ambt,#b8760a")+
      '<div class="bar"><button class="gh" id="tkb-x">Batal</button><button class="sv" id="tkb-ok">Simpan, barang sudah kembali</button></div>';
    k.querySelector("#tkb-x").onclick=tutup;
    k.querySelector("#tkb-ok").onclick=async function(){
      var b=this;b.disabled=true;b.textContent="Menyimpan...";var h;
      try{h=await api({action:"adminTolakKembaliSimpan",id:id,sisa:r.total.semua});}catch(e){tutup();toast("Jawaban server tidak diterima. Muat ulang daftar untuk melihat apakah sudah tersimpan.",true);return;}
      if(!h.ok&&h.berubah){toast(h.msg,true);buka(id,selesai);return;}
      tutup();toast(h.msg||(h.ok?"Tersimpan.":"Gagal."),!h.ok);if(selesai)selesai();
    };
    k.querySelector("#tkb-ok").focus();
  }
  async function urungkan(rid,doc,selesai){
    if(!confirm("Urungkan? Barang "+doc+" tercatat keluar lagi dan stok berkurang seperti sebelumnya."))return;
    var r;try{r=await api({action:"adminUbahUrungkan",id:rid});}catch(e){r={ok:false,msg:"Gagal terhubung ke server."};}
    toast(r.msg||(r.ok?"Diurungkan.":"Gagal."),!r.ok);if(r.ok&&selesai)selesai();
  }
  /* Daftar Kerja: tombol di tiap baris tabel. i = isi satu pekerjaan dari server (i.aksi.id sejajar dengan i.rows). */
  function pasangKerja(kartu,i,selesai){
    var hd=kartu.querySelector("thead tr");if(!hd)return;hd.appendChild(document.createElement("th"));
    [].forEach.call(kartu.querySelectorAll("tbody tr"),function(tr,n){var id=i.aksi.id[n];if(!id)return;var td=document.createElement("td"),b=document.createElement("button");b.className="sv noprint";b.type="button";b.textContent="Barang sudah kembali";b.setAttribute("data-tkb",id);b.onclick=function(){buka(id,selesai);};td.appendChild(b);tr.appendChild(td);});
  }
  return {buka:buka,urungkan:urungkan,pasangKerja:pasangKerja};
})();
