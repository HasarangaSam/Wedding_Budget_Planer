/**
 * Sri Lankan phone numbers for WhatsApp and tel: links.
 * "077 123 4567", "+94 77 123 4567", "0094771234567" → "94771234567". Returns null if it doesn't look like a number.
 */
export function toIntlDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "94" + d.slice(1);
  else if (d.length === 9) d = "94" + d;
  if (!/^\d{8,15}$/.test(d)) return null;
  return d;
}

export const whatsappLink = (phone: string | null | undefined) => {
  const d = toIntlDigits(phone);
  return d ? `https://wa.me/${d}` : null;
};

export const telLink = (phone: string | null | undefined) => {
  const d = toIntlDigits(phone);
  return d ? `tel:+${d}` : null;
};
