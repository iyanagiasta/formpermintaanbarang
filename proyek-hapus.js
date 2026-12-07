/* Tambahan 197: Hapus permanen proyek berstatus Batal (tab Proyek, khusus admin).
   Alur: tombol di baris proyek Batal -> pemeriksaan di server (tidak menulis apa pun) -> bila ada transaksi, ditolak beserta rinciannya;
   bila bersih, admin mengetik ulang nomor PPBJ -> hapus. Baris rencana (kebutuhan, BOQ, alokasi) ikut terhapus; salinannya disimpan di sheet RiwayatHapusProyek. */
var PHB=(function(){
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function dlg(html){
    var ov=document.createElement("div");ov.className="ppov";
    ov.innerHTML='<div class="ppdl" role="dialog" aria-modal="true">'+html+'</div>';
    ov.addEventListener("mousedown",function(e){if(e.target===ov)ov.remove();});
    document.body.appendChild(ov);return ov;
  }
  function baris(a,b){return '<div style="display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding:5px 0;font-size:14px"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';}
  function daftar(L,sat){return (L||[]).map(function(x){return baris(x.label||x.sheet,x.n+" "+sat);}).join("");}
  function buka(p,api,toast,after){
    var ov=dlg('<b style="font-size:17px">Hapus permanen proyek</b><div id="phr" style="margin-top:10px" aria-live="polite"><div class="note">Memeriksa...</div></div><div class="ppb" id="phb"><button class="gh" id="phx" type="button">Tutup</button></div>');
    var $=function(i){return ov.querySelector("#"+i);};
    $("phx").onclick=function(){ov.remove();};
    (async function(){
      var r;
      try{r=await api({action:"adminProyekHapusCek",ppbj:p.ppbj});}
      catch(e){$("phr").innerHTML='<div style="color:var(--red,#a82424);font-weight:700">Gagal terhubung ke server.</div>';return;}
      if(!r.ok){$("phr").innerHTML='<div style="color:var(--red,#a82424);font-weight:700">'+esc(r.msg||"Gagal.")+'</div>';return;}
      var h='<div>Proyek: <b>'+esc(r.ppbj)+'</b> &middot; '+esc(r.ket||"-")+(r.dept?' &middot; '+esc(r.dept):'')+'</div>';
      if(!r.boleh){
        h+='<div style="margin-top:10px;color:var(--red,#a82424);font-weight:700">Tidak bisa dihapus.</div><div class="note" style="margin-top:4px">'+esc(r.alasan||"")+'</div>';
        if((r.halang||[]).length)h+='<div style="margin-top:8px"><b>Transaksi yang memakai nomor ini:</b>'+daftar(r.halang,"baris")+'</div>';
        if((r.campur||[]).length)h+='<div style="margin-top:8px"><b>Rencana yang nomornya tercampur:</b>'+daftar(r.campur,"baris")+'</div>';
        h+='<div class="note" style="margin-top:8px">Proyek yang sudah punya transaksi sebaiknya tetap disimpan dengan status Batal.</div>';
        $("phr").innerHTML=h;return;
      }
      h+='<div class="note" style="margin-top:8px">Proyek ini <b>belum punya transaksi</b>. Bila dihapus, baris proyeknya hilang dari daftar'+(r.totalRencana?', dan <b>'+r.totalRencana+' baris rencana</b> ikut terhapus:':'. Tidak ada baris rencana yang ikut terhapus.')+'</div>';
      if(r.totalRencana)h+='<div style="margin-top:6px">'+daftar(r.rencana,"baris")+'</div>';
      h+='<div class="note" style="margin-top:8px">Salinan isinya disimpan di sheet <b>RiwayatHapusProyek</b> sehingga bisa dipulihkan manual bila salah hapus.</div>'+
         '<label for="phk" style="margin-top:10px">Ketik ulang nomor PPBJ <b>'+esc(r.ppbj)+'</b> untuk konfirmasi</label><input id="phk" type="text" maxlength="60" autocomplete="off" placeholder="'+esc(r.ppbj)+'">';
      $("phr").innerHTML=h;
      var go=document.createElement("button");go.className="sv";go.type="button";go.id="phg";go.disabled=true;go.textContent="Hapus permanen";
      go.style.background="var(--red,#a82424)";$("phb").insertBefore(go,$("phx"));$("phx").textContent="Batal";
      var cocok=function(){return $("phk").value.trim().toLowerCase()===String(r.ppbj).trim().toLowerCase();};
      $("phk").oninput=function(){go.disabled=!cocok();};
      var sibuk=false;
      go.onclick=async function(){
        if(sibuk||!cocok())return;sibuk=true;go.disabled=true;go.textContent="Menghapus...";
        try{
          var u=await api({action:"adminProyekHapus",ppbj:r.ppbj,ketik:$("phk").value.trim()});
          toast(u.msg||(u.ok?"Berhasil.":"Gagal."),!u.ok);
          if(u.ok){ov.remove();if(after)await after();return;}
          $("phr").insertAdjacentHTML("beforeend",'<div style="margin-top:8px;color:var(--red,#a82424);font-weight:700">'+esc(u.msg||"Gagal.")+'</div>');
        }catch(e){toast("Gagal terhubung ke server.",true);}
        finally{sibuk=false;var g=ov.querySelector("#phg");if(g){g.textContent="Hapus permanen";g.disabled=!cocok();}}
      };
      $("phk").focus();
    })();
  }
  return {buka:buka};
})();
