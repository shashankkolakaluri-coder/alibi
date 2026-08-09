import { getPlan, savePlan } from '../lib/storage.js';
import { refreshPlanStatus, publicView } from '../lib/planLogic.js';

const VALID_RESPONSES = ['yes', 'no', 'maybe'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { planId, name, response, timeChoices } = req.body || {};

  if (!planId || typeof planId !== 'string') {
    res.status(400).json({ error: 'planId is required' });
    return;
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!VALID_RESPONSES.includes(response)) {
    res.status(400).json({ error: 'response must be yes, no, or maybe' });
    return;
  }

  let plan;
  try {
    plan = await getPlan(planId);
  } catch (err) {
    res.status(500).json({ error: err.message });
    return;
  }

  if (!plan) {
    res.status(404).json({ error: 'Plan not found' });
    return;
  }

  refreshPlanStatus(plan);

  if (plan.status !== 'open') {
    await savePlan(plan);
    res.status(409).json({ error: `Plan is ${plan.status}`, ...publicView(plan) });
    return;
  }

  plan.rsvps.push({
    name: name.trim(),
    response,
    timeChoices: Array.isArray(timeChoices)
      ? timeChoices.filter((t) => plan.timeOptions.includes(t))
      : [],
    submittedAt: new Date().toISOString(),
  });

  refreshPlanStatus(plan);

  try {
    await savePlan(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
    return;
  }

  res.status(200).json(publicView(plan));
}
