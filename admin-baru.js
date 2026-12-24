/* T226: pemasang gaya baru semua tab admin (admin-baru.css). Hanya menandai halaman dan menyediakan tombol pindah tampilan; tidak menyentuh isi tab, data, atau server.
   Pilihan diingat di browser: localStorage sctk_admin_tampilan = "lama" | "baru" (bawaan baru). Browser yang belum mendukung sarang CSS otomatis memakai tampilan lama. */
(function(){
  "use strict";
  var h=document.documentElement,K="sctk_admin_tampilan",bisa=false;
  try{bisa=!!(window.CSS&&CSS.supports&&CSS.supports("selector(&)")&&CSS.supports("selector(:not(.a,.b))"));}catch(e){bisa=false;}
  function baru(){try{return localStorage.getItem(K)!=="lama";}catch(e){return true;}}
  function pasang(){var b=document.getElementById("adbbtn"),on=bisa&&baru();if(on)h.setAttribute("data-adb","1");else h.removeAttribute("data-adb");
    if(b){b.textContent=on?"Tampilan lama":"Tampilan baru";b.title=on?"Kembali ke gaya lama semua tab admin. Diingat di browser ini.":"Pakai gaya baru di semua tab admin.";}}
  // Di komputer tombol kepala berderet dari kanan: tema, Halaman Utama, lonceng. Tombol ini di kiri yang paling kiri.
  function taruh(){
    var b=document.getElementById("adbbtn");if(!b)return;var tm=document.getElementById("tema"),r="",kiri=1e9;
    if(tm&&getComputedStyle(tm).position==="absolute"){[tm,document.querySelector(".top .homebtn"),document.getElementById("ntfbtn")].forEach(function(e){if(!e)return;var k=e.getBoundingClientRect();if(k.width&&k.left<kiri)kiri=k.left;});
      if(kiri<1e9)r=Math.max(12,Math.round(window.innerWidth-kiri+8))+"px";}
    if(b.style.right!==r)b.style.right=r;
  }
  pasang();
  function mulai(){
    var top=document.querySelector(".top");if(!bisa||!top||document.getElementById("adbbtn"))return;
    var b=document.createElement("button");b.type="button";b.id="adbbtn";b.className="tg";b.onclick=function(){try{localStorage.setItem(K,baru()?"lama":"baru");}catch(e){/* tidak diingat */}pasang();try{window.dispatchEvent(new Event("resize"));}catch(e){/* abaikan */}};
    top.appendChild(b);pasang();taruh();
    window.addEventListener("resize",taruh);
    // lonceng memasang diri belakangan dan lebarnya berubah saat angkanya berubah
    try{new MutationObserver(taruh).observe(top,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["style"]});}catch(e){/* letak awal saja */}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mulai);else mulai();
})();
