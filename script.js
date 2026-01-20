/* =========================
   Planner Social Media
   - salva no navegador (localStorage)
   - rotinas, visitas, serviços
   - frases e vídeos de humor
========================= */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ---------- DATA ----------
const STORE_KEY = "sm_planner_v1";

const defaultServices = [
  { text: "Planejar pauta da semana", done: false },
  { text: "Checar comentários e DMs", done: false },
  { text: "Roteirizar Reels/Shorts", done: false },
  { text: "Captação/Gravações", done: false },
  { text: "Edição + legendas", done: false },
  { text: "Agendar posts", done: false },
  { text: "Analisar métricas", done: false },
  { text: "Revisar criativos de tráfego", done: false },
];

const quotes = [
  "Disciplina vence motivação quando a motivação falha.",
  "Seu futuro é o resultado do que você faz hoje, não amanhã.",
  "Consistência não é glamour: é o que constrói.",
  "Você não precisa de mais tempo. Precisa de mais direção.",
  "Faça o simples bem feito… e repita.",
  "Criatividade nasce quando você para de se cobrar perfeição.",
  "Quando bater a dúvida: entrega primeiro, ajusta depois.",
  "Você não está atrasado — você está em construção.",
  "Foco é dizer não para o que não te leva pra frente.",
  "Hoje é um bom dia pra dominar a sua rotina.",
];

const humorVideoPool = [
  // Humor BR / leve (IDs do YouTube). Você pode trocar depois.
  "dQw4w9WgXcQ",
  "3GwjfUFyY6M",
  "tVj0ZTS4WF4",
  "hY7m5jjJ9mM",
  "kJQP7kiw5Fk",
  "RgKAFK5djSk",
  "fJ9rUzIMcZQ",
  "2Vv-BfVoq4g",
  "60ItHLz5WEA",
  "LsoLEjrDogU",
  "CevxZvSJLk8",
  "JGwWNGJdvx8",
];

function todayLabel() {
  const d = new Date();
  const opts = { weekday: "long", day: "2-digit", month: "long" };
  return d.toLocaleDateString("pt-BR", opts);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      return { tasks: [], visits: [], services: defaultServices };
    }
    const parsed = JSON.parse(raw);
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      services: Array.isArray(parsed.services) ? parsed.services : defaultServices,
    };
  } catch {
    return { tasks: [], visits: [], services: defaultServices };
  }
}

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

let state = loadState();

// ---------- NAV / TABS ----------
const tabMap = {
  dashboard: { tab: "#tab-dashboard", title: "Dashboard" },
  rotina: { tab: "#tab-rotina", title: "Rotina" },
  visitas: { tab: "#tab-visitas", title: "Visitas" },
  servicos: { tab: "#tab-servicos", title: "Serviços" },
  inspiracao: { tab: "#tab-inspiracao", title: "Inspiração" },
};

function setActiveTab(key) {
  $$(".navBtn").forEach((b) => b.classList.remove("active"));
  $(`.navBtn[data-tab="${key}"]`)?.classList.add("active");

  $$(".tab").forEach((t) => t.classList.remove("active"));
  $(tabMap[key].tab)?.classList.add("active");

  $("#pageTitle").textContent = tabMap[key].title;
}

$$(".navBtn").forEach((btn) => {
  btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
});

// ---------- RENDERERS ----------
function renderStats() {
  $("#todayPill").textContent = todayLabel();

  const tasksTotal = state.tasks.length;
  const tasksDone = state.tasks.filter((t) => t.status === "Feito").length;
  const visitsTotal = state.visits.length;

  $("#statTasks").textContent = String(tasksTotal);
  $("#statDone").textContent = String(tasksDone);
  $("#statVisits").textContent = String(visitsTotal);
}

function taskMatchesFilters(task) {
  const q = ($("#searchTasks").value || "").trim().toLowerCase();
  const dia = $("#filterDia").value;
  const status = $("#filterStatus").value;

  const txt = `${task.empresa} ${task.titulo}`.toLowerCase();

  const okQ = !q || txt.includes(q);
  const okDia = dia === "Todos" || task.dia === dia;
  const okStatus = status === "Todos" || task.status === status;

  return okQ && okDia && okStatus;
}

function renderTasks() {
  const tbody = $("#tasksTbody");
  tbody.innerHTML = "";

  const filtered = state.tasks.filter(taskMatchesFilters);

  if (filtered.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="6" class="muted">Sem tarefas por aqui. Adicione acima 👆</td>`;
    tbody.appendChild(tr);
    return;
  }

  filtered.forEach((t) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(t.dia)}</td>
      <td>${escapeHtml(t.empresa)}</td>
      <td>${escapeHtml(t.titulo)}</td>
      <td>${renderPriority(t.prioridade)}</td>
      <td>${renderStatusPill(t.status)}</td>
      <td class="right">
        <button class="btn ghost" data-action="toggle" data-id="${t.id}">${t.status === "Feito" ? "Desfazer" : "Feito"}</button>
        <button class="btn danger" data-action="del" data-id="${t.id}">Excluir</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderVisits() {
  const tbody = $("#visitsTbody");
  tbody.innerHTML = "";

  if (state.visits.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5" class="muted">Sem visitas. Adicione uma visita acima 👆</td>`;
    tbody.appendChild(tr);
    return;
  }

  // ordena por data/hora
  const sorted = [...state.visits].sort((a, b) => {
    const da = new Date(`${a.data}T${a.hora || "00:00"}`).getTime();
    const db = new Date(`${b.data}T${b.hora || "00:00"}`).getTime();
    return da - db;
  });

  sorted.forEach((v) => {
    const when = `${formatDate(v.data)} ${v.hora ? "• " + v.hora : ""}`.trim();
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(when)}</td>
      <td>${escapeHtml(v.marca)}</td>
      <td>${escapeHtml(v.local)}</td>
      <td>${renderStatusPill(v.status)}</td>
      <td class="right">
        <button class="btn ghost" data-action="toggleVisit" data-id="${v.id}">${v.status === "Feito" ? "Desfazer" : "Feito"}</button>
        <button class="btn danger" data-action="delVisit" data-id="${v.id}">Excluir</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderServices() {
  const ul = $("#servicesList");
  ul.innerHTML = "";

  state.services.forEach((s) => {
    const li = document.createElement("li");
    li.className = "serviceItem";
    li.innerHTML = `
      <label class="serviceLabel">
        <input type="checkbox" ${s.done ? "checked" : ""} data-action="toggleService" data-text="${escapeHtmlAttr(s.text)}" />
        <span>${escapeHtml(s.text)}</span>
      </label>
      <button class="btn danger" data-action="delService" data-text="${escapeHtmlAttr(s.text)}">Excluir</button>
    `;
    ul.appendChild(li);
  });
}

function renderMotivation() {
  const q = pickRandom(quotes);
  $("#motivation").textContent = q;
  $("#bigQuote").textContent = `“${q}”`;
}

function renderVideos(targetId) {
  const grid = $(targetId);
  if (!grid) return;
  grid.innerHTML = "";

  const picks = pickUnique(humorVideoPool, 4);

  picks.forEach((id) => {
    const wrap = document.createElement("div");
    wrap.className = "videoCard";
    wrap.innerHTML = `
      <div class="videoFrame">
        <iframe
          src="https://www.youtube.com/embed/${id}"
          title="Vídeo de humor"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen></iframe>
      </div>
      <div class="videoMeta">
        <span class="pill">Humor</span>
        <span class="muted">Clique e assista</span>
      </div>
    `;
    grid.appendChild(wrap);
  });
}

// ---------- EVENTS: TASKS ----------
$("#taskForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const empresa = $("#empresa").value.trim();
  const titulo = $("#titulo").value.trim();
  const dia = $("#dia").value;
  const prioridade = $("#prioridade").value;

  if (!empresa || !titulo) {
    alert("Preencha Empresa e Tarefa.");
    return;
  }

  state.tasks.push({
    id: uid(),
    empresa,
    titulo,
    dia,
    prioridade,
    status: "Pendente",
    createdAt: Date.now(),
  });

  saveState();
  $("#empresa").value = "";
  $("#titulo").value = "";
  $("#prioridade").value = "Normal";

  renderAll();
});

$("#quickTaskForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const empresa = $("#qEmpresa").value.trim();
  const titulo = $("#qTitulo").value.trim();
  const dia = $("#qDia").value;

  if (!empresa || !titulo) {
    alert("Preencha Empresa e Tarefa.");
    return;
  }

  state.tasks.push({
    id: uid(),
    empresa,
    titulo,
    dia,
    prioridade: "Normal",
    status: "Pendente",
    createdAt: Date.now(),
  });

  saveState();
  $("#qEmpresa").value = "";
  $("#qTitulo").value = "";

  renderAll();
});

$("#tasksTbody").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === "del") {
    state.tasks = state.tasks.filter((t) => t.id !== id);
  }
  if (action === "toggle") {
    const t = state.tasks.find((x) => x.id === id);
    if (t) t.status = t.status === "Feito" ? "Pendente" : "Feito";
  }

  saveState();
  renderAll();
});

["input", "change"].forEach((evt) => {
  $("#searchTasks").addEventListener(evt, renderTasks);
  $("#filterDia").addEventListener(evt, renderTasks);
  $("#filterStatus").addEventListener(evt, renderTasks);
});

// ---------- EVENTS: VISITS ----------
$("#visitForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const marca = $("#marca").value.trim();
  const local = $("#local").value.trim();
  const data = $("#data").value;
  const hora = $("#hora").value;

  if (!marca || !local || !data) {
    alert("Preencha Marca, Local e Data.");
    return;
  }

  state.visits.push({
    id: uid(),
    marca,
    local,
    data,
    hora,
    status: "Pendente",
    createdAt: Date.now(),
  });

  saveState();
  $("#marca").value = "";
  $("#local").value = "";
  $("#data").value = "";
  $("#hora").value = "";

  renderAll();
});

$("#visitsTbody").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === "delVisit") {
    state.visits = state.visits.filter((v) => v.id !== id);
  }
  if (action === "toggleVisit") {
    const v = state.visits.find((x) => x.id === id);
    if (v) v.status = v.status === "Feito" ? "Pendente" : "Feito";
  }

  saveState();
  renderAll();
});

// ---------- EVENTS: SERVICES ----------
$("#serviceForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("#serviceInput").value.trim();
  if (!text) return;

  const exists = state.services.some((s) => s.text.toLowerCase() === text.toLowerCase());
  if (exists) {
    alert("Esse serviço já existe.");
    return;
  }

  state.services.unshift({ text, done: false });
  saveState();
  $("#serviceInput").value = "";
  renderServices();
});

$("#servicesList").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const action = btn.dataset.action;
  const text = btn.dataset.text;

  if (action === "delService") {
    state.services = state.services.filter((s) => s.text !== text);
    saveState();
    renderServices();
  }
});

$("#servicesList").addEventListener("change", (e) => {
  const cb = e.target.closest('input[type="checkbox"]');
  if (!cb) return;

  const action = cb.dataset.action;
  const text = cb.dataset.text;

  if (action === "toggleService") {
    const s = state.services.find((x) => x.text === text);
    if (s) s.done = cb.checked;
    saveState();
  }
});

// ---------- INSPIRATION ----------
$("#btnNewQuote").addEventListener("click", () => {
  renderMotivation();
});

$("#btnRefreshVideos").addEventListener("click", () => {
  renderVideos("#videoGrid");
  renderVideos("#videoGrid2");
});

// ---------- EXPORT / CLEAR ----------
$("#btnExport").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "planner-social-media.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("#btnClear").addEventListener("click", () => {
  const ok = confirm("Tem certeza? Isso apaga tarefas, visitas e serviços.");
  if (!ok) return;
  state = { tasks: [], visits: [], services: defaultServices };
  saveState();
  renderAll();
});

// ---------- HELPERS ----------
function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickUnique(arr, n) {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function formatDate(iso) {
  try {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("pt-BR");
  } catch {
    return iso;
  }
}

function renderPriority(p) {
  const map = {
    Alta: `<span class="pill" style="border-color:#ff4d6d;color:#ff9db0">Alta</span>`,
    Normal: `<span class="pill" style="border-color:#2b2b5c;color:#eaeaf0">Normal</span>`,
    Baixa: `<span class="pill" style="border-color:#2dd4bf;color:#7ff7ea">Baixa</span>`,
  };
  return map[p] || map["Normal"];
}

function renderStatusPill(s) {
  if (s === "Feito") return `<span class="pill" style="border-color:#2dd4bf;color:#7ff7ea">Feito</span>`;
  return `<span class="pill" style="border-color:#7c4dff;color:#cbb8ff">Pendente</span>`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function escapeHtmlAttr(str){ return escapeHtml(str); }

// ---------- RENDER ALL ----------
function renderAll() {
  renderStats();
  renderTasks();
  renderVisits();
  renderServices();
}

// ---------- INIT ----------
(function init() {
  // estilos extra para lista serviços e cards de vídeo (injetado para manter tudo simples)
  const extra = document.createElement("style");
  extra.textContent = `
    .checklist{list-style:none;display:flex;flex-direction:column;gap:10px;margin-top:10px}
    .serviceItem{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#0f0f22;border:1px solid #1f1f35;border-radius:14px;padding:10px}
    .serviceLabel{display:flex;align-items:center;gap:10px}
    .serviceLabel input{transform:scale(1.15)}
    .routineModel{display:grid;gap:10px;margin-top:10px}
    .modelDay{background:#0f0f22;border:1px solid #1f1f35;border-radius:14px;padding:12px}
    .modelDay h3{margin-bottom:6px}
    .quoteBox{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#0f0f22;border:1px solid #1f1f35;border-radius:16px;padding:14px}
    .quote{font-size:18px;line-height:1.3}
    .sectionTitle{margin-top:8px;margin-bottom:8px}
    .videoCard{background:#0f0f22;border:1px solid #1f1f35;border-radius:16px;overflow:hidden}
    .videoFrame{position:relative;padding-top:56.25%}
    .videoFrame iframe{position:absolute;inset:0;width:100%;height:100%}
    .videoMeta{display:flex;justify-content:space-between;align-items:center;padding:10px 12px}
    .rowBetween{display:flex;justify-content:space-between;align-items:center;gap:10px}
  `;
  document.head.appendChild(extra);

  renderMotivation();
  renderVideos("#videoGrid");
  renderVideos("#videoGrid2");
  renderAll();
})();
