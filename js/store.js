/**
 * FixMyWard Data Storage Layer (Build Plan Section 6, 7.1, 7.3, 14 Step 3)
 */

import { CATEGORIES, CENTER, CREWS } from './config.js';

const KEY = 'fmw_complaints';
const NOTES = 'fmw_notifications';
const ORDER = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];

const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch (e) {
    console.error('Error reading key:', key, e);
    return [];
  }
};

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    throw new Error('Storage is full. Please reset the demo data.');
  }
}

export function addNote(complaintId, text) {
  const current = read(NOTES);
  const newNote = {
    id: Date.now() + Math.random(),
    complaintId,
    channel: 'SMS (DEMO)',
    text,
    at: new Date().toISOString(),
    read: false
  };
  write(NOTES, [newNote, ...current]);
  return newNote;
}

export const getAll = () => read(KEY);
export const getById = id => getAll().find(c => c.id === id);
export const getNotes = id => read(NOTES).filter(n => !id || n.complaintId === id);

export function create(data) {
  const currentCount = Number(localStorage.getItem('fmw_counter') || 0) + 1;
  const now = new Date();
  const at = now.toISOString();
  const categoryInfo = CATEGORIES[data.category] || { sla: 48, label: data.category };
  
  const c = {
    ...data,
    id: `FMW-${now.getFullYear()}-${String(currentCount).padStart(4, '0')}`,
    status: 'Submitted',
    upvotes: 0,
    upvotedBy: [],
    assignedTo: null,
    crew: null,
    afterPhoto: null,
    createdAt: at,
    resolvedAt: null,
    dueAt: new Date(now.getTime() + (categoryInfo.sla || 48) * 36e5).toISOString(),
    history: [{ status: 'Submitted', at, by: 'citizen', remark: 'Complaint registered by citizen' }]
  };

  write(KEY, [...getAll(), c]);
  localStorage.setItem('fmw_counter', currentCount);
  addNote(c.id, `Complaint #${c.id} registered successfully`);
  return c;
}

export function upvote(id, mobile) {
  const list = getAll();
  const c = list.find(x => x.id === id);
  if (!c) return false;
  
  // Normalize mobile
  const cleanMobile = String(mobile || '').trim();
  if (c.citizen?.mobile === cleanMobile) return false;
  if (!c.upvotedBy) c.upvotedBy = [];
  if (c.upvotedBy.includes(cleanMobile)) return false;

  c.upvotedBy.push(cleanMobile);
  c.upvotes = (c.upvotes || 0) + 1;
  write(KEY, list);
  return true;
}

export function changeStatus(id, next, d = {}) {
  const list = getAll();
  const c = list.find(x => x.id === id);
  if (!c) throw new Error('Complaint not found');
  
  const currentIndex = ORDER.indexOf(c.status);
  const nextIndex = ORDER.indexOf(next);
  if (nextIndex !== currentIndex + 1) {
    throw new Error(`Invalid status move from ${c.status} to ${next}. Must follow strictly: ${ORDER.join(' → ')}`);
  }

  if (next === 'Assigned' && !(d.engineer && d.crew)) {
    throw new Error('Please choose both an Engineer name and a Work Crew.');
  }
  if (next === 'In Progress' && !d.remark) {
    throw new Error('Please add an inspection/work remark.');
  }
  if (next === 'Resolved' && !d.afterPhoto) {
    throw new Error('Verification after-photo is required to mark resolved.');
  }

  const at = new Date().toISOString();
  c.status = next;

  if (next === 'Assigned') {
    c.assignedTo = d.engineer;
    c.crew = d.crew;
  }
  if (next === 'Resolved') {
    c.afterPhoto = d.afterPhoto;
    c.resolvedAt = at;
  }

  if (!c.history) c.history = [];
  c.history.push({
    status: next,
    at,
    by: d.by || 'officer',
    remark: d.remark || (next === 'Assigned' ? `Assigned to ${d.engineer} (${d.crew})` : '')
  });

  write(KEY, list);

  const office = (CATEGORIES[c.category] && CATEGORIES[c.category].office) || 'Municipal Officer';
  const messages = {
    Assigned: `Assigned to ${office} (${d.crew || 'Crew A'})`,
    'In Progress': `Work crew (${c.crew || 'Assigned'}) has reached site: ${d.remark || 'Under repair'}`,
    Resolved: 'Resolved and verified with photo proof.'
  };

  addNote(id, messages[next] || `Status updated to ${next}`);
  return c;
}

const pic = (text, isAfter = false) => {
  const bg = isAfter ? '#10b981' : '#f59e0b';
  return 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      <rect width="320" height="200" fill="#1e293b"/>
      <rect x="20" y="20" width="280" height="160" rx="8" fill="#334155"/>
      <circle cx="160" cy="80" r="30" fill="${bg}" opacity="0.8"/>
      <text x="160" y="85" font-family="sans-serif" font-size="20" font-weight="bold" fill="#ffffff" text-anchor="middle">${isAfter ? '✓' : '!'}</text>
      <text x="160" y="140" font-family="sans-serif" font-size="16" font-weight="600" fill="#f8fafc" text-anchor="middle">${text}</text>
    </svg>`
  );
};

export function seed() {
  const keys = Object.keys(CATEGORIES);
  const day = 864e5;
  const list = Array.from({ length: 20 }, (_, i) => {
    const category = keys[i % keys.length];
    const step = i % 4;
    const made = Date.now() - ((i % 10) + 1) * day;
    const iso = t => new Date(t).toISOString();
    const wardNum = (i % 10) + 1;
    
    return {
      id: `FMW-SAMPLE-${String(i + 1).padStart(3, '0')}`,
      category,
      title: `[Sample] ${CATEGORIES[category].label} maintenance required`,
      description: `Civic issue reported in Ward ${wardNum}. Requires municipal attention and resolution.`,
      location: {
        lat: CENTER[0] + (i % 5) * 0.002 - 0.004,
        lng: CENTER[1] + Math.floor(i / 5) * 0.002 - 0.002,
        accuracy: 15
      },
      address: `Main Road, Near Landmark, Ward ${wardNum}, Chikodi`,
      landmark: `Opposite Ward ${wardNum} Community Hall`,
      ward: `Ward ${wardNum}`,
      citizen: { name: `Citizen ${i + 1}`, mobile: `98450${String(10000 + i).slice(1)}`, email: `user${i+1}@example.com` },
      beforePhoto: pic(`Before: ${CATEGORIES[category].label}`, false),
      afterPhoto: step === 3 ? pic(`After: ${CATEGORIES[category].label} Resolved`, true) : null,
      status: ORDER[step],
      upvotes: Math.floor(i * 1.5),
      upvotedBy: [],
      assignedTo: step >= 1 ? `Er. Patil (AEE)` : null,
      crew: step >= 1 ? CREWS[i % 3] : null,
      createdAt: iso(made),
      dueAt: iso(made + (CATEGORIES[category].sla || 48) * 36e5),
      resolvedAt: step === 3 ? iso(made + 0.8 * day) : null,
      history: ORDER.slice(0, step + 1).map((status, k) => ({
        status,
        at: iso(made + k * 0.25 * day),
        by: k === 0 ? 'citizen' : 'officer',
        remark: k === 0 ? 'Complaint reported' : (k === 1 ? 'Assigned to sub-division' : (k === 2 ? 'Crew dispatched' : 'Site fixed'))
      }))
    };
  });

  write(KEY, list);
  write(NOTES, [
    { id: Date.now(), complaintId: 'FMW-SAMPLE-001', channel: 'SMS (DEMO)', text: 'Sample civic grievance dataset loaded.', at: new Date().toISOString(), read: false }
  ]);
  localStorage.setItem('fmw_counter', 20);
  return list;
}

export function reset() {
  [KEY, NOTES, 'fmw_counter', 'fmw_upvoted_v1'].forEach(k => localStorage.removeItem(k));
}

// Auto-seed on first run if empty
if (!localStorage.getItem(KEY)) {
  seed();
}
