import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, Sparkles, X } from 'lucide-react';

const PRODUCT_SYNONYMS = {
  kerusi: ['chair', 'ergonomic', 'lumbar', 'seat'],
  chair: ['kerusi', 'ergonomic', 'lumbar', 'seat'],
  meja: ['desk', 'table', 'standing'],
  desk: ['meja', 'table', 'standing'],
  kipas: ['fan', 'cooling', 'jisulife', 'vertical'],
  fan: ['kipas', 'cooling'],
  cas: ['charger', 'adapter', 'gan', 'usb', 'ugreen', 'powerbank'],
  charger: ['cas', 'adapter', 'gan', 'usb', 'ugreen'],
  casing: ['case', 'magclick', 'iphone', 'cover'],
  case: ['casing', 'magclick', 'iphone', 'cover'],
  susu: ['milk', 'dugro', 'formula', 'carton'],
  milk: ['susu', 'dugro', 'formula'],
  game: ['ps5', 'playstation', 'console'],
  ps5: ['playstation', 'console', 'game'],
  earphone: ['earbuds', 'audio', 'headphone', 'bluetooth'],
  earbuds: ['earphone', 'audio', 'headphone'],
};

function matchesProductSmart(product, rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return true;

  const storeNames = (product.storeLinks || []).map((l) => l.label.toLowerCase()).join(' ');
  const promoWords = product.hasBeenPromoted ? 'promoted pernah iklan' : 'new fresh belum';
  const haystack = [
    product.code,
    String(product.code || '').replace('#', ''),
    product.title,
    product.categorySlug,
    product.tags,
    storeNames,
    promoWords,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    const cleanTok = tok.replace(/^#/, '');
    if (haystack.includes(tok) || (cleanTok && haystack.includes(cleanTok))) return true;
    const syns = PRODUCT_SYNONYMS[cleanTok] || PRODUCT_SYNONYMS[tok] || [];
    return syns.some((syn) => haystack.includes(syn));
  });
}

export function ProductPromoDropdown({ products = [], value = '', onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const na = Number.parseInt(String(a.code || '').replace(/[^0-9]/g, ''), 10);
      const nb = Number.parseInt(String(b.code || '').replace(/[^0-9]/g, ''), 10);
      if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
      return String(a.code || '').localeCompare(String(b.code || '')) || Number(a.id) - Number(b.id);
    });
  }, [products]);

  const filteredProducts = useMemo(
    () => sortedProducts.filter((p) => matchesProductSmart(p, query)),
    [sortedProducts, query]
  );

  const selectedProduct =
    value && value !== 'none'
      ? sortedProducts.find((p) => String(p.id) === String(value))
      : null;

  const qLower = query.trim().toLowerCase();
  const showNoneOption =
    !qLower || 'no product promo pure story tiada tanpa'.includes(qLower);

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

  function pickOption(nextVal) {
    setOpen(false);
    setQuery('');
    onSelect?.(nextVal);
  }

  let triggerLabel = '-- Select a product from your catalog --';
  if (value === 'none') {
    triggerLabel = 'No Product Promo (Pure Story)';
  } else if (selectedProduct) {
    const stores = (selectedProduct.storeLinks || []).map((l) => l.label).join(' + ');
    triggerLabel = `${selectedProduct.code} • ${selectedProduct.title}${stores ? ` (${stores})` : ''}`;
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        aria-label="Select product promo"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-left text-xs font-bold text-[#1D1C1A] transition hover:bg-[#EFE9E0] focus:outline-none focus:ring-2 focus:ring-[#F58C56]"
      >
        <span className="truncate">{triggerLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#8C837A] transition-transform ${
            open ? 'rotate-180 text-[#F58C56]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 w-full rounded-2xl border border-[#EFE9E0] bg-white p-2.5 shadow-2xl sm:min-w-[340px]">
          <div className="mb-2 flex items-center gap-1.5 rounded-xl bg-[#FAF7F2] px-2.5 py-2 focus-within:ring-2 focus-within:ring-[#F58C56]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#8C837A]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Smart search product (e.g. #001, kerusi, shopee)..."
              className="w-full min-w-0 bg-transparent text-xs font-semibold text-[#1D1C1A] placeholder:text-[#A39A91] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear product search"
                className="shrink-0 p-0.5 text-[#8C837A] hover:text-[#1D1C1A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="listbox"
            aria-label="Product promo options"
            className="max-h-[52vh] space-y-1 overflow-y-auto overscroll-contain pr-1 sm:max-h-72"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {showNoneOption && (
              <button
                type="button"
                role="option"
                aria-selected={value === 'none'}
                onClick={() => pickOption('none')}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  value === 'none'
                    ? 'bg-[#1E1D1B] text-white'
                    : 'bg-[#FAF7F2] text-[#1D1C1A] hover:bg-[#FFF0E6]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F58C56]" />
                  No Product Promo (Pure Story)
                </span>
                {value === 'none' && <Check className="h-3.5 w-3.5 shrink-0 text-[#F58C56]" />}
              </button>
            )}

            {filteredProducts.length === 0 ? (
              <div className="rounded-xl bg-[#FAF7F2] px-3 py-4 text-center text-xs font-semibold text-[#8C837A]">
                No matching products found.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isSelected = String(p.id) === String(value);
                const storeLabels = (p.storeLinks || []).map((l) => l.label).join(' + ');
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-product-id={String(p.id)}
                    onClick={() => pickOption(String(p.id))}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                      isSelected
                        ? 'bg-[#1E1D1B] text-white'
                        : 'bg-white text-[#1D1C1A] hover:bg-[#FFF0E6]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                            isSelected
                              ? 'bg-[#F58C56] text-white'
                              : 'bg-[#FAF7F2] text-[#1D1C1A]'
                          }`}
                        >
                          {p.code}
                        </span>
                        <span className="truncate text-xs font-bold">{p.title}</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className={isSelected ? 'text-white/75' : 'text-[#8C837A]'}>
                          {storeLabels}
                        </span>
                        {p.hasBeenPromoted && (
                          <span className="rounded-full bg-amber-100 px-1.5 py-0.2 font-extrabold text-amber-800">
                            Promoted {p.promotedCount}x
                          </span>
                        )}
                      </div>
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
