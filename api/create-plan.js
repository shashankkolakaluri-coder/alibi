import { randomBytes } from 'crypto';
import { savePlan } from '../lib/storage.js';

function generateId() {
  return randomBytes(6).toString('base64url');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { title, description, timeOptions, threshold, deadline } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }

  const cleanTimeOptions = Array.isArray(timeOptions)
    ? timeOptions.map((t) => String(t).trim()).filter(Boolean)
    : [];
  if (cleanTimeOptions.length < 2 || cleanTimeOptions.length > 3) {
    res.status(400).json({ error: 'timeOptions must contain 2-3 candidate times' });
    return;
  }

  const thresholdNum = Number(threshold);
  if (!Number.isInteger(thresholdNum) || thresholdNum < 1) {
    res.status(400).json({ error: 'threshold must be a positive integer' });
    return;
  }

  if (!deadline || Number.isNaN(Date.parse(deadline))) {
    res.status(400).json({ error: 'deadline must be a valid date' });
    return;
  }
  if (Date.parse(deadline) <= Date.now()) {
    res.status(400).json({ error: 'deadline must be in the future' });
    return;
  }

  const plan = {
    id: generateId(),
    title: title.trim(),
    description: (description || '').trim(),
    timeOptions: cleanTimeOptions,
    threshold: thresholdNum,
    deadline: new Date(deadline).toISOString(),
    createdAt: new Date().toISOString(),
    status: 'open',
    rsvps: [],
  };

  try {
    await savePlan(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
    return;
  }

  res.status(201).json({ id: plan.id, url: `/plan/${plan.id}` });
}
