/**
 * FixMyWard Common UI Components (Navigation, Header, Notifications, Modals)
 */

import { getNotes } from './store.js';
import { getLang, setLang, applyTranslations } from './i18n.js';

export function renderHeader(activePage = 'home') {
  const navContainer = document.getElementById('navbar');
  if (!navContainer) return;

  const notes = getNotes().filter(n => !n.read);
  const unreadCount = notes.length;

  navContainer.innerHTML = `
    <header class="bg-blue-950 text-white shadow-lg sticky top-0 z-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16 gap-4">
          <!-- Logo & Title -->
          <a href="index.html" class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-xl shadow-md border border-blue-400/30">
              📍
            </div>
            <div>
              <div class="font-extrabold text-lg sm:text-xl tracking-tight flex items-center gap-2">
                <span>FixMyWard</span>
                <span class="text-[10px] bg-blue-800 text-blue-200 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold border border-blue-700">Chikodi</span>
              </div>
              <p class="text-xs text-blue-300 hidden sm:block">Chikodi Municipal Council • Civic Portal</p>
            </div>
          </a>

          <!-- Navigation Links -->
          <nav class="hidden md:flex items-center gap-1">
            <a href="index.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'home' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="home">Home</a>
            <a href="report.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'report' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="report">Report</a>
            <a href="track.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'track' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="track">Track</a>
            <a href="officer.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'officer' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="officer">Officer</a>
            <a href="gallery.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'gallery' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="gallery">Gallery</a>
            <a href="analytics.html" class="px-3 py-2 rounded-lg text-sm font-semibold transition ${activePage === 'analytics' ? 'bg-blue-800 text-white shadow-inner' : 'text-blue-100 hover:bg-blue-900'}" data-i18n="analytics">Analytics</a>
          </nav>

          <!-- Controls: Notifications & Language -->
          <div class="flex items-center gap-2">
            <!-- Notification Bell -->
            <button id="btn-notifications" class="relative p-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-blue-200 transition" title="Notifications">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              ${unreadCount > 0 ? `<span class="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping"></span><span class="absolute -top-1 -right-1 bg-rose-600 text-[10px] text-white font-bold px-1.5 py-0.2 rounded-full border border-blue-950">${unreadCount}</span>` : ''}
            </button>

            <!-- Language Switcher -->
            <button id="btn-lang-toggle" class="px-3 py-1.5 rounded-lg bg-blue-800 hover:bg-blue-700 text-xs font-bold text-white border border-blue-600/50 shadow transition flex items-center gap-1">
              ${getLang() === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>
          </div>
        </div>

        <!-- Mobile sub-nav -->
        <div class="md:hidden flex overflow-x-auto py-2 gap-2 border-t border-blue-900/60 scrollbar-none text-xs">
          <a href="index.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'home' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Home</a>
          <a href="report.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'report' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Report</a>
          <a href="track.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'track' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Track</a>
          <a href="officer.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'officer' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Officer</a>
          <a href="gallery.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'gallery' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Gallery</a>
          <a href="analytics.html" class="px-2.5 py-1.5 rounded-md whitespace-nowrap ${activePage === 'analytics' ? 'bg-blue-800 text-white font-bold' : 'text-blue-200 hover:bg-blue-900'}">Analytics</a>
        </div>
      </div>
    </header>

    <!-- Notification Drawer Modal -->
    <div id="modal-notifications" class="fixed inset-0 z-50 bg-black/60 hidden backdrop-blur-sm flex justify-end">
      <div class="w-full max-w-sm bg-slate-900 text-slate-100 h-full shadow-2xl p-4 flex flex-col space-y-4 border-l border-slate-700 animate-slide-left">
        <div class="flex items-center justify-between pb-3 border-b border-slate-800">
          <div class="flex items-center gap-2">
            <span class="font-bold text-base">SMS & Push Alerts</span>
            <span class="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono border border-amber-500/30">DEMO</span>
          </div>
          <button id="btn-close-notifications" class="text-slate-400 hover:text-white p-1">✕</button>
        </div>
        <div id="notification-items" class="flex-1 overflow-y-auto space-y-2.5 pr-1">
          <!-- Dynamic notifications -->
        </div>
      </div>
    </div>
  `;

  // Attach language toggle handler
  document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'kn' : 'en');
  });

  // Attach notification modal handlers
  const notifBtn = document.getElementById('btn-notifications');
  const notifModal = document.getElementById('modal-notifications');
  const notifClose = document.getElementById('btn-close-notifications');

  notifBtn?.addEventListener('click', () => {
    notifModal?.classList.remove('hidden');
    renderNotifications();
  });

  notifClose?.addEventListener('click', () => {
    notifModal?.classList.add('hidden');
  });

  notifModal?.addEventListener('click', (e) => {
    if (e.target === notifModal) notifModal.classList.add('hidden');
  });

  applyTranslations();
}

function renderNotifications() {
  const container = document.getElementById('notification-items');
  if (!container) return;
  const list = getNotes();
  if (!list.length) {
    container.innerHTML = `<p class="text-xs text-slate-400 text-center py-8">No notifications yet.</p>`;
    return;
  }
  container.innerHTML = list.slice(0, 15).map(n => `
    <div class="bg-slate-800 border border-slate-700 rounded-lg p-3 text-xs space-y-1">
      <div class="flex items-center justify-between text-slate-400">
        <span class="font-semibold text-blue-400">${n.channel || 'SMS'}</span>
        <span class="text-[10px]">${new Date(n.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p class="text-slate-200 font-medium">${n.text}</p>
      ${n.complaintId ? `<span class="text-[10px] text-slate-400 font-mono">Ref: ${n.complaintId}</span>` : ''}
    </div>
  `).join('');
}

export function showToast(msg, isError = false) {
  let toast = document.getElementById('global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-semibold transition-all duration-300 transform translate-y-20 opacity-0 max-w-md';
    document.body.appendChild(toast);
  }
  toast.className = `fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-semibold transition-all duration-300 transform max-w-md ${isError ? 'bg-rose-600 text-white' : 'bg-slate-900 text-emerald-400 border border-slate-700'}`;
  toast.textContent = msg;
  toast.classList.remove('translate-y-20', 'opacity-0');
  setTimeout(() => {
    toast.classList.add('translate-y-20', 'opacity-0');
  }, 4000);
}
