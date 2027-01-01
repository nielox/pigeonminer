// --- CORE GAME LOGIC ---
const game = {
    _rarePlusTiers: {
        epic: true,
        legendary: true,
        mythic: true,
        secret: true,
        silent: true,
        ultimate: true
    },

    _playSfx: function(method) {
        if (typeof sfx !== 'undefined' && typeof sfx[method] === 'function') {
            const args = Array.prototype.slice.call(arguments, 1);
            try { sfx[method].apply(sfx, args); } catch (e) {}
        }
    },

    handleBreadTap: function() {
        const now = Date.now();
        // Reset count if more than 2 seconds have passed between taps (forgiving)
        if (now - lastBreadTapTime > 2000) {
            breadTapCount = 0;
        }
        breadTapCount++;
        lastBreadTapTime = now;

        // Make the bread box pop a little bit so you know you're tapping it
        const breadBox = document.getElementById('bread-box');
        if (breadBox) {
            breadBox.classList.add('stat-pop');
            setTimeout(() => breadBox.classList.remove('stat-pop'), 100);
        }

        if (breadTapCount >= 5) {
            breadTapCount = 0;
            // Small timeout prevents mobile browsers from freezing when opening a modal mid-touch
            setTimeout(() => { this.triggerSecretCheat(); }, 50);
        }
    },

    triggerSecretCheat: function() {
        const input = document.getElementById('secret-password');
        if (input) input.value = '';
        ui.openModal('modal-secret');
    },

    checkSecretPassword: function() {
        const input = document.getElementById('secret-password');
        const pwd = input ? input.value : '';
        // Password 'sigeon' is base64 encoded as 'c2lnZW9u'
        if (btoa(pwd.toLowerCase().trim()) === 'c2lnZW9u') {
            ui.closeModal('modal-secret');
            // Activate Hacker Mode!
            GAME_STATE.bread = 1e27; // 1 Octillion Bread (covers all Enchanted Mines!)
            GAME_STATE.diamonds = 1e27; // 1 Octillion Diamonds
            GAME_STATE.maxSlots = 50;
            GAME_STATE.digSpeed = 5000;
            GAME_STATE.autoSpeed = 5000;
            GAME_STATE.factoryLevel = 5000;
            GAME_STATE.luckLevel = 100;
            GAME_STATE.enchantedUnlocked = true;
            GAME_STATE.currentMine = MINES.length - 1;

            // Unlock 5 Males and 5 Females of EVERY non-hidden pigeon (including all 33 Enchanted Pigeons & Ultimates!)
            for (const key in PIGEON_TYPES) {
                if (key !== 'base' && !PIGEON_TYPES[key].hidden) {
                    GAME_STATE.inventory[key] = { m: 5, f: 5 };
                }
            }
            GAME_STATE.inventory.ultimate_dragon = { m: 5, f: 5 };
            GAME_STATE.inventory.shadow_dragon = { m: 5, f: 5 };
            GAME_STATE.inventory.ultimate_phoenix = { m: 5, f: 5 };
            GAME_STATE.inventory.ice_dragon = { m: 5, f: 5 };

            if (typeof engine !== 'undefined' && engine.buildMine) {
                engine.buildMine(GAME_STATE.currentMine);
            }
            this.checkAchievements();
            ui.updateStats();
            ui.populateInventory();
            ui.checkAllPigeonsOwned();

            // Epic visual alert, flash, sound, and mega shake
            if (typeof engine !== 'undefined') engine.shakeIntensity = 2.0;
            ui.triggerUltimateFlash();
            this._playSfx('playUnlock', 'ultimate');

            const el = document.createElement('div');
            el.className = 'floating-alert';
            el.innerText = '🔥 HACKER MODE ACTIVATED! 🔥';
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 4000);
            ui.showToast('Infinite wealth, maxed Luck & all pigeons unlocked!');
        } else {
            this._playSfx('playError');
            ui.showToast('Access Denied. Wrong password!');
        }
    },

    ensureStateDefaults: function() {
        if (typeof GAME_STATE.bread !== 'number' || isNaN(GAME_STATE.bread)) GAME_STATE.bread = 0;
        if (typeof GAME_STATE.diamonds !== 'number' || isNaN(GAME_STATE.diamonds)) GAME_STATE.diamonds = 0;
        if (typeof GAME_STATE.digSpeed !== 'number' || isNaN(GAME_STATE.digSpeed) || GAME_STATE.digSpeed < 1) GAME_STATE.digSpeed = 1;
        if (typeof GAME_STATE.autoSpeed !== 'number' || isNaN(GAME_STATE.autoSpeed)) GAME_STATE.autoSpeed = 0;
        if (typeof GAME_STATE.factoryLevel !== 'number' || isNaN(GAME_STATE.factoryLevel)) GAME_STATE.factoryLevel = 0;
        if (typeof GAME_STATE.luckLevel !== 'number' || isNaN(GAME_STATE.luckLevel)) GAME_STATE.luckLevel = 0;
        if (typeof GAME_STATE.upgradeCost !== 'number' || isNaN(GAME_STATE.upgradeCost)) GAME_STATE.upgradeCost = 5000;
        if (typeof GAME_STATE.autoCost !== 'number' || isNaN(GAME_STATE.autoCost)) GAME_STATE.autoCost = 25000;
        if (typeof GAME_STATE.factoryCost !== 'number' || isNaN(GAME_STATE.factoryCost)) GAME_STATE.factoryCost = 250000;
        if (typeof GAME_STATE.luckCost !== 'number' || isNaN(GAME_STATE.luckCost)) GAME_STATE.luckCost = 100000;
        if (typeof GAME_STATE.boxCost !== 'number' || isNaN(GAME_STATE.boxCost)) GAME_STATE.boxCost = 50000;
        if (typeof GAME_STATE.freeBoxes !== 'number' || isNaN(GAME_STATE.freeBoxes)) GAME_STATE.freeBoxes = 3;
        if (typeof GAME_STATE.maxSlots !== 'number' || isNaN(GAME_STATE.maxSlots) || GAME_STATE.maxSlots < 1) GAME_STATE.maxSlots = 1;
        if (typeof GAME_STATE.sellRate !== 'number' || isNaN(GAME_STATE.sellRate)) GAME_STATE.sellRate = 2;
        if (typeof GAME_STATE.combo !== 'number' || isNaN(GAME_STATE.combo)) GAME_STATE.combo = 0;
        if (typeof GAME_STATE.lastClickTime !== 'number' || isNaN(GAME_STATE.lastClickTime)) GAME_STATE.lastClickTime = 0;
        if (typeof GAME_STATE.rebirths !== 'number' || isNaN(GAME_STATE.rebirths)) GAME_STATE.rebirths = 0;
        if (typeof GAME_STATE.totalMines !== 'number' || isNaN(GAME_STATE.totalMines)) GAME_STATE.totalMines = 0;
        if (typeof GAME_STATE.maxCombo !== 'number' || isNaN(GAME_STATE.maxCombo)) GAME_STATE.maxCombo = 0;
        if (typeof GAME_STATE.goldenCaught !== 'number' || isNaN(GAME_STATE.goldenCaught)) GAME_STATE.goldenCaught = 0;
        if (!Array.isArray(GAME_STATE.achievements)) GAME_STATE.achievements = [];
        if (typeof GAME_STATE.enchantedUnlocked !== 'boolean') GAME_STATE.enchantedUnlocked = false;
        if (typeof GAME_STATE.nielsMapUnlocked !== 'boolean') GAME_STATE.nielsMapUnlocked = false;

        if (typeof GAME_STATE.currentMine !== 'number' || isNaN(GAME_STATE.currentMine) || GAME_STATE.currentMine < 0) {
            GAME_STATE.currentMine = 0;
        }
        if (GAME_STATE.currentMine >= MINES.length) {
            GAME_STATE.currentMine = MINES.length - 1;
        }

        // Legacy unlockedPigeons array migration
        if (GAME_STATE.unlockedPigeons && Array.isArray(GAME_STATE.unlockedPigeons)) {
            GAME_STATE.inventory = {};
            GAME_STATE.unlockedPigeons.forEach(p => { this.addToInventory(p, 1, true); });
            GAME_STATE.equipped = [GAME_STATE.equippedPigeon || 'base'];
            GAME_STATE.equippedBirthTimes = [0];
            delete GAME_STATE.unlockedPigeons;
            delete GAME_STATE.equippedPigeon;
        }

        if (!GAME_STATE.inventory || typeof GAME_STATE.inventory !== 'object') {
            GAME_STATE.inventory = { base: { m: 1, f: 0 } };
        }

        // Legacy numeric inventory migration
        for (const k in GAME_STATE.inventory) {
            if (typeof GAME_STATE.inventory[k] === 'number') {
                const count = GAME_STATE.inventory[k];
                if (k === 'ozzy') GAME_STATE.inventory[k] = { m: count, f: 0 };
                else if (k === 'pepper') GAME_STATE.inventory[k] = { m: 0, f: count };
                else GAME_STATE.inventory[k] = { m: Math.ceil(count / 2), f: Math.floor(count / 2) };
            }
        }

        if (!GAME_STATE.inventory.base || typeof GAME_STATE.inventory.base.m !== 'number') {
            GAME_STATE.inventory.base = { m: 1, f: 0 };
        }

        if (!Array.isArray(GAME_STATE.equipped)) {
            GAME_STATE.equipped = ['base'];
            GAME_STATE.equippedBirthTimes = [0];
        } else {
            const rawBirths = Array.isArray(GAME_STATE.equippedBirthTimes) ? GAME_STATE.equippedBirthTimes : [];
            const cleanEquipped = [];
            const cleanBirths = [];
            for (let i = 0; i < GAME_STATE.equipped.length; i++) {
                const p = GAME_STATE.equipped[i];
                if (PIGEON_TYPES[p]) {
                    cleanEquipped.push(p);
                    const bt = rawBirths[i];
                    cleanBirths.push((typeof bt === 'number' && !isNaN(bt) && bt > 0) ? bt : 0);
                }
            }
            GAME_STATE.equipped = cleanEquipped;
            GAME_STATE.equippedBirthTimes = cleanBirths;
        }
    },

    saveGame: function() {
        GAME_STATE.lastSaveTime = Date.now();
        const saveString = JSON.stringify(GAME_STATE);
        try {
            localStorage.setItem(`pigeonMinerSave_${CURRENT_SLOT}`, saveString);
            localStorage.setItem('pigeonMinerLastSlot', CURRENT_SLOT.toString());
        } catch (e) {
            console.error('Save Error', e);
        }

        if (window.Android && typeof window.Android.saveGameData === 'function') {
            window.Android.saveGameData(saveString);
        }
    },

    loadGame: function(slot = null) {
        if (slot !== null) {
            CURRENT_SLOT = slot;
        } else {
            const lastSlot = localStorage.getItem('pigeonMinerLastSlot');
            if (lastSlot) CURRENT_SLOT = parseInt(lastSlot, 10) || 1;
        }

        const saved = localStorage.getItem(`pigeonMinerSave_${CURRENT_SLOT}`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                this.resetGame();
                for (const k in parsed) {
                    if (Object.prototype.hasOwnProperty.call(parsed, k)) {
                        GAME_STATE[k] = parsed[k];
                    }
                }
                this.ensureStateDefaults();

                if (GAME_STATE.lastSaveTime) {
                    const secs = Math.floor((Date.now() - GAME_STATE.lastSaveTime) / 1000);
                    if (secs > 60) {
                        let d = 0;
                        let b = 0;
                        const rebirthMult = this.getRebirthMultiplier();
                        if (GAME_STATE.autoSpeed > 0) {
                            d = Math.floor(secs * GAME_STATE.autoSpeed * MINES[GAME_STATE.currentMine].multiplier * this.getPigeonMultiplier() * rebirthMult);
                            GAME_STATE.diamonds += d;
                        }
                        if (GAME_STATE.factoryLevel > 0) {
                            b = Math.floor(secs * GAME_STATE.factoryLevel * 15 * rebirthMult);
                            GAME_STATE.bread += b;
                        }
                        if (d > 0 || b > 0) {
                            setTimeout(function() { ui.showOfflineModal(secs, d, b); }, 1000);
                        }
                    }
                }
            } catch (e) {
                console.error('Save Load Error', e);
                this.resetGame();
            }
        } else {
            this.resetGame();
        }
    },

    resetGame: function() {
        GAME_STATE.bread = 0;
        GAME_STATE.diamonds = 0;
        GAME_STATE.digSpeed = 1;
        GAME_STATE.autoSpeed = 0;
        GAME_STATE.factoryLevel = 0;
        GAME_STATE.luckLevel = 0;
        GAME_STATE.upgradeCost = 5000;
        GAME_STATE.autoCost = 25000;
        GAME_STATE.factoryCost = 250000;
        GAME_STATE.luckCost = 100000;
        GAME_STATE.boxCost = 50000;
        GAME_STATE.currentMine = 0;
        GAME_STATE.inventory = { base: { m: 1, f: 0 } };
        GAME_STATE.equipped = ['base'];
        GAME_STATE.equippedBirthTimes = [0];
        GAME_STATE.maxSlots = 1;
        GAME_STATE.freeBoxes = 3;
        GAME_STATE.sellRate = 2;
        GAME_STATE.lastSaveTime = null;
        GAME_STATE.combo = 0;
        GAME_STATE.lastClickTime = 0;
        GAME_STATE.rebirths = 0;
        GAME_STATE.totalMines = 0;
        GAME_STATE.maxCombo = 0;
        GAME_STATE.goldenCaught = 0;
        GAME_STATE.achievements = [];
        GAME_STATE.enchantedUnlocked = false;
        GAME_STATE.nielsMapUnlocked = false;
    },

    switchSave: function(slot) {
        this.saveGame();
        CURRENT_SLOT = slot;
        this.resetGame();
        this.loadGame(slot);
        if (typeof engine !== 'undefined') {
            if (engine.buildMine) engine.buildMine(GAME_STATE.currentMine);
            if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
        }
        ui.updateStats();
        ui.closeModal('modal-saves');
        this._playSfx('playUpgrade');
        ui.showToast(`Loaded Slot ${slot}`);
    },

    deleteSave: function(slot, btnElement) {
        if (btnElement.innerText !== 'Sure?') {
            btnElement.innerText = 'Sure?';
            btnElement.style.background = '#dc2626';
            setTimeout(function() {
                if (btnElement && document.body.contains(btnElement)) {
                    btnElement.innerText = 'Delete';
                    btnElement.style.background = '';
                }
            }, 3000);
            return;
        }
        localStorage.removeItem(`pigeonMinerSave_${slot}`);
        if (CURRENT_SLOT === slot) {
            this.resetGame();
            if (typeof engine !== 'undefined') {
                if (engine.buildMine) engine.buildMine(GAME_STATE.currentMine);
                if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
            }
            ui.updateStats();
        }
        ui.populateSaveModal();
        ui.showToast(`Deleted Slot ${slot}`);
    },

    exportSave: function() {
        try {
            GAME_STATE.lastSaveTime = Date.now();
            const saveData = btoa(JSON.stringify(GAME_STATE));
            const el = document.createElement('textarea');
            el.value = saveData;
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            document.body.removeChild(el);
            this._playSfx('playUpgrade');
            ui.showToast('Save Code Copied!');
        } catch (err) {
            this._playSfx('playError');
            ui.showToast('Export failed.');
        }
    },

    importSave: function() {
        const saveString = prompt('Paste your Save Code here to overwrite your CURRENT slot:');
        if (saveString) {
            try {
                const decoded = atob(saveString.trim());
                const parsed = JSON.parse(decoded);
                if (parsed && typeof parsed.bread !== 'undefined') {
                    this.resetGame();
                    for (const k in parsed) {
                        if (Object.prototype.hasOwnProperty.call(parsed, k)) {
                            GAME_STATE[k] = parsed[k];
                        }
                    }
                    this.ensureStateDefaults();
                    this.saveGame();
                    if (typeof engine !== 'undefined') {
                        if (engine.buildMine) engine.buildMine(GAME_STATE.currentMine);
                        if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
                    }
                    ui.updateStats();
                    ui.populateSaveModal();
                    this._playSfx('playAchievement');
                    ui.showToast('Save Imported!');
                } else {
                    this._playSfx('playError');
                    ui.showToast('Invalid Save Code!');
                }
            } catch (e) {
                this._playSfx('playError');
                ui.showToast('Invalid Save Code!');
            }
        }
    },

    getPigeonMultiplier: function() {
        let mult = 0;
        GAME_STATE.equipped.forEach(p => {
            if (PIGEON_TYPES[p]) {
                const rarity = PIGEON_TYPES[p].rarity;
                mult += RARITY_MULTIPLIERS[rarity] || 1;
            }
        });
        return mult === 0 ? 1 : mult;
    },

    getRebirthMultiplier: function() {
        return Math.pow(2, GAME_STATE.rebirths || 0);
    },

    getRebirthCost: function() {
        return 1e9 * Math.pow(100, GAME_STATE.rebirths || 0);
    },

    getLuckMultiplier: function() {
        return 1 + (GAME_STATE.luckLevel || 0) * 0.15 + (GAME_STATE.rebirths || 0) * 0.5;
    },

    getTotalPower: function() {
        return this.getPigeonMultiplier() * this.getRebirthMultiplier();
    },

    hasCompletedBasePigeons: function() {
        if (GAME_STATE.enchantedUnlocked) return true;
        for (const key in PIGEON_TYPES) {
            const p = PIGEON_TYPES[key];
            if (key === 'base' || p.hidden || p.enchanted) continue;
            const inv = GAME_STATE.inventory[key];
            if (!inv || (inv.m + inv.f) <= 0) return false;
        }
        return true;
    },

    getBaseCollectionProgress: function() {
        let owned = 0;
        let total = 0;
        for (const key in PIGEON_TYPES) {
            const p = PIGEON_TYPES[key];
            if (key === 'base' || p.hidden || p.enchanted) continue;
            total++;
            const inv = GAME_STATE.inventory[key];
            if (inv && (inv.m + inv.f) > 0) owned++;
        }
        return { owned: owned, total: total };
    },

    getEffectiveWeight: function(key) {
        const data = PIGEON_TYPES[key];
        if (!data || key === 'base' || data.rarity === 'ultimate' || data.hidden || data.enchanted) return 0;
        if (this._rarePlusTiers[data.rarity]) {
            return data.chance * this.getLuckMultiplier();
        }
        return data.chance;
    },

    getTotalWeight: function() {
        let total = 0;
        for (const k in PIGEON_TYPES) {
            if (k !== 'base' && PIGEON_TYPES[k].rarity !== 'ultimate' && !PIGEON_TYPES[k].hidden && !PIGEON_TYPES[k].enchanted) {
                total += this.getEffectiveWeight(k);
            }
        }
        return total;
    },

    getEnchantedEffectiveWeight: function(key) {
        const data = PIGEON_TYPES[key];
        if (!data || !data.enchanted || data.rarity === 'enchanted_ultimate' || data.hidden) return 0;
        if (
            data.rarity === 'enchanted_mythic' ||
            data.rarity === 'enchanted_legendary' ||
            data.rarity === 'enchanted_silent'
        ) {
            return data.chance * this.getLuckMultiplier();
        }
        return data.chance;
    },

    getEnchantedTotalWeight: function() {
        let total = 0;
        for (const k in PIGEON_TYPES) {
            if (PIGEON_TYPES[k].enchanted && PIGEON_TYPES[k].rarity !== 'enchanted_ultimate' && !PIGEON_TYPES[k].hidden) {
                total += this.getEnchantedEffectiveWeight(k);
            }
        }
        return total;
    },

    checkGoldenSpawn: function() {
        // Low chance each auto-tick to spawn the flying golden pigeon
        if (Math.random() < 0.005) {
            if (typeof engine !== 'undefined' && engine.spawnGoldenPigeon) {
                engine.spawnGoldenPigeon();
            }
        }
    },

    catchGoldenPigeon: function(x, y) {
        if (typeof engine !== 'undefined' && engine.despawnGoldenPigeon) {
            engine.despawnGoldenPigeon();
        }
        GAME_STATE.goldenCaught = (GAME_STATE.goldenCaught || 0) + 1;

        // Massive reward scaled by current progress and rebirth multiplier
        const rebirthMult = this.getRebirthMultiplier();
        const breadReward = Math.floor(Math.max(10000, GAME_STATE.factoryLevel * 50000) * rebirthMult);
        const diamondReward = Math.floor(Math.max(1000, GAME_STATE.digSpeed * MINES[GAME_STATE.currentMine].multiplier * this.getPigeonMultiplier() * 100) * rebirthMult);

        GAME_STATE.bread += breadReward;
        GAME_STATE.diamonds += diamondReward;

        this._playSfx('playGolden');
        if (typeof engine !== 'undefined') engine.shakeIntensity = 0.8;

        this.checkAchievements();
        ui.updateStats();

        ui.showFloatingText(x, y - 40, `+${ui.formatNumber(diamondReward)} 💎`, true);
        ui.showFloatingText(x, y + 40, `+${ui.formatNumber(breadReward)} 🍞`, true, true);
    },

    mine: function(x, y) {
        const hint = document.getElementById('mine-hint');
        if (hint) hint.style.display = 'none';

        const now = Date.now();
        if (now - GAME_STATE.lastClickTime < 1000) {
            GAME_STATE.combo = Math.min(GAME_STATE.combo + 1, 100);
        } else {
            GAME_STATE.combo = 1;
        }
        GAME_STATE.lastClickTime = now;
        GAME_STATE.totalMines = (GAME_STATE.totalMines || 0) + 1;
        if (GAME_STATE.combo > (GAME_STATE.maxCombo || 0)) {
            GAME_STATE.maxCombo = GAME_STATE.combo;
        }

        const comboMult = 1 + (GAME_STATE.combo * 0.05);
        const isFever = GAME_STATE.combo >= 50;
        const feverMult = isFever ? 2 : 1;
        const pMult = this.getPigeonMultiplier();
        const rebirthMult = this.getRebirthMultiplier();
        const isCrit = Math.random() < 0.1;

        // Add screen shake
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = isCrit ? 0.3 : (isFever ? 0.1 : 0.05);
        }

        let gained = GAME_STATE.digSpeed * MINES[GAME_STATE.currentMine].multiplier * (isCrit ? 3 : 1) * comboMult * feverMult * pMult * rebirthMult;
        gained = Math.floor(gained);

        GAME_STATE.diamonds += gained;
        this._playSfx('playMine', GAME_STATE.combo, isCrit);
        if (typeof controller !== 'undefined' && controller.pulseEvent) controller.pulseEvent(isCrit ? 'crit' : 'mine');

        if (typeof engine !== 'undefined' && engine.triggerMineAnimation) {
            engine.triggerMineAnimation();
        }
        this.checkAchievements();
        ui.updateStats();
        ui.updateComboDisplay();

        let label = `+${ui.formatNumber(gained)}`;
        if (isCrit && isFever) label = `🔥 FEVER CRIT! +${ui.formatNumber(gained)}`;
        else if (isCrit) label = `CRIT! +${ui.formatNumber(gained)}`;
        else if (isFever) label = `🔥 +${ui.formatNumber(gained)}`;

        ui.showFloatingText(x, y, label, isCrit);
    },

    sellDiamonds: function() {
        if (GAME_STATE.diamonds > 0) {
            const gained = Math.floor(GAME_STATE.diamonds * GAME_STATE.sellRate * this.getRebirthMultiplier());
            GAME_STATE.bread += gained;
            GAME_STATE.diamonds = 0;
            this._playSfx('playSell');
            ui.updateStats();
            ui.showToast(`Sold for ${ui.formatNumber(gained)} 🍞`);

            const breadBox = document.getElementById('bread-box');
            if (breadBox) {
                breadBox.classList.add('stat-pop');
                setTimeout(() => breadBox.classList.remove('stat-pop'), 200);
            }
        } else {
            this._playSfx('playError');
            ui.showToast('No diamonds to sell!');
        }
    },

    upgradeSquad: function() {
        if (GAME_STATE.maxSlots >= 50) {
            this._playSfx('playError');
            ui.showToast('Max slots reached!');
            return;
        }
        let cost = SLOT_COSTS[GAME_STATE.maxSlots];
        if (!cost) cost = 1000000 * (GAME_STATE.maxSlots * GAME_STATE.maxSlots);

        if (GAME_STATE.bread >= cost) {
            GAME_STATE.bread -= cost;
            GAME_STATE.maxSlots++;
            this._playSfx('playUpgrade');
            ui.updateStats();
            ui.populateInventory();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 0.2;
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    upgradeSpeed: function() {
        if (GAME_STATE.bread >= GAME_STATE.upgradeCost) {
            GAME_STATE.bread -= GAME_STATE.upgradeCost;
            GAME_STATE.digSpeed += 1;
            GAME_STATE.upgradeCost = Math.floor(GAME_STATE.upgradeCost * 2.0);
            this._playSfx('playUpgrade');
            ui.updateStats();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 0.1;
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    upgradeAuto: function() {
        if (GAME_STATE.bread >= GAME_STATE.autoCost) {
            GAME_STATE.bread -= GAME_STATE.autoCost;
            GAME_STATE.autoSpeed += 1;
            GAME_STATE.autoCost = Math.floor(GAME_STATE.autoCost * 2.5);
            const hint = document.getElementById('mine-hint');
            if (hint) hint.style.display = 'none';
            this._playSfx('playUpgrade');
            ui.updateStats();
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    upgradeFactory: function() {
        if (GAME_STATE.bread >= GAME_STATE.factoryCost) {
            GAME_STATE.bread -= GAME_STATE.factoryCost;
            GAME_STATE.factoryLevel += 1;
            GAME_STATE.factoryCost = Math.floor(GAME_STATE.factoryCost * 3.0);
            this._playSfx('playUpgrade');
            ui.updateStats();
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    upgradeLuck: function() {
        if (GAME_STATE.bread >= GAME_STATE.luckCost) {
            GAME_STATE.bread -= GAME_STATE.luckCost;
            GAME_STATE.luckLevel = (GAME_STATE.luckLevel || 0) + 1;
            GAME_STATE.luckCost = Math.floor(GAME_STATE.luckCost * 3.2);
            this._playSfx('playUpgrade');
            if (typeof engine !== 'undefined') engine.shakeIntensity = 0.15;
            ui.updateStats();
            ui.showToast(`🍀 Luck Lvl ${GAME_STATE.luckLevel}! (${this.getLuckMultiplier().toFixed(2)}x Rare+ Odds)`);
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    upgradeMine: function() {
        const nextMine = MINES[GAME_STATE.currentMine + 1];
        if (!nextMine || (nextMine.secretMine && !GAME_STATE.nielsMapUnlocked)) {
            this._playSfx('playError');
            ui.showToast('Max mine reached!');
            return;
        }
        if (nextMine.enchanted && !this.hasCompletedBasePigeons()) {
            this._playSfx('playError');
            ui.showToast('🔒 Collect all regular pigeons to unlock Enchanted Mine Areas!');
            return;
        }
        if (GAME_STATE.bread >= nextMine.unlockCost) {
            GAME_STATE.bread -= nextMine.unlockCost;
            GAME_STATE.currentMine++;
            if (typeof engine !== 'undefined' && engine.buildMine) {
                engine.buildMine(GAME_STATE.currentMine);
            }
            this._playSfx('playUnlock', nextMine.enchanted ? 'ultimate' : 'legendary');
            ui.updateStats();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 0.5;
            ui.showToast(`Unlocked ${nextMine.name}!`);
        } else {
            this._playSfx('playError');
            ui.showToast(`Need ${ui.formatNumber(nextMine.unlockCost)} Bread!`);
        }
    },

    redeemSecretCode: function() {
        const inputEl = document.getElementById('secret-code-input');
        const raw = (inputEl ? inputEl.value : '').trim();
        const code = raw.toLowerCase();

        if (code === 'nielsa') {
            ui.closeModal('modal-code-cube');
            this.addToInventory('niels_pigeon', 1, true);
            if (GAME_STATE.equipped.length < GAME_STATE.maxSlots) {
                GAME_STATE.equipped.push('niels_pigeon');
                if (!Array.isArray(GAME_STATE.equippedBirthTimes)) GAME_STATE.equippedBirthTimes = [];
                GAME_STATE.equippedBirthTimes.push(0);
            }
            if (typeof engine !== 'undefined' && engine.loadSquad) {
                engine.loadSquad(GAME_STATE.equipped);
            }
            ui.updateStats();
            ui.populateInventory();
            this.saveGame();

            this._playSfx('playUnlock', 'ultimate');
            ui.triggerUltimateFlash();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 1.4;
            ui.showUnlockModalSingle(
                'niels_pigeon',
                '👑 SECRET CODE "nielsa" ACCEPTED! You unlocked the legendary NIELS PIGEON (x1,000,000 Power)!'
            );
        } else if (code === 'nielsamap') {
            ui.closeModal('modal-code-cube');
            GAME_STATE.nielsMapUnlocked = true;
            const idx = MINES.findIndex(m => m.secretMine);
            if (idx !== -1) {
                GAME_STATE.currentMine = idx;
                if (typeof engine !== 'undefined' && engine.buildMine) {
                    engine.buildMine(idx);
                }
            }
            ui.updateStats();
            this.saveGame();

            this._playSfx('playEnchantedUnlock');
            ui.triggerUltimateFlash();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 1.5;
            ui.showToast('🗺️ SECRET CODE "Nielsamap" ACCEPTED! Welcome to NIELS MINE (x1B Multiplier)!');
        } else {
            this._playSfx('playError');
            ui.showToast('❌ Invalid secret code!');
        }
    },

    rebirth: function() {
        const cost = this.getRebirthCost();
        if (GAME_STATE.bread < cost) {
            this._playSfx('playError');
            ui.showToast(`Need ${ui.formatNumber(cost)} Bread to Rebirth!`);
            return;
        }

        // Reset progress while keeping inventory, equipped, maxSlots, achievements, and stats
        GAME_STATE.bread = 0;
        GAME_STATE.diamonds = 0;
        GAME_STATE.digSpeed = 1;
        GAME_STATE.autoSpeed = 0;
        GAME_STATE.factoryLevel = 0;
        GAME_STATE.luckLevel = 0;
        GAME_STATE.upgradeCost = 5000;
        GAME_STATE.autoCost = 25000;
        GAME_STATE.factoryCost = 250000;
        GAME_STATE.luckCost = 100000;
        GAME_STATE.currentMine = 0;
        GAME_STATE.combo = 0;
        GAME_STATE.rebirths = (GAME_STATE.rebirths || 0) + 1;

        if (typeof engine !== 'undefined') {
            if (engine.buildMine) engine.buildMine(0);
            if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
            engine.shakeIntensity = 1.2;
        }

        ui.triggerUltimateFlash();
        this._playSfx('playUnlock', 'mythic');
        this.checkAchievements();
        this.saveGame();
        ui.updateStats();
        ui.updateComboDisplay();

        const el = document.createElement('div');
        el.className = 'floating-alert';
        el.innerText = `✨ REBIRTH #${GAME_STATE.rebirths}! (${ui.formatNumber(this.getRebirthMultiplier())}x POWER) ✨`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 3500);
        ui.showToast(`Rebirth #${GAME_STATE.rebirths} complete! Permanent ${ui.formatNumber(this.getRebirthMultiplier())}x Power & +0.5x Luck!`);
    },

    openBoxStore: function() {
        const luckInfo = document.getElementById('luck-store-info');
        if (luckInfo) {
            luckInfo.innerText = `🍀 Luck Multiplier: x${this.getLuckMultiplier().toFixed(2)}`;
        }

        const cost1 = document.getElementById('store-cost-1');
        if (cost1) {
            if (GAME_STATE.freeBoxes > 0) {
                cost1.innerText = `FREE (${GAME_STATE.freeBoxes} left)`;
                cost1.style.color = '#4ade80';
            } else {
                cost1.innerText = `${ui.formatNumber(GAME_STATE.boxCost)} 🍞`;
                cost1.style.color = '';
            }
        }

        const c10 = document.getElementById('store-cost-10');
        const c100 = document.getElementById('store-cost-100');
        const c1k = document.getElementById('store-cost-1k');
        const c10k = document.getElementById('store-cost-10k');
        if (c10) c10.innerText = `${ui.formatNumber(GAME_STATE.boxCost * 10)} 🍞`;
        if (c100) c100.innerText = `${ui.formatNumber(GAME_STATE.boxCost * 100)} 🍞`;
        if (c1k) c1k.innerText = `${ui.formatNumber(GAME_STATE.boxCost * 1000)} 🍞`;
        if (c10k) c10k.innerText = `${ui.formatNumber(GAME_STATE.boxCost * 10000)} 🍞`;
        if (typeof ui !== 'undefined' && typeof ui.updateEnchantedStoreSection === 'function') {
            ui.updateEnchantedStoreSection();
        }
        ui.openModal('modal-box-store');
    },

    buyEnchantedBox: function(amount) {
        if (isSpinning) return;
        if (!this.hasCompletedBasePigeons()) {
            this._playSfx('playError');
            ui.showToast('🔒 Collect all regular pigeons to unlock Enchanted Boxes!');
            return;
        }

        const enchantedBoxCost = 5000000;
        const totalCost = enchantedBoxCost * amount;
        if (GAME_STATE.bread >= totalCost) {
            GAME_STATE.bread -= totalCost;
            this._playSfx('playUpgrade');
            ui.updateStats();
            ui.closeModal('modal-box-store');

            if (amount === 1) {
                this.executeEnchantedRoulette();
            } else {
                this.executeMultiEnchantedBoxes(amount);
            }
        } else {
            this._playSfx('playError');
            ui.showToast(`Need ${ui.formatNumber(totalCost)} Bread!`);
        }
    },

    getRolledEnchantedPigeon: function(totalWeight) {
        // Independent roll for the 5 Enchanted Ultimates (1 in 99,999,999,999, scaled up to 100x by luck)
        const ultPool = ['e_lava_dragon', 'e_river_god', 'e_rainbow_dragon', 'e_the_cat', 'e_frost_dragon'];
        const ultBase = (typeof ULTIMATE_ODDS !== 'undefined') ? ULTIMATE_ODDS : (1 / 99999999999);
        const ultRate = ultBase * Math.min(100, this.getLuckMultiplier());
        if (Math.random() < ultRate) {
            return ultPool[Math.floor(Math.random() * ultPool.length)];
        }

        const tw = totalWeight || this.getEnchantedTotalWeight();
        const roll = Math.random() * tw;

        let cumulative = 0;
        for (const key in PIGEON_TYPES) {
            if (!PIGEON_TYPES[key].enchanted || PIGEON_TYPES[key].rarity === 'enchanted_ultimate' || PIGEON_TYPES[key].hidden) continue;
            cumulative += this.getEnchantedEffectiveWeight(key);
            if (roll <= cumulative) return key;
        }
        return 'e_fairy';
    },

    buyCustomBox: function() {
        const input = document.getElementById('custom-box-amount');
        let amount = parseInt(input ? input.value : '1', 10);
        if (isNaN(amount) || amount <= 0) amount = 1;
        if (amount > 99999999) amount = 99999999;
        this.buyBox(amount);
    },

    buyBox: function(amount) {
        if (isSpinning) return;

        if (amount === 1 && GAME_STATE.freeBoxes > 0) {
            GAME_STATE.freeBoxes--;
            this._playSfx('playUpgrade');
            ui.closeModal('modal-box-store');
            this.executeRoulette();
            return;
        }

        const totalCost = GAME_STATE.boxCost * amount;
        if (GAME_STATE.bread >= totalCost) {
            GAME_STATE.bread -= totalCost;
            this._playSfx('playUpgrade');
            ui.updateStats();
            ui.closeModal('modal-box-store');

            if (amount === 1) {
                this.executeRoulette();
            } else {
                this.executeMultiBoxes(amount);
            }
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    getRolledPigeon: function(totalWeight) {
        // Independent roll for the 4 Ultimates (1 in 99,999,999,999, scaled up to 100x by luck)
        const ultPool = ['ultimate_dragon', 'shadow_dragon', 'ultimate_phoenix', 'ice_dragon'];
        const ultBase = (typeof ULTIMATE_ODDS !== 'undefined') ? ULTIMATE_ODDS : (1 / 99999999999);
        const ultRate = ultBase * Math.min(100, this.getLuckMultiplier());
        if (Math.random() < ultRate) {
            return ultPool[Math.floor(Math.random() * ultPool.length)];
        }

        const tw = totalWeight || this.getTotalWeight();
        const roll = Math.random() * tw;

        let cumulative = 0;
        for (const key in PIGEON_TYPES) {
            if (key === 'base' || PIGEON_TYPES[key].rarity === 'ultimate' || PIGEON_TYPES[key].hidden || PIGEON_TYPES[key].enchanted) continue;
            cumulative += this.getEffectiveWeight(key);
            if (roll <= cumulative) return key;
        }
        return 'brown_pigeon';
    },

    addToInventory: function(type, amount = 1, isBreeding = false) {
        if (!PIGEON_TYPES[type]) return;
        if (!GAME_STATE.inventory[type]) GAME_STATE.inventory[type] = { m: 0, f: 0 };

        const inv = GAME_STATE.inventory[type];
        const current = inv.m + inv.f;
        let toAdd = amount;

        if (!isBreeding && current + amount > 5) {
            toAdd = Math.max(0, 5 - current);
            if (amount - toAdd > 0) {
                GAME_STATE.bread += (amount - toAdd) * (PIGEON_TYPES[type].cost && PIGEON_TYPES[type].cost < Number.MAX_SAFE_INTEGER ? PIGEON_TYPES[type].cost * 0.05 : 100);
            }
        }

        for (let i = 0; i < toAdd; i++) {
            if (type === 'ozzy') inv.m++;
            else if (type === 'pepper') inv.f++;
            else {
                if (Math.random() < 0.5) inv.m++;
                else inv.f++;
            }
        }
        ui.checkAllPigeonsOwned();
    },

    nest: function() {
        if (!nestSelectedMale || !nestSelectedFemale) {
            this._playSfx('playError');
            ui.showToast('Select both a Male and a Female to breed!');
            return;
        }

        const r1 = PIGEON_TYPES[nestSelectedMale].rarity;
        const r2 = PIGEON_TYPES[nestSelectedFemale].rarity;
        const cost = Math.floor((NEST_COSTS[r1] + NEST_COSTS[r2]) / 2);

        if (GAME_STATE.bread < cost) {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
            return;
        }
        GAME_STATE.bread -= cost;

        const babies = (Math.random() < 0.20) ? 2 : 1;
        const resultType = (Math.random() < 0.5) ? nestSelectedMale : nestSelectedFemale;

        this.addToInventory(resultType, babies, true);

        // Ensure equippedBirthTimes is synced before auto-equipping newly hatched mini babies
        if (!Array.isArray(GAME_STATE.equippedBirthTimes)) {
            GAME_STATE.equippedBirthTimes = new Array(GAME_STATE.equipped.length).fill(0);
        }
        while (GAME_STATE.equippedBirthTimes.length < GAME_STATE.equipped.length) {
            GAME_STATE.equippedBirthTimes.push(0);
        }

        // Auto-equip newly hatched baby (or both twins!) as mini babies
        for (let b = 0; b < babies; b++) {
            const nowTs = Date.now();
            if (GAME_STATE.equipped.length < GAME_STATE.maxSlots) {
                GAME_STATE.equipped.push(resultType);
                GAME_STATE.equippedBirthTimes.push(nowTs);
            } else if (GAME_STATE.equipped.length > 0) {
                let replaceIdx = -1;
                let lowestRank = Infinity;
                for (let pass = 0; pass < 2 && replaceIdx === -1; pass++) {
                    for (let i = 0; i < GAME_STATE.equipped.length; i++) {
                        const bt = GAME_STATE.equippedBirthTimes[i] || 0;
                        const isBaby = bt > 0 && (nowTs - bt) < 300000;
                        if (pass === 0 && isBaby) continue;
                        const pData = PIGEON_TYPES[GAME_STATE.equipped[i]];
                        const rank = pData ? RARITY_ORDER.indexOf(pData.rarity) : -1;
                        if (rank < lowestRank) {
                            lowestRank = rank;
                            replaceIdx = i;
                        }
                    }
                }
                if (replaceIdx === -1) replaceIdx = 0;
                GAME_STATE.equipped[replaceIdx] = resultType;
                GAME_STATE.equippedBirthTimes[replaceIdx] = nowTs;
            }
        }

        if (typeof engine !== 'undefined' && engine.loadSquad) {
            engine.loadSquad(GAME_STATE.equipped);
        }

        this.checkAchievements();
        ui.updateStats();
        ui.populateNesting();

        const rarity = PIGEON_TYPES[resultType].rarity;
        if (rarity === 'ultimate' || rarity === 'enchanted_ultimate') {
            if (typeof engine !== 'undefined') engine.shakeIntensity = 1.5;
            ui.triggerUltimateFlash();
        }
        this._playSfx('playUnlock', rarity);

        ui.showUnlockModalSingle(
            resultType,
            `A ${PIGEON_TYPES[resultType].name} hatched! Auto-equipped as a mini baby (grows to full size in 5 mins)!`
        );
        const titleEl = document.getElementById('unlocked-title');
        if (titleEl) {
            titleEl.innerText = babies === 2 ? 'TWINS HATCHED! 🥚🥚' : 'NEW BABY HATCHED! 🥚';
        }
    },

    unlockHiddenPigeon: function() {
        this.addToInventory('hidden_pigeon', 1, true);

        if (!Array.isArray(GAME_STATE.equippedBirthTimes)) {
            GAME_STATE.equippedBirthTimes = new Array(GAME_STATE.equipped.length).fill(0);
        }
        while (GAME_STATE.equippedBirthTimes.length < GAME_STATE.equipped.length) {
            GAME_STATE.equippedBirthTimes.push(0);
        }

        if (GAME_STATE.equipped.length < GAME_STATE.maxSlots) {
            GAME_STATE.equipped.push('hidden_pigeon');
            GAME_STATE.equippedBirthTimes.push(0);
        }

        if (typeof engine !== 'undefined') {
            if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
            engine.shakeIntensity = 1.2;
        }

        this.checkAchievements();
        ui.updateStats();
        ui.populateInventory();
        this._playSfx('playUnlock', 'ultimate');
        ui.triggerUltimateFlash();
        ui.showUnlockModalSingle(
            'hidden_pigeon',
            '👁️ 0.1% SECRET DISCOVERED! Click it in your squad to morph between Wolf, Dragon & Cat!'
        );
    },

    executeRoulette: function() {
        isSpinning = true;
        const totalWeight = this.getTotalWeight();
        const wonType = this.getRolledPigeon(totalWeight);

        const strip = document.getElementById('roulette-strip');
        strip.style.transition = 'none';
        strip.style.transform = 'translateX(0px)';
        strip.innerHTML = '';

        const itemWidth = 90;
        const totalItems = 50;
        const winIndex = 43;

        const validKeys = Object.keys(PIGEON_TYPES).filter(k => k !== 'base' && !PIGEON_TYPES[k].hidden && !PIGEON_TYPES[k].enchanted);

        for (let i = 0; i < totalItems; i++) {
            let type = wonType;
            if (i !== winIndex) {
                type = validKeys[Math.floor(Math.random() * validKeys.length)];
            }
            const div = document.createElement('div');
            div.className = 'roulette-item';

            const data = PIGEON_TYPES[type] || PIGEON_TYPES.brown_pigeon;
            const imgSrc = data.iconUrl
                ? `<img src="${data.iconUrl}" style="width:60px; height:60px; object-fit:contain; margin-bottom:5px;">`
                : `<div style="font-size:2rem; margin-bottom:5px;">🐦</div>`;
            div.innerHTML = `${imgSrc}<div class="${data.color}">${data.name}</div>`;
            strip.appendChild(div);
        }

        ui.openModal('modal-roulette');

        // Schedule subtle decelerating roulette tick pulses over the 5-second spin
        let tickDelay = 55;
        let elapsed = 0;
        const self = this;
        const scheduleTick = function() {
            if (!isSpinning || elapsed >= 4700) return;
            self._playSfx('playTick');
            elapsed += tickDelay;
            tickDelay = Math.min(420, Math.floor(tickDelay * 1.13));
            setTimeout(scheduleTick, tickDelay);
        };
        setTimeout(scheduleTick, 60);

        requestAnimationFrame(function() {
            const container = document.querySelector('.roulette-container');
            const containerWidth = container ? container.offsetWidth : 300;
            const targetX = (winIndex * itemWidth) + (itemWidth / 2) - (containerWidth / 2);
            const randomOffset = (Math.random() - 0.5) * (itemWidth * 0.8);
            const finalX = targetX + randomOffset;

            void strip.offsetHeight;

            strip.style.transition = 'transform 5s cubic-bezier(0.1, 0.9, 0.2, 1)';
            strip.style.transform = `translateX(-${finalX}px)`;

            setTimeout(function() {
                isSpinning = false;
                ui.closeModal('modal-roulette');

                game.addToInventory(wonType, 1);

                const rarity = PIGEON_TYPES[wonType].rarity;
                if (rarity === 'ultimate') {
                    if (typeof engine !== 'undefined') engine.shakeIntensity = 1.5;
                    ui.triggerUltimateFlash();
                } else if (rarity === 'silent' || rarity === 'secret') {
                    if (typeof engine !== 'undefined') engine.shakeIntensity = 0.8;
                }
                game._playSfx('playUnlock', rarity);

                ui.showUnlockModalSingle(wonType);
                game.checkAchievements();
            }, 5500);
        });
    },

    executeMultiBoxes: function(amount) {
        ui.showToast(`Unboxing ${ui.formatNumber(amount)} Boxes...`);
        isSpinning = true;

        const totalWeight = this.getTotalWeight();
        const wonTypes = [];

        if (amount > 10000) {
            let totalWon = 0;

            // Independent bulk check for the 4 Ultimates (1 in 99,999,999,999, scaled up to 100x by luck)
            const ultPool = ['ultimate_dragon', 'shadow_dragon', 'ultimate_phoenix', 'ice_dragon'];
            const ultBase = (typeof ULTIMATE_ODDS !== 'undefined') ? ULTIMATE_ODDS : (1 / 99999999999);
            const ultRate = ultBase * Math.min(100, this.getLuckMultiplier());
            if (Math.random() < amount * ultRate) {
                const uKey = ultPool[Math.floor(Math.random() * ultPool.length)];
                this.addToInventory(uKey, 1);
                wonTypes.push(uKey);
                totalWon += 1;
            }

            for (const key in PIGEON_TYPES) {
                if (key === 'base' || PIGEON_TYPES[key].rarity === 'ultimate' || PIGEON_TYPES[key].hidden || PIGEON_TYPES[key].enchanted) continue;
                const chance = this.getEffectiveWeight(key) / totalWeight;
                const expected = amount * chance;
                let actual = 0;
                if (expected < 1) {
                    if (Math.random() < expected) actual = 1;
                } else {
                    const variance = expected * 0.1 * (Math.random() - 0.5);
                    actual = Math.max(0, Math.floor(expected + variance));
                }
                if (actual > 0) {
                    totalWon += actual;
                    this.addToInventory(key, actual);
                    for (let j = 0; j < Math.min(actual, 100); j++) wonTypes.push(key);
                }
            }
            if (totalWon < amount) {
                const remainder = amount - totalWon;
                this.addToInventory('brown_pigeon', remainder);
                for (let j = 0; j < Math.min(remainder, 50); j++) wonTypes.push('brown_pigeon');
            }
        } else {
            for (let i = 0; i < amount; i++) {
                const roll = this.getRolledPigeon(totalWeight);
                wonTypes.push(roll);
                this.addToInventory(roll, 1);
            }
        }

        // Determine highest rarity unboxed for celebration SFX/VFX
        let highestRank = -1;
        let highestRarity = 'common';
        for (let i = 0; i < wonTypes.length; i++) {
            const r = PIGEON_TYPES[wonTypes[i]].rarity;
            const rank = RARITY_ORDER.indexOf(r);
            if (rank > highestRank) {
                highestRank = rank;
                highestRarity = r;
            }
        }

        const container = document.getElementById('multi-roulette-grid');
        container.innerHTML = '';

        const displayLimit = 50;
        const visualAmount = Math.min(amount, displayLimit);
        const size = visualAmount > 30 ? '35px' : (visualAmount > 10 ? '45px' : '60px');
        container.style.gridTemplateColumns = `repeat(auto-fit, minmax(${size}, 1fr))`;
        document.getElementById('multi-roulette-title').innerText = `Unboxing ${ui.formatNumber(amount)}x...`;

        const validKeys = Object.keys(PIGEON_TYPES).filter(k => k !== 'base' && !PIGEON_TYPES[k].hidden && !PIGEON_TYPES[k].enchanted);
        const visualBoxes = [];

        for (let i = 0; i < visualAmount; i++) {
            const box = document.createElement('div');
            box.style.width = size;
            box.style.height = size;
            box.style.background = '#0f172a';
            box.style.border = '1px solid #334155';
            box.style.borderRadius = '6px';
            box.style.display = 'flex';
            box.style.justifyContent = 'center';
            box.style.alignItems = 'center';

            const img = document.createElement('img');
            img.style.width = '80%';
            img.style.height = '80%';
            img.style.objectFit = 'contain';

            const randStart = validKeys[Math.floor(Math.random() * validKeys.length)];
            img.src = PIGEON_TYPES[randStart].iconUrl || '';

            box.appendChild(img);
            container.appendChild(box);
            visualBoxes.push({ box: box, img: img, finalType: wonTypes[i] || wonTypes[0] || 'brown_pigeon' });
        }

        const overflowEl = document.getElementById('multi-roulette-overflow');
        if (overflowEl) {
            overflowEl.innerText = amount > displayLimit ? `+${ui.formatNumber(amount - displayLimit)} more opened!` : '';
        }

        ui.openModal('modal-multi-roulette');

        const revealVisualBoxes = function() {
            visualBoxes.forEach(function(vb) {
                const pData = PIGEON_TYPES[vb.finalType] || PIGEON_TYPES.brown_pigeon;
                if (pData && pData.iconUrl) {
                    vb.img.src = pData.iconUrl;
                    vb.img.style.animation = 'popIn 0.3s forwards';
                }
            });
        };

        const finishMulti = function() {
            isSpinning = false;
            ui.closeModal('modal-multi-roulette');

            if (highestRarity === 'ultimate') {
                if (typeof engine !== 'undefined') engine.shakeIntensity = 1.5;
                ui.triggerUltimateFlash();
            } else if (highestRarity === 'silent' || highestRarity === 'secret') {
                if (typeof engine !== 'undefined') engine.shakeIntensity = 0.8;
            }
            game._playSfx('playUnlock', highestRarity);

            ui.showUnlockModalMulti(wonTypes, amount, 0);
            game.checkAchievements();
        };

        if (amount >= 1000) {
            setTimeout(function() {
                game._playSfx('playTick');
                revealVisualBoxes();
                setTimeout(finishMulti, 1500);
            }, 500);
            return;
        }

        let spins = 0;
        const maxSpins = 20;
        const spinInterval = setInterval(function() {
            spins++;
            if (spins % 2 === 0) game._playSfx('playTick');
            visualBoxes.forEach(function(vb) {
                const rand = validKeys[Math.floor(Math.random() * validKeys.length)];
                if (PIGEON_TYPES[rand].iconUrl) vb.img.src = PIGEON_TYPES[rand].iconUrl;
            });

            if (spins >= maxSpins) {
                clearInterval(spinInterval);
                revealVisualBoxes();
                setTimeout(finishMulti, 1500);
            }
        }, 100);
    },

    executeEnchantedRoulette: function() {
        isSpinning = true;
        const totalWeight = this.getEnchantedTotalWeight();
        const wonType = this.getRolledEnchantedPigeon(totalWeight);

        const strip = document.getElementById('roulette-strip');
        strip.style.transition = 'none';
        strip.style.transform = 'translateX(0px)';
        strip.innerHTML = '';

        const itemWidth = 90;
        const totalItems = 50;
        const winIndex = 43;

        const validKeys = Object.keys(PIGEON_TYPES).filter(k => PIGEON_TYPES[k].enchanted && !PIGEON_TYPES[k].hidden);

        for (let i = 0; i < totalItems; i++) {
            let type = wonType;
            if (i !== winIndex) {
                type = validKeys[Math.floor(Math.random() * validKeys.length)];
            }
            const div = document.createElement('div');
            div.className = 'roulette-item';

            const data = PIGEON_TYPES[type] || PIGEON_TYPES.e_fairy;
            const imgSrc = data.iconUrl
                ? `<img src="${data.iconUrl}" style="width:60px; height:60px; object-fit:contain; margin-bottom:5px;">`
                : `<div style="font-size:2rem; margin-bottom:5px;">✨</div>`;
            div.innerHTML = `${imgSrc}<div class="${data.color}">${data.name}</div>`;
            strip.appendChild(div);
        }

        ui.openModal('modal-roulette');

        let tickDelay = 55;
        let elapsed = 0;
        const self = this;
        const scheduleTick = function() {
            if (!isSpinning || elapsed >= 4700) return;
            self._playSfx('playTick');
            elapsed += tickDelay;
            tickDelay = Math.min(420, Math.floor(tickDelay * 1.13));
            setTimeout(scheduleTick, tickDelay);
        };
        setTimeout(scheduleTick, 60);

        requestAnimationFrame(function() {
            const container = document.querySelector('.roulette-container');
            const containerWidth = container ? container.offsetWidth : 300;
            const targetX = (winIndex * itemWidth) + (itemWidth / 2) - (containerWidth / 2);
            const randomOffset = (Math.random() - 0.5) * (itemWidth * 0.8);
            const finalX = targetX + randomOffset;

            void strip.offsetHeight;

            strip.style.transition = 'transform 5s cubic-bezier(0.1, 0.9, 0.2, 1)';
            strip.style.transform = `translateX(-${finalX}px)`;

            setTimeout(function() {
                isSpinning = false;
                ui.closeModal('modal-roulette');

                game.addToInventory(wonType, 1);

                const rarity = PIGEON_TYPES[wonType].rarity;
                if (rarity === 'enchanted_ultimate') {
                    if (typeof engine !== 'undefined') engine.shakeIntensity = 1.6;
                    ui.triggerUltimateFlash();
                    game._playSfx('playUnlock', 'ultimate');
                } else if (rarity === 'enchanted_silent' || rarity === 'enchanted_legendary') {
                    if (typeof engine !== 'undefined') engine.shakeIntensity = 0.9;
                    game._playSfx('playUnlock', 'silent');
                } else {
                    game._playSfx('playUnlock', 'mythic');
                }

                ui.showUnlockModalSingle(wonType);
                game.checkAchievements();
            }, 5500);
        });
    },

    executeMultiEnchantedBoxes: function(amount) {
        ui.showToast(`✨ Unboxing ${ui.formatNumber(amount)} Enchanted Boxes...`);
        isSpinning = true;

        const totalWeight = this.getEnchantedTotalWeight();
        const wonTypes = [];

        if (amount > 10000) {
            let totalWon = 0;

            // Independent bulk check for the 5 Enchanted Ultimates (1 in 99,999,999,999, scaled up to 100x by luck)
            const ultPool = ['e_lava_dragon', 'e_river_god', 'e_rainbow_dragon', 'e_the_cat', 'e_frost_dragon'];
            const ultBase = (typeof ULTIMATE_ODDS !== 'undefined') ? ULTIMATE_ODDS : (1 / 99999999999);
            const ultRate = ultBase * Math.min(100, this.getLuckMultiplier());
            if (Math.random() < amount * ultRate) {
                const uKey = ultPool[Math.floor(Math.random() * ultPool.length)];
                this.addToInventory(uKey, 1);
                wonTypes.push(uKey);
                totalWon += 1;
            }

            for (const key in PIGEON_TYPES) {
                if (!PIGEON_TYPES[key].enchanted || PIGEON_TYPES[key].rarity === 'enchanted_ultimate' || PIGEON_TYPES[key].hidden) continue;
                const chance = this.getEnchantedEffectiveWeight(key) / totalWeight;
                const expected = amount * chance;
                let actual = 0;
                if (expected < 1) {
                    if (Math.random() < expected) actual = 1;
                } else {
                    const variance = expected * 0.1 * (Math.random() - 0.5);
                    actual = Math.max(0, Math.floor(expected + variance));
                }
                if (actual > 0) {
                    totalWon += actual;
                    this.addToInventory(key, actual);
                    for (let j = 0; j < Math.min(actual, 100); j++) wonTypes.push(key);
                }
            }
            if (totalWon < amount) {
                const remainder = amount - totalWon;
                this.addToInventory('e_fairy', remainder);
                for (let j = 0; j < Math.min(remainder, 50); j++) wonTypes.push('e_fairy');
            }
        } else {
            for (let i = 0; i < amount; i++) {
                const roll = this.getRolledEnchantedPigeon(totalWeight);
                wonTypes.push(roll);
                this.addToInventory(roll, 1);
            }
        }

        let highestRank = -1;
        let highestRarity = 'enchanted_common';
        for (let i = 0; i < wonTypes.length; i++) {
            const r = PIGEON_TYPES[wonTypes[i]].rarity;
            const rank = RARITY_ORDER.indexOf(r);
            if (rank > highestRank) {
                highestRank = rank;
                highestRarity = r;
            }
        }

        const container = document.getElementById('multi-roulette-grid');
        container.innerHTML = '';

        const displayLimit = 50;
        const visualAmount = Math.min(amount, displayLimit);
        const size = visualAmount > 30 ? '35px' : (visualAmount > 10 ? '45px' : '60px');
        container.style.gridTemplateColumns = `repeat(auto-fit, minmax(${size}, 1fr))`;
        document.getElementById('multi-roulette-title').innerText = `✨ Unboxing ${ui.formatNumber(amount)}x Enchanted...`;

        const validKeys = Object.keys(PIGEON_TYPES).filter(k => PIGEON_TYPES[k].enchanted && !PIGEON_TYPES[k].hidden);
        const visualBoxes = [];

        for (let i = 0; i < visualAmount; i++) {
            const box = document.createElement('div');
            box.style.width = size;
            box.style.height = size;
            box.style.background = '#1e1035';
            box.style.border = '1px solid #c084fc';
            box.style.borderRadius = '6px';
            box.style.display = 'flex';
            box.style.justifyContent = 'center';
            box.style.alignItems = 'center';

            const img = document.createElement('img');
            img.style.width = '80%';
            img.style.height = '80%';
            img.style.objectFit = 'contain';

            const randStart = validKeys[Math.floor(Math.random() * validKeys.length)];
            img.src = PIGEON_TYPES[randStart].iconUrl || '';

            box.appendChild(img);
            container.appendChild(box);
            visualBoxes.push({ box: box, img: img, finalType: wonTypes[i] || wonTypes[0] || 'e_fairy' });
        }

        const overflowEl = document.getElementById('multi-roulette-overflow');
        if (overflowEl) {
            overflowEl.innerText = amount > displayLimit ? `+${ui.formatNumber(amount - displayLimit)} more opened!` : '';
        }

        ui.openModal('modal-multi-roulette');

        const revealVisualBoxes = function() {
            visualBoxes.forEach(function(vb) {
                const pData = PIGEON_TYPES[vb.finalType] || PIGEON_TYPES.e_fairy;
                if (pData && pData.iconUrl) {
                    vb.img.src = pData.iconUrl;
                    vb.img.style.animation = 'popIn 0.3s forwards';
                }
            });
        };

        const finishMulti = function() {
            isSpinning = false;
            ui.closeModal('modal-multi-roulette');

            if (highestRarity === 'enchanted_ultimate') {
                if (typeof engine !== 'undefined') engine.shakeIntensity = 1.6;
                ui.triggerUltimateFlash();
                game._playSfx('playUnlock', 'ultimate');
            } else if (highestRarity === 'enchanted_silent' || highestRarity === 'enchanted_legendary') {
                if (typeof engine !== 'undefined') engine.shakeIntensity = 0.9;
                game._playSfx('playUnlock', 'silent');
            } else {
                game._playSfx('playUnlock', 'mythic');
            }

            ui.showUnlockModalMulti(wonTypes, amount, 0);
            game.checkAchievements();
        };

        if (amount >= 1000) {
            setTimeout(function() {
                game._playSfx('playTick');
                revealVisualBoxes();
                setTimeout(finishMulti, 1500);
            }, 500);
            return;
        }

        let spins = 0;
        const maxSpins = 20;
        const spinInterval = setInterval(function() {
            spins++;
            if (spins % 2 === 0) game._playSfx('playTick');
            visualBoxes.forEach(function(vb) {
                const rand = validKeys[Math.floor(Math.random() * validKeys.length)];
                if (PIGEON_TYPES[rand].iconUrl) vb.img.src = PIGEON_TYPES[rand].iconUrl;
            });

            if (spins >= maxSpins) {
                clearInterval(spinInterval);
                revealVisualBoxes();
                setTimeout(finishMulti, 1500);
            }
        }, 100);
    },

    equipSquad: function(type) {
        const equippedCount = GAME_STATE.equipped.filter(t => t === type).length;
        const owned = GAME_STATE.inventory[type] ? (GAME_STATE.inventory[type].m + GAME_STATE.inventory[type].f) : 0;

        if (equippedCount >= owned) {
            this._playSfx('playError');
            ui.showToast(`You only own ${owned} of this type!`);
            return;
        }

        if (GAME_STATE.equipped.length < GAME_STATE.maxSlots) {
            if (!Array.isArray(GAME_STATE.equippedBirthTimes)) {
                GAME_STATE.equippedBirthTimes = new Array(GAME_STATE.equipped.length).fill(0);
            }
            while (GAME_STATE.equippedBirthTimes.length < GAME_STATE.equipped.length) {
                GAME_STATE.equippedBirthTimes.push(0);
            }
            GAME_STATE.equipped.push(type);
            GAME_STATE.equippedBirthTimes.push(0);
            if (typeof engine !== 'undefined' && engine.loadSquad) {
                engine.loadSquad(GAME_STATE.equipped);
            }
            this._playSfx('playJump');
            ui.populateInventory();
            ui.updateStats();
            if (typeof engine !== 'undefined') engine.shakeIntensity = 0.1;
        } else {
            this._playSfx('playError');
            ui.showToast('Squad full! Buy more slots.');
        }
    },

    unequipSquad: function(index) {
        GAME_STATE.equipped.splice(index, 1);
        if (Array.isArray(GAME_STATE.equippedBirthTimes)) {
            GAME_STATE.equippedBirthTimes.splice(index, 1);
        }
        if (typeof engine !== 'undefined' && engine.loadSquad) {
            engine.loadSquad(GAME_STATE.equipped);
        }
        this._playSfx('playTick');
        ui.populateInventory();
        ui.updateStats();
    },

    equipBestSquad: function() {
        const ownedKeys = Object.keys(PIGEON_TYPES).filter(key => {
            const inv = GAME_STATE.inventory[key];
            return inv && (inv.m + inv.f) > 0;
        });

        // Sort descending by rarity multiplier (ultimate_dragon x500 always first!), then by cost
        ownedKeys.sort((a, b) => {
            const multA = RARITY_MULTIPLIERS[PIGEON_TYPES[a].rarity] || 1;
            const multB = RARITY_MULTIPLIERS[PIGEON_TYPES[b].rarity] || 1;
            if (multB !== multA) return multB - multA;
            return (PIGEON_TYPES[b].cost || 0) - (PIGEON_TYPES[a].cost || 0);
        });

        const newEquipped = [];
        for (let i = 0; i < ownedKeys.length && newEquipped.length < GAME_STATE.maxSlots; i++) {
            const key = ownedKeys[i];
            const inv = GAME_STATE.inventory[key];
            const owned = inv.m + inv.f;
            const toEquip = Math.min(owned, GAME_STATE.maxSlots - newEquipped.length);
            for (let j = 0; j < toEquip; j++) {
                newEquipped.push(key);
            }
        }

        GAME_STATE.equipped = newEquipped;
        GAME_STATE.equippedBirthTimes = new Array(newEquipped.length).fill(0);
        if (typeof engine !== 'undefined') {
            if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
            engine.shakeIntensity = 0.2;
        }
        this._playSfx('playUpgrade');
        ui.populateInventory();
        ui.updateStats();
        ui.showToast(`Equipped Best Squad (${newEquipped.length}/${GAME_STATE.maxSlots})!`);
    },

    unequipAll: function() {
        GAME_STATE.equipped = [];
        GAME_STATE.equippedBirthTimes = [];
        if (typeof engine !== 'undefined' && engine.loadSquad) {
            engine.loadSquad(GAME_STATE.equipped);
        }
        this._playSfx('playTick');
        ui.populateInventory();
        ui.updateStats();
        ui.showToast('Unequipped all pigeons.');
    },

    stealActivePigeon: function(slotIndex) {
        if (typeof slotIndex !== 'number' || slotIndex < 0 || slotIndex >= GAME_STATE.equipped.length) {
            return;
        }
        const stolenType = GAME_STATE.equipped[slotIndex];
        GAME_STATE.equipped.splice(slotIndex, 1);
        if (Array.isArray(GAME_STATE.equippedBirthTimes)) {
            GAME_STATE.equippedBirthTimes.splice(slotIndex, 1);
        }

        const inv = GAME_STATE.inventory[stolenType];
        if (inv) {
            if (inv.m > 0) inv.m--;
            else if (inv.f > 0) inv.f--;
        }

        let totalOwned = 0;
        for (const k in GAME_STATE.inventory) {
            const entry = GAME_STATE.inventory[k];
            if (entry) {
                totalOwned += (entry.m || 0) + (entry.f || 0);
            }
        }
        if (totalOwned <= 0) {
            GAME_STATE.inventory.base = { m: 1, f: 0 };
        }

        this.saveGame();
        ui.updateStats();
        ui.populateInventory();
        ui.showToast(
            '🐉 THE BLACK DRAGON STOLE YOUR ' +
            (PIGEON_TYPES[stolenType] ? PIGEON_TYPES[stolenType].name.toUpperCase() : 'PIGEON') +
            ' FOREVER!'
        );
    },

    buySpecificPigeon: function(type, event) {
        if (event && event.stopPropagation) event.stopPropagation();
        const data = PIGEON_TYPES[type];
        if (!data) return;
        if (GAME_STATE.bread >= data.cost) {
            GAME_STATE.bread -= data.cost;
            this.addToInventory(type, 1, true); // Buying bypasses 5 limit
            this.checkAchievements();

            if (data.rarity === 'ultimate' || data.rarity === 'enchanted_ultimate') {
                if (typeof engine !== 'undefined') engine.shakeIntensity = 1.5;
                ui.triggerUltimateFlash();
            }
            this._playSfx('playUnlock', data.rarity);

            ui.updateStats();
            ui.populateInventory();
            ui.showToast(`Bought ${data.name}!`);
        } else {
            this._playSfx('playError');
            ui.showToast('Not enough Bread!');
        }
    },

    checkAchievements: function() {
        if (typeof ACHIEVEMENTS === 'undefined' || !Array.isArray(ACHIEVEMENTS)) return;
        if (!Array.isArray(GAME_STATE.achievements)) GAME_STATE.achievements = [];

        let unlockedAny = false;
        for (let i = 0; i < ACHIEVEMENTS.length; i++) {
            const ach = ACHIEVEMENTS[i];
            if (GAME_STATE.achievements.indexOf(ach.id) === -1) {
                let passed = false;
                try { passed = Boolean(ach.check(GAME_STATE)); } catch (e) {}
                if (passed) {
                    GAME_STATE.achievements.push(ach.id);
                    GAME_STATE.bread += ach.reward;
                    unlockedAny = true;
                    this._playSfx('playAchievement');
                    ui.showToast(`🏆 ${ach.name}! (+${ui.formatNumber(ach.reward)} 🍞)`);
                }
            }
        }
        if (unlockedAny) {
            ui.updateStats();
        }
    }
};
