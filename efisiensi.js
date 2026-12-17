/* T221: tab admin "Efisiensi Gudang" (grup Laporan). Tolak ukur kinerja gudang per proyek dan seluruh proyek.
   Data dimuat sekali (adminEfisiensiLaporan); saringan dan penjumlahan di layar, rumus ringkas() sama dengan efRingkas_ di Code.gs.
   Tiap angka bisa diketuk untuk melihat barang dan BPB/BPK dasarnya. Tanda "dipenuhi bekas" lewat adminEfisiensiBekas.
   Unduh Excel memakai data yang sedang disaring. */
(function (W) {
  "use strict";
  var api = null, toast = null, box = null, D = null, ST;
  var SUMBER = [["d", "Pembelian dihindari", "stok lama dipakai, tanpa beli baru"], ["h", "Hemat RAB", "keluar di bawah RAB (proyek selesai)"], ["k", "Sisa dikembalikan", "diterima kembali oleh gudang"], ["b", "Bekas dimanfaatkan", "harga terlama, perkiraan"]];
  var BOCOR = [["lebih", "Keluar melebihi RAB"], ["luar", "Keluar di luar RAB"], ["mati", "Stok mati terpakai proyek"]];
  var ALASAN = {berjalan: "belum selesai", lama: "sebelum data rapi", kosong: "tanpa catatan keluar"};
  function awal() { return {dari: "", sampai: "", dept: "", ppbj: "", status: "", ikut: false, buka: "", proy: "", barang: "", nP: 20, nR: 30, sibuk: false}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function rp(n) { return "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID"); }
  function qt(n) { return String(Math.round((Number(n) || 0) * 1000) / 1000).replace(".", ","); }
  function pct(n) { return n == null ? "-" : String(n).replace(".", ",") + "%"; }
  function tg(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : (s || "-"); }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function ragu(p) { return p.alasan === "lama" || p.alasan === "kosong"; }
  function hitungH(p, ikut) { return p.rab && (p.alasan === "" || (ikut && ragu(p))); }
  function totalP(p, ikut) { var h = hitungH(p, ikut), t = {d: 0, h: 0, k: 0, b: 0, t: 0}; p.items.forEach(function (i) { t.d += i.vd; t.k += i.vk; t.b += i.vb; if (h) t.h += i.vh; }); t.t = t.d + t.h + t.k + t.b; return t; }
  function ringkas(list, stok, ikut) {
    var R = {nilaiRab: 0, total: 0, totalRab: 0, d: 0, k: 0, b: 0, h: 0, nProyek: 0, nRab: 0, selesaiRab: 0, selesaiTotal: 0, belumPasti: 0, nBelumPasti: 0, belumFinal: 0, lebih: 0, luar: 0, mati: 0, nBarang: 0, nHarga: 0, potensi: 0, potensiTanpaHarga: 0};
    var butuh = {};
    list.forEach(function (p) {
      var rg = ragu(p), hh = hitungH(p, ikut), masuk = p.rab && (p.ada || (ikut && rg)), t = totalP(p, ikut), sisaH = 0;
      p.items.forEach(function (i) {
        sisaH += i.vh; R.lebih += i.vlebih; R.luar += i.vluar; R.mati += i.vmati;
        if (i.qd > 0 || i.qk > 0 || i.qb > 0 || i.tanda > 0 || (hh && i.qh > 0)) { R.nBarang++; if (!i.tanpaHarga) R.nHarga++; }
        if (i.butuh > 0) butuh[i.k] = r3((butuh[i.k] || 0) + i.butuh);
      });
      R.d += t.d; R.h += t.h; R.k += t.k; R.b += t.b; R.total += t.t; if (p.ada || masuk) R.nProyek++;
      if (masuk && p.nilaiRab > 0) { R.nRab++; R.nilaiRab += p.nilaiRab; R.totalRab += t.t; if (p.status === "Selesai" && hh) { R.selesaiRab += p.nilaiRab; R.selesaiTotal += t.t; } }
      if (rg && !ikut && sisaH > 0) { R.belumPasti += sisaH; R.nBelumPasti++; }
      if (p.alasan === "berjalan") R.belumFinal += sisaH;
    });
    Object.keys(butuh).forEach(function (k) { var s = stok[k]; if (!s) return; var q = Math.min(butuh[k], s.s); if (!(q > 0)) return; if (s.h == null) R.potensiTanpaHarga++; else R.potensi += Math.round(q * s.h); });
    R.persen = R.nilaiRab ? Math.round(R.totalRab / R.nilaiRab * 1000) / 10 : null;
    R.persenSelesai = R.selesaiRab ? Math.round(R.selesaiTotal / R.selesaiRab * 1000) / 10 : null;
    return R;
  }
  function saring() {
    return (D.proyek || []).filter(function (p) {
      if (ST.dari && (!p.tgl || p.tgl < ST.dari)) return false;
      if (ST.sampai && (!p.tgl || p.tgl > ST.sampai)) return false;
      if (ST.dept && p.dept !== ST.dept) return false;
      if (ST.ppbj && p.ppbj !== ST.ppbj) return false;
      if (ST.status === "selesai" && p.status !== "Selesai") return false;
      if (ST.status === "belum" && (p.status === "Selesai" || p.status === "Batal")) return false;
      return true;
    });
  }
  function css() {
    if (document.getElementById("ef-css")) return;
    var s = document.createElement("style"); s.id = "ef-css";
    s.textContent = ".ef{max-width:900px}.ef h3{font-size:14px;margin:16px 0 8px}.ef .atas{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ef .atas h2{margin:0;flex:1;font-size:19px}" +
      ".ef button,.ef select,.ef input{font:inherit;font-size:13px}.ef .tb{padding:5px 12px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}" +
      ".ef .saring{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:10px}.ef .saring label{display:block;font-size:11.5px;color:var(--mut)}.ef .saring select,.ef .saring input{width:100%;box-sizing:border-box;margin-top:2px;padding:5px 7px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink)}" +
      ".ef .ikut{display:flex;gap:7px;align-items:flex-start;font-size:12.5px;color:var(--mut);margin-top:8px}.ef .warn{background:#fff0c9;color:#6b4300;border-radius:8px;padding:7px 10px;font-size:12.5px;margin-top:8px}" +
      ".ef .kartu{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}.ef .k{text-align:left;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink)}.ef .k.on{border-color:var(--head);box-shadow:0 0 0 1px var(--head)}" +
      ".ef .k span{display:block;font-size:11.5px;color:var(--mut)}.ef .k b{display:block;font-size:17px;margin:2px 0;overflow-wrap:anywhere}.ef .k small{display:block;font-size:11px;color:var(--mut);line-height:1.35}" +
      ".ef .bar{display:block;width:100%;text-align:left;background:none;border:0;padding:5px 0;cursor:pointer;color:var(--ink)}.ef .bar .t{display:flex;justify-content:space-between;gap:8px}.ef .bar .t small{color:var(--mut)}.ef .bar .g{height:9px;border-radius:6px;background:var(--hover);margin-top:3px;overflow:hidden}.ef .bar .g i{display:block;height:100%;background:var(--head);border-radius:6px}.ef .bar.on .t b{text-decoration:underline}" +
      ".ef .rinci{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:4px 10px;margin:6px 0}.ef .br{padding:7px 0;border-bottom:1px solid var(--line);font-size:12.5px}.ef .br:last-child{border-bottom:0}.ef .br .j{display:flex;justify-content:space-between;gap:8px}.ef .br small{display:block;color:var(--mut)}" +
      ".ef .pr{display:grid;grid-template-columns:1fr 112px 112px 58px;gap:8px;align-items:center;width:100%;text-align:left;background:var(--card);border:0;border-bottom:1px solid var(--line);padding:8px 10px;cursor:pointer;color:var(--ink)}.ef .pr.hd{cursor:default;font-size:11.5px;color:var(--mut);background:none}.ef .pr .n{text-align:right}.ef .pr small{display:block;color:var(--mut);font-size:11.5px}.ef .pr.on{background:var(--hover)}" +
      ".ef .tg{display:inline-block;font-size:11px;border-radius:6px;padding:0 6px;margin-left:4px;background:var(--hover);color:var(--mut)}.ef .det{padding:4px 10px 10px;border-bottom:2px solid var(--head);background:var(--card)}" +
      ".ef .aksi{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:5px}.ef .aksi input{width:74px;padding:3px 6px;border:1px solid var(--line);border-radius:7px;background:var(--card);color:var(--ink)}" +
      ".ef .bocor{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ef .catatan{font-size:12px;color:var(--mut);margin-top:14px;padding-left:18px}.ef .lagi{display:block;margin:8px auto}" +
      "@media (max-width:640px){.ef .kartu{grid-template-columns:1fr 1fr}.ef .bocor{grid-template-columns:1fr}.ef .pr{grid-template-columns:1fr 1fr 1fr}.ef .pr>span:first-child{grid-column:1/-1}.ef .pr .n{text-align:left}.ef .pr .n:before{content:attr(data-l);display:block;font-size:10.5px;color:var(--mut)}.ef .pr.hd{display:none}}";
    document.head.appendChild(s);
  }
  function muat() {
    box.innerHTML = '<div class="ef"><div class="atas"><h2>Efisiensi Gudang</h2></div><p style="color:var(--mut)">Menghitung dari data barang keluar, pengembalian, RAB, dan pembelian...</p></div>';
    Promise.resolve(api({action: "adminEfisiensiLaporan"})).then(function (r) {
      if (!r || !r.ok) throw new Error(r && r.msg || "Gagal membaca data.");
      D = r; gambar();
    }).catch(function (e) {
      box.innerHTML = '<div class="ef"><div class="atas"><h2>Efisiensi Gudang</h2><button type="button" class="tb" data-a="ulang">Coba lagi</button></div><div class="warn">' + esc(e && e.message || e) + '. Bila aksi belum dikenal, pasang Code.gs T221 lalu Deploy versi baru.</div></div>';
      klik();
    });
  }
  function kartu(kunci, judul, nilai, ket) { return '<button type="button" class="k' + (ST.buka === kunci ? " on" : "") + '" data-a="buka" data-v="' + kunci + '"><span>' + judul + "</span><b>" + nilai + "</b><small>" + ket + "</small></button>"; }
  function dokTeks(i) { return i.dok.map(function (x) { return x[0] + " " + (x[3] === "BPK" ? "kembali " : "") + qt(x[2]); }).join(" · "); }
  function barisList(rows) {
    if (!rows.length) return '<div class="rinci"><div class="br">Belum ada.</div></div>';
    var h = rows.slice(0, ST.nR).map(function (x) {
      return '<div class="br"><div class="j"><span><b>' + esc(x.nama) + "</b> " + esc(x.qtyTeks) + '</span><b>' + rp(x.nilai) + "</b></div><small>" + esc(x.sub) + "</small>" + (x.dok ? "<small>" + esc(x.dok) + "</small>" : "") + "</div>";
    }).join("");
    return '<div class="rinci">' + h + "</div>" + (rows.length > ST.nR ? '<button type="button" class="tb lagi" data-a="lagiR">Tampilkan lagi (' + (rows.length - ST.nR) + ")</button>" : "");
  }
  /** Baris rinci satu sumber (d/h/k/b) atau satu jenis kebocoran dari proyek yang disaring. */
  function barisSumber(list, kode) {
    var q = {d: "qd", h: "qh", k: "qk", b: "qb", lebih: "lebih", luar: "luar", mati: "mati"}[kode], v = {d: "vd", h: "vh", k: "vk", b: "vb", lebih: "vlebih", luar: "vluar", mati: "vmati"}[kode], out = [];
    list.forEach(function (p) {
      if (kode === "h" && !hitungH(p, ST.ikut)) return;
      p.items.forEach(function (i) {
        var jml = i[q] + (kode === "b" ? i.tanda : 0); if (!(jml > 0) && !(i[v] > 0)) return;
        out.push({nama: i.nama, qtyTeks: qt(jml) + " " + (i.sat || "") + (i.tanpaHarga ? " (belum ada harga)" : "") + (kode === "b" && i.tanda ? ", termasuk " + qt(i.tanda) + " ditandai" : ""), nilai: i[v], sub: p.ppbj + " · " + p.ket, dok: dokTeks(i), ppbj: p.ppbj, proyek: p.ket, kode: i.kode, sat: i.sat, qty: jml});
      });
    });
    return out.sort(function (a, b) { return b.nilai - a.nilai; });
  }
  function barisPotensi(list) {
    var m = {};
    list.forEach(function (p) { p.items.forEach(function (i) { if (!(i.butuh > 0)) return; var o = m[i.k] || (m[i.k] = {k: i.k, kode: i.kode, nama: i.nama, sat: i.sat, butuh: 0, pr: []}); o.butuh = r3(o.butuh + i.butuh); o.pr.push(p.ppbj + " (" + qt(i.butuh) + ")"); }); });
    return Object.keys(m).map(function (k) {
      var o = m[k], s = D.stok[k] || {s: 0, h: null}, q = Math.min(o.butuh, s.s);
      return {kode: o.kode, nama: o.nama, sat: o.sat, butuh: o.butuh, stok: s.s, qty: r3(q), harga: s.h, nilai: s.h == null ? 0 : Math.round(q * s.h), qtyTeks: qt(q) + " " + (o.sat || "") + (s.h == null ? " (belum ada harga)" : ""), sub: "Sisa RAB " + qt(o.butuh) + ", stok " + qt(s.s), dok: o.pr.join(" · "), proyek: o.pr.join("; ")};
    }).filter(function (x) { return x.qty > 0; }).sort(function (a, b) { return b.nilai - a.nilai; });
  }
  function detailProyek(p) {
    var hh = hitungH(p, ST.ikut);
    return '<div class="det">' + p.items.map(function (i) {
      var bag = [];
      if (i.qd > 0) bag.push("dihindari " + qt(i.qd) + " = " + rp(i.vd));
      if (hh && i.qh > 0) bag.push("hemat RAB " + qt(i.qh) + " = " + rp(i.vh));
      if (i.qk > 0) bag.push("kembali " + qt(i.qk) + " = " + rp(i.vk));
      if (i.qb > 0 || i.tanda > 0) bag.push("bekas " + qt(i.qb + i.tanda) + " = " + rp(i.vb));
      var info = [p.rab ? (i.rab > 0 ? "RAB " + qt(i.rab) : "di luar RAB") : "", "keluar " + qt(i.g) + (i.bk > 0 ? " (bekas " + qt(i.bk) + ")" : ""), i.r > 0 ? "kembali " + qt(i.r) : "", i.beli > 0 ? "dibeli khusus " + qt(i.beli) : ""].filter(Boolean).join(", ");
      var aksi = "";
      if (i.sisa > 0 || i.tanda > 0) aksi = '<div class="aksi" data-kode="' + esc(i.kode) + '"><span>Selisih di bawah RAB ' + qt(i.sisa) + (i.tanda ? ", ditandai bekas " + qt(i.tanda) : "") + ':</span>' +
        '<input type="number" min="0" max="' + i.sisa + '" step="any" value="' + (i.tanda || i.sisa) + '" aria-label="Jumlah dipenuhi bekas"><button type="button" class="tb" data-a="tanda">Dipenuhi bekas</button>' + (i.tanda ? '<button type="button" class="tb" data-a="hapusTanda">Hapus tanda</button>' : "") + "</div>";
      return '<div class="br"><div class="j"><span><b>' + esc(i.nama) + "</b> " + esc(i.sat || "") + (i.tanpaHarga ? ' <span class="tg">belum ada harga</span>' : "") + "</span><b>" + rp(i.vd + i.vk + i.vb + (hh ? i.vh : 0)) + "</b></div><small>" + esc(info) + "</small>" +
        (bag.length ? "<small>" + esc(bag.join(" · ")) + "</small>" : "") + (i.dok.length ? "<small>" + esc(dokTeks(i)) + "</small>" : "") + aksi + "</div>";
    }).join("") + "</div>";
  }
  function tabelProyek(list) {
    var L = list.filter(function (p) { return p.ada || p.nilaiRab > 0; });
    if (!L.length) return '<div class="rinci"><div class="br">Tidak ada proyek pada saringan ini.</div></div>';
    var h = '<div class="pr hd"><span>Proyek</span><span class="n">Nilai RAB</span><span class="n">Penghematan</span><span class="n">Efisiensi</span></div>';
    L.slice(0, ST.nP).forEach(function (p) {
      var t = totalP(p, ST.ikut), masuk = p.rab && (p.ada || (ST.ikut && ragu(p))) && p.nilaiRab > 0;
      h += '<button type="button" class="pr' + (ST.proy === p.ppbj ? " on" : "") + '" data-a="proy" data-v="' + esc(p.ppbj) + '" aria-expanded="' + (ST.proy === p.ppbj) + '"><span><b>' + esc(p.ppbj) + "</b>" + (p.alasan ? '<span class="tg">' + ALASAN[p.alasan] + "</span>" : "") + "<small>" + esc(p.ket) + (p.dept ? " · " + esc(p.dept) : "") + " · " + esc(p.status) + "</small></span>" +
        '<span class="n" data-l="Nilai RAB">' + (p.rab ? rp(p.nilaiRab) : "tanpa RAB") + '</span><span class="n" data-l="Penghematan">' + rp(t.t) + '</span><span class="n" data-l="Efisiensi">' + (masuk ? pct(Math.round(t.t / p.nilaiRab * 1000) / 10) : "-") + "</span></button>";
      if (ST.proy === p.ppbj) h += detailProyek(p);
    });
    return h + (L.length > ST.nP ? '<button type="button" class="tb lagi" data-a="lagiP">Tampilkan proyek lain (' + (L.length - ST.nP) + ")</button>" : "");
  }
  function pilihan(nama, nilai, opsi) { return '<select data-s="' + nama + '">' + opsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === nilai ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>"; }
  function gambar() {
    var list = saring(), R = ringkas(list, D.stok, ST.ikut), depts = {}, proy = [];
    D.proyek.forEach(function (p) { if (p.dept) depts[p.dept] = 1; proy.push([p.ppbj, p.ppbj + (p.ket ? " - " + p.ket : "")]); });
    var maks = Math.max(R.d, R.h, R.k, R.b, 1), y = W.scrollY;
    var h = '<div class="ef"><div class="atas"><h2>Efisiensi Gudang</h2><button type="button" class="tb" data-a="excel">Unduh Excel</button><button type="button" class="tb" data-a="ulang">Muat ulang</button></div>' +
      '<div class="saring"><label>PPBJ dari<input type="date" data-s="dari" value="' + ST.dari + '"></label><label>sampai<input type="date" data-s="sampai" value="' + ST.sampai + '"></label>' +
      "<label>Departemen" + pilihan("dept", ST.dept, [["", "Semua"]].concat(Object.keys(depts).sort().map(function (d) { return [d, d]; }))) + "</label>" +
      "<label>Proyek" + pilihan("ppbj", ST.ppbj, [["", "Semua"]].concat(proy)) + "</label>" +
      "<label>Status" + pilihan("status", ST.status, [["", "Semua"], ["selesai", "Selesai"], ["belum", "Belum selesai"]]) + "</label></div>" +
      '<label class="ikut"><input type="checkbox" data-s="ikut"' + (ST.ikut ? " checked" : "") + "><span>Ikutkan hemat RAB proyek sebelum " + tg(D.rapi) + " atau tanpa catatan keluar (datanya mungkin tidak lengkap)</span></label>" +
      (D.peringatan || []).map(function (w) { return '<div class="warn">' + esc(w) + "</div>"; }).join("") +
      '<div class="kartu">' + kartu("rab", "Nilai RAB material", rp(R.nilaiRab), R.nRab + " proyek ber-RAB") +
      kartu("total", "Penghematan gudang", rp(R.total), R.nHarga + " dari " + R.nBarang + " barang berharga") +
      kartu("persen", "Efisiensi gudang", pct(R.persen), "proyek selesai: " + pct(R.persenSelesai)) +
      kartu("potensi", "Potensi hemat berikutnya", rp(R.potensi), "sisa RAB proyek aktif yang ada di stok") + "</div>";
    if (ST.buka === "potensi") h += barisList(barisPotensi(list));
    if (ST.buka === "rab") h += barisList(list.filter(function (p) { return p.rab && p.nilaiRab > 0 && (p.ada || (ST.ikut && ragu(p))); }).map(function (p) { return {nama: p.ppbj, qtyTeks: "", nilai: p.nilaiRab, sub: p.ket + " · " + p.status}; }));
    if (ST.buka === "total" || ST.buka === "persen") h += '<div class="rinci"><div class="br">Efisiensi = penghematan proyek ber-RAB ' + rp(R.totalRab) + " dibagi nilai RAB material " + rp(R.nilaiRab) + ". Penghematan seluruh proyek " + rp(R.total) + " (termasuk proyek tanpa RAB). Rincian per sumber ada di bawah.</div></div>";
    h += "<h3>Dari mana penghematan datang</h3>" + SUMBER.map(function (s) {
      var n = R[s[0]];
      return '<button type="button" class="bar' + (ST.buka === s[0] ? " on" : "") + '" data-a="buka" data-v="' + s[0] + '"><span class="t"><span><b>' + s[1] + "</b> <small>" + s[2] + '</small></span><b>' + rp(n) + '</b></span><span class="g" style="display:block"><i style="width:' + Math.round(n / maks * 100) + '%"></i></span></button>' + (ST.buka === s[0] ? barisList(barisSumber(list, s[0])) : "");
    }).join("");
    if (R.belumPasti > 0) h += '<div class="warn">Belum dihitung: hemat RAB ' + rp(R.belumPasti) + " dari " + R.nBelumPasti + " proyek selesai yang datanya mungkin tidak lengkap (centang di atas untuk mengikutkan).</div>";
    if (R.belumFinal > 0) h += '<div class="rinci"><div class="br">Sisa RAB proyek yang belum selesai ' + rp(R.belumFinal) + " belum dihitung sebagai hemat; masuk hitungan setelah proyek berstatus Selesai.</div></div>";
    h += "<h3>Per proyek</h3>" + tabelProyek(list);
    h += "<h3>Kontrol kebocoran</h3><div class=\"bocor\">" + BOCOR.map(function (b) { return kartu(b[0], b[1], rp(R[b[0]]), barisSumber(list, b[0]).length + " barang"); }).join("") + "</div>";
    if (ST.buka === "lebih" || ST.buka === "luar" || ST.buka === "mati") h += barisList(barisSumber(list, ST.buka));
    h += '<ul class="catatan"><li>Pembelian dihindari: barang keluar dari stok Moka/Accurate dikurangi yang dibeli khusus untuk proyek itu dan yang dikembalikan.</li><li>Proyek ber-RAB: hanya barang di RAB yang dihitung, tidak melebihi jumlah RAB. Periode menurut tanggal PPBJ (Item Requisition Accurate; bila belum ada, bulan pada nomor PPBJ).</li><li>Selisih di bawah RAB tidak bisa dibedakan antara pemakaian bekas dan kebutuhan lebih kecil, kecuali diberi tanda.</li>' +
      "<li>Data barang keluar rapi sejak " + tg(D.rapi) + ". Stok mati = tidak keluar lebih dari " + D.matiHari + " hari sebelum dipakai (riwayat gerak sejak " + tg(D.gerakSejak) + ").</li><li>Barang tanpa harga tidak dihitung. Proyek buffer tidak ikut. Dihitung " + esc(D.dibuat) + ".</li></ul></div>";
    box.innerHTML = h; klik(); if (W.scrollTo) W.scrollTo(0, y);
  }
  function klik() {
    var el = box.querySelector(".ef"); if (!el) return;
    el.onchange = function (e) {
      var s = e.target.getAttribute("data-s"); if (!s) return;
      ST[s] = s === "ikut" ? e.target.checked : e.target.value; ST.nP = 20; ST.nR = 30; ST.proy = ""; gambar();
    };
    el.onclick = function (e) {
      var b = e.target.closest("[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a"), v = b.getAttribute("data-v");
      if (a === "ulang") { muat(); return; }
      if (a === "excel") { excel(b); return; }
      if (a === "buka") { ST.buka = ST.buka === v ? "" : v; ST.nR = 30; }
      else if (a === "proy") { ST.proy = ST.proy === v ? "" : v; }
      else if (a === "lagiP") ST.nP += 20;
      else if (a === "lagiR") ST.nR += 50;
      else if (a === "tanda" || a === "hapusTanda") { var w = b.closest("[data-kode]"); tandai(w.getAttribute("data-kode"), a === "hapusTanda" ? 0 : w.querySelector("input").value); return; }
      gambar();
    };
  }
  function tandai(kode, qty) {
    if (ST.sibuk) return;
    var n = Number(String(qty).replace(",", "."));
    if (!(n >= 0) || qty === "") { toast("Isi jumlah dipenuhi bekas.", true); return; }
    ST.sibuk = true; toast("Menyimpan tanda...");
    Promise.resolve(api({action: "adminEfisiensiBekas", ppbj: ST.proy, kode: kode, qty: n})).then(function (r) {
      ST.sibuk = false;
      if (!r || !r.ok) { toast(r && r.msg || "Gagal menyimpan.", true); return; }
      D = r; toast(r.msg || "Tersimpan."); gambar();
    }).catch(function (e) { ST.sibuk = false; toast("Gagal menyimpan: " + (e && e.message || e) + ". Muat ulang untuk memeriksa.", true); });
  }
  // ---------- Excel ----------
  function lembar() {
    var list = saring(), R = ringkas(list, D.stok, ST.ikut);
    var ring = [["Ukuran", "Nilai"], ["Periode PPBJ", (ST.dari ? tg(ST.dari) : "awal") + " s.d. " + (ST.sampai ? tg(ST.sampai) : "sekarang")], ["Departemen", ST.dept || "Semua"], ["Proyek", ST.ppbj || "Semua"], ["Status", ST.status === "selesai" ? "Selesai" : ST.status === "belum" ? "Belum selesai" : "Semua"],
      ["Nilai RAB material (Rp)", R.nilaiRab], ["Penghematan gudang (Rp)", R.total], ["Penghematan proyek ber-RAB (Rp)", R.totalRab], ["Efisiensi gudang (%)", R.persen == null ? "-" : R.persen], ["Efisiensi proyek selesai (%)", R.persenSelesai == null ? "-" : R.persenSelesai], ["Potensi hemat berikutnya (Rp)", R.potensi],
      ["Pembelian dihindari (Rp)", R.d], ["Hemat RAB (Rp)", R.h], ["Sisa dikembalikan (Rp)", R.k], ["Bekas dimanfaatkan (Rp, harga terlama, perkiraan)", R.b], ["Keluar melebihi RAB (Rp)", R.lebih], ["Keluar di luar RAB (Rp)", R.luar], ["Stok mati terpakai proyek (Rp)", R.mati],
      ["Hemat RAB belum dihitung, data tidak lengkap (Rp)", R.belumPasti], ["Sisa RAB proyek belum selesai (Rp)", R.belumFinal], ["Barang berharga", R.nHarga + " dari " + R.nBarang]];
    var pr = [["No PPBJ", "Proyek", "Departemen", "Status", "Tanggal PPBJ", "Nilai RAB", "Pembelian dihindari", "Hemat RAB", "Dikembalikan", "Bekas", "Penghematan", "Efisiensi %", "Catatan"]];
    var rin = [["No PPBJ", "Proyek", "Kode", "Nama Barang", "Satuan", "RAB", "Keluar", "Keluar bekas", "Kembali", "Dibeli khusus", "Ditandai bekas", "Qty dihindari", "Qty hemat RAB", "Qty dikembalikan", "Qty bekas", "Harga keluar", "Harga terlama", "Rp dihindari", "Rp hemat RAB", "Rp dikembalikan", "Rp bekas", "Penghematan", "BPB / BPK"]];
    list.forEach(function (p) {
      var t = totalP(p, ST.ikut), hh = hitungH(p, ST.ikut), masuk = p.rab && (p.ada || (ST.ikut && ragu(p))) && p.nilaiRab > 0;
      if (p.ada || p.nilaiRab > 0) pr.push([p.ppbj, p.ket, p.dept, p.status, tg(p.tgl), p.rab ? p.nilaiRab : "", t.d, t.h, t.k, t.b, t.t, masuk ? Math.round(t.t / p.nilaiRab * 1000) / 10 : "", !p.rab ? "tanpa RAB" : p.alasan && !hh ? "hemat RAB belum dihitung: " + ALASAN[p.alasan] : p.alasan ? ALASAN[p.alasan] + " (diikutkan)" : ""]);
      p.items.forEach(function (i) {
        var vh = hh ? i.vh : 0;
        rin.push([p.ppbj, p.ket, i.kode, i.nama, i.sat, p.rab ? i.rab : "", i.g, i.bk, i.r, i.beli, i.tanda, i.qd, hh ? i.qh : 0, i.qk, i.qb, i.h == null ? "" : i.h, i.hl == null ? "" : i.hl, i.vd, vh, i.vk, i.vb, i.vd + vh + i.vk + i.vb, dokTeks(i)]);
      });
    });
    var boc = [["Jenis", "No PPBJ", "Proyek", "Kode", "Nama Barang", "Satuan", "Qty", "Nilai", "BPB / BPK"]];
    BOCOR.forEach(function (b) { barisSumber(list, b[0]).forEach(function (x) { boc.push([b[1], x.ppbj, x.proyek, x.kode, x.nama, x.sat, x.qty, x.nilai, x.dok]); }); });
    var pot = [["Kode", "Nama Barang", "Satuan", "Sisa RAB proyek aktif", "Stok sekarang", "Bisa dipakai", "Harga", "Nilai", "No PPBJ (sisa)"]];
    barisPotensi(list).forEach(function (x) { pot.push([x.kode, x.nama, x.sat, x.butuh, x.stok, x.qty, x.harga == null ? "" : Math.round(x.harga), x.nilai, x.proyek]); });
    var ket = [["Keterangan", ""], ["Data dihitung", D.dibuat], ["Pembelian dihindari", "Barang keluar dari stok Moka/Accurate, dikurangi yang dibeli khusus untuk proyek itu dan yang dikembalikan, x harga saat keluar."],
      ["Hemat RAB", "(Qty RAB - qty keluar) x harga, hanya barang di RAB pada proyek berstatus Selesai."], ["Sisa dikembalikan", "Qty pengembalian yang sudah diterima gudang x harga."], ["Bekas dimanfaatkan", "Qty bekas di penyerahan + tanda dipenuhi bekas, x harga terlama (perkiraan)."],
      ["Efisiensi gudang", "Penghematan proyek ber-RAB / nilai RAB material proyek itu (proyek yang sudah ada barang keluar atau kembali)."], ["Potensi hemat berikutnya", "Sisa RAB proyek aktif yang tersedia di stok sekarang."],
      ["Batas", "Data barang keluar rapi sejak " + tg(D.rapi) + ". Barang tanpa harga tidak dihitung. Proyek buffer tidak ikut."], ["Hemat RAB data tidak lengkap", ST.ikut ? "Diikutkan" : "Tidak diikutkan"]];
    return [{n: "Ringkasan", rows: ring}, {n: "Per Proyek", rows: pr}, {n: "Rincian Barang", rows: rin}, {n: "Kontrol Kebocoran", rows: boc}, {n: "Potensi Hemat", rows: pot}, {n: "Keterangan", rows: ket}];
  }
  function muatSkrip(src, cek) { if (cek()) return Promise.resolve(); return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { no(new Error("Gagal memuat " + src)); }; document.head.appendChild(s); }); }
  function excel(btn) {
    btn.disabled = true; toast("Menyusun Excel...");
    var L = lembar(), nama = W.NB && W.NB.buat ? W.NB.buat("xlsx", "Efisiensi Gudang", ST.ppbj || ST.dept || "Semua Proyek", new Date().toISOString().slice(0, 10)) : "Efisiensi Gudang.xlsx";
    Promise.all([muatSkrip("ekspor-xlsx.js?v=184", function () { return W.EKSX; }), muatSkrip("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", function () { return W.JSZip; })]).then(function () {
      var wb = new W.EKSX.Buku(W.JSZip); L.forEach(function (l) { wb.sheet(l.n).tambah(l.rows); }); return wb.hasil();
    }).then(function (u) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([u], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})); a.download = nama; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); btn.disabled = false; toast("Excel siap: " + nama);
    }).catch(function (e) { btn.disabled = false; toast("Gagal membuat Excel: " + (e && e.message || e), true); });
  }
  W.EFG = {
    mount: function (el0, api0, toast0) { box = el0; api = api0; toast = toast0 || function () {}; ST = awal(); css(); muat(); },
    _ringkas: ringkas
  };
})(window);
