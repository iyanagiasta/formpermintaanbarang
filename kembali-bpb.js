/* T245: pengembalian sisa proyek mengurangi qty BPB.
   KBPB.pratinjau: layar sebelum Terima disimpan (BPB mana yang berkurang, admin bisa memilih BPB lain).
   KBPB.panel / KBPB.pasang: daftar periksa BPB lama dan peringatan PDF lama di tab Accurate. Memakai api(), toast(), esc(), fmtN(), loadAccurate() milik admin.html. */
var KBPB=(function(){
  var GR='class="note" style="border-left:3px solid var(--ambt,#b8760a);padding-left:8px"';
  function kalimat(a,nama){return '<b>'+esc(a.doc)+'</b>: '+esc(nama)+' '+(a.cara==="Kurang"?fmtN(a.dari)+' menjadi <b>'+fmtN(a.ke)+'</b>':'tetap <b>'+fmtN(a.dari)+'</b>, IA sudah dibuat sehingga BPK diinput sendiri');}
  /* card = kartu dokumen, body = {id, items}; simpan(bpb) dipanggil saat admin menekan Simpan. Mengembalikan false bila server lama belum mengenal pratinjau. */
  async function pratinjau(card,body,simpan){
    var lama=card.querySelector(".kbpb"),pil={};if(lama)lama.remove();
    var el=document.createElement("div");el.className="kbpb";el.style.cssText="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:9px";
    var fr=card.querySelector("[data-kt]").closest(".fr");card.insertBefore(el,fr);fr.style.display="none";
    function tutup(){el.remove();fr.style.display="";}
    function kirimPil(){return Object.keys(pil).map(function(no){return {no:Number(no),doc:pil[no].doc,qty:pil[no].qty};});}
    async function muat(){
      el.innerHTML='<div class="note" style="margin:0">Memeriksa BPB yang akan dikurangi...</div>';
      var r;try{r=await api(Object.assign({action:"adminKembaliPratinjau",bpb:kirimPil()},body));}catch(e){toast("Gagal terhubung ke server.",true);tutup();return true;}
      if(!r.ok){if(/tidak dikenal|unknown/i.test(r.msg||"")){tutup();return false;}toast(r.msg||"Gagal.",true);if(Object.keys(pil).length){pil={};return muat();}tutup();return true;}
      gambar(r);return true;
    }
    function gambar(r){
      el.innerHTML='<b>Qty BPB sesudah barang diterima</b>'+(r.baris||[]).map(function(b){
        var op='<option value="">Otomatis (belum diinput dulu, terbaru dulu)</option>'+b.kandidat.map(function(c){return '<option value="'+esc(c.doc)+'"'+(pil[b.no]&&pil[b.no].doc===c.doc?" selected":"")+'>'+esc(c.doc)+' · '+esc(c.tgl)+' · tersedia '+fmtN(c.maks)+(c.sudah?" · IA sudah dibuat":"")+'</option>';}).join("");
        return '<div style="margin-top:8px">'+b.alok.map(function(a){return '<div>'+kalimat(a,b.nama)+'</div>';}).join("")+
          (b.sisa>0?'<div>'+(b.alok.length?fmtN(b.sisa)+' sisanya':esc(b.nama)+' '+fmtN(b.q))+': tidak ada BPB yang cocok, diinput sendiri lewat BPK</div>':"")+
          (b.kandidat.length>1?'<label class="fl" style="margin-top:4px">Pilih BPB <select data-kb="'+b.no+'" style="max-width:100%">'+op+'</select></label>':"")+'</div>';
      }).join("")+(r.warn||[]).map(function(w){return '<div '+GR+'>'+esc(w)+'</div>';}).join("")+
      '<div class="fr"><button type="button" class="sv" data-kbok>Simpan dan terima</button> <button type="button" class="gh" data-kbx>Batal</button></div>';
      el.querySelectorAll("[data-kb]").forEach(function(s){s.onchange=function(){var no=s.getAttribute("data-kb"),b=r.baris.filter(function(x){return String(x.no)===no;})[0],c=b.kandidat.filter(function(x){return x.doc===s.value;})[0];if(c)pil[no]={doc:c.doc,qty:Math.min(c.maks,b.q)};else delete pil[no];muat();};});
      el.querySelector("[data-kbx]").onclick=tutup;
      el.querySelector("[data-kbok]").onclick=async function(){var t=this;t.disabled=true;try{await simpan(kirimPil());}finally{t.disabled=false;}};
    }
    return muat();
  }
  function tombol(x,cara,teks){return '<button type="button" class="gh" data-kbp="'+esc([x.id,x.no,x.bpb,cara].join("|"))+'">'+teks+'</button>';}
  function panel(periksa,lama){
    periksa=periksa||[];lama=lama||[];if(!periksa.length&&!lama.length)return "";
    return '<div class="card" id="kbpb">'+(lama.length?'<b>PDF BPB lama sudah diunduh ('+lama.length+')</b><div class="note">Barang kembali sesudah PDF diunduh, dan BPB belum ditandai Sudah. Unduh ulang PDF-nya. Bila IA sudah dibuat dengan qty semula, tekan tombolnya: qty BPB kembali semula dan BPK diinput sendiri.</div>'+
      lama.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.asal)+' menjadi '+fmtN(x.bersih)+' <small>('+esc(x.bpk)+', PDF diunduh '+esc(x.unduh)+')</small> '+tombol(x,"Tetap","IA sudah dibuat "+fmtN(x.asal))+'</div>';}).join(""):"")+
      (periksa.length?'<b>Daftar periksa BPB lama ('+periksa.length+')</b><div class="note">Barang sudah kembali, tetapi qty di IA belum bisa dipastikan. Lihat IA-nya di Accurate, lalu pilih. Sebelum dipilih, qty BPB belum berubah.</div>'+
      periksa.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.bersih)+', kembali '+fmtN(x.q)+' <small>('+esc(x.bpk)+', '+esc(x.tgl)+')</small><br><small>'+esc(x.ket)+(x.noIa?' · IA: '+esc(x.noIa):"")+'</small><br>'+tombol(x,"Kurang","IA memakai "+fmtN(x.jadi))+' '+tombol(x,"Tetap","IA memakai "+fmtN(x.bersih)+", BPK diinput sendiri")+'</div>';}).join(""):"")+'</div>';
  }
  function pasang(){
    document.querySelectorAll("[data-kbp]").forEach(function(b){b.onclick=function(){
      var a=b.getAttribute("data-kbp").split("|");
      if(!confirm(a[2]+": "+b.textContent+"?"))return;
      kirimAdmin(b,{action:"adminKbtPilih",id:a[0],no:Number(a[1]),doc:a[2],cara:a[3]},function(){return loadAccurate(true);});
    };});
  }
  return {pratinjau:pratinjau,panel:panel,pasang:pasang};
})();
