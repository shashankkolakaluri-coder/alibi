async function parseJson(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

export async function createPlan(payload) {
  const res = await fetch('/api/create-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export async function fetchPlan(id) {
  const res = await fetch(`/api/plan?id=${encodeURIComponent(id)}`);
  const data = await parseJson(res);
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export async function submitRsvp(payload) {
  const res = await fetch('/api/rsvp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok && res.status !== 409) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return { ok: res.ok, status: res.status, plan: data };
}
