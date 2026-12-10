import { SpoDocument } from '../types/spo';

export const BLANK_SPO_TEMPLATE: SpoDocument = {
  jenisSpo: 'klinis',
  judulSpo: '',
  metadata: {
    institusi: 'RUMAH SAKIT SEMEN GRESIK',
    noDokumen: '',
    noRevisi: '',
    tanggalTerbit: '',
    kodeFormulir: '',
    revisiFormulir: '',
    kepalaRumahSakit: '',
    kepalaRumahSakitJabatan: '',
    drafter: {
      nama: '',
      jabatan: '',
    },
    creator: {
      nama: '',
      jabatan: '',
    },
    reviewer: {
      nama: '',
      jabatan: '',
    },
  },
  pengertian: {
    definisiNarasi: '',
    definisi: [],
    ruangLingkup: {
      pengantar: '',
      unitList: [],
      penutup: '',
    },
  },
  tujuanUmum: '',
  tujuanKhusus: [],
  tujuan: [],
  kebijakan: {
    pedoman: [],
    ketentuan: [],
    riskRegister: [],
  },
  persiapan: {
    persiapanPasien: [],
    persiapanPetugas: {
      pengantar: '',
      daftarPetugas: [],
      catatanTambahan: '',
      tabelKompetensiTitle: '',
      tabelKompetensi: [],
    },
    persiapanTempat: [],
    persiapanAlkes: [],
  },
  prosedur: [],
  tanggungJawabUnit: [],
  formulirPendukung: {
    dokumenTerkait: [],
    riwayatPerubahan: [],
  },
};

export const TEMPLATE_RS_SEMEN_GRESIK: SpoDocument = {
  jenisSpo: 'klinis',
  judulSpo: 'TRANSFER PASIEN DI DALAM RUMAH SAKIT',
  metadata: {
    institusi: 'RUMAH SAKIT SEMEN GRESIK',
    noDokumen: 'QAP/102400/772',
    noRevisi: '6',
    tanggalTerbit: '30 Nopember 2026',
    kodeFormulir: 'QAR/101800/054',
    revisiFormulir: 'Revisi 5/21-07-2023',
    kepalaRumahSakit: 'dr. Tolib Bahasuan',
    kepalaRumahSakitJabatan: 'Kepala Rumah Sakit Semen Gresik',
    drafter: {
      nama: 'Wiwin Kristiana, S.Kep.,Ns',
      jabatan: 'Asman Pengembangan Layanan Keperawatan',
    },
    creator: {
      nama: 'Ernawati, S.Kep.,Ners',
      jabatan: 'Pgs. Manajer Pengembangan Layanan & Mutu Keperawatan',
    },
    reviewer: {
      nama: 'Nanang Judianto, S.E',
      jabatan: 'Pgs. Manajer Sistem Manajemen & Inovasi',
    },
  },
  pengertian: {
    definisiNarasi:
      'Transfer pasien adalah proses pemindahan pasien dari satu unit pelayanan ke unit pelayanan atau ruang lain di lingkungan rumah sakit untuk menjamin kesinambungan pelayanan kesehatan sesuai kondisi klinis pasien, dengan memperhatikan keselamatan pasien dan tingkat risiko selama proses transfer.',
    definisi: [],
    ruangLingkup: {
      pengantar:
        'SPO ini mengatur seluruh rangkaian proses transfer pasien di lingkungan Rumah Sakit Semen Gresik, meliputi:',
      unitList: [
        'Persiapan pasien, petugas, tempat, serta alat kesehatan dan bahan medis habis pakai.',
        'Koordinasi dan penilaian kondisi klinis pasien sebelum transfer.',
        'Penetapan derajat risiko transfer dan kebutuhan petugas pendamping.',
        'Pelaksanaan pemindahan dan pemantauan kondisi pasien selama transfer.',
        'Penanganan kondisi kegawatdaruratan selama proses transfer.',
        'Serah terima pasien menggunakan komunikasi efektif metode SBAR.',
        'Dokumentasi dan pengalihan tanggung jawab pelayanan kepada petugas penerima.',
      ],
      penutup:
        'SPO berlaku untuk transfer pasien antar unit pelayanan di lingkungan rumah sakit, termasuk Instalasi Rawat Jalan, Instalasi Gawat Darurat, Instalasi Rawat Inap, ICU, Cathlab, dan Instalasi Bedah Sentral.',
    },
  },
  tujuanUmum:
    'Menjamin proses transfer pasien berlangsung aman, terencana, tepat waktu, dan sesuai kondisi klinis pasien untuk menjaga kesinambungan pelayanan serta keselamatan pasien selama proses pemindahan antarunit pelayanan rumah sakit.',
  tujuanKhusus: [
    'Mencegah kejadian tidak diharapkan, perburukan kondisi, terputusnya terapi, jatuh, cedera, maupun kehilangan alat medis selama proses transfer.',
    'Menetapkan derajat risiko transfer sebagai dasar pemilihan alat transportasi, kebutuhan monitoring, dan petugas pendamping.',
    'Menjamin kesiapan pasien, petugas, tempat penerimaan, dan peralatan sebelum transfer dilakukan.',
    'Menjamin komunikasi efektif dan serah terima klinis antara petugas pengirim dan petugas penerima.',
    'Menjamin seluruh proses transfer terdokumentasi secara lengkap, benar, dan dapat ditelusuri.',
  ],
  tujuan: [],
  kebijakan: {
    pedoman: [
      'SK Kepala Rumah Sakit Nomor : 189/Kpts/Ka.RSSG/2025 Tentang Pedoman Pelayanan Keperawatan Rumah Sakit Semen Gresik.',
    ],
    ketentuan: [
      'Setiap transfer pasien harus berdasarkan kebutuhan pelayanan dan kondisi klinis pasien.',
      'Transfer pasien dilaksanakan setelah dilakukan pengkajian kondisi klinis dan penilaian kesiapan pasien oleh petugas yang berwenang bersama dokter jaga.',
      'Setiap pasien yang akan ditransfer wajib diidentifikasi menggunakan minimal dua identitas, yaitu nama lengkap dan tanggal lahir.',
      'Derajat risiko transfer ditetapkan oleh PJ Shift bersama dokter jaga berdasarkan kondisi klinis pasien.',
      'Pemilihan alat transportasi, petugas pendamping, dan peralatan monitoring harus disesuaikan dengan derajat risiko transfer pasien.',
      'Pasien yang mengalami perburukan kondisi sebelum transfer harus mendapatkan stabilisasi terlebih dahulu dan transfer ditunda sampai dinyatakan memungkinkan oleh dokter.',
      'Selama proses transfer harus dilakukan pemantauan kondisi pasien sesuai kebutuhan klinis.',
      'Apabila terjadi kegawatdaruratan selama transfer, petugas wajib melakukan tindakan kegawatdaruratan dan mengaktifkan Code Blue melalui pesawat telepon 6000.',
      'Serah terima pasien wajib dilakukan secara langsung antara petugas pengirim dan petugas penerima menggunakan metode SBAR.',
      'Tanggung jawab pelayanan pasien beralih kepada petugas penerima setelah proses serah terima selesai.',
      'Seluruh proses transfer wajib didokumentasikan dalam Formulir Transfer Pasien/Handover di SIMRS dan rekam medis pasien.',
    ],
    riskRegister: [
      {
        kode: 'R-1',
        proses: 'Penilaian Derajat Transfer',
        namaRisiko: 'Salah Klasifikasi Risiko',
        deskripsiRisiko:
          'Kegagalan mengidentifikasi risiko pasien yang menyebabkan ketidakcukupan personel pendamping.',
        mitigasi: [
          'Penggunaan checklist derajat risiko terstandar',
          'Supervisi oleh kepala ruangan atau dokter senior',
        ],
      },
      {
        kode: 'R-2',
        proses: 'Pelaksanaan Transfer',
        namaRisiko: 'Diskoneksi Alat Medis',
        deskripsiRisiko:
          'Lepasnya akses infus, kateter, atau selang oksigen selama proses pemindahan.',
        mitigasi: [
          'Pengecekan fisik akses sebelum berangkat',
          'Pemasangan alat medis dengan teknik fiksasi yang benar',
        ],
      },
      {
        kode: 'R-3',
        proses: 'Serah Terima',
        namaRisiko: 'Kegagalan Komunikasi SBAR',
        deskripsiRisiko: 'Informasi klinis penting tidak tersampaikan kepada unit penerima.',
        mitigasi: [
          'Wajib menggunakan formulir serah terima SBAR',
          'Verifikasi ulang oleh unit penerima sebelum DPJP/Perawat pengirim meninggalkan ruangan',
        ],
      },
      {
        kode: 'R-4',
        proses: 'Transportasi',
        namaRisiko: 'Pasien Jatuh',
        deskripsiRisiko: 'Pasien jatuh dari brankar akibat pengaman tidak terpasang.',
        mitigasi: [
          'Wajib memasang side rail brankar',
          'Melakukan pengkajian risiko jatuh sebelum transfer',
        ],
      },
    ],
  },
  persiapan: {
    persiapanPasien: [
      {
        teks: 'Memberikan penjelasan kepada pasien dan/atau keluarga mengenai maksud, tujuan, serta prosedur transfer yang akan dilakukan.',
      },
      {
        teks: 'Melakukan pengkajian kondisi pasien sebelum transfer, meliputi:',
        subPoin: [
          'Tingkat kesadaran.',
          'Tanda-tanda vital.',
          'Status pernapasan.',
          'Status sirkulasi.',
          'Kondisi klinis lainnya sesuai kebutuhan.',
        ],
      },
      {
        teks: 'Memastikan terapi, akses intravena, oksigen, kateter, dan alat medis lainnya dalam kondisi aman apabila digunakan.',
      },
      {
        teks: 'Memastikan posisi pasien aman dan nyaman sesuai kondisi klinis.',
      },
      {
        teks: 'Memastikan kondisi pasien memungkinkan untuk dilakukan transfer.',
      },
    ],
    persiapanPetugas: {
      pengantar:
        'Menyiapkan petugas berdasarkan kondisi klinis dan derajat risiko transfer pasien, meliputi:',
      daftarPetugas: [
        'Dokter jaga.',
        'Perawat atau bidan sesuai jenjang kompetensi dan kewenangan klinis.',
      ],
      catatanTambahan:
        'Helper yang telah mendapatkan pelatihan Bantuan Hidup Dasar (BHD) sesuai kebutuhan.',
      tabelKompetensiTitle: 'Ketentuan kompetensi petugas berdasarkan derajat transfer:',
      tabelKompetensi: [
        {
          derajat: '0',
          klasifikasi: 'Risiko minimal',
          kriteriaPasien:
            'Pasien yang kebutuhan pelayanannya dapat dipenuhi di ruang rawat inap biasa, meliputi penyakit ringan, cedera tunggal ringan, cedera ekstremitas ringan, dan pasien selain kriteria derajat I, II, dan III.',
          petugasPendamping: 'Helper terlatih BHD; Perawat PK I apabila diperlukan.',
        },
        {
          derajat: 'I',
          klasifikasi: 'Risiko rendah',
          kriteriaPasien:
            'Pasien dengan kondisi klinis stabil tetapi membutuhkan bantuan atau pemantauan sederhana, misalnya oksigen nasal atau infus.',
          petugasPendamping:
            'Perawat PK I, diutamakan PK II, yang memiliki kompetensi BHD, pemberian oksigen, pemantauan tanda-tanda vital, dan pengenalan tanda perburukan kondisi pasien.',
        },
        {
          derajat: 'II',
          klasifikasi: 'Risiko sedang',
          kriteriaPasien:
            'Pasien berisiko mengalami perburukan dan membutuhkan observasi ketat atau intervensi selama transfer.',
          petugasPendamping:
            'Perawat PK III yang kompeten menangani pasien dengan kondisi kompleks, pemantauan ECG, penggunaan peralatan emergensi, dan pelatihan kegawatdaruratan. Dokter apabila terdapat indikasi klinis.',
        },
        {
          derajat: 'III',
          klasifikasi: 'Risiko tinggi/kritis',
          kriteriaPasien:
            'Pasien dengan kondisi klinis tidak stabil/kritis, membutuhkan pemantauan ketat, peralatan khusus, atau bantuan hidup lanjut.',
          petugasPendamping:
            'Dokter yang kompeten dalam penanganan pasien kritis dan Perawat PK III yang memiliki kompetensi transfer, kegawatdaruratan atau perawatan intensif, diutamakan PK IV.',
        },
      ],
    },
    persiapanTempat: [
      'Melakukan koordinasi dengan unit yang dituju sebelum transfer.',
      'Memastikan kesiapan petugas penerima.',
      'Memastikan tempat atau ruang penerimaan pasien telah tersedia dan siap digunakan.',
      'Memastikan unit penerima mengetahui kondisi klinis dan kebutuhan pelayanan pasien yang akan ditransfer.',
    ],
    persiapanAlkes: [
      'Menyiapkan sarung tangan dan alat pelindung diri (APD) sesuai indikasi.',
      'Menyiapkan brankar atau kursi roda sesuai kondisi pasien.',
      'Menyiapkan tabung oksigen apabila diperlukan.',
      'Menyiapkan emergency kit apabila diperlukan.',
      'Menyiapkan monitor pasien portable apabila diperlukan.',
      'Memastikan peralatan medis yang digunakan selama transfer tersedia dan sesuai kebutuhan klinis pasien.',
    ],
  },
  prosedur: [
    {
      noProses: 'D.2.1',
      judulTahapan: 'Kebersihan Tangan',
      langkah: [
        'Melakukan kebersihan tangan sesuai prosedur sebelum melakukan tindakan transfer.',
      ],
      pelaksana: 'Perawat/Bidan/Helper',
    },
    {
      noProses: 'D.2.2',
      judulTahapan: 'Identifikasi Pasien',
      langkah: [
        'Melakukan identifikasi pasien menggunakan minimal dua identitas, yaitu nama lengkap dan tanggal lahir.',
      ],
      pelaksana: 'Perawat/Bidan Pengirim',
    },
    {
      noProses: 'D.2.3',
      judulTahapan: 'Koordinasi Transfer',
      langkah: [
        'Mengkoordinasikan rencana transfer dengan unit yang dituju serta memastikan kesiapan petugas dan tempat penerimaan pasien.',
      ],
      pelaksana: 'PJ Shift/Perawat Pengirim',
    },
    {
      noProses: 'D.2.4',
      judulTahapan: 'Pengkajian Klinis & Penetapan Derajat Transfer',
      langkah: [
        'Melakukan penilaian ulang kondisi klinis pasien sebelum transfer bersama dokter jaga.',
        'Menetapkan derajat transfer berdasarkan kondisi klinis pasien dengan klasifikasi derajat 0, I, II, atau III serta menentukan petugas pendamping.',
      ],
      pelaksana: 'PJ Shift dan Dokter Jaga',
    },
    {
      noProses: 'D.2.5',
      judulTahapan: 'Dokumentasi Pengkajian',
      langkah: [
        'Mendokumentasikan hasil penilaian kondisi pasien pada Formulir Transfer Pasien/Handover.',
      ],
      pelaksana: 'Perawat/Bidan Pengirim',
    },
    {
      noProses: 'D.2.6',
      judulTahapan: 'Verifikasi Kesiapan Pasien',
      langkah: [
        'Memastikan kondisi pasien memungkinkan untuk dilakukan transfer. Apabila terjadi perburukan kondisi klinis, menunda transfer, melakukan stabilisasi sesuai prosedur kegawatdaruratan, dan berkoordinasi dengan dokter.',
      ],
      pelaksana: 'Dokter Jaga dan Perawat/Bidan',
    },
    {
      noProses: 'D.2.7',
      judulTahapan: 'Penyiapan Transportasi & Pemindahan ke Alat Transportasi',
      langkah: [
        'Menentukan alat transportasi sesuai kondisi klinis pasien serta memindahkan pasien dari tempat tidur ke brankar/kursi roda dengan memperhatikan keselamatan pasien.',
      ],
      pelaksana: 'Perawat/Bidan/Helper',
    },
    {
      noProses: 'D.2.8',
      judulTahapan: 'Monitoring & Penanganan Kegawatdaruratan Selama Transfer',
      langkah: [
        'Melakukan pemantauan kondisi pasien selama proses transfer sesuai kebutuhan klinis.',
        'Apabila terjadi perburukan kondisi selama proses transfer, melakukan tindakan gawat darurat dan meminta bantuan dengan mengaktifkan Code Blue melalui pesawat 6000.',
      ],
      pelaksana: 'Petugas Pendamping',
    },
    {
      noProses: 'D.2.9',
      judulTahapan: 'Pemindahan ke Tempat Tidur Tujuan & Penyampaian SBAR',
      langkah: [
        'Memindahkan pasien dari brankar/kursi roda ke tempat tidur di unit tujuan dan melakukan serah terima langsung menggunakan komunikasi efektif metode SBAR (Situation, Background, Assessment, Recommendation).',
      ],
      pelaksana: 'Perawat/Bidan Pengirim',
    },
    {
      noProses: 'D.2.10',
      judulTahapan: 'Verifikasi Penerimaan Pasien & Pengalihan Tanggung Jawab',
      langkah: [
        'Melakukan verifikasi identitas dan pengkajian kondisi pasien saat diterima, memastikan kelengkapan dokumen serta terapi lanjutan, dan mengalihkan tanggung jawab pelayanan kepada petugas penerima.',
      ],
      pelaksana: 'Perawat/Bidan Penerima',
    },
    {
      noProses: 'D.2.11',
      judulTahapan: 'Kebersihan Tangan & Dokumentasi Akhir Transfer',
      langkah: [
        'Melepaskan sarung tangan dan APD sesuai prosedur, melakukan kebersihan tangan enam langkah, dan mendokumentasikan seluruh proses transfer serta serah terima pada rekam medis pasien.',
      ],
      pelaksana: 'Perawat/Bidan Pengirim',
    },
  ],
  tanggungJawabUnit: [
    {
      unit: 'Instalasi Rawat Inap',
      tugas: [
        'Melakukan koordinasi dengan unit pengirim terkait rencana penerimaan pasien.',
        'Memastikan kesiapan tempat tidur, ruangan, petugas, dan fasilitas penerimaan pasien.',
        'Menerima pasien dari unit pengirim dan melakukan verifikasi identitas serta pengkajian kondisi pasien.',
        'Melakukan serah terima klinis menggunakan metode SBAR.',
        'Melanjutkan pelayanan, terapi, dan pemantauan sesuai instruksi medis dan kondisi pasien.',
        'Mendokumentasikan penerimaan dan tindak lanjut pelayanan pasien.',
      ],
    },
    {
      unit: 'Instalasi Gawat Darurat',
      tugas: [
        'Melakukan penilaian kondisi klinis dan stabilisasi pasien sebelum transfer sesuai indikasi medis.',
        'Berkoordinasi dengan dokter jaga dan unit tujuan terkait kesiapan transfer pasien.',
        'Menetapkan kebutuhan pendamping, alat transportasi, dan peralatan medis sesuai derajat risiko transfer.',
        'Melaksanakan transfer pasien dengan memperhatikan keselamatan dan pemantauan kondisi pasien.',
        'Melakukan serah terima klinis menggunakan metode SBAR kepada petugas unit penerima.',
        'Mendokumentasikan seluruh proses transfer pasien.',
      ],
    },
    {
      unit: 'Instalasi Rawat Jalan',
      tugas: [
        'Melakukan identifikasi dan pengkajian kondisi pasien yang memerlukan transfer ke unit pelayanan lain.',
        'Menghubungi dokter jaga dan berkoordinasi dengan unit tujuan untuk memastikan kesiapan penerimaan pasien.',
        'Melakukan penanganan awal sesuai kondisi klinis pasien sebelum transfer.',
        'Menyiapkan petugas pendamping dan alat transportasi sesuai kebutuhan serta derajat risiko transfer.',
        'Melaksanakan pemindahan pasien dengan memperhatikan keselamatan pasien.',
        'Melakukan serah terima klinis menggunakan metode SBAR dan mendokumentasikan proses transfer.',
      ],
    },
    {
      unit: 'Instalasi Intensive Care Unit dan Cathlab',
      tugas: [
        'Melakukan pengkajian kondisi klinis dan menentukan kebutuhan transfer pasien sesuai indikasi medis.',
        'Memastikan kesiapan petugas pendamping, peralatan monitoring, dan peralatan penunjang selama transfer.',
        'Memastikan kesinambungan terapi, dukungan oksigenasi, serta pemantauan kondisi pasien selama proses transfer.',
        'Melakukan koordinasi dengan unit tujuan terkait kesiapan penerimaan pasien.',
        'Melaksanakan serah terima klinis secara langsung menggunakan metode SBAR.',
        'Memastikan dokumentasi kondisi pasien, tindakan, terapi, dan proses transfer tercatat dalam rekam medis.',
      ],
    },
    {
      unit: 'Instalasi Bedah Sentral',
      tugas: [
        'Melakukan koordinasi dengan unit pengirim dan unit tujuan terkait rencana transfer pasien perioperatif.',
        'Memastikan kesiapan petugas, tempat penerimaan, dan peralatan yang diperlukan selama transfer.',
        'Memastikan kondisi pasien, pemantauan, serta kesinambungan terapi sesuai kebutuhan klinis sebelum dan selama transfer.',
        'Melaksanakan pemindahan pasien dari dan menuju ruang operasi atau ruang pemulihan sesuai alur pelayanan.',
        'Melakukan serah terima klinis menggunakan metode SBAR kepada petugas penerima.',
        'Mendokumentasikan kondisi pasien, tindakan, dan proses serah terima dalam rekam medis.',
      ],
    },
  ],
  formulirPendukung: {
    dokumenTerkait: [
      'Formulir Transfer Pasien/Handover pada SIMRS.',
      'Rekam Medis Pasien.',
      'Dokumentasi pengkajian kondisi pasien sebelum dan sesudah transfer.',
      'Dokumentasi serah terima pasien menggunakan metode SBAR.',
      'Dokumentasi tindakan kegawatdaruratan apabila terjadi perburukan kondisi selama transfer.',
      'Dokumentasi penggunaan dan kebutuhan peralatan medis selama transfer, apabila diperlukan.',
    ],
    riwayatPerubahan: [
      {
        tanggal: '30 Nopember 2026',
        versi: 'Versi 6.0',
        deskripsi:
          'Penyesuaian format SPO klinis transfer pasien di dalam rumah sakit termasuk penetapan derajat risiko transfer 0-III dan komunikasi efektif SBAR.',
      },
    ],
  },
};

export const PRESET_LIST = [
  {
    id: 'transfer-pasien',
    title: 'Transfer Pasien di Dalam Rumah Sakit',
    category: 'Keselamatan & Keperawatan Klinis',
    docNumber: 'QAP/102400/772',
    data: TEMPLATE_RS_SEMEN_GRESIK,
  },
  {
    id: 'triage-igd',
    title: 'Triase & Penetapan Prioritas Pasien Gawat Darurat (IGD)',
    category: 'Pelayanan Medis & IGD',
    docNumber: 'MED/IGD/2026/042',
    data: {
      judulSpo: 'TRIASE DAN PENETAPAN PRIORITAS PASIEN GAWAT DARURAT DI INSTALASI GAWAT DARURAT (IGD)',
      metadata: {
        institusi: 'RUMAH SAKIT SEMEN GRESIK',
        noDokumen: 'MED/IGD/2026/042',
        noRevisi: '0',
        tanggalTerbit: '01 November 2026',
        kepalaRumahSakit: 'dr. Tolib Bahasuan',
        kepalaRumahSakitJabatan: 'Kepala Rumah Sakit',
        drafter: {
          nama: 'Ns. Budi Santoso, S.Kep',
          jabatan: 'Kepala Ruangan IGD',
        },
        creator: {
          nama: 'dr. Hendra Wijaya, Sp.EM',
          jabatan: 'Ka. Instalasi Gawat Darurat',
        },
        reviewer: {
          nama: 'Nanang Judianto, SE',
          jabatan: 'Pgs. Manajer SMI',
        },
      },
      pengertian: {
        definisiNarasi:
          'Triase gawat darurat adalah sistem seleksi dan pemilahan pasien secara cepat dan terstandar menggunakan Emergency Severity Index (ESI Level 1–5) berdasarkan tingkat kegawatdaruratan klinis serta kebutuhan sumber daya medis untuk menentukan urutan prioritas penanganan pasien di Instalasi Gawat Darurat.',
        definisi: [],
        ruangLingkup: {
          pengantar:
            'Prosedur ini berlaku untuk seluruh pasien yang tiba di Instalasi Gawat Darurat Rumah Sakit Semen Gresik, meliputi:',
          unitList: [
            'Skrining visual awal di zona penerimaan dan transfer pasien IGD.',
            'Penilaian kesadaran, jalan napas (Airway), pernapasan (Breathing), dan sirkulasi (Circulation).',
            'Pengukuran tanda vital dan penentuan skor prioritas Emergency Severity Index (ESI).',
            'Aktivasi tim resusitasi dan pemindahan pasien ke zona tindakan sesuai kategori prioritas.',
          ],
          penutup:
            'Prosedur ini mengikat Dokter Jaga IGD, Perawat Triase & Pelaksana IGD, Petugas Admisi/Pendaftaran Gawat Darurat, serta Pramuhusada IGD.',
        },
      },
      tujuanUmum:
        'Menjamin pemilahan pasien gawat darurat berlangsung cepat, tepat, dan objektif guna menyelamatkan nyawa serta mencegah perburukan kondisi akibat penundaan tindakan.',
      tujuanKhusus: [
        'Memastikan pasien kritis (Kategori ESI 1) mendapat penanganan resusitasi segera tanpa penundaan administrasi.',
        'Meningkatkan ketepatan waktu tunggu pelayanan IGD sesuai standar akreditasi keselamatan pasien.',
        'Menjamin dokumentasi hasil triase terdokumentasi lengkap dalam rekam medis elektronik.',
      ],
      tujuan: [],
      kebijakan: {
        pedoman: [
          'Peraturan Menteri Kesehatan RI Nomor 47 Tahun 2018 tentang Pelayanan Kegawatdaruratan.',
          'SK Kepala Rumah Sakit tentang Panduan Pelayanan Triase Instalasi Gawat Darurat.',
        ],
        ketentuan: [
          'Setiap pasien yang datang ke IGD wajib melalui penilaian triase maksimal dalam waktu 5 menit sejak tiba di pintu masuk.',
          'Pasien Kategori ESI 1 dan 2 diprioritaskan tindakan klinis (Emergency First) sebelum penyelesaian berkas administrasi.',
          'Penentuan kategori triase dilakukan oleh perawat bersertifikat PPGD/BTCLS dan/atau dokter jaga IGD.',
        ],
        riskRegister: [
          {
            kode: 'R-1',
            proses: 'Skrining Awal di Pintu Masuk IGD',
            namaRisiko: 'Under-Triage (Salah Penetapan Prioritas Rendah)',
            deskripsiRisiko:
              'Pasien dengan ancaman gagal napas atau syok terselubung dikategorikan sebagai pasien non-urgen.',
            mitigasi: [
              'Wajib melakukan asesmen ABCD visual dalam < 2 menit.',
              'Konsultasi segera kepada dokter jaga IGD untuk kasus dengan tanda vital abnormal.',
            ],
          },
          {
            kode: 'R-2',
            proses: 'Pendaftaran Berkas Pasien Kritis',
            namaRisiko: 'Penundaan Tindakan Karena Kelengkapan Berkas JKN',
            deskripsiRisiko:
              'Petugas pendaftaran meminta identitas lengkap keluarga saat pasien memerlukan tindakan penyelamatan segera.',
            mitigasi: [
              'Pemberlakuan aturan Emergency First: seluruh administrasi disusulkan setelah stabilisasi klinis.',
            ],
          },
        ],
      },
      persiapan: {
        persiapanPasien: [
          { teks: 'Menyambut pasien/keluarga secara cepat dan komunikatif di zona penerimaan IGD.' },
          {
            teks: 'Melakukan evaluasi cepat kondisi kegawatan awal:',
            subPoin: ['Kesadaran umum (AVPU).', 'Jalan napas dan usaha napas.', 'Perdarahan aktif atau syok.'],
          },
        ],
        persiapanPetugas: {
          pengantar: 'Petugas triase yang berwenang dan siaga di zona penerimaan IGD meliputi:',
          daftarPetugas: ['Dokter Jaga IGD bersertifikat ATLS/ACLS.', 'Perawat Triase bersertifikat BTCLS/PPGD.', 'Pramuhusada terlatih BHD.'],
          tabelKompetensiTitle: '',
          tabelKompetensi: [],
        },
        persiapanTempat: [
          'Zona Triase IGD bersih, terang, dan mudah diakses oleh brankar maupun kursi roda.',
          'Kamar Resusitasi dan Bed Observasi Prioritas dalam kondisi siap pakai.',
        ],
        persiapanAlkes: [
          'Alat ukur tanda vital lengkap (tensimeter, termometer, pulse oximeter, stetoskop).',
          'Brankar ber-side rail, kursi roda, oksigen portabel, dan pita warna triase.',
          'Troli emergensi dan defibrilator dalam status siap pakai.',
        ],
      },
      prosedur: [
        {
          noProses: 'D.2.1',
          judulTahapan: 'Penerimaan & Visual Triase',
          langkah: [
            'Perawat triase menyambut pasien di zona transfer masuk IGD dan melakukan penilaian cepat kesadaran, jalan napas, pernapasan, serta sirkulasi.',
          ],
          pelaksana: 'Perawat Triase IGD',
        },
        {
          noProses: 'D.2.2',
          judulTahapan: 'Pengukuran Tanda Vital & Skor ESI',
          langkah: [
            'Mengukur tanda vital lengkap (TD, nadi, RR, SpO2, suhu, skala nyeri), menentukan skor ESI, membubuhkan pita triase, dan mengaktivasi dokter jaga IGD.',
          ],
          pelaksana: 'Perawat Triase & Dokter Jaga IGD',
        },
        {
          noProses: 'D.2.3',
          judulTahapan: 'Transfer Pasien ke Zona Tindakan',
          langkah: [
            'Memindahkan pasien sesuai kategori ESI ke Kamar Resusitasi, Bed Observasi Prioritas, atau Ruang Tindakan Minor dengan pendampingan petugas kompeten.',
          ],
          pelaksana: 'Perawat Pendamping & Pramuhusada',
        },
      ],
      tanggungJawabUnit: [
        {
          unit: 'Instalasi Gawat Darurat',
          tugas: [
            'Menyelenggarakan triase 24 jam dengan petugas yang kompeten.',
            'Memastikan ketersediaan brankar, oksigen portabel, dan defibrilator selalu siap pakai.',
          ],
        },
        {
          unit: 'Admisi dan Pendaftaran Gawat Darurat',
          tugas: [
            'Memproses admisi paralel tanpa menghalangi tindakan kedaruratan.',
            'Menerbitkan nomor rekam medis darurat jika identitas pasien belum diketahui (Mr./Mrs. X).',
          ],
        },
      ],
      formulirPendukung: {
        dokumenTerkait: [
          'Lembar Formulir Triase IGD Terintegrasi (RME SIMRS NUHA).',
          'Pita Warna Triase Identifikasi Pasien.',
          'Buku Register Kedaruratan IGD.',
        ],
        riwayatPerubahan: [
          {
            tanggal: '01 November 2026',
            versi: 'Versi 1.0',
            deskripsi: 'Pembaruan prosedur triase berbasis ESI Level 5 sesuai standar akreditasi KARS 2026.',
          },
        ],
      },
    },
  },
  {
    id: 'high-alert-med',
    title: 'Pengelolaan Obat High Alert & LASA di Instalasi Farmasi',
    category: 'Patient Safety & Farmasi',
    docNumber: 'FAR/SPO/2026/118',
    data: {
      judulSpo: 'PENGELOLAAN DAN PEMBERIAN OBAT-OBATAN KONSENTRASI TINGGI (HIGH ALERT MEDICATIONS)',
      metadata: {
        institusi: 'RUMAH SAKIT SEMEN GRESIK',
        noDokumen: 'FAR/SPO/2026/118',
        noRevisi: '1',
        tanggalTerbit: '15 September 2026',
        kepalaRumahSakit: 'dr. Tolib Bahasuan',
        kepalaRumahSakitJabatan: 'Kepala Rumah Sakit',
        drafter: {
          nama: 'Apt. Dwi Lestari, S.Farm',
          jabatan: 'Koordinator Farmasi Klinis',
        },
        creator: {
          nama: 'Apt. Agus Purwanto, M.Farm',
          jabatan: 'Ka. Instalasi Farmasi',
        },
        reviewer: {
          nama: 'Nanang Judianto, SE',
          jabatan: 'Pgs. Manajer SMI',
        },
      },
      pengertian: {
        definisiNarasi:
          'Obat High Alert Medications adalah obat-obatan yang memiliki risiko tinggi menyebabkan cedera serius atau kematian pasien apabila terjadi kesalahan penyimpanan, peresepan, penyiapan, maupun pemberian, termasuk elektrolit konsentrat tinggi dan obat Look-Alike Sound-Alike (LASA).',
        definisi: [],
        ruangLingkup: {
          pengantar:
            'Prosedur ini mengikat seluruh instalasi farmasi dan ruang perawatan di lingkungan Rumah Sakit Semen Gresik, meliputi:',
          unitList: [
            'Pelabelan, penyimpanan terkunci, dan pemisahan fisik obat High Alert dan LASA.',
            'Verifikasi resep dan penyiapan sediaan di depo farmasi.',
            'Pelaksanaan independent double-check oleh dua tenaga kesehatan sebelum pemberian kepada pasien.',
          ],
          penutup:
            'Berlaku bagi Gudang & Depo Farmasi, seluruh Ruang Rawat Inap, ICU/HCU, Kamar Bedah, Komite Farmasi dan Terapi, serta Komite Mutu dan Keselamatan Pasien.',
        },
      },
      tujuanUmum:
        'Menjamin keamanan penyimpanan, penyiapan, dan pemberian obat kewaspadaan tinggi guna mencegah terjadinya insiden keselamatan pasien.',
      tujuanKhusus: [
        'Mengeliminasi risiko kesalahan dosis atau tertukarnya obat LASA sebelum pemberian ke pasien.',
        'Memastikan seluruh obat high alert terlabeli jelas dan elektrolit pekat tersimpan dalam lemari terkunci.',
      ],
      tujuan: [],
      kebijakan: {
        pedoman: [
          'Peraturan Menteri Kesehatan RI tentang Standar Pelayanan Kefarmasian di Rumah Sakit dan Sasaran Keselamatan Pasien.',
        ],
        ketentuan: [
          'Setiap obat dalam Daftar Obat High Alert wajib diberi stiker merah bertuliskan "HIGH ALERT".',
          'Elektrolit konsentrat tidak boleh disimpan di ruang rawat inap biasa kecuali di ICU dan OK dengan akses terbatas.',
          'Pemberian obat high alert wajib melalui verifikasi independent double-check oleh dua petugas berwenang sebelum diberikan.',
        ],
        riskRegister: [
          {
            kode: 'R-1',
            proses: 'Pengambilan Obat di Rak Depo Farmasi',
            namaRisiko: 'Tertukar Obat LASA Karena Kemasan Mirip',
            deskripsiRisiko:
              'Petugas mengambil sediaan dosis yang salah karena letak botol yang bersebelahan.',
            mitigasi: [
              'Terapkan aturan Tall Man Lettering pada label obat.',
              'Beri sekat dan jarak fisik antar sediaan obat yang mirip.',
            ],
          },
        ],
      },
      persiapan: {
        persiapanPasien: [
          { teks: 'Melakukan identifikasi dua identitas pasien dan mengonfirmasi riwayat alergi obat sebelum pemberian.' },
          { teks: 'Memberikan edukasi singkat kepada pasien/keluarga mengenai efek dan pemantauan terapi obat.' },
        ],
        persiapanPetugas: {
          pengantar: 'Petugas yang terlibat dalam penyiapan dan pemberian obat high alert:',
          daftarPetugas: ['Apoteker dan Tenaga Teknis Kefarmasian (TTK) berwenang.', 'Dua orang Perawat klinis pelaksana untuk independent double-check.'],
          tabelKompetensiTitle: '',
          tabelKompetensi: [],
        },
        persiapanTempat: [
          'Area dispensing farmasi bebas distraksi serta lemari penyimpanan khusus berlabel HIGH ALERT dan LASA terkunci baik.',
        ],
        persiapanAlkes: [
          'Stiker merah HIGH ALERT, stiker kuning LASA, formulir verifikasi double-check, spuit/infusion pump terkalibrasi.',
        ],
      },
      prosedur: [
        {
          noProses: 'D.2.1',
          judulTahapan: 'Penandaan dan Penyimpanan di Farmasi',
          langkah: [
            'Memisahkan obat high alert dari obat reguler, menempelkan stiker merah HIGH ALERT, dan mengunci elektrolit konsentrat tinggi di lemari khusus.',
          ],
          pelaksana: 'Asisten Apoteker & Apoteker Penanggung Jawab',
        },
        {
          noProses: 'D.2.2',
          judulTahapan: 'Verifikasi Resep dan Dispensing',
          langkah: [
            'Memverifikasi ketepatan dosis, rute pemberian, dan indikasi klinis pada RME serta menyertakan lembar verifikasi double-check farmasi.',
          ],
          pelaksana: 'Apoteker Farmasi Rawat Inap',
        },
        {
          noProses: 'D.2.3',
          judulTahapan: 'Independent Double-Check Sebelum Pemberian',
          langkah: [
            'Perawat 1 dan Perawat 2 melakukan verifikasi independen terhadap prinsip 7 Benar Pemberian Obat dan menandatangani catatan pemberian obat.',
          ],
          pelaksana: 'Perawat Primer & Perawat Asosiet',
        },
      ],
      tanggungJawabUnit: [
        {
          unit: 'Instalasi Farmasi',
          tugas: [
            'Menyusun dan memperbarui daftar obat High Alert berkala setiap tahun bersama KFT.',
            'Melakukan audit penyimpanan obat high alert di seluruh unit setiap bulan.',
          ],
        },
        {
          unit: 'Bidang Keperawatan',
          tugas: [
            'Melatih seluruh staf perawat mengenai teknik independent double-check.',
            'Melaporkan insiden nyaris cedera (KNC) ke Komite Keselamatan Pasien dalam kurun waktu 1x24 jam.',
          ],
        },
      ],
      formulirPendukung: {
        dokumenTerkait: [
          'Daftar Resmi Obat High Alert & LASA RS Semen Gresik.',
          'Label Stiker Merah HIGH ALERT dan Stiker Kuning LASA.',
          'Lembar Catatan Pemberian Obat Terintegrasi (CPOT).',
        ],
        riwayatPerubahan: [
          {
            tanggal: '15 September 2026',
            versi: 'Versi 2.0',
            deskripsi: 'Revisi penambahan daftar obat sitotoksik dan anestesi parenteral.',
          },
        ],
      },
    },
  },
];
