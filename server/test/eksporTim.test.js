"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { susunTimPerKelurahan, ringkasTim, kePdfTim } = require("../src/eksporTim");
const { KECAMATAN } = require("../src/wilayah");

const orang = {
  1: { id: 1, nama: "Surya", nip: "1990" },
  2: { id: 2, nama: "Recky", nip: "" },
  3: { id: 3, nama: "Ani", nip: "1985" },
};

/** Baris laporan SPJ tiruan: tim (id petugas, penanggung jawab dulu) di satu kelurahan. */
let urut = 0;
function baris(nomor, tim, wilayah, { tanggal = "2026-11-02T02:00:00Z", rw = "" } = {}) {
  urut++;
  return {
    kk: {
      id: urut,
      nomor,
      petugas: tim.map((id, i) => ({ id: urut * 10 + i, urutan: i, petugas: orang[id] })),
    },
    tanggal: new Date(tanggal),
    wilayah,
    rw,
  };
}

const palam = { kecamatan: "Cempaka", kode_kecamatan: "020", kelurahan: "Palam", kode_kelurahan: "001" };
const bangkal = { kecamatan: "Cempaka", kelurahan: "Bangkal" }; // tanpa kode: dicocokkan dari nama

const contoh = () => [
  baris("00001", [1, 2], palam, { rw: "002", tanggal: "2026-11-03T02:00:00Z" }),
  baris("00002", [2, 1], palam, { rw: "001", tanggal: "2026-11-01T02:00:00Z" }), // tim yang sama, urutan lain
  baris("00003", [3], palam, { rw: "001" }),
  baris("00004", [1, 3], bangkal),
  baris("00005", [3], null), // belum berwilayah
  baris("00006", [2], { kecamatan: "Martapura", kabupaten: "Kab. Banjar" }), // di luar Banjarbaru
];

test("tim per kelurahan: anggota sama = satu tim, urutan dari kertas kerja pertama", () => {
  const kelompok = susunTimPerKelurahan(contoh());
  const semuaKel = KECAMATAN.reduce((n, k) => n + k.kelurahan.length, 0);
  assert.equal(kelompok.length, semuaKel + 1, "semua kelurahan + kelompok belum diketahui");

  const p = kelompok.find((k) => k.kelurahan === "Palam");
  assert.equal(p.jumlahTim, 2);
  assert.equal(p.jumlahPetugas, 3);
  assert.equal(p.jumlahKk, 3);
  // Urut nama penanggung jawab: Ani, lalu Recky (KK 00002 lebih dulu, jadi Recky penanggung jawab).
  assert.deepEqual(
    p.tim.map((t) => t.anggota.map((a) => a.nama)),
    [["Ani"], ["Recky", "Surya"]]
  );
  const dua = p.tim[1];
  assert.equal(dua.kertasKerja, 2);
  assert.deepEqual(dua.nomor, ["00001", "00002"]);
  assert.deepEqual(dua.rw, ["001", "002"]);
  assert.ok(dua.mulai < dua.akhir);

  const b = kelompok.find((k) => k.kelurahan === "Bangkal");
  assert.equal(b.jumlahTim, 1, "kelurahan tanpa kode dicocokkan dari namanya");

  const luar = kelompok.at(-1);
  assert.equal(luar.luar, true);
  assert.equal(luar.jumlahKk, 2);
  assert.equal(kelompok.find((k) => k.kelurahan === "Komet").jumlahTim, 0, "kelurahan tanpa tim tetap ikut");
});

test("pilihan kecamatan / kelurahan mempersempit dan membuang kelompok belum diketahui", () => {
  const cempaka = KECAMATAN.find((k) => k.kode === "020");
  const perKec = susunTimPerKelurahan(contoh(), { kecamatan: cempaka, kelurahan: null });
  assert.deepEqual(
    perKec.map((k) => k.kelurahan),
    cempaka.kelurahan.map((l) => l.nama)
  );
  const satu = susunTimPerKelurahan(contoh(), { kecamatan: cempaka, kelurahan: cempaka.kelurahan[0] });
  assert.deepEqual(
    satu.map((k) => k.kelurahan),
    ["Palam"]
  );
});

test("ringkasTim menghitung kelurahan, tim, petugas unik, dan kertas kerja tanpa kelurahan", () => {
  assert.deepEqual(ringkasTim(susunTimPerKelurahan(contoh())), {
    kelurahan: 20,
    kelurahanBertim: 2,
    tim: 3,
    petugas: 3,
    kertasKerja: 4,
    tanpaKelurahan: 2,
  });
});

test("kePdfTim menghasilkan PDF, juga tanpa data dan untuk banyak tim", async () => {
  const pdf = await kePdfTim(susunTimPerKelurahan(contoh()), { timezone: "Asia/Makassar" });
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");

  const kosong = await kePdfTim(susunTimPerKelurahan([]), { timezone: "Asia/Makassar" });
  assert.equal(kosong.subarray(0, 5).toString(), "%PDF-");

  const banyak = Array.from({ length: 120 }, (_, i) =>
    baris(String(i + 100).padStart(5, "0"), [1 + (i % 3), 1 + ((i + 1) % 3)], palam)
  );
  const panjang = await kePdfTim(susunTimPerKelurahan(banyak), { judulWilayah: "Kel. Palam", timezone: "Asia/Makassar" });
  assert.equal(panjang.subarray(0, 5).toString(), "%PDF-");
});
