(() => {
  const cleanText = (s) => (s || '').replace(/\s+/g, ' ').trim();

  const isVisible = (el) => {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const hrefLower = (window.location.href || '').toLowerCase();
  const detectPlatform = () => {
    if (hrefLower.includes('tiktok.com')) return 'tiktok';
    if (hrefLower.includes('lazada.')) return 'lazada';
    if (hrefLower.includes('pinduoduo.com') || hrefLower.includes('yangkeduo.com')) return 'pinduoduo';
    if (hrefLower.includes('shopee.')) return 'shopee';
    return null;
  };

  const platform = detectPlatform();
  if (!platform) {
    return {
      ok: false,
      notSupportedPage: true,
      finalUrl: window.location.href,
    };
  }

  let ldProduct = null;
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item && (item['@type'] === 'Product' || String(item['@type'] || '').includes('Product'))) {
          ldProduct = item;
          break;
        }
      }
    } catch {}
    if (ldProduct) break;
  }

  const parsePriceNumber = (text, allowBareNumber = false) => {
    if (!text) return null;
    const scrubbed = text.replace(/\d+\s*x\s*(?:RM|MYR|¥|￥)?\s*[\d,]+(?:\.\d{1,2})?/gi, ' ');
    const m = scrubbed.match(/(?:RM|MYR|¥|￥)\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (m) {
      const num = Number(m[1].replace(/,/g, ''));
      return Number.isFinite(num) && num > 0 && num < 500000 ? Number(num.toFixed(2)) : null;
    }
    if (allowBareNumber) {
      const bare = scrubbed.match(/\b([\d,]+\.\d{1,2})\b/) || scrubbed.match(/\b([\d,]{1,6})\b/);
      if (bare) {
        const num = Number(bare[1].replace(/,/g, ''));
        return Number.isFinite(num) && num > 0 && num < 500000 ? Number(num.toFixed(2)) : null;
      }
    }
    return null;
  };

  const isSlashedPriceEl = (el) => {
    if (!el) return true;
    if (el.closest('del, s, strike')) return true;
    let cur = el;
    for (let depth = 0; cur && depth < 5; depth++) {
      const cls = String(cur.className || '').toLowerCase();
      if (
        cls.includes('deleted') ||
        cls.includes('originalprice') ||
        cls.includes('origin-price') ||
        cls.includes('original-price') ||
        cls.includes('pdp-price_type_deleted') ||
        cls.includes('slash') ||
        cls.includes('crossed') ||
        cls.includes('line-through')
      ) {
        return true;
      }
      const st = window.getComputedStyle(cur);
      if ((st.textDecorationLine || '').includes('line-through')) return true;
      cur = cur.parentElement;
    }
    return false;
  };

  let price = null;
  const priceSelectors = [
    { sel: '.nt0EaI .pyzxvq', bare: false },
    { sel: '.pyzxvq.pw3J3G', bare: false },
    { sel: '.nt0EaI', bare: false },
    { sel: '[class*="product-briefing"] .pyzxvq', bare: false },
    { sel: '.pqTWkA', bare: false },
    { sel: '.pdp-v2-product-price-content-salePrice', bare: true },
    { sel: '.pdp-v2-product-price-content-salePrice-amount', bare: true },
    { sel: '.pdp-mod-product-price-v2 [class*="salePrice"]', bare: true },
    { sel: '.pdp-product-price .pdp-price_type_normal', bare: true },
    { sel: '.pdp-price_type_normal', bare: true },
    { sel: '.pdp-price_color_orange', bare: true },
    { sel: '.pdp-product-price .pdp-price:not(.pdp-price_type_deleted)', bare: true },
    { sel: '.pdp-price:not(.pdp-price_type_deleted)', bare: true },
  ];

  for (const { sel, bare } of priceSelectors) {
    for (const el of document.querySelectorAll(sel)) {
      if (!isVisible(el) || isSlashedPriceEl(el)) continue;
      const txt = cleanText(el.innerText || el.textContent);
      const val = parsePriceNumber(txt, bare);
      if (val !== null) {
        price = val;
        break;
      }
    }
    if (price !== null) break;
  }

  if (price === null) {
    const candidates = [];
    for (const el of document.querySelectorAll('div, span, p, strong')) {
      if (el.children.length > 3) continue;
      if (!isVisible(el) || isSlashedPriceEl(el)) continue;
      const txt = cleanText(el.innerText || '');
      if (!txt || txt.length > 48) continue;
      if (!/(?:RM|MYR|¥|￥)\s*\d/.test(txt)) continue;
      if (/\d+\s*x\s*(?:RM|MYR)/i.test(txt) || /installment/i.test(txt)) continue;
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0 || rect.top > 950) continue;
      const val = parsePriceNumber(txt);
      if (val !== null) {
        candidates.push({ val, fs: parseFloat(style.fontSize) || 14, top: rect.top });
      }
    }
    candidates.sort((a, b) => b.fs - a.fs || a.top - b.top);
    if (candidates.length > 0) price = candidates[0].val;
  }

  if (price === null && ldProduct?.offers) {
    const offerList = Array.isArray(ldProduct.offers) ? ldProduct.offers : [ldProduct.offers];
    const offerPrices = offerList
      .map((o) => Number(o?.lowPrice ?? o?.price))
      .filter((n) => Number.isFinite(n) && n > 0 && n < 500000);
    if (offerPrices.length > 0) price = Number(Math.min(...offerPrices).toFixed(2));
  }

  // Sold count
  const parseCompactCount = (raw) => {
    if (!raw) return null;
    const m = String(raw).replace(/,/g, '').match(/([\d.]+)\s*([kKmM])?/);
    if (!m) return null;
    let num = Number(m[1]);
    if (!Number.isFinite(num)) return null;
    const unit = (m[2] || '').toLowerCase();
    if (unit === 'k') num *= 1000;
    else if (unit === 'm') num *= 1000000;
    return Math.max(0, Math.round(num));
  };

  let soldCount = null;
  for (const sel of ['.Ocv3B8 .PfWbfd', '.Ocv3B8']) {
    for (const el of document.querySelectorAll(sel)) {
      const txt = cleanText(el.innerText || el.textContent);
      const m = txt.match(/([\d.,]+\s*[kKmM]?\+?)/);
      if (m) {
        const parsed = parseCompactCount(m[1]);
        if (parsed !== null) {
          soldCount = parsed;
          break;
        }
      }
    }
    if (soldCount !== null) break;
  }
  if (soldCount === null) {
    const bodyHead = cleanText(document.body?.innerText || '').slice(0, 4500);
    const soldMatch = bodyHead.match(/([\d.,]+\s*[kKmM]?\+?)\s*(?:sold|terjual)/i);
    if (soldMatch) soldCount = parseCompactCount(soldMatch[1]);
  }
  if (soldCount === null && ldProduct?.aggregateRating?.ratingCount) {
    const rc = Number(ldProduct.aggregateRating.ratingCount);
    if (Number.isFinite(rc) && rc >= 0) soldCount = Math.round(rc);
  }

  // Rating
  let rating = null;
  for (const sel of [
    '.product-rating-overview__rating-score',
    '[class*="product-briefing"] ._1k47d8',
    '.container-star-v2-score',
    '.pdp-review-summary-v2 .container-star-v2-score',
    '.score-average',
  ]) {
    for (const el of document.querySelectorAll(sel)) {
      const txt = cleanText(el.innerText || el.textContent);
      const m = txt.match(/([1-5](?:\.\d+)?)/);
      if (m) {
        const val = Number(m[1]);
        if (Number.isFinite(val) && val >= 1 && val <= 5) {
          rating = Number(val.toFixed(1));
          break;
        }
      }
    }
    if (rating !== null) break;
  }
  if (rating === null && ldProduct?.aggregateRating?.ratingValue) {
    const r = Number(ldProduct.aggregateRating.ratingValue);
    if (Number.isFinite(r) && r >= 1 && r <= 5) rating = Number(r.toFixed(1));
  }

  // Title
  let title = '';
  const heading = document.querySelector(
    'h1.pdp-mod-product-badge-title-v2, h1.pdp-mod-product-badge-title, h1, [class*="product-briefing"] span, [data-testid="pdp-product-title"]'
  );
  if (heading) {
    title = cleanText(heading.innerText || heading.textContent).replace(/^(?:Mall|Preferred\+?)\s+/i, '');
  }
  if (!title || title.length < 3) {
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
    title = cleanText(ogTitle) || cleanText(document.title);
  }
  title = title
    .replace(/\s*\|\s*Shopee Malaysia.*$/i, '')
    .replace(/\s*\|\s*Lazada.*$/i, '')
    .replace(/\s*-\s*Shopee Malaysia.*$/i, '')
    .trim();

  // Category breadcrumb hint
  const categoryParts = [];
  const pushCatPart = (raw) => {
    const clean = cleanText(raw);
    if (!clean || clean.length < 2 || clean.length > 80) return;
    if (/^(?:home|all categories?|shopee|lazada|tiktok|pinduoduo)$/i.test(clean)) return;
    if (title && clean.toLowerCase() === title.toLowerCase()) return;
    if (!categoryParts.includes(clean)) categoryParts.push(clean);
  };
  if (ldProduct?.category) {
    const rawCat = Array.isArray(ldProduct.category)
      ? ldProduct.category.join(' > ')
      : String(ldProduct.category || '');
    for (const seg of rawCat.split(/[>/|]/)) pushCatPart(seg);
  }
  for (const sel of [
    '#J_breadcrumb li',
    '.breadcrumb_item',
    '.breadcrumb a',
    '[class*="breadcrumb"] a',
    'nav[aria-label*="breadcrumb" i] a',
  ]) {
    for (const el of document.querySelectorAll(sel)) {
      pushCatPart(el.innerText || el.textContent);
    }
  }
  const categoryHint = categoryParts.slice(0, 6).join(' > ');

  // Gallery Images (up to 12 full-res HD)
  const normalizeImageUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    let u = rawUrl.trim();
    if (u.startsWith('//')) u = 'https:' + u;
    if (!/^https?:\/\//i.test(u) || /^data:/i.test(u)) return '';
    const lower = u.toLowerCase();
    if (
      lower.includes('deo.shopeemobile.com') ||
      lower.includes('.svg') ||
      lower.includes('badge') ||
      lower.includes('icon') ||
      lower.includes('/tps/') ||
      lower.includes('spacer') ||
      lower.includes('placeholder')
    ) {
      return '';
    }
    if (lower.includes('susercontent.com/file/')) {
      u = u.replace(/@resize_w\d+_nl(?:\.webp)?$/i, '').replace(/_tn$/i, '');
    } else if (
      lower.includes('lazcdn.com/') ||
      lower.includes('slatic.net/') ||
      lower.includes('alicdn.com/')
    ) {
      u = u.replace(
        /(?:_\d+x\d+(?:q\d+)?\.(?:jpg|jpeg|png|webp)(?:_\.webp)?|_\d+x\d+q\d+\.webp)$/i,
        ''
      );
      u = u.replace(/\.(jpg|jpeg|png)_\.webp$/i, '.$1');
    }
    return u;
  };

  const getImgSrc = (el) =>
    el?.getAttribute('src') ||
    el?.getAttribute('data-src') ||
    el?.getAttribute('data-ks-lazyload') ||
    el?.getAttribute('data-lazy-src') ||
    el?.currentSrc ||
    '';

  const primaryImages = [];
  const secondaryImages = [];
  const seen = new Set();

  const pushImg = (rawUrl, isSecondary = false) => {
    const norm = normalizeImageUrl(rawUrl);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);
    if (isSecondary) secondaryImages.push(norm);
    else primaryImages.push(norm);
  };

  for (const el of document.querySelectorAll('section.C21rQm .VmNEQ6 img, section.C21rQm img.e3bgiU')) {
    pushImg(getImgSrc(el), false);
  }
  for (const thumb of document.querySelectorAll('section.C21rQm .qIctnQ')) {
    const hasVideoOverlay = Boolean(thumb.querySelector('.emXGWZ, img[alt*="video"]'));
    const imgEl = thumb.querySelector('picture img, img.P39yUt, img');
    const src = getImgSrc(imgEl);
    if (src) pushImg(src, hasVideoOverlay || /_cover(?:@|$)/i.test(src));
  }

  for (const el of document.querySelectorAll(
    '.gallery-preview-panel-v2__image, #module_item_gallery_1 .gallery-preview-panel-v2 img, .gallery-preview-panel__image, #module_item_gallery_1 .gallery-preview-panel img'
  )) {
    pushImg(getImgSrc(el), false);
  }
  for (const el of document.querySelectorAll(
    '.item-gallery-v2__thumbnail-image, #module_item_gallery_1 .item-gallery-v2__thumbnail img, .item-gallery__thumbnail-image, .item-gallery__image-wrapper img, #module_item_gallery_1 .next-slick-slide img, #module_item_gallery_1 .item-gallery__thumbnail img'
  )) {
    const thumbWrap = el.closest('.next-slick-slide, .item-gallery__thumbnail, .item-gallery-v2__thumbnail');
    const isVideoThumb = Boolean(thumbWrap?.querySelector('[class*="video"], .lazada-ic-Video'));
    pushImg(getImgSrc(el), isVideoThumb);
  }

  if (hrefLower.includes('lazada.')) {
    if (ldProduct?.image) {
      const ldImgs = Array.isArray(ldProduct.image) ? ldProduct.image : [ldProduct.image];
      for (const u of ldImgs) pushImg(String(u || ''), false);
    }
    for (const s of document.querySelectorAll('script:not([src])')) {
      const st = s.textContent || '';
      if (!st.includes('lazcdn.com/') && !st.includes('slatic.net/')) continue;
      if (!/gallery|galleries|media|module_item_gallery/i.test(st)) continue;
      const galleryMatches = st.matchAll(
        /(?:https?:)?\/\/(?:[a-z0-9-]+\.)*(?:lazcdn\.com|slatic\.net)\/(?:g\/p|g\/ff|p)\/[A-Za-z0-9_./-]+\.(?:jpg|jpeg|png|webp)(?:_[0-9x]+q?\d*\.(?:jpg|jpeg|png|webp)(?:_\.webp)?)?/gi
      );
      for (const m of galleryMatches) {
        pushImg(m[0], false);
        if (primaryImages.length >= 12) break;
      }
      if (primaryImages.length >= 12) break;
    }
  }

  if (primaryImages.length === 0 && secondaryImages.length === 0) {
    for (const el of document.querySelectorAll('img')) {
      const src = getImgSrc(el);
      if (!src) continue;
      if (src.includes('susercontent.com/file/')) {
        pushImg(src, /_cover(?:@|$)/i.test(src));
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width >= 150 && rect.height >= 150 && rect.top < 950) {
        pushImg(src, false);
      }
    }
  }

  const images = [...primaryImages, ...secondaryImages].slice(0, 12);

  return {
    ok: true,
    platform,
    finalUrl: window.location.href,
    title,
    categoryHint,
    price,
    rating,
    soldCount,
    images,
  };
})();
