/* T240: BUKU BESAR CIP di tab Data Accurate. Berkas: Accurate > "Rincian Buku Besar" akun CIP (1155.003), Excel.
   Bagian murni CIPB.baca bisa diuji di Node (kolom dicari lewat judul, keterangan yang terpotong pergantian halaman disambung).
   Tampilan: CIPB.mount(el, api, toast). Server: DataAccurate.gs (adminCipImpor, adminCipRingkas, adminCipPilih, adminCipBastBaca). Tidak mengubah stok, IA, atau BAST. */
(function (root) {
  'use strict';
  var B = {};
  function t(v) { return v == null ? '' : String(v).replace(/\r/g, '').trim(); }
  function p2(n) { return ('0' + n).slice(-2); }
  var BLN = {jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agt: 8, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12};
  function iso(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return v.getFullYear() + '-' + p2(v.getMonth() + 1) + '-' + p2(v.getDate());
    if (typeof v === 'number') { if (!(v > 20000 && v < 80000)) return ''; var d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
    var s = t(v), m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return m[0];
    m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(s); if (m && BLN[m[2].toLowerCase()]) return m[3] + '-' + p2(BLN[m[2].toLowerCase()]) + '-' + p2(m[1]);
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); return m ? m[3] + '-' + p2(m[2]) + '-' + p2(m[1]) : '';
  }
  function angka(v) { if (typeof v === 'number') return v; var s = t(v); if (!s || s === '-') return 0; if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); var n = Number(s); return isFinite(n) ? n : 0; }
  var JUDUL = {'tanggal': 'tgl', 'tipe transaksi': 'tipe', 'no. trans #': 'no', 'no trans #': 'no', 'keterangan': 'ket', 'debit': 'deb', 'kredit': 'kre', 'saldo akhir': 'sal', 'nama proyek': 'pry', 'status': 'st', 'perbaikan': 'per', 'aset': 'aset', 'akomodasi': 'ako'};
  /** rows (bacaXlsx) -> {akun, dari, sampai, awal, akhir, beda, baris:[{no,tgl,tipe,ket,pry,deb,kre,...}], sambung, adaStatus, warn} atau {err}. */
  B.baca = function (rows) {
    var K = null, out = [], dari = '', sampai = '', awal = null, akhir = null, akun = '', aktif = true, lain = {}, sambung = 0, last = null, totalD = null, totalK = null;
    (rows || []).forEach(function (r) {
      r = r || []; var i, h = {}, n = 0;
      for (i = 0; i < r.length; i++) { var j = JUDUL[t(r[i]).toLowerCase().replace(/\s+/g, ' ')]; if (j && typeof r[i] === 'string' && h[j] === undefined) { h[j] = i; n++; } }
      if (h.tgl !== undefined && h.no !== undefined && h.deb !== undefined && h.kre !== undefined && n >= 5) { K = h; return; }
      var isi = r.map(t).filter(String), a = isi[0] || '';
      if (!dari) { var m = /Dari\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})\s+s\/d\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i.exec(a); if (m) { dari = iso(m[1]); sampai = iso(m[2]); } }
      if (!K) return;
      var ak = /^(\d{3,5}(?:\.\d+)*)\s*-\s*(.+)$/.exec(t(r[K.tgl])); if (ak && isi.length === 1) { aktif = /CIP|dalam penyelesaian|dalam pelaksanaan/i.test(ak[2]); if (aktif && !akun) akun = ak[0]; else if (!aktif) lain[ak[0]] = 1; last = null; return; }
      if (!aktif) return;
      var tg = iso(r[K.tgl]), no = t(r[K.no]), ket = t(r[K.ket]), pry = K.pry !== undefined ? t(r[K.pry]) : '';
      if (tg && no) {
        last = {no: no, tgl: tg, tipe: K.tipe !== undefined ? t(r[K.tipe]) : '', ket: ket, pry: pry, deb: angka(r[K.deb]), kre: angka(r[K.kre]), done: K.st !== undefined && /^done$/i.test(t(r[K.st])), per: K.per !== undefined && t(r[K.per]) !== '', aset: K.aset !== undefined && t(r[K.aset]) !== '', ako: K.ako !== undefined && t(r[K.ako]) !== ''};
        if (K.sal !== undefined && typeof r[K.sal] === 'number') akhir = r[K.sal];
        out.push(last); return;
      }
      if (tg && /^Saldo per/i.test(ket)) { if (awal == null && K.sal !== undefined) awal = angka(r[K.sal]); return; }
      if (last && !t(r[K.tgl]) && !no && (ket || pry)) { if (ket) last.ket = (last.ket + ' ' + ket).trim(); if (pry) last.pry = (last.pry + ' ' + pry).trim(); sambung++; return; }   // sambungan dari halaman sebelumnya
      if (!t(r[K.tgl]) && !no && !ket && typeof r[K.deb] === 'number' && typeof r[K.kre] === 'number') { totalD = r[K.deb]; totalK = r[K.kre]; }
    });
    if (!K) return {err: 'Judul kolom buku besar (Tanggal, No. Trans #, Keterangan, Debit, Kredit) tidak ditemukan.'};
    if (!out.length) return {err: Object.keys(lain).length ? 'Berkas ini bukan akun CIP: ' + Object.keys(lain).slice(0, 3).join('; ') + '.' : 'Tidak ada transaksi yang terbaca.'};
    var d = 0, k = 0, warn = []; out.forEach(function (x) { d += x.deb; k += x.kre; });
    var beda = awal != null && akhir != null ? Math.round((awal + d - k - akhir) * 100) / 100 : 0;
    if (totalD != null && Math.abs(totalD - d) > 1 || totalK != null && Math.abs(totalK - k) > 1) beda = beda || Math.round((d - k - (totalD - totalK)) * 100) / 100 || 1;
    if (Object.keys(lain).length) warn.push('Akun selain CIP dilewati: ' + Object.keys(lain).slice(0, 3).join('; ') + '.');
    return {akun: akun, dari: dari, sampai: sampai, awal: awal, akhir: akhir, deb: d, kre: k, beda: beda, baris: out, sambung: sambung, adaStatus: K.st !== undefined, warn: warn, nJurnal: out.filter(function (x) { return /^BMJ/i.test(x.no) && x.kre > 0; }).length};
  };
  /* ======================= TAMPILAN ======================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function ang(n) { var v = Math.round(Number(n) || 0), m = v < 0; return (m ? '-' : '') + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function rp(n) { var v = Math.round(Number(n) || 0); return (v < 0 ? '-' : '') + 'Rp ' + ang(Math.abs(v)); }
  function tg(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (s || '-'); }
  function lama(h) { return h == null ? '' : h < 1 ? 'hari ini' : h < 60 ? h + ' hari lalu' : Math.round(h / 30) + ' bulan lalu'; }
  var CSS = '.cp{--cp-ok:#14602f;--cp-bad:#a4211a;--cp-warn:#8a5200;--cp-hov:rgba(31,78,140,.08);font-family:"Barlow","Segoe UI",sans-serif}.cp button,.cp select,.cp input{font:inherit;font-size:14px}.cp .cp-tb button,.cp .cp-br{background-image:none;box-shadow:none;filter:none;transform:none;text-shadow:none;letter-spacing:0;animation:none}html[data-tema=gelap] .cp{--cp-ok:#7fd9a2;--cp-bad:#ffa79f;--cp-warn:#f0bf55;--cp-hov:rgba(143,193,240,.12)}.cp .cp-tb button:hover,.cp .cp-br:hover{transform:none;filter:none;box-shadow:none}' +
    '.cp-kp{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 18px;align-items:end;margin:4px 0 6px}.cp-kp .s{font-size:13px;color:var(--mut)}.cp-kp .s b{display:block;font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:34px;line-height:1.05;color:var(--ink);letter-spacing:.2px;font-variant-numeric:tabular-nums}.cp-kp .p{font-size:12.5px;color:var(--mut);text-align:right}' +
    '.cp-bt{display:flex;height:16px;border:1px solid var(--ink);margin:8px 0 6px;background:var(--card);overflow:hidden}.cp-bt i{display:block;min-width:2px}.cp-bt .a{background:var(--cp-ok)}.cp-bt .b{background:repeating-linear-gradient(135deg,var(--cp-warn) 0 5px,transparent 5px 9px)}.cp-bt .c{background:transparent}' +
    '.cp-kt{display:flex;gap:4px 18px;flex-wrap:wrap;font-size:12.5px;color:var(--mut)}.cp-kt span{white-space:nowrap}.cp-kt i{display:inline-block;width:11px;height:11px;border:1px solid var(--ink);margin-right:5px;vertical-align:-1px}.cp-kt .a i{background:var(--cp-ok)}.cp-kt .b i{background:repeating-linear-gradient(135deg,var(--cp-warn) 0 3px,transparent 3px 5px)}.cp-kt b{color:var(--ink);font-variant-numeric:tabular-nums}' +
    '.cp-tb{display:flex;gap:0;flex-wrap:wrap;margin:14px 0 10px;border-bottom:2px solid var(--ink)}.cp .cp-tb button{border:0;background-color:transparent;font-weight:500;color:var(--mut);padding:8px 14px 7px;cursor:pointer;border-radius:0;min-height:40px}.cp-tb button b{font-variant-numeric:tabular-nums}.cp .cp-tb button.on{background-color:var(--ink);color:var(--card)}.cp .cp-tb .un{margin-left:auto;color:var(--ink);text-decoration:underline;text-underline-offset:3px}' +
    '.cp-sr{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}.cp-sr input[type=search]{flex:1 1 220px;min-width:0}.cp-sr input,.cp-sr select{padding:7px 9px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:3px;box-sizing:border-box;min-height:38px}' +
    '.cp .cp-br{display:grid;grid-template-columns:minmax(0,1fr) 250px 150px;gap:4px 16px;padding:10px 0;border-bottom:1px solid var(--line);align-items:center;width:100%;text-align:left;background-color:transparent;font-weight:400;margin:0;border-left:0;border-right:0;border-top:0;color:var(--ink);cursor:pointer;border-radius:0}.cp .cp-br:hover{background-color:var(--cp-hov)}.cp-br .n{font-weight:600;overflow-wrap:anywhere;line-height:1.3}.cp-br small{display:block;font-weight:400;color:var(--mut);font-size:12.5px;margin-top:2px}.cp-br .u{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}' +
    '.cp-jl{display:grid;grid-template-columns:repeat(4,1fr);font-size:11.5px;color:var(--mut);text-align:center;position:relative}.cp-jl span{position:relative;padding-top:17px;line-height:1.15}.cp-jl span:before{content:"";position:absolute;top:0;left:50%;width:11px;height:11px;margin-left:-7px;border:1.5px solid var(--mut);background:var(--card);z-index:1}.cp-jl span:after{content:"";position:absolute;top:6px;right:50%;width:100%;border-top:1.5px dashed var(--line)}.cp-jl span:first-child:after{display:none}.cp-jl .y{color:var(--ink)}.cp-jl .y:before{background:var(--cp-ok);border-color:var(--cp-ok)}.cp-jl .y:after{border-top:1.5px solid var(--cp-ok)}.cp-jl .h{color:var(--cp-warn);font-weight:600}.cp-jl .h:before{border-color:var(--cp-warn);background:repeating-linear-gradient(135deg,var(--cp-warn) 0 2px,var(--card) 2px 4px)}.cp-jl .x{color:var(--cp-bad);font-weight:600}.cp-jl .x:before{border-color:var(--cp-bad);background:var(--card)}' +
    '.cp-rc{padding:4px 0 14px 14px;border-left:3px solid var(--ink);margin:0 0 6px;font-size:13.5px}.cp-rc dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:3px 14px;margin:0}.cp-rc dt{color:var(--mut)}.cp-rc dd{margin:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}' +
    '.cp-jr{border:1px solid var(--line);border-left:4px solid var(--cp-warn);padding:10px 12px;margin:0 0 10px;background:var(--card)}.cp-jr.sd{border-left-color:var(--cp-ok)}.cp-jr .k{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}.cp-jr .k b{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:21px;font-variant-numeric:tabular-nums}.cp-jr .k small,.cp-jr .t{color:var(--mut);font-size:12.5px}.cp-jr .t{margin:2px 0 8px;overflow-wrap:anywhere;color:var(--ink);font-size:13.5px}' +
    '.cp-us{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;padding:7px 0;border-top:1px dashed var(--line);cursor:pointer;align-items:start}.cp-us input{margin-top:3px;width:17px;height:17px}.cp-us small{color:var(--mut);display:block;font-size:12.5px}.cp-us .v{text-align:right;font-variant-numeric:tabular-nums;font-size:13px;white-space:nowrap}.cp-us .pas{color:var(--cp-ok);font-weight:600}' +
    '.cp-ak{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}.cp-ak .jm{font-size:13px;font-variant-numeric:tabular-nums;flex:1 1 180px}.cp-ak button,.cp-pl button{min-height:36px}' +
    '.cp h4{margin:16px 0 4px;font-size:15px}.cp-as{padding:9px 0;border-bottom:1px solid var(--line);font-size:13.5px}.cp-as .n{font-weight:600;overflow-wrap:anywhere}.cp-as .d{color:var(--mut);font-size:12.5px;margin-top:2px;overflow-wrap:anywhere}.cp-pl{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.cp-pl button[aria-pressed=true]{background:var(--ink);color:var(--card);border-color:var(--ink)}' +
    '.cp-bh{color:var(--cp-bad)}.cp-oke{color:var(--cp-ok)}.cp-lb{margin-top:10px}.cp-ks{padding:18px 0;color:var(--mut)}' +
    '@media(max-width:700px){.cp-kp{grid-template-columns:minmax(0,1fr)}.cp-kp .p{text-align:left}.cp-kp .s b{font-size:29px}.cp .cp-br{grid-template-columns:minmax(0,1fr) auto}.cp-br .jl{grid-column:1/-1;grid-row:2;margin-top:4px}.cp-tb{flex-wrap:nowrap;overflow-x:auto}.cp .cp-tb button{white-space:nowrap;padding:8px 11px 7px}.cp .cp-tb .un{margin-left:0}.cp-us{grid-template-columns:auto minmax(0,1fr)}.cp-us .v{grid-column:2;text-align:left;white-space:normal}.cp-rc dl{grid-template-columns:minmax(0,1fr)}.cp-rc dt{margin-top:5px}}';
  function gaya() { if (document.getElementById('cp-css')) return; var s = document.createElement('style'); s.id = 'cp-css'; s.textContent = B.kunciCss(CSS); document.head.appendChild(s); }
  /** Semua aturan dikurung #pane supaya menang atas gaya tombol bawaan tema (lama maupun baru); dipakai juga stok-accurate.js, material-standar.js, barang-tunggu.js. */
  B.kunciCss = function (css) {
    return css.replace(/(^|[{}])([^{}@]+)(?=\{)/g, function (m, a, sel) { return a + sel.split(',').map(function (x) { x = x.trim(); return !x ? x : /^html\b/.test(x) ? x.replace(/^(\S+)\s/, '$1 #pane ') : '#pane ' + x; }).join(','); });
  };
  /** Server versi lama belum mengenal aksi baru: beri tahu apa yang harus dipasang. */
  B.pesanLama = function (m) { return /Aksi tidak dikenal/i.test(m || '') ? 'Menunggu Code.gs dan DataAccurate.gs terbaru dipasang di Apps Script.' : (m || ''); };
  var SAR = [['belum', 'Belum dibukukan'], ['ia', 'Belum dibukukan, ada barang gudang'], ['nobast', 'Belum ada BAST di sistem'], ['beku', 'Lebih dari 60 hari tanpa jurnal'], ['sudah', 'Sudah dibukukan'], ['semua', 'Semua pekerjaan']];
  function lolos(o, f) { return f === 'semua' || (f === 'sudah' ? o.st === 'dibukukan' : o.st !== 'dibukukan' && (f === 'belum' || f === 'ia' && o.nIa > 0 || f === 'nobast' && !o.bast.length && !o.jur.length || f === 'beku' && !o.jur.length && o.umur > 60)); }
  /** Empat tahap satu pekerjaan: barang keluar, IA, BAST, dibukukan. y = selesai, h = sebagian, x = tertahan, '' = belum/tidak ada. */
  B.jalur = function (o) {
    var L = [];
    L.push([o.nBpb ? 'y' : '', o.nBpb ? o.nBpb + ' BPB' : 'tanpa BPB']);
    L.push(o.belumIa.length ? ['x', o.belumIa.length + ' belum IA'] : [o.nIa ? 'y' : '', o.nIa ? o.nIa + ' IA' : 'tanpa IA']);
    L.push(!o.bast.length ? [o.jur.length ? 'y' : 'x', o.jur.length ? 'BAST' : 'belum BAST'] : [o.diBast < o.nDok ? 'h' : 'y', o.diBast < o.nDok ? 'BAST ' + o.diBast + '/' + o.nDok : 'BAST']);
    L.push(o.st === 'dibukukan' ? ['y', 'dibukukan'] : o.st === 'sebagian' ? ['h', 'sebagian'] : ['', 'belum']);
    return L;
  };

  B.mount = function (el, api, toast) {
    gaya(); var S = {v: 'pek', q: '', f: 'belum', u: 'lama', buka: {}, pil: {}, tambah: {}, n: 40, cekSelesai: false}, D = null;
    el.innerHTML = '<div class="cp"><div class="note">Memuat Buku Besar CIP...</div></div>'; muat();
    function kot() { return el.isConnected; }
    function tulis(h) { el.innerHTML = '<div class="cp">' + h + '</div>'; }   // selalu ke wadah yang sama supaya tirai "Memuat" (tampil.js) terbuka lagi
    function muat(pesan) { api({action: 'adminCipRingkas'}).then(function (r) { if (!kot()) return; if (!r.ok) { tulis('<div class="msg err">' + esc(B.pesanLama(r.msg) || 'Gagal memuat.') + '</div>'); return; } D = r; gambar(); if (pesan) toast(pesan); }).catch(function () { if (kot()) tulis('<div class="msg err">Gagal menghubungi server. <button class="gh" data-ulang>Coba lagi</button></div>'); }); }
    el.onclick = klik; el.oninput = function (e) { var a = e.target; if (a.id === 'cpQ') { S.q = a.value; S.n = 40; isi(); } else if (a.getAttribute && a.getAttribute('data-cari') != null) cariPek(a); };
    el.onchange = function (e) { var a = e.target; if (a.id === 'cpF') { S.f = a.value; S.n = 40; isi(); } else if (a.id === 'cpU') { S.u = a.value; isi(); } else if (a.getAttribute('data-us')) { var x = a.getAttribute('data-us').split('||'), p = S.pil[x[0]] = S.pil[x[0]] || []; var i = p.indexOf(x[1]); if (a.checked && i < 0) p.push(x[1]); else if (!a.checked && i >= 0) p.splice(i, 1); hitungPil(x[0]); } };
    function gambar() {
      if (!D.ada) { tulis('<div class="cp-ks">Buku besar belum diunggah. Di Accurate buka <b>Rincian Buku Besar</b>, saring Kode Perkiraan akun CIP (1155.003), unduh Excel, lalu unggah di sub-tab <b>Unggah</b>.</div>'); return; }
      var t = D.total, dibuku = t.jurnal - t.cek - t.luar, w = function (n) { return Math.max(0, n / (t.masuk || 1) * 100).toFixed(2) + '%'; }, per = D.periode[D.periode.length - 1] || {}, nCek = jr('cek').length, nAs = D.asal.filter(function (a) { return /pastikan|belumIa|beliBelumIa/.test(a.st); }).length, nPr = D.periksa.filter(function (p) { return !p.selesai; }).length;
      tulis('<div class="cp-kp"><div class="s">Masih tersisa di CIP<b>' + rp(t.sisa) + '</b></div><div class="p">' + (per.sampai ? 'Buku besar sampai ' + tg(per.sampai) + '<br>' : '') + (t.beda == null ? '' : Math.abs(t.beda) <= 5 ? '<span class="cp-oke">sama dengan saldo akhir di Accurate</span>' : '<span class="cp-bh">beda ' + rp(t.beda) + ' dengan saldo akhir di Accurate</span>') + '</div></div>' +
        '<div class="cp-bt" role="img" aria-label="Dibukukan ' + rp(dibuku) + ', perlu dipastikan ' + rp(t.cek) + ', sisa ' + rp(t.sisa) + '"><i class="a" style="width:' + w(dibuku + t.luar) + '"></i><i class="b" style="width:' + w(t.cek) + '"></i><i class="c"></i></div>' +
        '<div class="cp-kt"><span>Masuk CIP <b>' + rp(t.masuk) + '</b></span><span class="a"><i></i>Sudah dibukukan <b>' + rp(dibuku + t.luar) + '</b></span><span class="b"><i></i>Jurnal belum tertaut <b>' + rp(t.cek) + '</b></span><span><i></i>Sisa <b>' + rp(t.sisa) + '</b></span></div>' +
        '<div class="cp-tb" role="tablist">' + [['pek', 'Pekerjaan', ''], ['jur', 'Jurnal perlu dipastikan', nCek], ['asal', 'Asal material', nAs], ['cek', 'Periksa IA', nPr]].map(function (x) { return '<button role="tab" data-v="' + x[0] + '" class="' + (S.v === x[0] ? 'on' : '') + '" aria-selected="' + (S.v === x[0]) + '">' + x[1] + (x[2] !== '' ? ' <b>' + x[2] + '</b>' : '') + '</button>'; }).join('') + '<button class="un" data-unduh>Unduh Excel</button></div><div id="cpIsi"></div>');
      layar();
    }
    function jr(st) { return D.jur.filter(function (j) { return j.st === st; }); }
    function layar() {
      var h = '';
      if (S.v === 'pek') h = '<div class="cp-sr"><input type="search" id="cpQ" placeholder="Cari pekerjaan, PPBJ, nomor BAST atau jurnal" value="' + esc(S.q) + '" aria-label="Cari pekerjaan"><select id="cpF" aria-label="Saring">' + SAR.map(function (x) { return '<option value="' + x[0] + '"' + (S.f === x[0] ? ' selected' : '') + '>' + x[1] + ' (' + D.pek.filter(function (o) { return lolos(o, x[0]); }).length + ')</option>'; }).join('') + '</select><select id="cpU" aria-label="Urutkan"><option value="lama"' + (S.u === 'lama' ? ' selected' : '') + '>Terlama dulu</option><option value="besar"' + (S.u === 'besar' ? ' selected' : '') + '>Sisa terbesar dulu</option></select></div>';
      el.querySelector('#cpIsi').innerHTML = h + '<div id="cpL"></div>'; isi();
    }
    function isi() { var b = el.querySelector('#cpL'); if (b) b.innerHTML = ({pek: hPek, jur: hJur, asal: hAsal, cek: hCek})[S.v](); if (S.v === 'jur') Object.keys(S.pil).forEach(hitungPil); }

    /* ---- Pekerjaan ---- */
    function hPek() {
      var q = S.q.toLowerCase().trim().split(/\s+/).filter(String), L = D.pek.filter(function (o) { if (!lolos(o, S.f)) return false; if (!q.length) return true; var x = [o.nama, o.ppbj.join(' '), o.bast.map(function (b) { return b.nomor; }).join(' '), o.jur.map(function (j) { return j.no + ' ' + j.bast; }).join(' ')].join(' ').toLowerCase(); return q.every(function (k) { return x.indexOf(k) >= 0; }); });
      L.sort(S.u === 'besar' ? function (a, b) { return b.sisa - a.sisa; } : function (a, b) { return a.b < b.b ? -1 : a.b > b.b ? 1 : b.sisa - a.sisa; });
      if (!L.length) return '<div class="cp-ks">Tidak ada pekerjaan pada saringan ini.</div>';
      var tot = 0; L.forEach(function (o) { tot += o.sisa; });
      return '<div class="note">' + L.length + ' pekerjaan, sisa ' + rp(tot) + (D.total.cek > 2 && S.f !== 'sudah' ? ', belum dikurangi jurnal yang belum tertaut ' + rp(D.total.cek) : '') + '. Ketuk untuk rincian.</div>' + L.slice(0, S.n).map(function (o) {
        var bk = S.buka[o.k]; return '<button class="cp-br" data-p="' + esc(o.k) + '" aria-expanded="' + !!bk + '"><span class="n">' + esc(o.nama) + '<small>' + (o.ppbj.length ? 'PPBJ ' + esc(o.ppbj.slice(0, 2).join(', ')) + (o.ppbj.length > 2 ? ' +' + (o.ppbj.length - 2) : '') : 'tanpa nomor PPBJ') + '</small></span><span class="jl cp-jl">' + B.jalur(o).map(function (x) { return '<span class="' + x[0] + '">' + esc(x[1]) + '</span>'; }).join('') + '</span><span class="u">' + rp(o.sisa) + '<small>' + lama(o.umur) + '</small></span></button>' + (bk ? rinci(o) : '');
      }).join('') + (L.length > S.n ? '<button class="gh cp-lb" data-lagi>Tampilkan ' + Math.min(40, L.length - S.n) + ' lagi</button>' : '');
    }
    function rinci(o) {
      var d = [['Masuk CIP', rp(o.masuk) + ' (barang gudang ' + rp(o.ia) + ', jasa dan pembelian langsung ' + rp(o.jasa) + ')'], ['Transaksi', tg(o.a) + ' sampai ' + tg(o.b)]];
      if (o.ppbj.length) d.push(['PPBJ', esc(o.ppbj.join(', '))]);
      if (o.belumIa.length) d.push(['Belum IA', '<span class="cp-bh">' + esc(o.belumIa.join(', ')) + '</span>. Buat IA-nya sebelum BAST ditutup.']);
      d.push(['BAST di sistem', o.bast.length ? esc(o.bast.map(function (b) { return b.nomor + (b.aju ? ' (sudah diajukan)' : ''); }).join(', ')) + (o.diBast < o.nDok ? '; ' + (o.nDok - o.diBast) + ' dari ' + o.nDok + ' dokumen belum masuk BAST' : '') : 'belum ada']);
      d.push(['Jurnal', o.jur.length ? o.jur.map(function (j) { return esc(j.no) + ', ' + tg(j.tgl) + ', ' + rp(j.nilai) + (j.bast ? ' (BAST Accounting ' + esc(j.bast) + ')' : ''); }).join('<br>') : 'belum ada']);
      return '<div class="cp-rc"><dl>' + d.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl></div>';
    }

    /* ---- Jurnal ---- */
    function hJur() {
      var L = jr('cek'), P = jr('pilihan').concat(jr('luar')), C = jr('cocok');
      return '<div class="note">Nilai atau nama jurnal ini belum cukup pasti untuk ditautkan otomatis. Centang pekerjaan yang benar (boleh lebih dari satu). Pilihan tersimpan dan dipakai lagi saat unggah berikutnya.</div>' +
        (L.length ? L.sort(function (a, b) { return b.nilai - a.nilai; }).map(kartuJ).join('') : '<div class="cp-ks">Semua jurnal sudah tertaut.</div>') +
        (P.length ? '<h4>Sudah Anda putuskan (' + P.length + ')</h4>' + P.map(function (j) { return '<div class="cp-jr sd"><div class="k"><b>' + rp(j.nilai) + '</b><small>' + esc(j.no) + ', ' + tg(j.tgl) + '</small></div><div class="t">' + esc(j.ket) + '</div><div>' + (j.st === 'luar' ? 'Bukan pekerjaan di daftar' : esc(j.g.map(function (g) { return g.nama; }).join(' + '))) + ' <button class="gh" data-urung="' + esc(j.no) + '">Ubah</button></div></div>'; }).join('') : '') +
        '<details style="margin-top:14px"><summary>Tertaut otomatis karena nilai dan nama cocok (' + C.length + ')</summary>' + C.map(function (j) { return '<div class="cp-as"><div class="n">' + esc(j.g.map(function (g) { return g.nama; }).join(' + ')) + '</div><div class="d">' + rp(j.nilai) + ', ' + esc(j.no) + ', ' + tg(j.tgl) + '. ' + esc(j.ket) + '</div></div>'; }).join('') + '</details>';
    }
    function pekOf(k) { return D.pek.filter(function (o) { return o.k === k; })[0]; }
    function kartuJ(j) {
      var p = S.pil[j.no] || [], us = j.usul.slice(); (S.tambah[j.no] || []).forEach(function (k) { if (!us.some(function (u) { return u.g === k; })) { var o = pekOf(k); if (o) us.push({g: k, nama: o.nama, sisa: o.sisa, beda: j.nilai - o.sisa, kenapa: 'Anda tambahkan'}); } });
      return '<div class="cp-jr" data-j="' + esc(j.no) + '"><div class="k"><b>' + rp(j.nilai) + '</b><small>' + esc(j.no) + ', ' + tg(j.tgl) + (j.bast ? '<br>BAST Accounting ' + esc(j.bast) : '') + '</small></div><div class="t">' + esc(j.ket) + '</div>' +
        us.map(function (u) { return '<label class="cp-us"><input type="checkbox" data-us="' + esc(j.no + '||' + u.g) + '"' + (p.indexOf(u.g) >= 0 ? ' checked' : '') + '><span>' + esc(u.nama) + '<small class="' + (u.pas ? 'pas' : '') + '">' + esc(u.kenapa) + '</small></span><span class="v">sisa ' + rp(u.sisa) + (Math.abs(u.beda) > 2 && !u.pas ? '<small>selisih ' + rp(u.beda) + '</small>' : '') + '</span></label>'; }).join('') +
        '<div class="cp-sr" style="margin:8px 0 0"><input type="search" data-cari="' + esc(j.no) + '" placeholder="Pekerjaan lain: ketik namanya" aria-label="Cari pekerjaan lain"></div><div data-hs="' + esc(j.no) + '"></div>' +
        '<div class="cp-ak"><span class="jm" data-jm="' + esc(j.no) + '"></span><button class="sv" data-simpanj="' + esc(j.no) + '"' + (p.length ? '' : ' disabled') + '>Simpan pilihan</button><button class="gh" data-luar="' + esc(j.no) + '">Bukan pekerjaan di daftar</button></div></div>';
    }
    function hitungPil(no) {
      var e = el.querySelector('[data-jm="' + no + '"]'), j = D.jur.filter(function (x) { return x.no === no; })[0], p = S.pil[no] || [], b = el.querySelector('[data-simpanj="' + no + '"]'); if (!e || !j) return; if (b) b.disabled = !p.length;
      if (!p.length) { e.innerHTML = ''; return; } var t = 0; p.forEach(function (k) { var o = pekOf(k); if (o) t += o.sisa; }); var d = j.nilai - t, pas = p.length === 1 && j.usul.some(function (u) { return u.g === p[0] && u.pas; });
      e.innerHTML = pas ? '<span class="cp-oke">Nilainya cocok dengan sebagian atau seluruh pekerjaan ini.</span>' : 'Sisa pilihan ' + rp(t) + (Math.abs(d) <= 2 ? ', <span class="cp-oke">sama dengan jurnal</span>' : d > 0 ? ', jurnal lebih besar ' + rp(d) : ', sesudah jurnal tersisa ' + rp(-d));
    }
    function cariPek(a) {
      var no = a.getAttribute('data-cari'), h = el.querySelector('[data-hs="' + no + '"]'), q = a.value.toLowerCase().trim().split(/\s+/).filter(String); if (!h) return; if (!q.length || a.value.trim().length < 2) { h.innerHTML = ''; return; }
      var L = D.pek.filter(function (o) { var x = (o.nama + ' ' + o.ppbj.join(' ')).toLowerCase(); return Math.abs(o.sisa) > 2 && q.every(function (k) { return x.indexOf(k) >= 0; }); }).slice(0, 6);
      h.innerHTML = L.length ? L.map(function (o) { return '<button class="gh" style="display:block;width:100%;text-align:left;margin-top:4px" data-tambah="' + esc(no + '||' + o.k) + '">' + esc(o.nama) + ', sisa ' + rp(o.sisa) + '</button>'; }).join('') : '<div class="note">Tidak ada pekerjaan bersisa dengan nama itu.</div>';
    }
    function putus(P, pesan) { api({action: 'adminCipPilih', putus: P}).then(function (r) { if (!r.ok) { toast(r.msg || 'Gagal menyimpan.', true); return; } muat(pesan); }).catch(function () { toast('Gagal menghubungi server.', true); }); }

    /* ---- Asal material ---- */
    var AS = [['belumIa', 'Barang diambil dari gudang, IA belum dibuat', 'BPB-nya ada dan barangnya sudah keluar. Buat IA di Accurate supaya stok Accurate berkurang.'], ['beliBelumIa', 'Barang dibeli lewat persediaan, IA belum terlihat', 'Penerimaannya (RI) tidak dicatat ke CIP, jadi barangnya masih terhitung sebagai stok di Accurate. Periksa apakah IA-nya masuk akun lain atau memang belum dibuat.'],
      ['pastikan', 'Hanya jasa yang tercatat, material perlu dipastikan', 'Tidak ada BPB, IA, atau pembelian barang untuk pekerjaan ini. Pilih yang sebenarnya terjadi.'], ['stok', 'Menurut Anda diambil dari stok gudang', 'Belum ada BPB atau IA-nya. Lengkapi BPB susulan bila perlu.'], ['campuran', 'Beli dan ambil dari gudang', ''], ['beli', 'Beli langsung', ''], ['lengkap', 'Dari gudang, IA sudah ada', ''], ['tanpa', 'Tanpa material', '']];
    function hAsal() {
      if (!D.asal.length) return '<div class="cp-ks">Belum ada pekerjaan perbaikan di buku besar.</div>';
      return (D.nRia ? '' : '<div class="msg">Laporan Receive Item Detail belum diunggah (tab BAST), jadi pembelian barang belum bisa diperiksa.</div>') + AS.map(function (a) {
        var L = D.asal.filter(function (x) { return x.st === a[0]; }); if (!L.length) return '';
        return '<h4>' + a[1] + ' (' + L.length + ')</h4>' + (a[2] ? '<div class="note">' + a[2] + '</div>' : '') + L.sort(function (x, y) { return x.sampai < y.sampai ? 1 : -1; }).map(function (x) {
          var d = []; if (x.bpb.length) d.push('BPB: ' + x.bpb.map(function (b) { return esc(b.doc) + (b.belum ? ' <span class="cp-bh">belum IA</span>' : b.ia ? ' (' + esc(b.ia) + ')' : ''); }).join(', ')); else if (x.ia.length) d.push('IA: ' + esc(x.ia.join(', ')));
          if (x.barang.length) d.push('Dibeli: ' + esc(x.barang.join(', '))); if (x.jasa.length) d.push('Jasa: ' + esc(x.jasa.join(', ').toLowerCase())); if (x.riKosong) d.push(x.riKosong + ' RI belum ada rinciannya di laporan Receive Item');
          if (x.usul.length) d.push('Mungkin BPB ini: ' + x.usul.map(function (u) { return '<b>' + esc(u.doc) + '</b> ' + tg(u.tgl) + ' ' + esc(u.proyek.slice(0, 80)); }).join('; '));
          var pl = a[0] === 'pastikan' || x.dipilih ? '<div class="cp-pl">' + [['beli', 'Beli langsung'], ['stok', 'Ambil stok gudang'], ['tanpa', 'Tanpa material']].map(function (b) { return '<button class="gh" aria-pressed="' + (x.dipilih && x.st === b[0] ? 'true' : 'false') + '" data-asal="' + esc(x.k + '||' + b[0]) + '">' + b[1] + '</button>'; }).join('') + (x.dipilih ? '<button class="gh" data-asal="' + esc(x.k + '||') + '">Batalkan pilihan</button>' : '') + '</div>' : '';
          return '<div class="cp-as"><div class="n">' + esc(x.nama) + '</div><div class="d">' + tg(x.tgl) + (x.sampai !== x.tgl ? ' sampai ' + tg(x.sampai) : '') + (x.ppbj.length ? ', PPBJ ' + esc(x.ppbj.join(', ')) : '') + (d.length ? '<br>' + d.join('<br>') : '') + '</div>' + pl + '</div>';
        }).join('');
      }).join('');
    }

    /* ---- Periksa IA ---- */
    var PR = [['kembar', 'IA bernilai sama', 'Bisa memang keluar beberapa kali, bisa juga tercatat dobel. Cocokkan dengan jumlah barang yang benar-benar keluar.'], ['ppbj', 'IA tanpa nomor PPBJ', 'Lengkapi keterangannya di Accurate supaya IA masuk ke BAST yang benar.'], ['nama', 'Nama proyek tidak sesuai keterangan', 'Kemungkinan salah pilih proyek di Accurate, sehingga nilai dua pekerjaan tertukar.'], ['kosong', 'Nama proyek kosong', 'Isi kolom Nama Proyek di Accurate.']];
    function hCek() {
      var n = D.periksa.filter(function (p) { return p.selesai; }).length, ada = false;
      var h = PR.map(function (a) {
        var L = D.periksa.filter(function (x) { return x.jenis === a[0] && (S.cekSelesai || !x.selesai); }); if (!L.length) return ''; ada = true;
        return '<h4>' + a[1] + ' (' + L.length + ')</h4><div class="note">' + a[2] + '</div>' + L.map(function (x) { return '<div class="cp-as"><div class="n">' + esc(x.no.replace(/#\d+$/, '')) + ' <span style="font-weight:400">' + tg(x.tgl) + ', ' + rp(x.nilai) + (a[0] === 'kembar' ? ' per IA' : '') + '</span></div><div class="d">' + esc(x.ket) + '<br>' + esc(x.pesan) + ' ' + esc(x.detail) + '</div><div class="cp-pl">' + (x.selesai ? '<span class="cp-oke" style="align-self:center">Sudah dicek ' + esc(x.selesai) + '</span><button class="gh" data-cekk="' + esc(x.id) + '" data-n="">Buka lagi</button>' : '<button class="gh" data-cekk="' + esc(x.id) + '" data-n="ok">Sudah dicek</button>') + '</div></div>'; }).join('');
      }).join('');
      return (n ? '<label class="note" style="display:block"><input type="checkbox" data-csel' + (S.cekSelesai ? ' checked' : '') + '> tampilkan juga ' + n + ' yang sudah dicek</label>' : '') + (ada ? h : '<div class="cp-ks">Tidak ada catatan yang perlu diperiksa.</div>');
    }

    function klik(e) {
      var b = e.target.closest('button,input[data-csel]'); if (!b || !el.contains(b)) return; var a = function (n) { return b.getAttribute(n); };
      if (b.hasAttribute('data-ulang')) { muat(); return; }
      if (a('data-v')) { S.v = a('data-v'); el.querySelectorAll('.cp-tb [data-v]').forEach(function (x) { var on = x.getAttribute('data-v') === S.v; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); layar(); return; }
      if (b.hasAttribute('data-unduh')) { unduh(); return; } if (b.hasAttribute('data-lagi')) { S.n += 40; isi(); return; } if (b.hasAttribute('data-csel')) { S.cekSelesai = b.checked; isi(); return; }
      if (a('data-p') != null) { var k = a('data-p'); S.buka[k] = !S.buka[k]; isi(); var f = [].filter.call(el.querySelectorAll('[data-p]'), function (x) { return x.getAttribute('data-p') === k; })[0]; if (f) f.focus({preventScroll: true}); return; }
      if (a('data-tambah')) { var x = a('data-tambah').split('||'); (S.tambah[x[0]] = S.tambah[x[0]] || []).push(x[1]); (S.pil[x[0]] = S.pil[x[0]] || []).push(x[1]); isi(); return; }
      if (a('data-simpanj')) { var no = a('data-simpanj'); b.disabled = true; putus([{jenis: 'jurnal', kunci: no, nilai: S.pil[no]}], 'Jurnal ' + no + ' ditautkan.'); return; }
      if (a('data-luar')) { b.disabled = true; putus([{jenis: 'jurnal', kunci: a('data-luar'), nilai: '-'}], 'Jurnal ditandai bukan pekerjaan di daftar.'); return; }
      if (a('data-urung')) { b.disabled = true; delete S.pil[a('data-urung')]; putus([{jenis: 'jurnal', kunci: a('data-urung'), nilai: ''}], 'Pilihan dibuka lagi.'); return; }
      if (a('data-asal')) { var y = a('data-asal').split('||'); b.disabled = true; putus([{jenis: 'material', kunci: y[0], nilai: y[1]}], y[1] ? 'Tersimpan.' : 'Pilihan dibatalkan.'); return; }
      if (a('data-cekk')) { b.disabled = true; putus([{jenis: 'cek', kunci: a('data-cekk'), nilai: a('data-n')}], a('data-n') ? 'Ditandai sudah dicek.' : 'Dibuka lagi.'); }
    }
    function unduh() {
      if (typeof root.unduhBanyak !== 'function') { toast('Pembuat Excel belum termuat.', true); return; } var nm = {dibukukan: 'Sudah dibukukan', sebagian: 'Sebagian dibukukan', bast: 'BAST ada, belum dibukukan', belum: 'Belum ada BAST'}, js = {cocok: 'Tertaut otomatis', pilihan: 'Dipilih admin', luar: 'Bukan pekerjaan di daftar', cek: 'Perlu dipastikan'}, per = D.periode[D.periode.length - 1] || {}, pr = {}; PR.forEach(function (x) { pr[x[0]] = x[1]; });
      var ok = root.unduhBanyak(root.NB && root.NB.buat && per.sampai ? root.NB.buat('xlsx', 'Buku Besar CIP', 'sampai ' + tg(per.sampai).replace(/\//g, '-')) : 'Buku Besar CIP.xlsx', [
        {n: 'Pekerjaan', w: [60, 26, 24, 16, 16, 16, 16, 13, 10, 24, 40], rows: [['Pekerjaan', 'PPBJ', 'Status', 'Masuk CIP', 'Barang gudang (IA)', 'Sudah dibukukan', 'Sisa', 'Transaksi terakhir', 'Umur (hari)', 'BPB belum IA', 'BAST di sistem']].concat(D.pek.slice().sort(function (a, b) { return b.sisa - a.sisa; }).map(function (o) { return [o.nama, o.ppbj.join(', '), nm[o.st], o.masuk, o.ia, o.dibukukan, o.sisa, o.b, o.umur, o.belumIa.join(', '), o.bast.map(function (b) { return b.nomor; }).join(', ')]; }))},
        {n: 'Jurnal', w: [20, 13, 16, 26, 24, 60, 80], rows: [['No Jurnal', 'Tanggal', 'Nilai', 'BAST versi Accounting', 'Status', 'Pekerjaan / usulan', 'Keterangan']].concat(D.jur.map(function (j) { return [j.no, j.tgl, j.nilai, j.bast, js[j.st], j.st === 'cek' ? j.usul.map(function (u) { return u.nama + ' (' + u.kenapa + ', selisih ' + ang(u.beda) + ')'; }).join('; ') : j.g.map(function (g) { return g.nama; }).join('; '), j.ket]; }))},
        {n: 'Asal material', w: [60, 26, 36, 13, 30, 60, 40], rows: [['Pekerjaan', 'PPBJ', 'Status', 'Tanggal', 'BPB', 'Barang dibeli', 'Jasa']].concat(D.asal.map(function (x) { return [x.nama, x.ppbj.join(', '), D.asalNama[x.st], x.sampai, x.bpb.map(function (b) { return b.doc + (b.belum ? ' (belum IA)' : ''); }).join(', '), x.barang.join(', '), x.jasa.join(', ')]; }))},
        {n: 'Periksa IA', w: [30, 34, 13, 16, 70, 60, 24], rows: [['Jenis', 'Nomor', 'Tanggal', 'Nilai', 'Keterangan', 'Catatan', 'Sudah dicek']].concat(D.periksa.map(function (x) { return [pr[x.jenis], x.no, x.tgl, x.nilai, x.ket, x.pesan + ' ' + x.detail, x.selesai]; }))}]);
      if (ok) toast('Excel siap.');
    }
  };
  /** Dipakai bersama layar T241 sampai T243 (gaya, angka, tanggal). */
  B.alat = {gaya: gaya, esc: esc, ang: ang, rp: rp, tg: tg, lama: lama};
  /** Teks status pembukuan untuk satu baris daftar BAST. s = isi adminCipBastBaca.bast[id]. */
  B.capBast = function (s) {
    if (!s) return ''; var j = (s.jur || []).map(function (x) { return x.no + ' ' + tg(x.tgl) + (x.bast ? ', BAST Accounting ' + x.bast : ''); }).join('; ');
    return s.st === 'dibukukan' ? '<span class="cp-oke" title="' + esc(j) + '">Sudah dibukukan ' + esc(s.jur.length ? tg(s.jur[s.jur.length - 1].tgl) : '') + '</span>' : s.st === 'sebagian' ? '<span title="' + esc(j) + '">Dibukukan sebagian</span>' : '<span style="color:var(--mut)">Belum dibukukan</span>';
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = B; else root.CIPB = B;
})(typeof window !== 'undefined' ? window : this);
