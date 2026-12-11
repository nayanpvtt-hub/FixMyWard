/**
 * FixMyWard Chart.js Analytics Module (Slide 7, 8, 10, 13)
 * Renders:
 * 1. Complaints per Ward (Bar)
 * 2. Problem Types Breakdown (Doughnut)
 * 3. Sub-division / Contractor SLA Performance % (Horizontal Bar)
 * 4. Traditional Paper/Call vs FixMyWard Resolution Time Comparison (Grouped Bar)
 */

import { WARDS } from "./geo.js";
import { CATEGORIES, OFFICERS } from "./storage.js";
import { t } from "./i18n.js";

const chartInstances = {};

function destroyIfExists(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

export function renderAnalyticsCharts(complaints) {
  updateComparisonSummary(complaints);
  if (typeof window.Chart === "undefined") return;

  Chart.defaults.font.family = '"Plus Jakarta Sans", "Noto Sans Kannada", sans-serif';
  Chart.defaults.color = "#475569";

  renderWardChart(complaints);
  renderCategoryChart(complaints);
  renderContractorSlaChart(complaints);
  renderComparisonChart(complaints);
}

function updateComparisonSummary(complaints) {
  const tradEl = document.getElementById("analytics-trad-avg");
  const fmwEl = document.getElementById("analytics-fmw-avg");
  const speedEl = document.getElementById("analytics-speedup");
  if (!tradEl || !fmwEl || !speedEl) return;

  const avgTradDays =
    CATEGORIES.reduce((sum, cat) => sum + cat.traditionalDays, 0) / CATEGORIES.length;
  const avgTradHours = avgTradDays * 24;

  const resolved = complaints.filter((c) => c.resolvedAt && c.createdAt);
  let avgFmwHours = 0;
  if (resolved.length > 0) {
    const totalMs = resolved.reduce((sum, c) => sum + Math.max(3600000, c.resolvedAt - c.createdAt), 0);
    avgFmwHours = totalMs / resolved.length / 3600000;
  } else {
    avgFmwHours =
      CATEGORIES.reduce((sum, cat) => sum + cat.slaHours * 0.65, 0) / CATEGORIES.length;
  }

  const pctFaster = Math.max(0, Math.round(((avgTradHours - avgFmwHours) / avgTradHours) * 100));
  tradEl.textContent = `${avgTradDays.toFixed(1)} Days (${Math.round(avgTradHours)} hrs)`;
  fmwEl.textContent = `${avgFmwHours.toFixed(1)} hrs`;
  speedEl.textContent = `${pctFaster}% Faster`;
}

function renderWardChart(complaints) {
  const canvas = document.getElementById("chart-wards");
  if (!canvas) return;
  destroyIfExists("wards");

  const labels = WARDS.map((w) => w.name.split(" - ")[0]);
  const openCounts = WARDS.map(
    (w) => complaints.filter((c) => c.wardId === w.id && c.status !== "resolved").length
  );
  const resolvedCounts = WARDS.map(
    (w) => complaints.filter((c) => c.wardId === w.id && c.status === "resolved").length
  );

  chartInstances.wards = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: t("status_resolved"),
          data: resolvedCounts,
          backgroundColor: "#10b981",
          borderRadius: 6,
        },
        {
          label: t("kpiOpen"),
          data: openCounts,
          backgroundColor: "#f59e0b",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } },
      },
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
}

function renderCategoryChart(complaints) {
  const canvas = document.getElementById("chart-categories");
  if (!canvas) return;
  destroyIfExists("categories");

  const labels = CATEGORIES.map((cat) => t(`cat_${cat.id}`));
  const counts = CATEGORIES.map((cat) => complaints.filter((c) => c.category === cat.id).length);
  const colors = CATEGORIES.map((cat) => cat.color);

  chartInstances.categories = new Chart(canvas, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data: counts,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 12, padding: 14 } },
      },
    },
  });
}

function renderContractorSlaChart(complaints) {
  const canvas = document.getElementById("chart-contractor-sla");
  if (!canvas) return;
  destroyIfExists("sla");

  const labels = OFFICERS.map((o) =>
    o
      .replace(" (Assistant Executive Engineer)", "")
      .replace(" Sub-division", "")
      .replace(" Division", "")
      .replace(" — Ward Sanitation Wing", "")
  );

  const rates = OFFICERS.map((officer) => {
    const assigned = complaints.filter((c) => c.assignedOfficer === officer);
    if (assigned.length === 0) return 0;
    const now = Date.now();
    const compliant = assigned.filter((c) =>
      c.resolvedAt ? c.resolvedAt <= c.slaDeadline : now <= c.slaDeadline
    ).length;
    return Math.round((compliant / assigned.length) * 100);
  });

  chartInstances.sla = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "SLA Compliance %",
          data: rates,
          backgroundColor: rates.map((r) => (r >= 80 ? "#0d9488" : r >= 60 ? "#f59e0b" : "#ef4444")),
          borderRadius: 6,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } },
        y: { grid: { display: false } },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });
}

function renderComparisonChart(complaints) {
  const canvas = document.getElementById("chart-comparison");
  if (!canvas) return;
  destroyIfExists("comparison");

  const labels = CATEGORIES.map((cat) => t(`cat_${cat.id}`).split(" ")[0]);
  const traditionalHours = CATEGORIES.map((cat) => cat.traditionalDays * 24);
  const fixMyWardHours = CATEGORIES.map((cat) => {
    const resolved = complaints.filter((c) => c.category === cat.id && c.resolvedAt);
    if (resolved.length === 0) return Math.round(cat.slaHours * 0.65);
    const avgMs = resolved.reduce((sum, c) => sum + (c.resolvedAt - c.createdAt), 0) / resolved.length;
    return Math.max(1, Math.round(avgMs / 3600000));
  });

  chartInstances.comparison = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Traditional Paper / Phone (hrs)",
          data: traditionalHours,
          backgroundColor: "#94a3b8",
          borderRadius: 6,
        },
        {
          label: "FixMyWard GIS System (hrs)",
          data: fixMyWardHours,
          backgroundColor: "#059669",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: "Hours" } },
      },
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
}
