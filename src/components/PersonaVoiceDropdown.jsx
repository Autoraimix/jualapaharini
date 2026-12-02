import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Sparkles, UserCircle, X } from 'lucide-react';
import { BUILTIN_PERSONAS } from './AdminPersonas';

const PERSONA_SYNONYMS = {
  aku: ['default', 'santai', 'geng', 'korang', 'storyteller', 'natural'],
  santai: ['aku', 'casual', 'relatable', 'humorous', 'friendly'],
  lawak: ['humorous', 'entertaining', 'witty', 'sarkastik'],
  kelakar: ['humorous', 'entertaining', 'witty'],
  mak: ['mak-mak', 'kak', 'auntie', 'habibah'],
  makcik: ['mak', 'auntie', 'habibah', 'fauziah'],
  pakcik: ['pak cik', 'uncle', 'jamal', 'ah chuan', 'ravi'],
  abang: ['fauzi', 'kamal', 'brader'],
  korporat: ['corporate', 'executive', 'rashid', 'marketer', 'b2b'],
  guru: ['cikgu', 'pendidik', 'azizah'],
  cikgu: ['guru', 'pendidik', 'azizah'],
  genz: ['farhan', 'rider', 'muda', 'ain'],
  rider: ['farhan', 'fauzi', 'ravi', 'grab', 'e-hailing'],
  sales: ['marketer', 'seller', 'persuasive', 'rozie'],
  tech: ['innovation', 'enthusiast'],
};

function matchesPersonaSmart(item, rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return true;
  const haystack = `${item.name} ${item.desc} ${item.isDefault ? 'default' : ''} ${
    item.isCustom ? 'custom' : 'builtin'
  }`.toLowerCase();

  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    if (haystack.includes(tok)) return true;
    const syns = PERSONA_SYNONYMS[tok] || [];
    return syns.some((syn) => haystack.includes(syn));
  });
}

export function PersonaVoiceDropdown({
  personas = [],
  value = 'Aku (Default Storyteller)',
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const items = useMemo(() => {
    const descMap = new Map(BUILTIN_PERSONAS.map((b) => [b.name, b.desc]));
    const orderedNames = [
      'Aku (Default Storyteller)',
      ...personas.filter((p) => p && p !== 'Aku (Default Storyteller)'),
    ];
    const uniqueNames = [...new Set(orderedNames)];
    return uniqueNames.map((name) => {
      const builtinDesc = descMap.get(name);
      return {
        name,
        desc: builtinDesc || 'Custom persona voice',
        isDefault: name === 'Aku (Default Storyteller)',
        isCustom: !builtinDesc,
      };
    });
  }, [personas]);

  const filtered = useMemo(
    () => items.filter((item) => matchesPersonaSmart(item, query)),
    [items, query]
  );

  const selectedItem = items.find((item) => item.name === value) || items[0];

  useEffect(() => {
    if (!open) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 640) {
      setTimeout(() => searchInputRef.current?.focus(), 10);
    }

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function pickVoice(name) {
    setOpen(false);
    setQuery('');
    onChange?.(name);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        aria-label="Select storyteller voice"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-left text-xs font-bold text-[#1D1C1A] transition hover:bg-[#EFE9E0] focus:outline-none focus:ring-2 focus:ring-[#F58C56]"
      >
        <span className="truncate">{selectedItem?.name || 'Aku (Default Storyteller)'}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#8C837A] transition-transform ${
            open ? 'rotate-180 text-[#F58C56]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 w-full rounded-2xl border border-[#EFE9E0] bg-white p-2.5 shadow-2xl sm:min-w-[320px]">
          <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-[#FAF7F2] px-2.5 py-2 focus-within:ring-2 focus-within:ring-[#F58C56]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#8C837A]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Smart search voice (e.g. Aku, santai, gen z, cikgu)..."
              className="w-full min-w-0 bg-transparent text-xs font-semibold text-[#1D1C1A] placeholder:text-[#A39A91] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear voice search"
                className="shrink-0 p-0.5 text-[#8C837A] hover:text-[#1D1C1A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="listbox"
            aria-label="Storyteller voice options"
            className="max-h-[52vh] space-y-1 overflow-y-auto overscroll-contain pr-1 sm:max-h-72"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {filtered.length === 0 ? (
              <div className="rounded-xl bg-[#FAF7F2] px-3 py-4 text-center text-xs font-semibold text-[#8C837A]">
                No matching persona voice found.
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = item.name === value;
                return (
                  <button
                    key={item.name}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => pickVoice(item.name)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                      isSelected
                        ? 'bg-[#1E1D1B] text-white'
                        : 'bg-white text-[#1D1C1A] hover:bg-[#FFF0E6]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.isDefault ? (
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F58C56]" />
                        ) : (
                          <UserCircle
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-white/75' : 'text-[#8C837A]'
                            }`}
                          />
                        )}
                        <span className="truncate text-xs font-bold">{item.name}</span>
                        {item.isDefault && (
                          <span className="rounded-full bg-[#FFF0E6] px-1.5 py-0.2 text-[9px] font-extrabold text-[#C85A21]">
                            Default
                          </span>
                        )}
                        {item.isCustom && (
                          <span className="rounded-full bg-emerald-50 px-1.5 py-0.2 text-[9px] font-extrabold text-emerald-700">
                            Custom
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 truncate text-[10px] ${
                          isSelected ? 'text-white/75' : 'text-[#8C837A]'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F58C56]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
