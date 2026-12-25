/* T230: susunan baru untuk semua tab admin yang belum punya susunan sendiri (Mutasi: mutasi-baru.js, Stok & Harga: stok-baru.js).
   Cara kerja: isi tab tetap digambar kode lamanya. Sesudah itu, sebelum layar digambar, elemen ASLINYA dipindahkan ke susunan yang sama di semua tab:
     kepala  : isian utama tab (cari, bulan, judul) sebagai baris besar bergaris bawah, lalu pilihan dan tombol; menempel di atas saat digulir
     rak     : angka ringkas sebagai dus (rak-admin.js, T228)
     kiri    : daftar atau isi utama
     kanan   : label kardus = tempat bekerja (isian, simpan, unggah) atau dokumen yang dipilih
     kaki    : petunjuk
   Karena elemennya sama (bukan salinan), tombol, isian, saringan, dan permintaan ke server tidak berubah. Tombol "Tampilan lama" mengembalikan tiap elemen
   persis ke tempat asalnya, isian yang belum disimpan ikut terbawa.
   Resep tiap tab ada di susun-resep.js. Gaya di susun-admin.css (di atas gaya T226, admin-baru.css). */
var SSN=(function(){
  "use strict";
  var W=window,D=document,RESEP={},mo=null,moGaya=null,ukur=null,BUKA={},nyala=true;
  try{nyala=!!(W.CSS&&CSS.supports&&CSS.supports("selector(&)")&&CSS.supports("selector(:not(.a,.b))"));}catch(e){nyala=false;}

  /* ---------- ruang tab ---------- */
  function bersihTeks(s){return String(s==null?"":s).replace(/\s+/g," ").trim();}
  function semuaRuang(){
    var a=[],p=D.getElementById("pane");
    try{var I=W.NAVT.inst();Object.keys(I).forEach(function(id){var x=I[id];if(x&&x.el&&!x.bingkai)a.push({el:x.el,t:x.t,id:id});});}catch(e){/* bingkai: tanpa pengelola tab */}
    if(p&&!p.hidden&&!p.classList.contains("nbk")&&!a.some(function(x){return x.el===p;}))a.push({el:p,t:String(W.TAB||""),id:"_"});
    return a;
  }
  function pakai(t){return nyala&&!!RESEP[t]&&!!W.TPL&&W.TPL.baru(t);}

  /* ---------- memindahkan dan mengembalikan ---------- */
  function pindahkan(S,n,tuj,sblm){
    if(!n||!tuj||n===tuj||n.contains(tuj))return n;
    if(n.hasAttribute("data-sn")){tuj.insertBefore(n,sblm||null);return n;}   // buatan susunan ini, bukan milik tab
    if(!S.asal.has(n)){var ph=D.createComment("sn");n.parentNode.insertBefore(ph,n);S.asal.set(n,ph);S.urut.push(n);}
    tuj.insertBefore(n,sblm||null);   // bukan moveBefore: di Chromium halaman bisa mati bila elemen dipindah selagi digulir halus (ketahuan di Buffer Paket, tombol + Paket baru)
    S.rumah.set(n,tuj);return n;
  }
  function kelas(S,n,c){c.split(" ").forEach(function(x){if(n&&!n.classList.contains(x)){n.classList.add(x);S.kelas.push([n,x]);}});return n;}
  function buatEl(S,tag,cls,html){var e=D.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;e.setAttribute("data-sn","1");if(S)S.tambah.push(e);return e;}
  function tombol(S,cls,teks,fn){var b=buatEl(S,"button",cls);b.type="button";b.textContent=teks;b.onclick=fn;return b;}
  /** Mengembalikan semua elemen ke tempat asalnya, urut dari yang terakhir dipindah. */
  function lepas(S){
    var a=D.activeElement,fk=a&&S.w.contains(a)?a:null,y=W.scrollY;
    if(S.gaya)S.gaya.disconnect();if(ukur)ukur.unobserve(S.w);
    S.tambah.forEach(function(e){if(e!==S.root&&!S.root.contains(e)&&e.parentNode)e.remove();});
    for(var i=S.urut.length-1;i>=0;i--){
      var n=S.urut[i],ph=S.asal.get(n),rm=S.rumah.get(n),x=n;if(!ph||!ph.parentNode)continue;
      if(!S.root.contains(n)){ph.remove();continue;}   // sudah diganti kode tab
      while(x.parentNode&&x.parentNode!==rm&&x.parentNode!==S.root)x=x.parentNode;   // tema.js dapat membungkusnya (tabel, petunjuk): bungkusnya ikut
      if(x.parentNode!==rm)x=n;
      ph.parentNode.replaceChild(x,ph);
    }
    S.tambah.forEach(function(e){if(e!==S.root&&e.parentNode)e.remove();});
    S.kelas.forEach(function(k){k[0].classList.remove(k[1]);if(k[1]==="sn-dok"||k[1]==="kp-d")k[0].classList.remove("sn-on");});S.batal.forEach(function(f){f();});
    if(S.root.parentNode){[S.ki,S.kn,S.kk,S.bw].forEach(function(b){while(b&&b.firstChild){if(b.firstChild.nodeType===1&&!b.firstChild.hasAttribute("data-sn"))S.root.parentNode.insertBefore(b.firstChild,S.root);else b.firstChild.remove();}});S.root.remove();}
    if(S.w.__sn===S)S.w.__sn=null;
    if(fk&&fk.isConnected&&D.activeElement!==fk)try{fk.focus({preventScroll:true});}catch(e){/* abaikan */}
    if(S.w.isConnected&&Math.abs(W.scrollY-y)>2)W.scrollTo(0,y);
  }

  /* ---------- pembantu resep ---------- */
  var IK={cari:"M27 27 37 37M17 31a14 14 0 1 1 0-28 14 14 0 0 1 0 28Z",pilih:"M6 13 20 27 34 13",tulis:"M5 35 8 25 27 6 34 13 15 32ZM23 10 30 17"};
  function pembantu(S){
    var k={S:S,w:S.w,t:S.t};
    function el(x){return typeof x==="string"?S.w.querySelector(x):x;}
    k.q=el;k.qq=function(s,r){return [].slice.call((r||S.w).querySelectorAll(s));};
    k.anak=function(s){return [].filter.call(S.w.children,function(c){return c!==S.root&&c.matches(s);});};
    k.buat=function(tag,cls,html){return buatEl(S,tag,cls,html);};
    k.kelas=function(x,c){return kelas(S,el(x),c);};
    k.pindah=function(x,tuj,sblm){return pindahkan(S,el(x),tuj,sblm);};
    k.kiri=S.ki;k.kanan=S.kn;k.kaki=S.kk;k.kepala=S.kp;
    k.isi=function(x){var e=el(x);return e?bersihTeks(e.textContent):"";};
    /** Isian utama: kotak cari, pilihan bulan, atau tanggal. */
    k.utama=function(x,ikon,nama){var n=el(x);if(!n)return null;pindahkan(S,n,S.ut);if(ikon)S.ut.setAttribute("data-ik",ikon);
      if(nama&&!n.getAttribute("aria-label")){n.setAttribute("aria-label",nama);S.batal.push(function(){n.removeAttribute("aria-label");});}return n;};
    /** Judul besar: elemen judul yang sudah ada, atau kalimat keadaan. */
    k.judul=function(teks,asli){var h=buatEl(S,"h2","sn-jd");h.textContent=teks;S.ut.classList.add("jdl");S.ut.appendChild(h);if(asli)kelas(S,asli,"sn-hilang");return h;};
    k.sembunyi=function(){[].forEach.call(arguments,function(x){var n=el(x);if(n)kelas(S,n,"sn-hilang");});};
    k.saring=function(){[].forEach.call(arguments,function(x){(typeof x==="string"?k.qq(x):[x]).forEach(function(n){if(n)pindahkan(S,n,S.sr);});});};
    k.alat=function(){[].forEach.call(arguments,function(x){(typeof x==="string"?k.qq(x):[x]).forEach(function(n){if(n)pindahkan(S,n,S.al);});});};
    /** Baris isian penyaring di bawah kepala (tidak menempel). */
    k.isian=function(){var b=S.sg||(S.sg=buatEl(S,"div","sn-sg"));if(!b.parentNode){S.root.insertBefore(b,S.rkb&&S.rkb.parentNode?S.rkb:S.dua);
        var g=S.sgt=buatEl(S,"button","sn-sgt gh"),on=!!S.el.__snSg,tanda=function(){b.classList.toggle("buka",on);g.textContent=on?"Tutup saringan":"Saringan";g.setAttribute("aria-expanded",on);};g.type="button";g.onclick=function(){on=!on;S.el.__snSg=on;tanda();};tanda();}/* di HP saringan dilipat */[].forEach.call(arguments,function(x){(typeof x==="string"?k.qq(x):[x]).forEach(function(n){if(n)pindahkan(S,n,b);});});return b;};
    k.rak=function(x){var n=el(x);if(!n)return null;S.rkb=S.rkb||buatEl(S,"div","sn-rk");if(!S.rkb.parentNode)S.root.insertBefore(S.rkb,S.dua);return pindahkan(S,n,S.rkb);};
    k.keKiri=function(){[].forEach.call(arguments,function(x){(typeof x==="string"?k.qq(x):[x]).forEach(function(n){if(n)pindahkan(S,n,S.ki);});});};
    k.keKaki=function(){[].forEach.call(arguments,function(x){(typeof x==="string"?k.qq(x):[x]).forEach(function(n){if(n)pindahkan(S,n,S.kk);});});};
    /** Label kardus: judul + isi. buka: true = tetap terbuka di layar sempit. */
    k.dus=function(judul,isi,o){
      o=o||{};var kn=S.t+"|"+judul,s=buatEl(S,"section","sn-ds"+(o.simpanJudul?"":" jd0")+(o.kelas?" "+o.kelas:"")),h=buatEl(S,"h2","sn-dsj"),b=buatEl(S,"button",""),i=buatEl(S,"div","sn-dsi");
      b.type="button";b.textContent=judul;h.appendChild(b);s.appendChild(h);s.appendChild(i);
      if(BUKA[kn]===1||(o.buka&&BUKA[kn]!==0))s.classList.add("buka");if(BUKA[kn]===0)s.classList.add("tutup");
      function tanda(){b.setAttribute("aria-expanded",i.offsetParent!==null||!s.isConnected?"true":"false");}
      b.onclick=function(){var kini=i.offsetHeight>0;BUKA[kn]=kini?0:1;s.classList.toggle("buka",!kini);s.classList.toggle("tutup",kini);tanda();};
      (o.di||S.kn).appendChild(s);[].concat(isi).forEach(function(x){var n=el(x);if(!n)return;pindahkan(S,n,i);});
      s.__tanda=tanda;b.setAttribute("aria-expanded","true");return s;};
    /** Bagian selebar halaman di bawah kiri dan kanan. */
    k.bawah=function(){if(!S.bw){S.bw=buatEl(S,"div","sn-bw sn-ki");S.root.insertBefore(S.bw,S.kk);}[].forEach.call(arguments,function(x){if(el(x))pindahkan(S,el(x),S.bw);});return S.bw;};
    k.buka=function(d){if(d&&!d.open){d.open=true;S.batal.push(function(){d.open=false;});}kelas(S,d,"sn-dt");return d;};   // lipatan yang dibuka oleh susunan baru ditutup lagi saat dikembalikan
    k.atas=function(){S.dua.classList.add("atas");};   // tabel lebar: label kardus berjajar di atas tabel, tertutup sampai dibuka
    k.dok=function(o){S.dok=o;};
    k.lanjut=function(f){S.lanjut=f;};
    return k;
  }

  /* ---------- menyusun satu ruang ---------- */
  function buatSusunan(el,t,w){
    var S={el:el,t:t,w:w,asal:new Map(),rumah:new Map(),urut:[],tambah:[],kelas:[],batal:[]},a=D.activeElement,fk=a&&w.contains(a)?a:null,s0=null,s1=null,y=W.scrollY;
    if(fk)try{s0=fk.selectionStart;s1=fk.selectionEnd;}catch(e){s0=null;}
    S.root=buatEl(S,"div","sn sn-"+t);S.kp=buatEl(S,"div","sn-kp");S.ut=buatEl(S,"div","sn-ut");S.br=buatEl(S,"div","sn-br");S.sr=buatEl(S,"div","sn-sr");S.al=buatEl(S,"div","sn-al");
    S.dua=buatEl(S,"div","sn-dua");S.ki=buatEl(S,"div","sn-ki");S.kn=buatEl(S,"div","sn-kn");S.kk=buatEl(S,"div","sn-kk");
    S.br.appendChild(S.sr);S.br.appendChild(S.al);S.kp.appendChild(S.ut);S.kp.appendChild(S.br);S.root.appendChild(S.kp);S.dua.appendChild(S.ki);S.dua.appendChild(S.kn);S.root.appendChild(S.dua);S.root.appendChild(S.kk);
    w.insertBefore(S.root,w.firstChild);
    var k=S.k=pembantu(S),ok;
    try{ok=RESEP[t].susun(k);}catch(e){ok=false;if(W.console)console.warn("susunan "+t,e);}
    if(ok===false){lepas(S);return null;}
    w.__sn=S;if(S.sgt)S.al.appendChild(S.sgt);kosongkan(S);sisa(S);kosongkan(S);
    S.ut.classList.toggle("sn-hilang",!S.ut.childElementCount);S.sr.classList.toggle("sn-hilang",!S.sr.childElementCount);var nAl=S.al.childElementCount-(S.sgt?1:0);S.al.classList.toggle("sn-hampa",!nAl);S.br.classList.toggle("sn-hampa",!S.sr.childElementCount&&!nAl);if(!nAl&&!S.sgt)S.al.classList.add("sn-hilang");
    if(S.dok)pasangDok(S);
    S.dua.classList.toggle("satu",!S.kn.childElementCount);
    lebar(S);if(W.ResizeObserver){if(!ukur)ukur=new ResizeObserver(function(L){L.forEach(function(x){var s=x.target.__sn;if(s)lebar(s);});});ukur.observe(w);}
    if(S.lanjut)S.lanjut(k);
    if(fk&&fk.isConnected&&D.activeElement!==fk)try{fk.focus({preventScroll:true});if(s0!=null)fk.setSelectionRange(s0,s1);}catch(e){/* abaikan */}
    if(el.isConnected&&!el.hidden&&Math.abs(W.scrollY-y)>2)W.scrollTo(0,y);
    return S;
  }
  /** Bagian tab yang tidak disebut resep: petunjuk ke kaki, selebihnya ke kiri menurut urutan asalnya. Berlaku juga untuk bagian yang disisipkan belakangan. */
  function petunjuk(n){return n.matches("details.pet")||(n.classList.contains("note")&&!n.id&&bersihTeks(n.textContent).length>150);}
  function hanyaPetunjuk(n){return [].every.call(n.childNodes,function(c){return c.nodeType===3?!/\S/.test(c.nodeValue):c.nodeType!==1||petunjuk(c)||c.classList.contains("sn-hilang")||(!bersihTeks(c.textContent)&&!c.querySelector("input:not([type=file],[type=hidden]),button,select,textarea,img,canvas,svg"));});}
  function sisa(S){
    var awal=true;[].slice.call(S.w.children).forEach(function(n){
      if(n===S.root){awal=false;return;}if(n.hasAttribute("data-sn")||/^(SCRIPT|STYLE)$/.test(n.tagName))return;
      if(n.classList.contains("card")&&hanyaPetunjuk(n))[].slice.call(n.children).forEach(function(c){if(petunjuk(c))pindahkan(S,c,S.kk);});   // judul dan isinya sudah pindah: petunjuknya ke kaki
      var pet=petunjuk(n);
      pindahkan(S,n,pet?S.kk:S.ki,awal&&!pet&&S.jadi?S.ki.firstChild:null);});
    S.jadi=true;
  }
  /** Wadah lama yang isinya sudah pindah semua disembunyikan. */
  function kosongkan(S){
    S.asal.forEach(function(ph){var p=ph.parentNode,n=0;
      while(p&&p!==S.w&&n++<6&&!p.hasAttribute("data-sn")){
        var sisaIsi=[].some.call(p.childNodes,function(c){return c.nodeType===3?/\S/.test(c.nodeValue):c.nodeType===1&&!c.classList.contains("sn-hilang")&&!/^(INPUT)$/.test(c.tagName+(c.type==="hidden"||c.type==="file"||c.style.display==="none"?"":"x"));});
        if(sisaIsi)break;kelas(S,p,"sn-hilang");p=p.parentNode;}});
  }
  function lebar(S){
    var w=S.root.clientWidth||S.lb||(W.innerWidth-(W.innerWidth>860?260:28)),x=w>=960?"w1":w>=700?"w2":"w3",m=S.root;if(S.root.clientWidth)S.lb=w;
    if(S.kl!==x){["w1","w2","w3"].forEach(function(c){m.classList.toggle(c,c===x);});S.kl=x;}
    m.classList.toggle("lbr",w>=1240);
    var z=1,a=0;try{z=parseFloat(getComputedStyle(S.el).zoom)||1;}catch(e){z=1;}
    try{a=MTB.bersama.navT()/z;}catch(e){a=0;}
    var h=S.kp.getBoundingClientRect().height/z;m.style.setProperty("--sn-top",a+"px");m.style.setProperty("--sn-th",Math.round(a+(x==="w3"?0:h))+"px");
    if(S.ukurLain)S.ukurLain();
  }

  /* ---------- daftar dokumen di kiri, dokumen terpilih di label kardus ---------- */
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function ingatan(S){return S.el.__snPilih||(S.el.__snPilih={});}
  function pasangDok(S){
    var o=S.dok;S.df=buatEl(S,"div","sn-df");S.ki.insertBefore(S.df,o.sebelum?S.k.q(o.sebelum):S.ki.firstChild);
    S.tut=tombol(S,"sn-tut","Tutup",function(){ingatan(S).lembar=false;gambarDok(S);});S.tirai=tombol(S,"sn-tirai","",function(){ingatan(S).lembar=false;gambarDok(S);});S.tirai.setAttribute("aria-label","Tutup rincian");
    S.kn.insertBefore(S.tut,S.kn.firstChild);S.dua.appendChild(S.tirai);S.dua.classList.add("dok");
    S.df.addEventListener("click",function(e){var b=e.target.closest(".sn-b");if(!b)return;var P=ingatan(S);P.kunci=b.getAttribute("data-k");P.lembar=true;gambarDok(S,true);});
    S.df.addEventListener("keydown",function(e){if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;var L=[].slice.call(S.df.querySelectorAll(".sn-b")),i=L.indexOf(D.activeElement);if(i<0)return;var n=L[i+(e.key==="ArrowDown"?1:-1)];if(n){e.preventDefault();n.focus();if(S.kl!=="w3")n.click();}});
    gambarDok(S);
  }
  /** Daftar kiri digambar ulang dari dokumen yang ada. Kunci pilihan diingat per ruang tab, jadi sesudah disimpan dokumen yang sama tetap terpilih. */
  function gambarDok(S,geser){
    var o=S.dok,P=ingatan(S),L=o.butir(S.k).map(function(e){var x=o.isi(e,S.k);x.el=e;return x;}),i,ada=false,pil=null;
    if(S.gaya)S.gaya.disconnect();
    L.forEach(function(x){kelas(S,x.el,"sn-dok");[].forEach.call(x.el.querySelectorAll(".note"),function(n){if(!n._pet&&!n.closest("details")){n._pet=1;S.batal.push(function(){n._pet=0;});}});/* keterangan dokumen selalu terbuka, tidak dilipat tema.js */x.tampak=x.el.style.display!=="none";});
    var V=L.filter(function(x){return x.tampak;});if(o.urut)V=V.map(function(x,n){return [x,n];}).sort(function(a,b){return o.urut(a[0],b[0])||a[1]-b[1];}).map(function(x){return x[0];});
    if(o.pilih){var p0=o.pilih(L,P);if(p0){P.kunci=p0;}}
    V.forEach(function(x){if(x.k===P.kunci){ada=true;pil=x;}});if(!ada){pil=V[0]||null;P.kunci=pil?pil.k:"";if(!P.awet)P.lembar=false;}
    L.forEach(function(x){x.el.classList.toggle("sn-on",x===pil);});
    var g=null,h='<div class="sn-kep" role="status"><span>'+esc(V.length+" "+(o.satuan||"dokumen")+(V.length<L.length?" dari "+L.length:""))+'</span><span>'+esc(V.length?(o.kanan||""):"")+'</span></div>';
    V.forEach(function(x){
      if(x.grup!=null&&x.grup!==g){g=x.grup;h+='<div class="sn-grp">'+x.grup+'</div>';}
      var no=String(x.no||""),m=no.match(/^(.*\/)([^\/]+)$/);
      h+='<button type="button" class="sn-b'+(x===pil?" on":"")+(x.kls?" "+x.kls:"")+'" data-k="'+esc(x.k)+'" aria-pressed="'+(x===pil)+'"><b class="sn-no'+((m?m[2]:no).length>5?" pj":"")+'">'+(m?'<small>'+esc(m[1])+'</small>'+esc(m[2]):esc(no))+'</b><span class="sn-si"><strong>'+esc(x.siapa)+'</strong><i>'+esc(x.ket)+'</i>'+(x.lebih||"")+'</span><em'+(x.merah?' class="mr"':"")+'>'+esc(x.kanan||"")+(x.kanan2?'<small>'+esc(x.kanan2)+'</small>':"")+'</em></button>';});
    if(!V.length)h+='<p class="sn-ks">'+esc(o.kosong||"Tidak ada dokumen pada kelompok ini.")+'</p>';
    S.df.innerHTML=h;S.dua.classList.toggle("lembar",!!P.lembar&&!!pil);S.kn.classList.toggle("sn-hampa",!pil);
    if(o.sesudah)o.sesudah(S.k,pil,L);
    if(geser&&pil&&S.kl!=="w3"){S.kn.classList.remove("masuk");void S.kn.offsetWidth;S.kn.classList.add("masuk");}
    if(geser){var b=S.df.querySelector(".sn-b.on");if(b&&S.kl!=="w3")b.focus({preventScroll:true});else if(P.lembar&&S.kl==="w3"&&S.tut)S.tut.focus({preventScroll:true});}
    if(W.MutationObserver&&L.length){if(!S.gaya)S.gaya=new MutationObserver(function(){Promise.resolve().then(function(){if(S.w.__sn===S)gambarDok(S);});});
      L.forEach(function(x){S.gaya.observe(x.el,{attributes:true,attributeFilter:["style"]});});}   // kotak cari cepat menyembunyikan kartu lewat gaya
    S.sidik=sidik(S);
  }
  function sidik(S){var L=S.dok.butir(S.k);return L.length+"|"+L.map(function(e){return e.__snid||(e.__snid=++nid);}).join(",");}
  var nid=0;

  /* ---------- pengawas ---------- */
  function wadahnya(el,t){var s=RESEP[t].wadah;if(!s)return el;var w=el.querySelector(s);return w;}
  function periksaRuang(x){
    var el=x.el,t=x.t;if(!RESEP[t])return;
    if(!pakai(t)){kembalikan(el);return;}
    if(el.classList.contains("tl-kerangka")||(el.childElementCount===1&&el.firstElementChild.matches(".card.msg")))return;
    var w=wadahnya(el,t);if(!w||!w.firstElementChild)return;
    var S=w.__sn;
    if(S&&S.root.parentNode===w){
      if([].some.call(w.children,function(n){return n!==S.root&&!n.hasAttribute("data-sn")&&!/^(SCRIPT|STYLE)$/.test(n.tagName)&&!n.classList.contains("sn-hilang");}))sisa(S);
      if(S.dok&&S.sidik!==sidik(S))gambarDok(S);
      if(S.dok&&S.dok.hasil){var hs=S.root.querySelector(S.dok.hasil),hi=hs&&hs.firstElementChild;   // HP: hasil tombol yang muncul di luar lembar (mis. Pesan siap salin) jangan tertutup lembarnya
        if(hi&&hi!==S.hasilnya&&S.kl==="w3"&&ingatan(S).lembar){ingatan(S).lembar=false;gambarDok(S);hs.scrollIntoView({behavior:"smooth",block:"start"});}S.hasilnya=hi||null;}
      if(S.k.susulan)S.k.susulan(S.k);
      return;
    }
    if(w.querySelector(":scope>.sn"))return;   // cuplikan tampilan terakhir (tampil.js): hanya gambar, belum bisa diklik
    buatSusunan(el,t,w);
  }
  function kembalikan(el){
    var n=0;[].slice.call(el.querySelectorAll(".sn")).concat(el).forEach(function(r){var w=r===el?el:r.parentNode,S=w&&w.__sn;if(S&&S.root.parentNode===w){lepas(S);n++;}});
    return n;
  }
  function periksa(){
    semuaRuang().forEach(function(x){try{periksaRuang(x);}catch(e){if(W.console)console.warn("susunan "+x.t,e);}});
    if(mo)mo.takeRecords();
  }
  function pasang(){
    if(!nyala)return;var app=D.getElementById("app");
    if(!mo&&app){mo=new MutationObserver(periksa);mo.observe(app,{childList:true,subtree:true});W.addEventListener("resize",function(){semuaRuang().forEach(function(x){if(!RESEP[x.t])return;var w=wadahnya(x.el,x.t);if(w&&w.__sn&&x.el.isConnected)lebar(w.__sn);});});}
    periksa();
  }
  if(D.fonts&&D.fonts.ready)D.fonts.ready.then(function(){if(mo)periksa();});
  return {resep:function(t,o){RESEP[t]=o;},pasang:pasang,periksa:periksa,ada:function(t){return !!RESEP[t];},esc:esc,rapi:bersihTeks,
    ruang:function(){var x=semuaRuang().filter(function(r){return r.el.isConnected&&!r.el.hidden;})[0],w=x&&RESEP[x.t]&&wadahnya(x.el,x.t);return (w&&w.__sn)||null;}};
})();
