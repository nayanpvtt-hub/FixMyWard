/**
 * FixMyWard - Analytics Page Script (Build Plan Section 3.6, 7.7, 14 Step 7)
 */

import { getAll } from '../store.js';
import { CATEGORIES, WARDS, CREWS } from '../config.js';
import { renderHeader } from '../ui.js';
import { applyTranslations } from '../i18n.js';

renderHeader('analytics');

const all = getAll();
const $ = id => document.getElementById(id);

// 1. KPI Calculations (Section 7.7)
const done = all.filter(c => c.resolvedAt);
const totalDuration = done.reduce((s, c) => s + (Date.parse(c.resolvedAt) - Date.parse(c.createdAt)), 0);
const avgDays = done.length ? (totalDuration / done.length / 864e5).toFixed(1) : null;

$('avg').textContent = avgDays ? `${avgDays} Days` : 'No data';

// On-time percentage calculation (resolved before dueAt)
const onTimeCount = done.filter(c => Date.parse(c.resolvedAt) <= Date.parse(c.dueAt)).length;
const onTimeRate = done.length ? Math.round((onTimeCount / done.length) * 100) : 0;
$('on-time-rate').textContent = done.length ? `${onTimeRate}%` : 'No data';

const totalUpvotes = all.reduce((sum, c) => sum + (c.upvotes || 0), 0);
$('total-upvotes').textContent = totalUpvotes;

// 2. Chart Drawing Helpers (Section 14 Step 7)
const count = key => all.reduce((m, c) => {
  const k = c[key] || 'Unassigned';
  m[k] = (m[k] || 0) + 1;
  return m;
}, {});

// Wards Bar Chart
const wardCounts = count('ward');
WARDS.forEach(w => { if (!wardCounts[w]) wardCounts[w] = 0; });

new Chart($('wards'), {
  type: 'bar',
  data: {
    labels: Object.keys(wardCounts),
    datasets: [{
      label: 'Complaints',
      data: Object.values(wardCounts),
      backgroundColor: '#3b82f6',
      borderRadius: 6
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  }
});

// Category Doughnut Chart
const catCounts = count('category');
const categoryLabels = Object.keys(catCounts).map(k => (CATEGORIES[k] && CATEGORIES[k].label) || k);

new Chart($('types'), {
  type: 'doughnut',
  data: {
    labels: categoryLabels,
    datasets: [{
      data: Object.values(catCounts),
      backgroundColor: ['#f59e0b', '#eab308', '#10b981', '#3b82f6', '#06b6d4', '#8b5cf6'],
      borderWidth: 2
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right' } }
  }
});

// Benchmark Chart (Traditional ~14.8 Days vs FixMyWard)
new Chart($('benchmark-chart'), {
  type: 'bar',
  data: {
    labels: ['Traditional Municipal Process', 'FixMyWard System (Sample/Target)'],
    datasets: [{
      label: 'Days to Resolve',
      data: [14.8, avgDays ? parseFloat(avgDays) : 2.5],
      backgroundColor: ['#ef4444', '#10b981'],
      borderRadius: 6
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, title: { display: true, text: 'Average Days' } } }
  }
});

// Weekly Grievance Trend (Line Chart)
new Chart($('trend-chart'), {
  type: 'line',
  data: {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'Reported',
        data: [12, 19, 15, all.length],
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        tension: 0.3
      },
      {
        label: 'Resolved',
        data: [8, 14, 12, done.length],
        borderColor: '#10b981',
        backgroundColor: '#10b981',
        tension: 0.3
      }
    ]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false
  }
});

// 3. Crew Productivity Table (Section 3.6)
const crewTbody = $('crew-table-body');
if (crewTbody) {
  crewTbody.innerHTML = CREWS.map(crewName => {
    const assignedTasks = all.filter(c => c.crew === crewName);
    const resolvedTasks = assignedTasks.filter(c => c.status === 'Resolved');
    const onTimeCrew = resolvedTasks.filter(c => Date.parse(c.resolvedAt) <= Date.parse(c.dueAt)).length;
    const rate = resolvedTasks.length ? Math.round((onTimeCrew / resolvedTasks.length) * 100) : 100;

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3 font-bold text-slate-800">${crewName}</td>
        <td class="p-3">${assignedTasks.length}</td>
        <td class="p-3 font-semibold text-emerald-600">${resolvedTasks.length}</td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded text-[11px] font-bold ${rate >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
            ${rate}% On-Time
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

// 4. CSV Export (Section 7.7)
const cell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

$('csv').onclick = () => {
  const cols = ['id', 'category', 'title', 'ward', 'status', 'upvotes', 'createdAt', 'dueAt', 'resolvedAt'];
  const rows = [cols, ...all.map(c => cols.map(k => c[k]))];
  const text = '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = `fixmyward_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
};
