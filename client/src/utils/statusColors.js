export const STATUS_COLORS = {
  // Project statuses
  Planning: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300',
  'On Hold': 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  Completed: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  Archived: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',

  // Requirement statuses
  Draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Submitted: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  'Under Review': 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  Approved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  'Changes Requested': 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  'In Progress': 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',

  // Task statuses
  'To Do': 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  'In Review': 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300',

  // Priorities
  Low: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Medium: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  High: 'bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  Critical: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',

  // Client / Milestone
  Inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  Onboarding: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  Pending: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Delayed: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

export const getStatusBadgeClass = (value) =>
  STATUS_COLORS[value] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
