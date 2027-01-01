// --- UI LOGIC ---
const ui = {
    _toastTimer: null,
    _flashTimer: null,
    _pigeonJumpscareTimer: null,
    _scaryJumpscareTimer: null,
    _darkFigureJumpscareTimer: null,
    _sigeonWormTimer: null,
    _helloNielsTimer: null,
    _omachiTextTimer: null,
    _omachiJumpscareTimer: null,
    noClickingActive: false,
    noClickingStrikes: 0,
    _noClickingTimer: null,

    formatNumber: function(num) {
        if (typeof num !== 'number' || isNaN(num)) return '0';
        if (!isFinite(num)) return '∞';
        const sign = num < 0 ? '-' : '';
        const abs = Math.abs(num);

        if (abs >= 1e33) return sign + (abs / 1e33).toFixed(2) + 'Dc';
        if (abs >= 1e30) return sign + (abs / 1e30).toFixed(2) + 'No';
        if (abs >= 1e27) return sign + (abs / 1e27).toFixed(2) + 'Oc';
        if (abs >= 1e24) return sign + (abs / 1e24).toFixed(2) + 'Sp';
        if (abs >= 1e21) return sign + (abs / 1e21).toFixed(2) + 'Sx';
        if (abs >= 1e18) return sign + (abs / 1e18).toFixed(2) + 'Qi';
        if (abs >= 1e15) return sign + (abs / 1e15).toFixed(2) + 'Q';
        if (abs >= 1e12) return sign + (abs / 1e12).toFixed(2) + 'T';
        if (abs >= 1e9) return sign + (abs / 1e9).toFixed(2) + 'B';
        if (abs >= 1e6) return sign + (abs / 1e6).toFixed(2) + 'M';
        return sign + Math.floor(abs).toLocaleString();
    },

    checkAllPigeonsOwned: function() {
        const completedBase = (typeof game !== 'undefined' && typeof game.hasCompletedBasePigeons === 'function')
            ? game.hasCompletedBasePigeons()
            : false;

        if (completedBase && !GAME_STATE.enchantedUnlocked) {
            GAME_STATE.enchantedUnlocked = true;
            GAME_STATE.maxSlots = Math.max(GAME_STATE.maxSlots, 50);
            if (typeof sfx !== 'undefined') {
                if (typeof sfx.playEnchantedUnlock === 'function') {
                    try { sfx.playEnchantedUnlock(); } catch (e) {}
                } else if (typeof sfx.playUnlock === 'function') {
                    try { sfx.playUnlock('ultimate'); } catch (e) {}
                }
            }
            this.triggerUltimateFlash();
            this.showToast('✨ ENCHANTED REALM UNLOCKED! 33 Enchanted Pigeons & Fairy Mine Areas!');
            this.updateStats();
            this.populateInventory();
            return;
        }

        if (completedBase && GAME_STATE.maxSlots < 50) {
            GAME_STATE.maxSlots = 50;
            this.showToast('All pigeons collected! 50 Slots UNLOCKED!');
            this.updateStats();
            this.populateInventory();
        }
    },

    updateEnchantedStoreSection: function() {
        const unlockedEl = document.getElementById('enchanted-box-unlocked');
        const lockedEl = document.getElementById('enchanted-box-locked');
        const progressEl = document.getElementById('enchanted-lock-progress');
        const isUnlocked = (typeof game !== 'undefined' && typeof game.hasCompletedBasePigeons === 'function')
            ? game.hasCompletedBasePigeons()
            : Boolean(GAME_STATE.enchantedUnlocked);

        if (unlockedEl) unlockedEl.style.display = isUnlocked ? 'block' : 'none';
        if (lockedEl) lockedEl.style.display = isUnlocked ? 'none' : 'block';

        if (!isUnlocked && progressEl && typeof game !== 'undefined' && typeof game.getBaseCollectionProgress === 'function') {
            const prog = game.getBaseCollectionProgress();
            progressEl.innerText = `Collect all regular pigeons (${prog.owned} / ${prog.total}) to unlock 33 Enchanted Pigeons & 5 Fairy Mine Areas!`;
        }
    },

    updateStats: function() {
        const setText = function(id, val) {
            const el = document.getElementById(id);
            if (el) el.innerText = val;
        };

        setText('bread-display', this.formatNumber(GAME_STATE.bread));
        setText('diamond-display', this.formatNumber(GAME_STATE.diamonds));

        // Squad slots
        const btnSquad = document.getElementById('btn-squad');
        if (GAME_STATE.maxSlots < 50) {
            let cost = SLOT_COSTS[GAME_STATE.maxSlots];
            if (!cost) cost = 1000000 * (GAME_STATE.maxSlots * GAME_STATE.maxSlots);
            if (btnSquad) {
                btnSquad.innerText = `${this.formatNumber(cost)} 🍞`;
                btnSquad.style.background = '';
            }
            setText('desc-squad', `${GAME_STATE.maxSlots}/50 Slots`);
        } else {
            if (btnSquad) {
                btnSquad.innerText = 'MAX';
                btnSquad.style.background = '#64748b';
            }
            setText('desc-squad', '50/50 Slots');
        }

        // Dig speed
        setText('btn-dig', `${this.formatNumber(GAME_STATE.upgradeCost)} 🍞`);
        setText('desc-dig', `Lvl ${GAME_STATE.digSpeed} (+${this.formatNumber(GAME_STATE.digSpeed)} 💎/tap)`);

        // Auto miner
        setText('btn-auto', `${this.formatNumber(GAME_STATE.autoCost)} 🍞`);
        setText('desc-auto', `Lvl ${GAME_STATE.autoSpeed} (${this.formatNumber(GAME_STATE.autoSpeed)}/sec)`);

        // Bread factory
        const rebirthMult = game.getRebirthMultiplier();
        setText('btn-factory', `${this.formatNumber(GAME_STATE.factoryCost)} 🍞`);
        setText('desc-factory', `Lvl ${GAME_STATE.factoryLevel} (${this.formatNumber(GAME_STATE.factoryLevel * 15 * rebirthMult)}/sec)`);

        // Luck upgrade
        setText('btn-luck', `${this.formatNumber(GAME_STATE.luckCost)} 🍞`);
        setText('desc-luck', `Lvl ${GAME_STATE.luckLevel || 0} (x${game.getLuckMultiplier().toFixed(2)} Luck)`);
        setText('luck-store-info', `🍀 Luck Multiplier: x${game.getLuckMultiplier().toFixed(2)}`);

        // Mine upgrade & badge
        const currentMine = MINES[GAME_STATE.currentMine] || MINES[0];
        const rawNextMine = MINES[GAME_STATE.currentMine + 1];
        const nextMine = (rawNextMine && rawNextMine.secretMine && !GAME_STATE.nielsMapUnlocked) ? null : rawNextMine;
        const btnMine = document.getElementById('btn-mine');
        const enchantedReady = (typeof game !== 'undefined' && typeof game.hasCompletedBasePigeons === 'function')
            ? game.hasCompletedBasePigeons()
            : Boolean(GAME_STATE.enchantedUnlocked);
        const nextMineLocked = Boolean(nextMine && nextMine.enchanted && !enchantedReady);

        if (btnMine) {
            if (!nextMine) {
                btnMine.innerText = 'MAX';
                btnMine.style.background = '#64748b';
            } else if (nextMineLocked) {
                btnMine.innerText = '🔒 LOCKED';
                btnMine.style.background = '#475569';
            } else {
                btnMine.innerText = `${this.formatNumber(nextMine.unlockCost)} 🍞`;
                btnMine.style.background = nextMine.enchanted
                    ? 'linear-gradient(135deg, #c084fc, #ec4899)'
                    : '';
            }
        }
        if (!nextMine) {
            setText('desc-mine', `${currentMine.name} (MAX)`);
        } else if (nextMineLocked) {
            setText('desc-mine', `🔒 ${nextMine.name} (Collect all regular pigeons!)`);
        } else {
            const prefix = nextMine.enchanted ? '✨ ' : '';
            setText('desc-mine', `Next: ${prefix}${nextMine.name} (x${this.formatNumber(nextMine.multiplier)})`);
        }
        const badgePrefix = currentMine.enchanted ? '✨ ' : '';
        setText('mine-name-badge', `${badgePrefix}${currentMine.name} • x${this.formatNumber(currentMine.multiplier)}`);

        this.updateEnchantedStoreSection();

        // Rebirth / Prestige
        const rebirthCost = game.getRebirthCost();
        setText('btn-rebirth', `${this.formatNumber(rebirthCost)} 🍞`);
        setText('desc-rebirth', `Rebirths: ${GAME_STATE.rebirths || 0} (x${this.formatNumber(rebirthMult)} Power)`);

        // Sell rate & total power
        setText('sell-rate-display', `Multiplier: x${this.formatNumber(currentMine.multiplier)}`);
        setText('power-display', `Power: x${this.formatNumber(game.getTotalPower())}`);

        // Fever banner
        const feverBanner = document.getElementById('fever-banner');
        if (feverBanner) {
            if (GAME_STATE.combo >= 50) feverBanner.classList.add('active');
            else feverBanner.classList.remove('active');
        }

        // Mute button icon
        const btnMute = document.getElementById('btn-mute');
        if (btnMute && typeof sfx !== 'undefined' && typeof sfx.isMuted === 'function') {
            btnMute.innerText = sfx.isMuted() ? '🔇' : '🔊';
        }
    },

    toggleMute: function() {
        if (typeof sfx === 'undefined' || typeof sfx.toggleMute !== 'function') return;
        const muted = sfx.toggleMute();
        const btnMute = document.getElementById('btn-mute');
        if (btnMute) btnMute.innerText = muted ? '🔇' : '🔊';
        this.showToast(muted ? '🔇 Sound Muted' : '🔊 Sound Enabled');
    },

    toggleCamera: function() {
        if (typeof engine === 'undefined' || typeof engine.resetCamera !== 'function') return;
        const label = engine.resetCamera();
        this.showToast(`🎥 Camera: ${label}`);
    },

    updateComboDisplay: function() {
        const cd = document.getElementById('combo-display');
        const feverBanner = document.getElementById('fever-banner');

        if (GAME_STATE.combo > 1) {
            const mult = 1 + (GAME_STATE.combo * 0.05);
            const isFever = GAME_STATE.combo >= 50;
            if (cd) {
                cd.innerText = isFever ? `🔥 FEVER x${(mult * 2).toFixed(2)}` : `Combo x${mult.toFixed(2)}`;
                cd.style.opacity = 1;

                cd.classList.remove('combo-pulse', 'combo-hot', 'combo-fire');
                void cd.offsetWidth;
                cd.classList.add('combo-pulse');

                if (GAME_STATE.combo >= 50) cd.classList.add('combo-fire');
                else if (GAME_STATE.combo >= 20) cd.classList.add('combo-hot');
            }
            if (feverBanner) {
                if (isFever) feverBanner.classList.add('active');
                else feverBanner.classList.remove('active');
            }
        } else {
            if (cd) cd.style.opacity = 0;
            if (feverBanner) feverBanner.classList.remove('active');
        }
    },

    triggerUltimateFlash: function() {
        const flash = document.getElementById('ultimate-flash');
        if (!flash) return;
        flash.classList.remove('active');
        void flash.offsetWidth;
        flash.classList.add('active');
        if (this._flashTimer) clearTimeout(this._flashTimer);
        this._flashTimer = setTimeout(function() {
            flash.classList.remove('active');
        }, 1400);
    },

    triggerPigeonJumpscare: function(type) {
        const overlay = document.getElementById('jumpscare-pigeon-overlay');
        const img = document.getElementById('jumpscare-pigeon-img');
        if (img) {
            let src = (typeof PIGEON_TYPES !== 'undefined' && PIGEON_TYPES[type] && PIGEON_TYPES[type].iconUrl)
                ? PIGEON_TYPES[type].iconUrl
                : '';
            if (!src || type === 'base') {
                if (typeof engine !== 'undefined' && typeof engine.capturePigeonFace === 'function') {
                    try {
                        src = engine.capturePigeonFace(type) || src;
                    } catch (e) {}
                }
            }
            if (!src) {
                src = "data:image/svg+xml;utf8," + encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
                    '<circle cx="100" cy="100" r="88" fill="#64748b" stroke="#f8fafc" stroke-width="6"/>' +
                    '<circle cx="70" cy="82" r="20" fill="#facc15"/><circle cx="130" cy="82" r="20" fill="#facc15"/>' +
                    '<circle cx="70" cy="82" r="9" fill="#0f172a"/><circle cx="130" cy="82" r="9" fill="#0f172a"/>' +
                    '<polygon points="100,96 78,128 122,128" fill="#f97316"/>' +
                    '</svg>'
                );
            }
            img.src = src;
        }
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._pigeonJumpscareTimer) clearTimeout(this._pigeonJumpscareTimer);
            this._pigeonJumpscareTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 900);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playPigeonJumpscare === 'function') {
            sfx.playPigeonJumpscare();
        }
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = Math.max(engine.shakeIntensity || 0, 0.9);
        }
    },

    triggerScaryJumpscare: function() {
        const overlay = document.getElementById('jumpscare-scary-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._scaryJumpscareTimer) clearTimeout(this._scaryJumpscareTimer);
            this._scaryJumpscareTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 1150);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playScaryJumpscare === 'function') {
            sfx.playScaryJumpscare();
        }
        if (typeof controller !== 'undefined' && controller.pulseEvent) {
            controller.pulseEvent('jumpscare');
        }
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = Math.max(engine.shakeIntensity || 0, 1.8);
        }
    },

    triggerSigeonWorm: function() {
        const overlay = document.getElementById('sigeon-worm-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._sigeonWormTimer) clearTimeout(this._sigeonWormTimer);
            this._sigeonWormTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 3000);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playSigeonWorm === 'function') {
            sfx.playSigeonWorm();
        }
        this.showToast('🪱 YOU FOUND THE 1% SIGEON WORM PIGEON! 🐦');
    },

    triggerDarkFigure: function() {
        if (typeof engine !== 'undefined' && typeof engine.startDarkFigure3D === 'function') {
            engine.startDarkFigure3D();
        }
    },

    triggerDarkFigureJumpscare: function() {
        const overlay = document.getElementById('jumpscare-dark-figure-overlay');
        const img = document.getElementById('jumpscare-dark-figure-img');
        if (img) {
            img.src = 'assets/dark-figure-jumpscare-eyes.png';
        }
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._darkFigureJumpscareTimer) clearTimeout(this._darkFigureJumpscareTimer);
            this._darkFigureJumpscareTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 1600);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playDarkFigureJumpscare === 'function') {
            sfx.playDarkFigureJumpscare();
        }
        if (typeof controller !== 'undefined' && controller.pulseEvent) {
            controller.pulseEvent('jumpscare');
        }
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = Math.max(engine.shakeIntensity || 0, 2.5);
        }
    },

    triggerNoClickingWarning: function() {
        const overlay = document.getElementById('no-clicking-overlay');
        const counter = document.getElementById('no-clicking-counter');
        this.noClickingStrikes = 0;
        this.noClickingActive = true;
        if (counter) {
            counter.innerText = 'DO NOT CLICK! (0 / 3)';
        }
        if (overlay) {
            overlay.classList.add('active');
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playDragonWarning === 'function') {
            sfx.playDragonWarning();
        }
        if (this._noClickingTimer) clearTimeout(this._noClickingTimer);
        const self = this;
        this._noClickingTimer = setTimeout(function() {
            self.noClickingActive = false;
            self.noClickingStrikes = 0;
            self._noClickingTimer = null;
            if (overlay) overlay.classList.remove('active');
        }, 10000);
    },

    handleNoClickingClick: function() {
        if (!this.noClickingActive) return;
        this.noClickingStrikes++;

        const overlay = document.getElementById('no-clicking-overlay');
        const counter = document.getElementById('no-clicking-counter');
        const card = overlay ? overlay.querySelector('.no-clicking-card') : null;

        if (counter) {
            counter.innerText = 'DO NOT CLICK! (' + this.noClickingStrikes + ' / 3)';
        }
        if (card) {
            card.classList.remove('strike-shake');
            void card.offsetWidth;
            card.classList.add('strike-shake');
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playDragonWarning === 'function') {
            sfx.playDragonWarning();
        }

        if (this._noClickingTimer) {
            clearTimeout(this._noClickingTimer);
            this._noClickingTimer = null;
        }

        if (this.noClickingStrikes >= 3) {
            this.noClickingActive = false;
            if (overlay) overlay.classList.remove('active');
            if (typeof engine !== 'undefined' && engine.spawnColossalBlackDragonSnatch) {
                engine.spawnColossalBlackDragonSnatch();
            }
            return;
        }

        const self = this;
        this._noClickingTimer = setTimeout(function() {
            self.noClickingActive = false;
            self.noClickingStrikes = 0;
            self._noClickingTimer = null;
            if (overlay) overlay.classList.remove('active');
        }, 10000);
    },

    triggerHelloNiels: function() {
        const overlay = document.getElementById('hello-niels-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._helloNielsTimer) clearTimeout(this._helloNielsTimer);
            this._helloNielsTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 2000);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playGlitchWhisper === 'function') {
            sfx.playGlitchWhisper();
        }
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = Math.max(engine.shakeIntensity || 0, 0.8);
        }
    },

    showOmaChiText: function() {
        const overlay = document.getElementById('omachi-text-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._omachiTextTimer) clearTimeout(this._omachiTextTimer);
            this._omachiTextTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 2800);
        }
    },

    triggerOmaChiJumpscare: function() {
        const overlay = document.getElementById('jumpscare-omachi-overlay');
        if (overlay) {
            overlay.classList.remove('active');
            void overlay.offsetWidth;
            overlay.classList.add('active');
            if (this._omachiJumpscareTimer) clearTimeout(this._omachiJumpscareTimer);
            this._omachiJumpscareTimer = setTimeout(function() {
                overlay.classList.remove('active');
            }, 1550);
        }
        if (typeof sfx !== 'undefined' && typeof sfx.playOmaChiJumpscare === 'function') {
            sfx.playOmaChiJumpscare();
        }
        if (typeof controller !== 'undefined' && controller.pulseEvent) {
            controller.pulseEvent('jumpscare');
        }
        if (typeof engine !== 'undefined') {
            engine.shakeIntensity = Math.max(engine.shakeIntensity || 0, 2.6);
        }
    },

    showFloatingText: function(x, y, text, isCrit = false, isBread = false) {
        const el = document.createElement('div');
        el.className = 'floating-text';
        el.innerText = text;
        if (isCrit) {
            el.style.color = '#facc15';
            el.style.fontSize = '2.5rem';
            el.style.textShadow = '0 0 15px rgba(250, 204, 21, 1)';
            el.style.zIndex = '10';
        }
        if (isBread) {
            el.style.color = '#f59e0b';
        }
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        document.body.appendChild(el);
        setTimeout(function() { el.remove(); }, 1000);
    },

    showToast: function(msg) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.innerText = msg;
        toast.style.opacity = 1;
        if (this._toastTimer) clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(function() {
            toast.style.opacity = 0;
        }, 2200);
    },

    openModal: function(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'flex';
    },

    closeModal: function(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    },

    openInventory: function() {
        this.populateInventory();
        this.openModal('modal-inventory');
    },

    openSaveModal: function() {
        this.populateSaveModal();
        this.openModal('modal-saves');
    },

    openAchievements: function() {
        this.populateAchievements();
        this.openModal('modal-achievements');
    },

    openCodeCubeModal: function() {
        const input = document.getElementById('secret-code-input');
        if (input) input.value = '';
        this.openModal('modal-code-cube');
        if (input) input.focus();
    },

    setInventoryFilter: function(rarity) {
        currentInventoryFilter = rarity || 'all';
        const pills = document.querySelectorAll('.filter-pill');
        pills.forEach(function(pill) {
            const pillRarity = pill.getAttribute('data-rarity') || pill.getAttribute('data-filter') || '';
            if (pillRarity === currentInventoryFilter) {
                pill.classList.add('active');
            } else {
                pill.classList.remove('active');
            }
        });
        this.populateInventory();
    },

    populateSaveModal: function() {
        const container = document.getElementById('save-slots-container');
        if (!container) return;
        container.innerHTML = '';
        for (let i = 1; i <= 3; i++) {
            const saved = localStorage.getItem(`pigeonMinerSave_${i}`);
            const slotDiv = document.createElement('div');
            slotDiv.style.background = '#334155';
            slotDiv.style.padding = '12px';
            slotDiv.style.borderRadius = '12px';
            slotDiv.style.display = 'flex';
            slotDiv.style.justifyContent = 'space-between';
            slotDiv.style.alignItems = 'center';
            slotDiv.style.border = (CURRENT_SLOT === i) ? '2px solid #4ade80' : '2px solid #475569';

            let infoHTML = `<div style="text-align: left;">
                <div style="font-weight: bold; color: var(--primary);">Save Slot ${i} ${(CURRENT_SLOT === i) ? '(Active)' : ''}</div>
                <div style="font-size: 0.8rem; color: #cbd5e1;">Empty</div>
            </div>`;

            if (saved) {
                try {
                    const data = JSON.parse(saved);
                    const rebirthBadge = data.rebirths ? ` | ✨ ${data.rebirths}` : '';
                    infoHTML = `<div style="text-align: left;">
                        <div style="font-weight: bold; color: var(--primary);">Save Slot ${i} ${(CURRENT_SLOT === i) ? '(Active)' : ''}</div>
                        <div style="font-size: 0.8rem; color: #cbd5e1;">🍞 ${ui.formatNumber(data.bread)} | 💎 ${ui.formatNumber(data.diamonds)}${rebirthBadge}</div>
                    </div>`;
                } catch (e) {}
            }

            const btnDiv = document.createElement('div');
            btnDiv.style.display = 'flex';
            btnDiv.style.gap = '5px';
            if (CURRENT_SLOT !== i) {
                const loadBtn = document.createElement('button');
                loadBtn.innerText = 'Load';
                loadBtn.style.padding = '8px 12px';
                loadBtn.style.fontSize = '0.8rem';
                loadBtn.style.borderRadius = '8px';
                loadBtn.onclick = function() { game.switchSave(i); };
                btnDiv.appendChild(loadBtn);
            }
            if (saved) {
                const delBtn = document.createElement('button');
                delBtn.innerText = 'Delete';
                delBtn.style.padding = '8px 12px';
                delBtn.style.fontSize = '0.8rem';
                delBtn.style.borderRadius = '8px';
                delBtn.style.borderColor = '#ef4444';
                delBtn.onclick = function() { game.deleteSave(i, this); };
                btnDiv.appendChild(delBtn);
            }
            slotDiv.innerHTML = infoHTML;
            slotDiv.appendChild(btnDiv);
            container.appendChild(slotDiv);
        }
    },

    populateInventory: function() {
        const enchantedUnlocked = (typeof game !== 'undefined' && typeof game.hasCompletedBasePigeons === 'function')
            ? game.hasCompletedBasePigeons()
            : Boolean(GAME_STATE.enchantedUnlocked);

        const enchantedPill = document.getElementById('filter-pill-enchanted');
        if (enchantedPill) {
            enchantedPill.style.display = enchantedUnlocked ? '' : 'none';
        }
        if (!enchantedUnlocked && currentInventoryFilter === 'enchanted') {
            currentInventoryFilter = 'all';
        }

        // Update collection progress (exclude locked hidden & locked enchanted pigeons from denominator)
        const allKeys = Object.keys(PIGEON_TYPES).filter(k => k !== 'base');
        let discovered = 0;
        let totalDiscoverable = 0;
        for (let i = 0; i < allKeys.length; i++) {
            const k = allKeys[i];
            const pData = PIGEON_TYPES[k];
            const inv = GAME_STATE.inventory[k];
            const isOwned = inv && (inv.m + inv.f) > 0;
            if (pData.hidden && !isOwned) continue;
            if (pData.enchanted && !enchantedUnlocked) continue;
            totalDiscoverable++;
            if (isOwned) discovered++;
        }
        const progressEl = document.getElementById('collection-progress');
        if (progressEl) {
            progressEl.innerText = `Discovered: ${discovered} / ${totalDiscoverable}`;
        }

        // Render equip slots
        const equipContainer = document.getElementById('equip-slots-container');
        if (equipContainer) {
            equipContainer.innerHTML = '';
            for (let i = 0; i < 50; i++) {
                const slot = document.createElement('div');

                if (i < GAME_STATE.maxSlots) {
                    const type = GAME_STATE.equipped[i];
                    if (type && PIGEON_TYPES[type]) {
                        slot.className = 'equip-slot filled';
                        if (PIGEON_TYPES[type].iconUrl) {
                            slot.innerHTML = `<img src="${PIGEON_TYPES[type].iconUrl}"><div class="unequip-badge">X</div>`;
                        } else {
                            slot.innerHTML = `<span>🐦</span><div class="unequip-badge">X</div>`;
                        }
                        slot.onclick = () => game.unequipSquad(i);
                    } else {
                        slot.className = 'equip-slot';
                    }
                } else if (i === GAME_STATE.maxSlots) {
                    slot.className = 'equip-slot';
                    let cost = SLOT_COSTS[i];
                    if (!cost) cost = 1000000 * (i * i);
                    slot.innerHTML = `Buy<br>${ui.formatNumber(cost)}`;
                    slot.onclick = () => game.upgradeSquad();
                } else {
                    slot.className = 'equip-slot';
                    slot.style.opacity = '0.4';
                    slot.innerHTML = '🔒';
                }

                equipContainer.appendChild(slot);
            }
        }

        // Render filtered inventory grid
        const grid = document.getElementById('inventory-grid');
        if (!grid) return;
        grid.innerHTML = '';

        const filteredKeys = allKeys.filter(key => {
            const data = PIGEON_TYPES[key];
            if (data.enchanted && !enchantedUnlocked) return false;
            if (!currentInventoryFilter || currentInventoryFilter === 'all') return true;
            if (currentInventoryFilter === 'enchanted') return Boolean(data.enchanted);
            return data.rarity === currentInventoryFilter;
        });

        for (let i = 0; i < filteredKeys.length; i++) {
            const key = filteredKeys[i];
            const data = PIGEON_TYPES[key];
            const invData = GAME_STATE.inventory[key] || { m: 0, f: 0 };
            const owned = invData.m + invData.f;
            const equippedCount = GAME_STATE.equipped.filter(t => t === key).length;
            const isUnlocked = owned > 0;

            if (data.hidden && !isUnlocked) continue;

            const div = document.createElement('div');
            div.className = `inv-item tier-${data.rarity}${isUnlocked ? '' : ' locked'}${equippedCount > 0 ? ' active' : ''}`;

            let content = '';
            if (isUnlocked) {
                content += `<div class="qty-badge">x${ui.formatNumber(owned)}</div>`;
            }
            if (data.hidden && isUnlocked) {
                content += `<div class="hidden-badge">👁️ HIDDEN</div>`;
            }

            const rarityLabel = (typeof RARITY_LABELS !== 'undefined' && RARITY_LABELS[data.rarity])
                ? RARITY_LABELS[data.rarity]
                : data.rarity.toUpperCase();
            content += `<div class="${data.color}" style="font-size:0.55rem; font-weight:900; letter-spacing:0.05em; text-transform:uppercase; margin-bottom:2px;">${rarityLabel}</div>`;

            const imgSrc = data.iconUrl
                ? `<img src="${data.iconUrl}" style="width:42px; height:42px; object-fit:contain; margin-bottom:2px;">`
                : `<div style="font-size:2rem; margin-bottom:2px;">🐦</div>`;

            content += `${imgSrc}<div class="${data.color}" style="font-weight:bold;">${data.name}</div>`;
            content += `<div style="font-size:0.65rem; color:#cbd5e1;">x${ui.formatNumber(RARITY_MULTIPLIERS[data.rarity])} Pwr</div>`;

            if (isUnlocked) {
                content += `<div style="font-size:0.55rem; color:#94a3b8; margin-top:2px;">♂${invData.m} ♀${invData.f}</div>`;
            }

            if (equippedCount > 0) {
                content += `<div style="color:#4ade80; font-size:0.6rem; margin-top:3px; font-weight:bold;">EQUIPPED (${equippedCount})</div>`;
            } else if (!isUnlocked && data.cost < Number.MAX_SAFE_INTEGER) {
                content += `<button class="buy-pigeon-btn" onclick="game.buySpecificPigeon('${key}', event)">Buy: ${ui.formatNumber(data.cost)}</button>`;
            }

            div.innerHTML = content;
            if (isUnlocked) {
                div.onclick = function() { game.equipSquad(key); };
            }
            grid.appendChild(div);
        }
    },

    populateAchievements: function() {
        const container = document.getElementById('achievements-list');
        if (!container || typeof ACHIEVEMENTS === 'undefined') return;
        container.innerHTML = '';

        const unlockedIds = Array.isArray(GAME_STATE.achievements) ? GAME_STATE.achievements : [];

        for (let i = 0; i < ACHIEVEMENTS.length; i++) {
            const ach = ACHIEVEMENTS[i];
            const isUnlocked = unlockedIds.indexOf(ach.id) !== -1;

            const row = document.createElement('div');
            row.className = `achievement-row${isUnlocked ? ' unlocked' : ''}`;
            row.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="font-size:1.5rem;">${isUnlocked ? '🏆' : '🔒'}</div>
                    <div>
                        <div style="font-weight:800; color:${isUnlocked ? '#4ade80' : '#f8fafc'}; font-size:0.9rem;">${ach.name}</div>
                        <div style="font-size:0.74rem; color:#94a3b8;">${ach.desc}</div>
                    </div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                    <div style="font-weight:800; color:#facc15; font-size:0.8rem;">+${this.formatNumber(ach.reward)} 🍞</div>
                    <div style="font-size:0.68rem; font-weight:700; color:${isUnlocked ? '#4ade80' : '#64748b'};">${isUnlocked ? 'UNLOCKED' : 'LOCKED'}</div>
                </div>
            `;
            container.appendChild(row);
        }
    },

    populateNesting: function() {
        const listM = document.getElementById('nest-male-list');
        const listF = document.getElementById('nest-female-list');
        if (!listM || !listF) return;
        listM.innerHTML = '';
        listF.innerHTML = '';

        let hasM = false;
        let hasF = false;

        for (const key in PIGEON_TYPES) {
            if (key === 'base') continue;
            const inv = GAME_STATE.inventory[key];
            if (!inv) continue;

            const data = PIGEON_TYPES[key];

            if (inv.m > 0) {
                hasM = true;
                const div = document.createElement('div');
                div.className = `nest-selectable ${nestSelectedMale === key ? 'selected-m' : ''}`;
                div.innerHTML = `<img src="${data.iconUrl}"> <div><div class="${data.color}">${data.name}</div></div>`;
                div.onclick = () => {
                    nestSelectedMale = key;
                    this.populateNesting();
                    this.updateNestingAction();
                };
                listM.appendChild(div);
            }

            if (inv.f > 0) {
                hasF = true;
                const div = document.createElement('div');
                div.className = `nest-selectable ${nestSelectedFemale === key ? 'selected-f' : ''}`;
                div.innerHTML = `<img src="${data.iconUrl}"> <div><div class="${data.color}">${data.name}</div></div>`;
                div.onclick = () => {
                    nestSelectedFemale = key;
                    this.populateNesting();
                    this.updateNestingAction();
                };
                listF.appendChild(div);
            }
        }

        if (!hasM) listM.innerHTML = `<div style="color:#94a3b8; font-size:0.8rem; padding:10px;">No Males</div>`;
        if (!hasF) listF.innerHTML = `<div style="color:#94a3b8; font-size:0.8rem; padding:10px;">No Females</div>`;

        this.updateNestingAction();
    },

    updateNestingAction: function() {
        const area = document.getElementById('breed-action-area');
        if (!area) return;
        if (!nestSelectedMale || !nestSelectedFemale) {
            area.innerHTML = 'Select 1 Male and 1 Female from your inventory above!';
            return;
        }

        const mData = PIGEON_TYPES[nestSelectedMale];
        const fData = PIGEON_TYPES[nestSelectedFemale];
        const cost = Math.floor((NEST_COSTS[mData.rarity] + NEST_COSTS[fData.rarity]) / 2);

        const hybridText = `<span style="color:#94a3b8; font-size:0.8rem;">50% ${mData.name} / 50% ${fData.name}</span>`;

        area.innerHTML = `
            <div style="display:flex; justify-content:center; align-items:center; gap:15px; margin-bottom:10px;">
                <img src="${mData.iconUrl}" style="width:40px; height:40px; object-fit:contain;">
                <span style="font-size:1.5rem; color:#facc15;">+</span>
                <img src="${fData.iconUrl}" style="width:40px; height:40px; object-fit:contain;">
            </div>
            ${hybridText}<br>
            <button class="upgrade-btn" style="background:#8b5cf6; padding: 12px 24px; font-size: 1.1rem; margin-top:10px;" onclick="game.nest()">Breed (${this.formatNumber(cost)} 🍞)</button>
        `;
    },

    showUnlockModalSingle: function(type, customDesc = null) {
        const data = PIGEON_TYPES[type];
        if (!data) return;

        const titleEl = document.getElementById('unlocked-title');
        if (titleEl) {
            if (type === 'niels_pigeon') {
                titleEl.innerText = '👑 NIELS PIGEON UNLOCKED! 👑';
            } else if (data.rarity === 'enchanted_ultimate') {
                titleEl.innerText = '✨👑 ENCHANTED ULTIMATE! 👑✨';
            } else if (data.rarity === 'enchanted_silent') {
                titleEl.innerText = '✨ ENCHANTED SILENT! ✨';
            } else if (data.enchanted) {
                titleEl.innerText = '✨ Enchanted Pigeon Found! ✨';
            } else if (type === 'shadow_dragon') {
                titleEl.innerText = '🌙 ULTIMATE UNLOCKED! 🌙';
            } else if (type === 'ice_dragon') {
                titleEl.innerText = '❄️ ULTIMATE UNLOCKED! ❄️';
            } else if (type === 'ultimate_phoenix') {
                titleEl.innerText = '🔥🦅 ULTIMATE UNLOCKED! 🦅🔥';
            } else if (data.rarity === 'ultimate') {
                titleEl.innerText = '🔥 ULTIMATE UNLOCKED! 🔥';
            } else {
                titleEl.innerText = 'New Pigeon Found!';
            }
        }

        const nameEl = document.getElementById('unlocked-name');
        if (nameEl) {
            nameEl.innerText = data.name;
            nameEl.className = data.color;
        }

        let desc = customDesc;
        if (!desc) {
            desc = `You unboxed a ${data.rarity} pigeon!`;
            if (type === 'ultimate_dragon') desc = '🔥🐉 IMPOSSIBLE! 1 in 99,999,999,999 INFERNO DRAGON! Blazing Sovereign of the Deep Core! x1,000,000 Power!';
            else if (type === 'shadow_dragon') desc = '🌙🐉 IMPOSSIBLE! 1 in 99,999,999,999 SHADOW DRAGON! Eclipse Sovereign of the Void! x1,000,000 Power!';
            else if (type === 'ultimate_phoenix') desc = '🔥🦅 IMPOSSIBLE! 1 in 99,999,999,999 ULTIMATE PHOENIX! Eternal Solar Myth Reborn in Flame! x1,000,000 Power!';
            else if (type === 'ice_dragon') desc = '❄️🐉 IMPOSSIBLE! 1 in 99,999,999,999 ICE DRAGON! Glacial Monarch of Frozen Eternity! x1,000,000 Power!';
            else if (type === 'e_lava_dragon') desc = '🌋🐉 IMPOSSIBLE! 1 in 99,999,999,999 LAVA DRAGON! Molten Titan of the Enchanted Core! x5,000,000 Power!';
            else if (type === 'e_river_god') desc = '🌊👑 IMPOSSIBLE! 1 in 99,999,999,999 THE RIVER GOD! Celestial Guardian of Sacred Waters! x5,000,000 Power!';
            else if (type === 'e_rainbow_dragon') desc = '🌈🐉 IMPOSSIBLE! 1 in 99,999,999,999 THE RAINBOW DRAGON! Prismatic Emperor of Pure Light! x5,000,000 Power!';
            else if (type === 'e_the_cat') desc = '🐱✨ IMPOSSIBLE! 1 in 99,999,999,999 THE CAT! Cosmic Feline Overlord of All Realms! x5,000,000 Power!';
            else if (type === 'e_frost_dragon') desc = '🧊🐉 IMPOSSIBLE! 1 in 99,999,999,999 FROST DRAGON! Crystalline Empress of Eternal Winter! x5,000,000 Power!';
            else if (data.rarity === 'enchanted_ultimate') desc = `✨👑 IMPOSSIBLE! 1 in 99,999,999,999 ENCHANTED ULTIMATE ${data.name.toUpperCase()}! x5,000,000 Power!`;
            else if (data.rarity === 'enchanted_silent') desc = `✨🌟 TRANSCENDENT! An Enchanted Silent Pigeon! x250,000 Power!`;
            else if (data.rarity === 'enchanted_legendary') desc = `✨⚡ RADIANT! An Enchanted Legendary Pigeon! x25,000 Power!`;
            else if (data.rarity === 'enchanted_mythic') desc = `✨🔮 MAGICAL! An Enchanted Mythic Pigeon! x5,000 Power!`;
            else if (data.rarity === 'enchanted_rare') desc = `✨💎 SHIMMERING! An Enchanted Rare Pigeon! x750 Power!`;
            else if (data.rarity === 'enchanted_common') desc = `✨🧚 FAIRY MAGIC! An Enchanted Common Pigeon! x250 Power!`;
            else if (data.rarity === 'ultimate') desc = `🔥 IMPOSSIBLE! 1 in 99,999,999,999 ULTIMATE ${data.name.toUpperCase()}! x1,000,000 Power!`;
            else if (type === 'glitch') desc = 'SYSTEM ERROR! GLITCH PIGEON!';
            else if (type === 'sunny') desc = 'THE LEGENDARY WOOD PIGEON! x100 Power!';
            else if (data.rarity === 'silent') desc = 'UNKNOWN ENTITY! A SILENT PIGEON!';
            else if (data.rarity === 'secret') desc = 'IMPOSSIBLE! A SECRET PIGEON!';
            else if (data.rarity === 'mythic') desc = 'INCREDIBLE! A MYTHIC PIGEON!';
            else if (data.rarity === 'legendary') desc = 'WOW! A Legendary Pigeon!';
        }

        const descEl = document.getElementById('unlocked-desc');
        if (descEl) descEl.innerText = desc;

        const previewContainer = document.getElementById('preview-single-container');
        if (previewContainer) {
            if (data.iconUrl) {
                previewContainer.innerHTML = `<img src="${data.iconUrl}" class="preview-img-single">`;
            } else {
                previewContainer.innerHTML = `<div style="font-size: 5rem; text-align:center;">🐦</div>`;
            }
        }

        if (data.rarity === 'ultimate' || data.rarity === 'enchanted_ultimate') {
            this.triggerUltimateFlash();
        }

        this.openModal('modal-unlocked');
    },

    showUnlockModalMulti: function(types, amount) {
        const safeTypes = Array.isArray(types) ? types : [];
        const namesContainer = document.getElementById('unlocked-multi-names');
        if (namesContainer) namesContainer.innerHTML = '';

        const titleEl = document.getElementById('unlocked-multi-title-post');
        const previewContainer = document.getElementById('preview-multi-container');

        if (titleEl) titleEl.innerText = `${ui.formatNumber(amount)}x Pigeons Unlocked!`;

        const counts = {
            enchanted_ultimate: 0,
            enchanted_silent: 0,
            enchanted_legendary: 0,
            enchanted_mythic: 0,
            enchanted_rare: 0,
            enchanted_common: 0,
            ultimate: 0,
            silent: 0,
            secret: 0,
            mythic: 0,
            legendary: 0,
            epic: 0,
            rare: 0,
            common: 0
        };
        safeTypes.forEach(function(t) {
            if (PIGEON_TYPES[t] && typeof counts[PIGEON_TYPES[t].rarity] === 'number') {
                counts[PIGEON_TYPES[t].rarity]++;
            }
        });

        let summaryHTML = `<div style="width:100%; text-align:center; line-height:1.55;">`;
        if (counts.enchanted_ultimate > 0) summaryHTML += `<span class="rarity-enchanted_ultimate" style="font-size:1.75rem;">✨ ENCHANTED ULTIMATE: ${ui.formatNumber(counts.enchanted_ultimate)} ✨</span><br>`;
        if (counts.enchanted_silent > 0) summaryHTML += `<span class="rarity-enchanted_silent" style="font-size:1.4rem;">✨ Enchanted Silent: ${ui.formatNumber(counts.enchanted_silent)}</span><br>`;
        if (counts.enchanted_legendary > 0) summaryHTML += `<span class="rarity-enchanted_legendary" style="font-size:1.2rem;">✨ Enchanted Legendary: ${ui.formatNumber(counts.enchanted_legendary)}</span><br>`;
        if (counts.enchanted_mythic > 0) summaryHTML += `<span class="rarity-enchanted_mythic">✨ Enchanted Mythic: ${ui.formatNumber(counts.enchanted_mythic)}</span><br>`;
        if (counts.enchanted_rare > 0) summaryHTML += `<span class="rarity-enchanted_rare">✨ Enchanted Rare: ${ui.formatNumber(counts.enchanted_rare)}</span><br>`;
        if (counts.enchanted_common > 0) summaryHTML += `<span class="rarity-enchanted_common">✨ Enchanted Common: ${ui.formatNumber(counts.enchanted_common)}</span><br>`;
        if (counts.ultimate > 0) summaryHTML += `<span class="rarity-ultimate" style="font-size:1.75rem;">🔥 ULTIMATE: ${ui.formatNumber(counts.ultimate)} 🔥</span><br>`;
        if (counts.silent > 0) summaryHTML += `<span class="rarity-silent" style="font-size:1.4rem;">SILENT: ${ui.formatNumber(counts.silent)}</span><br>`;
        if (counts.secret > 0) summaryHTML += `<span class="rarity-secret" style="font-size:1.2rem;">SECRET: ${ui.formatNumber(counts.secret)}</span><br>`;
        if (counts.mythic > 0) summaryHTML += `<span class="rarity-mythic">Mythic: ${ui.formatNumber(counts.mythic)}</span><br>`;
        if (counts.legendary > 0) summaryHTML += `<span class="rarity-legendary">Legendary: ${ui.formatNumber(counts.legendary)}</span><br>`;
        if (counts.epic > 0) summaryHTML += `<span class="rarity-epic">Epic: ${ui.formatNumber(counts.epic)}</span><br>`;
        if (counts.rare > 0) summaryHTML += `<span class="rarity-rare">Rare: ${ui.formatNumber(counts.rare)}</span><br>`;
        if (counts.common > 0) summaryHTML += `<span class="rarity-common">Common: ${ui.formatNumber(counts.common)}</span>`;
        summaryHTML += `</div>`;
        if (namesContainer) namesContainer.innerHTML = summaryHTML;

        if (previewContainer) {
            previewContainer.innerHTML = '';

            const displayCount = Math.min(safeTypes.length, 100);
            const displayTypes = safeTypes.slice(0, displayCount);

            displayTypes.forEach(function(type) {
                if (PIGEON_TYPES[type] && PIGEON_TYPES[type].iconUrl) {
                    previewContainer.innerHTML += `<img src="${PIGEON_TYPES[type].iconUrl}" style="width:40px; height:40px; object-fit:contain; animation: popIn 0.5s forwards;">`;
                }
            });

            if (safeTypes.length > displayCount) {
                previewContainer.innerHTML += `<div style="width:100%; text-align:center; color:#cbd5e1; font-weight:bold; margin-top:10px;">...and ${ui.formatNumber(safeTypes.length - displayCount)} more!</div>`;
            }
        }

        if (counts.ultimate > 0 || counts.enchanted_ultimate > 0) {
            this.triggerUltimateFlash();
        }

        this.openModal('modal-unlocked-multi');
    },

    showOfflineModal: function(seconds, diamonds, bread) {
        const statsEl = document.getElementById('offline-stats');
        if (statsEl) {
            statsEl.innerHTML = `Time Away: ${Math.floor(seconds / 60)} min<br/>Diamonds Mined: +${ui.formatNumber(diamonds)} 💎<br/>Bread Baked: +${ui.formatNumber(bread)} 🍞`;
        }
        this.openModal('modal-offline');
    }
};

window.loadGameFromAndroid = function(saveString) {
    if (saveString && saveString.trim() !== '') {
        try {
            const parsed = JSON.parse(saveString);
            if (parsed && typeof parsed.bread !== 'undefined') {
                game.resetGame();
                for (const k in parsed) {
                    if (Object.prototype.hasOwnProperty.call(parsed, k)) {
                        GAME_STATE[k] = parsed[k];
                    }
                }
                game.ensureStateDefaults();
                if (typeof engine !== 'undefined') {
                    if (engine.buildMine) engine.buildMine(GAME_STATE.currentMine);
                    if (engine.loadSquad) engine.loadSquad(GAME_STATE.equipped);
                }
                ui.updateStats();

                if (GAME_STATE.lastSaveTime) {
                    const secs = Math.floor((Date.now() - GAME_STATE.lastSaveTime) / 1000);
                    if (secs > 60) {
                        let d = 0;
                        let b = 0;
                        const rebirthMult = game.getRebirthMultiplier();
                        if (GAME_STATE.autoSpeed > 0) {
                            d = Math.floor(secs * GAME_STATE.autoSpeed * MINES[GAME_STATE.currentMine].multiplier * game.getPigeonMultiplier() * rebirthMult);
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
                ui.showToast('App Save Loaded!');
            }
        } catch (e) {
            console.error('Android load failed', e);
        }
    }
};

function animateLoop() {
    requestAnimationFrame(animateLoop);
    try {
        if (typeof engine !== 'undefined' && engine.update) {
            engine.update();
        }
    } catch (e) {}
}

window.onload = function() {
    // Preload ALL horror/jumpscare images immediately on startup
    [
        'assets/dark-figure-jumpscare-eyes.png',
        'assets/scary-pigeon.png',
        'assets/black-dragon-warning.png',
        'assets/hello-niels-creature.png',
        'assets/sigeon-worm.png',
        'assets/omachi-face.png'
    ].forEach(function(src) {
        const img = new Image();
        img.src = src;
    });

    if (typeof controller !== 'undefined' && controller.init) {
        controller.init();
    }

    game.loadGame();
    setTimeout(function() {
        if (typeof engine !== 'undefined' && engine.init) {
            engine.init();
        }
    }, 100);
    ui.updateStats();

    // Auto-save every 5 seconds
    setInterval(function() {
        game.saveGame();
    }, 5000);

    // Decay combo & fever banner if player stops tapping for >1.5s
    setInterval(function() {
        if (GAME_STATE.combo > 0 && Date.now() - GAME_STATE.lastClickTime > 1500) {
            GAME_STATE.combo = 0;
            ui.updateComboDisplay();
        }
    }, 500);
};
