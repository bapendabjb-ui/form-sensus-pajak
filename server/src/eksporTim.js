"use strict";

/**
 * Daftar petugas dan timnya per kelurahan - PDF untuk dicetak. Murni tanpa
 * database; query & rutenya di routes/ekspor.js.
 *
 * Sumbernya baris laporan SPJ (src/eksporSpj.js): satu baris per kertas kerja
 * berisi data, dengan tim petugas dan kelurahan objek pajaknya (dari isian
 * petugas, atau dari peta BPN di titik koordinatnya). Kertas kerja yang belum
 * berisi data tidak ikut - belum ada pendataan di kelurahan mana pun.
 *
 * Tim = susunan anggota yang sama persis (urutan tidak dihitung). Satu tim
 * yang mengerjakan banyak kertas kerja di satu kelurahan muncul sekali dengan
 * jumlah kertas kerjanya; petugas yang ikut beberapa tim muncul di tiap tim.
 * Urutan anggota dan penanggung jawab (urutan 0) mengikuti kertas kerja
 * pertama tim itu di kelurahan tersebut.
 */

const PDFDocument = require("pdfkit");
const { KECAMATAN } = require("./wilayah");
const { cocokWilayah } = require("./eksporWilayah");

const pembanding = new Intl.Collator("id", { numeric: true, sensitivity: "base" }).compare;

const LUAR = "Belum diketahui";

/** Kelurahan Banjarbaru baris SPJ itu, atau null bila belum berwilayah / di luar Banjarbaru. */
function kelurahanBaris(b) {
  if (!b.wilayah) return null;
  for (const kecamatan of KECAMATAN) {
    if (!cocokWilayah(b.wilayah, { kecamatan, kelurahan: null })) continue;
    const kelurahan = kecamatan.kelurahan.find((kelurahan) => cocokWilayah(b.wilayah, { kecamatan, kelurahan }));
    return kelurahan ? { kecamatan, kelurahan } : null;
  }
  return null;
}

/** Anggota tim satu kertas kerja, urut (penanggung jawab dulu). */
const anggotaKk = (kk) =>
  (kk.petugas || [])
    .slice()
    .sort((a, b) => a.urutan - b.urutan || a.id - b.id)
    .map((r) => r.petugas)
    .filter(Boolean)
    .map((p) => ({ id: p.id, nama: p.nama || "", nip: p.nip || "" }));

/** Tim-tim dari baris SPJ satu kelurahan. */
function susunTim(baris) {
  const perTim = new Map();
  const urut = baris
    .slice()
    .sort((a, b) => (a.tanggal?.getTime() ?? Infinity) - (b.tanggal?.getTime() ?? Infinity) || pembanding(a.kk.nomor, b.kk.nomor));
  for (const b of urut) {
    const anggota = anggotaKk(b.kk);
    if (anggota.length === 0) continue;
    const kunci = anggota
      .map((p) => p.id)
      .sort((x, y) => x - y)
      .join(",");
    if (!perTim.has(kunci)) perTim.set(kunci, { anggota, nomor: [], mulai: null, akhir: null, rw: new Set() });
    const t = perTim.get(kunci);
    t.nomor.push(b.kk.nomor);
    if (b.tanggal) {
      if (!t.mulai || b.tanggal < t.mulai) t.mulai = b.tanggal;
      if (!t.akhir || b.tanggal > t.akhir) t.akhir = b.tanggal;
    }
    if (b.rw) t.rw.add(b.rw);
  }
  return [...perTim.values()]
    .map((t) => ({
      anggota: t.anggota,
      kertasKerja: t.nomor.length,
      nomor: t.nomor.sort(pembanding),
      mulai: t.mulai,
      akhir: t.akhir,
      rw: [...t.rw].sort(pembanding),
    }))
    .sort((a, b) => pembanding(a.anggota[0].nama, b.anggota[0].nama) || b.kertasKerja - a.kertasKerja);
}

const ringkasKelompok = (k) => {
  k.jumlahTim = k.tim.length;
  k.jumlahPetugas = new Set(k.tim.flatMap((t) => t.anggota.map((p) => p.id))).size;
  k.jumlahKk = k.tim.reduce((n, t) => n + t.kertasKerja, 0);
  return k;
};

/**
 * Kelompok per kelurahan, urut kecamatan & kelurahan seperti daftar wilayah
 * Banjarbaru - kelurahan tanpa tim tetap ikut supaya yang belum tersentuh
 * terlihat. Tanpa pilihan kecamatan, kertas kerja yang kelurahannya belum
 * diketahui (atau di luar Banjarbaru) dikumpulkan di kelompok terakhir.
 *
 * @param {object[]} baris  baris laporan SPJ (muatBarisSpj), sudah berwilayah dari peta
 * @param {{ kecamatan?: object|null, kelurahan?: object|null }} [pilihan]
 * @returns {{ kecamatan: string, kelurahan: string, luar: boolean, tim: object[],
 *             jumlahTim: number, jumlahPetugas: number, jumlahKk: number }[]}
 */
function susunTimPerKelurahan(baris, pilihan = {}) {
  const perKel = new Map(); // "kodeKec.kodeKel" -> baris
  const luar = [];
  for (const b of baris) {
    const w = kelurahanBaris(b);
    if (!w) {
      luar.push(b);
      continue;
    }
    const kunci = `${w.kecamatan.kode}.${w.kelurahan.kode}`;
    if (!perKel.has(kunci)) perKel.set(kunci, []);
    perKel.get(kunci).push(b);
  }

  const hasil = [];
  for (const kec of KECAMATAN) {
    if (pilihan.kecamatan && pilihan.kecamatan.kode !== kec.kode) continue;
    for (const kel of kec.kelurahan) {
      if (pilihan.kelurahan && pilihan.kelurahan.kode !== kel.kode) continue;
      hasil.push(
        ringkasKelompok({
          kecamatan: kec.nama,
          kelurahan: kel.nama,
          luar: false,
          tim: susunTim(perKel.get(`${kec.kode}.${kel.kode}`) || []),
        })
      );
    }
  }
  if (!pilihan.kecamatan && luar.length) {
    hasil.push(ringkasKelompok({ kecamatan: "", kelurahan: LUAR, luar: true, tim: susunTim(luar) }));
  }
  return hasil;
}

/** Ringkasan untuk layar ekspor. */
function ringkasTim(kelompok) {
  const dalam = kelompok.filter((k) => !k.luar);
  const luar = kelompok.find((k) => k.luar);
  return {
    kelurahan: dalam.length,
    kelurahanBertim: dalam.filter((k) => k.jumlahTim > 0).length,
    tim: dalam.reduce((n, k) => n + k.jumlahTim, 0),
    petugas: new Set(dalam.flatMap((k) => k.tim.flatMap((t) => t.anggota.map((p) => p.id)))).size,
    kertasKerja: dalam.reduce((n, k) => n + k.jumlahKk, 0),
    tanpaKelurahan: luar ? luar.jumlahKk : 0,
  };
}

/* ---------- PDF ---------- */

const pemecahTanggal = new Map();
/** Tanggal "08/12/2026" di zona waktu aplikasi. */
function tanggal(d, timeZone) {
  if (!d) return "";
  if (!pemecahTanggal.has(timeZone)) {
    pemecahTanggal.set(
      timeZone,
      new Intl.DateTimeFormat("en-GB", { timeZone, day: "2-digit", month: "2-digit", year: "numeric" })
    );
  }
  return pemecahTanggal.get(timeZone).format(new Date(d));
}

function rentangTanggal(t, timeZone) {
  const a = tanggal(t.mulai, timeZone);
  const b = tanggal(t.akhir, timeZone);
  return a === b ? a : `${a} s.d. ${b}`;
}

const MARGIN = 28;
const PAD = 3;
const HURUF = 8;
const GARIS = "#555";
const LATAR_JUDUL = "#E2F1EF";
const LATAR_SELANG = "#F6F8F9";

/** Kolom tabel rincian (total 539 = A4 tegak dikurangi margin). `tim` = sel gabungan per tim. */
const KOLOM_TIM = [
  { judul: "Tim", lebar: 28, rata: "center", tim: true },
  { judul: "Nama Petugas", lebar: 160 },
  { judul: "NIP", lebar: 110 },
  { judul: "Peran", lebar: 70 },
  { judul: "Kertas Kerja", lebar: 46, rata: "center", tim: true },
  { judul: "Tanggal Sensus", lebar: 75, rata: "center", tim: true },
  { judul: "RW", lebar: 50, rata: "center", tim: true },
];

const KOLOM_REKAP = [
  { judul: "No", lebar: 26, rata: "center" },
  { judul: "Kecamatan", lebar: 125 },
  { judul: "Kelurahan", lebar: 158 },
  { judul: "Tim", lebar: 70, rata: "center" },
  { judul: "Petugas", lebar: 70, rata: "center" },
  { judul: "Kertas Kerja", lebar: 90, rata: "center" },
];

const lebarTotal = (kolom) => kolom.reduce((n, k) => n + k.lebar, 0);

/**
 * Buffer PDF A4 tegak: judul, rekap per kelurahan (jumlah tim, petugas,
 * kertas kerja), lalu rincian tiap kelurahan - satu blok per tim berisi
 * anggotanya (nama, NIP, penanggung jawab / anggota) dengan jumlah kertas
 * kerja, rentang tanggal sensus, dan RW yang didatangi. Judul tabel berulang
 * di halaman berikutnya; satu tim tidak pernah terpotong antarhalaman.
 *
 * @param {object[]} kelompok  hasil susunTimPerKelurahan
 * @param {{ judulWilayah?: string, dicetak?: Date, timezone: string }} opsi
 */
function kePdfTim(kelompok, { judulWilayah = "", dicetak = new Date(), timezone }) {
  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    bufferPages: true,
    info: { Title: `Daftar Petugas dan Tim per Kelurahan${judulWilayah ? ` - ${judulWilayah}` : ""}`, Creator: "Sensus Pajak" },
  });
  const potongan = [];
  doc.on("data", (b) => potongan.push(b));
  const selesai = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(potongan)));
    doc.on("error", reject);
  });

  const bawah = () => doc.page.height - MARGIN - 14; // sisakan tempat nomor halaman
  const font = (tebal = false, miring = false) =>
    doc.font(tebal ? "Helvetica-Bold" : miring ? "Helvetica-Oblique" : "Helvetica").fontSize(HURUF);
  const tinggiTeks = (s, lebar) => doc.heightOfString(s || " ", { width: lebar - PAD * 2 }) + PAD * 2;

  const sel = (x, y, lebar, tinggi, teks, { rata = "left", tebal = false, latar = null, tengah = false } = {}) => {
    if (latar) doc.rect(x, y, lebar, tinggi).fill(latar);
    font(tebal);
    doc.fillColor("#000");
    const ty = tengah ? y + (tinggi - doc.heightOfString(teks || " ", { width: lebar - PAD * 2 })) / 2 : y + PAD;
    if (teks) doc.text(teks, x + PAD, ty, { width: lebar - PAD * 2, align: rata });
    doc.rect(x, y, lebar, tinggi).lineWidth(0.5).stroke(GARIS);
  };

  const judulTabel = (kolom, y) => {
    font(true);
    const t = Math.max(...kolom.map((k) => tinggiTeks(k.judul, k.lebar)));
    let x = MARGIN;
    for (const k of kolom) {
      sel(x, y, k.lebar, t, k.judul, { rata: "center", tebal: true, latar: LATAR_JUDUL, tengah: true });
      x += k.lebar;
    }
    return y + t;
  };

  // Kepala dokumen.
  doc.font("Helvetica-Bold").fontSize(12).text("DAFTAR PETUGAS DAN TIM SENSUS PAJAK PER KELURAHAN", { align: "center" });
  doc.moveDown(0.6);
  const dalam = kelompok.filter((k) => !k.luar);
  const r = ringkasTim(kelompok);
  const info = [
    ["Wilayah", judulWilayah || "Kota Banjarbaru"],
    ["Jumlah", `${r.tim} tim, ${r.petugas} petugas, ${r.kertasKerja} kertas kerja berisi data di ${r.kelurahanBertim} dari ${r.kelurahan} kelurahan`],
    ["Dicetak", tanggal(dicetak, timezone)],
  ];
  for (const [k, v] of info) {
    const y = doc.y;
    doc.font("Helvetica").fontSize(8.5).fillColor("#000").text(k, MARGIN, y, { width: 60 });
    doc.text(`: ${v}`, MARGIN + 60, y, { width: lebarTotal(KOLOM_TIM) - 60 });
  }
  doc.moveDown(0.4);
  doc
    .font("Helvetica-Oblique")
    .fontSize(7.5)
    .fillColor("#555")
    .text(
      "Kelurahan menurut letak objek pajak di kertas kerja (isian petugas, atau titik koordinat di peta BPN). Satu tim = susunan anggota yang sama; petugas yang ikut beberapa tim tercantum di tiap timnya. Kertas kerja yang belum berisi data tidak dihitung.",
      MARGIN,
      doc.y,
      { width: lebarTotal(KOLOM_TIM) }
    );
  doc.moveDown(0.8);

  // Rekap per kelurahan (lebih dari satu kelurahan saja).
  if (kelompok.length > 1) {
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#000").text("REKAP PER KELURAHAN", MARGIN);
    doc.moveDown(0.3);
    let y = judulTabel(KOLOM_REKAP, doc.y);
    const barisRekap = kelompok.map((k, i) => [
      String(i + 1),
      k.kecamatan || "-",
      k.kelurahan,
      String(k.jumlahTim),
      String(k.jumlahPetugas),
      String(k.jumlahKk),
    ]);
    if (dalam.length > 1) {
      barisRekap.push(["", "", "Jumlah", String(r.tim), String(r.petugas), String(r.kertasKerja)]);
    }
    barisRekap.forEach((isi, i) => {
      const jumlah = dalam.length > 1 && i === barisRekap.length - 1;
      font(jumlah);
      const t = Math.max(...KOLOM_REKAP.map((k, j) => tinggiTeks(isi[j], k.lebar)));
      if (y + t > bawah()) {
        doc.addPage();
        y = judulTabel(KOLOM_REKAP, MARGIN);
      }
      let x = MARGIN;
      KOLOM_REKAP.forEach((k, j) => {
        sel(x, y, k.lebar, t, isi[j], {
          rata: jumlah && j === 2 ? "right" : k.rata,
          tebal: jumlah,
          latar: jumlah ? LATAR_JUDUL : i % 2 ? LATAR_SELANG : null,
        });
        x += k.lebar;
      });
      y += t;
    });
    doc.x = MARGIN;
    doc.y = y + 16;
  }

  // Rincian per kelurahan.
  const lebar = lebarTotal(KOLOM_TIM);
  const judulKelurahan = (k, lanjutan = false) => {
    const nama = k.luar ? "Kelurahan belum diketahui / di luar Banjarbaru" : `Kel. ${k.kelurahan} - Kec. ${k.kecamatan}`;
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#000")
      .text(`${nama}${lanjutan ? " (lanjutan)" : ""}`, MARGIN, doc.y, { width: lebar });
    if (!lanjutan) {
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#555")
        .text(`${k.jumlahTim} tim · ${k.jumlahPetugas} petugas · ${k.jumlahKk} kertas kerja`, MARGIN, doc.y, {
          width: lebar,
        });
    }
    doc.fillColor("#000");
    doc.moveDown(0.3);
    return doc.y;
  };

  /** Tinggi tiap baris anggota satu tim, dengan baris terakhir dilebarkan bila sel gabungan lebih tinggi. */
  const ukurTim = (isiAnggota, isiTim) => {
    // Penanggung jawab dicetak tebal: diukur dengan huruf tebal juga.
    const tinggi = isiAnggota.map((isi, n) => {
      font(n === 0);
      return Math.max(...KOLOM_TIM.map((k, j) => (k.tim ? 0 : tinggiTeks(isi[j], k.lebar))));
    });
    font();
    const perlu = Math.max(...KOLOM_TIM.map((k, j) => (k.tim ? tinggiTeks(isiTim[j], k.lebar) : 0)));
    const total = tinggi.reduce((n, t) => n + t, 0);
    if (perlu > total) tinggi[tinggi.length - 1] += perlu - total;
    return { tinggi, total: Math.max(total, perlu) };
  };

  kelompok.forEach((k) => {
    // Judul kelurahan + judul tabel + tim pertama harus muat bersama.
    const timPertama = k.tim[0];
    const perluAwal = 50 + (timPertama ? timPertama.anggota.length * 14 + 10 : 16);
    if (doc.y + perluAwal > bawah()) doc.addPage();

    let y = judulKelurahan(k);
    if (k.tim.length === 0) {
      doc.font("Helvetica-Oblique").fontSize(8.5).fillColor("#555").text("Belum ada tim yang mendata di kelurahan ini.", MARGIN, y);
      doc.fillColor("#000");
      doc.moveDown(1.2);
      return;
    }
    y = judulTabel(KOLOM_TIM, y);

    k.tim.forEach((t, i) => {
      const isiTim = KOLOM_TIM.map((kol) => {
        if (kol.judul === "Tim") return String(i + 1);
        if (kol.judul === "Kertas Kerja") return String(t.kertasKerja);
        if (kol.judul === "Tanggal Sensus") return rentangTanggal(t, timezone);
        if (kol.judul === "RW") return t.rw.join(", ") || "-";
        return "";
      });
      const isiAnggota = t.anggota.map((p, n) =>
        KOLOM_TIM.map((kol) => {
          if (kol.judul === "Nama Petugas") return p.nama;
          if (kol.judul === "NIP") return p.nip || "-";
          if (kol.judul === "Peran") return n === 0 ? "Penanggung jawab" : "Anggota";
          return "";
        })
      );
      const { tinggi, total } = ukurTim(isiAnggota, isiTim);
      if (y + total > bawah()) {
        doc.addPage();
        doc.y = MARGIN;
        y = judulTabel(KOLOM_TIM, judulKelurahan(k, true));
      }
      const latar = i % 2 ? LATAR_SELANG : null;
      // Sel gabungan per tim.
      let x = MARGIN;
      KOLOM_TIM.forEach((kol, j) => {
        if (kol.tim) sel(x, y, kol.lebar, total, isiTim[j], { rata: kol.rata, latar, tengah: true });
        x += kol.lebar;
      });
      // Satu baris per anggota.
      let ya = y;
      isiAnggota.forEach((isi, n) => {
        let xa = MARGIN;
        KOLOM_TIM.forEach((kol, j) => {
          if (!kol.tim) sel(xa, ya, kol.lebar, tinggi[n], isi[j], { rata: kol.rata, latar, tebal: n === 0 && j === 1 });
          xa += kol.lebar;
        });
        ya += tinggi[n];
      });
      y += total;
    });
    doc.x = MARGIN;
    doc.y = y + 16;
  });

  // Nomor halaman.
  const { start, count } = doc.bufferedPageRange();
  for (let p = start; p < start + count; p++) {
    doc.switchToPage(p);
    // Di bawah margin bawah: tanpa ini pdfkit menambah halaman kosong.
    doc.page.margins.bottom = 0;
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor("#555")
      .text(`Petugas & tim per kelurahan - Halaman ${p - start + 1} dari ${count}`, MARGIN, doc.page.height - MARGIN - 8, {
        width: lebar,
        align: "right",
        lineBreak: false,
      });
  }

  doc.end();
  return selesai;
}

module.exports = { susunTimPerKelurahan, ringkasTim, kePdfTim };
