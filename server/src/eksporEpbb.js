"use strict";

/**
 * Daftar objek PBB per kelurahan untuk diinput ke EPBB (SISMIOP) - Excel dan
 * PDF. Murni tanpa database; query & rutenya di routes/ekspor.js.
 *
 * Satu baris per data formulir PBB (formulir yang punya pertanyaan NOP PBB)
 * dengan kolom tetap mengikuti isian SPOP: NOP, data wajib pajak, letak objek,
 * RT/RW, luas tanah & bangunan. Pertanyaannya dikenali dari tipe, sumber
 * "Isi dari EPBB", lalu labelnya (lihat peranPertanyaan), jadi susunan
 * formulir boleh berbeda-beda.
 *
 * Data wajib pajak yang tidak ada di formulir PBB (mis. NIK & telepon di
 * formulir Identitas Wajib Pajak) diambil dari data lain di kertas kerja yang
 * sama. Data objek (NOP, letak, RT/RW, luas) hanya dari formulir PBB itu
 * sendiri: satu kertas kerja bisa berisi beberapa NOP.
 */

const PDFDocument = require("pdfkit");
const { formatNop, formatNpwp, formatNomorTelepon, groupNum } = require("./format");
const { bentukTim, petaJawaban } = require("./bentuk");
const { rincianWilayah } = require("./wilayah");
const { pertanyaanObjek } = require("./eksporWilayah");

/** Peran yang boleh diambil dari formulir lain di kertas kerja yang sama. */
const PERAN_SUBJEK = ["nama", "nik", "npwp", "telepon", "alamatWp", "rtrwWp", "wilayahWp"];

const LABEL_NAMA = /\bnama\b/i;
const LABEL_BUKAN_NAMA = /\b(petugas|usaha|tempat|toko|jalan|objek|bangunan|perumahan|kompleks)\b/i;
const LABEL_LETAK_OP = /\b(letak|alamat|jalan|lokasi)\b.*\bobjek\b|\bobjek\b.*\b(letak|alamat|jalan|lokasi)\b/i;
const LABEL_ALAMAT = /\b(alamat|jalan)\b/i;
const LABEL_LUAS_TANAH = /\bluas\b.*\b(tanah|bumi)\b/i;
const LABEL_LUAS_BANGUNAN = /\bluas\b.*\bbangunan\b/i;

/**
 * Peran sebuah pertanyaan di daftar EPBB, atau null bila tidak dipakai:
 * nop, nama, nik, npwp, niknpwp, telepon, alamatWp, rtrwWp, wilayahWp,
 * letakOp, rtrwOp, wilayahOp, luas, luasTanah, luasBangunan.
 */
function peranPertanyaan(q) {
  const label = q.label || "";
  const epbb = q.isiEpbb || "";
  switch (q.tipe) {
    case "nop":
    case "nik":
    case "npwp":
    case "niknpwp":
    case "telepon":
    case "luas":
      return q.tipe;
    case "wilayah":
      return pertanyaanObjek(q) ? "wilayahOp" : "wilayahWp";
    case "rtrw":
      return pertanyaanObjek(q) ? "rtrwOp" : "rtrwWp";
    case "number":
      if (epbb === "luas_tanah" || LABEL_LUAS_TANAH.test(label)) return "luasTanah";
      if (epbb === "luas_bangunan" || LABEL_LUAS_BANGUNAN.test(label)) return "luasBangunan";
      return null;
    case "text":
    case "paragraph":
      if (epbb === "nama_wp") return "nama";
      if (epbb === "letak_op" || epbb === "jalan_op") return "letakOp";
      if (epbb === "letak_sp" || epbb === "jalan_sp") return "alamatWp";
      if (epbb) return null;
      if (LABEL_LETAK_OP.test(label)) return "letakOp";
      if (LABEL_NAMA.test(label) && !LABEL_BUKAN_NAMA.test(label)) return "nama";
      if (LABEL_ALAMAT.test(label)) return "alamatWp";
      return null;
    default:
      return null;
  }
}

const bersih = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();

const angka = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const objek = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** Isi peran dari satu jawaban -> potongan data { peran: nilai }. */
function nilaiPeran(peran, v) {
  switch (peran) {
    case "nop":
      return { nop: String(v ?? "").replace(/\D/g, "") };
    case "nik":
      return { nik: bersih(v) };
    case "npwp":
      return { npwp: formatNpwp(v) };
    case "niknpwp":
      return { nik: bersih(objek(v).nik), npwp: formatNpwp(objek(v).npwp) };
    case "telepon":
      return {
        telepon: (Array.isArray(v) ? v : [])
          .filter((r) => r && r.nomor)
          .map((r) => formatNomorTelepon(r.nomor))
          .join("; "),
      };
    case "luas":
      return { luasTanah: angka(objek(v).tanah), luasBangunan: angka(objek(v).bangunan) };
    case "luasTanah":
    case "luasBangunan":
      return { [peran]: angka(v) };
    case "rtrwWp":
    case "rtrwOp":
      return { [peran]: { rt: bersih(objek(v).rt), rw: bersih(objek(v).rw) } };
    case "wilayahWp":
    case "wilayahOp": {
      const w = rincianWilayah(v);
      return w.kecamatan ? { [peran]: w } : {};
    }
    default:
      return { [peran]: bersih(v) };
  }
}

const terisi = (v) => {
  if (v === null || v === undefined || v === "") return false;
  if (typeof v === "object") return Object.values(v).some((x) => x !== "" && x !== null && x !== undefined);
  return true;
};

/** Data per peran dari satu entri; yang pertama terisi (urut pertanyaan) dipakai. */
function dataEntri(e, perPertanyaan) {
  const j = petaJawaban(e.jawaban);
  const hasil = {};
  for (const [id, peran] of perPertanyaan) {
    if (j[id] === undefined || j[id] === null) continue;
    for (const [k, v] of Object.entries(nilaiPeran(peran, j[id]))) {
      if (!terisi(hasil[k]) && terisi(v)) hasil[k] = v;
    }
  }
  return hasil;
}

const pembanding = new Intl.Collator("id", { numeric: true, sensitivity: "base" }).compare;

/**
 * Objek PBB yang masuk daftar.
 *
 * @param {object[]} entri  entri (+ jawaban, + kertasKerja dengan tim) - seluruh
 *        data kertas kerjanya, supaya data wajib pajak bisa diambil dari formulir lain
 * @param {object[]} formulir  formulir (+ pertanyaan) entri-entri itu, urut bank formulir
 * @param {object} [o]
 * @param {(e: object) => boolean} [o.ikut]  saringan data PBB (mis. kelurahan objek)
 * @returns {object[]} urut NOP (yang tanpa NOP di akhir, urut nomor kertas kerja)
 */
function susunObjekEpbb(entri, formulir, { ikut = () => true } = {}) {
  const peranForm = new Map(
    formulir.map((f) => [
      f.id,
      f.pertanyaan.map((q) => [q.id, peranPertanyaan(q)]).filter(([, peran]) => peran),
    ])
  );
  const formPbb = new Set([...peranForm].filter(([, d]) => d.some(([, p]) => p === "nop")).map(([id]) => id));
  const urutForm = new Map(formulir.map((f, i) => [f.id, i]));

  // Data wajib pajak dari formulir bukan PBB, per kertas kerja (urut formulir, lalu waktu input).
  const lainPerKk = new Map();
  const urutEntri = [...entri].sort(
    (a, b) => urutForm.get(a.formulirId) - urutForm.get(b.formulirId) || a.createdAt - b.createdAt || a.id - b.id
  );
  for (const e of urutEntri) {
    if (formPbb.has(e.formulirId) || !peranForm.has(e.formulirId)) continue;
    const d = dataEntri(e, peranForm.get(e.formulirId));
    const kk = lainPerKk.get(e.kertasKerjaId) || {};
    for (const k of PERAN_SUBJEK) if (!terisi(kk[k]) && terisi(d[k])) kk[k] = d[k];
    lainPerKk.set(e.kertasKerjaId, kk);
  }

  const hasil = entri
    .filter((e) => formPbb.has(e.formulirId) && ikut(e))
    .map((e) => {
      const d = dataEntri(e, peranForm.get(e.formulirId));
      const lain = lainPerKk.get(e.kertasKerjaId) || {};
      for (const k of PERAN_SUBJEK) if (!terisi(d[k]) && terisi(lain[k])) d[k] = lain[k];
      const kk = e.kertasKerja || {};
      return {
        nop: d.nop || "",
        nama: d.nama || "",
        nik: d.nik || "",
        npwp: d.npwp || "",
        telepon: d.telepon || "",
        alamatWp: d.alamatWp || "",
        rtrwWp: d.rtrwWp || { rt: "", rw: "" },
        wilayahWp: d.wilayahWp || null,
        letakOp: d.letakOp || "",
        rtrwOp: d.rtrwOp || { rt: "", rw: "" },
        wilayahOp: d.wilayahOp || null,
        luasTanah: d.luasTanah ?? null,
        luasBangunan: d.luasBangunan ?? null,
        kertasKerja: kk.nomor || "",
        petugas: bentukTim(kk.petugas || []).map((p) => p.nama).join(", "),
        waktu: e.createdAt,
        berkasLengkap: e.berkasLengkap !== false,
        catatanBerkas: bersih(e.catatanBerkas),
      };
    })
    .sort(
      (a, b) =>
        Boolean(b.nop) - Boolean(a.nop) ||
        a.nop.localeCompare(b.nop) ||
        pembanding(a.kertasKerja, b.kertasKerja) ||
        a.waktu - b.waktu
    );

  const jumlahNop = new Map();
  for (const o of hasil) if (o.nop) jumlahNop.set(o.nop, (jumlahNop.get(o.nop) || 0) + 1);
  for (const o of hasil) o.keterangan = keterangan(o, jumlahNop);
  return hasil;
}

/** Catatan untuk petugas input EPBB. */
function keterangan(o, jumlahNop) {
  const k = [];
  if (!o.nop) k.push("Belum ada NOP (objek baru?)");
  else if (o.nop.length !== 18) k.push("NOP tidak 18 digit");
  else if (jumlahNop.get(o.nop) > 1) k.push(`NOP ganda (${jumlahNop.get(o.nop)} data)`);
  if (!o.berkasLengkap) k.push(o.catatanBerkas ? `Berkas kurang: ${o.catatanBerkas}` : "Berkas kurang");
  return k.join("; ");
}

/** Ringkasan untuk layar ekspor. */
function ringkasEpbb(daftar) {
  return {
    objek: daftar.length,
    tanpaNop: daftar.filter((o) => !o.nop).length,
    nopGanda: daftar.filter((o) => /NOP ganda/.test(o.keterangan)).length,
  };
}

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

const teks = (s) => ({ teks: s === null || s === undefined ? "" : String(s) });
const luasSel = (n) => (n === null ? teks("") : { teks: groupNum(n), angka: n });

/** Tabel Excel ({ header, baris } untuk keXlsx di src/ekspor.js). */
function tabelEpbb(daftar, { timezone }) {
  const header = [
    "No",
    "NOP",
    "Nama Wajib Pajak",
    "NIK",
    "NPWP",
    "No. Telepon",
    "Alamat WP (Jalan)",
    "RT WP",
    "RW WP",
    "Kelurahan WP",
    "Kecamatan WP",
    "Kab/Kota WP",
    "Letak Objek Pajak (Jalan)",
    "RT OP",
    "RW OP",
    "Kelurahan OP",
    "Kecamatan OP",
    "Luas Tanah (m²)",
    "Luas Bangunan (m²)",
    "No. Kertas Kerja",
    "Petugas",
    "Tanggal Sensus",
    "Keterangan",
    "Sudah Input EPBB",
  ];
  const baris = daftar.map((o, i) => {
    const wp = o.wilayahWp || {};
    const op = o.wilayahOp || {};
    return [
      { teks: String(i + 1), angka: i + 1, format: "0" },
      teks(formatNop(o.nop)),
      teks(o.nama),
      teks(o.nik),
      teks(o.npwp),
      teks(o.telepon),
      teks(o.alamatWp),
      teks(o.rtrwWp.rt),
      teks(o.rtrwWp.rw),
      teks(wp.kelurahan),
      teks(wp.kecamatan),
      teks(wp.kabupaten),
      teks(o.letakOp),
      teks(o.rtrwOp.rt),
      teks(o.rtrwOp.rw),
      teks(op.kelurahan),
      teks(op.kecamatan),
      luasSel(o.luasTanah),
      luasSel(o.luasBangunan),
      teks(o.kertasKerja),
      teks(o.petugas),
      teks(tanggal(o.waktu, timezone)),
      teks(o.keterangan),
      teks(""),
    ];
  });
  return { header, baris };
}

const rtRw = ({ rt, rw }) => (rt || rw ? `${rt || "-"}/${rw || "-"}` : "");

/** "JL. MAWAR NO. 5, RT 001/RW 002, Kel. Palam" untuk PDF. */
function alamatWpRingkas(o) {
  const w = o.wilayahWp || {};
  return [
    o.alamatWp,
    (o.rtrwWp.rt || o.rtrwWp.rw) && `RT/RW ${rtRw(o.rtrwWp)}`,
    w.kelurahan && `Kel. ${w.kelurahan}`,
    w.kabupaten && !/banjarbaru/i.test(w.kabupaten) && w.kabupaten,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Kolom PDF: lebar (pt, total 786 = A4 mendatar dikurangi margin) dan isinya. */
const KOLOM_PDF = [
  { judul: "No", lebar: 22, rata: "center", isi: (o, i) => String(i + 1) },
  { judul: "NOP", lebar: 94, isi: (o) => formatNop(o.nop) || "-" },
  { judul: "Nama Wajib Pajak", lebar: 108, isi: (o) => o.nama },
  { judul: "NIK", lebar: 76, isi: (o) => o.nik },
  { judul: "Alamat Wajib Pajak", lebar: 142, isi: alamatWpRingkas },
  { judul: "Letak Objek Pajak", lebar: 110, isi: (o) => o.letakOp },
  { judul: "RT/RW OP", lebar: 38, rata: "center", isi: (o) => rtRw(o.rtrwOp) },
  { judul: "L. Tanah (m²)", lebar: 44, rata: "right", isi: (o) => groupNum(o.luasTanah ?? "") },
  { judul: "L. Bangunan (m²)", lebar: 48, rata: "right", isi: (o) => groupNum(o.luasBangunan ?? "") },
  {
    judul: "Keterangan",
    lebar: 74,
    isi: (o) => [o.keterangan, o.kertasKerja && `Kertas kerja ${o.kertasKerja}`].filter(Boolean).join("; "),
  },
  { judul: "Input", lebar: 30, rata: "center", isi: () => "" },
];

const MARGIN = 28;
const PAD = 3;
const HURUF = 7.5;

/**
 * Buffer PDF: A4 mendatar, judul dan wilayah di atas, tabel dengan judul kolom
 * berulang tiap halaman, kolom "Input" kosong untuk dicentang petugas EPBB,
 * nomor halaman di bawah, dan tempat tanda tangan di akhir.
 *
 * @param {object[]} daftar  hasil susunObjekEpbb
 * @param {{ kecamatan: string, kelurahan: string, dicetak: Date, timezone: string }} info
 */
function kePdf(daftar, { kecamatan, kelurahan, dicetak = new Date(), timezone }) {
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margin: MARGIN,
    bufferPages: true,
    info: { Title: `Daftar Objek PBB untuk EPBB - Kel. ${kelurahan}`, Creator: "Sensus Pajak" },
  });
  const potongan = [];
  doc.on("data", (b) => potongan.push(b));
  const selesai = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(potongan)));
    doc.on("error", reject);
  });

  const lebarTotal = KOLOM_PDF.reduce((n, k) => n + k.lebar, 0);
  const bawah = doc.page.height - MARGIN - 14; // sisakan tempat nomor halaman

  // Kepala dokumen (halaman pertama saja).
  doc.font("Helvetica-Bold").fontSize(12).text("DAFTAR OBJEK PAJAK PBB-P2 HASIL SENSUS PAJAK", { align: "center" });
  doc.font("Helvetica").fontSize(9).text("untuk diinput ke EPBB (SISMIOP)", { align: "center" });
  doc.moveDown(0.6);
  const info = [
    ["Kelurahan", kelurahan],
    ["Kecamatan", kecamatan],
    ["Kota", "Banjarbaru"],
    ["Jumlah objek", `${daftar.length} (${daftar.filter((o) => !o.nop).length} belum ada NOP)`],
    ["Dicetak", tanggal(dicetak, timezone)],
  ];
  for (const [k, v] of info) {
    const y = doc.y;
    doc.font("Helvetica").fontSize(8.5).text(k, MARGIN, y, { width: 70 });
    doc.text(`: ${v}`, MARGIN + 70, y);
  }
  doc.moveDown(0.6);

  const tinggiBaris = (isi, tebal) => {
    doc.font(tebal ? "Helvetica-Bold" : "Helvetica").fontSize(HURUF);
    return (
      Math.max(...KOLOM_PDF.map((k, i) => doc.heightOfString(isi[i] || " ", { width: k.lebar - PAD * 2 }))) + PAD * 2
    );
  };

  const gambarBaris = (isi, y, { tebal = false, latar = null } = {}) => {
    const t = tinggiBaris(isi, tebal);
    if (latar) doc.rect(MARGIN, y, lebarTotal, t).fill(latar);
    doc.fillColor("#000").font(tebal ? "Helvetica-Bold" : "Helvetica").fontSize(HURUF);
    let x = MARGIN;
    KOLOM_PDF.forEach((k, i) => {
      doc.text(isi[i] || "", x + PAD, y + PAD, {
        width: k.lebar - PAD * 2,
        align: tebal ? "center" : k.rata || "left",
        lineBreak: true,
      });
      doc.rect(x, y, k.lebar, t).lineWidth(0.5).stroke("#555");
      x += k.lebar;
    });
    return y + t;
  };

  const judulKolom = KOLOM_PDF.map((k) => k.judul);
  let y = gambarBaris(judulKolom, doc.y, { tebal: true, latar: "#E2F1EF" });

  if (daftar.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(9).text("Belum ada data PBB di kelurahan ini.", MARGIN, y + 8);
    y = doc.y;
  }

  daftar.forEach((o, i) => {
    const isi = KOLOM_PDF.map((k) => bersih(k.isi(o, i)));
    if (y + tinggiBaris(isi, false) > bawah) {
      doc.addPage();
      y = gambarBaris(judulKolom, MARGIN, { tebal: true, latar: "#E2F1EF" });
    }
    y = gambarBaris(isi, y, { latar: i % 2 ? "#F6F8F9" : null });
  });

  // Tanda tangan.
  const tinggiTtd = 80;
  if (y + tinggiTtd > bawah) {
    doc.addPage();
    y = MARGIN;
  }
  y += 16;
  const lebarTtd = 200;
  const ttd = [
    [MARGIN + 40, "Diperiksa oleh,"],
    [MARGIN + lebarTotal - lebarTtd - 40, "Diinput ke EPBB oleh,"],
  ];
  doc.font("Helvetica").fontSize(8.5);
  doc.text(`Banjarbaru, ${"_".repeat(24)}`, ttd[1][0], y, { width: lebarTtd, align: "center" });
  for (const [x, peran] of ttd) {
    doc.text(peran, x, y + 12, { width: lebarTtd, align: "center" });
    doc.text(`(${"_".repeat(36)})`, x, y + 60, { width: lebarTtd, align: "center" });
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
      .text(`Kel. ${kelurahan} - Halaman ${p - start + 1} dari ${count}`, MARGIN, doc.page.height - MARGIN - 8, {
        width: lebarTotal,
        align: "right",
        lineBreak: false,
      });
  }

  doc.end();
  return selesai;
}

module.exports = { peranPertanyaan, susunObjekEpbb, ringkasEpbb, tabelEpbb, kePdf };
