export type PegawaiKategori =
  | "Direksi & Kepala RS"
  | "Manajer"
  | "Seksi, Ka. Instalasi & Unit";

export interface PegawaiDirectoryEntry {
  id: string;
  nama: string;
  jabatan: string;
  kategori: PegawaiKategori;
}

export const PEGAWAI_DIRECTORY: PegawaiDirectoryEntry[] = [
  // Direksi & Kepala RS
  {
    id: "dir-1",
    nama: "dr. Tawang Arief nugroho, MM",
    jabatan: "Direktur Utama PT Cipta Nirmala",
    kategori: "Direksi & Kepala RS",
  },
  {
    id: "dir-2",
    nama: "Nanik Indriani, S.E., M.M",
    jabatan: "Direktur PT Cipta Nirmala",
    kategori: "Direksi & Kepala RS",
  },
  {
    id: "dir-3",
    nama: "dr. Tolib Bahasuan",
    jabatan: "Kepala RS Semen Gresik",
    kategori: "Direksi & Kepala RS",
  },

  // Manajer
  {
    id: "mgr-1",
    nama: "dr. Adi Kusuma Puspitasari",
    jabatan: "Pgs Manajer SPI",
    kategori: "Manajer",
  },
  {
    id: "mgr-2",
    nama: "dr. Adi Kusuma Puspitasari",
    jabatan: "Sekretaris Perusahaan",
    kategori: "Manajer",
  },
  {
    id: "mgr-3",
    nama: "Trisilawati Handayani, SE",
    jabatan: "Manajer Akuntansi Dan Keuangan",
    kategori: "Manajer",
  },
  {
    id: "mgr-4",
    nama: "dr. Achmad Farid, Sp.KFR",
    jabatan: "Manajer SDM & Hukum",
    kategori: "Manajer",
  },
  {
    id: "mgr-5",
    nama: "Meinita S. Damayanti, S.Farm.,Apt",
    jabatan: "Manajer Pengadaan & Logistik",
    kategori: "Manajer",
  },
  {
    id: "mgr-6",
    nama: "dr. M. Abid Fahruddin, Sp.PK, M.HPM",
    jabatan: "Manajer PPRP",
    kategori: "Manajer",
  },
  {
    id: "mgr-7",
    nama: "dr. M. Abid Fahruddin, Sp.PK, M.HPM",
    jabatan: "Pgs. Manajer Penunjang Medik",
    kategori: "Manajer",
  },
  {
    id: "mgr-8",
    nama: "Yogi Sucahyo, S.T.",
    jabatan: "Manajer KDCTI",
    kategori: "Manajer",
  },
  {
    id: "mgr-9",
    nama: "dr. Sururut Tazkiyah, M.Kes",
    jabatan: "Manajer Pelayanan Medik",
    kategori: "Manajer",
  },
  {
    id: "mgr-10",
    nama: "Nanang Judianto, S.E",
    jabatan: "Manajer PPB & ERP",
    kategori: "Manajer",
  },
  {
    id: "mgr-11",
    nama: "Nanang Judianto, S.E",
    jabatan: "Manajer SMI",
    kategori: "Manajer",
  },
  {
    id: "mgr-12",
    nama: "dr. Tamam Al Fanani, M.KKK",
    jabatan: "Manajer Operasional & Strategi Bisnis",
    kategori: "Manajer",
  },
  {
    id: "mgr-13",
    nama: "Mohammad Tajuddin, A.Md.RMIK., SE., MM, MM(RS)",
    jabatan: "Manajer Umum dan Optimasi Aset",
    kategori: "Manajer",
  },
  {
    id: "mgr-14",
    nama: "Ernawati, S.Kep.,Ners",
    jabatan: "Manajer Pengembangan Layanan & Mutu Keperawatan",
    kategori: "Manajer",
  },
  {
    id: "mgr-15",
    nama: "dr. Habibbur Rochman Salim",
    jabatan: "Pgs. Manajer Penjualan, Pemasaran & Humas",
    kategori: "Manajer",
  },

  // Seksi, Ka. Instalasi & Unit
  {
    id: "stf-1",
    nama: "Novie Indah Susanti, S.Ak",
    jabatan: "Seksi Akuntansi",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-2",
    nama: "Widiastuti, A.Md.",
    jabatan: "Seksi Keuangan",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-3",
    nama: "Allamah Al Alusy, A.Md.Keb., S.Psi.",
    jabatan: "Seksi Personalia",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-4",
    nama: "Sofyan Hadi, A.Md.Rad",
    jabatan: "Seksi Pengadaan Barang Dan Jasa",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-5",
    nama: "Bambang Trisno W., S.Si.,Apt",
    jabatan: "Asman SMI",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-6",
    nama: "Chairul Anam, S.Kep.,Ners",
    jabatan: "Seksi Pengembangan Perusahaan",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-7",
    nama: "Khusnul Fatoni, S.Kep.,Ners",
    jabatan: "Seksi Manajemen Resiko",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-8",
    nama: "Budi Setiawan, A.Md",
    jabatan: "Seksi Teknologi Informasi",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-9",
    nama: "dr. Rachmadyah Edihastin",
    jabatan: "Ka. Instalasi Rawat Inap",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-10",
    nama: "dr. Febrilla Dejaneira",
    jabatan: "Ka. Instalasi Rawat Jalan Dan Gigi Mulut",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-11",
    nama: "dr. Dhias Rizky Wawantika",
    jabatan: "Ka. Instalasi Rekam Medis & SIMRS",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-12",
    nama: "dr. Bram Swandika, Sp.OT",
    jabatan: "Ka. Instalasi Gawat Darurat",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-13",
    nama: "dr. Ali Sibra Mulluzi, Sp.B",
    jabatan: "Ka. Instalasi Bedah Sentral & CSSD",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-14",
    nama: "dr. Maftuhatud Diniyah",
    jabatan: "Seksi Pengelolaan Jaminan Kesehatan",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-15",
    nama: "dr. Arum Kristiana, Sp.An",
    jabatan: "Ka. Instalasi ICU & Cathlab",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-16",
    nama: "dr. Meyta Riniastuti, Sp.PA",
    jabatan: "Ka. Instalasi Laboratorium & MCU",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-17",
    nama: "Indri Widyanti, S.Farm.,Apt",
    jabatan: "Ka. Instalasi Farmasi",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-34",
    nama: "Wiwin Kristiana, S.Kep.,Ns",
    jabatan: "Seksi Pengembangan dan Layanan Keperawatan",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-35",
    nama: "Wahyu Qomarudin, S.E",
    jabatan: "Seksi Pengembangan Proses Bisnis & ERP",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-36",
    nama: "Nur Samsi, S.T",
    jabatan: "Seksi Umum, K3 & Rumah Tangga",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-37",
    nama: "dr. Moh. Sholakhuddin",
    jabatan: "Ka. Unit Bisnis Tuban & Jawa Tengah",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-38",
    nama: "Dedy Prasetyo W., A.Md",
    jabatan: "Seksi Umum Dan Administrasi",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
  {
    id: "stf-39",
    nama: "Siti Mudhalifah, S.Si.,Apt",
    jabatan: "Ka Unit Pengembangan & Pemasaran CNH",
    kategori: "Seksi, Ka. Instalasi & Unit",
  },
];
