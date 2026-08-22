import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";

const config = window.__TANDORA_PORTAL_CONFIG__ || {};
const views = ["loading-view", "setup-view", "login-view", "recovery-view", "portal-view"];
const $ = (id) => document.getElementById(id);

const elements = {
  connection: $("connection-state"),
  signOut: $("sign-out-button"),
  loginForm: $("login-form"),
  loginEmail: $("login-email"),
  loginPassword: $("login-password"),
  loginButton: $("login-button"),
  loginError: $("login-error"),
  resetButton: $("reset-button"),
  recoveryForm: $("recovery-form"),
  recoveryPassword: $("recovery-password"),
  recoveryError: $("recovery-error"),
  roleBadge: $("role-badge"),
  welcomeName: $("welcome-name"),
  saveState: $("save-state"),
  saveButton: $("save-button"),
  dmPanel: $("dm-panel"),
  rosterList: $("roster-list"),
  rosterCount: $("roster-count"),
  emptySheet: $("empty-sheet"),
  sheetForm: $("sheet-form"),
  monogram: $("character-monogram"),
  hpCurrent: $("hp-current-display"),
  hpMax: $("hp-max-display"),
  healthFill: $("health-fill"),
  hpAmount: $("hp-amount"),
  conditions: $("conditions"),
  conditionChips: $("condition-chips"),
  toast: $("toast"),
};

let supabase;
let currentUser;
let currentProfile;
let activeRecord;
let sheetState;
let dirty = false;
let saving = false;
let editRevision = 0;
let saveTimer;
let toastTimer;
let realtimeChannel;
let routeRevision = 0;

function defaultSheet(playerName = "") {
  return {
    identity: {
      name: "New Adventurer",
      player: playerName,
      campaign: "Secrets of the Time Accord",
      ancestry: "",
      className: "",
      subclass: "",
      level: 1,
    },
    vitals: {
      armorClass: 10,
      currentHp: 10,
      maxHp: 10,
      tempHp: 0,
      speed: 30,
      initiative: 0,
      passivePerception: 10,
      proficiencyBonus: 2,
    },
    abilities: {
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    },
    deathSaves: { successes: 0, failures: 0 },
    conditions: [],
    spellSlots: Array.from({ length: 9 }, (_, index) => ({ level: index + 1, used: 0, max: 0 })),
    inventory: [],
    features: [],
    notes: "",
  };
}

function mergeObject(base, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return base;
  for (const [key, value] of Object.entries(incoming)) {
    if (Array.isArray(value)) base[key] = structuredClone(value);
    else if (value && typeof value === "object") base[key] = mergeObject(base[key] || {}, value);
    else base[key] = value;
  }
  return base;
}

function normalizeSheet(data, playerName = "") {
  const normalized = mergeObject(defaultSheet(playerName), data || {});
  normalized.conditions = Array.isArray(normalized.conditions) ? normalized.conditions : [];
  normalized.inventory = Array.isArray(normalized.inventory) ? normalized.inventory : [];
  normalized.features = Array.isArray(normalized.features) ? normalized.features : [];
  const existingSlots = Array.isArray(normalized.spellSlots) ? normalized.spellSlots : [];
  normalized.spellSlots = Array.from({ length: 9 }, (_, index) => ({
    level: index + 1,
    used: Number(existingSlots[index]?.used) || 0,
    max: Number(existingSlots[index]?.max) || 0,
  }));
  return normalized;
}

function showView(id) {
  for (const viewId of views) $(viewId).hidden = viewId !== id;
}

function setConnection(label, online = true) {
  elements.connection.textContent = label;
  elements.connection.style.opacity = online ? "1" : "0.65";
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function notify(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  toastTimer = setTimeout(() => { elements.toast.hidden = true; }, 3800);
}

function friendlyError(error) {
  const message = error?.message || "Something went wrong.";
  if (/invalid login credentials/i.test(message)) return "That email and password do not match.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email before signing in.";
  if (/failed to fetch/i.test(message)) return "The portal could not reach its secure data service. Check your connection and try again.";
  return message;
}

function getPath(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}

function setPath(object, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  let target = object;
  for (const key of keys) {
    if (target[key] === undefined || target[key] === null) target[key] = /^\d+$/.test(key) ? [] : {};
    target = target[key];
  }
  target[last] = value;
}

function markDirty() {
  if (!activeRecord) return;
  dirty = true;
  editRevision += 1;
  setSaveState("Unsaved changes", "saving");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveSheet, 850);
}

function setSaveState(message, state = "saved") {
  elements.saveState.textContent = message;
  elements.saveState.dataset.state = state;
}

function controlValue(control) {
  if (control.type === "number") return control.value === "" ? null : Number(control.value);
  return control.value;
}

function hydrateSheet() {
  for (const control of elements.sheetForm.querySelectorAll("[data-field]")) {
    const value = getPath(sheetState, control.dataset.field);
    control.value = value ?? "";
  }
  for (const control of elements.sheetForm.querySelectorAll("[data-list-field]")) {
    control.value = (getPath(sheetState, control.dataset.listField) || []).join(", ");
  }
  for (const control of elements.sheetForm.querySelectorAll("[data-lines-field]")) {
    control.value = (getPath(sheetState, control.dataset.linesField) || []).join("\n");
  }
  renderDerivedValues();
}

function renderDerivedValues() {
  const current = Math.max(0, Number(sheetState?.vitals?.currentHp) || 0);
  const maximum = Math.max(1, Number(sheetState?.vitals?.maxHp) || 1);
  elements.hpCurrent.textContent = current;
  elements.hpMax.textContent = maximum;
  elements.healthFill.style.width = `${Math.min(100, (current / maximum) * 100)}%`;

  const name = sheetState?.identity?.name?.trim() || "?";
  elements.monogram.textContent = name.slice(0, 1).toUpperCase();

  for (const output of elements.sheetForm.querySelectorAll("[data-modifier]")) {
    const score = Number(getPath(sheetState, output.dataset.modifier)) || 10;
    const modifier = Math.floor((score - 10) / 2);
    output.textContent = modifier >= 0 ? `+${modifier}` : String(modifier);
  }

  elements.conditionChips.replaceChildren();
  for (const condition of sheetState.conditions || []) {
    const chip = document.createElement("span");
    chip.className = "condition-chip";
    chip.textContent = condition;
    elements.conditionChips.append(chip);
  }
  renderDeathPips("successes");
  renderDeathPips("failures");
}

function renderDeathPips(kind) {
  const container = document.querySelector(`[data-death-kind="${kind}"]`);
  const count = Math.min(3, Math.max(0, Number(sheetState?.deathSaves?.[kind]) || 0));
  container.replaceChildren();
  for (let index = 1; index <= 3; index += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `death-pip${index <= count ? " is-filled" : ""}`;
    button.setAttribute("aria-label", `${kind} ${index}`);
    button.setAttribute("aria-pressed", String(index <= count));
    button.addEventListener("click", () => {
      sheetState.deathSaves[kind] = count === index ? index - 1 : index;
      renderDeathPips(kind);
      markDirty();
    });
    container.append(button);
  }
}

async function loadRecord(record, announce = false) {
  clearTimeout(saveTimer);
  if (dirty && activeRecord?.id !== record.id) {
    await saveSheet();
    if (dirty) {
      notify("Save the current sheet before switching characters.");
      return;
    }
  }
  activeRecord = record;
  sheetState = normalizeSheet(record.data, record.player_name || "");
  dirty = false;
  elements.emptySheet.hidden = true;
  elements.sheetForm.hidden = false;
  hydrateSheet();
  setSaveState("All changes saved");
  subscribeToSheet(record.id);
  renderRosterSelection();
  if (announce) notify(`Viewing ${sheetState.identity.name}.`);
}

function clearSheet() {
  activeRecord = null;
  sheetState = null;
  dirty = false;
  elements.sheetForm.hidden = true;
  elements.emptySheet.hidden = false;
  setSaveState("No sheet selected");
  unsubscribeRealtime();
}

async function saveSheet() {
  clearTimeout(saveTimer);
  if (!dirty || !activeRecord || saving) return;
  saving = true;
  const savingRevision = editRevision;
  elements.saveButton.disabled = true;
  setSaveState("Saving…", "saving");

  const { data, error } = await supabase
    .from("character_sheets")
    .update({
      character_name: sheetState.identity.name || "Unnamed adventurer",
      data: sheetState,
      updated_by: currentUser.id,
    })
    .eq("id", activeRecord.id)
    .select("id, owner_id, player_name, character_name, data, updated_at, updated_by")
    .single();

  saving = false;
  elements.saveButton.disabled = false;
  if (error) {
    setSaveState("Save failed — try again", "error");
    notify(friendlyError(error));
    return;
  }

  activeRecord = data;
  const rosterIndex = rosterSheets.findIndex((record) => record.id === data.id);
  if (rosterIndex >= 0) rosterSheets[rosterIndex] = data;
  if (editRevision === savingRevision) {
    dirty = false;
    setSaveState(`Saved ${new Date(data.updated_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
  } else {
    setSaveState("New changes pending", "saving");
    saveTimer = setTimeout(saveSheet, 500);
  }
  renderRosterSelection();
}

function unsubscribeRealtime() {
  if (realtimeChannel && supabase) supabase.removeChannel(realtimeChannel);
  realtimeChannel = null;
}

function subscribeToSheet(id) {
  unsubscribeRealtime();
  realtimeChannel = supabase
    .channel(`character-sheet-${id}`)
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "character_sheets",
      filter: `id=eq.${id}`,
    }, ({ new: updated }) => {
      if (!activeRecord || updated.id !== activeRecord.id) return;
      if (updated.updated_by === currentUser.id && !dirty) return;
      if (dirty) {
        notify("The sheet changed elsewhere while you were editing. Save to keep your changes.");
        return;
      }
      activeRecord = updated;
      const rosterIndex = rosterSheets.findIndex((record) => record.id === updated.id);
      if (rosterIndex >= 0) rosterSheets[rosterIndex] = updated;
      sheetState = normalizeSheet(updated.data, updated.player_name || "");
      hydrateSheet();
      setSaveState("Live update received");
      notify("The sheet was updated live.");
    })
    .subscribe();
}

let rosterProfiles = [];
let rosterSheets = [];

function renderRosterSelection() {
  if (!currentProfile || currentProfile.role !== "dm") return;
  elements.rosterList.replaceChildren();
  const players = rosterProfiles.filter((profile) => profile.role === "player");
  elements.rosterCount.textContent = `${players.length} player${players.length === 1 ? "" : "s"}`;

  for (const player of players) {
    const record = rosterSheets.find((sheet) => sheet.owner_id === player.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `roster-button${record?.id === activeRecord?.id ? " is-active" : ""}${record ? "" : " is-empty"}`;
    const name = document.createElement("strong");
    name.textContent = record?.character_name || player.display_name;
    const caption = document.createElement("small");
    caption.textContent = record ? player.display_name : "+ Create character sheet";
    button.append(name, caption);
    button.addEventListener("click", async () => {
      if (record) await loadRecord(record, true);
      else await createSheetFor(player);
    });
    elements.rosterList.append(button);
  }
}

async function createSheetFor(player) {
  const initialData = defaultSheet(player.display_name);
  const { data, error } = await supabase
    .from("character_sheets")
    .insert({
      owner_id: player.id,
      player_name: player.display_name,
      character_name: initialData.identity.name,
      data: initialData,
      updated_by: currentUser.id,
    })
    .select("id, owner_id, player_name, character_name, data, updated_at, updated_by")
    .single();
  if (error) {
    notify(friendlyError(error));
    return;
  }
  rosterSheets.push(data);
  await loadRecord(data);
  renderRosterSelection();
  notify(`Character sheet created for ${player.display_name}.`);
}

async function fetchPortalData() {
  const myRoute = ++routeRevision;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", currentUser.id)
    .single();
  if (myRoute !== routeRevision) return;
  if (profileError) throw new Error("Your portal profile is missing. Ask the DM to finish setting up your account.");

  currentProfile = profile;
  elements.welcomeName.textContent = profile.display_name;
  elements.roleBadge.textContent = profile.role === "dm" ? "DM / Admin" : "Player";
  elements.dmPanel.hidden = profile.role !== "dm";
  elements.signOut.hidden = false;
  setConnection("Connected securely");
  showView("portal-view");

  if (profile.role === "dm") {
    const [profilesResult, sheetsResult] = await Promise.all([
      supabase.from("profiles").select("id, display_name, role").order("display_name"),
      supabase.from("character_sheets").select("id, owner_id, player_name, character_name, data, updated_at, updated_by").order("character_name"),
    ]);
    if (profilesResult.error) throw profilesResult.error;
    if (sheetsResult.error) throw sheetsResult.error;
    rosterProfiles = profilesResult.data || [];
    rosterSheets = sheetsResult.data || [];
    renderRosterSelection();
    if (rosterSheets.length) await loadRecord(rosterSheets[0]);
    else clearSheet();
  } else {
    const { data: record, error } = await supabase
      .from("character_sheets")
      .select("id, owner_id, player_name, character_name, data, updated_at, updated_by")
      .eq("owner_id", currentUser.id)
      .maybeSingle();
    if (error) throw error;
    if (record) await loadRecord(record);
    else clearSheet();
  }
}

async function handleSession(session, event = "") {
  if (event === "PASSWORD_RECOVERY") {
    currentUser = session?.user || null;
    elements.signOut.hidden = true;
    showView("recovery-view");
    return;
  }
  if (!session) {
    routeRevision += 1;
    currentUser = null;
    currentProfile = null;
    rosterProfiles = [];
    rosterSheets = [];
    unsubscribeRealtime();
    elements.signOut.hidden = true;
    setConnection("Secure sign-in");
    showView("login-view");
    return;
  }
  currentUser = session.user;
  try {
    await fetchPortalData();
  } catch (error) {
    showView("login-view");
    showError(elements.loginError, friendlyError(error));
    await supabase.auth.signOut();
  }
}

elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(elements.loginError, "");
  elements.loginButton.disabled = true;
  elements.loginButton.textContent = "Opening the gates…";
  const { error } = await supabase.auth.signInWithPassword({
    email: elements.loginEmail.value.trim(),
    password: elements.loginPassword.value,
  });
  elements.loginButton.disabled = false;
  elements.loginButton.textContent = "Sign in";
  if (error) showError(elements.loginError, friendlyError(error));
});

elements.resetButton.addEventListener("click", async () => {
  const email = elements.loginEmail.value.trim();
  showError(elements.loginError, "");
  if (!email) {
    showError(elements.loginError, "Enter your email first, then request a reset link.");
    elements.loginEmail.focus();
    return;
  }
  elements.resetButton.disabled = true;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/players/`,
  });
  elements.resetButton.disabled = false;
  if (error) showError(elements.loginError, friendlyError(error));
  else notify("If that account exists, a password-reset link is on its way.");
});

elements.recoveryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError(elements.recoveryError, "");
  const { error } = await supabase.auth.updateUser({ password: elements.recoveryPassword.value });
  if (error) showError(elements.recoveryError, friendlyError(error));
  else {
    notify("Password updated.");
    const { data: { session } } = await supabase.auth.getSession();
    await handleSession(session);
  }
});

elements.signOut.addEventListener("click", async () => {
  if (dirty) {
    await saveSheet();
    if (dirty) {
      notify("Your latest changes could not be saved, so you are still signed in.");
      return;
    }
  }
  await supabase.auth.signOut();
});
elements.saveButton.addEventListener("click", saveSheet);

elements.sheetForm.addEventListener("input", (event) => {
  const control = event.target;
  if (control.dataset.field) setPath(sheetState, control.dataset.field, controlValue(control));
  else if (control.dataset.listField) {
    setPath(sheetState, control.dataset.listField, control.value.split(",").map((item) => item.trim()).filter(Boolean));
  } else if (control.dataset.linesField) {
    setPath(sheetState, control.dataset.linesField, control.value.split("\n").map((item) => item.trim()).filter(Boolean));
  } else return;
  renderDerivedValues();
  markDirty();
});

for (const button of document.querySelectorAll("[data-hp-action]")) {
  button.addEventListener("click", () => {
    const amount = Math.max(0, Number(elements.hpAmount.value) || 0);
    const current = Math.max(0, Number(sheetState.vitals.currentHp) || 0);
    const maximum = Math.max(1, Number(sheetState.vitals.maxHp) || 1);
    if (button.dataset.hpAction === "damage") {
      const absorbed = Math.min(amount, Math.max(0, Number(sheetState.vitals.tempHp) || 0));
      sheetState.vitals.tempHp = Math.max(0, (Number(sheetState.vitals.tempHp) || 0) - absorbed);
      sheetState.vitals.currentHp = Math.max(0, current - (amount - absorbed));
    } else {
      sheetState.vitals.currentHp = Math.min(maximum, current + amount);
    }
    hydrateSheet();
    markDirty();
  });
}

$("reset-death-saves").addEventListener("click", () => {
  sheetState.deathSaves = { successes: 0, failures: 0 };
  renderDerivedValues();
  markDirty();
});

window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

async function boot() {
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    setConnection("Setup required", false);
    showView("setup-view");
    return;
  }
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  supabase.auth.onAuthStateChange((event, session) => {
    setTimeout(() => handleSession(session, event), 0);
  });
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) {
    showView("login-view");
    showError(elements.loginError, friendlyError(error));
    return;
  }
  await handleSession(session);
}

boot();
