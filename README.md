# FixMyWard — Public Grievance & Civic Issue Reporting System

**Major Project (2026–27)** • Dept. of CSE, KLECET, Chikodi  
**Presented by:** Nayan Shiragurkar (`2KD25CS045`), Aishwarya Hosmani (`2KD25CS005`), Aishwarya Sunkad (`2KD25CS007`)  
**Under the Guidance of:** Dr. Bahubali Akiwate  

---

## Covered PPT Features & System Modules

1. **Citizen Reporting Module (`index.html`, `js/app.js`):**
   - Category selection, Chikodi wards, urgency levels, title, description, landmark, optional citizen name & contact.
   - Automatic `#FMW-2026-XXXX` complaint ID generation.
   - Automatic browser GPS detection + Leaflet/OpenStreetMap draggable pin + Nominatim reverse geocoding.
   - Before-photo upload, live camera capture, HTML5 Canvas compression, and demo civic photo generator.
2. **Location Checking Engine (`js/geo.js`):**
   - Haversine great-circle distance check within **150 meters** for active duplicate detection.
   - One-tap citizen **Upvoting (`+1`)** on nearby complaints to avoid duplicate officer dispatch and track prevented duplicates.
3. **Officer Control Room (`js/app.js`):**
   - Live GIS map showing all open, SLA-breached, at-risk, and resolved complaints.
   - Officer / sub-division assignment (e.g., `AEE (Assistant Executive Engineer) Roads Sub-division`).
   - Live status progression (`Submitted` → `Assigned` → `In Progress` → `Resolved`), SLA countdown timers, and **mandatory Before + After photo verification** (with interactive comparison slider).
4. **Notification Module (`js/audio.js`, `js/storage.js`):**
   - Demo SMS/Email dispatch logs matching status alerts (`Complaint #FMW-2026-XXXX registered successfully`, `Assigned to ...`, `Work crew has reached the site`, `Resolved and checked with a photo`).
   - HTML5 Web Audio API sound alerts (toggleable).
5. **Analytics & Reporting Module (`js/charts.js`, `js/storage.js`):**
   - Chart.js visualizations for **Complaints per Ward**, **Problem Types Breakdown**, **Sub-division SLA Performance (%)**, and **Traditional vs. FixMyWard Resolution Time (Hours)**.
   - Data cleaning & UTF-8 **CSV export**, plus **JSON backup & import** and LocalStorage persistence.
6. **Inclusive Multilingual UI (`js/i18n.js`):**
   - Instant **English / ಕನ್ನಡ** language toggle across navigation, forms, statuses, charts, and alerts.
7. **Project & PPT Showcase (`index.html` — `#view-ppt`):**
   - Complete interactive presentation view covering all 17 slides (Team & Guide, Contents, Introduction, Literature Survey, Problem Statement, Objectives, Methodology, Software & Hardware Requirements, Expected Outcomes & Alerts, Advantages & Disadvantages, Social Value & Policy Alignment, and all 9 References).

---

## Running in Visual Studio Code

1. Open the folder `/Users/nayannpvtt/.gemini/antigravity/scratch/fixmyward` in **Visual Studio Code**.
2. Install the recommended **Live Server** extension (`ritwickdey.LiveServer` in `.vscode/extensions.json`).
3. Right-click `index.html` → **Open with Live Server** (opens `http://127.0.0.1:5500/index.html`).

> **Note:** ES Modules (`<script type="module">`) require serving over HTTP (`Live Server` or `python3 -m http.server`) rather than opening `index.html` directly via `file://`.

### Alternative Local Server (Terminal)
```bash
python3 -m http.server 5500
```
Then open `http://localhost:5500/` in your browser.
