/* Tambahan 202: RI jasa / barang non-persediaan masuk BAST. Dasarnya buku besar akun CIP 1155.003 (Excel "Rincian Buku Besar" dari Purchasing:
   RI, IA, PRT) dan laporan Accurate "Receive Item Detail" (Excel). Dibaca di peramban (kolom dicari lewat judul / pola isi, bukan posisi),
   dikirim ke server, lalu RI yang PPBJ-nya ketemu masuk ke BAST PPBJ-nya. RI tanpa PPBJ ditentukan admin satu per satu.
   Bagian murni (bacaBukuBesar, bacaRi) bisa diuji di Node. Bergantung (tampilan): mutasi-acc.js (MC.bacaXlsx, muatJSZip), bast.js (kartu dipasang di tab BAST). */
(function (root) {
  'use strict';
  var BRI = {};
  var NOMOR = /^(RI|IA|PRT)\.\d{2,4}\.\d+\.\d+$/i;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function rp(n) { var v = Math.round(Number(n) || 0), neg = v < 0; v = Math.abs(v); return (neg ? '-' : '') + 'Rp ' + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function p2(n) { return ('0' + n).slice(-2); }
  function tglIso(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return v.getFullYear() + '-' + p2(v.getMonth() + 1) + '-' + p2(v.getDate());
    if (typeof v === 'number') { if (!(v > 20000 && v < 80000)) return ''; var d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
    var s = String(v).trim(), m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return m[0];
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); if (m) return m[3] + '-' + p2(Number(m[2])) + '-' + p2(Number(m[1])); return '';
  }
  function angka(v) { if (typeof v === 'number') return v; var s = String(v == null ? '' : v).trim(); if (!s) return 0; if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = Number(s); return isFinite(n) ? n : 0; }
  function str(v) { return v == null ? '' : String(v).trim(); }
  function kolJudul(rows, fn) { for (var i = 0; i < Math.min(rows.length, 30); i++) { var r = rows[i] || [], h = {}, ada = 0; for (var j = 0; j < r.length; j++) { var k = fn(str(r[j])); if (k && h[k] === undefined) { h[k] = j; ada++; } } if (ada >= 3) return {baris: i, kol: h}; } return null; }

  /** rows (hasil bacaXlsx) buku besar -> {baris:[{no,tgl,ket,deb,kre,done,per,aset,ako}], nRi, nIa, nPrt} atau {err}. */
  BRI.bacaBukuBesar = function (rows) {
    var hit = {}, tot = 0, nomorKol = -1, j, i;
    rows.forEach(function (r) { (r || []).forEach(function (c, ci) { if (typeof c === 'string' && NOMOR.test(c.trim())) { hit[ci] = (hit[ci] || 0) + 1; tot++; } }); });
    Object.keys(hit).forEach(function (k) { if (nomorKol < 0 || hit[k] > hit[nomorKol]) nomorKol = Number(k); });
    if (nomorKol < 0) return {err: 'Nomor RI / IA tidak ditemukan. Pastikan ini berkas buku besar akun CIP dari Purchasing.'};
    var J = kolJudul(rows, function (s) { s = s.toUpperCase(); return s === 'STATUS' ? 'st' : s === 'PERBAIKAN' ? 'per' : s === 'ASET' ? 'aset' : s === 'AKOMODASI' ? 'ako' : ''; }), K = J ? J.kol : {};
    var out = [], nRi = 0, nIa = 0, nPrt = 0;
    rows.forEach(function (r) {
      r = r || []; var no = str(r[nomorKol]); if (!NOMOR.test(no)) return;
      var tgl = '', ket = '', nums = [], ketKol = -1;
      for (j = 0; j < nomorKol; j++) if (!tgl) tgl = tglIso(r[j]);
      for (j = nomorKol + 1; j < r.length; j++) {
        var c = r[j]; if (c == null || c === '') continue;
        if (ketKol < 0 && typeof c === 'string' && c.length > 3 && !/^(done|√)$/i.test(c.trim()) && isNaN(Number(c.replace(/,/g, '')))) { ketKol = j; ket = c.replace(/\r/g, '').trim(); continue; }
        if (ketKol >= 0 && typeof c === 'number' && (K.st === undefined || j < K.st)) nums.push(c);
      }
      var st = K.st !== undefined ? str(r[K.st]).toLowerCase() : '';
      var tanda = function (k) { return K[k] !== undefined && str(r[K[k]]) !== ''; };
      var up = no.slice(0, no.indexOf('.')).toUpperCase(); if (up === 'RI') nRi++; else if (up === 'IA') nIa++; else nPrt++;
      out.push({no: no, tgl: tgl, ket: ket, deb: nums[0] || 0, kre: nums[1] || 0, done: st === 'done', per: tanda('per'), aset: tanda('aset'), ako: tanda('ako')});
    });
    if (!out.length) return {err: 'Tidak ada baris RI / IA terbaca.'};
    return {baris: out, nRi: nRi, nIa: nIa, nPrt: nPrt, adaStatus: !!J};
  };

  /** rows laporan "Receive Item Detail" -> {ri:[{no,kode,nama,qty,satuan,po,tgl,total}]} atau {err}. */
  BRI.bacaRi = function (rows) {
    var J = kolJudul(rows, function (s) {
      if (/^Code#?$/i.test(s)) return 'kode'; if (/^Item\s*Name$/i.test(s)) return 'nama'; if (/^Quantity$/i.test(s)) return 'qty'; if (/^Unit$/i.test(s)) return 'sat';
      if (/^Number$/i.test(s)) return 'no'; if (/^Date$/i.test(s)) return 'tgl'; if (/Purchase\s*Order/i.test(s)) return 'po'; if (/^Total\s*Price$/i.test(s)) return 'total'; return '';
    });
    if (!J || J.kol.no === undefined) return {err: 'Judul kolom Receive Item tidak ditemukan (Code#, Item Name, Number, Date, Number Purchase Order, Total Price).'};
    var K = J.kol, out = [];
    for (var i = J.baris + 1; i < rows.length; i++) {
      var r = rows[i] || [], no = str(r[K.no]); if (!/^RI\.\d{2,4}\.\d+\.\d+$/i.test(no)) continue;
      out.push({no: no, kode: K.kode !== undefined ? str(r[K.kode]) : '', nama: K.nama !== undefined ? str(r[K.nama]) : '', qty: K.qty !== undefined ? angka(r[K.qty]) : 0, satuan: K.sat !== undefined ? str(r[K.sat]) : '',
        po: K.po !== undefined ? str(r[K.po]) : '', tgl: K.tgl !== undefined ? tglIso(r[K.tgl]) : '', total: K.total !== undefined ? angka(r[K.total]) : 0});
    }
    if (!out.length) return {err: 'Tidak ada nomor RI terbaca di berkas ini.'};
    return {ri: out};
  };

  /* ---------------- tampilan ---------------- */
  var S = {pil: {}, saran: {}}, box, api, toast, muatInduk, ambilBast;
  function MCx() { return root.MACM || root.MC || null; }
  function bacaExcel(file) {
    var M = MCx(); if (!M || !M.bacaXlsx) return Promise.reject(new Error('Pembaca Excel belum termuat. Muat ulang halaman (Ctrl+F5).'));
    return Promise.all([M.muatJSZip(), file.arrayBuffer ? file.arrayBuffer() : new Response(file).arrayBuffer()]).then(function (a) { return M.bacaXlsx(a[0], a[1]); });
  }
  function gaya() {
    if (document.getElementById('briGaya')) return; var s = document.createElement('style'); s.id = 'briGaya';
    s.textContent = '.bri-sum{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.bri-sum div{background:var(--bg2,#f3f6fa);border-radius:8px;padding:6px 10px;min-width:84px}.bri-sum b{display:block;font-size:1.15em}.bri-sum span{font-size:.78em;opacity:.75}' +
      '.bri-tb{width:100%;border-collapse:collapse;font-size:.85em}.bri-tb th,.bri-tb td{border-bottom:1px solid rgba(128,128,128,.25);padding:4px 6px;text-align:left;vertical-align:top}.bri-tb .nm{text-align:right;white-space:nowrap}' +
      '.bri-wrap{max-height:420px;overflow:auto;margin-top:6px}.bri-tb select,.bri-tb input{max-width:240px;width:100%}.bri-cb{position:relative}.bri-cb input{box-sizing:border-box}.bri-dd{position:fixed;z-index:9999;background:var(--card,#fff);color:inherit;border:1px solid rgba(128,128,128,.5);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.25);max-height:300px;overflow:auto;font-size:.9em}.bri-dd div{padding:6px 10px;cursor:pointer;border-bottom:1px solid rgba(128,128,128,.2)}.bri-dd div.on,.bri-dd div:hover{background:rgba(30,110,200,.15)}.bri-dd small{opacity:.7;display:block}.bri-dd .kh{cursor:default;opacity:.65;font-size:.8em;background:rgba(128,128,128,.12)}.bri-pil[hidden]{display:none}.bri-dd>div>b+small,.bri-dd small{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.bri-dd .tt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.bri-pil{display:flex;gap:6px;align-items:center}.bri-pil span{flex:1;font-weight:600}.bri-pil button{padding:2px 8px}.bri-warn{background:#fff4d6;color:#5a4300;border-radius:8px;padding:6px 10px;margin:6px 0;font-size:.88em}';
    document.head.appendChild(s);
  }
  BRI.pasang = function (kotak, o) { box = kotak; api = o.api; toast = o.toast; muatInduk = o.muat; ambilBast = o.bast; S.pil = {}; gaya(); muat(o.pesan); };
  function selesai(m) { if (muatInduk) muatInduk(m); else muat(m); }
  function muat(pesan) {
    if (!box) return; tutupDd(); box.innerHTML = '<div class="card"><b>RI jasa / barang non-persediaan</b><div class="note">Memuat...</div></div>';
    api({action: 'adminBastRiList'}).then(function (r) { if (!r.ok) { box.innerHTML = '<div class="card">' + esc(r.msg || 'Gagal memuat.') + '</div>'; return; } S.d = r; gambar(pesan); }).catch(function () { box.innerHTML = '<div class="card">Gagal memuat daftar RI.</div>'; });
  }
  function kotakAngka(n, t) { return '<div><b>' + n + '</b><span>' + t + '</span></div>'; }
  function gambar(pesan) {
    var d = S.d, h = '<div class="card"><h3 style="margin:0">RI jasa / barang non-persediaan</h3>' +
      '<div class="note">Dasarnya buku besar akun CIP, dari Purchasing atau langsung dari Accurate (RI, IA, PRT). RI yang dibukukan ke CIP masuk ke BAST sesuai PPBJ-nya; yang berstatus <b>done</b> dianggap sudah di BAST dan dilewati. Nilai RI diambil dari buku besar. Unggah ulang kapan saja: nilai yang berubah ikut diperbarui.</div>';
    if (d.ada) h += '<div class="bri-sum">' + kotakAngka(d.nRiBb, 'RI di buku besar') + kotakAngka(d.done, 'RI done (sudah di BAST)') + kotakAngka(d.sudah, 'RI sudah ada di BAST') + kotakAngka(d.nSiap, 'RI siap masuk') + kotakAngka(d.nTanpa, 'RI tanpa PPBJ') + (d.lewati ? kotakAngka(d.lewati, 'RI dilewati') : '') + (d.nPrt ? kotakAngka(d.nPrt, 'Retur (PRT)') : '') + '</div>';
    else h += '<div class="bri-warn">Buku besar CIP belum diunggah.</div>';
    if (d.nIaTanpa) h += '<div class="bri-warn"><b>' + d.nIaTanpa + ' IA</b> ada di buku besar tetapi belum ada di data IA sistem (belum diunggah laporan IA-nya): ' + esc(d.iaTanpa.slice(0, 8).join(', ')) + (d.nIaTanpa > 8 ? ', ...' : '') + '</div>';
    if (d.ada && !d.nRiLaporan) h += '<div class="note">Laporan Receive Item belum diunggah: PPBJ hanya dicari dari keterangan buku besar dan rantai Accurate. Unggah laporannya agar PPBJ juga dicari lewat No PO.</div>';
    h += '<div class="fr" style="gap:6px;flex-wrap:wrap"><input type="file" id="briFB" accept=".xlsx" hidden><button class="sv" id="briUB">Unggah buku besar CIP (Excel)</button>' +
      '<input type="file" id="briFR" accept=".xlsx" hidden><button id="briUR">Unggah laporan Receive Item (Excel)</button>' +
      (d.nSiap ? '<button class="sv" id="briDraf">Masukkan ' + d.nSiap + ' RI ke BAST (lihat dulu)</button>' : '') + '</div><div class="note" id="briInfo">' + (pesan ? esc(pesan) : '') + '</div><div id="briHasil"></div></div>';
    if (d.nTanpa) h += kartuTanpa(d);
    if (d.lewatList && d.lewatList.length) h += '<div class="card"><details><summary><b>RI yang dilewati (' + d.lewatList.length + ')</b></summary><div class="bri-wrap"><table class="bri-tb"><tbody>' +
      d.lewatList.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.tgl) + '</td><td>' + esc(x.ket) + '</td><td class="nm">' + rp(x.nilai) + '</td><td><button data-kembali="' + esc(x.no) + '">Kembalikan</button></td></tr>'; }).join('') + '</tbody></table></div></details></div>';
    if (d.siap && d.siap.length) h += '<div class="card"><details><summary><b>RI yang PPBJ-nya sudah ketemu (' + d.nSiap + ')</b></summary><div class="note">Kolom "Asal PPBJ" menunjukkan dari mana nomor PPBJ ditentukan.</div><div class="bri-wrap"><table class="bri-tb"><thead><tr><th>No RI</th><th>Tanggal</th><th>PPBJ</th><th>Asal PPBJ</th><th class="nm">Nilai</th></tr></thead><tbody>' +
      d.siap.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.tgl) + '</td><td>' + esc(x.ppbj) + '</td><td>' + esc(x.sumber) + '</td><td class="nm">' + rp(x.nilai) + '</td></tr>'; }).join('') + '</tbody></table></div></details></div>';
    box.innerHTML = h; pasangAksi();
  }
  function kartuTanpa(d) {
    var h = '<div class="card"><h3 style="margin:0">RI tanpa PPBJ (' + d.nTanpa + ')</h3><div class="note">Nomor PPBJ tidak ketemu di keterangan, laporan Receive Item, maupun rantai Accurate. Pilih satu per satu: gabung ke BAST yang sudah ada, buat BAST baru per No PO / SPK, tentukan PPBJ sendiri, atau lewati. Menambah ke BAST yang sudah <b>diajukan</b> menandai BAST itu "ajukan ulang"; tidak ada yang diubah diam-diam.</div>' +
      '<div class="fr" style="gap:6px;flex-wrap:wrap"><button id="briUsul">Pakai semua usulan sistem</button><button class="sv" id="briSimpan">Lihat keputusan</button></div><div class="note" id="briInfo2"></div>' +
      '<div class="bri-wrap"><table class="bri-tb"><thead><tr><th>No RI</th><th>Tanggal</th><th>Keterangan / acuan</th><th class="nm">Nilai</th><th>Tujuan</th></tr></thead><tbody>';
    S.saran = {}; S.acuan = {};
    d.tanpa.forEach(function (x) {
      S.saran[x.no] = x.saran || null; S.acuan[x.no] = x.acuan || '';
      h += '<tr><td>' + esc(x.no) + (x.jenis === 'PRT' ? '<br><small>retur</small>' : '') + '</td><td>' + esc(x.tgl) + '</td><td>' + esc(x.ket) + (x.acuan ? '<br><small>Acuan: ' + esc(x.acuan) + '</small>' : '') + (x.sebagian ? '<br><small>Sebagian barang masuk CIP</small>' : '') + '</td><td class="nm">' + rp(x.nilai) + '</td><td>' +
        '<div class="bri-cb" data-no="' + esc(x.no) + '"><input data-cb="' + esc(x.no) + '" placeholder="Ketik: nomor BAST, nama, proyek, PPBJ" autocomplete="off" aria-label="Tujuan ' + esc(x.no) + '"><div class="bri-pil" hidden><span></span><button type="button" data-ganti="' + esc(x.no) + '">Ganti</button></div></div>' +
        '<input data-ppbj="' + esc(x.no) + '" placeholder="No PPBJ, mis. 013/PB/X/2025" style="display:none;margin-top:4px"></td></tr>';
    });
    return h + '</tbody></table></div></div>';
  }
  function pasangAksi() {
    var $ = function (s) { return box.querySelector(s); };
    $('#briUB').onclick = function () { $('#briFB').click(); }; $('#briUR').onclick = function () { $('#briFR').click(); };
    $('#briFB').onchange = function () { var f = this.files[0]; this.value = ''; if (f) unggahBb(f); };
    $('#briFR').onchange = function () { var f = this.files[0]; this.value = ''; if (f) unggahRi(f); };
    var dr = $('#briDraf'); if (dr) dr.onclick = function () { draf(dr); };
    var us = $('#briUsul'); if (us) us.onclick = function () { Object.keys(S.saran).forEach(function (no) { var sr = S.saran[no]; if (sr && !S.pil[no]) pilih(no, {v: sr.id, t: sr.nomor + ' - ' + sr.nama + (sr.aju ? ' (sudah diajukan)' : '')}); }); };
    var sm = $('#briSimpan'); if (sm) sm.onclick = function () { putus(sm); };
    pasangCari();
    [].forEach.call(box.querySelectorAll('button[data-kembali]'), function (b) { b.onclick = function () { b.disabled = true; api({action: 'adminBastRiPutus', putus: [{no: b.getAttribute('data-kembali'), tujuan: 'kembali'}], jalan: true}).then(function (r) { toast(r.msg || (r.ok ? 'Selesai.' : 'Gagal.'), !r.ok); selesai(r.msg); }); }; });
  }

  /* ---- kotak cari tujuan (pencarian pintar: CARI.saring, toleran salah ketik dan urutan kata) ---- */
  function daftarBast() { var L = ambilBast ? ambilBast() : null; if (!L || !L.length) L = (S.d && S.d.bast) || []; return L.map(function (b) { return {id: b.id, nomor: b.nomor || '', nama: b.nama || '', proyek: b.proyek || '', ppbj: b.ppbj || '', aju: !!b.aju}; }).sort(function (a, c) { return a.nomor < c.nomor ? 1 : a.nomor > c.nomor ? -1 : 0; }); }
  function saringPintar(L, q, teks, maks) {
    q = String(q || '').trim(); if (!q) return L.slice(0, maks);
    if (root.CARI && root.CARI.saring) return root.CARI.saring(L, q, teks, maks).hasil;
    var w = q.toLowerCase().split(/\s+/); return L.filter(function (x) { var t = teks(x).toLowerCase(); return w.every(function (k) { return t.indexOf(k) >= 0; }); }).slice(0, maks);
  }
  function pilihanUntuk(no, q) {
    var out = [], sr = S.saran[no], ac = S.acuan[no];
    if (sr && saringPintar([sr], q, function (x) { return x.nomor + ' ' + x.nama; }, 1).length) out.push({v: sr.id, t: sr.nomor + ' - ' + sr.nama + (sr.aju ? ' (sudah diajukan)' : ''), j: 'Usulan sistem', usul: 1});
    var kh = [{v: 'baru', t: 'BAST baru' + (ac ? ' per ' + ac : ''), j: 'Dibuat otomatis, nomor menyusul', k: 'baru bast baru buat ' + ac}, {v: 'ppbj', t: 'Tentukan PPBJ sendiri...', j: 'Ketik nomor PPBJ-nya', k: 'tentukan ppbj sendiri manual'}, {v: 'lewati', t: 'Lewati (tidak masuk BAST)', j: 'Bisa dikembalikan nanti', k: 'lewati tidak masuk bast skip'}];
    saringPintar(kh, q, function (x) { return x.k; }, 3).forEach(function (x) { out.push(x); });
    saringPintar(daftarBast(), q, function (b) { return b.nomor + ' ' + b.nama + ' ' + b.proyek + ' ' + b.ppbj; }, 8).forEach(function (b) {
      if (sr && b.id === sr.id) return;
      out.push({v: b.id, t: b.nomor + ' - ' + b.nama + (b.aju ? ' (sudah diajukan)' : ''), j: [b.proyek, b.ppbj ? 'PPBJ ' + b.ppbj : ''].filter(String).join(' · ')});
    });
    return out;
  }
  function pilih(no, p) {
    S.pil[no] = p; var kb = box.querySelector('.bri-cb[data-no="' + no + '"]'); if (!kb) return;
    var inp = kb.querySelector('input[data-cb]'), pil = kb.querySelector('.bri-pil'), pp = box.querySelector('input[data-ppbj="' + no + '"]');
    inp.hidden = true; inp.value = ''; pil.hidden = false; pil.querySelector('span').textContent = p.t;
    if (pp) { pp.style.display = p.v === 'ppbj' ? '' : 'none'; if (p.v === 'ppbj') pp.focus(); }
    tutupDd();
  }
  function ganti(no) {
    delete S.pil[no]; var kb = box.querySelector('.bri-cb[data-no="' + no + '"]'); if (!kb) return;
    var inp = kb.querySelector('input[data-cb]'); kb.querySelector('.bri-pil').hidden = true; inp.hidden = false; inp.focus();
    var pp = box.querySelector('input[data-ppbj="' + no + '"]'); if (pp) pp.style.display = 'none';
    bukaDd(no, inp);
  }
  var DD = null;
  function tutupDd() { if (DD) { if (DD.el.parentNode) DD.el.parentNode.removeChild(DD.el); DD = null; } }
  function bukaDd(no, inp) {
    var L = pilihanUntuk(no, inp.value);
    if (!DD || DD.no !== no) { tutupDd(); var el = document.createElement('div'); el.className = 'bri-dd'; el.setAttribute('role', 'listbox'); document.body.appendChild(el); DD = {el: el, no: no, i: 0, L: []}; }
    DD.L = L; DD.i = Math.min(DD.i, Math.max(0, L.length - 1));
    DD.el.innerHTML = (L.length ? '' : '<div class="kh">Tidak ada yang cocok. Coba kata lain.</div>') + L.map(function (x, k) { return '<div data-k="' + k + '" role="option"' + (k === DD.i ? ' class="on"' : '') + '><span class="tt">' + esc(x.t) + (x.usul ? ' <b>(usulan)</b>' : '') + '</span>' + (x.j ? '<small>' + esc(x.j) + '</small>' : '') + '</div>'; }).join('');
    var r = inp.getBoundingClientRect(), w = Math.max(r.width, 300), tinggi = Math.min(300, DD.el.scrollHeight + 4), bawah = window.innerHeight - r.bottom;
    DD.el.style.width = Math.min(w, window.innerWidth - 16) + 'px'; DD.el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
    DD.el.style.top = (bawah < tinggi + 8 && r.top > bawah ? Math.max(8, r.top - tinggi - 4) : r.bottom + 2) + 'px';
    [].forEach.call(DD.el.querySelectorAll('[data-k]'), function (d) { d.onmousedown = function (e) { e.preventDefault(); var x = DD.L[Number(d.getAttribute('data-k'))]; if (x) pilih(no, {v: x.v, t: x.t}); }; });
  }
  function susulDd() { if (!DD) return; var inp = box && box.querySelector('input[data-cb="' + DD.no + '"]'); if (inp && !inp.hidden) bukaDd(DD.no, inp); else tutupDd(); }
  if (typeof window !== 'undefined') { window.addEventListener('scroll', susulDd, true); window.addEventListener('resize', susulDd); }
  function pasangCari() {
    [].forEach.call(box.querySelectorAll('input[data-cb]'), function (inp) {
      var no = inp.getAttribute('data-cb');
      inp.onfocus = function () { if (DD) DD.i = 0; bukaDd(no, inp); };
      inp.oninput = function () { if (DD) DD.i = 0; bukaDd(no, inp); };
      inp.onblur = function () { setTimeout(function () { if (DD && DD.no === no && document.activeElement !== inp) tutupDd(); }, 120); };
      inp.onkeydown = function (e) {
        if (!DD || DD.no !== no) { if (e.key === 'ArrowDown') bukaDd(no, inp); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); DD.i = Math.min(DD.L.length - 1, DD.i + 1); bukaDd(no, inp); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); DD.i = Math.max(0, DD.i - 1); bukaDd(no, inp); }
        else if (e.key === 'Enter') { e.preventDefault(); var x = DD.L[DD.i]; if (x) pilih(no, {v: x.v, t: x.t}); }
        else if (e.key === 'Escape') tutupDd();
      };
    });
    [].forEach.call(box.querySelectorAll('button[data-ganti]'), function (b) { b.onclick = function () { ganti(b.getAttribute('data-ganti')); }; });
  }
  function info(t) { var e = box.querySelector('#briInfo'); if (e) e.textContent = t; }
  function unggahBb(file) {
    info('Membaca buku besar...');
    bacaExcel(file).then(function (rows) {
      var c = root.CIPB ? root.CIPB.baca(rows) : null;   // T240: berkas langsung dari Accurate (sama dengan tab Data Accurate); berkas Purchasing memakai pembaca lama
      if (c && !c.err && !c.beda) {
        info(c.baris.length + ' transaksi terbaca. Menyimpan...');
        return api({action: 'adminCipImpor', akun: c.akun, dari: c.dari, sampai: c.sampai, awal: c.awal, akhir: c.akhir, adaStatus: c.adaStatus, baris: c.baris}).then(function (r) { toast(r.msg || (r.ok ? 'Tersimpan.' : 'Gagal.'), !r.ok); selesai(r.msg); });
      }
      var o = BRI.bacaBukuBesar(rows); if (o.err) { info(''); toast(o.err, true); return; }
      info(o.nRi + ' RI, ' + o.nIa + ' IA, ' + o.nPrt + ' retur terbaca. Menyimpan...' + (o.adaStatus ? '' : ' (kolom STATUS tidak ditemukan: tanda done yang sudah tersimpan dipertahankan)'));
      return api({action: 'adminBastBbImpor', baris: o.baris, adaStatus: o.adaStatus}).then(function (r) { toast(r.msg || (r.ok ? 'Tersimpan.' : 'Gagal.'), !r.ok); selesai(r.msg); });
    }).catch(function (e) { info(''); toast('Excel gagal dibaca: ' + (e && e.message ? e.message : e), true); });
  }
  function unggahRi(file) {
    info('Membaca laporan Receive Item...');
    bacaExcel(file).then(function (rows) {
      var o = BRI.bacaRi(rows); if (o.err) { info(''); toast(o.err, true); return; }
      info(o.ri.length + ' baris Receive Item terbaca. Menyimpan...');
      return api({action: 'adminBastRiImpor', ri: o.ri}).then(function (r) { toast(r.msg || (r.ok ? 'Tersimpan.' : 'Gagal.'), !r.ok); selesai(r.msg); });
    }).catch(function (e) { info(''); toast('Excel gagal dibaca: ' + (e && e.message ? e.message : e), true); });
  }
  function ringkas(r) {
    var h = '<div class="bri-warn" style="background:#e8f3ff;color:#06355c">' + esc(r.msg || '') + '</div>';
    var baris = function (judul, L) { return L.length ? '<div class="note"><b>' + judul + '</b></div><div class="bri-wrap" style="max-height:220px"><table class="bri-tb"><tbody>' + L.map(function (b) { return '<tr><td>' + esc(b.nomor) + '</td><td>' + esc(b.nama) + (b.aju ? ' <b>(sudah diajukan: akan ditandai ajukan ulang)</b>' : '') + '</td><td class="nm">' + b.n + ' RI</td><td class="nm">' + rp(b.total) + '</td></tr>'; }).join('') + '</tbody></table></div>' : ''; };
    return h + baris('BAST baru', r.baru || []) + baris('BAST yang sudah ada (RI ditambahkan)', r.tambah || []) + (r.salah && r.salah.length ? '<div class="bri-warn">' + r.salah.length + ' keputusan tidak bisa diproses: ' + esc(r.salah.slice(0, 5).map(function (x) { return x.no + ' (' + (x.msg || x.alasan || '') + ')'; }).join('; ')) + '</div>' : '');
  }
  function draf(btn) {
    btn.disabled = true; info('Menyiapkan pratinjau...');
    api({action: 'adminBastRiDraf', jalan: false}).then(function (r) {
      btn.disabled = false; info('');
      if (!r.ok) { toast(r.msg || 'Gagal.', true); return; }
      var hs = box.querySelector('#briHasil'); hs.innerHTML = ringkas(r) + ((r.baru && r.baru.length) || (r.tambah && r.tambah.length) ? '<div class="fr" style="gap:6px"><button class="sv" id="briJalan">Jalankan</button><button id="briBatal">Batal</button></div>' : '');
      var j = hs.querySelector('#briJalan'); if (j) j.onclick = function () { j.disabled = true; api({action: 'adminBastRiDraf', jalan: true}).then(function (r2) { toast(r2.msg || (r2.ok ? 'Selesai.' : 'Gagal.'), !r2.ok); selesai(r2.msg); }); };
      var b = hs.querySelector('#briBatal'); if (b) b.onclick = function () { hs.innerHTML = ''; };
    }).catch(function () { btn.disabled = false; info(''); toast('Gagal menghubungi server.', true); });
  }
  function putus(btn) {
    var P = [], kosong = 0;
    Object.keys(S.saran).forEach(function (no) {
      var p = S.pil[no]; if (!p) { kosong++; return; }
      var o = {no: no, tujuan: p.v};
      if (p.v === 'ppbj') { var i = box.querySelector('input[data-ppbj="' + no + '"]'); o.ppbj = i ? i.value.trim() : ''; if (!o.ppbj) { kosong++; return; } }
      P.push(o);
    });
    if (!P.length) { toast('Belum ada RI yang dipilih tujuannya.', true); return; }
    btn.disabled = true; var e2 = box.querySelector('#briInfo2'); e2.textContent = 'Menyiapkan pratinjau...';
    api({action: 'adminBastRiPutus', putus: P, jalan: false}).then(function (r) {
      btn.disabled = false; e2.innerHTML = '';
      if (!r.ok) { toast(r.msg || 'Gagal.', true); return; }
      e2.innerHTML = ringkas(r) + (kosong ? '<div class="note">' + kosong + ' RI belum dipilih; tetap menunggu.</div>' : '') + '<div class="fr" style="gap:6px"><button class="sv" id="briJalan2">Jalankan ' + P.length + ' keputusan</button><button id="briBatal2">Batal</button></div>';
      e2.querySelector('#briBatal2').onclick = function () { e2.innerHTML = ''; };
      var j = e2.querySelector('#briJalan2'); j.onclick = function () { j.disabled = true; api({action: 'adminBastRiPutus', putus: P, jalan: true}).then(function (r2) { toast(r2.msg || (r2.ok ? 'Selesai.' : 'Gagal.'), !r2.ok); selesai(r2.msg); }); };
    }).catch(function () { btn.disabled = false; e2.textContent = ''; toast('Gagal menghubungi server.', true); });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = BRI; else root.BRI = BRI;
})(typeof window !== 'undefined' ? window : this);
