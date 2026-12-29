/* T245: pengembalian sisa proyek mengurangi qty BPB.
   KBPB.pratinjau: layar sebelum Terima disimpan (BPB mana yang berkurang, admin bisa memilih BPB lain).
   T252: BPB tujuan mengikuti yang tertulis di BPK; IA dikoreksi (bulan sama) atau adjustment plus (beda bulan), daftar tugasnya di tab Accurate.
   T254: mengganti pilihan tidak mengosongkan kotak: kalimatnya langsung berubah di tempat, server memeriksa di belakang.
   T249: bila isi IA belum bisa dipastikan, pratinjau bertanya (boleh dijawab nanti); stok kembali ke asalnya (Moka, Bekas, Accurate).
   KBPB.panel / KBPB.pasang: daftar periksa, stok yang belum di asalnya, pilihan yang bisa diubah, dan peringatan PDF lama di tab Accurate. Memakai api(), toast(), esc(), fmtN(), loadAccurate() milik admin.html. */
var KBPB=(function(){
  var GR='class="note" style="border-left:3px solid var(--ambt,#b8760a);padding-left:8px"';
  /* a.pilih (T252): "Kurang" = IA sudah memakai qty bersih, "Koreksi" = IA diturunkan, "Tetap" = adjustment plus, "" = belum diputuskan. Server lama tidak mengirimnya. */
  function kalimat(a,nama){
    var t='<b>'+esc(a.doc)+'</b>: '+esc(nama)+' '+(a.ke!==a.dari?fmtN(a.dari)+' menjadi <b>'+fmtN(a.ke)+'</b>':'tetap <b>'+fmtN(a.dari)+'</b>');
    if(a.tanya&&a.cara==="Periksa")return t+(a.acc!=null?', '+fmtN(a.acc)+' yang kembali belum dihitung':'');
    if(a.pilih==="Koreksi")return t+', IA '+fmtN(a.ia)+' dikoreksi menjadi '+fmtN(a.jadi);
    return t+(a.cara==="Tetap"?(a.pilih?', '+fmtN(a.acc)+' lewat adjustment plus (IA tidak diubah)':a.ke!==a.dari?', '+fmtN(a.acc)+' lagi diinput lewat BPK karena IA sudah dibuat':', IA sudah dibuat sehingga BPK diinput sendiri'):'');
  }
  function tanya(a,b,cr){   /* isi IA belum pasti (a.tanya), atau pasti memakai qty semula dan cara membetulkannya bisa diganti (a.semula) */
    if(!a.tanya&&!a.semula)return "";var k=b.no+"|"+a.doc,v=cr[k]||"",lama=a.usul==null,no=a.noIa?esc(a.noIa):"IA untuk "+esc(a.doc);
    function op(nilai,teks){return '<label style="display:flex;gap:7px;align-items:flex-start;padding:5px 0;font-weight:400"><input type="radio" name="kbt'+esc(k)+'" data-kbt="'+esc(k)+'" value="'+nilai+'"'+(v===nilai?" checked":"")+' style="width:auto;margin-top:3px"><span>'+teks+(!lama&&a.usul===nilai?'<br><small>Pilihan sistem'+(a.bulanIa?', IA '+esc(a.bulanIa):'')+'</small>':'')+'</span></label>';}
    var isi=fmtN(lama?a.penuh:a.ia),dua=op("Koreksi",'<b>IA '+isi+' dikoreksi menjadi '+fmtN(a.jadi)+'</b> (bulan sama)')+op("Tetap",'<b>Adjustment plus '+fmtN(a.acc)+'</b>, IA tetap '+isi+' (beda bulan)');
    return '<div class="kbty" style="margin:6px 0;padding:8px 10px;border:1px solid var(--line);border-radius:7px">'+(a.tanya?'<b>'+no+' memakai '+esc(b.nama)+' berapa?</b><div class="note" style="margin:2px 0">'+esc(a.tanya)+'. Lihat IA-nya di Accurate.</div>':'<b>'+no+' sudah berisi '+esc(b.nama)+' '+isi+'</b>')+
      (lama?op("Kurang",'<b>'+fmtN(a.jadi)+'</b>: yang kembali sudah tidak dihitung, tidak perlu diinput lagi')+op("Tetap",'<b>'+isi+'</b>: qty semula, jadi '+fmtN(a.acc)+' yang kembali diinput lewat BPK'):
        a.tanya?dua+op("Kurang",'<b>IA sudah '+fmtN(a.jadi)+'</b>, tidak perlu apa-apa lagi'):dua)+(a.tanya?op("",'Belum tahu, putuskan nanti di tab Accurate'):"")+'</div>';
  }
  /* card = kartu dokumen, body = {id, items}; simpan(bpb) dipanggil saat admin menekan Simpan. Mengembalikan false bila server lama belum mengenal pratinjau. */
  async function pratinjau(card,body,simpan){
    var lama=card.querySelector(".kbpb"),pil={},cr={},R=null,urut=0;if(lama)lama.remove();   /* R = jawaban server terakhir; urut = hanya jawaban terbaru yang dipakai */
    var el=document.createElement("div");el.className="kbpb";el.style.cssText="margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:9px";
    var fr=card.querySelector("[data-kt]").closest(".fr");card.insertBefore(el,fr);fr.style.display="none";
    function tutup(){urut++;el.remove();fr.style.display="";}
    function kirimPil(){return Object.keys(pil).map(function(no){return {no:Number(no),doc:pil[no].doc,qty:pil[no].qty};});}
    function kirimCara(){return Object.keys(cr).map(function(k){var i=k.indexOf("|");return {no:Number(k.slice(0,i)),doc:k.slice(i+1),cara:cr[k]};});}
    function tanyaServer(){return api(Object.assign({action:"adminKembaliPratinjau",bawaan:1,bpb:kirimPil(),cara:kirimCara()},body));}
    async function muat(){
      el.innerHTML='<div class="note" style="margin:0">Memeriksa BPB yang akan dikurangi...</div>';
      var r;try{r=await tanyaServer();}catch(e){toast("Gagal terhubung ke server.",true);tutup();return true;}
      if(!r.ok){if(/tidak dikenal|unknown/i.test(r.msg||"")){tutup();return false;}toast(r.msg||"Gagal.",true);tutup();return true;}
      gambar(r);return true;
    }
    /* T254: sesudah kotak tampil, kotaknya tidak pernah dikosongkan lagi supaya layar tidak bergerak. */
    function hitung(a,v){   /* kalimat menurut pilihan v, tanpa menunggu server */
      var kurang=v==="Kurang"||v==="Koreksi",o=Object.assign({},a,{cara:kurang?"Kurang":v||"Periksa",ke:Math.round((a.dari-a.q+(kurang?0:a.acc))*1000)/1000});
      if(a.pilih!=null)o.pilih=v;return o;
    }
    function tiap(r,f){(r.baris||[]).forEach(function(b){b.alok.forEach(function(a){f(a,b,b.no+"|"+a.doc);});});}
    function tempat(k){return [].filter.call(el.querySelectorAll("[data-kba]"),function(x){return x.getAttribute("data-kba")===k;})[0];}
    function tulis(x,html){if(x&&x.__isi!==html){x.innerHTML=html;x.__isi=html;}}
    function warnHtml(r){return (r.warn||[]).map(function(w){return '<div '+GR+'>'+esc(w)+'</div>';}).join("");}
    /** Yang membentuk susunan kotak. Sama = cukup kalimatnya yang ditulis ulang. */
    function susunan(r){return JSON.stringify((r.baris||[]).map(function(b){return [b.no,b.q,b.sisa,b.masuk,b.rencana,b.kandidat,b.alok.map(function(a){return [a.doc,tanya(a,b,{})];})];}));}
    async function pilihCara(k,v){
      cr[k]=v;tiap(R,function(a,b,x){if(x===k)tulis(tempat(k),kalimat(hitung(a,v),b.nama));});
      var n=++urut,r;try{r=await tanyaServer();}catch(e){return;}   /* pemeriksaan di belakang; saat disimpan server menghitung lagi */
      if(n!==urut||!el.isConnected)return;
      if(!r.ok){toast(r.msg||"Gagal.",true);return;}
      if(susunan(r)!==susunan(R)){gambar(r,k);return;}
      R=r;tiap(r,function(a,b,x){tulis(tempat(x),kalimat(a,b.nama));});tulis(el.querySelector("[data-kbw]"),warnHtml(r));
    }
    async function pilihBpb(no,nilai){
      var dulu=Object.assign({},pil),b=R.baris.filter(function(x){return String(x.no)===no;})[0],c=b.kandidat.filter(function(x){return x.doc===nilai;})[0],st=isian(no).closest("label").querySelector("[data-kbs]"),ok=el.querySelector("[data-kbok]");
      if(c)pil[no]={doc:c.doc,qty:Math.min(c.maks,b.q)};else delete pil[no];
      var n=++urut,r;st.textContent="Menghitung...";ok.disabled=true;el.querySelectorAll("[data-kb],[data-kbt]").forEach(function(x){x.disabled=true;});   /* gambar() membuat semuanya baru dan aktif lagi */
      try{r=await tanyaServer();}catch(e){r={ok:false,msg:"Gagal terhubung ke server."};}
      if(n!==urut||!el.isConnected)return;
      if(!r.ok){toast(r.msg||"Gagal.",true);pil=dulu;gambar(R,no);return;}   /* kembali ke pilihan sebelumnya */
      gambar(r,no);
    }
    /** Yang digulir: panel rincian (tampilan baru) atau halaman. */
    function gulir(x){for(x=x.parentElement;x&&x!==document.body&&x!==document.documentElement;x=x.parentElement)if(x.scrollHeight>x.clientHeight+1&&/auto|scroll/.test(getComputedStyle(x).overflowY))return x;return window;}
    /** Titik yang tidak boleh bergeser: isian yang baru dipilih. */
    function isian(k){return [].filter.call(el.querySelectorAll("[data-kb],[data-kbt]"),function(x){return x.getAttribute("data-kb")===k||(x.getAttribute("data-kbt")===k&&x.checked);})[0];}
    function gambar(r,jaga){
      var dl=jaga?isian(jaga):null,atas=dl?dl.getBoundingClientRect().top:0;R=r;
      (r.baris||[]).forEach(function(b){b.alok.forEach(function(a){var k=b.no+"|"+a.doc;if((a.tanya||a.semula)&&cr[k]===undefined&&a.pilih!=null)cr[k]=a.pilih;});});   /* pilihan sistem menurut bulan tampil sudah terpilih */
      el.innerHTML='<b>Qty BPB sesudah barang diterima</b>'+(r.baris||[]).map(function(b){
        var op='<option value="">'+(b.rencana&&b.rencana.length?'Sesuai BPK ('+esc(b.rencana.join(", "))+')':'Otomatis (belum diinput dulu, terbaru dulu)')+'</option>'+b.kandidat.map(function(c){return '<option value="'+esc(c.doc)+'"'+(pil[b.no]&&pil[b.no].doc===c.doc?" selected":"")+'>'+esc(c.doc)+' · '+esc(c.tgl)+' · tersedia '+fmtN(c.maks)+(c.sudah?" · IA sudah dibuat":"")+'</option>';}).join("");
        return '<div style="margin-top:8px">'+b.alok.map(function(a){return '<div data-kba="'+esc(b.no+"|"+a.doc)+'"></div>'+tanya(a,b,cr);}).join("")+
          (b.sisa>0?'<div>'+(b.alok.length?fmtN(b.sisa)+' sisanya':esc(b.nama)+' '+fmtN(b.q))+': tidak ada BPB yang cocok, diinput sendiri lewat BPK</div>':"")+
          (b.masuk&&/Moka|Bekas/.test(b.masuk)?'<div class="note" style="margin:2px 0">Kembali ke stok '+esc(b.masuk)+'</div>':"")+
          (b.kandidat.length>1?'<label class="fl" style="margin-top:4px"><span data-kbs style="display:inline-block;min-width:7em">Pilih BPB</span> <select data-kb="'+b.no+'" style="max-width:100%">'+op+'</select></label>':"")+'</div>';
      }).join("")+'<div data-kbw></div>'+
      '<div class="fr"><button type="button" class="sv" data-kbok>Simpan dan terima</button> <button type="button" class="gh" data-kbx>Batal</button></div>';
      tiap(r,function(a,b,k){
        var x=tempat(k),t=0;   /* tinggi kalimat terpanjang disediakan dari awal: pilihan di bawahnya tidak bergeser saat kalimat berganti */
        if(a.tanya||a.semula){["Koreksi","Kurang","Tetap",""].forEach(function(v){x.innerHTML=kalimat(hitung(a,v),b.nama);t=Math.max(t,x.offsetHeight);});x.style.minHeight=t+"px";}
        tulis(x,kalimat(a,b.nama));
      });tulis(el.querySelector("[data-kbw]"),warnHtml(r));
      el.querySelectorAll("[data-kb]").forEach(function(s){s.onchange=function(){pilihBpb(s.getAttribute("data-kb"),s.value);};});
      el.querySelectorAll("[data-kbt]").forEach(function(t){t.onchange=function(){pilihCara(t.getAttribute("data-kbt"),t.value);};});
      el.querySelector("[data-kbx]").onclick=tutup;
      el.querySelector("[data-kbok]").onclick=async function(){var t=this;urut++;t.disabled=true;t.textContent="Menyimpan...";try{await simpan(kirimPil(),kirimCara());}finally{t.disabled=false;t.textContent="Simpan dan terima";}};
      if(dl){var br=isian(jaga);if(br){br.focus({preventScroll:true});var g=br.getBoundingClientRect().top-atas;if(Math.abs(g)>1)gulir(br).scrollBy({top:g,behavior:"instant"});}}
    }
    return muat();
  }
  function tombol(x,cara,teks){return '<button type="button" class="gh" data-kbp="'+esc([x.id,x.no,x.bpb,cara].join("|"))+'">'+teks+'</button>';}
  /* T252: pilihan lain untuk tautan yang sudah diterima. Server lama hanya mengenal Kurang dan Tetap. */
  function pilihLain(x){
    var T={Koreksi:"IA "+fmtN(x.penuh)+" dikoreksi menjadi "+fmtN(x.jadi),Tetap:"Adjustment plus "+fmtN(x.acc)+", IA tetap",Kurang:"IA sudah "+fmtN(x.jadi)};
    return ["Koreksi","Tetap","Kurang"].filter(function(c){return c!==x.pilih;}).map(function(c){return tombol(x,c,T[c]);}).join(" ");
  }
  function ia(x,n){return n==null?fmtN(x.bersih):fmtN(n);}
  function pindahHtml(L){   /* T249: stok pengembalian yang masih tercatat di sumber lain */
    if(!L.length)return "";var g={},o=[];L.forEach(function(x){if(!g[x.id]){g[x.id]={id:x.id,bpk:x.bpk,L:[]};o.push(x.id);}g[x.id].L.push(x);});
    return '<b>Stok pengembalian belum di tempat asalnya ('+L.length+')</b><div class="note">Barang ini dulu keluar dari stok lain, tetapi saat diterima masuk ke stok Accurate. Tombolnya memindahkan stok dan mencatatnya di Mutasi. Jumlah totalnya tidak berubah.</div>'+
      o.map(function(id){var d=g[id];return '<div style="margin:6px 0"><b>'+esc(d.bpk)+'</b>: '+d.L.map(function(x){return esc(x.nama)+' <small style="display:inline">('+esc(x.dari)+' menjadi '+esc(x.ke)+')</small>';}).join(", ")+'<br><button type="button" class="sv" data-kbpi="'+esc(id)+'" style="margin-top:4px">Pindahkan ke stok asalnya</button></div>';}).join("");
  }
  function pilihanHtml(L){
    if(!L.length)return "";
    return '<details style="margin-top:6px"><summary style="cursor:pointer"><b>Qty yang sudah ditentukan ('+L.length+')</b>, bisa diubah</summary>'+L.map(function(x){var t=x.cara==="Tetap";
      return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+', kembali '+fmtN(x.acc)+' <small style="display:inline">('+esc(x.bpk)+', '+esc(x.tgl)+')</small><br><small>'+esc(x.ket||"")+(x.noIa&&String(x.ket||"").indexOf(x.noIa)<0?(x.ket?' · ':'')+'IA: '+esc(x.noIa):"")+'. Sekarang '+(x.pilih==="Koreksi"?(x.kor==="Selesai"?'IA sudah dikoreksi menjadi ':'menunggu IA dikoreksi menjadi ')+fmtN(x.jadi):x.pilih==="Tetap"?'adjustment plus '+fmtN(x.acc)+', IA tetap':'dianggap IA memakai '+fmtN(t?x.penuh:x.jadi))+'.</small><br>'+(x.pilih?"Ubah: "+pilihLain(x):tombol(x,t?"Kurang":"Tetap",t?"Ubah: IA memakai "+fmtN(x.jadi):"Ubah: IA memakai "+fmtN(x.penuh)+", BPK diinput sendiri"))+'</div>';}).join("")+'</details>';
  }
  /* T252: tugas di Accurate akibat barang kembali. Nomor transaksi disimpan di dokumennya. */
  function tugasHtml(K,A){
    function baris(t,i,x,kepala,ket,bpk,isi,ph,teks){return '<div class="kbtg" style="margin:8px 0;padding-top:8px;border-top:1px solid var(--line)"><b>'+kepala+'</b> <small style="display:inline">'+esc([x.ppbj,x.proyek].filter(Boolean).join(", "))+'</small><br>'+x.items.map(function(z){return esc(z.nama)+' '+(t==="k"?fmtN(z.dari)+' menjadi <b>'+fmtN(z.ke)+'</b>':'<b>+'+fmtN(z.q)+'</b>'+(z.h!=null?PWX.harga(z.h,z.hk):''));}).join("<br>")+'<br><small>'+ket+'</small>'+
      '<div class="fr" style="margin-top:4px"><button type="button" class="gh" data-kbpdf="'+esc(bpk.join("|"))+'">Unduh PDF '+esc(bpk.length>1?bpk.length+" BPK":bpk[0])+'</button><input data-kbno="'+t+i+'" maxlength="80" aria-label="'+esc(ph)+'" placeholder="'+esc(ph)+'" value="'+esc(isi)+'" style="max-width:220px"><button type="button" class="sv" data-kbsl="'+t+i+'">'+teks+'</button></div></div>';}
    TG={k:K,a:A};
    return (K.length?'<div class="card kbtgk" id="kbtugas"><b>Koreksi IA ('+K.length+')</b><div class="note">Barang kembali di bulan yang sama. Turunkan qty di IA-nya, lampirkan PDF BPK, lalu tekan Sudah dikoreksi.</div>'+K.map(function(x,i){return baris("k",i,x,esc(x.noIa||"IA "+x.bpb),"BPB: "+esc(x.bpb)+" &middot; bukti: "+esc(x.bpk.join(", ")),x.bpk,x.noIa||"","Nomor IA","Sudah dikoreksi");}).join("")+'</div>':"")+
      (A.length?'<div class="card kbtgk" id="kbadj"><b>Adjustment plus ('+A.length+')</b><div class="note">Barang kembali di bulan lain, jadi IA lamanya tidak diubah. Buat adjustment plus atas proyeknya, lampirkan PDF BPK, lalu isi nomornya.'+(A.some(function(x){return x.items.some(function(z){return z.h!=null;});})?' Harga satuannya diambil dari IA lamanya.':'')+'</div>'+A.map(function(x,i){return baris("a",i,x,esc(x.bpk),"Diterima "+esc(x.tgl)+" &middot; IA lama: "+esc(x.bpb.join(", ")),[x.bpk],"","No transaksi adjustment","Sudah dibuat");}).join("")+'</div>':"");
  }
  var TG={k:[],a:[]};
  function panel(periksa,lama,pilihan,pindah,koreksi,adj){
    periksa=periksa||[];lama=lama||[];pilihan=pilihan||[];pindah=pindah||[];koreksi=koreksi||[];adj=adj||[];if(!periksa.length&&!lama.length&&!pilihan.length&&!pindah.length&&!koreksi.length&&!adj.length)return "";
    return (koreksi.length||adj.length?tugasHtml(koreksi,adj):"")+(!periksa.length&&!lama.length&&!pilihan.length&&!pindah.length?"":'<div class="card" id="kbpb">'+pindahHtml(pindah)+(lama.length?'<b>PDF BPB lama sudah diunduh ('+lama.length+')</b><div class="note">Barang kembali sesudah PDF diunduh, dan BPB belum ditandai Sudah. Unduh ulang PDF-nya. Bila IA sudah dibuat dengan qty semula, pilih cara membetulkannya'+(lama[0].pilih?', lalu tandai BPB-nya Sudah':': qty BPB kembali semula dan BPK diinput sendiri')+'.</div>'+
      lama.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.asal)+' menjadi '+fmtN(x.bersih)+' <small>('+esc(x.bpk)+', PDF diunduh '+esc(x.unduh)+')</small> '+(x.acc===0?'':x.pilih?'<br>'+tombol(x,"Koreksi","IA sudah dibuat "+ia(x,x.penuh)+", dikoreksi menjadi "+fmtN(x.jadi))+' '+tombol(x,"Tetap","IA sudah dibuat "+ia(x,x.penuh)+", adjustment plus "+fmtN(x.acc)):tombol(x,"Tetap","IA sudah dibuat "+ia(x,x.penuh==null?x.asal:x.penuh)))+'</div>';}).join(""):"")+
      (periksa.length?'<b>Daftar periksa ('+periksa.length+')</b><div class="note">Barang sudah kembali, tetapi qty di IA belum bisa dipastikan. Lihat IA-nya di Accurate, lalu pilih. Sebelum dipilih, qty BPB belum berubah.</div>'+
      periksa.map(function(x){return '<div style="margin:6px 0"><b>'+esc(x.bpb)+'</b>: '+esc(x.nama)+' '+fmtN(x.bersih)+', kembali '+fmtN(x.acc==null?x.q:x.acc)+' <small>('+esc(x.bpk)+', '+esc(x.tgl)+')</small><br><small>'+esc(x.ket)+(x.noIa?' · IA: '+esc(x.noIa):"")+'</small><br>'+(x.pilih?pilihLain(x):tombol(x,"Kurang","IA memakai "+fmtN(x.jadi))+' '+tombol(x,"Tetap","IA memakai "+ia(x,x.penuh)+", BPK diinput sendiri"))+'</div>';}).join(""):"")+pilihanHtml(pilihan)+'</div>');
  }
  function pasang(){
    document.querySelectorAll("[data-kbpdf]").forEach(function(b){b.onclick=function(){var d=b.getAttribute("data-kbpdf").split("|");paPdf(b,false,d.map(function(x){return (PA.rows||[]).filter(function(r){return r.key==="KEMBALI|"+x;})[0]||{key:"KEMBALI|"+x,doc:x,tgl:""};}));};});
    document.querySelectorAll("[data-kbsl]").forEach(function(b){b.onclick=function(){
      var id=b.getAttribute("data-kbsl"),t=id.charAt(0),x=TG[t][Number(id.slice(1))],no=(document.querySelector('[data-kbno="'+id+'"]')||{}).value||"";no=no.trim();
      if(!no){toast(t==="k"?"Isi nomor IA dulu.":"Isi nomor transaksi adjustment dulu.",true);return;}
      if(!confirm(t==="k"?"IA "+no+" sudah dikoreksi di Accurate ("+x.items.map(function(z){return z.nama+" menjadi "+fmtN(z.ke);}).join(", ")+")?":"Adjustment plus untuk "+x.bpk+" sudah dibuat dengan nomor "+no+"?"))return;
      kirimAdmin(b,t==="k"?{action:"adminKbtKoreksi",doc:x.bpb,noTrans:no}:{action:"adminPaTandai",aksi:"sudah",keys:["KEMBALI|"+x.bpk],noTrans:no},function(){return loadAccurate(true);});
    };});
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
