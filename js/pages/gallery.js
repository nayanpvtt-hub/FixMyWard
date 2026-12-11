/**
 * FixMyWard - Resolved Gallery Script (Build Plan Section 3.5 & 14 Step 7)
 */

import { getAll } from '../store.js';
import { CATEGORIES, WARDS } from '../config.js';
import { renderHeader } from '../ui.js';
import { applyTranslations } from '../i18n.js';

renderHeader('gallery');

const galleryGrid = document.getElementById('gallery-grid');
const catFilter = document.getElementById('gallery-category');
const wardFilter = document.getElementById('gallery-ward');

if (catFilter) {
  Object.entries(CATEGORIES).forEach(([k, v]) => catFilter.add(new Option(v.label, k)));
}
if (wardFilter) {
  WARDS.forEach(w => wardFilter.add(new Option(w, w)));
}

function renderGallery() {
  const all = getAll();
  const selectedCat = catFilter?.value || '';
  const selectedWard = wardFilter?.value || '';

  // Filter only resolved complaints (Section 3.5: Never show citizen name or mobile)
  const resolved = all.filter(c => {
    if (c.status !== 'Resolved') return false;
    if (selectedCat && c.category !== selectedCat) return false;
    if (selectedWard && c.ward !== selectedWard) return false;
    return true;
  });

  if (!resolved.length) {
    galleryGrid.innerHTML = `
      <div class="col-span-full bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
        <div class="text-3xl">🖼️</div>
        <p class="text-slate-800 font-bold text-base">No resolved complaints found matching criteria.</p>
        <p class="text-xs text-slate-400">Try changing the category or ward filter.</p>
      </div>
    `;
    return;
  }

  galleryGrid.innerHTML = '';
  resolved.forEach(c => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 hover:shadow-md transition';

    // Calculate days taken (Section 3.5)
    let daysTakenStr = '1 day';
    if (c.createdAt && c.resolvedAt) {
      const days = (Date.parse(c.resolvedAt) - Date.parse(c.createdAt)) / 864e5;
      daysTakenStr = `${Math.max(0.5, days).toFixed(1)} days`;
    }

    const catLabel = (CATEGORIES[c.category] && CATEGORIES[c.category].label) || c.category;

    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-mono font-bold text-blue-900">${c.id}</span>
          <h3 class="font-bold text-slate-900 text-base mt-0.5">${c.title}</h3>
          <p class="text-xs text-slate-500">${catLabel} • ${c.ward}</p>
        </div>
        <span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
          Resolved in ${daysTakenStr}
        </span>
      </div>

      <!-- Before and After Photos Side-by-Side (Section 3.5) -->
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <span class="text-[10px] font-bold text-slate-500 block">BEFORE (Reported)</span>
          <div class="aspect-video bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center">
            ${c.beforePhoto ? `<img src="${c.beforePhoto}" alt="Before Repair" class="w-full h-full object-cover" />` : '<span class="text-xs text-slate-400">No Photo</span>'}
          </div>
        </div>
        <div class="space-y-1">
          <span class="text-[10px] font-bold text-emerald-700 block">AFTER (Resolved)</span>
          <div class="aspect-video bg-emerald-50 rounded-xl overflow-hidden border border-emerald-200 flex items-center justify-center">
            ${c.afterPhoto ? `<img src="${c.afterPhoto}" alt="After Repair" class="w-full h-full object-cover" />` : '<span class="text-xs text-slate-400">No Photo</span>'}
          </div>
        </div>
      </div>

      <!-- Location & Metadata -->
      <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span class="truncate max-w-[280px]">📍 ${c.address}</span>
        <span>👍 ${c.upvotes || 0} Upvotes</span>
      </div>
    `;

    galleryGrid.appendChild(card);
  });
}

catFilter?.addEventListener('change', renderGallery);
wardFilter?.addEventListener('change', renderGallery);
window.addEventListener('storage', renderGallery);

renderGallery();
