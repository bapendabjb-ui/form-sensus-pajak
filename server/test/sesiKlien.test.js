"use strict";

/**
 * Sesi login di klien (client/src/api.js): penolakan untuk token lama tidak
 * boleh mengeluarkan petugas yang baru saja login ulang.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");

const KUNCI = "sensus_pajak_token";
const alamat = pathToFileURL(path.join(__dirname, "../../client/src/api.js")).href;

/** Setiap pemanggilan = satu tab baru; semuanya berbagi localStorage yang sama. */
let nomorTab = 0;
const bukaTab = () => import(`${alamat}?tab=${++nomorTab}`);

const buatToken = (sub, ver) =>
  `h.${Buffer.from(JSON.stringify({ role: "petugas", sub, ver })).toString("base64url")}.s`;
const LAMA = buatToken(1, 0);
const BARU = buatToken(1, 1);
const ORANG_LAIN = buatToken(2, 0);

const jawab = (status, data, kepala = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...kepala } });
const masukSebagai = (token, id = 1) =>
  jawab(200, { token, role: "petugas", username: `p${id}`, nama: `Petugas ${id}`, petugasId: id });
const tolak = () => jawab(401, { error: "Silakan masuk.", perluMasuk: true });

const fetchAsli = globalThis.fetch;
let simpanan;

test.beforeEach(() => {
  simpanan = new Map([[KUNCI, LAMA]]);
  globalThis.localStorage = {
    getItem: (k) => simpanan.get(k) ?? null,
    setItem: (k, v) => simpanan.set(k, v),
    removeItem: (k) => simpanan.delete(k),
  };
});

test.after(() => {
  globalThis.fetch = fetchAsli;
  delete globalThis.localStorage;
});

/** Server yang hanya menerima `berlaku`; mencatat token setiap permintaan selain login. */
function pasangServer(berlaku, loginMemberi = masukSebagai(berlaku)) {
  const terkirim = [];
  globalThis.fetch = async (url, { headers }) => {
    if (url.endsWith("/auth/login")) return loginMemberi;
    const token = (headers.Authorization || "").replace("Bearer ", "");
    terkirim.push(token);
    return token === berlaku ? jawab(200, [{ id: 7 }]) : tolak();
  };
  return terkirim;
}

test("401 untuk token yang masih dipakai mengeluarkan petugas dan meminta login", async () => {
  const api = await bukaTab();
  pasangServer(BARU);
  await assert.rejects(api.listFormulir(), { status: 401 });
  assert.equal(api.isLoggedIn(), false);
  assert.equal(api.isPerluMasuk(), true);
  assert.equal(simpanan.has(KUNCI), false);
});

test("401 yang terlambat untuk token lama tidak membuang login baru", async () => {
  const api = await bukaTab();
  let lepas;
  globalThis.fetch = async (url, { headers }) => {
    if (url.endsWith("/auth/login")) return masukSebagai(BARU);
    if (headers.Authorization === `Bearer ${BARU}`) return jawab(200, [{ id: 7 }]);
    return new Promise((r) => (lepas = r));
  };
  const menunggu = api.listFormulir();
  await api.login("p1", "rahasia");
  lepas(tolak());
  assert.deepEqual(await menunggu, [{ id: 7 }]);
  assert.equal(api.getToken(), BARU);
  assert.equal(simpanan.get(KUNCI), BARU);
});

test("tab lama ikut memakai login ulang dari tab lain, bukan menghapusnya", async () => {
  const [tabA, tabB] = [await bukaTab(), await bukaTab()];
  const terkirim = pasangServer(BARU);
  await tabB.login("p1", "rahasia");
  assert.deepEqual(await tabA.listFormulir(), [{ id: 7 }]);
  assert.deepEqual(terkirim, [LAMA, BARU]);
  assert.equal(tabA.getToken(), BARU);
  assert.equal(tabA.getSesi().nama, "Petugas 1");
  assert.equal(simpanan.get(KUNCI), BARU);
});

test("unggah foto juga diulang dengan token baru", async () => {
  const [tabA, tabB] = [await bukaTab(), await bukaTab()];
  const terkirim = pasangServer(BARU);
  await tabB.login("p1", "rahasia");
  await tabA.uploadFoto(new Blob(["x"]));
  assert.deepEqual(terkirim, [LAMA, BARU]);
});

test("permintaan tidak diulang atas nama akun lain", async () => {
  const [tabA, tabB] = [await bukaTab(), await bukaTab()];
  const terkirim = pasangServer(ORANG_LAIN, masukSebagai(ORANG_LAIN, 2));
  await tabB.login("p2", "rahasia");
  await assert.rejects(tabA.createKertasKerja([1]), { status: 401 });
  assert.deepEqual(terkirim, [LAMA]);
  assert.equal(tabA.getSesi().nama, "Petugas 2");
  assert.equal(simpanan.get(KUNCI), ORANG_LAIN);
});

test("token baru yang juga ditolak hanya dicoba sekali", async () => {
  const [tabA, tabB] = [await bukaTab(), await bukaTab()];
  const terkirim = pasangServer("tidak-ada", masukSebagai(BARU));
  await tabB.login("p1", "rahasia");
  await assert.rejects(tabA.listFormulir(), { status: 401 });
  assert.deepEqual(terkirim, [LAMA, BARU]);
  assert.equal(tabA.isLoggedIn(), false);
});

test("perpanjangan sesi disimpan, tetapi yang terlambat tidak menimpa login baru", async () => {
  const api = await bukaTab();
  const diperpanjang = buatToken(1, 0) + "2";
  globalThis.fetch = async () => jawab(200, [], { "X-Token-Baru": diperpanjang });
  await api.listFormulir();
  assert.equal(simpanan.get(KUNCI), diperpanjang);

  let lepas;
  globalThis.fetch = async (url) =>
    url.endsWith("/auth/login") ? masukSebagai(BARU) : new Promise((r) => (lepas = r));
  const menunggu = api.listFormulir();
  await api.login("p1", "rahasia");
  lepas(jawab(200, [], { "X-Token-Baru": LAMA }));
  await menunggu;
  assert.equal(api.getToken(), BARU);
  assert.equal(simpanan.get(KUNCI), BARU);
});

test("password salah tidak mengeluarkan sesi yang sedang berjalan", async () => {
  const api = await bukaTab();
  globalThis.fetch = async () => jawab(401, { error: "Username atau password salah." });
  await assert.rejects(api.login("p1", "salah"), { status: 401 });
  assert.equal(api.getToken(), LAMA);
});
