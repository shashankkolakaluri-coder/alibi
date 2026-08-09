const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;

async function kvFetch(path, options = {}) {
  if (!KV_URL || !KV_TOKEN) {
    throw new Error(
      'Missing KV_REST_API_URL / KV_REST_API_TOKEN env vars. Provision a KV store in the Vercel dashboard and link it to this project.'
    );
  }
  const res = await fetch(`${KV_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KV request failed (${res.status}): ${text}`);
  }
  return res.json();
}

function planKey(id) {
  return `plan:${id}`;
}

export async function getPlan(id) {
  const data = await kvFetch(`/get/${encodeURIComponent(planKey(id))}`);
  if (!data.result) return null;
  return JSON.parse(data.result);
}

export async function savePlan(plan) {
  await kvFetch(`/set/${encodeURIComponent(planKey(plan.id))}`, {
    method: 'POST',
    body: JSON.stringify(plan),
  });
}
