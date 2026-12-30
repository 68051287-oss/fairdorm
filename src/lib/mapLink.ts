// Map links for dorm pages. A dorm with a pinned spot opens Google Maps right on it;
// without one we can only search by name, which finds the wrong places for small dorms.

type Place = { name: string; address: string | null; lat?: number | null; lng?: number | null };

const near = (lat: number, lng: number) => lat > 5 && lat < 21 && lng > 97 && lng < 106; // inside Thailand

export function hasPin(d: Place) {
  return d.lat != null && d.lng != null;
}

export function mapUrl(d: Place) {
  if (hasPin(d)) return `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.name} ${d.address ?? ""} Lat Krabang Bangkok`)}`;
}

// Reads "13.7299, 100.7782" or a Google Maps link (@lat,lng / q=lat,lng / !3dlat!4dlng)
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  let s = text.trim();
  try { s = decodeURIComponent(s); } catch { /* keep as typed */ }
  const patterns = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/, /^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) {
      const lat = Number(m[1]), lng = Number(m[2]);
      if (near(lat, lng)) return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
    }
  }
  return null;
}

// Short share links (maps.app.goo.gl) only show the spot after following the redirect
export async function resolveLatLng(text: string): Promise<{ lat: number; lng: number } | null> {
  const direct = parseLatLng(text);
  if (direct) return direct;
  let url: URL;
  try { url = new URL(text.trim()); } catch { return null; }
  if (!/(^|\.)(goo\.gl|google\.com|google\.co\.th)$/.test(url.hostname)) return null;
  try {
    let next = url.toString();
    for (let i = 0; i < 4; i++) {
      const res = await fetch(next, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      const loc = res.headers.get("location");
      if (!loc) {
        const body = res.ok ? await res.text() : "";
        return parseLatLng(next) ?? parseLatLng(body.match(/@-?\d+\.\d+,-?\d+\.\d+/)?.[0] ?? "");
      }
      next = new URL(loc, next).toString();
      const found = parseLatLng(next);
      if (found) return found;
    }
  } catch { /* fall through */ }
  return null;
}
