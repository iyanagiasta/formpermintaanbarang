/* foto-bpb.js (T195) - Foto bukti pengambilan pada Form Permintaan Barang (opsional, maksimal 5).
   Alur: pegawai memotret/memilih foto -> dikecilkan di HP (Kompres.gambar) -> permintaan dikirim -> setelah tersimpan, tiap foto diberi pita
   keterangan (nomor BPB, tanggal-jam SERVER, pengambil, departemen, PPBJ/proyek, urutan) lalu diunggah satu per satu (aksi fotoBpbUnggah).
   Bila foto gagal terkirim, permintaan tetap masuk. Hanya admin yang bisa melihat foto (Arsip Bukti). */
(function (W) {
  "use strict";
  var D = document, MAKS = 5, F = [], sibuk = false, K = null;
  if (/[?&]m=cetak/.test(location.search)) return;   // halaman cetak bukti: tanpa bagian foto

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m, ok) { try { if (W.toast) W.toast(m, ok !== false); } catch (e) { /* abaikan */ } }

  var CSS = ".fb{max-width:210mm;margin:12px auto 0;padding:12px 14px;border:1px dashed var(--line,#b8c4cc);border-radius:12px;background:var(--bar,#fff);color:var(--bar-ink,#10202b)}" +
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

  function pasang() {
    if (D.getElementById("fotoBox")) return;
    var st = D.createElement("style"); st.textContent = CSS; D.head.appendChild(st);
    var b = D.createElement("div"); b.id = "fotoBox"; b.className = "fb nop";
    b.innerHTML = '<div class="fb-h"><b>Foto bukti pengambilan</b> <span>(opsional, maksimal ' + MAKS + ' foto)</span></div>' +
      '<div class="fb-g" id="fbG"></div>' +
      '<div class="fb-a"><label class="btn fb-b">&#128247; Ambil foto<input type="file" accept="image/*" capture="environment" id="fbCam"></label>' +
      '<label class="btn fb-b">Pilih dari galeri<input type="file" accept="image/*" multiple id="fbGal"></label></div>' +
      '<div class="fb-p" id="fbP" style="display:none"></div>' +
      '<div class="fb-i">Foto barang yang diambil (boleh bersama Anda). Setelah permintaan terkirim, foto diberi keterangan otomatis: nomor BPB, tanggal dan jam, nama pengambil, departemen. Hanya admin dan gudang yang dapat melihatnya.</div>';
    var t = D.querySelector(".tools"), s = D.querySelector(".status");
    if (s && s.parentNode) s.parentNode.insertBefore(b, s); else if (t && t.parentNode) t.parentNode.insertBefore(b, t.nextSibling); else D.body.appendChild(b);
    ["fbCam", "fbGal"].forEach(function (id) {
      var e = D.getElementById(id);
      e.addEventListener("change", function () { var fs = Array.prototype.slice.call(e.files || []); e.value = ""; tambah(fs); });
    });
    gambar();
  }

  function gambar() {
    var g = D.getElementById("fbG"); if (!g) return;
    g.innerHTML = F.map(function (f, i) {
      return '<div class="fb-t"><img alt="Foto ' + (i + 1) + '" src="' + f.url + '"><i>' + (i + 1) + '</i><button type="button" data-i="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">&times;</button></div>';
    }).join("");
    Array.prototype.forEach.call(g.querySelectorAll("button[data-i]"), function (bt) {
      bt.onclick = function () { if (sibuk) return; var i = Number(bt.getAttribute("data-i")), f = F.splice(i, 1)[0]; if (f) { try { URL.revokeObjectURL(f.url); } catch (e) { /* abaikan */ } } gambar(); };
    });
  }
  function proses(m) { var p = D.getElementById("fbP"); if (!p) return; p.style.display = m ? "" : "none"; p.textContent = m || ""; }

  async function tambah(files) {
    if (sibuk || !files.length) return;
    var sisa = MAKS - F.length;
    if (sisa <= 0) { toast("Maksimal " + MAKS + " foto per permintaan.", false); return; }
    if (files.length > sisa) { toast("Hanya " + sisa + " foto lagi yang bisa ditambahkan (maksimal " + MAKS + ").", false); files = files.slice(0, sisa); }
    sibuk = true;
    try {
      for (var i = 0; i < files.length; i++) {
        proses("Memproses foto " + (i + 1) + " dari " + files.length + "...");
        var f = files[i];
        if (!/^image\//.test(f.type || "")) { toast("\"" + (f.name || "berkas") + "\" bukan foto.", false); continue; }
        try {
          var h = W.Kompres ? await W.Kompres.gambar(f, { preset: "seimbang" }) : { blob: f, w: 0, h: 0 };
          F.push({ blob: h.blob, url: URL.createObjectURL(h.blob) });
        } catch (e) { toast(e && e.message ? e.message : "Foto tidak bisa diproses.", false); }
      }
    } finally { sibuk = false; proses(""); gambar(); }
  }

  /* ---- pita keterangan ---- */
  function baris(info, n, total) {
    var a = ["BPB " + info.doc + "  |  " + info.waktu + "  |  Foto " + n + " dari " + total,
      "Pengambil: " + info.by + "  |  Dept: " + info.dept];
    if (info.ppbj) a.push("PPBJ " + info.ppbj + (info.proyek ? " - " + info.proyek : ""));
    return a;
  }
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
  function muat0(c, q) { return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, "image/jpeg", q); }); }
  function muat1(blob) { return new Promise(function (ok, gagal) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result).replace(/^data:[^,]*,/, "")); }; fr.onerror = function () { gagal(new Error("Foto tidak terbaca.")); }; fr.readAsDataURL(blob); }); }
  function muat2(x, t, maks) { if (x.measureText(t).width <= maks) return t; while (t.length > 4 && x.measureText(t + "...").width > maks) t = t.slice(0, -1); return t + "..."; }
  /* Menempelkan pita di bagian bawah foto. Hasil: {blob, b64}. */
  async function beri(blob, info, n, total) {
    var bm = await muat(blob), w = bm.width, h = bm.height, c = D.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d"); x.drawImage(bm, 0, 0, w, h);
    var L = baris(info, n, total), fs = Math.max(13, Math.round(Math.min(w, h * 1.4) / 38)), lh = Math.round(fs * 1.4), ph = L.length * lh + Math.round(fs * .7);
    x.fillStyle = "rgba(0,0,0,.66)"; x.fillRect(0, h - ph, w, ph);
    x.fillStyle = "#fff"; x.textBaseline = "top"; x.font = "600 " + fs + "px Arial, Helvetica, sans-serif";
    L.forEach(function (t, i) { x.fillText(muat2(x, t, w - fs * 1.2), Math.round(fs * .6), h - ph + Math.round(fs * .35) + i * lh); });
    if (bm.close) { try { bm.close(); } catch (e) { /* abaikan */ } }
    var q = .86, out = await muat0(c, q);
    while (out && out.size > 1900000 && q > .5) { q -= .1; out = await muat0(c, q); }
    if (!out) throw new Error("Foto tidak bisa disimpan di perangkat ini.");
    return { blob: out, b64: await muat1(out) };
  }

  function pegangUnload(e) { e.preventDefault(); e.returnValue = ""; return ""; }
  /* Dipanggil kirim() setelah permintaan tersimpan. ft = r.ft dari server. Mengembalikan {ok, gagal, total}. */
  async function unggah(ft, kode, btn) {
    var total = F.length, ok = 0, gagal = 0;
    if (!total) return { ok: 0, gagal: 0, total: 0 };
    if (!ft || !ft.id || !ft.tf) { toast("Permintaan tersimpan, tetapi foto belum bisa diunggah (kunci unggah tidak diterima). Minta admin gudang menambahkan foto bila perlu.", false); return { ok: 0, gagal: total, total: total }; }
    sibuk = true; W.addEventListener("beforeunload", pegangUnload);
    var teks0 = btn ? btn.textContent : "";
    try {
      var info = { doc: ft.doc, waktu: ft.waktu, by: ft.by, dept: ft.dept, ppbj: ft.ppbj, proyek: ft.proyek };
      for (var i = 0; i < total; i++) {
        if (btn) btn.textContent = "Mengunggah foto " + (i + 1) + " dari " + total + "...";
        proses("Mengunggah foto " + (i + 1) + " dari " + total + "...");
        var done = false, pesan = "";
        for (var t = 0; t < 2 && !done; t++) {
          try {
            var h = await beri(F[i].blob, info, i + 1, total);
            var r = await W.api({ action: "fotoBpbUnggah", kode: kode, id: ft.id, tf: ft.tf, data: h.b64 });
            if (r && r.ok) done = true; else { pesan = (r && r.msg) || "Gagal."; if (r && /Maksimal|habis|tidak cocok|tidak sah/.test(pesan)) break; }
          } catch (e) { pesan = "Koneksi terputus."; }
        }
        if (done) ok++; else { gagal++; if (pesan && gagal === 1) toast("Foto " + (i + 1) + " gagal diunggah: " + pesan, false); }
      }
    } finally { sibuk = false; W.removeEventListener("beforeunload", pegangUnload); proses(""); if (btn) btn.textContent = teks0; }
    if (gagal) toast("Permintaan tersimpan. " + ok + " dari " + total + " foto terunggah, " + gagal + " gagal. Minta admin gudang menambahkan foto bila perlu.", false);
    else toast("Foto bukti terunggah (" + ok + ").", true);
    kosongkan();
    return { ok: ok, gagal: gagal, total: total };
  }

  function kosongkan() { F.forEach(function (f) { try { URL.revokeObjectURL(f.url); } catch (e) { /* abaikan */ } }); F = []; gambar(); }

  W.FOTOBPB = { ada: function () { return F.length > 0; }, jumlah: function () { return F.length; }, unggah: unggah, kosongkan: kosongkan, tambah: tambah, MAKS: MAKS, _: { baris: baris, beri: beri } };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", pasang); else pasang();
})(window);
