/* T235: tampilan baru halaman Manager Gudang, "Stempel terakhir" (modul MGRB). Dimuat manager.html hanya bila tampilan baru dipilih, SEBELUM manager.js.
   - Isi halaman diganti di sini dengan id yang sama. Memuat data, masuk, setujui/tolak, unduh Excel, dan tabel tetap dikerjakan manager.js; tombol memakai data-aksi, data-pilih, data-of, dan seterusnya yang sama.
   - Yang digambar ulang di sini: Menunggu saya (dus dengan tiga stempel, tinggal stempel Manager), Material Buffer (dus terisi sesuai stok bebas), Status Order (jalur menurut umur PO). Tab lain hanya berganti gaya (manager-baru.css). */
var MGRB=(function(){
  "use strict";
  var D=document,X=null,L={},pil="",jadi="";
  function $(i){return D.getElementById(i);}
  function esc(s){return X.esc(s);}
  function kerangka(){
    var h=D.createElement("div");h.className="hal mgrh";
    h.innerHTML=HB.kepala("Manager Gudang",'<span id="sub" role="status"></span><button type="button" class="kel" id="btReload0">Muat ulang</button><button type="button" class="kel" id="btKeluar0">Keluar</button>')+
     '<section id="login" class="masuk" hidden><h2>Masuk Manager Gudang</h2><p>Kode hanya diingat selama tab ini terbuka.</p><form id="fLogin" autocomplete="off"><label class="is">Kode (PIN)<input id="pin" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button type="submit" class="tp utm" id="btMasuk">Masuk</button></form><p class="err" id="lerr" role="alert"></p></section>'+
     '<div id="app" class="adm" hidden><nav class="side" id="side" aria-label="Menu Manager"><button type="button" class="mnbtn" id="mnbtn"></button><div id="mnbox"><div id="tabs"></div><button type="button" class="smmin" id="smmin">Sembunyikan menu</button></div></nav><div id="pane"><button type="button" id="btReload" hidden></button><button type="button" id="btKeluar" hidden></button><div id="isi"></div><div id="perlu"></div></div></div><button type="button" id="smbuka" class="tp">Menu</button>';
    [].slice.call(D.body.children).forEach(function(e){if(e.tagName!=="SCRIPT"&&e.id!=="toast")e.remove();});
    D.body.className="mgrb";D.body.insertBefore(h,D.body.firstChild);HB.pasang();
    $("btReload0").onclick=function(){$("btReload").click();};$("btKeluar0").onclick=function(){$("btKeluar").click();};
    h.addEventListener("click",function(e){
      var b=e.target.closest("[data-dus]");if(!b||e.target.closest("[data-pilih],.plh"))return;var id=b.getAttribute("data-dus");pil=pil===id&&sempit()?"-":id;X.gambar("setuju");
      var f=D.querySelector('#s-setuju [data-dus="'+id+'"]');if(f)f.focus({preventScroll:true});if(sempit()){var l=D.querySelector("#s-setuju .lbk");if(l)l.scrollIntoView({block:"nearest",behavior:HB.diam()?"auto":"smooth"});}
    });
    var t=0,lw=innerWidth;window.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){if(innerWidth===lw)return;lw=innerWidth;if(X&&X.D().setuju)X.gambar("setuju");if(X&&X.D().buffer)X.gambar("buffer");},180);});
  }
  function sempit(){return innerWidth<=1100;}
  function nomor(t){var m=/(\d+)\s*$/.exec(t||"");return m?m[1]:t||"?";}

  /* ---------- Menunggu saya ---------- */
  var TH=["PIC","Atasan","Staff Gudang"],PD=["PIC","Atasan","Staff"];
  function tahap(x,i){return (x.riwayat||[]).filter(function(r){return r.tahap===TH[i]||r.tahap===TH[i]+" Langsung";})[0];}
  function cap4(x,akhir){return '<span class="caps">'+PD.map(function(p,i){return '<span class="cap '+(tahap(x,i)?"c-ok":"c-lewat")+'">'+p+"</span>";}).join("")+'<span class="cap '+(akhir==="ok"?"c-ok baru":"c-tunggu")+'">Anda</span></span>';}
  function dus(x,boleh,aktif){
    var S=X.S,u=x.jam>=48?" kuning mrh":x.jam>=24?" kuning":"",cek=!!S.pilih[x.id];
    return '<div class="bk dk4'+u+(aktif?" buka":"")+'">'+HB.SISI+'<button type="button" class="mk" data-dus="'+esc(x.id)+'" aria-pressed="'+aktif+'" aria-label="'+esc(x.doc+", "+x.jenis+", "+x.dept+", menunggu "+X.lamaJam(x.jam))+'"><b>'+esc(nomor(x.doc))+"</b><strong>"+esc(x.dept)+"</strong><span>"+esc(x.pemohon||"")+"</span><span>"+(x.jenis==="Permintaan"?"Menunggu ":esc(x.jenis)+", menunggu ")+esc(X.lamaJam(x.jam))+"</span>"+cap4(x)+"</button>"+
      (boleh?'<label class="plh"><input type="checkbox" data-pilih="'+esc(x.id)+'" aria-label="Pilih '+esc(x.doc)+'"'+(cek?" checked":"")+(S.kirim?" disabled":"")+"></label>":"")+"</div>";
  }
  /** Label kardus: isi lengkap satu dokumen dan tempat memutuskannya. */
  function label(x,boleh){
    var S=X.S,m=S.kirim?" disabled":"",h='<aside class="lbk" aria-label="'+esc(x.doc)+'"><h3>'+esc(x.doc)+'</h3><p class="l1">'+esc(x.jenis)+" dari "+esc(x.pemohon||x.dept)+", "+esc(x.dept)+".<br>Dikirim "+esc(x.kirim||"-")+", menunggu Anda "+esc(X.lamaJam(x.jam))+"."+(x.ppbj?"<br>PPBJ "+esc(x.ppbj)+(x.proyek?" "+esc(x.proyek):""):"")+"</p>";
    if(x.alasan)h+='<p class="als">'+esc(x.alasan)+"</p>";
    h+='<ul class="brt">'+x.items.map(function(i){return "<li><span>"+esc(i.nama||i.kode)+"</span><b>"+X.nf(i.jumlah)+" "+esc(i.satuan)+"</b></li>";}).join("")+"</ul>";
    if(boleh){
      if(S.konfirm&&S.konfirm.length===1&&S.konfirm[0]===x.id)h+='<div class="knf" role="alertdialog" aria-label="Konfirmasi persetujuan"><p>Setujui 1 dokumen? Nama dan waktu Anda tercatat.</p><button type="button" class="tp utm" data-aksi="ya">Ya, setujui</button><button type="button" class="tp" data-aksi="batal">Batal</button></div>';
      else if(S.tolak&&S.tolak.id===x.id)h+='<div class="tlk"><label class="is">Alasan penolakan <small>(wajib, dibaca pemohon)</small><textarea data-alasan rows="3">'+esc(S.tolak.teks)+'</textarea></label><button type="button" class="tp mrhb" data-aksi="kirimTolak">Kirim penolakan</button><button type="button" class="tp" data-aksi="batal">Batal</button></div>';
      else h+='<div class="aks"><button type="button" class="tp utm" data-aksi="setuju" data-id="'+esc(x.id)+'"'+m+'>Setujui</button><button type="button" class="tp" data-aksi="tolak" data-id="'+esc(x.id)+'"'+m+">Tolak</button>"+(x.link?'<a href="'+esc(x.link)+'" target="_blank" rel="noopener">Ubah jumlah atau rincian</a>':"")+"</div>";
    }
    h+='<ol class="thp">'+(x.riwayat||[]).map(function(r){return '<li><span class="cap c-ok">'+esc(r.tahap.replace(" Gudang","").replace(" Langsung",""))+"</span><div><b>"+esc(r.nama)+"</b>"+(r.waktu?"<span>"+esc(r.waktu)+"</span>":"")+(r.cat?"<em>"+esc(r.cat)+"</em>":"")+"</div></li>";}).join("")+'<li><span class="cap c-tunggu">Manager</span><div><b>Tinggal stempel Anda</b></div></li></ol>';
    return h+"</aside>";
  }
  function hasil(H){
    return '<section class="hsl" role="status"><div class="hk"><h3>'+H.filter(function(r){return r.ok;}).length+" dari "+H.length+' dokumen berhasil</h3><button type="button" class="tp" data-aksi="tutupHasil">Tutup</button></div>'+H.map(function(r){return '<p class="'+(r.ok?"":"err")+'"><span class="cap '+(r.ok?"c-ok baru":"c-tolak")+'">'+(r.ok?"Tercatat":"Gagal")+"</span><b>"+esc(r.doc)+"</b> "+esc(r.msg)+"</p>";}).join("")+"</section>";
  }
  function isiSetuju(){
    var S=X.S,M=X.D().setuju,boleh=!!M.boleh,semua=M.list||[],F=X.daftarSetuju(),T=X.potong("setuju",F),n=X.dipilih().length,sp=sempit(),per=innerWidth<=700?1:2,h="",
      tl=semua.filter(function(x){return x.jam>=24;}).length;
    if(S.tolak)pil=S.tolak.id;else if(S.konfirm&&S.konfirm.length===1)pil=S.konfirm[0];
    var ak=T.filter(function(x){return x.id===pil;})[0]||(sp?null:T[0]);
    h+='<p class="psn">'+(semua.length?X.nf(semua.length)+" dokumen tinggal menunggu stempel Anda"+(tl?", "+X.nf(tl)+" sudah lewat 24 jam. Pita merah: lewat 48 jam.":"."):"")+(boleh?"":" Pratinjau admin: hanya melihat. Setujui dan Tolak muncul bila masuk dengan kode Manager Gudang.")+"</p>";
    if(S.hasil)h+=hasil(S.hasil);
    if(S.kirim)h+='<div class="krj" role="status"><b>Memproses '+X.nf(S.kirim.selesai)+" dari "+X.nf(S.kirim.total)+"</b> Jangan tutup halaman ini.</div>";
    if(boleh&&S.konfirm&&(S.konfirm.length!==1||!ak||ak.id!==S.konfirm[0])){var K=semua.filter(function(x){return S.konfirm.indexOf(x.id)>=0;});
      h+='<div class="knf bnyk" role="alertdialog" aria-label="Konfirmasi persetujuan"><h3>Setujui '+X.nf(K.length)+" dokumen?</h3><ul>"+K.map(function(x){return "<li><b>"+esc(x.doc)+"</b> "+esc(x.dept)+", "+X.nf(x.items.length)+" barang</li>";}).join("")+'</ul><button type="button" class="tp utm" data-aksi="ya">Ya, setujui</button><button type="button" class="tp" data-aksi="batal">Batal</button></div>';}
    if(!T.length)return h+(S.q.setuju?'<p class="cat2">Tidak ada yang cocok.</p>':HB.rak('<div class="kosr"><b>Tidak ada yang menunggu stempel Anda</b></div>',"selesai"));
    if(boleh)h+='<div class="bar3"><label><input type="checkbox" data-semua'+(T.every(function(x){return S.pilih[x.id];})?" checked":"")+(S.kirim?" disabled":"")+"> Pilih semua yang tampil</label>"+(n?'<button type="button" class="tp utm" data-aksi="setujuPilih"'+(S.kirim?" disabled":"")+">Setujui yang dipilih ("+X.nf(n)+")</button>":"")+"</div>";
    var R="";for(var i=0;i<T.length;i+=per){var B=T.slice(i,i+per),ada=sp&&ak&&B.indexOf(ak)>=0,d=B.map(function(x){return dus(x,boleh,x===ak);});while(d.length<per)d.push('<div class="bk kos2"></div>');R+=HB.rak(d.join(""))+(ada?label(ak,boleh):"");}
    return h+'<div class="stj"><div class="rkk">'+R+X.lagi("setuju",F.length,"dokumen")+"</div>"+(sp||!ak?"":label(ak,boleh))+"</div>";
  }
  /* ---------- Material Buffer: dus terisi sebagian ---------- */
  function isiBuffer(){
    var S=X.S,B=X.D().buffer,q=S.q.buffer,u={Habis:0,Kurang:1,Menipis:2,Aman:3},per=innerWidth<=700?2:innerWidth<=1100?3:5,
      A=(q?X.cari("buffer",B.barang,function(b){return [b.kode,b.nama,b.status,(b.paket||[]).join(" ")].join(" ");}):B.barang.filter(function(b){return b.status!=="Aman";})).slice().sort(function(a,b){return (u[a.status]-u[b.status])||isi(a)-isi(b);}),T=A.slice(0,per*2),h="";
    if(!T.length)return L.buffer();
    for(var i=0;i<T.length;i+=per){var d=T.slice(i,i+per).map(function(b){var p=isi(b);return '<div class="bk isi'+(b.status==="Habis"?" hbs":"")+'">'+HB.SISI+'<div class="mk"><i class="iss" style="height:'+(p*100).toFixed(0)+'%"></i><div class="tk"><b>'+X.nf(b.bebas)+"<small> dari "+X.nf(b.buffer)+" "+esc(b.satuan)+"</small></b><strong>"+esc(b.nama||b.kode)+"</strong><span>"+(b.kurang>0?(b.status==="Kurang"?"Kurang ":esc(b.status)+", kurang ")+X.nf(b.kurang):esc(b.status))+"</span></div></div></div>";});while(d.length<per)d.push('<div class="bk kos2"></div>');h+=HB.rak(d.join(""),"isr");}
    h='<section class="ats"><p class="psn">Isi dus = stok bebas dibanding buffer. '+(A.length>T.length?"Ini "+T.length+" yang paling kosong dari "+X.nf(A.length)+" barang.":X.nf(A.length)+" barang.")+"</p>"+h+"</section>";
    var s=L.buffer(),k=s.indexOf('<details class="blk"');return k<0?s+h:s.slice(0,k)+h+s.slice(k);
  }
  function isi(b){return b.buffer>0?Math.max(0,Math.min(1,b.bebas/b.buffer)):1;}
  /* ---------- Status Order: jalur menurut umur PO ---------- */
  function isiOrder(){
    var O=X.D().order,t=O.terlambatHari||14,a=Math.floor(t/2),R=O.rows,jl=R.filter(function(x){return x.status==="Sudah dipesan"||x.status==="Datang sebagian";}),f=function(g){return jl.filter(g).length;},
      K=[["Belum ada PO",O.hitung["Belum dipesan"],"","Belum dipesan"],["PO 0 sampai "+a+" hari",f(function(x){return !x.terlambat&&x.umur!=null&&x.umur<=a;}),"kuning"],["PO "+(a+1)+" sampai "+t+" hari",f(function(x){return !x.terlambat&&x.umur!=null&&x.umur>a;}),"kuning"],["Lewat "+t+" hari",O.terlambat,"kuning mrh","telat"],["Datang lengkap",O.hitung["Sudah datang"],"putih","Sudah datang"]],tn=f(function(x){return !x.terlambat&&x.umur==null;}),
      mx=Math.max.apply(null,K.map(function(k){return k[1]||0;}).concat([1])),per=[1,2,5,10,20,50,100,200,500,1000].filter(function(p){return Math.ceil(mx/p)<=15;})[0]||Math.ceil(mx/15);
    var h='<section class="ats"><p class="psn">Barang berjalan dari kiri ke kanan. '+(per===1?"Satu dus satu baris barang.":"Satu dus "+per+" baris barang.")+(tn?" "+X.nf(tn)+" baris tanpa tanggal PO tidak ditaruh di jalur.":"")+'</p><div class="jlr">'+K.map(function(k){var n=Math.ceil((k[1]||0)/per),d="";for(var i=0;i<n;i++)d+="<i></i>";d='<span class="tpk '+k[2]+'">'+d+"</span><b>"+X.nf(k[1]||0)+"</b><span>"+esc(k[0])+"</span>";return k[3]?'<button type="button" data-of="'+k[3]+'" aria-pressed="'+(X.S.order===k[3])+'">'+d+"</button>":"<div>"+d+"</div>";}).join("")+"</div></section>";
    var s=L.order(),i=s.indexOf('<div class="chips">');return i<0?h+s:s.slice(0,i)+h+s.slice(i);
  }
  /** Dipanggil manager.js: mengganti isi tab yang punya gambar sendiri. */
  function pasang(ISI,x){X=x;["setuju","buffer","order"].forEach(function(k){L[k]=ISI[k];});ISI.setuju=isiSetuju;ISI.buffer=isiBuffer;ISI.order=isiOrder;}
  var CR={setuju:"Cari dokumen",lambat:"Cari nama",buffer:"Cari barang",proyek:"Cari proyek",bpb:"Cari BPB",order:"Cari order",minta:"Cari BPB",tren:"Cari barang",pinjam:"Cari peminjam"};
  function pilih(){Object.keys(CR).forEach(function(k){var i=D.querySelector('[data-cari="'+k+'"]');if(i)i.placeholder=CR[k];});}
  kerangka();
  return {pasang:pasang,pilih:pilih,awal:"setuju"};
})();
