import {
  decodeCompactCatalog,
  filterRecords,
  toCsv,
} from "../lib/hemeroteca.js";

const PAGE_SIZE = 60;
const FALLBACK_DELAY_MS = 3000;
const numFmt = new Intl.NumberFormat("es-BO");

const state = {
  records: [],
  byId: new Map(),
  filters: {
    query: "",
    periodico: "",
    year: "",
    status: "available",
  },
  page: 1,
  contrastMode: false,
  activeSlot: "A",
  slots: {
    A: { recordId: null, fallbackOnly: false, tryOriginal: false, renderedKey: "" },
    B: { recordId: null, fallbackOnly: false, tryOriginal: false, renderedKey: "" },
  },
  timers: { A: null, B: null },
};

const els = {
  timelineTrack: document.getElementById("timeline-track"),
  timelineReadout: document.getElementById("timeline-readout"),
  timelineReset: document.getElementById("timeline-reset"),
  filterQuery: document.getElementById("filter-query"),
  filterPaper: document.getElementById("filter-paper"),
  filterStatusGroup: document.getElementById("filter-status-group"),
  contrastToggleGroup: document.getElementById("contrast-toggle-group"),
  filterClear: document.getElementById("filter-clear"),
  filterCount: document.getElementById("filter-count"),
  sidebarList: document.getElementById("sidebar-list"),
  sidebarPagination: document.getElementById("sidebar-pagination"),
  viewerStage: document.getElementById("viewer-stage"),
  paneA: document.getElementById("pane-a"),
  paneB: document.getElementById("pane-b"),
  paneBarA: document.getElementById("pane-bar-a"),
  paneBarB: document.getElementById("pane-bar-b"),
  paneBodyA: document.getElementById("pane-body-a"),
  paneBodyB: document.getElementById("pane-body-b"),
  openPendingDialog: document.getElementById("open-pending-dialog"),
  closePendingDialog: document.getElementById("close-pending-dialog"),
  pendingDialog: document.getElementById("pending-dialog"),
  dialogSummaryTbody: document.getElementById("dialog-summary-tbody"),
  exportPendingCsv: document.getElementById("export-pending-csv"),
};

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(url) {
  const clean = String(url || "").trim();
  return /^https?:\/\//i.test(clean) ? clean : "";
}

function fmt(n) {
  return numFmt.format(Number(n) || 0);
}

function debounce(fn, delay = 150) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function pdfInlineBlockedByBrowser() {
  return typeof navigator !== "undefined" && navigator.pdfViewerEnabled === false;
}

function getFilteredRecords() {
  return filterRecords(state.records, state.filters);
}

function updateTimelineUi(hoverBtn = null) {
  const buttons = els.timelineTrack.querySelectorAll(".year-bar-btn");
  for (const btn of buttons) {
    btn.classList.toggle("active", btn.dataset.year === state.filters.year);
  }
  els.timelineReset.hidden = !state.filters.year;

  const targetBtn =
    hoverBtn ||
    (state.filters.year
      ? els.timelineTrack.querySelector(`.year-bar-btn[data-year="${CSS.escape(state.filters.year)}"]`)
      : null);

  if (targetBtn) {
    const yr = targetBtn.dataset.year;
    const av = fmt(targetBtn.dataset.available);
    const pe = fmt(targetBtn.dataset.pending);
    els.timelineReadout.innerHTML = `<strong>${esc(yr)}</strong> · ${av} Archive · ${pe} pend.`;
  } else {
    els.timelineReadout.innerHTML = `<strong>Todos los años</strong> · ${fmt(state.records.length)} ejemplares`;
  }
}

function renderSidebar() {
  const filtered = getFilteredRecords();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;

  els.filterCount.textContent = `${fmt(filtered.length)} resultados`;

  const slice = filtered.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
  if (slice.length === 0) {
    if (state.filters.status === "available") {
      const pendingMatches = filterRecords(state.records, {
        ...state.filters,
        status: "pending",
      }).length;
      if (pendingMatches > 0) {
        els.sidebarList.innerHTML = `
          <div class="empty-list">
            <span>No hay ejemplares en Web Archive para este filtro.</span>
            <button type="button" class="btn btn-ink" data-show-pending>
              Ver ${fmt(pendingMatches)} pendientes
            </button>
          </div>
        `;
      } else {
        els.sidebarList.innerHTML =
          '<div class="empty-list">Sin ejemplares para los filtros actuales.</div>';
      }
    } else {
      els.sidebarList.innerHTML =
        '<div class="empty-list">Sin ejemplares para los filtros actuales.</div>';
    }
  } else {
    const idA = state.slots.A.recordId;
    const idB = state.contrastMode ? state.slots.B.recordId : null;

    els.sidebarList.innerHTML = slice
      .map((r) => {
        const clsA = r.id === idA ? " in-slot-a" : "";
        const clsB = r.id === idB ? " in-slot-b" : "";
        const numLabel = r.numero ? `N.º ${esc(r.numero)}` : "S/N";
        const statusTag = r.available
          ? '<span class="tag avail">Archive</span>'
          : '<span class="tag pend">Pendiente</span>';

        const assignControls = state.contrastMode
          ? `<div class="slot-assign">
               <button type="button" class="slot-chip${r.id === idA ? " active-a" : ""}" data-assign-slot="A" data-id="${r.id}" title="Abrir en Visor A">A</button>
               <button type="button" class="slot-chip${r.id === idB ? " active-b" : ""}" data-assign-slot="B" data-id="${r.id}" title="Abrir en Visor B">B</button>
             </div>`
          : `<button type="button" class="slot-chip" data-assign-slot="B" data-id="${r.id}" title="Contrastar en Visor B">+B</button>`;

        return `
          <div class="list-item${clsA}${clsB}" data-id="${r.id}" role="button" tabindex="0">
            <div class="item-main">
              <div class="item-paper">${esc(r.periodico)}</div>
              <div class="item-sub">
                <span>${esc(r.fecha || (r.calendarYear ? String(r.calendarYear) : "Sin fecha"))}</span>
                <span>·</span>
                <span class="mono">${numLabel}</span>
              </div>
            </div>
            <div class="item-side">
              ${statusTag}
              ${assignControls}
            </div>
          </div>
        `;
      })
      .join("");
  }

  if (filtered.length === 0) {
    els.sidebarPagination.innerHTML = "";
    return;
  }

  const start = (state.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(filtered.length, state.page * PAGE_SIZE);
  els.sidebarPagination.innerHTML = `
    <span>${fmt(start)}–${fmt(end)} / ${fmt(filtered.length)}</span>
    <div>
      <button type="button" class="btn btn-xs" data-page="prev" ${state.page <= 1 ? "disabled" : ""}>‹</button>
      <span>${state.page}/${totalPages}</span>
      <button type="button" class="btn btn-xs" data-page="next" ${state.page >= totalPages ? "disabled" : ""}>›</button>
    </div>
  `;
}

function clearSlotTimer(slotName) {
  if (state.timers[slotName]) {
    clearTimeout(state.timers[slotName]);
    state.timers[slotName] = null;
  }
}

function buildFallbackNotice(record, mode) {
  if (!record) {
    return `
      <div class="notice-card">
        <div class="notice-kicker">Avisario Hemerográfico</div>
        <h3>Selecciona un ejemplar del listado</h3>
        <p>Presiona cualquier registro del panel izquierdo para abrirlo en este visor.</p>
      </div>
    `;
  }

  const origUrl = safeUrl(record.pdfUrl);
  const archiveUrl = safeUrl(record.waybackUrl);
  const directPdfUrl = safeUrl(record.waybackPdfUrl);

  if (!record.available) {
    const searchUrl = origUrl ? `https://web.archive.org/web/*/${encodeURI(origUrl)}` : "";
    const saveUrl = origUrl ? `https://web.archive.org/save/${encodeURI(origUrl)}` : "";

    if (mode === "loading-orig") {
      return `
        <div class="notice-card">
          <div class="loader-wrap" role="status" aria-live="polite">
            <span class="loader-ring" aria-hidden="true"></span>
            <span class="loader-label">Intentando cargar PDF original…</span>
          </div>
          <h3>${esc(record.periodico)}</h3>
          <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
        </div>
      `;
    }

    if (mode === "delayed-orig") {
      return `
        <div class="notice-card">
          <div class="loader-wrap" role="status" aria-live="polite">
            <span class="loader-ring is-sm" aria-hidden="true"></span>
            <span class="loader-label">El sitio original tarda en responder…</span>
          </div>
          <h3>${esc(record.periodico)}</h3>
          <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
          <div class="notice-actions">
            ${
              origUrl
                ? `<a class="btn btn-ink btn-archive-center" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer">Abrir PDF original</a>`
                : ""
            }
            ${
              searchUrl
                ? `<a class="btn" href="${esc(searchUrl)}" target="_blank" rel="noopener noreferrer">Buscar en Archive</a>`
                : ""
            }
            ${
              saveUrl
                ? `<a class="btn" href="${esc(saveUrl)}" target="_blank" rel="noopener noreferrer">Guardar en Archive</a>`
                : ""
            }
          </div>
        </div>
      `;
    }

    return `
      <div class="notice-card">
        <div class="notice-kicker">Sin copia en Web Archive</div>
        <h3>${esc(record.periodico)}</h3>
        <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
        <div class="notice-actions">
          ${
            origUrl
              ? `<a class="btn btn-ink btn-archive-center" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer">Abrir PDF original</a>`
              : ""
          }
          ${
            origUrl && !pdfInlineBlockedByBrowser()
              ? '<button type="button" class="btn" data-try-original>Intentar ver original</button>'
              : ""
          }
          ${
            searchUrl
              ? `<a class="btn" href="${esc(searchUrl)}" target="_blank" rel="noopener noreferrer">Buscar en Archive</a>`
              : ""
          }
          ${
            saveUrl
              ? `<a class="btn" href="${esc(saveUrl)}" target="_blank" rel="noopener noreferrer">Guardar en Archive</a>`
              : ""
          }
        </div>
      </div>
    `;
  }

  if (mode === "loading") {
    return `
      <div class="notice-card">
        <div class="loader-wrap" role="status" aria-live="polite">
          <span class="loader-ring" aria-hidden="true"></span>
          <span class="loader-label">Cargando ejemplar desde Web Archive…</span>
        </div>
        <h3>${esc(record.periodico)}</h3>
        <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
      </div>
    `;
  }

  if (mode === "delayed") {
    return `
      <div class="notice-card">
        <div class="loader-wrap" role="status" aria-live="polite">
          <span class="loader-ring is-sm" aria-hidden="true"></span>
          <span class="loader-label">El visor está tardando en responder…</span>
        </div>
        <h3>${esc(record.periodico)}</h3>
        <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
        <div class="notice-actions">
          ${
            archiveUrl
              ? `<a class="btn btn-ink btn-archive-center" href="${esc(archiveUrl)}" target="_blank" rel="noopener noreferrer">Abrir en Archive</a>`
              : ""
          }
          ${
            directPdfUrl
              ? `<a class="btn" href="${esc(directPdfUrl)}" target="_blank" rel="noopener noreferrer">PDF directo</a>`
              : ""
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="notice-card">
      <div class="notice-kicker">Visor incrustado no disponible</div>
      <h3>${esc(record.periodico)}</h3>
      <p>${esc(record.fecha || "Sin fecha")} ${record.numero ? `· N.º ${esc(record.numero)}` : ""}</p>
      <div class="notice-actions">
        ${
          archiveUrl
            ? `<a class="btn btn-ink btn-archive-center" href="${esc(archiveUrl)}" target="_blank" rel="noopener noreferrer">Abrir en Archive</a>`
            : ""
        }
        ${
          directPdfUrl
            ? `<a class="btn" href="${esc(directPdfUrl)}" target="_blank" rel="noopener noreferrer">PDF directo</a>`
            : ""
        }
        <button type="button" class="btn" data-try-iframe>Intentar visor</button>
      </div>
    </div>
  `;
}

function renderSlot(slotName) {
  const slot = state.slots[slotName];
  const barEl = slotName === "A" ? els.paneBarA : els.paneBarB;
  const bodyEl = slotName === "A" ? els.paneBodyA : els.paneBodyB;
  const record = slot.recordId ? state.byId.get(slot.recordId) || null : null;

  const isTarget = state.contrastMode && state.activeSlot === slotName;
  barEl.classList.toggle("is-active-target", isTarget);

  const origUrl = record ? safeUrl(record.pdfUrl) : "";
  const archiveUrl = record ? safeUrl(record.waybackUrl) : "";
  const directPdfUrl = record ? safeUrl(record.waybackPdfUrl) : "";
  const searchArchiveUrl = origUrl ? `https://web.archive.org/web/*/${encodeURI(origUrl)}` : "";
  const saveArchiveUrl = origUrl ? `https://web.archive.org/save/${encodeURI(origUrl)}` : "";

  const canFrameAvailable = Boolean(record?.available && directPdfUrl && !pdfInlineBlockedByBrowser());
  const canFramePendingOrig = Boolean(record && !record.available && slot.tryOriginal && origUrl && !pdfInlineBlockedByBrowser());
  const showIframe = (canFrameAvailable || canFramePendingOrig) && !slot.fallbackOnly;
  const iframeSrc = record?.available ? directPdfUrl : origUrl;

  barEl.innerHTML = `
    <button type="button" class="pane-id-btn${isTarget || !state.contrastMode ? " is-active" : ""}" data-focus-slot="${slotName}">
      Visor ${slotName}
    </button>
    <div class="pane-meta">
      <span class="pane-title">${esc(record ? record.periodico : "Sin selección")}</span>
      <span class="pane-date">${esc(record ? `${record.fecha || "Sin fecha"}${record.numero ? ` · N.º ${record.numero}` : ""}` : "")}</span>
    </div>
    <div class="pane-actions">
      ${
        showIframe
          ? `<button type="button" class="btn btn-xs" data-force-fallback="${slotName}">¿No carga?</button>`
          : ""
      }
      ${
        record?.available
          ? `
            ${archiveUrl ? `<a class="btn btn-xs btn-ink" href="${esc(archiveUrl)}" target="_blank" rel="noopener noreferrer">Abrir en Archive</a>` : ""}
            ${directPdfUrl ? `<a class="btn btn-xs" href="${esc(directPdfUrl)}" target="_blank" rel="noopener noreferrer">PDF</a>` : ""}
          `
          : record
            ? `
              ${origUrl ? `<a class="btn btn-xs btn-ink" href="${esc(origUrl)}" target="_blank" rel="noopener noreferrer">Original</a>` : ""}
              ${searchArchiveUrl ? `<a class="btn btn-xs" href="${esc(searchArchiveUrl)}" target="_blank" rel="noopener noreferrer">Buscar en Archive</a>` : ""}
              ${saveArchiveUrl ? `<a class="btn btn-xs" href="${esc(saveArchiveUrl)}" target="_blank" rel="noopener noreferrer">Archivar</a>` : ""}
            `
            : ""
      }
      ${
        state.contrastMode && slotName === "B"
          ? '<button type="button" class="btn btn-xs" data-swap-slots title="Intercambiar A y B">⇄</button><button type="button" class="btn btn-xs" data-close-contrast title="Cerrar Visor B">×</button>'
          : ""
      }
    </div>
  `;

  const desiredKey = `${record ? record.id : "none"}|${showIframe ? (record?.available ? "if" : "orig-if") : "fb"}`;
  if (slot.renderedKey === desiredKey) {
    return;
  }

  clearSlotTimer(slotName);
  slot.renderedKey = desiredKey;

  if (!showIframe) {
    bodyEl.innerHTML = `<div class="viewer-fallback">${buildFallbackNotice(record, "blocked")}</div>`;
    bodyEl.querySelector("[data-try-iframe]")?.addEventListener("click", () => {
      slot.fallbackOnly = false;
      slot.renderedKey = "";
      renderSlot(slotName);
    });
    bodyEl.querySelector("[data-try-original]")?.addEventListener("click", () => {
      slot.tryOriginal = true;
      slot.fallbackOnly = false;
      slot.renderedKey = "";
      renderSlot(slotName);
    });
    return;
  }

  const loadingMode = record.available ? "loading" : "loading-orig";
  const delayedMode = record.available ? "delayed" : "delayed-orig";

  bodyEl.innerHTML = `
    <iframe class="pdf-iframe" title="Visor ${slotName}: ${esc(record.periodico)}" src="${esc(iframeSrc)}"></iframe>
    <div class="viewer-fallback">${buildFallbackNotice(record, loadingMode)}</div>
  `;

  const iframe = bodyEl.querySelector("iframe.pdf-iframe");
  const overlay = bodyEl.querySelector(".viewer-fallback");

  iframe.addEventListener("load", () => {
    clearSlotTimer(slotName);
    if (overlay) overlay.hidden = true;
  });

  iframe.addEventListener("error", () => {
    clearSlotTimer(slotName);
    slot.fallbackOnly = true;
    slot.renderedKey = "";
    renderSlot(slotName);
  });

  state.timers[slotName] = setTimeout(() => {
    if (overlay && !overlay.hidden) {
      overlay.innerHTML = buildFallbackNotice(record, delayedMode);
    }
  }, FALLBACK_DELAY_MS);
}

function renderViewers() {
  els.viewerStage.classList.toggle("is-contrast", state.contrastMode);
  els.paneB.hidden = !state.contrastMode;

  const contrastButtons = els.contrastToggleGroup.querySelectorAll(".seg-btn");
  for (const btn of contrastButtons) {
    const mode = btn.dataset.contrast === "2";
    btn.classList.toggle("active", mode === state.contrastMode);
  }

  renderSlot("A");
  if (state.contrastMode) {
    renderSlot("B");
  }
}

function openRecordInSlot(recordId, slotName) {
  const slot = state.slots[slotName];
  slot.recordId = recordId;
  slot.fallbackOnly = false;
  slot.tryOriginal = false;
  slot.renderedKey = "";
  state.activeSlot = slotName;
  renderSidebar();
  renderViewers();
}

function syncStatusButtons() {
  const buttons = els.filterStatusGroup.querySelectorAll(".seg-btn");
  for (const btn of buttons) {
    btn.classList.toggle("active", btn.dataset.status === state.filters.status);
  }
}

function bindEvents() {
  // Timeline
  els.timelineTrack.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".year-bar-btn[data-year]");
    if (!btn) return;
    const yr = btn.dataset.year;
    state.filters.year = state.filters.year === yr ? "" : yr;
    state.page = 1;
    updateTimelineUi();
    renderSidebar();
  });

  els.timelineTrack.addEventListener("mouseover", (ev) => {
    const btn = ev.target.closest(".year-bar-btn[data-year]");
    if (btn) updateTimelineUi(btn);
  });

  els.timelineTrack.addEventListener("mouseleave", () => {
    updateTimelineUi();
  });

  els.timelineReset.addEventListener("click", () => {
    state.filters.year = "";
    state.page = 1;
    updateTimelineUi();
    renderSidebar();
  });

  // Filters
  els.filterQuery.addEventListener(
    "input",
    debounce((ev) => {
      state.filters.query = ev.target.value;
      state.page = 1;
      renderSidebar();
    }),
  );

  els.filterPaper.addEventListener("change", (ev) => {
    state.filters.periodico = ev.target.value;
    state.page = 1;
    renderSidebar();
  });

  els.filterStatusGroup.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".seg-btn[data-status]");
    if (!btn) return;
    state.filters.status = btn.dataset.status;
    state.page = 1;
    syncStatusButtons();
    renderSidebar();
  });

  els.contrastToggleGroup.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".seg-btn[data-contrast]");
    if (!btn) return;
    const enable = btn.dataset.contrast === "2";
    state.contrastMode = enable;
    if (enable && !state.slots.B.recordId) {
      const nextAvail = getFilteredRecords().find((r) => r.id !== state.slots.A.recordId) ||
        state.records.find((r) => r.available && r.id !== state.slots.A.recordId);
      if (nextAvail) {
        state.slots.B.recordId = nextAvail.id;
        state.slots.B.fallbackOnly = false;
        state.slots.B.renderedKey = "";
      }
      state.activeSlot = "B";
    } else if (!enable) {
      state.activeSlot = "A";
    }
    renderSidebar();
    renderViewers();
  });

  els.filterClear.addEventListener("click", () => {
    state.filters = { query: "", periodico: "", year: "", status: "available" };
    state.page = 1;
    els.filterQuery.value = "";
    els.filterPaper.value = "";
    syncStatusButtons();
    updateTimelineUi();
    renderSidebar();
  });

  // Sidebar interactions
  els.sidebarList.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-show-pending]")) {
      state.filters.status = "pending";
      state.page = 1;
      syncStatusButtons();
      renderSidebar();
      return;
    }

    const assignBtn = ev.target.closest("[data-assign-slot]");
    if (assignBtn) {
      ev.stopPropagation();
      const targetSlot = assignBtn.dataset.assignSlot;
      const recordId = Number(assignBtn.dataset.id);
      if (targetSlot === "B" && !state.contrastMode) {
        state.contrastMode = true;
      }
      openRecordInSlot(recordId, targetSlot);
      return;
    }

    const row = ev.target.closest(".list-item[data-id]");
    if (!row) return;
    openRecordInSlot(Number(row.dataset.id), state.contrastMode ? state.activeSlot : "A");
  });

  els.sidebarList.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const row = ev.target.closest(".list-item[data-id]");
    if (!row) return;
    ev.preventDefault();
    openRecordInSlot(Number(row.dataset.id), state.contrastMode ? state.activeSlot : "A");
  });

  els.sidebarPagination.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-page]");
    if (!btn) return;
    const totalPages = Math.max(1, Math.ceil(getFilteredRecords().length / PAGE_SIZE));
    if (btn.dataset.page === "prev" && state.page > 1) {
      state.page -= 1;
      renderSidebar();
    } else if (btn.dataset.page === "next" && state.page < totalPages) {
      state.page += 1;
      renderSidebar();
    }
  });

  // Viewer bars (focus slot, force fallback, swap, close contrast)
  els.viewerStage.addEventListener("click", (ev) => {
    const focusBtn = ev.target.closest("[data-focus-slot]");
    if (focusBtn) {
      state.activeSlot = focusBtn.dataset.focusSlot;
      renderViewers();
      return;
    }

    const forceBtn = ev.target.closest("[data-force-fallback]");
    if (forceBtn) {
      const slotName = forceBtn.dataset.forceFallback;
      state.slots[slotName].fallbackOnly = true;
      state.slots[slotName].renderedKey = "";
      renderSlot(slotName);
      return;
    }

    if (ev.target.closest("[data-swap-slots]")) {
      const prevA = { ...state.slots.A };
      state.slots.A = { ...state.slots.B, renderedKey: "" };
      state.slots.B = { ...prevA, renderedKey: "" };
      renderSidebar();
      renderViewers();
      return;
    }

    if (ev.target.closest("[data-close-contrast]")) {
      state.contrastMode = false;
      state.activeSlot = "A";
      renderSidebar();
      renderViewers();
    }
  });

  // Balance de Pendientes dialog
  els.openPendingDialog.addEventListener("click", () => {
    els.pendingDialog.showModal();
  });

  els.closePendingDialog.addEventListener("click", () => {
    els.pendingDialog.close();
  });

  els.pendingDialog.addEventListener("click", (ev) => {
    if (ev.target === els.pendingDialog) {
      els.pendingDialog.close();
    }
  });

  els.dialogSummaryTbody.addEventListener("click", (ev) => {
    const row = ev.target.closest("tr[data-ledger-paper]");
    if (!row) return;
    const paper = row.dataset.ledgerPaper;
    const hasPending = row.dataset.hasPending === "1";
    state.filters.periodico = paper;
    state.filters.status = hasPending ? "pending" : "available";
    state.page = 1;
    els.filterPaper.value = paper;
    syncStatusButtons();
    renderSidebar();
    els.pendingDialog.close();
  });

  els.exportPendingCsv.addEventListener("click", () => {
    const pendingRows = filterRecords(state.records, {
      status: "pending",
      periodico: state.filters.periodico,
      year: state.filters.year,
      query: state.filters.query,
    });
    const csvContent = toCsv(pendingRows);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pendientes_webarchive.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });
}

async function init() {
  bindEvents();
  const rawBase = import.meta.env.BASE_URL || "/";
  const baseUrl = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
  const catalogUrl = `${baseUrl}catalog.json`;
  try {
    const resp = await fetch(catalogUrl);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const payload = await resp.json();
    state.records = decodeCompactCatalog(payload);
    state.byId = new Map(state.records.map((r) => [r.id, r]));

    const firstAvail = state.records.find((r) => r.available);
    if (firstAvail) {
      state.slots.A.recordId = firstAvail.id;
    }

    updateTimelineUi();
    renderSidebar();
    renderViewers();
  } catch (err) {
    els.filterCount.textContent = "Error cargando índice";
    els.sidebarList.innerHTML = `<div class="empty-list">No se pudo cargar ${esc(catalogUrl)} (${esc(err.message)}).</div>`;
  }
}

init();
