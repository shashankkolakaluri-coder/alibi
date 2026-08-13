import { fetchPlan, submitRsvp } from '/api-client.js';

const content = document.getElementById('content');

function planIdFromPath() {
  const parts = location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

function esc(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

let currentPlan = null;
let selectedResponse = null;
let selectedTimes = new Set();

async function load() {
  const id = planIdFromPath();
  try {
    currentPlan = await fetchPlan(id);
    render();
  } catch (err) {
    content.innerHTML = `<p class="lede">Couldn't load this plan: ${esc(err.message)}</p>`;
  }
}

function render() {
  const plan = currentPlan;
  if (plan.status === 'open') return renderOpen(plan);
  if (plan.status === 'revealed') return renderRevealed(plan);
  if (plan.status === 'expired') return renderExpired(plan);
}

function renderOpen(plan) {
  const pct = Math.min(100, Math.round((plan.yesCount / plan.threshold) * 100));
  content.innerHTML = `
    <div class="status-stamp open">SEALED — OPEN</div>
    <h1 style="margin-top:14px;">${esc(plan.title)}</h1>
    ${plan.description ? `<p class="lede">${esc(plan.description)}</p>` : ''}

    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    <div class="progress-label">${plan.yesCount} of ${plan.threshold} needed to unseal · ${plan.responseCount} response(s) so far</div>
    <p class="muted" style="margin-top:6px;">Nobody's answers — not even that they responded — show until the threshold hits.</p>
  `;

  const formCard = document.createElement('div');
  formCard.className = 'card';
  formCard.innerHTML = `
    <div id="error-box" class="error-box"></div>
    <div class="field">
      <label>Your name</label>
      <input type="text" id="rsvp-name" placeholder="How should this appear if it unseals" />
    </div>
    <div class="field">
      <label>Your answer</label>
      <div class="option-group" id="response-pills">
        <div class="option-pill" data-value="yes">Yes</div>
        <div class="option-pill" data-value="maybe">Maybe</div>
        <div class="option-pill" data-value="no">No</div>
      </div>
    </div>
    <div class="field">
      <label>Times that work for you</label>
      <div id="time-choices"></div>
    </div>
    <button class="btn-primary" id="rsvp-submit" style="width:100%;">Send Answer</button>
  `;
  content.after(formCard);
  content.parentElement.querySelectorAll('.card:not(:first-child)').forEach((el) => {
    if (el !== formCard) el.remove();
  });

  const timeChoicesEl = formCard.querySelector('#time-choices');
  plan.timeOptions.forEach((t) => {
    const row = document.createElement('label');
    row.className = 'time-choice';
    row.innerHTML = `<input type="checkbox" value="${esc(t)}" /> <span>${esc(t)}</span>`;
    timeChoicesEl.appendChild(row);
  });

  formCard.querySelectorAll('.option-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      formCard.querySelectorAll('.option-pill').forEach((p) => p.classList.remove('selected'));
      pill.classList.add('selected');
      selectedResponse = pill.dataset.value;
    });
  });

  formCard.querySelector('#rsvp-submit').addEventListener('click', async () => {
    const errBox = formCard.querySelector('#error-box');
    errBox.classList.remove('show');

    const name = formCard.querySelector('#rsvp-name').value.trim();
    const timeChoices = Array.from(formCard.querySelectorAll('.time-choice input:checked')).map((i) => i.value);

    if (!name) return showError(errBox, 'Enter your name.');
    if (!selectedResponse) return showError(errBox, 'Pick yes, no, or maybe.');

    const btn = formCard.querySelector('#rsvp-submit');
    btn.disabled = true;
    btn.textContent = 'Sending…';

    try {
      const { ok, plan: updated } = await submitRsvp({
        planId: plan.id,
        name,
        response: selectedResponse,
        timeChoices,
      });
      currentPlan = updated;
      formCard.remove();
      render();
      if (!ok) {
        // plan flipped to expired/revealed between load and submit — re-render already shows correct state
      }
    } catch (err) {
      showError(errBox, err.message);
      btn.disabled = false;
      btn.textContent = 'Send Answer';
    }
  });
}

function showError(box, msg) {
  box.textContent = msg;
  box.classList.add('show');
}

function renderRevealed(plan) {
  const rows = plan.rsvps.map((r) => `
    <div class="time-choice" style="cursor:default;">
      <div style="flex:1;">
        <strong>${esc(r.name)}</strong>
        ${r.timeChoices.length ? `<div class="muted">${r.timeChoices.map(esc).join(', ')}</div>` : ''}
      </div>
      <span class="option-pill selected" data-value="${r.response}" style="flex:none;padding:6px 12px;">${esc(r.response)}</span>
    </div>
  `).join('');

  content.innerHTML = `
    <div class="status-stamp revealed">UNSEALED</div>
    <h1 style="margin-top:14px;">${esc(plan.title)}</h1>
    ${plan.description ? `<p class="lede">${esc(plan.description)}</p>` : ''}
    <p class="progress-label" style="margin-bottom:16px;">${plan.yesCount} yes · ${plan.responseCount} total responses</p>
    <div class="stack">${rows || '<p class="muted">No responses.</p>'}</div>
  `;
}

function renderExpired(plan) {
  content.innerHTML = `
    <div class="status-stamp expired">EXPIRED</div>
    <h1 style="margin-top:14px;">${esc(plan.title)}</h1>
    ${plan.description ? `<p class="lede">${esc(plan.description)}</p>` : ''}
    <p class="muted">This plan didn't reach ${plan.threshold} yes-responses before the deadline (${fmtDate(plan.deadline)}), so it never unsealed.</p>
    <a class="btn btn-primary" href="/" style="margin-top:20px;">Propose a New Time</a>
  `;
}

load();
