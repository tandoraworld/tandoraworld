// Small, dependency-free helper that adds a personal, remembered collapse/expand
// toggle to a "section" of UI (a player-sheet card or a bestiary stat-block section).
//
// The collapsed/expanded state is per-user (keyed by whatever id `getUserId()`
// returns) and stored in localStorage, so it's a private display preference —
// nothing is synced to Supabase or visible to anyone else at the table.

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";
}

export function createSectionCollapser({ storageKey, getUserId }) {
  let collapsedKeys = new Set();
  const attached = new Map();
  let loaded = false;

  function stateStorageKey() {
    return `${storageKey}:${getUserId?.() || "signed-out"}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(stateStorageKey());
      collapsedKeys = new Set(raw ? JSON.parse(raw) : []);
    } catch {
      collapsedKeys = new Set();
    }
    loaded = true;
  }

  function persist() {
    try {
      localStorage.setItem(stateStorageKey(), JSON.stringify([...collapsedKeys]));
    } catch {
      // The toggle still works for this session even if storage is unavailable.
    }
  }

  function ensureLoaded() {
    if (!loaded) load();
  }

  // Adds a collapse/expand button into `headingEl` and hides/shows every direct
  // child of `containerEl` other than `headingEl` itself when toggled. Safe to
  // call more than once for the same headingEl (a repeat call is a no-op).
  function attach(containerEl, headingEl, { key, label } = {}) {
    if (!containerEl || !headingEl) return;
    ensureLoaded();
    if (headingEl.querySelector(":scope > .section-collapse-toggle")) return;

    const sectionKey = key || slugify(label || headingEl.querySelector("h2, h3")?.textContent);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-collapse-toggle";

    const bodyNodes = () => [...containerEl.children].filter((child) => child !== headingEl);

    function applyState() {
      const isCollapsed = collapsedKeys.has(sectionKey);
      containerEl.classList.toggle("section-collapsed", isCollapsed);
      for (const node of bodyNodes()) node.hidden = isCollapsed;
      button.setAttribute("aria-expanded", String(!isCollapsed));
      button.setAttribute("aria-label", isCollapsed ? "Expand section" : "Collapse section");
      button.textContent = isCollapsed ? "▸" : "▾";
    }

    button.addEventListener("click", () => {
      if (collapsedKeys.has(sectionKey)) collapsedKeys.delete(sectionKey);
      else collapsedKeys.add(sectionKey);
      persist();
      applyState();
    });

    headingEl.append(button);
    attached.set(sectionKey, applyState);
    applyState();
  }

  function setCollapsed(key, collapsed) {
    ensureLoaded();
    if (collapsed) collapsedKeys.add(key);
    else collapsedKeys.delete(key);
    persist();
    attached.get(key)?.();
  }

  function isCollapsed(key) {
    ensureLoaded();
    return collapsedKeys.has(key);
  }

  // Re-reads persisted state (e.g. after a different user signs in on the same
  // device) so the next `attach` calls reflect the right person's preferences.
  function reload() {
    load();
  }

  return { attach, reload, setCollapsed, isCollapsed };
}
