/* T192: Pantau order di tab Buffer Paket (hanya admin).
   Satu baris per barang per PPBJ (Buffer + proyek): status order, jumlah, PO, vendor, harga satuan, tanggal PO, tanggal datang, umur, Terlambat.
   Data dari aksi adminPantauOrderList (hanya membaca). Filter, ringkasan, dan pengelompokan dihitung di browser.
   Unduhan PDF dan Excel mengikuti filter yang sedang aktif dan susunan yang dipilih. */
(function (root) {
  'use strict';
  var ST = ['Belum dipesan', 'Sudah dipesan', 'Datang sebagian', 'Sudah datang', 'Dibatalkan'];
  var STL = {'Belum dipesan': 'Belum dipesan', 'Sudah dipesan': 'Sudah dipesan (belum datang)', 'Datang sebagian': 'Datang sebagian', 'Sudah datang': 'Datang lengkap', 'Dibatalkan': 'Dibatalkan'};
  var WR = {'Belum dipesan': '#8a5a00;background:#fff3d6', 'Sudah dipesan': '#17588f;background:#e1effa', 'Datang sebagian': '#9a4d00;background:#ffe7cf', 'Sudah datang': '#14602f;background:#dff3e5', 'Dibatalkan': '#5a6b78;background:#e9edf1'};
  var S = {d: null, muat: false, selesai: false, f: {status: '', jenis: '', ppbj: [], vendor: [], telat: false, selisih: false, q: '', dari: '', sampai: ''}, cq: null, susun: 'barang', buka: {}};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function n(v) { v = Number(v) || 0; return (Math.round(v * 1000) / 1000).toLocaleString('id-ID'); }
  function rp(v) { return v == null ? '' : Math.round(Number(v) || 0).toLocaleString('id-ID'); }
  function fT(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function p2(v) { return ('0' + v).slice(-2); }
  function $(i) { return document.getElementById(i); }
  var css = false;
  function gaya() {
    if (css) return; css = true;
    var st = document.createElement('style');
    st.textContent = '.pnt-b{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}' +
      '.pnt-t{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;color:#a82424;background:#fde4e4;margin-top:3px;white-space:nowrap}' +
      '.pnt-k{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.pnt-k>div{flex:1 1 120px;border:1px solid var(--line,#d6dbe3);border-radius:10px;padding:8px 10px;background:var(--card,#fff)}' +
      '.pnt-k b{display:block;font-size:20px;line-height:1.2}.pnt-k span{font-size:12px;opacity:.75}' +
      '.pnt-f{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:8px 0}.pnt-f label{display:block;font-size:12px;opacity:.75;margin:0 0 2px}' +
      '.pnt-kb{position:relative;flex:1 1 260px;min-width:220px}.pnt-kbx{display:flex;flex-wrap:wrap;gap:4px;align-items:center;border:1px solid var(--line,#c9d1db);border-radius:8px;padding:4px 6px;background:var(--card,#fff)}' +
      '.pnt-kbx input{flex:1 1 90px;min-width:80px;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;margin:0!important;padding:5px 2px!important;height:auto!important}' +
      '.pnt-ch{display:inline-flex;align-items:center;gap:5px;max-width:100%;font-size:12px;font-weight:600;padding:3px 4px 3px 8px;border-radius:999px;background:#e1effa;color:#17588f}.pnt-ch i{font-style:normal;cursor:pointer;font-size:14px;line-height:1;padding:0 4px;border-radius:999px}.pnt-ch i:hover{background:rgba(23,88,143,.18)}' +
      '.pnt-dd{position:absolute;z-index:40;left:0;right:0;top:calc(100% + 2px);max-height:280px;overflow:auto;background:var(--card,#fff);border:1px solid var(--line,#c9d1db);border-radius:8px;box-shadow:0 8px 22px rgba(0,0,0,.18)}' +
      '.pnt-op{display:block;padding:7px 10px;cursor:pointer;font-size:13px;border-bottom:1px solid rgba(0,0,0,.05)}.pnt-op:hover,.pnt-op.on{background:rgba(23,88,143,.09)}.pnt-op small{display:block;opacity:.75;font-size:11.5px;margin-top:1px}.pnt-op em{font-style:normal;font-weight:700;color:#8a5a00}.pnt-op .ok{font-weight:600;color:#14602f}.pnt-no{padding:9px 10px;font-size:12.5px;opacity:.75}' +
      '.pnt-h{margin:14px 0 4px;font-size:15px}.pnt-h small{font-weight:400;opacity:.75;margin-left:6px}' +
      '.pnt-tb small{display:block;opacity:.75;font-size:11px;line-height:1.35}.pnt-tb td.nm,.pnt-tb th.nm{text-align:right}' +
      '.pnt-j{display:inline-block;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;margin-left:5px;vertical-align:1px;color:#4a5b69;background:#e9edf1}.pnt-j.b{color:#17588f;background:#e1effa}' +
      '.pnt-tb small.pnt-nm{display:block;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.pnt-tb tr.pnt-g{cursor:pointer}.pnt-tb tr.pnt-d td{background:rgba(23,88,143,.05)}';
    document.head.appendChild(st);
  }
  /** T206: status dalam data tetap "Sudah datang"; yang tampil "Datang lengkap". */
  function lbl(st) { return st === 'Sudah datang' ? 'Datang lengkap' : st; }
  function badge(st) { return '<span class="pnt-b" style="color:' + (WR[st] || '#333;background:#eee') + '">' + esc(lbl(st)) + '</span>'; }
  function selisihTeks(x) { return x.selisihRab ? 'Dipesan ' + n(x.dipesan) + ' dari RAB ' + n(x.rab) : ''; }
  function selisih(x) { return x.selisihRab ? '<small class="pnt-sel">' + esc(selisihTeks(x)) + '</small>' : ''; }
  function selisihGab(g) { var a = g.rows.filter(function (x) { return x.selisihRab; }); if (!a.length) return ''; return g.rows.length === 1 ? selisih(a[0]) : '<small class="pnt-sel">Ada selisih RAB di ' + a.length + ' PPBJ</small>'; }
  /** Nama proyek ditampilkan hanya bila lebih dari sekadar kata "PPBJ buffer stock" (PPBJ buffer sudah diberi penanda Buffer). */
  function namaProyek(x) { var k = String(x.ket || '').trim(); if (!k) return ''; if (x.jenis === 'Buffer' && /^ppbj\s+buffer(\s+st[oa]c?k)?$/i.test(k)) return ''; return k; }
  function ppbjSel(x) { var nm = namaProyek(x); return '<b>' + esc(x.ppbj) + '</b><span class="pnt-j' + (x.jenis === 'Buffer' ? ' b' : '') + '">' + esc(x.jenis) + '</span>' + (nm ? '<small class="pnt-nm" title="' + esc(nm) + '">' + esc(nm) + '</small>' : ''); }
  function ppbjRingkas(g) {
    if (g.rows.length === 1) return ppbjSel(g.rows[0]);
    var semua = g.rows.map(function (x) { var nm = namaProyek(x); return x.ppbj + ' (' + x.jenis + ')' + (nm ? ' - ' + nm : ''); }).join('\n'), a = g.ppbj.slice(0, 2).map(function (v) { return '<b>' + esc(v) + '</b>'; }).join(', ');
    return '<span title="' + esc(semua) + '"><b>' + g.rows.length + ' PPBJ</b><small>' + a.replace(/<\/?b>/g, '') + (g.ppbj.length > 2 ? ', +' + (g.ppbj.length - 2) + ' lainnya' : '') + '</small></span>';
  }
  function telat(x) { return x.terlambat ? '<span class="pnt-t">Terlambat ' + x.umur + ' hari</span>' : (x.umur != null ? '<small>umur ' + x.umur + ' hari</small>' : ''); }

  /* ---------- data ---------- */
  function semua() { return (S.d && S.d.rows) || []; }
  function cocok(x, abaikan) {
    var f = S.f;
    if (f.jenis && x.jenis !== f.jenis) return false;
    if (f.ppbj.length && f.ppbj.indexOf(x.ppbj) < 0) return false;
    if (f.vendor.length && !(x.vendor || []).some(function (v) { return f.vendor.indexOf(v) >= 0; })) return false;
    if (f.dari && !(x.acuan && x.acuan >= f.dari)) return false;
    if (f.sampai && !(x.acuan && x.acuan <= f.sampai)) return false;
    if (f.q && !cariSet().has(x)) return false;
    if (!abaikan) { if (f.status && x.status !== f.status) return false; if (f.telat && !x.terlambat) return false; if (f.selisih && !x.selisihRab) return false; }
    return true;
  }
  /** Pencarian pintar (mesin CARI bersama: toleran salah ketik, spasi, singkatan). Hasil disimpan selama kata cari dan data sama. */
  function teksBaris(x) { return x.kode + ' ' + x.nama + ' ' + x.ppbj + ' ' + (x.ket || '') + ' ' + x.jenis + ' ' + (x.po || []).join(' ') + ' ' + (x.vendor || []).join(' '); }
  function cariSet() {
    var q = S.f.q, rows = semua(), c = S.cq;
    if (c && c.q === q && c.d === S.d && c.n === rows.length) return c.set;
    var hasil;
    try { hasil = root.CARI && root.CARI.saring ? root.CARI.saring(rows, q, teksBaris, rows.length + 1).hasil : null; } catch (e) { hasil = null; }
    if (!hasil) { var tk = String(q).toLowerCase().split(/\s+/).filter(Boolean); hasil = rows.filter(function (x) { var t = teksBaris(x).toLowerCase(); return tk.every(function (k) { return t.indexOf(k) >= 0; }); }); }
    S.cq = {q: q, d: S.d, n: rows.length, set: new Set(hasil)};
    return S.cq.set;
  }
  function dasar() { return semua().filter(function (x) { return cocok(x, true); }); }
  function tersaring() { return semua().filter(function (x) { return cocok(x, false); }); }
  function ringkas(rows) {
    var c = {}, t = 0, dipesan = 0, datang = 0;
    ST.forEach(function (s) { c[s] = 0; });
    rows.forEach(function (x) { c[x.status] = (c[x.status] || 0) + 1; if (x.terlambat) t++; if (x.status === 'Sudah dipesan' || x.status === 'Datang sebagian' || x.status === 'Sudah datang') { dipesan++; if (x.status === 'Sudah datang') datang++; } });
    return {c: c, telat: t, total: rows.length, dipesan: dipesan, datang: datang, pct: dipesan ? Math.round(datang * 100 / dipesan) : null};
  }
  function uniq(a) { var o = []; a.forEach(function (v) { if (v && o.indexOf(v) < 0) o.push(v); }); return o; }
  function gabung(rows) {
    var by = {}, ord = [];
    rows.forEach(function (x) {
      var g = by[x.kode]; if (!g) { g = by[x.kode] = {kode: x.kode, nama: x.nama, satuan: x.satuan, rows: [], rab: 0, dipesan: 0, datang: 0, sisa: 0, po: [], vendor: [], ppbj: [], tglPo: '', tglDatang: '', terlambat: false, umur: null, harga: null, noTerima: []}; ord.push(x.kode); }
      g.rows.push(x); g.rab += x.rab; g.dipesan += x.dipesan; g.datang += x.datang; g.sisa += x.sisa;
      g.po = g.po.concat(x.po || []); g.vendor = g.vendor.concat(x.vendor || []); g.ppbj.push(x.ppbj); g.noTerima = g.noTerima.concat(x.noTerima || []);
      if (x.tglPo && (!g.tglPo || x.tglPo < g.tglPo)) g.tglPo = x.tglPo;
      if (x.tglDatang > g.tglDatang) g.tglDatang = x.tglDatang;
      if (x.terlambat) g.terlambat = true;
      if (x.umur != null && (g.umur == null || x.umur > g.umur)) g.umur = x.umur;
      if (x.harga != null && g.harga == null) g.harga = x.harga;
    });
    return ord.map(function (k) {
      var g = by[k], s = {}; g.rows.forEach(function (x) { s[x.status] = 1; });
      var ks = Object.keys(s);
      g.status = ks.length === 1 ? ks[0] : (g.datang > 0 ? 'Datang sebagian' : (s['Sudah dipesan'] ? 'Sudah dipesan' : (s['Belum dipesan'] ? 'Belum dipesan' : ks[0])));
      g.po = uniq(g.po); g.vendor = uniq(g.vendor); g.ppbj = uniq(g.ppbj); g.noTerima = uniq(g.noTerima);
      g.rab = Math.round(g.rab * 1000) / 1000; g.dipesan = Math.round(g.dipesan * 1000) / 1000; g.datang = Math.round(g.datang * 1000) / 1000; g.sisa = Math.round(g.sisa * 1000) / 1000;
      return g;
    }).sort(function (a, b) { return ST.indexOf(a.status) - ST.indexOf(b.status) || (b.terlambat ? 1 : 0) - (a.terlambat ? 1 : 0) || String(a.nama || a.kode).localeCompare(String(b.nama || b.kode)); });
  }
  /** Kelompok untuk tampilan dan unduhan. barang = menurut status, ppbj = per PPBJ, vendor = per vendor. */
  function kelompok(rows, mode) {
    var out = [], idx = {};
    function ambil(kunci, judul, sub) { if (!idx[kunci]) { idx[kunci] = {judul: judul, sub: sub || '', rows: []}; out.push(idx[kunci]); } return idx[kunci]; }
    if (mode === 'ppbj') {
      var meta = {}; ((S.d && S.d.ppbj) || []).forEach(function (p) { meta[p.ppbj] = p; });
      rows.forEach(function (x) { var m = meta[x.ppbj] || {}; ambil(x.ppbj, 'PPBJ ' + x.ppbj + (x.ket ? ' - ' + x.ket : ''), x.jenis + (m.status && m.status !== 'Aktif' ? ', ' + m.status : '')).rows.push(x); });
      out.forEach(function (g) { g.rows.sort(function (a, b) { return ST.indexOf(a.status) - ST.indexOf(b.status) || String(a.nama || a.kode).localeCompare(String(b.nama || b.kode)); }); });
    } else if (mode === 'vendor') {
      rows.forEach(function (x) { var v = (x.vendor || []).join(' / ') || '(belum ada vendor)'; ambil(v, v, '').rows.push(x); });
      out.sort(function (a, b) { var ax = a.judul.charAt(0) === '(' ? 1 : 0, bx = b.judul.charAt(0) === '(' ? 1 : 0; return ax - bx || a.judul.localeCompare(b.judul); });
      out.forEach(function (g) { g.rows.sort(function (a, b) { return ST.indexOf(a.status) - ST.indexOf(b.status) || a.ppbj.localeCompare(b.ppbj) || String(a.nama || a.kode).localeCompare(String(b.nama || b.kode)); }); });
    } else {
      ST.forEach(function (s) { ambil(s, STL[s], ''); });
      rows.forEach(function (x) { idx[x.status].rows.push(x); });
      out = out.filter(function (g) { return g.rows.length; });
      out.forEach(function (g) { g.rows.sort(function (a, b) { return (b.terlambat ? 1 : 0) - (a.terlambat ? 1 : 0) || a.ppbj.localeCompare(b.ppbj) || String(a.nama || a.kode).localeCompare(String(b.nama || b.kode)); }); });
    }
    return out;
  }
  function ringkasGrup(g) { var r = ringkas(g.rows), a = []; ST.forEach(function (s) { if (r.c[s]) a.push(r.c[s] + ' ' + lbl(s).toLowerCase()); }); if (r.telat) a.push(r.telat + ' terlambat'); return g.rows.length + ' barang: ' + a.join(', '); }
  function teksFilter() {
    var f = S.f, a = [];
    if (f.jenis) a.push('Jenis ' + f.jenis);
    if (f.status) a.push('Status ' + STL[f.status]);
    if (f.telat) a.push('Terlambat saja');
    if (f.selisih) a.push('Ada selisih RAB saja');
    if (f.ppbj.length) a.push('PPBJ ' + f.ppbj.join(', '));
    if (f.vendor.length) a.push('Vendor ' + f.vendor.join(', '));
    if (f.dari || f.sampai) a.push('Periode ' + (fT(f.dari) || '...') + ' s/d ' + (fT(f.sampai) || '...') + ' (tanggal PO / order)');
    if (f.q) a.push('Cari "' + f.q + '"');
    if (S.selesai) a.push('termasuk PPBJ Selesai');
    return a.length ? a.join('; ') : 'Semua (tanpa filter)';
  }
  var SUSUNAN = {barang: 'Per barang (gabungan semua PPBJ); unduhan dikelompokkan menurut status', ppbj: 'Per PPBJ', vendor: 'Per vendor'};

  /* ---------- tampilan ---------- */
  function selOpt(v, t, pilih) { return '<option value="' + esc(v) + '"' + (pilih === v ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  /* ---------- kotak pilih yang bisa diketik (pilih beberapa, pencarian pintar) ---------- */
  var BELUM = {'Belum dipesan': 1, 'Sudah dipesan': 1, 'Datang sebagian': 1};
  function opsiPpbj() {
    var cnt = {}; semua().forEach(function (x) { if (BELUM[x.status]) cnt[x.ppbj] = (cnt[x.ppbj] || 0) + 1; });
    return S.d.ppbj.map(function (p) { var nm = namaProyek(p), n0 = cnt[p.ppbj] || 0;
      return {v: p.ppbj, t: p.ppbj + ' ' + p.jenis + ' ' + (p.ket || ''), n: n0, h: '<b>' + esc(p.ppbj) + '</b><span class="pnt-j' + (p.jenis === 'Buffer' ? ' b' : '') + '">' + esc(p.jenis) + '</span><small>' + (nm ? esc(nm) + ' &middot; ' : '') + (n0 ? '<em>' + n0 + ' belum datang</em>' : '<span class="ok">semua sudah datang</span>') + '</small>'};
    }).sort(function (a, b) { return b.n - a.n || a.v.localeCompare(b.v); });
  }
  function opsiVendor() {
    var cnt = {}, all = {}; semua().forEach(function (x) { (x.vendor || []).forEach(function (v) { all[v] = 1; if (BELUM[x.status]) cnt[v] = (cnt[v] || 0) + 1; }); });
    return Object.keys(all).map(function (v) { var n0 = cnt[v] || 0; return {v: v, t: v, n: n0, h: '<b>' + esc(v) + '</b><small>' + (n0 ? '<em>' + n0 + ' belum datang</em>' : '<span class="ok">semua sudah datang</span>') + '</small>'}; }).sort(function (a, b) { return b.n - a.n || a.v.localeCompare(b.v); });
  }
  function cocokOpsi(opsi, q) {
    if (!String(q).trim()) return opsi;
    var hasil = null; try { hasil = root.CARI && root.CARI.saring ? root.CARI.saring(opsi, q, function (o) { return o.t; }, 60).hasil : null; } catch (e) { hasil = null; }
    if (hasil) return hasil;
    var tk = String(q).toLowerCase().split(/\s+/).filter(Boolean); return opsi.filter(function (o) { var t = o.t.toLowerCase(); return tk.every(function (k) { return t.indexOf(k) >= 0; }); });
  }
  /** o: {el, label, ph, opsi: fn()->[{v,t,h}], get: fn()->[nilai], set: fn([nilai]), ganti: fn()} */
  function kombo(o) {
    var q = '', buka = false, sel = 0, OP = o.opsi(), tahan = false;
    function daftar() { var dipilih = o.get(); return cocokOpsi(OP.filter(function (x) { return dipilih.indexOf(x.v) < 0; }), q); }
    function dd() {
      var d = o.el.querySelector('.pnt-dd'); if (!d) return;
      if (!buka) { d.style.display = 'none'; return; }
      var L = daftar(); if (sel >= L.length) sel = Math.max(0, L.length - 1);
      d.innerHTML = L.length ? L.slice(0, 40).map(function (x, i) { return '<div class="pnt-op' + (i === sel ? ' on' : '') + '" data-v="' + esc(x.v) + '">' + x.h + '</div>'; }).join('') + (L.length > 40 ? '<div class="pnt-no">+' + (L.length - 40) + ' lagi, ketik untuk mempersempit</div>' : '') : '<div class="pnt-no">' + (q ? 'Tidak ada yang cocok dengan "' + esc(q) + '".' : 'Semua sudah dipilih.') + '</div>';
      d.style.display = 'block';
    }
    function pilih(v) { var a = o.get().slice(); if (a.indexOf(v) < 0) a.push(v); o.set(a); q = ''; sel = 0; gambar(true); o.ganti(); }
    function hapus(v) { o.set(o.get().filter(function (z) { return z !== v; })); gambar(true); o.ganti(); }
    function gambar(fokus) {
      var ps = o.get();
      o.el.innerHTML = '<label>' + esc(o.label) + '</label><div class="pnt-kbx">' + ps.map(function (v) { return '<span class="pnt-ch" title="' + esc(v) + '">' + esc(v) + '<i data-x="' + esc(v) + '" title="Hapus">&times;</i></span>'; }).join('') + '<input autocomplete="off" placeholder="' + esc(ps.length ? 'Tambah...' : o.ph) + '" value="' + esc(q) + '"></div><div class="pnt-dd" style="display:none"></div>';
      var inp = o.el.querySelector('input');
      inp.onfocus = function () { if (tahan) return; buka = true; dd(); };
      inp.onclick = function () { buka = true; dd(); };
      inp.onblur = function () { buka = false; dd(); };
      inp.oninput = function () { q = inp.value; sel = 0; buka = true; dd(); };
      inp.onkeydown = function (e) {
        var L = daftar();
        if (e.key === 'ArrowDown') { e.preventDefault(); buka = true; sel = Math.min(sel + 1, Math.max(0, Math.min(L.length, 40) - 1)); dd(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); dd(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (L[sel]) pilih(L[sel].v); }
        else if (e.key === 'Escape') { buka = false; dd(); }
        else if (e.key === 'Backspace' && !inp.value && ps.length) hapus(ps[ps.length - 1]);
      };
      o.el.querySelector('.pnt-dd').onmousedown = function (e) { e.preventDefault(); var t = e.target.closest ? e.target.closest('.pnt-op') : null; if (t) pilih(t.getAttribute('data-v')); };
      o.el.querySelectorAll('i[data-x]').forEach(function (i) { i.onmousedown = function (e) { e.preventDefault(); hapus(i.getAttribute('data-x')); }; });
      if (fokus) { tahan = true; inp.focus(); tahan = false; buka = false; dd(); }   // fokus kembali ke kotak, tetapi daftar tidak menutupi tombol di bawahnya sampai diklik/diketik
    }
    gambar(false);
  }
  function kartu() {
    gaya();
    return '<div class="card" id="pntCard"><b>Pantau order: barang yang sudah dipesan, sudah datang, dan belum datang</b>' +
      '<div class="note">Gabungan PPBJ buffer dan PPBJ proyek. Status memakai perhitungan yang sama dengan tab Proyek dan Buffer Paket. Hanya admin yang melihat nomor PO, vendor, dan harga. Datang hanya terbaca bila penerimaan dicatat di kartu Penerimaan atau data Mutasi/Flow History Accurate sudah diunggah.</div>' +
      '<div id="pntIsi"></div></div>';
  }
  function isi() {
    var box = $('pntIsi'); if (!box) return;
    if (!S.d) {
      box.innerHTML = '<div class="bar"><button class="primary" id="pntMuat"' + (S.muat ? ' disabled' : '') + '>' + (S.muat ? 'Memuat...' : 'Tampilkan pantau order') + '</button></div>';
      if ($('pntMuat')) $('pntMuat').onclick = function () { muat(); };
      return;
    }
    var D = S.d, f = S.f;
    var adaP = {}, adaV = {}; D.ppbj.forEach(function (p) { adaP[p.ppbj] = 1; }); D.rows.forEach(function (x) { (x.vendor || []).forEach(function (v) { adaV[v] = 1; }); });
    f.ppbj = f.ppbj.filter(function (v) { return adaP[v]; }); f.vendor = f.vendor.filter(function (v) { return adaV[v]; });   // pilihan yang tidak ada lagi di data baru dibuang
    box.innerHTML = '<div class="pnt-f">' +
      '<div><label>Jenis</label><select id="pntJ">' + selOpt('', 'Semua (Buffer + Proyek)', f.jenis) + selOpt('Buffer', 'Buffer', f.jenis) + selOpt('Proyek', 'Proyek', f.jenis) + '</select></div>' +
      '<div class="pnt-kb" id="pntP"></div><div class="pnt-kb" id="pntV"></div>' +
      '<div><label>Dari tanggal PO / order</label><input type="date" id="pntD" value="' + esc(f.dari) + '"></div>' +
      '<div><label>Sampai</label><input type="date" id="pntS" value="' + esc(f.sampai) + '"></div>' +
      '<div style="flex:1 1 220px"><label>Cari (boleh salah ketik)</label><input id="pntQ" placeholder="Kode, nama barang, PPBJ, PO, vendor" value="' + esc(f.q) + '"></div>' +
      '<div><label>Susunan tampilan dan unduhan</label><select id="pntU">' + Object.keys(SUSUNAN).map(function (k) { return selOpt(k, SUSUNAN[k], S.susun); }).join('') + '</select></div></div>' +
      '<div class="bar"><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="pntSel"' + (S.selesai ? ' checked' : '') + '> Termasuk PPBJ yang sudah Selesai</label>' +
      '<button id="pntRef">Muat ulang data</button><button id="pntPdf" class="primary">Unduh PDF</button><button id="pntXls">Unduh Excel</button></div>' +
      '<div id="pntHasil"></div><div class="note">Dibuat ' + esc(D.dibuat) + '. Terlambat = sudah dipesan, belum datang seluruhnya, dan lebih dari ' + D.terlambatHari + ' hari sejak tanggal PO (batas bisa diubah di sheet Pengaturan, baris "Batas Hari Order Terlambat"). Barang tanpa tanggal PO tidak diberi umur.</div>';
    var set = function (id, fn) { var e = $(id); if (e) e.onchange = function () { fn(e); hasil(); }; };
    set('pntJ', function (e) { f.jenis = e.value; });
    kombo({el: $('pntP'), label: 'PPBJ (bisa pilih beberapa; ketik nomor atau nama proyek)', ph: 'Semua PPBJ. Ketik untuk mencari...', opsi: opsiPpbj, get: function () { return f.ppbj; }, set: function (a) { f.ppbj = a; }, ganti: hasil});
    kombo({el: $('pntV'), label: 'Vendor (bisa pilih beberapa)', ph: 'Semua vendor. Ketik untuk mencari...', opsi: opsiVendor, get: function () { return f.vendor; }, set: function (a) { f.vendor = a; }, ganti: hasil});
    set('pntD', function (e) { f.dari = e.value; }); set('pntS', function (e) { f.sampai = e.value; }); set('pntU', function (e) { S.susun = e.value; });
    if ($('pntQ')) $('pntQ').oninput = function () { f.q = this.value; hasil(); };
    if ($('pntSel')) $('pntSel').onchange = function () { S.selesai = this.checked; muat(); };
    if ($('pntRef')) $('pntRef').onclick = function () { muat(); };
    if ($('pntPdf')) $('pntPdf').onclick = function () { unduhPdf(this); };
    if ($('pntXls')) $('pntXls').onclick = function () { unduhExcel(this); };
    hasil();
  }
  function tabelBaris(rows, kolPpbj) {
    return '<div class="tw"><table class="pnt-tb"><thead><tr><th>Barang</th><th>Status</th><th class="nm">Diminta</th><th class="nm">Dipesan</th><th class="nm">Datang</th><th class="nm">Sisa</th>' + (kolPpbj ? '<th>PPBJ</th>' : '') + '<th>PO / vendor</th><th>Tgl PO</th><th>Tgl datang</th><th class="nm">Harga satuan</th></tr></thead><tbody>' + rows.map(function (x) { return barisHtml(x, kolPpbj, false); }).join('') + '</tbody></table></div>';
  }
  function barisHtml(x, kolPpbj, det) {
    return '<tr' + (det ? ' class="pnt-d"' : '') + '><td data-l="Barang"><b>' + esc(x.nama || x.kode) + '</b><small>' + esc(x.kode) + (x.satuan ? ' &middot; ' + esc(x.satuan) : '') + '</small></td>' +
      '<td data-l="Status">' + badge(x.status) + (x.label && x.manual ? '<small>' + esc(x.label) + ' (manual)</small>' : '') + selisih(x) + '<br>' + telat(x) + '</td>' +
      '<td class="nm" data-l="Diminta">' + n(x.rab) + '</td><td class="nm" data-l="Dipesan">' + n(x.dipesan) + '</td><td class="nm" data-l="Datang">' + n(x.datang) + '</td><td class="nm" data-l="Sisa">' + n(x.sisa) + '</td>' +
      (kolPpbj ? '<td data-l="PPBJ">' + ppbjSel(x) + '</td>' : '') +
      '<td data-l="PO / vendor">' + (x.po.length ? esc(x.po.join(', ')) : '-') + '<small>' + esc((x.vendor || []).join(', ')) + '</small></td>' +
      '<td data-l="Tgl PO">' + (fT(x.tglPo) || '-') + '</td><td data-l="Tgl datang">' + (fT(x.tglDatang) || '-') + (x.noTerima && x.noTerima.length ? '<small>' + esc(x.noTerima.join(', ')) + '</small>' : '') + '</td>' +
      '<td class="nm" data-l="Harga satuan">' + (x.harga != null ? rp(x.harga) : '-') + '</td></tr>';
  }
  function tabelGabung(G) {
    return '<div class="tw"><table class="pnt-tb"><thead><tr><th>Barang</th><th>Status</th><th class="nm">Diminta</th><th class="nm">Dipesan</th><th class="nm">Datang</th><th class="nm">Sisa</th><th>PPBJ</th><th>PO / vendor</th><th>Tgl PO</th><th>Tgl datang</th><th class="nm">Harga satuan</th></tr></thead><tbody>' + G.map(function (g) {
      var op = !!S.buka[g.kode];
      return '<tr class="pnt-g" data-pk="' + esc(g.kode) + '"><td data-l="Barang"><b>' + esc(g.nama || g.kode) + '</b><small>' + esc(g.kode) + (g.satuan ? ' &middot; ' + esc(g.satuan) : '') + ' &middot; <a href="#" data-pk2="' + esc(g.kode) + '">' + (op ? 'Tutup rincian' : 'Rincian per PPBJ (' + g.rows.length + ')') + '</a></small></td>' +
        '<td data-l="Status">' + badge(g.status) + selisihGab(g) + '<br>' + telat(g) + '</td><td class="nm" data-l="Diminta">' + n(g.rab) + '</td><td class="nm" data-l="Dipesan">' + n(g.dipesan) + '</td><td class="nm" data-l="Datang">' + n(g.datang) + '</td><td class="nm" data-l="Sisa">' + n(g.sisa) + '</td>' +
        '<td data-l="PPBJ">' + ppbjRingkas(g) + '</td><td data-l="PO / vendor">' + (g.po.length ? esc(g.po.join(', ')) : '-') + '<small>' + esc(g.vendor.join(', ')) + '</small></td>' +
        '<td data-l="Tgl PO">' + (fT(g.tglPo) || '-') + '</td><td data-l="Tgl datang">' + (fT(g.tglDatang) || '-') + (g.noTerima.length ? '<small>' + esc(g.noTerima.slice(0, 4).join(', ')) + '</small>' : '') + '</td><td class="nm" data-l="Harga satuan">' + (g.harga != null ? rp(g.harga) : '-') + '</td></tr>' +
        (op ? g.rows.map(function (x) { return barisHtml(x, true, true); }).join('') : '');
    }).join('') + '</tbody></table></div>';
  }
  function hasil() {
    var box = $('pntHasil'); if (!box) return;
    var f = S.f, base = dasar(), rb = ringkas(base), L = tersaring(), r = ringkas(L);
    var chips = [['', 'Semua (' + rb.total + ')']].concat(ST.filter(function (s) { return s !== 'Dibatalkan' || rb.c[s] > 0; }).map(function (s) { return [s, STL[s] + ' (' + rb.c[s] + ')']; }));
    var h = '<div class="tabs">' + chips.map(function (c) { return '<button data-pst="' + esc(c[0]) + '" class="' + (f.status === c[0] ? 'on' : '') + '">' + esc(c[1]) + '</button>'; }).join('') +
      '<button data-ptl="1" class="' + (f.telat ? 'on' : '') + '">Terlambat (' + rb.telat + ')</button>' +
      '<button data-psl="1" class="' + (f.selisih ? 'on' : '') + '">Ada selisih RAB (' + base.filter(function (x) { return x.selisihRab; }).length + ')</button></div>';
    h += '<div class="pnt-k"><div><b>' + r.total + '</b><span>Barang tampil (per PPBJ)</span></div><div><b>' + r.c['Belum dipesan'] + '</b><span>Belum dipesan</span></div><div><b>' + r.c['Sudah dipesan'] + '</b><span>Sudah dipesan, belum datang</span></div><div><b>' + r.c['Datang sebagian'] + '</b><span>Datang sebagian</span></div><div><b>' + r.c['Sudah datang'] + '</b><span>Datang lengkap</span></div><div><b style="color:' + (r.telat ? '#a82424' : 'inherit') + '">' + r.telat + '</b><span>Terlambat (&gt; ' + (S.d ? S.d.terlambatHari : 14) + ' hari)</span></div>' +
      '<div><b>' + (r.pct == null ? '-' : r.pct + '%') + '</b><span>Datang lengkap ' + r.datang + ' dari ' + r.dipesan + ' barang yang sudah dipesan</span></div></div>';
    if (!L.length) h += '<div class="note">Tidak ada barang yang cocok dengan filter ini.</div>';
    else if (S.susun === 'barang') h += '<div class="note">Barang yang sama di beberapa PPBJ digabung. Klik "Rincian per PPBJ" untuk melihat tiap PPBJ.</div>' + tabelGabung(gabung(L));
    else h += kelompok(L, S.susun).map(function (g) { return '<h4 class="pnt-h">' + esc(g.judul) + '<small>' + esc(g.sub ? g.sub + ' &middot; ' : '') + esc(ringkasGrup(g)) + '</small></h4>' + tabelBaris(g.rows, S.susun === 'vendor'); }).join('');
    box.innerHTML = h;
    box.querySelectorAll('[data-pst]').forEach(function (b) { b.onclick = function () { f.status = b.getAttribute('data-pst'); hasil(); }; });
    box.querySelectorAll('[data-ptl]').forEach(function (b) { b.onclick = function () { f.telat = !f.telat; hasil(); }; });
    box.querySelectorAll('[data-psl]').forEach(function (b) { b.onclick = function () { f.selisih = !f.selisih; hasil(); }; });
    box.querySelectorAll('[data-pk2]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var k = a.getAttribute('data-pk2'); S.buka[k] = !S.buka[k]; hasil(); }; });
  }
  function muat() {
    S.muat = true; isi();
    return root.api({action: 'adminPantauOrderList', selesai: S.selesai}).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.msg) || 'Gagal memuat pantau order.');
      S.d = r; S.muat = false; isi();
    }).catch(function (e) { S.muat = false; isi(); root.toast('Pantau order gagal dimuat: ' + (e && e.message ? e.message : e), true); });
  }
  function bind() { if (!$('pntCard')) return; isi(); }

  /* ---------- unduhan ---------- */
  function stamp() { var d = new Date(); return {t: d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()), j: p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes())}; }
  function jumlahTeks(L) { var r = ringkas(L); return 'Barang ' + r.total + ' (per PPBJ): belum dipesan ' + r.c['Belum dipesan'] + ', sudah dipesan ' + r.c['Sudah dipesan'] + ', datang sebagian ' + r.c['Datang sebagian'] + ', datang lengkap ' + r.c['Sudah datang'] + ', terlambat ' + r.telat + (r.pct == null ? '' : '. Datang lengkap ' + r.datang + ' dari ' + r.dipesan + ' barang yang sudah dipesan (' + r.pct + '%)'); }
  function barisXls(L) {
    var out = []; kelompok(L, S.susun).forEach(function (g) { g.rows.forEach(function (x) { out.push([g.judul, x.ppbj, x.ket || '', x.jenis, x.kode, x.nama, x.satuan, x.rab, x.dipesan, x.datang, x.sisa, lbl(x.status), x.terlambat ? 'Ya' : '', x.umur == null ? '' : x.umur, (x.po || []).join(', '), (x.vendor || []).join(', '), x.harga == null ? '' : x.harga, fT(x.tglPo), fT(x.tglDatang), (x.noTerima || []).join(', '), x.label || '', selisihTeks(x)]); }); });
    return out;
  }
  function unduhExcel(btn) {
    var L = tersaring(); if (!L.length) { root.toast('Tidak ada barang untuk diunduh.', true); return; }
    var st = stamp(), nama = 'pantau_order_' + st.t + '.xlsx';
    var H = ['Kelompok', 'PPBJ', 'Nama proyek', 'Jenis', 'Kode Barang', 'Nama Barang', 'Satuan', 'Diminta', 'Dipesan', 'Datang', 'Sisa belum datang', 'Status', 'Terlambat', 'Umur (hari)', 'No PO', 'Vendor', 'Harga satuan', 'Tgl PO', 'Tgl datang', 'No penerimaan', 'Keterangan', 'Selisih RAB'];
    var lembar = [{n: 'Pantau order', rows: [H].concat(barisXls(L))}, {n: 'Ringkasan', rows: [['Pantau order barang'], ['Dibuat', st.j], ['Filter', teksFilter()], ['Susunan', SUSUNAN[S.susun]], ['Ringkasan', jumlahTeks(L)], ['Batas terlambat', 'lebih dari ' + S.d.terlambatHari + ' hari sejak tanggal PO']]},
      {n: 'Keterangan', rows: [['Keterangan'], ['Status', 'Belum dipesan / Sudah dipesan (belum datang) / Datang sebagian / Datang lengkap / Dibatalkan.'], ['Datang lengkap', 'Semua yang dipesan sudah datang. Bila jumlah dipesan beda dengan kebutuhan (RAB), dicatat di kolom Selisih RAB, tidak dianggap terlambat.'], ['Datang', 'Dari catatan penerimaan gudang dan data Accurate. Barang yang datang tetapi belum dicatat tampil belum datang.'], ['Terlambat', 'Sudah dipesan, belum datang seluruhnya, dan lebih dari batas hari sejak tanggal PO. Tanpa tanggal PO tidak diberi umur.'], ['Harga satuan', 'Dari data PO Accurate atau Pembelian aplikasi. Kosong bila tidak ada.'], ['Sisa belum datang', 'Jumlah yang masih ditunggu: kebutuhan atau jumlah pesanan (yang lebih besar) dikurangi yang sudah datang.']]}];
    btn.disabled = true; root.toast('Menyusun Excel pantau order...');
    var selesai = function () { btn.disabled = false; };
    root.bfBuatXlsx(lembar).then(function (u) { root.bfSimpanBerkas(u, nama, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); root.toast('Excel pantau order siap: ' + L.length + ' barang.'); }).catch(function (e) {
      var polos = lembar.map(function (l, i) { return {n: l.n, rows: l.rows, w: i === 0 ? [34, 18, 34, 8, 22, 40, 8, 9, 9, 9, 12, 16, 10, 10, 26, 26, 12, 11, 11, 20, 30, 24] : [22, 120]}; });
      if (root.unduhBanyak && root.unduhBanyak(nama, polos)) root.toast('Excel siap tanpa gaya header (' + L.length + ' barang): ' + (e && e.message ? e.message : e)); else root.toast('Excel gagal dibuat: ' + (e && e.message ? e.message : e), true);
    }).then(selesai, selesai);
  }
  function unduhPdf(btn) {
    var L = tersaring(); if (!L.length) { root.toast('Tidak ada barang untuk diunduh.', true); return; }
    var st = stamp(), nama = 'pantau_order_' + st.t + '.pdf', G = kelompok(L, S.susun), tl = S.d.terlambatHari;
    btn.disabled = true; root.toast('Menyusun PDF pantau order...');
    root.bfMuatPdfLib().then(function (Lb) {
      return Lb.PDFDocument.create().then(function (doc) { return Promise.all([doc.embedFont(Lb.StandardFonts.Helvetica), doc.embedFont(Lb.StandardFonts.HelveticaBold)]).then(function (F) {
        var f = F[0], fb = F[1], W = 841.89, H = 595.28, M = 32, rgb = Lb.rgb, pages = [], page, y, am = root.bfAman;
        var kol = [['Barang', 150, 0], ['Status', 64, 0], ['Diminta', 34, 1], ['Dipesan', 34, 1], ['Datang', 34, 1], ['Sisa', 34, 1], ['PPBJ', 84, 0], ['No PO', 100, 0], ['Vendor', 92, 0], ['Tgl PO', 46, 0], ['Tgl datang', 54, 0], ['Harga sat.', 44, 1]], X = [M];
        kol.forEach(function (c, i) { X.push(X[i] + c[1]); });
        function baru() { page = doc.addPage([W, H]); pages.push(page); y = H - M; }
        function tx(t, x, yy, font, sz, col) { page.drawText(am(t), {x: x, y: yy, size: sz, font: font, color: col || rgb(0, 0, 0)}); }
        function lb(t, font, sz) { return font.widthOfTextAtSize(am(t), sz); }
        function bungkus(t, font, sz, w, maks) { var o = [], cur = ''; am(t).split(/\s+/).forEach(function (k) { if (!k) return; while (font.widthOfTextAtSize(k, sz) > w && k.length > 1) { var j = k.length - 1; while (j > 1 && font.widthOfTextAtSize(k.slice(0, j), sz) > w) j--; if (cur) { o.push(cur); cur = ''; } o.push(k.slice(0, j)); k = k.slice(j); } var c = cur ? cur + ' ' + k : k; if (font.widthOfTextAtSize(c, sz) > w && cur) { o.push(cur); cur = k; } else cur = c; }); if (cur) o.push(cur); if (!o.length) o = ['']; if (maks && o.length > maks) { o = o.slice(0, maks); o[maks - 1] = o[maks - 1].replace(/.{0,2}$/, '') + '..'; } return o; }
        function kepala() { var yy = y; page.drawRectangle({x: M, y: yy - 12, width: W - 2 * M, height: 14, color: rgb(0.1, 0.35, 0.56)}); kol.forEach(function (c, i) { var w = lb(c[0], fb, 7.5); tx(c[0], c[2] ? X[i + 1] - 3 - w : X[i] + 3, yy - 8.5, fb, 7.5, rgb(1, 1, 1)); }); y -= 16; }
        function warna(s) { return s === 'Sudah datang' ? rgb(0.08, 0.38, 0.18) : s === 'Datang sebagian' ? rgb(0.6, 0.3, 0) : s === 'Belum dipesan' ? rgb(0.54, 0.35, 0) : s === 'Dibatalkan' ? rgb(0.35, 0.4, 0.45) : rgb(0.09, 0.35, 0.56); }
        baru();
        tx('Pantau Order Barang', M, y - 12, fb, 15); y -= 20;
        tx('PT Sarana Catur Tirta Kelola - Gudang  |  Dibuat ' + st.j, M, y - 8, f, 8.5, rgb(0.3, 0.3, 0.3)); y -= 14;
        [['Filter: ' + teksFilter()], ['Susunan: ' + SUSUNAN[S.susun]], [jumlahTeks(L)], ['Terlambat = sudah dipesan, belum datang seluruhnya, dan lebih dari ' + tl + ' hari sejak tanggal PO. Datang hanya terbaca dari penerimaan yang dicatat gudang atau data Accurate.']].forEach(function (a) { bungkus(a[0], f, 8, W - 2 * M).forEach(function (ln) { tx(ln, M, y - 8, f, 8); y -= 10; }); });
        y -= 4;
        G.forEach(function (g) {
          if (y < M + 70) baru();
          page.drawRectangle({x: M, y: y - 14, width: W - 2 * M, height: 16, color: rgb(0.9, 0.93, 0.96)});
          tx(bungkus(g.judul, fb, 9, 430, 1)[0], M + 4, y - 9, fb, 9); var rt = bungkus(ringkasGrup(g), f, 7.5, 330, 1)[0]; tx(rt, W - M - 4 - lb(rt, f, 7.5), y - 9, f, 7.5, rgb(0.25, 0.25, 0.25)); y -= 20;
          kepala();
          g.rows.forEach(function (x) {
            var c = [], tglD = fT(x.tglDatang) || '-';
            c.push(bungkus(x.nama || x.kode, f, 7.5, kol[0][1] - 6, 3).concat([x.kode]));
            c.push([lbl(x.status)].concat(x.terlambat ? ['Terlambat ' + x.umur + ' hr'] : (x.umur != null ? ['umur ' + x.umur + ' hr'] : [])));
            var nDasar = c[1].length; if (x.selisihRab) c[1].push('Dipesan ' + n(x.dipesan), 'dari RAB ' + n(x.rab));
            c.push([n(x.rab)]); c.push([n(x.dipesan)]); c.push([n(x.datang)]); c.push([n(x.sisa)]);
            var nmP = namaProyek(x); c.push(bungkus(x.ppbj, f, 7.5, kol[6][1] - 6, 1).concat(bungkus(x.jenis + (nmP ? ' - ' + nmP : ''), f, 6.5, kol[6][1] - 6, 2))); c.push(bungkus((x.po || []).join(', ') || '-', f, 7.5, kol[7][1] - 6, 3)); c.push(bungkus((x.vendor || []).join(', ') || '-', f, 7.5, kol[8][1] - 6, 3));
            c.push([fT(x.tglPo) || '-']); c.push([tglD].concat(x.noTerima && x.noTerima.length ? bungkus(x.noTerima.join(', '), f, 6.5, kol[10][1] - 6, 2) : [])); c.push([x.harga != null ? rp(x.harga) : '-']);
            var tinggi = Math.max.apply(null, c.map(function (a) { return a.length; })) * 9.5 + 4;
            if (y - tinggi < M + 14) { baru(); kepala(); }
            c.forEach(function (a, i) {
              a.forEach(function (ln, j) {
                var uk = 7.5, font = f, col = rgb(0, 0, 0);
                if (i === 0 && j === a.length - 1) { col = rgb(0.4, 0.4, 0.4); uk = 6.5; }
                if (i === 1) { font = j === 0 ? fb : f; col = j === 0 ? warna(x.status) : (x.terlambat ? rgb(0.66, 0.14, 0.14) : rgb(0.4, 0.4, 0.4)); if (j > 0 && x.terlambat) font = fb; if (j > 0) uk = 6.8; if (j >= nDasar) { font = f; col = rgb(0.4, 0.4, 0.4); uk = 6.5; } }
                if (i === 10 && j > 0) { uk = 6.5; col = rgb(0.4, 0.4, 0.4); }
                if (i === 6 && j > 0) { uk = 6.5; col = rgb(0.4, 0.4, 0.4); }
                var yy = y - 8 - j * 9.5, w = lb(ln, font, uk);
                tx(ln, kol[i][2] ? X[i + 1] - 3 - w : X[i] + 3, yy, font, uk, col);
              });
            });
            y -= tinggi; page.drawLine({start: {x: M, y: y + 1}, end: {x: W - M, y: y + 1}, thickness: 0.4, color: rgb(0.85, 0.87, 0.9)});
          });
          y -= 8;
        });
        pages.forEach(function (pg, i) { var t = 'Halaman ' + (i + 1) + ' dari ' + pages.length, w = lb(t, f, 7.5); pg.drawText(am(t), {x: W - M - w, y: 16, size: 7.5, font: f, color: rgb(0.4, 0.4, 0.4)}); });
        return doc.save();
      }); });
    }).then(function (bytes) { root.bfSimpanBerkas(bytes, nama, 'application/pdf'); root.toast('PDF pantau order siap: ' + L.length + ' barang.'); })
      .catch(function (e) { root.toast('PDF gagal dibuat: ' + (e && e.message ? e.message : e), true); }).then(function () { btn.disabled = false; });
  }

  root.PNT = {kartu: kartu, bind: bind, muat: muat, S: S, _: {tersaring: tersaring, gabung: gabung, kelompok: kelompok, ringkas: ringkas, teksFilter: teksFilter, isi: isi, hasil: hasil}};
})(window);
