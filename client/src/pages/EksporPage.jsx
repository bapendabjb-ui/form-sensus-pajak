import { useCallback, useEffect, useState } from "react";
import * as api from "../api.js";
import CustomSelect from "../components/CustomSelect.jsx";
import { useToast } from "../components/Toast.jsx";
import { PageHead, Panel, Loading, ErrorBox } from "../components/Ui.jsx";
import LoginAdmin from "../components/LoginAdmin.jsx";

/**
 * Halaman ekspor: satu tempat untuk mengunduh data sebagai Excel atau CSV, atau
 * sebagai titik GeoJSON / KML untuk aplikasi peta (QGIS, ArcGIS, Google Earth).
 *   - Per kertas kerja: semua formulir, atau satu formulir di kertas kerja itu.
 *   - Per formulir: seluruh data formulir itu dari semua kertas kerja, atau
 *     seluruh data semua formulir (satu baris per kertas kerja).
 *   - Per kecamatan / kelurahan objek pajak: semua formulir atau satu formulir.
 *   - Per petugas: data di kertas kerja yang timnya memuat petugas itu.
 *   - Petugas & tim per kelurahan: PDF rekap & rincian tim tiap kelurahan.
 *   - PBB untuk input EPBB: satu kelurahan, satu baris per NOP - Excel & PDF.
 *   - Laporan SPJ: satu baris per kertas kerja (tanggal, nomor, status, petugas,
 *     wilayah & RT/RW objek), mentah atau per wilayah - CSV & Excel saja.
 * Unduhannya sama dengan tombol ekspor di halaman kertas kerja & bank formulir.
 * GeoJSON / KML berisi baris yang sama dengan Excel, hanya yang berkoordinat.
 */

const SEMUA_FORMULIR = "Semua formulir";
const SEMUA_KELURAHAN = "Semua kelurahan";
const SEMUA_DATA = "semua"; // pilihan "Semua formulir" di panel Per formulir

const formatAngka = (n) => Number(n || 0).toLocaleString("id-ID");

/** "00012 · Andi Saputra +2 · 5 data" */
const labelKk = (k) => {
  const tim = k.petugas || [];
  const pj = tim[0]?.nama || "—";
  const lain = tim.length > 1 ? ` +${tim.length - 1}` : "";
  return `${k.nomor} · ${pj}${lain} · ${k.jumlahData} data`;
};

const labelJumlah = (judul, jumlah) => `${judul} · ${jumlah} data`;

/**
 * Tombol Excel, CSV, GeoJSON, dan KML. `onUnduh(jenis)` memulai unduhan dan
 * mengembalikan header jawabannya (undefined bila gagal - galatnya sudah
 * ditampilkan pemanggil). Selama berkas disiapkan server semua tombol terkunci:
 * ekspor besar butuh beberapa detik, dan klik berulang membuat server menyusun
 * berkas yang sama berkali-kali sekaligus.
 */
function TombolUnduh({ onUnduh, disabled, peta = true }) {
  const toast = useToast();
  const [sibuk, setSibuk] = useState(""); // "" | "xlsx" | "csv" | "geojson" | "kml"
  const jalankan = (jenis) => async () => {
    setSibuk(jenis);
    try {
      const headers = await onUnduh(jenis);
      if (headers && api.jenisPeta(jenis)) {
        // Berkas peta hanya memuat baris berkoordinat; kabarkan yang tertinggal.
        const { titik, tanpaTitik } = api.infoTitik(headers);
        const tertinggal = tanpaTitik
          ? ` ${formatAngka(tanpaTitik)} baris belum berkoordinat, jadi tidak ikut.`
          : "";
        toast(`${formatAngka(titik)} titik diunduh.${tertinggal}`);
      }
    } finally {
      setSibuk("");
    }
  };
  const tombol = (jenis, label, kelas) => (
    <button type="button" className={kelas} onClick={jalankan(jenis)} disabled={disabled || !!sibuk}>
      {sibuk === jenis ? "Menyiapkan..." : label}
    </button>
  );
  return (
    <div className="fk-ekspor-aksi">
      {tombol("xlsx", "Unduh Excel", "fk-btn")}
      {tombol("csv", "Unduh CSV", "fk-btn-ghost")}
      {peta && (
        <div className="fk-ekspor-peta" role="group" aria-label="Titik untuk aplikasi peta">
          <span className="fk-hint-kecil">Titik untuk QGIS / ArcGIS:</span>
          {tombol("geojson", "GeoJSON", "fk-btn-ghost")}
          {tombol("kml", "KML", "fk-btn-ghost")}
        </div>
      )}
    </div>
  );
}

/**
 * Ringkasan sebelum mengunduh: jumlah kertas kerja & data, serta formulir yang
 * berisi data beserta jumlahnya. Dimuat ulang setiap `ambil` berganti (buat
 * dengan useCallback); null = belum ada pilihan.
 *
 * `formulir` hanya berlaku bila masih ada di ringkasan terbaru, supaya pilihan
 * formulir yang tertinggal dari pilihan sebelumnya tidak ikut terkirim.
 */
function useRingkasan(ambil) {
  const toast = useToast();
  const [ringkas, setRingkas] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [formId, setFormId] = useState(null); // null = semua formulir

  useEffect(() => {
    setRingkas(null);
    setMemuat(Boolean(ambil));
    if (!ambil) return undefined;
    let batal = false;
    ambil()
      .then((r) => !batal && setRingkas(r))
      .catch((e) => !batal && toast(e.message, true))
      .finally(() => !batal && setMemuat(false));
    return () => {
      batal = true;
    };
  }, [ambil, toast]);

  const formulir = ringkas?.formulir || [];
  const form = formulir.find((f) => f.id === formId) || null;
  const kosong = ringkas?.data === 0;
  return {
    ringkas,
    siap: Boolean(ringkas) && !memuat && !kosong,
    kosong,
    formId: form?.id ?? null,
    pilihFormulir: (
      <>
        <span className="fk-q-name">Formulir</span>
        <CustomSelect
          value={form ? labelJumlah(form.judul, form.jumlah) : SEMUA_FORMULIR}
          options={[SEMUA_FORMULIR, ...formulir.map((f) => labelJumlah(f.judul, f.jumlah))]}
          title="Pilih formulir"
          disabled={!ringkas || memuat || kosong}
          onChange={(label) => setFormId(formulir.find((f) => labelJumlah(f.judul, f.jumlah) === label)?.id ?? null)}
        />
      </>
    ),
  };
}

/**
 * Per kecamatan / kelurahan objek pajak (lihat server/src/eksporWilayah.js).
 * Daftar formulirnya hanya yang berisi data di wilayah itu.
 */
function PanelWilayah({ unduhKe }) {
  const toast = useToast();
  const [wilayah, setWilayah] = useState([]);
  const [kecKode, setKecKode] = useState(null);
  const [kelKode, setKelKode] = useState(null); // null = semua kelurahan

  useEffect(() => {
    api.getWilayah().then(setWilayah).catch((e) => toast(e.message, true));
  }, [toast]);

  const ambil = useCallback(() => api.ringkasEksporWilayah(kecKode, kelKode), [kecKode, kelKode]);
  const { ringkas, siap, kosong, formId, pilihFormulir } = useRingkasan(kecKode ? ambil : null);

  const kec = wilayah.find((k) => k.kode === kecKode) || null;
  const kel = kec?.kelurahan.find((l) => l.kode === kelKode) || null;
  const pilihan = { kecamatan: kecKode, kelurahan: kelKode, formulir: formId };

  return (
    <Panel
      title="Per kecamatan / kelurahan"
      sub="Data kertas kerja yang objek pajaknya berada di wilayah itu, urut nomor kertas kerja."
    >
      <div className="fk-ekspor-isian">
        <span className="fk-q-name">Kecamatan</span>
        <CustomSelect
          value={kec?.nama || ""}
          options={wilayah.map((k) => k.nama)}
          placeholder="Pilih kecamatan"
          title="Pilih kecamatan"
          onChange={(nama) => {
            setKecKode(wilayah.find((k) => k.nama === nama)?.kode ?? null);
            setKelKode(null);
          }}
        />

        <span className="fk-q-name">Kelurahan</span>
        <CustomSelect
          value={kel?.nama || SEMUA_KELURAHAN}
          options={[SEMUA_KELURAHAN, ...(kec?.kelurahan.map((l) => l.nama) || [])]}
          title="Pilih kelurahan"
          disabled={!kec}
          onChange={(nama) => setKelKode(kec?.kelurahan.find((l) => l.nama === nama)?.kode ?? null)}
        />

        {pilihFormulir}

        {ringkas && (
          <span className="fk-hint-kecil">
            {kosong
              ? "Belum ada data dengan objek pajak di wilayah ini."
              : `${formatAngka(ringkas.kertasKerja)} kertas kerja · ${formatAngka(ringkas.data)} data.`}
            {ringkas.tanpaWilayah > 0 &&
              ` ${formatAngka(ringkas.tanpaWilayah)} kertas kerja berisi data belum punya kecamatan/kelurahan objek pajak, jadi tidak masuk ekspor wilayah mana pun.`}
          </span>
        )}
      </div>

      <TombolUnduh disabled={!siap} onUnduh={(jenis) => unduhKe(api.unduhWilayah(pilihan, jenis))} />
    </Panel>
  );
}

/**
 * Daftar PBB untuk input EPBB (server/src/eksporEpbb.js): satu kelurahan objek
 * pajak, satu baris per NOP dengan kolom tetap gaya SPOP. Excel untuk diolah,
 * PDF untuk dicetak dan dicentang saat diinput ke EPBB.
 */
function PanelEpbb({ unduhKe }) {
  const toast = useToast();
  const [wilayah, setWilayah] = useState([]);
  const [kecKode, setKecKode] = useState(null);
  const [kelKode, setKelKode] = useState(null);
  const [ringkas, setRingkas] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [sibuk, setSibuk] = useState(""); // "" | "xlsx" | "pdf"

  useEffect(() => {
    api.getWilayah().then(setWilayah).catch((e) => toast(e.message, true));
  }, [toast]);

  useEffect(() => {
    setRingkas(null);
    if (!kecKode || !kelKode) return undefined;
    let batal = false;
    setMemuat(true);
    api
      .ringkasEpbb(kecKode, kelKode)
      .then((r) => !batal && setRingkas(r))
      .catch((e) => !batal && toast(e.message, true))
      .finally(() => !batal && setMemuat(false));
    return () => {
      batal = true;
    };
  }, [kecKode, kelKode, toast]);

  const kec = wilayah.find((k) => k.kode === kecKode) || null;
  const kel = kec?.kelurahan.find((l) => l.kode === kelKode) || null;
  const siap = Boolean(ringkas) && !memuat && ringkas.objek > 0;
  const siapBerubah = siap && ringkas.perluUpdate > 0;

  // `kunci`: "xlsx" | "pdf" | "xlsx-berubah" | "pdf-berubah" - tombol yang sedang menyiapkan.
  const unduh = (jenis, hanyaBerubah = false) => async () => {
    setSibuk(hanyaBerubah ? `${jenis}-berubah` : jenis);
    try {
      await unduhKe(api.unduhEpbb(kecKode, kelKode, jenis, hanyaBerubah));
    } finally {
      setSibuk("");
    }
  };
  const tombol = (kunci, label, kelas, onClick, bisa) => (
    <button type="button" className={kelas} onClick={onClick} disabled={!bisa || !!sibuk}>
      {sibuk === kunci ? "Menyiapkan..." : label}
    </button>
  );

  return (
    <Panel
      title="PBB untuk input EPBB"
      sub="Satu kelurahan objek pajak, satu baris per NOP: nama & NIK wajib pajak, alamat, letak objek, RT/RW, luas tanah & bangunan. Urut NOP."
    >
      <div className="fk-ekspor-isian">
        <span className="fk-q-name">Kecamatan</span>
        <CustomSelect
          value={kec?.nama || ""}
          options={wilayah.map((k) => k.nama)}
          placeholder="Pilih kecamatan"
          title="Pilih kecamatan"
          onChange={(nama) => {
            setKecKode(wilayah.find((k) => k.nama === nama)?.kode ?? null);
            setKelKode(null);
          }}
        />

        <span className="fk-q-name">Kelurahan</span>
        <CustomSelect
          value={kel?.nama || ""}
          options={kec?.kelurahan.map((l) => l.nama) || []}
          placeholder="Pilih kelurahan"
          title="Pilih kelurahan"
          disabled={!kec}
          onChange={(nama) => setKelKode(kec?.kelurahan.find((l) => l.nama === nama)?.kode ?? null)}
        />

        {ringkas && (
          <span className="fk-hint-kecil">
            {ringkas.objek === 0
              ? "Belum ada data PBB dengan objek pajak di kelurahan ini."
              : `${formatAngka(ringkas.objek)} objek PBB.`}
            {ringkas.tanpaNop > 0 && ` ${formatAngka(ringkas.tanpaNop)} belum ada NOP (ditaruh di akhir daftar).`}
            {ringkas.nopGanda > 0 && ` ${formatAngka(ringkas.nopGanda)} baris dengan NOP ganda - cek kolom Keterangan.`}
            {ringkas.objek > 0 &&
              ` ${formatAngka(ringkas.perluUpdate)} perlu diupdate (baru, berubah, atau belum dibandingkan); ${formatAngka(ringkas.sama)} masih sama dengan EPBB.`}
          </span>
        )}
      </div>

      <div className="fk-ekspor-aksi">
        {tombol("xlsx", "Unduh Excel", "fk-btn", unduh("xlsx"), siap)}
        {tombol("pdf", "Unduh PDF", "fk-btn-ghost", unduh("pdf"), siap)}
        <div className="fk-ekspor-peta" role="group" aria-label="Hanya yang berubah dari EPBB">
          <span className="fk-hint-kecil">Yang berubah saja:</span>
          {tombol("xlsx-berubah", "Excel", "fk-btn-ghost", unduh("xlsx", true), siapBerubah)}
          {tombol("pdf-berubah", "PDF", "fk-btn-ghost", unduh("pdf", true), siapBerubah)}
        </div>
      </div>
    </Panel>
  );
}

/**
 * Per petugas: semua data di kertas kerja yang timnya memuat petugas itu -
 * patokan yang sama dengan angka di menu Petugas.
 */
function PanelPetugas({ unduhKe }) {
  const toast = useToast();
  const [petugas, setPetugas] = useState([]);
  const [petugasIds, setPetugasIds] = useState([]); // urut pilihan

  useEffect(() => {
    api
      .listPetugas()
      .then((list) => setPetugas(list.filter((p) => p.jumlahKertasKerja > 0)))
      .catch((e) => toast(e.message, true));
  }, [toast]);

  // Kunci teks supaya ringkasan hanya dimuat ulang bila pilihannya benar-benar berubah.
  const kunci = petugasIds.join(",");
  const ambil = useCallback(() => api.ringkasEksporPetugas(kunci), [kunci]);
  const { ringkas, siap, kosong, formId, pilihFormulir } = useRingkasan(kunci ? ambil : null);

  const labelPetugas = (p) => labelJumlah(p.nama, p.jumlahData);
  const dipilih = petugasIds.map((id) => petugas.find((p) => p.id === id)).filter(Boolean);
  const sisa = petugas.filter((p) => !petugasIds.includes(p.id));
  const pilihan = { petugas: petugasIds, formulir: formId };
  const tanpaData = ringkas ? ringkas.kertasKerja - ringkas.kertasKerjaBerdata : 0;

  return (
    <Panel
      title="Per petugas"
      sub="Semua data di kertas kerja yang timnya memuat petugas terpilih, urut nomor kertas kerja. Bila beberapa petugas dipilih, kertas kerja yang sama hanya muncul sekali."
    >
      <div className="fk-ekspor-isian">
        <span className="fk-q-name">Petugas</span>
        {dipilih.length > 0 && (
          <div className="fk-chips">
            {dipilih.map((p) => (
              <span className="fk-chip fk-chip-hapus" key={p.id}>
                {p.nama}
                <button
                  type="button"
                  aria-label={`Hapus ${p.nama}`}
                  onClick={() => setPetugasIds((ids) => ids.filter((id) => id !== p.id))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <CustomSelect
          value=""
          options={sisa.map(labelPetugas)}
          placeholder={dipilih.length ? "Tambah petugas lain" : "Pilih petugas"}
          title="Pilih petugas"
          emptyText={petugas.length ? "Semua petugas sudah dipilih" : "Belum ada petugas yang masuk tim"}
          onChange={(label) => {
            const p = sisa.find((x) => labelPetugas(x) === label);
            if (p) setPetugasIds((ids) => [...ids, p.id]);
          }}
        />

        {pilihFormulir}

        {ringkas && (
          <span className="fk-hint-kecil">
            {kosong
              ? `Kertas kerja ${dipilih.length > 1 ? "petugas-petugas" : "petugas"} ini belum berisi data.`
              : `${formatAngka(ringkas.kertasKerja)} kertas kerja · ${formatAngka(ringkas.data)} data.`}
            {!kosong &&
              tanpaData > 0 &&
              ` ${formatAngka(tanpaData)} kertas kerja belum berisi data, jadi tidak punya baris di berkas.`}
          </span>
        )}
      </div>

      <TombolUnduh disabled={!siap} onUnduh={(jenis) => unduhKe(api.unduhPetugasData(pilihan, jenis))} />
    </Panel>
  );
}

/**
 * Daftar petugas & tim per kelurahan (server/src/eksporTim.js): PDF untuk
 * dicetak - rekap per kelurahan, lalu tiap tim dengan anggotanya, jumlah
 * kertas kerja, tanggal sensus, dan RW. Kelurahan dari letak objek pajak,
 * sama dengan laporan SPJ.
 */
function PanelTim({ unduhKe }) {
  const toast = useToast();
  const [wilayah, setWilayah] = useState([]);
  const [kecKode, setKecKode] = useState(null); // null = semua kecamatan
  const [kelKode, setKelKode] = useState(null); // null = semua kelurahan
  const [ringkas, setRingkas] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    api.getWilayah().then(setWilayah).catch((e) => toast(e.message, true));
  }, [toast]);

  useEffect(() => {
    let batal = false;
    setMemuat(true);
    api
      .ringkasTim(kecKode, kelKode)
      .then((r) => !batal && setRingkas(r))
      .catch((e) => {
        if (batal) return;
        setRingkas(null);
        toast(e.message, true);
      })
      .finally(() => !batal && setMemuat(false));
    return () => {
      batal = true;
    };
  }, [kecKode, kelKode, toast]);

  const kec = wilayah.find((k) => k.kode === kecKode) || null;
  const kel = kec?.kelurahan.find((l) => l.kode === kelKode) || null;
  const siap = Boolean(ringkas) && !memuat;

  const unduh = async () => {
    setSibuk(true);
    try {
      await unduhKe(api.unduhTim(kecKode, kelKode));
    } finally {
      setSibuk(false);
    }
  };

  let hint = "";
  if (ringkas) {
    hint =
      ringkas.tim === 0
        ? "Belum ada tim yang mendata di wilayah ini."
        : `${formatAngka(ringkas.tim)} tim · ${formatAngka(ringkas.petugas)} petugas · ${formatAngka(ringkas.kertasKerja)} kertas kerja di ${formatAngka(ringkas.kelurahanBertim)} dari ${formatAngka(ringkas.kelurahan)} kelurahan.`;
    if (!kecKode && ringkas.tanpaKelurahan > 0)
      hint += ` ${formatAngka(ringkas.tanpaKelurahan)} kertas kerja belum diketahui kelurahannya (atau di luar Banjarbaru), dicantumkan di bagian akhir.`;
    if (ringkas.tanpaData > 0)
      hint += ` ${formatAngka(ringkas.tanpaData)} kertas kerja belum berisi data, jadi tidak dihitung.`;
  }

  return (
    <Panel
      title="Petugas & tim per kelurahan"
      sub="PDF untuk dicetak: rekap jumlah tim, petugas, dan kertas kerja per kelurahan, lalu rincian tiap tim - nama & NIP anggota, penanggung jawab, jumlah kertas kerja, tanggal sensus, dan RW. Kelurahan menurut letak objek pajak (isian, atau titik koordinat di peta BPN)."
    >
      <div className="fk-ekspor-isian">
        <span className="fk-q-name">Kecamatan</span>
        <CustomSelect
          value={kec?.nama || SEMUA_KECAMATAN}
          options={[SEMUA_KECAMATAN, ...wilayah.map((k) => k.nama)]}
          title="Pilih kecamatan"
          onChange={(nama) => {
            setKecKode(wilayah.find((k) => k.nama === nama)?.kode ?? null);
            setKelKode(null);
          }}
        />

        <span className="fk-q-name">Kelurahan</span>
        <CustomSelect
          value={kel?.nama || SEMUA_KELURAHAN}
          options={[SEMUA_KELURAHAN, ...(kec?.kelurahan.map((l) => l.nama) || [])]}
          title="Pilih kelurahan"
          disabled={!kec}
          onChange={(nama) => setKelKode(kec?.kelurahan.find((l) => l.nama === nama)?.kode ?? null)}
        />

        {hint && <span className="fk-hint-kecil">{hint}</span>}
      </div>

      <div className="fk-ekspor-aksi">
        <button type="button" className="fk-btn" onClick={unduh} disabled={!siap || sibuk}>
          {sibuk ? "Menyiapkan..." : "Unduh PDF"}
        </button>
      </div>
    </Panel>
  );
}

const FORMAT_SPJ_MENTAH ="Mentah — urut nomor kertas kerja";
const FORMAT_SPJ_WILAYAH = "Per wilayah — urut kecamatan, kelurahan, RW, RT";
const FORMAT_SPJ_FORMULIR = "Dengan seluruh isian formulir — urut nomor kertas kerja";
const SEMUA_KECAMATAN = "Semua kecamatan";
const SEMUA_RW = "Semua RW";
const SEMUA_RT = "Semua RT";

/** "RW 001 · 12 kertas kerja" */
const labelRtRw = (awalan, { nilai, jumlah }) => `${awalan} ${nilai} · ${formatAngka(jumlah)} kertas kerja`;

/**
 * Laporan SPJ (server/src/eksporSpj.js): satu baris per kertas kerja berisi
 * data - tanggal sensus, nomor, status, nama petugas satu kolom per orang,
 * kecamatan, kelurahan, RW, RT objek pajak. Tiga format: mentah (urut nomor),
 * per wilayah (urut kecamatan > kelurahan > RW > RT, bisa dipersempit ke satu
 * kecamatan / kelurahan / RW / RT), atau mentah dengan seluruh isian formulir
 * di kanannya.
 */
function PanelSpj({ unduhKe }) {
  const toast = useToast();
  const [wilayah, setWilayah] = useState([]);
  const [format, setFormat] = useState(FORMAT_SPJ_MENTAH);
  const perWilayah = format === FORMAT_SPJ_WILAYAH;
  const denganFormulir = format === FORMAT_SPJ_FORMULIR;
  const [kecKode, setKecKode] = useState(null); // null = semua kecamatan
  const [kelKode, setKelKode] = useState(null); // null = semua kelurahan
  const [rw, setRw] = useState(""); // "" = semua RW
  const [rt, setRt] = useState(""); // "" = semua RT
  const [ringkas, setRingkas] = useState(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    api.getWilayah().then(setWilayah).catch((e) => toast(e.message, true));
  }, [toast]);

  // Mentah tidak disaring, jadi ringkasannya tanpa pilihan wilayah.
  const pilihan = perWilayah ? { kecamatan: kecKode, kelurahan: kelKode, rw, rt } : {};
  const kunci = JSON.stringify(pilihan);

  // Ringkasan lama dibiarkan tampil selama yang baru dimuat, supaya pilihan RW / RT tidak berkedip.
  useEffect(() => {
    let batal = false;
    setMemuat(true);
    api
      .ringkasSpj(JSON.parse(kunci))
      .then((r) => !batal && setRingkas(r))
      .catch((e) => {
        if (batal) return;
        setRingkas(null);
        toast(e.message, true);
      })
      .finally(() => !batal && setMemuat(false));
    return () => {
      batal = true;
    };
  }, [kunci, toast]);

  const kec = wilayah.find((k) => k.kode === kecKode) || null;
  const kel = kec?.kelurahan.find((l) => l.kode === kelKode) || null;
  const pilihanRw = kel ? ringkas?.rw || [] : [];
  const pilihanRt = rw ? ringkas?.rt || [] : [];
  const rwTerpilih = pilihanRw.find((r) => r.nilai === rw);
  const rtTerpilih = pilihanRt.find((r) => r.nilai === rt);
  const kosong = ringkas?.kertasKerja === 0;
  const siap = Boolean(ringkas) && !memuat && !kosong;

  const pilihKecamatan = (kode) => {
    setKecKode(kode);
    setKelKode(null);
    setRw("");
    setRt("");
  };
  const pilihKelurahan = (kode) => {
    setKelKode(kode);
    setRw("");
    setRt("");
  };

  let hint = "";
  if (ringkas) {
    const tanpaWilayah =
      ringkas.tanpaWilayah > 0 &&
      `${formatAngka(ringkas.tanpaWilayah)} kertas kerja belum punya kecamatan/kelurahan objek pajak, dari isian maupun dari titik koordinat di peta BPN`;
    const dariPeta =
      ringkas.dariPeta > 0
        ? ` ${formatAngka(ringkas.dariPeta)} kertas kerja tanpa isian wilayah objek, kecamatan/kelurahannya diambil dari titik koordinat di peta BPN.`
        : "";
    const rtRwPerkiraan =
      ringkas.rtRwPerkiraan > 0
        ? ` ${formatAngka(ringkas.rtRwPerkiraan)} kertas kerja tanpa isian RT/RW, RT/RW-nya diperkirakan dari kertas kerja lain di hari, tim, dan kelurahan yang sama (ditandai di kolom Sumber RT/RW).`
        : "";
    if (!perWilayah) {
      hint = kosong
        ? "Belum ada kertas kerja yang berisi data."
        : `${formatAngka(ringkas.kertasKerja)} kertas kerja berisi data, urut nomor kertas kerja.`;
      if (ringkas.tanpaData > 0)
        hint += ` ${formatAngka(ringkas.tanpaData)} kertas kerja belum berisi data, jadi tidak ikut.`;
      hint += dariPeta + rtRwPerkiraan;
      if (tanpaWilayah) hint += ` ${tanpaWilayah}, jadi kolom wilayahnya kosong.`;
      if (denganFormulir && !kosong)
        hint +=
          " Kolom semua formulir ditambahkan di kanan kolom SPJ. Kertas kerja yang punya lebih dari satu data untuk formulir yang sama mendapat lebih dari satu baris; saring kolom Baris ke- = 1 untuk menghitung kertas kerja.";
    } else {
      hint = kosong
        ? "Belum ada kertas kerja berisi data di wilayah ini."
        : `${formatAngka(ringkas.kertasKerja)} kertas kerja.`;
      hint += dariPeta + rtRwPerkiraan;
      if (tanpaWilayah)
        hint += kecKode
          ? ` ${tanpaWilayah}, jadi tidak ikut.`
          : ` ${tanpaWilayah}, jadi ditaruh di akhir berkas dengan kolom wilayah kosong.`;
      if (kel && !rw && ringkas.tanpaRtRw > 0)
        hint += ` ${formatAngka(ringkas.tanpaRtRw)} kertas kerja di kelurahan ini belum diisi RW-nya.`;
    }
  }

  return (
    <Panel
      title="Laporan SPJ"
      sub="Satu baris per kertas kerja berisi data: tanggal sensus (tanggal data pertama disimpan), nomor kertas kerja, status, nama petugas (satu kolom per orang), lalu kecamatan, kelurahan, RW, dan RT objek pajak, serta sumber RT/RW-nya. Kertas kerja tanpa isian wilayah objek (mis. PBJT) mendapat kecamatan/kelurahan dari titik koordinatnya di peta BPN."
    >
      <div className="fk-ekspor-isian">
        <span className="fk-q-name">Format</span>
        <CustomSelect
          value={format}
          options={[FORMAT_SPJ_MENTAH, FORMAT_SPJ_WILAYAH, FORMAT_SPJ_FORMULIR]}
          title="Pilih format laporan"
          onChange={setFormat}
        />

        {perWilayah && (
          <>
            <span className="fk-q-name">Kecamatan</span>
            <CustomSelect
              value={kec?.nama || SEMUA_KECAMATAN}
              options={[SEMUA_KECAMATAN, ...wilayah.map((k) => k.nama)]}
              title="Pilih kecamatan"
              onChange={(nama) => pilihKecamatan(wilayah.find((k) => k.nama === nama)?.kode ?? null)}
            />

            <span className="fk-q-name">Kelurahan</span>
            <CustomSelect
              value={kel?.nama || SEMUA_KELURAHAN}
              options={[SEMUA_KELURAHAN, ...(kec?.kelurahan.map((l) => l.nama) || [])]}
              title="Pilih kelurahan"
              disabled={!kec}
              onChange={(nama) => pilihKelurahan(kec?.kelurahan.find((l) => l.nama === nama)?.kode ?? null)}
            />

            <span className="fk-q-name">RW</span>
            <CustomSelect
              value={rwTerpilih ? labelRtRw("RW", rwTerpilih) : rw ? `RW ${rw}` : SEMUA_RW}
              options={[SEMUA_RW, ...pilihanRw.map((r) => labelRtRw("RW", r))]}
              title="Pilih RW"
              disabled={!kel}
              onChange={(label) => {
                setRw(pilihanRw.find((r) => labelRtRw("RW", r) === label)?.nilai ?? "");
                setRt("");
              }}
            />

            <span className="fk-q-name">RT</span>
            <CustomSelect
              value={rtTerpilih ? labelRtRw("RT", rtTerpilih) : rt ? `RT ${rt}` : SEMUA_RT}
              options={[SEMUA_RT, ...pilihanRt.map((r) => labelRtRw("RT", r))]}
              title="Pilih RT"
              disabled={!rw}
              onChange={(label) => setRt(pilihanRt.find((r) => labelRtRw("RT", r) === label)?.nilai ?? "")}
            />
          </>
        )}

        {hint && <span className="fk-hint-kecil">{hint}</span>}
      </div>

      <TombolUnduh
        peta={false}
        disabled={!siap}
        onUnduh={(jenis) =>
          unduhKe(
            perWilayah
              ? api.unduhSpjWilayah(pilihan, jenis)
              : denganFormulir
                ? api.unduhSpjFormulir(jenis)
                : api.unduhSpj(jenis)
          )
        }
      />
    </Panel>
  );
}

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** "2026-10" -> "Oktober 2026". */
const labelBulan = (bulan) => {
  const [tahun, b] = bulan.split("-");
  return `${NAMA_BULAN[Number(b) - 1] || b} ${tahun}`;
};

/** 1234567 -> "1,2 MB". */
const formatUkuran = (byte) => {
  const satuan = [
    [1e9, "GB"],
    [1e6, "MB"],
    [1e3, "KB"],
  ].find(([n]) => byte >= n) || [1, "B"];
  return `${(byte / satuan[0]).toLocaleString("id-ID", { maximumFractionDigits: 1 })} ${satuan[1]}`;
};

/**
 * Cadangan manual untuk disimpan di luar server (lihat server/src/cadangan.js):
 * database, dan foto per bulan karena seluruh foto bisa berukuran beberapa GB.
 */
function PanelCadangan() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState("");
  const [meminta, setMeminta] = useState(false);

  useEffect(() => {
    api
      .ringkasCadangan()
      .then(setData)
      .catch((e) => setGalat(e.message));
  }, []);

  const unduh = async (isi) => {
    setMeminta(true);
    try {
      await api.unduhCadangan(isi);
      toast("Unduhan dimulai. Kemajuannya terlihat di daftar unduhan browser.");
    } catch (e) {
      toast(e.message, true);
    } finally {
      setMeminta(false);
    }
  };

  return (
    <Panel
      title="Cadangan data"
      sub="Salinan untuk disimpan di luar server, mis. harddisk kantor. Berisi seluruh data pribadi wajib pajak, jadi simpan di tempat yang aman."
    >
      {galat ? (
        <p className="fk-hint">{galat}</p>
      ) : !data ? (
        <Loading label="Memuat ukuran cadangan..." />
      ) : (
        <div className="fk-cadangan">
          <div className="fk-cadangan-baris">
            <div className="fk-cadangan-isi">
              <div className="fk-cadangan-judul">Database</div>
              <div className="fk-hint-kecil">
                Semua kertas kerja, data, petugas, dan akun
                {data.database.ukuran ? ` · ±${formatUkuran(data.database.ukuran)} sebelum dikompres` : ""}. Unduh
                rutin, mis. setiap hari.
              </div>
              {!data.database.tersedia && (
                <div className="fk-hint-kecil fk-cadangan-galat">
                  mysqldump tidak ditemukan di server. Isi MYSQLDUMP_PATH di .env dengan lokasinya.
                </div>
              )}
            </div>
            <button
              type="button"
              className="fk-btn"
              disabled={!data.database.tersedia || meminta}
              onClick={() => unduh({ jenis: "database" })}
            >
              Unduh database
            </button>
          </div>

          <div className="fk-cadangan-isi">
            <div className="fk-cadangan-judul">Foto per bulan</div>
            <div className="fk-hint-kecil">
              Bulan yang sudah lewat cukup diunduh sekali; bulan berjalan diunduh ulang secara berkala.
            </div>
          </div>
          {data.foto.length === 0 ? (
            <div className="fk-hint-kecil">Belum ada foto.</div>
          ) : (
            data.foto.map((f) => (
              <div className="fk-cadangan-baris" key={f.bulan}>
                <div className="fk-cadangan-isi">
                  <div className="fk-cadangan-judul">{labelBulan(f.bulan)}</div>
                  <div className="fk-hint-kecil">
                    {formatAngka(f.jumlah)} foto · {formatUkuran(f.ukuran)}
                  </div>
                </div>
                <button
                  type="button"
                  className="fk-btn-ghost"
                  disabled={meminta}
                  onClick={() => unduh({ jenis: "foto", bulan: f.bulan })}
                >
                  Unduh
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </Panel>
  );
}

export default function EksporPage({ admin, onAuthChanged }) {
  const toast = useToast();
  // Unduhan lewat fetch bertoken bisa gagal (sesi habis, jaringan putus);
  // tanpa ini galatnya tenggelam sebagai promise yang ditolak diam-diam.
  // Gagal = undefined, supaya TombolUnduh tidak mengabarkan jumlah titik.
  const unduhKe = (janji) =>
    janji.catch((e) => {
      toast(e.message, true);
      return undefined;
    });
  const [kkList, setKkList] = useState([]);
  const [formList, setFormList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Per kertas kerja
  const [kkId, setKkId] = useState(null);
  const [grup, setGrup] = useState([]); // formulir yang punya data di kertas kerja terpilih
  const [memuatGrup, setMemuatGrup] = useState(false);
  const [kkFormId, setKkFormId] = useState(null); // null = semua formulir

  // Per formulir: id formulir, SEMUA_DATA, atau null = belum dipilih
  const [formId, setFormId] = useState(null);

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [kk, formulir] = await Promise.all([api.pilihanKertasKerja(), api.listFormulir()]);
      setKkList(kk);
      setFormList(formulir);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Jangan memanggil API sebelum admin: layarnya pun tidak ditampilkan.
  useEffect(() => {
    if (admin) muat();
  }, [admin, muat]);

  // Daftar formulir untuk kertas kerja terpilih diambil dari detailnya (hanya yang sudah berisi data).
  useEffect(() => {
    setKkFormId(null);
    if (!kkId) {
      setGrup([]);
      return undefined;
    }
    let batal = false;
    setMemuatGrup(true);
    api
      .getKertasKerja(kkId)
      .then((d) => {
        if (batal) return;
        const jumlah = new Map();
        for (const e of d.entri) jumlah.set(e.formulirId, (jumlah.get(e.formulirId) || 0) + 1);
        setGrup(
          d.formulir.filter((f) => jumlah.has(f.id)).map((f) => ({ id: f.id, judul: f.judul, jumlah: jumlah.get(f.id) }))
        );
      })
      .catch((e) => !batal && toast(e.message, true))
      .finally(() => !batal && setMemuatGrup(false));
    return () => {
      batal = true;
    };
  }, [kkId, toast]);

  if (loading) return <Loading label="Memuat data ekspor..." />;
  if (error) return <ErrorBox onRetry={muat}>{error}</ErrorBox>;

  const kkTerpilih = kkList.find((k) => k.id === kkId) || null;
  const grupTerpilih = grup.find((g) => g.id === kkFormId) || null;
  const formBerisi = formList.filter((f) => f.jumlahData > 0);
  const formTerpilih = formBerisi.find((f) => f.id === formId) || null;
  const semuaData = formId === SEMUA_DATA && formBerisi.length > 0;
  const jumlahSemua = formBerisi.reduce((n, f) => n + f.jumlahData, 0);
  const labelSemua = labelJumlah(SEMUA_FORMULIR, jumlahSemua);
  const kkBerdata = kkList.filter((k) => k.jumlahData > 0).length;
  const kkKosong = kkList.length - kkBerdata;

  // Menunya disembunyikan bagi yang belum login, tetapi alamat /ekspor masih
  // bisa diketik langsung - jadi layarnya sendiri ikut dijaga.
  if (!admin) return <LoginAdmin onLoggedIn={onAuthChanged} sub="Ekspor Data Hanya Untuk Admin." />;

  return (
    <>
      <PageHead
        title="Ekspor Data"
        sub="Unduh Data Sebagai Excel atau CSV, atau Sebagai Titik GeoJSON/KML Untuk QGIS & ArcGIS: Per Kertas Kerja, Per Formulir, Per Kecamatan/Kelurahan, Per Petugas, atau Laporan SPJ."
      />

      <PanelEpbb unduhKe={unduhKe} />

      <Panel title="Per kertas kerja" sub="Satu kertas kerja — seluruh formulir atau satu formulir saja.">
        <div className="fk-ekspor-isian">
          <span className="fk-q-name">Kertas kerja</span>
          <CustomSelect
            value={kkTerpilih ? labelKk(kkTerpilih) : ""}
            options={kkList.map(labelKk)}
            placeholder="Pilih kertas kerja"
            title="Pilih kertas kerja"
            emptyText="Belum ada kertas kerja"
            onChange={(label) => setKkId(kkList.find((k) => labelKk(k) === label)?.id ?? null)}
          />

          <span className="fk-q-name">Formulir</span>
          <CustomSelect
            value={grupTerpilih ? labelJumlah(grupTerpilih.judul, grupTerpilih.jumlah) : SEMUA_FORMULIR}
            options={[SEMUA_FORMULIR, ...grup.map((g) => labelJumlah(g.judul, g.jumlah))]}
            title="Pilih formulir"
            disabled={!kkTerpilih || memuatGrup}
            onChange={(label) =>
              setKkFormId(grup.find((g) => labelJumlah(g.judul, g.jumlah) === label)?.id ?? null)
            }
          />
          {kkTerpilih && !memuatGrup && grup.length === 0 && (
            <span className="fk-hint-kecil">Kertas kerja ini belum berisi data — berkas hanya memuat identitasnya.</span>
          )}
        </div>

        <TombolUnduh
          disabled={!kkTerpilih || memuatGrup}
          onUnduh={(jenis) => unduhKe(api.unduhKertasKerja(kkId, kkFormId || undefined, jenis))}
        />
      </Panel>

      <Panel
        title="Per formulir"
        sub="Seluruh data dari semua kertas kerja, urut nomor kertas kerja: satu formulir, atau semua formulir sekaligus."
      >
        <div className="fk-ekspor-isian">
          <span className="fk-q-name">Formulir</span>
          <CustomSelect
            value={semuaData ? labelSemua : formTerpilih ? labelJumlah(formTerpilih.judul, formTerpilih.jumlahData) : ""}
            options={
              formBerisi.length
                ? [labelSemua, ...formBerisi.map((f) => labelJumlah(f.judul, f.jumlahData))]
                : []
            }
            placeholder="Pilih formulir"
            title="Pilih formulir"
            emptyText="Belum ada formulir yang berisi data"
            onChange={(label) =>
              setFormId(
                label === labelSemua
                  ? SEMUA_DATA
                  : (formBerisi.find((f) => labelJumlah(f.judul, f.jumlahData) === label)?.id ?? null)
              )
            }
          />
          {semuaData && (
            <span className="fk-hint-kecil">
              {`${formatAngka(kkBerdata)} kertas kerja · ${formatAngka(jumlahSemua)} data, satu baris per kertas kerja (formulir berdampingan).`}
              {kkKosong > 0 &&
                ` ${formatAngka(kkKosong)} kertas kerja belum berisi data, jadi tidak punya baris di berkas.`}
            </span>
          )}
        </div>

        <TombolUnduh
          disabled={!formTerpilih && !semuaData}
          onUnduh={(jenis) => unduhKe(semuaData ? api.unduhSemuaData(jenis) : api.unduhFormulir(formId, jenis))}
        />
      </Panel>

      <PanelWilayah unduhKe={unduhKe} />

      <PanelPetugas unduhKe={unduhKe} />

      <PanelTim unduhKe={unduhKe} />

      <PanelSpj unduhKe={unduhKe} />

      <PanelCadangan />
    </>
  );
}
