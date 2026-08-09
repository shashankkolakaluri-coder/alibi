import { fetchPlan } from '/api-client.js';

const content = document.getElementById('content');

function planIdFromPath() {
  const parts = location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

async function load() {
  const id = planIdFromPath();
  try {
    const plan = await fetchPlan(id);
    content.innerHTML = `
      <h2>${plan.status.toUpperCase()}</h2>
      <h1>${plan.title}</h1>
      <p class="lede">${plan.description || ''}</p>
      <p class="muted">Full pre-reveal / reveal / expired UI lands in the next build step.</p>
      <pre style="white-space:pre-wrap;font-family:var(--font-mono);font-size:12px;color:var(--text-dim);">${JSON.stringify(plan, null, 2)}</pre>
    `;
  } catch (err) {
    content.innerHTML = `<p class="lede">Couldn't load this plan: ${err.message}</p>`;
  }
}

load();
