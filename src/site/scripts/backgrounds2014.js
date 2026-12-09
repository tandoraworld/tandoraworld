const backgrounds = [
  ["Acolyte", "Shelter of the Faithful", ["Insight", "Religion"], [], ["Two languages"], "As a recognized servant of your faith, you and your companions can usually receive modest healing and care at a temple of that faith. You may also receive a modest lifestyle from your temple, though you must supply spell material components.", "Holy symbol, prayer book or prayer wheel, incense, vestments, common clothes, and 15 gp"],
  ["Charlatan", "False Identity", ["Deception", "Sleight of Hand"], ["Disguise kit", "Forgery kit"], [], "You maintain a complete second identity with documents, established acquaintances, and disguises. You can also forge documents when you have seen an example of the handwriting or official seal you are copying.", "Fine clothes, disguise kit, con tools, and 15 gp"],
  ["Criminal", "Criminal Contact", ["Deception", "Stealth"], ["One gaming set", "Thieves' tools"], [], "You have a reliable underworld contact who can carry messages to and from other criminals. You know the local messengers, corrupt caravan masters, and sailors who can deliver those messages.", "Crowbar, dark common clothes with a hood, and 15 gp"],
  ["Entertainer", "By Popular Demand", ["Acrobatics", "Performance"], ["Disguise kit", "One musical instrument"], [], "You can usually find a venue where you may perform. At such a place you receive modest food and lodging in exchange for performing, and local people who enjoy the performance generally regard you favorably.", "Musical instrument, admirer’s favor, costume, and 15 gp"],
  ["Folk Hero", "Rustic Hospitality", ["Animal Handling", "Survival"], ["One artisan's tool", "Vehicles (land)"], [], "Common folk recognize you as one of their own. Unless you have shown yourself dangerous, they will hide you from the law or other pursuers and help provide a place to rest or recuperate.", "Artisan’s tools, shovel, iron pot, common clothes, and 10 gp"],
  ["Guild Artisan", "Guild Membership", ["Insight", "Persuasion"], ["One artisan's tool"], ["One language"], "Your guild provides credentials, lodging where guild facilities exist, access to guild halls, and assistance in legal or business matters. You must pay dues and may be expected to aid fellow members.", "Artisan’s tools, guild letter, traveler’s clothes, and 15 gp"],
  ["Hermit", "Discovery", ["Medicine", "Religion"], ["Herbalism kit"], ["One language"], "Your seclusion produced a unique and powerful discovery. Work with the DM to define the revelation and how much of it is known, as well as the people or factions who might seek it.", "Scroll case of notes, winter blanket, common clothes, herbalism kit, and 5 gp"],
  ["Noble", "Position of Privilege", ["History", "Persuasion"], ["One gaming set"], ["One language"], "People tend to assume you have the right to be wherever you are. Commoners try to accommodate you, and people of high birth generally treat you as a member of the same social sphere. You can usually secure an audience with a local noble.", "Fine clothes, signet ring, pedigree scroll, and 25 gp"],
  ["Outlander", "Wanderer", ["Athletics", "Survival"], ["One musical instrument"], ["One language"], "You remember terrain and settlements especially well and can usually find food and fresh water for yourself and up to five others each day when the land offers berries, small game, water, or similar resources.", "Staff, hunting trap, traveler’s clothes, trophy, and 10 gp"],
  ["Sage", "Researcher", ["Arcana", "History"], [], ["Two languages"], "When you do not know a piece of lore, you often know where and from whom it can be obtained. The DM determines whether that source is a library, university, expert, dangerous ruin, or another lead.", "Ink, quill, small knife, unanswered letter, common clothes, and 10 gp"],
  ["Sailor", "Ship's Passage", ["Athletics", "Perception"], ["Navigator's tools", "Vehicles (water)"], [], "When needed, you can usually secure free passage on a sailing ship for yourself and your companions. The route and schedule are determined by the ship, and you may be expected to help the crew during the voyage.", "Belaying pin, silk rope, lucky charm, common clothes, and 10 gp"],
  ["Soldier", "Military Rank", ["Athletics", "Intimidation"], ["One gaming set", "Vehicles (land)"], [], "Soldiers loyal to your former organization still recognize your rank and influence. You can invoke it to influence other soldiers, requisition simple equipment or horses temporarily, and gain access to friendly camps or fortifications.", "Rank insignia, trophy, gaming set, common clothes, and 10 gp"],
  ["Urchin", "City Secrets", ["Sleight of Hand", "Stealth"], ["Disguise kit", "Thieves' tools"], [], "You know the hidden patterns and passages of cities. Outside combat, you and companions you guide can travel between two locations in a city at twice the speed normally possible.", "Small knife, city map, pet mouse, family token, common clothes, and 10 gp"],
  ["Gladiator", "By Popular Demand", ["Acrobatics", "Performance"], ["Disguise kit", "One musical instrument"], [], "Your performances can secure modest food and lodging where audiences gather. Spectators who recognize and enjoy your work usually react favorably to you.", "Unusual weapon, admirer’s favor, costume, and 15 gp"],
  ["Knight", "Retainers", ["History", "Persuasion"], ["One gaming set"], ["One language"], "Three loyal retainers serve your household. They perform ordinary tasks and carry messages but do not fight for you, follow you into obviously dangerous places, or replace trained adventuring companions.", "Fine clothes, signet ring, pedigree scroll, and 25 gp"],
  ["Pirate", "Bad Reputation", ["Athletics", "Perception"], ["Navigator's tools", "Vehicles (water)"], [], "In civilized settlements, most people are intimidated by your reputation and overlook minor offenses such as refusing to pay for food or breaking a door. Serious crimes still have consequences.", "Belaying pin, silk rope, lucky charm, common clothes, and 10 gp"],
  ["Spy", "Criminal Contact", ["Deception", "Stealth"], ["One gaming set", "Thieves' tools"], [], "You maintain a reliable network for passing covert messages and gathering criminal or political intelligence through trusted intermediaries.", "Crowbar, dark common clothes with a hood, and 15 gp"],
].map(([name, feature, skills, tools, languages, description, equipment]) => ({
  name, feature, skills, tools, languages, description, equipment, source: "PHB 2014",
}));

export const BACKGROUNDS_2014 = backgrounds;

export function backgroundRules2014(name = "") {
  const key = String(name).trim().toLowerCase();
  return backgrounds.find((entry) => entry.name.toLowerCase() === key) || null;
}

export function applyBackgroundTraining2014(training = {}, skills = {}, backgroundName = "") {
  const background = backgroundRules2014(backgroundName);
  if (!background) return { training, skills, background: null };
  const nextTraining = { ...training };
  const appendUnique = (key, values) => {
    const current = Array.isArray(nextTraining[key]) ? nextTraining[key] : [];
    nextTraining[key] = [...new Set([...current, ...values])];
  };
  appendUnique("tools", background.tools);
  appendUnique("languages", background.languages);
  const nextSkills = { ...skills };
  const skillKey = (skill) => ({
    "Animal Handling": "animalHandling",
    "Sleight of Hand": "sleightOfHand",
  }[skill] || skill.toLowerCase().replace(/\s+/g, ""));
  for (const skill of background.skills) {
    const key = skillKey(skill);
    nextSkills[key] = { ...(nextSkills[key] || {}), proficiency: Math.max(1, Number(nextSkills[key]?.proficiency) || 0) };
  }
  return { training: nextTraining, skills: nextSkills, background };
}
