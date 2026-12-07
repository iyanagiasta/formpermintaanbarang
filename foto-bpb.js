/* foto-bpb.js (T195, diubah T196) - Foto bukti pengambilan pada Form Permintaan Barang (opsional, maksimal 5).
   T196: logika foto dipindah ke foto-umum.js (dipakai juga Penerimaan dan Peminjaman); file ini hanya memasang kotak foto di form
   dan menambah QR kecil pada pita foto yang membuka Arsip Bukti untuk BPB itu (perlu PIN admin).
   Alur: pegawai memotret/memilih foto -> permintaan dikirim -> setelah tersimpan, tiap foto diberi pita (nomor BPB, tanggal-jam SERVER,
   pengambil, departemen, PPBJ/proyek, urutan, QR) lalu diunggah satu per satu (aksi fotoBpbUnggah). Bila foto gagal, permintaan tetap masuk. */
(function (W) {
  "use strict";
  var D = document;
  if (/[?&]m=cetak/.test(location.search)) return;   // halaman cetak bukti: tanpa bagian foto
  if (!W.FOTOUMUM) return;

  function baris(info, n, total) {
    var a = ["BPB " + info.doc + "  |  " + info.waktu + "  |  Foto " + n + " dari " + total,
      "Pengambil: " + info.by + "  |  Dept: " + info.dept];
    if (info.ppbj) a.push("PPBJ " + info.ppbj + (info.proyek ? " - " + info.proyek : ""));
    return a;
  }
  var W0 = W.FOTOUMUM.buat({
    judul: "Foto bukti pengambilan", kata: "Permintaan", maks: 5, awalan: "fb", boxId: "fotoBox", baris: baris,
    qr: function (info) { return W.FOTOUMUM.tautanArsip(info.doc); },
    hint: "Foto barang yang diambil (boleh bersama Anda). Setelah permintaan terkirim, foto diberi keterangan otomatis: nomor BPB, tanggal dan jam, nama pengambil, departemen, dan kode QR kecil untuk admin."
  });

  function pasang() {
    if (D.getElementById("fotoBox")) return;
    W0.pasang(null, function (html, kelas) {
      var b = D.createElement("div"); b.id = "fotoBox"; b.className = kelas; b.innerHTML = html;
      var t = D.querySelector(".tools"), s = D.querySelector(".status");
      if (s && s.parentNode) s.parentNode.insertBefore(b, s); else if (t && t.parentNode) t.parentNode.insertBefore(b, t.nextSibling); else D.body.appendChild(b);
      return b;
    });
  }
  /* Dipanggil kirim() setelah permintaan tersimpan. ft = r.ft dari server. */
  function unggah(ft, kode, btn) { return W0.unggah(ft, { kode: kode }, btn); }

  W.FOTOBPB = { ada: W0.ada, jumlah: W0.jumlah, unggah: unggah, kosongkan: W0.kosongkan, tambah: W0.tambah, MAKS: W0.MAKS, _: { baris: baris, beri: W0.beri } };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", pasang); else pasang();
})(window);
