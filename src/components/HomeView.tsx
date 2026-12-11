import React, { useState } from "react";
import { FilePlus2, ArrowRight } from "lucide-react";

interface HomeViewProps {
  onOpenGenerateModal: () => void;
}

const HOSPITAL_PHOTO_PATH = "/assets/aistudio/beground.png";

export const HomeView: React.FC<HomeViewProps> = ({ onOpenGenerateModal }) => {
  const [photoError, setPhotoError] = useState(false);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white text-slate-900">
      {/* Right-Side Background Photo Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[68%] overflow-hidden"
      >
        {photoError ? (
          <div className="w-full h-full bg-linear-to-br from-emerald-100 via-emerald-700/70 to-[#022c22]" />
        ) : (
          <img
            src={HOSPITAL_PHOTO_PATH}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setPhotoError(true)}
            className="w-full h-full object-cover object-[58%_44%] scale-[1.04] blur-[0.8px] contrast-[1.04] saturate-[1.05] brightness-[0.97]"
          />
        )}

        {/* Emerald Corporate Gradient Wash Applied Strictly Under the Fog Overlay */}
        <div className="absolute inset-0 bg-linear-to-br from-emerald-50/25 via-[#065f46]/35 to-[#022c22]/68" />
        <div className="hidden lg:block absolute inset-0 bg-linear-to-t from-[#022c22]/42 via-transparent to-[#064e3b]/14" />
      </div>

      {/* Full-Viewport Seamless Fog / Mist Blend (Zero Hard Seam Line) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-0 bg-[linear-gradient(90deg,#ffffff_0%,#ffffff_34%,rgba(255,255,255,0.97)_42%,rgba(247,252,249,0.88)_50%,rgba(236,248,242,0.62)_60%,rgba(232,246,239,0.22)_74%,rgba(255,255,255,0)_92%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute -top-24 left-[32%] h-[68dvh] w-[30vw] rounded-full bg-white/80 blur-[95px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute -bottom-24 left-[36%] h-[66dvh] w-[32vw] rounded-full bg-[#f0f9f4]/75 blur-[105px]"
      />

      {/* Seamless Mobile Vertical Fog Blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none lg:hidden absolute inset-0 bg-[linear-gradient(180deg,#ffffff_0%,#ffffff_38%,rgba(255,255,255,0.93)_50%,rgba(238,249,243,0.52)_66%,rgba(255,255,255,0)_88%)]"
      />

      {/* Foreground Content Locked to Full Viewport */}
      <div className="relative z-10 h-full w-full max-w-6xl mx-auto px-6 sm:px-12 lg:px-14 flex items-center">
        <main className="max-w-xl pb-24 lg:pb-0">
          <h1 className="text-[clamp(2.35rem,4.3vw,3.85rem)] font-extrabold text-[#0b1524] leading-[1.08] tracking-[-0.032em] text-balance">
            Standar Prosedur
            <br />
            Operasional{" "}
            <span className="font-editorial-serif italic font-medium text-[#065f46] tracking-[-0.015em]">
              Generator
            </span>
          </h1>

          <p className="mt-3 text-sm sm:text-base font-medium tracking-wide text-[#065f46]/90">
            Cipta Nirmala Group
          </p>

          <div className="mt-8">
            <button
              type="button"
              onClick={onOpenGenerateModal}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#065f46] hover:bg-[#044e3a] active:scale-[0.98] text-white text-sm font-semibold shadow-[0_14px_30px_-10px_rgba(6,95,70,0.52)] transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#065f46]"
            >
              <FilePlus2 className="w-4 h-4 shrink-0" />
              <span>Generate SPO Baru</span>
              <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
