/* Tambahan 222: arsip sertifikat Tera meter air (khusus admin).
   Tampil di tab No Seri Meter (TERA.mount); tab Meter Air hanya membaca (TERA.lihat membuka berkas, TERA.label teks status).
   Berkas = foto JPG/PNG atau PDF di Drive; satu berkas boleh untuk banyak no seri, satu no seri boleh banyak berkas.
   Status: Belum diterima / Copy saja / Asli sudah diterima. Foto dikecilkan di peramban sebelum diunggah. */
(function (W) {
  "use strict";
  var LB = {B: "Belum diterima", C: "Copy saja", A: "Asli sudah diterima", "": "Belum dilacak"}, MAKS = 15 * 1024 * 1024, SISI = 2000;
  var box = null, API = null, TOAST = null, D = null, ST = null, PERTAMA = true;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function awal() { return {q: "", f: "belum", sel: {}, nT: 30, buka: "", rinci: null, sibuk: false, prog: "", hasil: [], bk: false}; }
  function toast(m, bad) { if (TOAST) TOAST(m, !!bad); }
  function uk(n) { n = Number(n) || 0; return n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function pendek(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function css() {
    if (document.getElementById("t2-css")) return;
    var s = document.createElement("style"); s.id = "t2-css";
    s.textContent = ".t2 .t2h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.t2 .t2c{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}" +
      ".t2 .t2c button{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line,#c8d2dc);background:var(--card,#fff);color:var(--ink,#111);cursor:pointer}" +
      ".t2 .t2c button.on{background:var(--navy,#1b4f72);border-color:var(--navy,#1b4f72);color:#fff}.t2 .t2c button.k{border-color:#e0b64c;background:#fff3cd;color:#6b4300}.t2 .t2c button.k.on{background:#8a5a00;border-color:#8a5a00;color:#fff}" +
      ".t2 input[type=search],.t2 input[type=text],.t2 select{font:inherit;padding:8px 9px;border:1px solid var(--line,#c8d2dc);border-radius:8px;background:var(--card,#fff);color:var(--ink,#111);box-sizing:border-box;min-width:0}" +
      ".t2 .t2b{border:1px solid #e0b64c;background:rgba(255,193,7,.13);border-radius:10px;padding:9px 10px;margin:8px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}" +
      ".t2 button.g2{font:inherit;font-size:13px;padding:7px 12px;border-radius:8px;border:1px solid var(--line,#c8d2dc);background:var(--card,#fff);color:var(--ink,#111);cursor:pointer}.t2 button.p2{font:inherit;font-size:13px;padding:7px 12px;border-radius:8px;border:0;background:var(--navy,#1b4f72);color:#fff;cursor:pointer}" +
      ".t2 button:disabled{opacity:.55;cursor:default}.t2 .up2{display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--line,#c8d2dc);border-radius:8px;padding:7px 12px;font-size:13px;background:var(--card,#fff)}" +
      ".t2 .r2{display:flex;gap:8px;align-items:flex-start;padding:9px 6px;border-top:1px solid var(--line,#dde)}.t2 .r2.k{background:rgba(255,193,7,.12)}.t2 .r2 .c2{padding-top:2px}.t2 .r2 .m2{flex:1;min-width:0}" +
      ".t2 .mono{font-family:ui-monospace,Consolas,monospace;font-weight:700}.t2 .s{font-size:12px;color:var(--mut,#567)}.t2 .n2{font-size:13px;margin-top:2px;word-break:break-word}" +
      ".t2 .t2g{display:inline-block;border-radius:6px;padding:1px 8px;font-size:11.5px;font-weight:600;white-space:nowrap}.t2 .gB{background:#fff0c9;color:#6b4300;border:1px solid #e0b64c}.t2 .gC{background:#fff7dd;color:#6b4300;border:1px solid #e9cf85}.t2 .gA{background:#dff3e8;color:#14613a}.t2 .gN{background:#e8edf1;color:#4b5f6b}" +
      ".t2 .f2{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}.t2 .f2 button,.t2 .d2 .fl button{font:inherit;font-size:12px;padding:2px 9px;border-radius:7px;border:1px solid var(--line,#c8d2dc);background:var(--card,#fff);color:var(--navy,#1b4f72);cursor:pointer;max-width:100%}" +
      ".t2 .d2{margin:0 0 6px 30px;padding:10px 12px;border:1px solid var(--line,#dde);border-radius:10px;background:var(--card,#fff);font-size:13px;line-height:1.5}.t2 .d2 h4{margin:8px 0 3px;font-size:13px}.t2 .d2 ul{margin:2px 0 0;padding-left:16px}.t2 .d2 li{font-size:12.5px;color:var(--mut,#567)}" +
      ".t2 .d2 .fr2{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}.t2 .d2 .fr2 input[type=text]{flex:1;min-width:140px}" +
      ".t2 .bk{border:1px solid var(--line,#dde);border-radius:10px;padding:4px 10px;margin:8px 0}.t2 .bk summary{cursor:pointer;font-weight:600;padding:5px 0}.t2 .bkr{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:7px 0;border-top:1px solid var(--line,#dde)}.t2 .bkr .nm{flex:1;min-width:150px;word-break:break-all}" +
      ".t2 .hs{margin:8px 0;padding:8px 10px;border:1px solid var(--line,#dde);border-radius:10px;font-size:12.5px}.t2 .hs .bad{color:var(--bad-t,#a01c28)}.t2 .hs .mid{color:#8a5a00}" +
      ".t2 .lagi{display:block;margin:10px auto}.t2ov{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9998;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto}" +
      ".t2md{background:var(--card,#fff);color:var(--ink,#111);border-radius:12px;max-width:760px;width:100%;padding:12px;box-shadow:0 10px 40px rgba(0,0,0,.4)}.t2md img{max-width:100%;display:block;margin:8px auto}.t2md iframe{width:100%;height:70vh;border:1px solid var(--line,#dde);border-radius:8px;margin-top:8px}" +
      ".t2md .bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.t2md .bt a,.t2md .bt button{font:inherit;font-size:13px;padding:8px 14px;border-radius:8px;border:1px solid var(--line,#c8d2dc);background:var(--card,#fff);color:var(--ink,#111);text-decoration:none;cursor:pointer}" +
      "body.hp .t2 .r2{padding:11px 4px}body.hp .t2 button.g2,body.hp .t2 button.p2,body.hp .t2 .up2{font-size:14px;padding:10px 14px}body.hp .t2 input[type=search],body.hp .t2 input[type=text],body.hp .t2 select{font-size:16px}body.hp .t2 .d2{margin-left:0}";
    document.head.appendChild(s);
  }
  // ---- berkas: baca, kecilkan foto ----
  function bacaB64(blob) { return new Promise(function (ok, gagal) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result).split(",")[1] || ""); }; fr.onerror = function () { gagal(new Error("Berkas tidak bisa dibaca.")); }; fr.readAsDataURL(blob); }); }
  function jenisBerkas(f) { var t = String(f.type || "").toLowerCase(), n = String(f.name || "").toLowerCase(); if (t === "application/pdf" || /\.pdf$/.test(n)) return "application/pdf"; if (t === "image/jpeg" || /\.jpe?g$/.test(n)) return "image/jpeg"; if (t === "image/png" || /\.png$/.test(n)) return "image/png"; return ""; }
  function muatGambar(f) { return new Promise(function (ok, gagal) { var u = URL.createObjectURL(f), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); gagal(new Error("Foto tidak bisa dibuka.")); }; im.src = u; }); }
  /** Mengembalikan {nama, mime, b64}. Foto yang besar atau lebih dari 2000 px dikecilkan jadi JPEG; PDF dikirim apa adanya (maksimal 15 MB). */
  function siapkan(f) {
    var mime = jenisBerkas(f); if (!mime) return Promise.reject(new Error("harus foto JPG/PNG atau PDF"));
    if (mime === "application/pdf") { if (f.size > MAKS) return Promise.reject(new Error("PDF lebih dari 15 MB")); return bacaB64(f).then(function (b) { return {nama: f.name, mime: mime, b64: b}; }); }
    return muatGambar(f).then(function (im) {
      var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, SISI / Math.max(w, h));
      if (k === 1 && f.size <= 1500000) return bacaB64(f).then(function (b) { return {nama: f.name, mime: mime, b64: b}; });
      var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return new Promise(function (ok, gagal) { c.toBlob(function (b) { if (!b) { gagal(new Error("Foto tidak bisa dikecilkan.")); return; } if (b.size > MAKS) { gagal(new Error("foto masih lebih dari 15 MB")); return; } bacaB64(b).then(function (x) { ok({nama: f.name.replace(/\.[A-Za-z0-9]+$/, "") + ".jpg", mime: "image/jpeg", b64: x}); }, gagal); }, "image/jpeg", 0.85); });
    });
  }
  // ---- melihat berkas (bisa dipakai tab lain) ----
  function lihat(api, id, nama, toastFn) {
    var ov = document.createElement("div"); ov.className = "t2ov"; ov.innerHTML = '<div class="t2md" role="dialog" aria-modal="true"><div>Memuat ' + esc(nama || "berkas") + '...</div></div>'; css();
    document.body.appendChild(ov); var md = ov.firstChild, url = "";
    function tutup() { if (url) URL.revokeObjectURL(url); ov.remove(); document.removeEventListener("keydown", esk); }
    function esk(e) { if (e.key === "Escape") tutup(); }
    document.addEventListener("keydown", esk); ov.addEventListener("click", function (e) { if (e.target === ov) tutup(); });
    Promise.resolve(api({action: "adminTeraAmbil", id: id})).then(function (r) {
      if (!r || !r.ok) { md.innerHTML = '<p style="color:#a01c28">' + esc((r && r.msg) || "Gagal membuka berkas.") + '</p><div class="bt"><button type="button" data-t>Tutup</button></div>'; md.querySelector("[data-t]").onclick = tutup; return; }
      var bin = atob(r.b64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      url = URL.createObjectURL(new Blob([u8], {type: r.mime})); var pdf = /pdf/i.test(r.mime);
      md.innerHTML = '<b>' + esc(r.nama) + '</b>' + (pdf ? '<iframe src="' + url + '" title="' + esc(r.nama) + '"></iframe>' : '<img src="' + url + '" alt="' + esc(r.nama) + '">') +
        '<div class="bt"><a href="' + url + '" download="' + esc(r.nama) + '">Unduh</a><a href="' + url + '" target="_blank" rel="noopener">Buka di tab baru</a><button type="button" data-t>Tutup</button></div>';
      md.querySelector("[data-t]").onclick = tutup;
    }).catch(function () { md.innerHTML = '<p style="color:#a01c28">Gagal terhubung ke server.</p><div class="bt"><button type="button" data-t>Tutup</button></div>'; md.querySelector("[data-t]").onclick = tutup; if (toastFn) toastFn("Gagal terhubung ke server.", true); });
  }
  // ---- data ----
  function namaB(id) { var r = ""; (D ? D.berkas : []).forEach(function (b) { if (b.id === id) r = b.nama; }); return r || id; }
  function pilihan() { return Object.keys(ST.sel).filter(function (k) { return ST.sel[k]; }); }
  function teksBaris(x) { return (x[0] + " " + x[1] + " " + (D.bar[x[1]] || "") + " " + x[4] + " " + x[6] + " " + x[7] + " " + LB[x[3]] + " " + x[5].map(namaB).join(" ")).toLowerCase(); }
  function lolos(x) {
    var f = ST.f, s = x[3];
    if (f === "belum" && s !== "B" && s !== "C") return false;
    if ((f === "B" || f === "C" || f === "A") && s !== f) return false;
    if (f === "tanpa" && x[5].length) return false;
    if (ST.q) { var t = teksBaris(x), ws = ST.q.toLowerCase().split(/\s+/).filter(function (w) { return w; }); for (var i = 0; i < ws.length; i++) if (t.indexOf(ws[i]) < 0) return false; }
    return true;
  }
  var URUT = {B: 0, C: 1, "": 2, A: 3};
  function hasil() { var L = D.rows.filter(lolos); L.sort(function (a, b) { return (URUT[a[3]] - URUT[b[3]]) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); }); return L; }
  function terapkan(r, pesan) {
    if (!r || !r.ok) { toast((r && r.msg) || "Gagal.", true); return false; }
    if (r.rows) D = r; if (pesan !== false && r.msg) toast(r.msg); return true;
  }
  function gagalServer() { toast("Gagal terhubung ke server.", true); }
  function muat() {
    return Promise.resolve(API({action: "adminTeraDaftar"})).then(function (r) {
      if (!r || !r.ok) { box.innerHTML = '<p class="err">' + esc((r && r.msg) || "Gagal memuat sertifikat Tera.") + "</p>"; return; }
      D = r; if (PERTAMA) { PERTAMA = false; ST.f = (D.n.B + D.n.C) > 0 ? "belum" : "semua"; } gambar();
    }).catch(function () { box.innerHTML = '<p class="err">Gagal terhubung ke server.</p>'; });
  }
  // ---- tampilan ----
  function q(s) { return box.querySelector(s); }
  function rangka() {
    box.innerHTML = '<div class="t2"><div class="t2h"><h3 style="margin:0">Sertifikat Tera</h3><span id="t2-pen"></span></div>' +
      '<p class="note" style="margin:4px 0 0">Arsip foto/PDF sertifikat Tera per no seri (khusus admin). Meter yang masuk sejak <span id="t2-mulai"></span> otomatis berstatus Belum diterima sampai Anda mengubahnya; stok lama tidak ditandai, tetapi bisa diberi status.</p>' +
      '<div class="t2c" id="t2-chip"></div><div class="t2h"><input id="t2-q" type="search" placeholder="Cari no seri, barang, proyek, catatan, nama berkas" autocomplete="off" style="flex:1;min-width:200px">' +
      '<label class="up2" id="t2-upl">Unggah berkas<input id="t2-file" type="file" multiple accept="image/jpeg,image/png,application/pdf,.pdf,.jpg,.jpeg,.png" style="display:none"></label></div>' +
      '<div class="s" id="t2-uph" style="margin-top:4px"></div><div id="t2-prog" class="s"></div><div id="t2-hasil"></div><div id="t2-bar"></div><div id="t2-bk"></div><div id="t2-list"></div></div>';
    q("#t2-q").oninput = function () { ST.q = this.value; ST.nT = 30; gList(); gChip(); };
    q("#t2-file").onchange = function () { var fs = Array.prototype.slice.call(this.files || []); this.value = ""; if (fs.length) unggah(fs); };
    box.onclick = klik; box.onchange = ubah;
  }
  function gambar() { if (!q("#t2-q")) rangka(); q("#t2-mulai").textContent = D.mulai.split("-").reverse().join("/"); gChip(); gUp(); gHasil(); gBar(); gBk(); gList(); }
  function gChip() {
    var n = D.n, k = D.rows.filter(function (x) { return !x[5].length; }).length, h = "";
    [["belum", "Belum asli · " + (n.B + n.C), "k"], ["B", "Belum diterima · " + n.B, ""], ["C", "Copy saja · " + n.C, ""], ["A", "Asli · " + n.A, ""], ["tanpa", "Tanpa berkas · " + k, ""], ["semua", "Semua · " + D.total, ""]].forEach(function (c) {
      h += '<button type="button" data-f="' + c[0] + '" class="' + c[2] + (ST.f === c[0] ? " on" : "") + '">' + esc(c[1]) + "</button>";
    });
    q("#t2-chip").innerHTML = h;
    var p = q("#t2-pen"); p.innerHTML = (n.B + n.C) ? '<span class="t2g gB">' + (n.B + n.C) + " sertifikat belum asli</span>" : '<span class="t2g gA">Semua sertifikat terlacak sudah asli</span>';
  }
  function gUp() { var s = pilihan().length; q("#t2-uph").textContent = s ? "Berkas yang diunggah akan ditautkan ke " + s + " no seri terpilih (satu berkas boleh untuk banyak no seri)." : "Tanpa pilihan: berkas ditautkan otomatis bila nama berkasnya memuat no seri utuh (mis. SN12345.pdf). Yang tidak cocok masuk daftar Berkas sebagai belum tertaut. Foto JPG/PNG atau PDF, maksimal 15 MB."; var l = q("#t2-upl"); l.style.opacity = ST.sibuk ? ".55" : ""; q("#t2-file").disabled = ST.sibuk; }
  function gHasil() {
    var el = q("#t2-hasil"); q("#t2-prog").textContent = ST.prog;
    if (!ST.hasil.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<div class="hs"><b>Hasil unggah</b> <button type="button" class="g2" data-act="tutuphasil" style="float:right">Tutup</button>' + ST.hasil.map(function (x) { return '<div class="' + (x.ok ? (x.n ? "" : "mid") : "bad") + '">' + esc(x.nama) + " — " + esc(x.teks) + "</div>"; }).join("") + "</div>";
  }
  function gBar() {
    var s = pilihan(), el = q("#t2-bar"), L = hasil();
    if (!s.length) { el.innerHTML = L.length ? '<div class="s" style="margin:6px 0"><button type="button" class="g2" data-act="pilihsemua">Pilih semua hasil (' + L.length + ')</button> &nbsp;Pilih no seri untuk mengubah status/catatan sekaligus atau menautkan satu berkas ke banyak no seri.</div>' : ""; return; }
    var bel = D.berkas, v0 = {st: (q("#t2-st") || {}).value || "", cat: (q("#t2-cat") || {}).value || "", bk: (q("#t2-bk2") || {}).value || ""};
    el.innerHTML = '<div class="t2b"><b>' + s.length + ' dipilih</b><select id="t2-st" aria-label="Status"><option value="">Status (tidak diubah)</option><option>Belum diterima</option><option>Copy saja</option><option>Asli sudah diterima</option></select>' +
      '<input id="t2-cat" type="text" maxlength="300" placeholder="Catatan (kosong = tidak diubah)" style="flex:1;min-width:160px"><button type="button" class="p2" data-act="simpanmassal"' + (ST.sibuk ? " disabled" : "") + '>Simpan</button>' +
      (bel.length ? '<select id="t2-bk2" aria-label="Berkas"><option value="">Tautkan berkas…</option>' + bel.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(pendek(b.nama, 40)) + (b.n ? " (" + b.n + ")" : " (belum tertaut)") + "</option>"; }).join("") + '</select><button type="button" class="g2" data-act="tautmassal"' + (ST.sibuk ? " disabled" : "") + '>Tautkan</button>' : "") +
      '<button type="button" class="g2" data-act="pilihsemua">Pilih semua hasil (' + L.length + ')</button><button type="button" class="g2" data-act="kosongpilih">Batal pilih</button></div>';
    var e1 = q("#t2-st"), e2 = q("#t2-cat"), e3 = q("#t2-bk2"); if (e1) e1.value = v0.st; if (e2) e2.value = v0.cat; if (e3) e3.value = v0.bk;
  }
  function gBk() {
    var el = q("#t2-bk"), B = D.berkas.slice().sort(function (a, b) { return (a.n ? 1 : 0) - (b.n ? 1 : 0); }), bt = B.filter(function (b) { return !b.n; }).length;
    if (!B.length) { el.innerHTML = ""; return; }
    el.innerHTML = '<details class="bk"' + (ST.bk ? " open" : "") + '><summary>Berkas (' + B.length + ')' + (bt ? ' <span class="t2g gB">' + bt + " belum tertaut</span>" : "") + "</summary>" + B.map(function (b) {
      return '<div class="bkr"><div class="nm"><b>' + esc(b.nama) + '</b><div class="s">' + esc(b.waktu) + " · " + esc(b.oleh) + " · " + uk(b.ukuran) + " · " + (b.n ? b.n + " no seri" : "belum tertaut") + '</div></div><button type="button" class="g2" data-lihat="' + esc(b.id) + '">Lihat</button>' +
        (pilihan().length ? '<button type="button" class="g2" data-tautke="' + esc(b.id) + '">Tautkan ke terpilih</button>' : "") + '<button type="button" class="g2" data-hapusb="' + esc(b.id) + '">Hapus</button></div>';
    }).join("") + "</details>";
    var d = el.querySelector("details"); if (d) d.ontoggle = function () { ST.bk = d.open; };
  }
  function barisHtml(x) {
    var s = x[0], st = x[3], on = !!ST.sel[s], k = st === "B" || st === "C";
    var lok = x[2] === "K" ? "Terpasang · " + (x[6] || "-") + (x[7] ? " · " + x[7] : "") : (x[8] === "K" ? "Di gudang (pernah di " + (x[6] || "-") + ")" : "Di gudang");
    var h = '<div class="r2' + (k ? " k" : "") + '" data-row="' + esc(s) + '"><label class="c2"><input type="checkbox" data-pilih="' + esc(s) + '"' + (on ? " checked" : "") + ' aria-label="Pilih ' + esc(s) + '"></label><div class="m2">' +
      '<div><b class="mono">' + esc(s) + '</b> <span class="t2g g' + (st || "N") + '">' + esc(LB[st]) + (x[9] ? " (otomatis)" : "") + '</span> <span class="s">' + esc(D.bar[x[1]] || x[1]) + '</span></div><div class="s">' + esc(lok) + "</div>" +
      (x[4] ? '<div class="n2">Catatan: ' + esc(x[4]) + "</div>" : "") +
      (x[5].length ? '<div class="f2">' + x[5].map(function (id) { return '<button type="button" data-lihat="' + esc(id) + '" title="' + esc(namaB(id)) + '">' + esc(pendek(namaB(id), 26)) + "</button>"; }).join("") + "</div>" : "") +
      '</div><button type="button" class="g2" data-rinci="' + esc(s) + '">' + (ST.buka === s ? "Tutup" : "Rincian") + "</button></div>";
    if (ST.buka === s) h += rinciHtml(x);
    return h;
  }
  function rinciHtml(x) {
    var r = ST.rinci; if (!r || r.seri !== x[0]) return '<div class="d2">Memuat rincian...</div>';
    var h = '<div class="d2">' + (r.masuk ? '<div class="s">Masuk gudang ' + esc(r.masuk.t) + " · " + esc(r.masuk.d) + (r.masuk.j ? " (" + esc(r.masuk.j) + ")" : "") + "</div>" : "") + "<h4>Proyek yang memakai no seri ini</h4>";
    h += r.pakai.length ? "<ul>" + r.pakai.map(function (p) { return "<li>" + esc(p.p || "-") + (p.n ? " · " + esc(p.n) : "") + " · " + esc(p.d) + " · keluar " + esc(p.t) + " · " + (p.st === "K" ? "sudah kembali " + esc(p.kt || "") + (p.kd ? " (" + esc(p.kd) + ")" : "") : "terpasang") + "</li>"; }).join("") + "</ul>" : '<div class="s">Belum pernah dipakai proyek.</div>';
    h += "<h4>Berkas sertifikat</h4>" + (r.berkas.length ? '<div class="f2 fl">' + r.berkas.map(function (b) { return '<span><button type="button" data-lihat="' + esc(b.id) + '">' + esc(pendek(b.nama, 30)) + '</button> <button type="button" data-lepas="' + esc(b.id) + '" title="Lepas dari no seri ini">lepas</button></span>'; }).join(" ") + "</div>" : '<div class="s">Belum ada berkas.</div>');
    h += '<h4>Ubah</h4><div class="fr2"><select id="t2-rst"><option value="">Belum dilacak</option>' + ["Belum diterima", "Copy saja", "Asli sudah diterima"].map(function (o) { return "<option" + (LB[x[3]] === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + '</select>' +
      '<input id="t2-rcat" type="text" maxlength="300" value="' + esc(x[4]) + '" placeholder="Catatan"><button type="button" class="p2" data-act="simpanrinci"' + (ST.sibuk ? " disabled" : "") + ">Simpan</button></div>";
    h += "<h4>Riwayat perubahan</h4>" + (r.riwayat.length ? "<ul>" + r.riwayat.map(function (e) { return "<li>" + esc(e[0]) + " · " + esc(e[1]) + " · " + esc(e[2]) + (e[3] || e[4] ? ": " + esc(e[3]) + (e[4] ? " → " + esc(e[4]) : "") : "") + (e[5] ? " · " + esc(e[5]) : "") + "</li>"; }).join("") + "</ul>" : '<div class="s">Belum ada perubahan.</div>');
    return h + "</div>";
  }
  function gList() {
    var L = hasil(), el = q("#t2-list"), tamp = L.slice(0, ST.nT);
    var h = '<div class="s" style="margin:6px 0">' + L.length + " no seri" + (ST.q ? ' cocok dengan "' + esc(ST.q) + '"' : "") + "</div>";
    h += tamp.length ? tamp.map(barisHtml).join("") : '<p class="note">' + (D.total ? "Tidak ada no seri pada saringan ini." : "Belum ada no seri meter air yang tercatat.") + "</p>";
    if (L.length > tamp.length) h += '<button type="button" class="g2 lagi" data-act="lagi">Tampilkan lebih banyak (' + (L.length - tamp.length) + ' lagi)</button>';
    el.innerHTML = h;
  }
  // ---- aksi ----
  function klik(ev) {
    var t = ev.target.closest ? ev.target.closest("button,input[type=checkbox]") : null; if (!t || !box.contains(t)) return;
    var a = t.getAttribute("data-act"), f = t.getAttribute("data-f"), ps = t.getAttribute("data-pilih"), lh = t.getAttribute("data-lihat"), rc = t.getAttribute("data-rinci");
    if (f) { ST.f = f; ST.nT = 30; gChip(); gList(); gBar(); return; }
    if (ps) { ST.sel[ps] = t.checked; gBar(); gUp(); gBk(); return; }
    if (lh) { lihat(API, lh, namaB(lh), TOAST); return; }
    if (rc) { if (ST.buka === rc) { ST.buka = ""; ST.rinci = null; gList(); return; } ST.buka = rc; ST.rinci = null; gList(); muatRinci(rc); return; }
    if (t.getAttribute("data-lepas")) { lepas(t.getAttribute("data-lepas")); return; }
    if (t.getAttribute("data-tautke")) { taut(t.getAttribute("data-tautke"), pilihan()); return; }
    if (t.getAttribute("data-hapusb")) { hapusB(t.getAttribute("data-hapusb")); return; }
    if (a === "lagi") { ST.nT += 30; gList(); } else if (a === "pilihsemua") { hasil().forEach(function (x) { ST.sel[x[0]] = true; }); gList(); gBar(); gUp(); gBk(); }
    else if (a === "kosongpilih") { ST.sel = {}; gList(); gBar(); gUp(); gBk(); } else if (a === "tutuphasil") { ST.hasil = []; gHasil(); }
    else if (a === "simpanmassal") simpanMassal(); else if (a === "tautmassal") { var v = (q("#t2-bk2") || {}).value; if (!v) { toast("Pilih berkas yang akan ditautkan.", true); return; } taut(v, pilihan()); } else if (a === "simpanrinci") simpanRinci();
  }
  function ubah() { /* pilihan lewat tombol; select/isian dibaca saat tombol ditekan */ }
  function muatRinci(s) {
    Promise.resolve(API({action: "adminTeraRinci", seri: s})).then(function (r) { if (ST.buka !== s) return; if (!r || !r.ok) { toast((r && r.msg) || "Gagal memuat rincian.", true); ST.buka = ""; gList(); return; } ST.rinci = r; gList(); }).catch(function () { gagalServer(); });
  }
  function kirim(o, selesai) {
    if (ST.sibuk) return; ST.sibuk = true; gBar();
    Promise.resolve(API(o)).then(function (r) { ST.sibuk = false; if (terapkan(r)) { gChip(); gUp(); gBk(); if (selesai) selesai(r); gBar(); gList(); } else gBar(); }).catch(function () { ST.sibuk = false; gBar(); gagalServer(); });
  }
  function simpanMassal() {
    var st = (q("#t2-st") || {}).value || "", cat = ((q("#t2-cat") || {}).value || "").trim();
    if (!st && !cat) { toast("Pilih status atau isi catatan.", true); return; }
    kirim({action: "adminTeraSimpan", seri: pilihan(), status: st, catatan: cat ? cat : null}, function () { ST.sel = {}; });
  }
  function simpanRinci() {
    var s = ST.buka, x = D.rows.filter(function (y) { return y[0] === s; })[0]; if (!x) return;
    var st = (q("#t2-rst") || {}).value || "", cat = ((q("#t2-rcat") || {}).value || "").trim(), o = {action: "adminTeraSimpan", seri: [s], catatan: cat};
    if (st && st !== LB[x[3]]) o.status = st;
    kirim(o, function () { ST.rinci = null; muatRinci(s); });
  }
  function taut(id, seri) { if (!seri.length) { toast("Pilih no seri dulu.", true); return; } kirim({action: "adminTeraTaut", id: id, tambah: seri}, function () { ST.sel = {}; if (ST.buka) { ST.rinci = null; muatRinci(ST.buka); } }); }
  function lepas(id) { var s = ST.buka; if (!s) return; kirim({action: "adminTeraTaut", id: id, lepas: [s]}, function () { ST.rinci = null; muatRinci(s); }); }
  function hapusB(id) {
    var b = D.berkas.filter(function (y) { return y.id === id; })[0]; if (!b) return;
    if (!W.confirm("Hapus berkas \"" + b.nama + "\"?" + (b.n ? " Tautan ke " + b.n + " no seri dilepas." : "") + " Penghapusan tercatat di riwayat; berkas bisa diunggah ulang.")) return;
    kirim({action: "adminTeraHapus", id: id}, function () { if (ST.buka) { ST.rinci = null; muatRinci(ST.buka); } });
  }
  async function unggah(files) {
    if (ST.sibuk) return; var sel = pilihan(); ST.sibuk = true; ST.hasil = []; gUp(); gBar();
    for (var i = 0; i < files.length; i++) {
      var f = files[i]; ST.prog = "Mengunggah " + (i + 1) + " dari " + files.length + ": " + f.name + "..."; gHasil();
      try {
        var b = await siapkan(f), o = {action: "adminTeraUnggah", nama: b.nama, mime: b.mime, b64: b.b64};
        if (sel.length) o.seri = sel; else o.otomatis = 1;
        var r = await API(o);
        if (r && r.ok) ST.hasil.push({ok: true, nama: b.nama, n: r.tertaut.length, teks: r.tertaut.length ? "tertaut ke " + r.tertaut.length + " no seri (" + pendek(r.tertaut.slice(0, 4).join(", "), 60) + (r.tertaut.length > 4 ? ", ..." : "") + ")" : "tersimpan, belum tertaut: pilih no seri lalu Tautkan"});
        else ST.hasil.push({ok: false, nama: f.name, n: 0, teks: (r && r.msg) || "gagal"});
      } catch (e) { ST.hasil.push({ok: false, nama: f.name, n: 0, teks: e && e.message ? e.message : "gagal"}); }
    }
    ST.prog = ""; ST.sibuk = false; if (sel.length) ST.sel = {};
    var okN = ST.hasil.filter(function (x) { return x.ok; }).length; toast(okN + " dari " + files.length + " berkas tersimpan.", okN === 0);
    try { var d = await API({action: "adminTeraDaftar"}); if (d && d.ok) D = d; } catch (e2) { gagalServer(); }
    ST.bk = true; gambar(); if (ST.buka) { ST.rinci = null; muatRinci(ST.buka); }
  }
  function mount(el, api, toastFn) { box = el; API = api; TOAST = toastFn; ST = awal(); PERTAMA = true; css(); box.innerHTML = '<div class="msg">Memuat sertifikat Tera...</div>'; muat(); }
  /** Baris untuk Excel: Promise berisi larik-larik (judul di baris pertama), atau null bila gagal. */
  function aoa(api) {
    return Promise.resolve(api({action: "adminTeraDaftar"})).then(function (r) {
      if (!r || !r.ok) return null; var nm = {}; r.berkas.forEach(function (b) { nm[b.id] = b.nama; });
      var a = [["No Seri", "Kode Barang", "Nama Barang", "Posisi", "Proyek / PPBJ terakhir", "Dokumen", "Status Sertifikat Tera", "Catatan", "Berkas"]];
      r.rows.forEach(function (x) { a.push([x[0], x[1], r.bar[x[1]] || "", x[2] === "K" ? "Terpasang" : "Di gudang", x[6] || "", x[7] || "", LB[x[3]] + (x[9] ? " (otomatis)" : ""), x[4], x[5].map(function (i) { return nm[i] || i; }).join("; ")]); });
      return a;
    }).catch(function () { return null; });
  }
  W.TERA = {mount: mount, lihat: lihat, aoa: aoa, label: function (k) { return LB[k || ""] || ""; }};
})(window);
