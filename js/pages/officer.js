/**
 * FixMyWard - Officer Dashboard Script (Build Plan Section 3.4, 7.3, 7.7, 14 Step 6)
 */

import { getAll, changeStatus, seed, reset } from '../store.js';
import { CATEGORIES, WARDS, CREWS, CENTER } from '../config.js';
import { compress } from '../image.js';
import { renderHeader, showToast } from '../ui.js';
import { applyTranslations } from '../i18n.js';

renderHeader('officer');

// PIN Authentication
const pinScreen = document.getElementById('pin-screen');
const pinForm = document.getElementById('pin-form');
const pinInput = document.getElementById('pin-input');
const pinErr = document.getElementById('pin-err');

if (sessionStorage.getItem('fmw_officer_logged') === 'true') {
  pinScreen?.classList.add('hidden');
}

pinForm?.addEventListener('submit', e => {
  e.preventDefault();
  if (pinInput.value === '1234') {
    sessionStorage.setItem('fmw_officer_logged', 'true');
    pinScreen?.classList.add('hidden');
  } else {
    pinErr?.classList.remove('hidden');
  }
});

// UI Elements
const list = document.getElementById('list');
const filterSearch = document.getElementById('filter-search');
const filterStatus = document.getElementById('filter-status');
const filterCategory = document.getElementById('filter-category');
const filterWard = document.getElementById('filter-ward');

// Populate Filter Options
if (filterCategory) {
  Object.entries(CATEGORIES).forEach(([k, v]) => filterCategory.add(new Option(v.label, k)));
}
if (filterWard) {
  WARDS.forEach(w => filterWard.add(new Option(w, w)));
}

let officerMap, markersGroup;
if (document.getElementById('officer-map') && typeof L !== 'undefined') {
  officerMap = L.map('officer-map').setView(CENTER, 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(officerMap);
  markersGroup = L.layerGroup().addTo(officerMap);
}

function updateMapPins(complaints) {
  if (!markersGroup) return;
  markersGroup.clearLayers();

  const colors = {
    Submitted: '#dc2626',   // Red
    Assigned: '#f97316',    // Orange
    'In Progress': '#2563eb', // Blue
    Resolved: '#16a34a'     // Green
  };

  complaints.forEach(c => {
    if (c.location && c.location.lat && c.location.lng) {
      const color = colors[c.status] || '#dc2626';
      const marker = L.circleMarker([c.location.lat, c.location.lng], {
        radius: 6,
        fillColor: color,
        color: '#ffffff',
        weight: 1.5,
        fillOpacity: 0.9
      }).addTo(markersGroup);

      const div = document.createElement('div');
      div.className = 'text-xs p-1 space-y-1';
      div.innerHTML = `<strong>${c.id}</strong>: ${c.title}<br/><span class="text-slate-500">${c.status} (${c.ward})</span>`;
      marker.bindPopup(div);
    }
  });
}

function calculateTimeLeft(dueAtStr, resolvedAtStr) {
  if (resolvedAtStr) return { text: 'Resolved', isOverdue: false, badgeClass: 'bg-emerald-100 text-emerald-800' };
  const dueMs = Date.parse(dueAtStr);
  const nowMs = Date.now();
  const diffHours = (dueMs - nowMs) / 36e5;
  
  if (diffHours < 0) {
    return {
      text: `OVERDUE (${Math.abs(Math.round(diffHours))}h)`,
      isOverdue: true,
      badgeClass: 'bg-rose-100 text-rose-800 font-bold border border-rose-300'
    };
  } else if (diffHours < 24) {
    return {
      text: `${Math.round(diffHours)}h left (Critical)`,
      isOverdue: false,
      badgeClass: 'bg-amber-100 text-amber-800 font-semibold'
    };
  } else {
    return {
      text: `${Math.round(diffHours / 24)}d left`,
      isOverdue: false,
      badgeClass: 'bg-blue-50 text-blue-800'
    };
  }
}

function render() {
  const all = getAll();
  
  // Update Top Stats
  const now = Date.now();
  const countNew = all.filter(c => c.status === 'Submitted').length;
  const countProgress = all.filter(c => c.status === 'In Progress' || c.status === 'Assigned').length;
  const countOverdue = all.filter(c => c.status !== 'Resolved' && Date.parse(c.dueAt) < now).length;
  const countResolved = all.filter(c => c.status === 'Resolved').length;

  document.getElementById('stat-new').textContent = countNew;
  document.getElementById('stat-progress').textContent = countProgress;
  document.getElementById('stat-overdue').textContent = countOverdue;
  document.getElementById('stat-resolved').textContent = countResolved;

  // Filter complaints
  const q = (filterSearch?.value || '').toLowerCase().trim();
  const st = filterStatus?.value || '';
  const cat = filterCategory?.value || '';
  const wd = filterWard?.value || '';

  const filtered = all.filter(c => {
    if (st && c.status !== st) return false;
    if (cat && c.category !== cat) return false;
    if (wd && c.ward !== wd) return false;
    if (q) {
      const match = c.id.toLowerCase().includes(q) ||
                    c.title.toLowerCase().includes(q) ||
                    (c.description && c.description.toLowerCase().includes(q)) ||
                    (c.address && c.address.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  updateMapPins(filtered);

  if (!filtered.length) {
    list.innerHTML = `<div class="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">No matching complaints found.</div>`;
    return;
  }

  list.innerHTML = '';
  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4';

    const sla = calculateTimeLeft(c.dueAt, c.resolvedAt);
    const categoryInfo = CATEGORIES[c.category] || { label: c.category };

    // Status Badges
    const statusClasses = {
      Submitted: 'badge-submitted',
      Assigned: 'badge-assigned',
      'In Progress': 'badge-in-progress',
      Resolved: 'badge-resolved'
    };

    const nextAction = {
      Submitted: 'Assigned',
      Assigned: 'In Progress',
      'In Progress': 'Resolved'
    }[c.status];

    card.innerHTML = `
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <span class="font-mono font-black text-sm text-blue-950">${c.id}</span>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusClasses[c.status] || ''}">${c.status}</span>
          <span class="px-2 py-0.5 rounded text-[10px] ${sla.badgeClass}">${sla.text}</span>
        </div>
        <span class="text-xs text-slate-400">👍 ${c.upvotes || 0} Upvotes • ${new Date(c.createdAt).toLocaleDateString()}</span>
      </div>

      <!-- Main Info Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div class="md:col-span-2 space-y-1.5">
          <h3 class="font-bold text-slate-900 text-sm">${c.title}</h3>
          <p class="text-slate-600">${c.description || 'No description'}</p>
          <div class="text-[11px] text-slate-500 space-y-0.5 pt-1">
            <p><strong>Category:</strong> ${categoryInfo.label} | <strong>Ward:</strong> ${c.ward}</p>
            <p><strong>Address:</strong> ${c.address}</p>
            <p><strong>Citizen:</strong> ${c.citizen?.name || 'Anonymous'} (${c.citizen?.mobile || 'N/A'})</p>
            ${c.assignedTo ? `<p class="text-blue-700 font-semibold"><strong>Assigned:</strong> ${c.assignedTo} [${c.crew || 'Crew A'}]</p>` : ''}
          </div>
        </div>

        <!-- Photos -->
        <div class="flex gap-2">
          <div class="flex-1">
            <span class="text-[10px] font-bold text-slate-500 block mb-0.5">Before</span>
            <div class="aspect-video bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center">
              ${c.beforePhoto ? `<img src="${c.beforePhoto}" class="w-full h-full object-cover" />` : '<span class="text-[10px] text-slate-400">None</span>'}
            </div>
          </div>
          <div class="flex-1">
            <span class="text-[10px] font-bold text-slate-500 block mb-0.5">After</span>
            <div class="aspect-video bg-slate-100 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center">
              ${c.afterPhoto ? `<img src="${c.afterPhoto}" class="w-full h-full object-cover" />` : '<span class="text-[10px] text-slate-400">Pending</span>'}
            </div>
          </div>
        </div>
      </div>

      <!-- Status Transition Action Form (Section 3.4 & 7.3) -->
      ${nextAction ? `
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
          <span class="text-xs font-bold text-slate-700 block">Dispatch & Status Transition (Step: ${c.status} → ${nextAction})</span>
          <div class="flex flex-wrap items-center gap-2" id="action-box-${c.id}">
            ${nextAction === 'Assigned' ? `
              <input type="text" id="eng-${c.id}" value="Er. Patil (${categoryInfo.office || 'AEE'})" placeholder="Engineer Name" class="flex-1 min-w-[150px] border border-slate-300 rounded-lg p-2 text-xs bg-white" />
              <select id="crew-${c.id}" class="border border-slate-300 rounded-lg p-2 text-xs bg-white">
                ${CREWS.map(cr => `<option value="${cr}">${cr}</option>`).join('')}
              </select>
            ` : ''}

            ${nextAction === 'In Progress' ? `
              <input type="text" id="remark-${c.id}" value="Work crew reached site; repairs underway." placeholder="Inspection remark..." class="flex-1 min-w-[200px] border border-slate-300 rounded-lg p-2 text-xs bg-white" />
            ` : ''}

            ${nextAction === 'Resolved' ? `
              <div class="flex-1 min-w-[200px]">
                <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Upload After Photo Proof *</label>
                <input type="file" id="after-photo-${c.id}" accept="image/*" class="w-full border border-slate-300 rounded-lg p-1.5 text-xs bg-white" />
              </div>
            ` : ''}

            <button id="btn-move-${c.id}" class="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold shadow transition shrink-0">
              Move to ${nextAction} →
            </button>
          </div>
        </div>
      ` : `
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-xs text-emerald-800 font-semibold flex items-center justify-between">
          <span>✓ Grievance fully resolved and closed with photographic proof.</span>
          <span class="text-[10px] text-slate-500">Resolved: ${new Date(c.resolvedAt).toLocaleDateString()}</span>
        </div>
      `}
    `;

    list.appendChild(card);

    // Attach Action Button Handler
    if (nextAction) {
      document.getElementById(`btn-move-${c.id}`)?.addEventListener('click', async () => {
        try {
          let payload = {};
          if (nextAction === 'Assigned') {
            const eng = document.getElementById(`eng-${c.id}`).value.trim();
            const crew = document.getElementById(`crew-${c.id}`).value;
            if (!eng) throw new Error('Please enter engineer name');
            payload = { engineer: eng, crew };
          } else if (nextAction === 'In Progress') {
            const remark = document.getElementById(`remark-${c.id}`).value.trim();
            if (!remark) throw new Error('Please enter an inspection remark');
            payload = { remark };
          } else if (nextAction === 'Resolved') {
            const fileInput = document.getElementById(`after-photo-${c.id}`);
            const file = fileInput.files?.[0];
            if (!file) throw new Error('Please upload an After-photo to verify resolution');
            payload = { afterPhoto: await compress(file) };
          }

          changeStatus(c.id, nextAction, payload);
          showToast(`Status updated to ${nextAction}`);
          render();
        } catch (err) {
          alert(err.message);
        }
      });
    }
  });
}

// Seed & Reset Buttons
document.getElementById('seed')?.addEventListener('click', () => {
  if (confirm('Load sample demonstration dataset? Existing demo complaints will be refreshed.')) {
    seed();
    render();
    showToast('Demo dataset loaded successfully');
  }
});

document.getElementById('reset')?.addEventListener('click', () => {
  if (confirm('Are you sure you want to completely clear and reset all complaints?')) {
    reset();
    render();
    showToast('All complaints reset');
  }
});

// CSV Export (Build Plan Section 7.7)
document.getElementById('export-csv')?.addEventListener('click', () => {
  const all = getAll();
  const cols = ['id', 'category', 'title', 'ward', 'status', 'upvotes', 'createdAt', 'dueAt', 'resolvedAt'];
  
  const cell = v => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // Escape formula injection (Section 7.7)
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = [cols, ...all.map(c => cols.map(k => c[k]))];
  const csvContent = '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n'); // \uFEFF for UTF-8 Kannada support
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fixmyward_grievances_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});

// Event Listeners for Filters
[filterSearch, filterStatus, filterCategory, filterWard].forEach(el => {
  el?.addEventListener('input', render);
  el?.addEventListener('change', render);
});

// Cross-tab Synchronization
window.addEventListener('storage', render);

render();
