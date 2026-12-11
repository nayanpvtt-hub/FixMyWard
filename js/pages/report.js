/**
 * FixMyWard - Report Page Script (Build Plan Section 3.2 & 14 Step 4)
 */

import { CATEGORIES, WARDS, CENTER } from '../config.js';
import { getAll, create, upvote } from '../store.js';
import { findDuplicates, reverseGeocode } from '../geo.js';
import { compress } from '../image.js';
import { beep } from '../notify.js';
import { renderHeader, showToast } from '../ui.js';
import { applyTranslations } from '../i18n.js';

renderHeader('report');

const $ = id => document.getElementById(id);
const say = (text, isError = false) => {
  const msgEl = $('msg');
  if (msgEl) {
    msgEl.textContent = text;
    msgEl.className = `text-sm font-semibold text-center ${isError ? 'text-rose-600' : 'text-emerald-600'}`;
  }
  showToast(text, isError);
};

// Render Category Tiles (Section 3.2: 6 icon tiles)
const tilesContainer = $('category-tiles');
const catInput = $('category-input');

if (tilesContainer) {
  tilesContainer.innerHTML = '';
  Object.entries(CATEGORIES).forEach(([key, v]) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'category-tile border-2 border-slate-200 rounded-xl p-3 flex flex-col items-center justify-center text-center hover:border-blue-500 hover:bg-blue-50/50 transition cursor-pointer';
    tile.dataset.category = key;
    tile.innerHTML = `
      <span class="text-2xl mb-1">${v.icon || '📌'}</span>
      <span class="text-xs font-bold text-slate-800">${v.label}</span>
      <span class="text-[10px] text-slate-400 mt-0.5">${v.sla}h SLA</span>
    `;

    tile.addEventListener('click', () => {
      document.querySelectorAll('.category-tile').forEach(t => {
        t.classList.remove('border-blue-600', 'bg-blue-50', 'ring-2', 'ring-blue-500/20');
        t.classList.add('border-slate-200');
      });
      tile.classList.add('border-blue-600', 'bg-blue-50', 'ring-2', 'ring-blue-500/20');
      tile.classList.remove('border-slate-200');
      catInput.value = key;
    });

    tilesContainer.appendChild(tile);
  });

  // Select first by default
  const firstTile = tilesContainer.querySelector('.category-tile');
  if (firstTile) firstTile.click();
}

// Populate Wards
const wardSelect = $('ward');
if (wardSelect) {
  WARDS.forEach(w => wardSelect.add(new Option(w, w)));
}

// Description Character Counter
const descInput = $('description');
const descCount = $('desc-count');
descInput?.addEventListener('input', () => {
  if (descCount) descCount.textContent = `${descInput.value.length} / 500`;
});

// Map Initialization
let map, pin, spot;
if ($('map') && typeof L !== 'undefined') {
  map = L.map('map').setView(CENTER, 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  map.on('click', e => setSpot(e.latlng.lat, e.latlng.lng));
}

async function setSpot(lat, lng, accuracy = null) {
  spot = { lat, lng, accuracy: accuracy || 10 };
  
  if (!pin) {
    pin = L.marker([lat, lng], { draggable: true }).addTo(map);
    pin.on('dragend', () => {
      const p = pin.getLatLng();
      setSpot(p.lat, p.lng);
    });
  } else {
    pin.setLatLng([lat, lng]);
  }
  
  map.setView([lat, lng], 16);

  if (accuracy && accuracy > 100) {
    say('GPS accuracy is low (>100m). Please adjust pin location.', true);
  }

  // Reverse Geocoding with nominatim fallback
  try {
    const address = await reverseGeocode(lat, lng);
    if ($('address')) $('address').value = address;
  } catch {
    say('Could not fetch address automatically. Please type it.', false);
  }
}

// Geolocation Trigger
$('locate')?.addEventListener('click', () => {
  if (!navigator.geolocation) {
    return say('Geolocation is not supported by your browser. Tap the map.', true);
  }

  say('Locating your position...', false);
  navigator.geolocation.getCurrentPosition(
    p => {
      setSpot(p.coords.latitude, p.coords.longitude, p.coords.accuracy);
      say('Location captured!', false);
    },
    () => say('Location permission denied or unavailable. Tap on the map instead.', true),
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

// Form Submission with Duplicate Detection (Section 3.2, 7.1, 14 Step 4)
$('form')?.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const f = Object.fromEntries(new FormData(form));

  if (!f.category) return say('Please select a problem category.', true);
  if (!spot) return say('Please set the problem location on the map.', true);

  if (!f.photo || !f.photo.type.startsWith('image/')) {
    return say('Please upload an image file.', true);
  }
  if (f.photo.size > 10 * 1024 * 1024) {
    return say('Photo file is too large. Choose an image under 10 MB.', true);
  }

  // Section 7.1: Duplicate Check (within 150m for same category)
  const duplicates = findDuplicates({ category: f.category, location: spot }, getAll());
  if (duplicates.length > 0) {
    const dup = duplicates[0];
    const dist = Math.round(dup.distance);
    const confirmUpvote = confirm(
      `⚠️ Nearby Similar Issue Detected (${dist}m away):\n\n` +
      `Title: "${dup.title}"\n` +
      `Status: ${dup.status}\n` +
      `Ward: ${dup.ward}\n\n` +
      `Click [OK] to UPVOTE this existing issue (+1 priority).\n` +
      `Click [Cancel] if yours is different and you still wish to submit a new complaint.`
    );

    if (confirmUpvote) {
      const upvoted = upvote(dup.id, f.mobile);
      if (upvoted) {
        say(`You upvoted complaint #${dup.id}. Civic priority increased!`, false);
        beep();
        setTimeout(() => {
          window.location.href = `track.html?id=${encodeURIComponent(dup.id)}`;
        }, 1500);
      } else {
        say(`You have already upvoted or created #${dup.id}.`, true);
      }
      return;
    }
  }

  // Disable submit while processing to prevent double submission (Section 3.2)
  $('send').disabled = true;
  $('send').textContent = 'Submitting...';

  try {
    const compressedPhoto = await compress(f.photo);
    const { name, mobile, email, photo, ...rest } = f;

    const newComplaint = create({
      ...rest,
      location: spot,
      citizen: { name, mobile, email },
      beforePhoto: compressedPhoto
    });

    form.reset();
    if (pin) pin.remove();
    pin = spot = null;

    say(`Complaint successfully registered! ID: ${newComplaint.id}`, false);
    beep();

    // Section 3.2: Copy button and navigation to track
    setTimeout(() => {
      window.location.href = `track.html?id=${encodeURIComponent(newComplaint.id)}`;
    }, 1500);

  } catch (err) {
    say(err.message || 'Error creating complaint.', true);
  } finally {
    $('send').disabled = false;
    $('send').textContent = 'Submit Complaint';
  }
});
