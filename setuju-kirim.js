/* T257: putusan (setuju/tolak) dikirim di latar belakang. Dipakai setuju.html dan setuju-gabungan.html.
   Kiriman disimpan di browser sampai server menjawab, jadi putusan yang belum terkirim dicoba lagi saat salah satu halaman dibuka.
   Aman diulang: server mencatat jejak tiap link (JejakSetuju) dan tidak pernah memutus dua kali. */
(function (W) {
  "use strict";
  var KEY = "sctk_putusan_antre", UMUR = 2 * 864e5, JEDA = W.SKR_JEDA || [2000, 5000, 12000, 25000], BATAS = 300000;
  function baca() { try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"), n = Date.now(); Object.keys(o).forEach(function (k) { if (!o[k] || !o[k].b || n - o[k].w > UMUR) delete o[k]; }); return o; } catch (e) { return {}; } }
  function tulis(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* tanpa simpanan: tetap dikirim sekarang */ } }
  function simpan(k, b) { var o = baca(); o[k] = { b: b, w: Date.now() }; tulis(o); }
  function buang(k) { var o = baca(); delete o[k]; tulis(o); }
  function tidur(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  async function sekali(url, b) {
    var c = W.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, BATAS);
    try {
      var r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(b), keepalive: true, signal: c ? c.signal : undefined });
      return await r.json();
    } finally { if (t) clearTimeout(t); }
  }
  /* kirim(url, kunci, isi, ulang): janji berisi jawaban server; gagal total = lempar galat, kiriman tetap tersimpan. ulang(n) dipanggil sebelum percobaan ke-n. */
  async function kirim(url, k, b, ulang) {
    simpan(k, b); var gal;
    for (var i = 0; i <= JEDA.length; i++) {
      if (i) { await tidur(JEDA[i - 1]); if (ulang) ulang(i + 1); }
      try { var r = await sekali(url, b); if (!r || typeof r !== "object" || r.ok === undefined) throw new Error("jawaban kosong"); buang(k); r._coba = i + 1; return r; } catch (e) { gal = e; }
    }
    throw gal;
  }
  /* Kirim ulang semua yang tertinggal, kecuali kunci yang sedang ditangani halaman ini. */
  function sisa(url, kecuali) { var o = baca(); Object.keys(o).forEach(function (k) { if (k !== kecuali) kirim(url, k, o[k].b).catch(function () { /* dicoba lagi saat dibuka berikutnya */ }); }); }
  W.SKR = { kirim: kirim, simpan: simpan, sisa: sisa, ada: function (k) { var o = baca()[k]; return o ? o.b : null; }, semua: baca, buang: buang };
})(window);
