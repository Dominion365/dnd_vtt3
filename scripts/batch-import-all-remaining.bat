@echo off
echo ============================================================
echo Batch Import Script - All Remaining D&D 5e Books
echo ============================================================
echo.

REM Set your 5etools data path here
set FIVETOOLS_PATH=D:\Coding\5etools\data

echo Using 5etools path: %FIVETOOLS_PATH%
echo.
echo Starting batch import...
echo.

REM Books starting with C
echo [C] Importing Chains of Asmodeus...
node scripts/import-5etools-bestiary.js CoA "%FIVETOOLS_PATH%"

echo [C] Importing Curse of Strahd...
node scripts/import-5etools-bestiary.js CoS "%FIVETOOLS_PATH%"

echo [C] Importing Critical Role: Call of the Netherdeep...
node scripts/import-5etools-bestiary.js CRCotN "%FIVETOOLS_PATH%"

REM Books starting with D
echo [D] Importing Divine Contention...
node scripts/import-5etools-bestiary.js DC "%FIVETOOLS_PATH%"

echo [D] Importing Dragon of Icespire Peak...
node scripts/import-5etools-bestiary.js DIP "%FIVETOOLS_PATH%"

echo [D] Importing Dragons in the Lost City of Torpach...
node scripts/import-5etools-bestiary.js DitLCoT "%FIVETOOLS_PATH%"

echo [D] Importing Dungeon Master's Guide...
node scripts/import-5etools-bestiary.js DMG "%FIVETOOLS_PATH%"

echo [D] Importing Domains of Delight...
node scripts/import-5etools-bestiary.js DoD "%FIVETOOLS_PATH%"

echo [D] Importing Dragons of Stormwreck Isle...
node scripts/import-5etools-bestiary.js DoSI "%FIVETOOLS_PATH%"

echo [D] Importing Dragonlance: Shadow of the Dragon Queen...
node scripts/import-5etools-bestiary.js DSotDQ "%FIVETOOLS_PATH%"

REM Books starting with E
echo [E] Importing Explorer's Guide to Wildemount...
node scripts/import-5etools-bestiary.js EGW "%FIVETOOLS_PATH%"

echo [E] Importing Eberron: Rising from the Last War...
node scripts/import-5etools-bestiary.js ERLW "%FIVETOOLS_PATH%"

echo [E] Importing Essentials Kit...
node scripts/import-5etools-bestiary.js ESK "%FIVETOOLS_PATH%"

REM Books starting with F
echo [F] Importing Fizban's Treasury of Dragons...
node scripts/import-5etools-bestiary.js FTD "%FIVETOOLS_PATH%"

REM Books starting with G
echo [G] Importing Guildmasters' Guide to Ravnica...
node scripts/import-5etools-bestiary.js GGR "%FIVETOOLS_PATH%"

echo [G] Importing Ghosts of Saltmarsh...
node scripts/import-5etools-bestiary.js GoS "%FIVETOOLS_PATH%"

echo [G] Importing Greetings of the Starfell...
node scripts/import-5etools-bestiary.js GotSF "%FIVETOOLS_PATH%"

REM Books starting with H
echo [H] Importing Honor Among Thieves: Thieves' Gallery...
node scripts/import-5etools-bestiary.js HAT-TG "%FIVETOOLS_PATH%"

echo [H] Importing Hunt for the Thessalhydra...
node scripts/import-5etools-bestiary.js HftT "%FIVETOOLS_PATH%"

echo [H] Importing Heroes of Light...
node scripts/import-5etools-bestiary.js HoL "%FIVETOOLS_PATH%"

echo [H] Importing Heroes of the Battlefield...
node scripts/import-5etools-bestiary.js HotB "%FIVETOOLS_PATH%"

echo [H] Importing Hoard of the Dragon Queen...
node scripts/import-5etools-bestiary.js HotDQ "%FIVETOOLS_PATH%"

REM Books starting with I
echo [I] Importing Icewind Dale: Rime of the Frostmaiden...
node scripts/import-5etools-bestiary.js IDRotF "%FIVETOOLS_PATH%"

echo [I] Importing Infernal Machine Rebuild...
node scripts/import-5etools-bestiary.js IMR "%FIVETOOLS_PATH%"

REM Books starting with J
echo [J] Importing Journeys through the Radiant Citadel...
node scripts/import-5etools-bestiary.js JttRC "%FIVETOOLS_PATH%"

REM Books starting with K
echo [K] Importing Keys from the Golden Vault...
node scripts/import-5etools-bestiary.js KftGV "%FIVETOOLS_PATH%"

echo [K] Importing Krynn: Kingdoms of War...
node scripts/import-5etools-bestiary.js KKW "%FIVETOOLS_PATH%"

REM Books starting with L
echo [L] Importing Lost Laboratory of Kwalish...
node scripts/import-5etools-bestiary.js LLK "%FIVETOOLS_PATH%"

echo [L] Importing Lost Mine of Phandelver...
node scripts/import-5etools-bestiary.js LMoP "%FIVETOOLS_PATH%"

echo [L] Importing Light of Xaryxis...
node scripts/import-5etools-bestiary.js LoX "%FIVETOOLS_PATH%"

echo [L] Importing Locathah Rising...
node scripts/import-5etools-bestiary.js LR "%FIVETOOLS_PATH%"

echo [L] Importing Lair of the Red Dragon...
node scripts/import-5etools-bestiary.js LRDT "%FIVETOOLS_PATH%"

REM Books starting with M
echo [M] Importing Minsc and Boo's Journal of Villainy...
node scripts/import-5etools-bestiary.js MaBJoV "%FIVETOOLS_PATH%"

echo [M] Importing Monstrous Compendium Vol 1: Spelljammer...
node scripts/import-5etools-bestiary.js MCV1SC "%FIVETOOLS_PATH%"

echo [M] Importing Monstrous Compendium Vol 2: Dragonlance...
node scripts/import-5etools-bestiary.js MCV2DC "%FIVETOOLS_PATH%"

echo [M] Importing Monstrous Compendium Vol 3: Minecraft...
node scripts/import-5etools-bestiary.js MCV3MC "%FIVETOOLS_PATH%"

echo [M] Importing Monstrous Compendium Vol 4: Eldraine...
node scripts/import-5etools-bestiary.js MCV4EC "%FIVETOOLS_PATH%"

echo [M] Importing Mordenkainen's Fiendish Folio...
node scripts/import-5etools-bestiary.js MFF "%FIVETOOLS_PATH%"

echo [M] Importing Monstrous Compendium: Elf's Fate...
node scripts/import-5etools-bestiary.js MGELFT "%FIVETOOLS_PATH%"

echo [M] Importing Misplaced Monsters Volume 1...
node scripts/import-5etools-bestiary.js MisMV1 "%FIVETOOLS_PATH%"

echo [M] Importing Mythic Odysseys of Theros...
node scripts/import-5etools-bestiary.js MOT "%FIVETOOLS_PATH%"

echo [M] Importing Morte's Planar Parade...
node scripts/import-5etools-bestiary.js MPP "%FIVETOOLS_PATH%"

echo [M] Importing Mordenkainen's Tome of Foes...
node scripts/import-5etools-bestiary.js MTF "%FIVETOOLS_PATH%"

REM Books starting with N
echo [N] Importing Neverwinter: A Shadowy Scheme...
node scripts/import-5etools-bestiary.js NRH-ASS "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: Adventurer's Tale...
node scripts/import-5etools-bestiary.js NRH-AT "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: A Voice in the Wilderness...
node scripts/import-5etools-bestiary.js NRH-AVitW "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: A Web of Lies...
node scripts/import-5etools-bestiary.js NRH-AWoL "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: Chronicles of Icewind...
node scripts/import-5etools-bestiary.js NRH-CoI "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: The Crypt of the Moon's Chalice...
node scripts/import-5etools-bestiary.js NRH-TCMC "%FIVETOOLS_PATH%"

echo [N] Importing Neverwinter: The Lost Tomb...
node scripts/import-5etools-bestiary.js NRH-TLT "%FIVETOOLS_PATH%"

REM Books starting with O
echo [O] Importing Out of the Abyss...
node scripts/import-5etools-bestiary.js OotA "%FIVETOOLS_PATH%"

echo [O] Importing The Orrery of the Wanderer...
node scripts/import-5etools-bestiary.js OoW "%FIVETOOLS_PATH%"

REM Books starting with P
echo [P] Importing Phandelver and Below: The Shattered Obelisk...
node scripts/import-5etools-bestiary.js PaBTSO "%FIVETOOLS_PATH%"

echo [P] Importing Player's Handbook...
node scripts/import-5etools-bestiary.js PHB "%FIVETOOLS_PATH%"

echo [P] Importing Princes of the Apocalypse...
node scripts/import-5etools-bestiary.js PotA "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Amonkhet...
node scripts/import-5etools-bestiary.js PSA "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Dominaria...
node scripts/import-5etools-bestiary.js PSD "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Innistrad...
node scripts/import-5etools-bestiary.js PSI "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Kaladesh...
node scripts/import-5etools-bestiary.js PSK "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Ixalan...
node scripts/import-5etools-bestiary.js PSX "%FIVETOOLS_PATH%"

echo [P] Importing Plane Shift: Zendikar...
node scripts/import-5etools-bestiary.js PSZ "%FIVETOOLS_PATH%"

REM Books starting with Q
echo [Q] Importing Quests from the Infinite Staircase...
node scripts/import-5etools-bestiary.js QftIS "%FIVETOOLS_PATH%"

REM Books starting with R
echo [R] Importing Rick and Morty: Basic Rules Extension...
node scripts/import-5etools-bestiary.js RMBRE "%FIVETOOLS_PATH%"

echo [R] Importing The Rise of Tiamat...
node scripts/import-5etools-bestiary.js RoT "%FIVETOOLS_PATH%"

echo [R] Importing Return to Glory...
node scripts/import-5etools-bestiary.js RtG "%FIVETOOLS_PATH%"

REM Books starting with S
echo [S] Importing Sapphire Anniversary Dice Set...
node scripts/import-5etools-bestiary.js SADS "%FIVETOOLS_PATH%"

echo [S] Importing Strixhaven: A Curriculum of Chaos...
node scripts/import-5etools-bestiary.js SCC "%FIVETOOLS_PATH%"

echo [S] Importing Sleeping Dragon's Wake...
node scripts/import-5etools-bestiary.js SDW "%FIVETOOLS_PATH%"

echo [S] Importing Storm King's Thunder...
node scripts/import-5etools-bestiary.js SKT "%FIVETOOLS_PATH%"

echo [S] Importing Storm Lord's Wrath...
node scripts/import-5etools-bestiary.js SLW "%FIVETOOLS_PATH%"

REM Books starting with T
echo [T] Importing Tasha's Cauldron of Everything...
node scripts/import-5etools-bestiary.js TCE "%FIVETOOLS_PATH%"

echo [T] Importing Tal'Dorei Campaign Setting Reborn...
node scripts/import-5etools-bestiary.js TDCSR "%FIVETOOLS_PATH%"

echo [T] Importing Tales from the Yawning Portal...
node scripts/import-5etools-bestiary.js TftYP "%FIVETOOLS_PATH%"

echo [T] Importing Tomb of Annihilation...
node scripts/import-5etools-bestiary.js ToA "%FIVETOOLS_PATH%"

echo [T] Importing Turn of Fortune's Wheel...
node scripts/import-5etools-bestiary.js ToFW "%FIVETOOLS_PATH%"

echo [T] Importing The Tortle Package...
node scripts/import-5etools-bestiary.js TTP "%FIVETOOLS_PATH%"

REM Books starting with V
echo [V] Importing Vecna Dossier...
node scripts/import-5etools-bestiary.js VD "%FIVETOOLS_PATH%"

echo [V] Importing Vecna: Eve of Ruin...
node scripts/import-5etools-bestiary.js VEoR "%FIVETOOLS_PATH%"

echo [V] Importing Volo's Guide to Monsters...
node scripts/import-5etools-bestiary.js VGM "%FIVETOOLS_PATH%"

echo [V] Importing Van Richten's Guide to Ravenloft...
node scripts/import-5etools-bestiary.js VRGR "%FIVETOOLS_PATH%"

REM Books starting with W
echo [W] Importing The Wild Beyond the Witchlight...
node scripts/import-5etools-bestiary.js WBtW "%FIVETOOLS_PATH%"

echo [W] Importing Waterdeep: Dragon Heist...
node scripts/import-5etools-bestiary.js WDH "%FIVETOOLS_PATH%"

echo [W] Importing Waterdeep: Dungeon of the Mad Mage...
node scripts/import-5etools-bestiary.js WDMM "%FIVETOOLS_PATH%"

echo [W] Importing Waterdeep: The Happy Chaos...
node scripts/import-5etools-bestiary.js WttHC "%FIVETOOLS_PATH%"

REM Books starting with X
echo [X] Importing Experimental Dungeon Master's Guide...
node scripts/import-5etools-bestiary.js XDMG "%FIVETOOLS_PATH%"

echo [X] Importing Xanathar's Guide to Everything...
node scripts/import-5etools-bestiary.js XGE "%FIVETOOLS_PATH%"

echo [X] Importing Experimental Monster Manual...
node scripts/import-5etools-bestiary.js XMM "%FIVETOOLS_PATH%"

echo [X] Importing Experimental Player's Handbook...
node scripts/import-5etools-bestiary.js XPHB "%FIVETOOLS_PATH%"

echo.
echo ============================================================
echo Batch import completed!
echo ============================================================
echo.
echo Check the console output above for any errors or warnings.
echo Review public/assets/monsters/data/index.json for updated counts.
echo.
pause