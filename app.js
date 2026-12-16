// Grid & BESS Asset Dashboard
// Reads data.json, renders KPIs, charts and a filterable/sortable table,
// and refreshes automatically every 60 seconds.

const REFRESH_MS = 60000;
const DATA_URL = "data.json";

const STATUS_COLORS = {
  Active: "#1f9d55",
  Maintenance: "#d98a00",
  Fault: "#d64545"
};

let assets = [];
let sortKey = "AssetID";
let sortDir = "asc";
let statusChart = null;
let healthChart = null;

const $ = (id) => document.getElementById(id);

// Escape text before putting it into HTML (keeps the page safe from bad data)
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function healthColor(pct) {
  if (pct >= 80) return STATUS_COLORS.Active;
  if (pct >= 50) return STATUS_COLORS.Maintenance;
  return STATUS_COLORS.Fault;
}

function daysUntil(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d - today) / 86400000);
}

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d)) return esc(dateStr);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

async function loadData() {
  const errorBox = $("error");
  try {
    const res = await fetch(DATA_URL + "?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("data.json must contain a list of assets");
    assets = data;
    errorBox.hidden = true;
    render();
    $("lastUpdated").textContent = "Last refreshed: " + new Date().toLocaleTimeString();
  } catch (err) {
    errorBox.textContent = "Could not load data: " + err.message +
      ". If you opened the file directly, use a local server (VS Code Live Server).";
    errorBox.hidden = false;
    $("lastUpdated").textContent = "Refresh failed";
  }
}

function renderKpis() {
  const count = (s) => assets.filter((a) => a.Status === s).length;
  const capacity = assets.reduce((sum, a) => sum + (Number(a.CapacityMW) || 0), 0);
  const avgHealth = assets.length
    ? Math.round(assets.reduce((sum, a) => sum + (Number(a.HealthPercent) || 0), 0) / assets.length)
    : 0;

  $("kpiTotal").textContent = assets.length;
  $("kpiActive").textContent = count("Active");
  $("kpiMaint").textContent = count("Maintenance");
  $("kpiFault").textContent = count("Fault");
  $("kpiCapacity").textContent = capacity.toLocaleString();
  $("kpiHealth").textContent = avgHealth + "%";
}

function renderCharts() {
  if (typeof Chart === "undefined") return; // Chart.js did not load (offline)

  const statuses = ["Active", "Maintenance", "Fault"];
  const statusData = statuses.map((s) => assets.filter((a) => a.Status === s).length);

  const sorted = [...assets].sort((a, b) => (a.HealthPercent || 0) - (b.HealthPercent || 0));
  const labels = sorted.map((a) => a.AssetID);
  const values = sorted.map((a) => Number(a.HealthPercent) || 0);
  const colors = values.map(healthColor);

  if (statusChart) {
    statusChart.data.datasets[0].data = statusData;
    statusChart.update();
  } else {
    statusChart = new Chart($("statusChart"), {
      type: "doughnut",
      data: {
        labels: statuses,
        datasets: [{ data: statusData, backgroundColor: statuses.map((s) => STATUS_COLORS[s]) }]
      },
      options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
  }

  if (healthChart) {
    healthChart.data.labels = labels;
    healthChart.data.datasets[0].data = values;
    healthChart.data.datasets[0].backgroundColor = colors;
    healthChart.update();
  } else {
    healthChart = new Chart($("healthChart"), {
      type: "bar",
      data: {
        labels,
        datasets: [{ label: "Health %", data: values, backgroundColor: colors }]
      },
      options: {
        maintainAspectRatio: false,
        scales: { y: { min: 0, max: 100 } },
        plugins: { legend: { display: false } }
      }
    });
  }
}

function getVisibleRows() {
  const q = $("search").value.trim().toLowerCase();
  const type = $("typeFilter").value;
  const status = $("statusFilter").value;

  const rows = assets.filter((a) => {
    if (type && a.Type !== type) return false;
    if (status && a.Status !== status) return false;
    if (q) {
      const text = [a.AssetID, a.AssetName, a.Location].join(" ").toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  rows.sort((a, b) => {
    const x = a[sortKey];
    const y = b[sortKey];
    const result = typeof x === "number" && typeof y === "number"
      ? x - y
      : String(x ?? "").localeCompare(String(y ?? ""));
    return sortDir === "asc" ? result : -result;
  });
  return rows;
}

function renderTable() {
  const rows = getVisibleRows();
  const body = $("tableBody");

  body.innerHTML = rows.map((a) => {
    const health = Number(a.HealthPercent) || 0;
    const days = daysUntil(a.NextMaintenance);
    const dueSoon = days !== null && days <= 14;
    const dueText = dueSoon
      ? (days < 0 ? " (overdue)" : " (in " + days + " d)")
      : "";
    return "<tr>" +
      "<td>" + esc(a.AssetID) + "</td>" +
      "<td>" + esc(a.AssetName) + "</td>" +
      "<td>" + esc(a.Type) + "</td>" +
      "<td>" + esc(a.Location) + "</td>" +
      '<td><span class="badge ' + esc(a.Status) + '">' + esc(a.Status) + "</span></td>" +
      "<td>" + esc(a.CapacityMW) + "</td>" +
      '<td><div class="health-cell"><div class="health-bar"><span style="width:' +
        health + "%;background:" + healthColor(health) + '"></span></div>' + health + "%</div></td>" +
      '<td class="' + (dueSoon ? "due-soon" : "") + '">' + formatDate(a.NextMaintenance) + dueText + "</td>" +
      "</tr>";
  }).join("");

  $("emptyMsg").hidden = rows.length > 0;

  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.classList.remove("sorted-asc", "sorted-desc");
    if (th.dataset.sort === sortKey) th.classList.add("sorted-" + sortDir);
  });
}

function render() {
  renderKpis();
  renderCharts();
  renderTable();
}

// Events
["search", "typeFilter", "statusFilter"].forEach((id) => {
  $(id).addEventListener("input", renderTable);
});

document.querySelectorAll("th[data-sort]").forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (sortKey === key) {
      sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
      sortKey = key;
      sortDir = "asc";
    }
    renderTable();
  });
});

$("refreshBtn").addEventListener("click", loadData);

loadData();
setInterval(loadData, REFRESH_MS);
