import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { buildFlowchartModelFromSpo } from "../utils/flowchartHelper.js";
import { normalizeRiwayatPerubahan } from "../utils/spoFormatHelper.js";

dotenv.config();

const apiApp = express();

apiApp.use(express.json({ limit: "10mb" }));

function isGeminiApiKeyConfigured(): boolean {
  const currentKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!currentKey) return false;
  const placeholders = new Set([
    "MY_GEMINI_API_KEY",
    "MASUKKAN_API_KEY_GEMINI_ANDA",
    "YOUR_GEMINI_API_KEY",
    "YOUR_API_KEY",
  ]);
  return !placeholders.has(currentKey);
}

type AiProviderId = "gemini" | "groq" | "mistral" | "openrouter";
type AiRotationMode = "round_robin" | "random" | "priority";

const ALL_AI_PROVIDERS: AiProviderId[] = [
  "gemini",
  "groq",
  "mistral",
  "openrouter",
];
const TOTAL_AI_DEADLINE_MS = 50_000;
const MIN_ATTEMPT_BUDGET_MS = 3_500;

const PROVIDER_LABELS: Record<AiProviderId, string> = {
  gemini: "Gemini",
  groq: "Groq",
  mistral: "Mistral",
  openrouter: "OpenRouter",
};

const PROVIDER_TIMEOUT_MS: Record<AiProviderId, number> = {
  gemini: 18_000,
  groq: 15_000,
  mistral: 18_000,
  openrouter: 20_000,
};

const PROVIDER_PLACEHOLDERS = new Set([
  "MY_GEMINI_API_KEY",
  "MASUKKAN_API_KEY_GEMINI_ANDA",
  "MY_GROQ_API_KEY",
  "MASUKKAN_API_KEY_GROQ_ANDA",
  "MY_MISTRAL_API_KEY",
  "MASUKKAN_API_KEY_MISTRAL_ANDA",
  "MY_OPENROUTER_API_KEY",
  "MASUKKAN_API_KEY_OPENROUTER_ANDA",
  "YOUR_GEMINI_API_KEY",
  "YOUR_GROQ_API_KEY",
  "YOUR_MISTRAL_API_KEY",
  "YOUR_OPENROUTER_API_KEY",
  "YOUR_API_KEY",
]);

// Seed cursor randomly so cold starts on Vercel don't always hammer the first provider,
// while warm instances rotate strictly A -> B -> C -> D -> A on each request.
let rotationCursor = Math.floor(Math.random() * ALL_AI_PROVIDERS.length);

function isKeyConfigured(raw?: string): boolean {
  const clean = (raw || "").trim();
  return Boolean(clean && !PROVIDER_PLACEHOLDERS.has(clean));
}

function isGroqApiKeyConfigured(): boolean {
  return isKeyConfigured(process.env.GROQ_API_KEY);
}

function isMistralApiKeyConfigured(): boolean {
  return isKeyConfigured(process.env.MISTRAL_API_KEY);
}

function isOpenRouterApiKeyConfigured(): boolean {
  return isKeyConfigured(process.env.OPENROUTER_API_KEY);
}

function isProviderConfigured(provider: AiProviderId): boolean {
  switch (provider) {
    case "gemini":
      return isGeminiApiKeyConfigured();
    case "groq":
      return isGroqApiKeyConfigured();
    case "mistral":
      return isMistralApiKeyConfigured();
    case "openrouter":
      return isOpenRouterApiKeyConfigured();
  }
}

function getBaseProviderOrder(): AiProviderId[] {
  const raw = (process.env.AI_PROVIDER_ORDER || "").trim();
  if (!raw) return [...ALL_AI_PROVIDERS];
  const parsed = raw
    .split(",")
    .map((p) => p.trim().toLowerCase() as AiProviderId)
    .filter((p) => ALL_AI_PROVIDERS.includes(p));
  const unique = Array.from(new Set(parsed));
  for (const p of ALL_AI_PROVIDERS) {
    if (!unique.includes(p)) unique.push(p);
  }
  return unique;
}

function getRotationMode(): AiRotationMode {
  const raw = (process.env.AI_ROTATION_MODE || "round_robin")
    .trim()
    .toLowerCase();
  if (raw === "random" || raw === "priority" || raw === "round_robin") {
    return raw;
  }
  return "round_robin";
}

function getConfiguredProviderOrder(): AiProviderId[] {
  return getBaseProviderOrder().filter((p) => isProviderConfigured(p));
}

function getNextProviderSequence(configured: AiProviderId[]): AiProviderId[] {
  if (configured.length <= 1) return [...configured];
  const mode = getRotationMode();
  if (mode === "priority") {
    return [...configured];
  }
  if (mode === "random") {
    const arr = [...configured];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const start = rotationCursor % configured.length;
  rotationCursor = (rotationCursor + 1) % 1_000_000;
  return [...configured.slice(start), ...configured.slice(0, start)];
}

function getGroqModelCandidates(): string[] {
  const customModel = (process.env.GROQ_MODEL || "").trim();
  const list = customModel
    ? [customModel, "openai/gpt-oss-120b"]
    : ["openai/gpt-oss-120b"];
  return Array.from(new Set(list));
}

function getMistralModelCandidates(): string[] {
  const customModel = (process.env.MISTRAL_MODEL || "").trim();
  const list = customModel
    ? [customModel, "mistral-small-latest"]
    : ["mistral-small-latest"];
  return Array.from(new Set(list));
}

function getOpenRouterModelCandidates(): string[] {
  const customModel = (process.env.OPENROUTER_MODEL || "").trim();
  const list = customModel
    ? [customModel, "openrouter/free"]
    : ["openrouter/free"];
  return Array.from(new Set(list));
}

function getProviderDefaultModelLabel(provider: AiProviderId): string {
  switch (provider) {
    case "gemini":
      return "gemini-4-hydrogen";
    case "groq":
      return getGroqModelCandidates()[0];
    case "mistral":
      return getMistralModelCandidates()[0];
    case "openrouter":
      return getOpenRouterModelCandidates()[0];
  }
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `${label} timeout setelah ${Math.round(ms / 1000)} detik`,
              ),
            ),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function classifyGeminiError(err: any): {
  category:
    | "missing_key"
    | "invalid_or_revoked_key"
    | "quota_exceeded"
    | "model_not_found"
    | "service_overloaded"
    | "unknown";
  needsNewKey: boolean;
  notice: string;
  detail: string;
} {
  const detail = String(err?.message || err || "");
  const lower = detail.toLowerCase();

  if (lower.includes("api_key_not_configured") || !isGeminiApiKeyConfigured()) {
    return {
      category: "missing_key",
      needsNewKey: true,
      notice: "GEMINI_API_KEY belum terpasang atau masih berisi teks contoh.",
      detail,
    };
  }
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("leaked") ||
    lower.includes("revoked") ||
    lower.includes("permission_denied") ||
    lower.includes("403") ||
    (lower.includes("400") && lower.includes("key"))
  ) {
    return {
      category: "invalid_or_revoked_key",
      needsNewKey: true,
      notice:
        "GEMINI_API_KEY tidak valid, diblokir, atau sudah dicabut (400/403).",
      detail,
    };
  }
  if (
    lower.includes("resource_exhausted") ||
    lower.includes("429") ||
    lower.includes("quota")
  ) {
    return {
      category: "quota_exceeded",
      needsNewKey: false,
      notice: "Kuota atau batas kecepatan API Gemini sedang penuh (429).",
      detail,
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      category: "model_not_found",
      needsNewKey: false,
      notice: "Model Gemini tidak tersedia untuk kunci/proyek API ini (404).",
      detail,
    };
  }
  if (
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("unavailable")
  ) {
    return {
      category: "service_overloaded",
      needsNewKey: false,
      notice: "Server Gemini sedang mengalami lonjakan beban sementara (503).",
      detail,
    };
  }
  return {
    category: "unknown",
    needsNewKey: false,
    notice: "Koneksi ke API Gemini gagal atau timeout.",
    detail,
  };
}

function classifyGenericProviderError(
  provider: Exclude<AiProviderId, "gemini">,
  err: any,
): {
  category:
    | "missing_key"
    | "invalid_or_revoked_key"
    | "insufficient_credits"
    | "quota_exceeded"
    | "model_not_found"
    | "service_overloaded"
    | "timeout"
    | "unknown";
  needsNewKey: boolean;
  notice: string;
  detail: string;
} {
  const label = PROVIDER_LABELS[provider];
  const envName = `${provider.toUpperCase()}_API_KEY`;
  const detail = String(err?.message || err || "");
  const lower = detail.toLowerCase();

  if (lower.includes("key_not_configured") || !isProviderConfigured(provider)) {
    return {
      category: "missing_key",
      needsNewKey: true,
      notice: `${envName} belum terpasang atau masih berisi teks contoh.`,
      detail,
    };
  }
  if (
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("aborterror")
  ) {
    return {
      category: "timeout",
      needsNewKey: false,
      notice: `Koneksi ke ${label} melewati batas waktu (timeout).`,
      detail,
    };
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthorized") ||
    lower.includes("invalid auth") ||
    lower.includes("invalid_api_key") ||
    lower.includes("user not found")
  ) {
    return {
      category: "invalid_or_revoked_key",
      needsNewKey: true,
      notice: `${envName} tidak valid atau sudah dinonaktifkan (401/403).`,
      detail,
    };
  }
  if (
    lower.includes("402") ||
    lower.includes("insufficient") ||
    lower.includes("credit")
  ) {
    return {
      category: "insufficient_credits",
      needsNewKey: false,
      notice: `Saldo/limit kredit ${label} tidak mencukupi (402).`,
      detail,
    };
  }
  if (
    lower.includes("429") ||
    lower.includes("413") ||
    lower.includes("rate limit") ||
    lower.includes("rate_limit") ||
    lower.includes("too many requests") ||
    lower.includes("tokens per minute")
  ) {
    return {
      category: "quota_exceeded",
      needsNewKey: false,
      notice: `Batas kuota/kecepatan ${label} sedang penuh (429/413).`,
      detail,
    };
  }
  if (
    lower.includes("404") ||
    lower.includes("no endpoints") ||
    lower.includes("model_not_found")
  ) {
    return {
      category: "model_not_found",
      needsNewKey: false,
      notice: `Model ${label} yang dipilih sementara tidak tersedia (404).`,
      detail,
    };
  }
  if (
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("504") ||
    lower.includes("overloaded") ||
    lower.includes("provider returned error")
  ) {
    return {
      category: "service_overloaded",
      needsNewKey: false,
      notice: `Server ${label} sedang sibuk atau tidak merespons (502/503/504).`,
      detail,
    };
  }
  return {
    category: "unknown",
    needsNewKey: false,
    notice: `Koneksi ke ${label} gagal.`,
    detail,
  };
}

function classifyProviderError(provider: AiProviderId, err: any) {
  if (provider === "gemini") {
    const c = classifyGeminiError(err);
    const lower = c.detail.toLowerCase();
    if (lower.includes("timeout") || lower.includes("timed out")) {
      return {
        ...c,
        notice: "Koneksi ke Gemini melewati batas waktu (timeout).",
      };
    }
    return c;
  }
  return classifyGenericProviderError(provider, err);
}

function getGeminiClient(): GoogleGenAI {
  const currentKey = process.env.GEMINI_API_KEY;
  if (!isGeminiApiKeyConfigured() || !currentKey) {
    throw new Error("API_KEY_NOT_CONFIGURED: GEMINI_API_KEY belum disetel");
  }
  return new GoogleGenAI({
    apiKey: currentKey.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Health check endpoint for verifying backend API & environment readiness.
// Add ?verify=1 to perform a live lightweight check against all configured AI providers.
apiApp.get("/api/health", async (req, res) => {
  const geminiConfigured = isGeminiApiKeyConfigured();
  const groqConfigured = isGroqApiKeyConfigured();
  const mistralConfigured = isMistralApiKeyConfigured();
  const openRouterConfigured = isOpenRouterApiKeyConfigured();
  const configuredOrder = getConfiguredProviderOrder();

  const basePayload = {
    ok: true,
    service: "spo-generator-api",
    rotationMode: getRotationMode(),
    baseProviderOrder: getBaseProviderOrder(),
    configuredProviders: configuredOrder,
    geminiConfigured,
    groqConfigured,
    groqModel: getGroqModelCandidates()[0],
    mistralConfigured,
    mistralModel: getMistralModelCandidates()[0],
    openRouterConfigured,
    openRouterModel: getOpenRouterModelCandidates()[0],
    runtime: process.env.VERCEL ? "vercel" : "node",
    timestamp: new Date().toISOString(),
  };

  const shouldVerify = req.query.verify === "1" || req.query.verify === "true";
  if (!shouldVerify) {
    return res.json(basePayload);
  }

  const verifyProvider = async (provider: AiProviderId) => {
    if (!isProviderConfigured(provider)) {
      return {
        provider,
        configured: false,
        valid: false,
        model: "",
        diagnosis: "Belum dipasang.",
      };
    }
    try {
      if (provider === "gemini") {
        const ai = getGeminiClient();
        const r = await withTimeout(
          ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: "Balas OK.",
          }),
          8000,
          "Gemini",
        );
        if (r?.text) {
          return {
            provider,
            configured: true,
            valid: true,
            model: "gemini-3.1-flash-lite",
            diagnosis: "Aktif.",
          };
        }
        throw new Error("Respons Gemini kosong");
      }

      if (provider === "openrouter") {
        const orKey = (process.env.OPENROUTER_API_KEY || "").trim();
        const resp = await fetch("https://openrouter.ai/api/v1/key", {
          method: "GET",
          headers: { Authorization: `Bearer ${orKey}` },
          signal: AbortSignal.timeout(8000),
        });
        const bodyText = await resp.text();
        if (!resp.ok) {
          throw new Error(`OpenRouter HTTP ${resp.status}: ${bodyText}`);
        }
        return {
          provider,
          configured: true,
          valid: true,
          model: getOpenRouterModelCandidates()[0],
          diagnosis: "Aktif.",
        };
      }

      const url =
        provider === "groq"
          ? "https://api.groq.com/openai/v1/models"
          : "https://api.mistral.ai/v1/models";
      const key =
        provider === "groq"
          ? (process.env.GROQ_API_KEY || "").trim()
          : (process.env.MISTRAL_API_KEY || "").trim();
      const resp = await fetch(url, {
        method: "GET",
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(
          `${PROVIDER_LABELS[provider]} HTTP ${resp.status}: ${errBody}`,
        );
      }
      return {
        provider,
        configured: true,
        valid: true,
        model: getProviderDefaultModelLabel(provider),
        diagnosis: "Aktif.",
      };
    } catch (err: any) {
      const classified = classifyProviderError(provider, err);
      return {
        provider,
        configured: true,
        valid: false,
        model: getProviderDefaultModelLabel(provider),
        diagnosis: classified.notice,
      };
    }
  };

  const results = await Promise.all(ALL_AI_PROVIDERS.map(verifyProvider));
  const aiReady = results.some((r) => r.valid);
  const diagnosis = results
    .map((r) =>
      r.valid
        ? `${PROVIDER_LABELS[r.provider]} aktif (${r.model})`
        : r.configured
          ? `${PROVIDER_LABELS[r.provider]} bermasalah (${r.diagnosis})`
          : `${PROVIDER_LABELS[r.provider]} belum dipasang`,
    )
    .join(" | ");

  return res.json({
    ...basePayload,
    aiReady,
    needsNewKey: !aiReady,
    providers: results,
    diagnosis,
  });
});

const SPO_SYSTEM_INSTRUCTION = `Anda adalah Konsultan Tata Kelola Rumah Sakit & Akreditasi Senior (KARS / JCI / SNARS / ISO 9001:2015) serta Pakar Manajemen Operasional Layanan Kesehatan Klinis.
Tugas Anda adalah menghasilkan dokumen Standar Prosedur Operasional (SPO) KLINIS RUMAH SAKIT yang SANGAT DETAIL, FORMAL, AKURAT, PROFESIONAL, dan PERSIS mengikuti format SPO Klinis RS Semen Gresik / PT Cipta Nirmala.

Pedoman Penulisan SPO Klinis Berkualitas Tinggi:
1. Nomenklatur & Bahasa:
   - Gunakan Bahasa Indonesia baku klinis/medis/keperawatan resmi (contoh: "DPJP", "PJ Shift", "SBAR", "Rekam Medis Elektronik (RME)", "SIMRS", "Bantuan Hidup Dasar (BHD)", "APD", "BMHP").
   - Jangan gunakan bahasa umum yang dangkal. Tuliskan instruksi klinis dan keselamatan pasien yang spesifik.
2. Struktur Dokumen Wajib (A s.d. F):
   - A. PENGERTIAN:
     * A.1 Definisi (definisiNarasi): 1 paragraf narasi definisi operasional/klinis prosedur yang komprehensif dan jelas (boleh tambahkan array "definisi" opsional hanya jika ada istilah khusus tambahan).
     * A.2 Ruang Lingkup (ruangLingkup): kalimat pengantar ("pengantar"), 5-7 butir cakupan/proses utama ("unitList", akan otomatis diberi huruf a., b., c.), serta kalimat penutup ("penutup") tentang unit pelayanan tempat SPO berlaku.
   - B. TUJUAN:
     * B.1 Tujuan Umum (tujuanUmum): 1 paragraf narasi tujuan utama keselamatan pasien dan kesinambungan pelayanan.
     * B.2 Tujuan Khusus (tujuanKhusus): 4-6 butir tujuan spesifik terukur (bernomor 1., 2., 3.).
   - C. KEBIJAKAN:
     * C.1 Pedoman (kebijakan.pedoman): 1-3 SK Kepala Rumah Sakit / pedoman pelayanan klinis atau regulasi resmi terkait.
     * C.2 Kebijakan (kebijakan.ketentuan): 6-11 klausul kebijakan tegas tentang kewenangan, identifikasi dua identitas, stabilisasi klinis, komunikasi SBAR, kegawatdaruratan, dan dokumentasi.
     * C.3 Risiko & Mitigasi (kebijakan.riskRegister): 4-5 baris Risk Register dengan kode (R-1, R-2, dst), Proses/Aktivitas, Nama Risiko, Deskripsi Risiko mendalam, dan daftar Pengendalian Risiko/Mitigasi.
   - D. PROSEDUR PELAKSANAAN:
     * D.1 Persiapan (persiapan):
       - D.1.1 Persiapan Pasien (persiapanPasien): 4-5 butir edukasi & pengkajian pasien; boleh sertakan "subPoin" (huruf a., b., c.) untuk rincian pengkajian klinis.
       - D.1.2 Persiapan Petugas (persiapanPetugas): "pengantar", "daftarPetugas" (2-4 butir), "catatanTambahan" opsional, serta bila prosedur berkaitan dengan klasifikasi risiko/derajat klinis (seperti transfer/triase/emergency), sertakan "tabelKompetensiTitle" dan "tabelKompetensi" (derajat, klasifikasi, kriteriaPasien, petugasPendamping); jika tidak relevan, biarkan tabelKompetensi array kosong [].
       - D.1.3 Persiapan Tempat (persiapanTempat): 3-4 butir kesiapan ruang/unit penerima.
       - D.1.4 Persiapan BMHP/Alkes (persiapanAlkes): 4-6 butir APD, alat medis, dan bahan habis pakai.
     * D.2 Uraian Alur Prosedur Pelaksanaan (prosedur): Minimal 7-11 tahapan berurutan dengan nomor proses tepat format: "D.2.1", "D.2.2", "D.2.3", dst. Setiap tahapan memiliki:
       - noProses: "D.2.1", "D.2.2", dst
       - judulTahapan: judul tahapan ringkas dan jelas (Title Case, contoh: "Kebersihan Tangan", "Identifikasi Pasien", "Koordinasi Transfer")
       - langkah: 1-3 kalimat/paragraf deskripsi aktivitas operasional yang jelas dan detail (tanpa leadTime)
       - pelaksana: Petugas Pelaksana spesifik yang KONSISTEN persis sama untuk peran yang sama (misal "Perawat/Bidan Pengirim", "PJ Shift/Perawat Pengirim", "Dokter Jaga", "Perawat/Bidan Penerima", "Petugas Pendamping") sehingga jumlah kolom swimlane flowchart akurat 1-to-1.
   - E. TANGGUNG JAWAB UNIT TERKAIT (tanggungJawabUnit):
     * Minimal 4-6 unit/instalasi kerja terkait dengan rincian daftar tugas ("tugas", otomatis diberi huruf a., b., c.).
   - F. FORMULIR & DOKUMEN PENDUKUNG (formulirPendukung):
     * F.1 Dokumen Terkait: 4-6 formulir rekam medis, modul SIMRS, atau pedoman kerja terkait.
     * F.2 Riwayat Dokumen: Tanggal, Dokumen Versi, dan Deskripsi Revisi yang sinkron dengan No. Revisi & Tanggal Terbit.
   - D.3 FLOWCHART PROSEDUR (alurFlowchart):
     * HARUS 100% SELARAS urutannya dengan D.2 (prosedur). Gunakan noProsesTerkait format "D.2.1", "D.2.2", dst pada node percabangan decision (Ya/Tidak) jika ada evaluasi/verifikasi kesiapan pasien.
`;

const SPO_SYSTEM_INSTRUCTION_NON_KLINIS = `Anda adalah Konsultan Tata Kelola Rumah Sakit & Manajemen Operasional Senior (ISO 9001:2015 / KARS / Tata Kelola Korporasi Rumah Sakit).
Tugas Anda adalah menghasilkan dokumen Standar Prosedur Operasional (SPO) NON-KLINIS / ADMINISTRASI / PENUNJANG / MANAJEMEN RUMAH SAKIT yang SANGAT DETAIL, FORMAL, AKURAT, dan mengikuti format SPO Non-Klinis resmi RS Semen Gresik / PT Cipta Nirmala.

Pedoman Penulisan SPO Non-Klinis Berkualitas Tinggi:
1. Nomenklatur & Bahasa:
   - Gunakan Bahasa Indonesia baku operasional/administrasi/manajemen resmi (contoh: "SIMRS", "SLA", "Lead Time", "Verifikator", "Unit Pengusul", "Unit Terkait", "Pengadaan", "Keuangan", "Rekam Medis").
   - Berikan instruksi kerja administratif/teknis/penunjang yang jelas, terukur, dan akuntabel.
2. Struktur Dokumen Wajib (A s.d. F):
   - A. PENGERTIAN:
     * A.1 Definisi (pengertian.definisi): 3-6 definisi istilah/konsep operasional utama berupa array objek { istilah, penjelasan }.
     * A.2 Ruang Lingkup (pengertian.ruangLingkup): kalimat pengantar ("pengantar"), 4-6 butir unit/cakupan penerapan ("unitList", otomatis berhuruf a., b., c.), dan kalimat penutup ("penutup") opsional.
   - B. TUJUAN (tujuan):
     * 3-5 sasaran tujuan operasional terukur berupa array objek { judulTujuan, deskripsi } (TANPA memecah B.1/B.2).
   - C. KEBIJAKAN:
     * C.1 Ketentuan Kebijakan (kebijakan.ketentuan): 5-9 klausul ketentuan kebijakan tegas terkait kewenangan, kepatuhan prosedur, SLA, audit, dan dokumentasi (TANPA C.1 Pedoman).
     * C.2 Risiko & Mitigasi (kebijakan.riskRegister): 4-5 baris Risk Register dengan kode (R-1, R-2, dst), Proses/Aktivitas, Nama Risiko, Deskripsi Risiko mendalam, dan daftar Pengendalian Risiko/Mitigasi.
   - D. PROSEDUR PELAKSANAAN (TANPA bagian D.1 Persiapan Pasien/Alkes):
     * D.1 Uraian Alur Prosedur Operasional (prosedur): Minimal 6-10 tahapan berurutan dengan nomor proses tepat angka berurutan: "1", "2", "3", dst. Setiap tahapan memiliki:
       - noProses: "1", "2", "3", dst
       - judulTahapan: judul tahapan ringkas dan jelas (Title Case)
       - langkah: 1-3 kalimat/paragraf deskripsi aktivitas operasional yang jelas dan detail
       - leadTime: estimasi waktu standar penyelesaian tahap tersebut (contoh: "5 Menit", "15 Menit", "1 Hari Kerja", "Maks. 2x24 Jam")
       - pelaksana: Petugas/Aktor Pelaksana spesifik yang KONSISTEN persis sama untuk peran yang sama sehingga jumlah kolom swimlane flowchart akurat 1-to-1.
   - E. TANGGUNG JAWAB UNIT TERKAIT (tanggungJawabUnit):
     * Minimal 3-6 unit kerja terkait dengan rincian daftar tugas ("tugas", otomatis diberi huruf a., b., c.).
   - F. FORMULIR & DOKUMEN PENDUKUNG (formulirPendukung):
     * F.1 Dokumen Terkait: 4-6 formulir, berita acara, log sistem SIMRS, atau dokumen kerja terkait.
     * F.2 Riwayat Dokumen: Tanggal, Dokumen Versi, dan Deskripsi Revisi yang sinkron dengan No. Revisi & Tanggal Terbit.
   - D.2 FLOWCHART PROSEDUR (alurFlowchart):
     * HARUS 100% SELARAS urutannya dengan D.1 (prosedur). Gunakan noProsesTerkait format "1", "2", "3", dst pada node percabangan decision (Ya/Tidak) jika ada verifikasi/persetujuan.`;

const SPO_OPENROUTER_JSON_CONTRACT = `
FORMAT OUTPUT WAJIB:
Kembalikan HANYA 1 objek JSON valid (tanpa teks pembuka/penutup, tanpa penjelasan di luar JSON) dengan struktur persis berikut:
{
  "judulSpo": "string (HURUF KAPITAL)",
  "pengertian": {
    "definisiNarasi": "string",
    "definisi": [],
    "ruangLingkup": { "pengantar": "string", "unitList": ["string"], "penutup": "string" }
  },
  "tujuanUmum": "string",
  "tujuanKhusus": ["string"],
  "kebijakan": {
    "pedoman": ["string"],
    "ketentuan": ["string"],
    "riskRegister": [
      {
        "kode": "R-1",
        "proses": "string",
        "namaRisiko": "string",
        "deskripsiRisiko": "string",
        "mitigasi": ["string"]
      }
    ]
  },
  "persiapan": {
    "persiapanPasien": [{ "teks": "string", "subPoin": ["string"] }],
    "persiapanPetugas": {
      "pengantar": "string",
      "daftarPetugas": ["string"],
      "catatanTambahan": "string",
      "tabelKompetensiTitle": "string",
      "tabelKompetensi": [
        { "derajat": "0", "klasifikasi": "string", "kriteriaPasien": "string", "petugasPendamping": "string" }
      ]
    },
    "persiapanTempat": ["string"],
    "persiapanAlkes": ["string"]
  },
  "prosedur": [
    {
      "noProses": "D.2.1",
      "judulTahapan": "string",
      "langkah": ["string"],
      "pelaksana": "string"
    }
  ],
  "tanggungJawabUnit": [{ "unit": "string", "tugas": ["string"] }],
  "formulirPendukung": {
    "dokumenTerkait": ["string"],
    "riwayatPerubahan": [{ "tanggal": "string", "versi": "string", "deskripsi": "string" }]
  },
  "alurFlowchart": [
    {
      "id": "string",
      "noProsesTerkait": "D.2.1",
      "tipe": "start | process | decision | end",
      "label": "string",
      "kondisiYa": "Ya",
      "kondisiTidak": "Tidak"
    }
  ]
}`;

const SPO_OPENROUTER_JSON_CONTRACT_NON_KLINIS = `
FORMAT OUTPUT WAJIB:
Kembalikan HANYA 1 objek JSON valid (tanpa teks pembuka/penutup, tanpa penjelasan di luar JSON) dengan struktur persis berikut:
{
  "judulSpo": "string (HURUF KAPITAL)",
  "pengertian": {
    "definisi": [{ "istilah": "string", "penjelasan": "string" }],
    "ruangLingkup": { "pengantar": "string", "unitList": ["string"], "penutup": "string" }
  },
  "tujuan": [{ "judulTujuan": "string", "deskripsi": "string" }],
  "kebijakan": {
    "ketentuan": ["string"],
    "riskRegister": [
      {
        "kode": "R-1",
        "proses": "string",
        "namaRisiko": "string",
        "deskripsiRisiko": "string",
        "mitigasi": ["string"]
      }
    ]
  },
  "prosedur": [
    {
      "noProses": "1",
      "judulTahapan": "string",
      "langkah": ["string"],
      "leadTime": "string",
      "pelaksana": "string"
    }
  ],
  "tanggungJawabUnit": [{ "unit": "string", "tugas": ["string"] }],
  "formulirPendukung": {
    "dokumenTerkait": ["string"],
    "riwayatPerubahan": [{ "tanggal": "string", "versi": "string", "deskripsi": "string" }]
  },
  "alurFlowchart": [
    {
      "id": "string",
      "noProsesTerkait": "1",
      "tipe": "start | process | decision | end",
      "label": "string",
      "kondisiYa": "Ya",
      "kondisiTidak": "Tidak"
    }
  ]
}`;

function extractJsonFromModelText(rawText: string): any {
  const cleaned = String(rawText || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("Model mengembalikan respons kosong");
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstObj = cleaned.indexOf("{");
    const lastObj = cleaned.lastIndexOf("}");
    const firstArr = cleaned.indexOf("[");
    const lastArr = cleaned.lastIndexOf("]");

    const trySlice = (start: number, end: number) => {
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1));
      }
      return undefined;
    };

    if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
      const arrResult = trySlice(firstArr, lastArr);
      if (arrResult !== undefined) return arrResult;
    }
    const objResult = trySlice(firstObj, lastObj);
    if (objResult !== undefined) return objResult;

    throw new Error("Respons AI tidak berbentuk JSON valid");
  }
}

async function requestOpenAiCompatibleJson(options: {
  provider: Exclude<AiProviderId, "gemini">;
  endpointUrl: string;
  apiKey: string;
  models: string[];
  systemInstruction: string;
  userPrompt: string;
  timeoutMs: number;
  extraHeaders?: Record<string, string>;
}): Promise<{
  parsedJson: any;
  modelUsed: string;
}> {
  const {
    provider,
    endpointUrl,
    apiKey,
    models,
    systemInstruction,
    userPrompt,
    timeoutMs,
    extraHeaders,
  } = options;

  if (!apiKey) {
    throw new Error(`${provider.toUpperCase()}_KEY_NOT_CONFIGURED`);
  }

  const startAt = Date.now();
  let lastError: any = null;

  for (const modelName of models) {
    for (const useResponseFormat of [true, false]) {
      const elapsed = Date.now() - startAt;
      const remainingMs = timeoutMs - elapsed;
      if (remainingMs < MIN_ATTEMPT_BUDGET_MS) {
        throw (
          lastError ||
          new Error(
            `${PROVIDER_LABELS[provider]} timeout sebelum mencoba model ${modelName}`,
          )
        );
      }

      try {
        const requestBody: Record<string, any> = {
          model: modelName,
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 4500,
        };
        if (useResponseFormat) {
          requestBody.response_format = { type: "json_object" };
        }

        const resp = await fetch(endpointUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            ...(extraHeaders || {}),
          },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(remainingMs),
        });

        const rawBody = await resp.text();
        if (!resp.ok) {
          const errMsg = `${PROVIDER_LABELS[provider]} HTTP ${resp.status}: ${rawBody.slice(0, 400)}`;
          const lower = errMsg.toLowerCase();
          if (
            useResponseFormat &&
            resp.status === 400 &&
            (lower.includes("response_format") ||
              lower.includes("json_object") ||
              lower.includes("structured"))
          ) {
            lastError = new Error(errMsg);
            continue;
          }
          throw new Error(errMsg);
        }

        const data = rawBody ? JSON.parse(rawBody) : null;
        const messageContent = data?.choices?.[0]?.message?.content;
        const textContent = Array.isArray(messageContent)
          ? messageContent.map((part: any) => part?.text || "").join("")
          : String(messageContent || "");

        if (!textContent.trim()) {
          throw new Error(
            `${PROVIDER_LABELS[provider]} model ${modelName} mengembalikan konten kosong`,
          );
        }

        const parsedJson = extractJsonFromModelText(textContent);
        const resolvedModel = String(data?.model || modelName);
        return { parsedJson, modelUsed: resolvedModel };
      } catch (err: any) {
        lastError = err;
        break;
      }
    }
  }

  throw lastError || new Error(`${PROVIDER_LABELS[provider]} tidak merespons`);
}

async function requestCompatibleProviderJson(
  provider: Exclude<AiProviderId, "gemini">,
  systemInstruction: string,
  userPrompt: string,
  timeoutMs: number,
): Promise<{
  parsedJson: any;
  modelUsed: string;
}> {
  if (provider === "groq") {
    return requestOpenAiCompatibleJson({
      provider: "groq",
      endpointUrl: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: (process.env.GROQ_API_KEY || "").trim(),
      models: getGroqModelCandidates(),
      systemInstruction,
      userPrompt,
      timeoutMs,
    });
  }

  if (provider === "mistral") {
    return requestOpenAiCompatibleJson({
      provider: "mistral",
      endpointUrl: "https://api.mistral.ai/v1/chat/completions",
      apiKey: (process.env.MISTRAL_API_KEY || "").trim(),
      models: getMistralModelCandidates(),
      systemInstruction,
      userPrompt,
      timeoutMs,
    });
  }

  const appReferer = (
    process.env.APP_URL || "https://spo-generator-rssg.vercel.app"
  ).trim();
  return requestOpenAiCompatibleJson({
    provider: "openrouter",
    endpointUrl: "https://openrouter.ai/api/v1/chat/completions",
    apiKey: (process.env.OPENROUTER_API_KEY || "").trim(),
    models: getOpenRouterModelCandidates(),
    systemInstruction,
    userPrompt,
    timeoutMs,
    extraHeaders: {
      "HTTP-Referer": appReferer,
      "X-Title": "SPO Generator RS Semen Gresik",
    },
  });
}

async function runWithProviderRotation<T>(
  runner: (
    provider: AiProviderId,
    budgetMs: number,
  ) => Promise<{ value: T; modelUsed: string }>,
): Promise<
  | {
      ok: true;
      provider: AiProviderId;
      modelUsed: string;
      value: T;
      fallbackUsed: boolean;
      failedBefore: Array<{ provider: AiProviderId; notice: string }>;
      notice: string;
    }
  | {
      ok: false;
      configured: AiProviderId[];
      failures: Array<{
        provider: AiProviderId;
        category: string;
        needsNewKey: boolean;
        notice: string;
        detail: string;
      }>;
    }
> {
  const configured = getConfiguredProviderOrder();
  if (configured.length === 0) {
    return { ok: false, configured: [], failures: [] };
  }

  const sequence = getNextProviderSequence(configured);
  const startedAt = Date.now();
  const failures: Array<{
    provider: AiProviderId;
    category: string;
    needsNewKey: boolean;
    notice: string;
    detail: string;
  }> = [];

  for (const provider of sequence) {
    const remainingMs = TOTAL_AI_DEADLINE_MS - (Date.now() - startedAt);
    if (remainingMs < MIN_ATTEMPT_BUDGET_MS) {
      failures.push({
        provider,
        category: "timeout",
        needsNewKey: false,
        notice: `Batas waktu total hampir habis, melewati ${PROVIDER_LABELS[provider]}.`,
        detail: "Total deadline 50s reached",
      });
      break;
    }

    const budgetMs = Math.min(PROVIDER_TIMEOUT_MS[provider], remainingMs);
    try {
      const result = await runner(provider, budgetMs);
      const fallbackUsed = failures.length > 0;
      const notice = fallbackUsed
        ? `${failures.map((f) => f.notice).join(" ")} Dokumen otomatis disusun menggunakan ${PROVIDER_LABELS[provider]} (${result.modelUsed}).`
        : `Dokumen SPO disusun menggunakan ${PROVIDER_LABELS[provider]} (${result.modelUsed}).`;

      return {
        ok: true,
        provider,
        modelUsed: result.modelUsed,
        value: result.value,
        fallbackUsed,
        failedBefore: failures.map((f) => ({
          provider: f.provider,
          notice: f.notice,
        })),
        notice,
      };
    } catch (err: any) {
      const classified = classifyProviderError(provider, err);
      console.warn(
        `AI provider ${provider} failed: ${classified.notice} (${classified.detail.slice(0, 180)})`,
      );
      failures.push({
        provider,
        category: classified.category,
        needsNewKey: classified.needsNewKey,
        notice: classified.notice,
        detail: classified.detail,
      });
    }
  }

  return { ok: false, configured, failures };
}

interface AssembleSpoParams {
  jenisSpo: "klinis" | "non_klinis";
  judul: string;
  institusi?: string;
  noDokumen: string;
  noRevisi: string;
  tanggalTerbit: string;
  kepalaRumahSakit: string;
  kepalaRumahSakitJabatan: string;
  drafterNama: string;
  drafterJabatan: string;
  creatorNama: string;
  creatorJabatan: string;
  reviewerNama: string;
  reviewerJabatan: string;
}

function assembleFullSpoDocument(parsedJson: any, params: AssembleSpoParams) {
  const {
    jenisSpo,
    judul,
    institusi,
    noDokumen,
    noRevisi,
    tanggalTerbit,
    kepalaRumahSakit,
    kepalaRumahSakitJabatan,
    drafterNama,
    drafterJabatan,
    creatorNama,
    creatorJabatan,
    reviewerNama,
    reviewerJabatan,
  } = params;

  const isNonKlinis = jenisSpo === "non_klinis";

  const rawProsedur = Array.isArray(parsedJson?.prosedur)
    ? parsedJson.prosedur
    : [];
  const normalizedProsedur = rawProsedur
    .filter((p: any) => p && typeof p === "object")
    .map((p: any, idx: number) => {
      const rawNo = String(p.noProses ?? "").trim();
      let normalizedNo: string;
      if (isNonKlinis) {
        const stripped = rawNo.replace(/^(?:d\.2\.|\d+\.)/i, "").trim();
        normalizedNo = /^\d+$/.test(stripped) ? stripped : String(idx + 1);
      } else {
        normalizedNo = /^D\.2\.\d+$/i.test(rawNo)
          ? rawNo.replace(/^d\.2\./i, "D.2.")
          : `D.2.${idx + 1}`;
      }
      return {
        noProses: normalizedNo,
        judulTahapan: String(p.judulTahapan || `Tahapan ${idx + 1}`),
        langkah: Array.isArray(p.langkah)
          ? p.langkah.map((s: any) => String(s))
          : p.langkah
            ? [String(p.langkah)]
            : [
                isNonKlinis
                  ? "Laksanakan tahapan sesuai standar operasional."
                  : "Laksanakan tahapan sesuai standar operasional klinis.",
              ],
        ...(isNonKlinis
          ? {
              leadTime:
                String(p.leadTime || "Sesuai standar").trim() ||
                "Sesuai standar",
            }
          : {}),
        pelaksana: String(p.pelaksana || "Petugas Terkait"),
      };
    });

  if (normalizedProsedur.length === 0) {
    throw new Error(
      isNonKlinis
        ? "Model AI tidak menghasilkan daftar prosedur (D.1) yang valid"
        : "Model AI tidak menghasilkan daftar prosedur (D.2) yang valid",
    );
  }

  const normalizedUnitList = Array.isArray(
    parsedJson.pengertian?.ruangLingkup?.unitList,
  )
    ? parsedJson.pengertian.ruangLingkup.unitList.map((u: any) => String(u))
    : [];
  const normalizedDefinisi = Array.isArray(parsedJson.pengertian?.definisi)
    ? parsedJson.pengertian.definisi
    : [];
  const normalizedDefinisiNarasi = String(
    parsedJson.pengertian?.definisiNarasi || "",
  ).trim();
  const normalizedTujuanUmum = String(parsedJson.tujuanUmum || "").trim();
  const normalizedTujuanKhusus = Array.isArray(parsedJson.tujuanKhusus)
    ? parsedJson.tujuanKhusus.map((t: any) => String(t))
    : [];
  const normalizedTujuan = Array.isArray(parsedJson.tujuan)
    ? parsedJson.tujuan
    : [];
  const normalizedPedoman = Array.isArray(parsedJson.kebijakan?.pedoman)
    ? parsedJson.kebijakan.pedoman.map((p: any) => String(p))
    : [];
  const normalizedKetentuan = Array.isArray(parsedJson.kebijakan?.ketentuan)
    ? parsedJson.kebijakan.ketentuan.map((k: any) => String(k))
    : [];
  const normalizedRiskRegister = Array.isArray(
    parsedJson.kebijakan?.riskRegister,
  )
    ? parsedJson.kebijakan.riskRegister.map((r: any, idx: number) => ({
        kode: String(r?.kode || `R-${idx + 1}`),
        proses: String(r?.proses || ""),
        namaRisiko: String(r?.namaRisiko || ""),
        deskripsiRisiko: String(r?.deskripsiRisiko || ""),
        mitigasi: Array.isArray(r?.mitigasi)
          ? r.mitigasi.map((m: any) => String(m))
          : r?.mitigasi
            ? [String(r.mitigasi)]
            : [],
      }))
    : [];

  const rawPersiapan = parsedJson.persiapan || {};
  const normalizedPersiapan = {
    persiapanPasien: Array.isArray(rawPersiapan.persiapanPasien)
      ? rawPersiapan.persiapanPasien
          .filter(
            (item: any) => item && (typeof item === "string" || item.teks),
          )
          .map((item: any) =>
            typeof item === "string"
              ? { teks: item }
              : {
                  teks: String(item.teks || ""),
                  ...(Array.isArray(item.subPoin) && item.subPoin.length > 0
                    ? { subPoin: item.subPoin.map((sp: any) => String(sp)) }
                    : {}),
                },
          )
      : [],
    persiapanPetugas: {
      pengantar: String(rawPersiapan.persiapanPetugas?.pengantar || "").trim(),
      daftarPetugas: Array.isArray(rawPersiapan.persiapanPetugas?.daftarPetugas)
        ? rawPersiapan.persiapanPetugas.daftarPetugas.map((pt: any) =>
            String(pt),
          )
        : [],
      catatanTambahan: String(
        rawPersiapan.persiapanPetugas?.catatanTambahan || "",
      ).trim(),
      tabelKompetensiTitle: String(
        rawPersiapan.persiapanPetugas?.tabelKompetensiTitle || "",
      ).trim(),
      tabelKompetensi: Array.isArray(
        rawPersiapan.persiapanPetugas?.tabelKompetensi,
      )
        ? rawPersiapan.persiapanPetugas.tabelKompetensi.map((row: any) => ({
            derajat: String(row?.derajat || ""),
            klasifikasi: String(row?.klasifikasi || ""),
            kriteriaPasien: String(row?.kriteriaPasien || ""),
            petugasPendamping: String(row?.petugasPendamping || ""),
          }))
        : [],
    },
    persiapanTempat: Array.isArray(rawPersiapan.persiapanTempat)
      ? rawPersiapan.persiapanTempat.map((tm: any) => String(tm))
      : [],
    persiapanAlkes: Array.isArray(rawPersiapan.persiapanAlkes)
      ? rawPersiapan.persiapanAlkes.map((alk: any) => String(alk))
      : [],
  };

  const normalizedTanggungJawab = Array.isArray(parsedJson.tanggungJawabUnit)
    ? parsedJson.tanggungJawabUnit.map((tj: any) => ({
        unit: String(tj?.unit || "Unit Terkait"),
        tugas: Array.isArray(tj?.tugas)
          ? tj.tugas.map((t: any) => String(t))
          : tj?.tugas
            ? [String(tj.tugas)]
            : [],
      }))
    : [];

  const cleanDrafterNama = (drafterNama || "").trim();
  const cleanDrafterJab = (drafterJabatan || "").trim();
  const cleanCreatorNama = (creatorNama || "").trim();
  const cleanCreatorJab = (creatorJabatan || "").trim();
  const cleanReviewerNama = (reviewerNama || "").trim();
  const cleanReviewerJab = (reviewerJabatan || "").trim();
  const cleanDocNo = (noDokumen || "").trim();
  const cleanNoRevisi = (noRevisi || "").trim();
  const cleanTanggal = (tanggalTerbit || "").trim();
  const cleanKepalaRS = (kepalaRumahSakit || "").trim();
  const cleanKepalaRSJabatan = (kepalaRumahSakitJabatan || "").trim();

  const fullSPO: any = {
    ...parsedJson,
    jenisSpo,
    pengertian: {
      definisiNarasi: isNonKlinis ? "" : normalizedDefinisiNarasi,
      definisi: normalizedDefinisi,
      ruangLingkup: {
        pengantar: String(parsedJson.pengertian?.ruangLingkup?.pengantar || ""),
        unitList: normalizedUnitList,
        penutup: String(
          parsedJson.pengertian?.ruangLingkup?.penutup || "",
        ).trim(),
      },
    },
    tujuanUmum: isNonKlinis ? "" : normalizedTujuanUmum,
    tujuanKhusus: isNonKlinis ? [] : normalizedTujuanKhusus,
    tujuan: normalizedTujuan,
    kebijakan: {
      pedoman: isNonKlinis ? [] : normalizedPedoman,
      ketentuan: normalizedKetentuan,
      riskRegister: normalizedRiskRegister,
    },
    ...(isNonKlinis ? {} : { persiapan: normalizedPersiapan }),
    prosedur: normalizedProsedur,
    tanggungJawabUnit: normalizedTanggungJawab,
    judulSpo: (parsedJson.judulSpo || judul).toUpperCase(),
    metadata: {
      institusi: (institusi || "").trim() || "RUMAH SAKIT SEMEN GRESIK",
      noDokumen: cleanDocNo,
      noRevisi: cleanNoRevisi,
      tanggalTerbit: cleanTanggal,
      kepalaRumahSakit: cleanKepalaRS,
      kepalaRumahSakitJabatan: cleanKepalaRSJabatan,
      drafter: {
        nama: cleanDrafterNama,
        jabatan: cleanDrafterJab,
      },
      creator: {
        nama: cleanCreatorNama,
        jabatan: cleanCreatorJab,
      },
      reviewer: {
        nama: cleanReviewerNama,
        jabatan: cleanReviewerJab,
      },
    },
  };

  fullSPO.formulirPendukung = {
    dokumenTerkait: Array.isArray(parsedJson.formulirPendukung?.dokumenTerkait)
      ? parsedJson.formulirPendukung.dokumenTerkait.map((d: any) => String(d))
      : [],
    riwayatPerubahan: normalizeRiwayatPerubahan(
      parsedJson.formulirPendukung?.riwayatPerubahan,
      fullSPO.metadata,
      fullSPO.judulSpo,
    ),
  };

  if (Array.isArray(fullSPO.alurFlowchart)) {
    fullSPO.alurFlowchart = fullSPO.alurFlowchart.map((n: any, idx: number) => {
      let rawTerkait = n?.noProsesTerkait
        ? String(n.noProsesTerkait).trim()
        : undefined;
      if (rawTerkait) {
        if (isNonKlinis) {
          const stripped = rawTerkait.replace(/^(?:d\.2\.|\d+\.)/i, "").trim();
          rawTerkait = /^\d+$/.test(stripped) ? stripped : rawTerkait;
        } else {
          if (/^D\.2\.\d+$/i.test(rawTerkait)) {
            rawTerkait = rawTerkait.replace(/^d\.2\./i, "D.2.");
          } else if (/^\d+$/.test(rawTerkait)) {
            rawTerkait = `D.2.${rawTerkait}`;
          } else if (/^\d+\.(\d+)$/.test(rawTerkait)) {
            rawTerkait = `D.2.${rawTerkait.replace(/^\d+\./, "")}`;
          }
        }
      }
      return {
        id: String(n?.id || `alur-${idx + 1}`),
        noProsesTerkait: rawTerkait,
        tipe: n?.tipe || "process",
        label: String(n?.label || `Langkah ${idx + 1}`),
        kondisiYa: n?.kondisiYa ? String(n.kondisiYa) : undefined,
        kondisiTidak: n?.kondisiTidak ? String(n.kondisiTidak) : undefined,
      };
    });
  }
  fullSPO.flowchartModel = buildFlowchartModelFromSpo(fullSPO);
  fullSPO.alurFlowchart = fullSPO.flowchartModel.nodes.map(
    (node: any, idx: number) => ({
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
    }),
  );
  delete fullSPO.aktorFlowchart;

  return fullSPO;
}

// API endpoint to generate full SPO
apiApp.post("/api/generate-spo", async (req, res) => {
  const {
    jenisSpo: rawJenisSpo,
    judul,
    institusi,
    konteksTambahan,
    unitTerkait,
    noDokumen,
    noRevisi,
    tanggalTerbit,
    kepalaRumahSakit,
    kepalaRumahSakitJabatan,
    drafterNama,
    drafterJabatan,
    creatorNama,
    creatorJabatan,
    reviewerNama,
    reviewerJabatan,
  } = req.body;

  const jenisSpo: "klinis" | "non_klinis" =
    rawJenisSpo === "non_klinis" ? "non_klinis" : "klinis";
  const isNonKlinis = jenisSpo === "non_klinis";

  if (!judul || !judul.trim()) {
    return res.status(400).json({ error: "Judul SPO wajib diisi" });
  }

  if (
    !String(noDokumen || "").trim() ||
    !String(noRevisi || "").trim() ||
    !String(tanggalTerbit || "").trim() ||
    !String(kepalaRumahSakit || "").trim() ||
    !String(kepalaRumahSakitJabatan || "").trim() ||
    !String(drafterNama || "").trim() ||
    !String(drafterJabatan || "").trim() ||
    !String(creatorNama || "").trim() ||
    !String(creatorJabatan || "").trim() ||
    !String(reviewerNama || "").trim() ||
    !String(reviewerJabatan || "").trim()
  ) {
    return res.status(400).json({
      error:
        "No. Dokumen, No. Revisi, Tanggal Terbit, Nama & Jabatan Penetap (Ditetapkan Oleh), serta Nama & Jabatan Drafter, Creator, dan Reviewer wajib diisi lengkap.",
    });
  }

  // Hybrid AI Pipeline: 1. Gemini -> 2. OpenRouter
  const effectiveRevisi = String(noRevisi).trim();
  const effectiveTanggal = String(tanggalTerbit).trim();

  const prompt = isNonKlinis
    ? `Buatlah draf dokumen Standar Prosedur Operasional (SPO) NON-KLINIS / OPERASIONAL resmi rumah sakit yang lengkap, mendalam, dan akurat untuk:
Judul SPO: "${judul}"
Institusi: "${institusi || "RUMAH SAKIT SEMEN GRESIK"}"
No. Revisi Dokumen: "${effectiveRevisi}"
Tanggal Terbit Dokumen: "${effectiveTanggal}"
Konteks / Arahan Khusus Operasional: "${konteksTambahan || "Sesuai standar tata kelola manajemen operasional, pengendalian internal, SLA layanan, mitigasi risiko, dan kepatuhan regulasi rumah sakit."}"
Unit Kerja Utama: "${unitTerkait || "Unit kerja administrasi, penunjang, atau operasional terkait di rumah sakit"}"

KETENTUAN WAJIB FORMAT SPO NON-KLINIS:
1. A.1 Definisi berupa daftar istilah & penjelasan (array "definisi": [{ "istilah", "penjelasan" }]). A.2 Ruang Lingkup berisi pengantar, poin unit/cakupan "unitList", dan kalimat penutup opsional.
2. B. Tujuan berisi array sasaran "tujuan": [{ "judulTujuan", "deskripsi" }] (bukan B.1/B.2).
3. C. Kebijakan memuat "ketentuan" (C.1 Ketentuan Kebijakan) dan "riskRegister" (C.2 Risk Register kode R-1, R-2, dst), TANPA C.1 Pedoman.
4. D.1 Uraian Alur Prosedur Operasional (TANPA bagian Persiapan) menggunakan nomor proses angka berurutan tepat: "1", "2", "3", dst, dan WAJIB menyertakan "leadTime" realistis pada setiap tahap. Nama "pelaksana" HARUS konsisten persis sama untuk peran yang sama sehingga jumlah kolom swimlane flowchart akurat 1-to-1.
5. D.2 alurFlowchart WAJIB 100% SELARAS urutannya dengan D.1 prosedur (sertakan noProsesTerkait format "1", "2", dst pada node decision Ya/Tidak bila ada verifikasi/persetujuan).
6. F.2 Riwayat Dokumen HARUS mengikuti persis No. Revisi ("${effectiveRevisi}") dan Tanggal Terbit ("${effectiveTanggal}").`
    : `Buatlah draf dokumen Standar Prosedur Operasional (SPO) KLINIS resmi rumah sakit yang lengkap, mendalam, dan akurat untuk:
Judul SPO: "${judul}"
Institusi: "${institusi || "RUMAH SAKIT SEMEN GRESIK"}"
No. Revisi Dokumen: "${effectiveRevisi}"
Tanggal Terbit Dokumen: "${effectiveTanggal}"
Konteks / Arahan Khusus Operasional: "${konteksTambahan || "Sesuai standar pelayanan klinis rumah sakit, keselamatan pasien, komunikasi efektif SBAR, mitigasi risiko operasional, dan kepatuhan regulasi kesehatan nasional."}"
Unit Kerja Utama: "${unitTerkait || "Unit pelayanan klinis di rumah sakit"}"

KETENTUAN WAJIB SINKRONISASI FORMAT SPO KLINIS:
1. A.1 Definisi ditulis dalam narasi paragraf formal ("definisiNarasi"). A.2 Ruang Lingkup berisi pengantar, poin cakupan "unitList", dan kalimat penutup "penutup".
2. B. Tujuan dipisah menjadi "tujuanUmum" (paragraf) dan "tujuanKhusus" (daftar bernomor).
3. C. Kebijakan memuat "pedoman" (SK/pedoman resmi), "ketentuan" (butir kebijakan), dan "riskRegister" (tabel risiko C.3 dengan kode R-1, R-2, dst).
4. D.1 Persiapan memuat persiapanPasien (boleh pakai subPoin bila ada rincian pengkajian), persiapanPetugas, persiapanTempat, dan persiapanAlkes.
5. D.2 Uraian Alur Prosedur Pelaksanaan menggunakan nomor proses tepat format "D.2.1", "D.2.2", "D.2.3", dst (TANPA kolom Lead Time). Nama "pelaksana" HARUS konsisten persis sama untuk peran yang sama sehingga jumlah kolom swimlane flowchart akurat 1-to-1.
6. D.3 alurFlowchart WAJIB 100% SELARAS urutannya dengan D.2 prosedur (sertakan noProsesTerkait format "D.2.1", "D.2.2" pada node decision Ya/Tidak jika ada percabangan verifikasi/kelayakan).
7. F.2 Riwayat Dokumen HARUS mengikuti persis No. Revisi ("${effectiveRevisi}") dan Tanggal Terbit ("${effectiveTanggal}").`;

  const assembleParams: AssembleSpoParams = {
    jenisSpo,
    judul,
    institusi,
    noDokumen,
    noRevisi,
    tanggalTerbit,
    kepalaRumahSakit,
    kepalaRumahSakitJabatan,
    drafterNama,
    drafterJabatan,
    creatorNama,
    creatorJabatan,
    reviewerNama,
    reviewerJabatan,
  };

  const runGeminiGenerate = async (budgetMs: number) => {
    const ai = getGeminiClient();
    const startAt = Date.now();

    const nonKlinisSchema = {
      type: Type.OBJECT,
      properties: {
        judulSpo: { type: Type.STRING },
        pengertian: {
          type: Type.OBJECT,
          properties: {
            definisi: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  istilah: { type: Type.STRING },
                  penjelasan: { type: Type.STRING },
                },
                required: ["istilah", "penjelasan"],
              },
            },
            ruangLingkup: {
              type: Type.OBJECT,
              properties: {
                pengantar: { type: Type.STRING },
                unitList: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                penutup: { type: Type.STRING },
              },
              required: ["pengantar", "unitList"],
            },
          },
          required: ["definisi", "ruangLingkup"],
        },
        tujuan: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              judulTujuan: { type: Type.STRING },
              deskripsi: { type: Type.STRING },
            },
            required: ["judulTujuan", "deskripsi"],
          },
        },
        kebijakan: {
          type: Type.OBJECT,
          properties: {
            ketentuan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            riskRegister: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  kode: { type: Type.STRING },
                  proses: { type: Type.STRING },
                  namaRisiko: { type: Type.STRING },
                  deskripsiRisiko: { type: Type.STRING },
                  mitigasi: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "kode",
                  "proses",
                  "namaRisiko",
                  "deskripsiRisiko",
                  "mitigasi",
                ],
              },
            },
          },
          required: ["ketentuan", "riskRegister"],
        },
        prosedur: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              noProses: {
                type: Type.STRING,
                description: 'Nomor urut proses berurutan: "1", "2", "3", dst',
              },
              judulTahapan: { type: Type.STRING },
              langkah: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              leadTime: { type: Type.STRING },
              pelaksana: { type: Type.STRING },
            },
            required: [
              "noProses",
              "judulTahapan",
              "langkah",
              "leadTime",
              "pelaksana",
            ],
          },
        },
        tanggungJawabUnit: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              unit: { type: Type.STRING },
              tugas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["unit", "tugas"],
          },
        },
        formulirPendukung: {
          type: Type.OBJECT,
          properties: {
            dokumenTerkait: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            riwayatPerubahan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tanggal: { type: Type.STRING },
                  versi: { type: Type.STRING },
                  deskripsi: { type: Type.STRING },
                },
                required: ["tanggal", "versi", "deskripsi"],
              },
            },
          },
          required: ["dokumenTerkait", "riwayatPerubahan"],
        },
        alurFlowchart: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              noProsesTerkait: {
                type: Type.STRING,
                description:
                  'Nomor proses D.1 terkait (misal "1", "2") agar sinkron 1-to-1 dengan tabel prosedur',
              },
              tipe: {
                type: Type.STRING,
                description: "'start' | 'process' | 'decision' | 'end'",
              },
              label: { type: Type.STRING },
              kondisiYa: { type: Type.STRING },
              kondisiTidak: { type: Type.STRING },
            },
            required: ["id", "tipe", "label"],
          },
        },
      },
      required: [
        "judulSpo",
        "pengertian",
        "tujuan",
        "kebijakan",
        "prosedur",
        "tanggungJawabUnit",
        "formulirPendukung",
      ],
    };

    const klinisSchema = {
      type: Type.OBJECT,
      properties: {
        judulSpo: { type: Type.STRING },
        pengertian: {
          type: Type.OBJECT,
          properties: {
            definisiNarasi: { type: Type.STRING },
            ruangLingkup: {
              type: Type.OBJECT,
              properties: {
                pengantar: { type: Type.STRING },
                unitList: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                penutup: { type: Type.STRING },
              },
              required: ["pengantar", "unitList"],
            },
          },
          required: ["definisiNarasi", "ruangLingkup"],
        },
        tujuanUmum: { type: Type.STRING },
        tujuanKhusus: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        kebijakan: {
          type: Type.OBJECT,
          properties: {
            pedoman: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            ketentuan: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            riskRegister: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  kode: { type: Type.STRING },
                  proses: { type: Type.STRING },
                  namaRisiko: { type: Type.STRING },
                  deskripsiRisiko: { type: Type.STRING },
                  mitigasi: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "kode",
                  "proses",
                  "namaRisiko",
                  "deskripsiRisiko",
                  "mitigasi",
                ],
              },
            },
          },
          required: ["pedoman", "ketentuan", "riskRegister"],
        },
        persiapan: {
          type: Type.OBJECT,
          properties: {
            persiapanPasien: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  teks: { type: Type.STRING },
                  subPoin: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["teks"],
              },
            },
            persiapanPetugas: {
              type: Type.OBJECT,
              properties: {
                pengantar: { type: Type.STRING },
                daftarPetugas: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                catatanTambahan: { type: Type.STRING },
                tabelKompetensiTitle: { type: Type.STRING },
                tabelKompetensi: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      derajat: { type: Type.STRING },
                      klasifikasi: { type: Type.STRING },
                      kriteriaPasien: { type: Type.STRING },
                      petugasPendamping: { type: Type.STRING },
                    },
                    required: [
                      "derajat",
                      "klasifikasi",
                      "kriteriaPasien",
                      "petugasPendamping",
                    ],
                  },
                },
              },
              required: ["daftarPetugas"],
            },
            persiapanTempat: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            persiapanAlkes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            "persiapanPasien",
            "persiapanPetugas",
            "persiapanTempat",
            "persiapanAlkes",
          ],
        },
        prosedur: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              noProses: {
                type: Type.STRING,
                description:
                  'Nomor urut proses format resmi klinis: "D.2.1", "D.2.2", "D.2.3", dst',
              },
              judulTahapan: { type: Type.STRING },
              langkah: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              pelaksana: { type: Type.STRING },
            },
            required: ["noProses", "judulTahapan", "langkah", "pelaksana"],
          },
        },
        tanggungJawabUnit: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              unit: { type: Type.STRING },
              tugas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["unit", "tugas"],
          },
        },
        formulirPendukung: {
          type: Type.OBJECT,
          properties: {
            dokumenTerkait: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            riwayatPerubahan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tanggal: { type: Type.STRING },
                  versi: { type: Type.STRING },
                  deskripsi: { type: Type.STRING },
                },
                required: ["tanggal", "versi", "deskripsi"],
              },
            },
          },
          required: ["dokumenTerkait", "riwayatPerubahan"],
        },
        alurFlowchart: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              noProsesTerkait: {
                type: Type.STRING,
                description:
                  'Nomor proses D.2 terkait (misal "D.2.1", "D.2.2") agar sinkron 1-to-1 dengan tabel prosedur',
              },
              tipe: {
                type: Type.STRING,
                description: "'start' | 'process' | 'decision' | 'end'",
              },
              label: {
                type: Type.STRING,
                description:
                  "Label singkat jelas sesuai judulTahapan D.2 atau pertanyaan keputusan (untuk decision) tanpa sub-teks",
              },
              kondisiYa: { type: Type.STRING },
              kondisiTidak: { type: Type.STRING },
            },
            required: ["id", "tipe", "label"],
          },
        },
      },
      required: [
        "judulSpo",
        "pengertian",
        "tujuanUmum",
        "tujuanKhusus",
        "kebijakan",
        "persiapan",
        "prosedur",
        "tanggungJawabUnit",
        "formulirPendukung",
      ],
    };

    const modelConfig = {
      systemInstruction: isNonKlinis
        ? SPO_SYSTEM_INSTRUCTION_NON_KLINIS
        : SPO_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: isNonKlinis ? nonKlinisSchema : klinisSchema,
    };

    let response;
    let modelUsed = "";
    const modelCandidates = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];
    let lastGenError: any = null;

    for (const modelName of modelCandidates) {
      const remainingMs = budgetMs - (Date.now() - startAt);
      if (remainingMs < MIN_ATTEMPT_BUDGET_MS) break;
      const perAttemptMs =
        modelName === "gemini-4-hydrogen" && modelCandidates.length > 1
          ? Math.min(remainingMs, Math.max(8_000, Math.floor(budgetMs * 0.65)))
          : remainingMs;

      try {
        const perModelConfig =
          modelName === "gemini-4-hydrogen"
            ? {
                ...modelConfig,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              }
            : modelConfig;
        response = await withTimeout(
          ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: perModelConfig,
          }),
          perAttemptMs,
          `Gemini (${modelName})`,
        );
        if (response && response.text) {
          modelUsed = modelName;
          break;
        }
      } catch (err: any) {
        lastGenError = err;
        console.warn(
          `Gemini model ${modelName} encountered issue: ${err.message}. Trying next candidate...`,
        );
      }
    }

    if (!response || !response.text) {
      throw lastGenError || new Error("Tidak ada model Gemini yang merespons");
    }

    return { value: extractJsonFromModelText(response.text), modelUsed };
  };

  const sysInst = isNonKlinis
    ? SPO_SYSTEM_INSTRUCTION_NON_KLINIS
    : SPO_SYSTEM_INSTRUCTION;
  const jsonContract = isNonKlinis
    ? SPO_OPENROUTER_JSON_CONTRACT_NON_KLINIS
    : SPO_OPENROUTER_JSON_CONTRACT;

  const outcome = await runWithProviderRotation(async (provider, budgetMs) => {
    if (provider === "gemini") {
      return runGeminiGenerate(budgetMs);
    }
    const compatResult = await requestCompatibleProviderJson(
      provider,
      sysInst,
      `${prompt}\n\n${jsonContract}`,
      budgetMs,
    );
    return {
      value: compatResult.parsedJson,
      modelUsed: compatResult.modelUsed,
    };
  });

  if (outcome.ok) {
    const fullSPO = assembleFullSpoDocument(outcome.value, assembleParams);
    return res.json({
      success: true,
      data: fullSPO,
      source: outcome.provider,
      modelUsed: outcome.modelUsed,
      fallbackUsed: outcome.fallbackUsed,
      notice: outcome.notice,
    });
  }

  if (outcome.configured.length === 0) {
    return res.status(500).json({
      success: false,
      error:
        "Belum ada API Key AI yang terpasang di Environment Variables (.env / Vercel). Isi minimal salah satu dari GEMINI_API_KEY, GROQ_API_KEY, MISTRAL_API_KEY, atau OPENROUTER_API_KEY.",
      needsNewKey: true,
      errorCategory: "missing_key",
    });
  }

  const lastFailure = outcome.failures[outcome.failures.length - 1];
  return res.status(503).json({
    success: false,
    error: `${outcome.failures.map((f) => f.notice).join(" ")} Silakan periksa API Key / kuota atau coba sesaat lagi.`,
    needsNewKey: outcome.failures.every((f) => f.needsNewKey),
    errorCategory: lastFailure?.category || "unknown",
    details: lastFailure?.detail || "",
  });
});

// API endpoint to refine a specific section (Gemini -> OpenRouter)
apiApp.post("/api/refine-section", async (req, res) => {
  const { sectionType, currentContent, promptInstruction, judulSpo } = req.body;

  if (!sectionType || !currentContent) {
    return res
      .status(400)
      .json({ error: "Informasi bagian dokumen belum lengkap" });
  }

  const expectArray =
    sectionType === "tujuan" ||
    sectionType === "prosedur" ||
    sectionType === "tanggungJawabUnit";

  const prompt = `Anda sedang menyempurnakan bagian dokumen Standar Prosedur Operasional (SPO) rumah sakit berjudul "${judulSpo || "SPO"}".
Bagian yang disempurnakan: ${sectionType}
Instruksi Pengguna: ${promptInstruction || "Tingkatkan akurasi, kedalaman, dan kepatuhan standar akreditasi rumah sakit."}

Konten saat ini (JSON):
${JSON.stringify(currentContent, null, 2)}

Hasilkan perbaikan konten yang lebih komprehensif, terstruktur, dan presisi tinggi dalam format JSON dengan struktur field persis sama dengan input.${
    expectArray
      ? " Kembalikan langsung JSON Array `[...]` yang sesuai struktur elemen di atas."
      : ""
  }`;

  const normalizeRefinedShape = (parsed: any) => {
    if (
      expectArray &&
      !Array.isArray(parsed) &&
      parsed &&
      typeof parsed === "object"
    ) {
      const candidateKey =
        parsed[sectionType] ||
        parsed.items ||
        parsed.data ||
        Object.values(parsed).find((v) => Array.isArray(v));
      if (Array.isArray(candidateKey)) {
        return candidateKey;
      }
      throw new Error(
        "Format JSON hasil penyempurnaan tidak sesuai array yang diharapkan",
      );
    }
    return parsed;
  };

  const outcome = await runWithProviderRotation(async (provider, budgetMs) => {
    if (provider === "gemini") {
      const ai = getGeminiClient();
      const startAt = Date.now();
      let response;
      let modelUsed = "";
      const modelCandidates = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];
      let lastRefineError: any = null;

      for (const modelName of modelCandidates) {
        const remainingMs = budgetMs - (Date.now() - startAt);
        if (remainingMs < MIN_ATTEMPT_BUDGET_MS) break;
        const perAttemptMs =
          modelName === "gemini-4-hydrogen" && modelCandidates.length > 1
            ? Math.min(
                remainingMs,
                Math.max(8_000, Math.floor(budgetMs * 0.65)),
              )
            : remainingMs;

        try {
          const refineConfig: any = {
            systemInstruction: SPO_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
          };
          if (modelName === "gemini-4-hydrogen") {
            refineConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
          }
          response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config: refineConfig,
            }),
            perAttemptMs,
            `Gemini refine (${modelName})`,
          );
          if (response && response.text) {
            modelUsed = modelName;
            break;
          }
        } catch (err: any) {
          lastRefineError = err;
          console.warn(
            `Refine model ${modelName} error: ${err.message}. Trying next candidate...`,
          );
        }
      }

      if (!response || !response.text) {
        throw (
          lastRefineError ||
          new Error("Tidak ada model refine Gemini yang merespons")
        );
      }

      const parsedJson = normalizeRefinedShape(
        extractJsonFromModelText(response.text),
      );
      return { value: parsedJson, modelUsed };
    }

    const compatPrompt = `${prompt}\n\nKembalikan HANYA JSON valid tanpa teks tambahan.`;
    const compatResult = await requestCompatibleProviderJson(
      provider,
      SPO_SYSTEM_INSTRUCTION,
      compatPrompt,
      budgetMs,
    );
    return {
      value: normalizeRefinedShape(compatResult.parsedJson),
      modelUsed: compatResult.modelUsed,
    };
  });

  if (outcome.ok) {
    return res.json({
      success: true,
      refinedContent: outcome.value,
      source: outcome.provider,
      modelUsed: outcome.modelUsed,
      fallbackUsed: outcome.fallbackUsed,
      notice: outcome.fallbackUsed
        ? outcome.notice
        : `Bagian disempurnakan dengan ${PROVIDER_LABELS[outcome.provider]} (${outcome.modelUsed}).`,
    });
  }

  if (outcome.configured.length === 0) {
    return res.status(500).json({
      success: false,
      error:
        "Belum ada API Key AI yang terpasang (GEMINI_API_KEY, GROQ_API_KEY, MISTRAL_API_KEY, atau OPENROUTER_API_KEY).",
    });
  }

  const lastFailure = outcome.failures[outcome.failures.length - 1];
  return res.status(503).json({
    success: false,
    error: outcome.failures.map((f) => f.notice).join(" "),
    details: lastFailure?.detail || "",
  });
});

// Catch unmatched /api/* routes with JSON 404 so Vite SPA middleware never returns HTML for API paths
apiApp.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint API tidak ditemukan" });
});

export default apiApp;
