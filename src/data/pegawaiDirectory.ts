export type PegawaiKategori = "Direksi & Kepala RS" | "Manajer";

export interface PegawaiDirectoryEntry {
  id: string;
  nama: string;
  jabatan: string;
}

export const PEGAWAI_DIRECTORY: PegawaiDirectoryEntry[] = [
  // Direksi & Kepala RS
  {
    id: "dir-1",
    nama: "dr. Tawang Arief Nugroho, M.M",
    jabatan: "Direktur Utama PT Cipta Nirmala",
  },
  {
    id: "dir-2",
    nama: "Nanik Indriani, S.E., M.M",
    jabatan: "Direktur PT Cipta Nirmala",
  },
  {
    id: "dir-3",
    nama: "dr. A. Asriningtyas, M.Kes",
    jabatan: "Direktur PT Cipta Nirmala Husada",
  },
  {
    id: "dir-4",
    nama: "dr. Tolib Bahasuan",
    jabatan: "Kepala RS Semen Gresik",
  },

  // Manajer
  {
    id: "mgr-1",
    nama: "dr. Adi Kusuma Puspitasari",
    jabatan: "Manajer SPI",
  },
  {
    id: "mgr-2",
    nama: "dr. Adi Kusuma Puspitasari",
    jabatan: "Sekretaris Perusahaan",
  },
  {
    id: "mgr-3",
    nama: "Trisilawati Handayani, SE",
    jabatan: "Manajer Akuntansi Dan Keuangan",
  },
  {
    id: "mgr-4",
    nama: "dr. Achmad Farid, Sp.KFR",
    jabatan: "Manajer SDM & Hukum",
  },
  {
    id: "mgr-5",
    nama: "Meinita S. Damayanti, S.Farm.,Apt",
    jabatan: "Manajer Pengadaan & Logistik",
  },
  {
    id: "mgr-6",
    nama: "dr. M. Abid Fahruddin, Sp.PK, M.HPM",
    jabatan: "Manajer PPRP",
  },
  {
    id: "mgr-7",
    nama: "dr. M. Abid Fahruddin, Sp.PK, M.HPM",
    jabatan: "Manajer Penunjang Medik",
  },
  {
    id: "mgr-8",
    nama: "Yogi Sucahyo, S.T.",
    jabatan: "Manajer KDCTI",
  },
  {
    id: "mgr-9",
    nama: "dr. Sururut Tazkiyah, M.Kes",
    jabatan: "Manajer Pelayanan Medik",
  },
  {
    id: "mgr-10",
    nama: "Nanang Judianto, S.E",
    jabatan: "Manajer PPB & ERP",
  },
  {
    id: "mgr-11",
    nama: "Nanang Judianto, S.E",
    jabatan: "Manajer SMI",
  },
  {
    id: "mgr-12",
    nama: "dr. Tamam Al Fanani, M.KKK",
    jabatan: "Manajer Operasional & Strategi Bisnis",
  },
  {
    id: "mgr-13",
    nama: "Mohammad Tajuddin, A.Md.RMIK., SE., MM, MM(RS)",
    jabatan: "Manajer Umum dan Optimasi Aset",
  },
  {
    id: "mgr-14",
    nama: "Ernawati, S.Kep.,Ners",
    jabatan: "Manajer Pengembangan Layanan & Mutu Keperawatan",
  },
  {
    id: "mgr-15",
    nama: "dr. Habibbur Rochman Salim",
    jabatan: "Manajer Penjualan, Pemasaran & Humas",
  },

  // Seksi, Ka. Instalasi & Unit
  {
    id: "stf-1",
    nama: "Novie Indah Susanti, S.Ak",
    jabatan: "Seksi Akuntansi",
  },
  {
    id: "stf-2",
    nama: "Widiastuti, A.Md.",
    jabatan: "Seksi Keuangan",
  },
  {
    id: "stf-3",
    nama: "Allamah Al Alusy, A.Md.Keb., S.Psi.",
    jabatan: "Seksi Personalia",
  },
  {
    id: "stf-4",
    nama: "Sofyan Hadi, A.Md.Rad",
    jabatan: "Seksi Pengadaan Barang Dan Jasa",
  },
  {
    id: "stf-5",
    nama: "dr. Moh. Sholakhuddin, M.K.K.K",
    jabatan: "Ka. Unit Bisnis Tuban & Jawa Tengah",
  },
  {
    id: "stf-6",
    nama: "Chairul Anam, S.Kep.,Ners",
    jabatan: "Seksi Pengembangan Perusahaan",
  },
  {
    id: "stf-7",
    nama: "Khusnul Fatoni, S.Kep.,Ners",
    jabatan: "Seksi Manajemen Resiko",
  },
  {
    id: "stf-8",
    nama: "Budi Setiawan, A.Md",
    jabatan: "Seksi Teknologi Informasi",
  },
  {
    id: "stf-9",
    nama: "dr. Rachmadyah Edihastin",
    jabatan: "Ka. Instalasi Rawat Inap",
  },
  {
    id: "stf-10",
    nama: "dr. Febrilla Dejaneira",
    jabatan: "Ka. Instalasi Rawat Jalan Dan Gigi Mulut",
  },
  {
    id: "stf-11",
    nama: "dr. Dhias Rizky Wawantika",
    jabatan: "Ka. Instalasi Rekam Medis & SIMRS",
  },
  {
    id: "stf-12",
    nama: "dr. Bram Swandika, Sp.OT",
    jabatan: "Ka. Instalasi Gawat Darurat",
  },
  {
    id: "stf-13",
    nama: "dr. Ali Sibra Mulluzi, Sp.B",
    jabatan: "Ka. Instalasi Bedah Sentral & CSSD",
  },
  {
    id: "stf-14",
    nama: "dr. Maftuhatud Diniyah",
    jabatan: "Seksi Pengelolaan Jaminan Kesehatan",
  },
  {
    id: "stf-15",
    nama: "dr. Arum Kristiana, Sp.An",
    jabatan: "Ka. Instalasi ICU & Cathlab",
  },
  {
    id: "stf-16",
    nama: "dr. Meyta Riniastuti, Sp.PA",
    jabatan: "Ka. Instalasi Laboratorium & MCU",
  },
  {
    id: "stf-17",
    nama: "Indri Widyanti, S.Farm.,Apt",
    jabatan: "Ka. Instalasi Farmasi",
  },
  {
    id: "stf-34",
    nama: "Wiwin Kristiana, S.Kep.,Ns",
    jabatan: "Seksi Pengembangan dan Layanan Keperawatan",
  },
  {
    id: "stf-35",
    nama: "Wahyu Qomarudin, S.E",
    jabatan: "Seksi Pengembangan Proses Bisnis & ERP",
  },
  {
    id: "stf-36",
    nama: "Nur Samsi, S.T",
    jabatan: "Seksi Umum, K3 & Rumah Tangga",
  },
  {
    id: "stf-37",
    nama: "dr. Moh. Sholakhuddin",
    jabatan: "Ka. Unit Bisnis Tuban & Jawa Tengah",
  },
  {
    id: "stf-38",
    nama: "Dedy Prasetyo W., A.Md",
    jabatan: "Seksi Umum Dan Administrasi",
  },
  {
    id: "stf-39",
    nama: "Siti Mudhalifah, S.Si.,Apt",
    jabatan: "Ka Unit Pengembangan & Pemasaran CNH",
  },
];
