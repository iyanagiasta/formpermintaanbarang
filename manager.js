/* T199 + T205: Halaman Manager Gudang (khusus baca). Tampilan seperti halaman admin: menu kiri, tiap tab punya ruang sendiri.
   Data tiap bagian (mgrRingkas dengan "bagian") dimuat bertahap setelah masuk, disimpan selama sesi, dan disegarkan diam-diam bila lebih dari 5 menit.
   PIN hanya di sessionStorage (hilang saat tab ditutup). Tidak ada tombol yang mengubah data. */
(function(){
"use strict";
var API_URL="https://script.google.com/macros/s/AKfycbyVPrhw3xmk8D-73kgZQlesBB_1M6-Pc6vv3IUFMpa8jZx9bZmfGhzf_IFjKe3ZuYOMVw/exec";
var $=function(i){return document.getElementById(i);};
var MENU=[["Stok & Proyek",[["buffer","Material Buffer"],["proyek","Proyek"]]],["Transaksi",[["bpb","Progres BPB"],["order","Status Order"],["minta","Permintaan Barang"]]]];
var SUMBER={buffer:"buffer",proyek:"buffer",bpb:"bpb",order:"order",minta:"minta"},BAGIAN=["buffer","bpb","order","minta"];
var SEGAR=5*60000,DIAM=15*60000,SERENTAK=2;
var D={},AT={},DIB={},GL={},PERAN="",PIN="",GEN=0,ANTRI=[],JALAN={},BULAN="",aktifTerakhir=Date.now();
var S={tab:"buffer",q:{},n:{},order:"buka",tutupGrp:{},lipat:{}};
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function st(k,v,lokal){try{var s=lokal?localStorage:sessionStorage;if(v===undefined)return s.getItem(k)||"";if(v===null)s.removeItem(k);else s.setItem(k,v);}catch(e){return "";}return "";}
function json(s,def){try{var v=JSON.parse(s);return v&&typeof v==="object"?v:def;}catch(e){return def;}}
function api(b){return fetch(API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(b)}).then(function(r){return r.json();});}
var tT=0;function toast(m,bad){var t=$("toast");t.textContent=m;t.className="on"+(bad?" bad":"");clearTimeout(tT);tT=setTimeout(function(){t.className="";},bad?5000:2600);}
function nf(n){n=Number(n);return isFinite(n)?n.toLocaleString("id-ID",{maximumFractionDigits:3}):"";}
function rp(n){return n==null||n===""?"-":"Rp "+Math.round(Number(n)).toLocaleString("id-ID");}
function hr(n){return n==null?"":nf(n)+" hari";}
function tgl(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||""));return m?m[3]+"/"+m[2]+"/"+m[1]:String(s||"");}
function bulanLabel(b){var N=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"],m=/^(\d{4})-(\d{2})$/.exec(b||"");return m?N[Number(m[2])-1]+" "+m[1]:b;}
function bd(t,k){return '<span class="bd '+(k||"")+'">'+esc(t)+'</span>';}
function kelasSt(s){return s==="Aman"||s==="Sudah datang"?"ok":(s==="Menipis"||s==="Stok terbatas"||s==="Datang sebagian"||s==="Sudah dipesan")?"warn":(s==="Kurang"||s==="Habis"||s==="Belum dipesan")?"bad":"";}

/* ---------- komponen daftar ---------- */
function tiles(a){return '<div class="sum">'+a.map(function(x){return '<div class="tl '+(x[2]||"")+'"><b>'+nf(x[0])+'</b><span>'+esc(x[1])+'</span></div>';}).join("")+'</div>';}
function tbl(key,head,rows,kelas){
  if(!rows.length)return '<p class="note">Tidak ada data.</p>';
  function k(i){return kelas&&kelas[i]?' class="'+kelas[i]+'"':'';}
  return '<div class="tw" data-k="'+esc(key)+'"><table class="mt"><thead><tr>'+head.map(function(h,i){return '<th'+k(i)+'>'+esc(h)+'</th>';}).join("")+'</tr></thead><tbody>'+
    rows.map(function(r){return typeof r==="string"?r:'<tr>'+r.map(function(c,i){return '<td'+k(i)+'>'+c+'</td>';}).join("")+'</tr>';}).join("")+'</tbody></table></div>';
}
function batas(key){return S.n[key]||10;}
function lagi(key,total,satuan){
  var n=batas(key);if(total<=n)return total>10?'<p class="note">'+nf(total)+' '+satuan+'.</p>':'';
  return '<button type="button" class="gh more" data-more="'+esc(key)+'">Muat 10 lagi ('+nf(Math.min(n,total))+' dari '+nf(total)+' '+satuan+')</button>';
}
function potong(key,list){return list.slice(0,batas(key));}
/** Bagian yang bisa dilipat; pilihan diingat di perangkat. Saat mencari, semua terbuka. */
function blok(key,judul,ket,isi,bukaAwal){
  var buka=S.q[S.tab]?true:(S.lipat[key]==null?bukaAwal!==false:S.lipat[key]===1);
  return '<details class="blk"'+(buka?' open':'')+'><summary data-lipat="'+esc(key)+'">'+esc(judul)+(ket?' <small>'+esc(ket)+'</small>':'')+'</summary>'+isi+'</details>';
}
function cari(tab,list,teks){
  var q=S.q[tab];if(!q||!window.CARI)return list;
  var h=window.CARI.saring(list,q,teks,list.length||1).hasil;
  return list.filter(function(x){return h.indexOf(x)>=0;});
}

/* ---------- Material buffer ---------- */
function isiBuffer(){
  var B=D.buffer,h=B.hitung,q=S.q.buffer;
  var s=tiles([[h.Aman,"Aman","ok"],[h.Menipis,"Menipis","warn"],[h.Kurang,"Kurang","bad"],[h.Habis,"Habis","bad"]]);
  var kr=q?cari("buffer",B.barang,function(b){return [b.kode,b.nama,b.status,(b.paket||[]).join(" ")].join(" ");}):B.barang.filter(function(b){return b.status==="Habis"||b.status==="Kurang";});
  s+=blok("kritis",q?"Barang yang cocok":"Barang Kurang dan Habis",nf(kr.length)+" barang",
    tbl("kritis",["Barang","Buffer","Stok bebas","Kurang","Status","Paket"],potong("kritis",kr).map(function(b){return [esc(b.nama||b.kode)+'<small>'+esc(b.kode)+'</small>',nf(b.buffer)+" "+esc(b.satuan),nf(b.bebas),nf(b.kurang),bd(b.status,kelasSt(b.status)),esc((b.paket||[]).join(", "))];}),["","n","n","n","",""])+lagi("kritis",kr.length,"barang"));
  function rasio(p){return p.set>0?p.siap/p.set:1;}
  var pk=cari("buffer",B.paket,function(p){return p.nama+" "+p.penghambat.map(function(x){return x.nama+" "+x.kode;}).join(" ");}).slice().sort(function(a,b){return rasio(a)-rasio(b);});
  s+=blok("paket","Kesiapan paket buffer",nf(pk.length)+" paket",tbl("paket",["Paket","Siap","Barang penghambat"],potong("paket",pk).map(function(p){
    var pct=p.set>0?Math.min(100,Math.round(p.siap*100/p.set)):100,k=p.siap>=p.set?"":(p.siap<=0?"b":"w");
    return [esc(p.nama),'<div>'+nf(p.siap)+' dari '+nf(p.set)+' set</div><div class="bar2 '+k+'"><i style="width:'+pct+'%"></i></div>',p.penghambat.length?esc(p.penghambat.map(function(x){return x.nama+" (kurang "+nf(x.perlu)+" "+x.satuan+")";}).join(", ")):'<span class="mut">-</span>'];}))+lagi("paket",pk.length,"paket"));
  s+='<p class="note" id="nBeli">Nilai beli barang di bawah buffer, <b>perkiraan</b>: '+rp(B.perkiraan.nilaiBeli)+(B.perkiraan.tanpaHarga?' ('+B.perkiraan.tanpaHarga+' barang tanpa harga tidak dihitung)':'')+'. Dasar hitung: jumlah kurang x harga terakhir di sistem, belum dikurangi barang yang sudah dipesan.</p>';
  return s;
}
/* ---------- Proyek ---------- */
function teksProyek(p){return [p.ppbj,p.ket,p.dept,p.status].concat((p.items||[]).map(function(i){return i.nama+" "+i.kode;})).join(" ");}
function bermasalah(p){return p.status==="Kurang"||p.status==="Stok terbatas";}
function isiProyek(){
  var B=D.buffer,ph=B.proyekHitung,q=S.q.proyek;
  var s=tiles([[ph.Aman,"Aman","ok"],[ph["Stok terbatas"],"Stok terbatas","warn"],[ph.Kurang,"Kurang","bad"],[ph["Belum ada kebutuhan"],"Belum ada kebutuhan",""]]);
  var semua=cari("proyek",B.proyek,teksProyek),pb=semua.filter(bermasalah),lain=semua.filter(function(p){return !bermasalah(p);});
  s+=blok("proyek",q?"Proyek bermasalah yang cocok":"Proyek bermasalah",nf(pb.length)+" proyek",(pb.length?potong("proyek",pb).map(function(p){
    return '<details class="pj"'+(S.lipat["pj:"+p.ppbj]===1?' open':'')+'><summary data-lipat="'+esc("pj:"+p.ppbj)+'">'+bd(p.status,kelasSt(p.status))+' <b>'+esc(p.ppbj)+'</b> '+esc(p.ket||"")+' <span class="mut">'+esc(p.dept||"")+'</span></summary>'+
      tbl("pj:"+p.ppbj,["Barang","Sisa kebutuhan","Stok bebas","Kurang","Status"],p.items.map(function(i){return [esc(i.nama||i.kode),nf(i.sisa)+" "+esc(i.satuan),nf(i.bebas),nf(i.kurang),bd(i.status,kelasSt(i.status))];}),["","n","n","n",""])+'</details>';}).join(""):'<p class="note">Tidak ada proyek yang Kurang atau Stok terbatas.</p>')+lagi("proyek",pb.length,"proyek"));
  if(lain.length)s+=blok("proyekLain",q?"Proyek lain yang cocok":"Proyek tanpa masalah",nf(lain.length)+" proyek",
    tbl("proyekLain",["Proyek","Departemen","Status"],potong("proyekLain",lain).map(function(p){return [esc(p.ppbj)+'<small>'+esc(p.ket||"")+'</small>',esc(p.dept||""),bd(p.status,kelasSt(p.status))];}))+lagi("proyekLain",lain.length,"proyek"),!!q);
  return s+'<p class="note">Kebutuhan RAB dibanding stok bebas.</p>';
}
/* ---------- Progres BPB ---------- */
function isiBpb(){
  var P=D.bpb,q=S.q.bpb;
  var s=tiles(P.tahap.map(function(t){return [t.n,t.tahap+(t.lama?" ("+t.lama+" tertahan)":""),t.lama?"bad":(t.n?"warn":"ok")];}));
  s+='<p class="note">Tertahan = menunggu '+nf(P.batasLama)+' hari atau lebih pada tahap itu. Urut dari yang paling lama.</p>';
  P.tahap.forEach(function(t,i){
    var L=cari("bpb",t.list,function(x){return [x.doc,x.dept,x.by,x.nama,x.barang,x.ppbj].join(" ");});
    if(q&&!L.length)return;
    var key="bpb"+i;
    s+=blok(key,t.tahap,nf(t.n)+" BPB"+(t.lama?", "+nf(t.lama)+" tertahan":""),(L.length?tbl(key,["No BPB","Departemen","Pemohon","Menunggu","Hari","Barang","PPBJ"],potong(key,L).map(function(x){return [esc(x.doc),esc(x.dept||""),esc(x.by||""),esc(x.nama||""),nf(x.hari)+(x.lama?" "+bd("lama","bad"):""),esc(x.barang||""),esc(x.ppbj||"")];}),["","","","","n","",""]):'<p class="note">Tidak ada.</p>')+lagi(key,L.length,"BPB")+(t.n>t.list.length?'<p class="note">Hanya '+t.list.length+' terlama yang dikirim ke halaman ini.</p>':''),t.lama>0||(t.tahap==="Menunggu Manager Gudang"&&t.n>0));
  });
  if(q&&s.indexOf('class="blk"')<0)s+='<p class="note">Tidak ada BPB yang cocok.</p>';
  return s;
}
/* ---------- Status order (dikelompokkan per proyek; yang terlambat selalu di atas) ---------- */
var URUT_ST={"Datang sebagian":1,"Sudah dipesan":2,"Belum dipesan":3,"Sudah datang":4};
function nilaiUrut(x){return x.terlambat?0:(URUT_ST[x.status]||5);}
function grupOrder(L){
  var g={},urut=[];
  L.forEach(function(x){var k=x.ppbj||"-";if(!g[k]){g[k]={k:k,ket:x.ket,jenis:x.jenis,rows:[],telat:0,umur:0,buka:0};urut.push(g[k]);}var G=g[k];G.rows.push(x);if(x.terlambat){G.telat++;G.umur=Math.max(G.umur,x.umur||0);}if(x.status!=="Sudah datang")G.buka++;});
  urut.forEach(function(G){G.rows.sort(function(a,b){return nilaiUrut(a)-nilaiUrut(b)||(b.umur||0)-(a.umur||0);});});
  return urut.sort(function(a,b){return (b.telat>0)-(a.telat>0)||b.umur-a.umur||(b.buka>0)-(a.buka>0)||String(a.k).localeCompare(String(b.k),"id");});
}
function isiOrder(){
  var O=D.order,h=O.hitung,f=S.order;
  var s=tiles([[h["Belum dipesan"],"Belum ada PO","bad"],[h["Sudah dipesan"],"Sudah ber-PO","warn"],[h["Datang sebagian"],"Datang sebagian","warn"],[h["Sudah datang"],"Datang lengkap","ok"],[O.terlambat,"Lewat "+O.terlambatHari+" hari","bad"]]);
  var fs=[["buka","Belum lengkap"],["Belum dipesan","Belum ada PO"],["Sudah dipesan","Sudah ber-PO"],["Datang sebagian","Datang sebagian"],["Sudah datang","Datang lengkap"],["telat","Terlambat"],["semua","Semua"]];
  s+='<div class="chips">'+fs.map(function(x){return '<button type="button" data-of="'+esc(x[0])+'" class="'+(f===x[0]?"on":"")+'">'+esc(x[1])+'</button>';}).join("")+'</div>';
  var L=O.rows.filter(function(x){return f==="semua"?true:f==="buka"?x.status!=="Sudah datang":f==="telat"?x.terlambat:x.status===f;});
  L=cari("order",L,function(x){return [x.ppbj,x.ket,x.kode,x.nama,x.status,(x.po||[]).join(" "),(x.vendor||[]).join(" ")].join(" ");});
  var G=grupOrder(L),baris=[];
  potong("order",G).forEach(function(g){
    var tutup=!S.q.order&&S.tutupGrp[g.k];
    baris.push('<tr class="grp" data-grp="'+esc(g.k)+'"><td colspan="8"><span>'+(tutup?"▸":"▾")+' <b>'+esc(g.k)+'</b> '+esc(g.ket||"")+(g.jenis==="Buffer"?" (buffer)":"")+' <span class="mut">'+g.rows.length+' baris</span>'+(g.telat?" "+bd(g.telat+" terlambat","bad"):"")+'</span></td></tr>');
    if(!tutup)g.rows.forEach(function(x){baris.push([esc(x.nama||x.kode)+'<small>'+esc(x.kode)+'</small>',nf(x.dipesan)+" "+esc(x.satuan),nf(x.datang),bd(x.status,kelasSt(x.status))+(x.terlambat?" "+bd("terlambat","bad"):""),esc((x.po||[]).join(", ")),esc((x.vendor||[]).join(", ")),x.harga?rp(x.harga):"-",x.umur==null?"":hr(x.umur)]);});
  });
  s+=tbl("order",["Barang","Pesan","Datang","Status","No PO","Vendor","Harga PO","Umur"],baris,["","n","n","","","","n","n"])+lagi("order",G.length,"proyek");
  s+='<p class="note" id="nPo">'+nf(L.length)+' baris barang. Nilai PO barang yang belum datang lengkap: <b>'+rp(O.perkiraan.nilaiPoBuka)+'</b> ('+esc(O.perkiraan.dasar)+(O.perkiraan.tanpaHarga?'; '+O.perkiraan.tanpaHarga+' baris tanpa harga PO tidak dihitung':'')+').</p>';
  return s;
}
/* ---------- Permintaan barang ---------- */
function isiMinta(){
  var M=D.minta;
  var s=tiles([[M.bpb,"Jumlah BPB"],[M.baris,"Jumlah baris barang"]]);
  var daftar=cari("minta",M.daftar.slice().sort(function(a,b){return a.tgl<b.tgl?1:a.tgl>b.tgl?-1:0;}),function(x){return [x.doc,x.dept,x.by,x.status,x.ppbj,tgl(x.tgl)].join(" ");});
  var sts=cari("minta",M.status,function(x){return x.status;}),dep=cari("minta",M.dept,function(x){return x.dept||"(kosong)";}),top=cari("minta",M.top,function(x){return x.nama+" "+x.kode;});
  s+=blok("mSt","Per status","",tbl("mSt",["Status","BPB"],potong("mSt",sts).map(function(x){return [esc(x.status),nf(x.n)];}),["","n"])+lagi("mSt",sts.length,"status"));
  s+=blok("mDp","Per departemen","",tbl("mDp",["Departemen","BPB"],potong("mDp",dep).map(function(x){return [esc(x.dept||"(kosong)"),nf(x.n)];}),["","n"])+lagi("mDp",dep.length,"departemen"));
  s+=blok("mTop","5 barang paling banyak diminta","",tbl("mTop",["Barang","Jumlah diminta","Dalam BPB"],top.map(function(x){return [esc(x.nama||x.kode)+'<small>'+esc(x.kode)+'</small>',nf(x.jumlah)+" "+esc(x.satuan),nf(x.bpb)];}),["","n","n"]));
  s+=blok("mBpb","Daftar BPB",nf(daftar.length)+" BPB",tbl("mBpb",["No BPB","Tanggal","Departemen","Pemohon","Status","PPBJ","Baris"],potong("mBpb",daftar).map(function(x){return [esc(x.doc),esc(tgl(x.tgl)),esc(x.dept||""),esc(x.by||""),esc(x.status),esc(x.ppbj||""),nf(x.n)];}),["","","","","","","n"])+lagi("mBpb",daftar.length,"BPB"),!!S.q.minta);
  return s+'<p class="note">Jumlah barang tidak menghitung BPB yang Ditolak. Pengembalian (BPK) dan peminjaman (PJ) tidak ikut.</p>';
}
var ISI={buffer:isiBuffer,proyek:isiProyek,bpb:isiBpb,order:isiOrder,minta:isiMinta};
var JUDUL={buffer:"Material buffer",proyek:"Proyek",bpb:"Progres BPB yang sedang diproses",order:"Status order barang",minta:"Permintaan barang (BPB)"};
var PETUNJUK={buffer:"Cari barang / kode / paket",proyek:"Cari PPBJ / proyek / barang",bpb:"Cari No BPB / nama / barang",order:"Cari barang / PPBJ / PO / vendor",minta:"Cari No BPB / departemen / pemohon"};

/* ---------- ruang tiap tab ---------- */
function nama(t){var n=t;MENU.forEach(function(g){g[1].forEach(function(x){if(x[0]===t)n=x[1];});});return n;}
function buatRuang(){
  $("tabs").innerHTML=MENU.map(function(g){return '<div class="mgt">'+esc(g[0])+'</div>'+g[1].map(function(t){return '<button type="button" data-tab="'+t[0]+'">'+esc(t[1])+'</button>';}).join("");}).join("");
  $("isi").innerHTML=Object.keys(ISI).map(function(t){
    return '<section id="s-'+t+'" hidden><div class="sh"><h2>'+esc(JUDUL[t])+'</h2>'+(t==="minta"?'<input type="month" id="bln" aria-label="Pilih bulan">':'')+
      '<input class="cari" type="search" data-cari="'+t+'" placeholder="'+esc(PETUNJUK[t])+'" aria-label="'+esc(PETUNJUK[t])+'" autocomplete="off"><button type="button" class="gh" data-unduh="'+SUMBER[t]+'">Unduh Excel</button></div><div class="bdn" id="b-'+t+'"></div></section>';
  }).join("");
}
/** Menggambar isi satu tab; posisi gulir tabel dipertahankan. */
function gambar(t){
  var el=$("b-"+t);if(!el)return;var src=SUMBER[t],pos={};
  el.querySelectorAll(".tw").forEach(function(w){pos[w.getAttribute("data-k")]=[w.scrollTop,w.scrollLeft];});
  var h;
  if(D[src]){h=(GL[src]?'<p class="note err">Gagal disegarkan: '+esc(GL[src])+' Data di bawah adalah data sebelumnya.</p>':'');
    var simpanTab=S.tab;S.tab=t;try{h+=ISI[t]();}catch(e){h='<div class="card"><p class="err">Bagian ini tidak bisa ditampilkan: '+esc(e.message)+'</p></div>';}S.tab=simpanTab;}
  else if(GL[src])h='<div class="card"><p class="err">'+esc(GL[src])+'</p><button type="button" data-muat="'+src+'">Coba muat lagi</button></div>';
  else h='<p class="skel">Memuat... (bisa beberapa detik)</p>';
  el.innerHTML=h;
  el.querySelectorAll(".tw").forEach(function(w){var p=pos[w.getAttribute("data-k")];if(p){w.scrollTop=p[0];w.scrollLeft=p[1];}});
}
function gambarSumber(src){Object.keys(SUMBER).forEach(function(t){if(SUMBER[t]===src)gambar(t);});if(src==="minta"&&D.minta&&$("bln")&&document.activeElement!==$("bln"))$("bln").value=BULAN||D.minta.bulan;}
function kepala(){
  var src=SUMBER[S.tab];
  var t=JALAN[src]?(D[src]?"Menyegarkan...":"Memuat..."):(DIB[src]?"Data per "+DIB[src]:"");
  $("sub").textContent=t+(PERAN==="admin"?(t?" - ":"")+"pratinjau admin (tampilan sama dengan Manager Gudang)":"");
}
/* ---------- Perlu perhatian ---------- */
function perhatian(){
  var A=[],belum=[],gagal=[];
  function tambah(n,teks,tab,kelas,filter){if(n>0)A.push({n:n,teks:teks,tab:tab,k:kelas,f:filter||""});}
  BAGIAN.slice(0,3).forEach(function(s){if(!D[s])(GL[s]?gagal:belum).push(s==="buffer"?"buffer dan proyek":s==="bpb"?"BPB":"status order");});
  if(D.bpb){var mg=D.bpb.tahap.filter(function(t){return t.tahap==="Menunggu Manager Gudang";})[0],lama=0;D.bpb.tahap.forEach(function(t){lama+=t.lama||0;});
    if(mg)tambah(mg.n,"BPB menunggu persetujuan Manager Gudang","bpb","bad");
    tambah(lama,"BPB tertahan "+D.bpb.batasLama+" hari atau lebih (semua tahap)","bpb","warn");}
  if(D.order)tambah(D.order.terlambat,"baris order lewat "+D.order.terlambatHari+" hari","order","bad","telat");
  if(D.buffer){tambah(D.buffer.hitung.Habis,"barang buffer habis","buffer","bad");tambah(D.buffer.hitung.Kurang,"barang buffer kurang","buffer","warn");tambah(D.buffer.proyekHitung.Kurang,"proyek kekurangan material","proyek","bad");}
  var isi=A.length?'<div class="pl">'+A.map(function(x){return '<button type="button" class="'+x.k+'" data-buka="'+x.tab+'" data-f="'+x.f+'"><b>'+nf(x.n)+'</b>'+esc(x.teks)+'</button>';}).join("")+'</div>':(belum.length||gagal.length?'':'<p class="note">Tidak ada yang mendesak.</p>');
  if(belum.length)isi+='<p class="note">Masih memeriksa: '+esc(belum.join(", "))+'...</p>';
  if(gagal.length)isi+='<p class="note err">Belum bisa diperiksa (gagal dimuat): '+esc(gagal.join(", "))+'.</p>';
  var buka=S.lipat.perlu==null||S.lipat.perlu===1;
  $("perlu").innerHTML='<details class="blk"'+(buka?' open':'')+'><summary data-lipat="perlu">Perlu perhatian <small>'+(A.length?A.length+" hal":"")+'</small></summary>'+isi+'</details>';
}
function pilih(t,gulir){
  if(!ISI[t])return;S.tab=t;st("sctk_mgr_tab",t);
  Object.keys(ISI).forEach(function(x){$("s-"+x).hidden=x!==t;});
  document.querySelectorAll("#tabs [data-tab]").forEach(function(b){b.className=b.getAttribute("data-tab")===t?"on":"";});
  $("mnbtn").textContent="Menu: "+nama(t)+"  ▾";$("side").classList.remove("buka");
  var src=SUMBER[t];if(!D[src]||Date.now()-AT[src]>SEGAR)antre(src,true);
  kepala();
  if(gulir){var y=$("s-"+t).getBoundingClientRect().top+window.pageYOffset-8;window.scrollTo(0,Math.max(0,y));}
}
/* ---------- muat data bertahap ---------- */
function simpanCache(){
  var o={peran:PERAN,bulan:BULAN,d:{}};BAGIAN.forEach(function(s){if(D[s])o.d[s]={v:D[s],at:AT[s],dibuat:DIB[s]};});
  try{sessionStorage.setItem("sctk_mgr_data",JSON.stringify(o));}catch(e){try{sessionStorage.removeItem("sctk_mgr_data");}catch(e2){}}
}
function antre(src,dulu){
  if(JALAN[src])return;var i=ANTRI.indexOf(src);if(i>=0){if(!dulu)return;ANTRI.splice(i,1);}
  if(dulu)ANTRI.unshift(src);else ANTRI.push(src);jalankan();
}
function jalankan(){
  while(ANTRI.length&&Object.keys(JALAN).length<SERENTAK)ambil(ANTRI.shift());
}
function ambil(src){
  var gen=GEN,bulan=src==="minta"?BULAN:"",b={action:"mgrRingkas",pin:PIN,bagian:src};if(bulan)b.bulan=bulan;
  JALAN[src]=1;kepala();
  function selesai(){delete JALAN[src];kepala();jalankan();}
  function rusak(m){var baru=GL[src]!==m;GL[src]=m;if(baru){gambarSumber(src);perhatian();}selesai();}
  return api(b).then(function(r){
    if(gen!==GEN)return;
    if(!r||!r.ok){var m=(r&&r.msg)||"Gagal memuat data dari server.";if(/tidak dikenali/i.test(m)){keluar(m);return;}rusak(m);return;}
    if(src==="minta"&&bulan!==BULAN){delete JALAN[src];antre(src,true);return;}
    var x=r[src];if(!x||x.galat){rusak((x&&x.galat)||"Data belum tersedia.");return;}
    PERAN=r.peran;var sama=D[src]&&!GL[src]&&JSON.stringify(D[src])===JSON.stringify(x);
    D[src]=x;AT[src]=Date.now();DIB[src]=r.dibuat||"";delete GL[src];simpanCache();
    if(!sama){gambarSumber(src);perhatian();}
    selesai();
  }).catch(function(){if(gen!==GEN)return;rusak("Gagal terhubung ke server. Periksa internet lalu coba lagi.");});
}
function segarkanBasi(){
  if($("app").hidden||document.hidden||Date.now()-aktifTerakhir>DIAM)return;
  [SUMBER[S.tab]].concat(BAGIAN).forEach(function(s){if(D[s]&&Date.now()-AT[s]>SEGAR)antre(s);});
}
/* ---------- masuk / keluar ---------- */
function kosongkan(){GEN++;ANTRI=[];JALAN={};D={};AT={};DIB={};GL={};PERAN="";BULAN="";S.q={};S.n={};S.order="buka";S.tutupGrp={};st("sctk_mgr_data",null);$("isi").innerHTML="";$("perlu").innerHTML="";$("sub").textContent="";}
function tampilLogin(pesan){$("app").hidden=true;$("login").hidden=false;document.body.classList.remove("smtutup");$("lerr").textContent=pesan||"";$("pin").value="";$("btMasuk").disabled=false;$("btMasuk").textContent="Masuk";setTimeout(function(){try{$("pin").focus();}catch(e){}},30);}
function keluar(pesan){PIN="";st("sctk_mgr",null);st("sctk_mgr_keluar","1");kosongkan();tampilLogin(pesan||"");}
function tampilApp(){
  $("login").hidden=true;$("app").hidden=false;buatRuang();pasangMenu();
  Object.keys(ISI).forEach(gambar);perhatian();
  var t=st("sctk_mgr_tab");pilih(ISI[t]?t:"buffer");
  if(D.minta)$("bln").value=BULAN||D.minta.bulan;
}
/** Masuk: SATU permintaan dulu (agar kode salah hanya dihitung sekali), baru bagian lain menyusul. */
function masuk(pin){
  kosongkan();PIN=pin;var gen=GEN,src=SUMBER[st("sctk_mgr_tab")]||"buffer";
  $("lerr").textContent="";$("btMasuk").disabled=true;$("btMasuk").textContent="Memeriksa...";
  api({action:"mgrRingkas",pin:PIN,bagian:src}).then(function(r){
    if(gen!==GEN)return;
    if(!r||!r.ok){PIN="";tampilLogin((r&&r.msg)||"Gagal memuat data dari server.");return;}
    PERAN=r.peran;st("sctk_mgr",PIN);st("sctk_mgr_keluar",null);
    var x=r[src];if(x&&!x.galat){D[src]=x;AT[src]=Date.now();DIB[src]=r.dibuat||"";simpanCache();}else GL[src]=(x&&x.galat)||"Data belum tersedia.";
    $("btMasuk").disabled=false;$("btMasuk").textContent="Masuk";
    tampilApp();BAGIAN.forEach(function(s){if(s!==src)antre(s);});
  }).catch(function(){if(gen!==GEN)return;PIN="";tampilLogin("Gagal terhubung ke server. Periksa internet lalu coba lagi.");});
}
/** Muat ulang halaman dalam sesi yang sama: tampilkan simpanan seketika, segarkan yang sudah lama. */
function lanjut(pin){
  PIN=pin;var c=json(st("sctk_mgr_data"),null);
  if(c&&c.d){PERAN=c.peran||"";BULAN=c.bulan||"";BAGIAN.forEach(function(s){var x=c.d[s];if(x){D[s]=x.v;AT[s]=x.at;DIB[s]=x.dibuat;}});}
  tampilApp();
  BAGIAN.forEach(function(s){if(!D[s]||Date.now()-AT[s]>SEGAR)antre(s);});
}
function pasangMenu(){
  var K="sctk_menu_mgr";
  function pasang(t){$("app").classList.toggle("tutup",t);document.body.classList.toggle("smtutup",t);}
  pasang(st(K,undefined,true)==="min"&&window.innerWidth>860);
  $("smmin").onclick=function(){st(K,"min",true);pasang(true);};
  $("smbuka").onclick=function(){st(K,"buka",true);pasang(false);};
  $("mnbtn").onclick=function(){$("side").classList.toggle("buka");};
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
  if(!D[b]){toast("Data bagian ini belum tersedia.",true);return;}
  D.dibuat=DIB[b];
  var f={buffer:lembarBuffer,bpb:lembarBpb,order:lembarOrder,minta:lembarMinta}[b],nm={buffer:["Buffer"],bpb:["Progres BPB"],order:["Status Order"],minta:["Permintaan",D.minta&&D.minta.bulan]}[b];
  toast("Menyusun Excel...");simpanXlsx(nb(nm[0],nm[1]),f());
}
/* ---------- kejadian ---------- */
var app=$("app"),tCari=0;
app.addEventListener("click",function(e){
  var sm=e.target.closest("summary[data-lipat]");
  if(sm){var k=sm.getAttribute("data-lipat");if(!S.q[S.tab]){S.lipat[k]=sm.parentNode.open?0:1;if(k.indexOf("pj:")!==0)st("sctk_mgr_lipat",JSON.stringify(S.lipat,function(a,v){return a.indexOf("pj:")===0?undefined:v;}),true);}return;}
  var g=e.target.closest("tr[data-grp]");if(g){var kg=g.getAttribute("data-grp");S.tutupGrp[kg]=!S.tutupGrp[kg];gambar("order");return;}
  var t=e.target.closest("[data-tab],[data-unduh],[data-of],[data-more],[data-muat],[data-buka],#btReload,#btKeluar");if(!t)return;
  if(t.id==="btKeluar")keluar("");
  else if(t.id==="btReload"){BAGIAN.forEach(function(s){antre(s,s===SUMBER[S.tab]);});toast("Menyegarkan data...");}
  else if(t.hasAttribute("data-tab"))pilih(t.getAttribute("data-tab"));
  else if(t.hasAttribute("data-unduh"))unduh(t.getAttribute("data-unduh"));
  else if(t.hasAttribute("data-of")){S.order=t.getAttribute("data-of");delete S.n.order;gambar("order");}
  else if(t.hasAttribute("data-more")){var m=t.getAttribute("data-more");S.n[m]=batas(m)+10;gambar(S.tab);}
  else if(t.hasAttribute("data-muat")){var src=t.getAttribute("data-muat");delete GL[src];gambarSumber(src);perhatian();antre(src,true);}
  else if(t.hasAttribute("data-buka")){var tb=t.getAttribute("data-buka");if(t.getAttribute("data-f")){S.order=t.getAttribute("data-f");delete S.n.order;}S.q[tb]="";var c=document.querySelector('[data-cari="'+tb+'"]');if(c)c.value="";gambar(tb);pilih(tb,true);}
});
app.addEventListener("input",function(e){
  var c=e.target.getAttribute&&e.target.getAttribute("data-cari");if(!c)return;
  clearTimeout(tCari);var v=e.target.value.trim();tCari=setTimeout(function(){S.q[c]=v;S.n={};gambar(c);},200);
});
app.addEventListener("change",function(e){
  if(!e.target||e.target.id!=="bln"||!/^\d{4}-\d{2}$/.test(e.target.value))return;
  BULAN=e.target.value;delete D.minta;delete GL.minta;delete S.n.mBpb;gambarSumber("minta");antre("minta",true);
});
["click","keydown","scroll","touchstart"].forEach(function(n){window.addEventListener(n,function(){var diam=Date.now()-aktifTerakhir>DIAM;aktifTerakhir=Date.now();if(diam)segarkanBasi();},{passive:true,capture:true});});
document.addEventListener("visibilitychange",segarkanBasi);
setInterval(segarkanBasi,60000);
$("fLogin").addEventListener("submit",function(e){e.preventDefault();var v=$("pin").value.trim();if(!v){$("pin").focus();return;}masuk(v);});
S.lipat=json(st("sctk_mgr_lipat",undefined,true),{});
st("sctk_mgr",null,true);   // T205: kode yang dulu diingat permanen di perangkat dibuang
var p0=st("sctk_mgr")||(st("sctk_mgr_keluar")?"":st("sctk_admin"));
if(p0)lanjut(p0);else tampilLogin("");
})();
