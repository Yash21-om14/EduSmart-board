export type DroppedBoardPayload =
  | { kind: 'image'; src: string; name: string }
  | { kind: 'text'; text: string };

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|bmp|avif)(\?.*|#.*)?$/i;

/**
 * Validates that a dropped/pasted image URL uses only https:, http:, or safe raster data:image URIs.
 * Blocks javascript:, data:text/html, data:image/svg+xml, etc.
 */
export function sanitizeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Extracts the underlying `imgurl` from Google Images `google.com/imgres?imgurl=...` URLs,
 * or image targets wrapped inside `google.com/url`.
 */
export function extractGoogleImageTarget(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.includes('google.')) return null;

    if (parsed.pathname.includes('/imgres')) {
      return sanitizeImageUrl(parsed.searchParams.get('imgurl'));
    }

    if (parsed.pathname === '/url') {
      const candidate = sanitizeImageUrl(
        parsed.searchParams.get('imgurl') ||
          parsed.searchParams.get('url') ||
          parsed.searchParams.get('q')
      );
      return candidate && isLikelyImageUrl(candidate) ? candidate : null;
    }
  } catch {
    return null;
  }
  return null;
}

function isLikelyImageUrl(urlStr: string): boolean {
  if (SAFE_DATA_IMAGE_RE.test(urlStr)) return true;
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (IMAGE_EXT_RE.test(parsed.pathname)) return true;
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes('gstatic.com') ||
      host.includes('googleusercontent.com') ||
      host.includes('ggpht.com') ||
      host.includes('unsplash.com') ||
      host.includes('wikimedia.org')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function readFileAsDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function probeImageLoad(src: string, timeoutMs = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs);
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img.naturalWidth > 0);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(false);
      }
    };
    img.src = src;
  });
}

function deriveImageName(src: string, alt?: string | null): string {
  const cleanAlt = alt?.trim();
  if (cleanAlt && cleanAlt.length > 0 && cleanAlt.length <= 60) {
    return cleanAlt;
  }
  if (src.startsWith('data:image/')) {
    return 'Google Image';
  }
  try {
    const parsed = new URL(src);
    const segment = parsed.pathname.split('/').filter(Boolean).pop();
    if (segment && segment.length <= 50) {
      return decodeURIComponent(segment).replace(/\.[^/.]+$/, '') || 'Web Image';
    }
  } catch {
    // Ignore malformed URL
  }
  return 'Web Image';
}

function isTinyOrFaviconImg(imgEl: HTMLImageElement, src: string): boolean {
  const wAttr = Number(imgEl.getAttribute('width') || 0);
  const hAttr = Number(imgEl.getAttribute('height') || 0);
  if ((wAttr > 0 && wAttr <= 24) || (hAttr > 0 && hAttr <= 24)) {
    return true;
  }
  if (/favicon|\/s2\/favicons/i.test(src)) {
    return true;
  }
  return false;
}

/**
 * Parses an HTML5 DataTransfer (drag/drop or clipboard paste) from Google Search,
 * Google Images, web pages, or local files into a safe image or text board payload.
 */
export async function extractDropPayload(
  dataTransfer: DataTransfer
): Promise<DroppedBoardPayload | null> {
  // 1. Direct image files (from desktop or browser file drag)
  if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (const file of Array.from(dataTransfer.files)) {
      if (file.type.startsWith('image/')) {
        const dataUrl = await readFileAsDataUrl(file);
        if (dataUrl) {
          return { kind: 'image', src: dataUrl, name: file.name || 'Dropped Image' };
        }
      }
    }
  }

  // 2. DataTransferItem file entries (Chrome clipboard/drag)
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    for (const item of Array.from(dataTransfer.items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          const dataUrl = await readFileAsDataUrl(file);
          if (dataUrl) {
            return { kind: 'image', src: dataUrl, name: file.name || 'Dropped Image' };
          }
        }
      }
    }
  }

  const rawPlain = (dataTransfer.getData('text/plain') || '').trim();
  const rawUriList = (dataTransfer.getData('text/uri-list') || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('#')) || '';
  const rawHtml = dataTransfer.getData('text/html') || '';

  // 3. Parse HTML safely via DOMParser (no DOM insertion or script execution)
  let htmlImgSrc: string | null = null;
  let htmlImgAlt: string | null = null;
  let htmlLinkTarget: string | null = null;
  let htmlPlainText = '';

  if (rawHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    htmlPlainText = (doc.body?.textContent || '').trim();

    const imgs = Array.from(doc.querySelectorAll('img'));
    for (const imgEl of imgs) {
      const candidateSrc = sanitizeImageUrl(imgEl.getAttribute('src'));
      if (!candidateSrc) continue;
      if (isTinyOrFaviconImg(imgEl, candidateSrc)) continue;
      htmlImgSrc = candidateSrc;
      htmlImgAlt = imgEl.getAttribute('alt');
      const parentAnchor = imgEl.closest('a');
      if (parentAnchor) {
        const href = parentAnchor.getAttribute('href') || '';
        htmlLinkTarget = extractGoogleImageTarget(href);
      }
      break;
    }
  }

  // Check if text/uri-list or text/plain carries a Google /imgres target
  const uriTarget =
    extractGoogleImageTarget(rawUriList) ||
    extractGoogleImageTarget(rawPlain) ||
    htmlLinkTarget;

  // Distinguish: user dragged a highlighted Google text snippet vs. dragged an image
  const plainLooksLikeUrl = /^https?:\/\/\S+$/i.test(rawPlain);
  const plainIsSubstantialText = rawPlain.length > 0 && !plainLooksLikeUrl && rawPlain !== (htmlImgAlt || '').trim();

  if (htmlImgSrc && !plainIsSubstantialText) {
    // Prefer full-res Google imgurl if it loads cleanly; otherwise fall back to guaranteed cached img src
    if (uriTarget && uriTarget !== htmlImgSrc) {
      const ok = await probeImageLoad(uriTarget);
      if (ok) {
        return {
          kind: 'image',
          src: uriTarget,
          name: deriveImageName(uriTarget, htmlImgAlt),
        };
      }
    }
    return {
      kind: 'image',
      src: htmlImgSrc,
      name: deriveImageName(htmlImgSrc, htmlImgAlt),
    };
  }

  // 4. Direct image URL in uri-list or plain text
  const urlCandidate = sanitizeImageUrl(uriTarget || rawUriList || (plainLooksLikeUrl ? rawPlain : ''));
  if (urlCandidate && (uriTarget !== null || isLikelyImageUrl(urlCandidate))) {
    return {
      kind: 'image',
      src: urlCandidate,
      name: deriveImageName(urlCandidate, htmlImgAlt),
    };
  }

  // 5. Fallback to plain text (dragged text snippet from Google Search or webpage)
  const finalText = (rawPlain || htmlPlainText).slice(0, 4000).trim();
  if (finalText) {
    return { kind: 'text', text: finalText };
  }

  return null;
}
