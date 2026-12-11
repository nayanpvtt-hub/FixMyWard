/**
 * FixMyWard - Track Page Script (Build Plan Section 3.3 & 14 Step 5)
 */

import { getAll, getNotes } from '../store.js';
import { CATEGORIES } from '../config.js';
import { renderHeader } from '../ui.js';
import { applyTranslations, t } from '../i18n.js';

renderHeader('track');

const qInput = document.getElementById('q');
const out = document.getElementById('out');
const ORDER = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];

// Auto search if query param is in URL
const urlParams = new URLSearchParams(window.location.search);
const idParam = urlParams.get('id');
if (idParam && qInput) {
  qInput.value = idParam;
}

function calculateTimeLeft(dueAtStr, resolvedAtStr) {
  if (resolvedAtStr) return { text: 'Resolved on time', isOverdue: false, colorClass: 'text-emerald-600' };
  const dueMs = Date.parse(dueAtStr);
  const nowMs = Date.now();
  const diffHours = (dueMs - nowMs) / 36e5;
  
  if (diffHours < 0) {
    return {
      text: `SLA Overdue by ${Math.abs(Math.round(diffHours))} hours`,
      isOverdue: true,
      colorClass: 'text-rose-600 font-bold'
    };
  } else if (diffHours < 24) {
    return {
      text: `${Math.round(diffHours)} hours remaining (< 24h Warning)`,
      isOverdue: false,
      colorClass: 'text-amber-600 font-semibold'
    };
  } else {
    return {
      text: `${Math.round(diffHours / 24)} days left`,
      isOverdue: false,
      colorClass: 'text-emerald-600 font-medium'
    };
  }
}

function renderComplaintCard(c) {
  const card = document.createElement('div');
  card.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5';

  const categoryMeta = CATEGORIES[c.category] || { label: c.category, icon: '📌' };
  const currentStep = ORDER.indexOf(c.status);
  const slaStatus = calculateTimeLeft(c.dueAt, c.resolvedAt);

  // 4-Step Progress Bar with Timestamps (Section 3.3)
  const stepsHtml = ORDER.map((st, idx) => {
    const isDone = idx <= currentStep;
    const historyItem = c.history?.find(h => h.status === st);
    const dateFormatted = historyItem ? new Date(historyItem.at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '--';

    return `
      <div class="flex-1 flex flex-col items-center text-center">
        <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${isDone ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-200 text-slate-500'}">
          ${isDone ? '✓' : idx + 1}
        </div>
        <span class="text-xs font-bold mt-2 ${isDone ? 'text-slate-900' : 'text-slate-400'}">${st}</span>
        <span class="text-[10px] text-slate-400 mt-0.5">${dateFormatted}</span>
      </div>
    `;
  }).join('<div class="flex-1 h-0.5 bg-slate-200 -mt-7 mx-1"></div>');

  // Details Layout
  card.innerHTML = `
    <!-- Top Header -->
    <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
      <div>
        <div class="flex items-center gap-2">
          <span class="text-lg font-black text-blue-900 font-mono tracking-tight">${c.id}</span>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${c.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}">
            ${c.status}
          </span>
          <span class="text-xs text-slate-500 font-medium">👍 ${c.upvotes || 0} Upvotes</span>
        </div>
        <h2 class="text-base sm:text-lg font-bold text-slate-900 mt-1">${c.title}</h2>
        <p class="text-xs text-slate-500">${categoryMeta.label} • ${c.ward} • Reported on ${new Date(c.createdAt).toLocaleString()}</p>
      </div>

      <div class="text-right">
        <span class="text-xs text-slate-400 block uppercase font-mono">SLA Deadline</span>
        <span class="text-xs ${slaStatus.colorClass}">${slaStatus.text}</span>
      </div>
    </div>

    <!-- 4-Stage Step Bar -->
    <div class="py-2">
      <div class="flex items-center justify-between">
        ${stepsHtml}
      </div>
    </div>

    <!-- Description & Address -->
    <div class="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs space-y-2">
      <p class="text-slate-700"><strong>Description:</strong> ${c.description || 'No description provided.'}</p>
      <p class="text-slate-700"><strong>Location:</strong> ${c.address} ${c.landmark ? `(Near ${c.landmark})` : ''}</p>
      ${c.assignedTo ? `<p class="text-slate-700"><strong>Assigned Engineer:</strong> ${c.assignedTo} | <strong>Crew:</strong> ${c.crew || 'A'}</p>` : ''}
    </div>

    <!-- Photos Grid (Before & After) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <span class="block text-xs font-bold text-slate-600 mb-1">📸 Before Photo (Citizen Report)</span>
        <div class="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video flex items-center justify-center">
          ${c.beforePhoto ? `<img src="${c.beforePhoto}" alt="Before Photo" class="w-full h-full object-cover" />` : '<span class="text-xs text-slate-400">No photo</span>'}
        </div>
      </div>
      <div>
        <span class="block text-xs font-bold text-slate-600 mb-1">✅ After Photo (Officer Verification)</span>
        <div class="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video flex items-center justify-center">
          ${c.afterPhoto ? `<img src="${c.afterPhoto}" alt="After Photo" class="w-full h-full object-cover" />` : '<div class="text-center p-4"><span class="text-xs text-slate-400 block">Pending Resolution</span><span class="text-[10px] text-slate-400">Verification photo required to close</span></div>'}
        </div>
      </div>
    </div>

    <!-- Interactive Mini-Map (Section 3.3) -->
    ${c.location ? `
      <div>
        <span class="block text-xs font-bold text-slate-600 mb-1">📍 Incident GIS Location</span>
        <div id="mini-map-${c.id}" class="h-44 rounded-xl border border-slate-200 z-0"></div>
      </div>
    ` : ''}

    <!-- Official Logs / Message History -->
    <div class="border-t border-slate-100 pt-3">
      <span class="block text-xs font-bold text-slate-700 mb-2">📜 Activity & Notification Log</span>
      <div class="space-y-1.5 text-xs">
        ${(c.history || []).map(h => `
          <div class="flex items-start justify-between text-slate-600 bg-slate-50 p-2 rounded-lg">
            <span><strong>${h.status}:</strong> ${h.remark || 'Status updated'}</span>
            <span class="text-[10px] text-slate-400 font-mono">${new Date(h.at).toLocaleString()}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Attach mini map after DOM insert
  setTimeout(() => {
    if (c.location && typeof L !== 'undefined') {
      const mapContainer = document.getElementById(`mini-map-${c.id}`);
      if (mapContainer) {
        const miniMap = L.map(mapContainer).setView([c.location.lat, c.location.lng], 16);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(miniMap);
        L.marker([c.location.lat, c.location.lng]).addTo(miniMap);
      }
    }
  }, 100);

  return card;
}

export function show() {
  const key = qInput?.value.trim().toUpperCase() || '';
  if (!key) {
    out.innerHTML = `<div class="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">Please enter a Complaint ID (e.g. FMW-2026-0001) or 10-digit mobile number above.</div>`;
    return;
  }

  const all = getAll();
  const cleanNum = key.replace(/[^0-9]/g, '');
  const found = all.filter(c => 
    c.id.toUpperCase() === key ||
    (cleanNum && c.citizen?.mobile && c.citizen.mobile.includes(cleanNum))
  );

  out.innerHTML = '';
  if (!found.length) {
    // Empty state (Section 3.3)
    out.innerHTML = `
      <div class="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
        <div class="text-3xl">🔍</div>
        <p class="text-slate-800 font-bold text-base">No complaint found.</p>
        <p class="text-xs text-slate-400">Check the ID or mobile number and try searching again.</p>
      </div>
    `;
    return;
  }

  found.forEach(c => {
    out.appendChild(renderComplaintCard(c));
  });
}

document.getElementById('go')?.addEventListener('click', show);
qInput?.addEventListener('keyup', e => {
  if (e.key === 'Enter') show();
});

// Real-time synchronization when updated in another tab (Build Plan Section 7.5 & 14 Step 5)
window.addEventListener('storage', show);

if (idParam) {
  show();
}
