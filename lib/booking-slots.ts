export const DEMO_TIME_SLOTS = [
  '09:00 AM',
  '10:30 AM',
  '12:00 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
] as const;

export const DEMO_TIMEZONES = [
  'America/Los_Angeles (PT)',
  'America/Denver (MT)',
  'America/Chicago (CT)',
  'America/New_York (ET)',
] as const;

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type EmailDeliveryStatus = 'pending' | 'sent' | 'not_configured' | 'failed';

export interface DemoDateOption {
  dateIso: string;
  dayShort: string;
  dateShort: string;
  fullLabel: string;
}

const SLOT_CODE_MAP: Record<string, string> = {
  '09:00 AM': '0900',
  '10:30 AM': '1030',
  '12:00 PM': '1200',
  '02:00 PM': '1400',
  '03:30 PM': '1530',
  '05:00 PM': '1700',
};

export function toSlotKey(dateIso: string, timeSlot: string): string {
  const code = SLOT_CODE_MAP[timeSlot];
  if (code) return `${dateIso}_${code}`;
  const digits = timeSlot.replace(/\D/g, '').padStart(4, '0').slice(0, 4);
  return `${dateIso}_${digits}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export function getUpcomingDemoDates(baseDate = new Date(), count = 8): DemoDateOption[] {
  const results: DemoDateOption[] = [];
  const cursor = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  // Start from tomorrow so every visitor has open upcoming slots
  cursor.setDate(cursor.getDate() + 1);

  while (results.length < count) {
    // Skip Sundays (0) so Mon-Sat business days are offered
    if (cursor.getDay() !== 0) {
      const yyyy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      const dateIso = `${yyyy}-${mm}-${dd}`;
      const dayShort = cursor.toLocaleDateString('en-US', { weekday: 'short' });
      const dateShort = cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullLabel = cursor.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      results.push({ dateIso, dayShort, dateShort, fullLabel });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return results;
}

export function generateBookingCode(seed = Date.now()): string {
  const tail = Math.abs(seed).toString(36).toUpperCase().slice(-4).padStart(4, '0');
  const rand = Math.floor(10 + Math.random() * 89);
  return `VQ-${tail}${rand}`;
}

export function generateBookingId(seed = Date.now()): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `bk_${seed}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeEmailHeader(raw: string): string {
  return raw.replace(/[\r\n]+/g, ' ').trim();
}

export function isValidEmailAddress(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160) return false;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(trimmed);
}

export function validateWebhookUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
