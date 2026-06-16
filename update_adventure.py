import json
import shutil
import os

file_path = "d:/Coding/DND_VTT2/public/assets/campaign/Calimshan_adventure/adventure.json"
backup_path = "d:/Coding/DND_VTT2/public/assets/campaign/Calimshan_adventure/adventure.json.bak"

shutil.copyfile(file_path, backup_path)

with open(file_path, "r", encoding="utf-8") as f:
    data = json.load(f)

# Update the Hook
data["overview"]["hook"] = "The players are traveling with a large, well-funded caravan of 25 people (merchants, scholars, guards, and servants) journeying from Memnon to Calimport. They have banded together to share the cost of protection and survive the unforgiving Calimshan desert. The caravan has an abundance of horses and camels, rotating them to survive the extreme heat."

# Mechanics (add to root if not present)
data["mechanics"] = {
    "title": "Survival & Exhaustion",
    "description": "The desert is as dangerous as any monster. Players must manage their resources carefully.",
    "rules": [
        {
            "name": "The Heat Tax",
            "description": "Exhaustion is a constant threat. Players who push themselves physically, travel outside the caravan's pace, or lack a mount/wagon must make additional Constitution saving throws to avoid Exhaustion."
        },
        {
            "name": "The Oasis of Comfort",
            "description": "Having access to clean water, plentiful food, and shade grants Advantage on Exhaustion checks."
        },
        {
            "name": "Earning Respect",
            "description": "If the players can sustain the caravan using survival skills (finding hidden springs) or magic (e.g., Create Food and Water, Goodberry), they instantly gain massive respect and political pull among the merchants and guards."
        }
    ]
}

# NPCs
# Update Tariq
for npc in data.get("npcs", []):
    if "Tariq" in npc["name"]:
        npc["description"] = "A wealthy merchant leader who loves his wares more than his safety. He holds the Caravan Manifest—vital documents detailing all riders, their cargo, and their payments, which are required to enter Calimport. He is endlessly positive, often conferring with other wealthy merchants and brushing off serious security concerns, much to the annoyance of his security chief.\n\n" + npc["description"]

# Add Captain Zara
zara = {
    "name": "Captain Zara (The Disciplinarian)",
    "role": "Head of Caravan Security",
    "image": "", 
    "description": "An Air Genasi in charge of security. She is gruff, strictly by-the-book, and relies only on her two trusted assistants. She despises \"uncertain elements\" and has a deep-seated distrust of Djinn (viewing them as fickle and cruel, despite sharing their elemental origins).",
    "stats": {"ac": 16, "hp": 32, "speed": "30 ft.", "skills": "Perception +4, Insight +4"}
}
data["npcs"].append(zara)

# Add Malik & Lars
malik = {
    "name": "Malik & Lars (The Mercenaries)",
    "role": "Hired Guards",
    "image": "", 
    "description": "Malik is a grizzled Orc veteran of few words, hired by the other merchants alongside his shield-brother Lars due to the caravan's massive size. He defers to Zara but often questions her tactical choices.\n\n**Player Hook:** Malik’s true allegiance is ambiguous; the players should constantly wonder if he is a stalwart ally or a traitor waiting for the right moment.",
    "stats": {"ac": 15, "hp": 45, "speed": "30 ft.", "skills": "Athletics +5, Survival +3"}
}
data["npcs"].append(malik)

# Update Kahla
for npc in data.get("npcs", []):
    if "Kahla" in npc["name"]:
        npc["name"] = "Kahla / Zahra (The Fugitive Alchemist)"
        npc["description"] = "An eccentric alchemist selling \"wellness potions.\" Unbeknownst to Tariq and the manifest, she is smuggling highly volatile alchemist fire and explosives. She owes a massive 50,000 gold debt to the Iron Serpents after her lab in Calimport exploded, destroying city property. She is terrified of being discovered.\n\n" + npc["description"]
        break

# Add Salima
salima = {
    "name": "Salima Sand-Eye",
    "role": "Old Fortune Teller",
    "image": "", 
    "description": "An old fortune teller travelling with the caravan. She knows much about the ancient history of Calimshan.\n\n**Lore Drop:** If shown the obsidian scarab (or sketches of its symbols), she reveals the symbols are a dead Calimshan language dating back to the Djinn Wars—the mythical, world-shaping conflicts between elemental lords that created the Calimshan desert. This sparks Zara's vocal disdain for Djinn."
}
data["npcs"].append(salima)

# Update Kaelen
for npc in data.get("npcs", []):
    if "Kaelen" in npc["name"]:
        npc["description"] = "**Kaelen's Departure Incident:** Kaelen, posing as a scribe/geologist, has been riding ahead and hanging back, looking for a lost Tomb he has tracked for 5 years. Zara catches him and deems his erratic scouting a massive security threat. She viciously chews him out, forces Tariq to refund half of his payment, and boots him from the caravan.\n\n**The Transaction:** Before he leaves, Kaelen notices the scarab. He pays 5 gold just for the opportunity to scribble down its symbols. He is noticeably thrilled and departs back toward Memnon. In reality, he is using the symbols to finally locate the Tomb.\n\n" + npc["description"]

# Locations
# Update Part 1 and 2
data["locations"][0]["name"] = "Chapter 1: The Journey Begins (Days 3 & 4)"
data["locations"][0]["description"] = "**The Premise:** The campaign opens on the third day of travel from Memnon. The players have had two days to get a feel for the caravan's dynamics.\n\n" + data["locations"][0]["description"] + "\n\n**The Obsidian Scarab & The Scholar's Secret:** Early on the third day, a player spots an obsidian scarab half-buried in the sand. If they miss it, Kahla finds it and offers to buy it from the players (haggling up to 15 gold)."

data["locations"][1]["name"] = "Chapter 2: The Iron Oasis"
data["locations"][1]["description"] = "**Arrival at the Oasis:** After surviving the storm and the heat, the caravan finally spots the lush green of the oasis. But relief turns to dread as the dust clears. The palm trees of the oasis finally crest the horizon, a promise of cool water and shade. But as Tariq's lead wagon pulls closer, the atmosphere shifts. The usual merchant tents are gone. In their place are heavy iron barricades, spiked palisades, and the unmistakable dark green and black banners of the Iron Serpents mercenary company. They have locked down the only water source for days in any direction.\n\n**Oasis Activities:**\n- **Foraging:** DC 12 Survival. Success yields 1d4 doses of Desert Aloe (heal 1d4 extra HP on short rest).\n- **Scouting/Snooping:** DC 13 Stealth to scout the barricades.\n- **Tending the Wounded:** Medicine DC 10. Heal sun-blistered guards for favor and drinks from Captain Zara."

# Add the Sandstorm to Tables
if "tables" not in data:
    data["tables"] = {}

data["tables"]["environmental_events"] = [
    {
        "name": "The Sandstorm (Day 4)",
        "prediction": "Players can use survival skills, nature checks, or weather-predicting magic to see the storm coming.",
        "consequences": "If they prepare, they can secure the animals, batten down the wagons, and weather the storm safely. If they fail to predict it, the caravan is battered, forcing them to lose an entire day repairing wagons and tracking down panicked camels, draining their water supplies."
    }
]

with open(file_path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=4)
print("Updated successfully!")
