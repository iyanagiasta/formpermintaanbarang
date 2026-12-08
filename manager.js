/* T199: Halaman Manager Gudang (khusus baca). Satu panggilan ke server (mgrRingkas); semua bagian dan unduhan Excel dibuat dari data itu.
   PIN manager diingat di localStorage ('sctk_mgr'); PIN admin (pratinjau) hanya di sessionStorage. Tidak ada tombol yang mengubah data. */
(function(){
"use strict";
var API_URL="https://script.google.com/macros/s/AKfycbyVPrhw3xmk8D-73kgZQlesBB_1M6-Pc6vv3IUFMpa8jZx9bZmfGhzf_IFjKe3ZuYOMVw/exec";
var $=function(i){return document.getElementById(i);};
var app=$("app"),D=null,PIN="",S={kritis:false,order:"buka",ordMaks:150,proyek:false};
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function st(k,v,sess){try{var s=sess?sessionStorage:localStorage;if(v===undefined)return s.getItem(k)||"";if(v===null)s.removeItem(k);else s.setItem(k,v);}catch(e){return "";}return "";}
function api(b){return fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(b)}).then(function(r){return r.json();});}
var tT=0;function toast(m,bad){var t=$("toast");t.textContent=m;t.className="mtoast on"+(bad?" bad":"");clearTimeout(tT);tT=setTimeout(function(){t.className="mtoast";},bad?5000:2600);}
function nf(n){n=Number(n);return isFinite(n)?n.toLocaleString("id-ID",{maximumFractionDigits:3}):"";}
function rp(n){return n==null||n===""?"-":"Rp "+Math.round(Number(n)).toLocaleString("id-ID");}
function hr(n){return n==null?"":nf(n)+" hari";}
function tgl(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(s||"");}
function tiles(a){return '<div class="tiles">'+a.map(function(x){return '<div class="tl '+(x[2]||"")+'"><b>'+nf(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join("")+'</div>';}
function tbl(head,rows,kelasKol){
  if(!rows.length)return '<p class="note">Tidak ada data.</p>';
  return '<div class="tw"><table class="mt"><thead><tr>'+head.map(function(h,i){return '<th'+(kelasKol&&kelasKol[i]?' class="'+kelasKol[i]+'"':'')+'>'+esc(h)+'</th>';}).join("")+'</tr></thead><tbody>'+
    rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(kelasKol&&kelasKol[i]?' class="'+kelasKol[i]+'"':'')+'>'+c+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';
}
function bd(t,k){return '<span class="bd '+(k||"")+'">'+esc(t)+'</span>';}
function kelasSt(s){return s==="Aman"||s==="Sudah datang"?"ok":(s==="Menipis"||s==="Stok terbatas"||s==="Datang sebagian"||s==="Sudah dipesan")?"warn":(s==="Kurang"||s==="Habis"||s==="Belum dipesan")?"bad":"";}
function judul(id,t,unduh,extra){return '<div class="sh"><h2>'+esc(t)+'</h2><span>'+(extra||"")+(unduh?'<button class="mb" type="button" data-unduh="'+unduh+'">Unduh Excel</button>':"")+'</span></div>';}
function galat(id,t,x){return '<section class="sc" id="s-'+id+'">'+judul(id,t)+'<p class="mer">'+esc((x&&x.galat)||"Data belum tersedia.")+'</p><button class="mb" type="button" data-muat="'+id+'">Coba muat lagi</button></section>';}

/* ---------- 1. Buffer dan proyek ---------- */
function secBuffer(){
  var B=D.buffer;if(!B||B.galat)return galat("buffer","1. Material buffer dan proyek",B);
  var h=B.hitung,s='<section class="sc" id="s-buffer">'+judul("buffer","1. Material buffer dan proyek","buffer");
  s+='<h3>Barang buffer ('+nf(B.total)+' barang)</h3>'+tiles([[h.Aman,"Aman","ok"],[h.Menipis,"Menipis","warn"],[h.Kurang,"Kurang","bad"],[h.Habis,"Habis","bad"]]);
  var kr=B.barang.filter(function(b){return b.status==="Habis"||b.status==="Kurang";}),tamp=S.kritis?kr:kr.slice(0,15);
  s+='<h3>Barang Kurang dan Habis</h3>'+tbl(["Barang","Buffer","Stok bebas","Kurang","Status","Paket"],tamp.map(function(b){return [esc(b.nama||b.kode)+'<br><small class="mut">'+esc(b.kode)+'</small>',nf(b.buffer)+" "+esc(b.satuan),nf(b.bebas),nf(b.kurang),bd(b.status,kelasSt(b.status)),esc((b.paket||[]).join(", "))];}),["","n","n","n","",""]);
  if(kr.length>15)s+='<button class="mb" type="button" data-toggle="kritis">'+(S.kritis?"Tampilkan 15 teratas":"Tampilkan semua "+kr.length)+'</button>';
  s+='<p class="note">Nilai beli barang di bawah buffer, <b>perkiraan</b>: '+rp(B.perkiraan.nilaiBeli)+(B.perkiraan.tanpaHarga?' ('+B.perkiraan.tanpaHarga+' barang tanpa harga tidak dihitung)':'')+'. Dasar hitung: jumlah kurang x harga terakhir di sistem, belum dikurangi barang yang sudah dipesan.</p>';
  s+='<h3>Kesiapan paket buffer</h3>'+tbl(["Paket","Siap","Barang penghambat"],B.paket.map(function(p){
    var pct=p.set>0?Math.min(100,Math.round(p.siap*100/p.set)):100,k=p.siap>=p.set?"":(p.siap<=0?"b":"w");
    return [esc(p.nama),'<div>'+nf(p.siap)+' dari '+nf(p.set)+' set</div><div class="bar '+k+'"><i style="width:'+pct+'%"></i></div>',p.penghambat.length?esc(p.penghambat.map(function(x){return x.nama+" (kurang "+nf(x.perlu)+" "+x.satuan+")";}).join(", ")):'<span class="mut">-</span>'];}));
  var ph=B.proyekHitung;
  s+='<h3>Proyek (kebutuhan RAB dibanding stok bebas)</h3>'+tiles([[ph.Aman,"Aman","ok"],[ph["Stok terbatas"],"Stok terbatas","warn"],[ph.Kurang,"Kurang","bad"],[ph["Belum ada kebutuhan"],"Belum ada kebutuhan",""]]);
  var pb=B.proyek.filter(function(p){return p.status==="Kurang"||p.status==="Stok terbatas";});
  s+=pb.length?pb.map(function(p){return '<details class="dt"><summary>'+bd(p.status,kelasSt(p.status))+' <b>'+esc(p.ppbj)+'</b> '+esc(p.ket||"")+' <span class="mut">'+esc(p.dept||"")+'</span></summary><div>'+tbl(["Barang","Sisa kebutuhan","Stok bebas","Kurang","Status"],p.items.map(function(i){return [esc(i.nama||i.kode),nf(i.sisa)+" "+esc(i.satuan),nf(i.bebas),nf(i.kurang),bd(i.status,kelasSt(i.status))];}),["","n","n","n",""])+'</div></details>';}).join(""):'<p class="note">Tidak ada proyek yang Kurang atau Stok terbatas.</p>';
  return s+'</section>';
}
/* ---------- 2. Progres BPB ---------- */
function secBpb(){
  var P=D.bpb;if(!P||P.galat)return galat("bpb","2. Progres BPB yang sedang diproses",P);
  var s='<section class="sc" id="s-bpb">'+judul("bpb","2. Progres BPB yang sedang diproses","bpb");
  s+=tiles(P.tahap.map(function(t){return [t.n,t.tahap+(t.lama?" ("+t.lama+" tertahan)":""),t.lama?"bad":(t.n?"warn":"ok")];}));
  s+='<p class="note">Tertahan = menunggu '+nf(P.batasLama)+' hari atau lebih pada tahap itu. Daftar diurutkan dari yang paling lama.</p>';
  s+=P.tahap.map(function(t){
    var rows=t.list.map(function(x){return [esc(x.doc),esc(x.dept||""),esc(x.by||""),esc(x.nama||""),nf(x.hari)+(x.lama?" "+bd("lama","bad"):""),esc(x.barang||""),esc(x.ppbj||"")];});
    return '<details class="dt"'+(t.lama?' open':'')+'><summary><b>'+esc(t.tahap)+'</b> - '+nf(t.n)+' BPB</summary><div>'+(t.n?tbl(["No BPB","Departemen","Pemohon","Menunggu","Hari","Barang","PPBJ"],rows,["","","","","n","",""])+(t.n>t.list.length?'<p class="note">Menampilkan '+t.list.length+' teratas; daftar lengkap ada di Excel.</p>':''):'<p class="note">Tidak ada.</p>')+'</div></details>';}).join("");
  return s+'</section>';
}
/* ---------- 3. Status order ---------- */
function ordFilter(){
  var f=S.order,R=D.order.rows;
  return R.filter(function(x){return f==="semua"?true:f==="buka"?x.status!=="Sudah datang":f==="telat"?x.terlambat:x.status===f;});
}
function secOrder(){
  var O=D.order;if(!O||O.galat)return galat("order","3. Status order barang",O);
  var h=O.hitung,s='<section class="sc" id="s-order">'+judul("order","3. Status order barang","order");
  s+=tiles([[h["Belum dipesan"],"Belum ada PO","bad"],[h["Sudah dipesan"],"Sudah ber-PO","warn"],[h["Datang sebagian"],"Datang sebagian","warn"],[h["Sudah datang"],"Datang lengkap","ok"],[O.terlambat,"Lewat "+O.terlambatHari+" hari","bad"]]);
  s+='<p class="note">Nilai PO barang yang belum datang lengkap: <b>'+rp(O.perkiraan.nilaiPoBuka)+'</b> ('+esc(O.perkiraan.dasar)+(O.perkiraan.tanpaHarga?'; '+O.perkiraan.tanpaHarga+' baris tanpa harga PO tidak dihitung':'')+').</p>';
  var fs=[["buka","Belum lengkap"],["Belum dipesan","Belum ada PO"],["Sudah dipesan","Sudah ber-PO"],["Datang sebagian","Datang sebagian"],["Sudah datang","Datang lengkap"],["telat","Terlambat"],["semua","Semua"]];
  s+='<div class="ch">'+fs.map(function(f){return '<button type="button" data-of="'+esc(f[0])+'" class="'+(S.order===f[0]?"on":"")+'">'+esc(f[1])+'</button>';}).join("")+'</div>';
  var L=ordFilter(),T=L.slice(0,S.ordMaks);
  s+=tbl(["PPBJ / Proyek","Barang","Pesan","Datang","Status","No PO","Vendor","Harga PO","Umur"],T.map(function(x){
    return ['<b>'+esc(x.ppbj)+'</b><br><small class="mut">'+esc(x.ket||"")+(x.jenis==="Buffer"?" (buffer)":"")+'</small>',esc(x.nama||x.kode)+'<br><small class="mut">'+esc(x.kode)+'</small>',nf(x.dipesan)+" "+esc(x.satuan),nf(x.datang),bd(x.status,kelasSt(x.status))+(x.terlambat?" "+bd("terlambat","bad"):""),esc((x.po||[]).join(", ")),esc((x.vendor||[]).join(", ")),x.harga?rp(x.harga):"-",x.umur==null?"":hr(x.umur)];}),["","","n","n","","","","n","n"]);
  if(L.length>T.length)s+='<button class="mb" type="button" data-toggle="ordmore">Tampilkan semua '+L.length+' baris</button>';
  else s+='<p class="note">'+L.length+' baris.</p>';
  return s+'</section>';
}
/* ---------- 4. Permintaan bulan ini ---------- */
function bulanLabel(b){var N=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],m=/^(\d{4})-(\d{2})$/.exec(b||"");return m?N[Number(m[2])-1]+" "+m[1]:b;}
function secMinta(){
  var M=D.minta;if(!M||M.galat)return galat("minta","4. Permintaan barang",M);
  var s='<section class="sc" id="s-minta">'+judul("minta","4. Permintaan barang (BPB) - "+bulanLabel(M.bulan),"minta",'<input class="bln" type="month" id="bln" value="'+esc(M.bulan)+'" aria-label="Pilih bulan"> ');
  s+=tiles([[M.bpb,"Jumlah BPB"],[M.baris,"Jumlah baris barang"]]);
  s+='<h3>Per status</h3>'+tbl(["Status","BPB"],M.status.map(function(x){return [esc(x.status),nf(x.n)];}),["","n"]);
  s+='<h3>Per departemen</h3>'+tbl(["Departemen","BPB"],M.dept.map(function(x){return [esc(x.dept||"(kosong)"),nf(x.n)];}),["","n"]);
  s+='<h3>5 barang paling banyak diminta</h3>'+tbl(["Barang","Jumlah diminta","Dalam BPB"],M.top.map(function(x){return [esc(x.nama||x.kode)+'<br><small class="mut">'+esc(x.kode)+'</small>',nf(x.jumlah)+" "+esc(x.satuan),nf(x.bpb)];}),["","n","n"]);
  s+='<p class="note">Jumlah barang tidak menghitung BPB yang Ditolak. Pengembalian (BPK) dan peminjaman (PJ) tidak ikut.</p>';
  return s+'</section>';
}
function kepala(){
  var s='<nav class="nav"><a href="#s-buffer">1. Buffer dan proyek</a><a href="#s-bpb">2. Progres BPB</a><a href="#s-order">3. Status order</a><a href="#s-minta">4. Permintaan</a></nav>';
  if(D.peran==="admin")s+='<p class="note">Pratinjau: Anda masuk dengan kode admin. Tampilan sama dengan yang dilihat Manager Gudang.</p>';
  return s;
}
function render(){
  $("sub").textContent="Diperbarui "+(D.dibuat||"")+(D.peran==="admin"?" - pratinjau admin":"");
  app.innerHTML=kepala()+secBuffer()+secBpb()+secOrder()+secMinta()+'<p class="mf">Halaman ini hanya membaca; tidak ada tombol yang mengubah data. Nilai rupiah hanya dari harga PO, kecuali yang berlabel perkiraan.</p>';
}
function segar(id){
  var f={buffer:secBuffer,bpb:secBpb,order:secOrder,minta:secMinta}[id],e=$("s-"+id);if(!f||!e)return;
  var y=window.pageYOffset;e.outerHTML=f();window.scrollTo(0,y);
}
/* ---------- muat data ---------- */
function mode(m){$("login").hidden=m!=="login";$("btKeluar").hidden=m!=="data";$("btReload").hidden=m!=="data";if(m!=="data")app.innerHTML="";}
function tampilLogin(pesan){mode("login");$("lerr").textContent=pesan||"";$("pin").value="";setTimeout(function(){try{$("pin").focus();}catch(e){}},30);}
function simpanPin(r){if(r.peran==="manager"){st("sctk_mgr",PIN);st("sctk_mgr",null,true);}else{st("sctk_mgr",PIN,true);st("sctk_mgr",null);}}
function hapusPin(){st("sctk_mgr",null);st("sctk_mgr",null,true);PIN="";}
function muat(baru){
  mode("data");app.innerHTML='<p class="skel">Memuat ringkasan gudang... (bisa beberapa detik)</p>';$("sub").textContent="Memuat...";
  return api({action:"mgrRingkas",pin:PIN,bulan:(D&&D.minta&&D.minta.bulan)||""}).then(function(r){
    if(!r||!r.ok){
      var m=(r&&r.msg)||"";
      if(/kode|percobaan/i.test(m)){hapusPin();D=null;tampilLogin(m);return;}
      app.innerHTML='<section class="mc"><p class="mer">'+esc(m||"Gagal memuat data dari server.")+'</p><button class="mb" type="button" data-ulang="1">Coba lagi</button></section>';$("sub").textContent="Gagal memuat";return;
    }
    D=r;if(baru)simpanPin(r);render();
  }).catch(function(){app.innerHTML='<section class="mc"><p class="mer">Gagal terhubung ke server. Periksa internet lalu coba lagi.</p><button class="mb" type="button" data-ulang="1">Coba lagi</button></section>';$("sub").textContent="Gagal terhubung";});
}
function muatBagian(id,bulan){
  var b={action:"mgrRingkas",pin:PIN,bagian:id};if(bulan)b.bulan=bulan;
  $("s-"+id)&&($("s-"+id).style.opacity=".55");
  return api(b).then(function(r){
    if(!r||!r.ok){var m=(r&&r.msg)||"";if(/kode|percobaan/i.test(m)){hapusPin();D=null;tampilLogin(m);return;}toast(m||"Gagal memuat bagian ini.",true);segar(id);return;}
    D[id]=r[id];segar(id);
  }).catch(function(){toast("Gagal terhubung ke server.",true);segar(id);});
}
/* ---------- Excel ---------- */
function muatSkrip(src,cek){if(cek())return Promise.resolve();return new Promise(function(ok,no){var e=document.createElement("script");e.src=src;e.onload=ok;e.onerror=function(){no(new Error("Gagal memuat "+src));};document.head.appendChild(e);});}
function simpanXlsx(nama,lembar){
  return Promise.all([muatSkrip("ekspor-xlsx.js?v=184",function(){return window.EKSX;}),muatSkrip("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",function(){return window.JSZip;})]).then(function(){
    var wb=new window.EKSX.Buku(window.JSZip);lembar.forEach(function(l){wb.sheet(l.n).tambah(l.rows);});return wb.hasil();
  }).then(function(u){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([u],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));a.download=nama;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast("Excel siap: "+nama);}).catch(function(e){toast("Gagal membuat Excel: "+(e&&e.message?e.message:e),true);});
}
function nb(a,b){return window.NB&&NB.buat?NB.buat("xlsx","Manager Gudang",a,b):"Manager Gudang - "+a+(b?" - "+b:"")+".xlsx";}
function ket(rows){return {n:"Keterangan",rows:[["Keterangan"],["Diunduh",new Date().toLocaleString("id-ID")],["Data per",D.dibuat||""]].concat(rows)};}
function lembarBuffer(){
  var B=D.buffer,h=B.hitung;
  return [
    {n:"Ringkasan",rows:[["Ringkasan buffer","Jumlah"],["Barang Aman",h.Aman],["Barang Menipis",h.Menipis],["Barang Kurang",h.Kurang],["Barang Habis",h.Habis],["Proyek Aman",B.proyekHitung.Aman],["Proyek Stok terbatas",B.proyekHitung["Stok terbatas"]],["Proyek Kurang",B.proyekHitung.Kurang],["Proyek belum ada kebutuhan",B.proyekHitung["Belum ada kebutuhan"]],["Perkiraan nilai beli barang di bawah buffer (Rp)",B.perkiraan.nilaiBeli]]},
    {n:"Barang buffer",rows:[["Kode Barang","Nama Barang","Satuan","Buffer","Stok bebas","Kurang","Status","Harga terakhir (Rp)","Paket"]].concat(B.barang.map(function(b){return [b.kode,b.nama||"",b.satuan||"",b.buffer,b.bebas,b.kurang,b.status,b.harga==null?"":b.harga,(b.paket||[]).join(", ")];}))},
    {n:"Paket",rows:[["Paket","Set buffer","Siap (set)","Jenis barang","Barang penghambat"]].concat(B.paket.map(function(p){return [p.nama,p.set,p.siap,p.jenis,p.penghambat.map(function(x){return x.nama+" (kurang "+x.perlu+" "+x.satuan+")";}).join("; ")];}))},
    {n:"Proyek",rows:[["No PPBJ","Proyek","Departemen","Status","Jumlah barang bermasalah"]].concat(B.proyek.map(function(p){return [p.ppbj,p.ket||"",p.dept||"",p.status,p.items.length];}))},
    {n:"Proyek - barang bermasalah",rows:[["No PPBJ","Proyek","Kode Barang","Nama Barang","Satuan","Sisa kebutuhan","Stok bebas","Kurang","Status"]].concat([].concat.apply([],B.proyek.map(function(p){return p.items.map(function(i){return [p.ppbj,p.ket||"",i.kode,i.nama||"",i.satuan||"",i.sisa,i.bebas,i.kurang,i.status];});})))},
    ket([["Status barang","Aman, Menipis, Kurang, Habis: dihitung gabungan semua paket aktif, sama seperti tab Buffer."],["Stok bebas","Stok Moka + Accurate dikurangi alokasi proyek dan permintaan berjalan."],["Proyek","Perbandingan sisa kebutuhan (RAB) dengan stok bebas. Stok terbatas = stok tidak cukup untuk semua proyek sehingga dibagi menurut antrean."],["Nilai beli","PERKIRAAN: "+B.perkiraan.dasar+"."]])];
}
function lembarBpb(){
  var rows=[["Tahap","No BPB","Departemen","Pemohon","Menunggu","Lama (hari)","Barang","No PPBJ"]];
  D.bpb.tahap.forEach(function(t){t.list.forEach(function(x){rows.push([t.tahap,x.doc,x.dept||"",x.by||"",x.nama||"",x.hari,x.barang||"",x.ppbj||""]);});});
  return [{n:"Ringkasan",rows:[["Tahap","Jumlah BPB","Tertahan"]].concat(D.bpb.tahap.map(function(t){return [t.tahap,t.n,t.lama];}))},{n:"Daftar BPB",rows:rows},ket([["Tertahan","Menunggu "+D.bpb.batasLama+" hari atau lebih pada tahap itu."],["Daftar","Maksimal 40 BPB paling lama per tahap."]])];
}
function lembarOrder(){
  var O=D.order;
  return [{n:"Ringkasan",rows:[["Status","Jumlah baris"],["Belum ada PO",O.hitung["Belum dipesan"]],["Sudah ber-PO",O.hitung["Sudah dipesan"]],["Datang sebagian",O.hitung["Datang sebagian"]],["Datang lengkap",O.hitung["Sudah datang"]],["Terlambat (lewat "+O.terlambatHari+" hari)",O.terlambat],["Nilai PO belum datang lengkap (Rp)",O.perkiraan.nilaiPoBuka],["Baris tanpa harga PO",O.perkiraan.tanpaHarga]]},
    {n:"Status order",rows:[["No PPBJ","Proyek","Jenis","Kode Barang","Nama Barang","Satuan","Kebutuhan","Dipesan","Datang","Sisa","Status","No PO","Vendor","Tgl PO","Tgl datang","Harga PO (Rp)","Nilai PO (Rp)","Umur (hari)","Terlambat"]].concat(O.rows.map(function(x){return [x.ppbj,x.ket||"",x.jenis,x.kode,x.nama||"",x.satuan||"",x.rab,x.dipesan,x.datang,x.sisa,x.status,(x.po||[]).join(", "),(x.vendor||[]).join(", "),tgl(x.tglPo),tgl(x.tglDatang),x.harga==null?"":x.harga,x.nilaiPo==null?"":x.nilaiPo,x.umur==null?"":x.umur,x.terlambat?"Ya":""];}))},
    ket([["Nilai PO","Jumlah dipesan x harga PO; kosong bila harga PO tidak ada."],["Terlambat","Sudah dipesan atau datang sebagian dan lewat "+O.terlambatHari+" hari sejak tanggal PO."],["Sumber","Data PO Accurate dan pembelian di aplikasi; status sama dengan Pantau order di halaman admin."]])];
}
function lembarMinta(){
  var M=D.minta,tot={};
  M.rincian.forEach(function(x){if(x.status==="Ditolak")return;var k=(x.kode||x.nama);var t=tot[k]||(tot[k]={kode:x.kode,nama:x.nama,satuan:x.satuan,jumlah:0,bpb:{}});t.jumlah=Math.round((t.jumlah+Number(x.jumlah||0))*1000)/1000;t.bpb[x.doc]=1;});
  var per=Object.keys(tot).map(function(k){return tot[k];}).sort(function(a,b){return b.jumlah-a.jumlah;});
  return [{n:"Ringkasan",rows:[["Bulan",M.bulan],["Jumlah BPB",M.bpb],["Jumlah baris barang",M.baris],[""],["Status","BPB"]].concat(M.status.map(function(x){return [x.status,x.n];})).concat([[""],["Departemen","BPB"]]).concat(M.dept.map(function(x){return [x.dept,x.n];}))},
    {n:"Daftar BPB",rows:[["No BPB","Tanggal","Departemen","Pemohon","Status","No PPBJ","Jumlah baris"]].concat(M.daftar.map(function(d){return [d.doc,tgl(d.tgl),d.dept,d.by,d.status,d.ppbj,d.n];}))},
    {n:"Rincian barang",rows:[["No BPB","Tanggal","Departemen","Status","No PPBJ","Kode Barang","Nama Barang","Satuan","Jumlah"]].concat(M.rincian.map(function(x){return [x.doc,tgl(x.tgl),x.dept,x.status,x.ppbj,x.kode,x.nama,x.satuan,x.jumlah];}))},
    {n:"Total per barang",rows:[["Kode Barang","Nama Barang","Satuan","Jumlah diminta","Dalam BPB"]].concat(per.map(function(t){return [t.kode,t.nama,t.satuan,t.jumlah,Object.keys(t.bpb).length];}))},
    ket([["Jumlah barang","Tidak menghitung BPB berstatus Ditolak. Pengembalian (BPK) dan peminjaman (PJ) tidak ikut."],["Bulan","Menurut tanggal permintaan."]])];
}
function unduh(b){
  if(!D||!D[b]||D[b].galat){toast("Data bagian ini belum tersedia.",true);return;}
  var f={buffer:lembarBuffer,bpb:lembarBpb,order:lembarOrder,minta:lembarMinta}[b],nm={buffer:["Buffer"],bpb:["Progres BPB"],order:["Status Order"],minta:["Permintaan",D.minta&&D.minta.bulan]}[b];
  toast("Menyusun Excel...");simpanXlsx(nb(nm[0],nm[1]),f());
}
/* ---------- kejadian ---------- */
app.addEventListener("click",function(e){
  var t=e.target.closest("[data-unduh],[data-toggle],[data-of],[data-muat],[data-ulang]");if(!t)return;
  if(t.hasAttribute("data-unduh"))unduh(t.getAttribute("data-unduh"));
  else if(t.hasAttribute("data-of")){S.order=t.getAttribute("data-of");S.ordMaks=150;segar("order");}
  else if(t.hasAttribute("data-muat"))muatBagian(t.getAttribute("data-muat"),D&&D.minta&&D.minta.bulan);
  else if(t.hasAttribute("data-ulang"))muat(false);
  else{var k=t.getAttribute("data-toggle");if(k==="kritis"){S.kritis=!S.kritis;segar("buffer");}else if(k==="ordmore"){S.ordMaks=1e9;segar("order");}}
});
app.addEventListener("change",function(e){if(e.target&&e.target.id==="bln"&&/^\d{4}-\d{2}$/.test(e.target.value))muatBagian("minta",e.target.value);});
$("fLogin").addEventListener("submit",function(e){e.preventDefault();var v=$("pin").value.trim();if(!v){$("pin").focus();return;}$("lerr").textContent="";PIN=v;D=null;muat(true);});
$("btKeluar").addEventListener("click",function(){hapusPin();D=null;tampilLogin("");});
$("btReload").addEventListener("click",function(){muat(false);});
var p0=st("sctk_mgr")||st("sctk_mgr",undefined,true)||st("sctk_admin",undefined,true);
if(p0){PIN=p0;muat(false);}else tampilLogin("");
})();
