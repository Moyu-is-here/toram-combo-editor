// 技能的基礎 MP 消耗（技能等級 10、預設武器），來源：布偶的魔法書技能資料。
// 例外：忍術卷軸的火遁、水遁、土遁、風遁、雷遁來自 coryn.club；守護之刃的魔法書資料欄位有誤，用 300。
// null = 查不到，不列入總和。
window.TORAM_MP = {};
(function (groups) {
  for (const mp in groups) for (const id of groups[mp]) window.TORAM_MP[id] = mp === "null" ? null : Number(mp);
})({
  "0": ["Asura Aura", "Combination", "Dragon Leap", "Fatebreaker", "Gladiate", "Healing Shot", "Iron Pipe", "Lightning", "MP Charge", "Magic - Magic Cannon", "Magic Knife", "Mana Crystal", "Punish Ray", "Quick Aura", "Resonance", "Skeleton Call", "Sprite Shield", "Throwing Knife"],
  "100": ["Ad-lib", "Aegis", "Aerial Cut", "Arcane Strike", "Arrow Sharpening", "Assault Attack", "Assault Lance", "Astute", "Auto-Device", "Backstep", "Black Flame Evil Eye", "Bless", "Blizzard", "Bloody Bite", "Bouncing Blade", "Buster Lance", "Cross Parry", "Cyclon Arrow", "Deadly Spear", "Earthbind", "Earthshaker", "Elegant Poise", "Enchanted Burst", "Energy Control", "Ether Flare", "Fairy Dance", "Fairy Song", "Flash Blink", "Flash Stab", "Frontliner", "Gloria", "Godspeed Wield", "Grave Digger", "Hammer Slam", "Hard Hit", "Hazard Strike", "Healing Song", "Holy Book", "Holy Fist", "Ignition", "Internal Elixir", "Intimidating Evil Eye", "Issen", "Kick", "Knight's Stance", "L Boomerang II", "Lion Rage", "Magic - Arrows", "Magic Grenade", "Magic Vulcan", "Micro Heal", "Moeba Shot", "Overlimit", "P. Defense", "Power Shot", "Protection", "Pulse Blade", "Qi Charge", "Raving Storm", "Reflex", "Retro Bowgun", "Shadow Walk", "Shield Bash", "Shield Uppercut", "Shut-Out", "Siphon Barrier", "Slide", "Smash", "Sonic Wave", "Spike Dart", "Spinning Slash", "Staff Thrust", "Sting Blade", "Teleport", "Venom Injection"],
  "200": ["Aura Blade", "Bash", "Blink Sword", "Bullseye", "Cannon Spear", "Chakra", "Crystal Laser", "Dark Stinger", "Element Slash", "Evasion", "Exorcism", "Fantasy Song", "Fatal Shot", "Flash Blast", "Floating Kick", "Frenzy Dance", "Frost Grenade", "Holy Light", "Homing Shot", "Infinite Dimension", "Kairiki Ranshin", "L Boomerang", "Life Song", "Lightning Hail", "Mad Dagger", "Magic - Impact", "Magic - Javelin", "Magic - Laser", "Magic - Wall", "Meikyo Shisui", "Multiple Hunt", "Nemesis", "Poison Dagger", "Pommel Strike", "Qadal", "Rage Sword", "Regretless", "Shadowstep", "Sharp Riposte", "Shield Cannon", "Shield Repair", "Shift", "Skull Shaker", "Sneak Attack", "Sonic Blade", "Sonic Thrust", "Spread Shot", "Stone Barrier", "Storm Blaze", "Strike Stab", "Sunrise Arrow", "Trigger Slash", "Twin Slash", "Venom Thief"],
  "300": ["Aerial Slay", "Arrow Rain", "Assassin Stab", "Bewitching Evil Eye", "Binding Strike", "Blitz Spike", "Breathwork", "Buster Blade", "Charging Slash", "Charming Dance", "Cleaving Attack", "Counterforce", "Death Reception", "Detection", "Draconic Charge", "Dragon Tail", "Dual Shields", "Enchant Sword", "Eternal Nightmare", "Ether Barrier", "Flash Grenade", "Flincher Knife", "Forefist Punch", "Garde Blade", "Gatling Knife", "Geyser Kick", "Gust", "Kunai Throw", "Magadachi", "Magic - Blast", "Magic - Guardian Beam", "Magic - Lances", "Magic Arrow", "Maximizer", "Meteor Strike", "Paralysis Shot", "Passion Song", "Red Tear", "Retrograde Shot", "Revolving Shields", "Satellite Arrow", "Seismic Stomp", "Serum", "Shadowless Slash", "Shell Break", "Shield Lancer", "Spiral Air", "Spirited Dance", "Swift Attack", "Tenryu Ransei", "Terrawrym", "Tomb", "Triple Kick", "Triple Thrust", "Twin Buster Blade", "War Cry", "Wisdom Song"],
  "400": ["Blood Siphon", "Camouflage", "Chronos Drive", "Cross Fire", "Decoy Shot", "Demon Claw", "Dive Impact", "Dual Bringer", "Enchanted Barrier", "Enhance", "God Hand", "Heavy Smash", "Imperial Ray", "L Boomerang III", "Lunar Misfortune", "Lunar Slash", "Magic - Crash", "Magic - Storm", "Nature's Wonders", "Parabola Cannon", "Phantom Slash", "Quick Loader", "Revenir", "Rolling Bite", "Rush", "Sanctuary", "Slash Reaper", "Snipe", "Soul Hunter", "Spin Sweep", "Storm Reaper", "Sword Tempest", "Thor's Hammer", "Vertical Air", "Zantei Settetsu", "Zephyr Rush"],
  "500": ["Astral Lance", "Astute Dance", "Berserk", "Chaotic Evil Eye", "Chariot", "Demon Wind Shuriken", "Dragon Tooth", "Fareth", "Garyou Tensei", "Goliath Punch", "Hasso Happa", "Holy Grace", "Kasumisetsu Getsuka", "Knight Pledge", "Magic - Burst", "Mighty Charge", "Mountain Press", "N Dragon Tooth", "Ogre Slash", "Phantom Missile", "Prayer", "Rampage", "Smoke Dust", "Union Sword", "Wind Release"],
  "600": ["Belagerung", "Cloning", "Cursed Altar", "Earth Release", "Faux Weapon", "Fire Release", "Guardian", "Horizon Cut", "Meteor Breaker", "Piercing Shot", "Shining Cross", "Thunder Release"],
  "700": ["Arm Break", "Stabiliz", "Water Release"],
  "800": ["Assault Chase", "Terrablast"],
  "900": ["Soul Stream"],
  "1200": ["Vanquisher"],
  "1600": ["Magic - Finale"],
  "null": ["Magnum"],
});

// 會影響 MP 計算的技能特性（來源：布偶的魔法書技能說明）
window.TORAM_MP_RULES = {
  // 下一招技能 MP 消耗減半（以 100MP 為單位，小數無條件進位；在連擊效果之前計算）
  halveNext: ["Magic - Impact", "Deadly Spear", "Breathwork", "Exorcism", "Holy Grace"],
  // 消耗當前全部 MP（上限 2000），表上的數字只是基礎值
  allMp: ["Arcane Strike", "Qi Charge"],
  // 修羅氣場：之後的技能若不屬於格鬥、粉碎者技能樹，基礎 MP +100（減半之後、連擊效果之前）
  asura: "Asura Aura",
  asuraExempt: ["格鬥技能", "粉碎者技能"],
  // 位置會改變自身 MP 的技能
  aerialSlay: "Aerial Slay",   // 不在第一招時變成 100
  horizonCut: "Horizon Cut",   // 第一招 300、最後一招 0；並回復下一招 MP 的一半（向上取整到 100）
  // 只列提醒、不自動計算的
  notes: {
    "Ad-lib": "額外消耗被重新演奏的技能的 MP",
    "Rage Sword": "自身是仇恨目標時，下一招 MP 減半（未計入）",
    "Bouncing Blade": "居合中受到傷害時，下一招 MP 減半（未計入）",
    // 多重狩獵：主手弩＋副手小刀時下一招 MP 減半，在編輯器格子上勾選「弩＋小刀」才計入
    "Magnum": "查不到 MP 消耗，未計入",
  },
};
