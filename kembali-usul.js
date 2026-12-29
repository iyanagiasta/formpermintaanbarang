/* T218: usulan proyek di form Pengembalian Barang.
   Setelah barang dipilih dari database, tampilkan SEMUA proyek yang pernah dikeluarkan barang itu (jumlah keluar, sudah kembali, sisa).
   Mengetuk satu proyek mengisi kolom proyek dan keterangan; proyek lain tetap boleh dipilih atau diketik. Hanya tampil di layar (tidak ikut cetak/PDF).
   T219: proyek dipilih PER BARIS barang (kolom .proy). Di bawah kolom proyek tiap baris tampil keluar, sudah kembali, sisa, dan kebutuhan PPBJ
   proyek itu; di bawah tabel ada ringkasan per proyek. Satu dokumen boleh memuat banyak proyek. */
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
      ".usul .uk{padding:12px;color:#4a5b66;font-size:12.5px}" +
      ".proinfo{font-size:10.5px;line-height:1.35;padding:1px 4px 3px;color:#1f3a4d}.proinfo:empty{display:none}.proinfo .bd{font-size:10px;line-height:1;padding:2px 5px;border-radius:5px;white-space:nowrap;background:#e4eef6;color:#17588f;display:inline-block;margin-top:2px}" +
      ".bpbinfo{font-size:10.5px;line-height:1.35;padding:1px 4px 3px;color:#1f3a4d}.bpbinfo:empty{display:none}.bpbinfo b{white-space:nowrap}.bpbinfo .uw{display:block;margin-top:2px;padding:2px 5px;border-radius:5px;background:#fff0c9;color:#6b4300}" +
      ".proinfo .bd.wr{background:#fff0c9;color:#6b4300}.proinfo .uw{display:block;margin-top:2px;padding:2px 5px;border-radius:5px;background:#fff0c9;color:#6b4300}.proinfo .uq{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px}" +
      ".proinfo .ubr{flex:1;min-width:50px;max-width:90px;height:4px;border-radius:2px;background:#dbe6ee;overflow:hidden}.proinfo .ubr i{display:block;height:100%;background:#1a6cab}.proinfo .ubr i.lb{background:#c98a00}" +
      "#ringkas{margin:2mm 0 0;font-size:12.5px;color:#0d1f2d}#ringkas .rh{color:#4a5b66;margin-bottom:4px}#ringkas .rc{display:inline-block;border:1px solid #b6cad6;border-radius:7px;padding:3px 9px;margin:0 6px 5px 0;background:#f5fafc}";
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
  function fld(tr) { tr = tr || S.tr; return tr && tr.isConnected ? tr.querySelector(".proy") : null; }   // T219: kolom proyek baris itu
  function terpilih() {
    var f = fld(); if (!f) return null;
    for (var i = 0; i < S.data.length; i++) if (cocokField(f.value, S.data[i])) return S.data[i];
    return null;
  }
  function peringatan() {
    var b = box(); if (!b || !S.data.length) return;
    var old = b.querySelector(".uw"); if (old) old.remove();
    var f = fld(), v = f ? f.value.trim() : "", e = terpilih(), q = aktifQty(), t = "";
    if (v && !e) t = "Proyek ini belum tercatat menerima barang ini dari gudang. Tetap bisa dikirim bila memang dari proyek tersebut.";
    else if (e && e.keluar > 0 && q > e.sisa + 1e-9) t = "Jumlah " + fq(q) + " lebih banyak dari sisa " + fq(e.sisa) + " untuk proyek ini (keluar " + fq(e.keluar) + ", sudah kembali " + fq(e.kembali) + "). Tetap bisa dikirim.";
    var rows = b.querySelectorAll(".ur");
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("sel", S.data[i] === e);
    if (t) b.appendChild(el("p", "uw", t));
  }
  function ketuk(d) {
    var p = fld(); if (!p) return;
    p.value = d.ppbj || d.proyek;
    var a = document.getElementById("alasan");
    if (a && !a.value.trim()) {
      a.value = "Sisa proyek " + d.proyek + (d.ppbj ? " (PPBJ " + d.ppbj + ")" : "");
      if (a._upd) a._upd(); try { autoGrow(a); } catch (e) { /* tanpa autoGrow */ }
    }
    try { p.dispatchEvent(new Event("change", {bubbles: true})); } catch (e) { /* abaikan */ }
    peringatan(); infoBaris(S.tr); ringkas();
  }
  /* T219: keterangan singkat di bawah kolom proyek tiap baris (hanya di layar) */
  function infoBaris(tr) {
    if (!tr || !tr.isConnected) return; css();
    var box2 = tr.querySelector(".proinfo"); if (!box2) return; box2.innerHTML = "";
    var f = tr.querySelector(".proy"), v = f ? f.value.trim() : "", L = tr._usul; if (!v || !L) return;
    var e = null; for (var i = 0; i < L.length; i++) if (cocokField(v, L[i])) { e = L[i]; break; }
    var j = tr.querySelector(".jml"), q = Number(String(j ? j.value : "").replace(",", ".")) || 0, sat = tr._usulSat ? " " + tr._usulSat : "";
    if (!e) { box2.appendChild(el("span", "uw", "Belum tercatat menerima barang ini dari gudang.")); return; }
    if (e.keluar > 0) box2.appendChild(el("div", "", "Keluar " + fq(e.keluar) + " · kembali " + fq(e.kembali) + " · sisa " + fq(e.sisa)));
    else box2.appendChild(el("div", "", "Belum diserahkan (" + fq(e.belum) + sat + ")"));
    var k = kebutuhan(e, sat); if (k) box2.appendChild(k);
    if (e.keluar > 0 && q > e.sisa + 1e-9) box2.appendChild(el("span", "uw", "Jumlah " + fq(q) + " melebihi sisa " + fq(e.sisa) + ", tetap boleh dikirim"));
  }
  /* T219: ringkasan per proyek di bawah tabel */
  function ringkas() {
    var b = document.getElementById("ringkas"); if (!b) return; css();
    var g = {}, ord = [], n = 0;
    document.querySelectorAll("#rows tr").forEach(function (tr) {
      var nmB = (tr.querySelector(".nama") || {}).value || "", p = ((tr.querySelector(".proy") || {}).value || "").trim(); if (!nmB.trim() || !p) return;
      var k = p.toUpperCase().replace(/\s+/g, " "); if (!g[k]) { g[k] = {p: p, n: 0}; ord.push(k); } g[k].n++; n++;
    });
    b.innerHTML = "";
    if (!n) { b.style.display = "none"; return; }
    b.style.display = "";
    b.appendChild(el("div", "rh", "Ringkasan: " + n + " barang untuk " + ord.length + " proyek" + (ord.length > 1 ? ". Satu dokumen, satu persetujuan; isi tiap baris tetap milik proyeknya." : "")));
    ord.forEach(function (k) { b.appendChild(el("span", "rc", g[k].p + " · " + g[k].n + " barang")); });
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
      tr._usul = S.data; tr._usulSat = S.sat; infoBaris(tr); bpb();
    }).catch(function () { if (tok === S.tok) { pesan("Daftar proyek belum bisa dimuat. Isi proyek secara manual."); S.data = []; } });
  }
  function reset() { B.key = ""; B.seq++; document.querySelectorAll("#rows .bpbinfo").forEach(function (c) { c.innerHTML = ""; }); S.tok++; S.cache = {}; S.tr = null; S.last = ""; sembunyi(); }
  function pasang() {
    var rows = document.getElementById("rows");
    if (rows) {
      rows.addEventListener("input", function (e) {
        var t = e.target, tr = t && t.closest ? t.closest("tr") : null; if (!tr) return;
        if (t.classList.contains("jml")) { if (tr === S.tr) peringatan(); infoBaris(tr); }
        if (t.classList.contains("nama")) ringkas();
        if (t.matches(".jml,.nama,.proy")) bpb();
      });
      rows.addEventListener("change", function (e) { if (e.target && e.target.matches && e.target.matches(".jml,.nama,.proy")) bpb(); });   // T252
      rows.addEventListener("focusin", function (e) {   // pindah baris: panel usulan mengikuti baris yang sedang diisi
        var t = e.target, tr = t && t.closest ? t.closest("tr") : null;
        if (tr && tr !== S.tr && t.classList && t.classList.contains("proy") && (tr.querySelector(".kode").value || "").trim()) muat(tr);
      });
    }
  }
  /* T252: BPB mana yang akan berkurang, dihitung server untuk semua baris sekaligus (BPB yang sama tidak dipakai dua kali). Pembuat BPK hanya melihat; yang bisa mengganti hanya admin saat menerima. */
  var B = {tm: null, seq: 0, key: "", mati: false};
  function kotakBpb(tr) { var c = tr.querySelector(".bpbinfo"); if (!c) { var p = tr.querySelector(".proinfo"); if (!p) return null; css(); c = el("div", "bpbinfo nop"); c.setAttribute("aria-live", "polite"); p.parentNode.appendChild(c); } return c; }
  function barisBpb() {
    var L = []; document.querySelectorAll("#rows tr").forEach(function (tr) {
      var k = ((tr.querySelector(".kode") || {}).value || "").trim(), p = ((tr.querySelector(".proy") || {}).value || "").trim(), q = Number(String((tr.querySelector(".jml") || {}).value || "").replace(",", ".")) || 0;
      if (k && k !== "BARU" && p && q > 0) L.push({tr: tr, kode: k, proyek: p, jumlah: q}); else { var c = tr.querySelector(".bpbinfo"); if (c) c.innerHTML = ""; }
    }); return L;
  }
  function bpb() { clearTimeout(B.tm); B.tm = setTimeout(muatBpb, 600); }
  function muatBpb() {
    var kp = (typeof KODEPEG !== "undefined") ? KODEPEG : ""; if (!kp || B.mati || document.body.classList.contains("cetak")) return;
    var L = barisBpb(), key = JSON.stringify(L.map(function (x) { return [x.kode, x.proyek, x.jumlah]; })); if (!L.length) { B.key = ""; B.seq++; return; } if (key === B.key && L.every(function (x) { return (x.tr.querySelector(".bpbinfo") || {}).innerHTML; })) return;
    B.key = key; var my = ++B.seq; L.forEach(function (x) { var c = kotakBpb(x.tr); if (c) { c.innerHTML = ""; c.appendChild(el("div", "", "Mencari BPB...")); } });
    function kosong() { if (my !== B.seq) return; B.key = ""; L.forEach(function (x) { var c = x.tr.querySelector(".bpbinfo"); if (c) c.innerHTML = ""; }); }
    api({action: "kembaliBpbBaca", kode: kp, items: L.map(function (x, i) { return {no: i + 1, kode: x.kode, proyek: x.proyek, jumlah: x.jumlah}; })}).then(function (r) {
      if (my !== B.seq) return; if (!r || !r.ok) { if (r && /tidak dikenal/i.test(r.msg || "")) B.mati = true; kosong(); return; }   // server lama: form tetap seperti dulu
      L.forEach(function (x, i) {
        var c = kotakBpb(x.tr), b = (r.baris || []).filter(function (z) { return z.no === i + 1; })[0]; if (!c) return; c.innerHTML = ""; if (!b) return;
        b.alok.forEach(function (a) { var d = el("div", "bpbk"); d.appendChild(document.createTextNode("Mengurangi ")); d.appendChild(el("b", "", a.doc)); d.appendChild(document.createTextNode(": " + fq(a.dari) + " menjadi " + fq(a.ke))); c.appendChild(d); });
        if (b.sisa > 0 && !x.tr.querySelector(".proinfo .uw")) c.appendChild(el("span", "uw", b.alok.length ? fq(b.sisa) + " sisanya tidak ada BPB-nya, tetap boleh dikirim" : "Tidak ada BPB yang cocok, tetap boleh dikirim"));
      });
    }).catch(kosong);
  }
  function hapus(tr) { if (S.tr === tr) reset(); ringkas(); bpb(); }
  window.KUSUL = {muat: muat, reset: reset, hapus: hapus, peringatan: peringatan, baris: infoBaris, ringkas: ringkas, bpb: bpb};
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pasang); else pasang();
})();
