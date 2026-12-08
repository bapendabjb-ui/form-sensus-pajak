"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const ExcelJS = require("exceljs");
const { peranPertanyaan, susunObjekEpbb, perluUpdate, ringkasEpbb, kePdf, keXlsx } = require("../src/eksporEpbb");

const q = (id, tipe, label = "", isiEpbb = "") => ({ id, tipe, label, isiEpbb });

test("peranPertanyaan mengenali isian SPOP dari tipe, sumber EPBB, dan label", () => {
  assert.equal(peranPertanyaan(q(1, "nop", "NOP")), "nop");
  assert.equal(peranPertanyaan(q(1, "text", "Nama Subjek Pajak")), "nama");
  assert.equal(peranPertanyaan(q(1, "text", "Nama Usaha")), null);
  assert.equal(peranPertanyaan(q(1, "text", "Pemilik", "nama_wp")), "nama");
  assert.equal(peranPertanyaan(q(1, "paragraph", "Alamat Wajib Pajak")), "alamatWp");
  assert.equal(peranPertanyaan(q(1, "text", "Alamat Objek Pajak")), "letakOp");
  assert.equal(peranPertanyaan(q(1, "text", "Letak", "letak_op")), "letakOp");
  assert.equal(peranPertanyaan(q(1, "wilayah", "Kecamatan dan Kelurahan Objek Pajak")), "wilayahOp");
  assert.equal(peranPertanyaan(q(1, "wilayah", "Kecamatan dan Kelurahan Subjek Pajak")), "wilayahWp");
  assert.equal(peranPertanyaan(q(1, "rtrw", "RT/RW Wajib Pajak")), "rtrwWp");
  assert.equal(peranPertanyaan(q(1, "rtrw", "")), "rtrwOp", "label netral = objek");
  assert.equal(peranPertanyaan(q(1, "number", "Luas Bumi")), "luasTanah");
  assert.equal(peranPertanyaan(q(1, "number", "Luas Bangunan (m2)")), "luasBangunan");
  assert.equal(peranPertanyaan(q(1, "number", "Jumlah Lantai")), null);
});

const identitas = {
  id: 1,
  judul: "Identitas Wajib Pajak",
  pertanyaan: [q(11, "nik", "NIK"), q(12, "paragraph", "Alamat Wajib Pajak"), q(13, "telepon", "Telepon")],
};
const pbb = {
  id: 2,
  judul: "PBB-P2",
  pertanyaan: [
    q(21, "nop", "NOP"),
    q(22, "text", "Nama Subjek Pajak"),
    q(23, "wilayah", "Kecamatan dan Kelurahan Objek Pajak"),
    q(24, "rtrw", "RT/RW Objek Pajak"),
    q(25, "text", "Letak Objek Pajak"),
    q(26, "luas", "Luas"),
  ],
};
const palam = { kecamatan: "Cempaka", kode_kecamatan: "020", kelurahan: "Palam", kode_kelurahan: "001" };
const kk = (id, nomor) => ({ id, nomor, petugas: [{ peran: "penanggung_jawab", petugas: { id: 1, nama: "Andi" } }] });
const entri = (id, formulirId, kertasKerja, jawaban, extra = {}) => ({
  id,
  formulirId,
  kertasKerjaId: kertasKerja.id,
  kertasKerja,
  createdAt: new Date(Date.UTC(2026, 11, 1, id)),
  berkasLengkap: true,
  catatanBerkas: "",
  jawaban: Object.entries(jawaban).map(([pertanyaanId, nilai]) => ({ pertanyaanId: Number(pertanyaanId), nilai })),
  ...extra,
});

function contoh() {
  const kk1 = kk(1, "00002");
  const kk2 = kk(2, "00001");
  return [
    entri(1, 1, kk1, { 11: "6372010101010001", 12: "Jl. Mawar 5", 13: [{ nomor: "081234567890" }] }),
    entri(2, 2, kk1, {
      21: "637202000100200120",
      22: "Budi",
      23: palam,
      24: { rt: "001", rw: "002" },
      25: "Jl. Melati",
      26: { tanah: 200, bangunan: 72 },
    }),
    // NOP kedua di kertas kerja yang sama: data subjek ikut, data objek tidak.
    entri(3, 2, kk1, { 21: "637202000100200110", 22: "", 23: palam }),
    // Objek baru tanpa NOP, berkas kurang.
    entri(4, 2, kk2, { 22: "Citra", 23: palam }, { berkasLengkap: false, catatanBerkas: "KTP" }),
  ];
}

test("susunObjekEpbb: satu baris per data PBB, urut NOP, data WP dari formulir lain", () => {
  const daftar = susunObjekEpbb(contoh(), [identitas, pbb]);
  assert.deepEqual(
    daftar.map((o) => o.nop),
    ["637202000100200110", "637202000100200120", ""]
  );
  const [kedua, budi, citra] = daftar;
  assert.equal(budi.nama, "Budi");
  assert.equal(budi.nik, "6372010101010001", "NIK dari formulir Identitas di kertas kerja yang sama");
  assert.equal(budi.alamatWp, "Jl. Mawar 5");
  assert.equal(budi.telepon, "0812-3456-7890");
  assert.equal(budi.letakOp, "Jl. Melati");
  assert.deepEqual(budi.rtrwOp, { rt: "001", rw: "002" });
  assert.equal(budi.luasTanah, 200);
  assert.equal(budi.luasBangunan, 72);
  assert.equal(budi.wilayahOp.kelurahan, "Palam");
  assert.equal(budi.petugas, "Andi");

  assert.equal(kedua.nik, "6372010101010001");
  assert.equal(kedua.letakOp, "", "data objek tidak diambil dari NOP lain");
  assert.equal(kedua.luasTanah, null);

  assert.equal(citra.nik, "", "kertas kerja lain");
  assert.equal(citra.statusEpbb, "baru");
  assert.equal(citra.berkasLengkap, false);
});

test("susunObjekEpbb menandai NOP ganda dan menghormati saringan", () => {
  const data = contoh();
  data[2].jawaban[0].nilai = "637202000100200120";
  const daftar = susunObjekEpbb(data, [identitas, pbb]);
  assert.equal(daftar[0].nopGanda, 2);
  assert.deepEqual(ringkasEpbb(daftar), { objek: 3, tanpaNop: 1, nopGanda: 2, perluUpdate: 3, sama: 0 });

  const sebagian = susunObjekEpbb(data, [identitas, pbb], { ikut: (e) => e.id !== 4 });
  assert.equal(sebagian.length, 2);
});

/** Baca balik Excel keXlsx -> { ws, judul: [baris 9, baris 10], baris(i) = nilai sel data ke-i }. */
async function bacaXlsx(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  const nilai = (r) => ws.getRow(r).values.slice(1);
  return { ws, judul: [nilai(9), nilai(10)], baris: (i) => nilai(11 + i) };
}

test("keXlsx: susunan sama dengan PDF - judul, kelompok kolom, isi sel", async () => {
  const daftar = susunObjekEpbb(contoh(), [identitas, pbb]);
  const opsi = { kecamatan: "Cempaka", kelurahan: "Palam", timezone: "Asia/Makassar", dicetak: new Date(Date.UTC(2026, 11, 8)) };
  const { ws, judul, baris } = await bacaXlsx(await keXlsx(daftar, opsi));

  assert.equal(ws.name, "PBB Palam");
  assert.equal(ws.getCell("A1").value, "DAFTAR OBJEK PAJAK PBB-P2 HASIL SENSUS PAJAK");
  assert.equal(ws.getCell("C3").value, ": Palam");
  assert.equal(ws.getCell("C6").value, ": 3 (1 belum ada NOP)");
  assert.equal(ws.getCell("C7").value, ": 08/12/2026");

  // Baris 9: kelompok SUBJEK / OBJEK PAJAK, baris 10: judul kolom (kolom tanpa kelompok digabung dua baris).
  assert.equal(judul[0].filter(Boolean).includes("SUBJEK PAJAK"), true);
  assert.equal(judul[0].filter(Boolean).includes("OBJEK PAJAK"), true);
  assert.deepEqual(judul[1].slice(2, 12), [
    "Nama",
    "NIK / NPWP",
    "Status",
    "No. Telepon",
    "Alamat",
    "RT/RW",
    "Letak",
    "RT/RW",
    "L. Tanah (m²)",
    "L. Bgn (m²)",
  ]);
  assert.equal(ws.getCell("A9").value, "No");
  assert.equal(ws.getCell("A10").isMerged, true);
  assert.equal(ws.getCell("M9").value, "Kertas Kerja");
  assert.equal(ws.getCell("N9").value, "Input");

  const budi = baris(1);
  assert.equal(budi[0], 2);
  assert.equal(budi[1], "63.72.020.001.002-0012.0");
  assert.equal(budi[2], "Budi");
  assert.equal(budi[3], "6372010101010001");
  assert.equal(budi[6], "Jl. Mawar 5");
  assert.equal(budi[9], "001/002", "RT/RW tetap teks");
  assert.equal(budi[10], 200, "luas berupa angka");
  assert.equal(budi[11], 72);
  assert.equal(budi[12], "00002");
  assert.equal(baris(2)[1], "-", "tanpa NOP seperti di PDF");
  assert.equal(ws.pageSetup.orientation, "landscape");
  assert.equal(ws.pageSetup.printTitlesRow, "9:10");

  const berubah = await bacaXlsx(await keXlsx(daftar, { ...opsi, hanyaBerubah: true }));
  assert.equal(berubah.ws.name, "PBB berubah Palam");
  assert.equal(berubah.ws.getCell("A1").value, "DAFTAR OBJEK PAJAK PBB-P2 YANG BERUBAH - HASIL SENSUS PAJAK");

  const kosong = await bacaXlsx(await keXlsx([], opsi));
  assert.equal(kosong.ws.getCell("A11").value, "Belum ada data PBB di kelurahan ini.");
});

test("kePdf menghasilkan PDF, juga untuk kelurahan tanpa data", async () => {
  const pdf = await kePdf(susunObjekEpbb(contoh(), [identitas, pbb]), {
    kecamatan: "Cempaka",
    kelurahan: "Palam",
    timezone: "Asia/Makassar",
  });
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  const kosong = await kePdf([], { kecamatan: "Cempaka", kelurahan: "Palam", timezone: "Asia/Makassar" });
  assert.equal(kosong.subarray(0, 5).toString(), "%PDF-");
});

test("nomor telepon dari pertanyaan teks biasa dikenali dari labelnya", () => {
  assert.equal(peranPertanyaan(q(1, "text", "Nomor Telepon")), "teleponTeks");
  assert.equal(peranPertanyaan(q(1, "text", "No. HP / WA")), "teleponTeks");
  assert.equal(peranPertanyaan(q(1, "text", "Status Wajib Pajak")), null, "\"wa\" di dalam kata tidak dihitung");

  const identitasTeks = { ...identitas, pertanyaan: [q(11, "nik", "NIK"), q(13, "text", "Nomor Telepon")] };
  const data = contoh();
  data[0].jawaban = [
    { pertanyaanId: 11, nilai: "6372010101010001" },
    { pertanyaanId: 13, nilai: " 0812 3456 7890 " },
  ];
  const budi = susunObjekEpbb(data, [identitasTeks, pbb]).find((o) => o.nama === "Budi");
  assert.equal(budi.telepon, "0812 3456 7890");
});

test("status EPBB dari penanda Data EPBB: sama, berubah, belum dibandingkan, baru", () => {
  const pbbEpbb = {
    id: 2,
    judul: "PBB-P2",
    pertanyaan: [
      q(21, "nop", "NOP"),
      q(22, "text", "Nama", "nama_wp"),
      q(24, "rtrw", "RT/RW", "rtrw_op"),
      q(25, "text", "Letak", "letak_op"),
      q(27, "text", "Status bayar", "status_bayar"),
    ],
  };
  const k = kk(1, "00001");
  const jw = (pertanyaanId, nilai, dariEpbb) => ({ pertanyaanId, nilai, dariEpbb });
  const data = [
    // Semua isian bersumber EPBB masih asli -> sama (status bayar tidak dihitung).
    { ...entri(1, 2, k, {}), jawaban: [jw(21, "637202000100200010", false), jw(22, "BUDI", true), jw(25, "JL. A", true), jw(27, "Lunas", false)] },
    // Nama diubah petugas, RT/RW ditambah (EPBB kosong) -> berubah.
    {
      ...entri(2, 2, k, {}),
      jawaban: [jw(21, "637202000100200020", false), jw(22, "SITI", false), jw(24, { rt: "001", rw: "" }, false), jw(25, "JL. B", true)],
    },
    // Tidak pernah Isi ke Formulir -> belum dibandingkan.
    { ...entri(3, 2, k, {}), jawaban: [jw(21, "637202000100200030", false), jw(22, "CITRA", false)] },
    // Tanpa NOP -> objek baru.
    { ...entri(4, 2, k, {}), jawaban: [jw(22, "DEWI", true)] },
  ];
  const daftar = susunObjekEpbb(data, [pbbEpbb]);
  const per = Object.fromEntries(daftar.map((o) => [o.nama, o]));
  assert.equal(per.BUDI.statusEpbb, "sama");
  assert.deepEqual(per.BUDI.berubahEpbb, []);
  assert.equal(per.SITI.statusEpbb, "berubah");
  assert.deepEqual(per.SITI.berubahEpbb, ["Nama WP", "RT/RW OP"]);
  assert.equal(per.CITRA.statusEpbb, "belum");

  assert.equal(per.DEWI.statusEpbb, "baru");

  assert.deepEqual(
    daftar.filter(perluUpdate).map((o) => o.nama),
    ["SITI", "CITRA", "DEWI"]
  );
  assert.equal(ringkasEpbb(daftar).perluUpdate, 3);
  assert.equal(ringkasEpbb(daftar).sama, 1);
});

test("Status Wajib Pajak (pilihan) ikut sebagai data subjek pajak", async () => {
  assert.equal(peranPertanyaan(q(1, "dropdown", "Status Wajib Pajak")), "statusWp");
  assert.equal(peranPertanyaan(q(1, "radio", "Status Kepemilikan")), "statusWp");
  assert.equal(peranPertanyaan(q(1, "dropdown", "Status Bangunan")), null);

  const identitasStatus = { ...identitas, pertanyaan: [...identitas.pertanyaan, q(14, "dropdown", "Status Wajib Pajak")] };
  const data = contoh();
  data[0].jawaban.push({ pertanyaanId: 14, nilai: "Pemilik" });
  const daftar = susunObjekEpbb(data, [identitasStatus, pbb]);
  assert.equal(daftar.find((o) => o.nama === "Budi").statusWp, "Pemilik");
  const { baris } = await bacaXlsx(await keXlsx(daftar, { kecamatan: "Cempaka", kelurahan: "Palam", timezone: "Asia/Makassar" }));
  assert.equal(baris(1)[4], "Pemilik");
});
