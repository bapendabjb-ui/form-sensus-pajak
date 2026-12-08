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
const PERAN_SUBJEK = ["nama", "statusWp", "nik", "npwp", "telepon", "alamatWp", "rtrwWp", "wilayahWp"];

const LABEL_NAMA = /\bnama\b/i;
const LABEL_BUKAN_NAMA = /\b(petugas|usaha|tempat|toko|jalan|objek|bangunan|perumahan|kompleks)\b/i;
const LABEL_LETAK_OP = /\b(letak|alamat|jalan|lokasi)\b.*\bobjek\b|\bobjek\b.*\b(letak|alamat|jalan|lokasi)\b/i;
const LABEL_ALAMAT = /\b(alamat|jalan)\b/i;
const LABEL_TELEPON = /\b(telepon|telpon|telp|tlp|hp|handphone|ponsel|whatsapp|wa|kontak)\b/i;
const LABEL_STATUS_WP = /\bstatus\b.*\b(wajib\s*pajak|subjek|wp|pemilik|kepemilikan)\b/i;
const LABEL_LUAS_TANAH = /\bluas\b.*\b(tanah|bumi)\b/i;
const LABEL_LUAS_BANGUNAN = /\bluas\b.*\bbangunan\b/i;

/**
 * Peran sebuah pertanyaan di daftar EPBB, atau null bila tidak dipakai:
 * nop, nama, nik, npwp, niknpwp, telepon, teleponTeks, alamatWp, rtrwWp,
 * wilayahWp, letakOp, rtrwOp, wilayahOp, luas, luasTanah, luasBangunan.
 * Nomor telepon yang ditanyakan lewat pertanyaan teks / angka biasa (bukan
 * tipe Telepon) dikenali dari labelnya.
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
    case "dropdown":
    case "radio":
      // "Status Wajib Pajak" (pemilik / penyewa / pengelola ...) = status subjek di SPOP.
      return LABEL_STATUS_WP.test(label) ? "statusWp" : null;
    case "number":
      if (epbb === "luas_tanah" || LABEL_LUAS_TANAH.test(label)) return "luasTanah";
      if (epbb === "luas_bangunan" || LABEL_LUAS_BANGUNAN.test(label)) return "luasBangunan";
      if (LABEL_TELEPON.test(label)) return "teleponTeks";
      return null;
    case "text":
    case "paragraph":
      if (epbb === "nama_wp") return "nama";
      if (epbb === "letak_op" || epbb === "jalan_op") return "letakOp";
      if (epbb === "letak_sp" || epbb === "jalan_sp") return "alamatWp";
      if (epbb) return null;
      if (LABEL_TELEPON.test(label)) return "teleponTeks";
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
    case "teleponTeks":
      return { telepon: bersih(v) };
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

/**
 * Sumber "Isi dari EPBB" yang dibandingkan -> nama singkatnya di keterangan.
 * status_bayar bukan data objek / subjek, jadi tidak dihitung.
 */
const NAMA_SUMBER = {
  nama_wp: "Nama WP",
  letak_op: "Letak OP",
  jalan_op: "Alamat OP",
  rtrw_op: "RT/RW OP",
  wilayah_op: "Kel/Kec OP",
  letak_sp: "Letak WP",
  jalan_sp: "Alamat WP",
  rtrw_sp: "RT/RW WP",
  wilayah_sp: "Kel/Kec WP",
  kelurahan_sp: "Kelurahan WP",
  luas_op: "Luas",
  luas_tanah: "Luas tanah",
  luas_bangunan: "Luas bangunan",
};

/** Label status EPBB untuk Excel & keterangan. */
const STATUS_EPBB = {
  baru: "Objek baru",
  berubah: "Berubah",
  belum: "Belum dibandingkan",
  sama: "Sama dengan EPBB",
};

/** Objek yang perlu diinput / diperbarui di EPBB: semua kecuali yang sama persis. */
const perluUpdate = (o) => o.statusEpbb !== "sama";

const nilaiTerisi = (v) => {
  if (v === null || v === undefined) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "object") return Object.values(v).some((x) => terisi(typeof x === "string" ? x.trim() : x));
  return String(v).trim() !== "";
};

/**
 * Bandingkan satu data PBB dengan EPBB lewat penanda `jawaban.dariEpbb`: true
 * selama isiannya masih persis hasil "Isi ke Formulir", dilepas begitu petugas
 * mengubahnya (lihat src/entri.js).
 *
 * @returns {{ status: "baru"|"berubah"|"belum"|"sama", berubah: string[] }}
 *   baru    : belum ada NOP
 *   belum   : tidak satu pun isian diisi otomatis dari EPBB - tidak bisa dipastikan sama
 *   berubah : ada isian bersumber EPBB yang diubah / ditambah petugas
 *   sama    : semua isian bersumber EPBB masih asli
 */
function bandingEpbb(e, pertanyaan, nop) {
  const jawaban = new Map((e.jawaban || []).map((j) => [j.pertanyaanId, j]));
  let asli = 0;
  const berubah = [];
  for (const q of pertanyaan) {
    const nama = NAMA_SUMBER[q.isiEpbb];
    const j = jawaban.get(q.id);
    if (!nama || !j || !nilaiTerisi(j.nilai)) continue;
    if (j.dariEpbb) asli++;
    else if (!berubah.includes(nama)) berubah.push(nama);
  }
  const status = !nop ? "baru" : asli === 0 ? "belum" : berubah.length ? "berubah" : "sama";
  return { status, berubah };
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
  const pertanyaanForm = new Map(formulir.map((f) => [f.id, f.pertanyaan]));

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
      const banding = bandingEpbb(e, pertanyaanForm.get(e.formulirId), d.nop);
      return {
        statusEpbb: banding.status,
        berubahEpbb: banding.berubah,
        nop: d.nop || "",
        nama: d.nama || "",
        statusWp: d.statusWp || "",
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
  // NOP yang tercatat di lebih dari satu data: jumlahnya, 0 bila tidak ganda.
  for (const o of hasil) o.nopGanda = o.nop && jumlahNop.get(o.nop) > 1 ? jumlahNop.get(o.nop) : 0;
  return hasil;
}

/** "Berubah: Nama WP, RT/RW OP" / "Sama dengan EPBB" ... untuk kolom Status EPBB. */
const teksStatusEpbb = (o) =>
  o.statusEpbb === "berubah" && o.berubahEpbb.length
    ? `${STATUS_EPBB.berubah}: ${o.berubahEpbb.join(", ")}`
    : STATUS_EPBB[o.statusEpbb];

/** Ringkasan untuk layar ekspor. */
function ringkasEpbb(daftar) {
  return {
    objek: daftar.length,
    tanpaNop: daftar.filter((o) => !o.nop).length,
    nopGanda: daftar.filter((o) => o.nopGanda > 0).length,
    perluUpdate: daftar.filter(perluUpdate).length,
    sama: daftar.filter((o) => o.statusEpbb === "sama").length,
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
    "Status Wajib Pajak",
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
    "Status EPBB",
    "Sudah Input EPBB",
  ];
  const baris = daftar.map((o, i) => {
    const wp = o.wilayahWp || {};
    const op = o.wilayahOp || {};
    return [
      { teks: String(i + 1), angka: i + 1, format: "0" },
      teks(formatNop(o.nop)),
      teks(o.nama),
      teks(o.statusWp),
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
      teks(teksStatusEpbb(o)),
      teks(""),
    ];
  });
  return { header, baris };
}

const rtRw = ({ rt, rw }) => (rt || rw ? `${rt || "-"}/${rw || "-"}` : "");

/** "JL. MAWAR NO. 5, Kel. Palam" untuk PDF - RT/RW di kolomnya sendiri. */
function alamatWpRingkas(o) {
  const w = o.wilayahWp || {};
  return [
    o.alamatWp,
    w.kelurahan && `Kel. ${w.kelurahan}`,
    w.kabupaten && !/banjarbaru/i.test(w.kabupaten) && w.kabupaten,
  ]
    .filter(Boolean)
    .join(", ");
}

const SUBJEK = "SUBJEK PAJAK";
const OBJEK = "OBJEK PAJAK";

/**
 * Kolom PDF: lebar (pt, total 786 = A4 mendatar dikurangi margin), isinya, dan
 * `grup` - judul kelompok di atas judul kolom (kolom bersebelahan dengan grup
 * yang sama berbagi satu sel kelompok).
 */
const KOLOM_PDF = [
  { judul: "No", lebar: 20, rata: "center", isi: (o, i) => String(i + 1) },
  { judul: "NOP", lebar: 94, isi: (o) => formatNop(o.nop) || "-" },
  { grup: SUBJEK, judul: "Nama", lebar: 88, isi: (o) => o.nama },
  {
    grup: SUBJEK,
    judul: "NIK / NPWP",
    lebar: 80,
    isi: (o) => [o.nik, o.npwp && `NPWP ${o.npwp}`].filter(Boolean).join(" "),
  },
  { grup: SUBJEK, judul: "Status", lebar: 46, isi: (o) => o.statusWp },
  { grup: SUBJEK, judul: "No. Telepon", lebar: 62, isi: (o) => o.telepon },
  { grup: SUBJEK, judul: "Alamat", lebar: 88, isi: alamatWpRingkas },
  { grup: SUBJEK, judul: "RT/RW", lebar: 36, rata: "center", isi: (o) => rtRw(o.rtrwWp) },
  { grup: OBJEK, judul: "Letak", lebar: 84, isi: (o) => o.letakOp },
  { grup: OBJEK, judul: "RT/RW", lebar: 36, rata: "center", isi: (o) => rtRw(o.rtrwOp) },
  { grup: OBJEK, judul: "L. Tanah (m²)", lebar: 40, rata: "right", isi: (o) => groupNum(o.luasTanah ?? "") },
  { grup: OBJEK, judul: "L. Bgn (m²)", lebar: 40, rata: "right", isi: (o) => groupNum(o.luasBangunan ?? "") },
  { judul: "Kertas Kerja", lebar: 46, rata: "center", isi: (o) => o.kertasKerja },
  { judul: "Input", lebar: 26, rata: "center", isi: () => "" },
];

const MARGIN = 28;
const PAD = 3;
const HURUF = 7.5;

/**
 * Buffer PDF: A4 mendatar, judul dan wilayah di atas, tabel dengan judul kolom
 * berulang tiap halaman, kolom "Input" kosong untuk dicentang petugas EPBB,
 * dan nomor halaman di bawah.
 *
 * @param {object[]} daftar  hasil susunObjekEpbb
 * @param {{ kecamatan: string, kelurahan: string, dicetak: Date, timezone: string, hanyaBerubah?: boolean }} info
 *        `hanyaBerubah`: daftarnya sudah disaring ke yang perlu diupdate (judul menyesuaikan)
 */
function kePdf(daftar, { kecamatan, kelurahan, dicetak = new Date(), timezone, hanyaBerubah = false }) {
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
  const judul = hanyaBerubah
    ? "DAFTAR OBJEK PAJAK PBB-P2 YANG BERUBAH - HASIL SENSUS PAJAK"
    : "DAFTAR OBJEK PAJAK PBB-P2 HASIL SENSUS PAJAK";
  doc.font("Helvetica-Bold").fontSize(12).text(judul, { align: "center" });
  const sub = hanyaBerubah
    ? "untuk diperbarui di EPBB (SISMIOP) - objek yang sama persis dengan EPBB tidak dicantumkan"
    : "untuk diinput ke EPBB (SISMIOP)";
  doc.font("Helvetica").fontSize(9).text(sub, { align: "center" });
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

  /**
   * Judul tabel dua tingkat: sel kelompok (SUBJEK PAJAK / OBJEK PAJAK) di atas
   * judul kolomnya; kolom tanpa kelompok memakai sel setinggi dua tingkat itu.
   */
  const gambarJudul = (y) => {
    doc.font("Helvetica-Bold").fontSize(HURUF);
    const tinggi = (s, lebar) => doc.heightOfString(s, { width: lebar - PAD * 2 }) + PAD * 2;
    const t1 = tinggi("X", 100);
    const t2 = Math.max(
      ...KOLOM_PDF.map((k) => (k.grup ? tinggi(k.judul, k.lebar) : tinggi(k.judul, k.lebar) - t1))
    );
    const t = t1 + t2;
    doc.rect(MARGIN, y, lebarTotal, t).fill("#E2F1EF");
    doc.fillColor("#000").font("Helvetica-Bold").fontSize(HURUF);
    let x = MARGIN;
    KOLOM_PDF.forEach((k, i) => {
      if (!k.grup) {
        doc.text(k.judul, x + PAD, y + PAD, { width: k.lebar - PAD * 2, align: "center" });
        doc.rect(x, y, k.lebar, t).lineWidth(0.5).stroke("#555");
      } else {
        if (KOLOM_PDF[i - 1]?.grup !== k.grup) {
          let lebarGrup = 0;
          for (let n = i; n < KOLOM_PDF.length && KOLOM_PDF[n].grup === k.grup; n++) lebarGrup += KOLOM_PDF[n].lebar;
          doc.text(k.grup, x + PAD, y + PAD, { width: lebarGrup - PAD * 2, align: "center" });
          doc.rect(x, y, lebarGrup, t1).lineWidth(0.5).stroke("#555");
        }
        doc.text(k.judul, x + PAD, y + t1 + PAD, { width: k.lebar - PAD * 2, align: "center" });
        doc.rect(x, y + t1, k.lebar, t2).lineWidth(0.5).stroke("#555");
      }
      x += k.lebar;
    });
    return y + t;
  };

  let y = gambarJudul(doc.y);

  if (daftar.length === 0) {
    doc.font("Helvetica-Oblique").fontSize(9).text("Belum ada data PBB di kelurahan ini.", MARGIN, y + 8);
  }

  daftar.forEach((o, i) => {
    const isi = KOLOM_PDF.map((k) => bersih(k.isi(o, i)));
    if (y + tinggiBaris(isi, false) > bawah) {
      doc.addPage();
      y = gambarJudul(MARGIN);
    }
    y = gambarBaris(isi, y, { latar: i % 2 ? "#F6F8F9" : null });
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
      .text(`Kel. ${kelurahan} - Halaman ${p - start + 1} dari ${count}`, MARGIN, doc.page.height - MARGIN - 8, {
        width: lebarTotal,
        align: "right",
        lineBreak: false,
      });
  }

  doc.end();
  return selesai;
}

module.exports = { peranPertanyaan, susunObjekEpbb, perluUpdate, ringkasEpbb, tabelEpbb, kePdf, STATUS_EPBB };
