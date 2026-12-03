import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check } from "lucide-react";
import {
  PEGAWAI_DIRECTORY,
  PegawaiDirectoryEntry,
} from "../data/pegawaiDirectory";

interface PegawaiNameAutocompleteProps {
  value: string;
  selectedJabatan?: string;
  onChangeName: (nama: string) => void;
  onSelectEntry: (entry: PegawaiDirectoryEntry) => void;
  placeholder?: string;
  required?: boolean;
  inputClassName?: string;
}

export const PegawaiNameAutocomplete: React.FC<
  PegawaiNameAutocompleteProps
> = ({
  value,
  selectedJabatan,
  onChangeName,
  onSelectEntry,
  placeholder,
  required,
  inputClassName = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [showAllOnFocus, setShowAllOnFocus] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setShowAllOnFocus(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredEntries = useMemo(() => {
    const rawQuery = showAllOnFocus ? "" : value.trim().toLowerCase();
    if (!rawQuery) return PEGAWAI_DIRECTORY;

    const tokens = rawQuery.split(/\s+/).filter(Boolean);
    return PEGAWAI_DIRECTORY.filter((entry) => {
      const target = `${entry.nama} ${entry.jabatan}`.toLowerCase();
      return tokens.every((tok) => target.includes(tok));
    });
  }, [value, showAllOnFocus]);

  useEffect(() => {
    if (highlightedIdx >= filteredEntries.length) {
      setHighlightedIdx(0);
    }
  }, [filteredEntries.length, highlightedIdx]);

  const handleSelect = (entry: PegawaiDirectoryEntry) => {
    onSelectEntry(entry);
    setIsOpen(false);
    setShowAllOnFocus(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      setHighlightedIdx(0);
      return;
    }

    if (!isOpen || filteredEntries.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % filteredEntries.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx(
        (prev) => (prev - 1 + filteredEntries.length) % filteredEntries.length,
      );
    } else if (e.key === "Enter") {
      const targetEntry = filteredEntries[highlightedIdx];
      if (targetEntry) {
        e.preventDefault();
        handleSelect(targetEntry);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setShowAllOnFocus(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setShowAllOnFocus(false);
            onChangeName(e.target.value);
            setIsOpen(true);
            setHighlightedIdx(0);
          }}
          onFocus={() => {
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          className={`${inputClassName} pr-7`}
        />
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => {
            e.preventDefault();
            if (isOpen && showAllOnFocus) {
              setIsOpen(false);
              setShowAllOnFocus(false);
            } else {
              setShowAllOnFocus(true);
              setIsOpen(true);
            }
          }}
          title="Tampilkan daftar nama & jabatan"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-emerald-700 rounded cursor-pointer"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {isOpen && (
        <div
          ref={listRef}
          className="absolute left-0 right-0 mt-1 z-50 bg-white border border-slate-300 rounded-lg shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100"
        >
          {filteredEntries.length > 0 ? (
            <>
              <div className="px-2.5 py-1.5 bg-slate-50 text-[10px] font-semibold text-slate-500 flex items-center justify-between sticky top-0 border-b border-slate-200">
                <span>Pilih saran atau ketik manual</span>
                <span>{filteredEntries.length} opsi</span>
              </div>
              {filteredEntries.map((entry, idx) => {
                const isExactMatch =
                  value.trim().toLowerCase() === entry.nama.toLowerCase() &&
                  (!selectedJabatan ||
                    selectedJabatan.trim().toLowerCase() ===
                      entry.jabatan.toLowerCase());
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(entry);
                    }}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    className={`w-full text-left px-2.5 py-2 transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      isHighlighted
                        ? "bg-emerald-50 text-emerald-950"
                        : "bg-white hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-slate-900 leading-snug">
                        {entry.nama}
                      </div>
                      <div className="text-[10px] text-emerald-700 font-medium leading-snug mt-0.5">
                        {entry.jabatan}
                      </div>
                    </div>
                    {isExactMatch && (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </>
          ) : (
            <div className="px-3 py-2.5 text-[11px] text-slate-500 italic">
              Nama tidak ditemukan di daftar — tetap dapat diketik manual.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
