/* T186: tab admin "Pinjaman" (peminjaman barang). Stok gudang tidak berubah; hanya mencatat siapa meminjam apa dan kapan harus kembali.
   Tahap 2: daftar, rekap belum kembali, catat serah, ubah tanggal kembali (hanya Staff Gudang/admin), batal, salin pesan pengingat.
   Tahap 3 (T187): pesan pengingat memuat link pengembalian, ajuan PIC (Perlu dicek Gudang), konfirmasi baik/rusak/hilang, tolak ajuan, riwayat pengembalian.
   Tahap berikutnya: BPB otomatis untuk rusak/hilang. */
(function (root) {
  'use strict';
  var PJM = {}, el, api, toast, D = [], B = [], FIL = 'belum', Q = '', HARI = '', PERTAMA = true, KONF = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function dmy(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || '-'); }
  function qy(n) { n = Number(n) || 0; return (Math.round(n * 1000) / 1000).toString().replace('.', ','); }
  function salin(teks, ok) {
    function cadangan() { var t = document.createElement('textarea'); t.value = teks; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast(ok, false); } catch (e) { toast('Tidak bisa menyalin otomatis.', true); } t.remove(); }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(function () { toast(ok, false); }, cadangan); else cadangan(); } catch (e) { cadangan(); }
  }
  PJM.pesan = function (d) {
    var brg = d.items.filter(function (i) { return i.sisa > 0; }).map(function (i) { return '- ' + i.nama + ' (' + qy(i.sisa) + ' ' + (i.satuan || '') + ')'; }).join('\n');
    return 'Yth. Bapak/Ibu ' + (d.pic || d.by) + ',\n\nMengingatkan peminjaman barang gudang No. ' + (d.doc || d.id) + ' atas nama ' + d.by + ' (' + d.dept + '):\n' + brg +
      '\n\nRencana kembali: ' + dmy(d.tglKembali) + (d.terlambat > 0 ? ' (sudah lewat ' + d.terlambat + ' hari)' : d.sisaHari === 0 ? ' (hari ini)' : d.sisaHari > 0 ? ' (' + d.sisaHari + ' hari lagi)' : '') +
      '.\nMohon barang dikembalikan ke gudang.' + (d.link ? '\n\nUntuk mengembalikan: buka link ini, pilih nama PIC, lalu tekan Kembalikan:\n' + d.link + '\n(Setelah itu bawa barang ke gudang untuk dicek fisik.)' : '') +
      '\n\nTerima kasih.\n\nStaff Gudang\nPT Sarana Catur Tirta Kelola';
  };
  function statusLabel(d) {
    var s = d.status;
    if (s === 'Dipinjam' || s === 'Sebagian Kembali') return d.terlambat > 0 ? '<span class="bd b">Terlambat ' + d.terlambat + ' hari</span>' : '<span class="bd w">' + (s === 'Sebagian Kembali' ? 'Sebagian kembali' : 'Dipinjam') + '</span>';
    if (s === 'Menunggu Dicek Gudang') return '<span class="bd w">Menunggu dicek Gudang</span>' + (d.terlambat > 0 ? ' <span class="bd b">Terlambat ' + d.terlambat + ' hari</span>' : '');
    if (s === 'Siap Diserahkan') return '<span class="bd w">Siap diserahkan</span>';
    if (s === 'Selesai Dikembalikan') return '<span class="bd d">Selesai</span>';
    if (s === 'Ditolak') return '<span class="bd b">Ditolak</span>';
    if (s === 'Dibatalkan') return '<span class="bd n">Dibatalkan</span>';
    return '<span class="bd n">' + esc(s) + '</span>';
  }
  function kelompok(d) {
    if (d.status === 'Menunggu Dicek Gudang') return 'cek';
    if (d.aktif) return 'belum';
    if (d.status === 'Siap Diserahkan') return 'siap';
    if (d.status === 'Selesai Dikembalikan' || d.status === 'Ditolak' || d.status === 'Dibatalkan') return 'selesai';
    return 'proses';
  }
  function cocok(d) {
    if (!Q) return true; var t = Q.toLowerCase();
    return [d.doc, d.id, d.by, d.dept, d.pic, d.proyek, d.keperluan].concat(d.items.map(function (i) { return i.nama + ' ' + i.kode; })).join(' ').toLowerCase().indexOf(t) >= 0;
  }
  PJM.mount = function (box, api0, toast0) { el = box; api = api0; toast = toast0; muat(); };
  async function muat() {
    el.innerHTML = '<div class="card msg">Memuat...</div>';
    try {
      var r = await api({action: 'adminPinjamList'});
      if (!r.ok) { el.innerHTML = '<div class="card msg">' + esc(r.msg || 'Gagal memuat.') + '</div>'; return; }
      D = r.data || []; B = r.belumKembali || []; HARI = r.hariIni || '';
      if (PERTAMA) { PERTAMA = false; if (D.some(function (d) { return d.status === 'Menunggu Dicek Gudang'; })) FIL = 'cek'; }
      gambar();
    } catch (e) { el.innerHTML = '<div class="card msg">Gagal terhubung ke server.</div>'; }
  }
  function gambar() {
    var g = {cek: [], belum: [], siap: [], proses: [], selesai: []};
    D.forEach(function (d) { if (cocok(d)) g[kelompok(d)].push(d); });
    var telat = B.filter(function (d) { return d.terlambat > 0; }).length;
    var lab = {cek: 'Perlu dicek Gudang (' + g.cek.length + ')', belum: 'Belum kembali (' + g.belum.length + ')', siap: 'Siap diserahkan (' + g.siap.length + ')', proses: 'Dalam persetujuan (' + g.proses.length + ')', selesai: 'Selesai / ditolak / batal (' + g.selesai.length + ')'};
    var L = g[FIL] || [];
    if (FIL === 'belum' || FIL === 'cek') L = L.slice().sort(function (a, b) { return (b.terlambat - a.terlambat) || String(a.tglKembali).localeCompare(String(b.tglKembali)); });
    el.innerHTML = '<div class="bar">' + Object.keys(lab).map(function (k) { return '<button class="chip' + (FIL === k ? ' on' : '') + '" data-pf="' + k + '">' + lab[k] + '</button>'; }).join('') +
      '<button class="gh" id="pjref">Segarkan</button></div>' +
      '<div class="bar"><input class="t" id="pjq" placeholder="Cari nomor, peminjam, departemen, barang..." value="' + esc(Q) + '" style="flex:1;min-width:200px"></div>' +
      '<div class="note">Peminjaman barang: <b>stok gudang tidak berkurang</b>. Sistem hanya mencatat siapa yang meminjam dan kapan harus kembali. ' +
      (B.length ? '<b>' + B.length + '</b> dokumen belum kembali' + (telat ? ', <b style="color:#c0392b">' + telat + ' terlambat</b>' : ', belum ada yang terlambat') + '.' : 'Tidak ada barang yang sedang dipinjam.') + '</div>' +
      (L.length ? L.map(kartu).join('') : '<div class="card msg">Tidak ada dokumen pada kelompok ini.</div>');
    el.querySelectorAll('[data-pf]').forEach(function (b) { b.onclick = function () { FIL = b.getAttribute('data-pf'); gambar(); }; });
    document.getElementById('pjref').onclick = muat;
    var q = document.getElementById('pjq'); q.oninput = function () { Q = q.value.trim(); var p = q.selectionStart; gambar(); var q2 = document.getElementById('pjq'); q2.focus(); try { q2.setSelectionRange(p, p); } catch (e) { /* abaikan */ } };
    el.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = function () { aksi(b); }; });
  }
  function kartu(d) {
    var adaKembali = d.items.some(function (i) { return i.baik || i.rusak || i.hilang; });
    var rows = d.items.map(function (i) {
      return '<tr><td data-l="Barang"><b>' + esc(i.nama) + '</b><small>' + esc(i.kode) + ' · ' + esc(i.satuan || '') + '</small></td><td class="nm" data-l="Dipinjam">' + qy(i.jumlah) + '</td>' +
        (adaKembali ? '<td class="nm" data-l="Sudah kembali">' + (i.baik ? 'baik ' + qy(i.baik) : '') + (i.rusak ? ' rusak ' + qy(i.rusak) : '') + (i.hilang ? ' hilang ' + qy(i.hilang) : '') + (!i.baik && !i.rusak && !i.hilang ? '-' : '') + '</td>' : '') +
        (d.aktif ? '<td class="nm" data-l="Belum kembali">' + qy(i.sisa) + '</td>' : '') + '</tr>';
    }).join('');
    var tombol = '';
    if (d.status === 'Siap Diserahkan') tombol += '<button class="sv" data-act="serah" data-id="' + esc(d.id) + '">Catat sudah diserahkan</button>';
    if (d.aktif) tombol += '<button class="sv" data-act="konf" data-id="' + esc(d.id) + '">' + (d.ajuan ? 'Cek fisik &amp; konfirmasi' : 'Konfirmasi pengembalian') + '</button>';
    if (d.ajuan) tombol += '<button class="gh" data-act="tolakajuan" data-id="' + esc(d.id) + '">Tolak ajuan</button>';
    if (d.aktif) tombol += '<button class="gh" data-act="tunda" data-id="' + esc(d.id) + '">Ubah tanggal kembali</button><button class="rm" data-act="salin" data-id="' + esc(d.id) + '">Salin pesan pengingat</button>';
    if (d.menunggu) tombol += '<button class="rm" data-act="ingat" data-id="' + esc(d.id) + '">Kirim pengingat persetujuan</button>';
    if (d.status !== 'Dibatalkan' && d.status !== 'Ditolak' && !d.aktif && d.status !== 'Selesai Dikembalikan') tombol += '<button class="gh" data-act="batal" data-id="' + esc(d.id) + '">Batalkan</button>';
    return '<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(d.doc || d.id) + '</b>' + statusLabel(d) + '</div>' +
      '<div class="note">' + esc(d.by) + ' · ' + esc(d.dept) + (d.pic ? ' · PIC ' + esc(d.pic) : '') + ' · dikirim ' + esc(d.kirim) +
      '<br>Rencana kembali: <b>' + esc(dmy(d.tglKembali)) + '</b>' + (d.aktif && d.sisaHari != null ? ' (' + (d.sisaHari === 0 ? 'hari ini' : d.sisaHari + ' hari lagi') + ')' : '') +
      (d.proyek ? '<br>Proyek / PPBJ: <b>' + esc(d.proyek) + '</b>' : '') + (d.keperluan ? '<br>Keperluan: ' + esc(d.keperluan) : '') +
      (d.serahOleh ? '<br>Diserahkan oleh ' + esc(d.serahOleh) + ' pada ' + esc(d.serahWaktu) : '') +
      (d.ajuan ? '<br><b style="color:#b7791f">PIC ' + esc(d.ajuan.pic) + ' menekan Kembalikan pada ' + esc(d.ajuan.waktu) + '.</b> Cek fisik barang lalu konfirmasi.' : '') +
      (d.menunggu ? '<br>Menunggu <b>' + esc(d.menunggu.peran) + '</b> (' + esc(d.menunggu.nama) + ')' + (d.menunggu.lama ? ', sudah ' + esc(d.menunggu.lama) : '') : '') +
      (d.riwayat ? '<br><small style="white-space:pre-line">Riwayat tanggal:\n' + esc(d.riwayat) + '</small>' : '') +
      (d.kembali && d.kembali.length ? '<br><small>Riwayat pengembalian:<br>' + d.kembali.map(riwayatKembali).join('<br>') + '</small>' : '') + '</div>' +
      '<table><thead><tr><th>Barang</th><th class="nm">Dipinjam</th>' + (adaKembali ? '<th class="nm">Sudah kembali</th>' : '') + (d.aktif ? '<th class="nm">Belum kembali</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>' +
      (KONF[d.id] ? panelKonf(d) : '') +
      '<div class="fr">' + tombol + '</div></div>';
  }
  function riwayatKembali(ev) {
    if (ev.tolak) return '• ' + esc(ev.w) + ': ajuan' + (ev.pic ? ' PIC ' + esc(ev.pic) : '') + ' ditolak (' + esc(ev.oleh || '-') + '): ' + esc(ev.ket || '-');
    return '• ' + esc(ev.w) + ': ' + (ev.pic ? 'PIC ' + esc(ev.pic) + ' mengembalikan, ' : 'dicatat langsung oleh Gudang, ') + 'dicek ' + esc(ev.oleh || '-') + ' — ' +
      (ev.item || []).map(function (x) { return esc(x.n) + ' (' + [x.b ? 'baik ' + qy(x.b) : '', x.r ? 'rusak ' + qy(x.r) : '', x.h ? 'hilang ' + qy(x.h) : ''].filter(Boolean).join(', ') + ')'; }).join('; ') + (ev.ket ? '. Catatan: ' + esc(ev.ket) : '');
  }
  function panelKonf(d) {
    var rows = d.items.map(function (i, n) {
      if (!(i.sisa > 0)) return '<tr><td data-l="Barang"><b>' + esc(i.nama) + '</b><small>sudah tidak ada yang belum kembali</small></td><td colspan="3" class="nm">-</td></tr>';
      var inp = function (k, v) { return '<td class="nm" data-l="' + k + '"><input type="number" min="0" step="any" class="t" style="width:90px" data-kn="' + n + '" data-kk="' + k.toLowerCase() + '" value="' + v + '"></td>'; };
      return '<tr><td data-l="Barang"><b>' + esc(i.nama) + '</b><small>belum kembali ' + qy(i.sisa) + ' ' + esc(i.satuan || '') + '</small></td>' + inp('Baik', i.sisa) + inp('Rusak', 0) + inp('Hilang', 0) + '</tr>';
    }).join('');
    return '<div class="card" style="border:2px solid #17588f"><b>Cek fisik &amp; konfirmasi</b><div class="note">Cocokkan barang yang benar-benar dibawa. Isi jumlah <b>baik</b>, <b>rusak</b>, dan <b>hilang</b> per barang (jumlahnya tidak boleh melebihi yang belum kembali). Yang belum dibawa kosongkan (0): peminjaman tetap berjalan sebagian.</div>' +
      '<table><thead><tr><th>Barang</th><th class="nm">Baik</th><th class="nm">Rusak</th><th class="nm">Hilang</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<input class="t" id="konfcat" placeholder="Catatan kondisi (opsional)" style="width:100%;margin-top:8px">' +
      '<div class="fr"><button class="sv" data-act="konfsimpan" data-id="' + esc(d.id) + '">Simpan konfirmasi</button><button class="gh" data-act="konftutup" data-id="' + esc(d.id) + '">Tutup</button></div></div>';
  }
  function cari(id) { for (var i = 0; i < D.length; i++) if (D[i].id === id) return D[i]; return null; }
  async function kirim(b, body) {
    b.disabled = true;
    try { var r = await api(body); toast(r.msg || (r.ok ? 'Berhasil.' : 'Gagal.'), !r.ok); if (r.ok) await muat(); } catch (e) { toast('Gagal terhubung ke server.', true); }
    b.disabled = false;
  }
  async function aksi(b) {
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id'), d = cari(id); if (!d) return;
    if (a === 'konf') { KONF[id] = true; gambar(); return; }
    if (a === 'konftutup') { delete KONF[id]; gambar(); return; }
    if (a === 'konfsimpan') {
      var hasil = d.items.map(function () { return {baik: 0, rusak: 0, hilang: 0}; }), salah = '';
      el.querySelectorAll('[data-kn]').forEach(function (x) { var v = parseFloat(String(x.value).replace(',', '.')); if (x.value !== '' && !(v >= 0)) salah = 'Jumlah harus angka 0 atau lebih.'; hasil[+x.getAttribute('data-kn')][x.getAttribute('data-kk')] = isNaN(v) ? 0 : v; });
      if (salah) { toast(salah, true); return; }
      var tot = 0, ru = 0; hasil.forEach(function (h) { tot += h.baik + h.rusak + h.hilang; ru += h.rusak + h.hilang; });
      if (!(tot > 0)) { toast('Isi jumlah baik, rusak, atau hilang pada minimal satu barang.', true); return; }
      var ringkas = hasil.map(function (h, n) { return (h.baik + h.rusak + h.hilang) > 0 ? d.items[n].nama + ': baik ' + qy(h.baik) + ', rusak ' + qy(h.rusak) + ', hilang ' + qy(h.hilang) : ''; }).filter(Boolean).join('\n');
      if (!confirm('Simpan konfirmasi pengembalian ' + (d.doc || id) + '?\n\n' + ringkas + (ru > 0 ? '\n\nAda barang rusak/hilang. BPB keluar permanen otomatis belum aktif; buat BPB manual bila perlu.' : ''))) return;
      var cat = (document.getElementById('konfcat') || {}).value || '';
      delete KONF[id];
      return kirim(b, {action: 'adminPinjamKonfirmasi', id: id, hasil: hasil, cat: cat.trim()});
    }
    if (a === 'tolakajuan') {
      var al2 = prompt('Alasan menolak ajuan pengembalian ' + (d.doc || id) + ' (wajib):', 'Barang belum dibawa'); if (al2 == null) return; if (!al2.trim()) { toast('Alasan wajib diisi.', true); return; }
      return kirim(b, {action: 'adminPinjamTolakAjuan', id: id, alasan: al2.trim()});
    }
    if (a === 'salin') { salin(PJM.pesan(d), 'Pesan pengingat disalin. Tempel di WhatsApp.'); return; }
    if (a === 'serah') { if (!confirm('Catat bahwa barang ' + (d.doc || id) + ' sudah diserahkan ke peminjam?\n\nStok gudang tidak berubah.')) return; return kirim(b, {action: 'adminPinjamSerah', id: id}); }
    if (a === 'ingat') { return kirim(b, {action: 'adminRemind', jenis: 'persetujuan', id: id}); }
    if (a === 'tunda') {
      var t = prompt('Tanggal rencana kembali yang baru untuk ' + (d.doc || id) + '\n(format tahun-bulan-tanggal, mis. ' + (HARI || '2026-12-31') + ')\nSaat ini: ' + dmy(d.tglKembali), d.tglKembali);
      if (t == null) return; t = t.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) { toast('Format tanggal harus tahun-bulan-tanggal, mis. ' + (HARI || '2026-12-31') + '.', true); return; }
      var al = prompt('Alasan perpanjangan (wajib):', ''); if (al == null) return; if (!al.trim()) { toast('Alasan wajib diisi.', true); return; }
      return kirim(b, {action: 'adminPinjamPerpanjang', id: id, tglBaru: t, alasan: al.trim()});
    }
    if (a === 'batal') {
      var ab = prompt('Alasan membatalkan ' + (d.doc || id) + ' (wajib):', ''); if (ab == null) return; if (!ab.trim()) { toast('Alasan wajib diisi.', true); return; }
      return kirim(b, {action: 'adminPinjamBatal', id: id, alasan: ab.trim()});
    }
  }
  root.PJM = PJM;
})(typeof window !== 'undefined' ? window : this);
