// Roles and permissions. The app hides what a role can't do; firestore.rules enforces the same on the server.
export const ROLES = { admin: 'Partner (everything, including money)', team: 'Team (deliverables only, no money)' };

// The only deliverable fields a team login may change (mirrored in firestore.rules).
export const TEAM_DELIVERABLE_FIELDS = ['title', 'status', 'dueDate', 'deliveredAt', 'deliveredBy', 'deliveryLog', 'spill', 'updatedAt', 'updatedBy'];

const RULES = {
  admin: () => true,
  team: action => ['view_deliverables', 'edit_deliverable_limited', 'view_schedule'].includes(action)
};
export const can = (me, action) => !!me && !!RULES[me.role] && RULES[me.role](action);
export const isMoneyRole = me => can(me, 'money');

// Keeps only the fields this login may write. Returns null when nothing is allowed.
export function guardDeliverablePatch(me, patch) {
  if (can(me, 'edit_deliverable_full')) return patch;
  if (!can(me, 'edit_deliverable_limited')) return null;
  const out = {}; for (const k of TEAM_DELIVERABLE_FIELDS) if (k in patch) out[k] = patch[k];
  return Object.keys(out).length ? out : null;
}
