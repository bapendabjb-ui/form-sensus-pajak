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

const MARGIN = 40;
const LEBAR_NOMOR = 22;

/**
 * Buffer PDF A4 tegak, sederhana: per kelurahan judulnya, lalu satu baris per
 * tim berisi nama anggotanya dipisah koma (penanggung jawab dulu), mis.
 *
 *   Kelurahan Loktabat Utara (Kec. Banjarbaru Utara)
 *     1. Surya, Recky, Piya, Syahrian
 *
 * Kelurahan tanpa tim tidak dicantumkan.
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

  const lebar = doc.page.width - MARGIN * 2;
  const bawah = () => doc.page.height - MARGIN - 14; // sisakan tempat nomor halaman

  doc.font("Helvetica-Bold").fontSize(13).text("DAFTAR PETUGAS DAN TIM PER KELURAHAN", { align: "center" });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#555")
    .text(`${judulWilayah || "Kota Banjarbaru"} - dicetak ${tanggal(dicetak, timezone)}`, { align: "center" });
  doc.fillColor("#000").moveDown(1.2);

  const bertim = kelompok.filter((k) => k.tim.length > 0);
  if (bertim.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(10).text("Belum ada tim yang mendata di wilayah ini.", MARGIN);
  }

  for (const k of bertim) {
    const judul = k.luar ? "Kelurahan belum diketahui / di luar Banjarbaru" : `Kelurahan ${k.kelurahan}`;
    // Judul kelurahan tidak boleh sendirian di bawah halaman.
    if (doc.y + 40 > bawah()) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(11).text(judul, MARGIN, doc.y, { width: lebar, continued: !k.luar });
    if (!k.luar) doc.font("Helvetica").fontSize(9).fillColor("#555").text(`  (Kec. ${k.kecamatan})`);
    doc.fillColor("#000").moveDown(0.3);

    k.tim.forEach((t, i) => {
      const nama = t.anggota.map((p) => p.nama).join(", ");
      doc.font("Helvetica").fontSize(10);
      const tinggi = doc.heightOfString(nama, { width: lebar - LEBAR_NOMOR * 2 });
      if (doc.y + tinggi > bawah()) doc.addPage();
      const y = doc.y;
      doc.text(`${i + 1}.`, MARGIN + 8, y, { width: LEBAR_NOMOR - 4, align: "right" });
      doc.text(nama, MARGIN + LEBAR_NOMOR + 8, y, { width: lebar - LEBAR_NOMOR * 2 });
      doc.moveDown(0.2);
    });
    doc.moveDown(0.9);
  }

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
      .text(`Halaman ${p - start + 1} dari ${count}`, MARGIN, doc.page.height - MARGIN + 10, {
        width: lebar,
        align: "right",
        lineBreak: false,
      });
  }

  doc.end();
  return selesai;
}

module.exports = { susunTimPerKelurahan, ringkasTim, kePdfTim };
