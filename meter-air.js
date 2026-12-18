/* T220: tab admin "Meter Air per Proyek" (tampilan tabel, T220c).
   - Satu kolom pencarian pintar: no seri (sebagian pun), PPBJ, nama proyek, BPB, pemohon, jenis meter.
   - Tabel 5 kolom; proyek menjadi judul kelompok. Proyek panjang dibatasi 5 baris (+N lainnya), 20 proyek per halaman.
   - Meter BPB yang nomor serinya kosong = baris MERAH (termasuk BPB yang masih dalam persetujuan); tombol Isi membuka jendela isi no seri.
   - Saring: Proyek aktif, No seri kosong, Sudah kembali, Proyek selesai.
   - Ubah: Koreksi (salah catat), Tukar antar BPB/proyek, Pindah ke BPB yang kurang no seri. Alasan wajib.
   Data dimuat sekali (adminMeterDaftar); saran nomor mirip dan pratinjau di layar; tiap simpan satu panggilan (adminMeterUbah)
   yang mengembalikan data terbaru, jadi tidak ada muat ulang halaman. */
(function (W) {
  "use strict";
  var api = null, toast = null, box = null, D = null, ST;
  function awal() { return {q: "", f: "aktif", buka: "", ubah: "", jenis: "koreksi", baru: "", alasan: "", ke: "", lebih: {}, nG: 20, menu: false, sibuk: false}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function norm(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toUpperCase(); }
  function kunci(s) { return norm(s).replace(/\s+/g, ""); }
  function el(id) { return box ? box.querySelector(id) : null; }
  function css() {
    if (document.getElementById("ma-css")) return;
    var s = document.createElement("style"); s.id = "ma-css";
    s.textContent = ".ma{max-width:860px}.ma .mbar{display:flex;gap:8px;align-items:center;margin-bottom:8px;position:relative}.ma .mbar input{flex:1;min-width:0}" +
      ".ma .mmenu{position:absolute;right:0;top:100%;z-index:5;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:4px;box-shadow:0 6px 18px rgba(0,0,0,.12)}.ma .mmenu button{display:block;width:100%;text-align:left;border:0;background:none;padding:7px 12px;font:inherit;color:var(--ink);cursor:pointer;border-radius:7px}.ma .mmenu button:hover{background:rgba(23,88,143,.08)}" +
      ".ma .mchip{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.ma .mchip button{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}" +
      ".ma .mchip button.on{background:var(--navy);border-color:var(--navy);color:#fff}.ma .mchip button.r{border-color:#e3a0a0;color:#a32d2d}.ma .mchip button.r.on{background:#a32d2d;border-color:#a32d2d;color:#fff}" +
      ".ma .s{font-size:12px;color:var(--mut)}.ma .msum{font-size:12.5px;color:var(--mut);margin:2px 0 6px}" +
      ".ma table.mt{width:100%;border-collapse:collapse;table-layout:fixed;font-size:13px}.ma .mt th{text-align:left;font-weight:600;font-size:12px;color:var(--mut);padding:6px;border-bottom:1px solid var(--line)}" +
      ".ma .mt td{padding:6px;border-bottom:1px solid var(--line);vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ma .mt tr.mr{cursor:pointer}.ma .mt tr.mr:hover td{background:rgba(23,88,143,.04)}" +
      ".ma .mt tr.mg td{background:rgba(91,122,140,.10);white-space:normal;font-size:12.5px;padding:7px 8px}.ma .mt tr.rd td{background:#fdecec}.ma .mt tr.rd td.mno{color:#a32d2d;font-weight:600}" +
      ".ma .mt tr.mk td{color:var(--mut)}.ma .mt tr.on td{background:rgba(23,88,143,.07)}.ma .mt tr.mx td{text-align:center;color:var(--navy);cursor:pointer;font-size:12.5px}" +
      ".ma .mono{font-family:ui-monospace,Consolas,monospace;font-weight:600}.ma .tg{font-size:11.5px;border-radius:6px;padding:1px 7px;white-space:nowrap;display:inline-block}" +
      ".ma .tT{background:#dff3e8;color:#14613a}.ma .tK{background:#e8edf1;color:#4b5f6b}.ma .tP{background:#fff0c9;color:#6b4300}.ma .tR{background:#fbdada;color:#a32d2d}" +
      ".ma .mt td button{font:inherit;font-size:12px;padding:3px 9px;border-radius:7px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.ma .mt tr.rd td button{border-color:#d98c8c;color:#a32d2d;font-weight:600}" +
      ".ma .mdet td{white-space:normal;background:var(--card);padding:10px 12px;line-height:1.55;border-bottom:2px solid var(--navy)}" +
      ".ma .mtl{font:inherit;font-size:12px;padding:2px 9px;border-radius:7px;border:1px solid var(--line);background:var(--card);color:var(--navy);cursor:pointer;margin:2px 2px 0 0}" +
      ".ma .mriw{margin:6px 0 2px;padding-left:16px}.ma .mriw li{font-size:12px;color:var(--mut)}.ma .mriw li.bt{text-decoration:line-through;opacity:.75}" +
      ".ma .macts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.ma .macts button,.ma .mseg button{font:inherit;font-size:13px;padding:5px 11px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}" +
      ".ma .mseg{display:flex;gap:4px;margin:8px 0}.ma .mseg button.on{background:var(--navy);color:#fff;border-color:var(--navy)}" +
      ".ma .mf{display:block;margin-top:8px}.ma .mf span{display:block;font-size:12px;color:var(--mut);margin-bottom:3px}.ma .mf input,.ma .mf select{width:100%;box-sizing:border-box}" +
      ".ma .mhint{font-size:12.5px;margin-top:5px;padding:6px 9px;border-radius:8px;background:#eef5fb;color:#17426b}.ma .mhint.w{background:#fff0c9;color:#6b4300}.ma .mhint button{font:inherit;font-size:12.5px;margin:3px 4px 0 0;padding:2px 8px;border-radius:6px;border:1px solid #c9a24a;background:#fffaf0;cursor:pointer}" +
      ".ma .mprev{font-size:12.5px;margin-top:8px;padding:7px 9px;border:1px dashed var(--line);border-radius:8px}.ma .mok{background:var(--navy)!important;color:#fff!important;border-color:var(--navy)!important}" +
      ".ma .mlagi{display:block;margin:10px auto;font:inherit;padding:6px 16px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}" +
      "@media (max-width:600px){.ma .mt thead{display:none}.ma .mt,.ma .mt tbody{display:block}.ma .mt tr{display:grid;grid-template-columns:1fr auto auto;gap:2px 8px;padding:7px 4px;border-bottom:1px solid var(--line)}" +
      ".ma .mt td{border:0;padding:0 2px}.ma .mt tr.mg,.ma .mt tr.mx,.ma .mt tr.mdet{display:block;padding:0}.ma .mt tr.mg td,.ma .mt tr.mx td,.ma .mt tr.mdet td{display:block;padding:7px 8px}" +
      ".ma .mt tr.rd{background:#fdecec}.ma .mt tr.on{background:rgba(23,88,143,.07)}.ma .mt tr.rd td,.ma .mt tr.on td{background:transparent}.ma .mt td.mbr,.ma .mt td.mbp{grid-column:1/-1;font-size:12px;color:var(--mut)}.ma .mt td.mno{grid-row:1}.ma .mt td.mst{grid-row:1}.ma .mt td.mak{grid-row:1}}";
    document.head.appendChild(s);
  }
  // ---- saran nomor mirip (di layar) ----
  var MIRIP = {O: "0", Q: "0", D: "0", I: "1", L: "1", J: "1", S: "5", B: "8", Z: "2", G: "6", T: "7"};
  function kanon(s) { return kunci(s).replace(/[OQDILJSBZGT]/g, function (c) { return MIRIP[c]; }).replace(/[-_./]/g, ""); }
  function jarak(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }
  function tukarDua(a, b) { if (a.length !== b.length) return false; var d = []; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }
  function mirip(q, kandidat) {
    var Q = norm(q), K = kanon(q); if (Q.length < 3) return [];
    var out = [];
    kandidat.forEach(function (x) {
      if (x[0] === Q) return;
      var k = kanon(x[0]), sk = k === K ? 0 : (tukarDua(K, k) ? 1 : jarak(K, k));
      if (sk <= 1) out.push({x: x, sk: sk, sebab: k === K ? "huruf dan angka mirip tertukar (mis. O dan 0)" : (tukarDua(K, k) ? "dua angka bertukar tempat" : "beda satu karakter")});
    });
    return out.sort(function (a, b) { return a.sk - b.sk; }).slice(0, 3);
  }
  // ---- data bantu ----
  function idxMap() { var m = {}; (D.idx || []).forEach(function (x) { m[x[0]] = x; }); return m; }
  function infoPp(pp) { return (D.proyek || {})[kunci(pp)] || (D.proyek || {})[pp] || {}; }
  function namaPp(pp) { return infoPp(pp).ket || ""; }
  function selesai(pp) { return /selesai|batal|tutup/i.test(infoPp(pp).status || ""); }
  // T222: sertifikat Tera (hanya dibaca di tab ini; diubah di tab No Seri Meter)
  var TLB = {B: "belum diterima", C: "copy saja", A: "asli sudah diterima"};
  function tera(s) { var t = (D.tr || {})[s]; return t ? {st: t[0], cat: t[1] || "", ids: t[2] || []} : null; }
  function teraTag(s) { var t = tera(s); if (!t || !t.st) return ""; return '<span class="tg ' + (t.st === "A" ? "tT" : "tP") + '" title="Sertifikat Tera: ' + esc(TLB[t.st]) + (t.cat ? " · " + esc(t.cat) : "") + '">Tera: ' + (t.st === "A" ? "asli" : t.st === "C" ? "copy" : "belum") + "</span> "; }
  function teraCat(s) { var t = tera(s); return t && t.cat ? ' <span class="s">· ' + esc(t.cat) + "</span>" : ""; }
  function teraDetail(s) {
    var t = tera(s), h = "<br>Sertifikat Tera: " + (t && t.st ? "<b>" + esc(TLB[t.st]) + "</b>" : "belum dilacak") + (t && t.cat ? " · " + esc(t.cat) : "");
    if (t && t.ids.length) h += " " + t.ids.map(function (id) { return '<button type="button" class="mtl" data-tl="' + esc(id) + '">' + esc((D.trb || {})[id] || id) + "</button>"; }).join(" ");
    return h + ' <span class="s">(diubah di tab No Seri Meter)</span>';
  }
  function idBaris(r) { return (r.kosong ? "KOSONG|" + r.k + "|" : r.s + "|") + r.r; }
  function terkini(s) { var r = null; D.rows.forEach(function (x) { if (x.s === s) r = x; }); return r; }
  /** Semua entri: meter yang keluar + baris kosong (BPB meter yang nomor serinya belum lengkap). */
  function entri() {
    var E = D.rows.map(function (r) { return r; });
    (D.slot || []).forEach(function (o) { E.push({kosong: true, r: o.r, d: o.d, k: o.k, n: o.n, p: o.p, t: o.t, ts: o.ts || 0, kurang: Math.max(1, Math.round((o.q - o.a) * 1000) / 1000), q: o.q, a: o.a, st: "Z"}); });
    return E;
  }
  function teksCari(e) { return [e.s || "", e.k, e.n, e.p, namaPp(e.p), e.d, D.pem[e.r] || "", e.kd || ""].join(" "); }
  function cocok(e, q) {
    if (!q) return true;
    var Q = kunci(q).replace(/[-_./]/g, "");
    if (e.s && kunci(e.s).replace(/[-_./]/g, "").indexOf(Q) >= 0) return true;
    if (W.CARI && W.CARI.cocok) return W.CARI.cocok(teksCari(e), q);
    return teksCari(e).toUpperCase().indexOf(norm(q)) >= 0;
  }
  function lulusSaring(e) {
    var q = String(ST.q || "").trim();
    if (ST.f === "kosong") return e.kosong && cocok(e, q);
    if (ST.f === "kembali") return e.st === "K" && cocok(e, q);
    if (q) return cocok(e, q);
    return ST.f === "selesai" ? selesai(e.p) : !selesai(e.p);
  }
  function statusLabel(e) {
    if (e.kosong) return D.bs[e.r] === "P" ? '<span class="tg tP">Persetujuan</span>' : '<span class="tg tR">Sudah keluar</span>';
    if (e.st === "K") return '<span class="tg tK">Kembali ' + esc((e.kt || "").slice(0, 5)) + "</span>";
    return D.bs[e.r] === "P" ? '<span class="tg tP">Persetujuan</span>' : '<span class="tg tT">Terpasang</span>';
  }
  function urutDalam(a, b) { var o = function (e) { return e.kosong ? 0 : (e.st === "K" ? 2 : 1); }; return o(a) - o(b) || String(a.s || "").localeCompare(String(b.s || "")); }
  function kelompok(L) {
    var g = {}, ord = [];
    L.forEach(function (e) { var k = kunci(e.p) || "(TANPA PROYEK)"; if (!g[k]) { g[k] = {k: k, pp: e.p || "(tanpa proyek)", L: [], ts: 0}; ord.push(k); } g[k].L.push(e); if ((e.ts || 0) > g[k].ts) g[k].ts = e.ts || 0; });
    return ord.map(function (k) { g[k].L.sort(urutDalam); return g[k]; }).sort(function (a, b) { return b.ts - a.ts || a.pp.localeCompare(b.pp); });
  }
  // ---- gambar ----
  function gambar() {
    if (!box) return; css();
    var E = entri(), nKos = E.filter(function (e) { return e.kosong; }).reduce(function (a, e) { return a + e.kurang; }, 0);
    var nKem = E.filter(function (e) { return e.st === "K"; }).length;
    var h = '<div class="ma"><div class="mbar"><input id="ma-q" autocomplete="off" placeholder="Cari: no seri, PPBJ, nama proyek, BPB, pemohon" value="' + esc(ST.q) + '" aria-label="Cari meter air">' +
      '<button type="button" id="ma-unduh" aria-expanded="' + ST.menu + '">Unduh</button>' +
      (ST.menu ? '<div class="mmenu"><button type="button" id="ma-xls">Excel</button><button type="button" id="ma-pdf">PDF</button><button type="button" id="ma-muat">Muat ulang data</button></div>' : "") + "</div>" +
      '<div class="mchip" role="group" aria-label="Saring">' +
      [["aktif", "Proyek aktif", ""], ["kosong", "No seri kosong · " + nKos, "r"], ["kembali", "Sudah kembali · " + nKem, ""], ["selesai", "Proyek selesai", ""]].map(function (c) {
        return '<button type="button" data-f="' + c[0] + '" class="' + c[2] + (ST.f === c[0] ? " on" : "") + '">' + c[1] + "</button>";
      }).join("") + "</div>";
    var L = E.filter(lulusSaring), G = kelompok(L);
    var nT = L.filter(function (e) { return !e.kosong && e.st !== "K"; }).length;
    h += '<div class="msum">' + (ST.q ? "Hasil cari \"" + esc(ST.q) + "\": " : "") + G.length + " proyek · " + nT + " meter terpasang" + (L.some(function (e) { return e.kosong; }) ? " · " + L.filter(function (e) { return e.kosong; }).reduce(function (a, e) { return a + e.kurang; }, 0) + " no seri kosong" : "") + "</div>";
    if (!L.length) {
      var saran = "";
      if (ST.q && norm(ST.q).length >= 3) { var M = mirip(ST.q, D.idx || []); if (M.length) saran = "<br>Mungkin maksud Anda: " + M.map(function (m) { return '<a href="#" data-q="' + esc(m.x[0]) + '">' + esc(m.x[0]) + "</a>"; }).join(", ") + " (" + esc(M[0].sebab) + ")"; }
      box.innerHTML = h + '<div class="s" style="padding:12px 0">Tidak ada yang cocok.' + saran + "</div></div>"; pasang(); return;
    }
    h += '<table class="mt"><colgroup><col style="width:25%"><col style="width:27%"><col style="width:22%"><col style="width:15%"><col style="width:11%"></colgroup>' +
      "<thead><tr><th>No seri</th><th>Barang</th><th>BPB · keluar</th><th>Status</th><th></th></tr></thead><tbody>";
    G.slice(0, ST.nG).forEach(function (g) {
      var t = g.L.filter(function (e) { return !e.kosong && e.st !== "K"; }).length, k = g.L.filter(function (e) { return e.st === "K"; }).length, z = g.L.filter(function (e) { return e.kosong; }).reduce(function (a, e) { return a + e.kurang; }, 0);
      h += '<tr class="mg"><td colspan="5"><b>' + esc(g.pp) + "</b>" + (namaPp(g.pp) ? " · " + esc(namaPp(g.pp)) : "") + ' <span class="s">· ' + t + " terpasang" + (k ? " · " + k + " kembali" : "") + "</span>" + (z ? ' <span class="tg tR">' + z + " no seri kosong</span>" : "") + "</td></tr>";
      var batas = ST.lebih[g.k] || ST.q ? g.L.length : 5;
      g.L.slice(0, batas).forEach(function (e) { h += baris(e); });
      if (g.L.length > batas) h += '<tr class="mx" data-lebih="' + esc(g.k) + '"><td colspan="5">+ ' + (g.L.length - batas) + " baris lainnya di proyek ini</td></tr>";
    });
    h += "</tbody></table>";
    if (G.length > ST.nG) h += '<button type="button" class="mlagi" id="ma-lagi">Tampilkan ' + Math.min(20, G.length - ST.nG) + " proyek lagi (sisa " + (G.length - ST.nG) + ")</button>";
    box.innerHTML = h + "</div>"; pasang();
  }
  function baris(e) {
    var id = idBaris(e), on = ST.buka === id, h;
    if (e.kosong) {
      h = '<tr class="rd" data-b="' + esc(id) + '"><td class="mno">belum diisi' + (e.kurang > 1 ? " (" + e.kurang + ")" : "") + '</td><td class="mbr" title="' + esc(e.n) + '">' + esc(e.n) + '</td><td class="mbp">' + esc(e.d) + (e.t ? " · " + esc(e.t.slice(0, 5)) : "") + '</td><td class="mst">' + statusLabel(e) + '</td><td class="mak"><button type="button" data-isi="' + esc(e.r) + '">Isi</button></td></tr>';
      return h;
    }
    var bisa = e.st !== "K" && terkini(e.s) === e;
    h = '<tr class="mr' + (e.st === "K" ? " mk" : "") + (on ? " on" : "") + '" data-b="' + esc(id) + '" aria-expanded="' + on + '"><td class="mno mono">' + esc(e.s) + '</td><td class="mbr" title="' + esc(e.n) + '">' + teraTag(e.s) + esc(e.n) + teraCat(e.s) + '</td><td class="mbp">' + esc(e.d) + " · " + esc((e.t || "").slice(0, 5)) + '</td><td class="mst">' + statusLabel(e) + '</td><td class="mak">' + (bisa ? '<button type="button" data-ub="' + esc(id) + '">Ubah</button>' : "") + "</td></tr>";
    if (on) h += '<tr class="mdet"><td colspan="5">' + detail(e) + "</td></tr>";
    return h;
  }
  function detail(r) {
    var h = "<b>" + esc(r.s) + "</b> · " + esc(r.n) + "<br>" + esc(r.d) + " · keluar " + esc(r.t) + (D.pem[r.r] ? " · pemohon " + esc(D.pem[r.r]) : "") + (D.bs[r.r] === "P" ? " · BPB masih dalam persetujuan" : "") +
      "<br>Proyek: " + esc(r.p || "-") + (namaPp(r.p) ? " · " + esc(namaPp(r.p)) : "");
    if (r.st === "K") h += "<br>Kembali " + esc(r.kt) + " lewat " + esc(r.kd);
    if (r.x) h += '<br><span class="s">Catatan: ' + esc(r.x) + "</span>";
    h += teraDetail(r.s);
    var rw = (D.riw[r.s] || []);
    if (rw.length) { h += '<ul class="mriw">'; rw.forEach(function (e) { h += '<li class="' + (e[4] === "Batal" ? "bt" : "") + '">' + esc(e[0]) + " · " + esc(e[1]) + " · " + esc(e[2]) + (e[3] ? " · " + esc(e[3]) : "") + (e[4] !== "Aktif" ? " · " + esc(e[4]) : "") + (e[5] ? " · " + esc(e[5]) : "") + "</li>"; }); h += "</ul>"; }
    if (ST.ubah === idBaris(r)) h += formUbah(r);
    else if (r.st !== "K" && terkini(r.s) === r) h += '<div class="macts"><button type="button" data-a="ubah">Ubah no seri</button></div>';
    return h;
  }
  function formUbah(r) {
    var j = ST.jenis, h = '<div class="mseg" role="group" aria-label="Jenis perubahan">' +
      [["koreksi", "Koreksi"], ["tukar", "Tukar"], ["pindah", "Pindah"]].map(function (x) { return '<button type="button" data-j="' + x[0] + '" class="' + (j === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>";
    if (j === "koreksi") h += '<div class="s">Salah catat: nomor yang benar menggantikan ' + esc(r.s) + "; " + esc(r.s) + " kembali tercatat di gudang.</div>" +
      '<label class="mf"><span>No seri yang benar</span><input id="ma-baru" autocomplete="off" value="' + esc(ST.baru) + '"></label><div id="ma-hint"></div>';
    else if (j === "tukar") h += '<div class="s">Tertukar dengan meter di BPB/proyek lain: kedua BPB diubah sekaligus, stok tidak berubah.</div>' +
      '<label class="mf"><span>No seri meter yang ditukar</span><input id="ma-baru" autocomplete="off" value="' + esc(ST.baru) + '"></label><div id="ma-hint"></div>';
    else {
      var sl = (D.slot || []).filter(function (x) { return kunci(x.k) === kunci(r.k) && x.r !== r.r; });
      h += '<div class="s">Meter ini sebenarnya untuk BPB lain yang nomor serinya masih kosong. BPB asal jadi kurang 1.</div><label class="mf"><span>BPB tujuan</span><select id="ma-ke"><option value="">' + (sl.length ? "Pilih BPB" : "Tidak ada BPB yang kosong nomor serinya untuk barang ini") + "</option>" +
        sl.map(function (x) { return '<option value="' + esc(x.r) + '"' + (ST.ke === x.r ? " selected" : "") + ">" + esc(x.d + " · " + (x.p || "-") + " · " + x.by + " · " + x.a + "/" + x.q + " nomor") + "</option>"; }).join("") + "</select></label>";
    }
    h += '<div id="ma-prev"></div><label class="mf"><span>Alasan (wajib)</span><input id="ma-alasan" maxlength="200" value="' + esc(ST.alasan) + '" placeholder="Tertukar saat pemasangan, dikonfirmasi tim lapangan"></label>' +
      '<div class="macts"><button type="button" data-a="batal">Batal</button><button type="button" class="mok" data-a="simpan">Simpan perubahan</button></div>';
    return h;
  }
  function hint(r) {
    var hb = el("#ma-hint"), pv = el("#ma-prev"); if (!pv) return;
    var j = ST.jenis, I = idxMap(), Y = norm(ST.baru), t = "", p = "";
    if (j === "pindah") {
      var s = (D.slot || []).filter(function (x) { return x.r === ST.ke; })[0];
      if (s) p = esc(r.d) + " (" + esc(r.p || "-") + "): " + esc(r.s) + " dicabut, jadi kurang 1<br>" + esc(s.d) + " (" + esc(s.p || "-") + "): + <b>" + esc(r.s) + "</b> (" + (s.a + 1) + "/" + s.q + " nomor)";
      pv.innerHTML = p ? '<div class="mprev">' + p + "</div>" : ""; return;
    }
    if (!hb) return;
    var c = I[Y], cand = (D.idx || []).filter(function (x) { return kunci(x[1]) === kunci(r.k) && (j === "tukar" ? x[2] === "K" && x[4] !== r.r : true); });
    if (!Y) { hb.innerHTML = ""; pv.innerHTML = ""; return; }
    if (c && kunci(c[1]) !== kunci(r.k)) t = '<div class="mhint w">' + esc(Y) + " tercatat untuk barang lain (" + esc(c[1]) + ").</div>";
    else if (j === "koreksi" && c && c[2] === "K") t = '<div class="mhint w">' + esc(Y) + " tercatat keluar lewat " + esc(c[3]) + (c[5] ? " (" + esc(c[5]) + ")" : "") + '. <button type="button" data-j2="tukar">Gunakan Tukar</button></div>';
    else if (j === "koreksi" && c) { t = '<div class="mhint">' + esc(Y) + " ada di gudang.</div>"; p = esc(r.d) + ": " + esc(r.s) + " → <b>" + esc(Y) + "</b><br>" + esc(r.s) + " kembali tercatat di gudang."; }
    else if (j === "tukar" && c && c[2] === "K" && c[4] !== r.r) { t = '<div class="mhint">' + esc(Y) + " di " + esc(c[3]) + (c[5] ? " (" + esc(c[5]) + ")" : "") + ".</div>"; p = esc(r.d) + " (" + esc(r.p || "-") + "): " + esc(r.s) + " → <b>" + esc(Y) + "</b><br>" + esc(c[3]) + " (" + esc(c[5] || "-") + "): " + esc(Y) + " → <b>" + esc(r.s) + "</b><br><span class=\"s\">Stok gudang tidak berubah. Bukti cetak, arsip, dan detail kedua BPB ikut berubah.</span>"; }
    else if (j === "tukar" && c && c[4] === r.r) t = '<div class="mhint w">' + esc(Y) + " ada di BPB yang sama.</div>";
    else if (j === "tukar" && c) t = '<div class="mhint w">' + esc(Y) + ' masih di gudang. <button type="button" data-j2="koreksi">Gunakan Koreksi</button></div>';
    else {
      var M = mirip(Y, cand);
      t = '<div class="mhint w">' + esc(Y) + (j === "tukar" ? " tidak ditemukan di meter yang keluar." : " belum tercatat di sistem; akan ditandai belum tercatat masuk.");
      if (M.length) t += "<br>Mungkin maksud Anda: " + M.map(function (m) { return '<button type="button" data-pilih="' + esc(m.x[0]) + '">' + esc(m.x[0]) + "</button>"; }).join("") + '<span class="s"> (' + esc(M[0].sebab) + ")</span>";
      t += "</div>";
      if (j === "koreksi") p = esc(r.d) + ": " + esc(r.s) + " → <b>" + esc(Y) + "</b>";
    }
    hb.innerHTML = t; pv.innerHTML = p ? '<div class="mprev">' + p + "</div>" : "";
  }
  function cariEntri(id) { var r = null; entri().forEach(function (x) { if (idBaris(x) === id) r = x; }); return r; }
  function fokusCari(pos) { var q2 = el("#ma-q"); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } } }
  function pasang() {
    var q = el("#ma-q");
    if (q) q.oninput = function () { ST.q = q.value; ST.buka = ""; ST.ubah = ""; ST.nG = 20; var c = q.selectionStart; gambar(); fokusCari(c); };
    var u = el("#ma-unduh"); if (u) u.onclick = function () { ST.menu = !ST.menu; gambar(); };
    if (el("#ma-xls")) el("#ma-xls").onclick = function () { ST.menu = false; gambar(); excel(); };
    if (el("#ma-pdf")) el("#ma-pdf").onclick = function () { ST.menu = false; gambar(); pdf(); };
    if (el("#ma-muat")) el("#ma-muat").onclick = function () { ST.menu = false; muat(); };
    if (el("#ma-lagi")) el("#ma-lagi").onclick = function () { ST.nG += 20; gambar(); };
    box.querySelectorAll(".mchip [data-f]").forEach(function (b) { b.onclick = function () { ST.f = b.getAttribute("data-f"); ST.buka = ""; ST.ubah = ""; ST.nG = 20; gambar(); }; });
    box.querySelectorAll("[data-q]").forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); ST.q = a.getAttribute("data-q"); gambar(); }; });
    box.querySelectorAll("tr.mx").forEach(function (t) { t.onclick = function () { ST.lebih[t.getAttribute("data-lebih")] = true; gambar(); }; });
    box.querySelectorAll("[data-isi]").forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); isi(b.getAttribute("data-isi")); }; });
    box.querySelectorAll("tr.mr").forEach(function (t) { t.onclick = function (ev) {
      var ub = ev.target.closest && ev.target.closest("[data-ub]"), id = t.getAttribute("data-b");
      if (ub) { ST.buka = id; mulaiUbah(id); return; }
      ST.buka = ST.buka === id ? "" : id; ST.ubah = ""; gambar();
    }; });
    var r = ST.buka ? cariEntri(ST.buka) : null; if (!r || r.kosong) return;
    box.querySelectorAll(".mdet [data-tl]").forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); if (W.TERA && W.TERA.lihat) W.TERA.lihat(api, b.getAttribute("data-tl"), b.textContent, toast); }; });
    box.querySelectorAll(".mdet [data-a]").forEach(function (b) { b.onclick = function () { aksi(b.getAttribute("data-a"), r); }; });
    box.querySelectorAll(".mdet [data-j]").forEach(function (b) { b.onclick = function () { simpanIsi(); ST.jenis = b.getAttribute("data-j"); gambar(); }; });
    var nb = el("#ma-baru"); if (nb) nb.oninput = function () { ST.baru = nb.value; hint(r); pasangHint(r); };
    var ke = el("#ma-ke"); if (ke) ke.onchange = function () { ST.ke = ke.value; hint(r); };
    var al = el("#ma-alasan"); if (al) al.oninput = function () { ST.alasan = al.value; };
    hint(r); pasangHint(r);
  }
  function pasangHint(r) {
    box.querySelectorAll("#ma-hint [data-pilih]").forEach(function (b) { b.onclick = function () { ST.baru = b.getAttribute("data-pilih"); var nb = el("#ma-baru"); if (nb) nb.value = ST.baru; hint(r); pasangHint(r); }; });
    box.querySelectorAll("#ma-hint [data-j2]").forEach(function (b) { b.onclick = function () { simpanIsi(); ST.jenis = b.getAttribute("data-j2"); gambar(); }; });
  }
  function simpanIsi() { var nb = el("#ma-baru"), al = el("#ma-alasan"); if (nb) ST.baru = nb.value; if (al) ST.alasan = al.value; }
  function mulaiUbah(id) { ST.ubah = id; ST.jenis = "koreksi"; ST.baru = ""; ST.alasan = ""; ST.ke = ""; gambar(); var n = el("#ma-baru"); if (n) n.focus(); }
  function isi(ref) {
    if (W.SERI && W.SERI.edit) { W.SERI.edit(api, ref, {toast: toast, selesai: function () { muat(); }}); return; }
    toast("Jendela isi nomor seri belum termuat. Muat ulang halaman.", true);
  }
  function aksi(a, r) {
    if (a === "ubah") { mulaiUbah(idBaris(r)); return; }
    if (a === "batal") { ST.ubah = ""; gambar(); return; }
    if (a === "simpan") {
      simpanIsi();
      var o = {jenis: ST.jenis, seri: r.s, alasan: String(ST.alasan || "").trim()};
      if (ST.jenis === "pindah") { o.ke = ST.ke || ""; if (!o.ke) { toast("Pilih BPB tujuan.", true); return; } }
      else { o.baru = norm(ST.baru); if (!o.baru) { toast("Isi nomor seri.", true); return; } }
      if (!o.alasan) { toast("Isi alasan perubahan.", true); var al = el("#ma-alasan"); if (al) al.focus(); return; }
      kirim(o);
    }
  }
  function kirim(o) {
    if (ST.sibuk) return; ST.sibuk = true;
    box.querySelectorAll(".mok").forEach(function (b) { b.disabled = true; b.textContent = "Menyimpan..."; });
    o.action = "adminMeterUbah";
    Promise.resolve(api(o)).then(function (r) {
      ST.sibuk = false;
      if (!r || !r.ok) { toast((r && r.msg) || "Gagal menyimpan.", true); if (r && r.tukar) ST.jenis = "tukar"; gambar(); return; }
      D = r; D.bs = D.bs || {}; D.pem = D.pem || {}; D.riw = D.riw || {}; ST.ubah = ""; ST.baru = ""; ST.alasan = ""; ST.ke = "";
      var cur = terkini(o.seri); if (cur) { ST.buka = idBaris(cur); if (!lulusSaring(cur)) { ST.q = cur.s; ST.f = "aktif"; } }
      gambar(); toast(r.msg || "Tersimpan.", false);
    }).catch(function () { ST.sibuk = false; toast("Gagal terhubung ke server.", true); gambar(); });
  }
  // ---- unduh (isi = yang sedang tampil sesuai saringan dan pencarian) ----
  function barisUnduh() { var G = kelompok(entri().filter(lulusSaring)), out = []; G.forEach(function (g) { g.L.forEach(function (e) { out.push(e); }); }); return out; }
  function judul() { return ST.f === "kosong" ? "No Seri Kosong" : ST.f === "kembali" ? "Sudah Kembali" : ST.f === "selesai" ? "Proyek Selesai" : "Proyek Aktif"; }
  function namaBerkas(ext) { var j = ("Meter Air " + judul() + (ST.q ? " " + ST.q : "")).replace(/[\/\\:*?"<>|]/g, "-"); return W.NB && W.NB.buat ? W.NB.buat(ext, j) : j + "." + ext; }
  function stTeks(e) { return e.kosong ? "No seri kosong (" + e.kurang + ")" + (D.bs[e.r] === "P" ? ", persetujuan" : "") : e.st === "K" ? "Kembali" : (D.bs[e.r] === "P" ? "Persetujuan" : "Terpasang"); }
  function teraTeks(s) { var t = tera(s); return t && t.st ? TLB[t.st].charAt(0).toUpperCase() + TLB[t.st].slice(1) : ""; }
  function teraCatatan(s) { var t = tera(s); return t ? t.cat : ""; }
  function teraBerkas(s) { var t = tera(s); return t ? t.ids.map(function (id) { return (D.trb || {})[id] || id; }).join("; ") : ""; }
  function excel() {
    if (typeof W.XLSX === "undefined") { toast("Pembuat Excel belum termuat. Periksa internet lalu muat ulang halaman.", true); return; }
    var a = [["No Seri", "Kode Barang", "Nama Barang", "No PPBJ / Proyek", "Nama Proyek", "No BPB", "Tgl Keluar", "Pemohon", "Status", "Dok Kembali", "Tgl Kembali", "Catatan", "Sertifikat Tera", "Catatan Sertifikat", "Berkas Sertifikat"]];
    barisUnduh().forEach(function (r) { a.push([r.kosong ? "BELUM DIISI" : r.s, r.k, r.n, r.p, namaPp(r.p), r.d, r.t || "", D.pem[r.r] || "", stTeks(r), r.kd || "", r.kt || "", r.x || "", teraTeks(r.s), teraCatatan(r.s), teraBerkas(r.s)]); });
    var wb = W.XLSX.utils.book_new(); W.XLSX.utils.book_append_sheet(wb, W.XLSX.utils.aoa_to_sheet(a), "Meter Air"); W.XLSX.writeFile(wb, namaBerkas("xlsx"));
    toast("Excel siap: " + (a.length - 1) + " baris.", false);
  }
  async function pdf() {
    if (!W.PDFLib) { toast("Pembuat PDF belum termuat. Periksa internet lalu muat ulang halaman.", true); return; }
    var L = W.PDFLib, doc = await L.PDFDocument.create(), F = await doc.embedFont(L.StandardFonts.Helvetica), FB = await doc.embedFont(L.StandardFonts.HelveticaBold);
    var R = barisUnduh(), Wd = 842, Hd = 595, M = 32, kol = [["No Seri", 110], ["Barang", 170], ["No BPB", 95], ["Tgl Keluar", 65], ["Pemohon", 90], ["Status", 130], ["No PPBJ", 118]];
    function aman(s) { return String(s == null ? "" : s).replace(/[^\x20-\x7E]/g, "?"); }
    function potong(s, w, f, z) { s = aman(s); while (s && f.widthOfTextAtSize(s, z) > w - 4) s = s.slice(0, -1); return s; }
    var pg = null, y = 0, hal = 0;
    function baru() {
      pg = doc.addPage([Wd, Hd]); hal++; y = Hd - M;
      pg.drawText("Daftar Meter Air - " + judul() + (ST.q ? " - cari: " + aman(ST.q) : ""), {x: M, y: y - 4, size: 14, font: FB}); y -= 20;
      pg.drawText("Dicetak " + new Date().toLocaleDateString("id-ID") + " - " + R.length + " baris - halaman " + hal, {x: M, y: y, size: 8.5, font: F}); y -= 16;
      var x = M; kol.forEach(function (k) { pg.drawText(k[0], {x: x + 2, y: y, size: 8.5, font: FB}); x += k[1]; }); y -= 4;
      pg.drawLine({start: {x: M, y: y}, end: {x: Wd - M, y: y}, thickness: 0.6}); y -= 12;
    }
    baru();
    R.forEach(function (r) {
      if (y < M + 14) baru();
      var v = [r.kosong ? "BELUM DIISI" : r.s, r.n, r.d, r.t || "", D.pem[r.r] || "", stTeks(r), r.p], x = M;
      kol.forEach(function (k, i) { pg.drawText(potong(v[i], k[1], i === 0 ? FB : F, 8.5), {x: x + 2, y: y, size: 8.5, font: i === 0 ? FB : F, color: r.kosong && i === 0 ? L.rgb(0.64, 0.18, 0.18) : L.rgb(0, 0, 0)}); x += k[1]; });
      y -= 13;
    });
    var by = await doc.save(), b = new Blob([by], {type: "application/pdf"}), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = namaBerkas("pdf"); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast("PDF siap: " + R.length + " baris.", false);
  }
  function muat() {
    if (!box) return; css();
    box.innerHTML = '<div class="ma"><div class="s">Memuat data meter air...</div></div>';
    Promise.resolve(api({action: "adminMeterDaftar"})).then(function (r) {
      if (!r || !r.ok) { box.innerHTML = '<div class="ma"><div class="s">' + (esc((r && r.msg) || "Gagal memuat.")) + "</div></div>"; return; }
      D = r; D.bs = D.bs || {}; D.pem = D.pem || {}; D.riw = D.riw || {}; gambar();
    }).catch(function () { box.innerHTML = '<div class="ma"><div class="s">Gagal terhubung ke server.</div></div>'; });
  }
  W.METER = {
    mount: function (el0, api0, toast0) { box = el0; api = api0; toast = toast0 || function () {}; ST = awal(); muat(); },
    _mirip: mirip
  };
})(window);
