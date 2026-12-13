export const ROLES = {
  REPORTER: 'Community Reporter',
  STAFF: 'Maintenance Staff',
  ADMIN: 'Administrator',
};

export const ROLE_HOME = {
  [ROLES.REPORTER]: '/reporter/overview',
  [ROLES.STAFF]: '/staff/overview',
  [ROLES.ADMIN]: '/admin/overview',
};

// Default account para sa mga bisitang hindi nag-login. Dapat tugma ang id sa SQL (schema.sql).
export const GUEST_PROFILE = {
  id: '00000000-0000-0000-0000-000000000001',
  full_name: 'Community Guest',
  email: 'guest@fixitph.local',
  role: ROLES.REPORTER,
  isGuest: true,
};

// "Reopened" = a resolved report sent back for another look (see services/reports.js).
export const STATUSES = ['Pending', 'In Progress', 'Reopened', 'Resolved'];

// Community reactions on resolved reports (public.report_reactions).
export const REACTION_KEYS = ['like', 'heart', 'wow', 'angry'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Full class names (not built dynamically) so Tailwind can detect them.
export const STATUS_STYLES = {
  Pending: { badge: 'bg-amber-100 text-amber-700', bar: 'bg-amber-400' },
  'In Progress': { badge: 'bg-purple-100 text-purple-700', bar: 'bg-purple-500' },
  Reopened: { badge: 'bg-orange-100 text-orange-700', bar: 'bg-orange-500' },
  Resolved: { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
};

export const PRIORITY_STYLES = {
  Low: { badge: 'bg-slate-100 text-slate-600', bar: 'bg-slate-400' },
  Medium: { badge: 'bg-amber-100 text-amber-700', bar: 'bg-amber-400' },
  High: { badge: 'bg-orange-100 text-orange-700', bar: 'bg-orange-500' },
  Critical: { badge: 'bg-red-100 text-red-700', bar: 'bg-red-500' },
};

export const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };

// Short, everyday-language explanation shown under the priority buttons.
export const PRIORITY_HELP = {
  Low: 'Minor or cosmetic issue — it can wait for a scheduled repair.',
  Medium: 'Standard repair needed, with no immediate danger.',
  High: 'Serious problem affecting many people, or getting worse quickly.',
  Critical: 'Immediate safety hazard or emergency risk. Call 911 first if anyone is in danger.',
};

export const PRIORITY_GUIDE = [
  { level: 'Critical', text: 'Immediate danger to people or property (exposed live wires, collapsed structures, major flooding). Also contact emergency services.' },
  { level: 'High', text: 'Serious problem affecting many people or likely to get worse quickly (burst pipe, blocked exit, broken streetlight at a busy crossing).' },
  { level: 'Medium', text: 'A real nuisance that needs repair soon but is not dangerous (leaking faucet, damaged bench, flickering light).' },
  { level: 'Low', text: 'Minor or cosmetic issues that can be scheduled (faded paint, small cracks, loose signage).' },
];

// Edit these with the real numbers for your community / barangay / LGU.
export const EMERGENCY_CONTACTS = [
  { name: 'National Emergency Hotline', number: '911', note: 'Police, fire and medical emergencies nationwide.' },
  { name: 'Philippine Red Cross', number: '143', note: 'Medical emergencies and disaster response.' },
  { name: 'Barangay Hall / Community Safety Desk', number: '', note: 'Add your barangay hotline here (edit EMERGENCY_CONTACTS in src/utils/constants.js).' },
  { name: 'Local Disaster Risk Reduction Office (DRRMO)', number: '', note: 'Add your city / municipal DRRMO hotline here.' },
  { name: 'Water District / Electric Cooperative', number: '', note: 'Add your utility provider hotline for outages and major leaks.' },
];
