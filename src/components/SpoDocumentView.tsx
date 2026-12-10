import React from "react";
import { SpoDocument } from "../types/spo";
import { Edit2 } from "lucide-react";
import { SpoFlowchartDocumentEmbed } from "./SpoFlowchartDocumentEmbed";
import { formatSpoVersionLabel } from "../utils/spoFormatHelper";
import { getInstitutionBranding } from "../utils/institutionBranding";

interface SpoDocumentViewProps {
  spo: SpoDocument;
  onEditSection?: (sectionId: string) => void;
  onOpenGenerateModal?: () => void;
  onSwitchToFlowchart?: () => void;
}

function toAlphaMarker(idx: number): string {
  return String.fromCharCode(97 + (idx % 26));
}

export const SpoDocumentView: React.FC<SpoDocumentViewProps> = ({
  spo,
  onEditSection,
  onSwitchToFlowchart,
}) => {
  const isNonKlinis = spo.jenisSpo === "non_klinis";
  const institutionBranding = getInstitutionBranding(spo.metadata?.institusi);

  const pedomanList = spo.kebijakan.pedoman || [];
  const tujuanKhususList = spo.tujuanKhusus || [];
  const hasDefinisiNarasi = Boolean(spo.pengertian.definisiNarasi?.trim());
  const hasDefinisiItems = (spo.pengertian.definisi || []).length > 0;
  const persiapan = spo.persiapan;
  const hasPersiapanPasien = (persiapan?.persiapanPasien || []).length > 0;
  const hasPersiapanPetugas =
    Boolean(persiapan?.persiapanPetugas?.pengantar?.trim()) ||
    (persiapan?.persiapanPetugas?.daftarPetugas || []).length > 0 ||
    Boolean(persiapan?.persiapanPetugas?.catatanTambahan?.trim()) ||
    (persiapan?.persiapanPetugas?.tabelKompetensi || []).length > 0;
  const hasPersiapanTempat = (persiapan?.persiapanTempat || []).length > 0;
  const hasPersiapanAlkes = (persiapan?.persiapanAlkes || []).length > 0;

  return (
    <div className="w-full flex flex-col items-center py-6 px-2 sm:px-4">
      {/* A4 Paper Container */}
      <div className="spo-print-container spo-doc-calibri bg-white w-full max-w-[850px] shadow-lg border border-slate-200 print:shadow-none print:border-none p-6 sm:p-12 text-slate-900 leading-[1.35] text-[11pt]">
        {/* KOP / HEADER TABLE - FORMAT SPO KLINIS */}
        <div className="relative group mb-4">
          {onEditSection && (
            <button
              onClick={() => onEditSection("metadata")}
              className="no-print opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3 right-0 z-10 flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] bg-slate-800 text-white hover:bg-emerald-700 shadow-xs cursor-pointer"
              title="Edit Kop & Nomor Dokumen"
            >
              <Edit2 className="w-3 h-3" />
              <span>Edit Kop</span>
            </button>
          )}

          {(spo.metadata.kodeFormulir?.trim() ||
            spo.metadata.revisiFormulir?.trim()) && (
            <div className="flex justify-end mb-1 text-[9pt] text-slate-700 leading-tight text-right">
              <div>
                {spo.metadata.kodeFormulir?.trim() && (
                  <div className="font-medium">
                    {spo.metadata.kodeFormulir.trim()}
                  </div>
                )}
                {spo.metadata.revisiFormulir?.trim() && (
                  <div className="italic">
                    {spo.metadata.revisiFormulir.trim()}
                  </div>
                )}
              </div>
            </div>
          )}

          <table className="w-full border-collapse border border-black text-slate-900 bg-white leading-[1.2]">
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[26%]" />
              <col className="w-[26%]" />
              <col className="w-[26%]" />
            </colgroup>
            <tbody>
              {/* ROW 1: Logo (rowSpan=2) & Judul SPO (colSpan=3) */}
              <tr>
                <td
                  rowSpan={2}
                  className="border-r border-b border-black p-2.5 text-center align-middle bg-white"
                >
                  <div className="flex flex-col items-center justify-center">
                    <img
                      src={institutionBranding.logoPath}
                      alt={institutionBranding.alt}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-contain mx-auto"
                    />
                  </div>
                </td>

                <td
                  colSpan={3}
                  className="border-b border-black p-3 sm:p-4 text-center align-middle"
                >
                  <h1 className="font-bold text-[14pt] tracking-wide uppercase leading-snug">
                    {spo.judulSpo || (
                      <span className="text-slate-400 italic font-medium normal-case">
                        [Judul SPO Belum Diisi - Klik Generate SPO Baru untuk
                        membuat otomatis]
                      </span>
                    )}
                  </h1>
                </td>
              </tr>

              {/* ROW 2: No Dokumen, No Revisi, Halaman */}
              <tr className="text-center text-[11pt]">
                <td className="border-r border-b border-black py-1 px-2 align-middle">
                  <div className="font-semibold text-[11pt] text-slate-700 leading-snug">
                    No. Dokumen
                  </div>
                  <div className="font-medium text-[11pt] mt-0.5 leading-snug">
                    {spo.metadata.noDokumen || (
                      <span className="text-slate-400 italic">
                        [Contoh: QAP/....../...]
                      </span>
                    )}
                  </div>
                </td>
                <td className="border-r border-b border-black py-1 px-2 align-middle">
                  <div className="font-semibold text-[11pt] text-slate-700 leading-snug">
                    No. Revisi
                  </div>
                  <div className="font-medium text-[11pt] mt-0.5 leading-snug">
                    {spo.metadata.noRevisi || (
                      <span className="text-slate-400 italic">[Contoh: 0]</span>
                    )}
                  </div>
                </td>
                <td className="border-b border-black py-1 px-2 align-middle">
                  <div className="font-semibold text-[11pt] text-slate-700 leading-snug">
                    Halaman
                  </div>
                  <div className="font-medium text-[11pt] mt-0.5 leading-snug">
                    1 dari 1
                  </div>
                </td>
              </tr>

              {/* ROW 3: STANDAR PROSEDUR OPERASIONAL (SPO), Tanggal terbit, Ditetapkan Kepala RS */}
              <tr className="text-[11pt]">
                <td className="border-r border-black p-2.5 text-center align-middle">
                  <span className="font-bold text-[11pt] sm:text-[12pt] leading-snug tracking-wide text-slate-900 block uppercase">
                    STANDAR PROSEDUR OPERASIONAL
                    <br />
                    (SPO)
                  </span>
                </td>

                <td className="border-r border-black p-2 text-center align-middle">
                  <div className="font-semibold text-[11pt] text-slate-700 leading-snug">
                    Tanggal Terbit
                  </div>
                  <div className="font-medium text-[11pt] mt-0.5 leading-snug">
                    {spo.metadata.tanggalTerbit || (
                      <span className="text-slate-400 italic">
                        [Contoh: 30 Nopember 2026]
                      </span>
                    )}
                  </div>
                </td>

                <td
                  colSpan={2}
                  className="p-2.5 text-center align-bottom min-h-[100px]"
                >
                  <div className="flex flex-col justify-between h-full pt-0.5 pb-0.5">
                    <div>
                      <div className="font-semibold text-[11pt] text-slate-700 leading-snug">
                        Ditetapkan,
                      </div>
                      <div className="text-[11pt] text-slate-800 font-medium leading-snug">
                        {spo.metadata.kepalaRumahSakitJabatan?.trim() ||
                          "Kepala Rumah Sakit"}
                      </div>
                    </div>
                    <div className="w-full pt-9 sm:pt-11">
                      {spo.metadata.kepalaRumahSakit?.trim() ? (
                        <span className="font-bold underline text-[11pt] inline-block leading-snug">
                          {spo.metadata.kepalaRumahSakit}
                        </span>
                      ) : (
                        <span className="inline-block w-44 border-b border-slate-400" />
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION A: PENGERTIAN */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">A.</span>
              <span>PENGERTIAN</span>
            </h2>
            <div className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1.5">
              {onEditSection && (
                <button
                  onClick={() => onEditSection("pengertian")}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                  title="Edit Bagian A"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          <div className="pl-7 space-y-2.5">
            {/* A.1 Definisi */}
            <div>
              <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">A.1</span>
                <span>Definisi</span>
              </h3>
              <div className="pl-10">
                {hasDefinisiNarasi && (
                  <p className="mb-1.5 text-[11pt] text-slate-800 text-justify leading-[1.5]">
                    {spo.pengertian.definisiNarasi}
                  </p>
                )}
                {hasDefinisiItems && (
                  <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                    {spo.pengertian.definisi.map((def, idx) => (
                      <li key={idx} className="flex items-start text-justify">
                        <span className="font-semibold mr-2 shrink-0">
                          {idx + 1}.
                        </span>
                        <div>
                          <span className="font-semibold text-slate-900">
                            {def.istilah}:{" "}
                          </span>
                          <span className="text-slate-800">
                            {def.penjelasan}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {!hasDefinisiNarasi && !hasDefinisiItems && (
                  <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                    {isNonKlinis
                      ? "[A.1 Definisi istilah operasional akan terisi setelah dokumen di-generate atau diisi manual]"
                      : "[A.1 Definisi akan terisi narasi definisi klinis/operasional prosedur setelah dokumen di-generate atau diisi manual]"}
                  </div>
                )}
              </div>
            </div>

            {/* A.2 Ruang Lingkup */}
            <div>
              <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">A.2</span>
                <span>Ruang Lingkup</span>
              </h3>
              <div className="pl-10">
                <p className="mb-1 text-[11pt] text-slate-800 text-justify leading-[1.5]">
                  {spo.pengertian.ruangLingkup.pengantar ||
                    (isNonKlinis
                      ? "Ruang lingkup prosedur operasional ini mencakup:"
                      : "SPO ini mengatur seluruh rangkaian proses pelayanan di lingkungan Rumah Sakit, meliputi:")}
                </p>
                {spo.pengertian.ruangLingkup.unitList.length > 0 ? (
                  <ol className="space-y-0.5 list-none pl-3 text-[11pt] leading-[1.2]">
                    {spo.pengertian.ruangLingkup.unitList.map((unit, idx) => (
                      <li key={idx} className="flex items-start text-justify">
                        <span className="font-medium mr-2 shrink-0 w-4">
                          {toAlphaMarker(idx)}.
                        </span>
                        <span className="text-slate-800">{unit}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                    Contoh cakupan (a., b., c.): a. Persiapan pasien, petugas,
                    tempat, serta alat kesehatan...
                  </div>
                )}
                {spo.pengertian.ruangLingkup.penutup?.trim() && (
                  <p className="mt-1.5 text-[11pt] text-slate-800 text-justify leading-[1.5]">
                    {spo.pengertian.ruangLingkup.penutup}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION B: TUJUAN */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">B.</span>
              <span>TUJUAN</span>
            </h2>
            <div className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1.5">
              {onEditSection && (
                <button
                  onClick={() => onEditSection("tujuan")}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                  title="Edit Bagian B"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          {isNonKlinis ? (
            <div className="pl-7">
              {spo.tujuan.length > 0 ? (
                <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                  {spo.tujuan.map((tuj, idx) => (
                    <li key={idx} className="flex items-start text-justify">
                      <span className="font-semibold mr-2.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <div>
                        {tuj.judulTujuan?.trim() && (
                          <span className="font-semibold text-slate-900">
                            {tuj.judulTujuan}:{" "}
                          </span>
                        )}
                        <span className="text-slate-800">{tuj.deskripsi}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : tujuanKhususList.length > 0 ? (
                <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                  {tujuanKhususList.map((item, idx) => (
                    <li key={idx} className="flex items-start text-justify">
                      <span className="font-semibold mr-2.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="text-slate-800">{item}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                  Contoh B. Tujuan: 1. Standarisasi Layanan: Menjamin
                  keseragaman pelaksanaan alur kerja operasional...
                </div>
              )}
            </div>
          ) : (
            <div className="pl-7 space-y-2.5">
              <div>
                <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                  <span className="inline-block w-10 shrink-0">B.1</span>
                  <span>Tujuan Umum</span>
                </h3>
                <div className="pl-10">
                  {spo.tujuanUmum?.trim() ? (
                    <p className="text-[11pt] text-slate-800 text-justify leading-[1.5]">
                      {spo.tujuanUmum}
                    </p>
                  ) : (
                    <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                      [B.1 Tujuan Umum akan terisi uraian tujuan utama
                      keselamatan pasien &amp; kesinambungan pelayanan]
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                  <span className="inline-block w-10 shrink-0">B.2</span>
                  <span>Tujuan Khusus</span>
                </h3>
                <div className="pl-10">
                  {tujuanKhususList.length > 0 ? (
                    <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                      {tujuanKhususList.map((item, idx) => (
                        <li key={idx} className="flex items-start text-justify">
                          <span className="font-semibold mr-2.5 shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-slate-800">{item}</span>
                        </li>
                      ))}
                    </ol>
                  ) : spo.tujuan.length > 0 ? (
                    <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                      {spo.tujuan.map((tuj, idx) => (
                        <li key={idx} className="flex items-start text-justify">
                          <span className="font-semibold mr-2.5 shrink-0">
                            {idx + 1}.
                          </span>
                          <div>
                            <span className="font-semibold text-slate-900">
                              {tuj.judulTujuan}:{" "}
                            </span>
                            <span className="text-slate-800">
                              {tuj.deskripsi}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                      Contoh B.2 Tujuan Khusus: 1. Mencegah kejadian tidak
                      diharapkan, 2. Menjamin kesiapan pasien, petugas, dan
                      peralatan...
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION C: KEBIJAKAN */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">C.</span>
              <span>KEBIJAKAN</span>
            </h2>
            <div className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1.5">
              {onEditSection && (
                <button
                  onClick={() => onEditSection("kebijakan")}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                  title="Edit Bagian C"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          <div className="pl-7 space-y-2.5">
            {!isNonKlinis && (
              /* C.1 Pedoman (khusus SPO Klinis) */
              <div>
                <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                  <span className="inline-block w-10 shrink-0">C.1</span>
                  <span>Pedoman</span>
                </h3>
                <div className="pl-10">
                  {pedomanList.length > 0 ? (
                    <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                      {pedomanList.map((ped, idx) => (
                        <li key={idx} className="flex items-start text-justify">
                          <span className="font-semibold mr-2.5 shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-slate-800">{ped}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                      Contoh C.1 Pedoman: 1. SK Kepala Rumah Sakit Tentang
                      Pedoman Pelayanan Keperawatan / Pelayanan Klinis...
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Kebijakan (C.1 untuk Non-Klinis, C.2 untuk Klinis) */}
            <div>
              <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">
                  {isNonKlinis ? "C.1" : "C.2"}
                </span>
                <span>{isNonKlinis ? "Ketentuan Kebijakan" : "Kebijakan"}</span>
              </h3>
              <div className="pl-10">
                {spo.kebijakan.ketentuan.length > 0 ? (
                  <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                    {spo.kebijakan.ketentuan.map((ket, idx) => (
                      <li key={idx} className="flex items-start text-justify">
                        <span className="font-semibold mr-2.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="text-slate-800">{ket}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                    {isNonKlinis
                      ? "Contoh C.1 Ketentuan Kebijakan: 1. Setiap aktivitas operasional wajib tercatat dan terdokumentasi sesuai standar layanan..."
                      : "Contoh C.2 Kebijakan: 1. Setiap prosedur wajib berdasarkan kondisi klinis pasien, 2. Identifikasi minimal dua identitas..."}
                  </div>
                )}
              </div>
            </div>

            {/* Risk Register Heading (C.2 untuk Non-Klinis, C.3 untuk Klinis) */}
            <div>
              <h3 className="font-bold text-[12pt] mb-1.5 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">
                  {isNonKlinis ? "C.2" : "C.3"}
                </span>
                <span>Risiko &amp; Mitigasi (Risk Register Operasional)</span>
              </h3>
            </div>
          </div>

          {/* C.3 Risiko & Mitigasi Table - Full Margin Width like Official SPO */}
          <div className="page-break-inside-avoid overflow-x-auto">
            <table className="w-full border-collapse border border-[#8EA9DB] text-[11pt] leading-[1.2]">
              <thead>
                <tr className="bg-[#4472C4] text-white text-center font-bold">
                  <th className="border border-[#4472C4] py-1.5 px-2 w-[9%]">
                    Kode
                  </th>
                  <th className="border border-[#4472C4] py-1.5 px-2 w-[21%]">
                    Proses / Aktivitas
                  </th>
                  <th className="border border-[#4472C4] py-1.5 px-2 w-[20%]">
                    Nama Risiko
                  </th>
                  <th className="border border-[#4472C4] py-1.5 px-2 w-[25%]">
                    Deskripsi Risiko
                  </th>
                  <th className="border border-[#4472C4] py-1.5 px-2 w-[25%]">
                    Pengendalian Risiko / Mitigasi
                  </th>
                </tr>
              </thead>
              <tbody>
                {spo.kebijakan.riskRegister.length > 0 ? (
                  spo.kebijakan.riskRegister.map((risk, idx) => (
                    <tr
                      key={idx}
                      className={`align-top ${idx % 2 === 0 ? "bg-[#D9E1F2]" : "bg-white"}`}
                    >
                      <td className="border border-[#8EA9DB] py-1.5 px-2 text-center font-bold">
                        {risk.kode}
                      </td>
                      <td className="border border-[#8EA9DB] py-1.5 px-2 font-medium">
                        {risk.proses}
                      </td>
                      <td className="border border-[#8EA9DB] py-1.5 px-2 font-semibold">
                        {risk.namaRisiko}
                      </td>
                      <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                        {risk.deskripsiRisiko}
                      </td>
                      <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                        <ol className="list-decimal pl-3.5 space-y-0.5">
                          {risk.mitigasi.map((m, mIdx) => (
                            <li key={mIdx}>{m}</li>
                          ))}
                        </ol>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr className="bg-[#D9E1F2]">
                    <td
                      colSpan={5}
                      className="p-3 text-center text-slate-500 italic border border-[#8EA9DB]"
                    >
                      [Tabel Risk Register akan otomatis tersusun setelah
                      dokumen di-generate]
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION D: PROSEDUR */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">D.</span>
              <span>
                {isNonKlinis ? "PROSEDUR OPERASIONAL" : "PROSEDUR PELAKSANAAN"}
              </span>
            </h2>
            <div className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1.5">
              {onEditSection && (
                <button
                  onClick={() => onEditSection("prosedur")}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                  title="Edit Bagian D"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          <div className="pl-7">
            {!isNonKlinis && (
              /* D.1 Persiapan (khusus SPO Klinis) */
              <div className="mb-3.5">
                <h3 className="font-bold text-[12pt] mb-1.5 text-slate-800 flex items-baseline">
                  <span className="inline-block w-10 shrink-0">D.1</span>
                  <span>Persiapan</span>
                </h3>

                <div className="pl-10 space-y-2.5">
                  {/* D.1.1 Persiapan Pasien */}
                  <div>
                    <h4 className="font-bold text-[11pt] mb-1 text-slate-800 flex items-baseline">
                      <span className="inline-block w-12 shrink-0">D.1.1</span>
                      <span>Persiapan Pasien</span>
                    </h4>
                    <div className="pl-12">
                      {hasPersiapanPasien ? (
                        <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                          {persiapan!.persiapanPasien.map((item, idx) => (
                            <li key={idx} className="text-justify">
                              <div className="flex items-start">
                                <span className="font-semibold mr-2.5 shrink-0">
                                  {idx + 1}.
                                </span>
                                <span className="text-slate-800">
                                  {item.teks}
                                </span>
                              </div>
                              {item.subPoin && item.subPoin.length > 0 && (
                                <ol className="mt-1 space-y-0.5 list-none pl-5 text-[11pt] leading-[1.2]">
                                  {item.subPoin.map((sub, sIdx) => (
                                    <li key={sIdx} className="flex items-start">
                                      <span className="mr-2 shrink-0">
                                        {toAlphaMarker(sIdx)}.
                                      </span>
                                      <span className="text-slate-800">
                                        {sub}
                                      </span>
                                    </li>
                                  ))}
                                </ol>
                              )}
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-[11pt] text-slate-500 italic">
                          [Belum ada butir persiapan pasien — isi di menu Edit
                          Persiapan atau Generate SPO Baru]
                        </p>
                      )}
                    </div>
                  </div>

                  {/* D.1.2 Persiapan Petugas */}
                  <div>
                    <h4 className="font-bold text-[11pt] mb-1 text-slate-800 flex items-baseline">
                      <span className="inline-block w-12 shrink-0">D.1.2</span>
                      <span>Persiapan Petugas</span>
                    </h4>
                    <div className="pl-12">
                      {hasPersiapanPetugas ? (
                        <div className="space-y-1.5 text-[11pt]">
                          {persiapan?.persiapanPetugas?.pengantar?.trim() && (
                            <p className="text-slate-800 text-justify leading-[1.5]">
                              {persiapan.persiapanPetugas.pengantar}
                            </p>
                          )}
                          {(persiapan?.persiapanPetugas?.daftarPetugas || [])
                            .length > 0 && (
                            <ol className="space-y-1 list-none pl-0 leading-[1.25]">
                              {persiapan!.persiapanPetugas.daftarPetugas.map(
                                (pt, idx) => (
                                  <li
                                    key={idx}
                                    className="flex items-start text-justify"
                                  >
                                    <span className="font-semibold mr-2.5 shrink-0">
                                      {idx + 1}.
                                    </span>
                                    <span className="text-slate-800">{pt}</span>
                                  </li>
                                ),
                              )}
                            </ol>
                          )}
                          {persiapan?.persiapanPetugas?.catatanTambahan?.trim() && (
                            <p className="text-slate-800 text-justify leading-[1.5]">
                              {persiapan.persiapanPetugas.catatanTambahan}
                            </p>
                          )}
                          {(persiapan?.persiapanPetugas?.tabelKompetensi || [])
                            .length > 0 && (
                            <div className="pt-1 page-break-inside-avoid">
                              {persiapan?.persiapanPetugas?.tabelKompetensiTitle?.trim() && (
                                <p className="font-semibold text-slate-800 mb-1.5 leading-[1.3]">
                                  {
                                    persiapan.persiapanPetugas
                                      .tabelKompetensiTitle
                                  }
                                </p>
                              )}
                              <div className="overflow-x-auto">
                                <table className="w-full border-collapse border border-[#8EA9DB] text-[11pt] leading-[1.2]">
                                  <thead>
                                    <tr className="bg-[#4472C4] text-white text-center font-bold">
                                      <th className="border border-[#4472C4] py-1.5 px-2 w-[9%]">
                                        Derajat
                                      </th>
                                      <th className="border border-[#4472C4] py-1.5 px-2 w-[15%]">
                                        Klasifikasi
                                      </th>
                                      <th className="border border-[#4472C4] py-1.5 px-2 w-[41%]">
                                        Kriteria Pasien
                                      </th>
                                      <th className="border border-[#4472C4] py-1.5 px-2 w-[35%]">
                                        Petugas Pendamping
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {persiapan!.persiapanPetugas.tabelKompetensi!.map(
                                      (row, idx) => (
                                        <tr
                                          key={idx}
                                          className={`align-top ${idx % 2 === 0 ? "bg-[#D9E1F2]" : "bg-white"}`}
                                        >
                                          <td className="border border-[#8EA9DB] py-1.5 px-2 text-center font-bold">
                                            {row.derajat}
                                          </td>
                                          <td className="border border-[#8EA9DB] py-1.5 px-2 font-medium">
                                            {row.klasifikasi}
                                          </td>
                                          <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                                            {row.kriteriaPasien}
                                          </td>
                                          <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                                            {row.petugasPendamping}
                                          </td>
                                        </tr>
                                      ),
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11pt] text-slate-500 italic">
                          [Belum ada butir persiapan petugas — isi di menu Edit
                          Persiapan atau Generate SPO Baru]
                        </p>
                      )}
                    </div>
                  </div>

                  {/* D.1.3 Persiapan Tempat */}
                  <div>
                    <h4 className="font-bold text-[11pt] mb-1 text-slate-800 flex items-baseline">
                      <span className="inline-block w-12 shrink-0">D.1.3</span>
                      <span>Persiapan Tempat</span>
                    </h4>
                    <div className="pl-12">
                      {hasPersiapanTempat ? (
                        <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                          {persiapan!.persiapanTempat.map((tm, idx) => (
                            <li
                              key={idx}
                              className="flex items-start text-justify"
                            >
                              <span className="font-semibold mr-2.5 shrink-0">
                                {idx + 1}.
                              </span>
                              <span className="text-slate-800">{tm}</span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-[11pt] text-slate-500 italic">
                          [Belum ada butir persiapan tempat]
                        </p>
                      )}
                    </div>
                  </div>

                  {/* D.1.4 Persiapan BMHP/Alkes */}
                  <div>
                    <h4 className="font-bold text-[11pt] mb-1 text-slate-800 flex items-baseline">
                      <span className="inline-block w-12 shrink-0">D.1.4</span>
                      <span>Persiapan BMHP/Alkes</span>
                    </h4>
                    <div className="pl-12">
                      {hasPersiapanAlkes ? (
                        <ol className="space-y-1.5 list-none pl-0 text-[11pt] leading-[1.25]">
                          {persiapan!.persiapanAlkes.map((alk, idx) => (
                            <li
                              key={idx}
                              className="flex items-start text-justify"
                            >
                              <span className="font-semibold mr-2.5 shrink-0">
                                {idx + 1}.
                              </span>
                              <span className="text-slate-800">{alk}</span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-[11pt] text-slate-500 italic">
                          [Belum ada butir persiapan BMHP / alat kesehatan]
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Uraian Alur Prosedur Heading (D.1 Non-Klinis / D.2 Klinis) */}
            <h3 className="font-bold text-[12pt] mb-1.5 text-slate-800 flex items-baseline">
              <span className="inline-block w-10 shrink-0">
                {isNonKlinis ? "D.1" : "D.2"}
              </span>
              <span>
                {isNonKlinis
                  ? "Uraian Alur Prosedur Operasional"
                  : "Uraian Alur Prosedur Pelaksanaan"}
              </span>
            </h3>
          </div>

          {/* Tabel Prosedur - 4 Kolom untuk Non-Klinis (Lead Time), 3 Kolom untuk Klinis */}
          <div className="overflow-x-auto">
            {isNonKlinis ? (
              <table className="w-full border-collapse border border-[#8EA9DB] text-[11pt] leading-[1.2]">
                <thead>
                  <tr className="bg-[#4472C4] text-white text-center font-bold">
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[9%]">
                      No.
                    </th>
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[53%]">
                      Tahapan &amp; Rincian Aktivitas
                    </th>
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[16%]">
                      Lead Time
                    </th>
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[22%]">
                      Petugas Pelaksana
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {spo.prosedur.length > 0 ? (
                    spo.prosedur.map((proc, idx) => (
                      <tr
                        key={idx}
                        className={`align-top ${idx % 2 === 0 ? "bg-[#D9E1F2]" : "bg-white"}`}
                      >
                        <td className="border border-[#8EA9DB] py-1.5 px-2 text-center font-bold">
                          {proc.noProses}
                        </td>
                        <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                          <div className="font-bold mb-0 text-slate-900">
                            {proc.judulTahapan}
                          </div>
                          <div className="space-y-0.5 text-slate-800">
                            {proc.langkah.map((step, sIdx) => (
                              <p key={sIdx}>{step}</p>
                            ))}
                          </div>
                        </td>
                        <td className="border border-[#8EA9DB] py-1.5 px-2 text-center font-semibold text-slate-800">
                          {proc.leadTime?.trim() || "-"}
                        </td>
                        <td className="border border-[#8EA9DB] py-1.5 px-2">
                          <span className="font-medium text-slate-800">
                            {proc.pelaksana}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-[#D9E1F2]">
                      <td
                        colSpan={4}
                        className="p-3 text-center text-slate-500 italic border border-[#8EA9DB]"
                      >
                        [Tabel D.1 Uraian Alur Prosedur Operasional akan
                        otomatis tersusun setelah dokumen di-generate]
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full border-collapse border border-[#8EA9DB] text-[11pt] leading-[1.2]">
                <thead>
                  <tr className="bg-[#4472C4] text-white text-center font-bold">
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[12%]">
                      No.
                    </th>
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[64%]">
                      DESKRIPSI
                    </th>
                    <th className="border border-[#4472C4] py-1.5 px-2 w-[24%]">
                      Petugas Pelaksana
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {spo.prosedur.length > 0 ? (
                    spo.prosedur.map((proc, idx) => (
                      <tr
                        key={idx}
                        className={`align-top ${idx % 2 === 0 ? "bg-[#D9E1F2]" : "bg-white"}`}
                      >
                        <td className="border border-[#8EA9DB] py-1.5 px-2 text-center font-bold">
                          {proc.noProses}
                        </td>
                        <td className="border border-[#8EA9DB] py-1.5 px-2 text-justify">
                          <div className="font-bold mb-0 text-slate-900">
                            {proc.judulTahapan}
                          </div>
                          <div className="space-y-0.5 text-slate-800">
                            {proc.langkah.map((step, sIdx) => (
                              <p key={sIdx}>{step}</p>
                            ))}
                          </div>
                        </td>
                        <td className="border border-[#8EA9DB] py-1.5 px-2">
                          <span className="font-medium text-slate-800">
                            {proc.pelaksana}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr className="bg-[#D9E1F2]">
                      <td
                        colSpan={3}
                        className="p-3 text-center text-slate-500 italic border border-[#8EA9DB]"
                      >
                        [Tabel D.2 Uraian Alur Prosedur Pelaksanaan akan
                        otomatis tersusun setelah dokumen di-generate]
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* D.3 Flowchart Prosedur */}
          <SpoFlowchartDocumentEmbed
            spo={spo}
            onSwitchToFlowchart={onSwitchToFlowchart}
          />
        </section>

        {/* SECTION E: TANGGUNG JAWAB UNIT TERKAIT */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">E.</span>
              <span>TANGGUNG JAWAB UNIT TERKAIT</span>
            </h2>
            <div className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1.5">
              {onEditSection && (
                <button
                  onClick={() => onEditSection("unit")}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                  title="Edit Bagian E"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>
          <div className="pl-7">
            {spo.tanggungJawabUnit.length > 0 ? (
              <ol className="space-y-2.5 list-none pl-0 text-[11pt]">
                {spo.tanggungJawabUnit.map((unitItem, idx) => (
                  <li key={idx} className="text-justify">
                    <div className="font-bold text-slate-900 mb-1 flex items-baseline leading-[1.25]">
                      <span className="inline-block w-6 shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{unitItem.unit}</span>
                    </div>
                    <ol className="list-none pl-6 space-y-0.5 leading-[1.2]">
                      {unitItem.tugas.map((tugas, tIdx) => (
                        <li
                          key={tIdx}
                          className="flex items-start text-slate-800"
                        >
                          <span className="mr-2 shrink-0 w-4">
                            {toAlphaMarker(tIdx)}.
                          </span>
                          <span>{tugas}</span>
                        </li>
                      ))}
                    </ol>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                Contoh: 1. Instalasi Rawat Inap — a. Melakukan koordinasi
                rencana penerimaan pasien...
              </div>
            )}
          </div>
        </section>

        {/* SECTION F: FORMULIR & DOKUMEN PENDUKUNG */}
        <section className="mb-4 relative group">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-[12pt] uppercase tracking-tight text-slate-900 flex items-baseline">
              <span className="inline-block w-7 shrink-0">F.</span>
              <span>FORMULIR &amp; DOKUMEN PENDUKUNG</span>
            </h2>
            {onEditSection && (
              <button
                onClick={() => onEditSection("dokumen")}
                className="no-print opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 cursor-pointer"
                title="Edit Bagian F"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className="pl-7 space-y-2.5">
            <div>
              <h3 className="font-bold text-[12pt] mb-1 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">F.1</span>
                <span>Dokumen Terkait</span>
              </h3>
              <div className="pl-10">
                {spo.formulirPendukung.dokumenTerkait.length > 0 ? (
                  <ol className="space-y-1 list-none pl-0 text-[11pt] leading-[1.25]">
                    {spo.formulirPendukung.dokumenTerkait.map((dok, idx) => (
                      <li key={idx} className="flex items-start text-justify">
                        <span className="font-medium mr-2.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="text-slate-800">{dok}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-500 text-[11pt] italic">
                    [Daftar dokumen terkait akan otomatis terisi setelah dokumen
                    di-generate atau ditambah lewat menu Edit]
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-[12pt] mb-1.5 text-slate-800 flex items-baseline">
                <span className="inline-block w-10 shrink-0">F.2</span>
                <span>Riwayat Dokumen</span>
              </h3>
            </div>
          </div>

          {/* F.2 Riwayat Dokumen Table - Full Margin Width like Official SPO */}
          <table className="w-full border-collapse border border-black text-[11pt] leading-[1.2]">
            <thead>
              <tr className="bg-white text-center font-bold border-b border-black">
                <th className="border border-black py-1.5 px-2.5 w-[25%] font-bold text-slate-900">
                  Tanggal
                </th>
                <th className="border border-black py-1.5 px-2.5 w-[25%] font-bold text-slate-900">
                  Dokumen Versi
                </th>
                <th className="border border-black py-1.5 px-2.5 w-[50%] font-bold text-slate-900">
                  Deskripsi Revisi
                </th>
              </tr>
            </thead>
            <tbody>
              {spo.formulirPendukung.riwayatPerubahan.length > 0 ? (
                spo.formulirPendukung.riwayatPerubahan.map((rev, idx) => (
                  <tr
                    key={idx}
                    className="align-top border-b border-black last:border-b-0"
                  >
                    <td className="border border-black py-1.5 px-2.5 text-center font-medium">
                      {rev.tanggal || "-"}
                    </td>
                    <td className="border border-black py-1.5 px-2.5 text-center font-medium">
                      {rev.versi || "-"}
                    </td>
                    <td className="border border-black py-1.5 px-2.5 text-justify">
                      {rev.deskripsi || "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="align-top border-b border-black last:border-b-0">
                  <td className="border border-black py-1.5 px-2.5 text-center font-medium">
                    {spo.metadata.tanggalTerbit || "-"}
                  </td>
                  <td className="border border-black py-1.5 px-2.5 text-center font-medium">
                    {formatSpoVersionLabel(spo.metadata.noRevisi)}
                  </td>
                  <td className="border border-black py-1.5 px-2.5 text-justify">
                    Penyusunan perdana dokumen Standar Prosedur Operasional
                    (SPO).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        {/* LEMBAR PENGESAHAN DOKUMEN */}
        <section className="mt-6 page-break-inside-avoid relative group">
          <div className="flex items-center justify-between mb-2">
            <div className="text-center w-full font-bold text-[12pt] uppercase tracking-wider text-slate-900">
              LEMBAR PENGESAHAN DOKUMEN
            </div>
            {onEditSection && (
              <button
                onClick={() => onEditSection("metadata")}
                className="no-print opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                title="Edit Nama & Jabatan Pengesahan"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit Pengesahan</span>
              </button>
            )}
          </div>

          <table className="w-full border-collapse border border-black text-[11pt] table-fixed">
            <thead>
              <tr className="bg-slate-50 print:bg-transparent text-center font-bold border-b border-black">
                <th className="border-r border-black p-2.5 w-1/3 text-[11pt] uppercase tracking-wide">
                  Drafter
                </th>
                <th className="border-r border-black p-2.5 w-1/3 text-[11pt] uppercase tracking-wide">
                  Creator
                </th>
                <th className="p-2.5 w-1/3 text-[11pt] uppercase tracking-wide">
                  Reviewer
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                {/* Drafter */}
                <td className="border-r border-black p-4 text-center align-bottom h-40">
                  <div className="pt-16 pb-1">
                    {spo.metadata.drafter.nama?.trim() ? (
                      <div className="font-bold underline text-[11pt] text-slate-900 leading-snug">
                        {spo.metadata.drafter.nama}
                      </div>
                    ) : (
                      <div className="border-b border-slate-400 w-36 mx-auto mb-1" />
                    )}
                    <div className="text-slate-700 text-[11pt] mt-1 font-medium leading-snug">
                      ({spo.metadata.drafter.jabatan || "Drafter"})
                    </div>
                  </div>
                </td>

                {/* Creator */}
                <td className="border-r border-black p-4 text-center align-bottom h-40">
                  <div className="pt-16 pb-1">
                    {spo.metadata.creator.nama?.trim() ? (
                      <div className="font-bold underline text-[11pt] text-slate-900 leading-snug">
                        {spo.metadata.creator.nama}
                      </div>
                    ) : (
                      <div className="border-b border-slate-400 w-36 mx-auto mb-1" />
                    )}
                    <div className="text-slate-700 text-[11pt] mt-1 font-medium leading-snug">
                      ({spo.metadata.creator.jabatan || "Creator"})
                    </div>
                  </div>
                </td>

                {/* Reviewer */}
                <td className="p-4 text-center align-bottom h-40">
                  <div className="pt-16 pb-1">
                    {spo.metadata.reviewer.nama?.trim() ? (
                      <div className="font-bold underline text-[11pt] text-slate-900 leading-snug">
                        {spo.metadata.reviewer.nama}
                      </div>
                    ) : (
                      <div className="border-b border-slate-400 w-36 mx-auto mb-1" />
                    )}
                    <div className="text-slate-700 text-[11pt] mt-1 font-medium leading-snug">
                      ({spo.metadata.reviewer.jabatan || "Reviewer"})
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
