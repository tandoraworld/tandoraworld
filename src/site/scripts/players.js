import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";
import { SPELL_CATALOG, STANDARD_WEAPONS } from "./catalog2014.js";
import { INVENTORY_CATALOG, INVENTORY_WEAPON_WEIGHTS } from "./inventoryCatalog2014.js";
import { deriveCharacterFeatures } from "./rules2014.js";
import { calculateSpellSlotProgression } from "./spellSlots2014.js";
import { normalizeSpellCastingFields, resolveSpellCastingPlan } from "./spellCastingResources.js";
import { createBestiaryController } from "./bestiary.js";
import { BACKGROUNDS_2014, applyBackgroundTraining2014, backgroundRules2014 } from "./backgrounds2014.js";
import { rollHistorySummary } from "./rollHistoryFilters.js";
import { normalizeBacklashConfig, normalizeBacklashOutcome, backlashOutcomeForRoll } from "./backlashRules.js";
import { characterSheetFromNpc, npcFromCharacterSheet } from "./npcCharacterConversion.js";
import { FEAT_CATALOG, featPlainText, featRecord } from "./featCatalog2014.js";
import { deathSaveOutcomeForRoll, deathSaveTotals, privateDeathSaveResponse } from "./privateDeathSaves.js";
import { createSectionCollapser } from "./collapsibleSections.js";
import {
  calculatedDerivedVitals,
  effectiveWeaponDamageFormula,
  proficiencyBonusForLevel,
  weaponAbilityModifier,
} from "./characterCalculations2014.js";
import { combinedActiveStatBonuses, normalizeTemporaryStatBonuses, TEMPORARY_STAT_BONUS_FIELDS } from "./temporaryStatBonuses.js";
import { spellbookCountingSummary, spellsKnownLimit2014 } from "./spellsKnown2014.js";
import { additionalSpellRolls2014, extractSpellRolls2014 } from "./spellRolls2014.js";

const config = window.__TANDORA_PORTAL_CONFIG__ || {};
const views = ["loading-view", "setup-view", "login-view", "recovery-view", "portal-view"];
const $ = (id) => document.getElementById(id);
const SHEET_COLUMNS = "*";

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
  permissionNote: $("sheet-permission-note"),
  helperModeToggle: $("helper-mode-toggle"),
  sheetModeToggle: $("sheet-mode-toggle"),
  helperModePanel: $("helper-mode-panel"),
  helperModeTip: $("helper-mode-tip"),
  diceModeToggle: $("dice-mode-toggle"),
  quickDiceToggle: $("quick-dice-toggle"),
  quickDicePanel: $("quick-dice-panel"),
  quickDiceClose: $("quick-dice-close"),
  quickDiceLabel: $("quick-dice-label"),
  quickDiceExpression: $("quick-dice-expression"),
  quickDiceRoll: $("quick-dice-roll"),
  quickDiceNote: $("quick-dice-note"),
  mailboxToggle: $("mailbox-toggle"),
  mailboxUnreadCount: $("mailbox-unread-count"),
  mailboxPanel: $("mailbox-panel"),
  mailboxClose: $("mailbox-close"),
  mailboxCompose: $("mailbox-compose"),
  mailboxRecipientControl: $("mailbox-recipient-control"),
  mailboxRecipient: $("mailbox-recipient"),
  mailboxKind: $("mailbox-kind"),
  mailboxSubject: $("mailbox-subject"),
  mailboxBody: $("mailbox-body"),
  mailboxFilter: $("mailbox-filter"),
  mailboxList: $("mailbox-list"),
  accountSettingsToggle: $("account-settings-toggle"),
  accountSettingsPanel: $("account-settings-panel"),
  accountSettingsClose: $("account-settings-close"),
  accountDisplayName: $("account-display-name"),
  accountTheme: $("account-theme"),
  accountPortraitFile: $("account-portrait-file"),
  accountPortraitPreview: $("account-portrait-preview"),
  accountPortraitMonogram: $("account-portrait-monogram"),
  accountSettingsSave: $("account-settings-save"),
  physicalRollBackdrop: $("physical-roll-backdrop"),
  physicalRollPanel: $("physical-roll-panel"),
  physicalRollTitle: $("physical-roll-title"),
  physicalRollInstructions: $("physical-roll-instructions"),
  physicalRollForm: $("physical-roll-form"),
  physicalRollFields: $("physical-roll-fields"),
  physicalRollCancel: $("physical-roll-cancel"),
  rollHistoryToggle: $("roll-history-toggle"),
  rollHistoryCount: $("roll-history-count"),
  rollHistoryPanel: $("roll-history-panel"),
  rollHistoryClose: $("roll-history-close"),
  rollHistoryClear: $("roll-history-clear"),
  rollHistoryList: $("roll-history-list"),
  rollHistoryScope: $("roll-history-scope"),
  rollHistoryCreatureToggle: $("roll-history-creature-toggle"),
  rollHistoryFilterNote: $("roll-history-filter-note"),
  messageHistoryToggle: $("message-history-toggle"),
  messageHistoryCount: $("message-history-count"),
  messageHistoryPanel: $("message-history-panel"),
  messageHistoryClose: $("message-history-close"),
  messageHistoryClear: $("message-history-clear"),
  messageHistoryList: $("message-history-list"),
  privateDeathHistoryToggle: $("private-death-history-toggle"),
  privateDeathHistoryCount: $("private-death-history-count"),
  privateDeathHistoryPanel: $("private-death-history-panel"),
  privateDeathHistoryClose: $("private-death-history-close"),
  privateDeathHistoryList: $("private-death-history-list"),
  privateDeathHistoryClear: $("private-death-history-clear"),
  versionHistoryToggle: $("version-history-toggle"),
  versionHistoryCount: $("version-history-count"),
  versionHistoryPanel: $("version-history-panel"),
  versionHistoryClose: $("version-history-close"),
  versionHistoryList: $("version-history-list"),
  layoutReset: $("layout-reset"),
  snapshotLabel: $("snapshot-label"),
  snapshotCreate: $("snapshot-create"),
  saveState: $("save-state"),
  dmPanel: $("dm-panel"),
  rosterList: $("roster-list"),
  rosterCount: $("roster-count"),
  publicRosterAdmin: $("public-roster-admin"),
  publicRosterAdminList: $("public-roster-admin-list"),
  publicCampaignRoster: $("public-campaign-roster"),
  publicCampaignRosterCount: $("public-campaign-roster-count"),
  publicCampaignRosterList: $("public-campaign-roster-list"),
  playerEditAccess: $("player-edit-access"),
  playerEditAccessTitle: $("player-edit-access-title"),
  playerEditAccessNote: $("player-edit-access-note"),
  playerFullEditToggle: $("player-full-edit-toggle"),
  fullNpcRollPrivacy: $("full-npc-roll-privacy"),
  fullNpcHideRolls: $("full-npc-hide-rolls"),
  emptySheet: $("empty-sheet"),
  sheetForm: $("sheet-form"),
  monogram: $("character-monogram"),
  characterPortrait: $("character-portrait"),
  identityRace: $("identity-race"),
  identitySubrace: $("identity-subrace"),
  identityClass: $("identity-class"),
  identitySubclass: $("identity-subclass"),
  hpCurrent: $("hp-current-display"),
  hpMax: $("hp-max-display"),
  healthFill: $("health-fill"),
  armorClassTotal: $("armor-class-total"),
  armorClassBonus: $("armor-class-bonus"),
  speedTotal: $("speed-total"),
  speedBonus: $("speed-bonus"),
  initiativeTotal: $("initiative-total"),
  initiativeBonus: $("initiative-bonus"),
  passivePerceptionTotal: $("passive-perception-total"),
  passivePerceptionBonus: $("passive-perception-bonus"),
  hpAmount: $("hp-amount"),
  classResourcesCard: $("class-resources-card"),
  classResourcesList: $("class-resources-list"),
  conditionChips: $("condition-chips"),
  conditionsEmpty: $("conditions-empty"),
  activeConditionDescriptions: $("active-condition-descriptions"),
  conditionOptions: $("condition-options"),
  customCondition: $("custom-condition"),
  addCustomCondition: $("add-custom-condition"),
  exhaustionLevel: $("exhaustion-level"),
  exhaustionDescription: $("exhaustion-description"),
  rollDeathSave: $("roll-death-save"),
  publicDeathSaveState: $("public-death-save-state"),
  privateDeathSaveState: $("private-death-save-state"),
  privateDeathSaveNote: $("private-death-save-note"),
  deathSavePrivacyConfig: $("death-save-privacy-config"),
  privateDeathSavesEnabled: $("private-death-saves-enabled"),
  privateDeathRevealResult: $("private-death-reveal-result"),
  privateDeathSuccessCode: $("private-death-success-code"),
  privateDeathFailureCode: $("private-death-failure-code"),
  resetDeathSaves: $("reset-death-saves"),
  deathLockOverride: $("death-lock-override"),
  deathLockOverrideControl: $("death-lock-override-control"),
  inspirationTile: $("inspiration-tile"),
  inspirationToggle: $("inspiration-toggle"),
  inspirationDie: $("inspiration-die"),
  rollInspiration: $("roll-inspiration"),
  inspirationHeldControl: $("inspiration-held-control"),
  inspirationHeld: $("inspiration-held"),
  autoHitPoints: $("auto-hit-points"),
  hitPointAdjustment: $("hp-adjustment"),
  hitPointRulesNote: $("hp-rules-note"),
  skillsList: $("skills-list"),
  savingThrowsList: $("saving-throws-list"),
  backgroundOptions: $("background-options"),
  characterBackground: $("character-background"),
  backgroundEditor: $("background-editor"),
  backgroundSummary: $("background-summary"),
  backgroundSummaryName: $("background-summary-name"),
  backgroundSummaryDescription: $("background-summary-description"),
  backgroundMechanics: $("background-mechanics"),
  backgroundApplyTraining: $("background-apply-training"),
  trainingEditToggle: $("training-edit-toggle"),
  trainingEditors: $("training-editors"),
  lifeLegendList: $("life-legend-list"),
  lifeLegendEntry: $("life-legend-entry"),
  lifeLegendAdd: $("life-legend-add"),
  attacksList: $("attacks-list"),
  attacksEmpty: $("attacks-empty"),
  addAttackButton: $("add-attack-button"),
  weaponBrowserOpen: $("weapon-browser-open"),
  companionsList: $("companions-list"),
  companionsEmpty: $("companions-empty"),
  companionPreset: $("companion-preset"),
  addCompanionButton: $("add-companion-button"),
  partyCompanionsPanel: $("party-companions-panel"),
  partyCompanionsCount: $("party-companions-count"),
  partyCompanionsToggle: $("party-companions-toggle"),
  partyCompanionsContent: $("party-companions-content"),
  partyCompanionsList: $("party-companions-list"),
  inventorySummary: $("inventory-summary"),
  inventoryList: $("inventory-list"),
  inventoryEmpty: $("inventory-empty"),
  inventoryCatalogPicker: $("inventory-catalog-picker"),
  inventoryCatalogSearch: $("inventory-catalog-search"),
  inventoryCatalogResults: $("inventory-catalog-results"),
  inventoryCatalogNote: $("inventory-catalog-note"),
  addInventoryItem: $("add-inventory-item"),
  inventoryBrowserOpen: $("inventory-browser-open"),
  bagBrowserOpen: $("bag-browser-open"),
  partyBagPanel: $("party-bag-panel"),
  partyBagCarrier: $("party-bag-carrier"),
  partyBagCarrierNote: $("party-bag-carrier-note"),
  partyBagStatus: $("party-bag-status"),
  partyBagList: $("party-bag-list"),
  partyBagEmpty: $("party-bag-empty"),
  spellbookList: $("spellbook-list"),
  spellbookEmpty: $("spellbook-empty"),
  spellsKnownCount: $("spells-known-count"),
  spellsKnownOverride: $("spells-known-override"),
  spellAttackTotal: $("spell-attack-total"),
  spellAttackItemBonus: $("spell-attack-item-bonus"),
  spellSaveDcTotal: $("spell-save-dc-total"),
  spellSaveDcItemBonus: $("spell-save-dc-item-bonus"),
  newSpellName: $("new-spell-name"),
  newSpellLevel: $("new-spell-level"),
  addSpellButton: $("add-spell-button"),
  spellCatalogOptions: $("spell-catalog-options"),
  spellCatalogNote: $("spell-catalog-note"),
  spellBrowserOpen: $("spell-browser-open"),
  spellBrowserBackdrop: $("spell-browser-backdrop"),
  spellBrowserPanel: $("spell-browser-panel"),
  spellBrowserClose: $("spell-browser-close"),
  spellBrowserSearch: $("spell-browser-search"),
  spellBrowserLevel: $("spell-browser-level"),
  spellBrowserClass: $("spell-browser-class"),
  spellBrowserSchool: $("spell-browser-school"),
  spellBrowserResultsCount: $("spell-browser-results-count"),
  spellBrowserResults: $("spell-browser-results"),
  spellBrowserDetail: $("spell-browser-detail"),
  equipmentBrowserBackdrop: $("equipment-browser-backdrop"),
  equipmentBrowserPanel: $("equipment-browser-panel"),
  equipmentBrowserClose: $("equipment-browser-close"),
  equipmentBrowserEyebrow: $("equipment-browser-eyebrow"),
  equipmentBrowserTitle: $("equipment-browser-title"),
  equipmentBrowserNote: $("equipment-browser-note"),
  equipmentBrowserSearch: $("equipment-browser-search"),
  equipmentBrowserResults: $("equipment-browser-results"),
  standardWeaponOptions: $("standard-weapon-options"),
  customSpellToggle: $("custom-spell-toggle"),
  customSpellBuilder: $("custom-spell-builder"),
  customSpellCancel: $("custom-spell-cancel"),
  customSpellAdd: $("custom-spell-add"),
  customSpellName: $("custom-spell-name"),
  customSpellLevel: $("custom-spell-level"),
  customSpellSchool: $("custom-spell-school"),
  customSpellCast: $("custom-spell-cast"),
  customSpellRange: $("custom-spell-range"),
  customSpellDuration: $("custom-spell-duration"),
  customSpellComponents: $("custom-spell-components"),
  customSpellMaterial: $("custom-spell-material"),
  customSpellBook: $("custom-spell-book"),
  customSpellClasses: $("custom-spell-classes"),
  customSpellSave: $("custom-spell-save"),
  customSpellAttack: $("custom-spell-attack"),
  customSpellDamage: $("custom-spell-damage"),
  customSpellDamageType: $("custom-spell-damage-type"),
  customSpellHealing: $("custom-spell-healing"),
  customSpellSaveDamage: $("custom-spell-save-damage"),
  customSpellConcentration: $("custom-spell-concentration"),
  customSpellRitual: $("custom-spell-ritual"),
  customSpellDescription: $("custom-spell-description"),
  customSpellUpcast: $("custom-spell-upcast"),
  shortRestButton: $("short-rest-button"),
  longRestButton: $("long-rest-button"),
  autoSpellSlots: $("auto-spell-slots"),
  slotRulesNote: $("slot-rules-note"),
  automaticFeatures: $("automatic-features"),
  automaticFeaturesEmpty: $("automatic-features-empty"),
  featureNotices: $("feature-notices"),
  characterChoices: $("character-choices"),
  characterChoicesList: $("character-choices-list"),
  customFeatureCards: $("custom-feature-cards"),
  customFeatureBuilder: $("custom-feature-builder"),
  customFeatureEditors: $("custom-feature-editors"),
  addCustomFeature: $("add-custom-feature"),
  toastStack: $("toast-stack"),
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
let realtimeChannel;
let publicRosterEntries = [];
let publicRosterAvailable = false;
let publicRosterChannel;
let mailboxMessages = [];
let mailboxProfiles = [];
let mailboxAvailable = false;
let mailboxChannel;
let rollFeedChannel;
let rollFeedPollTimer;
let routeRevision = 0;
let physicalDice = false;
let pendingPhysicalRoll = null;
let rollHistory = [];
let showCreatureRolls = true;
let sharedRollsEnabled = false;
let rollFeedRealtimeReady = false;
let rollFeedSyncInFlight = false;
let latestSharedRollTimestamp = "";
let partyBagRecord = null;
let partyBagContents = [];
let partyBagAvailable = false;
let partyBagChannel;
let partyBagPollTimer;
let partyBagRefreshInFlight = false;
let partyCompanions = [];
let partyCompanionsAvailable = false;
let partyCompanionsHidden = false;
let partyCompanionChannel;
let partyCompanionPollTimer;
let partyCompanionRefreshInFlight = false;
let messageHistory = [];
let privateDeathSaveHistory = [];
let privateDeathSaveAvailable = false;
let privateDeathSaveChannel;
let sheetSnapshots = [];
let snapshotLoadError = "";
let weaponBacklashSecrets = new Map();
let weaponBacklashSecretTimers = new Map();
let inventoryDisclosureState = new Map();
let inventoryCatalogSelectedId = "";
let inventoryCatalogResultIds = [];
let equipmentBrowserMode = "inventory";
let selectedCatalogSpellKey = "";
let campaignSpells = [];
let campaignSpellChannel;
let campaignSpellPollTimer;
let campaignSpellRefreshInFlight = false;
let campaignSpellbookAvailable = false;
let helperMode = false;
let trainingEditMode = false;
let sheetViewMode = "play";
const pendingCriticalAttacks = new WeakSet();
const pendingCriticalSpells = new WeakSet();

const normalizeCatalogKey = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const SPELLS_BY_KEY = new Map(SPELL_CATALOG.map((spell) => [normalizeCatalogKey(spell.name), spell]));
const CHARACTER_OPTIONS = deriveCharacterFeatures({}).options;
const WEAPONS_BY_KEY = new Map(Object.entries(STANDARD_WEAPONS).map(([name, weapon]) => [normalizeCatalogKey(name), { name, ...weapon }]));
const INVENTORY_CATALOG_ENTRIES = [
  ...INVENTORY_CATALOG,
  ...Object.entries(STANDARD_WEAPONS).filter(([name]) => name !== "Unarmed Strike").map(([name, weapon]) => ({
    id: `weapon-${normalizeCatalogKey(name)}`,
    name,
    category: weapon.cat === "martial" ? "Martial weapons" : "Simple weapons",
    quantity: 1,
    unitWeight: INVENTORY_WEAPON_WEIGHTS[name] || 0,
    unitVolume: 0,
    notes: `${weapon.die} ${weapon.type} damage · ${standardWeaponNotes({ name, ...weapon })}`,
    kind: "standard",
    dmOnly: false,
    featured: false,
  })),
];
const INVENTORY_CATALOG_BY_ID = new Map(INVENTORY_CATALOG_ENTRIES.map((entry) => [entry.id, entry]));
const HIT_DIE_BY_CLASS = {
  artificer: 8,
  barbarian: 12,
  bard: 8,
  bloodhunter: 10,
  cleric: 8,
  druid: 8,
  fighter: 10,
  monk: 8,
  paladin: 10,
  ranger: 10,
  rogue: 8,
  sorcerer: 6,
  warlock: 8,
  wizard: 6,
};
const INSPIRATION_DICE = new Set([0, 4, 6, 8, 10, 12, 20, 100]);
const PORTAL_THEMES = new Set(["tandora", "moonlit", "verdant", "ember", "amethyst"]);
const DAMAGE_TYPES = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"];

const knownSpellLevels = {
  "druidcraft": 0,
  "mold earth": 0,
  "shillelagh": 0,
  "speak with animals": 1,
  "animal friendship": 1,
  "cure wounds": 1,
  "entangle": 1,
  "hold person": 2,
  "flaming sphere": 2,
  "spike growth": 2,
  "spiderclimb": 2,
  "spider climb": 2,
  "wither and bloom": 2,
  "lightning bolt": 3,
  "meld into stone": 3,
  "call lightning": 3,
  "tidalwave": 3,
  "tidal wave": 3,
  "erupting earth": 3,
};

const ABILITY_LABELS = {
  strength: "STR", dexterity: "DEX", constitution: "CON",
  intelligence: "INT", wisdom: "WIS", charisma: "CHA",
};

const SKILL_DEFINITIONS = [
  ["acrobatics", "Acrobatics", "dexterity"],
  ["animalHandling", "Animal Handling", "wisdom"],
  ["arcana", "Arcana", "intelligence"],
  ["athletics", "Athletics", "strength"],
  ["deception", "Deception", "charisma"],
  ["history", "History", "intelligence"],
  ["insight", "Insight", "wisdom"],
  ["intimidation", "Intimidation", "charisma"],
  ["investigation", "Investigation", "intelligence"],
  ["medicine", "Medicine", "wisdom"],
  ["nature", "Nature", "intelligence"],
  ["perception", "Perception", "wisdom"],
  ["performance", "Performance", "charisma"],
  ["persuasion", "Persuasion", "charisma"],
  ["religion", "Religion", "intelligence"],
  ["sleightOfHand", "Sleight of Hand", "dexterity"],
  ["stealth", "Stealth", "dexterity"],
  ["survival", "Survival", "wisdom"],
].map(([key, label, ability]) => ({ key, label, ability }));

const SAVE_DEFINITIONS = Object.entries(ABILITY_LABELS).map(([key, label]) => ({ key, label: `${label} Save`, ability: key }));
const CHECK_MODES = new Set(["normal", "advantage", "disadvantage"]);

const CONDITION_DEFINITIONS = [
  ["Blinded", "Cannot see; automatically fails sight checks. Attacks against you have advantage, and your attacks have disadvantage."],
  ["Charmed", "Cannot attack or harm the charmer. The charmer has advantage on social checks against you."],
  ["Deafened", "Cannot hear and automatically fails checks that require hearing."],
  ["Frightened", "Disadvantage on checks and attacks while the source is visible; cannot willingly move closer to it."],
  ["Grappled", "Speed becomes 0. The condition ends if the grappler is incapacitated or you are moved out of reach."],
  ["Incapacitated", "Cannot take actions or reactions."],
  ["Invisible", "Cannot be seen without special senses. Your attacks have advantage, and attacks against you have disadvantage."],
  ["Paralyzed", "Incapacitated; cannot move or speak; automatically fails STR and DEX saves. Nearby hits are critical hits."],
  ["Petrified", "Transformed into solid material; incapacitated, unaware, resistant to all damage, and immune to poison and disease."],
  ["Poisoned", "Disadvantage on attack rolls and ability checks."],
  ["Prone", "Crawl or spend half your movement to stand. Your attacks have disadvantage; nearby attacks against you have advantage."],
  ["Restrained", "Speed becomes 0. Attacks against you have advantage; your attacks and DEX saves have disadvantage."],
  ["Stunned", "Incapacitated; cannot move and can barely speak. Automatically fails STR and DEX saves; attacks against you have advantage."],
  ["Unconscious", "Incapacitated, unaware, prone, and drops held items. Automatically fails STR and DEX saves; nearby hits are critical hits."],
].map(([name, description]) => ({ name, description }));

const EXHAUSTION_DESCRIPTIONS = [
  "No exhaustion.",
  "Disadvantage on ability checks.",
  "Speed is halved (plus all lower-level effects).",
  "Disadvantage on attack rolls and saving throws (plus all lower-level effects).",
  "Hit point maximum is halved (plus all lower-level effects).",
  "Speed becomes 0 (plus all lower-level effects).",
  "Death.",
];

const INVENTORY_SPEND_MODES = new Set(["none", "quantity", "charge"]);
const INVENTORY_LOCATIONS = new Set(["carried", "bag"]);
const INVENTORY_EFFECT_DICE = [4, 6, 8, 10, 12, 20, 100];
const INVENTORY_EFFECT_MODES = new Set(["random", "fixed", "both", "coin"]);
const ITEM_SPELL_MODES = new Set(["slots", "storage", "both"]);
const ITEM_SPELL_RESOURCES = new Set(["slot", "stored", "free"]);
const COMPANION_ROLES = new Set(["Familiar", "Animal Companion", "Mount", "Summon", "Other"]);

const BACKGROUND_OPTIONS = [
  "Acolyte", "Anthropologist", "Archaeologist", "Charlatan", "City Watch", "Clan Crafter",
  "Cloistered Scholar", "Courtier", "Criminal", "Entertainer", "Faction Agent", "Far Traveler",
  "Folk Hero", "Gladiator", "Guild Artisan", "Guild Merchant", "Haunted One", "Hermit",
  "Inheritor", "Investigator", "Knight", "Knight of the Order", "Marine", "Mercenary Veteran",
  "Noble", "Outlander", "Pirate", "Sage", "Sailor", "Shipwright", "Smuggler", "Soldier",
  "Spy", "Urban Bounty Hunter", "Urchin", "Uthgardt Tribe Member", "Waterdhavian Noble",
];

const FEAT_OPTIONS = FEAT_CATALOG.map(({ name }) => name);

const TOOL_OPTIONS = [
  "Alchemist's supplies", "Brewer's supplies", "Calligrapher's supplies", "Carpenter's tools",
  "Cartographer's tools", "Cobbler's tools", "Cook's utensils", "Glassblower's tools", "Jeweler's tools",
  "Leatherworker's tools", "Mason's tools", "Painter's supplies", "Potter's tools", "Smith's tools",
  "Tinker's tools", "Weaver's tools", "Woodcarver's tools", "Disguise kit", "Forgery kit", "Herbalism kit",
  "Navigator's tools", "Poisoner's kit", "Thieves' tools", "Vehicles (land)", "Vehicles (water)",
  "Dice set", "Dragonchess set", "Playing card set", "Three-Dragon Ante set", "Bagpipes", "Drum", "Dulcimer",
  "Flute", "Horn", "Lute", "Lyre", "Pan flute", "Shawm", "Viol",
];

const LANGUAGE_OPTIONS = [
  "Common", "Dwarvish", "Elvish", "Giant", "Gnomish", "Goblin", "Halfling", "Orc",
  "Abyssal", "Celestial", "Draconic", "Deep Speech", "Infernal", "Primordial", "Aquan", "Auran",
  "Ignan", "Terran", "Sylvan", "Undercommon", "Druidic", "Thieves' Cant",
];

const WEAPON_OPTIONS = [
  "Simple weapons", "Martial weapons", "Club", "Dagger", "Greatclub", "Handaxe", "Javelin", "Light hammer",
  "Mace", "Quarterstaff", "Sickle", "Spear", "Light crossbow", "Dart", "Shortbow", "Sling", "Battleaxe",
  "Flail", "Glaive", "Greataxe", "Greatsword", "Halberd", "Lance", "Longsword", "Maul", "Morningstar",
  "Pike", "Rapier", "Scimitar", "Shortsword", "Trident", "War pick", "Warhammer", "Whip", "Blowgun",
  "Hand crossbow", "Heavy crossbow", "Longbow", "Net",
];

const TRAINING_DEFINITIONS = [
  { key: "feats", label: "Feats", options: FEAT_OPTIONS, placeholder: "Custom or setting feat" },
  { key: "tools", label: "Tool proficiencies", options: TOOL_OPTIONS, placeholder: "Custom tool" },
  { key: "languages", label: "Languages", options: LANGUAGE_OPTIONS, placeholder: "Custom language" },
  { key: "armor", label: "Armor training", options: ["Light armor", "Medium armor", "Heavy armor", "Shields"], placeholder: "Custom armor training" },
  { key: "weapons", label: "Weapon training", options: WEAPON_OPTIONS, placeholder: "Custom weapon training" },
  { key: "other", label: "Other proficiencies", options: [], placeholder: "Skill, vehicle, game, or campaign training" },
];

const BACKGROUND_DESCRIPTIONS = {
  Acolyte: "Temple service, religious insight, and shelter or support through a shared faith.",
  Anthropologist: "Cultural study, languages, and the ability to communicate across unfamiliar customs.",
  Archaeologist: "Historical knowledge, dungeon lore, and expertise identifying ruins and relics.",
  Charlatan: "False identities, deception, disguise, and the tools of a practiced confidence artist.",
  "City Watch": "Experience enforcing local law, recognizing criminal activity, and finding watch contacts.",
  "Clan Crafter": "Respected artisan training with strong ties to dwarven clans and craft guilds.",
  "Cloistered Scholar": "Library access, academic research, languages, and deep institutional knowledge.",
  Courtier: "Knowledge of courts, officials, etiquette, and how to navigate government bureaucracy.",
  Criminal: "Criminal contacts, underworld knowledge, stealth, deception, and illicit tools.",
  Entertainer: "Performance expertise and the ability to secure lodging through public entertainment.",
  "Faction Agent": "A faction network that can provide information, shelter, and limited assistance.",
  "Far Traveler": "Experience with distant cultures and attention drawn by unfamiliar customs or origins.",
  "Folk Hero": "A defining heroic deed, rustic skills, and hospitality among ordinary people.",
  Gladiator: "A dramatic combat performer who can earn lodging through arena-style entertainment.",
  "Guild Artisan": "A recognized trade, guild membership, professional contacts, and commercial support.",
  "Guild Merchant": "Guild-backed mercantile experience, contacts, and knowledge of trade routes and goods.",
  "Haunted One": "A harrowing past that inspires grim recognition and help from sympathetic strangers.",
  Hermit: "A secluded life, medicinal knowledge, and a personal discovery made during isolation.",
  Inheritor: "A meaningful inheritance whose history, enemies, or powers shape the character's story.",
  Investigator: "Experience uncovering clues, navigating cities, and pursuing mysteries or criminals.",
  Knight: "Noble standing supported by retainers, heraldry, etiquette, and recognized social rank.",
  "Knight of the Order": "Membership in a chivalric or civic order that offers recognition and assistance.",
  Marine: "Military service aboard ships, survival under pressure, and familiarity with naval operations.",
  "Mercenary Veteran": "Professional soldiering, company contacts, and knowledge of paid military work.",
  Noble: "Privilege, etiquette, recognized lineage, and easier access to high society.",
  Outlander: "Wilderness survival, travel, foraging, and an excellent memory for terrain and geography.",
  Pirate: "A notorious seafaring reputation that can intimidate ordinary people into cooperation.",
  Sage: "Academic specialization and the ability to identify where obscure information may be found.",
  Sailor: "Shipboard experience, navigation, and the ability to secure passage through maritime contacts.",
  Shipwright: "Ship construction and repair knowledge plus familiarity with vessels and maritime travel.",
  Smuggler: "Experience moving illicit cargo, reading coastlines, and finding discreet transportation.",
  Soldier: "Military rank, battlefield experience, and recognition among allied soldiers or veterans.",
  Spy: "A criminal-background variant focused on covert contacts, infiltration, and intelligence work.",
  "Urban Bounty Hunter": "City contacts, investigation, and a network useful for locating people and jobs.",
  Urchin: "Street survival, stealth, sleight of hand, and rapid travel through familiar city routes.",
  "Uthgardt Tribe Member": "Tribal heritage, wilderness knowledge, and hospitality among related peoples.",
  "Waterdhavian Noble": "Status and family connections within Waterdeep, including local social access.",
};

const FEAT_DESCRIPTIONS = {
  Actor: "Improve Charisma and excel at impersonating voices, speech, and mannerisms.",
  Alert: "Gain +5 initiative, resist being surprised while conscious, and deny unseen attackers their usual advantage.",
  "Artificer Initiate": "Learn artificer magic and one artisan's tool, using the tool as a spellcasting focus.",
  Athlete: "Improve Strength or Dexterity and become faster at standing, climbing, and making running jumps.",
  "Bountiful Luck": "Let a nearby ally reroll a natural 1, temporarily giving up your own Lucky trait.",
  Charger: "After Dashing, use a bonus action for an empowered melee attack or shove.",
  Chef: "Improve Constitution or Wisdom and prepare healing food and temporary-hit-point treats.",
  "Crossbow Expert": "Ignore crossbow loading, avoid adjacent-ranged disadvantage, and gain a hand-crossbow bonus attack.",
  Crusher: "Improve Strength or Constitution; bludgeoning hits can move foes and improve attacks after a critical hit.",
  "Defensive Duelist": "Use a reaction and finesse weapon to add proficiency bonus to AC against one melee attack.",
  "Dragon Fear": "Improve a Dragonborn ability score and replace a breath use with a frightening roar.",
  "Dragon Hide": "Improve a Dragonborn ability score and gain natural armor and retractable claws.",
  "Drow High Magic": "Learn Detect Magic and gain limited Levitate and Dispel Magic casting.",
  "Dual Wielder": "Gain AC while dual wielding and use two-weapon fighting with non-light one-handed weapons.",
  "Dungeon Delver": "Improve secret-door detection and resilience against traps while searching and traveling quickly.",
  Durable: "Improve Constitution and raise the minimum healing gained when spending Hit Dice.",
  "Dwarven Fortitude": "Improve Constitution and spend a Hit Die to heal when taking the Dodge action.",
  "Eldritch Adept": "Learn one eligible Eldritch Invocation and exchange it when gaining levels.",
  "Elemental Adept": "Choose an elemental damage type; qualifying spells ignore resistance and treat damage-die 1s as 2s.",
  "Elven Accuracy": "Improve Dexterity, Intelligence, Wisdom, or Charisma and reroll one die when attacking with advantage using it.",
  "Fey Touched": "Improve a mental ability and gain Misty Step plus one 1st-level divination or enchantment spell.",
  "Fighting Initiate": "Learn a fighter Fighting Style and exchange it at later Ability Score Improvement levels.",
  "Flames of Phlegethos": "Improve Intelligence or Charisma and enhance fire spells with rerolls and protective flames.",
  Grappler: "Gain advantage against creatures you grapple and attempt to restrain both yourself and the target.",
  "Great Weapon Master": "Gain a bonus attack after certain criticals or kills and trade accuracy for heavy-weapon damage.",
  Gunner: "Improve Dexterity, gain firearm proficiency, ignore loading, and avoid adjacent-ranged disadvantage.",
  Healer: "Use a healer's kit to stabilize more effectively and restore hit points to a creature once per rest.",
  "Heavily Armored": "Gain heavy-armor proficiency and improve Strength.",
  "Heavy Armor Master": "Improve Strength and reduce nonmagical weapon damage while wearing heavy armor.",
  "Infernal Constitution": "Improve Constitution and gain cold and poison resistance plus advantage against poison.",
  "Inspiring Leader": "Give a speech that grants temporary hit points to up to six friendly creatures.",
  "Keen Mind": "Improve Intelligence and gain exceptional memory, direction, and timekeeping.",
  "Lightly Armored": "Gain light-armor proficiency and improve Strength or Dexterity.",
  Linguist: "Improve Intelligence, learn three languages, and create difficult-to-decipher written ciphers.",
  Lucky: "Spend luck points to roll an extra d20 for your rolls or attacks made against you.",
  "Mage Slayer": "Punish nearby spellcasting and improve defenses and concentration-breaking attacks against casters.",
  "Magic Initiate": "Learn two cantrips and one once-per-long-rest 1st-level spell from a chosen class.",
  "Martial Adept": "Learn two Battle Master maneuvers and gain one d6 superiority die.",
  "Medium Armor Master": "Improve medium-armor stealth and allow up to +3 Dexterity toward AC.",
  "Metamagic Adept": "Learn two Metamagic options and gain two sorcery points usable for Metamagic.",
  Mobile: "Increase speed, improve Dashing through difficult terrain, and avoid opportunity attacks from creatures you attack.",
  "Moderately Armored": "Gain medium-armor and shield proficiency and improve Strength or Dexterity.",
  "Mounted Combatant": "Protect and redirect attacks from your mount, gain mounted melee advantage, and improve its Dexterity-save survival.",
  Observant: "Improve Intelligence or Wisdom, read lips, and gain +5 passive Perception and Investigation.",
  "Orcish Fury": "Improve Strength or Constitution, add a weapon die once per rest, and retaliate after Relentless Endurance.",
  Piercer: "Improve Strength or Dexterity, reroll one piercing damage die each turn, and add a die on critical hits.",
  Poisoner: "Apply potent poison quickly, ignore poison resistance, and craft doses with a poisoner's kit.",
  "Polearm Master": "Gain a polearm bonus attack and make opportunity attacks when enemies enter your reach.",
  Prodigy: "Gain one skill, one tool, one language, and Expertise in a proficient skill.",
  Resilient: "Improve one ability and gain proficiency in that ability's saving throws.",
  "Ritual Caster": "Keep a ritual book and learn or copy qualifying ritual spells from a chosen class.",
  "Savage Attacker": "Once per turn, reroll a melee weapon's damage dice and use either total.",
  "Second Chance": "Improve Dexterity, Constitution, or Charisma and force an attacker to reroll a hit once per combat or rest.",
  Sentinel: "Stop creatures with opportunity attacks and punish disengaging or attacks against nearby allies.",
  "Shadow Touched": "Improve a mental ability and gain Invisibility plus one 1st-level illusion or necromancy spell.",
  Sharpshooter: "Ignore ranged long-range and cover penalties and trade accuracy for extra ranged-weapon damage.",
  "Shield Master": "Shove after attacking with a shield and improve Dexterity saves and damage avoidance.",
  "Skill Expert": "Improve one ability, gain one skill proficiency, and gain Expertise in one proficient skill.",
  Skilled: "Gain proficiency in any combination of three skills or tools.",
  Skulker: "Hide more effectively in dim light and avoid revealing yourself after missed ranged attacks.",
  Slasher: "Improve Strength or Dexterity, reduce a hit target's speed, and hinder foes after critical hits.",
  "Spell Sniper": "Learn an attack cantrip and improve spell-attack range while ignoring partial cover.",
  "Squat Nimbleness": "Improve Strength or Dexterity, increase speed, and become harder to grapple.",
  "Tavern Brawler": "Improve Strength or Constitution, gain improvised-weapon training, and grapple after an unarmed or improvised hit.",
  Telekinetic: "Improve a mental ability, gain or enhance Mage Hand, and shove nearby creatures telekinetically.",
  Telepathic: "Improve a mental ability, speak telepathically, and cast Detect Thoughts once per long rest.",
  Tough: "Increase maximum hit points by two for every character level.",
  "War Caster": "Improve concentration, cast with occupied hands, and replace opportunity attacks with eligible spells.",
  "Weapon Master": "Improve Strength or Dexterity and gain proficiency with four chosen weapons.",
  "Wood Elf Magic": "Learn one druid cantrip and gain once-per-long-rest Longstrider and Pass without Trace.",
};

function backgroundDescription(value) {
  return backgroundRules2014(value)?.description || BACKGROUND_DESCRIPTIONS[value] || "Custom campaign background. Ask the DM for its proficiencies, feature, and story details.";
}

function trainingDescription(key, value) {
  if (key === "feats") return featPlainText(value);
  if (key === "tools") return `Proficiency with ${value} lets the character add proficiency bonus to relevant checks made with it.`;
  if (key === "languages") return `The character can speak, read, and write ${value}, subject to any campaign-specific limits.`;
  if (key === "armor") return `${value} training allows the character to use that armor category without the normal nonproficiency penalties.`;
  if (key === "weapons") {
    const weapon = standardWeaponFor(value);
    return weapon
      ? `${weapon.die} ${weapon.type} damage · ${standardWeaponRange(weapon)} · ${standardWeaponNotes(weapon)}.`
      : `${value} training grants proficiency with the listed weapon or weapon group.`;
  }
  return "Additional proficiency or campaign training recorded by the DM.";
}

function catalogSpellFor(name) {
  const key = normalizeCatalogKey(name);
  const standard = SPELLS_BY_KEY.get(key);
  if (standard) return standard;
  const campaign = campaignSpells.find((record) => record.approved && normalizeCatalogKey(record.data?.name) === key);
  return campaign ? campaignSpellFromRecord(campaign) : null;
}

function campaignSpellFromRecord(record) {
  return {
    ...(record?.data || {}),
    isCustom: true,
    campaignSpellId: record?.id || "",
    campaignCreatedBy: record?.created_by || "",
    campaignCreatedBySheetId: record?.created_by_sheet_id || "",
    campaignApproved: record?.approved === true,
    campaignApprovedAt: record?.approved_at || "",
  };
}

function allSpellCatalogEntries() {
  return [
    ...SPELL_CATALOG,
    ...campaignSpells.map(campaignSpellFromRecord),
  ];
}

function spellBrowserKey(spell) {
  return spell?.campaignSpellId
    ? `campaign:${spell.campaignSpellId}`
    : `catalog:${normalizeCatalogKey(spell?.name)}`;
}

function campaignSpellRecordFor(spell) {
  if (!spell?.campaignSpellId) return null;
  return campaignSpells.find((record) => record.id === spell.campaignSpellId) || null;
}

function standardWeaponFor(name) {
  return WEAPONS_BY_KEY.get(normalizeCatalogKey(name)) || null;
}

function titleWords(value) {
  return String(value || "").replace(/(^|[-\s])\w/g, (letter) => letter.toUpperCase());
}

function standardWeaponRange(weapon) {
  if (!weapon) return "";
  if (weapon.kind === "ranged") return weapon.range ? `${weapon.range} ft` : "";
  const meleeRange = weapon.props?.includes("reach") ? "10 ft" : "5 ft";
  return weapon.range ? `${meleeRange} · thrown ${weapon.range} ft` : meleeRange;
}

function standardWeaponNotes(weapon) {
  if (!weapon) return "";
  const notes = [`${titleWords(weapon.cat)} weapon`];
  for (const property of weapon.props || []) notes.push(titleWords(property));
  if (weapon.versatile) notes.push(`Versatile ${weapon.versatile}`);
  return notes.join(" · ");
}

function standardWeaponMode(weapon) {
  if (!weapon) return "custom";
  if (weapon.props?.includes("finesse")) return "finesse";
  return weapon.kind === "ranged" ? "ranged" : "melee";
}

function applyStandardWeapon(attack, weapon, { onlyMissing = false } = {}) {
  if (!weapon) return attack;
  const assign = (key, value) => {
    if (!onlyMissing || attack[key] == null || attack[key] === "") attack[key] = value;
  };
  attack.catalogKey = normalizeCatalogKey(weapon.name);
  assign("damage", weapon.die || "");
  assign("damageType", titleWords(weapon.type));
  assign("range", standardWeaponRange(weapon));
  assign("notes", standardWeaponNotes(weapon));
  if (!onlyMissing) {
    attack.name = weapon.name;
    attack.attackMode = standardWeaponMode(weapon);
    attack.attackProficient = true;
    attack.damageAbilityMode = "auto";
  }
  return attack;
}

function normalizeSpellRecord(spell) {
  const name = String(spell?.name || spell || "").trim();
  const catalog = catalogSpellFor(name);
  const isCustom = spell?.isCustom === true || !catalog;
  const source = isCustom ? (typeof spell === "object" ? spell : { name }) : catalog;
  const extractedRolls = Array.isArray(source?.rolls) && source.rolls.length
    ? source.rolls.map((roll, index) => ({
      id: String(roll?.id || `roll-${index + 1}`),
      kind: ["damage", "healing", "temporary hit points", "effect"].includes(roll?.kind) ? roll.kind : "effect",
      label: String(roll?.label || "Spell effect").trim(),
      formula: String(roll?.formula || "").trim(),
      damageType: String(roll?.damageType || "").trim(),
    })).filter((roll) => roll.formula)
    : extractSpellRolls2014(source);
  const firstDamageRoll = extractedRolls.find((roll) => roll.kind === "damage");
  const firstHealingRoll = extractedRolls.find((roll) => roll.kind === "healing");
  return {
    name: String(source?.name || name).trim(),
    level: Math.min(9, Math.max(0, Number(source?.level) || 0)),
    school: String(source?.school || "Unknown").trim(),
    components: String(source?.components || "—").trim(),
    cast: String(source?.cast || "1 action").trim(),
    concentration: source?.concentration === true,
    duration: String(source?.duration || "Instantaneous").trim(),
    range: String(source?.range || "Self").trim(),
    ritual: source?.ritual === true,
    material: String(source?.material || "").trim(),
    description: String(source?.description || "No description has been added yet.").trim(),
    upcast: String(source?.upcast || "").trim(),
    classes: Array.isArray(source?.classes) ? source.classes.map((item) => String(item).trim()).filter(Boolean) : [],
    book: String(source?.book || (isCustom ? "Tandora Homebrew" : "2014/legacy rules")).trim(),
    saves: Array.isArray(source?.saves) ? source.saves.map((item) => String(item).toUpperCase()).filter(Boolean) : [],
    attack: ["melee", "ranged"].includes(source?.attack) ? source.attack : "",
    damageFormula: String(source?.damageFormula || firstDamageRoll?.formula || inferredSpellDamage(source)?.formula || "").trim(),
    damageType: String(source?.damageType || firstDamageRoll?.damageType || inferredSpellDamage(source)?.type || "").trim(),
    healingFormula: String(source?.healingFormula || firstHealingRoll?.formula || inferredSpellHealing(source) || "").trim(),
    rolls: extractedRolls,
    saveDamage: ["none", "half", "full"].includes(source?.saveDamage) ? source.saveDamage : inferredSpellSaveDamage(source),
    isCustom,
    campaignSpellId: String(source?.campaignSpellId || ""),
    campaignCreatedBy: String(source?.campaignCreatedBy || ""),
    campaignCreatedBySheetId: String(source?.campaignCreatedBySheetId || ""),
    campaignApproved: source?.campaignApproved === true,
    campaignApprovedAt: String(source?.campaignApprovedAt || ""),
    alwaysPreparedSource: String(spell?.alwaysPreparedSource || ""),
    alwaysPreparedAutoAdded: spell?.alwaysPreparedAutoAdded === true,
    grantedByFeatureId: String(spell?.grantedByFeatureId || ""),
    countsAgainstKnown: spell?.countsAgainstKnown !== false,
    ...normalizeSpellCastingFields(typeof spell === "object" ? spell : {}),
  };
}

function inferredSpellDamage(spell) {
  const text = `${spell?.description || ""} ${spell?.upcast || ""}`;
  const typed = text.match(/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\s+damage\b/i);
  if (typed) return { formula: typed[1].replace(/\s+/g, " "), type: titleWords(typed[2]) };
  const damageThenDice = text.match(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\s+damage\s+(?:equal\s+to\s+)?(\d+d\d+(?:\s*[+-]\s*(?:\d+|(?:your\s+)?spellcasting ability modifier))?)/i);
  if (damageThenDice) return { formula: damageThenDice[2].replace(/\s+/g, " "), type: titleWords(damageThenDice[1]) };
  const multiType = text.match(/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+(?:acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)(?:\s*(?:,|or)\s*(?:acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder))+\s+damage\b/i);
  if (multiType) return { formula: multiType[1].replace(/\s+/g, " "), type: "Chosen type" };
  const untyped = text.match(/\b(\d+d\d+(?:\s*[+-]\s*(?:\d+|(?:your\s+)?spellcasting ability modifier))?)\s+(?:extra\s+)?damage\b/i)
    || text.match(/\b(?:base\s+)?damage\s+(?:is|equals?)\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
  return untyped ? { formula: untyped[1].replace(/\s+/g, " "), type: "Varies" } : { formula: "", type: "" };
}

function inferredSpellSaveDamage(spell) {
  const description = String(spell?.description || "");
  if (/half\s+(?:as\s+much\s+)?damage\s+on\s+a\s+successful/i.test(description)
      || /successful\s+(?:saving throw|save)[^.]{0,80}half\s+(?:as\s+much\s+)?damage/i.test(description)) return "half";
  return "none";
}

function inferredSpellHealing(spell) {
  const text = `${spell?.description || ""} ${spell?.upcast || ""}`;
  const match = text.match(/\b(?:regains?|restore(?:s|d)?)\b[^.]{0,100}?\b(?:hit points|hp)\s+(?:equal\s+to\s+)?(\d+d\d+(?:\s*[+-]\s*(?:\d+|(?:your\s+)?spellcasting ability modifier))?)/i)
    || text.match(/\b(?:regains?|restore(?:s|d)?)\b[^.]{0,100}?\b(\d+d\d+(?:\s*[+-]\s*(?:\d+|(?:your\s+)?spellcasting ability modifier))?)\s+(?:hit points|hp)\b/i)
    || text.match(/\b(\d+d\d+(?:\s*[+-]\s*(?:\d+|(?:your\s+)?spellcasting ability modifier))?)\s+(?:hit points|hp)\b/i);
  return match ? match[1].replace(/\s+/g, " ") : "";
}

function legacyInventoryParts(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(\d+)\s+(.+)$/);
  return match ? { quantity: Math.max(0, Number(match[1]) || 0), name: match[2].trim() } : { quantity: 1, name: text };
}

function suggestedInventoryWeight(name) {
  const normalized = String(name || "").toLowerCase();
  if (/\b(cp|sp|ep|gp|pp|coin|coins|gold|silver|copper|electrum|platinum)\b/.test(normalized)) return 0.02;
  if (/potion/.test(normalized)) return 0.5;
  return 0;
}

function normalizeInventoryItem(item) {
  const legacy = typeof item === "string" ? legacyInventoryParts(item) : null;
  const source = legacy ? { ...legacy } : (item || {});
  const maxCharges = Math.max(0, Math.floor(Number(source.maxCharges) || 0));
  const effectRows = Array.isArray(source.effectRows) ? source.effectRows.map((row, index) => ({
    id: String(row?.id || `effect-${index + 1}-${makeEntryId()}`),
    min: Math.max(1, Math.floor(Number(row?.min) || index + 1)),
    max: Math.max(1, Math.floor(Number(row?.max) || Number(row?.min) || index + 1)),
    name: String(row?.name || `Effect ${index + 1}`).trim(),
    description: String(row?.description || "").trim(),
  })) : [];
  const name = String(source.name || "Unnamed item").trim();
  const spellcastingSource = source.spellcasting && typeof source.spellcasting === "object" ? source.spellcasting : {};
  const itemSlots = Array.from({ length: 9 }, (_, index) => {
    const incoming = Array.isArray(spellcastingSource.slots) ? spellcastingSource.slots[index] : null;
    const maximum = Math.max(0, Math.floor(Number(incoming?.max) || 0));
    return { level: index + 1, max: maximum, used: Math.min(maximum, Math.max(0, Math.floor(Number(incoming?.used) || 0))) };
  });
  const itemSpells = Array.isArray(spellcastingSource.spells) ? spellcastingSource.spells.map((spell) => ({
    ...normalizeSpellRecord(spell),
    id: String(spell?.id || makeEntryId()),
    itemResource: ITEM_SPELL_RESOURCES.has(spell?.itemResource) ? spell.itemResource : "slot",
  })) : [];
  const coinSource = source.coin && typeof source.coin === "object" ? source.coin : {};
  const normalizeCoinFace = (face, fallback) => ({
    name: String(face?.name || fallback).trim(),
    description: String(face?.description || "").trim(),
    backlash: String(face?.backlash || "").trim(),
  });
  return {
    id: String(source.id || makeEntryId()),
    name,
    quantity: Math.max(0, Number(source.quantity) || 0),
    unitWeight: source.unitWeight == null || source.unitWeight === "" ? suggestedInventoryWeight(name) : Math.max(0, Number(source.unitWeight) || 0),
    unitVolume: Math.max(0, Number(source.unitVolume) || 0),
    location: INVENTORY_LOCATIONS.has(source.location) ? source.location : "carried",
    notes: String(source.notes || "").trim(),
    effectEnabled: source.effectEnabled === true,
    effectMode: INVENTORY_EFFECT_MODES.has(source.effectMode) ? source.effectMode : "random",
    fixedEffectName: String(source.fixedEffectName || "Use item").trim(),
    fixedEffectDescription: String(source.fixedEffectDescription || "").trim(),
    effectDie: INVENTORY_EFFECT_DICE.includes(Math.floor(Number(source.effectDie))) ? Math.floor(Number(source.effectDie)) : 4,
    effectRows,
    effectSpend: INVENTORY_SPEND_MODES.has(source.effectSpend) ? source.effectSpend : "none",
    maxCharges,
    currentCharges: Math.min(maxCharges, Math.max(0, Math.floor(Number(source.currentCharges) || 0))),
    recharge: ["shortRest", "longRest"].includes(source.recharge) ? source.recharge : "manual",
    coin: {
      heads: normalizeCoinFace(coinSource.heads, "Heads"),
      tails: normalizeCoinFace(coinSource.tails, "Tails"),
    },
    spellcasting: {
      enabled: spellcastingSource.enabled === true,
      mode: ITEM_SPELL_MODES.has(spellcastingSource.mode) ? spellcastingSource.mode : "slots",
      storageCapacity: Math.max(1, Math.floor(Number(spellcastingSource.storageCapacity) || 5)),
      ability: String(spellcastingSource.ability || "Item").trim(),
      attackBonus: String(spellcastingSource.attackBonus ?? "").trim(),
      saveDc: String(spellcastingSource.saveDc ?? "").trim(),
      recharge: spellcastingSource.recharge === "shortRest" ? "shortRest" : "longRest",
      slots: itemSlots,
      spells: itemSpells,
    },
    statBonuses: normalizeTemporaryStatBonuses(source.statBonuses),
    damageResistances: [...new Set((Array.isArray(source.damageResistances) ? source.damageResistances : [])
      .map((type) => titleWords(type)).filter((type) => DAMAGE_TYPES.includes(type)))],
    resistancesActive: source.resistancesActive === true,
    linkedAttackId: String(source.linkedAttackId || ""),
    isWeapon: source.isWeapon === true,
  };
}

function tankardLastCallItem() {
  return normalizeInventoryItem({
    name: "Tankard of the Last Call",
    quantity: 1,
    notes: "Once per long rest, roll a d4 and resolve the result.",
    effectEnabled: true,
    effectDie: 4,
    effectSpend: "charge",
    maxCharges: 1,
    currentCharges: 1,
    recharge: "longRest",
    effectRows: [
      { min: 1, max: 1, name: "Liquid Courage", description: "Gain advantage on your next attack roll." },
      { min: 2, max: 2, name: "Drunken Fortitude", description: "Gain 1d8 + CON modifier temporary hit points." },
      { min: 3, max: 3, name: "Slurred Time", description: "Attacks against you have disadvantage until your next turn." },
      { min: 4, max: 4, name: "Drunken Reflexes", description: "Take the Dodge action as a bonus action." },
    ],
  });
}

const FEATURED_INVENTORY_NAMES = new Set([
  "Custom item", "Custom magical item", "Tankard of the Last Call", "Bag of Holding",
  "Gold pieces (gp)", "Backpack", "Potion of healing", "Arrows", "Shield", "Leather armor",
  "Explorer's pack", "Thieves' tools",
]);

function availableInventoryCatalogEntries() {
  return INVENTORY_CATALOG_ENTRIES.filter((entry) => !entry.dmOnly || canEditCharacterBuild());
}

function inventoryCatalogSearchText(entry) {
  return `${entry.name} ${entry.category} ${entry.notes || ""}`.toLowerCase();
}

function matchingInventoryCatalogEntries(query) {
  const entries = availableInventoryCatalogEntries();
  const search = String(query || "").trim().toLowerCase();
  if (!search) {
    const featured = entries.filter((entry) => entry.featured || FEATURED_INVENTORY_NAMES.has(entry.name));
    return featured.slice(0, 14);
  }
  const terms = search.split(/\s+/).filter(Boolean);
  return entries
    .filter((entry) => terms.every((term) => inventoryCatalogSearchText(entry).includes(term)))
    .sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      const aScore = aName === search ? 0 : aName.startsWith(search) ? 1 : aName.includes(search) ? 2 : 3;
      const bScore = bName === search ? 0 : bName.startsWith(search) ? 1 : bName.includes(search) ? 2 : 3;
      return aScore - bScore || aName.length - bName.length || a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
    });
}

function inventoryCatalogMeta(entry) {
  const weight = Number(entry.unitWeight) > 0 ? ` · ${compactNumber(entry.unitWeight)} lb each` : "";
  return `${entry.category}${weight}`;
}

function setInventoryCatalogSelection(entry) {
  inventoryCatalogSelectedId = entry.id;
  elements.inventoryCatalogSearch.value = entry.name;
  elements.inventoryCatalogNote.textContent = `${inventoryCatalogMeta(entry)} · Ready to add`;
  elements.inventoryCatalogResults.hidden = true;
  elements.inventoryCatalogSearch.setAttribute("aria-expanded", "false");
}

function renderInventoryCatalogResults(open = true) {
  const query = elements.inventoryCatalogSearch.value;
  const allEntries = availableInventoryCatalogEntries();
  const matches = matchingInventoryCatalogEntries(query);
  inventoryCatalogResultIds = matches.slice(0, 18).map((entry) => entry.id);
  elements.inventoryCatalogResults.replaceChildren();

  const summary = document.createElement("div");
  summary.className = "inventory-catalog-summary";
  summary.textContent = query.trim()
    ? `${matches.length} match${matches.length === 1 ? "" : "es"}`
    : `Popular choices · ${allEntries.length} searchable items`;
  elements.inventoryCatalogResults.append(summary);

  for (const entry of matches.slice(0, 18)) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "inventory-catalog-option";
    option.setAttribute("role", "option");
    option.dataset.catalogId = entry.id;
    const identity = document.createElement("span");
    identity.className = "inventory-catalog-option-name";
    identity.textContent = entry.name;
    const meta = document.createElement("span");
    meta.className = "inventory-catalog-option-meta";
    meta.textContent = inventoryCatalogMeta(entry);
    option.append(identity, meta);
    option.addEventListener("click", () => {
      setInventoryCatalogSelection(entry);
      elements.addInventoryItem.focus();
    });
    elements.inventoryCatalogResults.append(option);
  }

  if (!matches.length) {
    const empty = document.createElement("div");
    empty.className = "inventory-catalog-empty";
    empty.textContent = `No catalogue match. “${query.trim()}” can still be added as a custom item.`;
    elements.inventoryCatalogResults.append(empty);
  }

  elements.inventoryCatalogResults.hidden = !open;
  elements.inventoryCatalogSearch.setAttribute("aria-expanded", open ? "true" : "false");
  if (!open && !inventoryCatalogSelectedId) {
    const dmCount = INVENTORY_CATALOG_ENTRIES.filter((entry) => entry.dmOnly).length;
    elements.inventoryCatalogNote.textContent = canEditCharacterBuild()
      ? `${allEntries.length} standard and Tandora items · custom items welcome`
      : `${allEntries.length} standard items · ${dmCount} campaign loot presets are DM-managed`;
  }
}

function inventoryItemFromCatalog(entry) {
  if (entry.kind === "tankard") return tankardLastCallItem();
  if (entry.kind === "customMagic") {
    return normalizeInventoryItem({
      name: "New magical item",
      quantity: 1,
      notes: "Describe the item's appearance, rules, and activation here.",
      effectEnabled: true,
      effectDie: 4,
      effectRows: [{ min: 1, max: 4, name: "Magical effect", description: "Describe what happens when this item is used." }],
    });
  }
  if (entry.kind === "fixedMagic") {
    return normalizeInventoryItem({
      name: entry.name,
      quantity: entry.quantity,
      unitWeight: entry.unitWeight,
      unitVolume: entry.unitVolume,
      notes: entry.notes,
      effectEnabled: true,
      effectDie: 4,
      effectSpend: "charge",
      maxCharges: 1,
      currentCharges: 1,
      recharge: "longRest",
      effectRows: [{ min: 1, max: 4, name: entry.activation?.name || "Use item", description: entry.activation?.description || entry.notes }],
    });
  }
  if (entry.kind === "custom") return normalizeInventoryItem({ name: "New item", quantity: 1 });
  return normalizeInventoryItem({
    name: entry.name,
    quantity: entry.quantity,
    unitWeight: entry.unitWeight,
    unitVolume: entry.unitVolume,
    notes: entry.notes,
  });
}

function attackFromWeapon(name, weapon) {
  return applyStandardWeapon({
    id: makeEntryId(), linkedInventoryItemId: "", isWeapon: true,
    name, catalogKey: "", attackBonus: 0, damage: "", damageType: "", range: "", notes: "",
    attackMode: "melee", attackProficient: true, attackExtraBonus: 0, damageAbilityMode: "auto", damageExtraBonus: 0,
    usesCharges: false, currentCharges: 0, maxCharges: 0, recharge: "manual", rechargeNotes: "",
    gainChargeOnHit: false, chargeActions: [], hitEffects: [],
  }, weapon);
}

function linkWeaponToInventory(attack, inventoryItem = null) {
  const item = inventoryItem || normalizeInventoryItem({ name: attack.name || "New weapon", quantity: 1 });
  item.name = attack.name || item.name;
  item.isWeapon = true;
  item.linkedAttackId = attack.id;
  attack.isWeapon = true;
  attack.linkedInventoryItemId = item.id;
  if (!sheetState.inventory.some((candidate) => candidate.id === item.id)) sheetState.inventory.push(item);
  if (!sheetState.attacks.some((candidate) => candidate.id === attack.id)) sheetState.attacks.push(attack);
  return { attack, item };
}

function removeLinkedWeapon(attack) {
  if (!attack) return;
  sheetState.inventory = sheetState.inventory.filter((item) => item.id !== attack.linkedInventoryItemId && item.linkedAttackId !== attack.id);
  sheetState.attacks = sheetState.attacks.filter((candidate) => candidate.id !== attack.id);
}

function resetInventoryCatalogPicker() {
  inventoryCatalogSelectedId = "";
  inventoryCatalogResultIds = [];
  elements.inventoryCatalogSearch.value = "";
  renderInventoryCatalogResults(false);
}

function addInventoryCatalogItem({ useFirstMatch = false } = {}) {
  const typedName = elements.inventoryCatalogSearch.value.trim();
  let entry = INVENTORY_CATALOG_BY_ID.get(inventoryCatalogSelectedId) || null;
  if (entry && entry.name !== typedName) entry = null;
  if (!entry && typedName) {
    entry = availableInventoryCatalogEntries().find((candidate) => candidate.name.toLowerCase() === typedName.toLowerCase()) || null;
  }
  if (!entry && useFirstMatch && inventoryCatalogResultIds.length) {
    entry = INVENTORY_CATALOG_BY_ID.get(inventoryCatalogResultIds[0]) || null;
  }

  if (entry?.kind === "bag") {
    resetInventoryCatalogPicker();
    elements.partyBagPanel.scrollIntoView({ behavior: "smooth", block: "center" });
    notify("The campaign uses one shared Bag of Holding. Assign its carrier and place any item inside with that item's Location control.");
    return;
  }

  const inventoryItem = entry
    ? inventoryItemFromCatalog(entry)
    : normalizeInventoryItem({ name: typedName || "New item", quantity: 1 });
  const weapon = standardWeaponFor(inventoryItem.name);
  if (weapon) linkWeaponToInventory(attackFromWeapon(inventoryItem.name, weapon), inventoryItem);
  else sheetState.inventory.push(inventoryItem);
  renderInventory();
  markDirty();
  resetInventoryCatalogPicker();
  elements.inventoryList.querySelector(".inventory-item:last-child .inventory-field--name input")?.focus();
  if (entry?.kind === "tankard") notify("Tankard of the Last Call added with its complete d4 table and long-rest charge.");
  else if (entry?.kind === "fixedMagic") notify(`${entry.name} added with its long-rest use tracker.`);
  else notify(`${inventoryItem.name} added to inventory.`);
}

function blankCompanion() {
  return {
    id: makeEntryId(), name: "New Companion", role: "Other", form: "", creatureType: "", size: "",
    armorClass: 10, maxHp: 1, currentHp: 1, tempHp: 0, speed: "30 ft",
    abilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 },
    senses: "", skills: "", attacks: "", combatAttacks: [], inventory: [],
    spellcasting: { enabled: false, ability: "wisdom", attackBonus: "", saveDc: "", spells: [], slots: [] },
    features: "", description: "", conditions: [], notes: "", active: true,
  };
}

function catCompanion() {
  return {
    ...blankCompanion(),
    name: "Donus",
    role: "Familiar",
    form: "Cat",
    creatureType: "Beast (or celestial, fey, or fiend when summoned by Find Familiar)",
    size: "Tiny",
    armorClass: 12,
    maxHp: 2,
    currentHp: 2,
    speed: "40 ft · climb 30 ft",
    abilities: { strength: 3, dexterity: 15, constitution: 10, intelligence: 3, wisdom: 12, charisma: 7 },
    senses: "Passive Perception 13",
    skills: "Perception +3 · Stealth +4",
    attacks: "Claws · Melee Weapon Attack: +0 to hit, reach 5 ft, one target · 1 slashing damage",
    combatAttacks: [{ id: makeEntryId(), name: "Claws", attackBonus: "+0", damageFormula: "1", damageType: "slashing", range: "5 ft", notes: "One target." }],
    features: "Keen Smell · Advantage on Wisdom (Perception) checks that rely on smell.",
    description: "A cat familiar. The DM can rename this preset or adjust it for Severus and Donus.",
  };
}

function normalizeCompanion(companion) {
  const base = mergeObject(blankCompanion(), companion || {});
  const maximum = Math.max(1, Math.floor(Number(base.maxHp) || 1));
  const spellcastingSource = base.spellcasting && typeof base.spellcasting === "object" ? base.spellcasting : {};
  return {
    id: String(base.id || makeEntryId()),
    name: String(base.name || "Companion").trim(),
    role: COMPANION_ROLES.has(base.role) ? base.role : "Other",
    form: String(base.form || "").trim(),
    creatureType: String(base.creatureType || "").trim(),
    size: String(base.size || "").trim(),
    armorClass: Math.max(0, Math.floor(Number(base.armorClass) || 0)),
    maxHp: maximum,
    currentHp: Math.min(maximum, Math.max(0, Math.floor(Number(base.currentHp) || 0))),
    tempHp: Math.max(0, Math.floor(Number(base.tempHp) || 0)),
    speed: String(base.speed || "").trim(),
    abilities: Object.fromEntries(Object.keys(ABILITY_LABELS).map((ability) => [ability, Math.max(1, Math.floor(Number(base.abilities?.[ability]) || 10))])),
    senses: String(base.senses || "").trim(),
    skills: String(base.skills || "").trim(),
    attacks: String(base.attacks || "").trim(),
    combatAttacks: Array.isArray(base.combatAttacks) ? base.combatAttacks.map((attack) => ({
      id: String(attack?.id || makeEntryId()),
      name: String(attack?.name || "Attack").trim(),
      attackBonus: String(attack?.attackBonus ?? "").trim(),
      damageFormula: String(attack?.damageFormula || "").trim(),
      damageType: String(attack?.damageType || "").trim(),
      range: String(attack?.range || "").trim(),
      notes: String(attack?.notes || "").trim(),
    })) : [],
    inventory: Array.isArray(base.inventory) ? base.inventory.map((item) => ({
      id: String(item?.id || makeEntryId()),
      name: String(item?.name || "Item").trim(),
      quantity: Math.max(0, Math.floor(Number(item?.quantity) || 0)),
      notes: String(item?.notes || "").trim(),
    })) : [],
    spellcasting: {
      enabled: spellcastingSource.enabled === true,
      ability: Object.hasOwn(ABILITY_LABELS, spellcastingSource.ability) ? spellcastingSource.ability : "wisdom",
      attackBonus: String(spellcastingSource.attackBonus ?? "").trim(),
      saveDc: String(spellcastingSource.saveDc ?? "").trim(),
      spells: Array.isArray(spellcastingSource.spells) ? spellcastingSource.spells.map((spell) => ({ ...normalizeSpellRecord(spell), id: String(spell?.id || makeEntryId()) })) : [],
      slots: Array.from({ length: 9 }, (_, index) => {
        const incoming = Array.isArray(spellcastingSource.slots) ? spellcastingSource.slots[index] : null;
        const max = Math.max(0, Math.floor(Number(incoming?.max) || 0));
        return { level: index + 1, max, used: Math.min(max, Math.max(0, Math.floor(Number(incoming?.used) || 0))) };
      }),
    },
    features: String(base.features || "").trim(),
    description: String(base.description || "").trim(),
    conditions: Array.isArray(base.conditions) ? base.conditions.map((condition) => String(condition).trim()).filter(Boolean) : [],
    notes: String(base.notes || "").trim(),
    active: base.active !== false,
  };
}

function defaultSheet(playerName = "") {
  return {
    identity: {
      name: "New Adventurer",
      player: playerName,
      campaign: "Secrets of the Time Accord",
      ancestry: "",
      race: "",
      subrace: "",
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
    exhaustion: 0,
    inspiration: false,
    inspirationHeld: 0,
    skills: Object.fromEntries(SKILL_DEFINITIONS.map(({ key }) => [key, { proficiency: 0, rollMode: "normal" }])),
    savingThrows: Object.fromEntries(SAVE_DEFINITIONS.map(({ key }) => [key, { proficiency: 0, rollMode: "normal" }])),
    attacks: [],
    classResources: {},
    spells: [],
    spellSlots: Array.from({ length: 9 }, (_, index) => ({ level: index + 1, used: 0, max: 0 })),
    inventory: [],
    bagOfHolding: { enabled: false, name: "Bag of Holding", maxWeight: 500, maxVolume: 64, exteriorWeight: 15 },
    companions: [],
    features: [],
    customFeatures: [],
    choices: {},
    training: {
      background: "",
      feats: [],
      tools: [],
      languages: [],
      armor: [],
      weapons: [],
      other: [],
    },
    bioEntries: [],
    notes: "",
    settings: {
      autoSpellSlots: true, autoHitPoints: false, hitPointAdjustment: 0, inspirationDie: 0,
      autoDerivedVitals: { speed: true, initiative: true, passivePerception: true, proficiencyBonus: true },
      spellsKnownOverride: null,
      layouts: {},
      deathLockOverride: false,
      hideNpcRollsFromPlayers: false,
      confirmedChoices: {},
      activeAutomaticFeatures: {},
      privateDeathSaves: {
        enabled: false,
        revealRollToPlayer: false,
        successCode: "Long live the Black Pearl",
        failureCode: "Dead men tell no tales",
      },
    },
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
  if (!normalized.identity.race && normalized.identity.ancestry) {
    const ancestryResolution = deriveCharacterFeatures({ race: normalized.identity.ancestry });
    normalized.identity.race = ancestryResolution.resolved.race || normalized.identity.ancestry;
    if (!normalized.identity.subrace) normalized.identity.subrace = ancestryResolution.resolved.subrace || "";
  }
  normalized.settings = normalized.settings && typeof normalized.settings === "object" ? normalized.settings : {};
  normalized.settings.autoSpellSlots = normalized.settings.autoSpellSlots !== false;
  normalized.settings.autoHitPoints = normalized.settings.autoHitPoints === true;
  normalized.settings.hitPointAdjustment = Math.round(Number(normalized.settings.hitPointAdjustment) || 0);
  const autoDerived = normalized.settings.autoDerivedVitals && typeof normalized.settings.autoDerivedVitals === "object"
    ? normalized.settings.autoDerivedVitals
    : {};
  normalized.settings.autoDerivedVitals = Object.fromEntries(
    ["speed", "initiative", "passivePerception", "proficiencyBonus"].map((field) => [field, autoDerived[field] !== false]),
  );
  normalized.settings.spellsKnownOverride = normalized.settings.spellsKnownOverride == null || normalized.settings.spellsKnownOverride === ""
    ? null
    : Math.max(0, Math.floor(Number(normalized.settings.spellsKnownOverride) || 0));
  normalized.settings.layouts = normalized.settings.layouts && typeof normalized.settings.layouts === "object" && !Array.isArray(normalized.settings.layouts)
    ? normalized.settings.layouts
    : {};
  normalized.settings.deathLockOverride = normalized.settings.deathLockOverride === true;
  normalized.settings.hideNpcRollsFromPlayers = normalized.settings.hideNpcRollsFromPlayers === true;
  normalized.settings.confirmedChoices = normalized.settings.confirmedChoices && typeof normalized.settings.confirmedChoices === "object" && !Array.isArray(normalized.settings.confirmedChoices)
    ? Object.fromEntries(Object.entries(normalized.settings.confirmedChoices).map(([key, value]) => [String(key), value === true]))
    : {};
  normalized.settings.activeAutomaticFeatures = normalized.settings.activeAutomaticFeatures && typeof normalized.settings.activeAutomaticFeatures === "object" && !Array.isArray(normalized.settings.activeAutomaticFeatures)
    ? Object.fromEntries(Object.entries(normalized.settings.activeAutomaticFeatures).map(([key, value]) => [String(key), value === true]))
    : {};
  normalized.settings.inspirationDie = INSPIRATION_DICE.has(Number(normalized.settings.inspirationDie)) ? Number(normalized.settings.inspirationDie) : 0;
  normalized.settings.privateDeathSaves = normalized.settings.privateDeathSaves && typeof normalized.settings.privateDeathSaves === "object"
    ? normalized.settings.privateDeathSaves
    : {};
  normalized.settings.privateDeathSaves.enabled = normalized.settings.privateDeathSaves.enabled === true;
  normalized.settings.privateDeathSaves.revealRollToPlayer = normalized.settings.privateDeathSaves.revealRollToPlayer === true;
  normalized.settings.privateDeathSaves.successCode = String(normalized.settings.privateDeathSaves.successCode || "Long live the Black Pearl").trim().slice(0, 160);
  normalized.settings.privateDeathSaves.failureCode = String(normalized.settings.privateDeathSaves.failureCode || "Dead men tell no tales").trim().slice(0, 160);
  normalized.conditions = Array.isArray(normalized.conditions)
    ? [...new Set(normalized.conditions.map((condition) => String(condition).trim()).filter(Boolean))]
    : [];
  normalized.exhaustion = Math.min(6, Math.max(0, Math.floor(Number(normalized.exhaustion) || 0)));
  normalized.inspirationHeld = Math.max(0, Math.floor(Number(normalized.inspirationHeld) || 0));
  normalized.classResources = normalized.classResources && typeof normalized.classResources === "object" && !Array.isArray(normalized.classResources)
    ? Object.fromEntries(Object.entries(normalized.classResources).map(([key, state]) => [String(key), {
      current: Math.max(0, Math.floor(Number(state?.current) || 0)),
      maximum: state?.maximum == null ? null : Math.max(0, Math.floor(Number(state.maximum) || 0)),
    }]))
    : {};
  const sourceInventory = Array.isArray(normalized.inventory) ? normalized.inventory : [];
  const hadLegacyBag = sourceInventory.some((item) => typeof item === "string" && /^bag of holding$/i.test(item.trim()));
  normalized.inventory = sourceInventory
    .filter((item) => !(typeof item === "string" && /^bag of holding$/i.test(item.trim())))
    .map(normalizeInventoryItem);
  normalized.bagOfHolding = normalized.bagOfHolding && typeof normalized.bagOfHolding === "object"
    ? normalized.bagOfHolding
    : {};
  normalized.bagOfHolding = {
    enabled: normalized.bagOfHolding.enabled === true || hadLegacyBag,
    name: String(normalized.bagOfHolding.name || "Bag of Holding").trim(),
    maxWeight: Math.max(1, Number(normalized.bagOfHolding.maxWeight) || 500),
    maxVolume: Math.max(1, Number(normalized.bagOfHolding.maxVolume) || 64),
    exteriorWeight: Math.max(0, Number(normalized.bagOfHolding.exteriorWeight) || 15),
  };
  normalized.companions = Array.isArray(normalized.companions) ? normalized.companions.map(normalizeCompanion) : [];
  normalized.features = Array.isArray(normalized.features) ? normalized.features : [];
  normalized.choices = normalized.choices && typeof normalized.choices === "object" && !Array.isArray(normalized.choices)
    ? normalized.choices
    : {};
  if (/dragonborn/i.test(String(normalized.identity.race || "")) && !String(normalized.identity.subrace || "").trim()) {
    const ancestryChoice = String(normalized.choices.draconic_ancestry || normalized.choices.dragon_ancestor || "").trim().toLowerCase();
    const color = ["black", "blue", "brass", "bronze", "copper", "gold", "green", "red", "silver", "white"]
      .find((candidate) => ancestryChoice.includes(candidate));
    if (color) normalized.identity.subrace = `${titleWords(color)} Dragonborn (PHB)`;
  }
  normalized.inspiration = normalized.inspiration === true;
  normalized.skills = Object.fromEntries(SKILL_DEFINITIONS.map(({ key }) => {
    const existing = normalized.skills?.[key] || {};
    return [key, {
      proficiency: Math.min(2, Math.max(0, Number(existing.proficiency) || 0)),
      rollMode: CHECK_MODES.has(existing.rollMode) ? existing.rollMode : "normal",
    }];
  }));
  normalized.savingThrows = Object.fromEntries(SAVE_DEFINITIONS.map(({ key }) => {
    const existing = normalized.savingThrows?.[key] || {};
    return [key, {
      proficiency: Math.min(1, Math.max(0, Number(existing.proficiency) || 0)),
      rollMode: CHECK_MODES.has(existing.rollMode) ? existing.rollMode : "normal",
    }];
  }));
  normalized.training = normalized.training && typeof normalized.training === "object" && !Array.isArray(normalized.training)
    ? normalized.training
    : {};
  normalized.training.background = String(normalized.training.background || normalized.identity.background || "").trim();
  for (const { key } of TRAINING_DEFINITIONS) {
    normalized.training[key] = Array.isArray(normalized.training[key])
      ? normalized.training[key].map((item) => String(item).trim()).filter(Boolean)
      : [];
  }
  if (!normalized.training.feats.length && normalized.choices.feat) {
    normalized.training.feats = (Array.isArray(normalized.choices.feat) ? normalized.choices.feat : String(normalized.choices.feat).split(","))
      .map((item) => String(item).trim())
      .filter(Boolean);
  }
  normalized.bioEntries = Array.isArray(normalized.bioEntries)
    ? normalized.bioEntries.map((entry) => ({
      id: String(entry?.id || makeEntryId()),
      text: String(entry?.text || "").trim(),
      authorId: String(entry?.authorId || ""),
      authorName: String(entry?.authorName || (entry?.authorRole === "dm" ? "DM" : "Player")),
      authorRole: entry?.authorRole === "dm" ? "dm" : "player",
      createdAt: String(entry?.createdAt || new Date().toISOString()),
    })).filter((entry) => entry.text)
    : [];
  const sourceAttacks = Array.isArray(normalized.attacks) ? normalized.attacks : [];
  normalized.attacks = sourceAttacks.map((attack) => {
    if (typeof attack === "string") attack = { name: attack };
    const standardWeapon = standardWeaponFor(attack?.name);
    const maxCharges = Math.max(0, Math.floor(Number(attack?.maxCharges) || 0));
    const chargeActions = Array.isArray(attack?.chargeActions) ? attack.chargeActions.map((action) => {
      const legacyArcCount = Math.min(20, Math.max(0, Math.floor(Number(action?.arcCount) || 0)));
      const backlashSaveAbility = Object.hasOwn(ABILITY_LABELS, action?.backlashSaveAbility) ? action.backlashSaveAbility : "";
      return {
        id: String(action?.id || makeEntryId()),
        name: String(action?.name || "").trim(),
        cost: Math.max(1, Math.floor(Number(action?.cost) || 1)),
        damage: String(action?.damage || "").trim(),
        damageType: String(action?.damageType || attack?.damageType || "").trim(),
        secondaryEnabled: action?.secondaryEnabled === true || legacyArcCount > 0,
        secondaryLabel: String(action?.secondaryLabel || (legacyArcCount ? "Arc" : "Secondary target")).trim(),
        secondaryCount: Math.min(20, Math.max(0, Math.floor(Number(action?.secondaryCount ?? legacyArcCount) || 0))),
        secondaryDamage: String(action?.secondaryDamage || action?.arcDamage || "").trim(),
        secondaryDamageType: String(action?.secondaryDamageType || action?.damageType || attack?.damageType || "").trim(),
        backlashEnabled: action?.backlashEnabled === true,
        backlashSecret: action?.backlashSecret === true,
        backlashRollFormula: String(action?.backlashRollFormula || "").trim(),
        backlashAskDm: action?.backlashAskDm === true,
        backlashName: String(action?.backlashName || "Backlash").trim(),
        backlashTrigger: String(action?.backlashTrigger || "When this release is used").trim(),
        backlashSaveAbility,
        backlashSaveDc: Math.max(1, Math.floor(Number(action?.backlashSaveDc) || 10)),
        backlashDamage: String(action?.backlashDamage || "").trim(),
        backlashDamageType: String(action?.backlashDamageType || "").trim(),
        backlashSuccessDamage: ["none", "half", "full"].includes(action?.backlashSuccessDamage) ? action.backlashSuccessDamage : "none",
        backlashFailureEffect: String(action?.backlashFailureEffect || "").trim(),
        backlashSuccessEffect: String(action?.backlashSuccessEffect || "").trim(),
        backlashOutcomes: Array.isArray(action?.backlashOutcomes) ? action.backlashOutcomes.map(normalizeBacklashOutcome) : [],
        notes: String(action?.notes || "").trim(),
      };
    }) : [];
    const hitEffects = Array.isArray(attack?.hitEffects) ? attack.hitEffects.map((effect) => {
      const saveAbility = Object.hasOwn(ABILITY_LABELS, effect?.saveAbility) ? effect.saveAbility : "";
      const successDamage = ["none", "half", "full"].includes(effect?.successDamage) ? effect.successDamage : "none";
      return {
        name: String(effect?.name || "").trim(),
        saveAbility,
        saveDc: Math.max(1, Math.floor(Number(effect?.saveDc) || 10)),
        damage: String(effect?.damage || "").trim(),
        damageType: String(effect?.damageType || "").trim(),
        successDamage,
        failureEffect: String(effect?.failureEffect || "").trim(),
        successEffect: String(effect?.successEffect || "").trim(),
        duration: String(effect?.duration || "").trim(),
        notes: String(effect?.notes || "").trim(),
      };
    }) : [];
    const normalizedAttack = {
      id: String(attack?.id || makeEntryId()),
      npcSourceFeatureId: String(attack?.npcSourceFeatureId || ""),
      npcSourceGroup: String(attack?.npcSourceGroup || ""),
      linkedInventoryItemId: String(attack?.linkedInventoryItemId || ""),
      isWeapon: attack?.isWeapon !== false && attack?.attackMode !== "spell",
      name: String(attack?.name || "").trim(),
      catalogKey: String(attack?.catalogKey || (standardWeapon ? normalizeCatalogKey(standardWeapon.name) : "")),
      attackBonus: Number(attack?.attackBonus) || 0,
      attackMode: ["melee", "ranged", "finesse", "spell", "custom"].includes(attack?.attackMode)
        ? attack.attackMode
        : standardWeaponMode(standardWeapon),
      attackProficient: attack?.attackProficient == null ? Boolean(standardWeapon) : attack.attackProficient === true,
      attackExtraBonus: Number(attack?.attackExtraBonus) || 0,
      damage: String(attack?.damage || "").trim(),
      damageAbilityMode: ["auto", "strength", "dexterity", "spell", "none"].includes(attack?.damageAbilityMode)
        ? attack.damageAbilityMode
        : standardWeapon && !/[+-]\s*\d+\s*$/.test(String(attack?.damage || "")) ? "auto" : "none",
      damageExtraBonus: Number(attack?.damageExtraBonus) || 0,
      damageType: String(attack?.damageType || attack?.type || "").trim(),
      range: String(attack?.range || "").trim(),
      notes: String(attack?.notes || "").trim(),
      usesCharges: attack?.usesCharges === true,
      currentCharges: Math.min(maxCharges, Math.max(0, Math.floor(Number(attack?.currentCharges) || 0))),
      maxCharges,
      recharge: ["shortRest", "longRest"].includes(attack?.recharge) ? attack.recharge : "manual",
      rechargeNotes: String(attack?.rechargeNotes || "").trim(),
      gainChargeOnHit: attack?.gainChargeOnHit === true,
      chargeActions,
      hitEffects,
    };
    return applyStandardWeapon(normalizedAttack, standardWeapon, { onlyMissing: true });
  });
  // Attacks and carried weapons are two views of the same object. Repair old
  // sheets lazily so existing campaign data gains stable links without a SQL migration.
  for (const attack of normalized.attacks.filter((entry) => entry.isWeapon && entry.name)) {
    let item = normalized.inventory.find((entry) => entry.id === attack.linkedInventoryItemId)
      || normalized.inventory.find((entry) => entry.isWeapon && !entry.linkedAttackId && normalizeCatalogKey(entry.name) === normalizeCatalogKey(attack.name));
    if (!item) {
      const catalog = INVENTORY_CATALOG_ENTRIES.find((entry) => normalizeCatalogKey(entry.name) === normalizeCatalogKey(attack.name));
      item = inventoryItemFromCatalog(catalog || { kind: "custom", name: attack.name });
      item.name = attack.name;
      item.notes ||= [attack.damage && `${attack.damage} ${attack.damageType}`.trim(), attack.range, attack.notes].filter(Boolean).join(" · ");
      normalized.inventory.push(item);
    }
    item.isWeapon = true;
    item.linkedAttackId = attack.id;
    attack.linkedInventoryItemId = item.id;
  }
  for (const item of normalized.inventory.filter((entry) => entry.isWeapon && entry.linkedAttackId)) {
    if (!normalized.attacks.some((attack) => attack.id === item.linkedAttackId)) {
      item.linkedAttackId = "";
      item.isWeapon = false;
    }
  }
  for (const item of normalized.inventory.filter((entry) => !entry.linkedAttackId)) {
    const weapon = standardWeaponFor(item.name);
    if (!weapon) continue;
    const attack = attackFromWeapon(weapon.name, weapon);
    attack.linkedInventoryItemId = item.id;
    item.linkedAttackId = attack.id;
    item.isWeapon = true;
    normalized.attacks.push(attack);
  }
  const legacySpellNames = normalized.features
    .filter((feature) => /^spell:\s*/i.test(String(feature)))
    .map((feature) => String(feature).replace(/^spell:\s*/i, "").trim())
    .filter(Boolean);
  const sourceSpells = Array.isArray(normalized.spells) && normalized.spells.length
    ? normalized.spells
    : legacySpellNames.map((name) => ({ name, level: catalogSpellFor(name)?.level ?? knownSpellLevels[name.toLowerCase()] ?? 0 }));
  normalized.spells = sourceSpells
    .map(normalizeSpellRecord)
    .filter((spell) => spell.name)
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  normalized.features = normalized.features.filter((feature) => !/^spell:\s*/i.test(String(feature)));
  const sourceCustomFeatures = Array.isArray(normalized.customFeatures) ? normalized.customFeatures : [];
  normalized.customFeatures = sourceCustomFeatures.map((feature) => ({
    id: String(feature?.id || makeEntryId()),
    npcSourceFeatureId: String(feature?.npcSourceFeatureId || ""),
    npcSourceGroup: String(feature?.npcSourceGroup || ""),
    name: String(feature?.name || "Custom Feature").trim(),
    source: String(feature?.source || "Tandora Homebrew").trim(),
    level: Math.max(0, Math.floor(Number(feature?.level) || 0)),
    uses: String(feature?.uses || "").trim(),
    recharge: String(feature?.recharge || "").trim(),
    description: String(feature?.description || "").trim(),
    statBonuses: normalizeTemporaryStatBonuses(feature?.statBonuses),
    grantedSpells: Array.isArray(feature?.grantedSpells) ? feature.grantedSpells.map((grant) => ({
      id: String(grant?.id || makeEntryId()),
      name: String(grant?.name || "").trim(),
      castingMode: ["slot", "free", "ki"].includes(grant?.castingMode) ? grant.castingMode : "free",
      resourceCost: Math.max(1, Math.floor(Number(grant?.resourceCost) || 1)),
      countsAgainstKnown: grant?.countsAgainstKnown === true,
    })).filter((grant) => grant.name) : [],
  }));
  if (!normalized.customFeatures.length && normalized.features.length) {
    normalized.customFeatures = normalized.features.map((feature) => ({
      id: makeEntryId(),
      name: String(feature).trim(),
      source: "Imported character note",
      level: 0,
      uses: "",
      recharge: "",
      description: "Imported from the original one-line custom feature list. The DM can add a complete description here.",
      statBonuses: normalizeTemporaryStatBonuses(),
      grantedSpells: [],
    }));
  }
  const existingSlots = Array.isArray(normalized.spellSlots) ? normalized.spellSlots : [];
  normalized.spellSlots = Array.from({ length: 9 }, (_, index) => ({
    level: index + 1,
    used: Number(existingSlots[index]?.used) || 0,
    max: Number(existingSlots[index]?.max) || 0,
  }));
  applyAutomaticSpellSlots(normalized);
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

function notify(message, { duration = 3800, roll = false, record = true, rollKind = "" } = {}) {
  if (record && !roll && isDm()) recordPortalMessage(message);
  const card = document.createElement("div");
  card.className = `toast${roll ? " toast--roll" : ""}`;
  if (rollKind === "critical-success" || rollKind === "critical-failure") card.classList.add(`toast--${rollKind}`);
  card.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.textContent = "×";
  dismiss.setAttribute("aria-label", "Dismiss notification");
  dismiss.addEventListener("click", () => card.remove());
  card.append(text, dismiss);
  elements.toastStack.prepend(card);
  setTimeout(() => card.remove(), duration);
}

function rollHistoryKey() {
  return `tandora-roll-history:${currentUser?.id || "signed-out"}`;
}

function rollHistoryCreaturePreferenceKey() {
  return `tandora-roll-history-creatures:${currentUser?.id || "signed-out"}`;
}

function loadRollHistoryCreaturePreference() {
  try {
    showCreatureRolls = localStorage.getItem(rollHistoryCreaturePreferenceKey()) !== "false";
  } catch {
    showCreatureRolls = true;
  }
  elements.rollHistoryCreatureToggle.checked = showCreatureRolls;
}

function saveRollHistoryCreaturePreference() {
  try { localStorage.setItem(rollHistoryCreaturePreferenceKey(), String(showCreatureRolls)); } catch { /* preference remains for this page */ }
}

function saveRollHistory() {
  try {
    localStorage.setItem(rollHistoryKey(), JSON.stringify(rollHistory));
  } catch {
    // History still remains available until this page is closed.
  }
}

function renderRollHistory() {
  const { visible, visibleCount, hiddenCreatureCount } = rollHistorySummary(rollHistory, showCreatureRolls);
  elements.rollHistoryCount.textContent = String(visibleCount);
  elements.rollHistoryFilterNote.textContent = showCreatureRolls
    ? "Creature rolls are visible."
    : `${hiddenCreatureCount} creature roll${hiddenCreatureCount === 1 ? "" : "s"} hidden without deleting them.`;
  elements.rollHistoryList.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "roll-history-empty";
    empty.textContent = rollHistory.length ? "No player-character rolls match this view." : "No dice rolls recorded yet.";
    elements.rollHistoryList.append(empty);
    return;
  }
  for (const entry of visible) {
    const item = document.createElement("article");
    item.className = "roll-history-item";
    if (entry.critical === "critical-success" || entry.critical === "critical-failure") {
      item.classList.add(`roll-history-item--${entry.critical}`);
    }
    const meta = document.createElement("div");
    const mode = document.createElement("span");
    const character = entry.character || "Previous roll";
    mode.textContent = `${character} · ${entry.mode === "physical" ? "Physical" : "Digital"}`;
    const time = document.createElement("time");
    time.dateTime = entry.timestamp;
    time.textContent = new Date(entry.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
    meta.append(mode, time);
    const message = document.createElement("p");
    message.textContent = entry.message;
    item.append(meta, message);
    elements.rollHistoryList.append(item);
  }
}

function loadRollHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(rollHistoryKey()) || "[]");
    rollHistory = Array.isArray(saved)
      ? saved.filter((entry) => entry && typeof entry.message === "string" && entry.timestamp).slice(0, 100)
      : [];
  } catch {
    rollHistory = [];
  }
  renderRollHistory();
}

function setRollHistoryScope(isShared) {
  sharedRollsEnabled = isShared;
  elements.rollHistoryScope.textContent = isShared
    ? "Live campaign feed · automatic mobile sync"
    : "This browser only · shared feed unavailable";
  elements.rollHistoryScope.dataset.live = String(isShared);
  elements.rollHistoryClear.textContent = isShared ? "Clear shared history" : "Clear history";
  elements.rollHistoryClear.hidden = isShared && !isDm();
}

function sharedRollEntry(row) {
  return {
    id: row.id,
    userId: row.user_id,
    sheetId: row.sheet_id || null,
    creatureId: row.creature_id || null,
    actorType: row.actor_type === "creature" ? "creature" : "character",
    message: String(row.message || ""),
    character: String(row.character_name || "Character"),
    timestamp: row.created_at || new Date().toISOString(),
    mode: "digital",
    critical: row.critical === "critical-success" || row.critical === "critical-failure" ? row.critical : "",
  };
}

function mergeSharedRoll(row, { announce = true } = {}) {
  const entry = sharedRollEntry(row);
  if (!entry.id || !entry.message) return;
  if (!latestSharedRollTimestamp || new Date(entry.timestamp).getTime() > new Date(latestSharedRollTimestamp).getTime()) {
    latestSharedRollTimestamp = entry.timestamp;
  }
  const existingIndex = rollHistory.findIndex((item) => item.id === entry.id);
  if (existingIndex >= 0) {
    rollHistory[existingIndex] = entry;
  } else {
    rollHistory.unshift(entry);
    if (announce) {
      notify(`${entry.character} · ${entry.message}`, {
        duration: 10000,
        roll: true,
        record: false,
        rollKind: entry.critical,
      });
    }
  }
  rollHistory.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  rollHistory = rollHistory.slice(0, 100);
  saveRollHistory();
  renderRollHistory();
}

async function loadSharedRollHistory() {
  const { data, error } = await supabase
    .from("dice_rolls")
    .select("id, user_id, sheet_id, creature_id, actor_type, character_name, message, mode, critical, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    setRollHistoryScope(false);
    return false;
  }
  rollHistory = (data || []).map(sharedRollEntry);
  latestSharedRollTimestamp = data?.[0]?.created_at || "";
  saveRollHistory();
  renderRollHistory();
  setRollHistoryScope(true);
  return true;
}

async function publishSharedRoll(entry) {
  const { error } = await supabase.from("dice_rolls").insert({
    id: entry.id,
    user_id: currentUser.id,
    sheet_id: entry.sheetId,
    creature_id: entry.creatureId,
    actor_type: entry.actorType,
    character_name: entry.character,
    message: entry.message,
    mode: "digital",
    critical: entry.critical,
  });
  if (!error) return;
  notify("The roll appeared here, but the live campaign broadcast failed. It remains saved in this browser.", { record: false });
}

async function syncMissedSharedRolls() {
  if (!sharedRollsEnabled || !currentUser || rollFeedSyncInFlight) return;
  rollFeedSyncInFlight = true;
  const syncingUserId = currentUser.id;
  try {
    let query = supabase
      .from("dice_rolls")
      .select("id, user_id, sheet_id, creature_id, actor_type, character_name, message, mode, critical, created_at")
      .order("created_at", { ascending: true })
      .limit(100);
    if (latestSharedRollTimestamp) query = query.gte("created_at", latestSharedRollTimestamp);
    const { data, error } = await query;
    if (currentUser?.id !== syncingUserId) return;
    if (error) throw error;
    for (const row of data || []) mergeSharedRoll(row);
    if (!rollFeedRealtimeReady) {
      elements.rollHistoryScope.textContent = "Campaign feed · automatic mobile sync active";
      elements.rollHistoryScope.dataset.live = "true";
    }
  } catch {
    if (currentUser?.id === syncingUserId && !rollFeedRealtimeReady) {
      elements.rollHistoryScope.textContent = "Campaign sync retrying automatically";
      elements.rollHistoryScope.dataset.live = "false";
    }
  } finally {
    rollFeedSyncInFlight = false;
  }
}

function stopRollFeedSafetySync() {
  clearInterval(rollFeedPollTimer);
  rollFeedPollTimer = null;
}

function startRollFeedSafetySync() {
  stopRollFeedSafetySync();
  rollFeedPollTimer = window.setInterval(() => {
    if (!document.hidden) void syncMissedSharedRolls();
  }, 3000);
  void syncMissedSharedRolls();
}

function unsubscribeRollFeed() {
  if (rollFeedChannel && supabase) supabase.removeChannel(rollFeedChannel);
  rollFeedChannel = null;
  rollFeedRealtimeReady = false;
  stopRollFeedSafetySync();
}

function subscribeToRollFeed() {
  unsubscribeRollFeed();
  if (!sharedRollsEnabled) return;
  rollFeedChannel = supabase
    .channel("campaign-dice-rolls")
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "dice_rolls",
    }, ({ new: inserted }) => mergeSharedRoll(inserted))
    .on("postgres_changes", {
      event: "DELETE",
      schema: "public",
      table: "dice_rolls",
    }, ({ old: deleted }) => {
      if (!deleted?.id) return;
      rollHistory = rollHistory.filter((entry) => entry.id !== deleted.id);
      saveRollHistory();
      renderRollHistory();
    })
    .subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        rollFeedRealtimeReady = false;
        elements.rollHistoryScope.textContent = "Campaign feed · automatic mobile sync active";
        elements.rollHistoryScope.dataset.live = "true";
      } else if (status === "SUBSCRIBED") {
        rollFeedRealtimeReady = true;
        setRollHistoryScope(true);
      }
    });
  startRollFeedSafetySync();
}

function messageHistoryKey() {
  return `tandora-message-history:${currentUser?.id || "signed-out"}`;
}

function saveMessageHistory() {
  try {
    localStorage.setItem(messageHistoryKey(), JSON.stringify(messageHistory));
  } catch {
    // Message history remains available until this page is closed.
  }
}

function renderMessageHistory() {
  elements.messageHistoryCount.textContent = String(messageHistory.length);
  elements.messageHistoryList.replaceChildren();
  if (!messageHistory.length) {
    const empty = document.createElement("p");
    empty.className = "message-history-empty";
    empty.textContent = "No portal messages recorded yet.";
    elements.messageHistoryList.append(empty);
    return;
  }
  for (const entry of messageHistory) {
    const item = document.createElement("article");
    item.className = "message-history-item";
    const meta = document.createElement("div");
    const context = document.createElement("span");
    context.textContent = entry.character || "Portal";
    const time = document.createElement("time");
    time.dateTime = entry.timestamp;
    time.textContent = new Date(entry.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
    meta.append(context, time);
    const message = document.createElement("p");
    message.textContent = entry.message;
    item.append(meta, message);
    elements.messageHistoryList.append(item);
  }
}

function loadMessageHistory() {
  if (!isDm()) {
    messageHistory = [];
    renderMessageHistory();
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(messageHistoryKey()) || "[]");
    messageHistory = Array.isArray(saved)
      ? saved.filter((entry) => entry && typeof entry.message === "string" && entry.timestamp).slice(0, 200)
      : [];
  } catch {
    messageHistory = [];
  }
  renderMessageHistory();
}

function recordPortalMessage(message) {
  messageHistory.unshift({
    message: String(message),
    character: String(sheetState?.identity?.name || activeRecord?.character_name || "Portal"),
    timestamp: new Date().toISOString(),
  });
  messageHistory = messageHistory.slice(0, 200);
  saveMessageHistory();
  renderMessageHistory();
}

function privateDeathOutcomeLabel(entry) {
  if (entry.outcome === "critical-success") return "Natural 20 · regains 1 HP";
  if (entry.outcome === "critical-failure") return "Natural 1 · two failures";
  return entry.outcome === "success" ? "Success" : "Failure";
}

function renderPrivateDeathSaveHistory() {
  elements.privateDeathHistoryCount.textContent = String(privateDeathSaveHistory.length);
  elements.privateDeathHistoryList.replaceChildren();
  if (!privateDeathSaveHistory.length) {
    const empty = document.createElement("p");
    empty.className = "private-death-history-empty";
    empty.textContent = privateDeathSaveAvailable ? "No secret death saves are waiting behind the screen." : "Run the latest DM table-controls SQL upgrade to enable private death saves.";
    elements.privateDeathHistoryList.append(empty);
    if (sheetState) renderDeathSavePrivacy();
    return;
  }
  for (const entry of privateDeathSaveHistory) {
    const item = document.createElement("article");
    item.className = `private-death-history-item private-death-history-item--${entry.outcome}`;
    const header = document.createElement("div");
    const identity = document.createElement("div");
    const character = document.createElement("strong"); character.textContent = entry.character_name || "Character";
    const outcome = document.createElement("small"); outcome.textContent = `${privateDeathOutcomeLabel(entry)} · raw d20 = ${entry.natural_roll}`;
    identity.append(character, outcome);
    const time = document.createElement("time"); time.dateTime = entry.created_at; time.textContent = new Date(entry.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
    header.append(identity, time);
    const code = document.createElement("p"); code.textContent = entry.code_message;
    const totals = privateDeathSaveTotals(entry.sheet_id);
    const tally = document.createElement("span"); tally.textContent = `Current secret tally: ${Math.min(3, totals.successes)} successes · ${Math.min(3, totals.failures)} failures`;
    item.append(header, code, tally);
    elements.privateDeathHistoryList.append(item);
  }
  if (sheetState) renderDeathSavePrivacy();
}

function mergePrivateDeathSave(entry, { announce = true } = {}) {
  if (!entry?.id || privateDeathSaveHistory.some((candidate) => candidate.id === entry.id)) return;
  privateDeathSaveHistory.unshift(entry);
  privateDeathSaveHistory.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  privateDeathSaveHistory = privateDeathSaveHistory.slice(0, 200);
  renderPrivateDeathSaveHistory();
  if (announce && isDm()) {
    notify(`${entry.character_name} · ${privateDeathOutcomeLabel(entry)} · “${entry.code_message}”`, {
      duration: 12000, roll: true, record: false,
      rollKind: entry.outcome === "critical-success" ? "critical-success" : entry.outcome === "critical-failure" ? "critical-failure" : "",
    });
  }
}

async function loadPrivateDeathSaveHistory() {
  privateDeathSaveHistory = [];
  privateDeathSaveAvailable = false;
  if (!isDm()) { renderPrivateDeathSaveHistory(); return false; }
  const { data, error } = await supabase.from("private_death_saves")
    .select("id, sheet_id, roller_id, character_name, natural_roll, outcome, marks, code_message, created_at")
    .order("created_at", { ascending: false }).limit(200);
  if (error) { renderPrivateDeathSaveHistory(); return false; }
  privateDeathSaveAvailable = true;
  privateDeathSaveHistory = data || [];
  renderPrivateDeathSaveHistory();
  return true;
}

function unsubscribePrivateDeathSaves() {
  if (privateDeathSaveChannel && supabase) supabase.removeChannel(privateDeathSaveChannel);
  privateDeathSaveChannel = null;
}

function subscribeToPrivateDeathSaves() {
  unsubscribePrivateDeathSaves();
  if (!isDm() || !privateDeathSaveAvailable) return;
  privateDeathSaveChannel = supabase.channel("dm-private-death-saves")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "private_death_saves" }, ({ new: entry }) => mergePrivateDeathSave(entry))
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "private_death_saves" }, ({ old: entry }) => {
      if (!entry?.id) return;
      privateDeathSaveHistory = privateDeathSaveHistory.filter((candidate) => candidate.id !== entry.id);
      renderPrivateDeathSaveHistory();
    }).subscribe();
}

async function clearPrivateDeathSaves(sheetId = "") {
  if (!isDm() || !privateDeathSaveAvailable) return false;
  const label = sheetId ? (rosterSheets.find((record) => record.id === sheetId)?.character_name || "this character") : "every character";
  if (!window.confirm(`Clear the resolved private death-save sequence for ${label}? This removes the DM-only roll record and starts a fresh tally.`)) return false;
  let query = supabase.from("private_death_saves").delete();
  query = sheetId ? query.eq("sheet_id", sheetId) : query.neq("id", "00000000-0000-0000-0000-000000000000");
  const { error } = await query;
  if (error) { notify("The private death-save record could not be cleared."); return false; }
  privateDeathSaveHistory = sheetId ? privateDeathSaveHistory.filter((entry) => entry.sheet_id !== sheetId) : [];
  renderPrivateDeathSaveHistory();
  notify(`Private death saves reset for ${label}.`, { record: false });
  return true;
}

async function makeDeathSave() {
  if (!activeRecord || !sheetState) return;
  const privateSettings = sheetState.settings.privateDeathSaves;
  if (privateSettings.enabled) {
    elements.rollDeathSave.disabled = true;
    const { data, error } = await supabase.rpc("roll_private_death_save", { p_sheet_id: activeRecord.id });
    elements.rollDeathSave.disabled = false;
    if (error) {
      notify(/resolved/i.test(error.message || "")
        ? "This secret death-save sequence is resolved. Ask the DM to reset it."
        : /roll_private_death_save|schema cache|does not exist/i.test(error.message || "")
          ? "The DM needs to run the latest table-controls SQL upgrade before private death saves can be rolled."
          : friendlyError(error), { record: false });
      return;
    }
    const response = privateDeathSaveResponse(data?.[0]);
    notify(response.message, {
      duration: 10000,
      roll: true,
      record: false,
      rollKind: response.rollKind,
    });
    return;
  }

  if (physicalDice) {
    promptPhysicalRoll({
      title: "Death saving throw",
      instructions: "Roll 1d20. A 10 or higher succeeds, a natural 1 counts as two failures, and a natural 20 restores 1 HP.",
      fields: [{ key: "die", label: "Natural d20", formula: "1d20", min: 1, max: 20 }],
      onSubmit: ({ die }) => {
        const result = deathSaveOutcomeForRoll(die);
        if (result.outcome === "critical-success") {
          sheetState.vitals.currentHp = 1;
          sheetState.deathSaves = { successes: 0, failures: 0 };
          renderDerivedValues(); markDirty();
          notifyRoll("Death save: natural 20 · regain 1 HP.", { critical: "critical-success" });
          return;
        }
        sheetState.deathSaves.successes = Math.min(3, sheetState.deathSaves.successes + result.successes);
        sheetState.deathSaves.failures = Math.min(3, sheetState.deathSaves.failures + result.failures);
        renderDeathPips("successes"); renderDeathPips("failures"); applyDeathAndConditionState(); markDirty();
        notifyRoll(`Death save: ${die} · ${result.outcome.replace("critical-", "critical ")}.`, { critical: die === 1 ? "critical-failure" : "" });
      },
    });
    return;
  }
  const die = 1 + Math.floor(Math.random() * 20);
  const result = deathSaveOutcomeForRoll(die);
  if (result.outcome === "critical-success") {
    sheetState.vitals.currentHp = 1;
    sheetState.deathSaves = { successes: 0, failures: 0 };
    renderDerivedValues(); markDirty();
    notifyRoll("Death save: natural 20 · regain 1 HP.", { critical: "critical-success" });
    return;
  }
  sheetState.deathSaves.successes = Math.min(3, sheetState.deathSaves.successes + result.successes);
  sheetState.deathSaves.failures = Math.min(3, sheetState.deathSaves.failures + result.failures);
  renderDeathPips("successes"); renderDeathPips("failures"); applyDeathAndConditionState(); markDirty();
  notifyRoll(`Death save: d20 → ${die} · ${result.outcome === "success" ? "success" : result.outcome === "critical-failure" ? "natural 1 · two failures" : "failure"}.`, { critical: result.outcome === "critical-failure" ? "critical-failure" : "" });
}

function snapshotTimestamp(snapshot) {
  const date = new Date(snapshot.updated_at || snapshot.created_at);
  return Number.isNaN(date.getTime())
    ? "Saved version"
    : date.toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function renderSheetSnapshots() {
  elements.versionHistoryCount.textContent = String(sheetSnapshots.length);
  elements.versionHistoryList.replaceChildren();

  if (snapshotLoadError) {
    const error = document.createElement("p");
    error.className = "snapshot-empty snapshot-empty--error";
    error.textContent = snapshotLoadError;
    elements.versionHistoryList.append(error);
    return;
  }

  if (!sheetSnapshots.length) {
    const empty = document.createElement("p");
    empty.className = "snapshot-empty";
    empty.textContent = activeRecord
      ? "No saved versions yet. Name the current sheet above to create the first one."
      : "Select a character sheet to see its saved versions.";
    elements.versionHistoryList.append(empty);
    return;
  }

  for (const snapshot of sheetSnapshots) {
    const item = document.createElement("article");
    item.className = `snapshot-item snapshot-item--${snapshot.snapshot_kind}`;
    const header = document.createElement("header");
    const identity = document.createElement("div");
    const label = document.createElement("h3");
    label.textContent = snapshot.label;
    const meta = document.createElement("small");
    const kind = snapshot.snapshot_kind === "original"
      ? "Protected baseline"
      : snapshot.snapshot_kind === "system"
        ? "Safety save"
        : "Named save";
    meta.textContent = `${kind} · ${snapshotTimestamp(snapshot)} · ${snapshot.created_by_name || "Tandora Portal"}`;
    identity.append(label, meta);
    if (snapshot.snapshot_scope === "spellbook") {
      const scope = document.createElement("span");
      scope.className = "snapshot-scope";
      scope.textContent = "Spellbook";
      header.append(identity, scope);
    } else {
      header.append(identity);
    }

    const actions = document.createElement("div");
    actions.className = "snapshot-actions";
    const snapshotSpells = Array.isArray(snapshot.data?.spells) ? snapshot.data.spells : [];
    if (snapshotSpells.length) {
      const recoverSpells = document.createElement("button");
      recoverSpells.type = "button";
      recoverSpells.className = "button snapshot-recover";
      recoverSpells.textContent = "Recover missing spells";
      recoverSpells.addEventListener("click", () => recoverSnapshotSpells(snapshot));
      actions.append(recoverSpells);
    }

    if (snapshot.snapshot_scope === "full") {
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "button snapshot-restore";
      restore.textContent = "Restore full sheet";
      restore.addEventListener("click", () => restoreFullSnapshot(snapshot));
      actions.append(restore);
    }

    const canManage = snapshot.snapshot_kind !== "original"
      && (isDm() || snapshot.created_by === currentUser?.id);
    if (canManage) {
      const overwrite = document.createElement("button");
      overwrite.type = "button";
      overwrite.className = "text-button snapshot-overwrite";
      overwrite.textContent = "Update this save";
      overwrite.addEventListener("click", () => overwriteSnapshot(snapshot));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "text-button snapshot-delete";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteSnapshot(snapshot));
      actions.append(overwrite, remove);
    }

    item.append(header, actions);
    elements.versionHistoryList.append(item);
  }
}

async function loadSheetSnapshots(sheetId = activeRecord?.id) {
  sheetSnapshots = [];
  snapshotLoadError = "";
  renderSheetSnapshots();
  if (!sheetId || !supabase) return;
  const { data, error } = await supabase
    .from("character_sheet_snapshots")
    .select("id, sheet_id, label, data, snapshot_kind, snapshot_scope, created_by, created_by_name, created_at, updated_at")
    .eq("sheet_id", sheetId)
    .order("created_at", { ascending: false });
  if (activeRecord?.id !== sheetId) return;
  if (error) {
    snapshotLoadError = /character_sheet_snapshots|schema cache|does not exist/i.test(error.message || "")
      ? "Sheet saves need the Supabase snapshot upgrade before they can be used."
      : friendlyError(error);
    renderSheetSnapshots();
    return;
  }
  sheetSnapshots = data || [];
  renderSheetSnapshots();
}

async function createSheetSnapshot(label, { kind = "manual", quiet = false } = {}) {
  if (!activeRecord || !sheetState) return null;
  const cleanLabel = String(label || "").trim().slice(0, 80)
    || `Manual save · ${new Date().toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`;
  const { data, error } = await supabase
    .from("character_sheet_snapshots")
    .insert({
      sheet_id: activeRecord.id,
      label: cleanLabel,
      data: structuredClone(sheetState),
      snapshot_kind: kind,
      snapshot_scope: "full",
      created_by: currentUser.id,
      created_by_name: currentProfile.display_name,
    })
    .select("id, sheet_id, label, data, snapshot_kind, snapshot_scope, created_by, created_by_name, created_at, updated_at")
    .single();
  if (error) {
    notify(friendlyError(error));
    return null;
  }
  sheetSnapshots.unshift(data);
  renderSheetSnapshots();
  if (!quiet) notify(`Saved version “${cleanLabel}”.`);
  return data;
}

async function overwriteSnapshot(snapshot) {
  if (!activeRecord || snapshot.snapshot_kind === "original") return;
  if (!window.confirm(`Replace “${snapshot.label}” with the sheet as it is right now?`)) return;
  const { data, error } = await supabase
    .from("character_sheet_snapshots")
    .update({ data: structuredClone(sheetState), updated_at: new Date().toISOString() })
    .eq("id", snapshot.id)
    .select("id, sheet_id, label, data, snapshot_kind, snapshot_scope, created_by, created_by_name, created_at, updated_at")
    .single();
  if (error) {
    notify(friendlyError(error));
    return;
  }
  const index = sheetSnapshots.findIndex((item) => item.id === data.id);
  if (index >= 0) sheetSnapshots[index] = data;
  renderSheetSnapshots();
  notify(`Updated saved version “${snapshot.label}”.`);
}

async function deleteSnapshot(snapshot) {
  if (snapshot.snapshot_kind === "original") return;
  if (!window.confirm(`Delete the saved version “${snapshot.label}”? The current live sheet will not change.`)) return;
  const { error } = await supabase.from("character_sheet_snapshots").delete().eq("id", snapshot.id);
  if (error) {
    notify(friendlyError(error));
    return;
  }
  sheetSnapshots = sheetSnapshots.filter((item) => item.id !== snapshot.id);
  renderSheetSnapshots();
  notify(`Deleted saved version “${snapshot.label}”.`);
}

async function recoverSnapshotSpells(snapshot) {
  const sourceSpells = Array.isArray(snapshot.data?.spells) ? snapshot.data.spells : [];
  const currentNames = new Set((sheetState.spells || []).map((spell) => String(spell.name).trim().toLowerCase()));
  const missing = sourceSpells
    .filter((spell) => spell?.name && !currentNames.has(String(spell.name).trim().toLowerCase()))
    .map(normalizeSpellRecord);
  if (!missing.length) {
    notify(`No spells are missing compared with “${snapshot.label}”.`);
    return;
  }
  const safety = await createSheetSnapshot(`Before spell recovery · ${snapshot.label}`, { kind: "system", quiet: true });
  if (!safety) return;
  sheetState.spells.push(...missing);
  sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  hydrateSheet();
  markDirty();
  await saveSheet();
  if (dirty) return;
  notify(`${missing.length} missing spell${missing.length === 1 ? "" : "s"} restored: ${missing.map((spell) => spell.name).join(", ")}.`);
}

async function restoreFullSnapshot(snapshot) {
  if (snapshot.snapshot_scope !== "full") return;
  const warning = canEditCharacterBuild()
    ? `Restore the entire sheet from “${snapshot.label}”? A safety save of the current sheet will be created first.`
    : `Restore your editable sheet state from “${snapshot.label}”? DM-controlled build fields remain locked. A safety save will be created first.`;
  if (!window.confirm(warning)) return;
  const safety = await createSheetSnapshot(`Before full restore · ${snapshot.label}`, { kind: "system", quiet: true });
  if (!safety) return;
  sheetState = normalizeSheet(structuredClone(snapshot.data), activeRecord.player_name || "");
  hydrateSheet();
  markDirty();
  await saveSheet();
  if (dirty) return;
  sheetState = normalizeSheet(activeRecord.data, activeRecord.player_name || "");
  hydrateSheet();
  notify(`Restored “${snapshot.label}”.`);
}

function notifyRoll(message, {
  critical = "", character: characterOverride = "", publish = true,
  actorType = "character", creatureId = null, sheetId: sheetIdOverride,
} = {}) {
  if (activeRecord?.sheet_kind === "dm-npc" && sheetState?.settings?.hideNpcRollsFromPlayers === true) publish = false;
  const character = String(characterOverride || sheetState?.identity?.name || activeRecord?.character_name || currentProfile?.display_name || "Character");
  const isCreature = actorType === "creature";
  const entry = {
    id: crypto.randomUUID(),
    userId: currentUser?.id || null,
    sheetId: isCreature ? null : (sheetIdOverride === undefined ? activeRecord?.id || null : sheetIdOverride),
    creatureId: isCreature ? creatureId : null,
    actorType: isCreature ? "creature" : "character",
    message,
    character,
    timestamp: new Date().toISOString(),
    mode: physicalDice ? "physical" : "digital",
    critical,
  };
  rollHistory.unshift(entry);
  rollHistory = rollHistory.slice(0, 100);
  saveRollHistory();
  renderRollHistory();
  notify(`${character} · ${message}`, { duration: 10000, roll: true, rollKind: critical });
  if (!physicalDice && publish && sharedRollsEnabled && currentUser) void publishSharedRoll(entry);
}

const bestiaryController = createBestiaryController({
  getSupabase: () => supabase,
  getCurrentUser: () => currentUser,
  isDm,
  isPhysicalDice: () => physicalDice,
  notify,
  onRoll: notifyRoll,
  onPhysicalRoll: promptPhysicalRoll,
  onConvertToCharacterSheet: createCharacterSheetFromNpcRecord,
  onDeleteCreature: deleteBestiaryCreatureWithLinkedSheet,
  isCreatureLinked: (creatureId) => rosterSheets.some((sheet) => sheet.source_creature_id === creatureId),
});

const sectionCollapser = createSectionCollapser({
  storageKey: "tandora-collapsed-sections",
  getUserId: () => currentUser?.id,
});

function initCollapsibleSections() {
  sectionCollapser.reload();
  const sections = document.querySelectorAll("#portal-view .section-card");
  for (const sectionEl of sections) {
    const heading = sectionEl.querySelector(":scope > .section-heading");
    if (heading) sectionCollapser.attach(sectionEl, heading, { key: sectionEl.id || undefined });
  }
}

const DEFAULT_SHEET_LAYOUT = Object.freeze({
  main: ["class-resources", "abilities", "skills", "background-training", "attacks", "companions", "party-companions", "spellbook", "notes"],
  side: ["conditions", "saving-throws", "death-saves", "inventory", "features"],
});
const ALL_LAYOUT_IDS = new Set([...DEFAULT_SHEET_LAYOUT.main, ...DEFAULT_SHEET_LAYOUT.side]);
let draggedLayoutId = "";
let draggedToolbarId = "";

function normalizeSheetLayout(source = {}) {
  const seen = new Set();
  const result = { main: [], side: [] };
  for (const column of ["main", "side"]) {
    for (const value of Array.isArray(source?.[column]) ? source[column] : []) {
      const id = String(value || "");
      if (!ALL_LAYOUT_IDS.has(id) || seen.has(id)) continue;
      seen.add(id); result[column].push(id);
    }
  }
  for (const column of ["main", "side"]) {
    for (const id of DEFAULT_SHEET_LAYOUT[column]) {
      if (!seen.has(id)) { seen.add(id); result[column].push(id); }
    }
  }
  return result;
}

function currentUserLayout() {
  const userKey = currentUser?.id || "signed-out";
  return normalizeSheetLayout(sheetState?.settings?.layouts?.[userKey]);
}

function layoutPinState() {
  const zeroHp = (Number(sheetState?.vitals?.currentHp) || 0) <= 0;
  const deathActive = zeroHp || (Number(sheetState?.deathSaves?.successes) || 0) > 0 || (Number(sheetState?.deathSaves?.failures) || 0) > 0;
  const conditionsActive = (sheetState?.conditions?.length || 0) > 0 || (Number(sheetState?.exhaustion) || 0) > 0;
  return { zeroHp, deathActive, conditionsActive };
}

function setLayoutHandleState(section, pinned) {
  section.classList.toggle("layout-section--pinned", pinned);
  const controls = section.querySelector(":scope > .section-heading > .layout-controls");
  if (controls) controls.hidden = pinned;
}

function attachLayoutControls(section) {
  if (!section?.dataset.layoutId || section.dataset.layoutFixed === "true") return;
  const heading = section.querySelector(":scope > .section-heading");
  if (!heading || heading.querySelector(":scope > .layout-controls")) return;
  const controls = document.createElement("span");
  controls.className = "layout-controls";
  const drag = document.createElement("span");
  drag.className = "layout-drag-handle";
  drag.draggable = true;
  drag.tabIndex = 0;
  drag.title = "Drag this section";
  drag.setAttribute("aria-label", "Drag this section");
  drag.textContent = "⠿";
  drag.addEventListener("dragstart", (event) => {
    draggedLayoutId = section.dataset.layoutId;
    section.classList.add("layout-section--dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggedLayoutId);
  });
  drag.addEventListener("dragend", () => {
    section.classList.remove("layout-section--dragging");
    draggedLayoutId = "";
    persistCurrentLayout();
  });
  const moveButton = (label, title, action) => {
    const button = document.createElement("button");
    button.type = "button"; button.textContent = label; button.title = title;
    button.setAttribute("aria-label", title);
    button.addEventListener("click", action);
    return button;
  };
  controls.append(
    drag,
    moveButton("↑", "Move section up", () => moveLayoutSection(section, -1)),
    moveButton("↓", "Move section down", () => moveLayoutSection(section, 1)),
    moveButton("↔", "Move section to the other column", () => moveLayoutSection(section, 0, true)),
  );
  heading.append(controls);
}

function moveLayoutSection(section, direction, changeColumn = false) {
  if (!section || section.classList.contains("layout-section--pinned")) return;
  const currentColumn = section.parentElement;
  if (changeColumn) {
    const target = currentColumn?.dataset.layoutColumn === "main" ? $("sheet-column-side") : $("sheet-column-main");
    target?.append(section);
  } else {
    const siblings = [...currentColumn.querySelectorAll(":scope > [data-layout-id]:not([data-layout-fixed])")]
      .filter((candidate) => !candidate.classList.contains("layout-section--pinned"));
    const index = siblings.indexOf(section);
    const target = siblings[index + direction];
    if (target) currentColumn.insertBefore(section, direction < 0 ? target : target.nextSibling);
  }
  persistCurrentLayout();
}

function persistCurrentLayout() {
  if (!sheetState || !currentUser) return;
  const previous = currentUserLayout();
  const pinned = layoutPinState();
  const pinnedIds = new Set([
    ...(pinned.deathActive ? ["death-saves"] : []),
    ...(pinned.conditionsActive ? ["conditions"] : []),
  ]);
  const next = { main: [], side: [] };
  for (const column of ["main", "side"]) {
    const container = $(`sheet-column-${column}`);
    next[column] = [...container.querySelectorAll(":scope > [data-layout-id]:not([data-layout-fixed])")]
      .map((section) => section.dataset.layoutId)
      .filter((id) => !pinnedIds.has(id));
  }
  for (const id of pinnedIds) {
    const previousColumn = previous.main.includes(id) ? "main" : "side";
    const previousIndex = Math.max(0, previous[previousColumn].indexOf(id));
    next[previousColumn].splice(Math.min(previousIndex, next[previousColumn].length), 0, id);
  }
  sheetState.settings.layouts[currentUser.id] = normalizeSheetLayout(next);
  markDirty();
}

function applySheetLayout() {
  if (!sheetState) return;
  const main = $("sheet-column-main");
  const side = $("sheet-column-side");
  if (!main || !side) return;
  const layout = currentUserLayout();
  const pinned = layoutPinState();
  const vitals = $("vitals-card");
  if (vitals) main.prepend(vitals);
  if (pinned.deathActive) side.prepend($("death-saves-card"));
  if (pinned.conditionsActive) {
    const death = pinned.deathActive ? $("death-saves-card") : null;
    if (death) death.after($("conditions-card"));
    else side.prepend($("conditions-card"));
  }
  for (const column of ["main", "side"]) {
    const container = column === "main" ? main : side;
    for (const id of layout[column]) {
      if ((id === "death-saves" && pinned.deathActive) || (id === "conditions" && pinned.conditionsActive)) continue;
      const section = document.querySelector(`[data-layout-id="${id}"]`);
      if (section) container.append(section);
    }
  }
  for (const section of document.querySelectorAll("#sheet-form [data-layout-id]")) {
    attachLayoutControls(section);
    const id = section.dataset.layoutId;
    setLayoutHandleState(section, (id === "death-saves" && pinned.deathActive) || (id === "conditions" && pinned.conditionsActive));
  }
}

function initializeLayoutDropZones() {
  for (const column of document.querySelectorAll("[data-layout-column]")) {
    if (column.dataset.layoutReady === "true") continue;
    column.dataset.layoutReady = "true";
    column.addEventListener("dragover", (event) => {
      if (!draggedLayoutId) return;
      event.preventDefault();
      const dragged = document.querySelector(`[data-layout-id="${draggedLayoutId}"]`);
      const target = event.target.closest("[data-layout-id]");
      if (!dragged || dragged === target || target?.classList.contains("layout-section--pinned")) return;
      if (target && target.parentElement === column) {
        const rect = target.getBoundingClientRect();
        column.insertBefore(dragged, event.clientY < rect.top + (rect.height / 2) ? target : target.nextSibling);
      } else if (!target) column.append(dragged);
    });
    column.addEventListener("drop", (event) => { event.preventDefault(); persistCurrentLayout(); });
  }
}

function toolbarOrderStorageKey() {
  return `tandora-toolbar-order:${currentUser?.id || "signed-out"}`;
}

function persistToolbarOrder() {
  const toolbar = document.querySelector(".save-cluster");
  if (!toolbar || !isDm()) return;
  try { localStorage.setItem(toolbarOrderStorageKey(), JSON.stringify([...toolbar.children].map((child) => child.id).filter(Boolean))); } catch { /* Session order still works. */ }
}

function initializeToolbarLayout() {
  const toolbar = document.querySelector(".save-cluster");
  if (!toolbar) return;
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(toolbarOrderStorageKey()) || "[]"); } catch { saved = []; }
  if (Array.isArray(saved)) for (const id of saved) { const child = $(id); if (child?.parentElement === toolbar) toolbar.append(child); }
  for (const button of toolbar.querySelectorAll(":scope > button")) {
    button.draggable = isDm();
    button.classList.toggle("toolbar-draggable", isDm());
    if (button.dataset.toolbarReady === "true") continue;
    button.dataset.toolbarReady = "true";
    button.addEventListener("dragstart", (event) => {
      if (!isDm()) { event.preventDefault(); return; }
      draggedToolbarId = button.id;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", button.id);
    });
    button.addEventListener("dragover", (event) => {
      if (!draggedToolbarId || draggedToolbarId === button.id) return;
      event.preventDefault();
      const dragged = $(draggedToolbarId);
      if (!dragged) return;
      const rect = button.getBoundingClientRect();
      toolbar.insertBefore(dragged, event.clientX < rect.left + (rect.width / 2) ? button : button.nextSibling);
    });
    button.addEventListener("drop", (event) => { event.preventDefault(); persistToolbarOrder(); });
    button.addEventListener("dragend", () => { draggedToolbarId = ""; persistToolbarOrder(); });
  }
}

function applyDeathAndConditionState() {
  if (!sheetState) return;
  const { zeroHp, deathActive, conditionsActive } = layoutPinState();
  const failed = (Number(sheetState.deathSaves?.failures) || 0) >= 3;
  // The DM override is deliberately temporary. Healing above zero arms the
  // automatic freeze again for the character's next drop to zero HP.
  if (!zeroHp && sheetState.settings.deathLockOverride) sheetState.settings.deathLockOverride = false;
  const override = sheetState.settings.deathLockOverride === true;
  elements.sheetForm.classList.toggle("sheet--zero-hp", zeroHp && !override);
  elements.sheetForm.classList.toggle("sheet--three-failures", failed);
  const playerFrozen = !isDm() && ((zeroHp && !override) || failed);
  elements.sheetForm.dataset.deathFrozen = String(playerFrozen);
  elements.deathLockOverride.checked = override;
  elements.deathLockOverrideControl.hidden = !isDm();
  if (deathActive && sectionCollapser.isCollapsed("death-saves-card")) sectionCollapser.setCollapsed("death-saves-card", false);
  if (conditionsActive && sectionCollapser.isCollapsed("conditions-card")) sectionCollapser.setCollapsed("conditions-card", false);
  applySheetLayout();
  for (const section of elements.sheetForm.querySelectorAll("[data-layout-id]")) {
    const allowedAtZero = ["vitals", "conditions", "death-saves"].includes(section.dataset.layoutId);
    section.inert = playerFrozen && (failed || !allowedAtZero);
  }
  const hero = elements.sheetForm.querySelector(".character-hero");
  if (hero) hero.inert = playerFrozen;
}

function dicePreferenceKey() {
  return `tandora-dice-mode:${currentUser?.id || "signed-out"}`;
}

function renderDiceMode() {
  elements.diceModeToggle.dataset.mode = physicalDice ? "physical" : "digital";
  elements.diceModeToggle.setAttribute("aria-pressed", String(physicalDice));
  elements.diceModeToggle.querySelector("strong").textContent = physicalDice ? "Physical" : "Digital";
  elements.diceModeToggle.title = physicalDice
    ? "Roll buttons show physical-dice instructions"
    : "Roll buttons generate digital results";
}

function loadDicePreference() {
  try {
    physicalDice = localStorage.getItem(dicePreferenceKey()) === "physical";
  } catch {
    physicalDice = false;
  }
  renderDiceMode();
}

function saveDicePreference() {
  try {
    localStorage.setItem(dicePreferenceKey(), physicalDice ? "physical" : "digital");
  } catch {
    // The preference still works for this page when browser storage is unavailable.
  }
  renderDiceMode();
}

function closePhysicalRollPrompt() {
  elements.physicalRollPanel.hidden = true;
  elements.physicalRollBackdrop.hidden = true;
  pendingPhysicalRoll = null;
}

function promptPhysicalRoll({ title, instructions, fields, onSubmit }) {
  pendingPhysicalRoll = { fields, onSubmit };
  elements.physicalRollTitle.textContent = title || "Enter your roll";
  elements.physicalRollInstructions.textContent = instructions || "Roll the indicated physical dice, then enter each result.";
  elements.physicalRollFields.replaceChildren();
  for (const field of fields) {
    const label = document.createElement("label");
    const caption = document.createElement("span");
    caption.textContent = field.label;
    const formula = document.createElement("small");
    formula.textContent = field.formula || "Enter the rolled result";
    const input = document.createElement("input");
    input.type = "number";
    input.inputMode = "numeric";
    input.required = true;
    input.min = field.min == null ? "0" : String(field.min);
    if (field.max != null) input.max = String(field.max);
    input.name = field.key;
    input.placeholder = field.placeholder || "Result";
    label.append(caption, formula, input);
    elements.physicalRollFields.append(label);
  }
  elements.physicalRollBackdrop.hidden = false;
  elements.physicalRollPanel.hidden = false;
  elements.physicalRollFields.querySelector("input")?.focus();
}

function promptPhysicalTotal({ title, formula, messagePrefix = title, character, critical = "" }) {
  promptPhysicalRoll({
    title,
    instructions: `Roll ${formula}, add its listed modifiers, and enter the final result.`,
    fields: [{ key: "total", label: "Final result", formula }],
    onSubmit: ({ total }) => notifyRoll(`${messagePrefix}: ${total} (physical ${formula}).`, { character, critical }),
  });
}

function helperPreferenceKey() {
  return `tandora-helper-mode:${currentUser?.id || "signed-out"}`;
}

function renderHelperMode() {
  elements.helperModeToggle.setAttribute("aria-pressed", String(helperMode));
  elements.helperModeToggle.dataset.enabled = String(helperMode);
  elements.helperModeToggle.querySelector("strong").textContent = helperMode ? "On" : "Off";
  elements.helperModePanel.hidden = !helperMode;
  if (!helperMode) document.querySelectorAll(".helper-focus").forEach((element) => element.classList.remove("helper-focus"));
}

function loadHelperPreference() {
  try {
    helperMode = localStorage.getItem(helperPreferenceKey()) === "on";
  } catch {
    helperMode = false;
  }
  renderHelperMode();
}

function saveHelperPreference() {
  try {
    localStorage.setItem(helperPreferenceKey(), helperMode ? "on" : "off");
  } catch {
    // The guide still works for this page when browser storage is unavailable.
  }
  renderHelperMode();
}

function sheetViewPreferenceKey() {
  return `tandora-sheet-view:${currentUser?.id || "signed-out"}`;
}

function selectedSheetPreferenceKey() {
  return `tandora-selected-sheet:${currentUser?.id || "signed-out"}`;
}

function renderSheetViewMode() {
  const editing = sheetViewMode === "edit";
  elements.sheetForm.dataset.mode = editing ? "edit" : "play";
  elements.sheetModeToggle.setAttribute("aria-pressed", String(editing));
  elements.sheetModeToggle.dataset.mode = editing ? "edit" : "play";
  elements.sheetModeToggle.querySelector("strong").textContent = editing ? "Edit" : "Play";
  elements.sheetModeToggle.title = editing ? "Editing controls are visible" : "Clean table-ready sheet view";
  applyRolePermissions();
}

function loadSheetViewPreference() {
  try {
    sheetViewMode = localStorage.getItem(sheetViewPreferenceKey()) === "edit" ? "edit" : "play";
  } catch {
    sheetViewMode = "play";
  }
  renderSheetViewMode();
}

function saveSheetViewPreference() {
  try {
    localStorage.setItem(sheetViewPreferenceKey(), sheetViewMode);
  } catch {
    // The view toggle still works until the page is closed.
  }
  renderSheetViewMode();
}

function rememberSelectedSheet(sheetId) {
  if (!sheetId || !isDm()) return;
  try {
    localStorage.setItem(selectedSheetPreferenceKey(), sheetId);
  } catch {
    // Selection still remains stable for the current page.
  }
}

function preferredSheetId() {
  try {
    return localStorage.getItem(selectedSheetPreferenceKey()) || "";
  } catch {
    return "";
  }
}

function campaignSpellPayload(spell) {
  const payload = structuredClone(spell);
  for (const key of [
    "campaignSpellId", "campaignCreatedBy", "campaignCreatedBySheetId", "campaignApproved", "campaignApprovedAt",
    "castingResource", "resourceCost", "alwaysPreparedSource", "alwaysPreparedAutoAdded",
  ]) delete payload[key];
  payload.isCustom = true;
  return payload;
}

async function loadCampaignSpellbook({ quiet = false } = {}) {
  if (!supabase || campaignSpellRefreshInFlight) return;
  campaignSpellRefreshInFlight = true;
  const { data, error } = await supabase
    .from("campaign_spells")
    .select("id, created_by, created_by_sheet_id, name, data, approved, approved_by, approved_at, created_at, updated_at")
    .order("name");
  campaignSpellRefreshInFlight = false;
  if (error) {
    campaignSpellbookAvailable = false;
    if (!quiet && !/campaign_spells|schema cache|does not exist/i.test(error.message || "")) notify(friendlyError(error));
    return;
  }
  campaignSpellbookAvailable = true;
  campaignSpells = (data || []).map((record) => ({ ...record, data: normalizeSpellRecord({ ...(record.data || {}), isCustom: true }) }));
  for (const spell of sheetState?.spells || []) {
    const record = campaignSpells.find((item) => item.id === spell.campaignSpellId);
    if (!record) continue;
    spell.campaignApproved = record.approved === true;
    spell.campaignApprovedAt = record.approved_at || "";
    spell.campaignCreatedBy = record.created_by || "";
    spell.campaignCreatedBySheetId = record.created_by_sheet_id || "";
  }
  populatePortalCatalogs();
  if (!elements.spellBrowserPanel.hidden) {
    populateSpellBrowserFilters(true);
    renderSpellBrowser();
  }
  if (sheetState) renderSpellbook();
}

function unsubscribeCampaignSpellbook() {
  if (campaignSpellChannel && supabase) supabase.removeChannel(campaignSpellChannel);
  campaignSpellChannel = null;
  clearInterval(campaignSpellPollTimer);
  campaignSpellPollTimer = null;
}

function subscribeToCampaignSpellbook() {
  unsubscribeCampaignSpellbook();
  if (!campaignSpellbookAvailable || !supabase) return;
  campaignSpellChannel = supabase
    .channel("campaign-spellbook")
    .on("postgres_changes", { event: "*", schema: "public", table: "campaign_spells" }, () => {
      void loadCampaignSpellbook({ quiet: true });
    })
    .subscribe();
  campaignSpellPollTimer = window.setInterval(() => {
    if (!document.hidden) void loadCampaignSpellbook({ quiet: true });
  }, 10000);
}

async function saveCampaignSpell(spell, { quiet = false } = {}) {
  if (!campaignSpellbookAvailable || !activeRecord) {
    if (!quiet) notify("The shared spellbook needs the Supabase campaign-spellbook upgrade before this spell can be shared.");
    return null;
  }
  const existing = campaignSpellRecordFor(spell);
  const sourceSheetId = existing?.created_by_sheet_id || spell.campaignCreatedBySheetId || activeRecord.id;
  const { data, error } = await supabase.rpc("save_campaign_spell", {
    p_spell_id: spell.campaignSpellId || null,
    p_sheet_id: sourceSheetId,
    p_data: campaignSpellPayload(spell),
  });
  if (error) {
    if (!quiet) notify(friendlyError(error));
    return null;
  }
  const record = Array.isArray(data) ? data[0] : data;
  if (!record) return null;
  spell.campaignSpellId = record.id;
  spell.campaignCreatedBy = record.created_by;
  spell.campaignCreatedBySheetId = record.created_by_sheet_id;
  spell.campaignApproved = record.approved === true;
  spell.campaignApprovedAt = record.approved_at || "";
  const index = campaignSpells.findIndex((item) => item.id === record.id);
  const normalizedRecord = { ...record, data: normalizeSpellRecord({ ...(record.data || {}), isCustom: true }) };
  if (index >= 0) campaignSpells[index] = normalizedRecord;
  else campaignSpells.push(normalizedRecord);
  campaignSpells.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  markDirty();
  populatePortalCatalogs();
  return record;
}

async function setCampaignSpellApproval(spell, approved) {
  if (!isDm() || !spell?.campaignSpellId) return;
  const { data, error } = await supabase.rpc("set_campaign_spell_approval", {
    p_spell_id: spell.campaignSpellId,
    p_approved: approved,
  });
  if (error) {
    notify(friendlyError(error));
    renderSpellbook();
    return;
  }
  const record = Array.isArray(data) ? data[0] : data;
  spell.campaignApproved = record?.approved === true;
  spell.campaignApprovedAt = record?.approved_at || "";
  await loadCampaignSpellbook({ quiet: true });
  notify(spell.campaignApproved ? `${spell.name} is now available to the whole party.` : `${spell.name} remains visible but cannot be selected by other players.`);
}

async function migrateCustomSpellsToCampaign() {
  if (!campaignSpellbookAvailable || !sheetState || !activeRecord) return;
  const pending = sheetState.spells.filter((spell) => spell.isCustom && !spell.campaignSpellId);
  for (const spell of pending) await saveCampaignSpell(spell, { quiet: true });
  if (pending.length) {
    renderSpellbook();
    await saveSheet();
  }
}

function activateHelperTarget(targetId) {
  const messages = {
    "attacks-card": "Choose a weapon, press Attack, then roll Damage after the DM confirms the hit.",
    "spellbook-card": "Choose the casting level, press Cast to spend the slot, then use the spell’s Attack, Save DC, or Damage control.",
    "skills-card": "Find the skill, choose Normal, ADV, or DIS, then press Roll.",
    "vitals-card": "Enter an amount, then choose Damage or Heal. Temporary HP has its own field.",
    "inventory-card": "Find the item in Inventory. Change its quantity, spend a charge, or use its effect from that card.",
  };
  document.querySelectorAll(".helper-focus").forEach((element) => element.classList.remove("helper-focus"));
  const target = document.getElementById(targetId);
  if (!target) return;
  target.classList.add("helper-focus");
  elements.helperModeTip.textContent = messages[targetId] || "The guide has highlighted the controls you need.";
  target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  window.setTimeout(() => target.classList.remove("helper-focus"), 8000);
}

function friendlyError(error) {
  const message = error?.message || "Something went wrong.";
  if (/invalid login credentials/i.test(message)) return "That email and password do not match.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email before signing in.";
  if (/failed to fetch/i.test(message)) return "The portal could not reach its secure data service. Check your connection and try again.";
  if (/campaign_spells|save_campaign_spell|set_campaign_spell_approval/i.test(message)) return "The campaign spellbook needs its Supabase upgrade before shared custom spells can be used.";
  if (/bestiary_templates|dm_creatures/i.test(message)) return "The private Bestiary & NPC workspace needs its two Supabase scripts before it can be used.";
  if (/character_sheet_snapshots|schema cache|does not exist/i.test(message)) return "Sheet saves need the Supabase snapshot upgrade before they can be used.";
  return message;
}

function makeEntryId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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

function isDm() {
  return currentProfile?.role === "dm";
}

function playerHasFullEditAccess() {
  return !isDm()
    && Boolean(activeRecord?.player_full_edit_enabled)
    && activeRecord?.owner_id === currentUser?.id;
}

function canEditCharacterBuild() {
  return isDm() || playerHasFullEditAccess();
}

function renderPlayerEditAccess() {
  const visible = isDm() && Boolean(activeRecord?.owner_id) && activeRecord?.sheet_kind !== "dm-npc";
  elements.playerEditAccess.hidden = !visible;
  if (!visible) return;
  const enabled = activeRecord.player_full_edit_enabled === true;
  const characterName = activeRecord.character_name || activeRecord.player_name || "This character";
  elements.playerFullEditToggle.checked = enabled;
  elements.playerFullEditToggle.disabled = false;
  elements.playerEditAccess.dataset.enabled = String(enabled);
  elements.playerEditAccessTitle.textContent = enabled ? "Full-sheet player editing enabled" : "Protected build fields locked";
  elements.playerEditAccessNote.textContent = enabled
    ? `${characterName}'s player may edit class, level, abilities, proficiencies, attacks, features, and other protected sheet fields.`
    : `${characterName}'s player may edit live play values, but protected character-building fields remain DM-only.`;
}

function renderFullNpcRollPrivacy() {
  const visible = isDm() && activeRecord?.sheet_kind === "dm-npc";
  elements.fullNpcRollPrivacy.hidden = !visible;
  if (!visible) return;
  elements.fullNpcHideRolls.checked = sheetState?.settings?.hideNpcRollsFromPlayers === true;
}

function applyRolePermissions() {
  const dm = isDm();
  const canBuild = canEditCharacterBuild();
  const playMode = sheetViewMode !== "edit";
  const access = dm ? "dm" : canBuild ? "delegated" : "player";
  elements.sheetForm.dataset.access = access;
  for (const control of elements.sheetForm.querySelectorAll("[data-dm-only]")) {
    control.disabled = playMode || !canBuild || control.dataset.calculationDisabled === "true";
  }
  for (const control of elements.sheetForm.querySelectorAll("[data-admin-only]")) {
    control.disabled = !dm || control.dataset.calculationDisabled === "true";
  }
  elements.identitySubrace.disabled = playMode || !canBuild || !characterOptionKey(CHARACTER_OPTIONS.races, sheetState?.identity?.race);
  elements.identitySubclass.disabled = playMode || !canBuild || !characterOptionKey(CHARACTER_OPTIONS.classes, sheetState?.identity?.className);
  elements.permissionNote.textContent = dm
    ? playMode ? "Clean play view" : "Character builder unlocked"
    : canBuild ? "Full-sheet editing granted by the DM" : "Build fields locked by the DM";
  elements.permissionNote.dataset.access = access;
  elements.customFeatureBuilder.hidden = playMode || !canBuild;
  renderPlayerEditAccess();
  renderFullNpcRollPrivacy();
  renderInventoryCatalogResults(false);
  syncAutomaticSlotControls();
  syncAutomaticHitPointControls();
}

function applyAutomaticSpellSlots(target = sheetState) {
  if (!target?.settings?.autoSpellSlots) return null;
  const result = calculateSpellSlotProgression(
    target.identity?.className,
    target.identity?.subclass,
    target.identity?.level,
  );
  if (!result) return null;
  result.slots.forEach((maximum, index) => {
    const slot = target.spellSlots[index];
    slot.max = maximum;
    slot.used = Math.min(maximum, Math.max(0, Number(slot.used) || 0));
  });
  return result;
}

function syncAutomaticSlotControls(result = null) {
  const automatic = sheetState?.settings?.autoSpellSlots !== false;
  const calculation = result || (automatic
    ? calculateSpellSlotProgression(sheetState?.identity?.className, sheetState?.identity?.subclass, sheetState?.identity?.level)
    : null);
  elements.autoSpellSlots.checked = automatic;
  elements.autoSpellSlots.disabled = !canEditCharacterBuild();
  for (const control of elements.sheetForm.querySelectorAll('[data-field^="spellSlots."][data-field$=".max"]')) {
    control.disabled = !canEditCharacterBuild() || (automatic && Boolean(calculation));
  }
  if (!automatic) elements.slotRulesNote.textContent = "Manual maximums enabled";
  else if (calculation) elements.slotRulesNote.textContent = `${calculation.label} · Used / Maximum`;
  else elements.slotRulesNote.textContent = "No automatic progression for this class · Maximums remain editable";
}

function calculateHitPointProgression(target = sheetState) {
  const className = String(target?.identity?.className || "").trim();
  const classKey = normalizeCatalogKey(className);
  const hitDie = HIT_DIE_BY_CLASS[classKey];
  if (!hitDie) return null;
  const level = Math.min(20, Math.max(1, Math.floor(Number(target?.identity?.level) || 1)));
  const constitutionScore = Math.max(1, Math.floor(Number(target?.abilities?.constitution) || 10));
  const constitutionModifier = Math.floor((constitutionScore - 10) / 2);
  const fixedAverage = Math.floor(hitDie / 2) + 1;
  const firstLevelHitPoints = Math.max(1, hitDie + constitutionModifier);
  const laterLevelHitPoints = Math.max(1, fixedAverage + constitutionModifier);
  const adjustment = Math.round(Number(target?.settings?.hitPointAdjustment) || 0);
  const maximum = Math.max(1, firstLevelHitPoints + ((level - 1) * laterLevelHitPoints) + adjustment);
  return {
    className,
    level,
    hitDie,
    fixedAverage,
    constitutionModifier,
    firstLevelHitPoints,
    laterLevelHitPoints,
    adjustment,
    maximum,
  };
}

function applyAutomaticHitPoints(target = sheetState) {
  if (target?.settings?.autoHitPoints !== true) return null;
  const calculation = calculateHitPointProgression(target);
  if (!calculation) return null;
  target.vitals.maxHp = calculation.maximum;
  target.vitals.currentHp = Math.min(calculation.maximum, Math.max(0, Number(target.vitals.currentHp) || 0));
  return calculation;
}

function syncAutomaticHitPointControls(result = null) {
  const automatic = sheetState?.settings?.autoHitPoints === true;
  const calculation = result || (automatic ? calculateHitPointProgression(sheetState) : null);
  elements.autoHitPoints.checked = automatic;
  elements.autoHitPoints.disabled = !canEditCharacterBuild();
  elements.hitPointAdjustment.value = String(Math.round(Number(sheetState?.settings?.hitPointAdjustment) || 0));
  elements.hitPointAdjustment.disabled = !canEditCharacterBuild() || !automatic || !calculation;
  const maximumControl = elements.sheetForm.querySelector('[data-field="vitals.maxHp"]');
  maximumControl.dataset.calculationDisabled = String(automatic && Boolean(calculation));
  maximumControl.disabled = !canEditCharacterBuild() || (automatic && Boolean(calculation));
  if (!automatic) {
    elements.hitPointRulesNote.textContent = "Manual maximum HP enabled";
  } else if (!calculation) {
    elements.hitPointRulesNote.textContent = "This class has no automatic HP rule · Maximum HP remains editable";
  } else {
    const con = signedNumber(calculation.constitutionModifier);
    const adjustment = signedNumber(calculation.adjustment);
    elements.hitPointRulesNote.textContent = `${calculation.className} d${calculation.hitDie} · Level 1: ${calculation.firstLevelHitPoints} · Later levels: ${calculation.fixedAverage} ${con} CON (minimum 1) · Adjustment ${adjustment} · Maximum ${calculation.maximum}`;
  }
}

function characterOptionKey(options, value) {
  const target = normalizeCatalogKey(value);
  return options.find((option) => normalizeCatalogKey(option.key) === target || normalizeCatalogKey(option.name) === target)?.key || "";
}

function populateCharacterSelect(control, options, value, placeholder) {
  control.replaceChildren();
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = placeholder;
  control.append(empty);
  for (const item of options) {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = item.source ? `${item.name} · ${item.source}` : item.name;
    control.append(option);
  }
  if (value && ![...control.options].some((option) => option.value === value)) {
    const legacy = document.createElement("option");
    legacy.value = value;
    legacy.textContent = `${value} · saved value`;
    control.append(legacy);
  }
  control.value = value || "";
}

function populateIdentitySelectors({ resetInvalid = false } = {}) {
  if (!sheetState) return;
  const identity = sheetState.identity || {};
  const raceKey = characterOptionKey(CHARACTER_OPTIONS.races, identity.race);
  const classKey = characterOptionKey(CHARACTER_OPTIONS.classes, identity.className);
  const subraces = raceKey ? CHARACTER_OPTIONS.subraces.filter((option) => normalizeCatalogKey(option.parent) === normalizeCatalogKey(raceKey)) : [];
  const subclasses = classKey ? CHARACTER_OPTIONS.subclasses.filter((option) => normalizeCatalogKey(option.parent) === normalizeCatalogKey(classKey)) : [];

  if (resetInvalid && identity.subrace && !subraces.some((option) => normalizeCatalogKey(option.name) === normalizeCatalogKey(identity.subrace))) {
    identity.subrace = "";
  }
  if (resetInvalid && identity.subclass && !subclasses.some((option) => normalizeCatalogKey(option.name) === normalizeCatalogKey(identity.subclass))) {
    identity.subclass = "";
  }

  populateCharacterSelect(elements.identityRace, CHARACTER_OPTIONS.races, identity.race, "Choose race");
  populateCharacterSelect(elements.identitySubrace, subraces, identity.subrace, raceKey ? "Choose subrace" : "Choose race first");
  populateCharacterSelect(elements.identityClass, CHARACTER_OPTIONS.classes, identity.className, "Choose class");
  populateCharacterSelect(elements.identitySubclass, subclasses, identity.subclass, classKey ? "Choose subclass" : "Choose class first");
  elements.identitySubrace.disabled = !canEditCharacterBuild() || !raceKey;
  elements.identitySubclass.disabled = !canEditCharacterBuild() || !classKey;
}

function applyAutomaticDerivedVitals() {
  if (!sheetState) return;
  const calculated = calculatedDerivedVitals(sheetState);
  const settings = sheetState.settings.autoDerivedVitals;
  for (const [field, value] of Object.entries(calculated)) {
    if (settings[field] !== false) {
      sheetState.vitals[field] = value;
      const valueControl = elements.sheetForm.querySelector(`[data-field="vitals.${field}"]`);
      if (valueControl) valueControl.value = value;
    }
  }
  for (const control of elements.sheetForm.querySelectorAll("[data-auto-vital]")) {
    const field = control.dataset.autoVital;
    control.checked = settings[field] !== false;
    const valueControl = elements.sheetForm.querySelector(`[data-field="vitals.${field}"]`);
    if (valueControl) valueControl.dataset.calculationDisabled = String(settings[field] !== false);
  }
}

function currentStatBonusState() {
  if (!sheetState) return combinedActiveStatBonuses([]);
  const inventory = (sheetState.inventory || []).map((item) => ({
    ...item,
    available: item.location !== "bag" && Number(item.quantity) > 0,
  }));
  const features = (sheetState.customFeatures || []).map((feature) => ({ ...feature, available: true }));
  const automatic = automaticFeatureBonusSources();
  return combinedActiveStatBonuses([...inventory, ...features, ...automatic]);
}

function automaticFeatureBonusDefinition(featureName) {
  const name = normalizeCatalogKey(featureName);
  if (name === "bladesong") return { armorClass: Math.max(0, abilityModifier("intelligence")), speed: 10, note: "While Bladesong is active" };
  if (name === "durablemagic") return { armorClass: 2, note: "While concentrating on a spell" };
  if (name === "agileparry") return { armorClass: 2, note: "After the qualifying unarmed strike" };
  return null;
}

function automaticFeatureBonusSources() {
  if (!sheetState) return [];
  const result = deriveCurrentCharacterFeatures();
  const sources = [];
  for (const section of result.sections) {
    for (const feature of section.items) {
      const definition = automaticFeatureBonusDefinition(feature.name);
      const key = normalizeCatalogKey(feature.name);
      if (!definition || sheetState.settings.activeAutomaticFeatures[key] !== true) continue;
      const values = Object.fromEntries(TEMPORARY_STAT_BONUS_FIELDS.map((field) => [field, Number(definition[field]) || 0]));
      sources.push({
        name: feature.name,
        available: true,
        statBonuses: { enabled: true, active: true, values },
      });
    }
  }
  return sources;
}

function statBonusSourceText(field) {
  const active = currentStatBonusState();
  if (!active.totals[field]) return "";
  return `${signedNumber(active.totals[field])} active · ${active.sources.join(", ")}`;
}

function renderEffectiveVitals() {
  const bonuses = currentStatBonusState().totals;
  const values = {
    armorClass: (Number(sheetState?.vitals?.armorClass) || 10) + bonuses.armorClass,
    speed: (Number(sheetState?.vitals?.speed) || 0) + bonuses.speed,
    initiative: (Number(sheetState?.vitals?.initiative) || 0) + bonuses.initiative,
    passivePerception: (Number(sheetState?.vitals?.passivePerception) || 10) + bonuses.passivePerception,
  };
  elements.armorClassTotal.textContent = values.armorClass;
  elements.speedTotal.textContent = `${values.speed} ft`;
  elements.initiativeTotal.textContent = signedNumber(values.initiative);
  elements.passivePerceptionTotal.textContent = values.passivePerception;
  for (const [field, output, note] of [
    ["armorClass", elements.armorClassTotal, elements.armorClassBonus],
    ["speed", elements.speedTotal, elements.speedBonus],
    ["initiative", elements.initiativeTotal, elements.initiativeBonus],
    ["passivePerception", elements.passivePerceptionTotal, elements.passivePerceptionBonus],
  ]) {
    output.dataset.buffed = String(Boolean(bonuses[field]));
    note.textContent = statBonusSourceText(field);
  }
}

function hydrateSheet() {
  const automaticSlotResult = applyAutomaticSpellSlots();
  const automaticHitPointResult = applyAutomaticHitPoints();
  applyAutomaticDerivedVitals();
  populateIdentitySelectors();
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
  syncAutomaticSlotControls(automaticSlotResult);
  syncAutomaticHitPointControls(automaticHitPointResult);
  renderDerivedValues();
  applyRolePermissions();
}

function renderDerivedValues() {
  applyAutomaticDerivedVitals();
  let current = Math.max(0, Math.floor(Number(sheetState?.vitals?.currentHp) || 0));
  const maximum = Math.max(1, Number(sheetState?.vitals?.maxHp) || 1);
  const currentControl = elements.sheetForm.querySelector('[data-field="vitals.currentHp"]');
  currentControl.max = String(maximum);
  if (current > maximum) {
    current = maximum;
    sheetState.vitals.currentHp = maximum;
    currentControl.value = String(maximum);
  }
  elements.hpCurrent.textContent = current;
  elements.hpMax.textContent = maximum;
  elements.healthFill.style.width = `${Math.min(100, (current / maximum) * 100)}%`;

  const name = sheetState?.identity?.name?.trim() || "?";
  elements.monogram.textContent = name.slice(0, 1).toUpperCase();
  renderCharacterPortrait();

  for (const output of elements.sheetForm.querySelectorAll("[data-modifier]")) {
    const score = Number(getPath(sheetState, output.dataset.modifier)) || 10;
    const modifier = Math.floor((score - 10) / 2);
    output.textContent = modifier >= 0 ? `+${modifier}` : String(modifier);
  }

  const featureResult = deriveCurrentCharacterFeatures();
  const preparedSpellsChanged = syncAlwaysPreparedSpells(featureResult);

  renderConditions();
  renderEffectiveVitals();
  renderDeathPips("successes");
  renderDeathPips("failures");
  renderDeathSavePrivacy();
  renderInspiration();
  renderChecks(elements.skillsList, SKILL_DEFINITIONS, sheetState.skills, true);
  renderChecks(elements.savingThrowsList, SAVE_DEFINITIONS, sheetState.savingThrows, false);
  renderTraining();
  renderLifeLegend();
  renderAttacks();
  renderCompanions();
  renderInventory();
  renderSpellbook();
  renderClassResources(featureResult);
  renderCharacterChoices(featureResult);
  renderAutomaticFeatures(featureResult);
  renderCustomFeatures();
  if (preparedSpellsChanged) markDirty();
  applyRolePermissions();
  applyDeathAndConditionState();
}

function conditionDescription(name) {
  return CONDITION_DEFINITIONS.find((condition) => condition.name.toLowerCase() === String(name).toLowerCase())?.description || "Custom campaign status. Ask the DM for its specific effects.";
}

function renderConditions() {
  const active = sheetState.conditions || [];
  elements.conditionChips.replaceChildren();
  for (const condition of active) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "condition-chip";
    chip.title = `${conditionDescription(condition)} Click to remove.`;
    const chipLabel = document.createElement("span");
    chipLabel.textContent = condition;
    const chipRemove = document.createElement("strong");
    chipRemove.setAttribute("aria-hidden", "true");
    chipRemove.textContent = "×";
    chip.append(chipLabel, chipRemove);
    chip.setAttribute("aria-label", `Remove ${condition}`);
    chip.addEventListener("click", () => {
      sheetState.conditions = sheetState.conditions.filter((item) => item !== condition);
      renderConditions();
      applyDeathAndConditionState();
      markDirty();
    });
    elements.conditionChips.append(chip);
  }
  elements.conditionsEmpty.hidden = active.length > 0;
  elements.activeConditionDescriptions.replaceChildren();
  for (const condition of active) {
    const card = document.createElement("article");
    card.className = "active-condition-description";
    const name = document.createElement("strong");
    name.textContent = condition;
    const description = document.createElement("p");
    description.textContent = conditionDescription(condition);
    card.append(name, description);
    elements.activeConditionDescriptions.append(card);
  }

  elements.conditionOptions.replaceChildren();
  for (const definition of CONDITION_DEFINITIONS) {
    const label = document.createElement("label");
    label.className = "condition-option";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = active.some((condition) => condition.toLowerCase() === definition.name.toLowerCase());
    const copy = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = definition.name;
    const description = document.createElement("small");
    description.textContent = definition.description;
    copy.append(name, description);
    input.addEventListener("change", () => {
      if (input.checked && !sheetState.conditions.some((condition) => condition.toLowerCase() === definition.name.toLowerCase())) {
        sheetState.conditions.push(definition.name);
      } else if (!input.checked) {
        sheetState.conditions = sheetState.conditions.filter((condition) => condition.toLowerCase() !== definition.name.toLowerCase());
      }
      renderConditions();
      applyDeathAndConditionState();
      markDirty();
    });
    label.append(input, copy);
    elements.conditionOptions.append(label);
  }

  const exhaustionLevel = Math.min(6, Math.max(0, Number(sheetState.exhaustion) || 0));
  elements.exhaustionLevel.value = String(exhaustionLevel);
  elements.exhaustionDescription.replaceChildren();
  elements.exhaustionDescription.dataset.level = String(exhaustionLevel);
  if (!exhaustionLevel) {
    const clear = document.createElement("p");
    clear.className = "exhaustion-clear";
    clear.textContent = EXHAUSTION_DESCRIPTIONS[0];
    elements.exhaustionDescription.append(clear);
  } else {
    for (let level = 1; level <= exhaustionLevel; level += 1) {
      const effect = document.createElement("article");
      effect.className = `exhaustion-effect${level === exhaustionLevel ? " is-current" : ""}`;
      const label = document.createElement("strong");
      label.textContent = `Level ${level}`;
      const description = document.createElement("p");
      description.textContent = EXHAUSTION_DESCRIPTIONS[level].replace(/ \(plus all lower-level effects\)\.$/, ".");
      effect.append(label, description);
      elements.exhaustionDescription.append(effect);
    }
  }
}

function inventoryTotals() {
  const totals = { carriedWeight: 0, storedWeight: 0, storedVolume: 0 };
  for (const item of sheetState.inventory) {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const weight = quantity * Math.max(0, Number(item.unitWeight) || 0);
    const volume = quantity * Math.max(0, Number(item.unitVolume) || 0);
    if (item.location === "bag") {
      totals.storedWeight += weight;
      totals.storedVolume += volume;
    } else {
      totals.carriedWeight += weight;
    }
  }
  if (partyBagRecord?.carrier_sheet_id && partyBagRecord.carrier_sheet_id === activeRecord?.id) {
    totals.carriedWeight += Math.max(0, Number(partyBagRecord.exterior_weight) || 15);
  }
  return totals;
}

function compactNumber(value) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function addDefaultEffectRows(item) {
  if (item.effectRows.length) return;
  if (item.effectDie === 100) {
    item.effectRows = Array.from({ length: 10 }, (_, index) => ({
      id: makeEntryId(), min: index * 10 + 1, max: (index + 1) * 10, name: `Effect ${index + 1}`, description: "",
    }));
  } else {
    item.effectRows = Array.from({ length: item.effectDie }, (_, index) => ({
      id: makeEntryId(), min: index + 1, max: index + 1, name: `Effect ${index + 1}`, description: "",
    }));
  }
}

function effectRowLabel(row) {
  const range = row.min === row.max ? String(row.min) : `${row.min}–${row.max}`;
  return `${range} · ${row.name || "Unnamed effect"}`;
}

function spendInventoryEffectResource(item) {
  if (item.effectSpend === "quantity") {
    if (item.quantity <= 0) return false;
    item.quantity = Math.max(0, item.quantity - 1);
  } else if (item.effectSpend === "charge") {
    if (item.currentCharges <= 0) return false;
    item.currentCharges = Math.max(0, item.currentCharges - 1);
  }
  return true;
}

function useInventoryEffect(item) {
  if (!item.effectEnabled) return;
  if (item.effectSpend === "quantity" && item.quantity <= 0) {
    notify(`${item.name} has no uses remaining.`);
    return;
  }
  if (item.effectSpend === "charge" && item.currentCharges <= 0) {
    notify(`${item.name} has no charges remaining.`);
    return;
  }
  if (physicalDice) {
    const table = item.effectRows.map((row) => `${effectRowLabel(row)}: ${row.description || "No description entered"}`).join("; ");
    promptPhysicalRoll({
      title: item.name,
      instructions: `Roll d${item.effectDie}. ${table}`,
      fields: [{ key: "result", label: `d${item.effectDie} result`, formula: `1d${item.effectDie}`, min: 1, max: item.effectDie }],
      onSubmit: ({ result }) => {
        const row = item.effectRows.find((effect) => result >= effect.min && result <= effect.max);
        spendInventoryEffectResource(item);
        renderDerivedValues(); markDirty();
        notifyRoll(`${item.name}: d${item.effectDie} → ${result}. ${row ? `${row.name}: ${row.description || "No description entered."}` : "No effect is configured for this result."}`);
      },
    });
    return;
  }
  const result = 1 + Math.floor(Math.random() * item.effectDie);
  const row = item.effectRows.find((effect) => result >= effect.min && result <= effect.max);
  spendInventoryEffectResource(item);
  renderDerivedValues();
  markDirty();
  notifyRoll(`${item.name}: d${item.effectDie} → ${result}. ${row ? `${row.name}: ${row.description || "No description entered."}` : "No effect is configured for this result."}`);
}

function useFixedInventoryEffect(item) {
  if (!item.effectEnabled) return;
  if (item.effectSpend === "quantity" && item.quantity <= 0) {
    notify(`${item.name} has no uses remaining.`);
    return;
  }
  if (item.effectSpend === "charge" && item.currentCharges <= 0) {
    notify(`${item.name} has no charges remaining.`);
    return;
  }
  spendInventoryEffectResource(item);
  renderDerivedValues();
  markDirty();
  const remaining = item.effectSpend === "charge"
    ? `${item.currentCharges} of ${item.maxCharges} charges remain.`
    : item.effectSpend === "quantity" ? `${item.quantity} item${item.quantity === 1 ? "" : "s"} remain.` : "";
  notify(`${item.name} — ${item.fixedEffectName || "Used"}: ${item.fixedEffectDescription || "Effect activated."}${remaining ? ` ${remaining}` : ""}`);
}

function useCoinInventoryEffect(item) {
  if (!item.effectEnabled) return;
  if (item.effectSpend === "quantity" && item.quantity <= 0) { notify(`${item.name} has no uses remaining.`); return; }
  if (item.effectSpend === "charge" && item.currentCharges <= 0) { notify(`${item.name} has no charges remaining.`); return; }
  if (physicalDice) {
    promptPhysicalRoll({
      title: `${item.name} coin flip`,
      instructions: `Flip the coin, then enter 1 for Heads or 2 for Tails. Heads — ${item.coin.heads.name}: ${item.coin.heads.description || "No outcome entered."} Tails — ${item.coin.tails.name}: ${item.coin.tails.description || "No outcome entered."}`,
      fields: [{ key: "face", label: "1 = Heads · 2 = Tails", formula: "Physical coin", min: 1, max: 2 }],
      onSubmit: ({ face: faceNumber }) => {
        const faceName = faceNumber === 1 ? "Heads" : "Tails";
        const face = faceName === "Heads" ? item.coin.heads : item.coin.tails;
        spendInventoryEffectResource(item); renderDerivedValues(); markDirty();
        notifyRoll(`${item.name}: ${faceName}. ${face.name}: ${face.description || "No outcome entered."}${face.backlash ? ` Backlash: ${face.backlash}` : ""}`);
      },
    });
    return;
  }
  const faceName = Math.random() < 0.5 ? "Heads" : "Tails";
  const face = faceName === "Heads" ? item.coin.heads : faceName === "Tails" ? item.coin.tails : null;
  spendInventoryEffectResource(item);
  renderDerivedValues();
  markDirty();
  notifyRoll(`${item.name}: ${faceName}. ${face.name}: ${face.description || "No outcome entered."}${face.backlash ? ` Backlash: ${face.backlash}` : ""}`);
}

function makeInventoryField(labelText, value, onInput, { type = "text", minimum = null, dmOnly = false, textarea = false, rerenderOnChange = false } = {}) {
  const label = document.createElement("label");
  label.className = "inventory-field";
  const caption = document.createElement("span");
  caption.textContent = labelText;
  const input = document.createElement(textarea ? "textarea" : "input");
  if (!textarea) input.type = type;
  if (minimum != null) input.min = String(minimum);
  input.value = value ?? "";
  if (dmOnly) input.dataset.dmOnly = "";
  input.addEventListener("input", () => onInput(type === "number" ? Math.max(Number(minimum) || 0, Number(input.value) || 0) : input.value));
  if (rerenderOnChange) input.addEventListener("change", renderInventory);
  label.append(caption, input);
  return label;
}

function inventoryDisclosure(item) {
  const key = `${activeRecord?.id || "draft"}:${item.id}`;
  if (!inventoryDisclosureState.has(key)) inventoryDisclosureState.set(key, {});
  return inventoryDisclosureState.get(key);
}

function refreshInventorySummary() {
  const totals = inventoryTotals();
  const activeResistances = [...new Set(sheetState.inventory
    .filter((item) => item.resistancesActive && item.location !== "bag" && item.quantity > 0)
    .flatMap((item) => item.damageResistances))];
  elements.inventorySummary.innerHTML = `<span><strong>${sheetState.inventory.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0)}</strong> total units</span><span><strong>${compactNumber(totals.carriedWeight)} lb</strong> carried</span>${activeResistances.length ? `<span class="inventory-resistance-active"><strong>Resistant</strong> ${activeResistances.join(" · ")}</span>` : ""}`;
}

function renderInventoryEffectEditor(item, index) {
  const editor = document.createElement("section");
  editor.className = "inventory-effect-editor";

  const controls = document.createElement("div");
  controls.className = "inventory-effect-controls";
  const modeLabel = document.createElement("label");
  modeLabel.textContent = "Effect type";
  const mode = document.createElement("select");
  mode.dataset.dmOnly = "";
  [["fixed", "Fixed action · no roll"], ["random", "Random roll table"], ["both", "Fixed action + random table"], ["coin", "Coin flip · Heads / Tails"]].forEach(([value, text]) => {
    const option = document.createElement("option"); option.value = value; option.textContent = text; mode.append(option);
  });
  mode.value = item.effectMode;
  mode.addEventListener("change", () => {
    item.effectMode = mode.value;
    if (["random", "both"].includes(item.effectMode)) addDefaultEffectRows(item);
    renderInventory();
    markDirty();
  });
  modeLabel.append(mode);
  controls.append(modeLabel);

  const usesRandomTable = ["random", "both"].includes(item.effectMode);
  const usesFixedAction = ["fixed", "both"].includes(item.effectMode);
  const usesCoinFlip = item.effectMode === "coin";
  const dieLabel = document.createElement("label");
  dieLabel.textContent = "Effect die";
  const die = document.createElement("select");
  die.dataset.dmOnly = "";
  for (const sides of INVENTORY_EFFECT_DICE) {
    const option = document.createElement("option");
    option.value = String(sides);
    option.textContent = `d${sides}`;
    die.append(option);
  }
  die.value = String(item.effectDie);
  die.addEventListener("change", () => {
    item.effectDie = Number(die.value);
    if (!item.effectRows.length || window.confirm(`Replace the current effect table with blank result ranges for d${item.effectDie}?`)) {
      item.effectRows = [];
      addDefaultEffectRows(item);
    }
    renderInventory();
    markDirty();
  });
  dieLabel.append(die);

  const spendLabel = document.createElement("label");
  spendLabel.textContent = "Each use spends";
  const spend = document.createElement("select");
  spend.dataset.dmOnly = "";
  [["none", "Nothing"], ["quantity", "1 item"], ["charge", "1 charge"]].forEach(([value, text]) => {
    const option = document.createElement("option"); option.value = value; option.textContent = text; spend.append(option);
  });
  spend.value = item.effectSpend;
  spend.addEventListener("change", () => {
    item.effectSpend = spend.value;
    if (item.effectSpend === "charge" && item.maxCharges < 1) item.maxCharges = item.currentCharges = 1;
    renderInventory();
    markDirty();
  });
  spendLabel.append(spend);
  if (usesRandomTable) controls.append(dieLabel);
  controls.append(spendLabel);

  if (item.effectSpend === "charge") {
    controls.append(
      makeInventoryField("Maximum charges", item.maxCharges, (value) => {
        item.maxCharges = Math.floor(value); item.currentCharges = Math.min(item.maxCharges, item.currentCharges); markDirty();
      }, { type: "number", minimum: 0, dmOnly: true }),
    );
    const rechargeLabel = document.createElement("label");
    rechargeLabel.textContent = "Recharge";
    const recharge = document.createElement("select");
    recharge.dataset.dmOnly = "";
    recharge.innerHTML = '<option value="manual">Manual</option><option value="shortRest">Short rest</option><option value="longRest">Long rest</option>';
    recharge.value = item.recharge;
    recharge.addEventListener("change", () => { item.recharge = recharge.value; markDirty(); });
    rechargeLabel.append(recharge);
    controls.append(rechargeLabel);
  }

  const fixedFields = document.createElement("div");
  fixedFields.className = "inventory-fixed-effect-fields";
  if (usesFixedAction) {
    fixedFields.append(
      makeInventoryField("Action name", item.fixedEffectName, (value) => { item.fixedEffectName = value; markDirty(); }, { dmOnly: true }),
      makeInventoryField("Fixed effect / outcome", item.fixedEffectDescription, (value) => { item.fixedEffectDescription = value; markDirty(); }, { dmOnly: true, textarea: true }),
    );
  }

  const coinFields = document.createElement("div");
  coinFields.className = "inventory-coin-fields";
  if (usesCoinFlip) {
    for (const [key, label] of [["heads", "Heads"], ["tails", "Tails"]]) {
      const face = item.coin[key];
      const faceCard = document.createElement("section");
      faceCard.className = `inventory-coin-face inventory-coin-face--${key}`;
      const title = document.createElement("strong");
      title.textContent = label;
      faceCard.append(
        title,
        makeInventoryField("Outcome name", face.name, (value) => { face.name = value; markDirty(); }, { dmOnly: true }),
        makeInventoryField("Full outcome", face.description, (value) => { face.description = value; markDirty(); }, { dmOnly: true, textarea: true }),
        makeInventoryField("Optional backlash", face.backlash, (value) => { face.backlash = value; markDirty(); }, { dmOnly: true, textarea: true }),
      );
      coinFields.append(faceCard);
    }
  }

  const heading = document.createElement("div");
  heading.className = "inventory-effect-table-heading";
  heading.innerHTML = "<strong>Random effect table</strong><small>Ranges may cover one or several die results.</small>";
  const addRow = document.createElement("button");
  addRow.type = "button";
  addRow.className = "button button--secondary";
  addRow.dataset.dmOnly = "";
  addRow.textContent = "Add result";
  addRow.addEventListener("click", () => {
    const next = Math.min(item.effectDie, Math.max(0, ...item.effectRows.map((row) => row.max)) + 1);
    item.effectRows.push({ id: makeEntryId(), min: next, max: next, name: "New effect", description: "" });
    renderInventory(); markDirty();
  });
  heading.append(addRow);

  const rows = document.createElement("div");
  rows.className = "inventory-effect-rows";
  item.effectRows.forEach((row, rowIndex) => {
    const rowEditor = document.createElement("div");
    rowEditor.className = "inventory-effect-row-editor";
    rowEditor.append(
      makeInventoryField("From", row.min, (value) => { row.min = Math.max(1, Math.floor(value)); markDirty(); }, { type: "number", minimum: 1, dmOnly: true }),
      makeInventoryField("To", row.max, (value) => { row.max = Math.max(1, Math.floor(value)); markDirty(); }, { type: "number", minimum: 1, dmOnly: true }),
      makeInventoryField("Effect name", row.name, (value) => { row.name = value; markDirty(); }, { dmOnly: true }),
      makeInventoryField("Full effect", row.description, (value) => { row.description = value; markDirty(); }, { dmOnly: true, textarea: true }),
    );
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "inventory-effect-row-remove"; remove.dataset.dmOnly = ""; remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove effect row ${rowIndex + 1}`);
    remove.addEventListener("click", () => { item.effectRows.splice(rowIndex, 1); renderInventory(); markDirty(); });
    rowEditor.append(remove);
    rows.append(rowEditor);
  });
  editor.append(controls);
  if (usesFixedAction) editor.append(fixedFields);
  if (usesCoinFlip) editor.append(coinFields);
  if (usesRandomTable) editor.append(heading, rows);
  return editor;
}

function itemSpellStorageUsed(item) {
  return item.spellcasting.spells
    .filter((spell) => spell.itemResource === "stored")
    .reduce((sum, spell) => sum + Math.max(1, Number(spell.level) || 0), 0);
}

function castItemSpell(item, spell) {
  const spellIndex = item.spellcasting.spells.findIndex((candidate) => candidate.id === spell.id);
  if (spellIndex < 0) return;
  let resourceMessage = "";
  if (spell.itemResource === "stored") {
    item.spellcasting.spells.splice(spellIndex, 1);
    resourceMessage = "The stored spell leaves the item.";
  } else if (spell.itemResource === "slot" && Number(spell.level) > 0) {
    const slot = item.spellcasting.slots.find((entry) => entry.level >= Number(spell.level) && entry.used < entry.max);
    if (!slot) { notify(`${item.name} has no item spell slot available for ${spell.name}.`); return; }
    slot.used += 1;
    resourceMessage = `Item level ${slot.level} slot spent.`;
  }
  renderInventory();
  markDirty();
  const casting = [spell.cast, spell.range, spell.duration].filter(Boolean).join(" · ");
  notifyRoll(`${item.name} casts ${spell.name}${casting ? ` (${casting})` : ""}. ${resourceMessage}`.trim());
}

function rollItemSpellDamage(item, spell) {
  const parsed = parseDiceCombo(spell.damageFormula);
  if (!parsed) { notify(`${spell.name} does not have a rollable damage formula.`); return; }
  if (physicalDice) {
    promptPhysicalTotal({ title: `${item.name} · ${spell.name} damage`, formula: spell.damageFormula, messagePrefix: `${item.name} · ${spell.name} damage` });
    return;
  }
  const result = rollDiceCombo(parsed);
  notifyRoll(`${item.name} · ${spell.name} damage: ${spell.damageFormula} → ${result.total}${spell.damageType ? ` ${spell.damageType}` : ""}.`);
}

function renderInventorySpellcasting(item) {
  const magic = item.spellcasting;
  const disclosure = inventoryDisclosure(item);
  const section = document.createElement("section");
  section.className = "inventory-spellcasting";
  const heading = document.createElement("header");
  const identity = document.createElement("div");
  const title = document.createElement("strong"); title.textContent = "Item spellcasting";
  const note = document.createElement("small");
  note.textContent = `${magic.ability || "Item"} casting${magic.saveDc ? ` · DC ${magic.saveDc}` : ""}${magic.attackBonus ? ` · ${magic.attackBonus} spell attack` : ""}`;
  identity.append(title, note);
  const restore = document.createElement("button");
  restore.type = "button"; restore.className = "text-button"; restore.textContent = "Restore item slots";
  restore.disabled = !magic.slots.some((slot) => slot.used > 0);
  restore.addEventListener("click", () => { magic.slots.forEach((slot) => { slot.used = 0; }); renderInventory(); markDirty(); notify(`${item.name}'s item spell slots were restored.`); });
  heading.append(identity, restore);
  section.append(heading);

  const slots = document.createElement("div");
  slots.className = "inventory-spell-slots";
  for (const slot of magic.slots.filter((entry) => entry.max > 0)) {
    const chip = document.createElement("span");
    chip.textContent = `L${slot.level} ${slot.max - slot.used}/${slot.max}`;
    chip.title = `Level ${slot.level} item slots remaining`;
    slots.append(chip);
  }
  if (magic.mode !== "storage" && !slots.childElementCount) {
    const empty = document.createElement("small"); empty.textContent = "No item spell slots configured."; slots.append(empty);
  }
  if (["storage", "both"].includes(magic.mode)) {
    const capacity = document.createElement("span");
    capacity.textContent = `Stored ${itemSpellStorageUsed(item)}/${magic.storageCapacity} levels`;
    slots.append(capacity);
  }
  section.append(slots);

  const spellList = document.createElement("div");
  spellList.className = "inventory-item-spells";
  for (const spell of magic.spells) {
    const card = document.createElement("article");
    const copy = document.createElement("div");
    const name = document.createElement("strong"); name.textContent = spell.name;
    const meta = document.createElement("small");
    meta.textContent = `${spellLevelLabel(spell.level)} · ${spell.itemResource === "stored" ? "Stored spell" : spell.itemResource === "free" ? "Free casting" : "Uses item slot"}`;
    copy.append(name, meta);
    const actions = document.createElement("div");
    const cast = document.createElement("button"); cast.type = "button"; cast.className = "button inventory-effect-use"; cast.textContent = "Cast";
    cast.addEventListener("click", () => castItemSpell(item, spell));
    actions.append(cast);
    if (spell.damageFormula) {
      const damage = document.createElement("button"); damage.type = "button"; damage.className = "button button--secondary"; damage.textContent = "Damage";
      damage.addEventListener("click", () => rollItemSpellDamage(item, spell)); actions.append(damage);
    }
    if (canEditCharacterBuild()) {
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "text-button"; remove.dataset.dmOnly = ""; remove.textContent = "Remove";
      remove.addEventListener("click", () => { magic.spells = magic.spells.filter((candidate) => candidate.id !== spell.id); renderInventory(); markDirty(); });
      actions.append(remove);
    }
    const details = document.createElement("details");
    const summary = document.createElement("summary"); summary.textContent = "Spell details";
    const description = document.createElement("p"); description.textContent = spell.description || "No spell description entered.";
    details.append(summary, description);
    card.append(copy, actions, details);
    spellList.append(card);
  }
  if (!magic.spells.length) {
    const empty = document.createElement("p"); empty.className = "inventory-spells-empty"; empty.textContent = "No spells are currently held by this item."; spellList.append(empty);
  }
  section.append(spellList);

  const mayManageStored = ["storage", "both"].includes(magic.mode);
  if (canEditCharacterBuild() || mayManageStored) {
    const add = document.createElement("div"); add.className = "inventory-spell-add";
    const name = document.createElement("input"); name.placeholder = "Spell name"; name.setAttribute("list", "spell-catalog-options");
    const resource = document.createElement("select");
    [["slot", "Use item slot"], ["stored", "Stored spell (expended)"], ["free", "Free casting"]].forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; resource.append(option); });
    resource.value = magic.mode === "storage" ? "stored" : "slot";
    if (!canEditCharacterBuild()) {
      [...resource.options].forEach((option) => { option.disabled = option.value !== "stored"; });
      resource.value = "stored";
    }
    const button = document.createElement("button"); button.type = "button"; button.className = "button button--secondary"; button.textContent = "Add spell";
    button.addEventListener("click", () => {
      const catalog = catalogSpellFor(name.value.trim());
      if (!catalog) { notify("Choose an exact spell from the catalog."); return; }
      const storedCost = Math.max(1, Number(catalog.level) || 0);
      if (resource.value === "stored" && itemSpellStorageUsed(item) + storedCost > magic.storageCapacity) {
        notify(`${item.name} can hold only ${magic.storageCapacity} spell levels.`); return;
      }
      magic.spells.push({ ...normalizeSpellRecord(catalog), id: makeEntryId(), itemResource: resource.value });
      renderInventory(); markDirty(); notify(`${catalog.name} added to ${item.name}.`);
    });
    add.append(name, resource, button); section.append(add);
  }

  if (canEditCharacterBuild()) {
    const editor = document.createElement("details"); editor.className = "inventory-spell-editor";
    editor.open = disclosure.spellEditorOpen === true;
    editor.addEventListener("toggle", () => { disclosure.spellEditorOpen = editor.open; });
    const summary = document.createElement("summary"); summary.textContent = "Configure item magic";
    const fields = document.createElement("div"); fields.className = "inventory-spell-editor-fields";
    const modeLabel = document.createElement("label"); modeLabel.textContent = "Magic type";
    const mode = document.createElement("select"); mode.dataset.dmOnly = "";
    [["slots", "Built-in spells + item slots"], ["storage", "Stores expended spells"], ["both", "Slots and stored spells"]].forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; mode.append(option); });
    mode.value = magic.mode; mode.addEventListener("change", () => { magic.mode = mode.value; renderInventory(); markDirty(); }); modeLabel.append(mode);
    fields.append(
      modeLabel,
      makeInventoryField("Casting ability", magic.ability, (value) => { magic.ability = value; markDirty(); }, { dmOnly: true }),
      makeInventoryField("Spell attack bonus", magic.attackBonus, (value) => { magic.attackBonus = value; markDirty(); }, { dmOnly: true }),
      makeInventoryField("Spell save DC", magic.saveDc, (value) => { magic.saveDc = value; markDirty(); }, { dmOnly: true }),
      makeInventoryField("Stored spell-level capacity", magic.storageCapacity, (value) => { magic.storageCapacity = Math.max(1, Math.floor(value)); markDirty(); }, { type: "number", minimum: 1, dmOnly: true }),
    );
    const rechargeLabel = document.createElement("label"); rechargeLabel.textContent = "Slots recharge";
    const recharge = document.createElement("select"); recharge.dataset.dmOnly = "";
    recharge.innerHTML = '<option value="longRest">Long rest</option><option value="shortRest">Short rest</option>';
    recharge.value = magic.recharge;
    recharge.addEventListener("change", () => { magic.recharge = recharge.value; markDirty(); });
    rechargeLabel.append(recharge); fields.append(rechargeLabel);
    const slotGrid = document.createElement("div"); slotGrid.className = "inventory-spell-slot-editor";
    magic.slots.forEach((slot) => slotGrid.append(makeInventoryField(`Level ${slot.level} slots`, slot.max, (value) => { slot.max = Math.floor(value); slot.used = Math.min(slot.used, slot.max); markDirty(); }, { type: "number", minimum: 0, dmOnly: true })));
    editor.append(summary, fields, slotGrid); section.append(editor);
  }
  return section;
}

function temporaryBonusSummary(statBonuses) {
  return TEMPORARY_STAT_BONUS_FIELDS
    .filter((field) => statBonuses.values[field])
    .map((field) => `${field.replace(/([A-Z])/g, " $1").toLowerCase()} ${signedNumber(statBonuses.values[field])}`)
    .join(" · ") || "No bonuses configured";
}

function renderInventoryStatBonusEditor(item) {
  const editor = document.createElement("section");
  editor.className = "temporary-bonus-editor inventory-stat-bonus-editor";
  const heading = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = "Character bonuses while active";
  const note = document.createElement("small");
  note.textContent = "These adjust the live totals without changing the character's base numbers. Multiple active items stack.";
  heading.append(title, note);
  const grid = document.createElement("div");
  grid.className = "temporary-bonus-grid";
  for (const field of TEMPORARY_STAT_BONUS_FIELDS) {
    grid.append(makeInventoryField(
      field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
      item.statBonuses.values[field],
      (value) => {
        item.statBonuses.values[field] = Number(value) || 0;
        renderEffectiveVitals(); renderAttacks(); renderSpellbook(); markDirty();
      },
      { type: "number", minimum: -20, dmOnly: true },
    ));
  }
  editor.append(heading, grid);
  return editor;
}

function renderInventoryResistanceEditor(item) {
  const editor = document.createElement("section");
  editor.className = "inventory-resistance-editor";
  const heading = document.createElement("strong");
  heading.textContent = "Damage resistances while active";
  const note = document.createElement("small");
  note.textContent = "The DM chooses the damage types. The carrier can then activate or deactivate the item during play.";
  const grid = document.createElement("div");
  grid.className = "inventory-resistance-grid";
  for (const type of DAMAGE_TYPES) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox"; checkbox.checked = item.damageResistances.includes(type); checkbox.dataset.dmOnly = "";
    checkbox.addEventListener("change", () => {
      item.damageResistances = checkbox.checked
        ? [...new Set([...item.damageResistances, type])]
        : item.damageResistances.filter((candidate) => candidate !== type);
      if (!item.damageResistances.length) item.resistancesActive = false;
      renderInventory(); markDirty();
    });
    label.append(checkbox, document.createTextNode(type));
    grid.append(label);
  }
  editor.append(heading, note, grid);
  return editor;
}

function renderInventory() {
  elements.inventoryList.replaceChildren();
  elements.inventoryEmpty.hidden = sheetState.inventory.length > 0;
  refreshInventorySummary();

  sheetState.inventory.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = `inventory-item${item.effectEnabled ? " inventory-item--enchanted" : ""}${item.location === "bag" ? " inventory-item--stored" : ""}${item.statBonuses.enabled && item.statBonuses.active && item.location !== "bag" && item.quantity > 0 ? " inventory-item--bonus-active" : ""}`;
    const top = document.createElement("div");
    top.className = "inventory-item-top";
    const name = makeInventoryField("Item", item.name, (value) => { item.name = value; markDirty(); });
    name.classList.add("inventory-field--name");
    const quantity = makeInventoryField("Quantity", item.quantity, (value) => {
      item.quantity = value;
      refreshInventorySummary();
      renderEffectiveVitals(); renderAttacks(); renderSpellbook();
      markDirty();
    }, { type: "number", minimum: 0, rerenderOnChange: false });
    quantity.classList.add("inventory-field--quantity");
    const locationLabel = document.createElement("label");
    locationLabel.className = "inventory-field inventory-field--location";
    locationLabel.textContent = "Location";
    const location = document.createElement("select");
    location.innerHTML = '<option value="carried">Carried by this character</option><option value="bag">Shared Bag of Holding</option>';
    location.value = item.location;
    location.querySelector('[value="bag"]').disabled = !partyBagAvailable;
    location.addEventListener("change", () => { item.location = location.value; renderDerivedValues(); markDirty(); });
    locationLabel.append(location);
    const quantityButtons = document.createElement("div");
    quantityButtons.className = "inventory-quantity-actions";
    const minus = document.createElement("button");
    minus.type = "button"; minus.textContent = "−"; minus.title = "Use or remove one"; minus.disabled = item.quantity <= 0;
    minus.addEventListener("click", () => { item.quantity = Math.max(0, item.quantity - 1); renderDerivedValues(); markDirty(); });
    const plus = document.createElement("button");
    plus.type = "button"; plus.textContent = "+"; plus.title = "Add one";
    plus.addEventListener("click", () => { item.quantity += 1; renderDerivedValues(); markDirty(); });
    quantityButtons.append(minus, plus);
    top.append(name, quantity, quantityButtons, locationLabel);

    const liveActions = document.createElement("div");
    liveActions.className = "inventory-live-actions";
    if (item.effectEnabled) {
      const unavailable = (item.effectSpend === "quantity" && item.quantity <= 0) || (item.effectSpend === "charge" && item.currentCharges <= 0);
      if (["fixed", "both"].includes(item.effectMode)) {
        const useFixed = document.createElement("button");
        useFixed.type = "button"; useFixed.className = "button inventory-effect-use"; useFixed.textContent = item.fixedEffectName || "Use item";
        useFixed.disabled = unavailable;
        useFixed.addEventListener("click", () => useFixedInventoryEffect(item));
        liveActions.append(useFixed);
      }
      if (["random", "both"].includes(item.effectMode)) {
        const useRandom = document.createElement("button");
        useRandom.type = "button"; useRandom.className = "button inventory-effect-use"; useRandom.textContent = `Roll d${item.effectDie} effect`;
        useRandom.disabled = unavailable;
        useRandom.addEventListener("click", () => useInventoryEffect(item));
        liveActions.append(useRandom);
      }
      if (item.effectMode === "coin") {
        const flip = document.createElement("button");
        flip.type = "button"; flip.className = "button inventory-effect-use"; flip.textContent = "Flip coin";
        flip.disabled = unavailable;
        flip.addEventListener("click", () => useCoinInventoryEffect(item));
        liveActions.append(flip);
      }
      if (item.effectSpend === "charge") {
        const charges = document.createElement("span");
        charges.className = "inventory-charge-count";
        charges.textContent = `${item.currentCharges} / ${item.maxCharges} charges`;
        const restore = document.createElement("button");
        restore.type = "button"; restore.className = "text-button"; restore.textContent = "+ charge"; restore.disabled = item.currentCharges >= item.maxCharges;
        restore.addEventListener("click", () => { item.currentCharges = Math.min(item.maxCharges, item.currentCharges + 1); renderInventory(); markDirty(); });
        liveActions.append(charges, restore);
      }
    }
    if (item.statBonuses.enabled) {
      const active = document.createElement("button");
      active.type = "button";
      active.className = `button temporary-bonus-toggle${item.statBonuses.active ? " is-active" : ""}`;
      active.textContent = item.statBonuses.active ? "Bonuses active" : "Activate bonuses";
      active.disabled = item.location === "bag" || item.quantity <= 0;
      active.title = item.location === "bag" ? "Move the item to the character before activating it" : "Toggle this item's temporary character bonuses";
      active.addEventListener("click", () => {
        item.statBonuses.active = !item.statBonuses.active;
        renderDerivedValues(); markDirty();
        notify(`${item.name}: bonuses ${item.statBonuses.active ? "activated" : "deactivated"}.`);
      });
      const summary = document.createElement("span");
      summary.className = "temporary-bonus-summary";
      summary.textContent = temporaryBonusSummary(item.statBonuses);
      liveActions.append(active, summary);
    }
    if (item.damageResistances.length) {
      const active = document.createElement("button");
      active.type = "button";
      active.className = `button resistance-toggle${item.resistancesActive ? " is-active" : ""}`;
      active.textContent = item.resistancesActive ? "Resistances active" : "Activate resistances";
      active.disabled = item.location === "bag" || item.quantity <= 0;
      active.addEventListener("click", () => {
        item.resistancesActive = !item.resistancesActive;
        renderInventory(); markDirty();
        notify(`${item.name}: ${item.resistancesActive ? "resisting" : "no longer resisting"} ${item.damageResistances.join(", ")}.`);
      });
      const summary = document.createElement("span");
      summary.className = "resistance-summary";
      summary.textContent = item.damageResistances.join(" · ");
      liveActions.append(active, summary);
    }
    if (liveActions.childElementCount) card.append(top, liveActions); else card.append(top);

    const details = document.createElement("details");
    details.className = "inventory-item-details";
    const disclosure = inventoryDisclosure(item);
    details.open = disclosure.detailsOpen == null
      ? Boolean(item.effectEnabled || item.spellcasting.enabled || item.statBonuses.enabled)
      : disclosure.detailsOpen;
    details.addEventListener("toggle", () => { disclosure.detailsOpen = details.open; });
    const summary = document.createElement("summary");
    summary.textContent = item.effectEnabled || item.spellcasting.enabled ? "Item details & magical effects" : "Item details";
    const detailFields = document.createElement("div");
    detailFields.className = "inventory-detail-fields";
    detailFields.append(
      makeInventoryField("Weight each (lb)", item.unitWeight, (value) => { item.unitWeight = value; refreshInventorySummary(); markDirty(); }, { type: "number", minimum: 0 }),
      makeInventoryField("Volume each (ft³)", item.unitVolume, (value) => { item.unitVolume = value; markDirty(); }, { type: "number", minimum: 0 }),
      makeInventoryField("Wrapped notes", item.notes, (value) => { item.notes = value; markDirty(); }, { textarea: true }),
    );
    detailFields.lastElementChild.classList.add("inventory-field--notes");

    const effectToggle = document.createElement("label");
    effectToggle.className = "inventory-effect-toggle";
    effectToggle.dataset.dmOnly = "";
    const effectCheckbox = document.createElement("input");
    effectCheckbox.type = "checkbox"; effectCheckbox.checked = item.effectEnabled; effectCheckbox.dataset.dmOnly = "";
    effectCheckbox.addEventListener("change", () => {
      item.effectEnabled = effectCheckbox.checked;
      if (item.effectEnabled && ["random", "both"].includes(item.effectMode)) addDefaultEffectRows(item);
      renderInventory(); applyRolePermissions(); markDirty();
    });
    effectToggle.append(effectCheckbox, document.createTextNode(" This item has a rollable or charge-based effect"));
    const spellcastingToggle = document.createElement("label");
    spellcastingToggle.className = "inventory-effect-toggle"; spellcastingToggle.dataset.dmOnly = "";
    const spellcastingCheckbox = document.createElement("input");
    spellcastingCheckbox.type = "checkbox"; spellcastingCheckbox.checked = item.spellcasting.enabled; spellcastingCheckbox.dataset.dmOnly = "";
    spellcastingCheckbox.addEventListener("change", () => { item.spellcasting.enabled = spellcastingCheckbox.checked; renderInventory(); applyRolePermissions(); markDirty(); });
    spellcastingToggle.append(spellcastingCheckbox, document.createTextNode(" This item casts or stores spells"));
    const bonusToggle = document.createElement("label");
    bonusToggle.className = "inventory-effect-toggle"; bonusToggle.dataset.dmOnly = "";
    const bonusCheckbox = document.createElement("input");
    bonusCheckbox.type = "checkbox"; bonusCheckbox.checked = item.statBonuses.enabled; bonusCheckbox.dataset.dmOnly = "";
    bonusCheckbox.addEventListener("change", () => {
      item.statBonuses.enabled = bonusCheckbox.checked;
      if (!bonusCheckbox.checked) item.statBonuses.active = false;
      renderDerivedValues(); markDirty();
    });
    bonusToggle.append(bonusCheckbox, document.createTextNode(" This item grants toggleable character bonuses"));
    const resistanceToggle = document.createElement("label");
    resistanceToggle.className = "inventory-effect-toggle"; resistanceToggle.dataset.dmOnly = "";
    const resistanceCheckbox = document.createElement("input");
    resistanceCheckbox.type = "checkbox"; resistanceCheckbox.checked = item.damageResistances.length > 0; resistanceCheckbox.dataset.dmOnly = "";
    resistanceCheckbox.addEventListener("change", () => {
      if (resistanceCheckbox.checked && !item.damageResistances.length) item.damageResistances = ["Fire"];
      if (!resistanceCheckbox.checked) { item.damageResistances = []; item.resistancesActive = false; }
      renderInventory(); markDirty();
    });
    resistanceToggle.append(resistanceCheckbox, document.createTextNode(" This item can grant damage resistance"));
    detailFields.append(effectToggle, spellcastingToggle, bonusToggle, resistanceToggle);
    details.append(summary, detailFields);

    if (item.effectEnabled) {
      if (["fixed", "both"].includes(item.effectMode)) {
        const fixed = document.createElement("div");
        fixed.className = "inventory-fixed-effect-summary";
        const fixedName = document.createElement("strong");
        fixedName.textContent = item.fixedEffectName || "Use item";
        const fixedDescription = document.createElement("p");
        fixedDescription.textContent = item.fixedEffectDescription || "No fixed effect description entered.";
        fixed.append(fixedName, fixedDescription);
        details.append(fixed);
      }
      if (["random", "both"].includes(item.effectMode)) {
        const table = document.createElement("div");
        table.className = "inventory-effect-table";
        item.effectRows.forEach((row) => {
          const entry = document.createElement("div");
          const label = document.createElement("strong");
          label.textContent = effectRowLabel(row);
          const description = document.createElement("p");
          description.textContent = row.description || "No description entered.";
          entry.append(label, description);
          table.append(entry);
        });
        details.append(table);
      }
      if (item.effectMode === "coin") {
        const faces = document.createElement("div");
        faces.className = "inventory-coin-summary";
        for (const [label, face] of [["Heads", item.coin.heads], ["Tails", item.coin.tails]]) {
          const entry = document.createElement("section");
          const heading = document.createElement("strong");
          heading.textContent = `${label} · ${face.name || label}`;
          const description = document.createElement("p");
          description.textContent = face.description || "No outcome entered.";
          entry.append(heading, description);
          if (face.backlash) {
            const backlash = document.createElement("p");
            backlash.className = "inventory-coin-backlash";
            backlash.textContent = `Backlash: ${face.backlash}`;
            entry.append(backlash);
          }
          faces.append(entry);
        }
        details.append(faces);
      }
      if (canEditCharacterBuild()) details.append(renderInventoryEffectEditor(item, index));
    }
    if (item.spellcasting.enabled) details.append(renderInventorySpellcasting(item));
    if (item.statBonuses.enabled) {
      const readout = document.createElement("p");
      readout.className = "temporary-bonus-readout";
      readout.textContent = temporaryBonusSummary(item.statBonuses);
      details.append(readout);
      if (canEditCharacterBuild()) details.append(renderInventoryStatBonusEditor(item));
    }
    if (item.damageResistances.length && canEditCharacterBuild()) details.append(renderInventoryResistanceEditor(item));

    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "inventory-remove"; remove.textContent = "Remove item";
    if (item.effectEnabled || item.spellcasting.enabled || item.statBonuses.enabled || item.damageResistances.length || item.linkedAttackId) remove.dataset.dmOnly = "";
    remove.addEventListener("click", () => {
      if ((item.effectEnabled || item.spellcasting.enabled || item.statBonuses.enabled || item.damageResistances.length || item.linkedAttackId) && !canEditCharacterBuild()) return;
      const linkedAttack = sheetState.attacks.find((attack) => attack.id === item.linkedAttackId);
      if (linkedAttack) removeLinkedWeapon(linkedAttack);
      else sheetState.inventory.splice(index, 1);
      renderDerivedValues(); markDirty();
    });
    details.append(remove);
    card.append(details);
    elements.inventoryList.append(card);
  });

  applyRolePermissions();
}

function closeEquipmentBrowser() {
  elements.equipmentBrowserPanel.hidden = true;
  elements.equipmentBrowserBackdrop.hidden = true;
  elements.equipmentBrowserSearch.value = "";
}

function equipmentBrowserCard({ name, meta = "", notes = "", quantity = null, owner = "", actionLabel = "", onAction = null, onMinus = null, onPlus = null }) {
  const card = document.createElement("article");
  card.className = "equipment-browser-card";
  const copy = document.createElement("div");
  const title = document.createElement("strong"); title.textContent = name || "Unnamed item";
  const details = document.createElement("small"); details.textContent = [meta, owner].filter(Boolean).join(" · ");
  copy.append(title, details);
  if (notes) { const description = document.createElement("p"); description.textContent = notes; copy.append(description); }
  const actions = document.createElement("div"); actions.className = "equipment-browser-card-actions";
  if (quantity != null) {
    const count = document.createElement("span"); count.textContent = `× ${compactNumber(quantity)}`; actions.append(count);
    if (onMinus) { const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "−"; minus.disabled = quantity <= 0; minus.addEventListener("click", onMinus); actions.append(minus); }
    if (onPlus) { const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.addEventListener("click", onPlus); actions.append(plus); }
  }
  if (actionLabel) { const action = document.createElement("button"); action.type = "button"; action.className = "button button--secondary"; action.textContent = actionLabel; action.disabled = !onAction; if (onAction) action.addEventListener("click", onAction); actions.append(action); }
  card.append(copy, actions);
  return card;
}

function renderEquipmentBrowser() {
  const query = normalizeCatalogKey(elements.equipmentBrowserSearch.value);
  elements.equipmentBrowserResults.replaceChildren();
  const match = (text) => !query || normalizeCatalogKey(text).includes(query);
  if (equipmentBrowserMode === "weapons") {
    const entries = [...WEAPONS_BY_KEY.values()].filter((weapon) => weapon.name !== "Unarmed Strike" && match(`${weapon.name} ${weapon.cat} ${weapon.type} ${standardWeaponNotes(weapon)}`));
    for (const weapon of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const already = sheetState.attacks.some((attack) => normalizeCatalogKey(attack.name) === normalizeCatalogKey(weapon.name));
      elements.equipmentBrowserResults.append(equipmentBrowserCard({
        name: weapon.name,
        meta: `${weapon.die} ${titleWords(weapon.type)} · ${standardWeaponRange(weapon)}`,
        notes: standardWeaponNotes(weapon),
        actionLabel: already ? "Already added" : "Add weapon",
        onAction: canEditCharacterBuild() && !already ? () => {
          const entry = INVENTORY_CATALOG_ENTRIES.find((candidate) => normalizeCatalogKey(candidate.name) === normalizeCatalogKey(weapon.name));
          linkWeaponToInventory(attackFromWeapon(weapon.name, weapon), inventoryItemFromCatalog(entry));
          renderDerivedValues(); renderEquipmentBrowser(); markDirty(); notify(`${weapon.name} added to Attacks and Inventory.`);
        } : null,
      }));
    }
  } else {
    const entries = equipmentBrowserMode === "bag"
      ? partyBagContents.filter((entry) => match(`${entry.item.name} ${entry.item.notes} ${entry.character_name}`)).map((entry) => ({ ...entry.item, owner: entry.character_name, editable: false, source: entry.item }))
      : sheetState.inventory.filter((item) => match(`${item.name} ${item.notes}`)).map((item) => ({ ...item, owner: item.location === "bag" ? "Shared Bag of Holding" : "Carried", editable: true, source: item }));
    for (const item of entries) {
      const adjust = (amount) => {
        item.source.quantity = Math.max(0, Number(item.source.quantity) + amount);
        renderDerivedValues(); renderEquipmentBrowser(); markDirty();
      };
      elements.equipmentBrowserResults.append(equipmentBrowserCard({
        name: item.name, quantity: item.quantity,
        meta: `${compactNumber(item.unitWeight)} lb each`, owner: item.owner,
        notes: [item.notes, item.damageResistances?.length ? `Resistance: ${item.damageResistances.join(", ")}` : ""].filter(Boolean).join("\n"),
        onMinus: item.editable ? () => adjust(-1) : null,
        onPlus: item.editable ? () => adjust(1) : null,
        actionLabel: equipmentBrowserMode === "inventory" ? "Show on sheet" : "",
        onAction: equipmentBrowserMode === "inventory" ? () => { closeEquipmentBrowser(); elements.inventoryList.querySelectorAll(".inventory-item")[sheetState.inventory.findIndex((candidate) => candidate.id === item.id)]?.scrollIntoView({ behavior: "smooth", block: "center" }); } : null,
      }));
    }
  }
  if (!elements.equipmentBrowserResults.childElementCount) {
    const empty = document.createElement("p"); empty.className = "inventory-empty"; empty.textContent = "No matching equipment found."; elements.equipmentBrowserResults.append(empty);
  }
}

function openEquipmentBrowser(mode) {
  equipmentBrowserMode = mode;
  const settings = {
    inventory: ["Carried equipment", "Inventory", "Browse, use, and adjust this character’s carried items."],
    bag: ["Party property", "Shared Bag of Holding", "Browse everything currently stored in the campaign’s shared bag."],
    weapons: ["2014 weapon catalogue", "Weapon compendium", "Read a weapon’s damage, range, and properties before adding it."],
  }[mode];
  [elements.equipmentBrowserEyebrow.textContent, elements.equipmentBrowserTitle.textContent, elements.equipmentBrowserNote.textContent] = settings;
  elements.equipmentBrowserPanel.hidden = false; elements.equipmentBrowserBackdrop.hidden = false;
  renderEquipmentBrowser(); elements.equipmentBrowserSearch.focus();
}

function partyBagItemTotals() {
  return partyBagContents.reduce((totals, entry) => {
    const quantity = Math.max(0, Number(entry.item.quantity) || 0);
    totals.units += quantity;
    totals.weight += quantity * Math.max(0, Number(entry.item.unitWeight) || 0);
    totals.volume += quantity * Math.max(0, Number(entry.item.unitVolume) || 0);
    return totals;
  }, { units: 0, weight: 0, volume: 0 });
}

function renderPartyBagCarrierOptions() {
  elements.partyBagCarrier.replaceChildren();
  if (!partyBagAvailable) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Setup required";
    elements.partyBagCarrier.append(option);
    elements.partyBagCarrier.dataset.calculationDisabled = "true";
    elements.partyBagCarrier.disabled = true;
    return;
  }

  elements.partyBagCarrier.dataset.calculationDisabled = "false";

  if (isDm()) {
    const unassigned = document.createElement("option");
    unassigned.value = "";
    unassigned.textContent = "Unassigned";
    elements.partyBagCarrier.append(unassigned);
    for (const record of [...rosterSheets].sort((a, b) => a.character_name.localeCompare(b.character_name))) {
      const option = document.createElement("option");
      option.value = record.id;
      option.textContent = record.character_name || record.player_name || "Unnamed character";
      elements.partyBagCarrier.append(option);
    }
  } else {
    const option = document.createElement("option");
    option.value = partyBagRecord?.carrier_sheet_id || "";
    option.textContent = partyBagRecord?.carrier_character_name || "Unassigned";
    elements.partyBagCarrier.append(option);
  }
  elements.partyBagCarrier.value = partyBagRecord?.carrier_sheet_id || "";
  elements.partyBagCarrier.disabled = !isDm();
}

function renderPartyBag() {
  elements.partyBagPanel.dataset.available = String(partyBagAvailable);
  renderPartyBagCarrierOptions();
  elements.partyBagStatus.replaceChildren();
  elements.partyBagList.replaceChildren();

  if (!partyBagAvailable) {
    elements.partyBagCarrierNote.textContent = "Run the shared-party-bag.sql upgrade to connect the campaign's shared storage.";
    elements.partyBagStatus.innerHTML = "<p>Character inventories remain safe and continue working while party storage is unavailable.</p>";
    elements.partyBagEmpty.hidden = true;
    return;
  }

  const carrierName = partyBagRecord?.carrier_character_name || "Unassigned";
  if (!partyBagRecord?.carrier_sheet_id) {
    elements.partyBagCarrierNote.textContent = isDm()
      ? "Choose which character is physically carrying the bag."
      : "The DM has not assigned the bag to a carrier yet.";
  } else if (partyBagRecord.carrier_owner_id === currentUser?.id) {
    elements.partyBagCarrierNote.textContent = `You are carrying the party bag as ${carrierName}. Its 15 lb exterior weight is included in your carried total.`;
  } else {
    elements.partyBagCarrierNote.textContent = `${carrierName} is currently carrying the party bag.`;
  }

  const totals = partyBagItemTotals();
  const maxWeight = Math.max(1, Number(partyBagRecord?.max_weight) || 500);
  const maxVolume = Math.max(1, Number(partyBagRecord?.max_volume) || 64);
  const weightPercent = Math.min(100, (totals.weight / maxWeight) * 100);
  const volumePercent = Math.min(100, (totals.volume / maxVolume) * 100);
  [["Weight", totals.weight, maxWeight, "lb", weightPercent], ["Volume", totals.volume, maxVolume, "ft³", volumePercent]].forEach(([label, used, max, unit, percent]) => {
    const meter = document.createElement("div");
    meter.className = `bag-meter${used > max ? " is-over" : ""}`;
    meter.innerHTML = `<div><span>${label}</span><strong>${compactNumber(used)} / ${compactNumber(max)} ${unit}</strong></div><div class="bag-meter-track"><span style="width:${percent}%"></span></div>`;
    elements.partyBagStatus.append(meter);
  });

  const count = document.createElement("p");
  count.className = "party-bag-count";
  count.textContent = `${compactNumber(totals.units)} total unit${totals.units === 1 ? "" : "s"} · ${partyBagContents.length} distinct item${partyBagContents.length === 1 ? "" : "s"}`;
  elements.partyBagStatus.append(count);
  elements.partyBagEmpty.hidden = partyBagContents.length > 0;

  for (const entry of partyBagContents) {
    const item = entry.item;
    const card = document.createElement("article");
    card.className = `party-bag-item${item.effectEnabled ? " party-bag-item--enchanted" : ""}`;
    const header = document.createElement("div");
    header.className = "party-bag-item-header";
    const identity = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = item.name || "Unnamed item";
    const owner = document.createElement("small");
    owner.textContent = entry.owner_id === currentUser?.id
      ? `Owned by ${entry.character_name} · also shown in your inventory`
      : `Owned by ${entry.character_name}`;
    identity.append(name, owner);
    const quantity = document.createElement("span");
    quantity.textContent = `× ${compactNumber(item.quantity)}`;
    header.append(identity, quantity);

    const metadata = document.createElement("div");
    metadata.className = "party-bag-item-meta";
    const totalWeight = Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitWeight) || 0);
    const totalVolume = Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitVolume) || 0);
    metadata.textContent = `${compactNumber(totalWeight)} lb · ${compactNumber(totalVolume)} ft³`;
    card.append(header, metadata);

    if (item.notes) {
      const notes = document.createElement("p");
      notes.className = "party-bag-item-notes";
      notes.textContent = item.notes;
      card.append(notes);
    }

    if (item.effectEnabled && ["fixed", "both"].includes(item.effectMode)) {
      const fixed = document.createElement("div");
      fixed.className = "party-bag-item-fixed-effect";
      const fixedName = document.createElement("strong");
      fixedName.textContent = item.fixedEffectName || "Use item";
      const fixedDescription = document.createElement("p");
      fixedDescription.textContent = item.fixedEffectDescription || "No fixed effect description entered.";
      fixed.append(fixedName, fixedDescription);
      card.append(fixed);
    }

    if (item.effectEnabled && ["random", "both"].includes(item.effectMode) && item.effectRows.length) {
      const details = document.createElement("details");
      details.className = "party-bag-item-effects";
      const summary = document.createElement("summary");
      summary.textContent = "Magical effects";
      const table = document.createElement("div");
      table.className = "inventory-effect-table";
      for (const row of item.effectRows) {
        const effect = document.createElement("div");
        const label = document.createElement("strong");
        label.textContent = effectRowLabel(row);
        const description = document.createElement("p");
        description.textContent = row.description || "No description entered.";
        effect.append(label, description);
        table.append(effect);
      }
      details.append(summary, table);
      card.append(details);
    }
    elements.partyBagList.append(card);
  }
}

async function refreshPartyBag() {
  if (!currentUser || partyBagRefreshInFlight) return partyBagAvailable;
  partyBagRefreshInFlight = true;
  const refreshUserId = currentUser.id;
  try {
    const [stateResult, contentsResult] = await Promise.all([
      supabase
        .from("party_bag_of_holding")
        .select("id, carrier_sheet_id, carrier_owner_id, carrier_character_name, max_weight, max_volume, exterior_weight, updated_at, updated_by")
        .eq("id", "party")
        .maybeSingle(),
      supabase.rpc("get_party_bag_contents"),
    ]);
    if (currentUser?.id !== refreshUserId) return false;
    if (stateResult.error || contentsResult.error || !stateResult.data) {
      partyBagAvailable = false;
      partyBagRecord = null;
      partyBagContents = [];
      renderPartyBag();
      return false;
    }

    const previousCarrier = partyBagRecord?.carrier_sheet_id || "";
    partyBagAvailable = true;
    partyBagRecord = stateResult.data;
    partyBagContents = (contentsResult.data || []).map((entry) => ({
      sheet_id: entry.sheet_id,
      owner_id: entry.owner_id,
      character_name: String(entry.character_name || "Unknown character"),
      item_id: String(entry.item_id || ""),
      item: normalizeInventoryItem({ ...(entry.item || {}), id: entry.item_id || entry.item?.id }),
    }));
    renderPartyBag();
    if (sheetState && previousCarrier !== (partyBagRecord.carrier_sheet_id || "")) renderInventory();
    return true;
  } catch {
    if (currentUser?.id === refreshUserId) {
      partyBagAvailable = false;
      partyBagRecord = null;
      partyBagContents = [];
      renderPartyBag();
    }
    return false;
  } finally {
    partyBagRefreshInFlight = false;
  }
}

function stopPartyBagSync() {
  clearInterval(partyBagPollTimer);
  partyBagPollTimer = null;
}

function unsubscribePartyBag() {
  if (partyBagChannel && supabase) supabase.removeChannel(partyBagChannel);
  partyBagChannel = null;
  stopPartyBagSync();
}

function subscribeToPartyBag() {
  unsubscribePartyBag();
  if (!partyBagAvailable) return;
  partyBagChannel = supabase
    .channel("party-bag-of-holding")
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "party_bag_of_holding",
      filter: "id=eq.party",
    }, () => void refreshPartyBag())
    .subscribe();
  partyBagPollTimer = window.setInterval(() => {
    if (!document.hidden) void refreshPartyBag();
  }, 5000);
}

async function loadPartyBag() {
  const available = await refreshPartyBag();
  if (available) subscribeToPartyBag();
}

async function assignPartyBagCarrier() {
  if (!isDm() || !partyBagAvailable) return;
  elements.partyBagCarrier.disabled = true;
  const carrierSheetId = elements.partyBagCarrier.value || null;
  const { data, error } = await supabase
    .from("party_bag_of_holding")
    .update({ carrier_sheet_id: carrierSheetId })
    .eq("id", "party")
    .select("id, carrier_sheet_id, carrier_owner_id, carrier_character_name, max_weight, max_volume, exterior_weight, updated_at, updated_by")
    .single();
  if (error) {
    renderPartyBag();
    notify("The party bag carrier could not be changed. Please try again.");
    return;
  }
  partyBagRecord = data;
  renderPartyBag();
  if (sheetState) renderInventory();
  notify(data.carrier_sheet_id ? `${data.carrier_character_name} is now carrying the party Bag of Holding.` : "The party Bag of Holding is now unassigned.");
}

function partyCompanionPreferenceKey() {
  return `tandora-party-companions-hidden:${currentUser?.id || "guest"}`;
}

function loadPartyCompanionPreference() {
  try {
    partyCompanionsHidden = localStorage.getItem(partyCompanionPreferenceKey()) === "true";
  } catch {
    partyCompanionsHidden = false;
  }
}

function savePartyCompanionPreference() {
  try {
    localStorage.setItem(partyCompanionPreferenceKey(), String(partyCompanionsHidden));
  } catch {
    // The visibility toggle still works for this page when storage is unavailable.
  }
}

function appendSharedCompanionText(details, label, value) {
  if (!String(value || "").trim()) return;
  const block = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = label;
  const text = document.createElement("p");
  text.textContent = String(value).trim();
  block.append(heading, text);
  details.append(block);
}

function renderPartyCompanions() {
  const visible = partyCompanionsAvailable && partyCompanions.length > 0;
  elements.partyCompanionsPanel.hidden = !visible;
  if (!visible) return;
  elements.partyCompanionsCount.textContent = `${partyCompanions.length} shared`;
  elements.partyCompanionsToggle.textContent = partyCompanionsHidden ? "Show" : "Hide";
  elements.partyCompanionsToggle.setAttribute("aria-expanded", String(!partyCompanionsHidden));
  elements.partyCompanionsContent.hidden = partyCompanionsHidden;
  elements.partyCompanionsList.replaceChildren();

  for (const entry of partyCompanions) {
    const companion = entry.companion;
    const card = document.createElement("article");
    card.className = "party-companion-card";
    const header = document.createElement("header");
    const identity = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = companion.name || "Unnamed companion";
    const owner = document.createElement("small");
    owner.textContent = `${entry.character_name} · ${[companion.role, companion.form].filter(Boolean).join(" · ") || "Companion"}`;
    identity.append(name, owner);
    const hp = document.createElement("strong");
    hp.textContent = `${companion.currentHp} / ${companion.maxHp} HP${companion.tempHp ? ` +${companion.tempHp} temp` : ""}`;
    header.append(identity, hp);

    const quick = document.createElement("div");
    quick.className = "party-companion-quick-stats";
    [["AC", companion.armorClass], ["Speed", companion.speed || "—"], ["Size", companion.size || "—"], ["Type", companion.creatureType || "—"]].forEach(([label, value]) => {
      const stat = document.createElement("div");
      const caption = document.createElement("span");
      caption.textContent = label;
      const output = document.createElement("strong");
      output.textContent = String(value);
      stat.append(caption, output);
      quick.append(stat);
    });

    const health = document.createElement("div");
    health.className = "companion-health";
    const healthFill = document.createElement("span");
    healthFill.style.width = `${Math.min(100, (companion.currentHp / Math.max(1, companion.maxHp)) * 100)}%`;
    health.append(healthFill);

    const abilityList = document.createElement("div");
    abilityList.className = "party-companion-abilities";
    for (const [key, label] of Object.entries(ABILITY_LABELS)) {
      const score = Number(companion.abilities?.[key]) || 10;
      const modifier = Math.floor((score - 10) / 2);
      const ability = document.createElement("span");
      ability.textContent = `${label.slice(0, 3)} ${score} (${signedNumber(modifier)})`;
      abilityList.append(ability);
    }

    card.append(header, quick, health, abilityList);
    if (companion.conditions.length) {
      const conditions = document.createElement("div");
      conditions.className = "party-companion-conditions";
      for (const condition of companion.conditions) {
        const chip = document.createElement("span");
        chip.textContent = condition;
        chip.title = conditionDescription(condition);
        conditions.append(chip);
      }
      card.append(conditions);
    }

    if (companion.combatAttacks.length) {
      const actions = document.createElement("div"); actions.className = "party-companion-actions";
      for (const attack of companion.combatAttacks) {
        const action = document.createElement("article");
        const copy = document.createElement("div"); const title = document.createElement("strong"); title.textContent = attack.name; const meta = document.createElement("small"); meta.textContent = `${attack.attackBonus || "+0"} · ${attack.damageFormula || "—"} ${attack.damageType}`.trim(); copy.append(title, meta);
        const hit = document.createElement("button"); hit.type = "button"; hit.className = "button button--secondary"; hit.textContent = "Attack"; hit.addEventListener("click", () => rollCompanionAttack(companion, attack));
        const damage = document.createElement("button"); damage.type = "button"; damage.className = "button button--secondary"; damage.textContent = "Damage"; damage.addEventListener("click", () => rollCompanionDamage(companion, attack));
        action.append(copy, hit, damage); actions.append(action);
      }
      card.append(actions);
    }

    const details = document.createElement("details");
    details.className = "party-companion-details";
    const summary = document.createElement("summary");
    summary.textContent = "Shared stat block & notes";
    details.append(summary);
    appendSharedCompanionText(details, "Senses", companion.senses);
    appendSharedCompanionText(details, "Skills", companion.skills);
    appendSharedCompanionText(details, "Attacks", companion.attacks);
    appendSharedCompanionText(details, "Inventory", companion.inventory.map((item) => `${item.quantity} × ${item.name}${item.notes ? ` — ${item.notes}` : ""}`).join("\n"));
    if (companion.spellcasting.enabled) {
      appendSharedCompanionText(details, "Spellcasting", `${ABILITY_LABELS[companion.spellcasting.ability] || "Spell"} casting${companion.spellcasting.saveDc ? ` · DC ${companion.spellcasting.saveDc}` : ""}${companion.spellcasting.attackBonus ? ` · ${companion.spellcasting.attackBonus} spell attack` : ""}\n${companion.spellcasting.spells.map((spell) => `${spell.name} (${spellLevelLabel(spell.level)})`).join(", ")}`);
    }
    appendSharedCompanionText(details, "Traits & features", companion.features);
    appendSharedCompanionText(details, "Description", companion.description);
    appendSharedCompanionText(details, "Field notes", companion.notes);
    if (details.childElementCount > 1) card.append(details);
    elements.partyCompanionsList.append(card);
  }
}

async function refreshPartyCompanions() {
  if (!currentUser || partyCompanionRefreshInFlight) return partyCompanionsAvailable;
  partyCompanionRefreshInFlight = true;
  const refreshUserId = currentUser.id;
  try {
    const { data, error } = await supabase.rpc("get_party_companions");
    if (currentUser?.id !== refreshUserId) return false;
    if (error) {
      partyCompanionsAvailable = false;
      partyCompanions = [];
      renderPartyCompanions();
      return false;
    }
    partyCompanionsAvailable = true;
    partyCompanions = (data || []).map((entry) => ({
      sheet_id: entry.sheet_id,
      owner_id: entry.owner_id,
      character_name: String(entry.character_name || "Unknown character"),
      companion_id: String(entry.companion_id || ""),
      companion: normalizeCompanion({ ...(entry.companion || {}), id: entry.companion_id || entry.companion?.id, active: true }),
    }));
    renderPartyCompanions();
    return true;
  } catch {
    if (currentUser?.id === refreshUserId) {
      partyCompanionsAvailable = false;
      partyCompanions = [];
      renderPartyCompanions();
    }
    return false;
  } finally {
    partyCompanionRefreshInFlight = false;
  }
}

function unsubscribePartyCompanions() {
  if (partyCompanionChannel && supabase) supabase.removeChannel(partyCompanionChannel);
  partyCompanionChannel = null;
  clearInterval(partyCompanionPollTimer);
  partyCompanionPollTimer = null;
}

function subscribeToPartyCompanions() {
  unsubscribePartyCompanions();
  if (!partyCompanionsAvailable) return;
  partyCompanionChannel = supabase
    .channel("party-companion-state")
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "party_companion_state",
      filter: "id=eq.party",
    }, () => void refreshPartyCompanions())
    .subscribe();
  partyCompanionPollTimer = window.setInterval(() => {
    if (!document.hidden) void refreshPartyCompanions();
  }, 5000);
}

async function loadPartyCompanions() {
  loadPartyCompanionPreference();
  const available = await refreshPartyCompanions();
  if (available) subscribeToPartyCompanions();
}

function makeCompanionField(labelText, value, onInput, { type = "text", dmOnly = false, textarea = false, rerenderOnChange = false } = {}) {
  const label = document.createElement("label");
  label.className = "companion-field";
  label.append(document.createTextNode(labelText));
  const input = document.createElement(textarea ? "textarea" : "input");
  if (!textarea) input.type = type;
  input.value = value ?? "";
  if (type === "number") input.min = "0";
  if (dmOnly) input.dataset.dmOnly = "";
  input.addEventListener("input", () => onInput(type === "number" ? Math.max(0, Number(input.value) || 0) : input.value));
  if (rerenderOnChange) input.addEventListener("change", renderCompanions);
  label.append(input);
  return label;
}

function rollCompanionAttack(companion, attack) {
  const bonus = Number(String(attack.attackBonus || "0").replace(/[^0-9+-]/g, "")) || 0;
  if (physicalDice) {
    promptPhysicalRoll({
      title: `${companion.name} · ${attack.name}`,
      instructions: `Roll 1d20. The portal applies ${signedNumber(bonus)}.`,
      fields: [{ key: "natural", label: "Natural d20", formula: "1d20", min: 1, max: 20 }],
      onSubmit: ({ natural }) => notifyRoll(`${attack.name}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${natural + bonus} to hit.`, { character: companion.name, critical: natural === 20 ? "critical-success" : natural === 1 ? "critical-failure" : "" }),
    });
    return;
  }
  const die = 1 + Math.floor(Math.random() * 20);
  const critical = die === 20 ? "critical-success" : die === 1 ? "critical-failure" : "";
  notifyRoll(`${attack.name}: d20 ${signedNumber(bonus)} → ${die + bonus} to hit${die === 20 ? " · NATURAL 20" : die === 1 ? " · NATURAL 1" : ""}.`, { character: companion.name, critical });
}

function rollCompanionDamage(companion, attack) {
  const parsed = parseDiceCombo(attack.damageFormula);
  const fixed = /^\d+$/.test(String(attack.damageFormula || "").trim()) ? Number(attack.damageFormula) : null;
  if (!parsed && fixed == null) { notify(`${attack.name} needs a damage formula first.`); return; }
  if (fixed != null) { notifyRoll(`${attack.name}: ${fixed}${attack.damageType ? ` ${attack.damageType}` : ""} damage.`, { character: companion.name }); return; }
  if (physicalDice) { promptPhysicalTotal({ title: `${companion.name} · ${attack.name} damage`, formula: attack.damageFormula, messagePrefix: `${attack.name} damage`, character: companion.name }); return; }
  const result = rollDiceCombo(parsed);
  notifyRoll(`${attack.name}: ${attack.damageFormula} → ${result.total}${attack.damageType ? ` ${attack.damageType}` : ""} damage.`, { character: companion.name });
}

function castCompanionSpell(companion, spell) {
  if (Number(spell.level) > 0) {
    const slot = companion.spellcasting.slots.find((entry) => entry.level >= Number(spell.level) && entry.used < entry.max);
    if (!slot) { notify(`${companion.name} has no available slot for ${spell.name}.`); return; }
    slot.used += 1;
  }
  renderCompanions(); markDirty();
  notifyRoll(`casts ${spell.name}${spell.cast ? ` · ${spell.cast}` : ""}${spell.range ? ` · ${spell.range}` : ""}.`, { character: companion.name });
}

function rollCompanionSpellDamage(companion, spell) {
  const parsed = parseDiceCombo(spell.damageFormula);
  if (!parsed) { notify(`${spell.name} does not have a rollable damage formula.`); return; }
  if (physicalDice) { promptPhysicalTotal({ title: `${companion.name} · ${spell.name} damage`, formula: spell.damageFormula, messagePrefix: `${spell.name} damage`, character: companion.name }); return; }
  const result = rollDiceCombo(parsed);
  notifyRoll(`${spell.name} damage: ${spell.damageFormula} → ${result.total}${spell.damageType ? ` ${spell.damageType}` : ""}.`, { character: companion.name });
}

function renderCompanionAdvanced(companion) {
  const wrapper = document.createElement("div");
  wrapper.className = "companion-advanced";

  const combat = document.createElement("section"); combat.className = "companion-subsection";
  const combatHeading = document.createElement("header"); combatHeading.innerHTML = "<div><strong>Attacks & actions</strong><small>Table-ready attack and damage rolls</small></div>";
  if (canEditCharacterBuild()) {
    const add = document.createElement("button"); add.type = "button"; add.className = "button button--secondary"; add.dataset.dmOnly = ""; add.textContent = "Add attack";
    add.addEventListener("click", () => { companion.combatAttacks.push({ id: makeEntryId(), name: "New attack", attackBonus: "+0", damageFormula: "1d4", damageType: "", range: "5 ft", notes: "" }); renderCompanions(); markDirty(); });
    combatHeading.append(add);
  }
  combat.append(combatHeading);
  const attacks = document.createElement("div"); attacks.className = "companion-attack-list";
  companion.combatAttacks.forEach((attack, index) => {
    const card = document.createElement("article");
    const header = document.createElement("div");
    const identity = document.createElement("div"); const name = document.createElement("strong"); name.textContent = attack.name; const meta = document.createElement("small"); meta.textContent = `${attack.attackBonus || "+0"} to hit · ${attack.damageFormula || "—"} ${attack.damageType}`.trim(); identity.append(name, meta);
    const actions = document.createElement("div");
    const hit = document.createElement("button"); hit.type = "button"; hit.className = "button button--secondary"; hit.textContent = "Attack"; hit.addEventListener("click", () => rollCompanionAttack(companion, attack));
    const damage = document.createElement("button"); damage.type = "button"; damage.className = "button button--secondary"; damage.textContent = "Damage"; damage.addEventListener("click", () => rollCompanionDamage(companion, attack));
    actions.append(hit, damage); header.append(identity, actions); card.append(header);
    if (attack.notes || attack.range) { const note = document.createElement("p"); note.textContent = [attack.range, attack.notes].filter(Boolean).join(" · "); card.append(note); }
    if (canEditCharacterBuild()) {
      const editor = document.createElement("div"); editor.className = "companion-attack-editor";
      editor.append(
        makeCompanionField("Name", attack.name, (value) => { attack.name = value; markDirty(); }, { dmOnly: true }),
        makeCompanionField("Attack bonus", attack.attackBonus, (value) => { attack.attackBonus = value; markDirty(); }, { dmOnly: true }),
        makeCompanionField("Damage dice", attack.damageFormula, (value) => { attack.damageFormula = value; markDirty(); }, { dmOnly: true }),
        makeCompanionField("Damage type", attack.damageType, (value) => { attack.damageType = value; markDirty(); }, { dmOnly: true }),
        makeCompanionField("Range / reach", attack.range, (value) => { attack.range = value; markDirty(); }, { dmOnly: true }),
        makeCompanionField("Notes", attack.notes, (value) => { attack.notes = value; markDirty(); }, { dmOnly: true, textarea: true }),
      );
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "text-button"; remove.dataset.dmOnly = ""; remove.textContent = "Remove attack"; remove.addEventListener("click", () => { companion.combatAttacks.splice(index, 1); renderCompanions(); markDirty(); });
      editor.append(remove); card.append(editor);
    }
    attacks.append(card);
  });
  if (!companion.combatAttacks.length) { const empty = document.createElement("p"); empty.className = "companion-subsection-empty"; empty.textContent = "No structured attacks added yet."; attacks.append(empty); }
  combat.append(attacks); wrapper.append(combat);

  const inventory = document.createElement("section"); inventory.className = "companion-subsection";
  const inventoryHeading = document.createElement("header"); inventoryHeading.innerHTML = "<div><strong>Inventory</strong><small>Equipment, consumables, and carried loot</small></div>";
  const addItem = document.createElement("button"); addItem.type = "button"; addItem.className = "button button--secondary"; addItem.textContent = "Add item";
  addItem.addEventListener("click", () => { companion.inventory.push({ id: makeEntryId(), name: "New item", quantity: 1, notes: "" }); renderCompanions(); markDirty(); });
  inventoryHeading.append(addItem); inventory.append(inventoryHeading);
  const items = document.createElement("div"); items.className = "companion-inventory-list";
  companion.inventory.forEach((item, index) => {
    const row = document.createElement("article");
    const name = makeCompanionField("Item", item.name, (value) => { item.name = value; markDirty(); });
    const quantity = makeCompanionField("Quantity", item.quantity, (value) => { item.quantity = Math.floor(value); markDirty(); }, { type: "number" });
    const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "−"; minus.addEventListener("click", () => { item.quantity = Math.max(0, item.quantity - 1); renderCompanions(); markDirty(); });
    const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.addEventListener("click", () => { item.quantity += 1; renderCompanions(); markDirty(); });
    const notes = makeCompanionField("Notes", item.notes, (value) => { item.notes = value; markDirty(); }, { textarea: true });
    row.append(name, quantity, minus, plus, notes);
    if (canEditCharacterBuild()) { const remove = document.createElement("button"); remove.type = "button"; remove.className = "text-button"; remove.textContent = "Remove"; remove.addEventListener("click", () => { companion.inventory.splice(index, 1); renderCompanions(); markDirty(); }); row.append(remove); }
    items.append(row);
  });
  if (!companion.inventory.length) { const empty = document.createElement("p"); empty.className = "companion-subsection-empty"; empty.textContent = "No companion inventory yet."; items.append(empty); }
  inventory.append(items); wrapper.append(inventory);

  const spellcasting = document.createElement("section"); spellcasting.className = "companion-subsection companion-spellcasting";
  const spellHeading = document.createElement("header"); spellHeading.innerHTML = "<div><strong>Spellcasting</strong><small>Off by default; enable only when this companion casts</small></div>";
  if (canEditCharacterBuild()) {
    const toggle = document.createElement("label"); toggle.className = "companion-spell-toggle"; toggle.dataset.dmOnly = "";
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = companion.spellcasting.enabled; checkbox.dataset.dmOnly = ""; checkbox.addEventListener("change", () => { companion.spellcasting.enabled = checkbox.checked; renderCompanions(); markDirty(); });
    toggle.append(checkbox, document.createTextNode(" Enabled")); spellHeading.append(toggle);
  }
  spellcasting.append(spellHeading);
  if (companion.spellcasting.enabled) {
    const slotChips = document.createElement("div"); slotChips.className = "companion-spell-slots";
    companion.spellcasting.slots.filter((slot) => slot.max > 0).forEach((slot) => { const chip = document.createElement("span"); chip.textContent = `L${slot.level} ${slot.max - slot.used}/${slot.max}`; slotChips.append(chip); });
    spellcasting.append(slotChips);
    const spellList = document.createElement("div"); spellList.className = "companion-spell-list";
    companion.spellcasting.spells.forEach((spell, index) => {
      const card = document.createElement("article"); const copy = document.createElement("div"); const name = document.createElement("strong"); name.textContent = spell.name; const meta = document.createElement("small"); meta.textContent = `${spellLevelLabel(spell.level)} · ${spell.cast || "1 action"}`; copy.append(name, meta);
      const cast = document.createElement("button"); cast.type = "button"; cast.className = "button inventory-effect-use"; cast.textContent = "Cast"; cast.addEventListener("click", () => castCompanionSpell(companion, spell)); card.append(copy, cast);
      if (spell.damageFormula) { const damage = document.createElement("button"); damage.type = "button"; damage.className = "button button--secondary"; damage.textContent = "Damage"; damage.addEventListener("click", () => rollCompanionSpellDamage(companion, spell)); card.append(damage); }
      if (canEditCharacterBuild()) { const remove = document.createElement("button"); remove.type = "button"; remove.className = "text-button"; remove.dataset.dmOnly = ""; remove.textContent = "Remove"; remove.addEventListener("click", () => { companion.spellcasting.spells.splice(index, 1); renderCompanions(); markDirty(); }); card.append(remove); }
      spellList.append(card);
    });
    spellcasting.append(spellList);
    if (canEditCharacterBuild()) {
      const config = document.createElement("div"); config.className = "companion-spell-config";
      const ability = document.createElement("select"); ability.dataset.dmOnly = ""; Object.entries(ABILITY_LABELS).forEach(([value, label]) => { const option = document.createElement("option"); option.value = value; option.textContent = label; ability.append(option); }); ability.value = companion.spellcasting.ability; ability.addEventListener("change", () => { companion.spellcasting.ability = ability.value; markDirty(); });
      const abilityLabel = document.createElement("label"); abilityLabel.textContent = "Casting ability"; abilityLabel.append(ability);
      const spellName = document.createElement("input"); spellName.placeholder = "Add spell from catalog"; spellName.setAttribute("list", "spell-catalog-options");
      const addSpell = document.createElement("button"); addSpell.type = "button"; addSpell.className = "button button--secondary"; addSpell.textContent = "Add spell"; addSpell.addEventListener("click", () => { const catalog = catalogSpellFor(spellName.value.trim()); if (!catalog) { notify("Choose an exact spell from the catalog."); return; } companion.spellcasting.spells.push({ ...normalizeSpellRecord(catalog), id: makeEntryId() }); renderCompanions(); markDirty(); });
      config.append(abilityLabel, makeCompanionField("Spell attack bonus", companion.spellcasting.attackBonus, (value) => { companion.spellcasting.attackBonus = value; markDirty(); }, { dmOnly: true }), makeCompanionField("Spell save DC", companion.spellcasting.saveDc, (value) => { companion.spellcasting.saveDc = value; markDirty(); }, { dmOnly: true }), spellName, addSpell);
      const slots = document.createElement("div"); slots.className = "companion-spell-slot-editor"; companion.spellcasting.slots.forEach((slot) => slots.append(makeCompanionField(`L${slot.level}`, slot.max, (value) => { slot.max = Math.floor(value); slot.used = Math.min(slot.used, slot.max); markDirty(); }, { type: "number", dmOnly: true })));
      config.append(slots); spellcasting.append(config);
    }
  }
  wrapper.append(spellcasting);
  return wrapper;
}

function renderCompanions() {
  elements.companionsList.replaceChildren();
  elements.companionsEmpty.hidden = sheetState.companions.length > 0;
  sheetState.companions.forEach((companion, index) => {
    const card = document.createElement("article");
    card.className = `companion-card${companion.active ? "" : " is-away"}`;
    const header = document.createElement("div");
    header.className = "companion-card-header";
    const identity = document.createElement("div");
    identity.className = "companion-identity";
    const name = document.createElement("input");
    name.value = companion.name; name.dataset.dmOnly = ""; name.setAttribute("aria-label", "Companion name");
    name.addEventListener("input", () => { companion.name = name.value; markDirty(); });
    const subtitle = document.createElement("span");
    subtitle.textContent = [companion.role, companion.form].filter(Boolean).join(" · ");
    identity.append(name, subtitle);
    const activeLabel = document.createElement("label");
    activeLabel.className = "companion-active";
    const active = document.createElement("input"); active.type = "checkbox"; active.checked = companion.active;
    active.addEventListener("change", () => { companion.active = active.checked; renderCompanions(); markDirty(); });
    activeLabel.append(active, document.createTextNode(" With the party"));
    header.append(identity, activeLabel);

    const live = document.createElement("div");
    live.className = "companion-live-stats";
    live.append(
      makeCompanionField("AC", companion.armorClass, (value) => { companion.armorClass = value; markDirty(); }, { type: "number", dmOnly: true }),
      makeCompanionField("Current HP", companion.currentHp, (value) => { companion.currentHp = Math.min(companion.maxHp, value); markDirty(); }, { type: "number", rerenderOnChange: true }),
      makeCompanionField("Maximum HP", companion.maxHp, (value) => { companion.maxHp = Math.max(1, value); companion.currentHp = Math.min(companion.currentHp, companion.maxHp); markDirty(); }, { type: "number", dmOnly: true, rerenderOnChange: true }),
      makeCompanionField("Temporary HP", companion.tempHp, (value) => { companion.tempHp = value; markDirty(); }, { type: "number" }),
    );
    const health = document.createElement("div");
    health.className = "companion-health";
    health.innerHTML = `<span style="width:${Math.min(100, (companion.currentHp / Math.max(1, companion.maxHp)) * 100)}%"></span>`;

    const details = document.createElement("details");
    details.className = "companion-details";
    details.innerHTML = "<summary>Stat block, abilities & field notes</summary>";
    const definition = document.createElement("div");
    definition.className = "companion-definition-grid";
    const roleLabel = document.createElement("label");
    roleLabel.className = "companion-field"; roleLabel.textContent = "Role";
    const role = document.createElement("select"); role.dataset.dmOnly = "";
    for (const value of COMPANION_ROLES) { const option = document.createElement("option"); option.value = value; option.textContent = value; role.append(option); }
    role.value = companion.role;
    role.addEventListener("change", () => { companion.role = role.value; renderCompanions(); markDirty(); });
    roleLabel.append(role);
    definition.append(
      roleLabel,
      makeCompanionField("Form / species", companion.form, (value) => { companion.form = value; markDirty(); }, { dmOnly: true }),
      makeCompanionField("Creature type", companion.creatureType, (value) => { companion.creatureType = value; markDirty(); }, { dmOnly: true }),
      makeCompanionField("Size", companion.size, (value) => { companion.size = value; markDirty(); }, { dmOnly: true }),
      makeCompanionField("Speed", companion.speed, (value) => { companion.speed = value; markDirty(); }, { dmOnly: true }),
      makeCompanionField("Senses", companion.senses, (value) => { companion.senses = value; markDirty(); }, { dmOnly: true }),
      makeCompanionField("Skills", companion.skills, (value) => { companion.skills = value; markDirty(); }, { dmOnly: true }),
    );
    const abilities = document.createElement("div");
    abilities.className = "companion-abilities";
    Object.entries(ABILITY_LABELS).forEach(([key, label]) => abilities.append(makeCompanionField(label, companion.abilities[key], (value) => { companion.abilities[key] = value; markDirty(); }, { type: "number", dmOnly: true })));

    const conditionLabel = document.createElement("label");
    conditionLabel.className = "companion-field companion-field--wide";
    conditionLabel.textContent = "Conditions (Ctrl/Cmd-click for several)";
    const conditionSelect = document.createElement("select");
    conditionSelect.multiple = true; conditionSelect.size = 5;
    const availableConditions = [...new Set([...CONDITION_DEFINITIONS.map(({ name: conditionName }) => conditionName), ...companion.conditions])];
    availableConditions.forEach((conditionName) => {
      const option = document.createElement("option"); option.value = conditionName; option.textContent = conditionName; option.selected = companion.conditions.includes(conditionName); conditionSelect.append(option);
    });
    conditionSelect.addEventListener("change", () => { companion.conditions = [...conditionSelect.selectedOptions].map((option) => option.value); markDirty(); });
    conditionLabel.append(conditionSelect);

    const textFields = document.createElement("div");
    textFields.className = "companion-text-fields";
    textFields.append(
      makeCompanionField("Attacks", companion.attacks, (value) => { companion.attacks = value; markDirty(); }, { dmOnly: true, textarea: true }),
      makeCompanionField("Traits & features", companion.features, (value) => { companion.features = value; markDirty(); }, { dmOnly: true, textarea: true }),
      makeCompanionField("Description", companion.description, (value) => { companion.description = value; markDirty(); }, { dmOnly: true, textarea: true }),
      conditionLabel,
      makeCompanionField("Shared field notes", companion.notes, (value) => { companion.notes = value; markDirty(); }, { textarea: true }),
    );
    textFields.lastElementChild.classList.add("companion-field--wide");

    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "companion-remove"; remove.dataset.dmOnly = ""; remove.textContent = "Remove companion";
    remove.addEventListener("click", () => { if (!canEditCharacterBuild()) return; sheetState.companions.splice(index, 1); renderCompanions(); markDirty(); });
    details.append(definition, abilities, textFields, renderCompanionAdvanced(companion), remove);
    card.append(header, live, health, details);
    elements.companionsList.append(card);
  });
  applyRolePermissions();
}

function cleanRulesText(value) {
  return String(value ?? "")
    .replace(/\*/g, "")
    .replace(/`/g, "")
    .trim();
}

function deriveCurrentCharacterFeatures() {
  const identity = sheetState?.identity || {};
  return deriveCharacterFeatures({
    ...(sheetState?.choices || {}),
    abilities: sheetState?.abilities || {},
    feat: sheetState?.choices?.feat || sheetState?.training?.feats,
    race: identity.race || identity.ancestry,
    subrace: identity.subrace,
    class: identity.className,
    subclass: identity.subclass,
    level: identity.level,
    show_feature_sources: true,
  });
}

function syncAlwaysPreparedSpells(result) {
  const prepared = Array.isArray(result?.alwaysPreparedSpells) ? result.alwaysPreparedSpells : [];
  const preparedByKey = new Map(prepared.map((entry) => [normalizeCatalogKey(entry.name), entry]));
  let changed = false;

  sheetState.spells = sheetState.spells.filter((spell) => {
    if (!spell.alwaysPreparedSource || preparedByKey.has(normalizeCatalogKey(spell.name))) return true;
    changed = true;
    if (spell.alwaysPreparedAutoAdded) return false;
    spell.alwaysPreparedSource = "";
    spell.alwaysPreparedAutoAdded = false;
    return true;
  });

  for (const entry of prepared) {
    const spellKey = normalizeCatalogKey(entry.name);
    const existing = sheetState.spells.find((spell) => normalizeCatalogKey(spell.name) === spellKey);
    if (existing) {
      if (existing.alwaysPreparedSource !== entry.source) {
        existing.alwaysPreparedSource = entry.source;
        changed = true;
      }
      continue;
    }
    const spell = normalizeSpellRecord({ name: entry.name, level: catalogSpellFor(entry.name)?.level ?? 0 });
    spell.alwaysPreparedSource = entry.source;
    spell.alwaysPreparedAutoAdded = true;
    sheetState.spells.push(spell);
    changed = true;
  }

  if (changed) sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  return changed;
}

function renderCharacterChoices(result) {
  const choices = new Map();
  for (const section of result.sections) {
    for (const feature of section.items) {
      if (!feature.choiceKeys?.length) continue;
      const storageKey = feature.choiceKeys[0];
      if (storageKey === "feat") continue;
      if (!choices.has(storageKey)) choices.set(storageKey, { key: storageKey, aliases: feature.choiceKeys, label: feature.choiceLabel || feature.name });
    }
  }

  elements.characterChoicesList.replaceChildren();
  for (const choice of choices.values()) {
    const savedValue = choice.aliases.map((key) => sheetState.choices[key]).find((value) => String(value ?? "").trim()) ?? "";
    const confirmed = sheetState.settings.confirmedChoices[choice.key] === true && String(savedValue).trim();
    if (confirmed) {
      const card = document.createElement("article");
      card.className = "character-choice-confirmed";
      const copy = document.createElement("div");
      const caption = document.createElement("span"); caption.textContent = choice.label;
      const value = document.createElement("strong"); value.textContent = String(savedValue);
      copy.append(caption, value);
      const change = document.createElement("button");
      change.type = "button"; change.className = "text-button"; change.textContent = "Change"; change.dataset.dmOnly = "";
      change.disabled = !canEditCharacterBuild();
      change.addEventListener("click", () => {
        if (!canEditCharacterBuild()) return;
        sheetState.settings.confirmedChoices[choice.key] = false;
        renderCharacterChoices(result); applyRolePermissions(); markDirty();
      });
      card.append(copy, change); elements.characterChoicesList.append(card);
      continue;
    }
    const label = document.createElement("label");
    label.className = "character-choice-field";
    const caption = document.createElement("span");
    caption.textContent = choice.label;
    const input = document.createElement("input");
    input.value = savedValue;
    input.placeholder = `Enter ${choice.label.toLowerCase()}`;
    input.autocomplete = "off";
    input.dataset.choiceKey = choice.key;
    input.dataset.dmOnly = "";
    input.disabled = !canEditCharacterBuild();
    input.addEventListener("input", () => {
      if (!canEditCharacterBuild()) return;
      sheetState.choices[choice.key] = input.value;
      renderAutomaticFeatures();
      markDirty();
    });
    const submit = document.createElement("button");
    submit.type = "button"; submit.className = "button button--secondary character-choice-submit"; submit.textContent = "Confirm choice"; submit.dataset.dmOnly = "";
    submit.disabled = !canEditCharacterBuild();
    submit.addEventListener("click", () => {
      if (!canEditCharacterBuild()) return;
      const value = input.value.trim();
      if (!value) { notify(`Enter ${choice.label.toLowerCase()} before confirming.`); input.focus(); return; }
      sheetState.choices[choice.key] = value;
      sheetState.settings.confirmedChoices[choice.key] = true;
      renderDerivedValues(); markDirty();
      notify(`${choice.label} confirmed. Its feature controls are now active.`, { record: false });
    });
    label.append(caption, input, submit);
    elements.characterChoicesList.append(label);
  }
  elements.characterChoices.hidden = choices.size === 0;
}

function namedSpellGrantsForFeature(feature, sectionTitle) {
  const text = `${feature.name || ""} ${feature.summary || ""}`;
  const named = SPELL_CATALOG.filter((spell) => {
    const escaped = spell.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:learn|cast|prepare|benefit from|add)[^.]{0,70}\\b${escaped}\\b`, "i").test(text);
  });
  const choiceKey = /spell mastery/i.test(feature.name) ? "spell_mastery" : /signature spells/i.test(feature.name) ? "signature_spells" : /magical secrets/i.test(feature.name) ? "magical_secrets" : "";
  if (choiceKey) {
    const selected = Array.isArray(sheetState?.choices?.[choiceKey]) ? sheetState.choices[choiceKey] : String(sheetState?.choices?.[choiceKey] || "").split(",");
    for (const value of selected) {
      const match = catalogSpellFor(String(value).trim());
      if (match && !named.some((spell) => spell.name === match.name)) named.push(match);
    }
  }
  const free = /at will|freely|as a ritual|once per (?:short |long )?rest|without (?:expending )?(?:a )?spell slot|without a slot/i.test(text);
  const excluded = free || /always prepare|always known|additional|bonus cantrip|among the dead|doesn['’]t count/i.test(text);
  return named.map((spell) => ({
    spell,
    grantId: `automatic:${sectionTitle}:${feature.name}:${spell.name}`.toLowerCase(),
    castingResource: free ? "free" : "slots",
    countsAgainstKnown: !excluded,
  }));
}

function featureMechanicTags(feature) {
  const text = cleanRulesText(feature.summary || "");
  const tags = [];
  const timing = text.match(/\b(bonus action|reaction|action|once per turn|after (?:a|you)|when (?:a|you)|on a hit)\b/i)?.[1];
  const recharge = text.match(/\b(short or long rest|short rest|long rest|once per day|at will)\b/i)?.[1];
  const savingThrow = text.match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) (?:saving throw|save)\b/i)?.[1];
  if (timing) tags.push(titleWords(timing));
  if (savingThrow) tags.push(`${savingThrow.slice(0, 3).toUpperCase()} save`);
  if (recharge) tags.push(titleWords(recharge));
  if (/advantage/i.test(text)) tags.push("Advantage");
  if (/temporary hit points?/i.test(text)) tags.push("Temporary HP");
  if (/resistance/i.test(text)) tags.push("Resistance");
  return [...new Set(tags)].slice(0, 6);
}

function featureRolls(feature) {
  const level = Math.max(1, Number(sheetState?.identity?.level) || 1);
  const replacements = {
    "fighter level": level, "monk level": level, "rogue level": level, "ranger level": level,
    "bard level": level, "cleric level": level, "druid level": level, "paladin level": level,
    "sorcerer level": level, "warlock level": level, "wizard level": level, "class level": level,
    "proficiency bonus": Number(sheetState?.vitals?.proficiencyBonus) || 0,
    "strength modifier": abilityModifier("strength"), "dexterity modifier": abilityModifier("dexterity"),
    "constitution modifier": abilityModifier("constitution"), "intelligence modifier": abilityModifier("intelligence"),
    "wisdom modifier": abilityModifier("wisdom"), "charisma modifier": abilityModifier("charisma"),
  };
  let text = cleanRulesText(feature.summary || "");
  for (const [label, value] of Object.entries(replacements)) text = text.replace(new RegExp(`(?:your\\s+)?${label}`, "gi"), String(value));
  const regex = /\b(\d+d(?:100|20|12|10|8|6|4)(?!\d)(?:\s*[+-]\s*\d+)?)/gi;
  const rolls = [];
  const seen = new Set();
  let match;
  while ((match = regex.exec(text))) {
    const formula = match[1].replace(/\s+/g, " ");
    if (seen.has(formula.toLowerCase())) continue;
    seen.add(formula.toLowerCase());
    const context = text.slice(Math.max(0, match.index - 100), match.index + match[0].length + 130);
    const label = /regain|heal|hit points?/i.test(context) ? "Healing" : /reduce|reduction/i.test(context) ? "Damage reduction" : /damage/i.test(context) ? "Damage" : "Feature roll";
    rolls.push({ formula, label });
  }
  return rolls;
}

function spendFeatureResourceIfMatched(featureName) {
  const resource = (deriveCurrentCharacterFeatures().resources || []).find((candidate) => normalizeCatalogKey(candidate.name) === normalizeCatalogKey(featureName));
  if (!resource || resource.unlimited) return true;
  const state = reconcileClassResource(resource);
  if (state.current < 1) { notify(`${resource.name} has no uses remaining.`); return false; }
  state.current -= 1;
  sheetState.classResources[resource.id] = state;
  renderClassResources(); markDirty();
  return true;
}

function rollAutomaticFeature(feature, roll) {
  if (!spendFeatureResourceIfMatched(feature.name)) return;
  const title = `${feature.name} · ${roll.label}`;
  if (physicalDice) {
    promptPhysicalRoll({
      title,
      instructions: `Roll ${roll.formula}, then enter the result.`,
      fields: [{ key: "result", label: roll.label, formula: roll.formula }],
      onSubmit: ({ result }) => notifyRoll(`${title}: ${result} (physical ${roll.formula}).`),
    });
    return;
  }
  const parsed = parseDiceCombo(roll.formula);
  if (!parsed) { notify(`${feature.name} needs a standard dice expression before it can roll.`); return; }
  const result = rollDiceCombo(parsed);
  notifyRoll(`${title}: ${roll.formula} → ${result.total}.`);
}

function renderFeatureMechanics(item, feature) {
  const tags = featureMechanicTags(feature);
  const rolls = featureRolls(feature);
  const bonus = automaticFeatureBonusDefinition(feature.name);
  if (!tags.length && !rolls.length && !bonus && normalizeCatalogKey(feature.name) !== "darkonesblessing") return;
  const mechanics = document.createElement("div");
  mechanics.className = "automatic-feature-mechanics";
  if (tags.length) {
    const tagList = document.createElement("div"); tagList.className = "automatic-feature-tags";
    for (const tag of tags) { const chip = document.createElement("span"); chip.textContent = tag; tagList.append(chip); }
    mechanics.append(tagList);
  }
  const actions = document.createElement("div"); actions.className = "automatic-feature-actions";
  for (const roll of rolls) {
    const button = document.createElement("button"); button.type = "button"; button.className = "button button--secondary";
    button.textContent = `${roll.label} · ${roll.formula}`;
    button.addEventListener("click", () => rollAutomaticFeature(feature, roll));
    actions.append(button);
  }
  if (normalizeCatalogKey(feature.name) === "darkonesblessing") {
    const button = document.createElement("button"); button.type = "button"; button.className = "button button--heal";
    const amount = Math.max(1, (Number(sheetState.identity.level) || 1) + abilityModifier("charisma"));
    button.textContent = `Gain ${amount} temporary HP`;
    button.addEventListener("click", () => {
      sheetState.vitals.tempHp = Math.max(Number(sheetState.vitals.tempHp) || 0, amount);
      hydrateSheet(); markDirty(); notify(`${feature.name}: ${amount} temporary HP available.`);
    });
    actions.append(button);
  }
  if (bonus) {
    const key = normalizeCatalogKey(feature.name);
    const active = sheetState.settings.activeAutomaticFeatures[key] === true;
    const toggle = document.createElement("button"); toggle.type = "button";
    toggle.className = `button temporary-bonus-toggle${active ? " is-active" : ""}`;
    toggle.textContent = active ? `${feature.name} active` : `Activate ${feature.name}`;
    toggle.title = bonus.note;
    toggle.addEventListener("click", () => {
      sheetState.settings.activeAutomaticFeatures[key] = !active;
      renderDerivedValues(); markDirty();
    });
    actions.append(toggle);
  }
  if (actions.childElementCount) mechanics.append(actions);
  item.append(mechanics);
}

function addAutomaticFeatureSpell(grant, featureName) {
  if (sheetState.spells.some((spell) => spell.grantedByFeatureId === grant.grantId)) return;
  sheetState.spells.push(normalizeSpellRecord({
    ...grant.spell,
    grantedByFeatureId: grant.grantId,
    castingResource: grant.castingResource,
    resourceCost: grant.castingResource === "free" ? 0 : null,
    countsAgainstKnown: grant.countsAgainstKnown,
  }));
  sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  renderSpellbook(); markDirty();
  notify(`${grant.spell.name} added from ${featureName}. It will not be added twice.`);
}

function renderAutomaticFeatures(result = deriveCurrentCharacterFeatures()) {

  elements.automaticFeatures.replaceChildren();
  for (const section of result.sections) {
    const group = document.createElement("section");
    group.className = "feature-group";
    const heading = document.createElement("h3");
    heading.textContent = section.title;
    const list = document.createElement("div");
    list.className = "feature-list";

    for (const feature of section.items) {
      const item = document.createElement("article");
      item.className = "feature-item";
      const titleRow = document.createElement("div");
      const name = document.createElement("h4");
      name.textContent = feature.name;
      const unlock = document.createElement("span");
      unlock.textContent = `Level ${feature.level}`;
      const summary = document.createElement("p");
      summary.textContent = cleanRulesText(feature.summary);
      titleRow.append(name, unlock);
      item.append(titleRow, summary);
      renderFeatureMechanics(item, feature);
      const grants = namedSpellGrantsForFeature(feature, section.title);
      if (grants.length) {
        const actions = document.createElement("div");
        actions.className = "feature-spell-grants";
        for (const grant of grants) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "button button--secondary";
          const added = sheetState.spells.some((spell) => spell.grantedByFeatureId === grant.grantId);
          button.disabled = added;
          button.textContent = added ? `${grant.spell.name} added` : `Add ${grant.spell.name}`;
          button.title = grant.castingResource === "free" ? "Adds this as a no-slot feature spell" : "Adds this as a spell-slot spell";
          button.addEventListener("click", () => addAutomaticFeatureSpell(grant, feature.name));
          actions.append(button);
        }
        item.append(actions);
      }
      list.append(item);
    }
    group.append(heading, list);
    elements.automaticFeatures.append(group);
  }

  elements.automaticFeaturesEmpty.hidden = result.sections.length > 0;
  elements.featureNotices.replaceChildren();
  for (const warning of result.warnings) {
    const notice = document.createElement("p");
    notice.textContent = `⚠ ${warning}`;
    elements.featureNotices.append(notice);
  }
  elements.featureNotices.hidden = result.warnings.length === 0;
}

function renderCustomFeatures() {
  const features = sheetState?.customFeatures || [];
  elements.customFeatureCards.replaceChildren();
  if (!features.length) {
    const empty = document.createElement("p");
    empty.className = "custom-feature-empty";
    empty.textContent = "No custom or homebrew features have been added yet.";
    elements.customFeatureCards.append(empty);
  }

  for (const feature of features) {
    const card = document.createElement("article");
    card.className = "custom-feature-card";
    const header = document.createElement("header");
    const identity = document.createElement("div");
    const name = document.createElement("h4");
    name.textContent = feature.name || "Custom Feature";
    const source = document.createElement("span");
    source.textContent = feature.source || "Tandora Homebrew";
    identity.append(name, source);
    header.append(identity);
    if (feature.level > 0) {
      const level = document.createElement("strong");
      level.textContent = `Level ${feature.level}`;
      header.append(level);
    }
    const description = document.createElement("p");
    description.textContent = feature.description || "The DM has not added a description yet.";
    card.append(header, description);
    if (feature.statBonuses.enabled) {
      const bonusActions = document.createElement("div");
      bonusActions.className = "temporary-bonus-actions";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = `button temporary-bonus-toggle${feature.statBonuses.active ? " is-active" : ""}`;
      toggle.textContent = feature.statBonuses.active ? "Active bonus · On" : "Activate bonus";
      toggle.addEventListener("click", () => {
        feature.statBonuses.active = !feature.statBonuses.active;
        renderDerivedValues();
        markDirty();
        notify(`${feature.name}: temporary bonuses ${feature.statBonuses.active ? "activated" : "deactivated"}.`);
      });
      const summary = document.createElement("span");
      summary.textContent = TEMPORARY_STAT_BONUS_FIELDS
        .filter((field) => feature.statBonuses.values[field])
        .map((field) => `${field.replace(/([A-Z])/g, " $1").toLowerCase()} ${signedNumber(feature.statBonuses.values[field])}`)
        .join(" · ") || "No bonuses configured";
      bonusActions.append(toggle, summary);
      card.append(bonusActions);
    }
    if (feature.grantedSpells.length) {
      const grants = document.createElement("div");
      grants.className = "feature-spell-grants";
      for (const grant of feature.grantedSpells) {
        const alreadyAdded = sheetState.spells.some((spell) => spell.grantedByFeatureId === grant.id);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button button--secondary";
        button.disabled = alreadyAdded;
        button.textContent = alreadyAdded ? `${grant.name} added` : `Add ${grant.name} to spellbook`;
        button.addEventListener("click", () => {
          if (sheetState.spells.some((spell) => spell.grantedByFeatureId === grant.id)) return;
          const spell = normalizeSpellRecord({
            ...(catalogSpellFor(grant.name) || { name: grant.name, level: 0 }),
            grantedByFeatureId: grant.id,
            countsAgainstKnown: grant.countsAgainstKnown,
            castingResource: grant.castingMode === "slot" ? "slots" : grant.castingMode,
            resourceCost: grant.castingMode === "ki" ? grant.resourceCost : 0,
          });
          sheetState.spells.push(spell);
          sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
          renderSpellbook();
          renderCustomFeatures();
          markDirty();
          notify(`${grant.name} added from ${feature.name}. It will not be added twice.`);
        });
        grants.append(button);
      }
      card.append(grants);
    }
    if (feature.uses || feature.recharge) {
      const meta = document.createElement("div");
      meta.className = "custom-feature-meta";
      if (feature.uses) {
        const uses = document.createElement("span");
        uses.textContent = `Uses: ${feature.uses}`;
        meta.append(uses);
      }
      if (feature.recharge) {
        const recharge = document.createElement("span");
        recharge.textContent = `Recharge: ${feature.recharge}`;
        meta.append(recharge);
      }
      card.append(meta);
    }
    elements.customFeatureCards.append(card);
  }

  elements.customFeatureEditors.replaceChildren();
  if (!canEditCharacterBuild()) return;
  features.forEach((feature, index) => {
    const editor = document.createElement("article");
    editor.className = "custom-feature-editor";
    const makeField = (labelText, key, placeholder, type = "text") => {
      const label = document.createElement("label");
      label.className = `custom-feature-field custom-feature-field--${key}`;
      label.append(document.createTextNode(labelText));
      const control = key === "description" ? document.createElement("textarea") : document.createElement("input");
      if (control instanceof HTMLInputElement) {
        control.type = type;
        if (type === "number") {
          control.min = "0";
          control.inputMode = "numeric";
        }
      } else {
        control.rows = 4;
      }
      control.value = feature[key] ?? "";
      control.placeholder = placeholder;
      control.dataset.dmOnly = "";
      control.addEventListener("input", () => {
        feature[key] = type === "number" ? Math.max(0, Math.floor(Number(control.value) || 0)) : control.value;
        markDirty();
      });
      control.addEventListener("change", renderCustomFeatures);
      label.append(control);
      return label;
    };
    editor.append(
      makeField("Feature name", "name", "Gift of the Ember Road"),
      makeField("Source / category", "source", "Tandora Homebrew"),
      makeField("Unlock level", "level", "5", "number"),
      makeField("Uses", "uses", "Proficiency bonus per long rest"),
      makeField("Recharge", "recharge", "Long rest"),
      makeField("Complete description", "description", "Describe exactly what the feature does, its action type, range, targets, rolls, and limits."),
    );

    const bonusEditor = document.createElement("section");
    bonusEditor.className = "temporary-bonus-editor";
    const bonusToggle = document.createElement("label");
    const bonusEnabled = document.createElement("input");
    bonusEnabled.type = "checkbox";
    bonusEnabled.checked = feature.statBonuses.enabled;
    bonusEnabled.dataset.dmOnly = "";
    bonusToggle.append(bonusEnabled, document.createTextNode(" This feature can modify character totals"));
    bonusEditor.append(bonusToggle);
    if (feature.statBonuses.enabled) {
      const bonusGrid = document.createElement("div");
      bonusGrid.className = "temporary-bonus-grid";
      for (const field of TEMPORARY_STAT_BONUS_FIELDS) {
        const label = document.createElement("label");
        label.textContent = field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
        const input = document.createElement("input");
        input.type = "number";
        input.inputMode = "numeric";
        input.value = feature.statBonuses.values[field];
        input.dataset.dmOnly = "";
        input.addEventListener("input", () => {
          feature.statBonuses.values[field] = Number(input.value) || 0;
          renderEffectiveVitals();
          renderAttacks();
          renderSpellbook();
          markDirty();
        });
        label.append(input);
        bonusGrid.append(label);
      }
      bonusEditor.append(bonusGrid);
    }
    bonusEnabled.addEventListener("change", () => {
      feature.statBonuses.enabled = bonusEnabled.checked;
      if (!bonusEnabled.checked) feature.statBonuses.active = false;
      renderDerivedValues();
      markDirty();
    });
    editor.append(bonusEditor);

    const spellGrantEditor = document.createElement("section");
    spellGrantEditor.className = "feature-spell-grant-editor";
    const grantHeading = document.createElement("strong");
    grantHeading.textContent = "Spells granted by this feature";
    const grantNote = document.createElement("small");
    grantNote.textContent = "Players can add each configured spell once. Choose whether it uses a slot, Ki, or no resource and whether it counts against spells known.";
    spellGrantEditor.append(grantHeading, grantNote);
    for (const grant of feature.grantedSpells) {
      const row = document.createElement("div");
      const name = document.createElement("input");
      name.value = grant.name;
      name.setAttribute("list", "spell-catalog-options");
      name.placeholder = "Spell name";
      const mode = document.createElement("select");
      for (const [value, label] of [["free", "At will / no slot"], ["slot", "Uses spell slot"], ["ki", "Uses Ki"]]) {
        const option = document.createElement("option"); option.value = value; option.textContent = label; mode.append(option);
      }
      mode.value = grant.castingMode;
      const counts = document.createElement("label");
      const countsBox = document.createElement("input");
      countsBox.type = "checkbox"; countsBox.checked = grant.countsAgainstKnown;
      counts.append(countsBox, document.createTextNode(" Counts as known"));
      const removeGrant = document.createElement("button");
      removeGrant.type = "button"; removeGrant.textContent = "×"; removeGrant.setAttribute("aria-label", `Remove ${grant.name}`);
      name.addEventListener("change", () => { grant.name = name.value.trim(); renderCustomFeatures(); markDirty(); });
      mode.addEventListener("change", () => { grant.castingMode = mode.value; markDirty(); });
      countsBox.addEventListener("change", () => { grant.countsAgainstKnown = countsBox.checked; renderSpellbook(); markDirty(); });
      removeGrant.addEventListener("click", () => {
        feature.grantedSpells = feature.grantedSpells.filter((entry) => entry.id !== grant.id);
        sheetState.spells = sheetState.spells.filter((spell) => spell.grantedByFeatureId !== grant.id);
        renderSpellbook(); renderCustomFeatures(); markDirty();
      });
      row.append(name, mode, counts, removeGrant);
      spellGrantEditor.append(row);
    }
    const addGrant = document.createElement("button");
    addGrant.type = "button"; addGrant.className = "button button--secondary"; addGrant.textContent = "Add granted spell";
    addGrant.addEventListener("click", () => {
      feature.grantedSpells.push({ id: makeEntryId(), name: "", castingMode: "free", resourceCost: 1, countsAgainstKnown: false });
      renderCustomFeatures(); markDirty();
    });
    spellGrantEditor.append(addGrant);
    editor.append(spellGrantEditor);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "custom-feature-remove";
    remove.dataset.dmOnly = "";
    remove.textContent = "Remove feature";
    remove.addEventListener("click", () => {
      const grantIds = new Set(feature.grantedSpells.map((grant) => grant.id));
      sheetState.spells = sheetState.spells.filter((spell) => !grantIds.has(spell.grantedByFeatureId));
      sheetState.customFeatures.splice(index, 1);
      renderDerivedValues();
      markDirty();
      notify(`${feature.name || "Custom feature"} removed.`);
    });
    editor.append(remove);
    elements.customFeatureEditors.append(editor);
  });
}

function abilityModifier(ability) {
  const score = Number(sheetState?.abilities?.[ability]) || 10;
  return Math.floor((score - 10) / 2);
}

function checkModifier(definition, state) {
  const proficiency = Math.max(0, Number(state?.proficiency) || 0);
  return abilityModifier(definition.ability) + (Number(sheetState?.vitals?.proficiencyBonus) || 0) * proficiency;
}

function signedNumber(value) {
  return value >= 0 ? `+${value}` : String(value);
}

function rollCheck(label, modifier, mode, onResolved = null) {
  if (physicalDice) {
    const multiple = mode !== "normal";
    promptPhysicalRoll({
      title: label,
      instructions: `${multiple ? `Roll two d20s and keep the ${mode === "advantage" ? "higher" : "lower"}` : "Roll one d20"}. The portal will apply ${signedNumber(modifier)}.`,
      fields: multiple
        ? [{ key: "first", label: "First d20", formula: "1d20", min: 1, max: 20 }, { key: "second", label: "Second d20", formula: "1d20", min: 1, max: 20 }]
        : [{ key: "first", label: "Natural d20", formula: "1d20", min: 1, max: 20 }],
      onSubmit: ({ first, second }) => {
        const natural = multiple ? (mode === "advantage" ? Math.max(first, second) : Math.min(first, second)) : first;
        const critical = natural === 20 ? "critical-success" : natural === 1 ? "critical-failure" : "";
        notifyRoll(`${label}: ${multiple ? `[${first}, ${second}] → ` : ""}${natural} ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} = ${natural + modifier}.`, { critical });
        onResolved?.({ die: natural, total: natural + modifier, critical });
      },
    });
    return null;
  }
  const first = 1 + Math.floor(Math.random() * 20);
  const second = mode === "normal" ? null : 1 + Math.floor(Math.random() * 20);
  const die = mode === "advantage" ? Math.max(first, second) : mode === "disadvantage" ? Math.min(first, second) : first;
  const total = die + modifier;
  const diceText = second == null ? String(first) : `[${first}, ${second}] → ${die}`;
  const modeText = mode === "advantage" ? " with advantage" : mode === "disadvantage" ? " with disadvantage" : "";
  const critical = die === 20 ? "critical-success" : die === 1 ? "critical-failure" : "";
  const specialResult = die === 20
    ? " · NATURAL 20 — exceptional result; the DM decides the outcome"
    : die === 1
      ? " · NATURAL 1 — serious complication; the DM decides the outcome"
      : "";
  notifyRoll(`${label}${modeText}: ${diceText} ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} = ${total}${specialResult}.`, { critical });
  const result = { die, total, critical };
  onResolved?.(result);
  return result;
}

function renderChecks(container, definitions, stateMap, allowExpertise) {
  container.replaceChildren();
  for (const definition of definitions) {
    const state = stateMap[definition.key];
    const modifier = checkModifier(definition, state);
    const row = document.createElement("div");
    row.className = "check-row";
    row.dataset.mode = state.rollMode;

    const identity = document.createElement("div");
    identity.className = "check-identity";
    const name = document.createElement("strong");
    name.textContent = definition.label;
    const ability = document.createElement("small");
    ability.textContent = ABILITY_LABELS[definition.ability];
    identity.append(name, ability);

    const output = document.createElement("output");
    output.className = "check-modifier";
    output.textContent = signedNumber(modifier);
    output.setAttribute("aria-label", `${definition.label} modifier ${signedNumber(modifier)}`);

    const proficiency = document.createElement("select");
    proficiency.className = "check-proficiency";
    proficiency.setAttribute("aria-label", `${definition.label} proficiency`);
    proficiency.dataset.dmOnly = "";
    const proficiencyOptions = allowExpertise
      ? [[0, "None"], [1, "Proficient"], [2, "Expertise"]]
      : [[0, "None"], [1, "Proficient"]];
    for (const [value, label] of proficiencyOptions) {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = label;
      proficiency.append(option);
    }
    proficiency.value = String(state.proficiency);
    proficiency.disabled = !canEditCharacterBuild();
    proficiency.addEventListener("change", () => {
      if (!canEditCharacterBuild()) return;
      state.proficiency = Number(proficiency.value) || 0;
      renderDerivedValues();
      applyRolePermissions();
      markDirty();
    });

    const mode = document.createElement("select");
    mode.className = "check-mode";
    mode.setAttribute("aria-label", `${definition.label} roll mode`);
    for (const [value, label] of [["normal", "Normal"], ["advantage", "ADV"], ["disadvantage", "DIS"]]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      mode.append(option);
    }
    mode.value = state.rollMode;
    mode.addEventListener("change", () => {
      state.rollMode = mode.value;
      row.dataset.mode = state.rollMode;
      markDirty();
    });

    const roll = document.createElement("button");
    roll.type = "button";
    roll.className = "button check-roll";
    roll.textContent = "Roll";
    roll.addEventListener("click", () => rollCheck(definition.label, checkModifier(definition, state), state.rollMode));

    row.append(identity, output, proficiency, mode, roll);
    container.append(row);
  }
}

function renderInspiration() {
  const active = sheetState?.inspiration === true;
  const die = INSPIRATION_DICE.has(Number(sheetState?.settings?.inspirationDie)) ? Number(sheetState.settings.inspirationDie) : 0;
  const held = die ? Math.min(die, Math.max(0, Math.floor(Number(sheetState?.inspirationHeld) || 0))) : 0;
  sheetState.inspirationHeld = held;
  elements.inspirationTile.classList.toggle("is-active", active);
  elements.inspirationToggle.setAttribute("aria-pressed", String(active));
  elements.inspirationToggle.querySelector("small").textContent = active
    ? (die ? (held ? `${held} held` : `d${die} · roll to hold`) : "Advantage held")
    : "Not held";
  elements.inspirationDie.value = String(die);
  elements.rollInspiration.hidden = die === 0;
  elements.rollInspiration.disabled = false;
  elements.rollInspiration.textContent = die ? `Roll d${die}` : "Roll";
  elements.inspirationHeldControl.hidden = die === 0;
  elements.inspirationHeld.max = String(die || 0);
  elements.inspirationHeld.value = String(held);
}

function classResourceRechargeLabel(resource) {
  if (resource.unlimited) return "Unlimited";
  if (resource.recharge === "short") return "Short or long rest";
  if (resource.recharge === "manual") return "Manual recovery";
  if (Number(resource.shortRestRestore) > 0) return `Long rest · +${resource.shortRestRestore} on short rest`;
  return "Long rest";
}

function reconcileClassResource(resource) {
  if (resource.unlimited) return { current: null, maximum: null };
  const maximum = Math.max(1, Math.floor(Number(resource.max) || 1));
  const previous = sheetState.classResources[resource.id];
  if (!previous || previous.maximum == null) {
    sheetState.classResources[resource.id] = { current: maximum, maximum };
    return sheetState.classResources[resource.id];
  }
  const oldMaximum = Math.max(0, Math.floor(Number(previous.maximum) || 0));
  let current = Math.max(0, Math.floor(Number(previous.current) || 0));
  if (maximum > oldMaximum) current = current >= oldMaximum ? maximum : current + (maximum - oldMaximum);
  current = Math.min(maximum, current);
  sheetState.classResources[resource.id] = { current, maximum };
  return sheetState.classResources[resource.id];
}

function renderClassResources(result = deriveCurrentCharacterFeatures()) {
  const resources = result.resources || [];
  elements.classResourcesCard.hidden = resources.length === 0;
  elements.classResourcesList.replaceChildren();
  for (const resource of resources) {
    const state = reconcileClassResource(resource);
    const card = document.createElement("article");
    card.className = "class-resource";

    const header = document.createElement("header");
    const identity = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = resource.name;
    const source = document.createElement("small");
    source.textContent = resource.source;
    identity.append(name, source);
    const count = document.createElement("strong");
    count.className = "class-resource-count";
    count.textContent = resource.unlimited ? "∞" : `${state.current} / ${state.maximum}`;
    header.append(identity, count);

    const description = document.createElement("p");
    description.textContent = resource.description;
    const meta = document.createElement("div");
    meta.className = "class-resource-meta";
    const unit = resource.unit ? `${resource.unit}` : "uses";
    meta.textContent = `${unit} · ${classResourceRechargeLabel(resource)}`;
    card.append(header, description, meta);

    if (!resource.unlimited) {
      const controls = document.createElement("div");
      controls.className = "class-resource-controls";
      const amountLabel = document.createElement("label");
      amountLabel.textContent = "Amount";
      const amount = document.createElement("input");
      amount.type = "number";
      amount.min = "1";
      amount.max = String(state.maximum);
      amount.value = "1";
      amount.inputMode = "numeric";
      amountLabel.append(amount);
      const spend = document.createElement("button");
      spend.type = "button";
      spend.className = "button button--danger";
      spend.textContent = "Spend";
      spend.disabled = state.current < 1;
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "button button--secondary";
      restore.textContent = "Restore";
      restore.disabled = state.current >= state.maximum;

      spend.addEventListener("click", () => {
        const change = Math.max(1, Math.floor(Number(amount.value) || 1));
        if (state.current < change) {
          notify(`${resource.name} has only ${state.current} remaining.`);
          return;
        }
        state.current -= change;
        sheetState.classResources[resource.id] = state;
        renderClassResources();
        markDirty();
        notify(`${resource.name}: spent ${change}. ${state.current} remaining.`);
      });
      restore.addEventListener("click", () => {
        const change = Math.max(1, Math.floor(Number(amount.value) || 1));
        state.current = Math.min(state.maximum, state.current + change);
        sheetState.classResources[resource.id] = state;
        renderClassResources();
        markDirty();
        notify(`${resource.name}: ${state.current} of ${state.maximum} available.`);
      });
      const resourceRoll = resource.die || featureRolls({ summary: resource.description })[0]?.formula;
      if (resourceRoll) {
        const roll = document.createElement("button");
        roll.type = "button"; roll.className = "button button--secondary"; roll.textContent = resource.die ? `Spend & roll d${resource.die}` : `Spend & roll ${resourceRoll}`;
        roll.disabled = state.current < 1;
        roll.addEventListener("click", () => {
          const change = Math.max(1, Math.floor(Number(amount.value) || 1));
          if (state.current < change) { notify(`${resource.name} has only ${state.current} remaining.`); return; }
          const formula = resource.die ? `${change}d${resource.die}` : resourceRoll;
          state.current -= change; sheetState.classResources[resource.id] = state; renderClassResources(); markDirty();
          const healing = /heal|regain|hit points?/i.test(resource.description || "");
          if (physicalDice) {
            promptPhysicalRoll({ title: resource.name, instructions: `Roll ${formula}, then enter the result.`, fields: [{ key: "result", label: healing ? "Healing" : "Feature result", formula }], onSubmit: ({ result }) => notifyRoll(`${resource.name}: ${result}${healing ? " HP" : ""} (physical ${formula}).`) });
          } else {
            const parsed = parseDiceCombo(formula); const result = parsed ? rollDiceCombo(parsed) : null;
            if (result) notifyRoll(`${resource.name}: ${formula} → ${result.total}${healing ? " HP" : ""}.`);
          }
        });
        controls.append(amountLabel, spend, roll, restore);
      } else controls.append(amountLabel, spend, restore);
      card.append(controls);
    }
    elements.classResourcesList.append(card);
  }
}

function restoreClassResources(restType) {
  const resources = deriveCurrentCharacterFeatures().resources || [];
  const restored = [];
  for (const resource of resources) {
    if (resource.unlimited) continue;
    const state = reconcileClassResource(resource);
    const before = state.current;
    if (restType === "long" && resource.recharge !== "manual") state.current = state.maximum;
    if (restType === "short") {
      if (resource.recharge === "short") state.current = state.maximum;
      else if (Number(resource.shortRestRestore) > 0) state.current = Math.min(state.maximum, state.current + Number(resource.shortRestRestore));
    }
    if (state.current > before) restored.push(resource.name);
    sheetState.classResources[resource.id] = state;
  }
  renderClassResources();
  return restored;
}

function createFeatReference(name, { preview = false, removable = false, onRemove = null } = {}) {
  const entry = featRecord(name);
  const details = document.createElement("details");
  details.className = `feat-reference${preview ? " feat-reference--preview" : ""}`;
  details.open = preview;

  const disclosure = document.createElement("summary");
  const title = document.createElement("span");
  title.className = "feat-reference-title";
  const featName = document.createElement("strong");
  featName.textContent = name;
  const hint = document.createElement("small");
  hint.textContent = preview ? "Full feat details" : "Select to read every benefit";
  title.append(featName, hint);

  const source = document.createElement("span");
  source.className = "feat-reference-source";
  source.textContent = entry?.source || "Custom";
  disclosure.append(title, source);
  details.append(disclosure);

  const body = document.createElement("div");
  body.className = "feat-reference-body";
  if (entry) {
    if (entry.prerequisite && entry.prerequisite !== "—") {
      const prerequisite = document.createElement("p");
      prerequisite.className = "feat-reference-prerequisite";
      prerequisite.innerHTML = `<strong>Prerequisite:</strong> ${entry.prerequisite}`;
      body.append(prerequisite);
    }
    const overview = document.createElement("p");
    overview.className = "feat-reference-overview";
    overview.textContent = entry.summary;
    body.append(overview);

    const benefitsHeading = document.createElement("strong");
    benefitsHeading.className = "feat-reference-benefits-heading";
    benefitsHeading.textContent = "What this feat does";
    const benefits = document.createElement("ul");
    for (const benefit of entry.benefits) {
      const item = document.createElement("li");
      item.textContent = benefit;
      benefits.append(item);
    }
    body.append(benefitsHeading, benefits);
  } else {
    const customDescription = document.createElement("p");
    customDescription.textContent = "This is a custom or campaign feat. Its complete rules can be recorded in Custom & Homebrew Features.";
    body.append(customDescription);
  }

  if (removable && typeof onRemove === "function") {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.dmOnly = "";
    remove.className = "button button--danger feat-reference-remove";
    remove.textContent = "Remove feat";
    remove.addEventListener("click", onRemove);
    body.append(remove);
  }
  details.append(body);
  return details;
}

function renderTraining() {
  if (!elements.backgroundOptions.childElementCount) {
    for (const background of [...new Set([...BACKGROUND_OPTIONS, ...BACKGROUNDS_2014.map((entry) => entry.name)])]) {
      const option = document.createElement("option");
      option.value = background;
      elements.backgroundOptions.append(option);
    }
  }

  const background = String(sheetState.training.background || "").trim();
  const backgroundRules = backgroundRules2014(background);
  const anySelected = Boolean(background) || TRAINING_DEFINITIONS.some((definition) => sheetState.training[definition.key].length > 0);
  elements.trainingEditToggle.hidden = !canEditCharacterBuild() || !anySelected;
  elements.trainingEditToggle.textContent = trainingEditMode ? "Done editing" : "Edit choices";
  elements.backgroundEditor.hidden = Boolean(background) && !trainingEditMode;
  elements.backgroundSummary.hidden = !background || trainingEditMode;
  elements.backgroundSummaryName.textContent = background;
  elements.backgroundSummaryDescription.textContent = background ? backgroundDescription(background) : "";
  elements.backgroundSummary.dataset.description = background ? backgroundDescription(background) : "";
  elements.backgroundSummary.setAttribute("aria-label", background ? `Background: ${background}. ${backgroundDescription(background)}` : "Background");
  elements.backgroundMechanics.replaceChildren();
  if (backgroundRules && !trainingEditMode) {
    const feature = document.createElement("article");
    const featureName = document.createElement("strong"); featureName.textContent = backgroundRules.feature;
    const featureText = document.createElement("p"); featureText.textContent = backgroundRules.description;
    feature.append(featureName, featureText);
    const details = document.createElement("dl");
    for (const [label, values] of [
      ["Skill proficiencies", backgroundRules.skills],
      ["Tools", backgroundRules.tools],
      ["Languages", backgroundRules.languages],
      ["Starting equipment", [backgroundRules.equipment]],
    ]) {
      if (!values.length) continue;
      const term = document.createElement("dt"); term.textContent = label;
      const description = document.createElement("dd"); description.textContent = values.join(", ");
      details.append(term, description);
    }
    elements.backgroundMechanics.append(feature, details);
  }
  elements.backgroundApplyTraining.hidden = !backgroundRules || !canEditCharacterBuild() || trainingEditMode;

  elements.trainingEditors.replaceChildren();
  for (const definition of TRAINING_DEFINITIONS) {
    const selected = sheetState.training[definition.key];
    const group = document.createElement("section");
    group.className = `training-group${definition.key === "feats" ? " training-group--feats" : ""}`;
    const heading = document.createElement("h3");
    heading.textContent = definition.label;
    const editor = document.createElement("div");
    editor.className = "training-add";
    editor.hidden = selected.length > 0 && !trainingEditMode;
    const select = document.createElement("select");
    select.dataset.dmOnly = "";
    select.setAttribute("aria-label", `Choose ${definition.label.toLowerCase()}`);
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = definition.options.length ? "Choose an option…" : "Custom entry…";
    select.append(empty);
    for (const value of definition.options) {
      if (selected.some((item) => item.toLowerCase() === value.toLowerCase())) continue;
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
    const custom = document.createElement("input");
    custom.dataset.dmOnly = "";
    custom.placeholder = definition.placeholder;
    custom.setAttribute("aria-label", `Custom ${definition.label.toLowerCase()}`);
    const add = document.createElement("button");
    add.type = "button";
    add.dataset.dmOnly = "";
    add.className = "button button--secondary";
    add.textContent = "Add";
    const addValue = () => {
      if (!canEditCharacterBuild()) return;
      const value = custom.value.trim() || select.value;
      if (!value || selected.some((item) => item.toLowerCase() === value.toLowerCase())) return;
      selected.push(value);
      renderTraining();
      if (definition.key === "feats") renderAutomaticFeatures();
      applyRolePermissions();
      markDirty();
    };
    add.addEventListener("click", addValue);
    custom.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      addValue();
    });
    editor.append(select, custom, add);

    let choicePreview = null;
    if (definition.key === "feats") {
      choicePreview = document.createElement("div");
      choicePreview.className = "feat-choice-preview";
      const renderChoicePreview = () => {
        choicePreview.replaceChildren();
        if (!select.value) {
          const prompt = document.createElement("small");
          prompt.textContent = "Choose a feat above to review all of its benefits before adding it.";
          choicePreview.append(prompt);
          return;
        }
        choicePreview.append(createFeatReference(select.value, { preview: true }));
      };
      select.addEventListener("change", renderChoicePreview);
      renderChoicePreview();
    }

    const chips = document.createElement("div");
    chips.className = `training-chips${definition.key === "feats" ? " training-chips--feats" : ""}`;
    for (const value of selected) {
      if (definition.key === "feats") {
        chips.append(createFeatReference(value, {
          removable: canEditCharacterBuild() && trainingEditMode,
          onRemove: () => {
            sheetState.training[definition.key] = selected.filter((item) => item !== value);
            renderTraining();
            renderAutomaticFeatures();
            applyRolePermissions();
            markDirty();
          },
        }));
        continue;
      }
      const chip = document.createElement("span");
      chip.className = "training-chip";
      const description = trainingDescription(definition.key, value);
      chip.dataset.description = description;
      chip.title = description;
      chip.tabIndex = 0;
      chip.setAttribute("aria-label", `${value}. ${description}`);
      chip.append(document.createTextNode(value));
      if (canEditCharacterBuild() && trainingEditMode) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.dataset.dmOnly = "";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${value}`);
        remove.addEventListener("click", () => {
          sheetState.training[definition.key] = selected.filter((item) => item !== value);
          renderTraining();
          if (definition.key === "feats") renderAutomaticFeatures();
          applyRolePermissions();
          markDirty();
        });
        chip.append(remove);
      }
      chips.append(chip);
    }
    if (!selected.length && editor.hidden) {
      const emptyState = document.createElement("small");
      emptyState.className = "training-empty";
      emptyState.textContent = "Nothing selected.";
      chips.append(emptyState);
    }
    group.append(heading, editor);
    if (choicePreview) group.append(choicePreview);
    group.append(chips);
    elements.trainingEditors.append(group);
  }
}

function renderLifeLegend() {
  elements.lifeLegendList.replaceChildren();
  const entries = [...(sheetState?.bioEntries || [])].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "life-legend-empty";
    empty.textContent = "The chronicle is waiting for its first entry.";
    elements.lifeLegendList.append(empty);
    return;
  }

  for (const entry of entries) {
    const item = document.createElement("article");
    item.className = `life-legend-item life-legend-item--${entry.authorRole}`;
    const header = document.createElement("header");
    const identity = document.createElement("div");
    const badge = document.createElement("span");
    badge.textContent = entry.authorRole === "dm" ? "Chronicler’s Note" : "In Their Own Words";
    const author = document.createElement("small");
    const created = new Date(entry.createdAt);
    const date = Number.isNaN(created.getTime()) ? "" : ` · ${created.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`;
    author.textContent = `${entry.authorName || (entry.authorRole === "dm" ? "DM" : "Player")}${date}`;
    identity.append(badge, author);
    header.append(identity);

    const canDelete = isDm() || (entry.authorRole !== "dm" && entry.authorId === currentUser?.id);
    if (canDelete) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove chronicle entry");
      remove.addEventListener("click", () => {
        sheetState.bioEntries = sheetState.bioEntries.filter((candidate) => candidate.id !== entry.id);
        renderLifeLegend();
        markDirty();
        notify("Chronicle entry removed.");
      });
      header.append(remove);
    }

    const text = document.createElement("p");
    text.textContent = entry.text;
    item.append(header, text);
    elements.lifeLegendList.append(item);
  }
}

function addLifeLegendEntry() {
  const text = elements.lifeLegendEntry.value.trim();
  if (!text) {
    notify("Write something for the chronicle first.");
    elements.lifeLegendEntry.focus();
    return;
  }
  sheetState.bioEntries.push({
    id: makeEntryId(),
    text,
    authorId: currentUser.id,
    authorName: currentProfile.display_name,
    authorRole: isDm() ? "dm" : "player",
    createdAt: new Date().toISOString(),
  });
  elements.lifeLegendEntry.value = "";
  renderLifeLegend();
  markDirty();
  notify(isDm() ? "Chronicler’s note added." : "Your words were added to the chronicle.");
}

function createAttackField(labelText, value, placeholder, index, key, type = "text") {
  const label = document.createElement("label");
  label.className = `attack-field attack-field--${key}`;
  const caption = document.createElement("span");
  caption.textContent = labelText;
  const input = document.createElement("input");
  input.type = type;
  input.value = value ?? "";
  input.placeholder = placeholder;
  input.autocomplete = "off";
  input.dataset.attackIndex = String(index);
  input.dataset.attackKey = key;
  input.dataset.dmOnly = "";
  input.disabled = !canEditCharacterBuild();
  if (key === "name") input.setAttribute("list", "standard-weapon-options");
  if (type === "number") input.inputMode = "numeric";
  input.addEventListener("input", () => {
    if (!canEditCharacterBuild()) return;
    sheetState.attacks[index][key] = type === "number" ? Number(input.value) || 0 : input.value;
    if (key === "name") {
      const linked = sheetState.inventory.find((item) => item.id === sheetState.attacks[index].linkedInventoryItemId);
      if (linked) linked.name = input.value;
    }
    markDirty();
  });
  if (key === "name") {
    input.addEventListener("change", () => {
      if (!canEditCharacterBuild()) return;
      const attack = sheetState.attacks[index];
      const weapon = standardWeaponFor(input.value);
      if (!weapon) {
        attack.catalogKey = "";
        return;
      }
      if (attack.catalogKey === normalizeCatalogKey(weapon.name) && attack.name === weapon.name) return;
      applyStandardWeapon(attack, weapon);
      const linked = sheetState.inventory.find((item) => item.id === attack.linkedInventoryItemId);
      if (linked) {
        linked.name = weapon.name;
        linked.notes = `${weapon.die} ${titleWords(weapon.type)} damage · ${standardWeaponRange(weapon)} · ${standardWeaponNotes(weapon)}`;
      }
      renderAttacks();
      markDirty();
      notify(`${weapon.name} defaults filled in. Every field remains editable.`);
    });
  }
  label.append(caption, input);
  return label;
}

function createAttackTextarea(labelText, value, placeholder, index, key) {
  const label = document.createElement("label");
  label.className = `attack-field attack-field--${key}`;
  const caption = document.createElement("span");
  caption.textContent = labelText;
  const input = document.createElement("textarea");
  input.value = value ?? "";
  input.placeholder = placeholder;
  input.rows = 2;
  input.wrap = "soft";
  input.dataset.attackIndex = String(index);
  input.dataset.attackKey = key;
  input.dataset.dmOnly = "";
  input.disabled = !canEditCharacterBuild();
  input.addEventListener("input", () => {
    if (!canEditCharacterBuild()) return;
    sheetState.attacks[index][key] = input.value;
    markDirty();
  });
  label.append(caption, input);
  return label;
}

function spellcastingAbility() {
  const className = String(sheetState?.identity?.className || "").toLowerCase();
  if (/artificer|wizard|fighter|rogue/.test(className)) return "intelligence";
  if (/cleric|druid|ranger|monk/.test(className)) return "wisdom";
  if (/bard|paladin|sorcerer|warlock/.test(className)) return "charisma";
  return "intelligence";
}

function spellAttackBonus() {
  return abilityModifier(spellcastingAbility())
    + (Number(sheetState?.vitals?.proficiencyBonus) || 0)
    + currentStatBonusState().totals.spellAttackBonus;
}

function spellSaveDc() {
  return 8
    + abilityModifier(spellcastingAbility())
    + (Number(sheetState?.vitals?.proficiencyBonus) || 0)
    + currentStatBonusState().totals.spellSaveDc;
}

function scaledSpellFormula(spell, baseFormula, castLevel = spell.level) {
  const spellcastingModifier = abilityModifier(spellcastingAbility());
  const resolvedFormula = String(baseFormula || "").replace(
    /\+\s*(?:your\s+)?spellcasting ability modifier/i,
    spellcastingModifier >= 0 ? `+ ${spellcastingModifier}` : `- ${Math.abs(spellcastingModifier)}`,
  );
  const parsed = parseDamageExpression(resolvedFormula);
  if (!parsed) return "";
  let count = parsed.count;
  if (spell.level === 0 && /\b(5th|11th|17th)\s+level\b/i.test(`${spell.description} ${spell.upcast}`)) {
    const characterLevel = Math.max(1, Number(sheetState?.identity?.level) || 1);
    count += [5, 11, 17].filter((level) => characterLevel >= level).length * parsed.count;
  } else if (castLevel > spell.level && spell.upcast) {
    const increase = spell.upcast.match(/(?:damage|healing)\s+increases?\s+by\s+(\d*)d(\d+).*?(?:each|every)\s+slot\s+level/i);
    if (increase && Number(increase[2]) === parsed.sides) {
      count += (Number(increase[1]) || 1) * (castLevel - spell.level);
    }
  }
  const modifier = parsed.modifier ? ` ${parsed.modifier > 0 ? "+" : "−"} ${Math.abs(parsed.modifier)}` : "";
  return `${count}d${parsed.sides}${modifier}`;
}

function spellDamageFormula(spell, castLevel = spell.level) {
  return scaledSpellFormula(spell, spell.damageFormula, castLevel);
}

function spellHealingFormula(spell, castLevel = spell.level) {
  return scaledSpellFormula(spell, spell.healingFormula, castLevel);
}

function rollSpellDamage(spell, castLevel, { critical = false } = {}) {
  const formula = spellDamageFormula(spell, castLevel);
  const parsed = parseDamageExpression(formula);
  if (!parsed) {
    notify("This spell needs damage dice in a format such as 3d8 before it can roll damage.");
    return false;
  }
  const type = spell.damageType ? ` ${spell.damageType.toLowerCase()}` : "";
  const castText = spell.level > 0 && castLevel > spell.level ? ` at level ${castLevel}` : "";
  if (physicalDice) {
    const rollFormula = damageRollFormula(parsed, { critical });
    promptPhysicalRoll({
      title: `${spell.name}${castText} damage`,
      instructions: `Roll ${rollFormula}${type}${critical ? " with damage dice doubled" : ""}, then enter the damage total.`,
      fields: [{ key: "damage", label: `${spell.damageType || "Spell"} damage`, formula: rollFormula }],
      onSubmit: ({ damage }) => notifyRoll(`${spell.name}${castText}${critical ? " critical" : ""} damage: ${damage}${type} (physical ${rollFormula}).`, {
        critical: critical ? "critical-success" : "",
      }),
    });
    return true;
  }
  const result = rollDamage(formula, { critical });
  notifyRoll(`${spell.name}${castText}${critical ? " critical" : ""} damage: ${formatDamageRoll(result)}${type}${critical ? " · CRITICAL — damage dice rolled twice" : ""}.`, {
    critical: critical ? "critical-success" : "",
  });
  return true;
}

function rollSpellHealing(spell, castLevel) {
  const formula = spellHealingFormula(spell, castLevel);
  const parsed = parseDamageExpression(formula);
  if (!parsed) {
    notify("This spell needs healing dice in a format such as 1d8 + spellcasting ability modifier before it can roll healing.");
    return false;
  }
  const castText = spell.level > 0 && castLevel > spell.level ? ` at level ${castLevel}` : "";
  if (physicalDice) {
    const rollFormula = damageRollFormula(parsed);
    promptPhysicalRoll({
      title: `${spell.name}${castText} healing`,
      instructions: `Roll ${rollFormula}, then enter the healing total.`,
      fields: [{ key: "healing", label: "Hit points restored", formula: rollFormula }],
      onSubmit: ({ healing }) => notifyRoll(`${spell.name}${castText} healing: ${healing} HP (physical ${rollFormula}).`),
    });
    return true;
  }
  const result = rollDamage(formula);
  notifyRoll(`${spell.name}${castText} healing: ${formatDamageRoll(result)} HP.`);
  return true;
}

function rollAdditionalSpellMechanic(spell, roll, castLevel) {
  const formula = scaledSpellFormula(spell, roll.formula, castLevel) || String(roll.formula || "");
  const parsed = parseDamageExpression(formula);
  if (!parsed) { notify(`${spell.name}'s ${roll.label.toLowerCase()} needs a rollable dice expression.`); return; }
  const type = roll.damageType ? ` ${roll.damageType.toLowerCase()}` : "";
  const suffix = roll.kind === "damage" ? `${type} damage` : roll.kind === "healing" ? "HP restored" : roll.kind === "temporary hit points" ? "temporary HP" : "effect result";
  const title = `${spell.name} · ${roll.label}`;
  if (physicalDice) {
    promptPhysicalRoll({
      title,
      instructions: `Roll ${formula}, then enter the ${roll.label.toLowerCase()} result.`,
      fields: [{ key: "result", label: roll.label, formula }],
      onSubmit: ({ result }) => notifyRoll(`${title}: ${result} ${suffix} (physical ${formula}).`),
    });
    return;
  }
  const result = rollDamage(formula);
  notifyRoll(`${title}: ${formatDamageRoll(result)} ${suffix}.`);
}

function calculatedAttackBonus(attack) {
  if (attack.attackMode === "custom") return Number(attack.attackBonus) || 0;
  const strength = abilityModifier("strength");
  const dexterity = abilityModifier("dexterity");
  const ability = attack.attackMode === "melee"
    ? strength
    : attack.attackMode === "ranged"
      ? dexterity
      : attack.attackMode === "finesse"
        ? Math.max(strength, dexterity)
        : abilityModifier(spellcastingAbility());
  const proficiency = attack.attackProficient ? Number(sheetState?.vitals?.proficiencyBonus) || 0 : 0;
  return ability + proficiency + (Number(attack.attackExtraBonus) || 0) + currentStatBonusState().totals.weaponAttackBonus;
}

function attackBonusFormula(attack) {
  if (attack.attackMode === "custom") return "Manual total";
  const labels = {
    melee: "STR", ranged: "DEX", finesse: "Best of STR/DEX",
    spell: ABILITY_LABELS[spellcastingAbility()],
  };
  const parts = [labels[attack.attackMode]];
  if (attack.attackProficient) parts.push(`PB +${Number(sheetState?.vitals?.proficiencyBonus) || 0}`);
  if (Number(attack.attackExtraBonus)) parts.push(`extra ${signedNumber(Number(attack.attackExtraBonus))}`);
  if (currentStatBonusState().totals.weaponAttackBonus) parts.push(`active buffs ${signedNumber(currentStatBonusState().totals.weaponAttackBonus)}`);
  return parts.join(" · ");
}

function calculatedWeaponDamageFormula(attack) {
  const formula = effectiveWeaponDamageFormula(attack, sheetState?.abilities || {}, spellcastingAbility());
  const bonus = currentStatBonusState().totals.weaponDamageBonus;
  if (!bonus) return formula;
  return effectiveWeaponDamageFormula({ damage: formula, damageAbilityMode: "none", damageExtraBonus: bonus }, {}, spellcastingAbility());
}

function createAttackBonusField(attack, index) {
  const label = document.createElement("label");
  label.className = "attack-field attack-field--attackBonus";
  const caption = document.createElement("span");
  caption.textContent = "Attack bonus";
  const input = document.createElement("input");
  input.type = "number";
  input.inputMode = "numeric";
  input.value = calculatedAttackBonus(attack);
  input.readOnly = attack.attackMode !== "custom";
  input.dataset.attackIndex = String(index);
  input.dataset.attackKey = "attackBonus";
  input.dataset.dmOnly = "";
  input.disabled = !canEditCharacterBuild();
  input.addEventListener("input", () => {
    if (!canEditCharacterBuild() || attack.attackMode !== "custom") return;
    attack.attackBonus = Number(input.value) || 0;
    markDirty();
  });
  label.append(caption, input);
  return label;
}

function parseDamageExpression(expression) {
  const match = String(expression ?? "").match(/^\s*(\d*)d(\d+)(?:\s*([+-])\s*(\d+))?\s*$/i);
  if (!match) return null;
  const count = Math.min(20, Math.max(1, Number(match[1]) || 1));
  const sides = Math.min(1000, Math.max(2, Number(match[2]) || 0));
  const modifier = (match[3] === "-" ? -1 : 1) * (Number(match[4]) || 0);
  return { count, sides, modifier };
}

function rollDamage(expression, { critical = false } = {}) {
  const parsed = parseDamageExpression(expression);
  if (!parsed) return null;
  const { count, sides, modifier } = parsed;
  const diceCount = count * (critical ? 2 : 1);
  const dice = Array.from({ length: diceCount }, () => 1 + Math.floor(Math.random() * sides));
  return { dice, modifier, total: Math.max(0, dice.reduce((sum, roll) => sum + roll, 0) + modifier) };
}

function formatDamageRoll(result) {
  const modifier = result.modifier ? ` ${result.modifier > 0 ? "+" : "−"} ${Math.abs(result.modifier)}` : "";
  return `[${result.dice.join(", ")}]${modifier} = ${result.total}`;
}

function damageRollFormula(parsed, { critical = false } = {}) {
  const diceCount = parsed.count * (critical ? 2 : 1);
  const modifier = parsed.modifier ? ` ${parsed.modifier > 0 ? "+" : "−"} ${Math.abs(parsed.modifier)}` : "";
  return `${diceCount}d${parsed.sides}${modifier}`;
}

function parseDiceCombo(expression) {
  const compact = String(expression || "").replace(/[−–—]/g, "-").replace(/\s+/g, "");
  if (!compact || !/^[+\-]?\d*(?:d\d+)?(?:[+\-]\d*(?:d\d+)?)*$/i.test(compact)) return null;
  const rawTerms = compact.match(/[+\-]?[^+\-]+/g) || [];
  if (!rawTerms.length || rawTerms.length > 20) return null;
  let totalDice = 0;
  const terms = [];
  for (const raw of rawTerms) {
    const sign = raw.startsWith("-") ? -1 : 1;
    const body = raw.replace(/^[+\-]/, "");
    const dice = body.match(/^(\d*)d(\d+)$/i);
    if (dice) {
      const count = Number(dice[1]) || 1;
      const sides = Number(dice[2]);
      if (count < 1 || count > 100 || sides < 2 || sides > 1000) return null;
      totalDice += count;
      if (totalDice > 100) return null;
      terms.push({ type: "dice", sign, count, sides });
      continue;
    }
    if (!/^\d+$/.test(body)) return null;
    const value = Number(body);
    if (!Number.isSafeInteger(value) || value > 100000) return null;
    terms.push({ type: "number", sign, value });
  }
  if (!terms.some((term) => term.type === "dice")) return null;
  const normalized = terms.map((term, index) => {
    const prefix = index === 0 ? (term.sign < 0 ? "−" : "") : (term.sign < 0 ? " − " : " + ");
    return `${prefix}${term.type === "dice" ? `${term.count}d${term.sides}` : term.value}`;
  }).join("");
  return { terms, normalized };
}

function rollDiceCombo(parsed) {
  let total = 0;
  const groups = parsed.terms.map((term) => {
    if (term.type === "number") {
      total += term.sign * term.value;
      return { ...term };
    }
    const rolls = Array.from({ length: term.count }, () => 1 + Math.floor(Math.random() * term.sides));
    total += term.sign * rolls.reduce((sum, roll) => sum + roll, 0);
    return { ...term, rolls };
  });
  return { groups, total };
}

function formatDiceComboResult(result) {
  return result.groups.map((term, index) => {
    const prefix = index === 0 ? (term.sign < 0 ? "−" : "") : (term.sign < 0 ? " − " : " + ");
    if (term.type === "number") return `${prefix}${term.value}`;
    return `${prefix}${term.count}d${term.sides} [${term.rolls.join(", ")}]`;
  }).join("");
}

function rollQuickDice() {
  const parsed = parseDiceCombo(elements.quickDiceExpression.value);
  if (!parsed) {
    elements.quickDiceNote.textContent = "Use dice and whole-number modifiers such as 2d4 + 2, 3d6 + 1d8, or 1d100 (up to 100 dice).";
    elements.quickDiceNote.dataset.error = "true";
    elements.quickDiceExpression.focus();
    return;
  }
  elements.quickDiceNote.textContent = "Combine dice and modifiers, for example 2d4 + 2, 3d6 + 1d8, or 1d100.";
  elements.quickDiceNote.dataset.error = "false";
  elements.quickDiceExpression.value = parsed.normalized.replace(/−/g, "-");
  const label = elements.quickDiceLabel.value.trim() || "Quick Dice";
  if (physicalDice) {
    promptPhysicalTotal({ title: label, formula: parsed.normalized, messagePrefix: label });
    return;
  }
  const result = rollDiceCombo(parsed);
  notifyRoll(`${label}: ${formatDiceComboResult(result)} = ${result.total}.`);
}

function rollAttackDamage(attack, { critical = false } = {}) {
  const formula = calculatedWeaponDamageFormula(attack);
  const parsed = parseDamageExpression(formula);
  if (!parsed) {
    notify("Enter damage in dice format, such as 1d8 + 3.");
    return false;
  }
  const name = attack.name || "Attack";
  const type = attack.damageType ? ` ${attack.damageType.toLowerCase()}` : "";
  if (physicalDice) {
    const criticalNote = critical ? " (damage dice doubled; modifier added once)" : "";
    const rollFormula = damageRollFormula(parsed, { critical });
    promptPhysicalRoll({
      title: `${name}${critical ? " critical" : ""} damage`,
      instructions: `Roll ${rollFormula}${type}${criticalNote}, then enter that damage total.`,
      fields: [{ key: "primary", label: `Primary${type} damage`, formula: rollFormula }],
      onSubmit: ({ primary }) => notifyRoll(`${name}${critical ? " critical" : ""} damage: ${primary}${type} (physical ${rollFormula}).`, {
        critical: critical ? "critical-success" : "",
      }),
    });
    return true;
  }
  const result = rollDamage(formula, { critical });
  const modifier = result.modifier ? ` ${result.modifier > 0 ? "+" : "−"} ${Math.abs(result.modifier)}` : "";
  const criticalNote = critical ? " · CRITICAL — damage dice rolled twice" : "";
  notifyRoll(`${name}${critical ? " critical" : ""} damage: [${result.dice.join(", ")}]${modifier} = ${result.total}${type}${criticalNote}.`, {
    critical: critical ? "critical-success" : "",
  });
  return true;
}

function resolveChargeBacklash(attack, action) {
  if (!action.backlashEnabled) return "";
  const config = backlashConfigFor(attack, action);
  const secretForPlayer = action.backlashSecret && !isDm();
  const name = secretForPlayer ? "Backlash check" : config.backlashName || "Backlash";
  const trigger = !secretForPlayer && config.backlashTrigger ? ` (${config.backlashTrigger})` : "";
  const hasSave = Boolean(config.backlashSaveAbility);
  const damageValid = !config.backlashDamage || parseDamageExpression(config.backlashDamage);
  const customRollValid = !config.backlashRollFormula || parseDamageExpression(config.backlashRollFormula);
  if (!damageValid) return `${name}${trigger}: the DM must correct the backlash damage formula.`;
  if (!customRollValid) return `${name}${trigger}: the DM must correct the custom backlash roll formula.`;

  if (physicalDice) {
    const instructions = [];
    if (config.backlashRollFormula) instructions.push(`roll ${config.backlashRollFormula}${secretForPlayer || config.backlashAskDm ? " and ask the DM" : " on the backlash table"}`);
    if (hasSave && !secretForPlayer) instructions.push(`make a DC ${config.backlashSaveDc} ${ABILITY_LABELS[config.backlashSaveAbility]} save`);
    if (config.backlashDamage && !secretForPlayer) {
      const type = config.backlashDamageType ? ` ${config.backlashDamageType.toLowerCase()}` : "";
      const success = hasSave && config.backlashSuccessDamage === "half" ? "; halve it on a successful save" : hasSave && config.backlashSuccessDamage === "none" ? "; no damage on a successful save" : "";
      instructions.push(`roll ${config.backlashDamage}${type} self-damage${success}`);
    }
    if (!secretForPlayer && config.backlashOutcomes.length) instructions.push(`consult ${config.backlashOutcomes.length} configured result${config.backlashOutcomes.length === 1 ? "" : "s"}`);
    if (!secretForPlayer && config.backlashFailureEffect) instructions.push(`on failure: ${config.backlashFailureEffect}`);
    if (!secretForPlayer && config.backlashSuccessEffect) instructions.push(`on success: ${config.backlashSuccessEffect}`);
    return `${name}${trigger}: ${instructions.join("; ") || "resolve the configured consequence"}`;
  }

  const parts = [];
  if (config.backlashRollFormula) {
    const custom = rollDamage(config.backlashRollFormula);
    const outcome = backlashOutcomeForRoll(config.backlashOutcomes, custom.total);
    parts.push(`${config.backlashRollFormula} → ${formatDamageRoll(custom)}${outcome && !secretForPlayer ? ` · ${outcome.label}: ${outcome.description || "No description entered"}` : ""}`);
    if (secretForPlayer || config.backlashAskDm) parts.push("ask the DM");
  }
  let succeeded = false;
  let saveText = "";
  if (hasSave && !secretForPlayer) {
    const state = sheetState.savingThrows?.[config.backlashSaveAbility] || { proficiency: 0, rollMode: "normal" };
    const definition = { ability: config.backlashSaveAbility };
    const modifier = checkModifier(definition, state);
    const first = 1 + Math.floor(Math.random() * 20);
    const second = state.rollMode === "normal" ? null : 1 + Math.floor(Math.random() * 20);
    const die = state.rollMode === "advantage" ? Math.max(first, second) : state.rollMode === "disadvantage" ? Math.min(first, second) : first;
    const total = die + modifier;
    succeeded = total >= config.backlashSaveDc;
    const dice = second == null ? String(first) : `[${first}, ${second}] → ${die}`;
    saveText = `${ABILITY_LABELS[config.backlashSaveAbility]} save ${dice} ${modifier >= 0 ? "+" : "−"} ${Math.abs(modifier)} = ${total} (${succeeded ? "success" : "failure"})`;
  }
  if (saveText) parts.push(saveText);
  const damageMode = succeeded ? config.backlashSuccessDamage : "full";
  if (config.backlashDamage && damageMode !== "none" && !secretForPlayer) {
    const damage = rollDamage(config.backlashDamage);
    const total = damageMode === "half" ? Math.floor(damage.total / 2) : damage.total;
    const type = config.backlashDamageType ? ` ${config.backlashDamageType.toLowerCase()}` : "";
    parts.push(`${formatDamageRoll(damage)}${damageMode === "half" ? ` → half = ${total}` : ""}${type} self-damage`);
  }
  const consequence = succeeded ? config.backlashSuccessEffect : config.backlashFailureEffect;
  if (consequence) parts.push(consequence);
  return `${name}${trigger}: ${parts.join("; ") || "effect resolved"}`;
}

function releaseChargeAction(attack, action) {
  const cost = Math.max(1, Number(action.cost) || 1);
  if (attack.currentCharges < cost) {
    notify(`${action.name || "Charge release"} needs ${cost} charge${cost === 1 ? "" : "s"}.`);
    return;
  }
  if (action.damage && !parseDamageExpression(action.damage)) {
    notify("The DM needs to enter primary damage in dice format, such as 2d6, or leave it blank for a non-damaging release.");
    return;
  }
  const secondaryCount = action.secondaryEnabled ? Math.max(0, Number(action.secondaryCount) || 0) : 0;
  if (secondaryCount > 0 && !parseDamageExpression(action.secondaryDamage)) {
    notify("The DM needs to enter secondary damage in dice format, such as 1d6.");
    return;
  }

  if (physicalDice) {
    const damageType = action.damageType ? ` ${action.damageType.toLowerCase()}` : "";
    const instructions = action.damage ? [`roll ${action.damage}${damageType} for the main target`] : [];
    const fields = action.damage ? [{ key: "primary", label: `Primary${damageType} damage`, formula: action.damage }] : [];
    if (secondaryCount > 0) {
      const label = action.secondaryLabel || "Secondary target";
      const secondaryType = action.secondaryDamageType ? ` ${action.secondaryDamageType.toLowerCase()}` : "";
      instructions.push(`roll ${action.secondaryDamage}${secondaryType} separately for each of ${secondaryCount} ${label.toLowerCase()}${secondaryCount === 1 ? "" : "s"}`);
      for (let index = 0; index < secondaryCount; index += 1) fields.push({ key: `secondary${index}`, label: `${label} ${index + 1}${secondaryType}`, formula: action.secondaryDamage });
    }
    const backlash = resolveChargeBacklash(attack, action);
    if (backlash) instructions.push(backlash);
    if (action.notes) instructions.push(action.notes);
    if (!instructions.length) instructions.push("resolve the configured release effect");
    if (!fields.length) fields.push({ key: "resolved", label: "Resolution / result", formula: "Enter a numeric result, or 0 when none" });
    promptPhysicalRoll({
      title: action.name || "Charge release",
      instructions: `${instructions.join("; ")}. Charges are spent only after you record the result.`,
      fields,
      onSubmit: (values) => {
        attack.currentCharges -= cost;
        const results = [];
        if (action.damage) results.push(`Main ${values.primary}${damageType} damage`);
        const secondaryType = action.secondaryDamageType ? ` ${action.secondaryDamageType.toLowerCase()}` : "";
        for (let index = 0; index < secondaryCount; index += 1) results.push(`${action.secondaryLabel || "Secondary"} ${index + 1}: ${values[`secondary${index}`]}${secondaryType} damage`);
        const remaining = `${attack.currentCharges}/${attack.maxCharges} charges remain`;
        renderAttacks(); markDirty();
        notifyRoll(`${action.name || "Charge release"}: ${results.join("; ") || "effect resolved"}. ${remaining}.`, { publish: !(isDm() && action.backlashSecret) });
      },
    });
    return;
  }

  const primary = action.damage ? rollDamage(action.damage) : null;
  const secondaryRolls = [];
  for (let index = 0; index < secondaryCount; index += 1) {
    secondaryRolls.push(rollDamage(action.secondaryDamage));
  }

  attack.currentCharges -= cost;
  const damageType = action.damageType ? ` ${action.damageType.toLowerCase()}` : "";
  const results = primary ? [`Main ${formatDamageRoll(primary)}${damageType}`] : [];
  const secondaryType = action.secondaryDamageType ? ` ${action.secondaryDamageType.toLowerCase()}` : "";
  secondaryRolls.forEach((secondary, index) => results.push(`${action.secondaryLabel || "Secondary"} ${index + 1} ${formatDamageRoll(secondary)}${secondaryType}`));
  const backlash = resolveChargeBacklash(attack, action);
  if (backlash) results.push(backlash);
  if (action.notes) results.push(action.notes);
  if (!results.length) results.push("Release resolved");
  const remaining = `${attack.currentCharges}/${attack.maxCharges} charges remain`;
  renderAttacks();
  markDirty();
  notifyRoll(`${action.name || "Charge release"}: ${results.join("; ")}. ${remaining}.`, { publish: !(isDm() && action.backlashSecret) });
}

function resolveHitEffect(attack, effect, outcome = "failure") {
  const hasSave = Boolean(effect.saveAbility);
  const succeeded = hasSave && outcome === "success";
  const damageMode = succeeded ? effect.successDamage : "full";
  const parts = [];

  if (damageMode !== "none" && effect.damage) {
    if (!parseDamageExpression(effect.damage)) {
      notify("The DM needs to enter secondary damage in dice format, such as 1d4.");
      return;
    }
    const damageType = effect.damageType ? ` ${effect.damageType.toLowerCase()}` : "";
    if (physicalDice) {
      promptPhysicalRoll({
        title: `${attack.name || "Attack"} · ${effect.name || "additional effect"}`,
        instructions: `Roll ${effect.damage}${damageType}${damageMode === "half" ? " and enter the halved result" : ""}.`,
        fields: [{ key: "secondary", label: `Secondary${damageType} damage`, formula: effect.damage }],
        onSubmit: ({ secondary }) => {
          const appliedEffect = succeeded ? effect.successEffect : effect.failureEffect;
          const outcomeLabel = hasSave ? `${ABILITY_LABELS[effect.saveAbility]} save ${succeeded ? "succeeds" : "fails"}` : "On-hit effect";
          const extras = [appliedEffect ? `${appliedEffect}${effect.duration ? ` (${effect.duration})` : ""}` : "", effect.notes].filter(Boolean);
          notifyRoll(`${attack.name || "Attack"} — ${effect.name || "additional effect"}: ${outcomeLabel}; ${secondary}${damageType} damage${extras.length ? `; ${extras.join("; ")}` : ""}.`);
        },
      });
      return;
    } else {
      const damage = rollDamage(effect.damage);
      const total = damageMode === "half" ? Math.floor(damage.total / 2) : damage.total;
      const halfText = damageMode === "half" ? ` → half = ${total}` : "";
      parts.push(`${formatDamageRoll(damage)}${halfText}${damageType} damage`);
    }
  }

  const appliedEffect = succeeded ? effect.successEffect : effect.failureEffect;
  if (appliedEffect) parts.push(`${appliedEffect}${effect.duration ? ` (${effect.duration})` : ""}`);
  if (effect.notes) parts.push(effect.notes);
  if (!parts.length) parts.push(succeeded ? "no additional effect" : "effect resolved");

  const outcomeLabel = hasSave
    ? `${ABILITY_LABELS[effect.saveAbility]} save ${succeeded ? "succeeds" : "fails"}`
    : "On-hit effect";
  notifyRoll(`${attack.name || "Attack"} — ${effect.name || "additional effect"}: ${outcomeLabel}; ${parts.join("; ")}.`);
}

function renderAttacks() {
  elements.attacksList.replaceChildren();
  const attacks = sheetState?.attacks || [];
  elements.attacksEmpty.hidden = attacks.length > 0;

  attacks.forEach((attack, index) => {
    if (attack.attackMode !== "custom") attack.attackBonus = calculatedAttackBonus(attack);
    const row = document.createElement("article");
    row.className = "attack-row";
    const fields = document.createElement("div");
    fields.className = "attack-fields";
    fields.append(
      createAttackField("Weapon / attack", attack.name, "Battleaxe", index, "name"),
      createAttackBonusField(attack, index),
      createAttackField("Damage", attack.damage, "1d8 + 3", index, "damage"),
      createAttackField("Type", attack.damageType, "Slashing", index, "damageType"),
      createAttackField("Range", attack.range, "5 ft", index, "range"),
      createAttackTextarea("Notes / properties", attack.notes, "Simple weapon · Versatile 1d10 · special rules…", index, "notes"),
    );

    if (canEditCharacterBuild()) {
      const calculation = document.createElement("div");
      calculation.className = "attack-calculation";
      const modeLabel = document.createElement("label");
      modeLabel.append(document.createTextNode("Attack calculation"));
      const mode = document.createElement("select");
      mode.dataset.dmOnly = "";
      for (const [value, label] of [
        ["melee", "Melee · Strength"], ["ranged", "Ranged · Dexterity"],
        ["finesse", "Finesse · Best STR/DEX"], ["spell", "Class spell attack"],
        ["custom", "Custom / manual total"],
      ]) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        mode.append(option);
      }
      mode.value = attack.attackMode;
      mode.addEventListener("change", () => {
        const previous = calculatedAttackBonus(attack);
        attack.attackMode = mode.value;
        if (attack.attackMode === "custom") attack.attackBonus = previous;
        renderAttacks();
        markDirty();
      });
      modeLabel.append(mode);

      const proficientLabel = document.createElement("label");
      proficientLabel.className = "attack-proficiency-toggle";
      const proficient = document.createElement("input");
      proficient.type = "checkbox";
      proficient.checked = attack.attackProficient;
      proficient.dataset.dmOnly = "";
      proficient.dataset.calculationDisabled = String(attack.attackMode === "custom");
      proficient.disabled = attack.attackMode === "custom";
      const proficientText = document.createElement("span");
      proficientText.textContent = "Add proficiency bonus";
      proficientLabel.append(proficient, proficientText);
      proficient.addEventListener("change", () => {
        attack.attackProficient = proficient.checked;
        renderAttacks();
        markDirty();
      });

      const extraLabel = document.createElement("label");
      extraLabel.append(document.createTextNode("Extra DM bonus"));
      const extra = document.createElement("input");
      extra.type = "number";
      extra.inputMode = "numeric";
      extra.value = attack.attackExtraBonus;
      extra.dataset.dmOnly = "";
      extra.dataset.calculationDisabled = String(attack.attackMode === "custom");
      extra.disabled = attack.attackMode === "custom";
      extra.addEventListener("change", () => {
        attack.attackExtraBonus = Number(extra.value) || 0;
        renderAttacks();
        markDirty();
      });
      extraLabel.append(extra);

      const formula = document.createElement("output");
      formula.textContent = `${attackBonusFormula(attack)} = ${signedNumber(calculatedAttackBonus(attack))}`;
      const damageModeLabel = document.createElement("label");
      damageModeLabel.append(document.createTextNode("Damage modifier"));
      const damageMode = document.createElement("select");
      damageMode.dataset.dmOnly = "";
      for (const [value, label] of [
        ["auto", "Match attack (normal)"], ["strength", "Strength"], ["dexterity", "Dexterity"],
        ["spell", "Spellcasting ability"], ["none", "None / already typed"],
      ]) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        damageMode.append(option);
      }
      damageMode.value = attack.damageAbilityMode;
      damageMode.addEventListener("change", () => {
        attack.damageAbilityMode = damageMode.value;
        renderAttacks();
        markDirty();
      });
      damageModeLabel.append(damageMode);

      const damageExtraLabel = document.createElement("label");
      damageExtraLabel.append(document.createTextNode("Extra damage bonus"));
      const damageExtra = document.createElement("input");
      damageExtra.type = "number";
      damageExtra.inputMode = "numeric";
      damageExtra.value = attack.damageExtraBonus;
      damageExtra.dataset.dmOnly = "";
      damageExtra.addEventListener("change", () => {
        attack.damageExtraBonus = Number(damageExtra.value) || 0;
        renderAttacks();
        markDirty();
      });
      damageExtraLabel.append(damageExtra);

      const damageFormula = document.createElement("output");
      damageFormula.textContent = `Damage roll: ${calculatedWeaponDamageFormula(attack) || "enter dice"}`;
      calculation.append(modeLabel, proficientLabel, extraLabel, formula, damageModeLabel, damageExtraLabel, damageFormula);
      fields.append(calculation);

      const chargeBuilder = document.createElement("div");
      chargeBuilder.className = "attack-charge-builder";
      const toggle = document.createElement("label");
      toggle.className = "attack-charge-toggle";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = attack.usesCharges;
      checkbox.dataset.dmOnly = "";
      const toggleText = document.createElement("span");
      toggleText.textContent = "Track charges for this weapon";
      toggle.append(checkbox, toggleText);
      chargeBuilder.append(toggle);

      checkbox.addEventListener("change", () => {
        attack.usesCharges = checkbox.checked;
        if (attack.usesCharges && attack.maxCharges < 1) {
          attack.maxCharges = 1;
          attack.currentCharges = 1;
        }
        renderAttacks();
        markDirty();
        notify(attack.usesCharges ? "Charge tracking enabled." : "Charge tracking hidden for this weapon.");
      });

      if (attack.usesCharges) {
        const configuration = document.createElement("div");
        configuration.className = "attack-charge-configuration";

        const maximumLabel = document.createElement("label");
        maximumLabel.append(document.createTextNode("Maximum charges"));
        const maximum = document.createElement("input");
        maximum.type = "number";
        maximum.min = "1";
        maximum.inputMode = "numeric";
        maximum.value = String(Math.max(1, attack.maxCharges));
        maximum.dataset.dmOnly = "";
        maximum.addEventListener("change", () => {
          attack.maxCharges = Math.max(1, Math.floor(Number(maximum.value) || 1));
          attack.currentCharges = Math.min(attack.maxCharges, Math.max(0, attack.currentCharges));
          renderAttacks();
          markDirty();
        });
        maximumLabel.append(maximum);

        const rechargeLabel = document.createElement("label");
        rechargeLabel.append(document.createTextNode("Automatic recharge"));
        const recharge = document.createElement("select");
        recharge.dataset.dmOnly = "";
        for (const [value, label] of [["manual", "Manual only"], ["shortRest", "Refill on short rest"], ["longRest", "Refill on long rest"]]) {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          recharge.append(option);
        }
        recharge.value = attack.recharge;
        recharge.addEventListener("change", () => {
          attack.recharge = recharge.value;
          renderAttacks();
          markDirty();
        });
        rechargeLabel.append(recharge);

        const ruleLabel = document.createElement("label");
        ruleLabel.className = "attack-charge-rule";
        ruleLabel.append(document.createTextNode("Recharge rule / special effect"));
        const rule = document.createElement("textarea");
        rule.value = attack.rechargeNotes;
        rule.placeholder = "Regains 1d3 charges at dawn. Add longer charge rules or reminders here.";
        rule.rows = 3;
        rule.wrap = "soft";
        rule.dataset.dmOnly = "";
        rule.addEventListener("input", () => {
          attack.rechargeNotes = rule.value;
          markDirty();
        });
        ruleLabel.append(rule);

        const onHitLabel = document.createElement("label");
        onHitLabel.className = "attack-charge-on-hit";
        const onHit = document.createElement("input");
        onHit.type = "checkbox";
        onHit.checked = attack.gainChargeOnHit;
        onHit.dataset.dmOnly = "";
        const onHitText = document.createElement("span");
        onHitText.textContent = "Show a Confirm hit button that gains 1 charge";
        onHitLabel.append(onHit, onHitText);
        onHit.addEventListener("change", () => {
          attack.gainChargeOnHit = onHit.checked;
          renderAttacks();
          markDirty();
        });

        configuration.append(maximumLabel, rechargeLabel, ruleLabel, onHitLabel);
        chargeBuilder.append(configuration);

        const actionBuilder = document.createElement("section");
        actionBuilder.className = "charge-action-builder";
        const actionHeading = document.createElement("div");
        actionHeading.className = "charge-action-builder-heading";
        const actionTitle = document.createElement("h4");
        actionTitle.textContent = "Charge releases";
        const addAction = document.createElement("button");
        addAction.type = "button";
        addAction.className = "button button--secondary";
        addAction.dataset.dmOnly = "";
        addAction.textContent = "Add release action";
        addAction.addEventListener("click", () => {
          attack.chargeActions.push({
            id: makeEntryId(),
            name: "Charge Release", cost: 1, damage: "1d6", damageType: attack.damageType || "",
            secondaryEnabled: false, secondaryLabel: "Secondary target", secondaryCount: 0,
            secondaryDamage: "", secondaryDamageType: attack.damageType || "",
            backlashEnabled: false, backlashSecret: false, backlashName: "Backlash", backlashTrigger: "When this release is used",
            backlashRollFormula: "", backlashAskDm: false, backlashOutcomes: [],
            backlashSaveAbility: "", backlashSaveDc: 10, backlashDamage: "", backlashDamageType: "",
            backlashSuccessDamage: "none", backlashFailureEffect: "", backlashSuccessEffect: "", notes: "",
          });
          renderAttacks();
          markDirty();
          const actionIndex = attack.chargeActions.length - 1;
          elements.attacksList.querySelector(`[data-charge-attack-index="${index}"][data-charge-action-index="${actionIndex}"][data-charge-action-key="name"]`)?.focus();
        });
        actionHeading.append(actionTitle, addAction);
        actionBuilder.append(actionHeading);

        const actionEditors = document.createElement("div");
        actionEditors.className = "charge-action-editors";
        attack.chargeActions.forEach((action, actionIndex) => {
          const editor = document.createElement("article");
          editor.className = "charge-action-editor";
          const makeActionInput = (labelText, key, placeholder, type = "text", minimum = "", multiline = false) => {
            const label = document.createElement("label");
            label.className = `charge-action-field charge-action-field--${key}`;
            label.append(document.createTextNode(labelText));
            const input = document.createElement(multiline ? "textarea" : "input");
            if (!multiline) input.type = type;
            input.value = action[key] ?? "";
            input.placeholder = placeholder;
            input.dataset.dmOnly = "";
            input.dataset.chargeAttackIndex = String(index);
            input.dataset.chargeActionIndex = String(actionIndex);
            input.dataset.chargeActionKey = key;
            if (multiline) { input.rows = 3; input.wrap = "soft"; }
            if (type === "number") { input.min = minimum; input.inputMode = "numeric"; }
            input.addEventListener("input", () => {
              action[key] = type === "number" ? Math.max(Number(minimum) || 0, Math.floor(Number(input.value) || 0)) : input.value;
              markDirty();
            });
            input.addEventListener("change", renderAttacks);
            label.append(input);
            return label;
          };
          editor.append(
            makeActionInput("Release name", "name", "Two-charge release"),
            makeActionInput("Charge cost", "cost", "2", "number", "1"),
            makeActionInput("Primary damage (optional)", "damage", "2d6"),
            makeActionInput("Damage type", "damageType", "Lightning"),
            makeActionInput("Wrapped release notes", "notes", "Targets, range, limitations, or narrative effects.", "text", "", true),
          );

          const secondaryToggle = document.createElement("label");
          secondaryToggle.className = "charge-action-toggle charge-action-field--wide";
          const secondaryCheckbox = document.createElement("input");
          secondaryCheckbox.type = "checkbox";
          secondaryCheckbox.checked = action.secondaryEnabled;
          secondaryCheckbox.dataset.dmOnly = "";
          secondaryCheckbox.addEventListener("change", () => {
            action.secondaryEnabled = secondaryCheckbox.checked;
            if (action.secondaryEnabled && action.secondaryCount < 1) action.secondaryCount = 1;
            renderAttacks(); markDirty();
          });
          secondaryToggle.append(secondaryCheckbox, document.createTextNode(" Add secondary targets, arcs, bursts, or bonus damage"));
          editor.append(secondaryToggle);
          if (action.secondaryEnabled) {
            editor.append(
              makeActionInput("Secondary label", "secondaryLabel", "Arc, nearby target, burst"),
              makeActionInput("Number affected", "secondaryCount", "1", "number", "0"),
              makeActionInput("Damage each", "secondaryDamage", "1d6"),
              makeActionInput("Damage type", "secondaryDamageType", action.damageType || "Lightning"),
            );
          }

          const backlashDetails = document.createElement("details");
          backlashDetails.className = "charge-backlash charge-action-field--wide";
          backlashDetails.open = action.backlashEnabled;
          const backlashSummary = document.createElement("summary");
          const backlashConfig = backlashConfigFor(attack, action);
          backlashSummary.textContent = action.backlashEnabled
            ? `${action.backlashSecret ? "DM-only backlash" : "Backlash enabled"} · ${backlashConfig.backlashName || "Backlash"}`
            : "Optional backlash or risk";
          const backlashToggle = document.createElement("label");
          backlashToggle.className = "charge-action-toggle";
          const backlashCheckbox = document.createElement("input");
          backlashCheckbox.type = "checkbox";
          backlashCheckbox.checked = action.backlashEnabled;
          backlashCheckbox.dataset.dmOnly = "";
          backlashCheckbox.addEventListener("change", () => { action.backlashEnabled = backlashCheckbox.checked; renderAttacks(); markDirty(); });
          backlashToggle.append(backlashCheckbox, document.createTextNode(" This release can cause backlash"));
          const backlashFields = document.createElement("div");
          backlashFields.className = "charge-backlash-fields";
          if (action.backlashEnabled) {
            const updateBacklash = (key, value, { rerender = false } = {}) => {
              backlashConfig[key] = value;
              if (action.backlashSecret) {
                if (key === "backlashRollFormula" || key === "backlashAskDm") { action[key] = value; markDirty(); }
                queueWeaponBacklashSecretSave(attack, action);
              } else markDirty();
              if (rerender) renderAttacks();
            };
            const makeBacklashInput = (labelText, key, placeholder, type = "text", minimum = "", multiline = false) => {
              const label = document.createElement("label");
              label.className = `charge-action-field charge-action-field--${key}`;
              label.append(document.createTextNode(labelText));
              const input = document.createElement(multiline ? "textarea" : "input");
              if (!multiline) input.type = type;
              input.value = backlashConfig[key] ?? "";
              input.placeholder = placeholder;
              input.dataset.dmOnly = "";
              if (multiline) { input.rows = 3; input.wrap = "soft"; }
              if (type === "number") { input.min = minimum; input.inputMode = "numeric"; }
              input.addEventListener("input", () => updateBacklash(key, type === "number" ? Math.max(Number(minimum) || 0, Math.floor(Number(input.value) || 0)) : input.value));
              label.append(input);
              return label;
            };

            const secrecy = document.createElement("label");
            secrecy.className = "charge-action-toggle charge-action-field--wide charge-backlash-secret-toggle";
            const secretCheckbox = document.createElement("input"); secretCheckbox.type = "checkbox"; secretCheckbox.checked = action.backlashSecret; secretCheckbox.dataset.dmOnly = "";
            secretCheckbox.addEventListener("change", async () => {
              if (secretCheckbox.checked) {
                action.backlashSecret = true;
                weaponBacklashSecrets.set(weaponBacklashSecretKey(attack.id, action.id), normalizeBacklashConfig(action));
                action.backlashName = "Backlash"; action.backlashTrigger = ""; action.backlashSaveAbility = ""; action.backlashSaveDc = 10;
                action.backlashDamage = ""; action.backlashDamageType = ""; action.backlashFailureEffect = ""; action.backlashSuccessEffect = ""; action.backlashOutcomes = [];
                queueWeaponBacklashSecretSave(attack, action);
              } else {
                Object.assign(action, normalizeBacklashConfig(weaponBacklashSecrets.get(weaponBacklashSecretKey(attack.id, action.id)) || action));
                action.backlashSecret = false;
                await removeWeaponBacklashSecret(attack, action);
              }
              markDirty(); renderAttacks();
            });
            secrecy.append(secretCheckbox, document.createTextNode(" Keep the backlash details and result table visible only to the DM"));

            const saveLabel = document.createElement("label");
            saveLabel.className = "charge-action-field charge-action-field--backlashSaveAbility";
            saveLabel.textContent = "Saving throw";
            const save = document.createElement("select");
            save.dataset.dmOnly = "";
            save.innerHTML = '<option value="">No save</option>';
            Object.entries(ABILITY_LABELS).forEach(([value, labelText]) => { const option = document.createElement("option"); option.value = value; option.textContent = labelText; save.append(option); });
            save.value = backlashConfig.backlashSaveAbility;
            save.addEventListener("change", () => updateBacklash("backlashSaveAbility", save.value, { rerender: true }));
            saveLabel.append(save);

            const successLabel = document.createElement("label");
            successLabel.className = "charge-action-field charge-action-field--backlashSuccessDamage";
            successLabel.textContent = "Damage on save";
            const success = document.createElement("select");
            success.dataset.dmOnly = "";
            success.innerHTML = '<option value="none">None</option><option value="half">Half</option><option value="full">Full</option>';
            success.value = backlashConfig.backlashSuccessDamage;
            success.addEventListener("change", () => updateBacklash("backlashSuccessDamage", success.value));
            successLabel.append(success);

            const askDm = document.createElement("label");
            askDm.className = "charge-action-toggle charge-action-field--wide";
            const askDmCheckbox = document.createElement("input"); askDmCheckbox.type = "checkbox"; askDmCheckbox.checked = backlashConfig.backlashAskDm; askDmCheckbox.dataset.dmOnly = "";
            askDmCheckbox.addEventListener("change", () => updateBacklash("backlashAskDm", askDmCheckbox.checked));
            askDm.append(askDmCheckbox, document.createTextNode(" After rolling, tell the player to ask the DM"));

            backlashFields.append(
              secrecy,
              makeBacklashInput("Backlash name", "backlashName", "Crossing the Streams"),
              makeBacklashInput("Trigger", "backlashTrigger", "When the three-charge release is used"),
              makeBacklashInput("Custom roll (optional)", "backlashRollFormula", "1d6"),
              askDm,
              saveLabel,
              makeBacklashInput("Save DC", "backlashSaveDc", "15", "number", "1"),
              makeBacklashInput("Self-damage", "backlashDamage", "2d6"),
              makeBacklashInput("Damage type", "backlashDamageType", "Lightning"),
              successLabel,
              makeBacklashInput("Failure consequence", "backlashFailureEffect", "Stunned until the end of your next turn", "text", "", true),
              makeBacklashInput("Success consequence", "backlashSuccessEffect", "You keep control", "text", "", true),
            );

            const table = document.createElement("section");
            table.className = "backlash-outcome-builder charge-action-field--wide";
            const tableHeading = document.createElement("div"); tableHeading.className = "backlash-outcome-heading";
            const tableTitle = document.createElement("strong"); tableTitle.textContent = "Custom backlash results";
            const addOutcome = document.createElement("button"); addOutcome.type = "button"; addOutcome.className = "button button--secondary"; addOutcome.dataset.dmOnly = ""; addOutcome.textContent = "Add result";
            addOutcome.addEventListener("click", () => {
              backlashConfig.backlashOutcomes.push(normalizeBacklashOutcome({ match: backlashConfig.backlashOutcomes.length + 1, label: "New result" }, backlashConfig.backlashOutcomes.length));
              if (action.backlashSecret) queueWeaponBacklashSecretSave(attack, action); else markDirty();
              renderAttacks();
            });
            tableHeading.append(tableTitle, addOutcome); table.append(tableHeading);
            const outcomeList = document.createElement("div"); outcomeList.className = "backlash-outcome-list";
            backlashConfig.backlashOutcomes.forEach((outcome, outcomeIndex) => {
              const row = document.createElement("article"); row.className = "backlash-outcome-row";
              for (const [labelText, key, placeholder] of [["Roll / range", "match", "1 or 2-3"], ["Name", "label", "Sparks"], ["Effect", "description", "Describe what happens"]]) {
                const label = document.createElement("label"); label.append(document.createTextNode(labelText));
                const input = key === "description" ? document.createElement("textarea") : document.createElement("input");
                input.value = outcome[key] || ""; input.placeholder = placeholder; input.dataset.dmOnly = "";
                if (key === "description") { input.rows = 2; input.wrap = "soft"; }
                input.addEventListener("input", () => { outcome[key] = input.value; if (action.backlashSecret) queueWeaponBacklashSecretSave(attack, action); else markDirty(); });
                label.append(input); row.append(label);
              }
              const remove = document.createElement("button"); remove.type = "button"; remove.className = "charge-action-remove"; remove.dataset.dmOnly = ""; remove.textContent = "×"; remove.setAttribute("aria-label", `Remove backlash result ${outcomeIndex + 1}`);
              remove.addEventListener("click", () => { backlashConfig.backlashOutcomes.splice(outcomeIndex, 1); if (action.backlashSecret) queueWeaponBacklashSecretSave(attack, action); else markDirty(); renderAttacks(); });
              row.append(remove); outcomeList.append(row);
            });
            if (!backlashConfig.backlashOutcomes.length) outcomeList.append(Object.assign(document.createElement("small"), { textContent: "No result rows yet. A roll can still simply tell the player to ask the DM." }));
            table.append(outcomeList); backlashFields.append(table);
          }
          backlashDetails.append(backlashSummary, backlashToggle, backlashFields);
          editor.append(backlashDetails);

          const removeAction = document.createElement("button");
          removeAction.type = "button";
          removeAction.className = "charge-action-remove";
          removeAction.dataset.dmOnly = "";
          removeAction.textContent = "×";
          removeAction.setAttribute("aria-label", `Remove ${action.name || "charge release"}`);
          removeAction.addEventListener("click", () => { if (action.backlashSecret) void removeWeaponBacklashSecret(attack, action); attack.chargeActions.splice(actionIndex, 1); renderAttacks(); markDirty(); });
          editor.append(removeAction);
          actionEditors.append(editor);
        });
        actionBuilder.append(actionEditors);
        chargeBuilder.append(actionBuilder);
      }

      fields.append(chargeBuilder);

      const effectBuilder = document.createElement("details");
      effectBuilder.className = "hit-effect-builder";
      effectBuilder.open = attack.hitEffects.length > 0;
      const effectSummary = document.createElement("summary");
      effectSummary.textContent = `Optional on-hit effects${attack.hitEffects.length ? ` (${attack.hitEffects.length})` : ""}`;
      effectBuilder.append(effectSummary);
      const effectContent = document.createElement("div");
      effectContent.className = "hit-effect-builder-content";
      const effectHeading = document.createElement("div");
      effectHeading.className = "hit-effect-builder-heading";
      const effectHelp = document.createElement("p");
      effectHelp.textContent = "Add secondary damage, a target save, conditions, or other consequences of a hit.";
      const addEffect = document.createElement("button");
      addEffect.type = "button";
      addEffect.className = "button button--secondary";
      addEffect.dataset.dmOnly = "";
      addEffect.textContent = "Add on-hit effect";
      addEffect.addEventListener("click", () => {
        attack.hitEffects.push({
          name: "On-hit effect", saveAbility: "", saveDc: 10, damage: "", damageType: "",
          successDamage: "none", failureEffect: "", successEffect: "", duration: "", notes: "",
        });
        renderAttacks();
        markDirty();
        const effectIndex = attack.hitEffects.length - 1;
        elements.attacksList.querySelector(`[data-effect-attack-index="${index}"][data-effect-index="${effectIndex}"][data-effect-key="name"]`)?.focus();
      });
      effectHeading.append(effectHelp, addEffect);
      effectContent.append(effectHeading);

      const effectEditors = document.createElement("div");
      effectEditors.className = "hit-effect-editors";
      attack.hitEffects.forEach((effect, effectIndex) => {
        const editor = document.createElement("article");
        editor.className = "hit-effect-editor";
        const makeEffectInput = (labelText, key, placeholder, type = "text", minimum = "") => {
          const label = document.createElement("label");
          label.className = `hit-effect-field hit-effect-field--${key}`;
          label.append(document.createTextNode(labelText));
          const input = document.createElement("input");
          input.type = type;
          input.value = effect[key] ?? "";
          input.placeholder = placeholder;
          input.dataset.dmOnly = "";
          input.dataset.effectAttackIndex = String(index);
          input.dataset.effectIndex = String(effectIndex);
          input.dataset.effectKey = key;
          if (type === "number") {
            input.min = minimum;
            input.inputMode = "numeric";
          }
          input.addEventListener("input", () => {
            effect[key] = type === "number" ? Math.max(Number(minimum) || 0, Math.floor(Number(input.value) || 0)) : input.value;
            markDirty();
          });
          input.addEventListener("change", renderAttacks);
          label.append(input);
          return label;
        };
        const makeEffectSelect = (labelText, key, options, disabled = false) => {
          const label = document.createElement("label");
          label.className = `hit-effect-field hit-effect-field--${key}`;
          label.append(document.createTextNode(labelText));
          const select = document.createElement("select");
          select.dataset.dmOnly = "";
          select.dataset.calculationDisabled = String(disabled);
          select.disabled = disabled;
          for (const [value, optionLabel] of options) {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = optionLabel;
            select.append(option);
          }
          select.value = effect[key];
          select.addEventListener("change", () => {
            effect[key] = select.value;
            renderAttacks();
            markDirty();
          });
          label.append(select);
          return label;
        };
        editor.append(
          makeEffectInput("Effect name", "name", "Poisoning strike"),
          makeEffectSelect("Target saving throw", "saveAbility", [["", "No save"], ...Object.entries(ABILITY_LABELS).map(([key, label]) => [key, `${label} save`])]),
          makeEffectInput("Save DC", "saveDc", "13", "number", "1"),
          makeEffectInput("Secondary damage", "damage", "1d4"),
          makeEffectInput("Damage type", "damageType", "Poison"),
          makeEffectSelect("On successful save", "successDamage", [["none", "No secondary damage"], ["half", "Half secondary damage"], ["full", "Full secondary damage"]], !effect.saveAbility),
          makeEffectInput("On failed save / application", "failureEffect", "Poisoned"),
          makeEffectInput("On successful save", "successEffect", "Target resists the poison"),
          makeEffectInput("Duration", "duration", "Until the end of its next turn"),
          makeEffectInput("Additional notes", "notes", "Repeat the save at the end of each turn"),
        );
        const removeEffect = document.createElement("button");
        removeEffect.type = "button";
        removeEffect.className = "hit-effect-remove";
        removeEffect.dataset.dmOnly = "";
        removeEffect.textContent = "×";
        removeEffect.setAttribute("aria-label", `Remove ${effect.name || "on-hit effect"}`);
        removeEffect.addEventListener("click", () => {
          attack.hitEffects.splice(effectIndex, 1);
          renderAttacks();
          markDirty();
        });
        editor.append(removeEffect);
        effectEditors.append(editor);
      });
      effectContent.append(effectEditors);
      effectBuilder.append(effectContent);
      fields.append(effectBuilder);
    }

    let chargePanel;
    let chargeReleaseList;
    if (attack.usesCharges) {
      const maximum = Math.max(1, Number(attack.maxCharges) || 1);
      const current = Math.min(maximum, Math.max(0, Number(attack.currentCharges) || 0));
      attack.maxCharges = maximum;
      attack.currentCharges = current;
      chargePanel = document.createElement("div");
      chargePanel.className = "attack-charge-panel";

      const chargeStatus = document.createElement("div");
      chargeStatus.className = "attack-charge-status";
      const label = document.createElement("span");
      label.textContent = "Charges";
      const value = document.createElement("strong");
      value.textContent = `${current} / ${maximum}`;
      const track = document.createElement("span");
      track.className = "attack-charge-track";
      const fill = document.createElement("span");
      fill.style.width = `${maximum ? (current / maximum) * 100 : 0}%`;
      track.append(fill);
      chargeStatus.append(label, value, track);

      const chargeRule = document.createElement("p");
      chargeRule.textContent = attack.rechargeNotes || (attack.recharge === "longRest" ? "Refills on a long rest." : attack.recharge === "shortRest" ? "Refills on a short or long rest." : "Recharges manually.");

      const chargeActions = document.createElement("div");
      chargeActions.className = "attack-charge-actions";
      const spend = document.createElement("button");
      spend.type = "button";
      spend.className = "button button--charge-use";
      spend.textContent = "Use charge";
      spend.disabled = current <= 0;
      spend.addEventListener("click", () => {
        if (attack.currentCharges <= 0) return;
        attack.currentCharges -= 1;
        renderAttacks();
        markDirty();
        notify(`${attack.name || "Weapon"}: ${attack.currentCharges} of ${attack.maxCharges} charges remain.`);
      });
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "button button--charge-restore";
      restore.textContent = "Restore charge";
      restore.disabled = current >= maximum;
      restore.addEventListener("click", () => {
        if (attack.currentCharges >= attack.maxCharges) return;
        attack.currentCharges += 1;
        renderAttacks();
        markDirty();
        notify(`${attack.name || "Weapon"}: ${attack.currentCharges} of ${attack.maxCharges} charges available.`);
      });
      chargeActions.append(spend, restore);
      chargePanel.append(chargeStatus, chargeRule, chargeActions);

      if (attack.chargeActions.length) {
        chargeReleaseList = document.createElement("section");
        chargeReleaseList.className = "charge-release-list";
        const releaseHeading = document.createElement("h4");
        releaseHeading.textContent = "Charged attacks";
        chargeReleaseList.append(releaseHeading);
        for (const action of attack.chargeActions) {
          const cost = Math.max(1, Number(action.cost) || 1);
          const release = document.createElement("article");
          release.className = "charge-release";
          const identity = document.createElement("div");
          identity.className = "charge-release-identity";
          const name = document.createElement("strong");
          name.textContent = action.name || "Charge Release";
          const costLabel = document.createElement("span");
          costLabel.textContent = `${cost} charge${cost === 1 ? "" : "s"}`;
          identity.append(name, costLabel);

          const mechanics = document.createElement("div");
          mechanics.className = "charge-release-mechanics";
          const primary = document.createElement("span");
          primary.textContent = action.damage ? `${action.damage}${action.damageType ? ` ${action.damageType}` : ""}` : "Non-damaging release";
          mechanics.append(primary);
          if (action.secondaryEnabled && action.secondaryCount > 0) {
            const secondary = document.createElement("span");
            secondary.textContent = `${action.secondaryCount} ${String(action.secondaryLabel || "secondary target").toLowerCase()}${action.secondaryCount === 1 ? "" : "s"} × ${action.secondaryDamage || "damage not set"}${action.secondaryDamageType ? ` ${action.secondaryDamageType}` : ""}`;
            mechanics.append(secondary);
          }
          if (action.backlashEnabled && (!action.backlashSecret || isDm())) {
            const backlashConfig = backlashConfigFor(attack, action);
            const backlash = document.createElement("span");
            backlash.className = "charge-release-backlash";
            backlash.textContent = `⚠ ${backlashConfig.backlashName || "Backlash"}${backlashConfig.backlashRollFormula ? ` · ${backlashConfig.backlashRollFormula} table` : ""}${backlashConfig.backlashSaveAbility ? ` · DC ${backlashConfig.backlashSaveDc} ${ABILITY_LABELS[backlashConfig.backlashSaveAbility]}` : ""}${action.backlashSecret ? " · DM only" : ""}`;
            mechanics.append(backlash);
          }
          if (action.notes) {
            const notes = document.createElement("small");
            notes.textContent = action.notes;
            mechanics.append(notes);
          }

          const releaseButton = document.createElement("button");
          releaseButton.type = "button";
          releaseButton.className = "button button--charge-release";
          releaseButton.textContent = "Release";
          releaseButton.disabled = current < cost;
          releaseButton.addEventListener("click", () => releaseChargeAction(attack, action));
          release.append(identity, mechanics, releaseButton);
          chargeReleaseList.append(release);
        }
      }
    }

    let hitEffectList;
    if (attack.hitEffects.length) {
      hitEffectList = document.createElement("section");
      hitEffectList.className = "hit-effect-list";
      const effectHeading = document.createElement("h4");
      effectHeading.textContent = "On-hit effects";
      hitEffectList.append(effectHeading);
      for (const effect of attack.hitEffects) {
        const card = document.createElement("article");
        card.className = "hit-effect-card";
        const identity = document.createElement("div");
        identity.className = "hit-effect-identity";
        const name = document.createElement("strong");
        name.textContent = effect.name || "Additional effect";
        const requirement = document.createElement("span");
        requirement.textContent = effect.saveAbility
          ? `DC ${effect.saveDc} ${ABILITY_LABELS[effect.saveAbility]} save`
          : "No saving throw";
        identity.append(name, requirement);

        const outcomes = document.createElement("div");
        outcomes.className = "hit-effect-outcomes";
        if (effect.damage) {
          const secondary = document.createElement("span");
          secondary.textContent = `Secondary: ${effect.damage}${effect.damageType ? ` ${effect.damageType}` : ""}`;
          outcomes.append(secondary);
        }
        const failure = document.createElement("p");
        const failureParts = [effect.failureEffect, effect.duration].filter(Boolean).join(" · ");
        failure.textContent = `Failure${failureParts ? `: ${failureParts}` : ": full secondary effect"}`;
        outcomes.append(failure);
        if (effect.saveAbility) {
          const success = document.createElement("p");
          const successDamage = effect.successDamage === "half"
            ? "half secondary damage"
            : effect.successDamage === "full"
              ? "full secondary damage"
              : "no secondary damage";
          success.textContent = `Success: ${[successDamage, effect.successEffect].filter(Boolean).join(" · ")}`;
          outcomes.append(success);
        }
        if (effect.notes) {
          const notes = document.createElement("small");
          notes.textContent = effect.notes;
          outcomes.append(notes);
        }

        const effectActions = document.createElement("div");
        effectActions.className = "hit-effect-actions";
        if (effect.saveAbility) {
          const failed = document.createElement("button");
          failed.type = "button";
          failed.className = "button button--save-failed";
          failed.textContent = "Failed save";
          failed.addEventListener("click", () => resolveHitEffect(attack, effect, "failure"));
          const passed = document.createElement("button");
          passed.type = "button";
          passed.className = "button button--save-passed";
          passed.textContent = "Passed save";
          passed.addEventListener("click", () => resolveHitEffect(attack, effect, "success"));
          effectActions.append(failed, passed);
        } else {
          const apply = document.createElement("button");
          apply.type = "button";
          apply.className = "button button--apply-effect";
          apply.textContent = "Apply effect";
          apply.addEventListener("click", () => resolveHitEffect(attack, effect, "failure"));
          effectActions.append(apply);
        }

        card.append(identity, outcomes, effectActions);
        hitEffectList.append(card);
      }
    }

    const actions = document.createElement("div");
    actions.className = "attack-actions";
    const attackButton = document.createElement("button");
    attackButton.type = "button";
    attackButton.className = "button button--attack-roll";
    attackButton.textContent = "Attack";
    attackButton.addEventListener("click", () => {
      const bonus = calculatedAttackBonus(attack);
      if (physicalDice) {
        promptPhysicalRoll({
          title: `${attack.name || "Attack"} attack`,
          instructions: `Roll 1d20. The portal applies ${signedNumber(bonus)} and primes critical damage on a natural 20.`,
          fields: [{ key: "natural", label: "Natural d20", formula: "1d20", min: 1, max: 20 }],
          onSubmit: ({ natural }) => {
            const total = natural + bonus;
            if (natural === 20) {
              pendingCriticalAttacks.add(attack);
              damageButton.textContent = `Critical damage · ${calculatedWeaponDamageFormula(attack)}`;
              damageButton.classList.add("is-critical-ready");
              notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total} · NATURAL 20 — CRITICAL HIT!`, { critical: "critical-success" });
            } else if (natural === 1) {
              pendingCriticalAttacks.delete(attack);
              notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total} · NATURAL 1 — automatic miss.`, { critical: "critical-failure" });
            } else {
              pendingCriticalAttacks.delete(attack);
              notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total}.`);
            }
          },
        });
        return;
      }
      const natural = 1 + Math.floor(Math.random() * 20);
      const total = natural + bonus;
      if (natural === 20) {
        pendingCriticalAttacks.add(attack);
        damageButton.textContent = `Critical damage · ${calculatedWeaponDamageFormula(attack)}`;
        damageButton.classList.add("is-critical-ready");
        notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total} · NATURAL 20 — CRITICAL HIT! Damage dice are primed to roll twice.`, { critical: "critical-success" });
        return;
      }
      pendingCriticalAttacks.delete(attack);
      damageButton.textContent = `Damage · ${calculatedWeaponDamageFormula(attack)}`;
      damageButton.classList.remove("is-critical-ready");
      if (natural === 1) {
        notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total} · NATURAL 1 — automatic miss.`, { critical: "critical-failure" });
        return;
      }
      notifyRoll(`${attack.name || "Attack"}: ${natural} ${bonus >= 0 ? "+" : "−"} ${Math.abs(bonus)} = ${total}.`);
    });

    const confirmHitButton = document.createElement("button");
    confirmHitButton.type = "button";
    confirmHitButton.className = "button button--confirm-hit";
    confirmHitButton.textContent = "Confirm hit +1";
    confirmHitButton.hidden = !(attack.usesCharges && attack.gainChargeOnHit);
    confirmHitButton.disabled = attack.currentCharges >= attack.maxCharges;
    confirmHitButton.addEventListener("click", () => {
      if (!attack.usesCharges || !attack.gainChargeOnHit || attack.currentCharges >= attack.maxCharges) {
        notify(`${attack.name || "Weapon"} is already at maximum charges.`);
        return;
      }
      attack.currentCharges += 1;
      renderAttacks();
      markDirty();
      notify(`${attack.name || "Weapon"} hit confirmed — ${attack.currentCharges}/${attack.maxCharges} charges stored.`);
    });

    const damageButton = document.createElement("button");
    damageButton.type = "button";
    damageButton.className = "button button--damage-roll";
    damageButton.textContent = pendingCriticalAttacks.has(attack)
      ? `Critical damage · ${calculatedWeaponDamageFormula(attack)}`
      : `Damage · ${calculatedWeaponDamageFormula(attack)}`;
    damageButton.classList.toggle("is-critical-ready", pendingCriticalAttacks.has(attack));
    damageButton.addEventListener("click", () => {
      const critical = pendingCriticalAttacks.has(attack);
      if (!rollAttackDamage(attack, { critical })) return;
      pendingCriticalAttacks.delete(attack);
      damageButton.textContent = "Damage";
      damageButton.classList.remove("is-critical-ready");
    });

    const criticalDamageButton = document.createElement("button");
    criticalDamageButton.type = "button";
    criticalDamageButton.className = "button button--critical-damage";
    criticalDamageButton.textContent = "Critical damage";
    criticalDamageButton.title = "Roll the attack's damage dice twice and add its modifier once";
    criticalDamageButton.addEventListener("click", () => {
      if (!rollAttackDamage(attack, { critical: true })) return;
      pendingCriticalAttacks.delete(attack);
      damageButton.textContent = "Damage";
      damageButton.classList.remove("is-critical-ready");
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "attack-remove";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${attack.name || "attack"}`);
    removeButton.dataset.dmOnly = "";
    removeButton.hidden = !canEditCharacterBuild();
    removeButton.addEventListener("click", () => {
      if (!canEditCharacterBuild()) return;
      const removedName = attack.name || "Attack";
      void removeWeaponBacklashSecretsForAttack(attack);
      removeLinkedWeapon(attack);
      renderAttacks();
      renderInventory();
      markDirty();
      notify(`${removedName} removed.`);
    });

    actions.append(attackButton, confirmHitButton, damageButton, criticalDamageButton, removeButton);
    row.append(fields);
    if (chargePanel) row.append(chargePanel);
    if (chargeReleaseList) row.append(chargeReleaseList);
    if (hitEffectList) row.append(hitEffectList);
    row.append(actions);
    elements.attacksList.append(row);
  });
}

function addAttack() {
  if (!canEditCharacterBuild()) return;
  const attack = {
    id: makeEntryId(), linkedInventoryItemId: "", isWeapon: true,
    name: "", catalogKey: "", attackBonus: 0, damage: "", damageType: "", range: "", notes: "",
    attackMode: "melee", attackProficient: true, attackExtraBonus: 0, damageAbilityMode: "auto", damageExtraBonus: 0,
    usesCharges: false, currentCharges: 0, maxCharges: 0, recharge: "manual", rechargeNotes: "",
    gainChargeOnHit: false, chargeActions: [], hitEffects: [],
  };
  linkWeaponToInventory(attack);
  renderAttacks();
  renderInventory();
  markDirty();
  elements.attacksList.querySelector(`[data-attack-index="${sheetState.attacks.length - 1}"][data-attack-key="name"]`)?.focus();
}

function spellLevelLabel(level) {
  return level === 0 ? "Cantrip" : `Level ${level}`;
}

function spellListContains(name) {
  const key = normalizeCatalogKey(name);
  return sheetState.spells.some((spell) => normalizeCatalogKey(spell.name) === key);
}

function spellMetaItem(label, value) {
  const item = document.createElement("div");
  const caption = document.createElement("span");
  caption.textContent = label;
  const content = document.createElement("strong");
  content.textContent = value || "—";
  item.append(caption, content);
  return item;
}

function customSpellEditField(spell, labelText, key, { type = "text", wide = false, options = null } = {}) {
  const label = document.createElement("label");
  if (wide) label.classList.add("custom-spell-wide");
  label.append(document.createTextNode(labelText));
  let control;
  if (type === "textarea") {
    control = document.createElement("textarea");
    control.rows = key === "description" ? 5 : 3;
  } else if (options) {
    control = document.createElement("select");
    for (const [value, text] of options) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = text;
      control.append(option);
    }
  } else {
    control = document.createElement("input");
    control.type = type;
    if (type === "number") {
      control.min = "0";
      control.max = "9";
      control.inputMode = "numeric";
    }
  }
  const value = key === "classes"
    ? spell.classes.join(", ")
    : key === "saves"
      ? spell.saves.join(", ")
      : spell[key] ?? "";
  control.value = value;
  control.addEventListener("input", () => {
    if (key === "classes") spell.classes = control.value.split(",").map((item) => item.trim()).filter(Boolean);
    else if (key === "saves") spell.saves = control.value.toUpperCase().split(/[,/ ]+/).filter(Boolean);
    else if (type === "number") spell[key] = Math.min(9, Math.max(0, Number(control.value) || 0));
    else spell[key] = control.value;
    markDirty();
  });
  label.append(control);
  return label;
}

function canEditCustomSpell(spell) {
  if (isDm()) return true;
  if (spell.campaignSpellId) return spell.campaignCreatedBySheetId === activeRecord?.id && activeRecord?.owner_id === currentUser?.id;
  return activeRecord?.owner_id === currentUser?.id;
}

function spellCastingPlan(spell) {
  const identity = sheetState?.identity || {};
  return resolveSpellCastingPlan({ spell, className: identity.className, subclass: identity.subclass });
}

function spellCastingPlanLabel(spell) {
  const plan = spellCastingPlan(spell);
  if (plan.kind === "ki") return `${plan.cost} Ki`;
  if (plan.kind === "free") return "No resource";
  return "Spell slot";
}

function monkKiState() {
  const resource = (deriveCurrentCharacterFeatures().resources || []).find((entry) => entry.id === "monk.ki");
  return resource ? { resource, state: reconcileClassResource(resource) } : null;
}

function renderSpellResourceEditor(spell) {
  if (!isDm() || spell.level === 0) return null;
  const editor = document.createElement("details");
  editor.className = "spell-resource-editor";
  const summary = document.createElement("summary");
  summary.textContent = `Casting resource · ${spellCastingPlanLabel(spell)}`;
  const fields = document.createElement("div");
  fields.className = "spell-resource-fields";

  const methodLabel = document.createElement("label");
  methodLabel.append(document.createTextNode("Spend when cast"));
  const method = document.createElement("select");
  for (const [value, text] of [
    ["auto", "Automatic — Monk uses Ki"],
    ["slots", "Spell slot"],
    ["ki", "Ki points"],
    ["free", "Free / no resource"],
  ]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    method.append(option);
  }
  method.value = spell.castingResource || "auto";
  method.addEventListener("change", () => {
    spell.castingResource = method.value;
    markDirty();
    renderSpellbook();
  });
  methodLabel.append(method);

  const costLabel = document.createElement("label");
  costLabel.append(document.createTextNode("Ki cost override"));
  const cost = document.createElement("input");
  cost.type = "number";
  cost.min = "0";
  cost.max = "99";
  cost.inputMode = "numeric";
  cost.value = spell.resourceCost ?? "";
  const suggested = resolveSpellCastingPlan({
    spell: { ...spell, resourceCost: null, castingResource: "ki" },
    className: sheetState?.identity?.className,
    subclass: sheetState?.identity?.subclass,
  }).cost;
  cost.placeholder = `Suggested: ${suggested}`;
  cost.addEventListener("change", () => {
    spell.resourceCost = cost.value === "" ? null : Math.max(0, Math.floor(Number(cost.value) || 0));
    markDirty();
    renderSpellbook();
  });
  costLabel.append(cost);
  const note = document.createElement("small");
  note.textContent = "Leave the Ki override blank to use the suggested subclass cost. Set 0 for a free use.";
  fields.append(methodLabel, costLabel, note);
  editor.append(summary, fields);
  return editor;
}

function renderCustomSpellEditor(spell, index) {
  const editor = document.createElement("details");
  editor.className = "custom-spell-editor";
  const summary = document.createElement("summary");
  summary.textContent = "Edit custom spell details";
  const fields = document.createElement("div");
  fields.className = "custom-spell-fields";
  fields.append(
    customSpellEditField(spell, "Spell name", "name"),
    customSpellEditField(spell, "Level", "level", { type: "number" }),
    customSpellEditField(spell, "School", "school"),
    customSpellEditField(spell, "Casting time", "cast"),
    customSpellEditField(spell, "Range", "range"),
    customSpellEditField(spell, "Duration", "duration"),
    customSpellEditField(spell, "Components", "components"),
    customSpellEditField(spell, "Material component", "material"),
    customSpellEditField(spell, "Source / book", "book"),
    customSpellEditField(spell, "Class lists", "classes"),
    customSpellEditField(spell, "Saving throw", "saves"),
    customSpellEditField(spell, "Spell attack", "attack", { options: [["", "None"], ["melee", "Melee"], ["ranged", "Ranged"]] }),
    customSpellEditField(spell, "Damage dice", "damageFormula"),
    customSpellEditField(spell, "Damage type", "damageType"),
    customSpellEditField(spell, "Healing dice", "healingFormula"),
    customSpellEditField(spell, "Successful save", "saveDamage", { options: [["none", "No damage"], ["half", "Half damage"], ["full", "Full damage"]] }),
    customSpellEditField(spell, "Full description", "description", { type: "textarea", wide: true }),
    customSpellEditField(spell, "At higher levels", "upcast", { type: "textarea", wide: true }),
  );

  for (const [key, labelText] of [["concentration", "Concentration"], ["ritual", "Ritual"]]) {
    const label = document.createElement("label");
    label.className = "custom-spell-checkbox";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = spell[key] === true;
    input.addEventListener("change", () => {
      spell[key] = input.checked;
      markDirty();
    });
    label.append(input, document.createTextNode(` ${labelText}`));
    fields.append(label);
  }

  const refresh = document.createElement("button");
  refresh.type = "button";
  refresh.className = "button button--secondary custom-spell-refresh";
  refresh.textContent = "Apply edits to card";
  refresh.addEventListener("click", async () => {
    sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    const shared = await saveCampaignSpell(spell);
    renderSpellbook();
    notify(shared
      ? `${spell.name || "Custom spell"} updated in the campaign spellbook and is awaiting DM approval.`
      : `${spell.name || "Custom spell"} details updated on this sheet.`);
  });
  fields.append(refresh);
  editor.append(summary, fields);
  editor.dataset.spellIndex = String(index);
  return editor;
}

function castSpell(spell, slotLevel) {
  if (spell.level === 0) {
    notify(`${spell.name} cast — cantrips use no spell slot.`);
    return;
  }
  const plan = spellCastingPlan(spell);
  if (plan.kind === "free") {
    notify(`${spell.name} cast — no spell slot or class resource spent.`);
    return;
  }
  if (plan.kind === "ki") {
    const ki = monkKiState();
    if (!ki) {
      notify(`${spell.name} is set to use Ki, but this sheet does not currently have a Ki Points pool.`);
      return;
    }
    if (ki.state.current < plan.cost) {
      notify(`${spell.name} costs ${plan.cost} Ki, but only ${ki.state.current} remain.`);
      return;
    }
    ki.state.current -= plan.cost;
    sheetState.classResources[ki.resource.id] = ki.state;
    renderClassResources();
    renderSpellbook();
    markDirty();
    notify(`${spell.name} cast for ${plan.cost} Ki. ${ki.state.current} Ki remaining.`);
    return;
  }
  const slot = sheetState.spellSlots[slotLevel - 1];
  const used = Number(slot?.used) || 0;
  const maximum = Number(slot?.max) || 0;
  if (!slot || used >= maximum) {
    notify(`No level ${slotLevel} spell slots remain.`);
    return;
  }
  slot.used = used + 1;
  hydrateSheet();
  markDirty();
  notify(`${spell.name} cast at level ${slotLevel}. ${maximum - slot.used} slot${maximum - slot.used === 1 ? "" : "s"} remaining.`);
}

function renderSpellbook() {
  elements.spellbookList.replaceChildren();
  const spells = sheetState?.spells || [];
  const activeBonuses = currentStatBonusState().totals;
  elements.spellAttackTotal.textContent = signedNumber(spellAttackBonus());
  elements.spellSaveDcTotal.textContent = spellSaveDc();
  elements.spellAttackTotal.dataset.buffed = String(Boolean(activeBonuses.spellAttackBonus));
  elements.spellSaveDcTotal.dataset.buffed = String(Boolean(activeBonuses.spellSaveDc));
  elements.spellAttackItemBonus.textContent = statBonusSourceText("spellAttackBonus");
  elements.spellSaveDcItemBonus.textContent = statBonusSourceText("spellSaveDc");
  elements.spellbookEmpty.hidden = spells.length > 0;
  const spellLimit = spellsKnownLimit2014({
    className: sheetState?.identity?.className,
    subclass: sheetState?.identity?.subclass,
    level: sheetState?.identity?.level,
    spellcastingModifier: abilityModifier(spellcastingAbility()),
  });
  const summary = spellbookCountingSummary(spells, spellLimit);
  const override = sheetState?.settings?.spellsKnownOverride;
  elements.spellsKnownOverride.closest("label").hidden = spellLimit.mode !== "known";
  const leveledLimit = override == null ? spellLimit.leveled : override;
  const cantripText = spellLimit.cantrips == null ? `${summary.cantrips} cantrips` : `${summary.cantrips}/${spellLimit.cantrips} cantrips`;
  if (spellLimit.mode === "known") {
    elements.spellsKnownCount.textContent = `${summary.leveled}/${leveledLimit} known · ${cantripText}`;
  } else if (spellLimit.mode === "prepared") {
    elements.spellsKnownCount.textContent = `${summary.total} in book · prepare ${spellLimit.prepared} · ${cantripText}`;
  } else if (spellLimit.mode === "spellbook") {
    elements.spellsKnownCount.textContent = `${summary.total} in book · ${spellLimit.leveled} level-up minimum · prepare ${spellLimit.prepared}`;
  } else {
    elements.spellsKnownCount.textContent = `${summary.total} in spellbook`;
  }
  elements.spellsKnownCount.dataset.overLimit = String(spellLimit.mode === "known" && (summary.leveled > leveledLimit || (spellLimit.cantrips != null && summary.cantrips > spellLimit.cantrips)));
  elements.spellsKnownCount.title = "Always-prepared and feature-granted spells marked as free do not count against spells known.";
  elements.spellsKnownOverride.value = override ?? "";

  spells.forEach((spell, index) => {
    const row = document.createElement("article");
    row.className = "spellbook-row";
    const castingPlan = spellCastingPlan(spell);

    const main = document.createElement("div");
    main.className = "spellbook-main";

    const identity = document.createElement("div");
    identity.className = "spellbook-identity";
    const name = document.createElement("strong");
    name.textContent = spell.name;
    const baseLevel = document.createElement("small");
    const identityBits = [
      spellLevelLabel(spell.level),
      spell.school,
      spell.isCustom ? "Custom" : spell.book,
      spell.alwaysPreparedSource ? `Always prepared · ${titleWords(spell.alwaysPreparedSource)}` : "",
      spellCastingPlanLabel(spell),
    ].filter(Boolean);
    baseLevel.textContent = identityBits.join(" · ");
    identity.append(name, baseLevel);

    const slotSelect = document.createElement("select");
    slotSelect.className = "spell-slot-select";
    slotSelect.setAttribute("aria-label", `Cast level for ${spell.name}`);
    const castButton = document.createElement("button");
    castButton.type = "button";
    castButton.className = "button button--cast";
    castButton.textContent = "Cast";

    if (spell.level === 0) {
      const option = document.createElement("option");
      option.value = "0";
      option.textContent = "No slot";
      slotSelect.append(option);
      slotSelect.disabled = true;
    } else if (castingPlan.kind === "ki") {
      const ki = monkKiState();
      const option = document.createElement("option");
      option.value = String(spell.level);
      option.textContent = ki
        ? `${castingPlan.cost} Ki · ${ki.state.current} left`
        : `${castingPlan.cost} Ki · pool unavailable`;
      slotSelect.append(option);
      slotSelect.disabled = true;
      castButton.disabled = !ki || ki.state.current < castingPlan.cost;
    } else if (castingPlan.kind === "free") {
      const option = document.createElement("option");
      option.value = String(spell.level);
      option.textContent = "No resource";
      slotSelect.append(option);
      slotSelect.disabled = true;
    } else {
      for (let level = spell.level; level <= 9; level += 1) {
        const slot = sheetState.spellSlots[level - 1];
        const remaining = Math.max(0, (Number(slot?.max) || 0) - (Number(slot?.used) || 0));
        if (remaining <= 0) continue;
        const option = document.createElement("option");
        option.value = String(level);
        option.textContent = `Level ${level} · ${remaining} left`;
        slotSelect.append(option);
      }
      if (!slotSelect.options.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No slots";
        slotSelect.append(option);
        slotSelect.disabled = true;
        castButton.disabled = true;
      }
    }

    castButton.addEventListener("click", () => castSpell(spell, Number(slotSelect.value)));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "spell-remove";
    if (spell.alwaysPreparedSource) {
      removeButton.textContent = "✓";
      removeButton.disabled = true;
      removeButton.title = "Always prepared by the selected Cleric domain";
      removeButton.setAttribute("aria-label", `${spell.name} is always prepared by the selected Cleric domain`);
    } else {
      removeButton.textContent = "×";
      removeButton.setAttribute("aria-label", `Remove ${spell.name}`);
      removeButton.addEventListener("click", () => {
        sheetState.spells.splice(index, 1);
        renderSpellbook();
        markDirty();
        notify(`${spell.name} removed from the spellbook.`);
      });
    }

    main.append(identity, slotSelect, castButton, removeButton);

    const spellActions = document.createElement("div");
    spellActions.className = "spell-actions";
    const updateDamageButton = (button) => {
      const formula = spellDamageFormula(spell, Number(slotSelect.value) || spell.level);
      const critical = pendingCriticalSpells.has(spell);
      button.textContent = critical ? `Critical damage · ${formula}` : `Damage · ${formula}`;
      button.classList.toggle("is-critical-ready", critical);
    };
    if (spell.attack) {
      const attackButton = document.createElement("button");
      attackButton.type = "button";
      attackButton.className = "button button--spell-attack";
      attackButton.textContent = `${titleWords(spell.attack)} spell attack ${signedNumber(spellAttackBonus())}`;
      attackButton.addEventListener("click", () => {
        rollCheck(`${spell.name} spell attack`, spellAttackBonus(), "normal", (result) => {
          if (result?.die === 20 && spellDamageFormula(spell, Number(slotSelect.value) || spell.level)) pendingCriticalSpells.add(spell);
          else pendingCriticalSpells.delete(spell);
          renderSpellbook();
        });
      });
      spellActions.append(attackButton);
    }
    if (spell.saves.length) {
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "button button--spell-save";
      saveButton.textContent = `${spell.saves.join("/")} save · DC ${spellSaveDc()}`;
      saveButton.addEventListener("click", () => notifyRoll(`${spell.name}: target makes a DC ${spellSaveDc()} ${spell.saves.join("/")} saving throw${spell.saveDamage === "half" ? "; half damage on a success" : spell.saveDamage === "full" ? "; full damage on a success" : "; no damage on a success"}.`));
      spellActions.append(saveButton);
    }
    if (spellDamageFormula(spell, Number(slotSelect.value) || spell.level)) {
      const damageButton = document.createElement("button");
      damageButton.type = "button";
      damageButton.className = "button button--spell-damage";
      updateDamageButton(damageButton);
      slotSelect.addEventListener("change", () => updateDamageButton(damageButton));
      damageButton.addEventListener("click", () => {
        const critical = pendingCriticalSpells.has(spell);
        if (rollSpellDamage(spell, Number(slotSelect.value) || spell.level, { critical })) {
          pendingCriticalSpells.delete(spell);
          updateDamageButton(damageButton);
        }
      });
      spellActions.append(damageButton);
    }
    if (spellHealingFormula(spell, Number(slotSelect.value) || spell.level)) {
      const healingButton = document.createElement("button");
      healingButton.type = "button";
      healingButton.className = "button button--heal";
      const updateHealingButton = () => {
        healingButton.textContent = `Healing · ${spellHealingFormula(spell, Number(slotSelect.value) || spell.level)}`;
      };
      updateHealingButton();
      slotSelect.addEventListener("change", updateHealingButton);
      healingButton.addEventListener("click", () => rollSpellHealing(spell, Number(slotSelect.value) || spell.level));
      spellActions.append(healingButton);
    }
    for (const roll of additionalSpellRolls2014(spell)) {
      const mechanicButton = document.createElement("button");
      mechanicButton.type = "button";
      mechanicButton.className = `button button--spell-mechanic button--spell-mechanic-${roll.kind.replace(/\s+/g, "-")}`;
      const updateMechanicButton = () => {
        const formula = scaledSpellFormula(spell, roll.formula, Number(slotSelect.value) || spell.level) || roll.formula;
        mechanicButton.textContent = `${roll.label} · ${formula}`;
      };
      updateMechanicButton();
      slotSelect.addEventListener("change", updateMechanicButton);
      mechanicButton.addEventListener("click", () => rollAdditionalSpellMechanic(spell, roll, Number(slotSelect.value) || spell.level));
      spellActions.append(mechanicButton);
    }

    const metadata = document.createElement("div");
    metadata.className = "spellbook-metadata";
    const componentText = spell.material ? `${spell.components} (${spell.material})` : spell.components;
    const durationBits = [spell.concentration ? "Concentration" : "", spell.duration].filter(Boolean);
    metadata.append(
      spellMetaItem("Casting time", spell.cast),
      spellMetaItem("Range", spell.range),
      spellMetaItem("Components", componentText),
      spellMetaItem("Duration", durationBits.join(" · ")),
    );

    const description = document.createElement("details");
    description.className = "spellbook-description";
    const descriptionSummary = document.createElement("summary");
    const tags = ["Full description", spell.ritual ? "Ritual" : "", spell.saves.length ? `${spell.saves.join("/")} save` : "", spell.attack ? `${titleWords(spell.attack)} spell attack` : ""].filter(Boolean);
    descriptionSummary.textContent = tags.join(" · ");
    const descriptionText = document.createElement("p");
    descriptionText.textContent = spell.description || "No description has been added yet.";
    description.append(descriptionSummary, descriptionText);
    if (spell.upcast) {
      const upcast = document.createElement("p");
      const label = document.createElement("strong");
      label.textContent = "At higher levels: ";
      upcast.append(label, document.createTextNode(spell.upcast));
      description.append(upcast);
    }
    const sourceBits = [spell.classes.length ? `Classes: ${spell.classes.join(", ")}` : "", spell.book ? `Source: ${spell.book}` : ""].filter(Boolean);
    if (sourceBits.length) {
      const source = document.createElement("small");
      source.textContent = sourceBits.join(" · ");
      description.append(source);
    }

    row.append(main);
    if (spellActions.childElementCount) row.append(spellActions);
    row.append(metadata, description);
    const resourceEditor = renderSpellResourceEditor(spell);
    if (resourceEditor) row.append(resourceEditor);
    if (spell.isCustom && canEditCustomSpell(spell)) row.append(renderCustomSpellEditor(spell, index));
    if (spell.isCustom) {
      const sharing = document.createElement("div");
      sharing.className = `campaign-spell-status${spell.campaignApproved ? " is-approved" : " is-pending"}`;
      const status = document.createElement("span");
      status.textContent = spell.campaignSpellId
        ? spell.campaignApproved ? "Shared with the party" : "Visible in the campaign spellbook · awaiting DM approval"
        : "Saved on this sheet only · shared spellbook upgrade needed";
      sharing.append(status);
      if (isDm() && spell.campaignSpellId) {
        const label = document.createElement("label");
        const approval = document.createElement("input");
        approval.type = "checkbox";
        approval.checked = spell.campaignApproved;
        approval.addEventListener("change", () => void setCampaignSpellApproval(spell, approval.checked));
        label.append(approval, document.createTextNode(" Party may select this spell"));
        sharing.append(label);
      }
      row.append(sharing);
    }
    elements.spellbookList.append(row);
  });
}

function spellBrowserMetaItem(labelText, value) {
  const item = document.createElement("div");
  const label = document.createElement("span");
  label.textContent = labelText;
  const detail = document.createElement("strong");
  detail.textContent = value || "—";
  item.append(label, detail);
  return item;
}

function catalogSpellSearchText(spell) {
  return [
    spell.name,
    spell.school,
    spell.cast,
    spell.range,
    spell.duration,
    spell.components,
    spell.material,
    spell.description,
    spell.upcast,
    spell.book,
    ...(Array.isArray(spell.classes) ? spell.classes : []),
    ...(Array.isArray(spell.saves) ? spell.saves : []),
  ].filter(Boolean).join(" ").toLowerCase();
}

function filteredCatalogSpells() {
  const query = elements.spellBrowserSearch.value.trim().toLowerCase();
  const level = elements.spellBrowserLevel.value;
  const className = elements.spellBrowserClass.value;
  const school = elements.spellBrowserSchool.value;
  return allSpellCatalogEntries()
    .filter((spell) => level === "" || String(spell.level) === level)
    .filter((spell) => !className || (spell.classes || []).includes(className))
    .filter((spell) => !school || spell.school === school)
    .filter((spell) => !query || catalogSpellSearchText(spell).includes(query))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

function renderSpellBrowserDetail(spell) {
  elements.spellBrowserDetail.replaceChildren();
  if (!spell) {
    const empty = document.createElement("p");
    empty.className = "spell-browser-placeholder";
    empty.textContent = "No spell matches these filters. Try a broader search.";
    elements.spellBrowserDetail.append(empty);
    return;
  }

  const header = document.createElement("header");
  const identity = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = [spellLevelLabel(spell.level), spell.school, spell.ritual ? "Ritual" : ""].filter(Boolean).join(" · ");
  const name = document.createElement("h3");
  name.textContent = spell.name;
  identity.append(eyebrow, name);
  const add = document.createElement("button");
  add.type = "button";
  add.className = "button button--primary spell-browser-add";
  const alreadyAdded = spellListContains(spell.name);
  const approvalRequired = Boolean(spell.campaignSpellId && !spell.campaignApproved);
  add.disabled = alreadyAdded || approvalRequired;
  add.textContent = alreadyAdded ? "Already on sheet" : approvalRequired ? "Awaiting DM approval" : "Add to spellbook";
  add.addEventListener("click", () => addCatalogSpellToSheet(spell));
  const headerActions = document.createElement("div");
  headerActions.className = "spell-browser-detail-actions";
  headerActions.append(add);
  if (spell.campaignSpellId && isDm()) {
    const approvalLabel = document.createElement("label");
    approvalLabel.className = "campaign-spell-approval";
    const approval = document.createElement("input");
    approval.type = "checkbox";
    approval.checked = spell.campaignApproved === true;
    approval.addEventListener("change", () => void setCampaignSpellApproval(spell, approval.checked));
    approvalLabel.append(approval, document.createTextNode(" Party may select"));
    headerActions.append(approvalLabel);
  }
  header.append(identity, headerActions);

  const metadata = document.createElement("div");
  metadata.className = "spell-browser-metadata";
  const componentText = spell.material ? `${spell.components} (${spell.material})` : spell.components;
  const durationText = [spell.concentration ? "Concentration" : "", spell.duration].filter(Boolean).join(" · ");
  metadata.append(
    spellBrowserMetaItem("Casting time", spell.cast),
    spellBrowserMetaItem("Range", spell.range),
    spellBrowserMetaItem("Components", componentText),
    spellBrowserMetaItem("Duration", durationText),
  );

  const rules = document.createElement("section");
  rules.className = "spell-browser-rules";
  const rulesHeading = document.createElement("h4");
  rulesHeading.textContent = "Spell effect";
  const description = document.createElement("p");
  description.textContent = spell.description || "No description has been added yet.";
  rules.append(rulesHeading, description);
  if (spell.upcast) {
    const upcastHeading = document.createElement("h4");
    upcastHeading.textContent = "At higher levels";
    const upcast = document.createElement("p");
    upcast.textContent = spell.upcast;
    rules.append(upcastHeading, upcast);
  }

  const tags = document.createElement("div");
  tags.className = "spell-browser-tags";
  const tagValues = [
    ...(spell.classes || []).map((value) => `Class: ${value}`),
    ...(spell.saves || []).map((value) => `${value} save`),
    spell.attack ? `${titleWords(spell.attack)} spell attack` : "",
    spell.damageFormula ? `Damage: ${spell.damageFormula}${spell.damageType ? ` ${spell.damageType}` : ""}` : "",
    spell.campaignSpellId ? spell.campaignApproved ? "Campaign spell · approved" : "Campaign spell · awaiting DM approval" : "",
    spell.book ? `Source: ${spell.book}` : "",
  ].filter(Boolean);
  for (const value of tagValues) {
    const tag = document.createElement("span");
    tag.textContent = value;
    tags.append(tag);
  }

  elements.spellBrowserDetail.append(header, metadata, rules, tags);
}

function renderSpellBrowser() {
  const spells = filteredCatalogSpells();
  elements.spellBrowserResultsCount.textContent = `${spells.length} found`;
  elements.spellBrowserResults.replaceChildren();

  if (!spells.some((spell) => spellBrowserKey(spell) === selectedCatalogSpellKey)) {
    selectedCatalogSpellKey = spells.length ? spellBrowserKey(spells[0]) : "";
  }

  for (const spell of spells) {
    const key = spellBrowserKey(spell);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spell-browser-result";
    button.classList.toggle("is-unapproved", Boolean(spell.campaignSpellId && !spell.campaignApproved));
    button.classList.toggle("is-selected", key === selectedCatalogSpellKey);
    button.setAttribute("aria-pressed", String(key === selectedCatalogSpellKey));
    const name = document.createElement("strong");
    name.textContent = spell.name;
    const meta = document.createElement("small");
    meta.textContent = [spellLevelLabel(spell.level), spell.school, (spell.classes || []).join(", "), spell.campaignSpellId ? spell.campaignApproved ? "Party approved" : "Awaiting DM approval" : ""].filter(Boolean).join(" · ");
    button.append(name, meta);
    button.addEventListener("click", () => {
      selectedCatalogSpellKey = key;
      for (const result of elements.spellBrowserResults.querySelectorAll(".spell-browser-result")) {
        const selected = result === button;
        result.classList.toggle("is-selected", selected);
        result.setAttribute("aria-pressed", String(selected));
      }
      renderSpellBrowserDetail(spell);
      elements.spellBrowserDetail.scrollTop = 0;
    });
    elements.spellBrowserResults.append(button);
  }

  renderSpellBrowserDetail(spells.find((spell) => spellBrowserKey(spell) === selectedCatalogSpellKey));
}

function populateSpellBrowserFilters(force = false) {
  const selectedClass = elements.spellBrowserClass.value;
  const selectedSchool = elements.spellBrowserSchool.value;
  if (force) {
    elements.spellBrowserClass.replaceChildren(new Option("All classes", ""));
    elements.spellBrowserSchool.replaceChildren(new Option("All schools", ""));
  }
  if (elements.spellBrowserClass.options.length === 1) {
    const classes = [...new Set(allSpellCatalogEntries().flatMap((spell) => spell.classes || []))].sort((a, b) => a.localeCompare(b));
    for (const value of classes) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      elements.spellBrowserClass.append(option);
    }
  }
  if (elements.spellBrowserSchool.options.length === 1) {
    const schools = [...new Set(allSpellCatalogEntries().map((spell) => spell.school).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    for (const value of schools) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      elements.spellBrowserSchool.append(option);
    }
  }
  elements.spellBrowserClass.value = [...elements.spellBrowserClass.options].some((option) => option.value === selectedClass) ? selectedClass : "";
  elements.spellBrowserSchool.value = [...elements.spellBrowserSchool.options].some((option) => option.value === selectedSchool) ? selectedSchool : "";
}

function openSpellBrowser() {
  populateSpellBrowserFilters();
  elements.spellBrowserBackdrop.hidden = false;
  elements.spellBrowserPanel.hidden = false;
  document.body.classList.add("has-portal-modal");
  renderSpellBrowser();
  elements.spellBrowserSearch.focus();
}

function closeSpellBrowser() {
  elements.spellBrowserBackdrop.hidden = true;
  elements.spellBrowserPanel.hidden = true;
  document.body.classList.remove("has-portal-modal");
  elements.spellBrowserOpen.focus();
}

function addCatalogSpellToSheet(catalog) {
  if (catalog.campaignSpellId && !catalog.campaignApproved) {
    notify(`${catalog.name} is awaiting DM approval and cannot be selected yet.`);
    return false;
  }
  if (spellListContains(catalog.name)) {
    notify(`${catalog.name} is already in this spellbook.`);
    renderSpellBrowserDetail(catalog);
    return false;
  }
  const spell = normalizeSpellRecord(catalog);
  sheetState.spells.push(spell);
  sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  renderSpellbook();
  markDirty();
  notify(`${spell.name} added with its complete Tandora spell record.`);
  if (!elements.spellBrowserPanel.hidden) renderSpellBrowserDetail(catalog);
  return true;
}

function addSpell() {
  const name = elements.newSpellName.value.trim();
  if (!name) {
    elements.newSpellName.focus();
    notify("Enter a spell name first.");
    return;
  }
  const catalog = catalogSpellFor(name);
  if (!catalog) {
    notify(`${name} is not an exact catalog match. Choose it from the list or use “Create a custom spell.”`);
    elements.newSpellName.focus();
    return;
  }
  if (!addCatalogSpellToSheet(catalog)) return;
  elements.newSpellName.value = "";
  elements.newSpellLevel.value = "0";
  syncSpellCatalogMatch();
}

function customSpellFromBuilder() {
  return normalizeSpellRecord({
    name: elements.customSpellName.value.trim(),
    level: Number(elements.customSpellLevel.value) || 0,
    school: elements.customSpellSchool.value.trim() || "Unknown",
    cast: elements.customSpellCast.value.trim() || "1 action",
    range: elements.customSpellRange.value.trim() || "Self",
    duration: elements.customSpellDuration.value.trim() || "Instantaneous",
    components: elements.customSpellComponents.value.trim() || "—",
    material: elements.customSpellMaterial.value.trim(),
    book: elements.customSpellBook.value.trim() || "Tandora Homebrew",
    classes: elements.customSpellClasses.value.split(",").map((item) => item.trim()).filter(Boolean),
    saves: elements.customSpellSave.value.toUpperCase().split(/[,/ ]+/).filter(Boolean),
    attack: elements.customSpellAttack.value,
    damageFormula: elements.customSpellDamage.value.trim(),
    damageType: elements.customSpellDamageType.value.trim(),
    healingFormula: elements.customSpellHealing.value.trim(),
    saveDamage: elements.customSpellSaveDamage.value,
    concentration: elements.customSpellConcentration.checked,
    ritual: elements.customSpellRitual.checked,
    description: elements.customSpellDescription.value.trim(),
    upcast: elements.customSpellUpcast.value.trim(),
    isCustom: true,
  });
}

function resetCustomSpellBuilder() {
  for (const control of elements.customSpellBuilder.querySelectorAll("input, textarea")) {
    if (control.type === "checkbox") control.checked = false;
    else control.value = "";
  }
  elements.customSpellLevel.value = "0";
  elements.customSpellAttack.value = "";
  elements.customSpellSaveDamage.value = "none";
}

async function addCustomSpell() {
  const spell = customSpellFromBuilder();
  if (!spell.name) {
    notify("Give the custom spell a name first.");
    elements.customSpellName.focus();
    return;
  }
  if (!elements.customSpellDescription.value.trim()) {
    notify("Add the custom spell’s full description before saving it.");
    elements.customSpellDescription.focus();
    return;
  }
  if (spellListContains(spell.name)) {
    notify(`${spell.name} is already in this spellbook.`);
    return;
  }
  sheetState.spells.push(spell);
  sheetState.spells.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  resetCustomSpellBuilder();
  elements.customSpellBuilder.hidden = true;
  elements.customSpellToggle.textContent = "Create a custom spell";
  renderSpellbook();
  markDirty();
  const shared = await saveCampaignSpell(spell, { quiet: true });
  renderSpellbook();
  notify(shared
    ? `${spell.name} was added to this sheet and the campaign spellbook. It is awaiting DM approval for other players.`
    : `${spell.name} was added here. Run the campaign-spellbook Supabase upgrade to share custom spells.`);
}

function syncSpellCatalogMatch() {
  const catalog = catalogSpellFor(elements.newSpellName.value);
  if (catalog) {
    elements.newSpellLevel.value = String(catalog.level);
    elements.spellCatalogNote.textContent = `${catalog.school} · ${spellLevelLabel(catalog.level)} · complete details available`;
    elements.spellCatalogNote.dataset.match = "true";
  } else {
    elements.spellCatalogNote.textContent = elements.newSpellName.value.trim()
      ? "No exact catalog match yet. Choose a suggestion or create a custom spell."
      : "Choose a spell from Tandora’s 2014/legacy spell database.";
    elements.spellCatalogNote.dataset.match = "false";
  }
}

function populatePortalCatalogs() {
  if (!elements.standardWeaponOptions.childElementCount) {
    for (const name of Object.keys(STANDARD_WEAPONS).sort((a, b) => a.localeCompare(b))) {
      const option = document.createElement("option");
      option.value = name;
      elements.standardWeaponOptions.append(option);
    }
  }
  elements.spellCatalogOptions.replaceChildren();
  for (const spell of allSpellCatalogEntries().filter((entry) => !entry.campaignSpellId || entry.campaignApproved).sort((a, b) => a.name.localeCompare(b.name))) {
    const option = document.createElement("option");
    option.value = spell.name;
    option.label = `${spellLevelLabel(spell.level)} · ${spell.school}`;
    elements.spellCatalogOptions.append(option);
  }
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

function privateDeathSaveTotals(sheetId = activeRecord?.id) {
  return deathSaveTotals(privateDeathSaveHistory, sheetId);
}

function renderDeathSavePrivacy() {
  const settings = sheetState?.settings?.privateDeathSaves || {};
  const enabled = settings.enabled === true;
  elements.publicDeathSaveState.hidden = enabled;
  elements.privateDeathSaveState.hidden = !enabled;
  elements.privateDeathSavesEnabled.checked = enabled;
  elements.privateDeathRevealResult.checked = settings.revealRollToPlayer === true;
  elements.privateDeathSuccessCode.value = settings.successCode || "Long live the Black Pearl";
  elements.privateDeathFailureCode.value = settings.failureCode || "Dead men tell no tales";
  elements.deathSavePrivacyConfig.hidden = !isDm();
  const characterName = sheetState?.identity?.name || activeRecord?.character_name || "this character";
  elements.rollDeathSave.textContent = enabled
    ? isDm() ? `Roll secretly for ${characterName}` : "Roll your secret death save"
    : "Roll death save";
  elements.resetDeathSaves.textContent = enabled ? "Reset secret tally" : "Reset visible saves";
  elements.resetDeathSaves.hidden = enabled && !isDm();
  if (enabled && isDm()) {
    const totals = privateDeathSaveTotals();
    elements.privateDeathSaveNote.textContent = privateDeathSaveAvailable
      ? `DM tally: ${Math.min(3, totals.successes)} successes · ${Math.min(3, totals.failures)} failures`
      : "Run the private death-save Supabase upgrade to connect the DM ledger.";
  } else {
    elements.privateDeathSaveNote.textContent = "You make the roll. Only you receive the code phrase; only the DM sees the result.";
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
  rememberSelectedSheet(record.id);
  trainingEditMode = false;
  sheetState = normalizeSheet(record.data, record.player_name || "");
  await loadWeaponBacklashSecrets(record.id);
  dirty = false;
  elements.emptySheet.hidden = true;
  elements.sheetForm.hidden = false;
  hydrateSheet();
  setSaveState("All changes saved");
  subscribeToSheet(record.id);
  await loadSheetSnapshots(record.id);
  await migrateCustomSpellsToCampaign();
  renderRosterSelection();
  if (announce) notify(`Viewing ${sheetState.identity.name}.`);
}

function weaponBacklashSecretKey(attackId, actionId) {
  return `${attackId}:${actionId}`;
}

async function loadWeaponBacklashSecrets(sheetId) {
  for (const timer of weaponBacklashSecretTimers.values()) clearTimeout(timer);
  weaponBacklashSecretTimers.clear();
  weaponBacklashSecrets = new Map();
  if (!isDm() || !sheetId) return;
  const { data, error } = await supabase.from("weapon_backlash_secrets")
    .select("attack_id, action_id, data")
    .eq("sheet_id", sheetId);
  if (error) return;
  for (const row of data || []) {
    weaponBacklashSecrets.set(weaponBacklashSecretKey(row.attack_id, row.action_id), normalizeBacklashConfig(row.data));
  }
}

function backlashConfigFor(attack, action) {
  if (!action?.backlashSecret || !isDm()) return action;
  const key = weaponBacklashSecretKey(attack.id, action.id);
  if (!weaponBacklashSecrets.has(key)) weaponBacklashSecrets.set(key, normalizeBacklashConfig(action));
  return weaponBacklashSecrets.get(key);
}

function queueWeaponBacklashSecretSave(attack, action) {
  if (!isDm() || !activeRecord || !action.backlashSecret) return;
  const key = weaponBacklashSecretKey(attack.id, action.id);
  clearTimeout(weaponBacklashSecretTimers.get(key));
  weaponBacklashSecretTimers.set(key, setTimeout(async () => {
    weaponBacklashSecretTimers.delete(key);
    const data = normalizeBacklashConfig(weaponBacklashSecrets.get(key) || action);
    const { error } = await supabase.from("weapon_backlash_secrets").upsert({
      sheet_id: activeRecord.id, attack_id: attack.id, action_id: action.id, data, updated_by: currentUser.id,
    }, { onConflict: "sheet_id,attack_id,action_id" });
    if (error) notify("The private backlash details could not be saved. Run dm-table-controls-upgrade.sql if this is the first time using them.");
  }, 500));
}

async function removeWeaponBacklashSecret(attack, action) {
  if (!isDm() || !activeRecord) return;
  const key = weaponBacklashSecretKey(attack.id, action.id);
  clearTimeout(weaponBacklashSecretTimers.get(key));
  weaponBacklashSecretTimers.delete(key);
  weaponBacklashSecrets.delete(key);
  await supabase.from("weapon_backlash_secrets").delete()
    .eq("sheet_id", activeRecord.id).eq("attack_id", attack.id).eq("action_id", action.id);
}

async function removeWeaponBacklashSecretsForAttack(attack) {
  if (!isDm() || !activeRecord || !attack?.id) return;
  for (const key of [...weaponBacklashSecrets.keys()]) {
    if (key.startsWith(`${attack.id}:`)) weaponBacklashSecrets.delete(key);
  }
  await supabase.from("weapon_backlash_secrets").delete().eq("sheet_id", activeRecord.id).eq("attack_id", attack.id);
}

function clearSheet() {
  activeRecord = null;
  trainingEditMode = false;
  sheetState = null;
  sheetSnapshots = [];
  snapshotLoadError = "";
  dirty = false;
  elements.sheetForm.hidden = true;
  elements.emptySheet.hidden = false;
  setSaveState("No sheet selected");
  renderSheetSnapshots();
  renderPlayerEditAccess();
  unsubscribeRealtime();
}

async function saveSheet() {
  clearTimeout(saveTimer);
  if (!dirty || !activeRecord || saving) return;
  saving = true;
  const savingRevision = editRevision;
  setSaveState("Saving…", "saving");

  const { data, error } = await supabase
    .from("character_sheets")
    .update({
      character_name: sheetState.identity.name || "Unnamed adventurer",
      data: sheetState,
      updated_by: currentUser.id,
    })
    .eq("id", activeRecord.id)
    .select(SHEET_COLUMNS)
    .single();

  saving = false;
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
  void refreshPartyBag();
  void refreshPartyCompanions();
  if (data.sheet_kind === "dm-npc" && data.source_creature_id) void syncFullNpcToBestiary(data);
}

async function syncFullNpcToBestiary(record) {
  if (!isDm() || !record?.source_creature_id) return false;
  const original = await supabase.from("dm_creatures").select("*").eq("id", record.source_creature_id).maybeSingle();
  if (original.error || !original.data) return false;
  const creature = npcFromCharacterSheet(record.data, original.data.data);
  creature.activeRoster = false;
  const result = await supabase.from("dm_creatures").update({
    name: creature.name, creature_kind: creature.kind, build_mode: "full", data: creature, updated_by: currentUser.id,
  }).eq("id", record.source_creature_id);
  return !result.error;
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
      void refreshPartyBag();
      void refreshPartyCompanions();
      setSaveState("Live update received");
      notify("The sheet was updated live.");
    })
    .subscribe();
}

let rosterProfiles = [];
let rosterSheets = [];

async function setPlayerFullEditAccess() {
  if (!isDm() || !activeRecord) return;
  const requested = elements.playerFullEditToggle.checked;
  elements.playerFullEditToggle.disabled = true;

  if (dirty) {
    await saveSheet();
    if (dirty) {
      renderPlayerEditAccess();
      notify("Save the current sheet before changing player editing access.");
      return;
    }
  }

  const { data, error } = await supabase
    .from("character_sheets")
    .update({ player_full_edit_enabled: requested, updated_by: currentUser.id })
    .eq("id", activeRecord.id)
    .select(SHEET_COLUMNS)
    .single();

  if (error) {
    renderPlayerEditAccess();
    notify("Player editing access could not be changed. Please try again.");
    return;
  }

  activeRecord = data;
  const rosterIndex = rosterSheets.findIndex((record) => record.id === data.id);
  if (rosterIndex >= 0) rosterSheets[rosterIndex] = data;
  renderRosterSelection();
  applyRolePermissions();
  notify(requested
    ? `${data.character_name}'s player can now edit the full character sheet.`
    : `${data.character_name}'s protected build fields are locked again.`);
}

function rosterPortrait(data = {}) {
  return String(data?.identity?.portraitUrl || data?.identity?.portrait || data?.portraitUrl || data?.portrait || data?.image || "").trim();
}

function renderPublicCampaignRoster() {
  const visible = publicRosterEntries.filter((entry) => entry.is_visible === true)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || a.display_name.localeCompare(b.display_name));
  elements.publicCampaignRoster.hidden = visible.length === 0;
  elements.publicCampaignRosterCount.textContent = `${visible.length} visible`;
  elements.publicCampaignRosterList.replaceChildren();
  for (const entry of visible) {
    const card = document.createElement("article");
    card.className = `public-roster-card public-roster-card--${entry.entry_kind}`;
    if (entry.portrait_url) {
      const portrait = document.createElement("img");
      portrait.src = entry.portrait_url; portrait.alt = ""; portrait.loading = "lazy";
      card.append(portrait);
    } else {
      const monogram = document.createElement("span");
      monogram.textContent = entry.display_name.trim().charAt(0).toUpperCase() || "?";
      card.append(monogram);
    }
    const copy = document.createElement("div");
    const name = document.createElement("strong"); name.textContent = entry.display_name;
    const kind = document.createElement("small"); kind.textContent = entry.entry_kind === "pc" ? "Player character" : entry.entry_kind === "npc" ? "NPC" : "Monster";
    copy.append(name, kind); card.append(copy);
    elements.publicCampaignRosterList.append(card);
  }

  elements.publicRosterAdmin.hidden = !isDm() || !publicRosterAvailable;
  elements.publicRosterAdminList.replaceChildren();
  if (!isDm() || !publicRosterAvailable) return;
  for (const entry of [...publicRosterEntries].sort((a, b) => a.entry_kind.localeCompare(b.entry_kind) || a.display_name.localeCompare(b.display_name))) {
    const label = document.createElement("label");
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = entry.is_visible === true;
    const controls = document.createElement("span"); controls.className = "public-roster-admin-controls";
    const text = document.createElement("strong"); text.textContent = `${entry.display_name} · ${entry.entry_kind.toUpperCase()}`;
    const portrait = document.createElement("input"); portrait.type = "url"; portrait.placeholder = "Optional portrait image URL"; portrait.value = entry.portrait_url || "";
    portrait.setAttribute("aria-label", `${entry.display_name} portrait image URL`);
    portrait.addEventListener("change", async () => {
      portrait.disabled = true;
      const requested = portrait.value.trim();
      const { error } = await supabase.from("campaign_roster_entries").update({ portrait_url: requested }).eq("id", entry.id);
      portrait.disabled = false;
      if (error) { portrait.value = entry.portrait_url || ""; notify("The roster portrait could not be saved."); return; }
      entry.portrait_url = requested; renderPublicCampaignRoster();
      notify(`${entry.display_name}'s roster portrait was updated.`, { record: false });
    });
    controls.append(text, portrait);
    checkbox.addEventListener("change", async () => {
      checkbox.disabled = true;
      const { error } = await supabase.from("campaign_roster_entries").update({ is_visible: checkbox.checked }).eq("id", entry.id);
      checkbox.disabled = false;
      if (error) { checkbox.checked = !checkbox.checked; notify("Roster visibility could not be changed. Run public-campaign-roster.sql if needed."); return; }
      entry.is_visible = checkbox.checked;
      renderPublicCampaignRoster();
      notify(`${entry.display_name} is ${entry.is_visible ? "now visible" : "now hidden"} on the player roster.`, { record: false });
    });
    label.append(checkbox, controls); elements.publicRosterAdminList.append(label);
  }
}

async function loadPublicCampaignRoster({ quiet = false } = {}) {
  const { data, error } = await supabase.from("campaign_roster_entries")
    .select("id, source_type, source_id, display_name, entry_kind, portrait_url, is_visible, sort_order")
    .order("sort_order").order("display_name");
  if (error) {
    publicRosterAvailable = false; publicRosterEntries = []; renderPublicCampaignRoster();
    if (!quiet && isDm() && !/campaign_roster_entries|schema cache|does not exist/i.test(error.message || "")) notify(friendlyError(error));
    return false;
  }
  publicRosterAvailable = true; publicRosterEntries = data || []; renderPublicCampaignRoster();
  return true;
}

async function syncPublicRosterSources() {
  if (!isDm()) return loadPublicCampaignRoster({ quiet: true });
  const creatureResult = await supabase.from("dm_creatures").select("id, name, creature_kind, archived, data").eq("archived", false);
  if (creatureResult.error) return loadPublicCampaignRoster({ quiet: true });
  const linkedCreatureIds = new Set(rosterSheets.map((sheet) => sheet.source_creature_id).filter(Boolean));
  const existingBySource = new Map(publicRosterEntries.map((entry) => [`${entry.source_type}:${entry.source_id}`, entry]));
  const savedPortrait = (sourceType, sourceId, fallback) => fallback || existingBySource.get(`${sourceType}:${sourceId}`)?.portrait_url || "";
  const sources = [
    ...rosterSheets.map((sheet, index) => ({
      source_type: "character_sheet", source_id: sheet.id,
      display_name: sheet.character_name || sheet.data?.identity?.name || "Unnamed character",
      entry_kind: sheet.sheet_kind === "dm-npc" || !sheet.owner_id ? "npc" : "pc",
      portrait_url: savedPortrait("character_sheet", sheet.id, rosterProfiles.find((profile) => profile.id === sheet.owner_id)?.portrait_url || rosterPortrait(sheet.data)), sort_order: index,
    })),
    ...(creatureResult.data || []).filter((creature) => !linkedCreatureIds.has(creature.id)).map((creature, index) => ({
      source_type: "dm_creature", source_id: creature.id,
      display_name: creature.name || creature.data?.name || "Unnamed creature",
      entry_kind: creature.creature_kind === "npc" ? "npc" : "monster",
      portrait_url: savedPortrait("dm_creature", creature.id, rosterPortrait(creature.data)), sort_order: rosterSheets.length + index,
    })),
  ];
  const { error } = await supabase.from("campaign_roster_entries").upsert(sources, { onConflict: "source_type,source_id" });
  if (error) { publicRosterAvailable = false; renderPublicCampaignRoster(); return false; }
  const loaded = await loadPublicCampaignRoster({ quiet: true });
  if (!loaded) return false;
  const sourceKeys = new Set(sources.map((entry) => `${entry.source_type}:${entry.source_id}`));
  const stale = publicRosterEntries.filter((entry) => !sourceKeys.has(`${entry.source_type}:${entry.source_id}`));
  if (stale.length) {
    await supabase.from("campaign_roster_entries").delete().in("id", stale.map((entry) => entry.id));
    await loadPublicCampaignRoster({ quiet: true });
  }
  return true;
}

function unsubscribePublicRoster() {
  if (publicRosterChannel && supabase) supabase.removeChannel(publicRosterChannel);
  publicRosterChannel = null;
}

function subscribeToPublicRoster() {
  unsubscribePublicRoster();
  if (!publicRosterAvailable) return;
  publicRosterChannel = supabase.channel("public-campaign-roster")
    .on("postgres_changes", { event: "*", schema: "public", table: "campaign_roster_entries" }, () => void loadPublicCampaignRoster({ quiet: true }))
    .subscribe();
}

function renderRosterSelection() {
  if (!currentProfile || currentProfile.role !== "dm") return;
  elements.rosterList.replaceChildren();
  const players = rosterProfiles.filter((profile) => profile.role === "player");
  const dmNpcSheets = rosterSheets.filter((sheet) => sheet.sheet_kind === "dm-npc" || !sheet.owner_id);
  elements.rosterCount.textContent = `${players.length} player${players.length === 1 ? "" : "s"}${dmNpcSheets.length ? ` · ${dmNpcSheets.length} full NPC sheet${dmNpcSheets.length === 1 ? "" : "s"}` : ""}`;

  for (const player of players) {
    const record = rosterSheets.find((sheet) => sheet.owner_id === player.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `roster-button${record?.id === activeRecord?.id ? " is-active" : ""}${record ? "" : " is-empty"}`;
    const name = document.createElement("strong");
    name.textContent = record?.character_name || player.display_name;
    const caption = document.createElement("small");
    caption.textContent = record
      ? `${player.display_name}${record.player_full_edit_enabled ? " · full editing enabled" : ""}`
      : "+ Create character sheet";
    button.append(name, caption);
    button.addEventListener("click", async () => {
      if (record) await loadRecord(record, true);
      else await createSheetFor(player);
    });
    const entry = document.createElement("div");
    entry.className = "roster-player-entry";
    const rename = document.createElement("button");
    rename.type = "button"; rename.className = "roster-profile-rename"; rename.textContent = "Rename";
    rename.title = "Change this player's portal username";
    rename.addEventListener("click", (event) => { event.stopPropagation(); void renamePlayerProfile(player); });
    entry.append(button, rename);
    elements.rosterList.append(entry);
  }
  for (const record of dmNpcSheets.sort((a, b) => a.character_name.localeCompare(b.character_name))) {
    const entry = document.createElement("div");
    entry.className = "roster-npc-entry";
    const button = document.createElement("button");
    button.type = "button";
    button.className = `roster-button roster-button--npc${record.id === activeRecord?.id ? " is-active" : ""}`;
    const name = document.createElement("strong"); name.textContent = record.character_name;
    const caption = document.createElement("small"); caption.textContent = "DM-controlled full NPC sheet";
    button.append(name, caption);
    button.addEventListener("click", () => void loadRecord(record, true));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "roster-npc-delete";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${record.character_name}'s full NPC sheet`);
    remove.title = "Delete full NPC sheet";
    remove.addEventListener("click", () => void deleteFullNpcSheet(record));
    const quick = document.createElement("button");
    quick.type = "button"; quick.className = "roster-npc-quick"; quick.textContent = "Quick build";
    quick.title = "Return this NPC to an editable Bestiary quick build";
    quick.addEventListener("click", () => void returnFullNpcToQuickBuild(record));
    entry.append(button, quick, remove);
    elements.rosterList.append(entry);
  }
  renderPlayerEditAccess();
  if (partyBagAvailable) renderPartyBag();
}

async function returnFullNpcToQuickBuild(record) {
  if (!isDm() || !record?.source_creature_id) { notify("This full sheet is not linked to a Bestiary creature."); return; }
  if (!window.confirm(`Return ${record.character_name} to a Bestiary quick build? The latest full-sheet values will be retained, and the full roster sheet will be removed.`)) return;
  if (activeRecord?.id === record.id && dirty) await saveSheet();
  await syncFullNpcToBestiary(record);
  const source = await supabase.from("dm_creatures").select("data").eq("id", record.source_creature_id).single();
  if (source.error) { notify(friendlyError(source.error)); return; }
  const quickData = { ...(source.data.data || {}), mode: "quick", activeRoster: false };
  const update = await supabase.from("dm_creatures").update({ data: quickData, build_mode: "quick", updated_by: currentUser.id }).eq("id", record.source_creature_id);
  if (update.error) { notify(friendlyError(update.error)); return; }
  await deleteFullNpcSheet(record, { ask: false, announce: false, deleteLinkedCreature: false });
  await bestiaryController.loadData?.();
  elements.bestiaryToggle.click();
  notify(`${record.character_name} is back in Bestiary & NPCs as a quick build.`);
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
    .select(SHEET_COLUMNS)
    .single();
  if (error) {
    notify(friendlyError(error));
    return;
  }
  rosterSheets.push(data);
  await syncPublicRosterSources();
  await loadRecord(data);
  renderRosterSelection();
  notify(`Character sheet created for ${player.display_name}.`);
}

async function createCharacterSheetFromNpcRecord(creatureRecord) {
  if (!isDm() || !creatureRecord?.id) return null;
  const existing = rosterSheets.find((sheet) => sheet.source_creature_id === creatureRecord.id);
  if (existing) {
    await bestiaryController.close();
    await loadRecord(existing, true);
    notify(`${existing.character_name} already has a full character sheet; it is open now.`);
    return existing;
  }
  const converted = normalizeSheet(
    characterSheetFromNpc(creatureRecord.data, defaultSheet("DM-controlled NPC")),
    "DM-controlled NPC",
  );
  const bestiaryData = structuredClone(creatureRecord.data || {});
  bestiaryData.activeRoster = false;
  bestiaryData.mode = "full";
  const { data, error } = await supabase.from("character_sheets").insert({
    owner_id: null,
    player_name: "DM-controlled NPC",
    character_name: converted.identity.name,
    data: converted,
    sheet_kind: "dm-npc",
    source_creature_id: creatureRecord.id,
    updated_by: currentUser.id,
  }).select(SHEET_COLUMNS).single();
  if (error) {
    notify(error.message?.includes("sheet_kind") || error.message?.includes("owner_id") || error.message?.includes("source_creature_id")
      ? "Run dm-table-controls-upgrade.sql in Supabase before creating a full NPC character sheet."
      : friendlyError(error));
    return null;
  }
  const sourceUpdate = await supabase.from("dm_creatures").update({ data: bestiaryData, build_mode: "full", updated_by: currentUser.id }).eq("id", creatureRecord.id);
  if (sourceUpdate.error) {
    await supabase.from("character_sheets").delete().eq("id", data.id);
    notify(friendlyError(sourceUpdate.error));
    return null;
  }
  rosterSheets.push(data);
  await syncPublicRosterSources();
  await bestiaryController.close();
  await loadRecord(data);
  renderRosterSelection();
  notify(`${data.character_name} now has a complete DM-controlled character sheet.`);
  return data;
}

async function deleteFullNpcSheet(record, { ask = true, announce = true, deleteLinkedCreature = true } = {}) {
  if (!isDm() || !record || (record.sheet_kind !== "dm-npc" && record.owner_id)) return false;
  if (ask && !window.confirm(`Delete ${record.character_name}${deleteLinkedCreature ? " from both the campaign roster and Bestiary & NPCs" : "'s full character sheet"}? This cannot be undone.`)) return false;
  if (activeRecord?.id === record.id) { clearTimeout(saveTimer); dirty = false; }
  const { error } = await supabase.from("character_sheets").delete().eq("id", record.id);
  if (error) {
    notify(error.message?.toLowerCase().includes("permission") || error.code === "42501"
      ? "Rerun dm-table-controls-upgrade.sql in Supabase to enable DM deletion of converted NPC sheets."
      : friendlyError(error));
    return false;
  }
  if (deleteLinkedCreature && record.source_creature_id) await supabase.from("dm_creatures").delete().eq("id", record.source_creature_id);
  rosterSheets = rosterSheets.filter((sheet) => sheet.id !== record.id);
  if (activeRecord?.id === record.id) {
    clearSheet();
    const next = rosterSheets[0];
    if (next) await loadRecord(next);
  }
  renderRosterSelection();
  await syncPublicRosterSources();
  if (announce) notify(`${record.character_name}'s full NPC sheet was deleted.`);
  return true;
}

async function deleteBestiaryCreatureWithLinkedSheet(creatureRecord) {
  if (!isDm() || !creatureRecord?.id) return false;
  const name = creatureRecord.data?.name || creatureRecord.name || "this creature";
  if (!window.confirm(`Delete ${name} from Bestiary & NPCs? This cannot be undone.`)) return false;
  const linkedSheet = rosterSheets.find((sheet) => sheet.source_creature_id === creatureRecord.id);
  if (linkedSheet) {
    const removedSheet = await deleteFullNpcSheet(linkedSheet, { ask: false, announce: false, deleteLinkedCreature: false });
    if (!removedSheet) return false;
  }
  const { error } = await supabase.from("dm_creatures").delete().eq("id", creatureRecord.id);
  if (error) { notify(error.message || "The creature could not be deleted."); return false; }
  await syncPublicRosterSources();
  return true;
}

function applyPortalTheme(theme) {
  const resolved = PORTAL_THEMES.has(theme) ? theme : "tandora";
  document.body.dataset.portalTheme = resolved;
  if (elements.accountTheme) elements.accountTheme.value = resolved;
}

function activeSheetProfile() {
  return rosterProfiles.find((profile) => profile.id === activeRecord?.owner_id)
    || mailboxProfiles.find((profile) => profile.id === activeRecord?.owner_id)
    || (activeRecord?.owner_id === currentProfile?.id ? currentProfile : null);
}

function renderCharacterPortrait() {
  const profile = activeSheetProfile();
  const url = String(profile?.portrait_url || sheetState?.identity?.portraitUrl || "").trim();
  elements.characterPortrait.hidden = !url;
  elements.monogram.hidden = Boolean(url);
  if (url) { elements.characterPortrait.src = url; elements.characterPortrait.alt = `${sheetState?.identity?.name || "Character"} portrait`; }
}

function renderAccountSettings() {
  if (!currentProfile) return;
  elements.accountDisplayName.value = currentProfile.display_name || "";
  applyPortalTheme(currentProfile.sheet_theme);
  const portrait = String(currentProfile.portrait_url || "");
  elements.accountPortraitPreview.hidden = !portrait;
  elements.accountPortraitMonogram.hidden = Boolean(portrait);
  elements.accountPortraitMonogram.textContent = (currentProfile.display_name || "?").slice(0, 1).toUpperCase();
  if (portrait) elements.accountPortraitPreview.src = portrait;
}

async function saveAccountSettings() {
  const displayName = elements.accountDisplayName.value.trim();
  if (!displayName) { notify("Enter a display name first."); return; }
  elements.accountSettingsSave.disabled = true;
  let portraitUrl = currentProfile.portrait_url || "";
  const file = elements.accountPortraitFile.files?.[0];
  if (file) {
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      notify("Choose a PNG, JPG, WebP, or GIF no larger than 5 MB."); elements.accountSettingsSave.disabled = false; return;
    }
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${currentUser.id}/portrait.${extension}`;
    const upload = await supabase.storage.from("character-portraits").upload(path, file, { upsert: true, contentType: file.type });
    if (upload.error) { notify("Portrait upload failed. Run portal-accounts-mailbox.sql in Supabase, then try again."); elements.accountSettingsSave.disabled = false; return; }
    portraitUrl = `${supabase.storage.from("character-portraits").getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  }
  const theme = PORTAL_THEMES.has(elements.accountTheme.value) ? elements.accountTheme.value : "tandora";
  const result = await supabase.from("profiles").update({ display_name: displayName, portrait_url: portraitUrl, sheet_theme: theme }).eq("id", currentUser.id).select("id, display_name, role, portrait_url, sheet_theme").single();
  elements.accountSettingsSave.disabled = false;
  if (result.error) { notify(/sheet_theme|portrait_url/i.test(result.error.message || "") ? "Run portal-accounts-mailbox.sql in Supabase before saving account changes." : friendlyError(result.error)); return; }
  currentProfile = result.data;
  const index = rosterProfiles.findIndex((profile) => profile.id === currentProfile.id);
  if (index >= 0) rosterProfiles[index] = currentProfile;
  elements.welcomeName.textContent = currentProfile.display_name;
  applyPortalTheme(theme); renderAccountSettings(); renderCharacterPortrait();
  await syncPublicRosterSources(); renderRosterSelection();
  notify("Account name, portrait, and theme saved.");
}

async function renamePlayerProfile(profile) {
  if (!isDm() || !profile || profile.role !== "player") return;
  const next = window.prompt(`Change ${profile.display_name}'s portal username:`, profile.display_name)?.trim();
  if (!next || next === profile.display_name) return;
  const result = await supabase.from("profiles").update({ display_name: next }).eq("id", profile.id).select("id, display_name, role, portrait_url, sheet_theme").single();
  if (result.error) { notify(friendlyError(result.error)); return; }
  Object.assign(profile, result.data);
  const sheet = rosterSheets.find((record) => record.owner_id === profile.id);
  if (sheet) { sheet.player_name = next; await supabase.from("character_sheets").update({ player_name: next }).eq("id", sheet.id); }
  renderRosterSelection(); await syncPublicRosterSources(); notify(`Username changed to ${next}.`);
}

function mailboxProfileName(id) {
  return mailboxProfiles.find((profile) => profile.id === id)?.display_name
    || rosterProfiles.find((profile) => profile.id === id)?.display_name
    || (id === currentProfile?.id ? currentProfile.display_name : "Portal user");
}

function renderMailbox() {
  elements.mailboxRecipient.replaceChildren();
  const recipients = mailboxProfiles.filter((profile) => profile.id !== currentUser?.id && (isDm() ? profile.role === "player" : profile.role === "dm"));
  for (const profile of recipients) { const option = document.createElement("option"); option.value = profile.id; option.textContent = profile.display_name; elements.mailboxRecipient.append(option); }
  const unread = mailboxMessages.filter((message) => message.recipient_id === currentUser?.id && !message.read_at).length;
  elements.mailboxUnreadCount.textContent = String(unread);
  const filter = elements.mailboxFilter.value;
  const visible = mailboxMessages.filter((message) => filter === "all"
    || (filter === "inbox" && message.recipient_id === currentUser.id)
    || (filter === "sent" && message.sender_id === currentUser.id)
    || (filter === "requests" && message.message_kind !== "message")
    || (filter === "unread" && message.recipient_id === currentUser.id && !message.read_at));
  elements.mailboxList.replaceChildren();
  for (const message of visible) {
    const card = document.createElement("article"); card.className = `mailbox-message${!message.read_at && message.recipient_id === currentUser.id ? " is-unread" : ""}`;
    const heading = document.createElement("header");
    const title = document.createElement("div"); title.innerHTML = `<strong></strong><small></small>`; title.querySelector("strong").textContent = message.subject; title.querySelector("small").textContent = `${message.sender_id === currentUser.id ? "To" : "From"}: ${mailboxProfileName(message.sender_id === currentUser.id ? message.recipient_id : message.sender_id)} · ${new Date(message.created_at).toLocaleString()}`;
    const badge = document.createElement("span"); badge.textContent = message.message_kind === "message" ? (message.read_at ? "Message" : "New") : `${message.message_kind.replace("_", " ")} · ${message.request_status}`;
    heading.append(title, badge);
    const body = document.createElement("p"); body.textContent = message.body;
    const actions = document.createElement("div"); actions.className = "mailbox-message-actions";
    const reply = document.createElement("button"); reply.type = "button"; reply.className = "text-button"; reply.textContent = "Reply"; reply.addEventListener("click", () => { elements.mailboxRecipient.value = message.sender_id === currentUser.id ? message.recipient_id : message.sender_id; elements.mailboxKind.value = "message"; elements.mailboxSubject.value = `Re: ${message.subject.replace(/^Re:\s*/i, "")}`; elements.mailboxBody.focus(); }); actions.append(reply);
    if (isDm() && message.message_kind !== "message" && message.request_status === "open") {
      for (const status of ["approved", "declined", "closed"]) { const button = document.createElement("button"); button.type = "button"; button.className = "text-button"; button.textContent = titleWords(status); button.addEventListener("click", async () => { await supabase.from("portal_mailbox_messages").update({ request_status: status }).eq("id", message.id); await loadMailbox({ quiet: true }); }); actions.append(button); }
    }
    card.append(heading, body, actions); elements.mailboxList.append(card);
  }
  if (!visible.length) { const empty = document.createElement("p"); empty.className = "inventory-empty"; empty.textContent = mailboxAvailable ? "No messages in this view." : "Run portal-accounts-mailbox.sql in Supabase to enable private campaign messages."; elements.mailboxList.append(empty); }
}

async function loadMailbox({ quiet = false } = {}) {
  const [profilesResult, messagesResult] = await Promise.all([
    supabase.from("profiles").select("id, display_name, role, portrait_url, sheet_theme").order("display_name"),
    supabase.from("portal_mailbox_messages").select("*").order("created_at", { ascending: false }).limit(250),
  ]);
  mailboxProfiles = profilesResult.data || [];
  if (messagesResult.error) { mailboxAvailable = false; mailboxMessages = []; if (!quiet && !/does not exist|schema cache/i.test(messagesResult.error.message || "")) notify(friendlyError(messagesResult.error)); renderMailbox(); return false; }
  mailboxAvailable = true; mailboxMessages = messagesResult.data || []; renderMailbox(); return true;
}

function unsubscribeMailbox() { if (mailboxChannel && supabase) supabase.removeChannel(mailboxChannel); mailboxChannel = null; }
function subscribeToMailbox() {
  unsubscribeMailbox(); if (!mailboxAvailable) return;
  mailboxChannel = supabase.channel(`portal-mailbox-${currentUser.id}`).on("postgres_changes", { event: "*", schema: "public", table: "portal_mailbox_messages" }, () => void loadMailbox({ quiet: true })).subscribe();
}

async function openMailbox() {
  elements.mailboxPanel.hidden = false; elements.mailboxToggle.setAttribute("aria-expanded", "true");
  const unreadIds = mailboxMessages.filter((message) => message.recipient_id === currentUser.id && !message.read_at).map((message) => message.id);
  if (unreadIds.length) { await supabase.from("portal_mailbox_messages").update({ read_at: new Date().toISOString() }).in("id", unreadIds); await loadMailbox({ quiet: true }); }
}

async function fetchPortalData() {
  const myRoute = ++routeRevision;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, role, portrait_url, sheet_theme")
    .eq("id", currentUser.id)
    .single();
  if (myRoute !== routeRevision) return;
  if (profileError) throw new Error("Your portal profile is missing. Ask the DM to finish setting up your account.");

  currentProfile = profile;
  applyPortalTheme(profile.sheet_theme);
  renderAccountSettings();
  await loadPublicCampaignRoster({ quiet: true });
  subscribeToPublicRoster();
  await loadCampaignSpellbook({ quiet: true });
  subscribeToCampaignSpellbook();
  await loadMailbox({ quiet: true });
  subscribeToMailbox();
  await loadPartyBag();
  await loadPartyCompanions();
  loadDicePreference();
  loadHelperPreference();
  loadSheetViewPreference();
  initCollapsibleSections();
  initializeLayoutDropZones();
  initializeToolbarLayout();
  loadRollHistoryCreaturePreference();
  loadRollHistory();
  await loadSharedRollHistory();
  subscribeToRollFeed();
  loadMessageHistory();
  await loadPrivateDeathSaveHistory();
  subscribeToPrivateDeathSaves();
  elements.welcomeName.textContent = profile.display_name;
  elements.roleBadge.textContent = profile.role === "dm" ? "DM / Admin" : "Player";
  elements.dmPanel.hidden = profile.role !== "dm";
  elements.messageHistoryToggle.hidden = profile.role !== "dm";
  elements.privateDeathHistoryToggle.hidden = profile.role !== "dm";
  bestiaryController.setEnabled(profile.role === "dm");
  elements.signOut.hidden = false;
  applyRolePermissions();
  setConnection("Connected securely");
  showView("portal-view");

  if (profile.role === "dm") {
    const [profilesResult, sheetsResult] = await Promise.all([
      supabase.from("profiles").select("id, display_name, role, portrait_url, sheet_theme").order("display_name"),
      supabase.from("character_sheets").select(SHEET_COLUMNS).order("character_name"),
    ]);
    if (profilesResult.error) throw profilesResult.error;
    if (sheetsResult.error) throw sheetsResult.error;
    rosterProfiles = profilesResult.data || [];
    rosterSheets = sheetsResult.data || [];
    await syncPublicRosterSources();
    subscribeToPublicRoster();
    renderRosterSelection();
    const preferredRecord = rosterSheets.find((record) => record.id === preferredSheetId());
    if (rosterSheets.length) await loadRecord(preferredRecord || rosterSheets[0]);
    else clearSheet();
  } else {
    const { data: record, error } = await supabase
      .from("character_sheets")
      .select(SHEET_COLUMNS)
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
    bestiaryController.setEnabled(false);
    helperMode = false;
    renderHelperMode();
    rollHistory = [];
    elements.rollHistoryPanel.hidden = true;
    messageHistory = [];
    elements.messageHistoryPanel.hidden = true;
    elements.messageHistoryToggle.hidden = true;
    privateDeathSaveHistory = [];
    privateDeathSaveAvailable = false;
    elements.privateDeathHistoryPanel.hidden = true;
    elements.privateDeathHistoryToggle.hidden = true;
    renderPrivateDeathSaveHistory();
    renderMessageHistory();
    sheetSnapshots = [];
    snapshotLoadError = "";
    elements.versionHistoryPanel.hidden = true;
    renderSheetSnapshots();
    rosterProfiles = [];
    rosterSheets = [];
    unsubscribeRealtime();
    unsubscribeRollFeed();
    unsubscribePartyBag();
    unsubscribePartyCompanions();
    unsubscribeCampaignSpellbook();
    unsubscribePublicRoster();
    unsubscribePrivateDeathSaves();
    unsubscribeMailbox();
    sharedRollsEnabled = false;
    latestSharedRollTimestamp = "";
    partyBagRecord = null;
    partyBagContents = [];
    partyBagAvailable = false;
    partyCompanions = [];
    partyCompanionsAvailable = false;
    partyCompanionsHidden = false;
    renderPartyCompanions();
    campaignSpells = [];
    campaignSpellbookAvailable = false;
    mailboxMessages = [];
    mailboxProfiles = [];
    mailboxAvailable = false;
    elements.mailboxPanel.hidden = true;
    renderMailbox();
    publicRosterEntries = [];
    publicRosterAvailable = false;
    renderPublicCampaignRoster();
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
  if (!(await bestiaryController.saveActive())) return;
  await supabase.auth.signOut();
});
elements.accountSettingsToggle.addEventListener("click", () => { renderAccountSettings(); elements.accountSettingsPanel.hidden = !elements.accountSettingsPanel.hidden; elements.accountSettingsToggle.setAttribute("aria-expanded", String(!elements.accountSettingsPanel.hidden)); });
elements.accountSettingsClose.addEventListener("click", () => { elements.accountSettingsPanel.hidden = true; elements.accountSettingsToggle.setAttribute("aria-expanded", "false"); });
elements.accountTheme.addEventListener("change", () => applyPortalTheme(elements.accountTheme.value));
elements.accountPortraitFile.addEventListener("change", () => {
  const file = elements.accountPortraitFile.files?.[0]; if (!file) return;
  const url = URL.createObjectURL(file); elements.accountPortraitPreview.src = url; elements.accountPortraitPreview.hidden = false; elements.accountPortraitMonogram.hidden = true;
});
elements.accountSettingsSave.addEventListener("click", () => void saveAccountSettings());
elements.mailboxToggle.addEventListener("click", () => { if (elements.mailboxPanel.hidden) void openMailbox(); else { elements.mailboxPanel.hidden = true; elements.mailboxToggle.setAttribute("aria-expanded", "false"); } });
elements.mailboxClose.addEventListener("click", () => { elements.mailboxPanel.hidden = true; elements.mailboxToggle.setAttribute("aria-expanded", "false"); });
elements.mailboxFilter.addEventListener("change", renderMailbox);
elements.mailboxCompose.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!mailboxAvailable) { notify("Run portal-accounts-mailbox.sql in Supabase to enable the mailbox."); return; }
  const payload = { recipient_id: elements.mailboxRecipient.value, message_kind: elements.mailboxKind.value, subject: elements.mailboxSubject.value.trim(), body: elements.mailboxBody.value.trim() };
  const result = await supabase.from("portal_mailbox_messages").insert(payload);
  if (result.error) { notify(friendlyError(result.error)); return; }
  elements.mailboxSubject.value = ""; elements.mailboxBody.value = ""; elements.mailboxKind.value = "message"; await loadMailbox({ quiet: true }); notify("Private message sent.");
});
elements.inventoryBrowserOpen.addEventListener("click", () => openEquipmentBrowser("inventory"));
elements.bagBrowserOpen.addEventListener("click", () => openEquipmentBrowser("bag"));
elements.weaponBrowserOpen.addEventListener("click", () => openEquipmentBrowser("weapons"));
elements.equipmentBrowserClose.addEventListener("click", closeEquipmentBrowser);
elements.equipmentBrowserBackdrop.addEventListener("click", closeEquipmentBrowser);
elements.equipmentBrowserSearch.addEventListener("input", renderEquipmentBrowser);
elements.helperModeToggle.addEventListener("click", () => {
  helperMode = !helperMode;
  saveHelperPreference();
  notify(helperMode ? "New-player guide on. Choose what you want to do." : "New-player guide off.", { record: false });
});
elements.sheetModeToggle.addEventListener("click", () => {
  sheetViewMode = sheetViewMode === "play" ? "edit" : "play";
  trainingEditMode = false;
  saveSheetViewPreference();
  if (sheetState) renderDerivedValues();
  notify(sheetViewMode === "play" ? "Clean play view on." : "Editing controls are visible.", { record: false });
});
elements.layoutReset.addEventListener("click", () => {
  if (!sheetState || !currentUser) return;
  delete sheetState.settings.layouts[currentUser.id];
  if (isDm()) {
    try { localStorage.removeItem(toolbarOrderStorageKey()); } catch { /* The visible reset still works. */ }
    const toolbar = document.querySelector(".save-cluster");
    for (const id of ["helper-mode-toggle", "sheet-mode-toggle", "dice-mode-toggle", "quick-dice-toggle", "bestiary-toggle", "mailbox-toggle", "account-settings-toggle", "roll-history-toggle", "message-history-toggle", "private-death-history-toggle", "version-history-toggle", "layout-reset", "save-state"]) {
      const child = $(id); if (child?.parentElement === toolbar) toolbar.append(child);
    }
  }
  applySheetLayout();
  markDirty();
  notify("This user's sheet layout has been reset.", { record: false });
});
elements.deathLockOverride.addEventListener("change", () => {
  if (!isDm() || !sheetState) return;
  sheetState.settings.deathLockOverride = elements.deathLockOverride.checked;
  applyRolePermissions();
  applyDeathAndConditionState();
  markDirty();
  notify(sheetState.settings.deathLockOverride ? "The zero-HP player lock is overridden." : "Automatic zero-HP locking is active.", { record: false });
});
for (const button of elements.helperModePanel.querySelectorAll("[data-helper-target]")) {
  button.addEventListener("click", () => activateHelperTarget(button.dataset.helperTarget));
}
elements.diceModeToggle.addEventListener("click", () => {
  physicalDice = !physicalDice;
  saveDicePreference();
  notify(physicalDice
    ? "Physical dice mode on — roll buttons now show dice instructions."
    : "Digital dice mode on — roll buttons now generate results.");
});
elements.physicalRollCancel.addEventListener("click", closePhysicalRollPrompt);
elements.physicalRollBackdrop.addEventListener("click", closePhysicalRollPrompt);
elements.physicalRollForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!pendingPhysicalRoll) return;
  const values = Object.fromEntries(pendingPhysicalRoll.fields.map((field) => {
    const control = elements.physicalRollFields.querySelector(`[name="${field.key}"]`);
    return [field.key, Number(control?.value) || 0];
  }));
  const callback = pendingPhysicalRoll.onSubmit;
  closePhysicalRollPrompt();
  callback(values);
});
elements.quickDiceToggle.addEventListener("click", () => {
  elements.quickDicePanel.hidden = !elements.quickDicePanel.hidden;
  elements.quickDiceToggle.setAttribute("aria-expanded", String(!elements.quickDicePanel.hidden));
  if (!elements.quickDicePanel.hidden) elements.quickDiceExpression.focus();
});
elements.quickDiceClose.addEventListener("click", () => {
  elements.quickDicePanel.hidden = true;
  elements.quickDiceToggle.setAttribute("aria-expanded", "false");
});
elements.quickDiceRoll.addEventListener("click", rollQuickDice);
elements.quickDiceExpression.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  rollQuickDice();
});
for (const button of elements.quickDicePanel.querySelectorAll("[data-dice-preset]")) {
  button.addEventListener("click", () => {
    elements.quickDiceExpression.value = button.dataset.dicePreset;
    elements.quickDiceLabel.value = button.dataset.diceLabel || `Quick ${button.textContent.trim()}`;
    rollQuickDice();
  });
}
elements.partyCompanionsToggle.addEventListener("click", () => {
  partyCompanionsHidden = !partyCompanionsHidden;
  savePartyCompanionPreference();
  renderPartyCompanions();
});
elements.rollHistoryToggle.addEventListener("click", () => {
  elements.rollHistoryPanel.hidden = !elements.rollHistoryPanel.hidden;
  if (!elements.rollHistoryPanel.hidden) {
    elements.messageHistoryPanel.hidden = true;
    elements.privateDeathHistoryPanel.hidden = true;
    elements.versionHistoryPanel.hidden = true;
  }
});
elements.rollHistoryClose.addEventListener("click", () => {
  elements.rollHistoryPanel.hidden = true;
});
elements.rollHistoryCreatureToggle.addEventListener("change", () => {
  showCreatureRolls = elements.rollHistoryCreatureToggle.checked;
  saveRollHistoryCreaturePreference();
  renderRollHistory();
});
elements.rollHistoryClear.addEventListener("click", async () => {
  if (sharedRollsEnabled) {
    if (!isDm()) return;
    if (rollHistory.length && !window.confirm("Clear the shared campaign dice history for everyone?")) return;
    elements.rollHistoryClear.disabled = true;
    const { error } = await supabase
      .from("dice_rolls")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    elements.rollHistoryClear.disabled = false;
    if (error) {
      notify("The shared roll history could not be cleared. Please try again.", { record: false });
      return;
    }
    rollHistory = [];
    saveRollHistory();
    renderRollHistory();
    notify("Shared campaign dice history cleared.", { record: false });
    return;
  }
  if (rollHistory.length && !window.confirm("Clear this browser's dice roll history?")) return;
  rollHistory = [];
  saveRollHistory();
  renderRollHistory();
  notify("Dice roll history cleared.", { record: false });
});
elements.messageHistoryToggle.addEventListener("click", () => {
  if (!isDm()) return;
  elements.messageHistoryPanel.hidden = !elements.messageHistoryPanel.hidden;
  if (!elements.messageHistoryPanel.hidden) {
    elements.rollHistoryPanel.hidden = true;
    elements.privateDeathHistoryPanel.hidden = true;
    elements.versionHistoryPanel.hidden = true;
  }
});
elements.messageHistoryClose.addEventListener("click", () => {
  elements.messageHistoryPanel.hidden = true;
});
elements.messageHistoryClear.addEventListener("click", () => {
  if (!isDm()) return;
  if (messageHistory.length && !window.confirm("Clear this browser's DM message history?")) return;
  messageHistory = [];
  saveMessageHistory();
  renderMessageHistory();
  notify("Message history cleared.", { record: false });
});
elements.privateDeathHistoryToggle.addEventListener("click", () => {
  if (!isDm()) return;
  elements.privateDeathHistoryPanel.hidden = !elements.privateDeathHistoryPanel.hidden;
  if (!elements.privateDeathHistoryPanel.hidden) {
    elements.rollHistoryPanel.hidden = true;
    elements.messageHistoryPanel.hidden = true;
    elements.versionHistoryPanel.hidden = true;
  }
});
elements.privateDeathHistoryClose.addEventListener("click", () => {
  elements.privateDeathHistoryPanel.hidden = true;
});
elements.privateDeathHistoryClear.addEventListener("click", () => clearPrivateDeathSaves());
elements.versionHistoryToggle.addEventListener("click", () => {
  elements.versionHistoryPanel.hidden = !elements.versionHistoryPanel.hidden;
  if (!elements.versionHistoryPanel.hidden) {
    elements.rollHistoryPanel.hidden = true;
    elements.messageHistoryPanel.hidden = true;
    elements.privateDeathHistoryPanel.hidden = true;
  }
});
elements.versionHistoryClose.addEventListener("click", () => {
  elements.versionHistoryPanel.hidden = true;
});
elements.snapshotCreate.addEventListener("click", async () => {
  const snapshot = await createSheetSnapshot(elements.snapshotLabel.value);
  if (!snapshot) return;
  elements.snapshotLabel.value = "";
});
elements.snapshotLabel.addEventListener("keydown", async (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  const snapshot = await createSheetSnapshot(elements.snapshotLabel.value);
  if (!snapshot) return;
  elements.snapshotLabel.value = "";
});
elements.addAttackButton.addEventListener("click", addAttack);
elements.addCustomCondition.addEventListener("click", () => {
  const condition = elements.customCondition.value.trim();
  if (!condition) return;
  if (!sheetState.conditions.some((item) => item.toLowerCase() === condition.toLowerCase())) sheetState.conditions.push(condition);
  elements.customCondition.value = "";
  renderConditions();
  applyDeathAndConditionState();
  markDirty();
});
elements.customCondition.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  elements.addCustomCondition.click();
});
elements.exhaustionLevel.addEventListener("change", () => {
  sheetState.exhaustion = Math.min(6, Math.max(0, Number(elements.exhaustionLevel.value) || 0));
  renderConditions();
  applyDeathAndConditionState();
  markDirty();
  notify(sheetState.exhaustion ? `Exhaustion set to level ${sheetState.exhaustion}.` : "Exhaustion cleared.");
});
elements.rollDeathSave.addEventListener("click", makeDeathSave);
elements.privateDeathSavesEnabled.addEventListener("change", () => {
  if (!canEditCharacterBuild()) return;
  sheetState.settings.privateDeathSaves.enabled = elements.privateDeathSavesEnabled.checked;
  renderDeathSavePrivacy();
  markDirty();
  notify(elements.privateDeathSavesEnabled.checked
    ? "Secret death saves enabled. Players roll for themselves and privately receive only the code phrase; the DM may also roll for them."
    : "Visible death saves restored.", { record: false });
});
elements.privateDeathRevealResult.addEventListener("change", () => {
  if (!canEditCharacterBuild()) return;
  sheetState.settings.privateDeathSaves.revealRollToPlayer = elements.privateDeathRevealResult.checked;
  markDirty();
  notify(elements.privateDeathRevealResult.checked
    ? "The rolling player will privately see their d20, outcome, and code phrase."
    : "The rolling player will privately see only the code phrase.", { record: false });
});
for (const [control, field, fallback] of [
  [elements.privateDeathSuccessCode, "successCode", "Long live the Black Pearl"],
  [elements.privateDeathFailureCode, "failureCode", "Dead men tell no tales"],
]) {
  control.addEventListener("input", () => {
    if (!canEditCharacterBuild()) return;
    sheetState.settings.privateDeathSaves[field] = control.value.slice(0, 160);
    markDirty();
  });
  control.addEventListener("change", () => {
    if (!canEditCharacterBuild()) return;
    sheetState.settings.privateDeathSaves[field] = control.value.trim().slice(0, 160) || fallback;
    renderDeathSavePrivacy();
    markDirty();
  });
}
elements.inventoryCatalogSearch.addEventListener("focus", () => renderInventoryCatalogResults(true));
elements.inventoryCatalogSearch.addEventListener("input", () => {
  inventoryCatalogSelectedId = "";
  renderInventoryCatalogResults(true);
});
elements.inventoryCatalogSearch.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    renderInventoryCatalogResults(false);
    elements.inventoryCatalogSearch.blur();
    return;
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    elements.inventoryCatalogResults.querySelector(".inventory-catalog-option")?.focus();
    return;
  }
  if (event.key !== "Enter") return;
  event.preventDefault();
  addInventoryCatalogItem({ useFirstMatch: true });
});
elements.addInventoryItem.addEventListener("click", () => addInventoryCatalogItem());
document.addEventListener("pointerdown", (event) => {
  if (!elements.inventoryCatalogPicker.contains(event.target) && event.target !== elements.addInventoryItem) {
    renderInventoryCatalogResults(false);
  }
});
elements.partyBagCarrier.addEventListener("change", assignPartyBagCarrier);
elements.playerFullEditToggle.addEventListener("change", setPlayerFullEditAccess);
elements.fullNpcHideRolls.addEventListener("change", () => {
  if (!isDm() || activeRecord?.sheet_kind !== "dm-npc" || !sheetState) return;
  sheetState.settings.hideNpcRollsFromPlayers = elements.fullNpcHideRolls.checked;
  markDirty();
  notify(elements.fullNpcHideRolls.checked
    ? `${sheetState.identity.name}'s rolls are now DM-only.`
    : `${sheetState.identity.name}'s rolls may now appear in the shared player feed.`, { record: false });
});
elements.addCompanionButton.addEventListener("click", () => {
  if (!canEditCharacterBuild()) return;
  const companion = elements.companionPreset.value === "cat" ? catCompanion() : blankCompanion();
  sheetState.companions.push(normalizeCompanion(companion));
  renderCompanions();
  markDirty();
  elements.companionsList.querySelector(".companion-card:last-child .companion-identity input")?.focus();
  notify(elements.companionPreset.value === "cat" ? "Cat familiar added. Rename Donus if this is for another character." : "Custom companion added.");
});
elements.lifeLegendAdd.addEventListener("click", addLifeLegendEntry);
elements.lifeLegendEntry.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") addLifeLegendEntry();
});
elements.addCustomFeature.addEventListener("click", () => {
  if (!canEditCharacterBuild()) return;
  sheetState.customFeatures.push({
    id: makeEntryId(), name: "New Custom Feature", source: "Tandora Homebrew", level: 0,
    uses: "", recharge: "", description: "", statBonuses: normalizeTemporaryStatBonuses(), grantedSpells: [],
  });
  renderCustomFeatures();
  applyRolePermissions();
  markDirty();
  elements.customFeatureEditors.querySelector(".custom-feature-editor:last-child input")?.focus();
});
elements.addSpellButton.addEventListener("click", addSpell);
elements.newSpellName.addEventListener("input", syncSpellCatalogMatch);
elements.newSpellName.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  addSpell();
});
elements.spellBrowserOpen.addEventListener("click", openSpellBrowser);
elements.spellBrowserClose.addEventListener("click", closeSpellBrowser);
elements.spellBrowserBackdrop.addEventListener("click", closeSpellBrowser);
elements.spellBrowserSearch.addEventListener("input", renderSpellBrowser);
for (const filter of [elements.spellBrowserLevel, elements.spellBrowserClass, elements.spellBrowserSchool]) {
  filter.addEventListener("change", renderSpellBrowser);
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !elements.spellBrowserPanel.hidden) closeSpellBrowser();
});
elements.customSpellToggle.addEventListener("click", () => {
  elements.customSpellBuilder.hidden = !elements.customSpellBuilder.hidden;
  elements.customSpellToggle.textContent = elements.customSpellBuilder.hidden ? "Create a custom spell" : "Hide custom spell builder";
  if (!elements.customSpellBuilder.hidden) elements.customSpellName.focus();
});
elements.customSpellCancel.addEventListener("click", () => {
  elements.customSpellBuilder.hidden = true;
  elements.customSpellToggle.textContent = "Create a custom spell";
});
elements.customSpellAdd.addEventListener("click", addCustomSpell);
elements.shortRestButton.addEventListener("click", () => {
  const restoredResources = restoreClassResources("short");
  const slotProgression = calculateSpellSlotProgression(sheetState?.identity?.className, sheetState?.identity?.subclass, sheetState?.identity?.level);
  const restoredPactSlots = slotProgression?.mode === "pact" && sheetState.spellSlots.some((slot) => (Number(slot.used) || 0) > 0);
  if (restoredPactSlots) {
    for (const slot of sheetState.spellSlots) slot.used = 0;
  }
  const restoredWeaponCharges = sheetState.attacks.some((attack) => attack.usesCharges && attack.recharge === "shortRest" && attack.currentCharges < attack.maxCharges);
  const restoredItemCharges = sheetState.inventory.some((item) => item.effectSpend === "charge" && item.recharge === "shortRest" && item.currentCharges < item.maxCharges);
  const restoredItemSlots = sheetState.inventory.some((item) => item.spellcasting?.enabled && item.spellcasting.recharge === "shortRest" && item.spellcasting.slots.some((slot) => slot.used > 0));
  for (const attack of sheetState.attacks) if (attack.usesCharges && attack.recharge === "shortRest") attack.currentCharges = attack.maxCharges;
  for (const item of sheetState.inventory) {
    if (item.effectSpend === "charge" && item.recharge === "shortRest") item.currentCharges = item.maxCharges;
    if (item.spellcasting?.enabled && item.spellcasting.recharge === "shortRest") item.spellcasting.slots.forEach((slot) => { slot.used = 0; });
  }
  if (restoredResources.length || restoredPactSlots || restoredWeaponCharges || restoredItemCharges || restoredItemSlots) {
    hydrateSheet();
    markDirty();
    const restored = [...restoredResources];
    if (restoredPactSlots) restored.push("Pact Magic slots");
    if (restoredWeaponCharges) restored.push("weapon charges");
    if (restoredItemCharges) restored.push("item charges");
    if (restoredItemSlots) restored.push("item spell slots");
    notify(`Short rest complete — restored ${restored.join(", ")}.`);
  } else {
    notify("No tracked short-rest resources needed restoring.");
  }
});
elements.longRestButton.addEventListener("click", () => {
  const restoredHitPoints = (Number(sheetState.vitals.currentHp) || 0) < (Number(sheetState.vitals.maxHp) || 0) || (Number(sheetState.vitals.tempHp) || 0) > 0;
  const resetDeathSaves = (Number(sheetState.deathSaves.successes) || 0) > 0 || (Number(sheetState.deathSaves.failures) || 0) > 0;
  const expended = sheetState.spellSlots.some((slot) => (Number(slot.used) || 0) > 0);
  const expendedWeaponCharges = sheetState.attacks.some((attack) => (
    attack.usesCharges
    && ["shortRest", "longRest"].includes(attack.recharge)
    && (Number(attack.currentCharges) || 0) < (Number(attack.maxCharges) || 0)
  ));
  const expendedItemCharges = sheetState.inventory.some((item) => (
    item.effectEnabled
    && item.effectSpend === "charge"
    && ["shortRest", "longRest"].includes(item.recharge)
    && (Number(item.currentCharges) || 0) < (Number(item.maxCharges) || 0)
  ));
  const expendedItemSpellSlots = sheetState.inventory.some((item) => item.spellcasting?.enabled && item.spellcasting.slots.some((slot) => slot.used > 0));
  const expendedCompanionSpellSlots = sheetState.companions.some((companion) => companion.spellcasting?.enabled && companion.spellcasting.slots.some((slot) => slot.used > 0));
  for (const slot of sheetState.spellSlots) slot.used = 0;
  sheetState.vitals.currentHp = Math.max(1, Number(sheetState.vitals.maxHp) || 1);
  sheetState.vitals.tempHp = 0;
  sheetState.deathSaves = { successes: 0, failures: 0 };
  for (const attack of sheetState.attacks) {
    if (attack.usesCharges && ["shortRest", "longRest"].includes(attack.recharge)) attack.currentCharges = attack.maxCharges;
  }
  for (const item of sheetState.inventory) {
    if (item.effectEnabled && item.effectSpend === "charge" && ["shortRest", "longRest"].includes(item.recharge)) item.currentCharges = item.maxCharges;
    if (item.spellcasting?.enabled) item.spellcasting.slots.forEach((slot) => { slot.used = 0; });
  }
  for (const companion of sheetState.companions) {
    if (companion.spellcasting?.enabled) companion.spellcasting.slots.forEach((slot) => { slot.used = 0; });
  }
  const restoredClassResources = restoreClassResources("long");
  hydrateSheet();
  if (restoredHitPoints || resetDeathSaves || expended || expendedWeaponCharges || expendedItemCharges || expendedItemSpellSlots || expendedCompanionSpellSlots || restoredClassResources.length) {
    markDirty();
    const restored = [];
    if (restoredHitPoints) restored.push("hit points");
    if (resetDeathSaves) restored.push("death saves");
    if (expended) restored.push("spell slots");
    if (expendedWeaponCharges) restored.push("weapon charges");
    if (expendedItemCharges) restored.push("item charges");
    if (expendedItemSpellSlots) restored.push("item spell slots");
    if (expendedCompanionSpellSlots) restored.push("companion spell slots");
    if (restoredClassResources.length) restored.push(...restoredClassResources);
    notify(`Long rest complete — ${restored.join(", ")} restored.`);
  } else {
    notify("All long-rest resources are already available.");
  }
});

elements.inspirationToggle.addEventListener("click", () => {
  sheetState.inspiration = !sheetState.inspiration;
  if (!sheetState.inspiration) sheetState.inspirationHeld = 0;
  renderInspiration();
  markDirty();
  notify(sheetState.inspiration ? "Inspiration gained." : "Inspiration spent.");
});

elements.rollInspiration.addEventListener("click", () => {
  const die = Number(sheetState?.settings?.inspirationDie) || 0;
  if (!INSPIRATION_DICE.has(die) || die === 0) {
    notify("This character uses standard Inspiration: spend it to gain advantage.");
    return;
  }
  if (physicalDice) {
    promptPhysicalRoll({
      title: "Roll Inspiration",
      instructions: `Roll 1d${die}. The entered result will be held on the sheet until spent.`,
      fields: [{ key: "result", label: "Inspiration result", formula: `1d${die}`, min: 1, max: die }],
      onSubmit: ({ result }) => {
        sheetState.inspiration = true;
        sheetState.inspirationHeld = result;
        renderInspiration(); markDirty();
        notifyRoll(`Inspiration: ${result} held (physical d${die}).`);
      },
    });
    return;
  }
  const result = 1 + Math.floor(Math.random() * die);
  sheetState.inspiration = true;
  sheetState.inspirationHeld = result;
  renderInspiration();
  markDirty();
  notifyRoll(`Inspiration d${die}: ${result}. ${result} is now held on the sheet until spent.`);
});

elements.trainingEditToggle.addEventListener("click", () => {
  if (!canEditCharacterBuild()) return;
  trainingEditMode = !trainingEditMode;
  renderTraining();
  applyRolePermissions();
  if (trainingEditMode) elements.characterBackground.focus();
});

elements.characterBackground.addEventListener("focus", () => {
  if (!canEditCharacterBuild() || trainingEditMode) return;
  trainingEditMode = true;
  renderTraining();
  applyRolePermissions();
});

elements.backgroundApplyTraining.addEventListener("click", () => {
  if (!canEditCharacterBuild()) return;
  const applied = applyBackgroundTraining2014(sheetState.training, sheetState.skills, sheetState.training.background);
  if (!applied.background) { notify("This custom background has no automatic training package."); return; }
  sheetState.training = applied.training;
  sheetState.skills = applied.skills;
  renderTraining();
  renderChecks(elements.skillsList, SKILL_DEFINITIONS, sheetState.skills, true);
  applyRolePermissions();
  markDirty();
  notify(`${applied.background.name}: skill, tool, and language proficiencies applied without removing existing choices.`);
});

elements.autoHitPoints.addEventListener("change", () => {
  if (!canEditCharacterBuild()) {
    elements.autoHitPoints.checked = sheetState.settings.autoHitPoints === true;
    return;
  }
  sheetState.settings.autoHitPoints = elements.autoHitPoints.checked;
  const calculation = applyAutomaticHitPoints();
  hydrateSheet();
  markDirty();
  if (elements.autoHitPoints.checked && calculation) notify(`Maximum HP now follows ${calculation.className}, level, and Constitution automatically.`);
  else if (elements.autoHitPoints.checked) notify("This class has no automatic HP rule, so Maximum HP remains editable.");
  else notify("Automatic HP is off. Maximum HP can now be edited manually.");
});

elements.autoSpellSlots.addEventListener("change", () => {
  if (!canEditCharacterBuild()) {
    elements.autoSpellSlots.checked = sheetState.settings.autoSpellSlots !== false;
    return;
  }
  sheetState.settings.autoSpellSlots = elements.autoSpellSlots.checked;
  const calculation = applyAutomaticSpellSlots();
  hydrateSheet();
  markDirty();
  if (elements.autoSpellSlots.checked && calculation) notify("Spell-slot maximums now follow class and level automatically.");
  else if (elements.autoSpellSlots.checked) notify("This class has no automatic spell-slot progression, so maximums remain editable.");
  else notify("Automatic spell-slot progression is off. Maximums can now be edited manually.");
});

for (const control of elements.sheetForm.querySelectorAll("[data-auto-vital]")) {
  control.addEventListener("change", () => {
    if (!canEditCharacterBuild()) return;
    const field = control.dataset.autoVital;
    sheetState.settings.autoDerivedVitals[field] = control.checked;
    if (control.checked) {
      sheetState.vitals[field] = calculatedDerivedVitals(sheetState)[field];
      notify(`${field.replace(/([A-Z])/g, " $1")} now updates automatically.`);
    } else {
      notify(`${field.replace(/([A-Z])/g, " $1")} unlocked for a DM override.`);
    }
    hydrateSheet();
    markDirty();
  });
}

elements.spellsKnownOverride.addEventListener("change", () => {
  if (!canEditCharacterBuild()) return;
  sheetState.settings.spellsKnownOverride = elements.spellsKnownOverride.value === ""
    ? null
    : Math.max(0, Math.floor(Number(elements.spellsKnownOverride.value) || 0));
  renderSpellbook();
  markDirty();
  notify(sheetState.settings.spellsKnownOverride == null ? "Automatic spells-known limit restored." : "DM spells-known override saved.");
});

elements.sheetForm.addEventListener("input", (event) => {
  const control = event.target;
  if (control.matches("[data-dm-only]") && !canEditCharacterBuild()) {
    hydrateSheet();
    notify("That character-building field can only be changed by the DM.");
    return;
  }
  if (control.dataset.field) setPath(sheetState, control.dataset.field, controlValue(control));
  else if (control.dataset.listField) {
    setPath(sheetState, control.dataset.listField, control.value.split(",").map((item) => item.trim()).filter(Boolean));
  } else if (control.dataset.linesField) {
    setPath(sheetState, control.dataset.linesField, control.value.split("\n").map((item) => item.trim()).filter(Boolean));
  } else return;
  if (["identity.race", "identity.className"].includes(control.dataset.field)) {
    populateIdentitySelectors({ resetInvalid: true });
  }
  if (control.dataset.field === "settings.inspirationDie") {
    sheetState.inspirationHeld = 0;
  }
  if (control.dataset.field === "inspirationHeld") {
    const die = Number(sheetState.settings.inspirationDie) || 0;
    sheetState.inspirationHeld = Math.min(die, Math.max(0, Math.floor(Number(sheetState.inspirationHeld) || 0)));
    if (sheetState.inspirationHeld > 0) sheetState.inspiration = true;
  }
  if (control.dataset.field === "vitals.currentHp") {
    const maximum = Math.max(1, Number(sheetState.vitals.maxHp) || 1);
    sheetState.vitals.currentHp = Math.min(maximum, Math.max(0, Math.floor(Number(sheetState.vitals.currentHp) || 0)));
    control.value = String(sheetState.vitals.currentHp);
  }
  if (control.dataset.field === "vitals.maxHp") {
    sheetState.vitals.maxHp = Math.max(1, Math.floor(Number(sheetState.vitals.maxHp) || 1));
    sheetState.vitals.currentHp = Math.min(sheetState.vitals.maxHp, Math.max(0, Math.floor(Number(sheetState.vitals.currentHp) || 0)));
    control.value = String(sheetState.vitals.maxHp);
    const currentControl = elements.sheetForm.querySelector('[data-field="vitals.currentHp"]');
    currentControl.value = String(sheetState.vitals.currentHp);
  }
  if (["identity.className", "identity.subclass", "identity.level"].includes(control.dataset.field)) {
    const calculation = applyAutomaticSpellSlots();
    for (const slotControl of elements.sheetForm.querySelectorAll('[data-field^="spellSlots."]')) {
      slotControl.value = getPath(sheetState, slotControl.dataset.field) ?? "";
    }
    syncAutomaticSlotControls(calculation);
  }
  if (["identity.race", "identity.subrace", "identity.className", "identity.subclass", "identity.level", "abilities.dexterity", "abilities.wisdom", "abilities.charisma", "training.feats"].includes(control.dataset.field)) {
    applyAutomaticDerivedVitals();
    for (const field of ["speed", "initiative", "passivePerception", "proficiencyBonus"]) {
      const vitalControl = elements.sheetForm.querySelector(`[data-field="vitals.${field}"]`);
      if (vitalControl) vitalControl.value = sheetState.vitals[field];
    }
  }
  if (["identity.className", "identity.level", "abilities.constitution", "settings.hitPointAdjustment"].includes(control.dataset.field)) {
    const calculation = applyAutomaticHitPoints();
    for (const hpControl of elements.sheetForm.querySelectorAll('[data-field="vitals.maxHp"], [data-field="vitals.currentHp"]')) {
      hpControl.value = getPath(sheetState, hpControl.dataset.field) ?? "";
    }
    syncAutomaticHitPointControls(calculation);
  }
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

for (const button of document.querySelectorAll("[data-ability-check]")) {
  button.addEventListener("click", () => {
    const ability = button.dataset.abilityCheck;
    rollCheck(`${ABILITY_LABELS[ability]} ability check`, abilityModifier(ability), "normal");
  });
}

elements.resetDeathSaves.addEventListener("click", async () => {
  if (sheetState?.settings?.privateDeathSaves?.enabled) {
    await clearPrivateDeathSaves(activeRecord?.id || "");
    return;
  }
  sheetState.deathSaves = { successes: 0, failures: 0 };
  renderDerivedValues();
  markDirty();
});

window.addEventListener("beforeunload", (event) => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (sharedRollsEnabled) {
    if (rollFeedRealtimeReady) void syncMissedSharedRolls();
    else subscribeToRollFeed();
  }
  if (partyBagAvailable) void refreshPartyBag();
  if (partyCompanionsAvailable) void refreshPartyCompanions();
  if (campaignSpellbookAvailable) void loadCampaignSpellbook({ quiet: true });
  if (isDm() && privateDeathSaveAvailable) void loadPrivateDeathSaveHistory().then(() => subscribeToPrivateDeathSaves());
});

window.addEventListener("online", () => {
  if (sharedRollsEnabled) subscribeToRollFeed();
  if (partyBagAvailable) void refreshPartyBag();
  if (partyCompanionsAvailable) {
    void refreshPartyCompanions();
    subscribeToPartyCompanions();
  }
  if (campaignSpellbookAvailable) {
    void loadCampaignSpellbook({ quiet: true });
    subscribeToCampaignSpellbook();
  }
  if (isDm()) void loadPrivateDeathSaveHistory().then(() => subscribeToPrivateDeathSaves());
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

populatePortalCatalogs();
syncSpellCatalogMatch();
boot();
