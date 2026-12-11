/**
 * FixMyWard Main Application Controller
 * Orchestrates Citizen Reporting, 150m Haversine Duplicate Engine,
 * Live GIS Maps, Officer Control Room, Before/After Verification,
 * Web Audio + Demo SMS/Email Logs, Analytics, and EN/KN i18n.
 */

import { t, getLang, setLang } from "./i18n.js";
import {
  CHIKODI_CENTER,
  DUPLICATE_RADIUS_METERS,
  WARDS,
  findNearbyDuplicates,
  inferNearestWard,
  reverseGeocode,
  getCurrentGPS,
} from "./geo.js";
import { soundEngine } from "./audio.js";
import {
  CATEGORIES,
  OFFICERS,
  getCategoryMeta,
  getWardName,
  generateCivicSamplePhoto,
  compressImageFile,
  compressDataUrl,
  loadComplaints,
  saveComplaints,
  loadNotifications,
  saveNotifications,
  addNotificationLog,
  getUpvotedSet,
  saveUpvotedSet,
  getDuplicatesPreventedCount,
  incrementDuplicatesPrevented,
  generateNextComplaintId,
  clearAllReportsData,
  resetAllDemoData,
  exportCleanedCSV,
  exportBackupJSON,
  importBackupJSON,
  broadcastStateChange,
  subscribeStateChanges,
} from "./storage.js";
import { renderAnalyticsCharts } from "./charts.js";

// --- App State ---
let complaints = loadComplaints();
let upvotedSet = getUpvotedSet();
let activeTab = "report";

let selectedLat = CHIKODI_CENTER.lat;
let selectedLng = CHIKODI_CENTER.lng;
let currentBeforePhoto = "";
let pendingSubmissionPayload = null;
let pendingDuplicateTargetId = null;

let activeManageId = null;
let currentAfterPhoto = "";
let cameraStream = null;

// Leaflet instances
let reportMap = null;
let reportPinMarker = null;
let reportRadiusCircle = null;
let reportNearbyLayer = null;

let publicMap = null;
let publicMarkersLayer = null;

let officerMap = null;
let officerMarkersLayer = null;

// --- Helpers ---
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTimeAgo(ts) {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function formatDateTime(ts) {
  return new Date(ts).toLocaleString(getLang() === "kn" ? "kn-IN" : "en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getSlaInfo(c) {
  if (c.status === "resolved") {
    const met = (c.resolvedAt || Date.now()) <= c.slaDeadline;
    return {
      state: met ? "met" : "late_resolved",
      label: met ? t("slaMetLabel") : "Resolved (Late)",
      badgeClass: met ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700",
    };
  }
  const now = Date.now();
  const totalMs = c.slaDeadline - c.createdAt;
  const remainingMs = c.slaDeadline - now;
  if (remainingMs <= 0) {
    const overdueH = Math.max(1, Math.round(Math.abs(remainingMs) / 3600000));
    return {
      state: "breached",
      label: `${t("slaBreachedLabel")} (${overdueH}h)`,
      badgeClass: "bg-red-100 text-red-700 border border-red-200",
    };
  }
  const leftH = Math.floor(remainingMs / 3600000);
  const leftM = Math.floor((remainingMs % 3600000) / 60000);
  const ratio = totalMs > 0 ? remainingMs / totalMs : 1;
  if (ratio <= 0.25) {
    return {
      state: "risk",
      label: `${leftH}h ${leftM}m ${t("slaLeftLabel")}`,
      badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
    };
  }
  return {
    state: "ontrack",
    label: `${leftH}h ${leftM}m ${t("slaLeftLabel")}`,
    badgeClass: "bg-sky-50 text-sky-700 border border-sky-200",
  };
}

function getStatusBadge(status) {
  const map = {
    submitted: { cls: "bg-red-100 text-red-700 border border-red-200", dot: "#ef4444" },
    assigned: { cls: "bg-amber-100 text-amber-800 border border-amber-200", dot: "#f59e0b" },
    in_progress: { cls: "bg-sky-100 text-sky-800 border border-sky-200", dot: "#0284c7" },
    resolved: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-200", dot: "#10b981" },
  };
  return map[status] || map.submitted;
}

function createColoredPinIcon(color, pulse = false) {
  return L.divIcon({
    className: "custom-pin",
    html: `<div class="${pulse ? "pin-pulse" : ""}" style="width:20px;height:20px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 20],
    popupAnchor: [0, -18],
  });
}

function showToast(title, subtitle = "", variant = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const styles = {
    success: "bg-slate-900 text-white border-emerald-500",
    warning: "bg-amber-50 text-amber-950 border-amber-400",
    error: "bg-red-600 text-white border-red-400",
    info: "bg-sky-900 text-white border-sky-400",
  };
  const toast = document.createElement("div");
  toast.className = `pointer-events-auto rounded-xl border-l-4 px-4 py-3 shadow-lg text-xs transition-all ${styles[variant] || styles.success}`;
  toast.innerHTML = `<div class="font-bold">${escapeHtml(title)}</div>${subtitle ? `<div class="opacity-85 mt-0.5">${escapeHtml(subtitle)}</div>` : ""}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    setTimeout(() => toast.remove(), 250);
  }, 4200);
}

// --- Language & Static Select Population ---
function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  // Update placeholders
  const phMap = [
    ["input-title", "placeholderTitle"],
    ["input-description", "placeholderDescription"],
    ["input-landmark", "placeholderLandmark"],
    ["input-reporter", "placeholderReporter"],
    ["input-contact", "placeholderContact"],
    ["public-search", "searchPlaceholder"],
    ["off-input-remarks", "placeholderRemarks"],
  ];
  for (const [id, key] of phMap) {
    const el = document.getElementById(id);
    if (el) el.placeholder = t(key);
  }

  // Lang toggle button shows opposite language
  const langBtn = document.getElementById("btn-lang-toggle");
  if (langBtn) langBtn.textContent = t("langToggle");

  // Sound button text
  updateSoundUI();

  // Re-populate category selects keeping current selection
  populateSelectOptions();
}

function populateSelectOptions() {
  const catSel = document.getElementById("input-category");
  if (catSel) {
    const prev = catSel.value || "roads";
    catSel.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(t(`cat_${c.id}`))}</option>`).join("");
    catSel.value = prev;
  }

  const wardSel = document.getElementById("input-ward");
  if (wardSel) {
    const prev = wardSel.value || WARDS[1].id;
    wardSel.innerHTML = WARDS.map((w) => `<option value="${w.id}">${escapeHtml(w.name)}</option>`).join("");
    wardSel.value = prev;
  }

  const prioSel = document.getElementById("input-priority");
  if (prioSel) {
    const prev = prioSel.value || "medium";
    prioSel.innerHTML = ["low", "medium", "high", "critical"]
      .map((p) => `<option value="${p}">${escapeHtml(t(`prio_${p}`))}</option>`)
      .join("");
    prioSel.value = prev;
  }

  // Public filters
  const pubWard = document.getElementById("public-filter-ward");
  if (pubWard) {
    const prev = pubWard.value || "all";
    pubWard.innerHTML = `<option value="all">${escapeHtml(t("filterAllWards"))}</option>` +
      WARDS.map((w) => `<option value="${w.id}">${escapeHtml(w.name)}</option>`).join("");
    pubWard.value = prev;
  }

  const pubCat = document.getElementById("public-filter-cat");
  if (pubCat) {
    const prev = pubCat.value || "all";
    pubCat.innerHTML = `<option value="all">${escapeHtml(t("filterAllCats"))}</option>` +
      CATEGORIES.map((c) => `<option value="${c.id}">${escapeHtml(t(`cat_${c.id}`))}</option>`).join("");
    pubCat.value = prev;
  }

  const pubStat = document.getElementById("public-filter-status");
  if (pubStat) {
    const prev = pubStat.value || "all";
    pubStat.innerHTML = `<option value="all">${escapeHtml(t("filterAllStatus"))}</option>` +
      ["submitted", "assigned", "in_progress", "resolved"]
        .map((s) => `<option value="${s}">${escapeHtml(t(`status_${s}`))}</option>`)
        .join("");
    pubStat.value = prev;
  }

  const offOfficer = document.getElementById("off-input-officer");
  if (offOfficer) {
    const prev = offOfficer.value;
    offOfficer.innerHTML = OFFICERS.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("");
    if (prev) offOfficer.value = prev;
  }
}

function updateSoundUI() {
  const on = soundEngine.isEnabled();
  document.getElementById("icon-sound-on")?.classList.toggle("hidden", !on);
  document.getElementById("icon-sound-off")?.classList.toggle("hidden", on);
  const lbl = document.getElementById("sound-label");
  if (lbl) lbl.textContent = on ? t("soundOn") : t("soundOff");
}

// --- Hero & Badge Counters ---
function updateGlobalStats() {
  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === "resolved").length;
  const dups = getDuplicatesPreventedCount();

  const now = Date.now();
  const compliant = complaints.filter((c) =>
    c.resolvedAt ? c.resolvedAt <= c.slaDeadline : now <= c.slaDeadline
  ).length;
  const slaPct = total > 0 ? Math.round((compliant / total) * 100) : 0;

  document.getElementById("hero-stat-total").textContent = String(total);
  document.getElementById("hero-stat-resolved").textContent = String(resolved);
  document.getElementById("hero-stat-dups").textContent = String(dups);
  document.getElementById("hero-stat-sla").textContent = `${slaPct}%`;

  const logs = loadNotifications();
  const badge = document.getElementById("notif-badge");
  if (badge) badge.textContent = String(logs.length);
}

// --- Tab Navigation ---
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll(".view-panel").forEach((el) => el.classList.remove("active"));
  document.getElementById(`view-${tabName}`)?.classList.add("active");

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const isThis = btn.getAttribute("data-tab") === tabName;
    const isMobileTab = btn.parentElement?.classList.contains("lg:hidden");
    if (isThis) {
      btn.classList.add("bg-emerald-500", "text-slate-950");
      btn.classList.remove("text-slate-300", "bg-slate-800");
    } else {
      btn.classList.remove("bg-emerald-500", "text-slate-950");
      btn.classList.add("text-slate-300");
      if (isMobileTab) btn.classList.add("bg-slate-800");
    }
  });

  if (tabName === "report") {
    setTimeout(() => reportMap?.invalidateSize(), 60);
  } else if (tabName === "public") {
    initPublicMap();
    renderPublicView();
    setTimeout(() => publicMap?.invalidateSize(), 60);
  } else if (tabName === "officer") {
    initOfficerMap();
    renderOfficerControlRoom();
    setTimeout(() => officerMap?.invalidateSize(), 60);
  } else if (tabName === "analytics") {
    renderAnalyticsCharts(complaints);
  } else if (tabName === "notifications") {
    renderNotificationsList();
  }
}

// --- MAP 1: Report Map & 150m Duplicate Checker ---
function initReportMap() {
  if (typeof window.L === "undefined" || reportMap) return;

  reportMap = L.map("report-map").setView([selectedLat, selectedLng], 15);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(reportMap);

  reportNearbyLayer = L.layerGroup().addTo(reportMap);

  reportRadiusCircle = L.circle([selectedLat, selectedLng], {
    radius: DUPLICATE_RADIUS_METERS,
    color: "#0284c7",
    fillColor: "#38bdf8",
    fillOpacity: 0.14,
    weight: 1.5,
    dashArray: "5 5",
  }).addTo(reportMap);

  reportPinMarker = L.marker([selectedLat, selectedLng], {
    draggable: true,
    icon: createColoredPinIcon("#059669", false),
  }).addTo(reportMap);

  reportPinMarker.on("dragend", () => {
    const pos = reportPinMarker.getLatLng();
    setReportCoordinates(pos.lat, pos.lng, true);
  });

  reportMap.on("click", (e) => {
    setReportCoordinates(e.latlng.lat, e.latlng.lng, true);
  });

  setReportCoordinates(selectedLat, selectedLng, true);
}

async function setReportCoordinates(lat, lng, shouldGeocode = true) {
  selectedLat = Number(lat.toFixed(6));
  selectedLng = Number(lng.toFixed(6));

  if (reportPinMarker) reportPinMarker.setLatLng([selectedLat, selectedLng]);
  if (reportRadiusCircle) reportRadiusCircle.setLatLng([selectedLat, selectedLng]);
  if (reportMap) reportMap.panTo([selectedLat, selectedLng], { animate: true });

  document.getElementById("display-coords").textContent = `${selectedLat.toFixed(6)}, ${selectedLng.toFixed(6)}`;

  // Auto-select nearest Chikodi ward
  const nearestWard = inferNearestWard(selectedLat, selectedLng);
  const wardSelect = document.getElementById("input-ward");
  if (wardSelect) wardSelect.value = nearestWard;

  runLiveDuplicateCheck();

  if (shouldGeocode) {
    document.getElementById("display-address").textContent = "Resolving address...";
    const addr = await reverseGeocode(selectedLat, selectedLng);
    document.getElementById("display-address").textContent = addr;
    const landmarkInput = document.getElementById("input-landmark");
    if (landmarkInput && !landmarkInput.dataset.userEdited) {
      landmarkInput.value = addr;
    }
  }
}

function runLiveDuplicateCheck() {
  const category = document.getElementById("input-category")?.value || "roads";
  const matches = findNearbyDuplicates(selectedLat, selectedLng, complaints, category, DUPLICATE_RADIUS_METERS);

  if (reportNearbyLayer) {
    reportNearbyLayer.clearLayers();
    complaints
      .filter((c) => c.status !== "resolved")
      .forEach((c) => {
        const badge = getStatusBadge(c.status);
        L.marker([c.lat, c.lng], { icon: createColoredPinIcon(badge.dot, false) })
          .bindPopup(`<strong>${escapeHtml(c.id)}</strong><br/>${escapeHtml(c.title)}`)
          .addTo(reportNearbyLayer);
      });
  }

  const panel = document.getElementById("duplicate-engine-panel");
  const clearEl = document.getElementById("dup-clear-state");
  const foundEl = document.getElementById("dup-found-state");
  const listEl = document.getElementById("dup-list");

  if (matches.length === 0) {
    panel.className = "rounded-2xl border p-4 transition-all bg-emerald-50 border-emerald-200";
    clearEl.classList.remove("hidden");
    foundEl.classList.add("hidden");
    return [];
  }

  panel.className = "rounded-2xl border p-4 transition-all bg-amber-50 border-amber-300";
  clearEl.classList.add("hidden");
  foundEl.classList.remove("hidden");

  listEl.innerHTML = matches
    .map(({ complaint, distanceMeters, sameCategory }) => {
      const alreadyUpvoted = upvotedSet.has(complaint.id);
      return `
        <div class="bg-white rounded-xl border border-amber-200 p-3 shadow-xs">
          <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span class="font-mono-id text-slate-700">${escapeHtml(complaint.id)}</span>
            <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">${distanceMeters} m ${escapeHtml(t("dupDistanceAway"))}</span>
          </div>
          <div class="text-xs font-bold text-slate-900 mt-1">${escapeHtml(complaint.title)}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(t(`cat_${complaint.category}`))} • ${escapeHtml(t(`status_${complaint.status}`))} ${sameCategory ? "• Same category" : ""}</div>
          <div class="mt-2 flex items-center gap-2">
            <button type="button" data-action="dup-upvote" data-id="${escapeHtml(complaint.id)}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${alreadyUpvoted ? "bg-slate-200 text-slate-600" : "bg-amber-500 hover:bg-amber-400 text-slate-950"}">
              ▲ ${alreadyUpvoted ? t("btnUpvoted") : t("btnUpvote")} (${complaint.upvotes})
            </button>
            <button type="button" data-action="inspect" data-id="${escapeHtml(complaint.id)}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold">
              ${escapeHtml(t("btnViewDetails"))}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  return matches;
}

// --- Upvote Handler ---
function handleUpvote(complaintId, countAsDuplicatePrevented = false) {
  const target = complaints.find((c) => c.id === complaintId);
  if (!target) return;

  if (upvotedSet.has(complaintId)) {
    showToast("Already Upvoted", `You already supported ${complaintId}.`, "info");
    return;
  }

  target.upvotes = (target.upvotes || 0) + 1;
  upvotedSet.add(complaintId);
  saveUpvotedSet(upvotedSet);
  saveComplaints(complaints);

  let notifEntry = null;
  if (countAsDuplicatePrevented) {
    incrementDuplicatesPrevented();
    notifEntry = addNotificationLog({
      complaintId: target.id,
      channel: "System + Citizen",
      recipient: target.reporterContact || "Ward Officer",
      message: `Duplicate avoided via citizen upvote on ${target.id} (Total upvotes: ${target.upvotes}).`,
    });
  }

  broadcastStateChange();

  soundEngine.playStatusUpdate();
  showToast(t("msgUpvoted"), `${target.id} now has ${target.upvotes} citizen upvotes.`, "success");

  updateGlobalStats();
  runLiveDuplicateCheck();
  if (activeTab === "public") renderPublicView();
  if (activeTab === "officer") renderOfficerControlRoom();
}

// --- Photo Capture & Upload ---
function setBeforePhotoPreview(dataUrl) {
  currentBeforePhoto = dataUrl;
  const wrap = document.getElementById("before-preview-wrap");
  const img = document.getElementById("before-preview-img");
  img.src = dataUrl;
  wrap.classList.remove("hidden");
}

async function openLiveCamera() {
  const modal = document.getElementById("camera-modal");
  const video = document.getElementById("camera-video");
  const errEl = document.getElementById("camera-error");
  errEl.classList.add("hidden");
  modal.classList.remove("hidden");

  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error("INSECURE_CONTEXT");
    }
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    video.srcObject = cameraStream;
  } catch (err) {
    errEl.textContent =
      err?.message === "INSECURE_CONTEXT"
        ? "Live webcam requires HTTPS on mobile. Tap 'Upload / Take Photo' to use your phone's native camera, or open the HTTPS link."
        : "Camera unavailable or permission denied. Tap 'Upload / Take Photo' or 'Use Demo Civic Photo'.";
    errEl.classList.remove("hidden");
  }
}

function closeLiveCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((tr) => tr.stop());
    cameraStream = null;
  }
  document.getElementById("camera-modal").classList.add("hidden");
}

// --- Submit Complaint ---
function handleReportSubmit(e) {
  e.preventDefault();

  const category = document.getElementById("input-category").value;
  const wardId = document.getElementById("input-ward").value;
  const title = document.getElementById("input-title").value.trim();
  const description = document.getElementById("input-description").value.trim();
  const landmark = document.getElementById("input-landmark").value.trim();
  const priority = document.getElementById("input-priority").value;
  const reporterName = document.getElementById("input-reporter").value.trim() || "Anonymous Citizen";
  const reporterContact = document.getElementById("input-contact").value.trim() || "Demo Citizen App";

  if (!currentBeforePhoto) {
    soundEngine.playDuplicateWarning();
    showToast("Before Photo Required", "Upload a photo, capture via camera, or click 'Use Demo Civic Photo'.", "warning");
    return;
  }

  const payload = {
    category,
    wardId,
    title,
    description,
    landmark,
    lat: selectedLat,
    lng: selectedLng,
    priority,
    reporterName,
    reporterContact,
    beforePhoto: currentBeforePhoto,
  };

  // Check 150m duplicate radius
  const duplicates = findNearbyDuplicates(selectedLat, selectedLng, complaints, category, DUPLICATE_RADIUS_METERS);
  if (duplicates.length > 0) {
    soundEngine.playDuplicateWarning();
    pendingSubmissionPayload = payload;
    const topDup = duplicates[0];
    pendingDuplicateTargetId = topDup.complaint.id;

    document.getElementById("dup-modal-item").innerHTML = `
      <div class="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs">
        <div class="flex items-center justify-between font-bold text-amber-900">
          <span class="font-mono-id">${escapeHtml(topDup.complaint.id)}</span>
          <span>${topDup.distanceMeters} m ${escapeHtml(t("dupDistanceAway"))}</span>
        </div>
        <div class="font-bold text-slate-900 mt-1">${escapeHtml(topDup.complaint.title)}</div>
        <div class="text-slate-600 mt-0.5">${escapeHtml(topDup.complaint.landmark)} • ${topDup.complaint.upvotes} upvotes</div>
      </div>
    `;
    document.getElementById("duplicate-submit-modal").classList.remove("hidden");
    return;
  }

  finalizeComplaintCreation(payload);
}

function finalizeComplaintCreation(payload) {
  const now = Date.now();
  const meta = getCategoryMeta(payload.category);
  const id = generateNextComplaintId(complaints);

  const newComplaint = {
    id,
    ...payload,
    status: "submitted",
    upvotes: 1,
    assignedOfficer: "",
    remarks: "",
    afterPhoto: null,
    createdAt: now,
    slaDeadline: now + meta.slaHours * 3600 * 1000,
    resolvedAt: null,
    timeline: [
      { status: "submitted", at: now, note: `Complaint #${id} ${t("msgSubmitted")}` },
    ],
  };

  complaints.unshift(newComplaint);
  upvotedSet.add(id);
  saveComplaints(complaints);
  saveUpvotedSet(upvotedSet);

  const msg = `Complaint #${id} ${t("msgSubmitted")}`;
  const notifEntry = addNotificationLog({
    complaintId: id,
    channel: "SMS + Email",
    recipient: payload.reporterContact,
    message: msg,
  });

  broadcastStateChange();

  soundEngine.playSubmit();
  showToast(`#${id}`, t("msgSubmitted"), "success");

  // Reset form
  document.getElementById("report-form").reset();
  delete document.getElementById("input-landmark").dataset.userEdited;
  currentBeforePhoto = "";
  document.getElementById("before-preview-wrap").classList.add("hidden");
  populateSelectOptions();
  updateGlobalStats();
  runLiveDuplicateCheck();
}

// --- MAP 2 & Feed: Public View ---
function initPublicMap() {
  if (typeof window.L === "undefined" || publicMap) return;
  publicMap = L.map("public-map").setView([CHIKODI_CENTER.lat, CHIKODI_CENTER.lng], 14);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(publicMap);
  publicMarkersLayer = L.layerGroup().addTo(publicMap);
}

function getFilteredPublicComplaints() {
  const q = (document.getElementById("public-search")?.value || "").trim().toLowerCase();
  const ward = document.getElementById("public-filter-ward")?.value || "all";
  const cat = document.getElementById("public-filter-cat")?.value || "all";
  const status = document.getElementById("public-filter-status")?.value || "all";

  return complaints.filter((c) => {
    if (ward !== "all" && c.wardId !== ward) return false;
    if (cat !== "all" && c.category !== cat) return false;
    if (status !== "all" && c.status !== status) return false;
    if (q) {
      const normalizedQ = q.replace(/^#/, "");
      const hay = `${c.id} #${c.id} ${c.title} ${c.landmark} ${c.description}`.toLowerCase();
      if (!hay.includes(q) && !hay.includes(normalizedQ)) return false;
    }
    return true;
  });
}

function renderPublicView() {
  const list = getFilteredPublicComplaints();

  if (publicMarkersLayer) {
    publicMarkersLayer.clearLayers();
    list.forEach((c) => {
      const badge = getStatusBadge(c.status);
      const marker = L.marker([c.lat, c.lng], {
        icon: createColoredPinIcon(badge.dot, c.status !== "resolved" && c.priority === "critical"),
      });
      marker.bindPopup(`
        <div class="text-xs min-w-[180px]">
          <div class="font-mono-id font-bold text-slate-700">${escapeHtml(c.id)}</div>
          <div class="font-bold text-slate-900 mt-0.5">${escapeHtml(c.title)}</div>
          <div class="text-slate-500 mt-0.5">${escapeHtml(t(`status_${c.status}`))} • ▲ ${c.upvotes}</div>
        </div>
      `);
      marker.addTo(publicMarkersLayer);
    });
  }

  const grid = document.getElementById("public-feed-grid");
  if (!grid) return;

  if (list.length === 0) {
    grid.innerHTML = `<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">${escapeHtml(t("noIssuesFound"))}</div>`;
    return;
  }

  grid.innerHTML = list
    .map((c) => {
      const statusBadge = getStatusBadge(c.status);
      const sla = getSlaInfo(c);
      const upvoted = upvotedSet.has(c.id);
      const hasAfter = Boolean(c.afterPhoto);

      return `
        <article class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div class="relative h-44 bg-slate-900">
            <img src="${escapeHtml(hasAfter ? c.afterPhoto : c.beforePhoto)}" alt="Civic evidence" class="w-full h-full object-cover" />
            <div class="absolute top-3 left-3 flex gap-1.5">
              <span class="font-mono-id text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-950/80 text-white backdrop-blur">${escapeHtml(c.id)}</span>
              ${hasAfter ? `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950">Before + After Proof</span>` : ""}
            </div>
            <span class="absolute bottom-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${statusBadge.cls}">${escapeHtml(t(`status_${c.status}`))}</span>
          </div>

          <div class="p-4 flex-1 flex flex-col">
            <div class="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 mb-1">
              <span>${escapeHtml(t(`cat_${c.category}`))}</span>
              <span class="px-2 py-0.5 rounded-full ${sla.badgeClass}">${escapeHtml(sla.label)}</span>
            </div>

            <h3 class="font-bold text-slate-900 text-sm line-clamp-2">${escapeHtml(c.title)}</h3>
            <p class="text-xs text-slate-500 mt-1 line-clamp-2">${escapeHtml(c.landmark)} • ${escapeHtml(getWardName(c.wardId))}</p>

            <div class="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100">
              <button type="button" data-action="upvote" data-id="${escapeHtml(c.id)}" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${upvoted ? "bg-amber-100 text-amber-800" : "bg-slate-100 hover:bg-amber-100 text-slate-700"}">
                ▲ ${upvoted ? t("btnUpvoted") : t("btnUpvote")} (${c.upvotes})
              </button>
              <button type="button" data-action="inspect" data-id="${escapeHtml(c.id)}" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">
                ${escapeHtml(t("btnViewDetails"))}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// --- MAP 3 & Table: Officer Control Room ---
function initOfficerMap() {
  if (typeof window.L === "undefined" || officerMap) return;
  officerMap = L.map("officer-map").setView([CHIKODI_CENTER.lat, CHIKODI_CENTER.lng], 14);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
  }).addTo(officerMap);
  officerMarkersLayer = L.layerGroup().addTo(officerMap);
}

function renderOfficerControlRoom() {
  const openList = complaints.filter((c) => c.status !== "resolved");
  const breachedList = openList.filter((c) => getSlaInfo(c).state === "breached");
  const riskList = openList.filter((c) => getSlaInfo(c).state === "risk");
  const resolvedList = complaints.filter((c) => c.status === "resolved");

  document.getElementById("off-kpi-open").textContent = String(openList.length);
  document.getElementById("off-kpi-breached").textContent = String(breachedList.length);
  document.getElementById("off-kpi-risk").textContent = String(riskList.length);
  document.getElementById("off-kpi-resolved").textContent = String(resolvedList.length);

  const filterMode = document.getElementById("officer-filter-status")?.value || "all";
  let rows = [...complaints];
  if (filterMode === "open") rows = openList;
  else if (filterMode === "breached") rows = breachedList;
  else if (filterMode === "resolved") rows = resolvedList;

  // Sort urgent/breached & high-upvote items first
  rows.sort((a, b) => {
    if ((a.status === "resolved") !== (b.status === "resolved")) {
      return a.status === "resolved" ? 1 : -1;
    }
    return a.slaDeadline - b.slaDeadline;
  });

  if (officerMarkersLayer) {
    officerMarkersLayer.clearLayers();
    rows.forEach((c) => {
      const sla = getSlaInfo(c);
      const badge = getStatusBadge(c.status);
      const color = sla.state === "breached" ? "#dc2626" : badge.dot;
      L.marker([c.lat, c.lng], {
        icon: createColoredPinIcon(color, sla.state === "breached"),
      })
        .bindPopup(`
          <div class="text-xs">
            <strong>${escapeHtml(c.id)}</strong> (${escapeHtml(sla.label)})<br/>
            ${escapeHtml(c.title)}<br/>
            <em>${escapeHtml(c.assignedOfficer || "Unassigned")}</em>
          </div>
        `)
        .addTo(officerMarkersLayer);
    });
  }

  const tbody = document.getElementById("officer-table-body");
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 px-4 text-center text-sm text-slate-500">${escapeHtml(t("noIssuesFound"))}</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((c) => {
      const statusBadge = getStatusBadge(c.status);
      const sla = getSlaInfo(c);
      return `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-4 align-top">
            <div class="font-mono-id font-bold text-xs text-slate-900">${escapeHtml(c.id)}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">▲ ${c.upvotes} • ${escapeHtml(t(`prio_${c.priority}`))}</div>
          </td>
          <td class="py-3.5 px-4 align-top max-w-xs">
            <div class="font-bold text-slate-900 text-xs">${escapeHtml(c.title)}</div>
            <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(c.landmark)}</div>
          </td>
          <td class="py-3.5 px-4 align-top text-xs text-slate-700">${escapeHtml(getWardName(c.wardId).split(" - ")[0])}</td>
          <td class="py-3.5 px-4 align-top">
            <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusBadge.cls}">${escapeHtml(t(`status_${c.status}`))}</span>
            <div class="text-[11px] text-slate-500 mt-1">${escapeHtml(c.assignedOfficer || "Unassigned")}</div>
          </td>
          <td class="py-3.5 px-4 align-top">
            <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${sla.badgeClass}">${escapeHtml(sla.label)}</span>
          </td>
          <td class="py-3.5 px-4 align-top text-right whitespace-nowrap">
            <button type="button" data-action="inspect" data-id="${escapeHtml(c.id)}" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold mr-1">
              View
            </button>
            <button type="button" data-action="manage" data-id="${escapeHtml(c.id)}" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">
              ${escapeHtml(t("btnManage"))}
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

// --- Officer Manage Modal (With Mandatory After-Photo Enforcement) ---
function openOfficerModal(complaintId) {
  const c = complaints.find((item) => item.id === complaintId);
  if (!c) return;

  activeManageId = c.id;
  currentAfterPhoto = c.afterPhoto || "";

  document.getElementById("off-modal-id").textContent = `${c.id} • ${c.title}`;
  const catMeta = getCategoryMeta(c.category);
  document.getElementById("off-input-officer").value = c.assignedOfficer || catMeta.defaultOfficer;
  document.getElementById("off-input-status").value = c.status === "submitted" ? "assigned" : c.status;
  document.getElementById("off-input-remarks").value = c.remarks || "";

  const previewWrap = document.getElementById("off-after-preview-wrap");
  const previewImg = document.getElementById("off-after-preview-img");
  if (currentAfterPhoto) {
    previewImg.src = currentAfterPhoto;
    previewWrap.classList.remove("hidden");
  } else {
    previewWrap.classList.add("hidden");
  }

  document.getElementById("off-photo-error").classList.add("hidden");
  document.getElementById("officer-modal").classList.remove("hidden");
}

function handleOfficerSave(e) {
  e.preventDefault();
  const c = complaints.find((item) => item.id === activeManageId);
  if (!c) return;

  const assignedOfficer = document.getElementById("off-input-officer").value;
  const newStatus = document.getElementById("off-input-status").value;
  const remarks = document.getElementById("off-input-remarks").value.trim();
  const errEl = document.getElementById("off-photo-error");

  // Slide 12 & 13: Compulsory Before-and-After Photo Proof for Resolved
  if (newStatus === "resolved" && !currentAfterPhoto) {
    soundEngine.playDuplicateWarning();
    errEl.textContent = "Mandatory Policy: Upload or generate an After-Repair photo before marking Resolved!";
    errEl.classList.remove("hidden");
    return;
  }
  errEl.classList.add("hidden");

  const now = Date.now();
  c.assignedOfficer = assignedOfficer;
  c.remarks = remarks;
  if (currentAfterPhoto) c.afterPhoto = currentAfterPhoto;

  let notifMessage = "";
  if (newStatus === "assigned") {
    notifMessage = `${t("msgAssignedPrefix")} ${assignedOfficer}`;
  } else if (newStatus === "in_progress") {
    notifMessage = t("msgInProgress");
  } else if (newStatus === "resolved") {
    c.resolvedAt = c.resolvedAt || now;
    notifMessage = t("msgResolved");
  } else {
    notifMessage = `Status updated to ${t(`status_${newStatus}`)}`;
  }

  c.status = newStatus;
  c.timeline = c.timeline || [];
  c.timeline.push({
    status: newStatus,
    at: now,
    note: remarks ? `${notifMessage} — ${remarks}` : notifMessage,
  });

  saveComplaints(complaints);

  const notifEntry = addNotificationLog({
    complaintId: c.id,
    channel: "SMS + Email + Push",
    recipient: c.reporterContact || "Citizen",
    message: `${c.id}: ${notifMessage}`,
  });

  broadcastStateChange();

  if (newStatus === "resolved") {
    soundEngine.playResolved();
  } else {
    soundEngine.playStatusUpdate();
  }

  showToast(`${c.id} • ${t(`status_${newStatus}`)}`, notifMessage, "success");
  document.getElementById("officer-modal").classList.add("hidden");
  updateGlobalStats();
  renderOfficerControlRoom();
  if (activeTab === "public") renderPublicView();
}

// --- Detail Modal & Before/After Slider ---
function openDetailModal(complaintId) {
  const c = complaints.find((item) => item.id === complaintId);
  if (!c) return;

  document.getElementById("detail-id").textContent = c.id;
  document.getElementById("detail-title").textContent = c.title;

  const statusBadge = getStatusBadge(c.status);
  const sla = getSlaInfo(c);

  const photoHtml = c.afterPhoto
    ? `
      <div>
        <div class="flex items-center justify-between text-xs font-bold mb-2">
          <span class="text-amber-700">◀ ${escapeHtml(t("beforeLabel"))}</span>
          <span class="text-slate-500">Drag slider to compare</span>
          <span class="text-emerald-700">${escapeHtml(t("afterLabel"))} ▶</span>
        </div>
        <div class="ba-compare" id="ba-slider-box">
          <img src="${escapeHtml(c.beforePhoto)}" alt="Before repair" />
          <div class="ba-after-layer" id="ba-after-layer" style="clip-path: inset(0 0 0 50%);">
            <img src="${escapeHtml(c.afterPhoto)}" alt="After repair" />
          </div>
          <div class="ba-divider" id="ba-divider" style="left: 50%;">
            <div class="ba-handle">⇄</div>
          </div>
          <input type="range" min="0" max="100" value="50" class="ba-range" id="ba-range-input" aria-label="Before and after comparison slider" />
        </div>
      </div>
    `
    : `
      <div>
        <div class="text-xs font-bold text-slate-600 mb-1.5">${escapeHtml(t("beforeLabel"))}</div>
        <img src="${escapeHtml(c.beforePhoto)}" alt="Before repair" class="w-full max-h-64 object-cover rounded-xl border border-slate-200" />
      </div>
    `;

  const timelineHtml = (c.timeline || [])
    .map((ev) => {
      const b = getStatusBadge(ev.status);
      return `
        <div class="flex items-start gap-3">
          <span class="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style="background:${b.dot}"></span>
          <div>
            <div class="text-xs font-bold text-slate-800">${escapeHtml(t(`status_${ev.status}`))} <span class="font-normal text-slate-400">• ${escapeHtml(formatDateTime(ev.at))}</span></div>
            <div class="text-xs text-slate-600">${escapeHtml(ev.note)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  document.getElementById("detail-body").innerHTML = `
    <div class="flex flex-wrap gap-2 text-xs">
      <span class="font-bold px-2.5 py-1 rounded-full ${statusBadge.cls}">${escapeHtml(t(`status_${c.status}`))}</span>
      <span class="font-bold px-2.5 py-1 rounded-full ${sla.badgeClass}">${escapeHtml(sla.label)}</span>
      <span class="font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">${escapeHtml(t(`cat_${c.category}`))}</span>
      <span class="font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">▲ ${c.upvotes} Upvotes</span>
    </div>

    ${photoHtml}

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs">
      <div><span class="text-slate-500 block">Ward</span><strong class="text-slate-800">${escapeHtml(getWardName(c.wardId))}</strong></div>
      <div><span class="text-slate-500 block">Assigned Officer</span><strong class="text-slate-800">${escapeHtml(c.assignedOfficer || "Pending Assignment")}</strong></div>
      <div><span class="text-slate-500 block">Landmark</span><strong class="text-slate-800">${escapeHtml(c.landmark)}</strong></div>
      <div><span class="text-slate-500 block">GPS Coordinates</span><strong class="font-mono-id text-slate-800">${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}</strong></div>
    </div>

    <div class="text-xs text-slate-700 leading-relaxed">
      <strong class="block text-slate-900 mb-0.5">Citizen Description:</strong>
      ${escapeHtml(c.description)}
    </div>

    <div class="border-t border-slate-100 pt-3">
      <h4 class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2.5">${escapeHtml(t("timelineTitle"))}</h4>
      <div class="space-y-2.5">${timelineHtml}</div>
    </div>
  `;

  // Wire Before/After interactive slider if present
  const rangeInput = document.getElementById("ba-range-input");
  if (rangeInput) {
    rangeInput.addEventListener("input", (ev) => {
      const pct = Number(ev.target.value);
      document.getElementById("ba-after-layer").style.clipPath = `inset(0 0 0 ${pct}%)`;
      document.getElementById("ba-divider").style.left = `${pct}%`;
    });
  }

  document.getElementById("detail-modal").classList.remove("hidden");
}

// --- Notifications View ---
function renderNotificationsList() {
  const logs = loadNotifications();
  const container = document.getElementById("notifications-list");
  if (!container) return;

  if (logs.length === 0) {
    container.innerHTML = `<div class="text-sm text-slate-500 py-8 text-center">${escapeHtml(t("noLogs"))}</div>`;
    return;
  }

  container.innerHTML = logs
    .map(
      (log) => `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
        <div>
          <div class="flex items-center gap-2 text-xs">
            <span class="font-mono-id font-bold text-slate-900">${escapeHtml(log.complaintId)}</span>
            <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">${escapeHtml(log.channel)}</span>
            <span class="text-slate-500">To: ${escapeHtml(log.recipient)}</span>
          </div>
          <div class="text-xs font-semibold text-slate-800 mt-1">${escapeHtml(log.message)}</div>
        </div>
        <div class="text-[11px] text-slate-400 shrink-0">${escapeHtml(formatDateTime(log.at))} (${escapeHtml(formatTimeAgo(log.at))})</div>
      </div>
    `
    )
    .join("");
}

// --- Event Wiring ---
function bindEvents() {
  // Navigation tabs
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      soundEngine.playClick();
      switchTab(btn.getAttribute("data-tab"));
    });
  });

  // Language toggle
  document.getElementById("btn-lang-toggle")?.addEventListener("click", () => {
    setLang(getLang() === "en" ? "kn" : "en");
    soundEngine.playClick();
    applyTranslations();
    runLiveDuplicateCheck();
    if (activeTab === "public") renderPublicView();
    if (activeTab === "officer") renderOfficerControlRoom();
    if (activeTab === "analytics") renderAnalyticsCharts(complaints);
  });

  // Sound toggle
  document.getElementById("btn-sound-toggle")?.addEventListener("click", () => {
    soundEngine.toggle();
    updateSoundUI();
  });

  // PPT / Project Info Button -> switches to full PPT Overview tab
  document.getElementById("btn-about-open")?.addEventListener("click", () => {
    soundEngine.playClick();
    switchTab("ppt");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("btn-close-about")?.addEventListener("click", () => {
    document.getElementById("about-modal").classList.add("hidden");
  });

  // PPT Showcase jump-to-module & table-of-contents scroll buttons
  document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      soundEngine.playClick();
      switchTab(btn.getAttribute("data-jump-tab"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.querySelectorAll("[data-scroll-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      soundEngine.playClick();
      const targetId = btn.getAttribute("data-scroll-target");
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Landmark manual edit flag
  document.getElementById("input-landmark")?.addEventListener("input", (e) => {
    e.target.dataset.userEdited = "true";
  });

  // Category change re-checks 150m duplicates
  document.getElementById("input-category")?.addEventListener("change", () => {
    runLiveDuplicateCheck();
  });

  // GPS detect button
  document.getElementById("btn-detect-gps")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    if (!window.isSecureContext) {
      showToast("HTTPS Required for Phone GPS", "Open the HTTPS URL (port 8443) for automatic GPS, or tap anywhere on the map.", "warning");
      return;
    }
    btn.disabled = true;
    try {
      const pos = await getCurrentGPS();
      await setReportCoordinates(pos.lat, pos.lng, true);
      showToast("GPS Location Locked", `Accuracy ±${pos.accuracy}m`, "success");
    } catch {
      showToast("GPS Permission Unavailable", "Tap anywhere on the map or drag the pin to set location.", "warning");
    } finally {
      btn.disabled = false;
    }
  });

  // Center on Chikodi button
  document.getElementById("btn-center-chikodi")?.addEventListener("click", () => {
    setReportCoordinates(CHIKODI_CENTER.lat, CHIKODI_CENTER.lng, true);
  });

  // Photo Upload (Before)
  document.getElementById("input-before-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setBeforePhotoPreview(compressed);
    } catch {
      showToast("Image Error", "Could not read selected image.", "error");
    }
  });

  // Demo Civic Photo (Before)
  document.getElementById("btn-demo-before-photo")?.addEventListener("click", () => {
    const cat = document.getElementById("input-category").value || "roads";
    setBeforePhotoPreview(generateCivicSamplePhoto(cat, false));
  });

  // Live Camera Modal
  document.getElementById("btn-open-camera")?.addEventListener("click", openLiveCamera);
  document.getElementById("btn-close-camera")?.addEventListener("click", closeLiveCamera);
  document.getElementById("btn-cancel-camera")?.addEventListener("click", closeLiveCamera);
  document.getElementById("btn-snap-photo")?.addEventListener("click", async () => {
    const video = document.getElementById("camera-video");
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const compressed = await compressDataUrl(canvas.toDataURL("image/jpeg", 0.8));
    setBeforePhotoPreview(compressed);
    closeLiveCamera();
  });

  // Report Form Submit
  document.getElementById("report-form")?.addEventListener("submit", handleReportSubmit);

  // Duplicate Submit Intercept Modal
  document.getElementById("btn-dup-upvote-instead")?.addEventListener("click", () => {
    document.getElementById("duplicate-submit-modal").classList.add("hidden");
    if (pendingDuplicateTargetId) {
      handleUpvote(pendingDuplicateTargetId, true);
    }
    pendingSubmissionPayload = null;
    pendingDuplicateTargetId = null;
  });

  document.getElementById("btn-dup-submit-anyway")?.addEventListener("click", () => {
    document.getElementById("duplicate-submit-modal").classList.add("hidden");
    if (pendingSubmissionPayload) {
      finalizeComplaintCreation(pendingSubmissionPayload);
    }
    pendingSubmissionPayload = null;
    pendingDuplicateTargetId = null;
  });

  // Public Filters
  ["public-search", "public-filter-ward", "public-filter-cat", "public-filter-status"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderPublicView);
    document.getElementById(id)?.addEventListener("change", renderPublicView);
  });

  // Officer Filter
  document.getElementById("officer-filter-status")?.addEventListener("change", renderOfficerControlRoom);

  // Officer Modal
  document.getElementById("btn-close-officer")?.addEventListener("click", () => {
    document.getElementById("officer-modal").classList.add("hidden");
  });
  document.getElementById("btn-cancel-officer")?.addEventListener("click", () => {
    document.getElementById("officer-modal").classList.add("hidden");
  });
  document.getElementById("off-input-after-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    currentAfterPhoto = await compressImageFile(file);
    document.getElementById("off-after-preview-img").src = currentAfterPhoto;
    document.getElementById("off-after-preview-wrap").classList.remove("hidden");
    document.getElementById("off-photo-error").classList.add("hidden");
  });
  document.getElementById("btn-demo-after-photo")?.addEventListener("click", () => {
    const c = complaints.find((item) => item.id === activeManageId);
    currentAfterPhoto = generateCivicSamplePhoto(c?.category || "roads", true);
    document.getElementById("off-after-preview-img").src = currentAfterPhoto;
    document.getElementById("off-after-preview-wrap").classList.remove("hidden");
    document.getElementById("off-photo-error").classList.add("hidden");
  });
  document.getElementById("officer-update-form")?.addEventListener("submit", handleOfficerSave);

  // Detail Modal Close
  document.getElementById("btn-close-detail")?.addEventListener("click", () => {
    document.getElementById("detail-modal").classList.add("hidden");
  });

  // Global Delegated Click Actions (Upvote, Inspect, Manage)
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const id = btn.getAttribute("data-id");
    if (action === "upvote") handleUpvote(id, false);
    else if (action === "dup-upvote") handleUpvote(id, true);
    else if (action === "inspect") openDetailModal(id);
    else if (action === "manage") openOfficerModal(id);
  });

  // Analytics Exports & Reset
  document.getElementById("btn-export-csv")?.addEventListener("click", () => {
    exportCleanedCSV(complaints);
    soundEngine.playStatusUpdate();
    showToast("CSV Exported", "Cleaned civic report downloaded (UTF-8).", "success");
  });

  document.getElementById("btn-export-json")?.addEventListener("click", () => {
    exportBackupJSON(complaints);
    showToast("JSON Backup Downloaded", `${complaints.length} records exported.`, "info");
  });

  document.getElementById("input-import-json")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      complaints = importBackupJSON(text);
      updateGlobalStats();
      runLiveDuplicateCheck();
      renderAnalyticsCharts(complaints);
      if (activeTab === "public") renderPublicView();
      if (activeTab === "officer") renderOfficerControlRoom();
      soundEngine.playStatusUpdate();
      showToast("JSON Imported", `${complaints.length} records loaded from JSON backup.`, "success");
    } catch {
      showToast("Import Failed", "Selected file is not a valid FixMyWard JSON backup.", "error");
    } finally {
      e.target.value = "";
    }
  });

  document.getElementById("btn-reset-demo")?.addEventListener("click", () => {
    complaints = resetAllDemoData();
    upvotedSet = getUpvotedSet();
    broadcastStateChange();
    updateGlobalStats();
    runLiveDuplicateCheck();
    renderAnalyticsCharts(complaints);
    showToast("Demo Data Loaded", "Seeded Chikodi ward grievances restored.", "info");
  });

  document.getElementById("btn-clear-all")?.addEventListener("click", () => {
    complaints = clearAllReportsData();
    upvotedSet = getUpvotedSet();
    broadcastStateChange();
    updateGlobalStats();
    runLiveDuplicateCheck();
    renderAnalyticsCharts(complaints);
    renderPublicView();
    renderOfficerControlRoom();
    renderNotificationsList();
    showToast("All Reports Cleared", "All complaints and alert logs have been removed.", "info");
  });

  // Clear Notification Logs
  document.getElementById("btn-clear-logs")?.addEventListener("click", () => {
    saveNotifications([]);
    broadcastStateChange();
    updateGlobalStats();
    renderNotificationsList();
  });
}

function handleExternalStateSync(nextState) {
  complaints = nextState.complaints;
  updateGlobalStats();
  runLiveDuplicateCheck();
  if (activeTab === "public") renderPublicView();
  if (activeTab === "officer") renderOfficerControlRoom();
  if (activeTab === "analytics") renderAnalyticsCharts(complaints);
  if (activeTab === "notifications") renderNotificationsList();
}

// --- Bootstrap ---
function init() {
  populateSelectOptions();
  applyTranslations();
  updateGlobalStats();
  bindEvents();
  initReportMap();

  subscribeStateChanges(handleExternalStateSync);

  // Live SLA timer refresh every 30s
  setInterval(() => {
    if (activeTab === "officer") renderOfficerControlRoom();
    if (activeTab === "public") renderPublicView();
  }, 30000);
}

document.addEventListener("DOMContentLoaded", init);
