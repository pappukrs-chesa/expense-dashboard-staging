// Frontend port of chesa_api_gateway/src/utils/sapTextSanitizer.js
// Must stay in sync — same logic, same limits.
//
// SAP B1 uses nvarchar (UCS-2 / BMP-only). Characters outside the Basic
// Multilingual Plane (emojis etc.) cause -5002 errors or data corruption.
//
// Field limits (SAP B1 10.0+):
//   Memo (OJDT.Memo)               → 254 chars
//   LineMemo (JDT1.LineMemo)       → 254 chars  (UI shows ~50)
//   Remarks (OVPM.Remarks)         → 254 chars
//   JournalRemarks (OVPM.JrnlMemo) → 254 chars
//   Decription (VPM2/VPM4)         → 100 chars  (SAP's own typo)

// ── Regex patterns (compiled once) ──────────────────────────────────
const RE_SURROGATE_PAIR = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
const RE_LONE_SURROGATE = /[\uD800-\uDFFF]/g;
const RE_NULL = /\x00/g;
// eslint-disable-next-line no-control-regex
const RE_CONTROL = /[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const RE_WHITESPACE = /[\r\n\t]+/g;
const RE_MULTI_SPACE = / {2,}/g;

/**
 * Core sanitizer — strips everything SAP can't handle and truncates.
 */
export function sanitizeForSAP(text, maxLength = 254) {
  if (text === null || text === undefined || text === '') return '';

  let s = String(text);

  s = s.replace(RE_SURROGATE_PAIR, '');
  s = s.replace(RE_LONE_SURROGATE, '');
  s = s.replace(RE_NULL, '');
  s = s.replace(RE_CONTROL, '');
  s = s.replace(RE_WHITESPACE, ' ');
  s = s.replace(RE_MULTI_SPACE, ' ');
  s = s.trim();

  if (s.length > maxLength) {
    s = s.slice(0, maxLength - 1) + '\u2026'; // …
  }

  return s;
}

/**
 * Enhanced sanitizer that returns both the cleaned text AND a report
 * of what changed — used by the preview UI to show before/after diffs.
 *
 * @param {*}      text
 * @param {number} maxLength
 * @returns {{ text: string, original: string, warnings: Array<{type: string, detail: string}>, changed: boolean }}
 */
export function sanitizeWithReport(text, maxLength = 254) {
  const original = text === null || text === undefined ? '' : String(text);
  if (original === '') return { text: '', original: '', warnings: [], changed: false };

  const warnings = [];
  let s = original;

  // 1. Emojis / non-BMP
  const emojiStripped = s.replace(RE_SURROGATE_PAIR, '');
  if (emojiStripped !== s) {
    const count = (s.length - emojiStripped.length) / 2; // surrogate pairs are 2 chars each
    warnings.push({ type: 'emoji_removed', detail: `Removed ${count} emoji(s)` });
    s = emojiStripped;
  }
  const surrogateStripped = s.replace(RE_LONE_SURROGATE, '');
  if (surrogateStripped !== s) {
    if (!warnings.some(w => w.type === 'emoji_removed')) {
      warnings.push({ type: 'emoji_removed', detail: 'Removed invalid characters' });
    }
    s = surrogateStripped;
  }

  // 2. NULL bytes
  const nullStripped = s.replace(RE_NULL, '');
  if (nullStripped !== s) {
    warnings.push({ type: 'null_bytes', detail: 'Removed null bytes' });
    s = nullStripped;
  }

  // 3. Control chars
  const ctrlStripped = s.replace(RE_CONTROL, '');
  if (ctrlStripped !== s) {
    warnings.push({ type: 'control_chars', detail: 'Removed control characters' });
    s = ctrlStripped;
  }

  // 4. Whitespace normalization
  const wsNormalized = s.replace(RE_WHITESPACE, ' ').replace(RE_MULTI_SPACE, ' ');
  if (wsNormalized !== s) {
    warnings.push({ type: 'whitespace', detail: 'Normalized whitespace/newlines' });
    s = wsNormalized;
  }

  s = s.trim();

  // 5. Truncation
  if (s.length > maxLength) {
    warnings.push({ type: 'truncated', detail: `Truncated from ${s.length} to ${maxLength} chars` });
    s = s.slice(0, maxLength - 1) + '\u2026';
  }

  return { text: s, original, warnings, changed: s !== original };
}

// ── Field-specific wrappers ──────────────────────────────────────────

export const sanitizeMemo = (text) => sanitizeForSAP(text, 254);
export const sanitizeLineMemo = (text) => sanitizeForSAP(text, 254);
export const sanitizeRemarks = (text) => sanitizeForSAP(text, 254);
export const sanitizeJournalRemarks = (text) => sanitizeForSAP(text, 254);
export const sanitizeDecription = (text) => sanitizeForSAP(text, 100);

// Field-specific report wrappers
export const sanitizeMemoReport = (text) => sanitizeWithReport(text, 254);
export const sanitizeLineMemoReport = (text) => sanitizeWithReport(text, 254);
export const sanitizeRemarksReport = (text) => sanitizeWithReport(text, 254);
export const sanitizeDecriptionReport = (text) => sanitizeWithReport(text, 100);

// ── SAP field limits (for char counters) ─────────────────────────────
export const SAP_LIMITS = {
  Memo: 254,
  LineMemo: 254,
  Remarks: 254,
  JournalRemarks: 254,
  Decription: 100,
};

// ── High-level builders ──────────────────────────────────────────────

/**
 * Build a LineMemo / Decription keeping identifiers in first ~50 chars.
 * Format: "CustomerName - SC XXXXX - TADA XX" + optional suffix
 */
export function buildLineMemo({ customerName, serviceCallId, tadaId, suffix = '', maxLength = 254 }) {
  const scId = serviceCallId || '-';
  const tail = ` - SC ${scId} - TADA ${tadaId}`;
  const nameMaxLen = Math.max(5, 50 - tail.length);
  let name = sanitizeForSAP(customerName || '', nameMaxLen);

  let base = `${name}${tail}`;
  if (suffix) {
    const safeSuffix = sanitizeForSAP(suffix, maxLength - base.length - 1);
    if (safeSuffix) base += ` ${safeSuffix}`;
  }

  return sanitizeForSAP(base, maxLength);
}

/**
 * Build document-level Memo for TADA journal entries.
 * Format: "TADA-XX | SC:XXXXX | remarks..."
 * Technician name NOT included — already in AccountName on the line.
 */
export function buildJournalMemo({ tadaId, displayName, serviceCallId, remarks }) {
  const base = `TADA-${tadaId} | SC:${serviceCallId || '-'}`;

  if (remarks) {
    const remaining = 254 - base.length - 3;
    if (remaining > 5) {
      const safeRemarks = sanitizeForSAP(remarks, remaining);
      return sanitizeForSAP(`${base} | ${safeRemarks}`, 254);
    }
  }
  return sanitizeForSAP(base, 254);
}

/**
 * Build document-level Remarks for payment flows.
 * Format: "UTR: XXX | HRCode-Name | remarks..."
 */
export function buildPaymentRemarks({ utrNumber, displayName, remarks }) {
  let base = '';
  if (utrNumber) base += `UTR: ${utrNumber} | `;
  base += sanitizeForSAP(displayName, 60);

  if (remarks) {
    const remaining = 254 - base.length - 3;
    if (remaining > 5) {
      base += ` | ${sanitizeForSAP(remarks, remaining)}`;
    }
  }
  return sanitizeForSAP(base, 254);
}
