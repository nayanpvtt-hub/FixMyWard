/**
 * FixMyWard - Home Page Script (Section 3.1 & 8)
 */

import { getAll } from '../store.js';
import { CENTER, CATEGORIES } from '../config.js';
import { renderHeader } from '../ui.js';
import { applyTranslations, t } from '../i18n.js';

renderHeader('home');

const all = getAll();
const openComplaints = all.filter(c => c.status !== 'Resolved');
const resolvedComplaints = all.filter(c => c.status === 'Resolved');

// Counters
const totalCountEl = document.getElementById('count-total');
const openCountEl = document.getElementById('count-open');
const resolvedCountEl = document.getElementById('count-resolved');
const avgDaysEl = document.getElementById('count-avg-days');

if (totalCountEl) totalCountEl.textContent = all.length;
if (openCountEl) openCountEl.textContent = openComplaints.length;
if (resolvedCountEl) resolvedCountEl.textContent = resolvedComplaints.length;

if (avgDaysEl) {
  if (resolvedComplaints.length > 0) {
    const totalDurationMs = resolvedComplaints.reduce((acc, c) => {
      const start = new Date(c.createdAt).getTime();
      const end = new Date(c.resolvedAt || c.createdAt).getTime();
      return acc + (end - start);
    }, 0);
    const avgDays = (totalDurationMs / resolvedComplaints.length / 864e5).toFixed(1);
    avgDaysEl.textContent = `${avgDays} d`;
  } else {
    avgDaysEl.textContent = '--';
  }
}

// Map initialization
const mapEl = document.getElementById('home-map');
if (mapEl && typeof L !== 'undefined') {
  const map = L.map('home-map').setView(CENTER, 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  // Markers for open complaints
  const statusColors = {
    Submitted: '#dc2626',
    Assigned: '#ea580c',
    'In Progress': '#2563eb',
    Resolved: '#16a34a'
  };

  openComplaints.forEach(c => {
    if (c.location && c.location.lat && c.location.lng) {
      const color = statusColors[c.status] || '#dc2626';
      const marker = L.circleMarker([c.location.lat, c.location.lng], {
        radius: 7,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
      }).addTo(map);

      // Safe popup using DOM elements to avoid innerHTML vulnerabilities (Section 7.7)
      const popupDiv = document.createElement('div');
      popupDiv.className = 'text-xs p-1 space-y-1';
      
      const titleEl = document.createElement('strong');
      titleEl.className = 'block font-bold text-slate-900';
      titleEl.textContent = c.title;

      const metaEl = document.createElement('div');
      metaEl.className = 'text-slate-600';
      metaEl.textContent = `${c.id} • ${c.ward} • ${c.status}`;

      const linkEl = document.createElement('a');
      linkEl.href = `track.html?id=${encodeURIComponent(c.id)}`;
      linkEl.className = 'inline-block mt-1 text-blue-600 font-semibold hover:underline';
      linkEl.textContent = 'View Progress →';

      popupDiv.append(titleEl, metaEl, linkEl);
      marker.bindPopup(popupDiv);
    }
  });
}

// React to storage changes across tabs
window.addEventListener('storage', () => {
  window.location.reload();
});
