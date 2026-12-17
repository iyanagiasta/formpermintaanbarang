/* T220: tab admin "Meter Air per Proyek".
   Daftar ringkas meter air per proyek (satu baris per meter, detail terbuka saat diketuk), cari nomor seri, unduh Excel/PDF,
   dan perubahan: Koreksi (salah catat), Tukar antar BPB/proyek, Pindah ke BPB yang nomor serinya masih kurang, Lokasi/pelanggan.
   Data dimuat sekali (aksi adminMeterDaftar); saran nomor mirip dan pratinjau dihitung di layar; tiap simpan satu panggilan
   (adminMeterUbah) yang langsung mengembalikan data terbaru, jadi tidak ada muat ulang halaman. */
(function (W) {
  "use strict";
  var api = null, toast = null, box = null, D = null, ST = {pp: "", q: "", buka: "", ubah: "", jenis: "koreksi", sibuk: false};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function norm(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toUpperCase(); }
  function kunci(s) { return norm(s).replace(/\s+/g, ""); }
  function el(id) { return box ? box.querySelector(id) : null; }
  function css() {
    if (document.getElementById("ma-css")) return;
    var s = document.createElement("style"); s.id = "ma-css";
    s.textContent = ".ma{max-width:760px}.ma .mbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.ma .mbar input{flex:1;min-width:180px}" +
      ".ma .msum{font-size:13px;color:var(--mut);margin:4px 0 8px}.ma .mgrp{font-size:12.5px;color:var(--mut);margin:12px 0 4px;font-weight:600}" +
      ".ma .mrow{display:flex;align-items:center;gap:10px;padding:8px 11px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;background:var(--card);cursor:pointer;width:100%;text-align:left;font:inherit;color:inherit}" +
      ".ma .mrow.on{border-color:var(--navy);border-bottom-left-radius:0;border-bottom-right-radius:0;margin-bottom:0}.ma .mono{font-family:ui-monospace,Consolas,monospace;font-weight:600;font-size:13.5px}" +
      ".ma .s{font-size:12px;color:var(--mut)}.ma .tg{font-size:11.5px;border-radius:6px;padding:2px 7px;white-space:nowrap}.ma .tT{background:#dff3e8;color:#14613a}.ma .tK{background:#e8edf1;color:#4b5f6b}.ma .tW{background:#fff0c9;color:#6b4300}" +
      ".ma .mdet{border:1px solid var(--navy);border-top:none;border-radius:0 0 10px 10px;padding:10px 12px;margin-bottom:8px;background:var(--card);font-size:13px;line-height:1.55}" +
      ".ma .mriw{margin:6px 0 2px;padding-left:16px}.ma .mriw li{font-size:12px;color:var(--mut)}.ma .mriw li.bt{text-decoration:line-through;opacity:.75}" +
      ".ma .macts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.ma .macts button,.ma .mseg button{font:inherit;font-size:13px;padding:5px 11px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}" +
      ".ma .mseg{display:flex;gap:4px;margin:8px 0}.ma .mseg button.on{background:var(--navy);color:#fff;border-color:var(--navy)}" +
      ".ma .mf{display:block;margin-top:8px}.ma .mf span{display:block;font-size:12px;color:var(--mut);margin-bottom:3px}.ma .mf input,.ma .mf select{width:100%;box-sizing:border-box}" +
      ".ma .mhint{font-size:12.5px;margin-top:5px;padding:6px 9px;border-radius:8px;background:#eef5fb;color:#17426b}.ma .mhint.w{background:#fff0c9;color:#6b4300}.ma .mhint button{font:inherit;font-size:12.5px;margin:3px 4px 0 0;padding:2px 8px;border-radius:6px;border:1px solid #c9a24a;background:#fffaf0;cursor:pointer}" +
      ".ma .mprev{font-size:12.5px;margin-top:8px;padding:7px 9px;border:1px dashed var(--line);border-radius:8px}.ma .mok{background:var(--navy);color:#fff!important;border-color:var(--navy)!important}" +
      ".ma .mpp{display:block;width:100%;text-align:left;font:inherit;color:inherit;padding:9px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;background:var(--card);cursor:pointer}";
    document.head.appendChild(s);
  }
  // ---- saran nomor mirip (di layar, tanpa server) ----
  var MIRIP = {O: "0", Q: "0", D: "0", I: "1", L: "1", J: "1", S: "5", B: "8", Z: "2", G: "6", T: "7"};
  function kanon(s) { return kunci(s).replace(/[OQDILJSBZGT]/g, function (c) { return MIRIP[c]; }).replace(/[-_./]/g, ""); }
  function jarak(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }
  function tukarDua(a, b) { if (a.length !== b.length) return false; var d = []; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }
  /** kandidat: baris indeks [seri, kode, G/K, dok, ref, proy]. Mengembalikan maksimal 3 yang mirip (bukan sama persis). */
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
  function namaPp(pp) { var p = (D.proyek || {})[kunci(pp)] || (D.proyek || {})[pp]; return p && p.ket ? p.ket : ""; }
  function daftarProyek() {
    var g = {}, ord = [];
    D.rows.forEach(function (r) { var k = kunci(r.p) || "(TANPA PROYEK)"; if (!g[k]) { g[k] = {k: k, pp: r.p || "(tanpa proyek)", n: 0, t: 0, kos: 0}; ord.push(k); } g[k].n++; if (r.st === "T") { g[k].t++; if (!(D.lok[r.s] && D.lok[r.s].l)) g[k].kos++; } });
    return ord.map(function (k) { return g[k]; });
  }
  function barisTerpilih() {
    var q = norm(ST.q);
    return D.rows.filter(function (r) {
      if (q) return r.s.indexOf(q) >= 0;
      return ST.pp && (kunci(r.p) || "(TANPA PROYEK)") === ST.pp;
    });
  }
  function terkini(s) { var r = null; D.rows.forEach(function (x) { if (x.s === s) r = x; }); return r; }
  // ---- gambar ----
  function gambar() {
    if (!box) return; css();
    var h = '<div class="ma"><div class="mbar"><input id="ma-pp" list="ma-ppl" placeholder="Pilih proyek / PPBJ" value="' + esc(ST.ppLabel || "") + '" aria-label="Proyek">' +
      '<input id="ma-q" placeholder="Cari no seri" value="' + esc(ST.q) + '" style="max-width:180px" aria-label="Cari no seri">' +
      '<button type="button" id="ma-xls">Excel</button><button type="button" id="ma-pdf">PDF</button><button type="button" id="ma-seg" title="Muat ulang">Muat ulang</button></div><datalist id="ma-ppl">';
    var PL = daftarProyek();
    PL.forEach(function (p) { h += '<option value="' + esc(p.pp + (namaPp(p.pp) ? " · " + namaPp(p.pp) : "")) + '">'; });
    h += "</datalist>";
    var R = barisTerpilih();
    if (!ST.pp && !ST.q) {
      h += '<div class="msum">' + D.rows.length + " kali meter keluar ke " + PL.length + " proyek. Pilih proyek atau cari nomor seri.</div>";
      PL.forEach(function (p) { h += '<button type="button" class="mpp" data-pp="' + esc(p.k) + '"><b>' + esc(p.pp) + "</b>" + (namaPp(p.pp) ? " · " + esc(namaPp(p.pp)) : "") + '<div class="s">' + p.t + " terpasang · " + (p.n - p.t) + " kembali" + (p.kos ? " · " + p.kos + " lokasi belum diisi" : "") + "</div></button>"; });
      box.innerHTML = h + "</div>"; pasang(); return;
    }
    var t = R.filter(function (r) { return r.st === "T"; }).length, kos = R.filter(function (r) { return r.st === "T" && !(D.lok[r.s] && D.lok[r.s].l); }).length;
    h += '<div class="msum">' + (ST.q ? "Hasil cari " + esc(norm(ST.q)) + ": " : (namaPp(ST.ppAsli || "") ? esc(namaPp(ST.ppAsli)) + ": " : "")) + R.length + " meter keluar · " + t + " terpasang · " + (R.length - t) + " kembali" + (kos ? " · " + kos + " lokasi belum diisi" : "") + "</div>";
    if (!R.length) h += '<div class="s">Tidak ada meter yang cocok.</div>';
    var g = {}, ord = [];
    R.forEach(function (r) { var k = kunci(r.k); if (!g[k]) { g[k] = {n: r.n || r.k, L: []}; ord.push(k); } g[k].L.push(r); });
    ord.forEach(function (k) {
      h += '<div class="mgrp">' + esc(g[k].n) + " · " + g[k].L.length + "</div>";
      g[k].L.forEach(function (r) { h += baris(r); });
    });
    box.innerHTML = h + "</div>"; pasang();
  }
  function idBaris(r) { return r.s + "|" + r.r; }
  function baris(r) {
    var lk = D.lok[r.s] && D.lok[r.s].l, on = ST.buka === idBaris(r), sub;
    if (r.st === "K") sub = "kembali " + esc(r.kt || "") + " · " + esc(r.kd || "");
    else sub = lk ? esc(lk) : '<span class="tg tW">Lokasi belum diisi</span>';
    if (ST.q) sub += ' · <span class="s">' + esc(r.p) + "</span>";
    if (r.st === "T" && /^Tukar|^Pindah/.test(r.x)) sub += " · " + (/^Tukar/.test(r.x) ? "ditukar" : "dipindah");
    var h = '<button type="button" class="mrow' + (on ? " on" : "") + '" data-b="' + esc(idBaris(r)) + '" aria-expanded="' + on + '"><div style="flex:1"><span class="mono">' + esc(r.s) + '</span><div class="s">' + sub + "</div></div>" +
      '<span class="tg ' + (r.st === "T" ? "tT" : "tK") + '">' + (r.st === "T" ? "Terpasang" : "Kembali") + "</span></button>";
    if (on) h += detail(r);
    return h;
  }
  function detail(r) {
    var h = '<div class="mdet"><b>' + esc(r.d) + "</b> · keluar " + esc(r.t) + (D.pem[r.r] ? " · pemohon " + esc(D.pem[r.r]) : "") +
      "<br>Proyek: " + esc(r.p || "-") + (namaPp(r.p) ? " · " + esc(namaPp(r.p)) : "");
    if (r.st === "K") h += "<br>Kembali " + esc(r.kt) + " lewat " + esc(r.kd);
    var lk = D.lok[r.s];
    h += "<br>Lokasi / pelanggan: " + (lk && lk.l ? esc(lk.l) + ' <span class="s">(diisi ' + esc(lk.t) + ")</span>" : "<i>belum diisi</i>");
    if (r.x) h += '<br><span class="s">Catatan: ' + esc(r.x) + "</span>";
    var rw = (D.riw[r.s] || []);
    if (rw.length) { h += '<ul class="mriw">'; rw.forEach(function (e) { h += '<li class="' + (e[4] === "Batal" ? "bt" : "") + '">' + esc(e[0]) + " · " + esc(e[1]) + " · " + esc(e[2]) + (e[3] ? " · " + esc(e[3]) : "") + (e[4] !== "Aktif" ? " · " + esc(e[4]) : "") + (e[5] ? " · " + esc(e[5]) : "") + "</li>"; }); h += "</ul>"; }
    if (ST.ubah === idBaris(r) + "|lokasi") h += formLokasi(r);
    else if (ST.ubah === idBaris(r) + "|ubah") h += formUbah(r);
    else if (r.st === "T" && terkini(r.s) === r) h += '<div class="macts"><button type="button" data-a="lokasi">Isi lokasi</button><button type="button" data-a="ubah">Ubah</button></div>';
    else if (r.st === "T") h += '<div class="s" style="margin-top:6px">Ini catatan lama; meter sudah berpindah.</div>';
    return h + "</div>";
  }
  function formLokasi(r) {
    var lk = D.lok[r.s];
    return '<label class="mf"><span>Lokasi / pelanggan pemasangan</span><input id="ma-lok" maxlength="150" placeholder="PT Kie Food, pos jaga" value="' + esc(lk ? lk.l : "") + '"></label>' +
      '<div class="macts"><button type="button" data-a="batal">Batal</button><button type="button" class="mok" data-a="simpanLokasi">Simpan lokasi</button></div>';
  }
  function formUbah(r) {
    var j = ST.jenis, h = '<div class="mseg" role="group" aria-label="Jenis perubahan">' +
      [["koreksi", "Koreksi"], ["tukar", "Tukar"], ["pindah", "Pindah"]].map(function (x) { return '<button type="button" data-j="' + x[0] + '" class="' + (j === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>";
    if (j === "koreksi") h += '<div class="s">Salah catat: nomor yang benar diganti, ' + esc(r.s) + " kembali tercatat di gudang.</div>" +
      '<label class="mf"><span>No seri yang benar</span><input id="ma-baru" autocomplete="off" value="' + esc(ST.baru || "") + '"></label><div id="ma-hint"></div>';
    else if (j === "tukar") h += '<div class="s">Tertukar dengan meter di BPB/proyek lain: kedua BPB diubah sekaligus, stok tidak berubah.</div>' +
      '<label class="mf"><span>No seri meter yang ditukar</span><input id="ma-baru" autocomplete="off" value="' + esc(ST.baru || "") + '"></label><div id="ma-hint"></div>';
    else {
      var sl = (D.slot || []).filter(function (x) { return kunci(x.k) === kunci(r.k) && x.r !== r.r; });
      h += '<div class="s">Meter ini sebenarnya untuk BPB lain yang nomor serinya masih kurang. BPB asal jadi kurang 1.</div><label class="mf"><span>BPB tujuan</span><select id="ma-ke"><option value="">' + (sl.length ? "Pilih BPB" : "Tidak ada BPB yang kurang nomor seri untuk barang ini") + "</option>" +
        sl.map(function (x) { return '<option value="' + esc(x.r) + '"' + (ST.ke === x.r ? " selected" : "") + ">" + esc(x.d + " · " + (x.p || "-") + " · " + x.by + " · " + x.a + "/" + x.q + " nomor") + "</option>"; }).join("") + "</select></label>";
    }
    h += '<div id="ma-prev"></div><label class="mf"><span>Alasan (wajib)</span><input id="ma-alasan" maxlength="200" value="' + esc(ST.alasan || "") + '" placeholder="Tertukar saat pemasangan, dikonfirmasi tim lapangan"></label>' +
      '<div class="macts"><button type="button" data-a="batal">Batal</button><button type="button" class="mok" data-a="simpanUbah">Simpan perubahan</button></div>';
    return h;
  }
  function hint(r) {
    var hb = el("#ma-hint"), pv = el("#ma-prev"); if (!pv) return;
    var j = ST.jenis, I = idxMap(), Y = norm(ST.baru || ""), t = "", p = "";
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
  function cariBaris(id) { var r = null; D.rows.forEach(function (x) { if (idBaris(x) === id) r = x; }); return r; }
  function pasang() {
    var pp = el("#ma-pp"), q = el("#ma-q");
    if (pp) pp.onchange = function () { pilihProyek(pp.value); };
    if (q) q.oninput = function () { ST.q = q.value; ST.buka = ""; ST.ubah = ""; var c = q.selectionStart; gambar(); var q2 = el("#ma-q"); if (q2) { q2.focus(); try { q2.setSelectionRange(c, c); } catch (e) { /* abaikan */ } } };
    if (el("#ma-xls")) el("#ma-xls").onclick = excel;
    if (el("#ma-pdf")) el("#ma-pdf").onclick = pdf;
    if (el("#ma-seg")) el("#ma-seg").onclick = function () { muat(); };
    box.querySelectorAll(".mpp").forEach(function (b) { b.onclick = function () { var p = daftarProyek().filter(function (x) { return x.k === b.getAttribute("data-pp"); })[0]; if (p) pilihProyek(p.pp + (namaPp(p.pp) ? " · " + namaPp(p.pp) : "")); }; });
    box.querySelectorAll(".mrow").forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-b"); ST.buka = ST.buka === id ? "" : id; ST.ubah = ""; gambar(); }; });
    var r = ST.buka ? cariBaris(ST.buka) : null; if (!r) return;
    box.querySelectorAll(".mdet [data-a]").forEach(function (b) { b.onclick = function () { aksi(b.getAttribute("data-a"), r); }; });
    box.querySelectorAll(".mdet [data-j]").forEach(function (b) { b.onclick = function () { simpanIsi(); ST.jenis = b.getAttribute("data-j"); gambar(); }; });
    var nb = el("#ma-baru"); if (nb) { nb.oninput = function () { ST.baru = nb.value; hint(r); pasangHint(r); }; }
    var ke = el("#ma-ke"); if (ke) ke.onchange = function () { ST.ke = ke.value; hint(r); };
    var al = el("#ma-alasan"); if (al) al.oninput = function () { ST.alasan = al.value; };
    hint(r); pasangHint(r);
  }
  function pasangHint(r) {
    box.querySelectorAll("#ma-hint [data-pilih]").forEach(function (b) { b.onclick = function () { ST.baru = b.getAttribute("data-pilih"); var nb = el("#ma-baru"); if (nb) nb.value = ST.baru; hint(r); pasangHint(r); }; });
    box.querySelectorAll("#ma-hint [data-j2]").forEach(function (b) { b.onclick = function () { simpanIsi(); ST.jenis = b.getAttribute("data-j2"); gambar(); }; });
  }
  function simpanIsi() { var nb = el("#ma-baru"), al = el("#ma-alasan"); if (nb) ST.baru = nb.value; if (al) ST.alasan = al.value; }
  function pilihProyek(v) {
    var k = kunci(String(v || "").split(" · ")[0]);
    var p = daftarProyek().filter(function (x) { return x.k === k; })[0];
    ST.pp = p ? p.k : ""; ST.ppAsli = p ? p.pp : ""; ST.ppLabel = p ? v : ""; ST.q = ""; ST.buka = ""; ST.ubah = ""; gambar();
  }
  function aksi(a, r) {
    if (a === "lokasi") { ST.ubah = idBaris(r) + "|lokasi"; gambar(); var i = el("#ma-lok"); if (i) i.focus(); return; }
    if (a === "ubah") { ST.ubah = idBaris(r) + "|ubah"; ST.jenis = "koreksi"; ST.baru = ""; ST.alasan = ""; ST.ke = ""; gambar(); var n = el("#ma-baru"); if (n) n.focus(); return; }
    if (a === "batal") { ST.ubah = ""; gambar(); return; }
    if (a === "simpanLokasi") { kirim({jenis: "lokasi", seri: r.s, lokasi: (el("#ma-lok") || {}).value || ""}); return; }
    if (a === "simpanUbah") {
      simpanIsi();
      var o = {jenis: ST.jenis, seri: r.s, alasan: String(ST.alasan || "").trim()};
      if (ST.jenis === "pindah") { o.ke = ST.ke || ""; if (!o.ke) { toast("Pilih BPB tujuan.", true); return; } }
      else { o.baru = norm(ST.baru || ""); if (!o.baru) { toast("Isi nomor seri.", true); return; } }
      if (!o.alasan) { toast("Isi alasan perubahan.", true); var al = el("#ma-alasan"); if (al) al.focus(); return; }
      kirim(o);
    }
  }
  function kirim(o) {
    if (ST.sibuk) return; ST.sibuk = true;
    var bt = box.querySelectorAll(".mok"); bt.forEach(function (b) { b.disabled = true; b.textContent = "Menyimpan..."; });
    o.action = "adminMeterUbah";
    Promise.resolve(api(o)).then(function (r) {
      ST.sibuk = false;
      if (!r || !r.ok) { toast((r && r.msg) || "Gagal menyimpan.", true); if (r && r.tukar) { ST.jenis = "tukar"; } gambar(); return; }
      D = r; ST.ubah = ""; ST.baru = ""; ST.alasan = ""; ST.ke = "";
      var cur = terkini(o.seri); if (cur) ST.buka = idBaris(cur);
      if (cur && ST.pp && kunci(cur.p) !== ST.pp && !ST.q) { ST.q = cur.s; }   // meter pindah proyek: tampilkan lewat pencarian agar tetap terlihat
      gambar(); toast(r.msg || "Tersimpan.", false);
    }).catch(function () { ST.sibuk = false; toast("Gagal terhubung ke server.", true); gambar(); });
  }
  // ---- unduh ----
  function barisUnduh() { var R = (ST.pp || ST.q) ? barisTerpilih() : D.rows; return R; }
  function namaBerkas(ext) { var j = "Meter Air " + (ST.ppAsli || "Semua Proyek").replace(/[\/\\:*?"<>|]/g, "-"); return W.NB && W.NB.buat ? W.NB.buat(ext, j) : j + "." + ext; }
  function excel() {
    if (typeof W.XLSX === "undefined") { toast("Pembuat Excel belum termuat. Periksa internet lalu muat ulang halaman.", true); return; }
    var a = [["No Seri", "Kode Barang", "Nama Barang", "No PPBJ / Proyek", "Nama Proyek", "No BPB", "Tgl Keluar", "Pemohon", "Status", "Dok Kembali", "Tgl Kembali", "Lokasi / Pelanggan", "Catatan"]];
    barisUnduh().forEach(function (r) { a.push([r.s, r.k, r.n, r.p, namaPp(r.p), r.d, r.t, D.pem[r.r] || "", r.st === "T" ? "Terpasang" : "Kembali", r.kd || "", r.kt || "", (D.lok[r.s] && D.lok[r.s].l) || "", r.x || ""]); });
    var wb = W.XLSX.utils.book_new(); W.XLSX.utils.book_append_sheet(wb, W.XLSX.utils.aoa_to_sheet(a), "Meter Air"); W.XLSX.writeFile(wb, namaBerkas("xlsx"));
    toast("Excel siap: " + (a.length - 1) + " meter.", false);
  }
  async function pdf() {
    if (!W.PDFLib) { toast("Pembuat PDF belum termuat. Periksa internet lalu muat ulang halaman.", true); return; }
    var L = W.PDFLib, doc = await L.PDFDocument.create(), F = await doc.embedFont(L.StandardFonts.Helvetica), FB = await doc.embedFont(L.StandardFonts.HelveticaBold);
    var R = barisUnduh(), Wd = 842, Hd = 595, M = 32, kol = [["No Seri", 95], ["Barang", 120], ["No BPB", 85], ["Tgl Keluar", 60], ["Pemohon", 70], ["Status", 85], ["Lokasi / Pelanggan", 180], ["No PPBJ", 83]];
    function aman(s) { return String(s == null ? "" : s).replace(/[^\x20-\x7E]/g, "?"); }
    function potong(s, w, f, z) { s = aman(s); while (s && f.widthOfTextAtSize(s, z) > w - 4) s = s.slice(0, -1); return s; }
    var pg = null, y = 0, hal = 0;
    function baru() {
      pg = doc.addPage([Wd, Hd]); hal++; y = Hd - M;
      pg.drawText("Daftar Meter Air " + aman(ST.ppAsli ? "Proyek " + ST.ppAsli : "Semua Proyek"), {x: M, y: y - 4, size: 14, font: FB}); y -= 20;
      if (ST.ppAsli && namaPp(ST.ppAsli)) { pg.drawText(aman(namaPp(ST.ppAsli)), {x: M, y: y, size: 10, font: F}); y -= 14; }
      pg.drawText("Dicetak " + new Date().toLocaleDateString("id-ID") + " · " + R.length + " meter · halaman " + hal, {x: M, y: y, size: 8.5, font: F}); y -= 16;
      var x = M; kol.forEach(function (k) { pg.drawText(k[0], {x: x + 2, y: y, size: 8.5, font: FB}); x += k[1]; }); y -= 4;
      pg.drawLine({start: {x: M, y: y}, end: {x: Wd - M, y: y}, thickness: 0.6}); y -= 12;
    }
    baru();
    R.forEach(function (r) {
      if (y < M + 14) baru();
      var v = [r.s, r.n, r.d, r.t, D.pem[r.r] || "", r.st === "T" ? "Terpasang" : "Kembali " + (r.kt || ""), (D.lok[r.s] && D.lok[r.s].l) || "-", r.p], x = M;
      kol.forEach(function (k, i) { pg.drawText(potong(v[i], k[1], i === 0 ? FB : F, 8.5), {x: x + 2, y: y, size: 8.5, font: i === 0 ? FB : F}); x += k[1]; });
      y -= 13;
    });
    var by = await doc.save(), b = new Blob([by], {type: "application/pdf"}), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = namaBerkas("pdf"); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast("PDF siap: " + R.length + " meter.", false);
  }
  function muat() {
    if (!box) return; css();
    box.innerHTML = '<div class="ma"><div class="s">Memuat data meter air...</div></div>';
    Promise.resolve(api({action: "adminMeterDaftar"})).then(function (r) {
      if (!r || !r.ok) { box.innerHTML = '<div class="ma"><div class="s">' + esc((r && r.msg) || "Gagal memuat.") + "</div></div>"; return; }
      D = r; gambar();
    }).catch(function () { box.innerHTML = '<div class="ma"><div class="s">Gagal terhubung ke server.</div></div>'; });
  }
  W.METER = {
    mount: function (el0, api0, toast0) { box = el0; api = api0; toast = toast0 || function () {}; ST = {pp: "", q: "", buka: "", ubah: "", jenis: "koreksi", sibuk: false}; muat(); },
    _mirip: mirip
  };
})(window);
