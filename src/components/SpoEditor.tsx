import React, { useState } from "react";
import {
  SpoDocument,
  SpoJenis,
  DefinisiItem,
  TujuanItem,
  RiskRegisterItem,
  ProsedurItem,
  PersiapanPasienItem,
  KompetensiPetugasItem,
  ProsedurPersiapanSection,
} from "../types/spo";
import {
  Plus,
  Trash2,
  ShieldAlert,
  Building2,
  Layers,
  ClipboardList,
  Target,
  Users,
  FileText,
  Stethoscope,
  Briefcase,
} from "lucide-react";
import { formatSpoVersionLabel } from "../utils/spoFormatHelper";
import { buildFlowchartModelFromSpo } from "../utils/flowchartHelper";
import {
  INSTITUTION_OPTIONS,
  getInstitutionBranding,
} from "../utils/institutionBranding";
import { PegawaiNameAutocomplete } from "./PegawaiNameAutocomplete";

export type EditorTab =
  | "metadata"
  | "pengertian"
  | "tujuan"
  | "kebijakan"
  | "prosedur"
  | "unit"
  | "dokumen";

interface SpoEditorProps {
  spo: SpoDocument;
  onChange: (updated: SpoDocument) => void;
  activeTab?: EditorTab;
  onTabChange?: (tab: EditorTab) => void;
}

function toAlphaMarker(idx: number): string {
  return String.fromCharCode(97 + (idx % 26));
}

function createDefaultPersiapan(
  existing?: ProsedurPersiapanSection,
): ProsedurPersiapanSection {
  return {
    persiapanPasien: existing?.persiapanPasien || [],
    persiapanPetugas: {
      pengantar: existing?.persiapanPetugas?.pengantar || "",
      daftarPetugas: existing?.persiapanPetugas?.daftarPetugas || [],
      catatanTambahan: existing?.persiapanPetugas?.catatanTambahan || "",
      tabelKompetensiTitle:
        existing?.persiapanPetugas?.tabelKompetensiTitle || "",
      tabelKompetensi: existing?.persiapanPetugas?.tabelKompetensi || [],
    },
    persiapanTempat: existing?.persiapanTempat || [],
    persiapanAlkes: existing?.persiapanAlkes || [],
  };
}

export const SpoEditor: React.FC<SpoEditorProps> = ({
  spo,
  onChange,
  activeTab: controlledTab,
  onTabChange,
}) => {
  const [internalTab, setInternalTab] = useState<EditorTab>("metadata");
  const activeTab = controlledTab || internalTab;
  const setActiveTab = (tab: EditorTab) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalTab(tab);
    }
  };

  const isNonKlinis = spo.jenisSpo === "non_klinis";

  const handleChangeJenisSpo = (nextJenis: SpoJenis) => {
    const currentJenis: SpoJenis =
      spo.jenisSpo === "non_klinis" ? "non_klinis" : "klinis";
    if (nextJenis === currentJenis) return;

    const renumberedProsedur = spo.prosedur.map((proc, idx) => {
      const trimmed = (proc.noProses || "").trim();
      const nextNo =
        nextJenis === "non_klinis"
          ? trimmed.replace(/^D\.\d+\./i, "") || String(idx + 1)
          : /^\d+$/.test(trimmed)
            ? `D.2.${trimmed}`
            : trimmed || `D.2.${idx + 1}`;
      return {
        ...proc,
        noProses: nextNo,
        ...(nextJenis === "non_klinis" && !proc.leadTime
          ? { leadTime: "15 Menit" }
          : {}),
      };
    });

    const migratedTujuan =
      nextJenis === "non_klinis" &&
      spo.tujuan.length === 0 &&
      (spo.tujuanKhusus || []).length > 0
        ? spo.tujuanKhusus!.map((item, idx) => ({
            judulTujuan: `Tujuan ${idx + 1}`,
            deskripsi: item,
          }))
        : spo.tujuan;

    const migratedTujuanKhusus =
      nextJenis === "klinis" &&
      (!spo.tujuanKhusus || spo.tujuanKhusus.length === 0) &&
      spo.tujuan.length > 0
        ? spo.tujuan.map((t) =>
            t.judulTujuan?.trim()
              ? `${t.judulTujuan}: ${t.deskripsi}`
              : t.deskripsi,
          )
        : spo.tujuanKhusus;

    const nextDoc: SpoDocument = {
      ...spo,
      jenisSpo: nextJenis,
      tujuan: migratedTujuan,
      tujuanKhusus: migratedTujuanKhusus,
      prosedur: renumberedProsedur,
      alurFlowchart: undefined,
    };

    if (renumberedProsedur.length > 0) {
      const rebuiltModel = buildFlowchartModelFromSpo({
        ...nextDoc,
        flowchartModel: undefined,
      });
      nextDoc.flowchartModel = rebuiltModel;
      nextDoc.alurFlowchart = rebuiltModel.nodes.map((node, idx) => ({
        id: node.id || `step-${idx + 1}`,
        tipe:
          node.type === "terminator" || node.type === "start"
            ? "start"
            : node.type === "end"
              ? "end"
              : node.type === "decision" || node.type === "gateway"
                ? "decision"
                : "process",
        label: node.label,
        ...(node.type === "decision"
          ? { kondisiYa: "Ya", kondisiTidak: "Tidak" }
          : {}),
      }));
    }

    onChange(nextDoc);
  };

  // Metadata update helper (automatically syncs F.2 Riwayat Dokumen with noRevisi & tanggalTerbit)
  const updateMetadata = (field: string, value: any) => {
    const nextMetadata = {
      ...spo.metadata,
      [field]: value,
    };

    let nextFormulirPendukung = spo.formulirPendukung;
    if (
      (field === "noRevisi" || field === "tanggalTerbit") &&
      spo.formulirPendukung?.riwayatPerubahan?.length > 0
    ) {
      const updatedRiwayat = [...spo.formulirPendukung.riwayatPerubahan];
      const lastIdx = updatedRiwayat.length - 1;
      updatedRiwayat[lastIdx] = {
        ...updatedRiwayat[lastIdx],
        ...(field === "tanggalTerbit"
          ? { tanggal: String(value || "").trim() || "-" }
          : {}),
        ...(field === "noRevisi"
          ? { versi: formatSpoVersionLabel(String(value || "")) }
          : {}),
      };
      nextFormulirPendukung = {
        ...spo.formulirPendukung,
        riwayatPerubahan: updatedRiwayat,
      };
    }

    onChange({
      ...spo,
      metadata: nextMetadata,
      formulirPendukung: nextFormulirPendukung,
    });
  };

  const updatePenetap = (nama: string, jabatan: string) => {
    onChange({
      ...spo,
      metadata: {
        ...spo.metadata,
        kepalaRumahSakit: nama,
        kepalaRumahSakitJabatan: jabatan,
      },
    });
  };

  const updateApproval = (
    role: "drafter" | "creator" | "reviewer",
    key: "nama" | "jabatan",
    val: string,
  ) => {
    onChange({
      ...spo,
      metadata: {
        ...spo.metadata,
        [role]: {
          ...spo.metadata[role],
          [key]: val,
        },
      },
    });
  };

  const updateApprovalPair = (
    role: "drafter" | "creator" | "reviewer",
    nama: string,
    jabatan: string,
  ) => {
    onChange({
      ...spo,
      metadata: {
        ...spo.metadata,
        [role]: {
          ...spo.metadata[role],
          nama,
          jabatan,
        },
      },
    });
  };

  // A.1 Definisi helpers
  const updateDefinisiNarasi = (val: string) => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        definisiNarasi: val,
      },
    });
  };

  const handleDefinisiChange = (
    index: number,
    key: keyof DefinisiItem,
    value: string,
  ) => {
    const updated = [...spo.pengertian.definisi];
    updated[index] = { ...updated[index], [key]: value };
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        definisi: updated,
      },
    });
  };

  const addDefinisi = () => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        definisi: [
          ...spo.pengertian.definisi,
          {
            istilah: "Istilah Baru",
            penjelasan: "Penjelasan definisi operasional.",
          },
        ],
      },
    });
  };

  const removeDefinisi = (index: number) => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        definisi: spo.pengertian.definisi.filter((_, i) => i !== index),
      },
    });
  };

  // A.2 Ruang Lingkup helpers
  const updateRuangLingkupField = (
    key: "pengantar" | "penutup",
    val: string,
  ) => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        ruangLingkup: {
          ...spo.pengertian.ruangLingkup,
          [key]: val,
        },
      },
    });
  };

  const updateRuangLingkupUnit = (index: number, val: string) => {
    const updated = [...spo.pengertian.ruangLingkup.unitList];
    updated[index] = val;
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        ruangLingkup: {
          ...spo.pengertian.ruangLingkup,
          unitList: updated,
        },
      },
    });
  };

  const addRuangLingkupUnit = () => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        ruangLingkup: {
          ...spo.pengertian.ruangLingkup,
          unitList: [
            ...spo.pengertian.ruangLingkup.unitList,
            "Cakupan kegiatan atau unit pelayanan baru.",
          ],
        },
      },
    });
  };

  const removeRuangLingkupUnit = (index: number) => {
    onChange({
      ...spo,
      pengertian: {
        ...spo.pengertian,
        ruangLingkup: {
          ...spo.pengertian.ruangLingkup,
          unitList: spo.pengertian.ruangLingkup.unitList.filter(
            (_, i) => i !== index,
          ),
        },
      },
    });
  };

  // B. Tujuan helpers
  const tujuanKhususList = spo.tujuanKhusus || [];

  const updateTujuanKhusus = (index: number, val: string) => {
    const updated = [...tujuanKhususList];
    updated[index] = val;
    onChange({ ...spo, tujuanKhusus: updated });
  };

  const addTujuanKhusus = () => {
    onChange({
      ...spo,
      tujuanKhusus: [
        ...tujuanKhususList,
        "Menjamin keselamatan pasien dan ketepatan pelaksanaan prosedur sesuai standar klinis.",
      ],
    });
  };

  const removeTujuanKhusus = (index: number) => {
    onChange({
      ...spo,
      tujuanKhusus: tujuanKhususList.filter((_, i) => i !== index),
    });
  };

  const handleLegacyTujuanChange = (
    index: number,
    key: keyof TujuanItem,
    val: string,
  ) => {
    const updated = [...spo.tujuan];
    updated[index] = { ...updated[index], [key]: val };
    onChange({ ...spo, tujuan: updated });
  };

  const addTujuanItem = () => {
    onChange({
      ...spo,
      tujuan: [
        ...spo.tujuan,
        {
          judulTujuan: "Standarisasi Prosedur Operasional",
          deskripsi:
            "Menjamin pelaksanaan aktivitas berjalan konsisten, efisien, dan terdokumentasi.",
        },
      ],
    });
  };

  const removeLegacyTujuan = (index: number) => {
    onChange({
      ...spo,
      tujuan: spo.tujuan.filter((_, i) => i !== index),
    });
  };

  // C.1 Pedoman & C.2 Kebijakan helpers
  const pedomanList = spo.kebijakan.pedoman || [];

  const handlePedomanChange = (index: number, val: string) => {
    const updated = [...pedomanList];
    updated[index] = val;
    onChange({
      ...spo,
      kebijakan: { ...spo.kebijakan, pedoman: updated },
    });
  };

  const addPedoman = () => {
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        pedoman: [
          ...pedomanList,
          "SK Kepala Rumah Sakit tentang Pedoman Pelayanan Klinis Terkait.",
        ],
      },
    });
  };

  const removePedoman = (index: number) => {
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        pedoman: pedomanList.filter((_, i) => i !== index),
      },
    });
  };

  const handleKetentuanChange = (index: number, val: string) => {
    const updated = [...spo.kebijakan.ketentuan];
    updated[index] = val;
    onChange({
      ...spo,
      kebijakan: { ...spo.kebijakan, ketentuan: updated },
    });
  };

  const addKetentuan = () => {
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        ketentuan: [
          ...spo.kebijakan.ketentuan,
          "Ketentuan kebijakan operasional yang wajib dipatuhi seluruh petugas.",
        ],
      },
    });
  };

  const removeKetentuan = (index: number) => {
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        ketentuan: spo.kebijakan.ketentuan.filter((_, i) => i !== index),
      },
    });
  };

  // C.3 Risk Register helpers
  const handleRiskChange = (
    index: number,
    key: keyof RiskRegisterItem,
    val: any,
  ) => {
    const updated = [...spo.kebijakan.riskRegister];
    updated[index] = { ...updated[index], [key]: val };
    onChange({
      ...spo,
      kebijakan: { ...spo.kebijakan, riskRegister: updated },
    });
  };

  const addRiskItem = () => {
    const newCode = `R-${spo.kebijakan.riskRegister.length + 1}`;
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        riskRegister: [
          ...spo.kebijakan.riskRegister,
          {
            kode: newCode,
            proses: "Tahap Pelayanan Baru",
            namaRisiko: "Risiko Ketidaksesuaian Prosedur",
            deskripsiRisiko: "Deskripsi potensi kegagalan atau insiden klinis.",
            mitigasi: ["Langkah pencegahan dan kontrol kepatuhan."],
          },
        ],
      },
    });
  };

  const removeRiskItem = (index: number) => {
    onChange({
      ...spo,
      kebijakan: {
        ...spo.kebijakan,
        riskRegister: spo.kebijakan.riskRegister.filter((_, i) => i !== index),
      },
    });
  };

  // D.1 Persiapan helpers
  const currentPersiapan = createDefaultPersiapan(spo.persiapan);

  const updatePersiapan = (nextPersiapan: ProsedurPersiapanSection) => {
    onChange({
      ...spo,
      persiapan: nextPersiapan,
    });
  };

  const addPersiapanPasien = () => {
    updatePersiapan({
      ...currentPersiapan,
      persiapanPasien: [
        ...currentPersiapan.persiapanPasien,
        { teks: "Butir persiapan pasien baru." },
      ],
    });
  };

  const updatePersiapanPasienItem = (
    idx: number,
    updatedItem: PersiapanPasienItem,
  ) => {
    const next = [...currentPersiapan.persiapanPasien];
    next[idx] = updatedItem;
    updatePersiapan({ ...currentPersiapan, persiapanPasien: next });
  };

  const removePersiapanPasien = (idx: number) => {
    updatePersiapan({
      ...currentPersiapan,
      persiapanPasien: currentPersiapan.persiapanPasien.filter(
        (_, i) => i !== idx,
      ),
    });
  };

  const updateKompetensiRow = (
    idx: number,
    field: keyof KompetensiPetugasItem,
    val: string,
  ) => {
    const currentRows = currentPersiapan.persiapanPetugas.tabelKompetensi || [];
    const nextRows = [...currentRows];
    nextRows[idx] = { ...nextRows[idx], [field]: val };
    updatePersiapan({
      ...currentPersiapan,
      persiapanPetugas: {
        ...currentPersiapan.persiapanPetugas,
        tabelKompetensi: nextRows,
      },
    });
  };

  const addKompetensiRow = () => {
    const currentRows = currentPersiapan.persiapanPetugas.tabelKompetensi || [];
    updatePersiapan({
      ...currentPersiapan,
      persiapanPetugas: {
        ...currentPersiapan.persiapanPetugas,
        tabelKompetensiTitle:
          currentPersiapan.persiapanPetugas.tabelKompetensiTitle ||
          "Ketentuan kompetensi petugas berdasarkan derajat risiko:",
        tabelKompetensi: [
          ...currentRows,
          {
            derajat: String(currentRows.length),
            klasifikasi: "Risiko baru",
            kriteriaPasien: "Kriteria klinis pasien.",
            petugasPendamping: "Petugas pendamping sesuai kewenangan klinis.",
          },
        ],
      },
    });
  };

  const removeKompetensiRow = (idx: number) => {
    const currentRows = currentPersiapan.persiapanPetugas.tabelKompetensi || [];
    updatePersiapan({
      ...currentPersiapan,
      persiapanPetugas: {
        ...currentPersiapan.persiapanPetugas,
        tabelKompetensi: currentRows.filter((_, i) => i !== idx),
      },
    });
  };

  // D.2 Prosedur helpers — keep D.3 Flowchart automatically aligned 1-to-1 with D.2 Prosedur
  const syncProsedurAndFlowchart = (nextProsedur: ProsedurItem[]) => {
    const nextDoc: SpoDocument = {
      ...spo,
      prosedur: nextProsedur,
      alurFlowchart: undefined,
    };
    const rebuiltModel = buildFlowchartModelFromSpo({
      ...nextDoc,
      flowchartModel: undefined,
    });
    nextDoc.flowchartModel = rebuiltModel;
    nextDoc.alurFlowchart = rebuiltModel.nodes.map((node, idx) => ({
      id: node.id || `step-${idx + 1}`,
      tipe:
        node.type === "terminator" || node.type === "start"
          ? "start"
          : node.type === "end"
            ? "end"
            : node.type === "decision" || node.type === "gateway"
              ? "decision"
              : "process",
      label: node.label,
      ...(node.type === "decision"
        ? { kondisiYa: "Ya", kondisiTidak: "Tidak" }
        : {}),
    }));
    onChange(nextDoc);
  };

  const handleProsedurChange = (
    index: number,
    key: keyof ProsedurItem,
    val: any,
  ) => {
    const updated = [...spo.prosedur];
    updated[index] = { ...updated[index], [key]: val };
    syncProsedurAndFlowchart(updated);
  };

  const addProsedurStep = () => {
    const newNo = isNonKlinis
      ? String(spo.prosedur.length + 1)
      : `D.2.${spo.prosedur.length + 1}`;
    syncProsedurAndFlowchart([
      ...spo.prosedur,
      {
        noProses: newNo,
        judulTahapan: "Tahapan Prosedur Baru",
        langkah: [
          isNonKlinis
            ? "Petugas melaksanakan aktivitas operasional sesuai ketentuan yang berlaku."
            : "Petugas melakukan langkah prosedur sesuai standar klinis.",
        ],
        ...(isNonKlinis ? { leadTime: "15 Menit" } : {}),
        pelaksana: isNonKlinis ? "Staf Pelaksana" : "Perawat/Bidan",
      },
    ]);
  };

  const removeProsedurStep = (index: number) => {
    syncProsedurAndFlowchart(spo.prosedur.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-6xl mx-auto py-6 px-4">
      {/* Editor Navigation Tabs */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 mb-6 p-1.5 flex flex-wrap items-center gap-1">
        <button
          onClick={() => setActiveTab("metadata")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "metadata"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span>Kop &amp; Pengesahan</span>
        </button>

        <button
          onClick={() => setActiveTab("pengertian")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "pengertian"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>A. Pengertian</span>
        </button>

        <button
          onClick={() => setActiveTab("tujuan")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "tujuan"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Target className="w-3.5 h-3.5 shrink-0" />
          <span>B. Tujuan</span>
        </button>

        <button
          onClick={() => setActiveTab("kebijakan")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "kebijakan"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>C. Kebijakan</span>
        </button>

        <button
          onClick={() => setActiveTab("prosedur")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "prosedur"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5 shrink-0" />
          <span>D. Prosedur</span>
        </button>

        <button
          onClick={() => setActiveTab("unit")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "unit"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>E. Unit Terkait</span>
        </button>

        <button
          onClick={() => setActiveTab("dokumen")}
          className={`flex items-center space-x-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "dokumen"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>F. Formulir &amp; Dokumen</span>
        </button>
      </div>

      {/* TAB 1: METADATA, KOP, DAN PENGESAHAN */}
      {activeTab === "metadata" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Bagian Kop Header SPO
                </h3>
                <p className="text-xs text-slate-500">
                  Data judul, penomoran dokumen, kode kontrol formulir, tanggal
                  terbit, dan penetapan kepala RS
                </p>
              </div>
              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700">
                Wajib Sesuai Standar
              </span>
            </div>

            <div className="mb-5 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Format Dokumen SPO (Klinis / Non-Klinis)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Menyesuaikan otomatis
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleChangeJenisSpo("klinis")}
                  className={`flex items-center space-x-2.5 p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                    !isNonKlinis
                      ? "bg-white border-emerald-600 ring-1 ring-emerald-600 shadow-2xs"
                      : "bg-white/70 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <Stethoscope
                    className={`w-4 h-4 shrink-0 ${!isNonKlinis ? "text-emerald-600" : "text-slate-400"}`}
                  />
                  <div className="min-w-0 text-xs font-bold text-slate-900">
                    SPO Klinis
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeJenisSpo("non_klinis")}
                  className={`flex items-center space-x-2.5 p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                    isNonKlinis
                      ? "bg-white border-blue-600 ring-1 ring-blue-600 shadow-2xs"
                      : "bg-white/70 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <Briefcase
                    className={`w-4 h-4 shrink-0 ${isNonKlinis ? "text-blue-600" : "text-slate-400"}`}
                  />
                  <div className="min-w-0 text-xs font-bold text-slate-900">
                    SPO Non-Klinis
                  </div>
                </button>
              </div>
            </div>

            {(() => {
              const activeBranding = getInstitutionBranding(
                spo.metadata.institusi,
              );
              return (
                <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200/80 mb-5 space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-14 h-14 bg-white rounded-lg border border-emerald-300 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={activeBranding.logoPath}
                        alt={activeBranding.alt}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-xs min-w-0">
                      <div className="font-bold text-emerald-950 flex flex-wrap items-center gap-1.5">
                        <span>Institusi: {activeBranding.label}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-600 text-white font-semibold">
                          Otomatis
                        </span>
                      </div>
                      <div className="text-emerald-800 text-[11px] mt-0.5">
                        Logo otomatis mengikuti institusi yang di pilih
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {INSTITUTION_OPTIONS.map((opt) => {
                      const isSelected = activeBranding.id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateMetadata("institusi", opt.fullName)
                          }
                          className={`flex items-center space-x-2.5 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                            isSelected
                              ? "bg-white border-emerald-600 ring-1 ring-emerald-600 shadow-2xs"
                              : "bg-white/70 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <div className="w-9 h-9 rounded-md bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                            <img
                              src={opt.logoPath}
                              alt={opt.alt}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {opt.label}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {opt.fullName}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul SPO
                </label>
                <textarea
                  value={spo.judulSpo}
                  onChange={(e) =>
                    onChange({ ...spo, judulSpo: e.target.value })
                  }
                  rows={2}
                  className="w-full text-sm font-semibold rounded-lg border-slate-300 shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Institusi / Korporasi
                </label>
                <input
                  type="text"
                  value={spo.metadata.institusi}
                  onChange={(e) => updateMetadata("institusi", e.target.value)}
                  placeholder="RUMAH SAKIT SEMEN GRESIK"
                  className="w-full text-xs font-semibold rounded-lg border-slate-300 shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Dokumen <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={spo.metadata.noDokumen}
                  onChange={(e) => updateMetadata("noDokumen", e.target.value)}
                  required
                  placeholder="Wajib diisi — contoh: QAP/102400/772"
                  className={`w-full text-xs font-mono rounded-lg shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border ${
                    !spo.metadata.noDokumen?.trim()
                      ? "border-rose-300 bg-rose-50/30"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {!spo.metadata.noDokumen?.trim() && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    No. Dokumen wajib diisi dan tidak boleh dikosongkan.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  No. Revisi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={spo.metadata.noRevisi}
                  onChange={(e) => updateMetadata("noRevisi", e.target.value)}
                  required
                  placeholder="Wajib diisi — contoh: 0"
                  className={`w-full text-xs rounded-lg shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border ${
                    !spo.metadata.noRevisi?.trim()
                      ? "border-rose-300 bg-rose-50/30"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {!spo.metadata.noRevisi?.trim() && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    No. Revisi wajib diisi dan tidak boleh dikosongkan.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Terbit <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={spo.metadata.tanggalTerbit}
                  onChange={(e) =>
                    updateMetadata("tanggalTerbit", e.target.value)
                  }
                  required
                  placeholder="Wajib diisi — contoh: 30 Nopember 2026"
                  className={`w-full text-xs rounded-lg shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border ${
                    !spo.metadata.tanggalTerbit?.trim()
                      ? "border-rose-300 bg-rose-50/30"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {!spo.metadata.tanggalTerbit?.trim() && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    Tanggal Terbit wajib diisi dan tidak boleh dikosongkan.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Kontrol Formulir Kop (Opsional)
                </label>
                <input
                  type="text"
                  value={spo.metadata.kodeFormulir || ""}
                  onChange={(e) =>
                    updateMetadata("kodeFormulir", e.target.value)
                  }
                  placeholder="Contoh: QAR/101800/054"
                  className="w-full text-xs font-mono rounded-lg border-slate-300 shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Revisi Formulir Kop (Opsional)
                </label>
                <input
                  type="text"
                  value={spo.metadata.revisiFormulir || ""}
                  onChange={(e) =>
                    updateMetadata("revisiFormulir", e.target.value)
                  }
                  placeholder="Contoh: Revisi 5/21-07-2023"
                  className="w-full text-xs rounded-lg border-slate-300 shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2.5 border bg-white"
                />
              </div>

              <div className="md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3 flex items-center justify-between gap-2">
                  <span>Ditetapkan Oleh (Kop Dokumen)</span>
                  <span className="text-[10px] text-slate-500 font-medium normal-case">
                    Ketik manual atau pilih nama untuk mengisi jabatan otomatis
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Lengkap &amp; Gelar{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <PegawaiNameAutocomplete
                      value={spo.metadata.kepalaRumahSakit}
                      selectedJabatan={spo.metadata.kepalaRumahSakitJabatan}
                      onChangeName={(val) =>
                        updateMetadata("kepalaRumahSakit", val)
                      }
                      onSelectEntry={(entry) =>
                        updatePenetap(entry.nama, entry.jabatan)
                      }
                      required
                      placeholder="Ketik atau pilih — contoh: dr. Tolib Bahasuan"
                      inputClassName={`w-full text-xs font-semibold rounded-lg shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2 border ${
                        !spo.metadata.kepalaRumahSakit?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jabatan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={spo.metadata.kepalaRumahSakitJabatan || ""}
                      onChange={(e) =>
                        updateMetadata(
                          "kepalaRumahSakitJabatan",
                          e.target.value,
                        )
                      }
                      required
                      placeholder="Terisi otomatis / ketik manual jabatan"
                      className={`w-full text-xs font-semibold rounded-lg shadow-xs focus:border-emerald-500 focus:ring-emerald-500 p-2 border ${
                        !spo.metadata.kepalaRumahSakitJabatan?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Lembar Pengesahan Dokumen */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="pb-4 border-b border-slate-200 mb-5">
              <h3 className="text-base font-bold text-slate-900">
                Lembar Pengesahan Dokumen{" "}
                <span className="text-rose-500">*</span>
              </h3>
              <p className="text-xs text-slate-500">
                Ketik nama secara manual atau pilih dari daftar saran untuk
                mengisi jabatan otomatis.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Drafter */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3 flex items-center justify-between">
                  <span>1. Drafter</span>
                  <span className="text-[10px] text-rose-600 font-semibold">
                    Wajib Diisi
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Lengkap &amp; Gelar{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <PegawaiNameAutocomplete
                      value={spo.metadata.drafter.nama}
                      selectedJabatan={spo.metadata.drafter.jabatan}
                      onChangeName={(val) =>
                        updateApproval("drafter", "nama", val)
                      }
                      onSelectEntry={(entry) =>
                        updateApprovalPair("drafter", entry.nama, entry.jabatan)
                      }
                      required
                      placeholder="Ketik atau pilih nama & gelar"
                      inputClassName={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.drafter.nama?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jabatan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={spo.metadata.drafter.jabatan}
                      onChange={(e) =>
                        updateApproval("drafter", "jabatan", e.target.value)
                      }
                      required
                      placeholder="Terisi otomatis / ketik jabatan"
                      className={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.drafter.jabatan?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Creator */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3 flex items-center justify-between">
                  <span>2. Creator</span>
                  <span className="text-[10px] text-rose-600 font-semibold">
                    Wajib Diisi
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Lengkap &amp; Gelar{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <PegawaiNameAutocomplete
                      value={spo.metadata.creator.nama}
                      selectedJabatan={spo.metadata.creator.jabatan}
                      onChangeName={(val) =>
                        updateApproval("creator", "nama", val)
                      }
                      onSelectEntry={(entry) =>
                        updateApprovalPair("creator", entry.nama, entry.jabatan)
                      }
                      required
                      placeholder="Ketik atau pilih nama & gelar"
                      inputClassName={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.creator.nama?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jabatan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={spo.metadata.creator.jabatan}
                      onChange={(e) =>
                        updateApproval("creator", "jabatan", e.target.value)
                      }
                      required
                      placeholder="Terisi otomatis / ketik jabatan"
                      className={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.creator.jabatan?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Reviewer */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3 flex items-center justify-between">
                  <span>3. Reviewer</span>
                  <span className="text-[10px] text-rose-600 font-semibold">
                    Wajib Diisi
                  </span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Nama Lengkap &amp; Gelar{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <PegawaiNameAutocomplete
                      value={spo.metadata.reviewer.nama}
                      selectedJabatan={spo.metadata.reviewer.jabatan}
                      onChangeName={(val) =>
                        updateApproval("reviewer", "nama", val)
                      }
                      onSelectEntry={(entry) =>
                        updateApprovalPair(
                          "reviewer",
                          entry.nama,
                          entry.jabatan,
                        )
                      }
                      required
                      placeholder="Ketik atau pilih nama & gelar"
                      inputClassName={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.reviewer.nama?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Jabatan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={spo.metadata.reviewer.jabatan}
                      onChange={(e) =>
                        updateApproval("reviewer", "jabatan", e.target.value)
                      }
                      required
                      placeholder="Terisi otomatis / ketik jabatan"
                      className={`w-full text-xs rounded-lg p-2 border ${
                        !spo.metadata.reviewer.jabatan?.trim()
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: A. PENGERTIAN & RUANG LINGKUP */}
      {activeTab === "pengertian" && (
        <div className="space-y-6">
          {/* A.1 Definisi */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  A.1 Definisi
                </h3>
                <p className="text-xs text-slate-500">
                  {isNonKlinis
                    ? "Daftar batasan istilah operasional bernomor (1., 2., 3.) sesuai format SPO Non-Klinis"
                    : "Paragraf narasi definisi klinis utama serta daftar istilah tambahan bila diperlukan"}
                </p>
              </div>
              <button
                type="button"
                onClick={addDefinisi}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {isNonKlinis ? "Tambah Istilah" : "Tambah Istilah (Opsional)"}
                </span>
              </button>
            </div>

            {isNonKlinis ? (
              <div className="space-y-4">
                {spo.pengertian.definisi.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center text-xs text-slate-500">
                    Belum ada daftar istilah. Klik{" "}
                    <strong>&quot;+ Tambah Istilah&quot;</strong> untuk
                    menambahkan definisi bernomor.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {spo.pengertian.definisi.map((def, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-700">
                            Istilah #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDefinisi(idx)}
                            className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={def.istilah}
                            onChange={(e) =>
                              handleDefinisiChange(
                                idx,
                                "istilah",
                                e.target.value,
                              )
                            }
                            placeholder="Nama Istilah"
                            className="w-full text-xs font-semibold rounded-lg border-slate-300 bg-white p-2 border"
                          />
                          <textarea
                            value={def.penjelasan}
                            onChange={(e) =>
                              handleDefinisiChange(
                                idx,
                                "penjelasan",
                                e.target.value,
                              )
                            }
                            rows={2}
                            placeholder="Penjelasan definisi operasional..."
                            className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Narasi Definisi Pengantar (Opsional)
                  </label>
                  <textarea
                    value={spo.pengertian.definisiNarasi || ""}
                    onChange={(e) => updateDefinisiNarasi(e.target.value)}
                    rows={2}
                    placeholder="Kosongkan jika menggunakan daftar istilah bernomor di atas..."
                    className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border leading-relaxed"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Narasi Definisi Utama (Format Resmi SPO Klinis)
                  </label>
                  <textarea
                    value={spo.pengertian.definisiNarasi || ""}
                    onChange={(e) => updateDefinisiNarasi(e.target.value)}
                    rows={4}
                    placeholder="Tuliskan definisi utama prosedur secara utuh dalam satu paragraf formal..."
                    className="w-full text-xs rounded-lg border-slate-300 bg-white p-2.5 border leading-relaxed"
                  />
                </div>

                {spo.pengertian.definisi.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-600">
                      Daftar Batasan Istilah Tambahan (Opsional):
                    </div>
                    {spo.pengertian.definisi.map((def, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-700">
                            Istilah #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDefinisi(idx)}
                            className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={def.istilah}
                            onChange={(e) =>
                              handleDefinisiChange(
                                idx,
                                "istilah",
                                e.target.value,
                              )
                            }
                            placeholder="Nama Istilah"
                            className="w-full text-xs font-semibold rounded-lg border-slate-300 bg-white p-2 border"
                          />
                          <textarea
                            value={def.penjelasan}
                            onChange={(e) =>
                              handleDefinisiChange(
                                idx,
                                "penjelasan",
                                e.target.value,
                              )
                            }
                            rows={2}
                            placeholder="Penjelasan definisi teknis..."
                            className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* A.2 Ruang Lingkup */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  A.2 Ruang Lingkup
                </h3>
                <p className="text-xs text-slate-500">
                  Pengantar, poin cakupan berhuruf (a., b., c.), dan kalimat
                  penutup ruang lingkup pelayanan
                </p>
              </div>
              <button
                type="button"
                onClick={addRuangLingkupUnit}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Poin Cakupan</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kalimat Pengantar Ruang Lingkup
                </label>
                <textarea
                  value={spo.pengertian.ruangLingkup.pengantar}
                  onChange={(e) =>
                    updateRuangLingkupField("pengantar", e.target.value)
                  }
                  rows={2}
                  className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Butir Cakupan Prosedur (a., b., c., ...):
                </label>
                <div className="space-y-2">
                  {spo.pengertian.ruangLingkup.unitList.map((unit, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-500 w-5 shrink-0">
                        {toAlphaMarker(idx)}.
                      </span>
                      <input
                        type="text"
                        value={unit}
                        onChange={(e) =>
                          updateRuangLingkupUnit(idx, e.target.value)
                        }
                        className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                      />
                      <button
                        type="button"
                        onClick={() => removeRuangLingkupUnit(idx)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kalimat Penutup Ruang Lingkup (Unit Berlaku / Pengecualian)
                </label>
                <textarea
                  value={spo.pengertian.ruangLingkup.penutup || ""}
                  onChange={(e) =>
                    updateRuangLingkupField("penutup", e.target.value)
                  }
                  rows={2}
                  placeholder="Contoh: SPO berlaku untuk seluruh unit pelayanan terkait termasuk IGD, Rawat Inap, ICU..."
                  className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: B. TUJUAN */}
      {activeTab === "tujuan" && (
        <div className="space-y-6">
          {/* B. TUJUAN */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            {isNonKlinis ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      B. Tujuan (Sasaran Operasional)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Daftar tujuan pelaksanaan prosedur bernomor 1., 2., 3.
                      (Format SPO Non-Klinis)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addTujuanItem}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Tujuan</span>
                  </button>
                </div>

                {spo.tujuan.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center text-xs text-slate-500">
                    Belum ada daftar tujuan. Klik{" "}
                    <strong>&quot;+ Tambah Tujuan&quot;</strong> untuk
                    menambahkan butir tujuan.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {spo.tujuan.map((tuj, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-700">
                            Tujuan #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeLegacyTujuan(idx)}
                            className="text-red-500 hover:text-red-700 p-1"
                            title="Hapus Tujuan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={tuj.judulTujuan}
                          onChange={(e) =>
                            handleLegacyTujuanChange(
                              idx,
                              "judulTujuan",
                              e.target.value,
                            )
                          }
                          placeholder="Judul / Fokus Tujuan (contoh: Standarisasi Alur Layanan)"
                          className="w-full text-xs font-bold rounded-lg border-slate-300 bg-white p-2 border mb-2"
                        />
                        <textarea
                          value={tuj.deskripsi}
                          onChange={(e) =>
                            handleLegacyTujuanChange(
                              idx,
                              "deskripsi",
                              e.target.value,
                            )
                          }
                          rows={2}
                          placeholder="Uraian sasaran terukur yang ingin dicapai..."
                          className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      B. Tujuan (Umum &amp; Khusus)
                    </h3>
                    <p className="text-xs text-slate-500">
                      B.1 Tujuan Umum berupa narasi ringkas dan B.2 Tujuan
                      Khusus bernomor 1., 2., 3.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addTujuanKhusus}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Tujuan Khusus</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      B.1 Tujuan Umum
                    </label>
                    <textarea
                      value={spo.tujuanUmum || ""}
                      onChange={(e) =>
                        onChange({ ...spo, tujuanUmum: e.target.value })
                      }
                      rows={3}
                      placeholder="Menjamin proses pelayanan berlangsung aman, terencana, tepat waktu..."
                      className="w-full text-xs rounded-lg border-slate-300 bg-white p-2.5 border leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      B.2 Tujuan Khusus
                    </label>
                    <div className="space-y-2">
                      {tujuanKhususList.map((item, idx) => (
                        <div key={idx} className="flex items-start space-x-2">
                          <span className="text-xs font-bold text-slate-600 mt-2 shrink-0 w-5">
                            {idx + 1}.
                          </span>
                          <textarea
                            value={item}
                            onChange={(e) =>
                              updateTujuanKhusus(idx, e.target.value)
                            }
                            rows={2}
                            className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                          />
                          <button
                            type="button"
                            onClick={() => removeTujuanKhusus(idx)}
                            className="text-red-500 hover:text-red-700 p-2 shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {spo.tujuan.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="text-xs font-semibold text-slate-500">
                        Sasaran Format Lama (hanya tampil jika B.2 kosong):
                      </div>
                      {spo.tujuan.map((tuj, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/50"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-slate-700">
                              Sasaran #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeLegacyTujuan(idx)}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={tuj.judulTujuan}
                            onChange={(e) =>
                              handleLegacyTujuanChange(
                                idx,
                                "judulTujuan",
                                e.target.value,
                              )
                            }
                            className="w-full text-xs font-bold rounded-lg border-slate-300 bg-white p-2 border mb-2"
                          />
                          <textarea
                            value={tuj.deskripsi}
                            onChange={(e) =>
                              handleLegacyTujuanChange(
                                idx,
                                "deskripsi",
                                e.target.value,
                              )
                            }
                            rows={2}
                            className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: C. KEBIJAKAN */}
      {activeTab === "kebijakan" && (
        <div className="space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">
              Sub-bagian C. Kebijakan:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {!isNonKlinis && (
                <a
                  href="#editor-section-c1"
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 font-medium"
                >
                  C.1 Pedoman ({pedomanList.length})
                </a>
              )}
              <a
                href="#editor-section-c2"
                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 font-medium"
              >
                {isNonKlinis ? "C.1 Ketentuan Kebijakan" : "C.2 Kebijakan"} (
                {spo.kebijakan.ketentuan.length})
              </a>
              <a
                href="#editor-section-c3"
                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 font-medium"
              >
                {isNonKlinis ? "C.2 Risk Register" : "C.3 Risk Register"} (
                {spo.kebijakan.riskRegister.length})
              </a>
            </div>
          </div>

          {/* C.1 PEDOMAN (khusus SPO Klinis) */}
          {!isNonKlinis && (
            <div
              id="editor-section-c1"
              className="bg-white rounded-xl shadow-xs border border-slate-200 p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    C.1 Pedoman
                  </h3>
                  <p className="text-xs text-slate-500">
                    Surat Keputusan (SK), regulasi pemerintah, atau pedoman
                    resmi rumah sakit yang diacu
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addPedoman}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pedoman</span>
                </button>
              </div>

              <div className="space-y-3">
                {pedomanList.map((ped, idx) => (
                  <div key={idx} className="flex items-start space-x-2">
                    <span className="text-xs font-bold text-slate-600 mt-2 shrink-0 w-5">
                      {idx + 1}.
                    </span>
                    <textarea
                      value={ped}
                      onChange={(e) => handlePedomanChange(idx, e.target.value)}
                      rows={2}
                      className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                    />
                    <button
                      type="button"
                      onClick={() => removePedoman(idx)}
                      className="text-red-500 hover:text-red-700 p-2 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KETENTUAN KEBIJAKAN */}
          <div
            id="editor-section-c2"
            className="bg-white rounded-xl shadow-xs border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isNonKlinis ? "C.1 Ketentuan Kebijakan" : "C.2 Kebijakan"}
                </h3>
                <p className="text-xs text-slate-500">
                  Ketentuan wajib yang mengatur kewenangan, tata kelola, dan
                  pelaksanaan prosedur
                </p>
              </div>
              <button
                type="button"
                onClick={addKetentuan}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kebijakan</span>
              </button>
            </div>

            <div className="space-y-3">
              {spo.kebijakan.ketentuan.map((ket, idx) => (
                <div key={idx} className="flex items-start space-x-2">
                  <span className="text-xs font-bold text-slate-600 mt-2 shrink-0 w-5">
                    {idx + 1}.
                  </span>
                  <textarea
                    value={ket}
                    onChange={(e) => handleKetentuanChange(idx, e.target.value)}
                    rows={2}
                    className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                  />
                  <button
                    type="button"
                    onClick={() => removeKetentuan(idx)}
                    className="text-red-500 hover:text-red-700 p-2 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          {/* RISK REGISTER TABLE */}
          <div
            id="editor-section-c3"
            className="bg-white rounded-xl shadow-xs border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isNonKlinis ? "C.2" : "C.3"} Risiko &amp; Mitigasi (Risk
                  Register Operasional)
                </h3>
                <p className="text-xs text-slate-500">
                  Identifikasi potensi kegagalan, kode risiko, deskripsi, dan
                  langkah mitigasi konkret
                </p>
              </div>
              <button
                type="button"
                onClick={addRiskItem}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Baris Risiko</span>
              </button>
            </div>

            <div className="space-y-6">
              {spo.kebijakan.riskRegister.map((risk, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                    <div className="flex items-center space-x-3">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        {risk.kode || `R-${idx + 1}`}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {risk.namaRisiko || "Risiko Operasional"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRiskItem(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Hapus Risiko"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Kode
                      </label>
                      <input
                        type="text"
                        value={risk.kode}
                        onChange={(e) =>
                          handleRiskChange(idx, "kode", e.target.value)
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-mono font-bold"
                      />
                    </div>

                    <div className="md:col-span-5">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Proses / Aktivitas
                      </label>
                      <input
                        type="text"
                        value={risk.proses}
                        onChange={(e) =>
                          handleRiskChange(idx, "proses", e.target.value)
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-medium"
                      />
                    </div>

                    <div className="md:col-span-5">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Nama Risiko
                      </label>
                      <input
                        type="text"
                        value={risk.namaRisiko}
                        onChange={(e) =>
                          handleRiskChange(idx, "namaRisiko", e.target.value)
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-semibold text-rose-800"
                      />
                    </div>

                    <div className="md:col-span-6">
                      <label className="block font-semibold text-slate-600 mb-1">
                        Deskripsi Risiko
                      </label>
                      <textarea
                        value={risk.deskripsiRisiko}
                        onChange={(e) =>
                          handleRiskChange(
                            idx,
                            "deskripsiRisiko",
                            e.target.value,
                          )
                        }
                        rows={3}
                        className="w-full rounded border-slate-300 bg-white p-2 border"
                      />
                    </div>

                    <div className="md:col-span-6">
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-slate-600">
                          Pengendalian Risiko / Mitigasi
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedMitigasi = [
                              ...risk.mitigasi,
                              "Langkah mitigasi tambahan",
                            ];
                            handleRiskChange(idx, "mitigasi", updatedMitigasi);
                          }}
                          className="text-[10px] text-emerald-700 hover:underline font-semibold"
                        >
                          + Tambah Poin Mitigasi
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {risk.mitigasi.map((m, mIdx) => (
                          <div
                            key={mIdx}
                            className="flex items-center space-x-1.5"
                          >
                            <span className="text-[10px] text-slate-400">
                              {mIdx + 1}.
                            </span>
                            <input
                              type="text"
                              value={m}
                              onChange={(e) => {
                                const updatedMitigasi = [...risk.mitigasi];
                                updatedMitigasi[mIdx] = e.target.value;
                                handleRiskChange(
                                  idx,
                                  "mitigasi",
                                  updatedMitigasi,
                                );
                              }}
                              className="w-full rounded border-slate-300 bg-white p-1.5 border text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updatedMitigasi = risk.mitigasi.filter(
                                  (_, i) => i !== mIdx,
                                );
                                handleRiskChange(
                                  idx,
                                  "mitigasi",
                                  updatedMitigasi,
                                );
                              }}
                              className="text-red-400 hover:text-red-600 p-1"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: D. PROSEDUR (PERSIAPAN & ALUR PROSEDUR) */}
      {activeTab === "prosedur" && (
        <div className="space-y-6">
          {!isNonKlinis && (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700">
                  Sub-bagian D. Prosedur Pelaksanaan:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="#editor-section-d1"
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 font-medium"
                  >
                    D.1 Persiapan (D.1.1 – D.1.4)
                  </a>
                  <a
                    href="#editor-section-d2"
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 font-medium"
                  >
                    D.2 Alur Prosedur ({spo.prosedur.length})
                  </a>
                </div>
              </div>

              {/* D.1.1 Persiapan Pasien */}
              <div
                id="editor-section-d1"
                className="bg-white rounded-xl shadow-xs border border-slate-200 p-6"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      D.1.1 Persiapan Pasien
                    </h3>
                    <p className="text-xs text-slate-500">
                      Persiapan edukasi, pengkajian klinis, dan keamanan pasien
                      sebelum tindakan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addPersiapanPasien}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Butir</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {currentPersiapan.persiapanPasien.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                    >
                      <div className="flex items-start space-x-2">
                        <span className="text-xs font-bold text-slate-600 mt-2 w-5 shrink-0">
                          {idx + 1}.
                        </span>
                        <textarea
                          value={item.teks}
                          onChange={(e) =>
                            updatePersiapanPasienItem(idx, {
                              ...item,
                              teks: e.target.value,
                            })
                          }
                          rows={2}
                          className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                        />
                        <button
                          type="button"
                          onClick={() => removePersiapanPasien(idx)}
                          className="text-red-500 hover:text-red-700 p-2 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="pl-7 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Sub-poin (a., b., c.) — Opsional
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePersiapanPasienItem(idx, {
                                ...item,
                                subPoin: [
                                  ...(item.subPoin || []),
                                  "Sub-poin pengkajian/persiapan.",
                                ],
                              })
                            }
                            className="text-[11px] text-emerald-700 font-semibold hover:underline"
                          >
                            + Tambah Sub-poin
                          </button>
                        </div>
                        {(item.subPoin || []).map((sub, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex items-center space-x-2"
                          >
                            <span className="text-xs text-slate-500 w-4 shrink-0">
                              {toAlphaMarker(sIdx)}.
                            </span>
                            <input
                              type="text"
                              value={sub}
                              onChange={(e) => {
                                const nextSubs = [...(item.subPoin || [])];
                                nextSubs[sIdx] = e.target.value;
                                updatePersiapanPasienItem(idx, {
                                  ...item,
                                  subPoin: nextSubs,
                                });
                              }}
                              className="w-full text-xs rounded-lg border-slate-300 bg-white p-1.5 border"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextSubs = (item.subPoin || []).filter(
                                  (_, i) => i !== sIdx,
                                );
                                updatePersiapanPasienItem(idx, {
                                  ...item,
                                  subPoin:
                                    nextSubs.length > 0 ? nextSubs : undefined,
                                });
                              }}
                              className="text-red-400 hover:text-red-600 p-1"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* D.1.2 Persiapan Petugas */}
              <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      D.1.2 Persiapan Petugas
                    </h3>
                    <p className="text-xs text-slate-500">
                      Kompetensi, daftar petugas pelaksana, serta matriks
                      derajat risiko &amp; pendamping (bila relevan)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updatePersiapan({
                        ...currentPersiapan,
                        persiapanPetugas: {
                          ...currentPersiapan.persiapanPetugas,
                          daftarPetugas: [
                            ...currentPersiapan.persiapanPetugas.daftarPetugas,
                            "Perawat/Petugas kompeten.",
                          ],
                        },
                      })
                    }
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Petugas</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kalimat Pengantar Persiapan Petugas
                  </label>
                  <input
                    type="text"
                    value={currentPersiapan.persiapanPetugas.pengantar || ""}
                    onChange={(e) =>
                      updatePersiapan({
                        ...currentPersiapan,
                        persiapanPetugas: {
                          ...currentPersiapan.persiapanPetugas,
                          pengantar: e.target.value,
                        },
                      })
                    }
                    placeholder="Menyiapkan petugas berdasarkan kondisi klinis pasien, meliputi:"
                    className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                  />
                </div>

                <div className="space-y-2">
                  {currentPersiapan.persiapanPetugas.daftarPetugas.map(
                    (pt, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-500 w-5 shrink-0">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={pt}
                          onChange={(e) => {
                            const next = [
                              ...currentPersiapan.persiapanPetugas
                                .daftarPetugas,
                            ];
                            next[idx] = e.target.value;
                            updatePersiapan({
                              ...currentPersiapan,
                              persiapanPetugas: {
                                ...currentPersiapan.persiapanPetugas,
                                daftarPetugas: next,
                              },
                            });
                          }}
                          className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updatePersiapan({
                              ...currentPersiapan,
                              persiapanPetugas: {
                                ...currentPersiapan.persiapanPetugas,
                                daftarPetugas:
                                  currentPersiapan.persiapanPetugas.daftarPetugas.filter(
                                    (_, i) => i !== idx,
                                  ),
                              },
                            })
                          }
                          className="text-red-500 hover:text-red-700 p-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ),
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Tambahan Petugas (Opsional)
                  </label>
                  <input
                    type="text"
                    value={
                      currentPersiapan.persiapanPetugas.catatanTambahan || ""
                    }
                    onChange={(e) =>
                      updatePersiapan({
                        ...currentPersiapan,
                        persiapanPetugas: {
                          ...currentPersiapan.persiapanPetugas,
                          catatanTambahan: e.target.value,
                        },
                      })
                    }
                    placeholder="Contoh: Helper yang telah mendapatkan pelatihan BHD sesuai kebutuhan."
                    className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                  />
                </div>

                {/* Tabel Kompetensi Opsional */}
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Tabel Ketentuan Kompetensi / Derajat Risiko (Opsional)
                    </span>
                    <button
                      type="button"
                      onClick={addKompetensiRow}
                      className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      + Tambah Baris Derajat
                    </button>
                  </div>
                  {(currentPersiapan.persiapanPetugas.tabelKompetensi || [])
                    .length > 0 && (
                    <input
                      type="text"
                      value={
                        currentPersiapan.persiapanPetugas
                          .tabelKompetensiTitle || ""
                      }
                      onChange={(e) =>
                        updatePersiapan({
                          ...currentPersiapan,
                          persiapanPetugas: {
                            ...currentPersiapan.persiapanPetugas,
                            tabelKompetensiTitle: e.target.value,
                          },
                        })
                      }
                      placeholder="Judul pengantar tabel kompetensi..."
                      className="w-full text-xs font-semibold rounded-lg border-slate-300 bg-white p-2 border"
                    />
                  )}
                  {(
                    currentPersiapan.persiapanPetugas.tabelKompetensi || []
                  ).map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs"
                    >
                      <div className="md:col-span-2">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Derajat
                        </label>
                        <input
                          type="text"
                          value={row.derajat}
                          onChange={(e) =>
                            updateKompetensiRow(idx, "derajat", e.target.value)
                          }
                          className="w-full rounded border-slate-300 bg-white p-1.5 border font-bold text-center"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Klasifikasi
                        </label>
                        <input
                          type="text"
                          value={row.klasifikasi}
                          onChange={(e) =>
                            updateKompetensiRow(
                              idx,
                              "klasifikasi",
                              e.target.value,
                            )
                          }
                          className="w-full rounded border-slate-300 bg-white p-1.5 border"
                        />
                      </div>
                      <div className="md:col-span-6">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Kriteria Pasien
                        </label>
                        <textarea
                          value={row.kriteriaPasien}
                          onChange={(e) =>
                            updateKompetensiRow(
                              idx,
                              "kriteriaPasien",
                              e.target.value,
                            )
                          }
                          rows={2}
                          className="w-full rounded border-slate-300 bg-white p-1.5 border"
                        />
                      </div>
                      <div className="md:col-span-1 flex items-end justify-end">
                        <button
                          type="button"
                          onClick={() => removeKompetensiRow(idx)}
                          className="text-red-500 hover:text-red-700 p-1.5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="md:col-span-12">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Petugas Pendamping
                        </label>
                        <textarea
                          value={row.petugasPendamping}
                          onChange={(e) =>
                            updateKompetensiRow(
                              idx,
                              "petugasPendamping",
                              e.target.value,
                            )
                          }
                          rows={2}
                          className="w-full rounded border-slate-300 bg-white p-1.5 border"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* D.1.3 Persiapan Tempat */}
              <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
                  <h3 className="text-base font-bold text-slate-900">
                    D.1.3 Persiapan Tempat
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updatePersiapan({
                        ...currentPersiapan,
                        persiapanTempat: [
                          ...currentPersiapan.persiapanTempat,
                          "Butir kesiapan ruangan / tempat pelayanan.",
                        ],
                      })
                    }
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Butir</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {currentPersiapan.persiapanTempat.map((tm, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-500 w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={tm}
                        onChange={(e) => {
                          const next = [...currentPersiapan.persiapanTempat];
                          next[idx] = e.target.value;
                          updatePersiapan({
                            ...currentPersiapan,
                            persiapanTempat: next,
                          });
                        }}
                        className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePersiapan({
                            ...currentPersiapan,
                            persiapanTempat:
                              currentPersiapan.persiapanTempat.filter(
                                (_, i) => i !== idx,
                              ),
                          })
                        }
                        className="text-red-500 hover:text-red-700 p-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* D.1.4 Persiapan BMHP/Alkes */}
              <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
                  <h3 className="text-base font-bold text-slate-900">
                    D.1.4 Persiapan BMHP/Alkes
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updatePersiapan({
                        ...currentPersiapan,
                        persiapanAlkes: [
                          ...currentPersiapan.persiapanAlkes,
                          "Alat kesehatan / BMHP yang diperlukan.",
                        ],
                      })
                    }
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Alat/BMHP</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {currentPersiapan.persiapanAlkes.map((alk, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-500 w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={alk}
                        onChange={(e) => {
                          const next = [...currentPersiapan.persiapanAlkes];
                          next[idx] = e.target.value;
                          updatePersiapan({
                            ...currentPersiapan,
                            persiapanAlkes: next,
                          });
                        }}
                        className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePersiapan({
                            ...currentPersiapan,
                            persiapanAlkes:
                              currentPersiapan.persiapanAlkes.filter(
                                (_, i) => i !== idx,
                              ),
                          })
                        }
                        className="text-red-500 hover:text-red-700 p-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              {/* D.1.4 end -> close !isNonKlinis */}
            </>
          )}

          {/* URAIAN ALUR PROSEDUR (D.1 4-Kolom Non-Klinis / D.2 3-Kolom Klinis) */}
          <div
            id="editor-section-d2"
            className="bg-white rounded-xl shadow-xs border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isNonKlinis
                    ? "D.1 Uraian Alur Prosedur Operasional"
                    : "D.2 Uraian Alur Prosedur Pelaksanaan"}
                </h3>
                <p className="text-xs text-slate-500">
                  {isNonKlinis
                    ? "Tahapan berurutan (1, 2, 3, dst), rincian aktivitas, lead time, dan petugas pelaksana (otomatis tersinkron ke Flowchart D.2)"
                    : "Tahapan berurutan (D.2.1, D.2.2, dst), deskripsi aktivitas, dan petugas pelaksana (otomatis tersinkron ke Flowchart D.3)"}
                </p>
              </div>
              <button
                type="button"
                onClick={addProsedurStep}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Tahapan Prosedur</span>
              </button>
            </div>

            <div className="space-y-6">
              {spo.prosedur.map((proc, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                        {proc.noProses}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {proc.judulTahapan}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProsedurStep(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Hapus Tahapan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-600 mb-1">
                        No.
                      </label>
                      <input
                        type="text"
                        value={proc.noProses}
                        onChange={(e) =>
                          handleProsedurChange(idx, "noProses", e.target.value)
                        }
                        placeholder={
                          isNonKlinis ? `${idx + 1}` : `D.2.${idx + 1}`
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-mono font-bold"
                      />
                    </div>

                    <div
                      className={
                        isNonKlinis ? "md:col-span-4" : "md:col-span-6"
                      }
                    >
                      <label className="block font-semibold text-slate-600 mb-1">
                        Judul Tahapan Kegiatan
                      </label>
                      <input
                        type="text"
                        value={proc.judulTahapan}
                        onChange={(e) =>
                          handleProsedurChange(
                            idx,
                            "judulTahapan",
                            e.target.value,
                          )
                        }
                        placeholder={
                          isNonKlinis
                            ? "Verifikasi Dokumen Pengajuan"
                            : "Identifikasi Pasien"
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-bold"
                      />
                    </div>

                    {isNonKlinis && (
                      <div className="md:col-span-3">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Lead Time
                        </label>
                        <input
                          type="text"
                          value={proc.leadTime || ""}
                          onChange={(e) =>
                            handleProsedurChange(
                              idx,
                              "leadTime",
                              e.target.value,
                            )
                          }
                          placeholder="15 Menit"
                          className="w-full rounded border-slate-300 bg-white p-2 border font-semibold text-slate-800"
                        />
                      </div>
                    )}

                    <div
                      className={
                        isNonKlinis ? "md:col-span-3" : "md:col-span-4"
                      }
                    >
                      <label className="block font-semibold text-slate-600 mb-1">
                        Petugas Pelaksana
                      </label>
                      <input
                        type="text"
                        value={proc.pelaksana}
                        onChange={(e) =>
                          handleProsedurChange(idx, "pelaksana", e.target.value)
                        }
                        placeholder={
                          isNonKlinis
                            ? "Staf Administrasi"
                            : "Perawat/Bidan Pengirim"
                        }
                        className="w-full rounded border-slate-300 bg-white p-2 border font-medium text-slate-800"
                      />
                    </div>

                    <div className="md:col-span-12">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-semibold text-slate-700">
                          Deskripsi Aktivitas / Paragraf:
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedLangkah = [
                              ...proc.langkah,
                              "Langkah pelaksanaan lanjutan.",
                            ];
                            handleProsedurChange(
                              idx,
                              "langkah",
                              updatedLangkah,
                            );
                          }}
                          className="text-[11px] text-emerald-700 font-bold hover:underline"
                        >
                          + Tambah Paragraf / Langkah
                        </button>
                      </div>

                      <div className="space-y-2">
                        {proc.langkah.map((step, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex items-start space-x-2"
                          >
                            <span className="text-xs font-bold text-slate-400 mt-2 shrink-0">
                              {sIdx + 1}.
                            </span>
                            <textarea
                              value={step}
                              onChange={(e) => {
                                const updatedLangkah = [...proc.langkah];
                                updatedLangkah[sIdx] = e.target.value;
                                handleProsedurChange(
                                  idx,
                                  "langkah",
                                  updatedLangkah,
                                );
                              }}
                              rows={2}
                              className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updatedLangkah = proc.langkah.filter(
                                  (_, i) => i !== sIdx,
                                );
                                handleProsedurChange(
                                  idx,
                                  "langkah",
                                  updatedLangkah,
                                );
                              }}
                              className="text-red-400 hover:text-red-600 p-2 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: E. TANGGUNG JAWAB UNIT TERKAIT */}
      {activeTab === "unit" && (
        <div className="space-y-6">
          {/* E. Tanggung Jawab Unit */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  E. Tanggung Jawab Unit Terkait
                </h3>
                <p className="text-xs text-slate-500">
                  Rincian tugas berhuruf (a., b., c.) per instalasi / unit
                  pelayanan dalam penerapan SPO
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...spo,
                    tanggungJawabUnit: [
                      ...spo.tanggungJawabUnit,
                      {
                        unit: "Unit / Instalasi Baru",
                        tugas: ["Tanggung jawab operasional unit."],
                      },
                    ],
                  });
                }}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Unit</span>
              </button>
            </div>

            <div className="space-y-5">
              {spo.tanggungJawabUnit.map((unitItem, uIdx) => (
                <div
                  key={uIdx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700">
                      Unit #{uIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onChange({
                          ...spo,
                          tanggungJawabUnit: spo.tanggungJawabUnit.filter(
                            (_, i) => i !== uIdx,
                          ),
                        });
                      }}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={unitItem.unit}
                      onChange={(e) => {
                        const updated = [...spo.tanggungJawabUnit];
                        updated[uIdx] = {
                          ...updated[uIdx],
                          unit: e.target.value,
                        };
                        onChange({ ...spo, tanggungJawabUnit: updated });
                      }}
                      placeholder="Nama Unit / Instalasi"
                      className="w-full text-xs font-bold rounded-lg border-slate-300 bg-white p-2 border"
                    />

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-slate-600">
                          Daftar Butir Tugas (a., b., c.):
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...spo.tanggungJawabUnit];
                            updated[uIdx] = {
                              ...updated[uIdx],
                              tugas: [
                                ...updated[uIdx].tugas,
                                "Tugas operasional baru.",
                              ],
                            };
                            onChange({ ...spo, tanggungJawabUnit: updated });
                          }}
                          className="text-[10px] text-emerald-700 font-semibold hover:underline"
                        >
                          + Tambah Butir Tugas
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {unitItem.tugas.map((t, tIdx) => (
                          <div
                            key={tIdx}
                            className="flex items-start space-x-1.5"
                          >
                            <span className="text-xs font-medium text-slate-500 mt-2 w-4 shrink-0">
                              {toAlphaMarker(tIdx)}.
                            </span>
                            <textarea
                              value={t}
                              onChange={(e) => {
                                const updated = [...spo.tanggungJawabUnit];
                                const updatedTugas = [...updated[uIdx].tugas];
                                updatedTugas[tIdx] = e.target.value;
                                updated[uIdx] = {
                                  ...updated[uIdx],
                                  tugas: updatedTugas,
                                };
                                onChange({
                                  ...spo,
                                  tanggungJawabUnit: updated,
                                });
                              }}
                              rows={2}
                              className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...spo.tanggungJawabUnit];
                                updated[uIdx] = {
                                  ...updated[uIdx],
                                  tugas: updated[uIdx].tugas.filter(
                                    (_, i) => i !== tIdx,
                                  ),
                                };
                                onChange({
                                  ...spo,
                                  tanggungJawabUnit: updated,
                                });
                              }}
                              className="text-red-400 hover:text-red-600 p-2"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: F. FORMULIR & DOKUMEN PENDUKUNG */}
      {activeTab === "dokumen" && (
        <div className="space-y-6">
          {/* F.1 Dokumen Terkait */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  F.1 Dokumen Terkait
                </h3>
                <p className="text-xs text-slate-500">
                  Formulir, rekam medis, modul SIMRS, atau pedoman resmi yang
                  diacu
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...spo,
                    formulirPendukung: {
                      ...spo.formulirPendukung,
                      dokumenTerkait: [
                        ...spo.formulirPendukung.dokumenTerkait,
                        "Dokumen / Formulir Resmi Baru",
                      ],
                    },
                  });
                }}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Dokumen</span>
              </button>
            </div>

            <div className="space-y-2">
              {spo.formulirPendukung.dokumenTerkait.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center text-xs text-slate-500">
                  Belum ada dokumen terkait. Klik{" "}
                  <strong>&quot;+ Tambah Dokumen&quot;</strong> untuk
                  menambahkan.
                </div>
              ) : (
                spo.formulirPendukung.dokumenTerkait.map((dok, idx) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-500 w-5 shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={dok}
                      onChange={(e) => {
                        const updated = [
                          ...spo.formulirPendukung.dokumenTerkait,
                        ];
                        updated[idx] = e.target.value;
                        onChange({
                          ...spo,
                          formulirPendukung: {
                            ...spo.formulirPendukung,
                            dokumenTerkait: updated,
                          },
                        });
                      }}
                      className="w-full text-xs rounded-lg border-slate-300 bg-white p-2 border"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onChange({
                          ...spo,
                          formulirPendukung: {
                            ...spo.formulirPendukung,
                            dokumenTerkait:
                              spo.formulirPendukung.dokumenTerkait.filter(
                                (_, i) => i !== idx,
                              ),
                          },
                        });
                      }}
                      className="text-red-500 hover:text-red-700 p-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* F.2 Riwayat Dokumen */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  F.2 Riwayat Dokumen
                </h3>
                <p className="text-xs text-slate-500">
                  Catatan kronologis tanggal terbit, dokumen versi, dan uraian
                  pembaruan SPO
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  });
                  const nextVer = `Versi ${spo.formulirPendukung.riwayatPerubahan.length + 1}.0`;
                  onChange({
                    ...spo,
                    formulirPendukung: {
                      ...spo.formulirPendukung,
                      riwayatPerubahan: [
                        ...spo.formulirPendukung.riwayatPerubahan,
                        {
                          tanggal: spo.metadata.tanggalTerbit || today,
                          versi: nextVer,
                          deskripsi:
                            "Pembaruan / penyusunan dokumen Standar Prosedur Operasional.",
                        },
                      ],
                    },
                  });
                }}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Riwayat</span>
              </button>
            </div>

            <div className="space-y-3">
              {spo.formulirPendukung.riwayatPerubahan.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center text-xs text-slate-500">
                  Belum ada catatan riwayat perubahan. Klik{" "}
                  <strong>&quot;+ Tambah Riwayat&quot;</strong> untuk
                  menambahkan baris revisi.
                </div>
              ) : (
                spo.formulirPendukung.riwayatPerubahan.map((rev, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Riwayat #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onChange({
                            ...spo,
                            formulirPendukung: {
                              ...spo.formulirPendukung,
                              riwayatPerubahan:
                                spo.formulirPendukung.riwayatPerubahan.filter(
                                  (_, i) => i !== idx,
                                ),
                            },
                          });
                        }}
                        className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                        title="Hapus Riwayat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Tanggal
                        </label>
                        <input
                          type="text"
                          value={rev.tanggal}
                          onChange={(e) => {
                            const updated = [
                              ...spo.formulirPendukung.riwayatPerubahan,
                            ];
                            updated[idx] = {
                              ...updated[idx],
                              tanggal: e.target.value,
                            };
                            onChange({
                              ...spo,
                              formulirPendukung: {
                                ...spo.formulirPendukung,
                                riwayatPerubahan: updated,
                              },
                            });
                          }}
                          placeholder="Contoh: 30 Nopember 2026"
                          className="w-full rounded-lg border-slate-300 bg-white p-2 border"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Dokumen Versi
                        </label>
                        <input
                          type="text"
                          value={rev.versi}
                          onChange={(e) => {
                            const updated = [
                              ...spo.formulirPendukung.riwayatPerubahan,
                            ];
                            updated[idx] = {
                              ...updated[idx],
                              versi: e.target.value,
                            };
                            onChange({
                              ...spo,
                              formulirPendukung: {
                                ...spo.formulirPendukung,
                                riwayatPerubahan: updated,
                              },
                            });
                          }}
                          placeholder="Contoh: Versi 6.0"
                          className="w-full rounded-lg border-slate-300 bg-white p-2 border"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-600 mb-1">
                          Deskripsi Revisi
                        </label>
                        <textarea
                          value={rev.deskripsi}
                          onChange={(e) => {
                            const updated = [
                              ...spo.formulirPendukung.riwayatPerubahan,
                            ];
                            updated[idx] = {
                              ...updated[idx],
                              deskripsi: e.target.value,
                            };
                            onChange({
                              ...spo,
                              formulirPendukung: {
                                ...spo.formulirPendukung,
                                riwayatPerubahan: updated,
                              },
                            });
                          }}
                          rows={2}
                          placeholder="Uraian latar belakang atau ringkasan perubahan dokumen..."
                          className="w-full rounded-lg border-slate-300 bg-white p-2 border"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
