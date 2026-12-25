/* T234: tampilan baru halaman Pengajuan Master Barang, "Tulis label dus". Dimuat masterbarang.html hanya bila tampilan baru dipilih, sesudah skrip halaman.
   Mengganti fungsi yang MENGGAMBAR saja (loginView, form, gambar, miripHtml, kodeHtml, saya). Pemeriksaan nama, usulan kode, dan pengiriman tetap cek(), kirim(), dan api() milik masterbarang.html.
   Satu barang ditulis pada satu waktu (SEL); barang lain menunggu sebagai dus di rak "Siap dikirim". */
(function(){
  "use strict";
  var D=document,SEL=0,G=D.createElement("div"),kirim0=kirim;function $(i){return D.getElementById(i);}
  G.className="hal labelh";G.innerHTML=HB.kepala("Pengajuan Master Barang",'<div class="pth" id="ld-tab"></div>')+'<main id="app"></main>';
  D.querySelector(".top").remove();var lm=$("app");lm.parentNode.insertBefore(G,lm);lm.remove();app=$("app");HB.pasang();
  toast=function(m,bad){var t=$("toast");t.textContent=m;t.className="on"+(bad?" bad":"");clearTimeout(toast.h);toast.h=setTimeout(function(){t.className="";},6000);};
  function tab(n){$("ld-tab").innerHTML='<button type="button" id="t1" class="'+(n===1?"on":"")+'">Ajukan barang baru</button><button type="button" id="t2" class="'+(n===2?"on":"")+'">Pengajuan saya</button>';$("t1").onclick=function(){if(n!==1)form();};$("t2").onclick=function(){if(n!==2)saya();};}
  function lengkap(r){return !!(r.nama.trim()&&r.satuan.trim()&&r.kategori&&r.jenis);}
  function kurang(r){return [["nama","nama"],["satuan","satuan"],["kategori","kategori"],["jenis","jenis"]].filter(function(x){return !String(r[x[0]]||"").trim();}).map(function(x){return x[1];}).join(", ");}
  function pas(t,l,mx,mn){return Math.max(mn,Math.min(mx,l/Math.max(.1,HB.lebar(t))));}

  loginView=function(msg){
    $("ld-tab").innerHTML="";app.innerHTML='<div class="masuk"><h2>Masukkan kode akses</h2><p>Halaman ini memerlukan kode pegawai. Bila belum punya, minta ke admin gudang.</p><label class="is">Kode akses<input id="kd" type="password" autocomplete="off"></label><p class="err" role="alert">'+esc(msg||"")+'</p><button id="go" class="tp utm" type="button">Masuk</button></div>';
    var i=$("kd");i.value=ls("sctk_kode");i.onkeydown=function(e){if(e.key==="Enter")masuk();};$("go").onclick=masuk;
  };
  form=function(sk){
    if(!ROWS.length)ROWS=[barisBaru()];SEL=Math.min(SEL,ROWS.length-1);if(sk&&sk.gagal)SEL=0;tab(1);
    var ok=sk&&sk.hasil?sk.hasil.filter(function(x){return x.ok;}):[];
    app.innerHTML=(ok.length?'<section class="kirimok" role="status"><h2 class="jd">'+ok.length+' pengajuan terkirim ke Gudang</h2><p class="cat2">Kodenya masih usulan. Kode akhir ditetapkan Gudang saat disetujui.</p><ul>'+ok.map(function(x){return "<li><b>"+esc(x.kode)+"</b><span>"+esc(x.nama)+"<small>"+esc(x.no)+"</small></span></li>";}).join("")+"</ul>"+(sk.gagal?'<p class="err">'+sk.gagal+" barang belum terkirim, lihat pesan merah di bawah.</p>":"")+"</section>":"")+
      '<section id="tulis"></section>'+
      '<section class="siap"><h2 class="jd" id="jml"></h2><div id="rows"></div><div id="tbox" hidden><label class="is">Satu nama barang per baris<textarea id="tt" rows="6" placeholder="BEND COUPLER dn 4 Inch -- 110 mm GF&#10;ELBOW 90 dn 2 Inch"></textarea></label><p class="cat2">Satuan, kategori, dan jenis disalin dari barang pertama, bisa diubah sesudahnya.</p><button class="tp" id="tpakai" type="button">Jadikan dus</button></div></section>'+
      '<section class="pmh"><h2 class="jd">Pemohon</h2><div class="g3"><label class="is">Nama pemohon<input id="pem" autocomplete="name"></label><label class="is">Departemen<input id="dept" list="ddept" autocomplete="off"></label><label class="is">Email untuk kabar hasil <small>(boleh kosong)</small><input id="em" type="email" autocomplete="email"></label></div><label class="is">Alasan pengajuan <small>(boleh kosong, berlaku untuk semua barang)</small><textarea id="al"></textarea></label><div id="kirimbar"><button class="tp utm" id="kirim" type="button">Kirim pengajuan</button></div></section>';
    $("dsat").innerHTML=META.satuan.map(function(x){return '<option value="'+esc(x)+'">';}).join("");$("ddept").innerHTML=META.dept.map(function(x){return '<option value="'+esc(x)+'">';}).join("");
    $("pem").value=ls("sctk_mb_pem");$("dept").value=ls("sctk_mb_dept");$("em").value=ls("sctk_mb_em");
    $("kirim").onclick=kirimBaru;
    $("tpakai").onclick=function(){
      var L=$("tt").value.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);if(!L.length){toast("Tempel nama barang dulu.",true);return;}
      var dasar=ROWS[0]||{};if(ROWS.length===1&&!ROWS[0].nama&&!ROWS[0].satuan&&!ROWS[0].kategori&&!ROWS[0].jenis)ROWS=[];
      var mulai=ROWS.length,pola=ROWS[0]||dasar;L.slice(0,60).forEach(function(n){var r=barisBaru(pola);r.nama=n;ROWS.push(r);});SEL=mulai;$("tt").value="";$("tbox").hidden=true;gambar();
      ROWS.forEach(function(r,i){if(r.nama.length>=3)cek(i);});toast(L.length+" nama dijadikan dus. Lengkapi yang masih kurang.");};
    gambar();
  };
  /** Menggambar ulang barang yang sedang ditulis dan rak "Siap dikirim". */
  gambar=function(){
    var box=$("tulis");if(!box)return;SEL=Math.max(0,Math.min(SEL,ROWS.length-1));var r=ROWS[SEL],i=SEL;
    box.innerHTML='<input class="bsr" data-nm="'+i+'" id="ld-nm" autocomplete="off" placeholder="Nama barang baru" aria-label="Nama barang baru" maxlength="200"><p class="psn">'+(ROWS.length>1?"Barang "+(i+1)+" dari "+ROWS.length+". ":"")+"Tulis lengkap dengan ukuran, misalnya Pipa PVC 3 inch AW."+(ROWS.length>1?' <button type="button" class="tl" data-del="'+i+'">Hapus barang ini</button>':"")+"</p>"+(r.msg?'<p class="err" role="alert">'+esc(r.msg)+"</p>":"")+
      '<div class="ldg" data-r="'+i+'"><div class="isi2"><label class="is">Satuan<input data-sat="'+i+'" list="dsat" autocomplete="off" placeholder="pcs, unit, meter"></label><label class="is">Kategori<select data-kat="'+i+'">'+opts(META.kategori,"Pilih kategori")+'</select></label><label class="is">Jenis barang<select data-jn="'+i+'">'+opts(META.jenis,"Pilih jenis")+'</select></label><label class="is">Spesifikasi atau merek <small>(boleh kosong)</small><input data-sp="'+i+'" autocomplete="off"></label></div>'+
      '<div class="kan">'+HB.rak('<div class="bk utm2">'+HB.SISI+'<div class="mk lbd" id="ld-lab"></div></div>',"satu")+'<div id="kc'+i+'" hidden></div></div><div class="mi2" id="mi'+i+'">'+miripHtml(r)+"</div></div>";
    var n=$("ld-nm"),q=function(a){return box.querySelector("["+a+"]");};n.value=r.nama;q("data-sat").value=r.satuan;q("data-kat").value=r.kategori;q("data-jn").value=r.jenis;q("data-sp").value=r.spek;
    n.oninput=function(){r.nama=n.value;ukur();label();daftar();cek(i);};q("data-sat").oninput=function(){r.satuan=this.value;label();daftar();};q("data-kat").onchange=function(){r.kategori=this.value;label();daftar();};q("data-jn").onchange=function(){r.jenis=this.value;label();daftar();cek(i);};q("data-sp").oninput=function(){r.spek=this.value;label();};
    var h=q("data-del");if(h)h.onclick=function(){ROWS.splice(i,1);SEL=Math.max(0,i-1);gambar();};
    ukur();label();daftar();
  };
  function ukur(){var n=$("ld-nm");if(n)n.style.fontSize=pas(n.value||"Nama barang baru",n.clientWidth-4,HB.hp()?40:72,HB.hp()?22:30).toFixed(0)+"px";}
  /** Label pada dus besar, terisi selagi mengetik. */
  function label(){
    var o=$("ld-lab"),r=ROWS[SEL];if(!o||!r)return;var k=r.kodeUsulan||"KODE",l=o.clientWidth-44,jn=r.jenis,b=function(t,v){return "<span"+(v?"":' class="ks"')+"><small>"+t+"</small>"+esc(v||"belum diisi")+"</span>";};
    o.innerHTML='<b class="'+(r.kodeUsulan?"":"ks")+'" style="font-size:'+pas(k,l,HB.hp()?64:104,28).toFixed(0)+'px">'+esc(k)+'</b><small class="uk">'+(r.kodeUsulan?"Usulan kode, kode akhir dari Gudang":"Kode diusulkan setelah nama dan jenis terisi")+'</small><strong class="'+(r.nama.trim()?"":"ks")+'">'+esc(r.nama.trim()||"Nama barang")+(r.spek.trim()?"<small>"+esc(r.spek.trim())+"</small>":"")+'</strong><div class="br3">'+b("Satuan",r.satuan.trim())+b("Kategori",r.kategori)+b("Jenis",jn)+"</div>";
  }
  miripHtml=function(r){return r.mirip&&r.mirip.length?'<div class="mrp"><p><strong>Sudah ada yang mirip.</strong> Pastikan bukan barang yang sama.</p>'+HB.rak(r.mirip.slice(0,3).map(function(x){return '<div class="bk biru">'+HB.SISI+'<div class="mk"><b>'+esc(x.kode)+"</b>"+esc(x.nama)+"</div></div>";}).join(""),"kecil")+(r.mirip.length>3?'<p class="cat2">Juga mirip: '+r.mirip.slice(3).map(function(x){return esc(x.nama)+" ("+esc(x.kode)+")";}).join(", ")+"</p>":"")+"</div>":"";};
  kodeHtml=function(r){if(ROWS[SEL]===r)setTimeout(function(){label();daftar();},0);return "";};
  /** Rak barang yang akan dikirim: kuning = sedang ditulis. */
  function daftar(){
    var o=$("rows");if(!o)return;var per=innerWidth<=700?2:innerWidth<=960?3:5,B=ROWS.map(function(r,i){var k=kurang(r);return '<div class="bk '+(i===SEL?"kuning":"putih")+(r.msg?" mrh":"")+'">'+HB.SISI+'<button type="button" class="mk" data-pil="'+i+'" aria-pressed="'+(i===SEL)+'"><b>'+(i+1)+"</b><strong>"+esc(r.nama.trim()||"Belum bernama")+"</strong>"+(k?"Kurang: "+k:"Lengkap")+"</button></div>";});
    B.push('<div class="bk pls">'+HB.SISI+'<button type="button" class="mk" id="tambah">Tambah barang</button></div>','<div class="bk pls">'+HB.SISI+'<button type="button" class="mk" id="tempel">Tempel banyak nama</button></div>');
    var h="";for(var i=0;i<B.length;i+=per){var L=B.slice(i,i+per);while(L.length<per)L.push('<div class="bk kos2"></div>');h+=HB.rak(L.join(""),"kecil");}
    var f=D.activeElement,fi=f&&o.contains(f)?f.getAttribute("data-pil"):null;o.innerHTML=h;$("jml").textContent="Siap dikirim: "+ROWS.filter(lengkap).length+" dari "+ROWS.length+" barang";
    o.querySelectorAll("[data-pil]").forEach(function(b){b.onclick=function(){SEL=+b.getAttribute("data-pil");gambar();$("ld-nm").focus({preventScroll:true});$("tulis").scrollIntoView({block:"start",behavior:HB.diam()?"auto":"smooth"});};});
    if(fi!==null){var x=o.querySelector('[data-pil="'+fi+'"]');if(x)x.focus();}
    $("tambah").onclick=function(){if(ROWS.length>=60){toast("Maksimal 60 barang per pengiriman.",true);return;}ROWS.push(barisBaru());SEL=ROWS.length-1;gambar();$("ld-nm").focus({preventScroll:true});$("tulis").scrollIntoView({block:"start",behavior:HB.diam()?"auto":"smooth"});};
    $("tempel").onclick=function(){var b=$("tbox");b.hidden=!b.hidden;if(!b.hidden)$("tt").focus();};
  }
  function kirimBaru(){
    if(BUSY)return;var ada=ROWS.map(function(r,i){return {r:r,i:i};}).filter(function(x){var r=x.r;return r.nama.trim()||r.satuan.trim()||r.kategori||r.jenis||r.spek.trim();}),x=ada.filter(function(x){return !lengkap(x.r);})[0];
    if(x&&$("pem").value.trim()&&$("dept").value.trim()){SEL=x.i;gambar();}
    ROWS.forEach(function(r){r.msg="";});return kirim0();
  }
  saya=async function(){
    var pem=ls("sctk_mb_pem");tab(2);app.innerHTML='<section class="sayah"><h2 class="jd" id="ld-ring">Pengajuan saya</h2><div id="ls"><p class="cat2">Memuat...</p></div></section>';
    if(!pem){$("ls").innerHTML='<p class="cat2">Kirim satu pengajuan dulu agar nama Anda tercatat di perangkat ini.</p>';return;}
    try{
      var r=await api({action:"mbSaya",pemohon:pem});if(!$("ls"))return;if(!r.ok){$("ls").innerHTML='<p class="err">'+esc(r.msg||"Gagal memuat.")+"</p>";return;}
      var d=r.data||[],n={},per=innerWidth<=700?1:innerWidth<=960?2:3,h="";d.forEach(function(x){n[x.status]=(n[x.status]||0)+1;});
      $("ld-ring").textContent="Pengajuan atas nama "+pem;if(!d.length){$("ls").innerHTML='<p class="cat2">Belum ada pengajuan atas nama ini.</p>';return;}
      h='<p class="psn">'+["Diajukan","Disetujui","Ditolak"].filter(function(s){return n[s];}).map(function(s){return n[s]+" "+s.toLowerCase();}).join(", ")+".</p>";
      for(var i=0;i<d.length;i+=per){var L=d.slice(i,i+per).map(function(x){var o=x.status==="Disetujui",t=x.status==="Ditolak",k=x.kode||x.no;
        return '<div class="bk '+(o||t?"putih":"")+(t?" mrh":"")+'">'+HB.SISI+'<div class="mk pgj"><b style="font-size:'+pas(k,HB.hp()?250:215,38,20).toFixed(0)+'px">'+esc(k)+'</b><span class="cap c-'+(o?"ok":t?"tolak":"tunggu")+'">'+esc(x.status)+"</span><strong>"+esc(x.nama)+"</strong><span>"+esc([x.satuan,x.jenis].filter(Boolean).join(", "))+"</span><span>"+esc(x.kode?x.no+", ":"")+esc(x.waktu)+"</span>"+(!o&&!t&&x.kode?"<span>Kode masih usulan</span>":"")+(x.tolak?'<span class="als">Alasan: '+esc(x.tolak)+"</span>":"")+"</div></div>";});
        while(L.length<per)L.push('<div class="bk kos2"></div>');h+=HB.rak(L.join(""));}
      $("ls").innerHTML=h;
    }catch(e){if($("ls"))$("ls").innerHTML='<p class="err">Gagal terhubung ke server.</p>';}
  };
  var t=0,lw=innerWidth;window.addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){if(innerWidth===lw)return;lw=innerWidth;if($("tulis")){ukur();label();daftar();}},150);});
})();
