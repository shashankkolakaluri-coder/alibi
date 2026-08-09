export function countYes(rsvps) {
  return rsvps.filter((r) => r.response === 'yes').length;
}

// Mutates plan.status in place based on current time and RSVP counts.
// Open -> revealed once yes-count hits threshold.
// Open -> expired once deadline passes without hitting threshold.
// Terminal states (revealed/expired) never change back.
export function refreshPlanStatus(plan) {
  if (plan.status !== 'open') return plan;

  const yesCount = countYes(plan.rsvps);
  if (yesCount >= plan.threshold) {
    plan.status = 'revealed';
    plan.revealedAt = new Date().toISOString();
  } else if (Date.now() > new Date(plan.deadline).getTime()) {
    plan.status = 'expired';
  }
  return plan;
}

// Shapes a plan for API responses. Pre-reveal, RSVP identities/answers are withheld.
export function publicView(plan) {
  const yesCount = countYes(plan.rsvps);
  const base = {
    id: plan.id,
    title: plan.title,
    description: plan.description,
    timeOptions: plan.timeOptions,
    threshold: plan.threshold,
    deadline: plan.deadline,
    createdAt: plan.createdAt,
    status: plan.status,
    responseCount: plan.rsvps.length,
    yesCount,
  };

  if (plan.status === 'revealed') {
    return { ...base, rsvps: plan.rsvps };
  }

  return base;
}
