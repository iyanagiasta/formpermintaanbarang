/* T230: resep susunan tiap tab admin (dipakai susun-admin.js). Tiap resep hanya menyebut elemen ASLI tab mana yang menjadi isian utama, pilihan, tombol, rak angka,
   isi kiri, dan label kardus kanan. Tidak ada data atau permintaan ke server di sini. Yang tidak disebut otomatis masuk kolom kiri menurut urutan asalnya. */
(function(){
  "use strict";
  var W=window,D=document,R=SSN.resep,esc=SSN.esc,rapi=SSN.rapi;
  function tx(e){return e?rapi(e.textContent):"";}
  function tglAngka(s){var m=String(s||"").match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2})[:.](\d{2}))?/);return m?Date.UTC(+m[3],m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)):0;}
  function tglPendek(s){var m=String(s||"").match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?m[1]+"/"+m[2]:"";}
  function cariCepat(k){var b=k.q(".cari-cepat"),i=b&&b.querySelector("input");if(!i)return null;k.utama(i,"cari");var n=b.querySelector(".note");if(n){k.kelas(n,"sn-hit");k.alat(n);}return i;}
  /** Empat ruas persetujuan BPB: sudah (biru), giliran sekarang (kuning; merah bila 48 jam atau lebih), belum (abu-abu). */
  var TAHAP=["PIC","Atasan","Staff Gudang","Manager Gudang"];
  function ruas(d){var i=d.selesai?4:d.ditolak?-1:TAHAP.map(function(t){return "Menunggu "+t;}).indexOf(rapi(d.status));if(i<0&&!d.ditolak&&d.menunggu)i=TAHAP.indexOf(rapi(d.menunggu.peran));
    return TAHAP.map(function(t,n){return d.ditolak?"tl":i<0?"":n<i?"sd":n===i?(d.jam>=48?"lm":"kn"):"";});}

  /* ================= Harian ================= */
  R("kerja",{wadah:".lp",susun:function(k){
    var n=k.q(".bar>.note"),t=tx(n),m=t.match(/(\d+) hal(?:, (\d+) mendesak)?/),dp=t.match(/Diperbarui ([\d\/]+ [\d.:]+)/);if(!k.q("#kj_r"))return false;
    k.judul(m?m[1]+" hal perlu dikerjakan"+(+m[2]?", "+m[2]+" mendesak":""):"Daftar Kerja");if(n&&dp){k.sembunyi(n);var s=k.buat("span","sn-hit");s.textContent="Diperbarui "+dp[1];k.kepala.querySelector(".sn-al").appendChild(s);}
    k.alat("#kj_r","#kj_x");k.kelas("#kj_r","sn-tp");k.rak(".sum");
    var p=k.q("#pw_k"),o=k.q("#pw_o");if(p&&p.firstElementChild)k.dus("Kotak Pengingat WhatsApp",[p]);if(o)k.pindah(o,k.kiri);
  }});
  R("pantau",{susun:function(k){
    var q=k.q("#q"),tb=k.q("#tb");
    if(k.q("[data-rk]")||k.qq(".bar>button").some(function(b){return /Kembali ke Pantauan/.test(tx(b));})){   // rekap PPBJ per PIC: satu bagian per PIC
      if(!cariCepat(k))k.judul("Rekap PPBJ per PIC");var br=k.anak(".bar")[0];if(br)[].slice.call(br.querySelectorAll("button")).forEach(function(b){/Kembali/.test(tx(b))?k.saring(b):k.alat(b);});if(k.q(".sum"))k.rak(".sum");k.kiri.classList.add("rpc");return;}
    if(!q||!tb||typeof DATA==="undefined")return false;
    k.utama(q,"cari","Cari nomor BPB, pemohon, PIC, departemen, PPBJ, atau barang");k.saring("[data-chip]");k.alat("#rkgo","#rf");k.rak(".sum");k.pindah(tb,k.kanan);
    var p=k.anak("p")[0];if(p)k.keKaki(p);k.keKaki("#lo");
    var perPic=MODE==="ppbj"&&!SEMUA,baris={};DATA.forEach(function(d){baris[d.id]=d;});
    k.dok({satuan:"permintaan",kanan:perPic?"menurut PIC":"terlama di atas",kosong:"Tidak ada data untuk ditampilkan. Coba kata lain atau kelompok lain di atas.",
      butir:function(){return k.qq("#tb tbody tr");},
      urut:perPic?function(a,b){return a.pic<b.pic?-1:a.pic>b.pic?1:0;}:null,
      isi:function(tr){var b=tr.querySelector("[data-id]"),d=baris[b&&b.getAttribute("data-id")]||{},g=d.menunggu,pp=d.ppbjBelum;
        return {k:d.id,no:d.doc||d.id,siapa:rapi(d.by),ket:rapi(d.dept)+", "+rapi(d.barang),pic:rapi(d.pic||"PIC belum diisi"),grup:perPic?"<b>"+esc(d.pic||"PIC belum diisi")+"</b>":null,
          kanan:g?lamaTxt(d.jam):d.ditolak?"Ditolak":d.diserahkan?"Diserahkan":"Siap",kanan2:g?rapi(d.status).replace(/^Menunggu /,""):pp?d.hariKirim+" hari":"",merah:g&&d.jam>=48,
          lebih:'<span class="sn-rs" aria-hidden="true">'+ruas(d).map(function(c){return '<u class="'+c+'"></u>';}).join("")+'</span>'+(pp?'<mark>PPBJ belum ada</mark>':"")+(d.seriKurang>0?'<mark>No seri kurang '+d.seriKurang+'</mark>':"")};},
      sesudah:function(k,x){if(!x||x.el.querySelector(".sn-th"))return;var d=baris[x.k],td=x.el.querySelector('[data-l="Status"]'),pp=x.el.querySelector('[data-l="PPBJ"]');if(!d||!td)return;
        if(pp&&pp.querySelector(".ppi"))k.kelas(pp,"sn-kng");
        var c=ruas(d),e=k.buat("div","sn-th",TAHAP.map(function(t,n){var s=c[n];return '<div class="'+s+'"><b>'+t+'</b>'+(s==="sd"?"sudah":s==="kn"||s==="lm"?"giliran sekarang"+(n===0&&d.pic?"":""):s==="tl"?"-":"belum")+'</div>';}).join(""));td.insertBefore(e,td.firstChild);}});
  }});
  R("serah",{susun:function(k){
    if(k.q("#lmb")){k.judul("Input barang keluar lama",k.q(".card>b"));k.saring("#lmb");k.alat("#lmc");if(k.q(".sum"))k.rak(".sum");return;}
    var bx=k.q("#tdsbox");if(!bx||!k.q("#lmgo"))return false;
    if(!cariCepat(k))k.judul("Serah Barang");
    var br=k.q("#lmgo").parentNode;k.alat("#ssgo","#lmgo");k.keKaki(".bar>.note");
    k.pindah(bx,k.kanan);k.anak(".card[id^=sg-]").forEach(function(c){k.pindah(c,k.kanan);});k.anak(".card.msg").forEach(function(c){k.sembunyi(c);});
    var GR={sg:"<b>Siap diserahkan</b>Semua sudah menyetujui. Stok berkurang saat Anda menekan tombolnya.",t:"<b>Menunggu ditandai</b>PIC sudah menyetujui, tanda tangan lain menyusul. Hanya penanda waktu, stok belum berkurang.",b:"<b>Sudah ditandai</b>Barang sudah keluar. Dicatat resmi sesudah semua tanda tangan lengkap.",x:"<b>Perlu ditindaklanjuti</b>Ditolak sesudah barang diserahkan."};
    k.dok({satuan:"permintaan",kosong:"Tidak ada permintaan yang menunggu penyerahan.",urut:function(a,b){return a.ur-b.ur;},
      butir:function(){return k.qq(".card[id^=sg-],#tdsbox .tdd");},
      pilih:function(L,P){var f=L.filter(function(x){return /solid/.test(x.el.getAttribute("style")||"")&&/outline/.test(x.el.getAttribute("style"))&&!x.el.__snFokus;})[0];if(!f)return "";f.el.__snFokus=1;f.el.style.outline="";P.lembar=true;return f.k;},   // dibuka dari tab lain (SERAH_FOKUS)
      isi:function(e){var no=tx(e.querySelector("b")),sm=tx(e.querySelector("small")),j=e.id?"sg":e.classList.contains("tl")?"x":e.querySelector("[data-b]")?"b":"t",n=j==="sg"?tx(e.querySelector(".note")):sm,ts=[].slice.call(e.querySelectorAll(".ts"));
        var by=(n.match(/pemohon ([^·]+)/)||n.match(/^(?:.*\(dicatat admin\)\. )?([^·]+)/)||[])[1]||"",brg=j==="sg"?[].map.call(e.querySelectorAll('td[data-l="Barang"] b'),tx).join(", "):tx(ts[1]);
        return {k:e.id||j+no,no:no,siapa:rapi(by),ket:brg,grup:GR[j],ur:"sgxtb".indexOf(j),kanan:tglPendek(j==="sg"?sm:tx(ts[0])),kanan2:"dikirim"};}});
  }});
  R("terima",{susun:function(k){
    if(!k.q("[data-kf]"))return false;if(!cariCepat(k))k.judul("Pengembalian barang sisa proyek");
    k.saring("[data-kf]");k.alat("#kref");["#kb_k","#pw_o"].forEach(function(s){if(k.q(s)){k.pindah(s,k.kiri);k.kelas(s,"sn-kb");}});
    k.anak(".card:not(.msg)").forEach(function(c){k.pindah(c,k.kanan);});k.anak(".card.msg").forEach(function(c){k.sembunyi(c);});k.keKaki(k.anak(".note")[0]);
    k.qq(".kq").forEach(function(i){langkah(k,i);});
    var pil=tx(k.q("[data-kf].on"));
    k.dok({satuan:"dokumen",hasil:"#pw_o",kanan:"terlama di atas",butir:function(){return [].slice.call(k.kanan.querySelectorAll(":scope>.card"));},urut:function(a,b){return /Selesai/.test(pil)?0:a.w-b.w;},
      isi:function(c){var n=tx(c.querySelector(".note")),p=n.split(" · "),br=[].map.call(c.querySelectorAll('td[data-l="Barang"] b'),tx),mn=n.match(/Menunggu (.+?) \(.*?\)(?:, sudah (.+?))?(?:$| Diterima)/),st=tx(c.querySelector(".bd"));
        return {k:tx(c.querySelector("b")),no:tx(c.querySelector("b")),siapa:p[0],ket:rapi(p[1])+", "+br.length+" barang: "+br.join(", "),w:tglAngka(n),kanan:mn&&mn[2]?mn[2]:tglPendek(n),kanan2:mn?mn[1]:/Ditolak|Diterima/.test(st)?st.toLowerCase():"dikirim",merah:!!(mn&&/hari/.test(mn[2]||"")&&parseFloat(mn[2])>=2)||st==="Ditolak"};}});
  }});
  R("pinjam",{susun:function(k){
    if(!k.q("#pjq"))return false;k.utama("#pjq","cari");k.saring("[data-pf]");k.alat("#pjref");
    k.anak(".card:not(.msg)").forEach(function(c){k.pindah(c,k.kanan);});k.anak(".card.msg").forEach(function(c){k.sembunyi(c);});
    k.dok({satuan:"peminjaman",kanan:"paling mendesak di atas",butir:function(){return [].slice.call(k.kanan.querySelectorAll(":scope>.card"));},
      isi:function(c){var n=tx(c.querySelector(".note")),p=n.split(" · "),bd=[].map.call(c.querySelectorAll(":scope>div:first-child .bd"),tx),br=[].map.call(c.querySelectorAll('td[data-l="Barang"] b'),tx),t=(n.match(/Rencana kembali: ([\d\/]+)/)||[])[1]||"",tl=bd.filter(function(x){return /Terlambat/.test(x);})[0],ss=(n.match(/\((hari ini|-?\d+ hari lagi)\)/)||[])[1];
        return {k:tx(c.querySelector("b")),no:tx(c.querySelector("b")),siapa:p[0],ket:rapi(p[1])+", "+br.join(", "),kanan:tl?tl.replace("Terlambat","lewat"):ss?ss.replace(/^-(\d+ hari) lagi$/,"lewat $1"):tglPendek(t),kanan2:tl||ss?"kembali "+tglPendek(t):"rencana kembali",merah:!!tl};}});
  }});
  /** Tombol kurang dan tambah di kiri-kanan isian jumlah; isiannya tetap yang asli. */
  function langkah(k,i){
    var b=k.buat("span","sn-stp"),kr=k.buat("button",""),tb=k.buat("button","");kr.type=tb.type="button";kr.textContent="\u2212";tb.textContent="+";kr.setAttribute("aria-label","Kurangi jumlah");tb.setAttribute("aria-label","Tambah jumlah");
    i.parentNode.insertBefore(b,i);b.appendChild(kr);k.pindah(i,b);b.appendChild(tb);var awal=i.value;
    function tanda(){b.classList.toggle("beda",rapi(i.value).replace(",",".")!==rapi(awal).replace(",","."));}
    function geser(d){var v=parseFloat(String(i.value).replace(",","."));v=Math.max(0,Math.round(((isNaN(v)?0:v)+d)*1000)/1000);i.value=String(v).replace(".",",");i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}));tanda();}
    kr.onclick=function(){geser(-1);};tb.onclick=function(){geser(1);};i.addEventListener("input",tanda);
  }

  /* ================= Stok ================= */
  R("opname",{susun:function(k){
    if(!k.q("#otmx"))return false;var br=k.anak(".bar");
    if(k.q("#ofq")){
      k.utama("#ofq","cari");k.saring("[data-ost]");k.isian(br[0]);k.kelas(br[0],"sn-ssi");k.isian("#ofa","#ofk","#ofo","#ofu","#ofr","#ofreset");k.rak(".sum");
      var v=k.buat("div","sn-pl");k.kiri.appendChild(v);k.qq("[data-ov]").forEach(function(b){k.pindah(b,v);});
      if(k.q("#oter")){var t=k.q("#oter").parentNode;k.dus("Terapkan selisih",[t],{buka:true});}
      k.atas();k.dus("Unduh Excel",["#opx","#opurut","#opall","#oph",br[1]],{kelas:"tmp"});
    }else{k.judul(OPS.length?"Pilih sesi opname":"Belum ada hasil opname");k.dus("Unduh Excel",[br[1]],{kelas:"tmp"});k.kelas(br[0],"sn-ssi");}
  }});
  R("kimia",{wadah:".km",susun:function(k){
    if(!k.q("#kmp"))return false;var c=k.anak(".card")[0];k.utama("#kmp","pilih","Periode");k.saring(".chip[data-t]");k.alat("#kmx","#kmxf","#kmc");
    var bd=c.querySelector(".bd");if(bd)k.kepala.querySelector(".sn-sr").appendChild(k.pindah(bd,k.kepala.querySelector(".sn-sr")));k.sembunyi(c.querySelector("b"));k.keKaki(c.querySelector(".note"));
    if(k.q("#kmwaktu"))k.dus("Waktu hitung stok",["#kmwaktu"],{buka:true});var f=k.q("#kmfn");if(f)k.dus("Finalisasi bulan",[f.closest(".card")]);
  }});
  R("seri",{susun:function(k){
    if(!k.q("#srq"))return false;k.utama("#srq","cari","Cari riwayat nomor seri meter");k.alat("#srgo");k.keKiri("#srhasil");k.sembunyi(k.q("h3"));
    if(k.q("#srstok"))k.dus("Meter air di gudang",["#srstok"]);var x=k.q("#srx");if(x)k.dus("Excel nomor seri",[x.closest(".card")]);
  }});
  R("meterair",{wadah:".ma",susun:function(k){if(!k.q("#ma-q"))return false;k.utama("#ma-q","cari");k.saring(".mchip");k.alat("#ma-unduh");}});
  /* KPI: delapan ukuran persen digambar satu baris dengan garis targetnya; kartu aslinya tampil di label kardus. */
  function nf(n){return n==null?"-":(Math.round(n*10)/10).toLocaleString("id-ID");}
  R("kpi",{wadah:".kpx",susun:function(k){
    var K=W.KPI&&KPI.data&&KPI.data(),kt=k.qq(".kpg>.kpc"),g=k.q(".kpg");if(!k.q("#kpp")||!K||!K.K||!K.Kprev||kt.length<11)return false;
    k.utama("#kpp","pilih","Bulan");k.alat("#kpx");var nt=k.q(".card .note");if(nt){k.kelas(nt,"sn-hit sn-lb");k.saring(nt);}k.sembunyi(k.anak(".card")[0].querySelector("b"));
    var t=function(x){return Number(K.target["KPI Target "+x]);},a=K.K,b=K.Kprev,U=[[0,"Kecepatan layanan",a.layanan.persenDalamTarget,b.layanan.persenDalamTarget,t("Layanan Persen")],[1,"Buffer terpenuhi",a.terpenuhi.persen,b.terpenuhi.persen,t("Terpenuhi Persen")],[2,"Akurasi stok",a.akurasi.persen,b.akurasi.persen,t("Akurasi Stok Persen")],[5,"Barang kembali",a.pengembalian.dalamTarget,b.pengembalian.dalamTarget,t("Layanan Persen")],[8,"Catatan penyerahan",a.pencatatan.persen,b.pencatatan.persen,t("Kepatuhan Pencatatan Persen")],[9,"Lokasi rak",a.kondisi.rak.persen,null,t("Lokasi Rak Persen")],[10,"Tanda tangan",a.lengkap.persenDalamTarget,b.lengkap.persenDalamTarget,t("Layanan Persen")],[3,"Barang mati",a.kondisi.barangMati.persenNilai,null,t("Barang Mati Persen")]];
    var st=function(i,v){var e=kt[i].querySelector(".kpst"),c=e?e.className:"";return v==null?["na","belum ada data"]:[/ok/.test(c)?"ok":/warn/.test(c)?"warn":/bad/.test(c)?"bad":"na",e?tx(e):""];},pc=function(v){return Math.max(0,Math.min(100,v))+"%";};
    var S=U.map(function(u){return st(u[0],u[2])[0];}),nOk=S.filter(function(x){return x==="ok";}).length,nW=S.filter(function(x){return x==="warn";}).length,nB=S.filter(function(x){return x==="bad";}).length,ket=[nW?nW+" mendekati":"",nB?nB+" di bawah target":""].filter(Boolean).join(", ");
    var bx=k.buat("section","sn-kpi",'<h2 class="sn-h">'+nOk+' dari '+U.length+' target tercapai</h2><p class="sn-p">'+(ket?ket.replace(/^./,function(x){return x.toUpperCase();})+". ":"")+'Pilih satu untuk melihat rinciannya.</p><div class="bak">'+U.map(function(u,n){var v=u[2],q=u[3],g=u[4],s=st(u[0],v),lo=Math.min(v,g),hi=Math.max(v,g);
      return '<button type="button" class="sk" data-kp="'+u[0]+'" aria-label="'+esc(u[1]+": "+(v==null?"belum ada data":nf(v)+" persen, target "+(u[0]===3?"paling banyak ":"")+nf(g)+" persen, "+s[1]))+'"><span class="at"><span class="nl">'+(v==null?"-":nf(v)+"%")+'</span><span class="nm">'+u[1]+'</span><span class="kpst '+s[0]+'">'+esc(s[1])+'</span></span><span class="tab" aria-hidden="true">'+(v==null?"":'<i class="air" style="--v:'+pc(v)+'"></i>')+(v!=null&&s[0]!=="ok"?'<i class="sls" style="--b:'+pc(lo)+';--t:'+pc(hi-lo)+'"></i>':"")+(q!=null&&v!=null?'<i class="ll" style="--l:'+pc(q)+'"></i>':"")+'<i class="gar" style="--g:'+pc(g)+'"></i></span></button>';}).join("")+'</div>'+
      '<div class="lgd"><span><i class="g1"></i>bulan ini</span><span><i class="g2"></i>target</span><span><i class="g3"></i>bulan lalu</span><span>Barang mati: makin rendah makin baik.</span></div><div class="tiga">'+[[6,"Penghematan dari stok"],[7,"Beban kerja"],[4,"Risiko kedaluwarsa"]].map(function(x){var c=kt[x[0]],v=c.querySelector(".kpv"),s=v.querySelector("small"),d=c.querySelector(".kpd");return '<button type="button" class="agk" data-kp="'+x[0]+'"><strong>'+x[1]+'</strong><b>'+esc(rapi((v.firstChild||{}).nodeValue))+'</b>'+esc([s?tx(s):"",d?tx(d):x[0]===4?tx(c.querySelector(".kpst")):""].filter(Boolean).join(", "))+'</button>';}).join("")+'</div>');
    k.kiri.appendChild(bx);var ds=k.dus("Rincian KPI",[g],{buka:true,kelas:"kpr"}),gr=k.sembunyi(k.q(".grid2")&&k.q(".grid2").closest("details")),isi=ds.querySelector(".sn-dsi"),PT=[["Penyerahan paling lama",0],["Barang buffer yang tidak",1],["Barang buffer di bawah",1],["Permintaan per departemen",7]];
    k.qq(".grid2>div").forEach(function(d){var j=tx(d.querySelector("b")),m=PT.filter(function(p){return j.indexOf(p[0])===0;})[0];k.pindah(d,isi);k.kelas(d,"kp-d");d.setAttribute("data-kpd",m?m[1]:"");});
    k.anak(".card").forEach(function(c){if(/^(Waktu tunggu|Biaya|Pemakaian)/.test(tx(c)))k.bawah(c);if(/^Ringkasan KPI/.test(tx(c)))k.sembunyi(c);if(c.tagName==="DETAILS"&&/^Target KPI/.test(tx(c)))k.dus("Ubah target",[k.buka(c)],{kelas:"trg",simpanJudul:false});});
    k.S.batal.push(function(){kt.forEach(function(c){c.classList.remove("sn-on");});k.qq(".kp-d,[data-kpd]").forEach(function(d){d.removeAttribute("data-kpd");});});
    var P=k.S.el.__snKpi||0;function pilih(i,geser){k.S.el.__snKpi=P=i;kt.forEach(function(c,n){c.classList.toggle("sn-on",n===i);});[].forEach.call(isi.querySelectorAll(".kp-d"),function(d){d.classList.toggle("sn-on",d.getAttribute("data-kpd")===String(i));});
      [].forEach.call(bx.querySelectorAll("[data-kp]"),function(b){var on=+b.getAttribute("data-kp")===i;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
      if(geser){k.kanan.classList.remove("masuk");void k.kanan.offsetWidth;k.kanan.classList.add("masuk");if(k.S.kl!=="w1"){ds.classList.add("buka");ds.classList.remove("tutup");try{ds.scrollIntoView({block:"nearest"});}catch(e){/* abaikan */}}}}
    bx.addEventListener("click",function(e){var b=e.target.closest("[data-kp]");if(b)pilih(+b.getAttribute("data-kp"),true);});pilih(P);
  }});
  R("baopname",{susun:function(k){
    if(!k.q("#basesi"))return false;k.utama("#basesi","pilih","Sesi opname");k.saring(".tabs");k.rak(".sum");var c=k.q("#baks"),f=k.q("#bafile"),b=k.q("#baq"),tb=k.anak(".tw");
    if(b){var v=k.buat("div","sn-pl");k.kiri.appendChild(v);k.pindah(b,v);}tb.forEach(function(t){k.keKiri(t);});
    k.atas();if(c)k.dus("Keterangan sesi",[c.closest(".card"),"#basv"]);
    k.dus("Berkas dan cetakan",["#baprn","#baxl",f?f.closest("label"):null,"#bafi"],{kelas:"tmp"});
  }});
  R("kedaluwarsa",{wadah:".lp",susun:function(k){
    if(!k.q("#kd_q2"))return false;k.utama("#kd_q2","cari");k.saring("#kd_fa","#kd_fs");k.alat("#kd_x");k.rak(".sum");var c=k.q("#kd_k");k.dus("Tambah batch",[c.closest(".card")]);var pv=k.q("#kd_pv");if(pv)k.keKiri(pv);
  }});
  R("buffer",{susun:function(k){
    if(!k.q("#bfnew"))return false;k.judul("Buffer Paket",k.q(".card>b"));k.alat("#bfnew");k.rak(".sum");var tb=k.q(".tabs");
    k.atas();k.dus("Impor, unduh, kirim",["#bfxlb","#bfuAll","#bfuEdit","#bfxl","#bfmail"],{kelas:"tmp"});if(k.q("#bfAls"))k.dus("Alasan order buffer",["#bfAls"]);
  }});
  R("barangmati",{susun:function(k){
    var h=k.q("#mth");if(!h)return false;if(!cariCepat(k))k.judul("Barang Mati");k.saring(h.closest("label")||h,"#mtg");k.alat("#mtx");k.rak(".sum");
  }});
  R("accurate",{susun:function(k){
    if(k.q("#paq")){
      k.utama("#paq","cari");k.saring("#pastab");k.alat("#par","#pabb");k.isian("#pasub");k.kelas("#pasub","sn-ssi");var kb=k.q("[data-pt]"),kp=kb&&kb.parentNode;if(kp)k.isian(kp);
      k.isian("#paj","#pap",k.q("#pad").closest("label"),k.q("#paz").closest("label"),k.q("#paa").closest("label"));k.rak(".sum");
      var ps=k.q("#pasel"),pl=k.q("#pall").closest("label");
      k.dus("Dokumen dipilih",[ps,pl,"#pano","#pact","#pat","#pab","#pah"],{buka:true,kelas:"tmp dpl"});k.dus("Unduh yang dipilih",["#pax","#pag","#paz2"],{kelas:"tmp"});
      k.dus("Alat Accurate",["#pau2bar","#pajb","#pakp"],{kelas:"tmp"});
    }else{if(!k.q("#pasub"))return false;if(k.q("#taq"))k.utama("#taq","cari");else k.judul("Penerimaan barang");k.saring("#pasub");if(k.q("#tar"))k.alat("#tar");if(k.q("#tastab")){k.isian("#tastab");k.kelas("#tastab","sn-ssi");}
      ["#tapo","#tad","#taz"].forEach(function(x){var e=k.q(x);if(e)k.isian(e.closest("label")||e);});if(k.q(".sum"))k.rak(".sum");
      if(k.q("#tasel"))k.dus("Penerimaan dipilih",["#tasel",k.q("#tall")&&k.q("#tall").closest("label"),"#tano","#tact","#tat","#tab2"],{buka:true,kelas:"tmp dpl"});if(k.q("#tax"))k.dus("Unduh yang dipilih",["#tax","#tag","#taz2"],{kelas:"tmp"});if(k.q("#pau2bar"))k.dus("Alat Accurate",["#pau2bar"],{kelas:"tmp"});}
  }});
  R("komparasi",{susun:function(k){
    var c=k.anak(".card");if(!k.q("#kpf"))return false;k.judul("Komparasi stok",c[0].querySelector("b"));var t=k.q("#tsMut");if(t)k.dus("Telusur penyebab selisih",[t.closest(".card")]);
  }});

  /* ================= Proyek dan pembelian ================= */
  R("proyek",{susun:function(k){
    if(!k.q("#pgo"))return false;if(!cariCepat(k))k.judul("Proyek");var s=k.anak(".sum")[0];if(s){k.sembunyi(s);var n=k.buat("span","sn-hit");n.textContent=tx(s.querySelector("b"))+" proyek mengikat stok";n.title=tx(s.querySelector("span"));k.alat(n);}
    k.atas();k.dus("Tambah atau ubah proyek",[k.q("#pgo").closest(".card")]);k.dus("Impor kebutuhan (RAB)",[k.q("#kbix").closest(".card")]);
  }});
  R("pengajuan",{susun:function(k){if(!k.q("#pref"))return false;if(!cariCepat(k))k.judul("Pengajuan kebutuhan proyek");k.saring("[data-pf]");k.alat("#pref");}});

  /* ================= Laporan ================= */
  R("laporan",{susun:function(k){
    if(!k.q("#lxbar"))return false;var d1=k.q("#lxd,#ld"),d2=k.q("#lxs,#ls");if(d1&&d2){k.utama(d1.closest("label"));k.utama(d2.closest("label"));k.kepala.querySelector(".sn-ut").classList.add("tgl");}else k.judul(tx(k.q("#lxbar .on"))||"Laporan");k.saring("#lxbar");k.alat("[data-lp]","#lxgo","#lgo","#lxl");if(k.q(".sum"))k.rak(".sum");
  }});
  R("efisiensi",{wadah:".ef",susun:function(k){
    if(!k.q(".atas"))return false;k.judul("Efisiensi Gudang",k.q(".atas h2"));k.alat(".atas .tb");k.isian(".saring",".ikut");if(k.q(".kartu"))k.rak(".kartu");
  }});
  R("rekapppbj",{susun:function(k){
    if(!k.q("#rkQ"))return false;k.utama("#rkQ","cari");k.sembunyi(k.q("h3"));var p=k.q("#rkPer");k.isian(p?p.closest("label"):null,"#rkTgl","#rkDept","#rkSb","#rkFl","#rkSt");k.qq(".rk-fl select").forEach(function(s){k.isian(s);});
    k.alat("#rkWaktu","#rkMuat","#rkSusul","#rkXls");k.kelas("#rkWaktu","sn-hit");
  }});
  R("lapatasan",{wadah:".lp",susun:function(k){
    var c=k.anak(".card");if(!k.q("#la_b"))return false;k.judul("Laporan Atasan");k.dus("Buat laporan",[k.q("#la_b").closest(".card")],{buka:true,kelas:"tmp"});if(k.q("#kn_l"))k.dus("Kondisi gudang (data langsung)",[k.q("#kn_l").closest(".card")],{kelas:"tmp"});
    if(k.q("#kn_o"))k.keKiri("#kn_o");k.keKiri("#la_v");var sm=c.filter(function(x){return /^Laporan tersimpan/.test(tx(x));})[0];if(sm)k.keKiri(sm);
  }});
  R("telusur",{wadah:".lp",susun:function(k){
    var i=k.q("#tl_q")||k.qq(".bar input").filter(function(x){return x.type!=="checkbox";})[0];if(!i)return false;k.utama(i,"cari");k.saring(".tabs");var c=k.q("#tl_c");if(c)k.alat(c);
  }});
  R("analisa",{susun:function(k){
    var q=k.q("#abq");if(!q||!k.q("#abgo"))return false;k.kelas(q.parentNode,"sn-aju");k.utama(q.parentNode,"cari");k.sembunyi(k.q(".card>b"));var dt=k.qq(".card>details").filter(function(d){return !d.classList.contains("pet")||/Isi cepat|Proyek rencana/.test(tx(d.querySelector("summary")));}),ts=k.q("#abt"),lb=k.q("#abj");
    k.saring(lb.closest("label"));k.dus("Barang yang dianalisa",["#abchips",ts.closest("label"),"#abgo","#abx","#abs","#abc",k.q("#abd").parentNode],{buka:true,kelas:"tmp"});dt.forEach(function(d){k.keKiri(d);});
  }});
  R("arsip",{susun:function(k){
    if(!k.q("#arq"))return false;k.utama("#arq","cari");k.sembunyi(k.q(".card>b"));k.alat("#arr");var c=k.anak(".card")[0],br=[].slice.call(c.querySelectorAll(".bar"));
    if(br[1])k.isian(br[1]);var pd=k.qq("button").filter(function(b){return /^Unduh PDF gabungan/.test(tx(b));})[0];if(pd){var b=pd.closest(".bar");if(b){k.atas();k.dus("Unduh yang dipilih",[b],{buka:true});}}
    k.keKiri("#arinfo");
  }});
  R("bast",{susun:function(k){
    if(!k.q("#bstQ"))return false;k.utama("#bstQ","cari");k.sembunyi(k.q("h3"));if(k.q(".bst-sum"))k.rak(".bst-sum");k.saring("#bstFl");k.alat("#bstBaru");
    var c=k.q("#bstQ")?null:null,tb=k.q(".bst-wrap"),kt=tb&&tb.closest(".card");if(kt)k.keKiri(kt);
    k.atas();k.dus("Unduh yang dipilih",["#bstXl","#bstPd","#bstPdL",".bst-ttdp"],{kelas:"tmp"});k.dus("Unggah dari Accurate",["#bstF","#bstUp","#bstFC","#bstUpC","#bstUpP","#bstFP"],{kelas:"tmp"});k.dus("Rapikan",["#bstGabung","#bstAlih"],{kelas:"tmp"});k.keKiri("#bstRi");
  }});
  R("pengganti",{susun:function(k){if(!k.q("#pgtIsi"))return false;k.judul("BPB Pengganti",k.q("h3"));k.saring(".pgt-tabs");}});
  R("mutasiacc",{susun:function(k){
    if(!k.q("#macIsi"))return false;k.judul("Mutasi Accurate",k.q("h3"));k.saring(".mac-tabs");if(k.q(".mac-sum"))k.rak(".mac-sum");k.keKiri("#macIngat",k.q("#macIsi").closest(".card"));
    k.dus("Unggah Mutasi per Gudang",["#macF","#macUp","#macInfo"],{kelas:"tmp"});if(k.q("#macTanya"))k.dus("Tanya",["#macTanya"],{buka:true});
  }});
  R("dataacc",{susun:function(k){if(!k.q("#daBox"))return false;k.judul("Data Accurate",k.q("h3"));k.saring(".da-t");}});

  /* ================= Data dan sistem ================= */
  R("masterbarang",{susun:function(k){
    if(!k.q("#mbq"))return false;k.utama("#mbq","cari");k.saring(".tabs");k.alat("#mbr");var a=k.q("a.gh");
    if(k.q("[data-mbc]")){k.dus("Diinput ke Accurate",[k.q("#mbt").parentNode],{buka:true,kelas:"tmp"});k.dus("Unduh dan kirim",["#mbx","#mby","#mbk",a],{kelas:"tmp"});return;}
    k.anak(".card:not(.msg)").forEach(function(c){k.pindah(c,k.kanan);});k.anak(".card.msg").forEach(function(c){k.sembunyi(c);});
    k.dok({satuan:"pengajuan",kosong:"Tidak ada pengajuan pada kelompok ini.",butir:function(){return [].slice.call(k.kanan.querySelectorAll(":scope>.card"));},
      isi:function(c){var n=[].map.call(c.querySelectorAll(".note"),tx),p=(n[0]||"").split(" · ");return {k:p[0],no:p[0],siapa:tx(c.querySelector("b")),ket:rapi(p[2])+", "+(n[1]||""),kanan:tglPendek(n[0]),kanan2:tx(c.querySelector(".tag")).split(" · ")[0].toLowerCase()};}});
    k.keKaki("#mbx","#mby","#mbk",a);k.kaki.classList.add("tbl");
  }});
  R("padanan",{susun:function(k){
    if(!k.q("#pdnQ"))return false;k.utama("#pdnQ","cari");k.sembunyi(k.q("h2"));k.saring("#pdnV");k.alat("#pdnWaktu","#pdnMuat");k.kelas("#pdnWaktu","sn-hit");var d=k.q("#pdnG");d=d&&d.closest("details");if(d)k.dus("Tambah padanan manual",[k.buka(d)]);
  }});
  /* Pengumuman: judul ditulis di baris besar, papan contohnya berubah selagi menulis, dan masa tayang digambar sebagai garis waktu tujuh minggu. */
  R("pengumuman",{susun:function(k){
    var f=k.q("#psv");if(!f||!k.q("#pj"))return false;var kt=k.anak(".card")[0],J=k.q("#pj"),I=k.q("#pi"),T=k.q("#pt"),M=k.q("#pm"),B=k.q("#pe"),P=k.q("#pp"),A=k.q("#pa");
    k.utama(J,"tulis","Judul pengumuman");k.S.dua.classList.add("blk");k.dus(tx(kt.querySelector("b")),[kt],{buka:true,di:k.kiri,kelas:"pgm"});
    var c=k.buat("section","sn-ppn",'<div class="ddg"><div class="ppn"><div class="jj"></div><div class="ii"></div><div class="tt">Buka tautan</div><div class="aa"></div></div></div><p><b>Begini papannya di halaman utama.</b> <span></span></p>');c.setAttribute("aria-label","Contoh tampilan di halaman utama");k.kanan.appendChild(c);
    var hini=tglIso(new Date()),id=function(t){return t.split("-").reverse().join("/");};
    function gambar(){var pp=c.querySelector(".ppn"),off=!A.checked,usai=B.value&&B.value<hini,nanti=M.value&&M.value>hini;c.querySelector(".jj").textContent=J.value||"Judul pengumuman";var ii=c.querySelector(".ii");ii.textContent=I.value||(J.value?"":"Isinya muncul di sini selagi Anda menulis.");ii.hidden=!ii.textContent;c.querySelector(".tt").hidden=!rapi(T.value);var a=c.querySelector(".aa");a.textContent=B.value?"Berlaku sampai "+id(B.value):"";a.hidden=!B.value;
      pp.className="ppn"+(off||usai?" mati":P.checked?" ptg":"")+(I.value.length>220?" lurus":"");c.querySelector("p span").textContent=off?"Tidak tampil selama tidak aktif.":usai?"Tidak tampil lagi karena sudah lewat tanggal berakhir.":nanti?"Baru tampil mulai "+id(M.value)+".":P.checked?"Tampil paling atas.":"";}
    [J,I,T,M,B,P,A].forEach(function(e){e.addEventListener("input",gambar);e.addEventListener("change",gambar);});gambar();
    var tb=k.q("table");if(!tb){k.anak(".card.msg").forEach(function(x){k.bawah(x);});return;}var bk=tb.closest(".tbox")||tb;
    var BL=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"],hr=function(t){return Date.UTC(+t.slice(0,4),t.slice(5,7)-1,+t.slice(8,10))/864e5;},h0=hr(hini),A0=h0-((h0+3)%7)-14,N=49,x=function(n){return (n/N*100).toFixed(2)+"%";},jp=function(n){return Math.max(0,Math.min(N,n));};
    var nT=0;k.qq("tbody tr",tb).forEach(function(tr,i){var p=PGM[i],td=tr.querySelector('[data-l="Masa tayang"]');if(!p||!td)return;var s=!p.aktif?"off":p.berakhir&&p.berakhir<hini?"usai":p.mulai&&p.mulai>hini?"nanti":"tay";if(s==="tay")nT++;var a=p.mulai?jp(hr(p.mulai)-A0):0,z=p.berakhir?jp(hr(p.berakhir)-A0+1):N;
      td.insertBefore(k.buat("div","sn-wkt",'<i class="blk '+s+(p.berakhir?"":" trs")+'" style="left:'+x(Math.min(a,N-1))+';width:'+x(Math.max(.8,z-a))+'"></i><i class="kni" style="left:'+x(h0-A0+.5)+'"></i>'),td.firstChild);});
    var th=tb.querySelectorAll("thead th")[1],w="";if(th){for(var i=0;i<7;i++){var d=new Date((A0+i*7)*864e5);w+='<span style="left:'+x(i*7)+'">'+d.getUTCDate()+" "+BL[d.getUTCMonth()]+'</span>';}k.kelas(th,"sn-mgg");th.appendChild(k.buat("div","sn-mg",w));}
    var j=k.buat("h2","sn-h");j.textContent=nT?nT+" pengumuman sedang tayang":"Tidak ada yang sedang tayang";k.bawah().appendChild(j);k.bawah(bk);var g=k.buat("p","sn-p");g.textContent="Garis kuning adalah hari ini.";k.bawah().appendChild(g);
  }});
  R("sistem",{susun:function(k){
    var c=k.anak(".card");if(!k.q("#cad"))return false;k.judul("Status sistem",k.q("h3"));if(k.q("#ksPanel"))k.keKiri("#ksPanel");k.keKiri(c[0]);k.dus("Cadangan",["#cad"],{buka:true,kelas:"tmp"});var a=c[c.length-1];if(a&&a!==c[0]&&/^Admin/.test(tx(a)))k.dus("Admin",[a]);
  }});
  R("kecepatan",{susun:function(k){
    if(!k.q("#kpr"))return false;var c=k.q("#kpr").closest(".card");k.judul("Kecepatan aplikasi",c.querySelector("b"));k.saring(c.querySelector(".tabs"));k.alat("#kpr","#kpd","#kpg");k.keKiri(c);if(k.q("#kcSak"))k.dus("Sakelar kecepatan",["#kcSak"]);
  }});
  R("panduan",{susun:function(k){if(!k.q("#pdq"))return false;k.utama("#pdq","cari");k.saring("#pdp");k.alat("#pdcetak");}});
})();
