/* foto-umum.js (T196) - Modul foto bukti bersama: Form Permintaan (BPB), Penerimaan barang, dan Peminjaman (Dipinjam / Dikembalikan).
   Alur: pilih/potret foto -> dikecilkan di HP (Kompres.gambar) -> dokumen disimpan -> server mengembalikan kunci unggah (ft) ->
   tiap foto diberi pita keterangan (tanggal-jam SERVER, nama, nomor dokumen) dan, bila diminta, QR kecil -> diunggah satu per satu (aksi fotoBpbUnggah).
   Bila foto gagal terkirim, dokumen tetap tersimpan. Foto hanya dilihat admin dan gudang (Arsip Bukti). Foto adalah bukti pendukung internal. */
(function (W) {
  "use strict";
  var D = document, nomor = 0, cssOk = false;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m, ok) { try { if (W.toast) W.toast(m, ok !== false); } catch (e) { /* abaikan */ } }

  var CSS = ".fb{max-width:210mm;margin:12px auto 0;padding:12px 14px;border:1px dashed var(--line,#b8c4cc);border-radius:12px;background:var(--bar,#fff);color:var(--bar-ink,#10202b)}" +
    ".fb.fb-dlm{max-width:none;margin:10px 0 0}" +
    ".fb-h{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline;margin-bottom:8px}.fb-h span{font-size:12px;color:var(--muted,#5b6b75)}" +
    ".fb-g{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}" +
    ".fb-t{position:relative;width:84px;height:84px;border-radius:8px;overflow:hidden;border:1px solid var(--line,#b8c4cc);background:#000}" +
    ".fb-t img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".fb-t button{position:absolute;top:2px;right:2px;width:24px;height:24px;border-radius:50%;border:0;background:rgba(0,0,0,.7);color:#fff;font-size:15px;line-height:1;cursor:pointer;padding:0}" +
    ".fb-t i{position:absolute;left:3px;bottom:3px;min-width:18px;padding:0 5px;border-radius:9px;background:rgba(0,0,0,.65);color:#fff;font:600 11px/18px system-ui,sans-serif;text-align:center;font-style:normal}" +
    ".fb-a{display:flex;flex-wrap:wrap;gap:8px}.fb-b{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:6px;cursor:pointer}" +
    ".fb-b input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;font-size:0}" +
    ".fb-i{font-size:12px;color:var(--muted,#5b6b75);margin-top:8px;line-height:1.45}.fb-p{font-size:13px;margin:6px 0 0;color:var(--muted,#5b6b75)}" +
    ".cetak #fotoBox{display:none!important}@media print{#fotoBox{display:none!important}}";
  function pasangCss() { if (cssOk) return; cssOk = true; var st = D.createElement("style"); st.textContent = CSS; D.head.appendChild(st); }

  /* ---- gambar: muat, pita, QR ---- */
  function muat(blob) {
    return new Promise(function (ok, gagal) {
      if (W.createImageBitmap) { W.createImageBitmap(blob).then(ok, function () { lama(); }); return; }
      lama();
      function lama() {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () { URL.revokeObjectURL(u); ok(im); };
        im.onerror = function () { URL.revokeObjectURL(u); gagal(new Error("Foto tidak terbaca.")); };
        im.src = u;
      }
    });
  }
  function keBlob(c, q) { return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, "image/jpeg", q); }); }
  function keB64(blob) { return new Promise(function (ok, gagal) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result).replace(/^data:[^,]*,/, "")); }; fr.onerror = function () { gagal(new Error("Foto tidak terbaca.")); }; fr.readAsDataURL(blob); }); }
  function potong(x, t, maks) { if (x.measureText(t).width <= maks) return t; while (t.length > 4 && x.measureText(t + "...").width > maks) t = t.slice(0, -1); return t + "..."; }
  /* QR kecil (tingkat koreksi L). Mengembalikan matriks atau null bila modul QR tidak ada / teks terlalu panjang. */
  function matriksQr(teks) { try { return teks && W.QRMini ? W.QRMini.matriks(String(teks), 1) : null; } catch (e) { return null; } }

  /* Tautan Arsip Bukti untuk satu dokumen (dibuka admin). Dipakai untuk QR pada pita foto BPB. */
  function tautanArsip(doc) {
    var dasar = String(location.href).split("#")[0].split("?")[0].replace(/[^\/]*$/, "");
    return dasar + "admin.html#arsip=" + encodeURIComponent(String(doc || "")).replace(/%2F/gi, "/");
  }

  /* opsi: {galatBenar (true bila toast halaman memakai argumen ke-2 = galat), kata ("Permintaan" dst., awal kalimat pesan), judul, hint, maks, awalan (awalan id elemen), boxId, dalam (true = tanpa lebar maks), baris(info,n,total)->[teks], qr(info)->teks|null, auth()->{kode}|{pin}, aksi} */
  function buat(opsi) {
    var o = opsi || {}, MAKS = o.maks || 5, AW = o.awalan || ("fx" + (++nomor)), F = [], sibuk = false, root = null, aksi = o.aksi || "fotoBpbUnggah", KATA = o.kata || "Data";
    /* toast(m, ok) di index.html/admin: argumen ke-2 true = berhasil; di penerimaan.html/arsip: true = galat. opsi galatBenar=true untuk jenis kedua. */
    function kabar(m, ok) { var okk = ok !== false; try { if (W.toast) W.toast(m, o.galatBenar ? !okk : okk); } catch (e) { /* abaikan */ } }

    function eid(s) { return AW + s; }
    function g(s) { return D.getElementById(eid(s)); }

    function html() {
      return '<div class="fb-h"><b>' + esc(o.judul || "Foto") + '</b> <span>(opsional, maksimal ' + MAKS + ' foto)</span></div>' +
        '<div class="fb-g" id="' + eid("G") + '"></div>' +
        '<div class="fb-a"><label class="btn fb-b">&#128247; Ambil foto<input type="file" accept="image/*" capture="environment" id="' + eid("Cam") + '"></label>' +
        '<label class="btn fb-b">Pilih dari galeri<input type="file" accept="image/*" multiple id="' + eid("Gal") + '"></label></div>' +
        '<div class="fb-p" id="' + eid("P") + '" style="display:none"></div>' +
        '<div class="fb-i">' + (o.hint || "") + ' Hanya admin dan gudang yang dapat melihatnya.</div>';
    }
    /* Memasang (atau memasang ulang setelah halaman digambar ulang) kotak foto ke dalam elemen el. Isi foto tetap terjaga. */
    function pasang(el, sisip) {
      pasangCss();
      if (el && !sisip) { el.innerHTML = html(); el.classList.add("fb", "fb-dlm", "nop"); root = el; }
      else if (sisip) { root = sisip(html(), "fb nop"); }
      if (!root) return;
      ["Cam", "Gal"].forEach(function (k) {
        var e = g(k); if (!e) return;
        e.addEventListener("change", function () { var fs = Array.prototype.slice.call(e.files || []); e.value = ""; tambah(fs); });
      });
      gambar();
    }

    function gambar() {
      var gg = g("G"); if (!gg) return;
      gg.innerHTML = F.map(function (f, i) {
        return '<div class="fb-t"><img alt="Foto ' + (i + 1) + '" src="' + f.url + '"><i>' + (i + 1) + '</i><button type="button" data-i="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">&times;</button></div>';
      }).join("");
      Array.prototype.forEach.call(gg.querySelectorAll("button[data-i]"), function (bt) {
        bt.onclick = function () { if (sibuk) return; var i = Number(bt.getAttribute("data-i")), f = F.splice(i, 1)[0]; if (f) { try { URL.revokeObjectURL(f.url); } catch (e) { /* abaikan */ } } gambar(); };
      });
    }
    function proses(m) { var p = g("P"); if (!p) return; p.style.display = m ? "" : "none"; p.textContent = m || ""; }

    async function tambah(files) {
      if (sibuk || !files.length) return;
      var sisa = MAKS - F.length;
      if (sisa <= 0) { kabar("Maksimal " + MAKS + " foto.", false); return; }
      if (files.length > sisa) { kabar("Hanya " + sisa + " foto lagi yang bisa ditambahkan (maksimal " + MAKS + ").", false); files = files.slice(0, sisa); }
      sibuk = true;
      try {
        for (var i = 0; i < files.length; i++) {
          proses("Memproses foto " + (i + 1) + " dari " + files.length + "...");
          var f = files[i];
          if (!/^image\//.test(f.type || "")) { kabar("\"" + (f.name || "berkas") + "\" bukan foto.", false); continue; }
          try {
            var h = W.Kompres ? await W.Kompres.gambar(f, { preset: "seimbang" }) : { blob: f, w: 0, h: 0 };
            F.push({ blob: h.blob, url: URL.createObjectURL(h.blob) });
          } catch (e) { kabar(e && e.message ? e.message : "Foto tidak bisa diproses.", false); }
        }
      } finally { sibuk = false; proses(""); gambar(); }
    }

    /* Menempelkan pita (dan QR) di bagian bawah foto. Hasil: {blob, b64}. */
    async function beri(blob, info, n, total) {
      var bm = await muat(blob), w = bm.width, h = bm.height, c = D.createElement("canvas"); c.width = w; c.height = h;
      var x = c.getContext("2d"); x.drawImage(bm, 0, 0, w, h);
      var L = (o.baris ? o.baris(info, n, total) : []).filter(Boolean), fs = Math.max(13, Math.round(Math.min(w, h * 1.4) / 38)), lh = Math.round(fs * 1.4), ph = L.length * lh + Math.round(fs * .7);
      var qt = o.qr ? o.qr(info) : null, qm = matriksQr(qt), cell = 0, qpx = 0;
      if (qm) {
        cell = Math.max(2, Math.floor(fs * 5.4 / (qm.length + 4))); qpx = (qm.length + 4) * cell;
        if (qpx > h * .42 || qpx > w * .3) { qm = null; qpx = 0; }   // foto terlalu kecil: QR dilewati
        else ph = Math.max(ph, qpx + Math.round(fs * .5));
      }
      x.fillStyle = "rgba(0,0,0,.66)"; x.fillRect(0, h - ph, w, ph);
      x.fillStyle = "#fff"; x.textBaseline = "top"; x.font = "600 " + fs + "px Arial, Helvetica, sans-serif";
      var lebarTeks = w - fs * 1.2 - (qm ? qpx + fs * .3 : 0), tulisY = h - ph + Math.round((ph - (L.length * lh)) / 2) + Math.round(fs * .1);
      L.forEach(function (t, i) { x.fillText(potong(x, t, lebarTeks), Math.round(fs * .6), tulisY + i * lh); });
      if (qm) {
        var qx = w - qpx - Math.round(fs * .3), qy = h - ph + Math.round((ph - qpx) / 2);
        x.fillStyle = "#fff"; x.fillRect(qx, qy, qpx, qpx); x.fillStyle = "#000";
        for (var r = 0; r < qm.length; r++) for (var k = 0; k < qm.length; k++) if (qm[r][k]) x.fillRect(qx + (k + 2) * cell, qy + (r + 2) * cell, cell, cell);
      }
      if (bm.close) { try { bm.close(); } catch (e) { /* abaikan */ } }
      var q = .86, out = await keBlob(c, q);
      while (out && out.size > 1900000 && q > .5) { q -= .1; out = await keBlob(c, q); }
      if (!out) throw new Error("Foto tidak bisa disimpan di perangkat ini.");
      return { blob: out, b64: await keB64(out) };
    }

    function pegangUnload(e) { e.preventDefault(); e.returnValue = ""; return ""; }
    /* Dipanggil setelah dokumen tersimpan. ft = kunci dari server. Mengembalikan {ok, gagal, total}. btn (opsional) menampilkan kemajuan. */
    async function unggah(ft, kodeAtauAuth, btn) {
      var total = F.length, ok = 0, gagal = 0;
      if (!total) return { ok: 0, gagal: 0, total: 0 };
      if (!ft || !ft.id || !ft.tf) { kabar(KATA + " tersimpan, tetapi foto belum bisa diunggah (kunci unggah tidak diterima). Minta admin gudang menambahkan foto bila perlu.", false); return { ok: 0, gagal: total, total: total }; }
      sibuk = true; W.addEventListener("beforeunload", pegangUnload);
      var teks0 = btn ? btn.textContent : "";
      try {
        var au = typeof kodeAtauAuth === "string" ? { kode: kodeAtauAuth } : (kodeAtauAuth || (o.auth ? o.auth() : {}));
        for (var i = 0; i < total; i++) {
          if (btn) btn.textContent = "Mengunggah foto " + (i + 1) + " dari " + total + "...";
          proses("Mengunggah foto " + (i + 1) + " dari " + total + "...");
          var done = false, pesan = "";
          for (var t = 0; t < 2 && !done; t++) {
            try {
              var h = await beri(F[i].blob, ft, i + 1, total);
              var r = await W.api(Object.assign({ action: aksi, id: ft.id, tf: ft.tf, data: h.b64 }, au));
              if (r && r.ok) done = true; else { pesan = (r && r.msg) || "Gagal."; if (r && /Maksimal|habis|tidak cocok|tidak sah/.test(pesan)) break; }
            } catch (e) { pesan = "Koneksi terputus."; }
          }
          if (done) ok++; else { gagal++; if (pesan && gagal === 1) kabar("Foto " + (i + 1) + " gagal diunggah: " + pesan, false); }
        }
      } finally { sibuk = false; W.removeEventListener("beforeunload", pegangUnload); proses(""); if (btn) btn.textContent = teks0; }
      if (gagal) kabar(KATA + " tersimpan. " + ok + " dari " + total + " foto terunggah, " + gagal + " gagal. Minta admin gudang menambahkan foto bila perlu.", false);
      else kabar("Foto bukti terunggah (" + ok + ").", true);
      kosongkan();
      return { ok: ok, gagal: gagal, total: total };
    }

    /* T256: mengeluarkan foto nomor tertentu (mulai 0) dari kotak ini, dipakai saat foto dipindah ke kotak lain. */
    function lepas(L) { F = F.filter(function (f, i) { if (L.indexOf(i) < 0) return true; try { URL.revokeObjectURL(f.url); } catch (e) { /* abaikan */ } return false; }); gambar(); }
    function kosongkan() { F.forEach(function (f) { try { URL.revokeObjectURL(f.url); } catch (e) { /* abaikan */ } }); F = []; gambar(); }

    return { pasang: pasang, ada: function () { return F.length > 0; }, jumlah: function () { return F.length; }, isi: function () { return F.map(function (f) { return { blob: f.blob, url: f.url }; }); }, lepas: lepas, unggah: unggah, kosongkan: kosongkan, tambah: tambah, MAKS: MAKS, beri: beri, sibuk: function () { return sibuk; }, _: { html: html } };
  }

  W.FOTOUMUM = { buat: buat, tautanArsip: tautanArsip, matriksQr: matriksQr, esc: esc };
})(window);
