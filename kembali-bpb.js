/* T245: pengembalian sisa proyek mengurangi qty BPB.
   KBPB.pratinjau: layar sebelum Terima disimpan (BPB mana yang berkurang, admin bisa memilih BPB lain).
   T249: bila isi IA belum bisa dipastikan, pratinjau bertanya (boleh dijawab nanti); stok kembali ke asalnya (Moka, Bekas, Accurate).
   KBPB.panel / KBPB.pasang: daftar periksa, stok yang belum di asalnya, pilihan yang bisa diubah, dan peringatan PDF lama di tab Accurate. Memakai api(), toast(), esc(), fmtN(), loadAccurate() milik admin.html. */
var KBPB=(function(){
  var GR='class="note" style="border-left:3px solid var(--ambt,#b8760a);padding-left:8px"';
  function kalimat(a,nama){
    var t='<b>'+esc(a.doc)+'</b>: '+esc(nama)+' '+(a.ke!==a.dari?fmtN(a.dari)+' menjadi <b>'+fmtN(a.ke)+'</b>':'tetap <b>'+fmtN(a.dari)+'</b>');
    if(a.tanya&&a.cara==="Periksa")return t+(a.acc!=null?', '+fmtN(a.acc)+' yang kembali belum dihitung':'');
    return t+(a.cara==="Tetap"?(a.ke!==a.dari?', '+fmtN(a.acc)+' lagi diinput lewat BPK karena IA sudah dibuat':', IA sudah dibuat sehingga BPK diinput sendiri'):'');
  }
  function tanya(a,b,cr){   /* pertanyaan isi IA untuk satu barang di satu BPB */
    if(!a.tanya)return "";var k=b.no+"|"+a.doc,v=cr[k]||"";
    function op(nilai,teks){return '<label style="display:flex;gap:7px;align-items:flex-start;padding:5px 0;font-weight:400"><input type="radio" name="kbt'+esc(k)+'" data-kbt="'+esc(k)+'" value="'+nilai+'"'+(v===nilai?" checked":"")+' style="width:auto;margin-top:3px"><span>'+teks+'</span></label>';}
    return '<div class="kbty" style="margin:6px 0;padding:8px 10px;border:1px solid var(--line);border-radius:7px"><b>'+(a.noIa?esc(a.noIa):"IA untuk "+esc(a.doc))+' memakai '+esc(b.nama)+' berapa?</b><div class="note" style="margin:2px 0">'+esc(a.tanya)+'. Lihat IA-nya di Accurate.</div>'+
      op("Kurang",'<b>'+fmtN(a.jadi)+'</b>: yang kembali sudah tidak dihitung, tidak perlu diinput lagi')+op("Tetap",'<b>'+fmtN(a.penuh)+'</b>: qty semula, jadi '+fmtN(a.acc)+' yang kembali diinput lewat BPK')+op("",'Belum tahu, putuskan nanti di tab Accurate')+'</div>';
  }
  /* card = kartu dokumen, body = {id, items}; simpan(bpb) dipanggil saat admin menekan Simpan. Mengembalikan false bila server lama belum mengenal pratinjau. */
  async function pratinjau(card,body,simpan){
    var lama=card.querySelector(".kbpb"),pil={},cr={};if(lama)lama.remove();
    var el=document.createElement("div");el.className="kbpb";el.style.cssText="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:9px";
    var fr=card.querySelector("[data-kt]").closest(".fr");card.insertBefore(el,fr);fr.style.display="none";
    function tutup(){el.remove();fr.style.display="";}
    function kirimPil(){return Object.keys(pil).map(function(no){return {no:Number(no),doc:pil[no].doc,qty:pil[no].qty};});}
    function kirimCara(){return Object.keys(cr).filter(function(k){return cr[k];}).map(function(k){var i=k.indexOf("|");return {no:Number(k.slice(0,i)),doc:k.slice(i+1),cara:cr[k]};});}
    async function muat(){
      el.innerHTML='<div class="note" style="margin:0">Memeriksa BPB yang akan dikurangi...</div>';
      var r;try{r=await api(Object.assign({action:"adminKembaliPratinjau",bpb:kirimPil(),cara:kirimCara()},body));}catch(e){toast("Gagal terhubung ke server.",true);tutup();return true;}
      if(!r.ok){if(/tidak dikenal|unknown/i.test(r.msg||"")){tutup();return false;}toast(r.msg||"Gagal.",true);if(Object.keys(pil).length){pil={};return muat();}tutup();return true;}
      gambar(r);return true;
    }
    function gambar(r){
      el.innerHTML='<b>Qty BPB sesudah barang diterima</b>'+(r.baris||[]).map(function(b){
        var op='<option value="">Otomatis (belum diinput dulu, terbaru dulu)</option>'+b.kandidat.map(function(c){return '<option value="'+esc(c.doc)+'"'+(pil[b.no]&&pil[b.no].doc===c.doc?" selected":"")+'>'+esc(c.doc)+' · '+esc(c.tgl)+' · tersedia '+fmtN(c.maks)+(c.sudah?" · IA sudah dibuat":"")+'</option>';}).join("");
        return '<div style="margin-top:8px">'+b.alok.map(function(a){return '<div>'+kalimat(a,b.nama)+'</div>'+tanya(a,b,cr);}).join("")+
          (b.sisa>0?'<div>'+(b.alok.length?fmtN(b.sisa)+' sisanya':esc(b.nama)+' '+fmtN(b.q))+': tidak ada BPB yang cocok, diinput sendiri lewat BPK</div>':"")+
          (b.masuk&&/Moka|Bekas/.test(b.masuk)?'<div class="note" style="margin:2px 0">Kembali ke stok '+esc(b.masuk)+'</div>':"")+
          (b.kandidat.length>1?'<label class="fl" style="margin-top:4px">Pilih BPB <select data-kb="'+b.no+'" style="max-width:100%">'+op+'</select></label>':"")+'</div>';
      }).join("")+(r.warn||[]).map(function(w){return '<div '+GR+'>'+esc(w)+'</div>';}).join("")+
      '<div class="fr"><button type="button" class="sv" data-kbok>Simpan dan terima</button> <button type="button" class="gh" data-kbx>Batal</button></div>';
      el.querySelectorAll("[data-kb]").forEach(function(s){s.onchange=function(){var no=s.getAttribute("data-kb"),b=r.baris.filter(function(x){return String(x.no)===no;})[0],c=b.kandidat.filter(function(x){return x.doc===s.value;})[0];if(c)pil[no]={doc:c.doc,qty:Math.min(c.maks,b.q)};else delete pil[no];muat();};});
      el.querySelectorAll("[data-kbt]").forEach(function(t){t.onchange=function(){cr[t.getAttribute("data-kbt")]=t.value;muat();};});
      el.querySelector("[data-kbx]").onclick=tutup;
      el.querySelector("[data-kbok]").onclick=async function(){var t=this;t.disabled=true;try{await simpan(kirimPil(),kirimCara());}finally{t.disabled=false;}};
    }
    return muat();
  }
  function tombol(x,cara,teks){return '<button type="button" class="gh" data-kbp="'+esc([x.id,x.no,x.bpb,cara].join("|"))+'">'+teks+'</button>';}
  function ia(x,n){return n==null?fmtN(x.bersih):fmtN(n);}
  function pindahHtml(L){   /* T249: stok pengembalian yang masih tercatat di sumber lain */
    if(!L.length)return "";var g={},o=[];L.forEach(function(x){if(!g[x.id]){g[x.id]={id:x.id,bpk:x.bpk,L:[]};o.push(x.id);}g[x.id].L.push(x);});
    return '<b>Stok pengembalian belum di tempat asalnya ('+L.length+')</b><div class="note">Barang ini dulu keluar dari stok lain, tetapi saat diterima masuk ke stok Accurate. Tombolnya memindahkan stok dan mencatatnya di Mutasi. Jumlah totalnya tidak berubah.</div>'+
      o.map(function(id){var d=g[id];return '<div style="margin:6px 0"><b>'+esc(d.bpk)+'</b>: '+d.L.map(function(x){return esc(x.nama)+' <small style="display:inline">('+esc(x.dari)+' menjadi '+esc(x.ke)+')</small>';}).join(", ")+'<br><button type="button" class="sv" data-kbpi="'+esc(id)+'" style="margin-top:4px">Pindahkan ke stok asalnya</button></div>';}).join("");
  }
  function pilihanHtml(L){
    if(!L.length)return "";
    return '<details style="margin-top:6px"><summary style="cursor:pointer"><b>Qty yang sudah ditentukan ('+L.length+')</b>, bisa diubah</summary>'+L.map(function(x){var t=x.cara==="Tetap";
      return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+', kembali '+fmtN(x.acc)+' <small style="display:inline">('+esc(x.bpk)+', '+esc(x.tgl)+')</small><br><small>'+esc(x.ket||"")+(x.noIa&&String(x.ket||"").indexOf(x.noIa)<0?(x.ket?' · ':'')+'IA: '+esc(x.noIa):"")+'. Sekarang dianggap IA memakai '+fmtN(t?x.penuh:x.jadi)+'.</small><br>'+tombol(x,t?"Kurang":"Tetap",t?"Ubah: IA memakai "+fmtN(x.jadi):"Ubah: IA memakai "+fmtN(x.penuh)+", BPK diinput sendiri")+'</div>';}).join("")+'</details>';
  }
  function panel(periksa,lama,pilihan,pindah){
    periksa=periksa||[];lama=lama||[];pilihan=pilihan||[];pindah=pindah||[];if(!periksa.length&&!lama.length&&!pilihan.length&&!pindah.length)return "";
    return '<div class="card" id="kbpb">'+pindahHtml(pindah)+(lama.length?'<b>PDF BPB lama sudah diunduh ('+lama.length+')</b><div class="note">Barang kembali sesudah PDF diunduh, dan BPB belum ditandai Sudah. Unduh ulang PDF-nya. Bila IA sudah dibuat dengan qty semula, tekan tombolnya: qty BPB kembali semula dan BPK diinput sendiri.</div>'+
      lama.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.asal)+' menjadi '+fmtN(x.bersih)+' <small>('+esc(x.bpk)+', PDF diunduh '+esc(x.unduh)+')</small> '+(x.acc===0?'':tombol(x,"Tetap","IA sudah dibuat "+ia(x,x.penuh==null?x.asal:x.penuh)))+'</div>';}).join(""):"")+
      (periksa.length?'<b>Daftar periksa ('+periksa.length+')</b><div class="note">Barang sudah kembali, tetapi qty di IA belum bisa dipastikan. Lihat IA-nya di Accurate, lalu pilih. Sebelum dipilih, qty BPB belum berubah.</div>'+
      periksa.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.bersih)+', kembali '+fmtN(x.acc==null?x.q:x.acc)+' <small>('+esc(x.bpk)+', '+esc(x.tgl)+')</small><br><small>'+esc(x.ket)+(x.noIa?' · IA: '+esc(x.noIa):"")+'</small><br>'+tombol(x,"Kurang","IA memakai "+fmtN(x.jadi))+' '+tombol(x,"Tetap","IA memakai "+ia(x,x.penuh)+", BPK diinput sendiri")+'</div>';}).join(""):"")+pilihanHtml(pilihan)+'</div>';
  }
  function pasang(){
    document.querySelectorAll("[data-kbpi]").forEach(function(b){b.onclick=function(){
      if(!confirm("Pindahkan stok pengembalian ini ke stok asalnya?"))return;
      kirimAdmin(b,{action:"adminKbtPindahAsal",id:b.getAttribute("data-kbpi")},function(){return loadAccurate(true);});
    };});
    document.querySelectorAll("[data-kbp]").forEach(function(b){b.onclick=function(){
      var a=b.getAttribute("data-kbp").split("|");
      if(!confirm(a[2]+": "+b.textContent+"?"))return;
      kirimAdmin(b,{action:"adminKbtPilih",id:a[0],no:Number(a[1]),doc:a[2],cara:a[3]},function(){return loadAccurate(true);});
    };});
  }
  return {pratinjau:pratinjau,panel:panel,pasang:pasang};
})();
