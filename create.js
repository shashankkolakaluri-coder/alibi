import { createPlan, fetchPlan } from '/api-client.js';

const form = document.getElementById('create-form');
const errorBox = document.getElementById('error');
const submitBtn = document.getElementById('submit-btn');
const successCard = document.getElementById('success');
const shareLink = document.getElementById('share-link');
const openLink = document.getElementById('open-link');
const copyBtn = document.getElementById('copy-btn');
const deadlineInput = document.getElementById('deadline');

function defaultDeadline() {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
deadlineInput.value = defaultDeadline();

async function applyPrefill() {
  const params = new URLSearchParams(location.search);
  const prefillId = params.get('prefill');
  if (!prefillId) return;

  try {
    const old = await fetchPlan(prefillId);
    document.getElementById('title').value = old.title || '';
    document.getElementById('description').value = old.description || '';
    const timeInputs = document.querySelectorAll('.time-option');
    (old.timeOptions || []).forEach((t, i) => {
      if (timeInputs[i]) timeInputs[i].value = t;
    });
    document.getElementById('threshold').value = old.threshold || 3;
    // deadline intentionally left at the default 3-days-out value, not the old expired deadline
  } catch {
    // stale/invalid prefill id — silently fall back to a blank form
  }
}
applyPrefill();

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add('show');
}
function clearError() {
  errorBox.textContent = '';
  errorBox.classList.remove('show');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError();

  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const timeOptions = Array.from(document.querySelectorAll('.time-option'))
    .map((el) => el.value.trim())
    .filter(Boolean);
  const threshold = Number(document.getElementById('threshold').value);
  const deadlineLocal = deadlineInput.value;

  if (timeOptions.length < 2) {
    showError('Add at least two candidate times.');
    return;
  }
  if (!threshold || threshold < 1) {
    showError('Threshold must be at least 1.');
    return;
  }
  if (!deadlineLocal) {
    showError('Pick a response deadline.');
    return;
  }
  const deadline = new Date(deadlineLocal).toISOString();

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sealing…';

  try {
    const result = await createPlan({ title, description, timeOptions, threshold, deadline });
    const url = `${location.origin}${result.url}`;
    shareLink.value = url;
    openLink.href = result.url;
    form.style.display = 'none';
    successCard.style.display = 'block';
  } catch (err) {
    showError(err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Seal the Plan';
  }
});

copyBtn.addEventListener('click', async () => {
  shareLink.select();
  try {
    await navigator.clipboard.writeText(shareLink.value);
    copyBtn.textContent = 'Copied';
    setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
  } catch {
    // clipboard API unavailable — selection above lets the user copy manually
  }
});
