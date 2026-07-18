import json
import shutil
import os

file_path = "d:/Coding/DND_VTT2/public/assets/campaign/Calimshan_adventure/adventure.json"
backup_path = "d:/Coding/DND_VTT2/public/assets/campaign/Calimshan_adventure/adventure.json.bak2"

shutil.copyfile(file_path, backup_path)

with open(file_path, "r", encoding="utf-8") as f:
    data = json.load(f)

new_npcs = []

for npc in data.get("npcs", []):
    name = npc.get("name", "")
    if "Tariq" in name:
        if "stats" not in npc: npc["stats"] = {}
        npc["stats"]["level"] = 1
        new_npcs.append(npc)
    elif "Kahla" in name:
        if "stats" not in npc: npc["stats"] = {}
        npc["stats"]["level"] = 1
        new_npcs.append(npc)
    elif "Kaelen" in name:
        if "stats" not in npc: npc["stats"] = {}
        npc["stats"]["level"] = 2
        new_npcs.append(npc)
    elif "Zara" in name:
        if "stats" not in npc: npc["stats"] = {}
        npc["image"] = "/assets/campaign/Calimshan_adventure/images/zara_captain_token.png"
        npc["stats"].update({
            "level": 2,
            "ac": 16,
            "hp": 32,
            "speed": "30 ft.",
            "str": 14,
            "dex": 16,
            "con": 14,
            "int": 10,
            "wis": 12,
            "cha": 14,
            "skills": "Perception +4, Insight +4, Athletics +4",
            "actions": [
                {
                    "name": "Scimitar",
                    "desc": "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 1d6 + 3 slashing damage."
                }
            ]
        })
        new_npcs.append(npc)
    elif "Malik & Lars" in name or "Malik" in name:
        # Split into Malik and Lars
        malik = {
            "name": "Malik (The Mercenary)",
            "role": "Hired Guard (Veteran)",
            "image": "/assets/campaign/Calimshan_adventure/images/malik_captain_token.png",
            "fullImage": "/assets/campaign/Calimshan_adventure/images/malik_captain_full.png",
            "description": npc.get("description", "Malik is a grizzled Orc veteran of few words..."),
            "stats": {
                "level": 2,
                "ac": 15,
                "hp": 45,
                "speed": "30 ft.",
                "str": 16,
                "dex": 12,
                "con": 16,
                "int": 9,
                "wis": 11,
                "cha": 10,
                "skills": "Athletics +5, Survival +3",
                "actions": [
                    {
                        "name": "Greataxe",
                        "desc": "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 1d12 + 3 slashing damage."
                    }
                ]
            }
        }
        lars = {
            "name": "Lars (The Mercenary)",
            "role": "Hired Guard",
            "image": "",
            "description": "Lars is Malik's shield-brother, a human mercenary who lets Malik do the talking. He usually guards the flanks of the caravan.",
            "stats": {
                "level": 1,
                "ac": 14,
                "hp": 22,
                "speed": "30 ft.",
                "str": 14,
                "dex": 12,
                "con": 14,
                "int": 10,
                "wis": 10,
                "cha": 9,
                "skills": "Athletics +4",
                "actions": [
                    {
                        "name": "Longsword",
                        "desc": "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 1d8 + 2 slashing damage."
                    }
                ]
            }
        }
        new_npcs.append(malik)
        new_npcs.append(lars)
    elif "Salima" in name:
        if "stats" not in npc: npc["stats"] = {}
        npc["stats"].update({
            "level": 1,
            "ac": 10,
            "hp": 9,
            "speed": "30 ft.",
            "str": 8,
            "dex": 10,
            "con": 10,
            "int": 12,
            "wis": 16,
            "cha": 14,
            "skills": "History +3, Arcana +3, Insight +5",
            "actions": [
                {
                    "name": "Quarterstaff",
                    "desc": "Melee Weapon Attack: +1 to hit, reach 5 ft., one target. Hit: 1d6 - 1 bludgeoning damage."
                }
            ]
        })
        new_npcs.append(npc)
    else:
        new_npcs.append(npc)

data["npcs"] = new_npcs

with open(file_path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=4)
print("Updated NPCs successfully!")
