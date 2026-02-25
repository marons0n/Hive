/*
 * Lightweight smoke test for the /api/v1/home endpoint.
 *
 * Usage (Node 18+):
 *   API_BASE_URL=http://localhost:8080 ts-node src/scripts/smokeHome.ts
 */

const base = process.env.API_BASE_URL || 'http://localhost:8080';

async function main() {
  const res = await fetch(`${base}/api/v1/home`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`HTTP ${res.status}: ${t}`);
  }

  const json: any = await res.json();

  const ok =
    Array.isArray(json?.categories) &&
    Array.isArray(json?.recentlyViewed) &&
    Array.isArray(json?.forYou);

  if (!ok) {
    throw new Error(`Unexpected shape: ${JSON.stringify(Object.keys(json ?? {}))}`);
  }

  console.log('OK /api/v1/home');
  console.log({
    categories: json.categories.length,
    recentlyViewed: json.recentlyViewed.length,
    forYou: json.forYou.length,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
