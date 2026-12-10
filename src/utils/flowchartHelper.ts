import {
  FlowchartModel,
  FlowNode,
  FlowNodeType,
  FlowLane,
  FlowConnection,
  FlowPoint,
  SpoDocument,
} from "../types/spo.js";

export interface SymbolDefinition {
  type: FlowNodeType;
  label: string;
  nameIndo: string;
  description: string;
  badgeColor: string;
}

export const SYMBOL_DEFINITIONS: Record<FlowNodeType, SymbolDefinition> = {
  terminator: {
    type: "terminator",
    label: "Terminator (Oval)",
    nameIndo: "Mulai / Selesai (Start / End)",
    description:
      "Menandai titik awal (Start) atau akhir (End/Arsip) dari alur prosedur.",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  start: {
    type: "start",
    label: "Start Event (Lingkaran)",
    nameIndo: "Titik Awal (Start Event)",
    description: "Titik awal alur pelayanan pasien atau pemicu proses.",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  end: {
    type: "end",
    label: "End Event (Lingkaran Tebal)",
    nameIndo: "Titik Akhir (End Event)",
    description: "Titik penyelesaian akhir alur prosedur pelayanan.",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-300",
  },
  process: {
    type: "process",
    label: "Task (Kotak Persegi)",
    nameIndo: "Aktivitas / Tindakan Medis",
    description:
      "Aktivitas kerja fisik, tindakan klinis, atau pemrosesan administrasi.",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-300",
  },
  decision: {
    type: "decision",
    label: "Gateway / Decision (Diamond)",
    nameIndo: "Keputusan / Evaluasi (Diamond)",
    description:
      "Pengecekan syarat, kriteria kelayakan, atau status dengan cabang Ya & Tidak.",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
  },
  gateway: {
    type: "gateway",
    label: "Gateway BPMN (Diamond)",
    nameIndo: "Percabangan Alur (Gateway)",
    description: "Percabangan logika keputusan paralel atau eksklusif (XOR).",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
  },
  document: {
    type: "document",
    label: "Document (Dokumen Berkas)",
    nameIndo: "Formulir / Dokumen / Resep",
    description:
      "Pencetakan formulir, berkas fisik, lembar SEP, atau rekam medis tertulis.",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-300",
  },
  data: {
    type: "data",
    label: "Data I/O (Jajar Genjang)",
    nameIndo: "Input / Output Data SIMRS",
    description:
      "Penginputan data digital, penarikan riwayat, atau bridging sistem.",
    badgeColor: "bg-sky-100 text-sky-800 border-sky-300",
  },
  datastore: {
    type: "datastore",
    label: "Data Store (Silinder Database)",
    nameIndo: "Database / SIMRS Server",
    description:
      "Penyimpanan terpusat database SIMRS, RME, atau arsip rekam medis.",
    badgeColor: "bg-cyan-100 text-cyan-800 border-cyan-300",
  },
  connector: {
    type: "connector",
    label: "Connector (Lingkaran Kecil)",
    nameIndo: "Konektor Alur (Penghubung)",
    description:
      "Titik temu alur atau perpindahan halaman tanpa memutus kontinuitas.",
    badgeColor: "bg-slate-100 text-slate-800 border-slate-300",
  },
  subprocess: {
    type: "subprocess",
    label: "Subprocess (Prosedur Teknis)",
    nameIndo: "Sub-Prosedur / SPO Khusus",
    description:
      "Prosedur pendukung atau tindakan terpisah yang memiliki rincian teknis sendiri.",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-300",
  },
};

export const LANE_PALETTES = [
  { bgColor: "#dcfce7", color: "#166534", name: "Pelaksana / Medis (Hijau)" },
  { bgColor: "#fef9c3", color: "#854d0e", name: "Sistem / SIMRS (Kuning)" },
  { bgColor: "#dbeafe", color: "#1e40af", name: "Pasien / Pemohon (Biru)" },
  {
    bgColor: "#f3e8ff",
    color: "#6b21a8",
    name: "Farmasi / Laboratorium (Ungu)",
  },
  {
    bgColor: "#ffedd5",
    color: "#9a3412",
    name: "Dokter DPJP / Medis Khusus (Oranye)",
  },
  {
    bgColor: "#ccfbf1",
    color: "#115e59",
    name: "Penunjang Medis / Radiologi (Toska)",
  },
  {
    bgColor: "#ffe4e6",
    color: "#9f1239",
    name: "IGD / Casemix / Manajemen (Merah Muda)",
  },
];

export function getFlowchartCanvasWidth(
  laneCountOrModel?: number | Partial<FlowchartModel>,
): number {
  if (typeof laneCountOrModel === "object" && laneCountOrModel !== null) {
    if (laneCountOrModel.canvasWidth && laneCountOrModel.canvasWidth >= 700) {
      return laneCountOrModel.canvasWidth;
    }
    const count = laneCountOrModel.lanes?.length || 3;
    return Math.max(920, count * 240);
  }
  const count = typeof laneCountOrModel === "number" ? laneCountOrModel : 3;
  return Math.max(920, count * 240);
}

export const GENERIC_ACTOR_DEFAULTS = {
  admin: "Petugas Pelaksana Tindakan Medis",
  system: "Sistem Informasi SIMRS Terpadu",
  customer: "Pasien dan Keluarga Pemohon",
};

function isGenericActorName(name?: string): boolean {
  const n = (name || "").trim();
  return (
    !n ||
    n === GENERIC_ACTOR_DEFAULTS.admin ||
    n === GENERIC_ACTOR_DEFAULTS.system ||
    n === GENERIC_ACTOR_DEFAULTS.customer
  );
}

const ACTOR_STOPWORDS = new Set([
  "dan",
  "atau",
  "di",
  "ke",
  "dari",
  "pada",
  "oleh",
  "untuk",
  "dengan",
  "yang",
  "serta",
  "unit",
  "tim",
  "petugas",
  "staf",
  "bagian",
  "instalasi",
  "ruang",
  "pelaksana",
]);

const DISTINCT_ROLE_PATTERNS: { key: string; regex: RegExp }[] = [
  { key: "dokter", regex: /\b(dokter|dpjp|spesialis|dr\.?)\b/i },
  { key: "perawat", regex: /\b(perawat|ppja|ners)\b/i },
  { key: "bidan", regex: /\bbidan\b/i },
  { key: "apoteker", regex: /\b(apoteker|farmasi|ttk|asisten apoteker)\b/i },
  {
    key: "pasien",
    regex: /\b(pasien|keluarga|pemohon|pengunjung|saksi|penemu)\b/i,
  },
  { key: "simrs", regex: /\b(simrs|sistem|rme|v-claim|vclaim|apm)\b/i },
  { key: "kasir", regex: /\b(kasir|billing|pembayaran)\b/i },
  { key: "coder", regex: /\b(coder|koder|casemix|verifikator)\b/i },
  { key: "analis", regex: /\b(analis|laboratorium|lab)\b/i },
  { key: "radiografer", regex: /\b(radiografer|radiologi)\b/i },
  { key: "terapis", regex: /\b(terapis|fisioterapis|rehab)\b/i },
  { key: "loket", regex: /\b(loket|pendaftaran|admisi|tpprj|tppgd)\b/i },
  { key: "pramuhusada", regex: /\bpramuhusada\b/i },
  { key: "rekam_medis", regex: /\brekam medis\b/i },
  { key: "keuangan", regex: /\b(keuangan|akuntansi)\b/i },
  { key: "manajer", regex: /\b(manajer|direktur|kepala|ka\.)\b/i },
  { key: "teknisi", regex: /\b(teknisi|ipsrs|elektromedik)\b/i },
  { key: "sanitasi", regex: /\b(sanitasi|kesling)\b/i },
  { key: "gizi", regex: /\b(gizi|dietisien|tata boga)\b/i },
  { key: "ppi", regex: /\b(ppi|k3|cssd)\b/i },
  { key: "pengirim", regex: /\bpengirim\b/i },
  { key: "penerima", regex: /\bpenerima\b/i },
  { key: "pj_shift", regex: /\bpj\s*shift\b/i },
  { key: "helper", regex: /\bhelper\b/i },
  { key: "pendamping", regex: /\bpendamping\b/i },
];

function cleanActorText(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractActorRoleKeys(text: string): Set<string> {
  const keys = new Set<string>();
  for (const r of DISTINCT_ROLE_PATTERNS) {
    if (r.regex.test(text)) keys.add(r.key);
  }
  return keys;
}

function getMeaningfulActorTokens(text: string): string[] {
  return cleanActorText(text)
    .split(/[\s/,&-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !ACTOR_STOPWORDS.has(t));
}

function findMatchingLaneIndex(
  candidateRaw: string,
  existingLanes: FlowLane[],
): number {
  const candNorm = cleanActorText(candidateRaw);
  if (!candNorm) return -1;

  const candSegments = candNorm
    .split(/[\/,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
  const candRoles = extractActorRoleKeys(candNorm);
  const candTokens = getMeaningfulActorTokens(candNorm);

  for (let i = 0; i < existingLanes.length; i++) {
    const laneNorm = cleanActorText(existingLanes[i].name);
    if (!laneNorm) continue;

    // 1. Exact normalized match
    if (candNorm === laneNorm) return i;

    // 2. Primary slash/comma segment match (e.g. "Petugas Loket Pendaftaran / Operator APM" vs "Petugas Loket Pendaftaran")
    const laneSegments = laneNorm
      .split(/[\/,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 4);
    if (
      candSegments.some((cs) => laneSegments.includes(cs)) &&
      (candRoles.size === 0 ||
        laneRolesSubsetEqual(candRoles, extractActorRoleKeys(laneNorm)))
    ) {
      return i;
    }

    // 3. Safe token subset match when role markers match (no extra distinct role introduced)
    const laneRoles = extractActorRoleKeys(laneNorm);
    const laneTokens = getMeaningfulActorTokens(laneNorm);
    if (candTokens.length > 0 && laneTokens.length > 0) {
      const rolesMatch =
        candRoles.size === laneRoles.size &&
        [...candRoles].every((r) => laneRoles.has(r));
      if (rolesMatch) {
        const candInLane = candTokens.every((t) => laneTokens.includes(t));
        const laneInCand = laneTokens.every((t) => candTokens.includes(t));
        if (candInLane || laneInCand) return i;
      }
    }
  }

  return -1;
}

function laneRolesSubsetEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size === b.size) return [...a].every((x) => b.has(x));
  const smaller = a.size < b.size ? a : b;
  const larger = a.size < b.size ? b : a;
  return smaller.size > 0 && [...smaller].every((x) => larger.has(x));
}

function inferActorLabelWhenMissing(
  proc: Partial<{ judulTahapan: string; langkah: string[]; pelaksana: string }>,
  spo: Partial<SpoDocument>,
  idx: number,
): string {
  const raw = (proc.pelaksana || "").trim();
  if (raw && !/^petugas terkait$/i.test(raw)) {
    return formatTahapanTitle(raw);
  }
  const combined =
    `${proc.judulTahapan || ""} ${(proc.langkah || []).join(" ")}`.toLowerCase();
  if (
    /\b(pasien|keluarga)\b/.test(combined) &&
    /^(pasien|keluarga)/i.test((proc.langkah?.[0] || "").trim())
  ) {
    return "Pasien dan Keluarga";
  }
  if (/\b(dokter|dpjp)\b/.test(combined)) return "Dokter DPJP";
  if (/\bperawat\b/.test(combined)) return "Perawat Pelaksana";
  if (/\b(apoteker|farmasi)\b/.test(combined)) return "Petugas Farmasi";
  const tjUnits = Array.isArray(spo.tanggungJawabUnit)
    ? spo.tanggungJawabUnit
    : [];
  if (tjUnits[idx]?.unit) return tjUnits[idx].unit.trim();
  if (tjUnits[0]?.unit) return tjUnits[0].unit.trim();
  return raw || "Petugas Pelaksana";
}

/**
 * Extracts exact 1..N swimlane columns from D.1 spo.prosedur[].pelaksana
 * so 1 actor = 1 column, 2 actors = 2 columns, 3 actors = 3 columns, etc.
 */
function buildDynamicLanesFromProsedur(spo: Partial<SpoDocument>): {
  lanes: FlowLane[];
  stageLaneIds: string[];
} {
  const prosedur = Array.isArray(spo.prosedur) ? spo.prosedur : [];
  const lanes: FlowLane[] = [];
  const stageLaneIds: string[] = [];

  prosedur.forEach((proc, idx) => {
    const actorLabel = inferActorLabelWhenMissing(proc, spo, idx);
    const matchIdx = findMatchingLaneIndex(actorLabel, lanes);

    if (matchIdx >= 0) {
      stageLaneIds.push(lanes[matchIdx].id);
    } else {
      const laneIdx = lanes.length;
      const palette = LANE_PALETTES[laneIdx % LANE_PALETTES.length];
      const laneId = `actor-${laneIdx + 1}`;
      lanes.push({
        id: laneId,
        name: actorLabel,
        bgColor: palette.bgColor,
        color: palette.color,
      });
      stageLaneIds.push(laneId);
    }
  });

  return { lanes, stageLaneIds };
}

/**
 * Determine specific actor names without slashes ('/') based on Gemini aktorFlowchart,
 * SPO prosedur.pelaksana, tanggungJawabUnit, and title/domain context.
 */
export function getDefaultActors(spo: Partial<SpoDocument>): {
  admin: string;
  system: string;
  customer: string;
} {
  if (Array.isArray(spo.prosedur) && spo.prosedur.length > 0) {
    const { lanes } = buildDynamicLanesFromProsedur(spo);
    if (lanes.length > 0) {
      return {
        admin: lanes[0].name,
        system: lanes[1]?.name || lanes[0].name,
        customer: lanes[lanes.length - 1]?.name || lanes[0].name,
      };
    }
  }

  // 1. Direct AI-generated actors when present and non-generic
  const aiActors = (spo as any).aktorFlowchart || spo.flowchartModel?.actors;
  if (
    aiActors &&
    !isGenericActorName(aiActors.admin) &&
    !isGenericActorName(aiActors.system) &&
    !isGenericActorName(aiActors.customer)
  ) {
    return {
      admin: String(aiActors.admin).trim(),
      system: String(aiActors.system).trim(),
      customer: String(aiActors.customer).trim(),
    };
  }

  const title = (spo.judulSpo || "").toLowerCase();
  const unitText = (
    Array.isArray(spo.tanggungJawabUnit) ? spo.tanggungJawabUnit : []
  )
    .map((u) => u?.unit || "")
    .join(" ")
    .toLowerCase();
  const rawUnitList = spo.pengertian?.ruangLingkup?.unitList;
  const scopeText = (Array.isArray(rawUnitList) ? rawUnitList : [])
    .join(" ")
    .toLowerCase();
  const combined = `${title} ${unitText} ${scopeText}`;

  const matchDomainActors = (text: string) => {
    if (
      /\bigd\b/.test(text) ||
      text.includes("triase") ||
      text.includes("gawat darurat")
    ) {
      return {
        admin: "Dokter dan Perawat IGD",
        system: "Sistem Informasi SIMRS IGD",
        customer: "Pasien Gawat Darurat dan Keluarga",
      };
    }
    if (
      text.includes("farmasi") ||
      /\bobat\b/.test(text) ||
      text.includes("resep") ||
      /\blasa\b/.test(text)
    ) {
      return {
        admin: "Apoteker dan Asisten Farmasi",
        system: "Sistem E-Prescription SIMRS",
        customer: "Pasien dan Unit Perawatan",
      };
    }
    if (
      text.includes("code blue") ||
      text.includes("henti jantung") ||
      text.includes("resusitasi")
    ) {
      return {
        admin: "Tim Medis Resusitasi Code Blue",
        system: "Sentral Paging dan Alarm 118",
        customer: "Saksi dan Penemu Pasien",
      };
    }
    if (
      text.includes("admisi") ||
      /\bsep\b/.test(text) ||
      text.includes("tpprj") ||
      text.includes("pendaftaran")
    ) {
      return {
        admin: "Petugas Loket Pendaftaran dan Admisi",
        system: "Sistem Bridging V-Claim SIMRS",
        customer: "Pasien dan Keluarga Pemohon",
      };
    }
    if (
      text.includes("bedah") ||
      /\b(operasi|pembedahan|kamar operasi|ibs)\b/.test(text) ||
      text.includes("anestesi")
    ) {
      return {
        admin: "Dokter Bedah dan Tim Kamar Operasi",
        system: "Sistem Jadwal Operasi dan RME IBS",
        customer: "Pasien Pra dan Pasca Operasi",
      };
    }
    if (
      text.includes("rehabilitasi") ||
      text.includes("fisioterapi") ||
      /\btlb\b/.test(text) ||
      /\bklaim\b/.test(text)
    ) {
      return {
        admin: "Petugas Loket dan Tim Casemix",
        system: "Sistem Informasi SIMRS NUHA V3",
        customer: "Pasien Rehabilitasi Medik",
      };
    }
    if (
      text.includes("radiologi") ||
      text.includes("rontgen") ||
      text.includes("ct scan") ||
      /\busg\b/.test(text) ||
      text.includes("radiografer")
    ) {
      return {
        admin: "Dokter Radiologi dan Radiografer",
        system: "Sistem RIS dan PACS Radiologi",
        customer: "Pasien dan Dokter Pengirim",
      };
    }
    if (
      text.includes("laboratorium") ||
      /\bdarah\b/.test(text) ||
      text.includes("spesimen") ||
      text.includes("transfusi")
    ) {
      return {
        admin: "Analis Medis dan Petugas Lab",
        system: "Sistem LIS Laboratorium SIMRS",
        customer: "Pasien dan Unit Pengirim Sampel",
      };
    }
    if (
      /\bgizi\b/.test(text) ||
      text.includes("nutrisi") ||
      /\bdiet\b/.test(text) ||
      text.includes("makanan")
    ) {
      return {
        admin: "Ahli Gizi dan Petugas Tata Boga",
        system: "Modul Asuhan Gizi SIMRS",
        customer: "Pasien Rawat Inap",
      };
    }
    if (
      text.includes("rekam medis") ||
      text.includes("koding") ||
      text.includes("arsip rm")
    ) {
      return {
        admin: "Petugas Perekam Medis dan Koder",
        system: "Sistem Rekam Medis Elektronik",
        customer: "Unit Pelayanan dan Pasien",
      };
    }
    if (
      text.includes("hemodialisa") ||
      text.includes("cuci darah") ||
      /\bhd\b/.test(text)
    ) {
      return {
        admin: "Dokter dan Perawat Hemodialisa",
        system: "Mesin Dialisis dan RME Hemodialisa",
        customer: "Pasien Gagal Ginjal",
      };
    }
    if (/\b(icu|iccu|nicu|picu)\b/.test(text) || text.includes("intensif")) {
      return {
        admin: "Dokter Intensivis dan Perawat ICU",
        system: "Monitor Pasien dan RME ICU",
        customer: "Pasien Kritis dan Keluarga",
      };
    }
    if (
      text.includes("ponek") ||
      text.includes("kebidanan") ||
      text.includes("persalinan") ||
      text.includes("nifas") ||
      /\bvk\b/.test(text)
    ) {
      return {
        admin: "Dokter Obgin dan Bidan Pelaksana",
        system: "Sistem RME Kebidanan dan Maternal",
        customer: "Ibu Hamil atau Bersalin dan Bayi",
      };
    }
    if (
      text.includes("kasir") ||
      text.includes("pembayaran") ||
      text.includes("billing") ||
      text.includes("keuangan")
    ) {
      return {
        admin: "Petugas Kasir dan Verifikator Biaya",
        system: "Sistem Billing Terintegrasi SIMRS",
        customer: "Pasien dan Penjamin Biaya",
      };
    }
    if (
      text.includes("ipsrs") ||
      text.includes("kalibrasi") ||
      text.includes("pemeliharaan") ||
      text.includes("sarana") ||
      text.includes("prasarana")
    ) {
      return {
        admin: "Teknisi IPSRS dan Elektromedik",
        system: "Sistem Inventaris dan Log Alat RS",
        customer: "Unit Pengguna Fasilitas Alat",
      };
    }
    if (
      text.includes("limbah") ||
      text.includes("sanitasi") ||
      text.includes("kesling") ||
      /\bb3\b/.test(text)
    ) {
      return {
        admin: "Petugas Sanitasi dan Kesling",
        system: "Sistem Pencatatan Manifest Limbah B3",
        customer: "Unit Penghasil Limbah Medis",
      };
    }
    if (
      /\bppi\b/.test(text) ||
      text.includes("infeksi") ||
      text.includes("sterilisasi") ||
      text.includes("cssd") ||
      text.includes("cuci tangan")
    ) {
      return {
        admin: "Tim PPI dan Petugas Klinis",
        system: "Sistem Monitoring Mutu PPI",
        customer: "Pasien dan Seluruh Staf Unit",
      };
    }
    if (
      text.includes("rawat jalan") ||
      text.includes("poliklinik") ||
      /\bpoli\b/.test(text)
    ) {
      return {
        admin: "Dokter DPJP dan Perawat Poliklinik",
        system: "Sistem Antrean dan RME Poliklinik",
        customer: "Pasien Rawat Jalan",
      };
    }
    if (
      text.includes("rawat inap") ||
      text.includes("bangsal") ||
      text.includes("ruang perawatan")
    ) {
      return {
        admin: "Dokter DPJP dan Perawat PPJA",
        system: "Sistem RME dan CPPT Rawat Inap",
        customer: "Pasien Rawat Inap dan Keluarga",
      };
    }
    return null;
  };

  const titleMatch = matchDomainActors(title);
  if (titleMatch) return titleMatch;

  const combinedMatch = matchDomainActors(combined);
  if (combinedMatch) return combinedMatch;

  // 3. Dynamic extraction from spo.prosedur[].pelaksana & tanggungJawabUnit & title
  const rawProsedur = Array.isArray(spo.prosedur) ? spo.prosedur : [];
  const pelaksanaList = rawProsedur
    .flatMap((p) => String(p?.pelaksana || "").split(/[,&/]|\bdan\b/i))
    .map((s) => s.trim())
    .filter(
      (s) => s.length >= 4 && !/^(simrs|sistem|rme|v-claim|vclaim)$/i.test(s),
    );

  const clinicalActors = pelaksanaList.filter(
    (s) => !/(pasien|keluarga|pemohon|sistem|simrs|rme)/i.test(s),
  );
  const customerActors = pelaksanaList.filter((s) =>
    /(pasien|keluarga|pemohon|unit asal|pengirim|pengunjung)/i.test(s),
  );
  const rawTjUnit = Array.isArray(spo.tanggungJawabUnit)
    ? spo.tanggungJawabUnit
    : [];
  const firstUnit = rawTjUnit
    .map((u) => u?.unit?.trim())
    .find((u) => u && !/(mutu|pimpinan|manajemen risiko|direksi)/i.test(u));

  const cleanTopic = (spo.judulSpo || "")
    .replace(
      /^(SPO|SOP|STANDAR PROSEDUR OPERASIONAL|PROSEDUR|TATA CARA)\s+/i,
      "",
    )
    .trim();
  const shortTopic = cleanTopic
    ? cleanTopic
        .split(/\s+/)
        .slice(0, 4)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ")
    : "Layanan Operasional";

  const derivedAdmin =
    clinicalActors.length >= 2 && clinicalActors[0] !== clinicalActors[1]
      ? `${clinicalActors[0]} dan ${clinicalActors[1]}`
      : clinicalActors[0] || firstUnit || `Pelaksana ${shortTopic}`;

  const derivedSystem = firstUnit
    ? `Sistem Informasi dan Dokumentasi ${firstUnit}`
    : `Sistem Informasi Operasional ${shortTopic}`;

  const derivedCustomer =
    customerActors[0] ||
    (combined.includes("pasien")
      ? "Pasien dan Keluarga"
      : `Pemohon Layanan ${shortTopic}`);

  return {
    admin: derivedAdmin,
    system: derivedSystem,
    customer: derivedCustomer,
  };
}

const PRESERVED_ACRONYMS = new Set([
  "IGD",
  "SIMRS",
  "RME",
  "DPJP",
  "ICU",
  "ICCU",
  "NICU",
  "PICU",
  "HCU",
  "IBS",
  "SPO",
  "SOP",
  "SEP",
  "BPJS",
  "JKN",
  "TLB",
  "ESI",
  "ATS",
  "APM",
  "KFR",
  "TTK",
  "BHD",
  "ACLS",
  "ROSC",
  "LASA",
  "HAM",
  "NORUM",
  "CT",
  "USG",
  "MRI",
  "ECG",
  "EKG",
  "B3",
  "IPSRS",
  "CSSD",
  "PPI",
  "VK",
  "HD",
  "TPPRJ",
  "TPPGD",
  "SDM",
  "OK",
  "K3RS",
  "CPPT",
  "KTD",
  "KNC",
  "IKP",
  "LIS",
  "RIS",
  "PACS",
  "TLB",
  "VPK",
  "SPI",
  "SMI",
  "ETT",
  "GCS",
  "EWS",
  "BTCLS",
  "RS",
]);

function formatTahapanTitle(rawTitle: string): string {
  const cleaned = (rawTitle || "").trim();
  if (!cleaned) return "";
  // Check if predominantly uppercase
  const letters = cleaned.replace(/[^a-zA-Z]/g, "");
  const upperCount = (cleaned.match(/[A-Z]/g) || []).length;
  const isAllCaps = letters.length > 3 && upperCount / letters.length > 0.75;
  if (!isAllCaps) return cleaned;

  return cleaned
    .split(/\s+/)
    .map((word, idx) => {
      const bare = word.replace(/^[(["']+|[\])"',.:;!?]+$/g, "");
      const upperBare = bare.toUpperCase();
      if (PRESERVED_ACRONYMS.has(upperBare) || /^SP\.[A-Z]+$/i.test(bare)) {
        return word.toUpperCase();
      }
      const lower = word.toLowerCase();
      if (
        idx > 0 &&
        [
          "dan",
          "atau",
          "di",
          "ke",
          "dari",
          "pada",
          "oleh",
          "untuk",
          "dengan",
          "yang",
          "serta",
        ].includes(lower)
      ) {
        return lower;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function buildProsedurNodeLabel(
  noProses?: string,
  judulTahapan?: string,
): string {
  const formattedTitle = formatTahapanTitle(judulTahapan || "");
  const no = (noProses || "").trim();
  if (!no) return formattedTitle || "Tahapan Prosedur";
  if (
    formattedTitle.startsWith(`${no}.`) ||
    formattedTitle.startsWith(`${no} `)
  )
    return formattedTitle;
  return `${no}. ${formattedTitle}`.trim();
}

function detectNodeTypeFromLabel(
  label: string,
  defaultType: FlowNodeType = "process",
): FlowNodeType {
  const lower = (label || "").toLowerCase();
  if (lower.includes("apakah") || lower.includes("?")) {
    return "decision";
  }
  if (
    lower.includes("formulir") ||
    lower.includes("kartu") ||
    lower.includes("surat") ||
    lower.includes("berkas") ||
    lower.includes("resep") ||
    lower.includes("sep") ||
    lower.includes("dokumen") ||
    lower.includes("penanda") ||
    lower.includes("stiker") ||
    lower.includes("cap ") ||
    lower.includes("mencetak") ||
    lower.includes("bukti") ||
    lower.includes("laporan") ||
    lower.includes("resume")
  ) {
    return "document";
  }
  if (
    lower.includes("simrs") ||
    lower.includes("rme") ||
    lower.includes("database") ||
    lower.includes("bridging") ||
    lower.includes("v-claim") ||
    lower.includes("vclaim") ||
    lower.includes("sistem") ||
    lower.includes("registrasi") ||
    lower.includes("menu ") ||
    lower.includes("entri") ||
    lower.includes("input")
  ) {
    return "datastore";
  }
  return defaultType;
}

function detectLaneFromText(
  pelaksanaText: string,
  judulTahapanText: string = "",
  actors?: { admin: string; system: string; customer: string },
  fallbackLane: "admin" | "system" | "customer" = "admin",
  langkahText: string = "",
): "admin" | "system" | "customer" {
  const pelaksana = (pelaksanaText || "").toLowerCase();
  const tahapan = (judulTahapanText || "").toLowerCase();
  const combinedStep = `${tahapan} ${(langkahText || "").toLowerCase()}`;

  // 1. Check explicit customer/patient actor in pelaksana
  if (
    pelaksana.includes("pasien") ||
    pelaksana.includes("keluarga") ||
    pelaksana.includes("saksi") ||
    pelaksana.includes("penemu") ||
    pelaksana.includes("pemohon") ||
    pelaksana.includes("korban") ||
    pelaksana.includes("ibu hamil") ||
    pelaksana.includes("unit asal") ||
    pelaksana.includes("unit pengirim")
  ) {
    return "customer";
  }

  // 2. Human staff in pelaksana takes priority over mixed tags like "Petugas Loket / Operator APM"
  const hasHumanStaff =
    pelaksana.includes("dokter") ||
    pelaksana.includes("dpjp") ||
    pelaksana.includes("perawat") ||
    pelaksana.includes("apoteker") ||
    pelaksana.includes("ttk") ||
    pelaksana.includes("analis") ||
    pelaksana.includes("radiografer") ||
    pelaksana.includes("bidan") ||
    pelaksana.includes("terapis") ||
    pelaksana.includes("petugas") ||
    pelaksana.includes("coder") ||
    pelaksana.includes("verifikator") ||
    pelaksana.includes("teknisi") ||
    pelaksana.includes("ahli gizi") ||
    pelaksana.includes("tim ");

  if (
    !hasHumanStaff &&
    (pelaksana.includes("simrs") ||
      pelaksana.includes("sistem") ||
      pelaksana.includes("operator") ||
      pelaksana.includes("apm") ||
      pelaksana.includes("paging") ||
      pelaksana.includes("sentral") ||
      pelaksana.includes("bridging") ||
      pelaksana.includes("v-claim") ||
      pelaksana.includes("vclaim") ||
      pelaksana.includes("rme") ||
      pelaksana.includes("lis") ||
      pelaksana.includes("ris") ||
      pelaksana.includes("pacs"))
  ) {
    return "system";
  }

  // If stage title itself clearly centers on digital SIMRS/RME/bridging system workflow
  if (
    tahapan.includes("simrs") ||
    tahapan.includes("rme") ||
    tahapan.includes("rekam medis elektronik") ||
    tahapan.includes("cppt") ||
    tahapan.includes("bridging") ||
    tahapan.includes("v-claim") ||
    tahapan.includes("e-resep") ||
    tahapan.includes("e-prescription") ||
    tahapan.includes("sistem informasi") ||
    tahapan.includes("aktivasi sistem") ||
    tahapan.includes("input data") ||
    tahapan.includes("entri data") ||
    tahapan.includes("dokumentasi elektronik") ||
    combinedStep.includes("otomatis simrs") ||
    combinedStep.includes("bridging v-claim") ||
    combinedStep.includes("input ke simrs") ||
    combinedStep.includes("entri ke rme")
  ) {
    return "system";
  }

  if (hasHumanStaff) {
    return "admin";
  }

  // 3. Compare against dynamic actor lane names when pelaksana uses custom phrasing
  if (actors) {
    const scoreOverlap = (laneLabel: string) => {
      const tokens = laneLabel
        .toLowerCase()
        .split(/\s+/)
        .filter(
          (w) =>
            w.length >= 4 &&
            ![
              "dan",
              "atau",
              "unit",
              "pelaksana",
              "sistem",
              "informasi",
            ].includes(w),
        );
      return tokens.reduce(
        (acc, tok) => acc + (pelaksana.includes(tok) ? 1 : 0),
        0,
      );
    };
    const sysScore = scoreOverlap(actors.system);
    const custScore = scoreOverlap(actors.customer);
    const adminScore = scoreOverlap(actors.admin);
    if (sysScore > adminScore && sysScore > custScore) return "system";
    if (custScore > adminScore && custScore > sysScore) return "customer";
    if (adminScore > 0) return "admin";
  }

  // 4. Fallback cues from judulTahapan / langkah when pelaksana is empty/generic
  if (
    combinedStep.includes("simrs") ||
    combinedStep.includes("rme") ||
    combinedStep.includes("bridging") ||
    combinedStep.includes("sistem")
  ) {
    return "system";
  }

  return fallbackLane;
}

function findAlignedDecisionForStage(
  proc: Partial<{ noProses: string; judulTahapan: string; langkah: string[] }>,
  idx: number,
  totalProcs: number,
  alurFlowchart: SpoDocument["alurFlowchart"],
  usedDecisionIndices: Set<number>,
): string | null {
  if (idx >= totalProcs - 1) return null;

  const noProses = (proc.noProses || "").trim();
  const procText =
    `${proc.judulTahapan || ""} ${(proc.langkah || []).join(" ")}`.toLowerCase();

  // Check if Gemini alurFlowchart has a decision matching this stage
  if (Array.isArray(alurFlowchart) && alurFlowchart.length > 0) {
    for (let aIdx = 0; aIdx < alurFlowchart.length; aIdx++) {
      if (usedDecisionIndices.has(aIdx)) continue;
      const item = alurFlowchart[aIdx] as any;
      if (item?.tipe !== "decision") continue;

      // Exact noProses match if provided by schema
      if (
        noProses &&
        item.noProsesTerkait &&
        String(item.noProsesTerkait).trim() === noProses
      ) {
        usedDecisionIndices.add(aIdx);
        return item.label;
      }

      // Keyword overlap with this stage's judulTahapan
      const stageWords = (proc.judulTahapan || "")
        .toLowerCase()
        .split(/\s+/)
        .filter(
          (w) =>
            w.length >= 5 &&
            ![
              "tahapan",
              "proses",
              "pasien",
              "petugas",
              "dengan",
              "secara",
            ].includes(w),
        );
      const decLower = (item.label || "").toLowerCase();
      if (stageWords.some((w) => decLower.includes(w))) {
        usedDecisionIndices.add(aIdx);
        return item.label;
      }
    }
  }

  // Heuristic check directly from D.1 stage title & steps
  const hasBranchCue =
    procText.includes("skrining") ||
    procText.includes("validasi") ||
    procText.includes("kelayakan") ||
    procText.includes("verifikasi") ||
    procText.includes("evaluasi") ||
    procText.includes("analisis irama") ||
    procText.includes("jika ") ||
    procText.includes("bila ") ||
    procText.includes("apabila ");

  if (!hasBranchCue) return null;

  const shortTitle = formatTahapanTitle(proc.judulTahapan || "")
    .split(/\s+/)
    .slice(0, 4)
    .join(" ");
  return shortTitle
    ? `Apakah Hasil ${shortTitle} Sesuai Standar?`
    : "Apakah Persyaratan & Kondisi Sesuai Standar?";
}

/**
 * Builds a domain-accurate FlowchartModel strictly synchronized 1-to-1 with the SPO document's
 * D.1 prosedur table (same stage numbers, titles, chronological order, and pelaksana swimlanes).
 */
export function buildFlowchartModelFromSpo(
  spo: Partial<SpoDocument>,
): FlowchartModel {
  const nodes: FlowNode[] = [];
  const connections: FlowConnection[] = [];

  // Primary 1-to-1 Sync from D.1 spo.prosedur (exact 1..N actor columns + 1 node per stage + aligned decision nodes)
  if (Array.isArray(spo.prosedur) && spo.prosedur.length > 0) {
    const { lanes, stageLaneIds } = buildDynamicLanesFromProsedur(spo);
    const actors: FlowchartModel["actors"] = {
      admin: lanes[0]?.name || "Pelaksana Utama",
      system: lanes[1]?.name || lanes[0]?.name || "Pelaksana Utama",
      customer:
        lanes[lanes.length - 1]?.name || lanes[0]?.name || "Pelaksana Utama",
    };
    lanes.forEach((l) => {
      actors[l.id] = l.name;
    });

    const leftMostLane = lanes[0]?.id || "actor-1";

    nodes.push({
      id: "node-start",
      lane: leftMostLane,
      type: "terminator",
      label: "Mulai Prosedur",
    });

    const usedDecisionIndices = new Set<number>();
    let decisionCount = 0;

    spo.prosedur.forEach((proc, idx) => {
      const stageNo = (proc.noProses || String(idx + 1)).trim();
      const stageLaneId = stageLaneIds[idx] || leftMostLane;
      const stageNodeId = `node-proc-${idx + 1}`;
      const detectedType = detectNodeTypeFromLabel(
        proc.judulTahapan,
        idx === 0 ? "document" : "process",
      );

      nodes.push({
        id: stageNodeId,
        lane: stageLaneId,
        type: detectedType,
        label: buildProsedurNodeLabel(stageNo, proc.judulTahapan),
      });

      // Insert aligned decision node right after conditional/verification stages (max 2 for clean readability)
      if (decisionCount < 2) {
        const decisionLabel = findAlignedDecisionForStage(
          proc,
          idx,
          spo.prosedur!.length,
          spo.alurFlowchart,
          usedDecisionIndices,
        );
        if (decisionLabel) {
          decisionCount++;
          nodes.push({
            id: `node-dec-${idx + 1}`,
            lane: stageLaneId,
            type: "decision",
            label: decisionLabel,
            fontSize: 9.5,
            // Track stage start for loop-back reference via temporary property handled below
            subLabel: stageNodeId,
          });
        }
      }
    });

    // Start in left lane -> End also in left lane as requested
    nodes.push({
      id: "node-end",
      lane: leftMostLane,
      type: "end",
      label: "Selesai Prosedur",
    });

    for (let i = 0; i < nodes.length - 1; i++) {
      const curr = nodes[i];
      const next = nodes[i + 1];
      if (curr.type === "decision") {
        curr.targetYesId = next.id;
        curr.labelYes = "Ya";
        connections.push({
          id: `conn-${curr.id}-${next.id}-yes`,
          sourceId: curr.id,
          targetId: next.id,
          label: "Ya",
          sourceHandle: "bottom",
          targetHandle: "top",
        });
        const loopBackId =
          curr.subLabel && nodes.some((n) => n.id === curr.subLabel)
            ? curr.subLabel
            : i > 1
              ? nodes[i - 1].id
              : undefined;
        curr.subLabel = undefined;
        if (loopBackId) {
          const decLaneIdx = lanes.findIndex((l) => l.id === curr.lane);
          const routeLeft = lanes.length > 1 && decLaneIdx === lanes.length - 1;
          curr.targetNoId = loopBackId;
          curr.labelNo = "Tidak";
          connections.push({
            id: `conn-${curr.id}-${loopBackId}-no`,
            sourceId: curr.id,
            targetId: loopBackId,
            label: "Tidak",
            sourceHandle: routeLeft ? "left" : "right",
            targetHandle: routeLeft ? "left" : "right",
            segmentOffset: 28,
            dashed: true,
          });
        }
      } else {
        curr.subLabel = undefined;
        curr.nextTargetId = next.id;
        connections.push({
          id: `conn-${curr.id}-${next.id}`,
          sourceId: curr.id,
          targetId: next.id,
          label: "",
          sourceHandle: "bottom",
          targetHandle: "top",
        });
      }
    }

    return autoLayoutFlowchart(
      {
        actors,
        lanes,
        nodes,
        connections,
      },
      true,
    );
  }

  const actors = getDefaultActors(spo);
  const existingLanes = spo.flowchartModel?.lanes;
  const lanes =
    existingLanes && existingLanes.length > 0
      ? existingLanes
      : getModelLanes({ actors, nodes: [] });

  const firstAdminLane =
    lanes.find((l) => l.id === "admin")?.id || lanes[0]?.id || "admin";
  const firstSysLane =
    lanes.find((l) => l.id === "system")?.id ||
    lanes[Math.min(1, lanes.length - 1)]?.id ||
    firstAdminLane;
  const firstCustLane =
    lanes.find((l) => l.id === "customer")?.id ||
    lanes[lanes.length - 1]?.id ||
    firstAdminLane;

  const mapLaneKey = (key: "admin" | "system" | "customer") => {
    if (key === "system") return firstSysLane;
    if (key === "customer") return firstCustLane;
    return firstAdminLane;
  };
  const leftMostLane = lanes[0]?.id || firstAdminLane;

  // Fallback when prosedur is empty but alurFlowchart exists
  if (spo.alurFlowchart && spo.alurFlowchart.length >= 3) {
    const rawAlur = spo.alurFlowchart;
    rawAlur.forEach((item, idx) => {
      const id = item.id ? `node-${item.id}` : `node-alur-${idx + 1}`;
      let type: FlowNodeType = "process";
      if (item.tipe === "start") type = "terminator";
      else if (item.tipe === "end") type = "end";
      else if (item.tipe === "decision") type = "decision";
      else type = detectNodeTypeFromLabel(item.label, "process");

      const defaultLaneHint =
        idx === 0 || idx === rawAlur.length - 1
          ? "admin"
          : type === "datastore"
            ? "system"
            : "admin";

      const laneKey =
        idx === 0 || idx === rawAlur.length - 1
          ? "admin"
          : detectLaneFromText("", item.label, actors, defaultLaneHint);

      nodes.push({
        id,
        lane:
          idx === 0 || idx === rawAlur.length - 1
            ? leftMostLane
            : mapLaneKey(laneKey),
        type,
        label: item.label,
      });
    });

    for (let i = 0; i < nodes.length - 1; i++) {
      const curr = nodes[i];
      const next = nodes[i + 1];
      const alurMeta = rawAlur[i];

      if (curr.type === "decision") {
        curr.targetYesId = next.id;
        curr.labelYes = alurMeta?.kondisiYa ? alurMeta.kondisiYa : "Ya";
        connections.push({
          id: `conn-${curr.id}-${next.id}-yes`,
          sourceId: curr.id,
          targetId: next.id,
          label: "Ya",
          sourceHandle: "bottom",
          targetHandle: "top",
        });

        const loopBackTarget = i > 0 ? nodes[i - 1] : undefined;
        if (loopBackTarget && alurMeta?.kondisiTidak) {
          const decLaneIdx = lanes.findIndex((l) => l.id === curr.lane);
          const routeLeft = lanes.length > 1 && decLaneIdx === lanes.length - 1;
          curr.targetNoId = loopBackTarget.id;
          curr.labelNo = "Tidak";
          connections.push({
            id: `conn-${curr.id}-${loopBackTarget.id}-no`,
            sourceId: curr.id,
            targetId: loopBackTarget.id,
            label: "Tidak",
            sourceHandle: routeLeft ? "left" : "right",
            targetHandle: routeLeft ? "left" : "right",
            segmentOffset: 28,
            dashed: true,
          });
        }
      } else {
        curr.nextTargetId = next.id;
        connections.push({
          id: `conn-${curr.id}-${next.id}`,
          sourceId: curr.id,
          targetId: next.id,
          label: "",
          sourceHandle: "bottom",
          targetHandle: "top",
        });
      }
    }

    return autoLayoutFlowchart(
      {
        actors,
        lanes,
        nodes,
        connections,
      },
      true,
    );
  }

  // Empty diagram when SPO has not yet been generated (no dummy boxes or arrows)
  return {
    actors,
    lanes,
    nodes: [],
    connections: [],
    canvasHeight: 640,
    canvasWidth: getFlowchartCanvasWidth(lanes.length),
  };
}

/**
 * Generate an initial neat, structured FlowchartModel from an SPO document
 */
export function generateDefaultFlowchartModel(
  spo: Partial<SpoDocument>,
): FlowchartModel {
  if (
    spo.flowchartModel &&
    Array.isArray(spo.flowchartModel.nodes) &&
    spo.flowchartModel.nodes.length > 0
  ) {
    return autoLayoutFlowchart(spo.flowchartModel);
  }
  return buildFlowchartModelFromSpo(spo);
}

/**
 * Returns clean normalized list of lanes from flowchart model
 */
export function getModelLanes(model: Partial<FlowchartModel>): FlowLane[] {
  if (model.lanes && model.lanes.length > 0) {
    return model.lanes;
  }
  if (!model.nodes || model.nodes.length === 0) {
    return [
      {
        id: "actor-1",
        name: model.actors?.admin || "Pelaksana Utama",
        bgColor: LANE_PALETTES[0].bgColor,
        color: LANE_PALETTES[0].color,
      },
    ];
  }
  const actors = model.actors || {
    admin: "Petugas Pelaksana Tindakan Medis",
    system: "Sistem Informasi SIMRS Terpadu",
    customer: "Pasien dan Keluarga Pemohon",
  };
  return [
    {
      id: "admin",
      name: actors.admin || "Petugas Pelaksana Tindakan Medis",
      bgColor: "#dcfce7",
      color: "#166534",
    },
    {
      id: "system",
      name: actors.system || "Sistem Informasi SIMRS Terpadu",
      bgColor: "#fef9c3",
      color: "#854d0e",
    },
    {
      id: "customer",
      name: actors.customer || "Pasien dan Keluarga Pemohon",
      bgColor: "#dbeafe",
      color: "#1e40af",
    },
  ];
}

export function computeWrappedLines(text: string, maxChars: number): string[] {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (current.length === 0) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Automatically computes clean, readable vertical-swimlane dimensions
 * so labels fit nicely without clipping or overflowing boxes.
 */
export function calculateAutoNodeDimensions(
  node: FlowNode,
  ignoreStoredSize = false,
): { width: number; height: number } {
  const defaultFontSize =
    node.type === "decision" ||
    node.type === "document" ||
    node.type === "datastore"
      ? 10
      : 11;
  const fontSize = node.fontSize || defaultFontSize;
  const labelText = node.label || "";
  const labelLen = labelText.length;

  let baseW = 180;
  let baseH = 74;

  if (
    node.type === "start" ||
    node.type === "end" ||
    node.type === "terminator"
  ) {
    baseW = Math.max(130, Math.min(200, 100 + Math.ceil(labelLen * 1.6)));
    const charsPerLine = Math.max(
      14,
      Math.floor((baseW - 24) / (fontSize * 0.68)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(44, Math.min(72, 20 + lines * (fontSize * 1.5)));
  } else if (node.type === "connector") {
    baseW = 44;
    baseH = 44;
  } else if (node.type === "decision" || node.type === "gateway") {
    baseW = Math.max(150, Math.min(215, 120 + Math.ceil(labelLen * 1.1)));
    const charsPerLine = Math.max(
      12,
      Math.floor((baseW - 50) / (fontSize * 0.65)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(76, Math.min(124, 34 + lines * (fontSize * 1.55)));
  } else if (node.type === "document") {
    baseW = Math.max(165, Math.min(225, 130 + Math.ceil(labelLen * 0.9)));
    const charsPerLine = Math.max(
      18,
      Math.floor((baseW - 20) / (fontSize * 0.62)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(66, Math.min(115, 28 + lines * (fontSize * 1.5)));
  } else if (node.type === "datastore" || node.type === "data") {
    baseW = Math.max(165, Math.min(225, 130 + Math.ceil(labelLen * 0.9)));
    const charsPerLine = Math.max(
      18,
      Math.floor((baseW - 20) / (fontSize * 0.62)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(68, Math.min(118, 30 + lines * (fontSize * 1.5)));
  } else if (node.type === "subprocess") {
    baseW = Math.max(170, Math.min(225, 134 + Math.ceil(labelLen * 0.9)));
    const charsPerLine = Math.max(
      18,
      Math.floor((baseW - 30) / (fontSize * 0.62)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(64, Math.min(115, 24 + lines * (fontSize * 1.5)));
  } else {
    baseW = Math.max(165, Math.min(225, 130 + Math.ceil(labelLen * 0.9)));
    const charsPerLine = Math.max(
      19,
      Math.floor((baseW - 18) / (fontSize * 0.62)),
    );
    const lines = computeWrappedLines(labelText, charsPerLine).length;
    baseH = Math.max(62, Math.min(115, 22 + lines * (fontSize * 1.5)));
  }

  if (ignoreStoredSize) {
    return { width: baseW, height: baseH };
  }

  return {
    width: node.width || baseW,
    height: node.height || baseH,
  };
}

/**
 * Get standard vertical-swimlane dimensions for any BPMN symbol type
 */
export function getDefaultNodeDimensions(type: FlowNodeType): {
  width: number;
  height: number;
} {
  switch (type) {
    case "start":
    case "end":
    case "terminator":
      return { width: 150, height: 48 };
    case "connector":
      return { width: 44, height: 44 };
    case "decision":
    case "gateway":
      return { width: 170, height: 84 };
    case "document":
      return { width: 180, height: 76 };
    case "data":
    case "datastore":
      return { width: 180, height: 78 };
    case "process":
    case "subprocess":
    default:
      return { width: 180, height: 74 };
  }
}

/**
 * Get horizontal center X coordinate for a vertical swimlane column
 */
export function getLaneXCenter(
  laneId: string,
  lanes: FlowLane[],
  totalCanvasWidth: number,
): number {
  const laneCount = Math.max(1, lanes.length);
  const laneWidth = totalCanvasWidth / laneCount;
  const index = lanes.findIndex((l) => l.id === laneId);
  const activeIndex = index >= 0 ? index : 0;
  return Math.round((activeIndex + 0.5) * laneWidth);
}

/**
 * Extract or build connections array from node links (nextTargetId, targetYesId, targetNoId)
 */
export function buildConnectionsFromNodes(nodes: FlowNode[]): FlowConnection[] {
  const connections: FlowConnection[] = [];
  const existingSet = new Set<string>();

  nodes.forEach((node) => {
    if (node.targetYesId && node.targetYesId !== "none") {
      const connId = `conn-${node.id}-${node.targetYesId}-yes`;
      if (!existingSet.has(connId)) {
        existingSet.add(connId);
        connections.push({
          id: connId,
          sourceId: node.id,
          targetId: node.targetYesId,
          label: node.labelYes || "Ya",
          sourceHandle: "bottom",
          targetHandle: "top",
        });
      }
    }

    if (node.targetNoId && node.targetNoId !== "none") {
      const connId = `conn-${node.id}-${node.targetNoId}-no`;
      if (!existingSet.has(connId)) {
        existingSet.add(connId);
        connections.push({
          id: connId,
          sourceId: node.id,
          targetId: node.targetNoId,
          label: node.labelNo || "Tidak",
          sourceHandle: "right",
          targetHandle: "right",
          segmentOffset: 28,
          dashed: true,
        });
      }
    }

    if (node.nextTargetId && node.nextTargetId !== "none") {
      const connId = `conn-${node.id}-${node.nextTargetId}`;
      if (!existingSet.has(connId)) {
        existingSet.add(connId);
        connections.push({
          id: connId,
          sourceId: node.id,
          targetId: node.nextTargetId,
          label: node.arrowLabel || "",
          sourceHandle: "bottom",
          targetHandle: "top",
        });
      }
    }
  });

  return connections;
}

/**
 * Organizes all nodes cleanly in vertical top-to-bottom swimlane columns.
 */
export function autoLayoutFlowchart(
  model: FlowchartModel,
  forceReposition = false,
): FlowchartModel {
  const lanes = getModelLanes(model);
  const laneCount = Math.max(1, lanes.length);
  const defaultWidth = getFlowchartCanvasWidth(laneCount);

  if (!Array.isArray(model.nodes) || model.nodes.length === 0) {
    return {
      ...model,
      lanes,
      nodes: [],
      connections: [],
      canvasHeight: 640,
      canvasWidth: defaultWidth,
    };
  }

  const wasHorizontal = (model as any).orientation === "horizontal";
  const hasMissingCoords = model.nodes.some(
    (n) => n.x === undefined || n.y === undefined,
  );
  const shouldReposition = forceReposition || wasHorizontal || hasMissingCoords;

  if (shouldReposition) {
    const canvasWidth = defaultWidth;
    const laneWidth = canvasWidth / laneCount;
    const headerH = 44;
    let curY = headerH + 28;
    const rowGap = 38;

    const placementMap = new Map<
      string,
      { laneIdx: number; cx: number; cy: number }
    >();
    const updatedNodes: FlowNode[] = model.nodes.map((node) => {
      const dim = calculateAutoNodeDimensions(node, true);
      const laneIdxFound = lanes.findIndex((l) => l.id === node.lane);
      const safeLaneIdx = laneIdxFound >= 0 ? laneIdxFound : 0;
      const laneLeft = safeLaneIdx * laneWidth;
      const laneRight = laneLeft + laneWidth;
      const laneCenterX = (safeLaneIdx + 0.5) * laneWidth;

      const x = Math.max(
        Math.round(laneLeft + 8),
        Math.min(
          Math.round(laneRight - dim.width - 8),
          Math.round(laneCenterX - dim.width / 2),
        ),
      );
      const y = Math.round(curY);
      curY += dim.height + rowGap;

      placementMap.set(node.id, {
        laneIdx: safeLaneIdx,
        cx: x + dim.width / 2,
        cy: y + dim.height / 2,
      });

      return {
        ...node,
        subLabel: undefined,
        x,
        y,
        width: dim.width,
        height: dim.height,
      };
    });

    const rawConnections =
      model.connections !== undefined
        ? model.connections
        : buildConnectionsFromNodes(updatedNodes);

    const connections: FlowConnection[] = rawConnections.map((c) => {
      const srcPlace = placementMap.get(c.sourceId);
      const tgtPlace = placementMap.get(c.targetId);
      const isNoBranch =
        c.dashed || (c.label || "").toLowerCase().includes("tidak");

      if (!srcPlace || !tgtPlace) {
        return { ...c, waypoints: undefined, segmentOffset: undefined };
      }

      if (isNoBranch) {
        const routeLeft = laneCount > 1 && srcPlace.laneIdx === laneCount - 1;
        return {
          ...c,
          sourceHandle: routeLeft ? "left" : "right",
          targetHandle: routeLeft ? "left" : "right",
          segmentOffset: 28,
          dashed: true,
          waypoints: undefined,
        };
      }

      if (tgtPlace.cy >= srcPlace.cy) {
        return {
          ...c,
          sourceHandle: "bottom",
          targetHandle: "top",
          segmentOffset: 0,
          waypoints: undefined,
        };
      }

      return {
        ...c,
        sourceHandle: "top",
        targetHandle: "bottom",
        segmentOffset: 0,
        waypoints: undefined,
      };
    });

    const cleanModel: FlowchartModel = {
      actors: model.actors,
      lanes,
      nodes: updatedNodes,
      connections,
      canvasWidth,
      canvasHeight: Math.max(640, curY + 26),
    };
    return cleanModel;
  }

  const canvasWidth =
    model.canvasWidth && model.canvasWidth >= 700
      ? model.canvasWidth
      : defaultWidth;
  const updatedNodes = model.nodes.map((node) => {
    const dim = calculateAutoNodeDimensions(node, false);
    const laneCenterX = getLaneXCenter(node.lane, lanes, canvasWidth);
    const x = Math.max(
      8,
      Math.min(
        canvasWidth - dim.width - 8,
        Math.round(node.x ?? laneCenterX - dim.width / 2),
      ),
    );
    const y = Math.max(52, Math.round(node.y ?? 72));
    return {
      ...node,
      subLabel: undefined,
      x,
      y,
      width: dim.width,
      height: dim.height,
    };
  });

  const maxBottom = Math.max(
    600,
    ...updatedNodes.map((n) => (n.y || 0) + (n.height || 74)),
  );
  const canvasHeight = Math.max(640, model.canvasHeight || 640, maxBottom + 44);
  const connections =
    model.connections !== undefined
      ? model.connections
      : buildConnectionsFromNodes(updatedNodes);

  return {
    actors: model.actors,
    lanes,
    nodes: updatedNodes,
    connections,
    canvasWidth,
    canvasHeight,
  };
}

/**
 * Shared Visio-grade orthogonal / curved / direct connector geometry calculation.
 * Used identically across FlowchartView, SpoFlowchartDocumentEmbed, and SVG Word export.
 */
export function computeConnectionGeometry(
  conn: FlowConnection,
  sourceNode: FlowNode,
  targetNode: FlowNode,
  allConnections: FlowConnection[],
): {
  startPt: FlowPoint;
  endPt: FlowPoint;
  pathD: string;
  midWaypoint: FlowPoint;
  effectiveSourceHandle: "top" | "bottom" | "left" | "right";
  effectiveTargetHandle: "top" | "bottom" | "left" | "right";
} {
  const sw = sourceNode.width || 180;
  const sh = sourceNode.height || 74;
  const tw = targetNode.width || 180;
  const th = targetNode.height || 74;

  const sx = sourceNode.x || 0;
  const sy = sourceNode.y || 0;
  const tx = targetNode.x || 0;
  const ty = targetNode.y || 0;

  const scx = sx + sw / 2;
  const scy = sy + sh / 2;
  const tcx = tx + tw / 2;
  const tcy = ty + th / 2;

  let effectiveSourceHandle: "top" | "bottom" | "left" | "right" =
    conn.sourceHandle || "bottom";
  if (!conn.sourceHandle) {
    if (
      (sourceNode.type === "decision" || sourceNode.type === "gateway") &&
      conn.label?.toLowerCase().includes("tidak")
    ) {
      effectiveSourceHandle = "right";
    } else if (Math.abs(tcy - scy) < 18) {
      effectiveSourceHandle = tcx >= scx ? "right" : "left";
    } else {
      effectiveSourceHandle = tcy >= scy ? "bottom" : "top";
    }
  }

  let effectiveTargetHandle: "top" | "bottom" | "left" | "right" =
    conn.targetHandle || "top";
  if (!conn.targetHandle) {
    if (effectiveSourceHandle === "bottom") {
      effectiveTargetHandle = tcy >= sy ? "top" : "bottom";
    } else if (effectiveSourceHandle === "top") {
      effectiveTargetHandle = tcy <= sy ? "bottom" : "top";
    } else if (effectiveSourceHandle === "right") {
      effectiveTargetHandle = tcx >= scx ? "left" : "right";
    } else {
      effectiveTargetHandle = tcx <= scx ? "right" : "left";
    }
  }

  let startPt: FlowPoint = { x: scx, y: sy + sh };
  if (effectiveSourceHandle === "top") startPt = { x: scx, y: sy };
  else if (effectiveSourceHandle === "bottom") startPt = { x: scx, y: sy + sh };
  else if (effectiveSourceHandle === "left") startPt = { x: sx, y: scy };
  else if (effectiveSourceHandle === "right") startPt = { x: sx + sw, y: scy };

  let endPt: FlowPoint = { x: tcx, y: ty };
  if (effectiveTargetHandle === "top") endPt = { x: tcx, y: ty };
  else if (effectiveTargetHandle === "bottom") endPt = { x: tcx, y: ty + th };
  else if (effectiveTargetHandle === "left") endPt = { x: tx, y: tcy };
  else if (effectiveTargetHandle === "right") endPt = { x: tx + tw, y: tcy };

  // Port offset for multiple connections sharing an edge
  const outSameEdge = allConnections.filter(
    (c) =>
      c.sourceId === conn.sourceId &&
      (c.sourceHandle || effectiveSourceHandle) === effectiveSourceHandle,
  );
  if (outSameEdge.length > 1) {
    const idx = outSameEdge.findIndex((c) => c.id === conn.id);
    if (idx >= 0) {
      const portOffset = (idx - (outSameEdge.length - 1) / 2) * 18;
      if (
        effectiveSourceHandle === "top" ||
        effectiveSourceHandle === "bottom"
      ) {
        startPt.x += portOffset;
      } else {
        startPt.y += portOffset;
      }
    }
  }

  const inSameEdge = allConnections.filter(
    (c) =>
      c.targetId === conn.targetId &&
      (c.targetHandle || effectiveTargetHandle) === effectiveTargetHandle,
  );
  if (inSameEdge.length > 1) {
    const idx = inSameEdge.findIndex((c) => c.id === conn.id);
    if (idx >= 0) {
      const portOffset = (idx - (inSameEdge.length - 1) / 2) * 18;
      if (
        effectiveTargetHandle === "top" ||
        effectiveTargetHandle === "bottom"
      ) {
        endPt.x += portOffset;
      } else {
        endPt.y += portOffset;
      }
    }
  }

  const routing = conn.routingType || "orthogonal";
  const segOffset = conn.segmentOffset || 0;
  let pathD = "";
  let midWaypoint: FlowPoint;

  if (routing === "direct") {
    pathD = `M ${startPt.x} ${startPt.y} L ${endPt.x} ${endPt.y}`;
    midWaypoint = {
      x: Math.round((startPt.x + endPt.x) / 2),
      y: Math.round((startPt.y + endPt.y) / 2),
    };
  } else if (routing === "curved") {
    const curX =
      conn.waypoints?.[0]?.x ??
      Math.round((startPt.x + endPt.x) / 2) + segOffset;
    const curY =
      conn.waypoints?.[0]?.y ?? Math.round((startPt.y + endPt.y) / 2);
    pathD = `M ${startPt.x} ${startPt.y} Q ${curX} ${curY} ${endPt.x} ${endPt.y}`;
    midWaypoint = { x: curX, y: curY };
  } else if (conn.waypoints && conn.waypoints.length > 0) {
    if (conn.waypoints.length === 1) {
      const wp = conn.waypoints[0];
      if (
        effectiveSourceHandle === "left" ||
        effectiveSourceHandle === "right"
      ) {
        pathD = `M ${startPt.x} ${startPt.y} L ${wp.x} ${startPt.y} L ${wp.x} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      } else {
        pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${wp.y} L ${endPt.x} ${wp.y} L ${endPt.x} ${endPt.y}`;
      }
      midWaypoint = wp;
    } else {
      pathD = `M ${startPt.x} ${startPt.y}`;
      conn.waypoints.forEach((wp) => {
        pathD += ` L ${wp.x} ${wp.y}`;
      });
      pathD += ` L ${endPt.x} ${endPt.y}`;
      midWaypoint = conn.waypoints[Math.floor(conn.waypoints.length / 2)];
    }
  } else {
    if (effectiveSourceHandle === "bottom" && effectiveTargetHandle === "top") {
      const midY = Math.round((startPt.y + endPt.y) / 2) + segOffset;
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${midY} L ${endPt.x} ${midY} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: Math.round((startPt.x + endPt.x) / 2), y: midY };
    } else if (
      effectiveSourceHandle === "top" &&
      effectiveTargetHandle === "bottom"
    ) {
      const midY = Math.round((startPt.y + endPt.y) / 2) + segOffset;
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${midY} L ${endPt.x} ${midY} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: Math.round((startPt.x + endPt.x) / 2), y: midY };
    } else if (
      effectiveSourceHandle === "right" &&
      effectiveTargetHandle === "right"
    ) {
      const loopX = Math.max(startPt.x, endPt.x) + (28 + Math.abs(segOffset));
      pathD = `M ${startPt.x} ${startPt.y} L ${loopX} ${startPt.y} L ${loopX} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: loopX, y: Math.round((startPt.y + endPt.y) / 2) };
    } else if (
      effectiveSourceHandle === "left" &&
      effectiveTargetHandle === "left"
    ) {
      const loopX = Math.min(startPt.x, endPt.x) - (28 + Math.abs(segOffset));
      pathD = `M ${startPt.x} ${startPt.y} L ${loopX} ${startPt.y} L ${loopX} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: loopX, y: Math.round((startPt.y + endPt.y) / 2) };
    } else if (
      effectiveSourceHandle === "right" &&
      effectiveTargetHandle === "left"
    ) {
      const midX = Math.round((startPt.x + endPt.x) / 2) + segOffset;
      pathD = `M ${startPt.x} ${startPt.y} L ${midX} ${startPt.y} L ${midX} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: midX, y: Math.round((startPt.y + endPt.y) / 2) };
    } else if (
      effectiveSourceHandle === "left" &&
      effectiveTargetHandle === "right"
    ) {
      const midX = Math.round((startPt.x + endPt.x) / 2) + segOffset;
      pathD = `M ${startPt.x} ${startPt.y} L ${midX} ${startPt.y} L ${midX} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: midX, y: Math.round((startPt.y + endPt.y) / 2) };
    } else if (
      effectiveSourceHandle === "top" &&
      effectiveTargetHandle === "top"
    ) {
      const loopY = Math.min(startPt.y, endPt.y) - (20 + Math.abs(segOffset));
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${loopY} L ${endPt.x} ${loopY} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: Math.round((startPt.x + endPt.x) / 2), y: loopY };
    } else if (
      effectiveSourceHandle === "bottom" &&
      effectiveTargetHandle === "bottom"
    ) {
      const loopY = Math.max(startPt.y, endPt.y) + (20 + Math.abs(segOffset));
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${loopY} L ${endPt.x} ${loopY} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: Math.round((startPt.x + endPt.x) / 2), y: loopY };
    } else if (
      (effectiveSourceHandle === "bottom" || effectiveSourceHandle === "top") &&
      (effectiveTargetHandle === "left" || effectiveTargetHandle === "right")
    ) {
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${endPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = {
        x: Math.round((startPt.x + endPt.x) / 2),
        y: endPt.y,
      };
    } else if (
      (effectiveSourceHandle === "right" || effectiveSourceHandle === "left") &&
      (effectiveTargetHandle === "top" || effectiveTargetHandle === "bottom")
    ) {
      pathD = `M ${startPt.x} ${startPt.y} L ${endPt.x} ${startPt.y} L ${endPt.x} ${endPt.y}`;
      midWaypoint = {
        x: endPt.x,
        y: Math.round((startPt.y + endPt.y) / 2),
      };
    } else {
      const midY = Math.round((startPt.y + endPt.y) / 2) + segOffset;
      pathD = `M ${startPt.x} ${startPt.y} L ${startPt.x} ${midY} L ${endPt.x} ${midY} L ${endPt.x} ${endPt.y}`;
      midWaypoint = { x: Math.round((startPt.x + endPt.x) / 2), y: midY };
    }
  }

  return {
    startPt,
    endPt,
    pathD,
    midWaypoint,
    effectiveSourceHandle,
    effectiveTargetHandle,
  };
}

function escapeXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapLabelLines(text: string, maxChars: number): string[] {
  return computeWrappedLines(text, maxChars).slice(0, 8);
}

/**
 * Generates a pure-SVG string (no foreignObject!) from any FlowchartModel
 * in vertical swimlane column format for crisp Word (.docx) rasterization.
 */
export function buildFlowchartSvgMarkupForModel(rawModel: FlowchartModel): {
  svg: string;
  width: number;
  height: number;
  model: FlowchartModel;
} {
  const model = autoLayoutFlowchart(rawModel);
  const lanes = getModelLanes(model);
  const laneCount = Math.max(1, lanes.length);
  const width = getFlowchartCanvasWidth(model);
  const headerH = 44;
  const maxBottom = Math.max(
    590,
    ...model.nodes.map((n) => (n.y || 0) + (n.height || 74)),
  );
  const height = Math.max(640, model.canvasHeight || 640, maxBottom + 44);
  const laneWidth = width / laneCount;
  const connections = model.connections || [];

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif">`,
  );
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  parts.push(`<defs>
    <marker id="docx-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="#1e293b"/>
    </marker>
  </defs>`);

  // Vertical Swimlane Columns & Top Headers
  lanes.forEach((lane, idx) => {
    const lx = idx * laneWidth;
    parts.push(
      `<rect x="${lx}" y="${headerH}" width="${laneWidth}" height="${height - headerH}" fill="${lane.bgColor || "#f8fafc"}" fill-opacity="0.22"/>`,
    );
    parts.push(
      `<rect x="${lx}" y="0" width="${laneWidth}" height="${headerH}" fill="${lane.bgColor || "#f1f5f9"}" stroke="#94a3b8" stroke-width="1"/>`,
    );
    parts.push(
      `<rect x="${lx}" y="0" width="${laneWidth}" height="4" fill="${lane.color || "#0f766e"}"/>`,
    );

    if (idx > 0) {
      parts.push(
        `<line x1="${lx}" y1="${headerH}" x2="${lx}" y2="${height}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="5 4"/>`,
      );
    }

    const headerLines = computeWrappedLines(
      lane.name.toUpperCase(),
      Math.max(18, Math.floor(laneWidth / 8.5)),
    ).slice(0, 2);
    const lineH = 12;
    const startY = headerH / 2 - ((headerLines.length - 1) * lineH) / 2 + 4;
    headerLines.forEach((line, lIdx) => {
      parts.push(
        `<text x="${lx + laneWidth / 2}" y="${startY + lIdx * lineH}" text-anchor="middle" fill="${lane.color || "#1e293b"}" font-size="10.5" font-weight="700">${escapeXml(line)}</text>`,
      );
    });
  });

  parts.push(
    `<line x1="0" y1="${headerH}" x2="${width}" y2="${headerH}" stroke="#64748b" stroke-width="1.5"/>`,
  );
  parts.push(
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="#64748b" stroke-width="1.5"/>`,
  );

  // Connections
  connections.forEach((conn) => {
    const src = model.nodes.find((n) => n.id === conn.sourceId);
    const tgt = model.nodes.find((n) => n.id === conn.targetId);
    if (!src || !tgt) return;
    const { pathD, midWaypoint } = computeConnectionGeometry(
      conn,
      src,
      tgt,
      connections,
    );
    const dashAttr = conn.dashed ? ` stroke-dasharray="5,4"` : "";
    const strokeCol = conn.color || "#334155";
    parts.push(
      `<path d="${pathD}" fill="none" stroke="${strokeCol}" stroke-width="1.8"${dashAttr} marker-end="url(#docx-arrow)"/>`,
    );
    if (conn.label) {
      const lbl = conn.label;
      const isNo = lbl.toLowerCase().includes("tidak");
      const isYes = lbl.toLowerCase().includes("ya");
      const badgeBg = isNo ? "#fff1f2" : isYes ? "#ecfdf5" : "#ffffff";
      const badgeStroke = isNo ? "#fda4af" : isYes ? "#6ee7b7" : "#cbd5e1";
      const badgeText = isNo ? "#be123c" : isYes ? "#065f46" : "#334155";
      const bw = Math.max(32, lbl.length * 6.5 + 14);
      parts.push(
        `<rect x="${midWaypoint.x - bw / 2}" y="${midWaypoint.y - 9}" width="${bw}" height="18" rx="9" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width="1"/>`,
      );
      parts.push(
        `<text x="${midWaypoint.x}" y="${midWaypoint.y + 3.5}" text-anchor="middle" fill="${badgeText}" font-size="9.5" font-weight="700">${escapeXml(lbl)}</text>`,
      );
    }
  });

  // Nodes
  model.nodes.forEach((node) => {
    const w = node.width || 180;
    const h = node.height || 74;
    const x = node.x || 0;
    const y = node.y || 0;
    const fs =
      node.fontSize ||
      (node.type === "decision" ||
      node.type === "document" ||
      node.type === "datastore"
        ? 10
        : 11);
    const pxFont = Math.max(10.5, Math.round(fs * 1.25));
    const cx = x + w / 2;
    const cy = y + h / 2;
    let textColor = "#0f172a";
    let fontWeight = "700";
    let maxChars = Math.max(18, Math.floor((w - 18) / (pxFont * 0.52)));

    if (node.type === "start" || node.type === "terminator") {
      parts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ry="${h / 2}" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>`,
      );
      textColor = "#064e3b";
      maxChars = Math.max(14, Math.floor((w - 22) / (pxFont * 0.54)));
    } else if (node.type === "end") {
      parts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ry="${h / 2}" fill="#fff1f2" stroke="#0f172a" stroke-width="3.5"/>`,
      );
      textColor = "#4c0519";
      fontWeight = "900";
      maxChars = Math.max(14, Math.floor((w - 22) / (pxFont * 0.54)));
    } else if (node.type === "decision" || node.type === "gateway") {
      parts.push(
        `<polygon points="${cx},${y + 2} ${x + w - 2},${cy} ${cx},${y + h - 2} ${x + 2},${cy}" fill="#fffbeb" stroke="#d97706" stroke-width="2" stroke-linejoin="round"/>`,
      );
      textColor = "#451a03";
      maxChars = Math.max(12, Math.floor((w - 50) / (pxFont * 0.55)));
    } else if (node.type === "document") {
      parts.push(
        `<path d="M ${x + 2} ${y + 2} L ${x + w - 2} ${y + 2} L ${x + w - 2} ${y + h - 10} Q ${x + w * 0.75} ${y + h - 18} ${x + w * 0.5} ${y + h - 10} T ${x + 2} ${y + h - 10} Z" fill="#faf5ff" stroke="#7c3aed" stroke-width="2" stroke-linejoin="round"/>`,
      );
      textColor = "#3b0764";
      maxChars = Math.max(18, Math.floor((w - 20) / (pxFont * 0.53)));
    } else if (node.type === "datastore" || node.type === "data") {
      parts.push(
        `<path d="M ${x + 2} ${y + 11} C ${x + 2} ${y + 4}, ${x + w - 2} ${y + 4}, ${x + w - 2} ${y + 11} L ${x + w - 2} ${y + h - 11} C ${x + w - 2} ${y + h - 4}, ${x + 2} ${y + h - 4}, ${x + 2} ${y + h - 11} Z" fill="#f0f9ff" stroke="#0284c7" stroke-width="2"/>`,
      );
      parts.push(
        `<path d="M ${x + 2} ${y + 11} C ${x + 2} ${y + 18}, ${x + w - 2} ${y + 18}, ${x + w - 2} ${y + 11}" fill="none" stroke="#0284c7" stroke-width="2"/>`,
      );
      textColor = "#082f49";
      maxChars = Math.max(18, Math.floor((w - 20) / (pxFont * 0.53)));
    } else if (node.type === "subprocess") {
      parts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ry="10" fill="#eef2ff" stroke="#4338ca" stroke-width="2"/>`,
      );
      parts.push(
        `<line x1="${x + 9}" y1="${y + 4}" x2="${x + 9}" y2="${y + h - 4}" stroke="#818cf8" stroke-width="1.4"/>`,
      );
      parts.push(
        `<line x1="${x + w - 9}" y1="${y + 4}" x2="${x + w - 9}" y2="${y + h - 4}" stroke="#818cf8" stroke-width="1.4"/>`,
      );
      textColor = "#1e1b4b";
      maxChars = Math.max(17, Math.floor((w - 30) / (pxFont * 0.53)));
    } else {
      parts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ry="10" fill="#ffffff" stroke="#1e293b" stroke-width="2"/>`,
      );
      textColor = "#0f172a";
      maxChars = Math.max(18, Math.floor((w - 18) / (pxFont * 0.52)));
    }

    const lines = wrapLabelLines(node.label, maxChars);
    const lineHeight = pxFont + 3;
    const totalTextHeight = lines.length * lineHeight;
    const verticalCenter =
      node.type === "document"
        ? cy - 4
        : node.type === "datastore" || node.type === "data"
          ? cy + 3
          : cy;
    const startTextY = verticalCenter - totalTextHeight / 2 + pxFont * 0.85;
    lines.forEach((line, lIdx) => {
      parts.push(
        `<text x="${cx}" y="${startTextY + lIdx * lineHeight}" text-anchor="middle" fill="${textColor}" font-size="${pxFont}" font-weight="${fontWeight}">${escapeXml(line)}</text>`,
      );
    });
  });

  parts.push(`</svg>`);
  return { svg: parts.join(""), width, height, model };
}

/**
 * Generates a pure-SVG string (no foreignObject!) so HTML5 Canvas can rasterize
 * the flowchart cleanly for Word (.docx) export without browser security tainting.
 */
export function buildFlowchartSvgMarkup(spo: Partial<SpoDocument>): {
  svg: string;
  width: number;
  height: number;
  model: FlowchartModel;
} {
  return buildFlowchartSvgMarkupForModel(generateDefaultFlowchartModel(spo));
}
