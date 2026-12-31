// Accepts an https link, or a photo uploaded to this server
export const PUBLIC_URL = () => process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`;

export function isImageLink(value) {
  if (typeof value !== 'string' || value.length > 1000) return false;
  const prefix = `${PUBLIC_URL()}/uploads/`;
  if (value.startsWith(prefix)) return /^[a-f0-9-]+\.(jpg|png|webp)$/.test(value.slice(prefix.length));
  return /^https:\/\/[^\s/]+\.[^\s]+$/i.test(value);
}