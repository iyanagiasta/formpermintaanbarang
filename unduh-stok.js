/* T244: Unduh stok per sumber (Accurate saja, Moka saja, Bekas saja, atau Semua) di Stok & Harga. Dipakai tampilan baru (stok-baru.js) dan tampilan lama (admin.html drawStok).
   - Hanya membaca: aksi server adminStokList (sudah ada sejak dulu), jadi tidak perlu Code.gs baru. Isi berkas selalu angka terbaru dari server; jumlah di layar dari indeks bersama (cari-indeks.js).
   - Kode rak hanya ada di indeks bersama, jadi digabungkan lewat kode barang.
   - Berkas Semua sama dengan "Unduh semua stok" yang lama: kolom, urutan, dan barang kosong ikut. Tanpa harga dan nilai rupiah (keputusan Iyan 27 Des 2026). */
var UDS=(function(){
  "use strict";
  var W=window,D=document,PIL=[["Accurate","Accurate saja"],["Moka","Moka saja"],["Bekas","Bekas saja"],["Semua","Semua"]],PUTUS="Gagal terhubung ke server.";
  function kunci(k){return String(k==null?"":k).trim().toUpperCase();}
  function sumb(x){return x&&x.length?x:typeof SUMB!=="undefined"&&SUMB.length?SUMB:["Bekas","Moka","Accurate"];}
  function adaIdx(){return !!(W.IDX&&IDX.ada());}
  function nf(n){return Number(n||0).toLocaleString("id-ID");}
  /** Barang yang masuk berkas. L = [{kode,q}], kode = daftar kode hasil pencarian (null = seluruh stok). "Kosong" = stok sumber itu 0; stok minus tetap ikut supaya terlihat. */
  function saring(L,sumber,kosong,kode,sm){
    var i=sumb(sm).indexOf(sumber);return L.filter(function(x){return (!kode||kode[kunci(x.kode)])&&(sumber==="Semua"||kosong||(Number(x.q[i])||0)!==0);});
  }
  /** Isi lembar Excel. rak = peta kode ke rak. */
  function baris(L,sumber,rak,sm){
    sm=sumb(sm);if(sumber!=="Semua"){var i=sm.indexOf(sumber);return [["Kode Barang","Nama Barang","Satuan","Rak","Qty"]].concat(L.map(function(x){return [x.kode,x.nama,x.satuan||"",rak[kunci(x.kode)]||"",x.q[i]||0];}));}
    var iB=sm.indexOf("Bekas"),iM=sm.indexOf("Moka"),iA=sm.indexOf("Accurate");
    return [["Kode Barang","Nama Barang","Stok Moka","Stok Accurate","Stok Bekas","Total Stok"]].concat(L.map(function(x){return [x.kode,x.nama,x.q[iM]||0,x.q[iA]||0,x.q[iB]||0,x.total];}));
  }
  /** "Stok Accurate 27-12-2026.xlsx"; hasil pencarian: "Stok Accurate 27-12-2026 - gate valve.xlsx", supaya tidak dikira seluruh stok. */
  function nama(sumber,q){var d=new Date(),p=function(n){return String(n).padStart(2,"0");};return NB.buat("xlsx","Stok "+sumber+" "+p(d.getDate())+"-"+p(d.getMonth()+1)+"-"+d.getFullYear(),q||"");}
  function petaKode(L){var m={};L.forEach(function(x){m[kunci(x.kode)]=1;});return m;}
  function petaRak(){var m={};if(adaIdx())IDX.semua().forEach(function(b){if(b.rak)m[kunci(b.kode)]=b.rak;});return m;}
  function gaya(){
    if(D.getElementById("ud-css"))return;var s=D.createElement("style");s.id="ud-css";
    s.textContent="#pane .ud{padding:16px 18px 18px;max-width:760px}#pane .ud fieldset{border:0;margin:0 0 14px;padding:0;min-width:0}#pane .ud legend{padding:0;margin:0 0 6px;font-weight:600}"+
      "#pane .ud .ud-s{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1.5px solid var(--ink)}#pane .ud .ud-s label{display:block;margin:0;padding:10px 12px 11px;cursor:pointer;border-left:1.5px solid var(--ink);color:var(--ink);font-size:14.5px;line-height:1.3}#pane .ud .ud-s label:first-child{border-left:0}"+
      "#pane .ud .ud-s input{position:absolute;opacity:0;width:1px;height:1px;min-height:0}#pane .ud .ud-s b{display:block;font-family:\"Barlow Condensed\",\"Arial Narrow\",sans-serif;font-size:27px;line-height:1.05;font-variant-numeric:tabular-nums}#pane .ud .ud-s label.on{background:#ffc800;color:#17202b}#pane .ud .ud-s label:focus-within{outline:3px solid var(--ink);outline-offset:2px;position:relative;z-index:1}"+
      "#pane .ud .ud-p{display:flex;gap:9px;align-items:center;min-height:38px;margin:0;font-size:14.5px;color:var(--ink);cursor:pointer;overflow-wrap:anywhere}#pane .ud .ud-p input{width:18px;height:18px;min-height:0;margin:0;flex:none}#pane .ud .ud-p.mati{cursor:default}#pane .ud .ud-k{font-size:13.5px;line-height:1.5;color:var(--mut);margin:12px 0 0;overflow-wrap:anywhere}#pane .ud .ud-b{display:flex;gap:12px;align-items:center;flex-wrap:wrap}"+
      "@media(max-width:620px){#pane .ud{padding:14px}#pane .ud .ud-s{grid-template-columns:repeat(2,minmax(0,1fr))}#pane .ud .ud-s label:nth-child(3){border-left:0}#pane .ud .ud-s label:nth-child(n+3){border-top:1.5px solid var(--ink)}#pane .ud .ud-b button{width:100%}}";
    D.head.appendChild(s);
  }
  /** opt: {q: kata cari yang sedang terisi, cocok: function(){return daftar barang hasil pencarian;}, semua: function(){return daftar cadangan bila indeks belum ada;}, judul: true untuk tampilan lama} */
  function mount(el,api,toast,opt){
    opt=opt||{};gaya();var q=String(opt.q||"").trim(),S={s:"Accurate",kosong:false,cari:false,sibuk:""},L=null,K=null;
    function data(){L=adaIdx()?IDX.semua().filter(function(b){return b.jasa!==1;}):(opt.semua&&opt.semua())||null;if(q){var c=opt.cocok&&opt.cocok();if(!c&&adaIdx())c=IDX.stokList(q,{hanyaStok:false,semua:true}).data;K=c?petaKode(c):null;}}
    function hit(s,kosong,cari){return L?saring(L,s,kosong,cari?K:null).length:null;}
    function gambar(){
      var sm=S.s==="Semua",n=hit(S.s,S.kosong,S.cari),kata=n==null?"":", "+nf(n)+" barang",f=el.contains(D.activeElement)?D.activeElement.getAttribute("data-u"):null;
      el.innerHTML='<div class="card ud">'+(opt.judul?'<b>Unduh stok</b>':"")+
        '<fieldset><legend>Stok yang diunduh</legend><div class="ud-s">'+PIL.map(function(p){var on=S.s===p[0],c=hit(p[0],S.kosong,S.cari);return '<label class="'+(on?"on":"")+'"><input type="radio" name="uds" data-u="s-'+p[0]+'" value="'+p[0]+'"'+(on?" checked":"")+(S.sibuk?" disabled":"")+'>'+p[1]+'<b>'+(c==null?"-":nf(c))+'</b>barang</label>';}).join("")+'</div></fieldset>'+
        (q&&K?'<fieldset><legend>Barang</legend><label class="ud-p"><input type="radio" name="udc" data-u="c-0" value="0"'+(S.cari?"":" checked")+(S.sibuk?" disabled":"")+'><span>Seluruh stok</span></label><label class="ud-p"><input type="radio" name="udc" data-u="c-1" value="1"'+(S.cari?" checked":"")+(S.sibuk?" disabled":"")+'><span>Hanya hasil pencarian "'+esc(q)+'" ('+nf(hit(S.s,S.kosong,true))+' barang)</span></label></fieldset>':"")+
        '<label class="ud-p'+(sm?" mati":"")+'" style="margin-bottom:12px"><input type="checkbox" data-u="kosong"'+(sm||S.kosong?" checked":"")+(sm||S.sibuk?" disabled":"")+'><span>'+(sm?"Barang kosong selalu ikut di berkas Semua":"Sertakan yang kosong")+'</span></label>'+
        '<div class="ud-b"><button type="button" class="sv" data-u="unduh"'+(S.sibuk||n===0?" disabled":"")+'>'+(S.sibuk||(n===0?"Tidak ada barang untuk diunduh":"Unduh "+(sm?"semua stok":"stok "+S.s)+kata))+'</button></div>'+
        '<p class="ud-k">Nama berkas: '+esc(nama(S.s,S.cari?q:""))+'<br>Isi: '+(sm?"Kode Barang, Nama Barang, Stok Moka, Stok Accurate, Stok Bekas, Total Stok":"Kode Barang, Nama Barang, Satuan, Rak, Qty")+'. Tanpa harga. Stok di sistem tidak berubah.</p></div>';
      if(f){var e=el.querySelector('[data-u="'+f+'"]');if(e&&!e.disabled)e.focus({preventScroll:true});}
    }
    async function unduh(){
      if(S.sibuk)return;if(BUSY){toast("Tunggu, masih ada pekerjaan lain yang berjalan.",true);return;}BUSY=true;S.sibuk="Menyiapkan...";gambar();
      try{
        var r=await api({action:"adminStokList",q:"",hanyaStok:false,semua:true});
        if(!r||!r.ok)toast((r&&r.msg)||"Gagal.",true);
        else{
          var rak=petaRak(),X=saring(r.data||[],S.s,S.kosong,S.cari?K:null,r.sumber),satu=S.s!=="Semua";
          if(!X.length)toast("Tidak ada barang untuk diunduh.",true);
          else if(unduhXlsx(nama(S.s,S.cari?q:""),satu?"Stok "+S.s:"Stok",baris(X,S.s,rak,r.sumber),satu?[16,46,10,20,12]:[16,44,12,14,12,12]))toast("Unduhan siap: "+nf(X.length)+" barang."+(satu&&!adaIdx()?" Kolom Rak kosong karena data rak belum termuat. Tekan Segarkan, lalu unduh lagi.":""));
        }
      }catch(e){toast(PUTUS,true);}
      BUSY=false;S.sibuk="";if(el.isConnected){data();gambar();}
    }
    el.onchange=function(e){var t=e.target,u=t.getAttribute("data-u")||"";if(S.sibuk)return;if(/^s-/.test(u))S.s=t.value;else if(/^c-/.test(u))S.cari=t.value==="1";else if(u==="kosong")S.kosong=t.checked;else return;gambar();};
    el.onclick=function(e){var b=e.target.closest('[data-u="unduh"]');if(b&&el.contains(b)&&!b.disabled)unduh();};
    data();gambar();
    if(!L&&W.IDX)Promise.resolve(IDX.siap()).then(function(){if(el.isConnected&&!S.sibuk){data();gambar();}},function(){/* jumlah tidak tampil, unduhan tetap bisa */});
  }
  return {mount:mount,saring:saring,baris:baris,nama:nama};
})();
window.UDS=UDS;
