import type { APIRoute } from 'astro';

const GEOAPIFY_AUTOCOMPLETE_URL = 'https://api.geoapify.com/v1/geocode/autocomplete';

function getGeoapifyKey(): string {
  return String(
    process.env.PUBLIC_GEOAPIFY_API_KEY ||
      import.meta.env.PUBLIC_GEOAPIFY_API_KEY ||
      process.env.GEOAPIFY_API_KEY ||
      ''
  ).trim();
}

export const GET: APIRoute = async ({ url }) => {
  const apiKey = getGeoapifyKey();
  if (!apiKey) {
    return new Response(JSON.stringify({ enabled: false, results: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const query = String(url.searchParams.get('text') || '').trim();
  if (query.length < 3) {
    return new Response(JSON.stringify({ enabled: true, results: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const upstreamUrl =
      `${GEOAPIFY_AUTOCOMPLETE_URL}?text=${encodeURIComponent(query)}` +
      `&filter=countrycode:ca&format=json&limit=5&apiKey=${encodeURIComponent(apiKey)}`;

    const resp = await fetch(upstreamUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });

    if (!resp.ok) {
      return new Response(JSON.stringify({ enabled: true, results: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await resp.json();
    const rawList = Array.isArray(data?.results)
      ? data.results
      : Array.isArray(data?.features)
        ? data.features.map((f: { properties?: Record<string, unknown> }) => f?.properties || {})
        : [];

    const results = rawList
      .map((r: Record<string, unknown>) => ({
        formatted: String(r?.formatted || '').trim(),
        address_line1: String(r?.address_line1 || '').trim(),
        address_line2: String(r?.address_line2 || '').trim(),
      }))
      .filter((r: { formatted: string }) => r.formatted.length > 0)
      .slice(0, 5);

    return new Response(JSON.stringify({ enabled: true, results }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'private, max-age=60',
      },
    });
  } catch {
    return new Response(JSON.stringify({ enabled: true, results: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
