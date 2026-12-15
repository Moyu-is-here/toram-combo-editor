// 布偶的魔法書技能頁對照（按住 Ctrl 點右鍵技能圖示會開啟）
// 網址格式：https://cy-grimoire.com/character/skill-info/大分類-技能樹-技能編號
// 下面每一行是「大分類-技能樹|編號=圖示檔名;…」
window.TORAM_GRIMOIRE = {};
(function (src) {
  for (const line of src.trim().split("\n")) {
    const [tree, list] = line.split("|");
    for (const item of list.split(";")) {
      const k = item.indexOf("=");
      window.TORAM_GRIMOIRE[item.slice(k + 1)] = tree + "-" + item.slice(0, k);
    }
  }
})(`
0-0|0=Hard Hit;1=Astute;2=Trigger Slash;3=Rampage;4=Meteor Breaker;5=Sonic Blade;6=Spiral Air;7=Sword Tempest;8=Buster Blade;9=Sword Mastery;10=Quick Slash;11=Sword Techniques;12=War Cry;13=Berserk;14=Swift Attack;15=Shut-Out;16=Lunar Slash;17=Aura Blade;18=Gladiate;19=Hammer Slam;20=Cleaving Attack;21=Storm Blaze;22=Garde Blade;23=Ogre Slash
0-1|0=Power Shot;1=Bullseye;2=Snipe;3=Arrow Rain;4=Cross Fire;5=Moeba Shot;6=Paralysis Shot;7=Smoke Dust;8=Arm Break;9=Shot Mastery;10=Sneak Attack;11=Long Range;12=Quick Draw;13=Decoy Shot;14=Fatal Shot;15=Vanquisher;16=Twin Storm;17=Retrograde Shot;18=Parabola Cannon;19=Samurai Archery;20=Quick Loader;21=Element Starter;22=Piercing Shot;23=Spread Shot;24=Hunting Buddy
0-2|0=Magic - Arrows;1=Magic - Javelin;2=Magic - Lances;3=Magic - Impact;4=Magic - Finale;5=Magic - Wall;6=Magic - Blast;7=Magic - Storm;8=Magic - Burst;9=Magic Mastery;10=MP Charge;11=Chain Cast;12=Power Wave;13=Maximizer;14=Magic - Guardian Beam;15=Chronos Shift;16=Magic - Magic Cannon;17=Magic - Crash;19=Enchanted Barrier;20=Magic Knife;21=Qadal;22=Magic - Laser;23=Spell Calibration
0-3|0=Smash;1=Bash;2=Shell Break;3=Heavy Smash;4=Chariot;5=Sonic Wave;6=Earthbind;7=Triple Kick;8=Rush;9=Martial Mastery;10=Martial Discipline;11=Chakra;12=Aggravate;13=Strong Chase Attack;14=Slide;15=Abstract Arms;16=Asura Aura;17=Flash Blink;18=Energy Control;19=Mountain Press;20=Seismic Stomp;21=Spin Sweep
0-4|0=Dual Sword Mastery;1=Twin Slash;2=Spinning Slash;3=Phantom Slash;4=Cross Parry;5=Charging Slash;6=Shadowstep;7=Shining Cross;8=Reflex;9=Flash Blast;10=Storm Reaper;11=Dual Sword Control;12=Godspeed;13=Saber Aura;14=Aerial Cut;15=Lunar Misfortune;16=Twin Buster Blade;17=Crescent Saber;18=Sting Blade;19=Aerial Slay;20=Horizon Cut
0-5|0=Flash Stab;1=Cannon Spear;2=Dragon Tail;3=Dive Impact;4=Dragon Tooth;5=Deadly Spear;6=Strike Stab;7=Chronos Drive;8=Punish Ray;9=Halberd Mastery;10=Critical Spear;11=Quick Aura;12=War Cry of Struggle;13=Godspeed Wield;14=Buster Lance;15=Draconic Charge;16=Infinite Dimension;17=Tornado Lance;19=Blitz Spike;20=Lightning Hail;21=Thor's Hammer
0-6|0=Issen;1=Pulse Blade;2=Triple Thrust;3=Hasso Happa;4=Garyou Tensei;5=Tenryu Ransei;6=Pommel Strike;7=Magadachi;8=Zantei Settetsu;9=Bushido;10=Shukuchi;11=Two-Handed;12=Meikyo Shisui;13=Kairiki Ranshin;14=Bouncing Blade;15=Kasumisetsu Getsuka;16=Shadowless Slash;18=Dauntless;19=Auspicious Wind;20=Gust;21=Zephyr Rush;22=Super Gust
0-7|0=Forefist Punch;1=Goliath Punch;2=God Hand;3=Breathwork;4=Floating Kick;5=Combination;6=Annihilator;8=Terrablast;9=Geyser Kick
0-8|0=Resurrection;1=Micro Heal;2=Express Aid;3=Stabiliz;4=Auto-Device;5=Enhance;6=Counterforce;7=Sprite Shield;8=Astral Lance;9=Magic Vulcan;11=Cursed Altar;12=Ignition;13=Terrawrym;14=Faux Weapon;15=Slash Reaper;16=Lebenglanz
1-0|0=Heavy Armor Mastery;1=Advanced Guard;2=Physical Guard;3=Light Armor Mastery;4=Advanced Evasion;5=Mirage Evasion
1-1|0=Shield Mastery;1=Shield Bash;2=Shield Cannon;4=Force Shield;5=Magical Shield;6=Protection;7=Aegis;8=Guardian;9=Shield Uppercut;10=Dual Shields;11=Shield Repair;12=Belagerung
1-2|0=Throwing Knife;1=Spike Dart;2=Gatling Knife;3=Amazing Throw;4=Poison Dagger;5=Double Stab;6=Hidden Arm;7=Intensive Knife;8=Mail Breaker;9=Knife Combat;10=Flincher Knife;11=Mad Dagger;12=Rolling Bite
1-3|0=Assault Attack;1=Parry;2=P. Defense;3=Fareth;4=Provoke;5=Rage Sword;6=Binding Strike;7=Knight Will;8=Sonic Thrust;9=Revenir;10=Knight's Stance;13=Blink Sword;14=Knight Pledge
1-4|0=Kick;1=Sunrise Arrow;2=Magic Arrow;3=Satellite Arrow;4=Sleep Trap;5=Bear Trap;6=Land Mine;7=Dark Trap;8=Homing Shot;9=Detection;10=Cyclon Arrow;11=Vertical Air;13=Multiple Hunt;15=Camouflage
1-5|0=Bless;1=Gloria;3=Royal Heal;4=Holy Fist;5=Holy Light;6=Ether Barrier;7=Prayer;8=Staff Thrust;9=Exorcism;10=Holy Book;11=Nemesis;13=Aspis Soul;14=Holy Grace
1-6|0=Assassin Stab;1=Backstep;2=Arcane Strike;3=Sicarius;4=Evasion;5=Serum;6=Foresight;7=Shadow Walk;8=Venom Injection;10=Venom Thief;11=Death Reception;13=Assault Chase
1-7|0=Familia;1=Lightning;2=Blizzard;3=Meteor Strike;4=Imperial Ray;5=Mana Crystal;6=Stone Barrier;7=Advanced Familia;8=Cast Mastery;9=Crystal Laser;10=Overlimit;14=Shift
1-8|0=Shield Lancer;1=Sharp Riposte;2=Dragon Leap;3=Revolving Shields;4=Assault Lance;5=Mighty Charge;6=Survival Armor;7=Rampart;8=Fatebreaker
2-0|0=First Aid;1=Mini Heal;2=Recovery;3=Sanctuary;4=Heal;5=Life Recovery;6=Brave Aura;7=High Cycle;8=Quick Motion;9=Mana Recharge;10=Magic Barrier;11=Immunity;12=Fast Reaction
2-1|0=Magic UP;1=Concentrate;2=Desperate Resist;3=Increased Energy;4=Spell Burst;5=Attack UP;6=Whack;7=Critical UP;8=Intimidating Power;9=Secret Chase Attack;10=Defense UP;11=Dodge UP;12=Accuracy UP;13=Defense Mastery;14=Super Grip
2-2|0=Play Dead;1=EXP Gain UP;2=Drop Rate UP;3=Safe Rest;4=HP Boost;5=Fighter's High;6=Short Rest;7=MP Boost;8=Sober Analysis
4-0|0=Bloody Bite;1=Dark Stinger;2=Red Tear;3=Sacrifice;4=Demon Claw;5=Regretless;6=Soul Hunter;7=Eternal Nightmare;8=Intimidating Evil Eye;9=Bewitching Evil Eye;10=Black Flame Evil Eye;11=Chaotic Evil Eye
4-1|0=Magic Warrior Mastery;1=Conversion;2=Resonance;3=Ether Flare;4=Element Slash;5=Enchant Sword;6=Enchanted Spell;7=Enchanted Burst;8=Siphon Barrier;9=Teleport;10=Siphon Recall;11=Float Dash;12=Dual Bringer;13=Union Sword;14=Magic Skin
4-2|0=Fairy Dance;1=Frenzy Dance;2=Astute Dance;3=Charming Dance;4=Spirited Dance;5=Elegant Poise;6=Nature's Wonders
4-3|0=Healing Song;1=Fairy Song;2=Passion Song;3=Wisdom Song;4=Life Song;5=Fantasy Song;6=Ad-lib;7=Sound Veil;8=Beat Blast;9=Battle Anthem
4-4|0=Unarmed Mastery;1=Qi Charge;2=Lion Rage;3=Raving Storm;4=Internal Elixir;5=Ultima Lion Rage;6=Ultima Raving Storm;7=Clash of Enmity;9=Earthshaker;11=Hidden Talent
4-5|0=Ninjutsu;1=Ninja Spirit
4-6|0=L Boomerang;1=L Boomerang II;2=L Boomerang III;3=N Dragon Tooth;4=Healing Shot;5=Arrow Sharpening;6=Survival Instinct;7=Frontliner
4-7|0=Grave Digger;1=Phantom Missile;2=Blood Siphon;3=Soul Stream;4=Skeleton Call;5=Demonic Pact;6=Fine Shovel;9=Tomb;10=Skull Shaker;11=Hazard Strike
4-8|0=Golem Call;1=Neo Lancer;2=Attack Boost;3=Neo Shielder;4=Shield Boost;5=Neo Buster;6=Speed Boost;7=Magic Grenade;8=Frost Grenade;9=Flash Grenade
5-0|2=Morning Star;4=Iron Pipe;5=Retro Bowgun;6=Magnum
5-2|0=Fire Release;2=Thunder Release;4=Wind Release;6=Water Release;7=Earth Release;8=Cloning;9=Demon Wind Shuriken;10=Kunai Throw
`);
