/**
 * FixMyWard LocalStorage Persistence, Seed Dataset, Image Compression & Cleaned CSV Export
 * Implements Slide 8, 9, 12, 13, 14.
 */

import { WARDS } from "./geo.js";

const STORAGE_KEYS = {
  complaints: "fixmyward_complaints_v1",
  notifications: "fixmyward_notifications_v1",
  upvoted: "fixmyward_upvoted_v1",
  duplicatesPrevented: "fixmyward_dups_prevented_v1",
  demoCleared: "fixmyward_demo_cleared_v1",
};

export const CATEGORIES = [
  { id: "roads", slaHours: 72, traditionalDays: 18, defaultOfficer: "AEE (Assistant Executive Engineer) Roads Sub-division", color: "#ef4444" },
  { id: "streetlights", slaHours: 24, traditionalDays: 9, defaultOfficer: "AE Electrical & Streetlights Division", color: "#f59e0b" },
  { id: "drainage", slaHours: 48, traditionalDays: 14, defaultOfficer: "JE Underground Drainage & SWD Cell", color: "#3b82f6" },
  { id: "garbage", slaHours: 12, traditionalDays: 5, defaultOfficer: "Sanitary Inspector — Ward Sanitation Wing", color: "#10b981" },
  { id: "water", slaHours: 24, traditionalDays: 10, defaultOfficer: "AEE Water Supply & Pipeline Maintenance", color: "#06b6d4" },
  { id: "trees", slaHours: 36, traditionalDays: 12, defaultOfficer: "Horticulture & Hazard Clearance Unit", color: "#8b5cf6" },
];

export const OFFICERS = [
  "AEE (Assistant Executive Engineer) Roads Sub-division",
  "AE Electrical & Streetlights Division",
  "JE Underground Drainage & SWD Cell",
  "Sanitary Inspector — Ward Sanitation Wing",
  "AEE Water Supply & Pipeline Maintenance",
  "Horticulture & Hazard Clearance Unit",
];

export function getCategoryMeta(catId) {
  return CATEGORIES.find((c) => c.id === catId) || CATEGORIES[0];
}

export function getWardName(wardId) {
  return WARDS.find((w) => w.id === wardId)?.name || wardId;
}

/**
 * Generates crisp inline SVG data URL illustrations for seeded/demo before & after photos.
 */
export function generateCivicSamplePhoto(category = "roads", isAfter = false, labelText = "") {
  const scenes = {
    roads: {
      beforeBg: "#475569",
      afterBg: "#334155",
      badge: isAfter ? "REPAIRED ASPHALT" : "POTHOLE HAZARD",
      art: isAfter
        ? `<rect x="40" y="135" width="320" height="75" rx="6" fill="#1e293b"/>
           <rect x="85" y="150" width="230" height="44" rx="4" fill="#334155" stroke="#10b981" stroke-width="2" stroke-dasharray="6 4"/>
           <line x1="60" y1="172" x2="340" y2="172" stroke="#facc15" stroke-width="4" stroke-dasharray="18 12"/>`
        : `<rect x="40" y="135" width="320" height="75" rx="6" fill="#1e293b"/>
           <ellipse cx="200" cy="175" rx="58" ry="22" fill="#0f172a" stroke="#f97316" stroke-width="3"/>
           <ellipse cx="200" cy="178" rx="42" ry="13" fill="#78350f"/>
           <path d="M135 168 L155 174 M245 180 L270 172" stroke="#94a3b8" stroke-width="2"/>`,
    },
    streetlights: {
      beforeBg: "#0f172a",
      afterBg: "#1e293b",
      badge: isAfter ? "LED RESTORED" : "LAMP OUTAGE",
      art: isAfter
        ? `<rect x="192" y="65" width="12" height="145" fill="#94a3b8"/>
           <path d="M198 70 L245 70" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/>
           <circle cx="245" cy="76" r="10" fill="#fde047"/>
           <polygon points="232,84 258,84 295,210 195,210" fill="#fde047" opacity="0.28"/>`
        : `<rect x="192" y="65" width="12" height="145" fill="#475569"/>
           <path d="M198 70 L245 70" stroke="#475569" stroke-width="7" stroke-linecap="round"/>
           <circle cx="245" cy="76" r="9" fill="#334155" stroke="#ef4444" stroke-width="2"/>
           <line x1="234" y1="65" x2="256" y2="87" stroke="#ef4444" stroke-width="3"/>`,
    },
    drainage: {
      beforeBg: "#3f3f46",
      afterBg: "#1e3a5f",
      badge: isAfter ? "DRAIN CLEARED" : "BLOCKED DRAIN",
      art: isAfter
        ? `<rect x="55" y="140" width="290" height="55" rx="6" fill="#0f172a"/>
           <path d="M70 168 Q130 156 200 168 T330 168" stroke="#38bdf8" stroke-width="5" fill="none"/>
           <rect x="110" y="136" width="180" height="10" rx="2" fill="#94a3b8"/>`
        : `<rect x="55" y="140" width="290" height="55" rx="6" fill="#27272a"/>
           <ellipse cx="200" cy="158" rx="95" ry="20" fill="#854d0e" opacity="0.9"/>
           <circle cx="170" cy="155" r="8" fill="#52525b"/><circle cx="220" cy="160" r="10" fill="#3f3f46"/>`,
    },
    garbage: {
      beforeBg: "#44403c",
      afterBg: "#14532d",
      badge: isAfter ? "AREA SANITIZED" : "OVERFLOWING WASTE",
      art: isAfter
        ? `<rect x="170" y="115" width="60" height="75" rx="6" fill="#10b981"/>
           <rect x="164" y="106" width="72" height="12" rx="4" fill="#047857"/>
           <line x1="50" y1="194" x2="350" y2="194" stroke="#86efac" stroke-width="4"/>`
        : `<rect x="170" y="122" width="60" height="70" rx="6" fill="#78716c"/>
           <circle cx="145" cy="182" r="14" fill="#a8a29e"/><circle cx="250" cy="184" r="16" fill="#57534e"/>
           <circle cx="200" cy="116" r="16" fill="#d97706"/><circle cx="165" cy="188" r="10" fill="#ef4444" opacity="0.7"/>`,
    },
    water: {
      beforeBg: "#1e293b",
      afterBg: "#0f4c5c",
      badge: isAfter ? "PIPE SEALED" : "PIPELINE LEAK",
      art: isAfter
        ? `<rect x="55" y="135" width="290" height="22" rx="4" fill="#64748b"/>
           <rect x="180" y="128" width="40" height="36" rx="4" fill="#10b981"/>`
        : `<rect x="55" y="135" width="290" height="22" rx="4" fill="#64748b"/>
           <path d="M200 157 Q185 190 175 205 M200 157 Q215 190 225 205" stroke="#38bdf8" stroke-width="5" fill="none"/>
           <ellipse cx="200" cy="205" rx="70" ry="12" fill="#0ea5e9" opacity="0.5"/>`,
    },
    trees: {
      beforeBg: "#365314",
      afterBg: "#14532d",
      badge: isAfter ? "ROAD CLEARED" : "FALLEN BRANCH",
      art: isAfter
        ? `<rect x="40" y="155" width="320" height="45" fill="#334155"/>
           <line x1="60" y1="177" x2="340" y2="177" stroke="#facc15" stroke-width="3" stroke-dasharray="16 10"/>`
        : `<rect x="40" y="155" width="320" height="45" fill="#334155"/>
           <rect x="90" y="152" width="210" height="18" rx="6" fill="#78350f" transform="rotate(-6 195 161)"/>
           <circle cx="255" cy="145" r="28" fill="#15803d"/><circle cx="285" cy="155" r="22" fill="#166534"/>`,
    },
  };

  const scene = scenes[category] || scenes.roads;
  const bg = isAfter ? scene.afterBg : scene.beforeBg;
  const accent = isAfter ? "#10b981" : "#f97316";
  const tag = labelText || scene.badge;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="400" height="240" fill="url(#g)"/>
    ${scene.art}
    <rect x="16" y="16" width="170" height="28" rx="14" fill="${accent}"/>
    <text x="101" y="34" font-family="sans-serif" font-size="11" font-weight="700" fill="#ffffff" text-anchor="middle">${tag}</text>
    <text x="384" y="224" font-family="monospace" font-size="10" fill="#cbd5e1" text-anchor="end">FIXMYWARD CHIKODI GIS</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Compresses an uploaded image file via HTML5 Canvas so localStorage remains fast & within quota.
 */
export function compressImageFile(file, maxWidth = 800, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      compressDataUrl(e.target.result, maxWidth, quality).then(resolve).catch(reject);
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });
}

export function compressDataUrl(dataUrl, maxWidth = 800, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Invalid image data"));
    img.src = dataUrl;
  });
}

function buildSeedData() {
  const now = Date.now();
  const hr = 3600 * 1000;

  const complaints = [
    {
      id: "FMW-2026-0101",
      category: "roads",
      wardId: "ward-3",
      title: "Deep waterlogged pothole near KLECET Main Gate",
      description: "Two-wheelers skidding daily due to a 2-foot wide crater right before the college entrance speed breaker.",
      landmark: "Opposite KLECET Main Gate, Nipani-Chikodi Road",
      lat: 16.4259,
      lng: 74.3894,
      priority: "critical",
      status: "in_progress",
      upvotes: 19,
      reporterName: "Rohan Patil",
      reporterContact: "+91 98450 11204",
      assignedOfficer: "AEE (Assistant Executive Engineer) Roads Sub-division",
      remarks: "Bitumen patch crew arrived with roller and aggregate.",
      beforePhoto: generateCivicSamplePhoto("roads", false),
      afterPhoto: null,
      createdAt: now - 34 * hr,
      slaDeadline: now + 38 * hr,
      resolvedAt: null,
      timeline: [
        { status: "submitted", at: now - 34 * hr, note: "Complaint #FMW-2026-0101 registered with GPS & photo proof" },
        { status: "assigned", at: now - 29 * hr, note: "Assigned to AEE (Assistant Executive Engineer) Roads Sub-division" },
        { status: "in_progress", at: now - 3 * hr, note: "Work crew has reached the site" },
      ],
    },
    {
      id: "FMW-2026-0102",
      category: "streetlights",
      wardId: "ward-2",
      title: "3 consecutive LED streetlights dead at Basaveshwar Circle",
      description: "Main junction is pitch dark after 7 PM creating pedestrian safety issues near bus stop.",
      landmark: "Basaveshwar Circle, Central Bus Stand Road",
      lat: 16.4304,
      lng: 74.3834,
      priority: "high",
      status: "submitted",
      upvotes: 14,
      reporterName: "Sneha Kulkarni",
      reporterContact: "+91 99012 44810",
      assignedOfficer: "",
      remarks: "",
      beforePhoto: generateCivicSamplePhoto("streetlights", false),
      afterPhoto: null,
      createdAt: now - 28 * hr,
      slaDeadline: now - 4 * hr, // Intentionally SLA breached for Control Room demo
      resolvedAt: null,
      timeline: [
        { status: "submitted", at: now - 28 * hr, note: "Complaint #FMW-2026-0102 registered successfully" },
      ],
    },
    {
      id: "FMW-2026-0103",
      category: "drainage",
      wardId: "ward-1",
      title: "Choked stormwater drain overflowing onto Gandhi Nagar Cross 2",
      description: "Plastic silt blocking culvert grate causing stagnant sewage near residential houses.",
      landmark: "2nd Cross, Gandhi Nagar",
      lat: 16.4337,
      lng: 74.3804,
      priority: "high",
      status: "resolved",
      upvotes: 11,
      reporterName: "Mahesh Joshi",
      reporterContact: "mahesh.j@example.com",
      assignedOfficer: "JE Underground Drainage & SWD Cell",
      remarks: "Desilted culvert, flushed line with jetting machine, and restored grate.",
      beforePhoto: generateCivicSamplePhoto("drainage", false),
      afterPhoto: generateCivicSamplePhoto("drainage", true),
      createdAt: now - 40 * hr,
      slaDeadline: now + 8 * hr,
      resolvedAt: now - 14 * hr, // Resolved in 26h
      timeline: [
        { status: "submitted", at: now - 40 * hr, note: "Complaint #FMW-2026-0103 registered successfully" },
        { status: "assigned", at: now - 36 * hr, note: "Assigned to JE Underground Drainage & SWD Cell" },
        { status: "in_progress", at: now - 21 * hr, note: "Work crew has reached the site" },
        { status: "resolved", at: now - 14 * hr, note: "Resolved and checked with a photo" },
      ],
    },
    {
      id: "FMW-2026-0104",
      category: "garbage",
      wardId: "ward-4",
      title: "Uncollected market waste pile near APMC Gate 1",
      description: "Vegetable waste overflowing onto service lane attracting stray cattle.",
      landmark: "APMC Market Yard Main Gate",
      lat: 16.4361,
      lng: 74.3880,
      priority: "critical",
      status: "assigned",
      upvotes: 8,
      reporterName: "Ananya Deshpande",
      reporterContact: "+91 97411 33920",
      assignedOfficer: "Sanitary Inspector — Ward Sanitation Wing",
      remarks: "Tipper auto #KA-23-M-408 scheduled for immediate clearance.",
      beforePhoto: generateCivicSamplePhoto("garbage", false),
      afterPhoto: null,
      createdAt: now - 10 * hr,
      slaDeadline: now + 2 * hr, // At risk (<25% SLA left)
      resolvedAt: null,
      timeline: [
        { status: "submitted", at: now - 10 * hr, note: "Complaint #FMW-2026-0104 registered successfully" },
        { status: "assigned", at: now - 7 * hr, note: "Assigned to Sanitary Inspector — Ward Sanitation Wing" },
      ],
    },
    {
      id: "FMW-2026-0105",
      category: "water",
      wardId: "ward-5",
      title: "Clean drinking water pipeline joint leakage",
      description: "Continuous water wastage near Indira Nagar corner valve since morning.",
      landmark: "Indira Nagar Water Tank Lane",
      lat: 16.4276,
      lng: 74.3774,
      priority: "high",
      status: "resolved",
      upvotes: 16,
      reporterName: "Prakash Desai",
      reporterContact: "+91 94482 77190",
      assignedOfficer: "AEE Water Supply & Pipeline Maintenance",
      remarks: "Replaced corroded rubber gasket and tightened flange.",
      beforePhoto: generateCivicSamplePhoto("water", false),
      afterPhoto: generateCivicSamplePhoto("water", true),
      createdAt: now - 30 * hr,
      slaDeadline: now - 6 * hr,
      resolvedAt: now - 12 * hr, // Resolved in 18h (within 24h SLA!)
      timeline: [
        { status: "submitted", at: now - 30 * hr, note: "Complaint #FMW-2026-0105 registered successfully" },
        { status: "assigned", at: now - 27 * hr, note: "Assigned to AEE Water Supply & Pipeline Maintenance" },
        { status: "in_progress", at: now - 18 * hr, note: "Work crew has reached the site" },
        { status: "resolved", at: now - 12 * hr, note: "Resolved and checked with a photo" },
      ],
    },
    {
      id: "FMW-2026-0106",
      category: "trees",
      wardId: "ward-6",
      title: "Broken neem tree branch blocking Shanti Nagar footpath",
      description: "Wind snapped a large branch resting close to overhead LT wires.",
      landmark: "Shanti Nagar Park Corner",
      lat: 16.4348,
      lng: 74.3746,
      priority: "medium",
      status: "resolved",
      upvotes: 6,
      reporterName: "Kavita Naik",
      reporterContact: "+91 96114 82034",
      assignedOfficer: "Horticulture & Hazard Clearance Unit",
      remarks: "Branch trimmed safely with HESCOM coordination and debris carted away.",
      beforePhoto: generateCivicSamplePhoto("trees", false),
      afterPhoto: generateCivicSamplePhoto("trees", true),
      createdAt: now - 52 * hr,
      slaDeadline: now - 16 * hr,
      resolvedAt: now - 28 * hr, // 24h resolution
      timeline: [
        { status: "submitted", at: now - 52 * hr, note: "Complaint #FMW-2026-0106 registered successfully" },
        { status: "assigned", at: now - 47 * hr, note: "Assigned to Horticulture & Hazard Clearance Unit" },
        { status: "in_progress", at: now - 33 * hr, note: "Work crew has reached the site" },
        { status: "resolved", at: now - 28 * hr, note: "Resolved and checked with a photo" },
      ],
    },
    {
      id: "FMW-2026-0107",
      category: "roads",
      wardId: "ward-2",
      title: "Damaged paver blocks along Subhash Road market stretch",
      description: "Uneven sunken pavers causing tripping hazard for senior citizens.",
      landmark: "Subhash Road Pharmacy Row",
      lat: 16.4316,
      lng: 74.3847,
      priority: "medium",
      status: "resolved",
      upvotes: 12,
      reporterName: "Vikram Shinde",
      reporterContact: "+91 98805 60411",
      assignedOfficer: "AEE (Assistant Executive Engineer) Roads Sub-division",
      remarks: "Compacted sand bed and re-laid 18 sq.m interlocking pavers.",
      beforePhoto: generateCivicSamplePhoto("roads", false),
      afterPhoto: generateCivicSamplePhoto("roads", true),
      createdAt: now - 85 * hr,
      slaDeadline: now - 13 * hr,
      resolvedAt: now - 39 * hr, // 46h resolution
      timeline: [
        { status: "submitted", at: now - 85 * hr, note: "Complaint #FMW-2026-0107 registered successfully" },
        { status: "assigned", at: now - 78 * hr, note: "Assigned to AEE (Assistant Executive Engineer) Roads Sub-division" },
        { status: "in_progress", at: now - 55 * hr, note: "Work crew has reached the site" },
        { status: "resolved", at: now - 39 * hr, note: "Resolved and checked with a photo" },
      ],
    },
    {
      id: "FMW-2026-0108",
      category: "streetlights",
      wardId: "ward-3",
      title: "Flickering junction high-mast near Library Chowk",
      description: "High-mast lamp turns off every 10 minutes causing glare/dark cycles.",
      landmark: "College Road Library Chowk",
      lat: 16.4272,
      lng: 74.3879,
      priority: "medium",
      status: "resolved",
      upvotes: 9,
      reporterName: "Deepa Kulkarni",
      reporterContact: "deepa.k@example.com",
      assignedOfficer: "AE Electrical & Streetlights Division",
      remarks: "Faulty timer relay & LED driver replaced.",
      beforePhoto: generateCivicSamplePhoto("streetlights", false),
      afterPhoto: generateCivicSamplePhoto("streetlights", true),
      createdAt: now - 36 * hr,
      slaDeadline: now - 12 * hr,
      resolvedAt: now - 20 * hr, // 16h resolution
      timeline: [
        { status: "submitted", at: now - 36 * hr, note: "Complaint #FMW-2026-0108 registered successfully" },
        { status: "assigned", at: now - 32 * hr, note: "Assigned to AE Electrical & Streetlights Division" },
        { status: "in_progress", at: now - 24 * hr, note: "Work crew has reached the site" },
        { status: "resolved", at: now - 20 * hr, note: "Resolved and checked with a photo" },
      ],
    },
  ];

  const notifications = [
    {
      id: "NOTIF-1",
      at: now - 3 * hr,
      complaintId: "FMW-2026-0101",
      channel: "SMS + Push",
      recipient: "+91 98450 11204",
      message: "In Progress: Work crew has reached the site (Opposite KLECET Main Gate).",
    },
    {
      id: "NOTIF-2",
      at: now - 7 * hr,
      complaintId: "FMW-2026-0104",
      channel: "SMS + Email",
      recipient: "+91 97411 33920",
      message: "Assigned to Sanitary Inspector — Ward Sanitation Wing.",
    },
    {
      id: "NOTIF-3",
      at: now - 12 * hr,
      complaintId: "FMW-2026-0105",
      channel: "SMS + Email",
      recipient: "+91 94482 77190",
      message: "Resolved and checked with a photo (#FMW-2026-0105).",
    },
    {
      id: "NOTIF-4",
      at: now - 28 * hr,
      complaintId: "FMW-2026-0102",
      channel: "SMS",
      recipient: "+91 99012 44810",
      message: "Complaint #FMW-2026-0102 registered successfully.",
    },
  ];

  return { complaints, notifications, duplicatesPrevented: 7 };
}

export function loadComplaints() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.complaints);
    if (!raw) {
      const seed = buildSeedData();
      saveComplaints(seed.complaints);
      saveNotifications(seed.notifications);
      localStorage.setItem(STORAGE_KEYS.duplicatesPrevented, String(seed.duplicatesPrevented));
      localStorage.setItem(STORAGE_KEYS.demoCleared, "1");
      return seed.complaints;
    }
    let parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) parsed = [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveComplaints(complaints) {
  localStorage.setItem(STORAGE_KEYS.complaints, JSON.stringify(complaints));
}

export function loadNotifications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.notifications);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveNotifications(notifications) {
  localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications.slice(0, 100)));
}

export function addNotificationLog({ complaintId, channel = "SMS + Push", recipient = "Citizen", message }) {
  const logs = loadNotifications();
  const entry = {
    id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    at: Date.now(),
    complaintId,
    channel,
    recipient,
    message,
  };
  logs.unshift(entry);
  saveNotifications(logs);
  return entry;
}

export function getUpvotedSet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.upvoted);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export function saveUpvotedSet(set) {
  localStorage.setItem(STORAGE_KEYS.upvoted, JSON.stringify(Array.from(set)));
}

export function getDuplicatesPreventedCount() {
  const val = Number(localStorage.getItem(STORAGE_KEYS.duplicatesPrevented));
  return Number.isFinite(val) ? val : 0;
}

export function incrementDuplicatesPrevented() {
  const next = getDuplicatesPreventedCount() + 1;
  localStorage.setItem(STORAGE_KEYS.duplicatesPrevented, String(next));
  return next;
}

export function generateNextComplaintId(complaints) {
  let maxNum = 0;
  for (const c of complaints) {
    const m = String(c.id || "").match(/FMW-2026-(\d+)/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `FMW-2026-${String(maxNum + 1).padStart(4, "0")}`;
}

export function clearAllReportsData() {
  saveComplaints([]);
  saveNotifications([]);
  saveUpvotedSet(new Set());
  localStorage.setItem(STORAGE_KEYS.duplicatesPrevented, "0");
  localStorage.setItem(STORAGE_KEYS.demoCleared, "1");
  return [];
}

export function resetAllDemoData() {
  const seed = buildSeedData();
  saveComplaints(seed.complaints);
  saveNotifications(seed.notifications);
  saveUpvotedSet(new Set());
  localStorage.setItem(STORAGE_KEYS.duplicatesPrevented, String(seed.duplicatesPrevented));
  localStorage.setItem(STORAGE_KEYS.demoCleared, "1");
  return seed.complaints;
}

/**
 * Slide 9: Data cleaning and CSV export for reports.
 * - Trims whitespace, strips control characters/newlines
 * - Normalizes timestamps to ISO-8601
 * - Computes clean resolution duration (hours) and SLA compliance boolean
 * - Properly RFC-4180 quotes fields and prefixes UTF-8 BOM for Kannada/Excel compatibility
 */
export function exportCleanedCSV(complaints) {
  const cleanText = (val) => {
    const str = String(val ?? "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = [
    "Complaint_ID",
    "Category",
    "Ward",
    "Title",
    "Landmark",
    "Latitude",
    "Longitude",
    "Priority",
    "Status",
    "Upvotes",
    "Assigned_Officer",
    "Has_Before_Photo",
    "Has_After_Photo",
    "Created_ISO",
    "SLA_Deadline_ISO",
    "Resolved_ISO",
    "Resolution_Hours",
    "SLA_Met",
    "Cleaned_Remarks",
  ];

  const rows = complaints.map((c) => {
    const resHours = c.resolvedAt
      ? ((c.resolvedAt - c.createdAt) / 3600000).toFixed(2)
      : "";
    const slaMet = c.resolvedAt
      ? (c.resolvedAt <= c.slaDeadline ? "YES" : "NO")
      : (Date.now() <= c.slaDeadline ? "PENDING_ON_TRACK" : "BREACHED");

    return [
      cleanText(c.id),
      cleanText(c.category),
      cleanText(getWardName(c.wardId)),
      cleanText(c.title),
      cleanText(c.landmark),
      Number(c.lat).toFixed(6),
      Number(c.lng).toFixed(6),
      cleanText(c.priority),
      cleanText(c.status),
      Number(c.upvotes || 0),
      cleanText(c.assignedOfficer || "Unassigned"),
      c.beforePhoto ? "YES" : "NO",
      c.afterPhoto ? "YES" : "NO",
      new Date(c.createdAt).toISOString(),
      new Date(c.slaDeadline).toISOString(),
      c.resolvedAt ? new Date(c.resolvedAt).toISOString() : "",
      resHours,
      slaMet,
      cleanText(c.remarks || ""),
    ].join(",");
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FixMyWard_Cleaned_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBackupJSON(complaints) {
  const payload = {
    exportedAt: new Date().toISOString(),
    system: "FixMyWard Chikodi",
    count: complaints.length,
    complaints,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FixMyWard_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importBackupJSON(jsonText) {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed) ? parsed : parsed?.complaints;
  if (!Array.isArray(list)) {
    throw new Error("Invalid FixMyWard JSON backup format.");
  }
  const valid = list.filter((item) => item && typeof item.id === "string" && typeof item.title === "string");
  saveComplaints(valid);
  broadcastStateChange();
  return valid;
}

// --- Cross-Tab LocalStorage Sync (BroadcastChannel, zero server 404s) ---
const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("fixmyward_sync_v1") : null;

export function broadcastStateChange() {
  try {
    syncChannel?.postMessage({ type: "state_updated", at: Date.now() });
  } catch {
    // Ignore unsupported environments
  }
}

export function subscribeStateChanges(onUpdate) {
  if (syncChannel) {
    syncChannel.onmessage = () => {
      onUpdate({
        complaints: loadComplaints(),
        notifications: loadNotifications(),
        duplicatesPrevented: getDuplicatesPreventedCount(),
      });
    };
  }
  window.addEventListener("storage", (e) => {
    if (e.key && e.key.startsWith("fixmyward_")) {
      onUpdate({
        complaints: loadComplaints(),
        notifications: loadNotifications(),
        duplicatesPrevented: getDuplicatesPreventedCount(),
      });
    }
  });
}
