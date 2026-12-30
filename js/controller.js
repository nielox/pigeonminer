// ============================================================================
// PIGEON MINER 3D — GAMEPAD + SONY DUALSENSE CHAOS CONTROLLER
// Standard Gamepad API (polling + continuous dual-rumble) + WebHID DualSense
// USB Output Report 0x02 (Adaptive Triggers, Lightbar, Player LEDs, Mic LED, Rumble)
// Classic JS (no ES modules) — exposes global `controller`
// ============================================================================

const controller = {
    _initialized: false,
    _rafId: null,
    _lastFrameTime: 0,
    _prevButtons: {},
    _lastMineTime: 0,
    _lastRumbleTime: 0,
    _connectedGamepads: {},

    // Dynamic event boost state (from pulseEvent)
    _boostStrong: 0,
    _boostWeak: 0,
    _boostUntil: 0,
    _activeEventKind: null,
    _eventUntil: 0,

    // WebHID Sony DualSense state
    _hidDevice: null,
    _hidInterval: null,
    _hidBusy: false,
    _hidErrorCount: 0,
    _hidReportBuf: new Uint8Array(47),
    _hidTick: 0,
    _lastTriggerSwitchTime: 0,
    _rightTriggerModeIdx: 0,
    _leftTriggerModeIdx: 2,
    _playerLedIdx: 0,

    // Sony DualSense & DualSense Edge USB filters
    DUALSENSE_FILTERS: [
        { vendorId: 0x054C, productId: 0x0CE6 }, // DualSense
        { vendorId: 0x054C, productId: 0x0DF2 }  // DualSense Edge
    ],

    // Player indicator LED chase sequence
    PLAYER_LED_SEQ: [0x01, 0x02, 0x04, 0x08, 0x10, 0x1F],

    // Trigger mode cycle:
    // 0x26 = vibration/machine-gun buzz, 0x02 = weapon click/snap,
    // 0x01 = hard stiff wall, 0x21 = pulsing trigger kickback
    TRIGGER_MODES: [0x26, 0x02, 0x01, 0x21],

    _toast: function (msg) {
        try {
            if (typeof ui !== 'undefined' && ui && typeof ui.showToast === 'function') {
                ui.showToast(msg);
            }
        } catch (e) {
            // ignore toast errors
        }
    },

    _isHorrorActive: function () {
        const now = performance.now();
        if (now < this._eventUntil && (this._activeEventKind === 'horror' || this._activeEventKind === 'jumpscare')) {
            return true;
        }
        if (typeof engine !== 'undefined' && engine) {
            if (engine.darkFigureActive || (typeof engine.darkWorldBlend === 'number' && engine.darkWorldBlend > 0.25)) {
                return true;
            }
        }
        return false;
    },

    init: function () {
        if (this._initialized) return;
        this._initialized = true;
        this._lastFrameTime = performance.now();

        const self = this;

        // Standard Gamepad connect / disconnect events
        window.addEventListener('gamepadconnected', function (e) {
            if (e && e.gamepad) {
                self._connectedGamepads[e.gamepad.index] = true;
                self._prevButtons[e.gamepad.index] = [];
            }
            self._toast('🎮 Controller Connected!');
        });

        window.addEventListener('gamepaddisconnected', function (e) {
            if (e && e.gamepad) {
                delete self._connectedGamepads[e.gamepad.index];
                delete self._prevButtons[e.gamepad.index];
            }
            self._toast('🎮 Controller Disconnected');
        });

        // WebHID disconnect listener & auto-reconnect previously paired DualSense
        if (typeof navigator !== 'undefined' && navigator.hid) {
            try {
                navigator.hid.addEventListener('disconnect', function (e) {
                    if (self._hidDevice && e && e.device === self._hidDevice) {
                        self._stopDualSenseLoop();
                        self._hidDevice = null;
                        self._toast('🎮 DualSense Disconnected');
                    }
                });

                if (typeof navigator.hid.getDevices === 'function') {
                    navigator.hid.getDevices().then(function (devices) {
                        if (!devices || !devices.length) return;
                        for (let i = 0; i < devices.length; i++) {
                            const dev = devices[i];
                            if (self._isDualSenseDevice(dev)) {
                                self._activateDualSenseDevice(dev, true);
                                break;
                            }
                        }
                    }).catch(function () {
                        // ignore auto-reconnect errors
                    });
                }
            } catch (e) {
                // ignore WebHID init errors
            }
        }

        // Start Gamepad polling loop
        const loop = function (now) {
            self._rafId = requestAnimationFrame(loop);
            self._pollGamepads(now);
        };
        this._rafId = requestAnimationFrame(loop);
    },

    _isDualSenseDevice: function (device) {
        if (!device) return false;
        return device.vendorId === 0x054C && (device.productId === 0x0CE6 || device.productId === 0x0DF2);
    },

    // ========================================================================
    // PULSE EVENTS — Spikes rumble & triggers DualSense lightbar/haptic effects
    // kind: 'mine' | 'crit' | 'jumpscare' | 'explosion' | 'horror'
    // ========================================================================
    pulseEvent: function (kind) {
        const now = performance.now();
        let strong = 0.5;
        let weak = 0.6;
        let durationMs = 260;

        switch (kind) {
            case 'mine':
                strong = 0.55;
                weak = 0.75;
                durationMs = 180;
                break;
            case 'crit':
                strong = 0.92;
                weak = 1.0;
                durationMs = 450;
                break;
            case 'explosion':
                strong = 1.0;
                weak = 1.0;
                durationMs = 700;
                break;
            case 'jumpscare':
                strong = 1.0;
                weak = 1.0;
                durationMs = 1100;
                break;
            case 'horror':
                strong = 0.95;
                weak = 0.9;
                durationMs = 900;
                break;
            default:
                strong = 0.7;
                weak = 0.7;
                durationMs = 250;
                break;
        }

        // Keep stronger/longer active spikes from being downgraded by minor taps
        if (now < this._boostUntil && this._boostStrong > strong && kind === 'mine') {
            return;
        }

        this._boostStrong = strong;
        this._boostWeak = weak;
        this._boostUntil = now + durationMs;
        this._activeEventKind = kind;
        this._eventUntil = now + durationMs;

        // Immediately trigger a DualSense packet for crisp response on big events
        if (this._hidDevice && this._hidDevice.opened && (kind === 'crit' || kind === 'jumpscare' || kind === 'explosion' || kind === 'horror')) {
            this._sendDualSenseReport();
        }
    },

    // ========================================================================
    // STANDARD GAMEPAD API POLLING & CONTROLS
    // ========================================================================
    _pollGamepads: function (now) {
        if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;

        const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrameTime) / 1000));
        this._lastFrameTime = now;

        let gamepads;
        try {
            gamepads = navigator.getGamepads();
        } catch (e) {
            return;
        }
        if (!gamepads) return;

        let anyConnected = false;
        const rumbleDue = (now - this._lastRumbleTime) >= 180;

        for (let i = 0; i < gamepads.length; i++) {
            const gp = gamepads[i];
            if (!gp || !gp.connected) continue;
            anyConnected = true;

            if (!this._connectedGamepads[gp.index]) {
                this._connectedGamepads[gp.index] = true;
                this._prevButtons[gp.index] = [];
            }

            const prev = this._prevButtons[gp.index] || (this._prevButtons[gp.index] = []);
            const buttons = gp.buttons || [];
            const axes = gp.axes || [];

            const isPressed = function (idx) {
                const b = buttons[idx];
                return !!(b && (b.pressed || b.value > 0.5));
            };

            const justPressed = function (idx) {
                return isPressed(idx) && !prev[idx];
            };

            // Button 0 (Cross/A) or Button 7 (R2): Mine! Supports holding with ~110ms rapid-fire
            const mineNowPressed = isPressed(0) || isPressed(7);
            const mineJustPressed = justPressed(0) || justPressed(7);
            if (mineJustPressed || (mineNowPressed && (now - this._lastMineTime) >= 110)) {
                this._lastMineTime = now;
                if (typeof game !== 'undefined' && game && typeof game.mine === 'function') {
                    game.mine(window.innerWidth / 2, window.innerHeight / 2);
                }
                this.pulseEvent('mine');
            }

            // Button 1 (Circle/B): Close any open .modal-overlay
            if (justPressed(1)) {
                this._closeAnyOpenModal();
            }

            // Button 2 (Square/X): Sell Stones!
            if (justPressed(2)) {
                if (typeof game !== 'undefined' && game && typeof game.sellDiamonds === 'function') {
                    game.sellDiamonds();
                }
            }

            // Button 3 (Triangle/Y): Click a random active squad pigeon!
            if (justPressed(3)) {
                if (typeof engine !== 'undefined' && engine && typeof engine.clickRandomPigeon === 'function') {
                    engine.clickRandomPigeon();
                }
            }

            // Button 4 (L1): Cycle Camera View
            if (justPressed(4)) {
                if (typeof ui !== 'undefined' && ui && typeof ui.toggleCamera === 'function') {
                    ui.toggleCamera();
                }
            }

            // Button 5 (R1): Open Squad
            if (justPressed(5)) {
                if (typeof ui !== 'undefined' && ui && typeof ui.openInventory === 'function') {
                    ui.openInventory();
                }
            }

            // Button 9 (Options/Start): Open Upgrades
            if (justPressed(9)) {
                if (typeof ui !== 'undefined' && ui && typeof ui.openModal === 'function') {
                    ui.openModal('modal-upgrades');
                }
            }

            // D-Pad: 12=Up Upgrades, 13=Down Store, 14=Left Mix, 15=Right Saves
            if (justPressed(12)) {
                if (typeof ui !== 'undefined' && ui && typeof ui.openModal === 'function') {
                    ui.openModal('modal-upgrades');
                }
            }
            if (justPressed(13)) {
                if (typeof game !== 'undefined' && game && typeof game.openBoxStore === 'function') {
                    game.openBoxStore();
                }
            }
            if (justPressed(14)) {
                if (typeof ui !== 'undefined' && ui) {
                    if (typeof ui.openModal === 'function') ui.openModal('modal-nesting');
                    if (typeof ui.populateNesting === 'function') ui.populateNesting();
                }
            }
            if (justPressed(15)) {
                if (typeof ui !== 'undefined' && ui) {
                    if (typeof ui.openSaveModal === 'function') {
                        ui.openSaveModal();
                    } else if (typeof ui.openModal === 'function') {
                        ui.openModal('modal-saves');
                    }
                }
            }

            // Save button state for edge-detection next frame
            for (let b = 0; b < buttons.length; b++) {
                prev[b] = isPressed(b);
            }

            // Left Stick X (axis 0) & Right Stick X (axis 2): smoothly orbit engine.targetCameraAngle
            const deadzone = 0.16;
            const rawLX = typeof axes[0] === 'number' ? axes[0] : 0;
            const rawRX = typeof axes[2] === 'number' ? axes[2] : 0;
            const lx = Math.abs(rawLX) > deadzone ? rawLX : 0;
            const rx = Math.abs(rawRX) > deadzone ? rawRX : 0;
            const stickX = Math.max(-1, Math.min(1, lx + rx));

            if (stickX !== 0 && typeof engine !== 'undefined' && engine && typeof engine.targetCameraAngle === 'number') {
                engine.targetCameraAngle -= stickX * 2.6 * dt;
            }

            // Continuous Vibration (Standard Gamepad API) every ~180ms
            if (rumbleDue) {
                this._applyGamepadRumble(gp, now);
            }
        }

        if (anyConnected && rumbleDue) {
            this._lastRumbleTime = now;
        }
    },

    _closeAnyOpenModal: function () {
        const modals = document.querySelectorAll('.modal-overlay');
        for (let i = 0; i < modals.length; i++) {
            const el = modals[i];
            if (!el) continue;
            const isVisible = el.style.display !== 'none' && window.getComputedStyle(el).display !== 'none';
            if (isVisible) {
                if (el.id && typeof ui !== 'undefined' && ui && typeof ui.closeModal === 'function') {
                    ui.closeModal(el.id);
                } else {
                    el.style.display = 'none';
                }
            }
        }
    },

    _applyGamepadRumble: function (gp, now) {
        if (!gp || !gp.vibrationActuator || typeof gp.vibrationActuator.playEffect !== 'function') return;

        // Oscillating continuous base rumble so the controller vibrates the whole time
        const waveA = 0.5 + 0.5 * Math.sin(now * 0.0085);
        const waveB = 0.5 + 0.5 * Math.cos(now * 0.013);
        let strongMag = 0.32 + waveA * 0.36;
        let weakMag = 0.42 + waveB * 0.42;

        // Horror slams intensity
        if (this._isHorrorActive()) {
            strongMag = Math.max(strongMag, 0.9 + 0.1 * waveA);
            weakMag = 1.0;
        }

        // Dynamic spike from pulseEvent()
        if (now < this._boostUntil) {
            strongMag = Math.max(strongMag, this._boostStrong);
            weakMag = Math.max(weakMag, this._boostWeak);
        }

        strongMag = Math.max(0, Math.min(1, strongMag));
        weakMag = Math.max(0, Math.min(1, weakMag));

        try {
            const res = gp.vibrationActuator.playEffect('dual-rumble', {
                startDelay: 0,
                duration: 220,
                strongMagnitude: strongMag,
                weakMagnitude: weakMag
            });
            if (res && typeof res.catch === 'function') {
                res.catch(function () {
                    // ignore rejected vibration promises (e.g. unfocused tab)
                });
            }
        } catch (e) {
            // ignore unsupported actuator errors
        }
    },

    // ========================================================================
    // WEBHID SONY DUALSENSE DIRECT CONTROL
    // ========================================================================
    connectDualSense: async function () {
        if (typeof navigator === 'undefined' || !navigator.hid) {
            this._toast('⚠️ WebHID not supported (use Chrome or Edge)');
            return false;
        }

        try {
            const devices = await navigator.hid.requestDevice({
                filters: this.DUALSENSE_FILTERS
            });
            if (!devices || !devices.length) {
                return false;
            }
            return await this._activateDualSenseDevice(devices[0], false);
        } catch (e) {
            this._toast('⚠️ DualSense connection cancelled or failed');
            return false;
        }
    },

    _activateDualSenseDevice: async function (device, isAutoReconnect) {
        if (!device) return false;
        try {
            if (!device.opened) {
                await device.open();
            }
            this._stopDualSenseLoop();
            this._hidDevice = device;
            this._hidErrorCount = 0;
            this._hidBusy = false;
            this._lastTriggerSwitchTime = performance.now();

            this._toast('🎮 DualSense Chaos Mode ACTIVE! (Triggers + Lights + Rumble)');
            this._startDualSenseLoop();
            return true;
        } catch (e) {
            if (!isAutoReconnect) {
                this._toast('⚠️ Could not open DualSense HID device');
            }
            return false;
        }
    },

    _startDualSenseLoop: function () {
        this._stopDualSenseLoop();
        const self = this;
        this._sendDualSenseReport();
        this._hidInterval = setInterval(function () {
            self._sendDualSenseReport();
        }, 100);
    },

    _stopDualSenseLoop: function () {
        if (this._hidInterval) {
            clearInterval(this._hidInterval);
            this._hidInterval = null;
        }
        this._hidBusy = false;
    },

    _fillTriggerEffect: function (buf, offset, mode, now, isLeft) {
        // Clear 11-byte trigger block (mode + 10 params)
        for (let i = 0; i < 11; i++) {
            buf[offset + i] = 0x00;
        }

        buf[offset] = mode;

        if (mode === 0x26) {
            // Vibration / machine-gun buzz: rapid frequency 15–55 Hz & heavy force 0xFF
            const freqWave = 0.5 + 0.5 * Math.sin(now * (isLeft ? 0.017 : 0.013));
            const freqHz = Math.round(15 + freqWave * 40); // 15..55 Hz
            buf[offset + 1] = 0x00; // start position (immediate)
            buf[offset + 2] = 0xFF; // max amplitude / heavy force
            buf[offset + 3] = freqHz;
            buf[offset + 4] = 0xFF;
            buf[offset + 5] = 0xFF;
        } else if (mode === 0x02) {
            // Heavy weapon click / snap resistance
            buf[offset + 1] = isLeft ? 0x18 : 0x24; // start snap zone
            buf[offset + 2] = isLeft ? 0x60 : 0x72; // release snap zone
            buf[offset + 3] = 0xFF;                 // maximum snap force
        } else if (mode === 0x01) {
            // Hard stiff wall resistance
            buf[offset + 1] = isLeft ? 0x08 : 0x10; // wall start position
            buf[offset + 2] = 0xFF;                 // maximum stiffness
        } else if (mode === 0x21) {
            // Rapidly pulsing trigger kickback
            const pulse = ((Math.floor(now / 100) + (isLeft ? 1 : 0)) % 2 === 0);
            buf[offset + 1] = pulse ? 0x10 : 0x45;
            buf[offset + 2] = pulse ? 0xFF : 0xB0;
            buf[offset + 3] = 0xFF;
            buf[offset + 4] = pulse ? 0xFF : 0x40;
        }
    },

    _hsvToRgb: function (h, s, v) {
        const c = v * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = v - c;
        let r = 0, g = 0, b = 0;

        if (h < 60) {
            r = c; g = x; b = 0;
        } else if (h < 120) {
            r = x; g = c; b = 0;
        } else if (h < 180) {
            r = 0; g = c; b = x;
        } else if (h < 240) {
            r = 0; g = x; b = c;
        } else if (h < 300) {
            r = x; g = 0; b = c;
        } else {
            r = c; g = 0; b = x;
        }

        return [
            Math.round((r + m) * 255),
            Math.round((g + m) * 255),
            Math.round((b + m) * 255)
        ];
    },

    _sendDualSenseReport: function () {
        const device = this._hidDevice;
        if (!device || !device.opened) {
            this._stopDualSenseLoop();
            return;
        }
        if (this._hidBusy) return;

        const now = performance.now();
        this._hidTick++;

        const data = this._hidReportBuf;
        data.fill(0);

        // Enable flags:
        // data[0] = 0xFF (enable rumble + right trigger + left trigger)
        // data[1] = 0xF7 (enable lightbar + player LEDs + mic LED)
        data[0] = 0xFF;
        data[1] = 0xF7;

        const horror = this._isHorrorActive();
        const eventActive = now < this._eventUntil;
        const eventKind = eventActive ? this._activeEventKind : null;

        // Continuous Rumble: data[2] = right (weak), data[3] = left (strong)
        // Oscillates 90–255 continuously; slams to 255 on horror/jumpscare/explosion!
        let rightMotor = Math.round(172 + 83 * Math.sin(now * 0.011));
        let leftMotor = Math.round(172 + 83 * Math.cos(now * 0.008));

        if (horror || eventKind === 'jumpscare' || eventKind === 'explosion') {
            rightMotor = 255;
            leftMotor = 255;
        } else if (eventKind === 'crit') {
            rightMotor = 255;
            leftMotor = 240;
        } else if (eventKind === 'mine') {
            rightMotor = Math.max(rightMotor, 210);
            leftMotor = Math.max(leftMotor, 190);
        }

        data[2] = Math.max(90, Math.min(255, rightMotor));
        data[3] = Math.max(90, Math.min(255, leftMotor));

        // Mic LED (data[8]): blinks rapidly
        data[8] = (this._hidTick % 2 === 0) ? 0x01 : 0x00;

        // Cycle Adaptive Trigger modes every ~240ms
        if (now - this._lastTriggerSwitchTime >= 240) {
            this._lastTriggerSwitchTime = now;
            this._rightTriggerModeIdx = (this._rightTriggerModeIdx + 1) % this.TRIGGER_MODES.length;
            this._leftTriggerModeIdx = (this._leftTriggerModeIdx + 1) % this.TRIGGER_MODES.length;
        }

        // During horror/jumpscare/explosion, lock both triggers into max machine-gun chaos or kickback
        const rMode = (horror || eventKind === 'jumpscare' || eventKind === 'explosion')
            ? ((this._hidTick % 2 === 0) ? 0x26 : 0x21)
            : this.TRIGGER_MODES[this._rightTriggerModeIdx];
        const lMode = (horror || eventKind === 'jumpscare' || eventKind === 'explosion')
            ? ((this._hidTick % 2 === 0) ? 0x21 : 0x26)
            : this.TRIGGER_MODES[this._leftTriggerModeIdx];

        // Right Trigger (R2): data[10..20], Left Trigger (L2): data[21..31]
        this._fillTriggerEffect(data, 10, rMode, now, false);
        this._fillTriggerEffect(data, 21, lMode, now, true);

        // Player Indicator LEDs (data[43]): chases wildly
        this._playerLedIdx = (this._playerLedIdx + 1) % this.PLAYER_LED_SEQ.length;
        data[43] = this.PLAYER_LED_SEQ[this._playerLedIdx];

        // Lightbar RGB (data[44..46]):
        // - Violent blood-red / white strobe during Black Figure horror or jumpscares
        // - Golden flash on crits
        // - Rapid rainbow rave colors during normal play
        let r = 255, g = 0, b = 255;
        if (horror || eventKind === 'jumpscare') {
            if (this._hidTick % 2 === 0) {
                r = 255; g = 0; b = 0;     // violent blood-red
            } else {
                r = 255; g = 255; b = 255; // harsh white strobe
            }
        } else if (eventKind === 'crit') {
            if (this._hidTick % 2 === 0) {
                r = 255; g = 215; b = 0;   // bright gold
            } else {
                r = 255; g = 255; b = 120; // golden flash
            }
        } else if (eventKind === 'explosion') {
            r = 255;
            g = (this._hidTick % 2 === 0) ? 100 : 220;
            b = 0;
        } else {
            const hue = (now * 0.45) % 360;
            const rgb = this._hsvToRgb(hue, 1.0, 1.0);
            r = rgb[0];
            g = rgb[1];
            b = rgb[2];
        }

        data[44] = r;
        data[45] = g;
        data[46] = b;

        this._hidBusy = true;
        const self = this;
        try {
            const promise = device.sendReport(0x02, data);
            if (promise && typeof promise.then === 'function') {
                promise.then(function () {
                    self._hidBusy = false;
                    self._hidErrorCount = 0;
                }).catch(function () {
                    self._hidBusy = false;
                    self._hidErrorCount++;
                    if (self._hidErrorCount >= 10) {
                        self._stopDualSenseLoop();
                    }
                });
            } else {
                this._hidBusy = false;
            }
        } catch (e) {
            this._hidBusy = false;
            this._hidErrorCount++;
            if (this._hidErrorCount >= 10) {
                this._stopDualSenseLoop();
            }
        }
    }
};
