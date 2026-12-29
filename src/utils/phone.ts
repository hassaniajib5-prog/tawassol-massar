import type { WhatsAppMode } from '../types';

export interface ParsedPhoneResult {
  raw: string;
  normalized: string; // digits with country code, e.g. 212612345678
  secondary?: string;
  status: 'valid' | 'missing' | 'invalid' | 'landline';
}

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

function toWesternDigits(str: string): string {
  return str.replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_INDIC_MAP[ch] ?? ch);
}

function normalizeSingleMoroccanPhone(candidate: string): {
  normalized: string;
  status: 'valid' | 'invalid' | 'landline';
} {
  let digits = toWesternDigits(candidate).replace(/[^\d+]/g, '');
  if (!digits) return { normalized: '', status: 'invalid' };

  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  }
  digits = digits.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Handle Excel mistakes like 2120612345678
  if (digits.startsWith('2120') && digits.length === 13) {
    digits = '212' + digits.slice(4);
  }

  // Already Moroccan international format
  if (digits.startsWith('212') && digits.length === 12) {
    const prefix = digits[3];
    if (prefix === '6' || prefix === '7') {
      return { normalized: digits, status: 'valid' };
    }
    if (prefix === '5') {
      return { normalized: digits, status: 'landline' };
    }
    return { normalized: digits, status: 'invalid' };
  }

  // Local 10-digit format: 06..., 07..., 05...
  if (digits.length === 10 && digits.startsWith('0')) {
    const prefix = digits[1];
    if (prefix === '6' || prefix === '7') {
      return { normalized: '212' + digits.slice(1), status: 'valid' };
    }
    if (prefix === '5') {
      return { normalized: '212' + digits.slice(1), status: 'landline' };
    }
    return { normalized: '', status: 'invalid' };
  }

  // Excel stripped leading 0: 9 digits starting with 6, 7, or 5
  if (digits.length === 9 && /^[567]/.test(digits)) {
    const prefix = digits[0];
    if (prefix === '6' || prefix === '7') {
      return { normalized: '212' + digits, status: 'valid' };
    }
    return { normalized: '212' + digits, status: 'landline' };
  }

  // Accept plausible international numbers (e.g. parents abroad: France +33, Spain +34...)
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith('0')) {
    return { normalized: digits, status: 'valid' };
  }

  return { normalized: '', status: 'invalid' };
}

export function parseMoroccanPhone(rawValue: string | number | undefined | null): ParsedPhoneResult {
  const raw = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();
  if (!raw || raw === '-' || raw === '--' || raw.toLowerCase() === 'null' || raw === '0') {
    return { raw: '', normalized: '', status: 'missing' };
  }

  // Split potential multiple numbers in a single MASSAR cell (e.g. "0612345678 / 0698765432")
  const parts = toWesternDigits(raw)
    .split(/[\/;,|\n]|(?:\s+(?:ou|or|أو|-)\s+)/i)
    .map((p) => p.trim())
    .filter((p) => p.replace(/\D/g, '').length >= 7);

  if (parts.length === 0) {
    return { raw, normalized: '', status: 'invalid' };
  }

  const parsed = parts.map(normalizeSingleMoroccanPhone);
  const validMobile = parsed.find((p) => p.status === 'valid');
  if (validMobile) {
    const otherValid = parsed.find((p) => p.status === 'valid' && p.normalized !== validMobile.normalized);
    return {
      raw,
      normalized: validMobile.normalized,
      secondary: otherValid?.normalized,
      status: 'valid',
    };
  }

  const landline = parsed.find((p) => p.status === 'landline');
  if (landline) {
    return {
      raw,
      normalized: landline.normalized,
      status: 'landline',
    };
  }

  return {
    raw,
    normalized: '',
    status: 'invalid',
  };
}

export function formatPhoneDisplay(normalized: string, fallbackRaw?: string): string {
  if (!normalized) return fallbackRaw?.trim() || '—';
  if (normalized.startsWith('212') && normalized.length === 12) {
    const local = '0' + normalized.slice(3);
    return `${local.slice(0, 2)} ${local.slice(2, 4)} ${local.slice(4, 6)} ${local.slice(6, 8)} ${local.slice(8, 10)}`;
  }
  return `+${normalized}`;
}

export function maskPhoneDisplay(normalized: string, rawFallback?: string): string {
  if (normalized && normalized.startsWith('212') && normalized.length === 12) {
    const local = '0' + normalized.slice(3);
    return `${local.slice(0, 2)} •• •• •• ${local.slice(8, 10)}`;
  }
  const digits = (normalized || rawFallback || '').replace(/\D/g, '');
  if (digits.length >= 4) {
    return `${digits.slice(0, 2)} •••• ${digits.slice(-2)}`;
  }
  return rawFallback?.trim() ? '•• •• ••' : '';
}

export function buildWhatsAppUrl(phoneNormalized: string, message: string, mode: WhatsAppMode = 'wa_me'): string {
  const digits = phoneNormalized.replace(/\D/g, '');
  const encodedText = encodeURIComponent(message);

  switch (mode) {
    case 'web':
      return `https://web.whatsapp.com/send?phone=${digits}&text=${encodedText}`;
    case 'app':
      return `whatsapp://send?phone=${digits}&text=${encodedText}`;
    case 'wa_me':
    default:
      return `https://wa.me/${digits}?text=${encodedText}`;
  }
}
