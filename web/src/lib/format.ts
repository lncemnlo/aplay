const peso = new Intl.NumberFormat('en-PH');

/** "₱30,000–45,000", "From ₱30,000", "Up to ₱50,000" or "Pay not stated". */
export function formatPay(min: number | null, max: number | null): string {
  if (min !== null && max !== null) {
    return min === max ? `₱${peso.format(min)}` : `₱${peso.format(min)}–${peso.format(max)}`;
  }
  if (min !== null) return `From ₱${peso.format(min)}`;
  if (max !== null) return `Up to ₱${peso.format(max)}`;
  return 'Pay not stated';
}

/** "React, Next.js,  react" → ["React", "Next.js", "react"]; the API removes duplicates. */
export function parseStack(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** "45k", "45,000", "₱45000" → 45000; empty → null; anything else → NaN. */
export function parsePesos(text: string): number | null {
  const cleaned = text.replace(/[₱,\s]/g, '').toLowerCase();
  if (!cleaned) return null;
  const match = /^(\d+(?:\.\d+)?)(k?)$/.exec(cleaned);
  if (!match) return Number.NaN;
  const value = Number(match[1]) * (match[2] ? 1000 : 1);
  return Number.isInteger(value) ? value : Number.NaN;
}
