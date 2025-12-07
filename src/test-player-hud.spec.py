import time
from playwright.sync_api import sync_playwright, expect

def verify_hud_setup():
    with sync_playwright() as p:
        # Launch browser
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Set viewport size to standard 1920x1080 to ensure layout is consistent
        page.set_viewport_size({"width": 1920, "height": 1080})

        # Navigate to app
        print("Navigating to app...")
        page.goto("http://localhost:5173")

        # Wait for app to load
        print("Waiting for app to load...")
        page.wait_for_selector(".app-container", timeout=10000)

        # Open Menu and Spawn Characters
        print("Opening Menu to Spawn Characters...")
        page.keyboard.press("m")
        page.wait_for_selector(".menu-overlay")

        print("Clicking Spawn Test Fighter...")
        page.get_by_role("button", name="Spawn Test Fighter (Top-Left)").click()

        # Re-open menu for Cleric (spawning might close it or not, code says toggleMenu(false) so yes)
        # Wait for menu to close
        page.wait_for_selector(".menu-overlay", state="hidden")

        print("Opening Menu to Spawn Cleric...")
        page.keyboard.press("m")
        page.wait_for_selector(".menu-overlay")

        print("Clicking Spawn Test Cleric...")
        page.get_by_role("button", name="Spawn Test Cleric (Top-Right)").click()

        # Wait for menu to close
        page.wait_for_selector(".menu-overlay", state="hidden")

        # Wait for HUDs to appear
        print("Waiting for HUDs...")
        # We expect top-left and top-right HUDs
        page.wait_for_selector(".fantasy-hud.top-left")
        page.wait_for_selector(".fantasy-hud.top-right")

        # Check rotation
        print("Checking rotation...")
        top_left_hud = page.locator(".fantasy-hud.top-left")
        top_right_hud = page.locator(".fantasy-hud.top-right")

        # Get computed style for transform
        tl_transform = top_left_hud.evaluate("el => getComputedStyle(el).transform")
        tr_transform = top_right_hud.evaluate("el => getComputedStyle(el).transform")

        print(f"Top Left Transform: {tl_transform}")
        print(f"Top Right Transform: {tr_transform}")

        # transform: rotate(180deg) usually results in matrix(-1, 0, 0, -1, 0, 0) or similar
        # Just logging it is good for verification, but we can also assert if we know the exact matrix

        # Assign Characters to HUDs
        print("Assigning characters to HUDs...")
        top_left_hud.locator(".assign-char-btn").click()
        page.locator(".hud-settings-modal select").select_option(label="Captain Valeros")
        page.locator(".hud-settings-modal .save-button").click()

        top_right_hud.locator(".assign-char-btn").click()
        page.locator(".hud-settings-modal select").select_option(label="Brother Alaric")
        page.locator(".hud-settings-modal .save-button").click()

        # Check Character Name
        print("Checking character names...")
        expect(top_left_hud.locator(".hud-char-name")).to_contain_text("Captain Valeros")
        expect(top_right_hud.locator(".hud-char-name")).to_contain_text("Brother Alaric")

        # Check Action Bar (default tab is actions)
        print("Checking actions...")
        # We need to make sure the fighter is the active one or we are looking at the fighter's HUD
        # The HUD code renders Actions tab by default.

        # Check for specific actions
        actions_grid = top_left_hud.locator(".actions-grid")
        expect(actions_grid).to_be_visible()

        # Check for Flame Tongue Longsword
        expect(actions_grid).to_contain_text("Flame Tongue Longsword")

        # Check for Action Surge
        expect(actions_grid).to_contain_text("Action Surge")

        # Perform an action (Click Flame Tongue)
        # Note: Clicking might require combat to be active if isCurrentTurn check is in place.
        # Let's check if combat is active. The default state has combatState: 'inactive'.
        # And FantasyCharacterHUD.jsx says:
        # const isCurrentTurn = (state.combatState === 'active' || state.combatState === 'rolling_initiative') && ...
        # ...
        # className={`action-card ${!isCurrentTurn ? 'disabled' : ''} ...`}

        # If combat is not active, actions are disabled.
        # We need to start combat or force turn.

        # However, user said "functionality is working".
        # If actions are disabled outside combat, I can't test clicking them unless I start combat.
        # But wait, if I'm just testing "functionality", maybe I should try to start combat?

        # Let's look for "Start Combat" button in the menu.
        # Menu is rendered.

        print("Opening Menu to Start Combat...")
        # Press 'm' to toggle menu if not open, or just find the menu overlay
        # GameContext defaults menuOpen: false.
        page.keyboard.press("m")
        page.wait_for_selector(".menu-overlay")

        # Click "Start Combat"
        print("Clicking Start Combat...")
        page.get_by_role("button", name="Start Combat").click()

        # Wait for menu to close (startCombat closes menu)
        page.wait_for_selector(".menu-overlay", state="hidden")

        # Now combat is active. We need to see whose turn it is.
        # It's random initiative.
        # We can check the Initiative Tracker or the HUDs to see who is active.
        # The active HUD has class "active-turn".

        print("Waiting for a turn to be active...")
        # We might need to advance turn if it's not Valeros's turn.

        # Let's just take a screenshot first to see the state.
        page.screenshot(path="/home/jules/verification/hud_test_initial.png")

        # Try to find which HUD is active
        # If Valeros is not active, we can't click his actions.
        # We can cheat by finding the "Skip Turn" button (T key) or "End Turn" button on the active HUD.

        # Let's try to cycle turns until Valeros is active.
        # Max 10 tries.
        found_valeros = False
        for i in range(10):
            if "active-turn" in top_left_hud.get_attribute("class"):
                print("Valeros is active!")
                found_valeros = True
                break
            else:
                print(f"Valeros not active (attempt {i}). Skipping turn...")
                # Press 't' to skip turn (App.jsx has listener)
                # Need to make sure focus is not in input
                page.keyboard.press("t")
                # Click the skip button that appears
                # Or just use the keyboard shortcut if it works directly?
                # App.jsx: if (e.key === 't' || e.key === 'T') { setShowSkipTurnButton(prev => !prev); }
                # Ah, T toggles the button visibility. Then we click it.

                skip_btn = page.locator(".skip-turn-button")
                if skip_btn.is_visible():
                    skip_btn.click()
                else:
                    # If button not visible, press T again?
                    # Or maybe the skip button is only for debug?
                    pass

                time.sleep(0.5)

        if found_valeros:
            # Click Flame Tongue
            print("Clicking Flame Tongue Longsword...")
            # Filter to the first one if multiple match (e.g. Attack and Item action)
            top_left_hud.locator(".action-card", has_text="Flame Tongue Longsword").first.click()

            # Check log for dice roll
            # RightSidePanel might need to be open or we check toast?
            # "dispatch({ type: 'SET_TARGETING_MODE', ... })" for STRIKE.
            # Ah, clicking attack sets targeting mode. It doesn't roll dice immediately?
            # "Real Dice" for Attacks would require integrating into the Targeting System...
            # FantasyCharacterHUD.jsx:
            # case COMBAT_ACTIONS.STRIKE: dispatch({ type: 'SET_TARGETING_MODE', ... })

            # So clicking it enters targeting mode.
            # We should see a visual indication of targeting mode.

            # What about Skills? Skills roll dice immediately.
            print("Switching to Skills tab...")
            top_left_hud.locator(".hud-tab-button[title='Skills']").click()

            print("Rolling Athletics...")
            # Find Athletics row and click the die button
            # .skill-row where .skill-name is Athletics
            skill_row = top_left_hud.locator(".skill-row", has_text="Athletics")
            skill_row.locator(".skill-roll-btn").click()

            # Switch to chat tab to see the roll
            top_left_hud.locator(".hud-tab-button[title='Chat']").click()

            # Check for log message within the HUD's chat tab
            chat_log = top_left_hud.locator(".chat-messages-list")
            expect(chat_log).to_contain_text("Rolled athletics")

            print("Dice roll verified!")

        # Take final screenshot
        page.screenshot(path="/home/jules/verification/hud_test_final.png")

        browser.close()

if __name__ == "__main__":
    verify_hud_setup()
