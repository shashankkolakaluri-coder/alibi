import { getPlan, savePlan } from '../lib/storage.js';
import { refreshPlanStatus, publicView } from '../lib/planLogic.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { id } = req.query;
  if (!id || Array.isArray(id)) {
    res.status(400).json({ error: 'id is required' });
    return;
  }

  let plan;
  try {
    plan = await getPlan(id);
  } catch (err) {
    res.status(500).json({ error: err.message });
    return;
  }

  if (!plan) {
    res.status(404).json({ error: 'Plan not found' });
    return;
  }

  const prevStatus = plan.status;
  refreshPlanStatus(plan);
  if (plan.status !== prevStatus) {
    await savePlan(plan);
  }

  res.status(200).json(publicView(plan));
}
