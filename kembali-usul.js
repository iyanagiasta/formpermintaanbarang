/* T218: usulan proyek di form Pengembalian Barang.
   Setelah barang dipilih dari database, tampilkan SEMUA proyek yang pernah dikeluarkan barang itu (jumlah keluar, sudah kembali, sisa).
   Mengetuk satu proyek mengisi kolom proyek dan keterangan; proyek lain tetap boleh dipilih atau diketik. Hanya tampil di layar (tidak ikut cetak/PDF). */
(function () {
  var S = {tr: null, data: [], dari: 1, total: 0, tok: 0, cache: {}, nama: "", sat: "", pilih: "", last: ""};
  var BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  function box() { return document.getElementById("usul"); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fq(n) { return String(Math.round(Number(n || 0) * 100) / 100).replace(".", ","); }
  function nm(s) { return String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function tglPendek(t) {   // dd/MM/yyyy -> "3 Des"
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(t || ""));
    return m ? Number(m[1]) + " " + BULAN[Number(m[2]) - 1] : String(t || "");
  }
  function css() {
    if (document.getElementById("usulcss")) return;
    var s = document.createElement("style"); s.id = "usulcss";
    s.textContent =
      ".usul{margin:2.4mm 0 0;border:1px solid #b6cad6;border-radius:10px;background:#f5fafc;color:#0d1f2d;font-size:13px;overflow:hidden}" +
      ".usul .uh{padding:8px 12px;border-bottom:1px solid #b6cad6;color:#4a5b66;font-size:12.5px}" +
      ".usul .ul{max-height:300px;overflow-y:auto}" +
      ".usul .ur{display:block;width:100%;text-align:left;font:inherit;color:#0d1f2d;background:transparent;border:0;border-bottom:1px solid #b6cad6;padding:9px 12px;cursor:pointer}" +
      ".usul .ur:last-child{border-bottom:0}.usul .ur:hover,.usul .ur:focus-visible{background:#e4f0f8;outline:0}" +
      ".usul .ur.sel{box-shadow:inset 3px 0 0 var(--accent,#1a6cab);background:#d9eaf6}" +
      ".usul .ur.redup{opacity:.55}" +
      ".usul .ut{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}" +
      ".usul .un{font-weight:600;font-size:13.5px}.usul .us{font-size:12px;color:#4a5b66;margin-top:1px}" +
      ".usul .ud{margin-top:4px;font-size:12.5px}.usul .ud b{font-weight:700}" +
      ".usul .ub{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}" +
      ".usul .bd{font-size:11.5px;line-height:1;padding:4px 7px;border-radius:6px;white-space:nowrap;background:#eef2f5;color:#44525c}" +
      ".usul .bd.ok{background:#e3f4e8;color:#14602f}.usul .bd.wr{background:#fff0c9;color:#6b4300}" +
      ".usul .uw{margin:0;padding:8px 12px;font-size:12.5px;background:#fff0c9;color:#6b4300;border-top:1px solid #f0d58a}" +
      ".usul .uq{margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#4a5b66}" +
      ".usul .ubr{flex:1;min-width:110px;max-width:200px;height:6px;border-radius:3px;background:#dbe6ee;overflow:hidden}.usul .ubr i{display:block;height:100%;background:#1a6cab}.usul .ubr i.lb{background:#c98a00}" +
      ".usul .uk{padding:12px;color:#4a5b66;font-size:12.5px}";
    document.head.appendChild(s);
  }
  function sembunyi() { var b = box(); if (b) { b.style.display = "none"; b.innerHTML = ""; } S.data = []; S.pilih = ""; }
  function pesan(t) {
    var b = box(); if (!b) return; css(); b.style.display = ""; b.innerHTML = "";
    b.appendChild(el("div", "uk", t));
  }
  function aktifQty() {
    if (!S.tr || !S.tr.isConnected) return 0;
    var j = S.tr.querySelector(".jml"); var q = Number(String(j ? j.value : "").replace(",", "."));
    return q > 0 ? q : 0;
  }
  function cocokField(v, e) {
    var t = String(v || "").trim(); if (!t) return false;
    if (e.ppbj) return t.toUpperCase().indexOf(String(e.ppbj).toUpperCase()) >= 0;
    var a = nm(t), b = nm(e.proyek);
    return a.length >= 4 && b.length >= 4 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0);
  }
  function terpilih() {
    var f = document.getElementById("ppbj"); if (!f) return null;
    for (var i = 0; i < S.data.length; i++) if (cocokField(f.value, S.data[i])) return S.data[i];
    return null;
  }
  function peringatan() {
    var b = box(); if (!b || !S.data.length) return;
    var old = b.querySelector(".uw"); if (old) old.remove();
    var f = document.getElementById("ppbj"), v = f ? f.value.trim() : "", e = terpilih(), q = aktifQty(), t = "";
    if (v && !e) t = "Proyek ini belum tercatat menerima barang ini dari gudang. Tetap bisa dikirim bila memang dari proyek tersebut.";
    else if (e && e.keluar > 0 && q > e.sisa + 1e-9) t = "Jumlah " + fq(q) + " lebih banyak dari sisa " + fq(e.sisa) + " untuk proyek ini (keluar " + fq(e.keluar) + ", sudah kembali " + fq(e.kembali) + "). Tetap bisa dikirim.";
    var rows = b.querySelectorAll(".ur");
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("sel", S.data[i] === e);
    if (t) b.appendChild(el("p", "uw", t));
  }
  function ketuk(d) {
    var p = document.getElementById("ppbj"); if (!p) return;
    p.value = d.ppbj || d.proyek;
    var a = document.getElementById("alasan");
    if (a && !a.value.trim()) {
      a.value = "Sisa proyek " + d.proyek + (d.ppbj ? " (PPBJ " + d.ppbj + ")" : "");
      if (a._upd) a._upd(); try { autoGrow(a); } catch (e) { /* tanpa autoGrow */ }
    }
    try { p.dispatchEvent(new Event("change", {bubbles: true})); } catch (e) { /* abaikan */ }
    peringatan();
  }
  function kebutuhan(d, sat) {   // kebutuhan barang ini menurut PPBJ (RAB); hanya informasi
    if (d.rab == null) return d.ppbj ? el("div", "uq", "RAB PPBJ ini belum diisi") : null;
    var w = el("div", "uq");
    if (!(d.rab > 0)) { w.appendChild(el("span", "bd", "Tidak ada di rencana PPBJ")); return w; }
    var lebih = d.keluar > d.rab + 1e-9;
    w.appendChild(el("span", "bd" + (lebih ? " wr" : ""), "Kebutuhan PPBJ " + fq(d.rab) + sat));
    var bar = el("span", "ubr"), i = el("i", lebih ? "lb" : ""); i.style.width = Math.min(100, Math.round(d.keluar / d.rab * 100)) + "%"; bar.appendChild(i); w.appendChild(bar);
    w.appendChild(document.createTextNode(lebih ? "sudah keluar " + fq(d.keluar) + ", lebih " + fq(d.keluar - d.rab) + " dari rencana" : "sudah keluar " + fq(d.keluar) + " dari " + fq(d.rab)));
    return w;
  }
  function baris(d) {
    var r = el("button", "ur" + (d.rank === 2 ? " redup" : "")); r.type = "button";
    var t = el("div", "ut"), kiri = el("div"), kanan = el("div", "ub");
    kiri.appendChild(el("div", "un", d.proyek));
    kiri.appendChild(el("div", "us", [d.ppbj ? "PPBJ " + d.ppbj : "Tanpa No PPBJ", d.dept, d.statusProyek].filter(Boolean).join(" · ")));
    if (S.dari > 1 && d.cocok > 1) kanan.appendChild(el("span", "bd" + (d.cocok >= Math.ceil(S.dari / 2) ? " ok" : ""), "Cocok " + d.cocok + " dari " + S.dari + " barang"));
    if (d.deptSama) kanan.appendChild(el("span", "bd", "Departemen sama"));
    if (d.ditolak) kanan.appendChild(el("span", "bd wr", "Ditolak, barang sudah keluar"));
    if (d.belum > 0) kanan.appendChild(el("span", "bd wr", "Belum diserahkan"));
    t.appendChild(kiri); t.appendChild(kanan); r.appendChild(t);
    var sat = S.sat ? " " + S.sat : "", dt = el("div", "ud"), x;
    if (d.keluar > 0) {
      var b0 = d.bpb[0] || {};
      var asal = d.nBpb > 1 ? d.nBpb + " BPB, terakhir " + (b0.doc || "") + (b0.tgl ? " (" + tglPendek(b0.tgl) + ")" : "") : (b0.doc || "BPB") + (b0.tgl ? ", " + tglPendek(b0.tgl) : "");
      dt.appendChild(document.createTextNode("Keluar " + fq(d.keluar) + sat + " · " + asal + " · sudah kembali " + fq(d.kembali) + " · "));
      x = el("b", "", d.rank === 2 ? "sisa 0 (kembali semua)" : "sisa " + fq(d.sisa)); dt.appendChild(x);
      if (d.belum > 0) dt.appendChild(document.createTextNode(" · belum diserahkan " + fq(d.belum) + sat));
    } else {
      dt.appendChild(document.createTextNode("Diminta " + fq(d.belum) + sat + " (" + ((d.bpb[0] || {}).doc || "BPB") + "), belum diserahkan, belum bisa dikembalikan."));
    }
    r.appendChild(dt);
    var q = kebutuhan(d, sat);
    if (q) r.appendChild(q);
    r.addEventListener("click", function () { ketuk(d); });
    return r;
  }
  function gambar() {
    var b = box(); if (!b) return; css(); b.style.display = ""; b.innerHTML = "";
    if (!S.data.length) { b.appendChild(el("div", "uk", "Belum ada catatan " + (S.nama || "barang ini") + " keluar untuk proyek. Isi proyek secara manual di kolom Sisa dari Proyek.")); return; }
    var n = S.total || S.data.length;
    b.appendChild(el("div", "uh", (S.nama ? S.nama + ": " : "") + "pernah keluar untuk " + n + " proyek. Ketuk untuk memilih; proyek lain tetap boleh diketik."));
    var ul = el("div", "ul");
    S.data.forEach(function (d) { ul.appendChild(baris(d)); });
    b.appendChild(ul);
    peringatan();
  }
  function muat(tr, paksa) {
    var b = box(); if (!b || !tr) return;
    S.tr = tr;
    var kode = (tr.querySelector(".kode").value || "").trim();
    var kp = (typeof KODEPEG !== "undefined") ? KODEPEG : "";
    if (!kode || !kp) { S.last = ""; sembunyi(); return; }
    var lain = [];
    document.querySelectorAll("#rows tr").forEach(function (r) { if (r !== tr) { var k = (r.querySelector(".kode").value || "").trim(); if (k) lain.push(k); } });
    var dept = (document.getElementById("dept").value || "").trim();
    var key = [kode, lain.slice().sort().join(","), dept].join("|");
    if (!paksa && S.tr === tr && S.last === key && S.data) return;
    S.last = key;
    var tok = ++S.tok;
    S.nama = (tr.querySelector(".nama").value || "").trim(); S.sat = (tr.querySelector(".sat").value || "").trim();
    pesan("Mencari proyek yang pernah memakai barang ini...");
    var p = S.cache[key] ? Promise.resolve(S.cache[key]) : api({action: "kembaliUsulanDaftar", kode: kp, barang: kode, dept: dept, lain: lain}).then(function (r) { if (r && r.ok) S.cache[key] = r; return r; });
    p.then(function (r) {
      if (tok !== S.tok) return;
      if (!r || !r.ok) { pesan((r && r.msg) || "Daftar proyek belum bisa dimuat. Isi proyek secara manual."); S.data = []; return; }
      S.data = r.data || []; S.dari = r.dari || 1; S.total = r.total || S.data.length; gambar();
    }).catch(function () { if (tok === S.tok) { pesan("Daftar proyek belum bisa dimuat. Isi proyek secara manual."); S.data = []; } });
  }
  function reset() { S.tok++; S.cache = {}; S.tr = null; S.last = ""; sembunyi(); }
  function pasang() {
    var f = document.getElementById("ppbj");
    if (f) { f.addEventListener("input", peringatan); f.addEventListener("change", peringatan); }
    var rows = document.getElementById("rows");
    if (rows) rows.addEventListener("input", function (e) { if (e.target && e.target.classList.contains("jml") && S.tr && e.target.closest("tr") === S.tr) peringatan(); });
  }
  function hapus(tr) { if (S.tr === tr) reset(); }
  window.KUSUL = {muat: muat, reset: reset, hapus: hapus, peringatan: peringatan};
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang); else pasang();
})();
