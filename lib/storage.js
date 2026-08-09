import { put, head } from '@vercel/blob';

function planPathname(id) {
  return `plans/${id}.json`;
}

export async function getPlan(id) {
  let blob;
  try {
    blob = await head(planPathname(id));
  } catch (err) {
    if (err?.status === 404 || /not_found/i.test(err?.message || '')) return null;
    throw err;
  }
  const res = await fetch(blob.url);
  if (!res.ok) throw new Error(`Failed to fetch plan blob (${res.status})`);
  return res.json();
}

export async function savePlan(plan) {
  await put(planPathname(plan.id), JSON.stringify(plan), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}
