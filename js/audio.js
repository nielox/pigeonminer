// Procedural Web Audio API Sound Synthesizer for Pigeon Miner 3D
const sfx = {
    _ctx: null,
    _noiseBuf: null,
    musicMood: 'happy',
    _musicRunning: false,
    _musicTimer: null,
    _musicStep: 0,
    _horrorDroneNodes: null,
    _muted: (function () {
        try {
            return localStorage.getItem('pigeonMinerMuted') === 'true';
        } catch (e) {
            return false;
        }
    })(),

    init() {
        try {
            if (!this._ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this._ctx = new AudioCtx();
            }
            if (this._ctx.state === 'suspended') {
                const self = this;
                this._ctx.resume().then(function () {
                    if (!self._muted && !self._musicRunning) {
                        self.startMusic();
                    }
                }).catch(function () {});
            } else if (!this._muted && !this._musicRunning) {
                this.startMusic();
            }
            return this._ctx;
        } catch (e) {
            return null;
        }
    },

    isMuted() {
        return !!this._muted;
    },

    toggleMute() {
        this._muted = !this._muted;
        try {
            localStorage.setItem('pigeonMinerMuted', this._muted ? 'true' : 'false');
        } catch (e) {}
        if (this._muted) {
            this.stopMusic();
        } else {
            this.init();
            if (!this._musicRunning) {
                this.startMusic();
            }
        }
        return this._muted;
    },

    _stopHorrorDrone() {
        if (!this._horrorDroneNodes) return;
        const nodes = this._horrorDroneNodes;
        this._horrorDroneNodes = null;
        try {
            const ctx = this._ctx;
            const now = ctx ? ctx.currentTime : 0;
            if (nodes.masterGain && ctx) {
                nodes.masterGain.gain.cancelScheduledValues(now);
                nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
            }
            const stopAt = now + 0.22;
            const oscs = [nodes.osc1, nodes.osc2, nodes.lfo];
            for (let i = 0; i < oscs.length; i++) {
                if (oscs[i]) {
                    try {
                        oscs[i].stop(stopAt);
                    } catch (e) {
                        try { oscs[i].stop(); } catch (e2) {}
                    }
                }
            }
            setTimeout(function () {
                for (let i = 0; i < oscs.length; i++) {
                    if (oscs[i]) {
                        try { oscs[i].disconnect(); } catch (e) {}
                    }
                }
                if (nodes.filter) { try { nodes.filter.disconnect(); } catch (e) {} }
                if (nodes.lfoGain) { try { nodes.lfoGain.disconnect(); } catch (e) {} }
                if (nodes.masterGain) { try { nodes.masterGain.disconnect(); } catch (e) {} }
            }, 300);
        } catch (e) {}
    },

    _startHorrorDrone() {
        if (this._muted || !this._ctx || this._horrorDroneNodes) return;
        try {
            const ctx = this._ctx;
            const now = ctx.currentTime;

            const masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.0001, now);
            masterGain.gain.linearRampToValueAtTime(0.11, now + 0.6);

            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(140, now);
            filter.Q.setValueAtTime(2.5, now);

            // Eerie beating sub-drone: 42 Hz & 44.5 Hz
            const osc1 = ctx.createOscillator();
            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(42.0, now);

            const osc2 = ctx.createOscillator();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(44.5, now);

            // Slow unsettling filter swell LFO
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(0.22, now);
            lfoGain.gain.setValueAtTime(45, now);
            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency);

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(masterGain);
            masterGain.connect(ctx.destination);

            osc1.start(now);
            osc2.start(now);
            lfo.start(now);

            this._horrorDroneNodes = {
                osc1: osc1,
                osc2: osc2,
                lfo: lfo,
                lfoGain: lfoGain,
                filter: filter,
                masterGain: masterGain
            };
        } catch (e) {}
    },

    stopMusic() {
        this._musicRunning = false;
        if (this._musicTimer) {
            clearInterval(this._musicTimer);
            this._musicTimer = null;
        }
        this._stopHorrorDrone();
    },

    startMusic() {
        if (this.isMuted()) {
            this.stopMusic();
            return;
        }
        if (!this._ctx) {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                this._ctx = new AudioCtx();
            } catch (e) {
                return;
            }
        }
        if (this._musicRunning) return;

        this._musicRunning = true;
        this._musicStep = 0;

        const self = this;

        if (this.musicMood === 'horror') {
            this._startHorrorDrone();
            this._musicTimer = setInterval(function () {
                self._tickHorrorMusic();
            }, 460);
        } else {
            this._stopHorrorDrone();
            // ~132 BPM eighth-note grid (227ms per step)
            this._musicTimer = setInterval(function () {
                self._tickHappyMusic();
            }, 227);
        }
    },

    setMusicMood(mood) {
        const nextMood = (mood === 'horror') ? 'horror' : 'happy';
        if (this.musicMood === nextMood && this._musicRunning) return;

        this.musicMood = nextMood;

        if (this._musicTimer) {
            clearInterval(this._musicTimer);
            this._musicTimer = null;
        }
        if (nextMood === 'happy') {
            this._stopHorrorDrone();
        }
        this._musicRunning = false;

        if (!this.isMuted() && this._ctx) {
            this.startMusic();
        }
    },

    _tickHappyMusic() {
        if (this.isMuted() || !this._ctx || this._ctx.state !== 'running') return;
        const ctx = this._ctx;
        const now = ctx.currentTime;
        const step = this._musicStep % 32;
        this._musicStep++;

        // Pentatonic marimba/kalimba melody: C5, D5, E5, G5, A5, C6
        const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880.00, C6 = 1046.50;
        const melody = [
            C5, 0, E5, G5, A5, 0, G5, E5,
            D5, 0, E5, G5, C6, 0, A5, 0,
            G5, 0, A5, C6, G5, 0, E5, D5,
            E5, 0, G5, E5, D5, 0, C5, 0
        ];

        // Warm soft sine-triangle bass: C3, F3, G3, A3
        const C3 = 130.81, F3 = 174.61, G3 = 196.00, A3 = 220.00;
        const bass = [
            C3, 0, 0, C3, 0, 0, G3, 0,
            F3, 0, 0, F3, 0, 0, C3, 0,
            G3, 0, 0, G3, 0, 0, A3, 0,
            A3, 0, 0, G3, 0, 0, C3, 0
        ];

        const note = melody[step];
        if (note > 0) {
            // Cozy marimba fundamental
            this._tone(ctx, {
                startTime: now,
                duration: 0.24,
                type: 'sine',
                freq: note,
                volume: 0.068,
                attack: 0.005
            });
            // Bright kalimba overtone sparkle
            this._tone(ctx, {
                startTime: now,
                duration: 0.11,
                type: 'triangle',
                freq: note * 2,
                volume: 0.018,
                attack: 0.003
            });
        }

        const bassNote = bass[step];
        if (bassNote > 0) {
            this._tone(ctx, {
                startTime: now,
                duration: 0.34,
                type: 'sine',
                freq: bassNote,
                volume: 0.072,
                attack: 0.012
            });
            this._tone(ctx, {
                startTime: now,
                duration: 0.26,
                type: 'triangle',
                freq: bassNote,
                filterFreq: 420,
                volume: 0.025,
                attack: 0.01
            });
        }

        // Light sparkly chord bloom on bar downbeats
        if (step % 8 === 0) {
            const barIdx = Math.floor(step / 8);
            const chords = [
                [261.63, 329.63, 392.00], // C major
                [349.23, 440.00, 523.25], // F major
                [392.00, 493.88, 587.33], // G major
                [220.00, 329.63, 392.00]  // Am7
            ];
            const chord = chords[barIdx] || chords[0];
            for (let i = 0; i < chord.length; i++) {
                this._tone(ctx, {
                    startTime: now + i * 0.025,
                    duration: 0.85,
                    type: 'sine',
                    freq: chord[i],
                    volume: 0.022,
                    attack: 0.04
                });
            }
        }
    },

    _tickHorrorMusic() {
        if (this.isMuted() || !this._ctx || this._ctx.state !== 'running') return;
        const ctx = this._ctx;
        const now = ctx.currentTime;
        const step = this._musicStep;
        this._musicStep++;

        // Ensure horror drone is active if context just resumed
        if (!this._horrorDroneNodes) {
            this._startHorrorDrone();
        }

        // Slow dread heartbeat thump (lub-dub) every 4 steps (~1.84s)
        if (step % 4 === 0) {
            // Lub
            this._tone(ctx, {
                startTime: now,
                duration: 0.19,
                type: 'sine',
                freq: 66,
                freqEnd: 30,
                volume: 0.15,
                attack: 0.012
            });
            // Dub
            this._tone(ctx, {
                startTime: now + 0.22,
                duration: 0.22,
                type: 'sine',
                freq: 56,
                freqEnd: 26,
                volume: 0.12,
                attack: 0.012
            });
        }

        // Slow haunting old tubular bells tolling a dark minor/tritone funeral pattern
        if (step % 2 === 0) {
            const bellPattern = [110, 0, 0, 116.54, 0, 0, 98.0, 0, 103.83, 0, 0, 82.41];
            const bellFreq = bellPattern[Math.floor(step / 2) % bellPattern.length];
            if (bellFreq > 0) {
                this.playTubularBell(bellFreq, 0.13, 4.6, { startTime: now });
            }
        }

        // Cold eerie hollow fog-wind gust sweeping slowly underneath
        if (step % 8 === 2) {
            this._noise(ctx, {
                startTime: now,
                duration: 2.2,
                filterType: 'bandpass',
                filterFreq: 380,
                filterFreqEnd: 210,
                filterQ: 4.5,
                volume: 0.045,
                attack: 0.65
            });
        }
    },

    _ready() {
        if (this._muted) return null;
        const ctx = this.init();
        if (!ctx) return null;
        return ctx;
    },

    _getNoiseBuffer(ctx) {
        if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) {
            return this._noiseBuf;
        }
        const length = Math.floor(ctx.sampleRate * 2.0);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this._noiseBuf = buffer;
        return buffer;
    },

    _tone(ctx, opts) {
        const now = opts.startTime !== undefined ? opts.startTime : ctx.currentTime;
        const dur = opts.duration || 0.15;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = opts.type || 'sine';
        osc.frequency.setValueAtTime(Math.max(20, opts.freq || 440), now);
        if (opts.freqEnd !== undefined) {
            if (opts.linear) {
                osc.frequency.linearRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
            } else {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
            }
        }
        if (opts.detune) {
            osc.detune.setValueAtTime(opts.detune, now);
        }

        const vol = Math.max(0.0002, opts.volume || 0.15);
        const attack = opts.attack !== undefined ? opts.attack : 0.005;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        if (opts.filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = opts.filterType || 'lowpass';
            filter.frequency.setValueAtTime(opts.filterFreq, now);
            if (opts.filterFreqEnd) {
                filter.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filterFreqEnd), now + dur);
            }
            if (opts.filterQ) filter.Q.setValueAtTime(opts.filterQ, now);
            osc.connect(filter);
            filter.connect(gain);
        } else {
            osc.connect(gain);
        }

        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    },

    _noise(ctx, opts) {
        const now = opts.startTime !== undefined ? opts.startTime : ctx.currentTime;
        const dur = opts.duration || 0.1;
        const src = ctx.createBufferSource();
        src.buffer = this._getNoiseBuffer(ctx);
        src.loop = dur > 1.8;

        const filter = ctx.createBiquadFilter();
        filter.type = opts.filterType || 'bandpass';
        filter.frequency.setValueAtTime(opts.filterFreq || 1200, now);
        if (opts.filterFreqEnd) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterFreqEnd), now + dur);
        }
        filter.Q.setValueAtTime(opts.filterQ !== undefined ? opts.filterQ : 1.0, now);

        const gain = ctx.createGain();
        const vol = Math.max(0.0002, opts.volume || 0.12);
        const attack = opts.attack !== undefined ? opts.attack : 0.004;

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        src.start(now, Math.random() * 0.5);
        src.stop(now + dur + 0.02);
    },

    playMine(combo, isCrit) {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const c = Math.min(Math.max(0, combo || 0), 24);
        const pitchMult = Math.pow(1.032, c);

        // Crisp percussive stone tap
        this._noise(ctx, {
            startTime: now,
            duration: 0.055,
            filterType: 'bandpass',
            filterFreq: 1900 + Math.random() * 350,
            filterQ: 1.8,
            volume: isCrit ? 0.22 : 0.14,
            attack: 0.002
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.065,
            type: 'triangle',
            freq: 210 * (0.95 + Math.random() * 0.1),
            freqEnd: 75,
            volume: isCrit ? 0.24 : 0.16,
            attack: 0.002
        });

        // Crystal chime rising gently with combo
        const chimeFreq = 660 * pitchMult;
        this._tone(ctx, {
            startTime: now + 0.008,
            duration: 0.16,
            type: 'sine',
            freq: chimeFreq,
            freqEnd: chimeFreq * 1.015,
            volume: 0.09,
            attack: 0.004
        });
        this._tone(ctx, {
            startTime: now + 0.012,
            duration: 0.11,
            type: 'triangle',
            freq: chimeFreq * 2,
            volume: 0.04,
            attack: 0.003
        });

        // Critical hit: punchy resonant sub-bass impact + shimmering high chord
        if (isCrit) {
            this._tone(ctx, {
                startTime: now,
                duration: 0.28,
                type: 'sine',
                freq: 135,
                freqEnd: 38,
                volume: 0.34,
                attack: 0.003
            });
            const critNotes = [1046.5, 1318.5, 1568.0, 2093.0];
            for (let i = 0; i < critNotes.length; i++) {
                this._tone(ctx, {
                    startTime: now + 0.015 + i * 0.022,
                    duration: 0.32,
                    type: i % 2 === 0 ? 'sine' : 'triangle',
                    freq: critNotes[i] * Math.min(1.25, pitchMult * 0.95 + 0.05),
                    detune: (i - 1.5) * 6,
                    volume: 0.075,
                    attack: 0.005
                });
            }
        }
    },

    playSell() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        for (let i = 0; i < notes.length; i++) {
            const t = now + i * 0.048;
            this._tone(ctx, {
                startTime: t,
                duration: 0.19,
                type: 'sine',
                freq: notes[i],
                volume: 0.11,
                attack: 0.004
            });
            this._tone(ctx, {
                startTime: t,
                duration: 0.12,
                type: 'triangle',
                freq: notes[i] * 2,
                volume: 0.035,
                attack: 0.003
            });
        }
    },

    playUpgrade() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        // Ascending two-tone chime with bright harmonic sparkle
        this._tone(ctx, {
            startTime: now,
            duration: 0.16,
            type: 'triangle',
            freq: 523.25,
            volume: 0.14,
            attack: 0.005
        });
        this._tone(ctx, {
            startTime: now + 0.085,
            duration: 0.30,
            type: 'triangle',
            freq: 783.99,
            volume: 0.16,
            attack: 0.005
        });
        this._tone(ctx, {
            startTime: now + 0.085,
            duration: 0.28,
            type: 'sine',
            freq: 1567.98,
            volume: 0.06,
            attack: 0.006
        });
    },

    playTick() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        this._noise(ctx, {
            startTime: now,
            duration: 0.018,
            filterType: 'highpass',
            filterFreq: 2600,
            filterQ: 2.2,
            volume: 0.09,
            attack: 0.001
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.025,
            type: 'square',
            freq: 1150,
            freqEnd: 520,
            volume: 0.045,
            attack: 0.001
        });
    },

    playUnlock(rarity) {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const r = (rarity || 'common').toLowerCase();

        if (r === 'ultimate') {
            // Epic deep cinematic dragon roar rumble
            this._noise(ctx, {
                startTime: now,
                duration: 1.15,
                filterType: 'lowpass',
                filterFreq: 420,
                filterFreqEnd: 110,
                filterQ: 3.5,
                volume: 0.32,
                attack: 0.06
            });
            this._tone(ctx, {
                startTime: now,
                duration: 1.0,
                type: 'sawtooth',
                freq: 92,
                freqEnd: 42,
                filterFreq: 320,
                filterFreqEnd: 95,
                filterQ: 2.8,
                volume: 0.22,
                attack: 0.04
            });
            this._tone(ctx, {
                startTime: now + 0.02,
                duration: 0.95,
                type: 'sine',
                freq: 62,
                freqEnd: 32,
                volume: 0.30,
                attack: 0.03
            });

            // Blazing triumphant major chord fanfare (C major brassy arpeggio + grand chord)
            const fanfare = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
            for (let i = 0; i < fanfare.length; i++) {
                const t = now + 0.18 + i * 0.065;
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.65,
                    type: 'sawtooth',
                    freq: fanfare[i],
                    filterFreq: 2400,
                    filterFreqEnd: 900,
                    volume: 0.085,
                    attack: 0.015
                });
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.75,
                    type: 'triangle',
                    freq: fanfare[i] * 2,
                    detune: 5,
                    volume: 0.045,
                    attack: 0.01
                });
            }
            // Final triumphant chord bloom
            const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
            for (let i = 0; i < chord.length; i++) {
                this._tone(ctx, {
                    startTime: now + 0.62,
                    duration: 1.15,
                    type: i < 3 ? 'sawtooth' : 'sine',
                    freq: chord[i],
                    detune: (i % 2 === 0 ? 1 : -1) * 6,
                    filterFreq: 2800,
                    filterFreqEnd: 1100,
                    volume: i < 3 ? 0.07 : 0.08,
                    attack: 0.03
                });
            }
            return;
        }

        if (r === 'mythic' || r === 'secret' || r === 'silent') {
            // Dramatic shimmer chord
            this._tone(ctx, {
                startTime: now,
                duration: 0.75,
                type: 'sine',
                freq: 130.81,
                freqEnd: 98.0,
                volume: 0.18,
                attack: 0.02
            });
            const notes = [392.0, 493.88, 587.33, 739.99, 987.77, 1174.66, 1479.98];
            for (let i = 0; i < notes.length; i++) {
                const t = now + i * 0.055;
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.85,
                    type: 'sine',
                    freq: notes[i],
                    detune: -7,
                    volume: 0.08,
                    attack: 0.015
                });
                this._tone(ctx, {
                    startTime: t + 0.01,
                    duration: 0.85,
                    type: 'triangle',
                    freq: notes[i],
                    detune: 7,
                    volume: 0.055,
                    attack: 0.015
                });
            }
            return;
        }

        if (r === 'epic' || r === 'legendary') {
            // Heroic arpeggio
            const notes = r === 'legendary'
                ? [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]
                : [349.23, 440.0, 523.25, 698.46, 880.0];
            for (let i = 0; i < notes.length; i++) {
                const t = now + i * 0.065;
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.42,
                    type: 'triangle',
                    freq: notes[i],
                    volume: 0.12,
                    attack: 0.008
                });
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.36,
                    type: 'sine',
                    freq: notes[i] * 2,
                    volume: 0.04,
                    attack: 0.006
                });
            }
            return;
        }

        // Common / Rare: short pleasant chord
        const chord = r === 'rare' ? [523.25, 659.25, 783.99, 1046.5] : [440.0, 554.37, 659.25];
        for (let i = 0; i < chord.length; i++) {
            this._tone(ctx, {
                startTime: now + i * 0.035,
                duration: 0.30,
                type: 'triangle',
                freq: chord[i],
                volume: 0.11,
                attack: 0.006
            });
        }
    },

    playGolden() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const sparkle = [880, 1108.73, 1318.51, 1760, 2217.46, 2637.02];
        for (let i = 0; i < sparkle.length; i++) {
            const t = now + i * 0.042;
            this._tone(ctx, {
                startTime: t,
                duration: 0.34,
                type: 'sine',
                freq: sparkle[i],
                freqEnd: sparkle[i] * 1.03,
                volume: 0.09,
                attack: 0.004
            });
        }
    },

    playFireBreath() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        // Filtered white-noise whoosh
        this._noise(ctx, {
            startTime: now,
            duration: 0.65,
            filterType: 'bandpass',
            filterFreq: 1400,
            filterFreqEnd: 280,
            filterQ: 1.2,
            volume: 0.24,
            attack: 0.04
        });
        // Low dragon flame rumble
        this._tone(ctx, {
            startTime: now,
            duration: 0.6,
            type: 'sawtooth',
            freq: 105,
            freqEnd: 46,
            filterFreq: 260,
            filterFreqEnd: 90,
            volume: 0.14,
            attack: 0.03
        });
    },

    playJump() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        this._tone(ctx, {
            startTime: now,
            duration: 0.13,
            type: 'sine',
            freq: 340,
            freqEnd: 760,
            volume: 0.15,
            attack: 0.005
        });
        this._tone(ctx, {
            startTime: now + 0.02,
            duration: 0.09,
            type: 'triangle',
            freq: 520,
            freqEnd: 980,
            volume: 0.06,
            attack: 0.004
        });
    },

    playAchievement() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        // Cheerful 3-note triumph jingle (C5 -> E5 -> G5 + C6 shimmer)
        const notes = [523.25, 659.25, 783.99];
        const times = [0, 0.095, 0.19];
        const durs = [0.16, 0.16, 0.42];
        for (let i = 0; i < 3; i++) {
            this._tone(ctx, {
                startTime: now + times[i],
                duration: durs[i],
                type: 'triangle',
                freq: notes[i],
                volume: 0.14,
                attack: 0.006
            });
            this._tone(ctx, {
                startTime: now + times[i],
                duration: durs[i] * 0.9,
                type: 'sine',
                freq: notes[i] * 2,
                volume: 0.05,
                attack: 0.005
            });
        }
        this._tone(ctx, {
            startTime: now + 0.22,
            duration: 0.45,
            type: 'sine',
            freq: 1046.5,
            volume: 0.09,
            attack: 0.008
        });
    },

    playError() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        this._tone(ctx, {
            startTime: now,
            duration: 0.16,
            type: 'sawtooth',
            freq: 165,
            freqEnd: 118,
            filterFreq: 480,
            volume: 0.11,
            attack: 0.006
        });
        this._tone(ctx, {
            startTime: now + 0.09,
            duration: 0.15,
            type: 'sawtooth',
            freq: 135,
            freqEnd: 98,
            filterFreq: 420,
            volume: 0.09,
            attack: 0.006
        });
    },

    playPigeonJumpscare() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Sudden punchy dramatic bass boom
        this._tone(ctx, {
            startTime: now,
            duration: 0.48,
            type: 'sine',
            freq: 165,
            freqEnd: 34,
            volume: 0.42,
            attack: 0.003
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.24,
            type: 'triangle',
            freq: 115,
            freqEnd: 42,
            volume: 0.28,
            attack: 0.002
        });
        this._noise(ctx, {
            startTime: now,
            duration: 0.18,
            filterType: 'lowpass',
            filterFreq: 950,
            filterFreqEnd: 160,
            filterQ: 1.5,
            volume: 0.26,
            attack: 0.002
        });

        // Startled comedic pigeon coo/honk stinger (~0.58s total)
        const honkOsc = ctx.createOscillator();
        const honkSub = ctx.createOscillator();
        const honkFilter = ctx.createBiquadFilter();
        const honkGain = ctx.createGain();

        honkOsc.type = 'sawtooth';
        honkSub.type = 'triangle';

        honkOsc.frequency.setValueAtTime(340, now + 0.03);
        honkOsc.frequency.exponentialRampToValueAtTime(760, now + 0.13);
        honkOsc.frequency.exponentialRampToValueAtTime(510, now + 0.23);
        honkOsc.frequency.exponentialRampToValueAtTime(690, now + 0.34);
        honkOsc.frequency.exponentialRampToValueAtTime(390, now + 0.56);

        honkSub.frequency.setValueAtTime(170, now + 0.03);
        honkSub.frequency.exponentialRampToValueAtTime(380, now + 0.13);
        honkSub.frequency.exponentialRampToValueAtTime(255, now + 0.23);
        honkSub.frequency.exponentialRampToValueAtTime(345, now + 0.34);
        honkSub.frequency.exponentialRampToValueAtTime(195, now + 0.56);

        honkFilter.type = 'bandpass';
        honkFilter.frequency.setValueAtTime(980, now + 0.03);
        honkFilter.frequency.exponentialRampToValueAtTime(1450, now + 0.18);
        honkFilter.frequency.exponentialRampToValueAtTime(680, now + 0.56);
        honkFilter.Q.setValueAtTime(3.2, now + 0.03);

        honkGain.gain.setValueAtTime(0.0001, now + 0.03);
        honkGain.gain.linearRampToValueAtTime(0.28, now + 0.06);
        honkGain.gain.setValueAtTime(0.24, now + 0.36);
        honkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

        honkOsc.connect(honkFilter);
        honkSub.connect(honkFilter);
        honkFilter.connect(honkGain);
        honkGain.connect(ctx.destination);

        honkOsc.start(now + 0.03);
        honkSub.start(now + 0.03);
        honkOsc.stop(now + 0.60);
        honkSub.stop(now + 0.60);
    },

    playScaryJumpscare() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 1.0;

        // Safe dynamics limiter + master gain so it is terrifyingly loud without harsh clipping
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-12, now);
        limiter.knee.setValueAtTime(8, now);
        limiter.ratio.setValueAtTime(14, now);
        limiter.attack.setValueAtTime(0.002, now);
        limiter.release.setValueAtTime(0.14, now);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.62, now + 0.012);
        master.gain.setValueAtTime(0.56, now + 0.55);
        master.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        limiter.connect(master);
        master.connect(ctx.destination);

        // Soft-clipping distortion curve for shriek grit
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 5.5);
        }
        shaper.curve = curve;
        shaper.oversample = '2x';
        shaper.connect(limiter);

        // 1. Heavy sub-bass horror slam
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(135, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + 0.85);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.75, now + 0.008);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
        sub.connect(subGain);
        subGain.connect(limiter);
        sub.start(now);
        sub.stop(now + 0.95);

        // 2. Dissonant distorted shriek cluster (minor seconds & tritones)
        const shriekFreqs = [
            [587.3, 493.9],
            [622.3, 665.0],
            [830.6, 740.0],
            [1174.7, 1340.0],
            [1244.5, 980.0]
        ];
        for (let i = 0; i < shriekFreqs.length; i++) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
            osc.frequency.setValueAtTime(shriekFreqs[i][0], now);
            osc.frequency.exponentialRampToValueAtTime(shriekFreqs[i][1], now + dur * 0.92);
            osc.detune.setValueAtTime((i - 2) * 28, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.18, now + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.96);
            osc.connect(g);
            g.connect(shaper);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        }

        // 3. Metallic screech (high-Q sweeping noise + dissonant metallic ring)
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this._getNoiseBuffer(ctx);
        const screechFilter = ctx.createBiquadFilter();
        screechFilter.type = 'bandpass';
        screechFilter.frequency.setValueAtTime(3900, now);
        screechFilter.frequency.exponentialRampToValueAtTime(1450, now + 0.92);
        screechFilter.Q.setValueAtTime(5.5, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(0.55, now + 0.01);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

        noiseSrc.connect(screechFilter);
        screechFilter.connect(noiseGain);
        noiseGain.connect(shaper);
        noiseSrc.start(now, Math.random() * 0.4);
        noiseSrc.stop(now + dur + 0.02);

        const ringFreqs = [2480, 2635];
        for (let i = 0; i < ringFreqs.length; i++) {
            const ring = ctx.createOscillator();
            const rg = ctx.createGain();
            ring.type = 'triangle';
            ring.frequency.setValueAtTime(ringFreqs[i], now);
            ring.frequency.exponentialRampToValueAtTime(ringFreqs[i] * 0.72, now + 0.9);
            rg.gain.setValueAtTime(0.0001, now);
            rg.gain.linearRampToValueAtTime(0.22, now + 0.008);
            rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
            ring.connect(rg);
            rg.connect(limiter);
            ring.start(now);
            ring.stop(now + 0.95);
        }
    },

    playPoop() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Wet cartoonish squelch
        this._noise(ctx, {
            startTime: now,
            duration: 0.13,
            filterType: 'bandpass',
            filterFreq: 1450,
            filterFreqEnd: 290,
            filterQ: 4.8,
            volume: 0.24,
            attack: 0.006
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.11,
            type: 'sawtooth',
            freq: 230,
            freqEnd: 88,
            filterFreq: 680,
            filterFreqEnd: 200,
            filterQ: 4.0,
            volume: 0.16,
            attack: 0.005
        });

        // Descending cartoonish wet plop
        this._tone(ctx, {
            startTime: now + 0.09,
            duration: 0.14,
            type: 'sine',
            freq: 360,
            freqEnd: 110,
            volume: 0.24,
            attack: 0.004
        });
        this._tone(ctx, {
            startTime: now + 0.17,
            duration: 0.075,
            type: 'sine',
            freq: 175,
            freqEnd: 410,
            volume: 0.13,
            attack: 0.003
        });
    },

    playSigeonWorm() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 2.5;

        // Heavenly angelic/dramatic holy-choir-like sustained synth chord (D major 9)
        const choirNotes = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 659.25, 739.99];
        const choirFilter = ctx.createBiquadFilter();
        choirFilter.type = 'lowpass';
        choirFilter.frequency.setValueAtTime(900, now);
        choirFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.85);
        choirFilter.frequency.exponentialRampToValueAtTime(1100, now + dur);
        choirFilter.Q.setValueAtTime(1.4, now);

        const choirGain = ctx.createGain();
        choirGain.gain.setValueAtTime(0.0001, now);
        choirGain.gain.linearRampToValueAtTime(0.45, now + 0.42);
        choirGain.gain.setValueAtTime(0.42, now + 1.75);
        choirGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        choirFilter.connect(choirGain);
        choirGain.connect(ctx.destination);

        // Gentle vocal vibrato LFO
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(4.8, now);
        lfoGain.gain.setValueAtTime(6.5, now);
        lfo.connect(lfoGain);
        lfo.start(now);
        lfo.stop(now + dur + 0.05);

        for (let i = 0; i < choirNotes.length; i++) {
            const baseFreq = choirNotes[i];
            const detunes = [-8, 8];
            for (let d = 0; d < detunes.length; d++) {
                const osc = ctx.createOscillator();
                const voiceGain = ctx.createGain();
                osc.type = (i < 2) ? 'triangle' : (d === 0 ? 'sawtooth' : 'sine');
                osc.frequency.setValueAtTime(baseFreq, now);
                osc.detune.setValueAtTime(detunes[d], now);
                lfoGain.connect(osc.detune);

                voiceGain.gain.setValueAtTime(i < 2 ? 0.14 : (d === 0 ? 0.055 : 0.095), now);
                osc.connect(voiceGain);
                voiceGain.connect(choirFilter);
                osc.start(now + i * 0.025);
                osc.stop(now + dur + 0.05);
            }
        }

        // Majestic airy halo shimmer + tiny angelic harp sparkle
        const sparkles = [880.0, 1174.66, 1318.51, 1479.98, 1760.0];
        for (let i = 0; i < sparkles.length; i++) {
            this._tone(ctx, {
                startTime: now + 0.35 + i * 0.11,
                duration: 0.95,
                type: 'sine',
                freq: sparkles[i],
                detune: (i % 2 === 0 ? 4 : -4),
                volume: 0.055,
                attack: 0.03
            });
        }
    },

    playTubularBell(baseFreq, volume, duration, opts) {
        const ctx = this._ready();
        if (!ctx) return;
        const o = opts || {};
        const now = o.startTime !== undefined ? o.startTime : ctx.currentTime;
        const freq = Math.max(30, baseFreq || 110);
        const vol = volume !== undefined ? volume : 0.16;
        const dur = duration !== undefined ? duration : 4.5;
        const dest = o.destination || ctx.destination;

        // Warm haunted iron/brass bell body filter
        const bellBus = ctx.createGain();
        bellBus.gain.setValueAtTime(vol, now);

        const toneFilter = ctx.createBiquadFilter();
        toneFilter.type = 'lowpass';
        toneFilter.frequency.setValueAtTime(Math.min(5200, freq * 14), now);
        toneFilter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 3.2), now + dur);
        toneFilter.Q.setValueAtTime(0.9, now);

        bellBus.connect(toneFilter);
        toneFilter.connect(dest);

        // Authentic inharmonic tubular bell partial ratios with eerie +0.5Hz / -0.7Hz shimmer
        const ratios = [1.0, 2.0, 2.4, 3.0, 4.2, 5.4];
        const gains = [1.0, 0.62, 0.46, 0.34, 0.22, 0.14];
        const decays = [1.0, 0.88, 0.76, 0.62, 0.46, 0.34];
        const detunesHz = [0.5, -0.7, 0.5, -0.7, 0.5, -0.7];

        for (let i = 0; i < ratios.length; i++) {
            const pFreq = freq * ratios[i];
            const pDur = Math.max(0.4, dur * decays[i]);
            const pVol = gains[i] * 0.24;

            // Main partial oscillator
            const oscA = ctx.createOscillator();
            const gA = ctx.createGain();
            oscA.type = i === 0 ? 'sine' : (i === 1 ? 'triangle' : 'sine');
            oscA.frequency.setValueAtTime(pFreq, now);
            gA.gain.setValueAtTime(0.0001, now);
            gA.gain.linearRampToValueAtTime(pVol, now + 0.006);
            gA.gain.exponentialRampToValueAtTime(0.0001, now + pDur);
            oscA.connect(gA);
            gA.connect(bellBus);
            oscA.start(now);
            oscA.stop(now + pDur + 0.04);

            // Eerie slightly detuned shimmer twin (+0.5Hz / -0.7Hz)
            const oscB = ctx.createOscillator();
            const gB = ctx.createGain();
            oscB.type = 'sine';
            oscB.frequency.setValueAtTime(Math.max(20, pFreq + detunesHz[i]), now);
            gB.gain.setValueAtTime(0.0001, now);
            gB.gain.linearRampToValueAtTime(pVol * 0.68, now + 0.009);
            gB.gain.exponentialRampToValueAtTime(0.0001, now + pDur * 0.96);
            oscB.connect(gB);
            gB.connect(bellBus);
            oscB.start(now);
            oscB.stop(now + pDur + 0.04);
        }

        // Brief metallic strike clapper transient (bandpass-filtered noise + high metallic ping)
        const strikeSrc = ctx.createBufferSource();
        strikeSrc.buffer = this._getNoiseBuffer(ctx);
        const strikeFilter = ctx.createBiquadFilter();
        strikeFilter.type = 'bandpass';
        strikeFilter.frequency.setValueAtTime(Math.min(4800, freq * 16), now);
        strikeFilter.Q.setValueAtTime(4.2, now);
        const strikeGain = ctx.createGain();
        strikeGain.gain.setValueAtTime(0.0001, now);
        strikeGain.gain.linearRampToValueAtTime(0.42, now + 0.002);
        strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
        strikeSrc.connect(strikeFilter);
        strikeFilter.connect(strikeGain);
        strikeGain.connect(bellBus);
        strikeSrc.start(now, Math.random() * 0.5);
        strikeSrc.stop(now + 0.08);

        const pingOsc = ctx.createOscillator();
        const pingGain = ctx.createGain();
        pingOsc.type = 'triangle';
        pingOsc.frequency.setValueAtTime(Math.min(6000, freq * 8.15), now);
        pingOsc.frequency.exponentialRampToValueAtTime(Math.min(5400, freq * 7.6), now + 0.14);
        pingGain.gain.setValueAtTime(0.0001, now);
        pingGain.gain.linearRampToValueAtTime(0.24, now + 0.002);
        pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        pingOsc.connect(pingGain);
        pingGain.connect(bellBus);
        pingOsc.start(now);
        pingOsc.stop(now + 0.18);
    },

    playDarkFigureAppear() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Deep chilling funeral tubular bell (A2 = 110 Hz)
        this.playTubularBell(110, 0.24, 5.2, { startTime: now });

        // Eerie lower-octave 55 Hz sub-boom underneath
        this._tone(ctx, {
            startTime: now,
            duration: 2.8,
            type: 'sine',
            freq: 55,
            freqEnd: 48,
            volume: 0.28,
            attack: 0.025
        });

        // 0.9s later: haunting minor-second/tritone bell (G#2 = 103.8 Hz)
        this.playTubularBell(103.8, 0.20, 4.8, { startTime: now + 0.9 });

        // Cold hollow fog wind sweeping in
        this._noise(ctx, {
            startTime: now + 0.05,
            duration: 3.4,
            filterType: 'bandpass',
            filterFreq: 520,
            filterFreqEnd: 190,
            filterQ: 4.8,
            volume: 0.14,
            attack: 0.45
        });
        this._noise(ctx, {
            startTime: now + 0.7,
            duration: 2.8,
            filterType: 'bandpass',
            filterFreq: 980,
            filterFreqEnd: 340,
            filterQ: 6.0,
            volume: 0.065,
            attack: 0.55
        });
    },

    playDarkFigureTeleport() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Distant hollow eerie tubular bell chime (D3 = 146.8 Hz or C#3 = 138.6 Hz)
        const chimeFreq = Math.random() < 0.5 ? 146.8 : 138.6;
        this.playTubularBell(chimeFreq, 0.11, 3.0, { startTime: now });

        // Cold rushing shadow-fog whoosh
        this._noise(ctx, {
            startTime: now,
            duration: 0.85,
            filterType: 'bandpass',
            filterFreq: 1850,
            filterFreqEnd: 240,
            filterQ: 2.8,
            volume: 0.22,
            attack: 0.04
        });
        this._noise(ctx, {
            startTime: now + 0.08,
            duration: 0.72,
            filterType: 'highpass',
            filterFreq: 2400,
            filterFreqEnd: 920,
            filterQ: 1.8,
            volume: 0.08,
            attack: 0.05
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.55,
            type: 'sine',
            freq: 74,
            freqEnd: 34,
            volume: 0.24,
            attack: 0.03
        });
    },

    playDarkFigureJumpscare() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 1.25;

        // Safe dynamics compressor/limiter + master envelope
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-10, now);
        limiter.knee.setValueAtTime(6, now);
        limiter.ratio.setValueAtTime(16, now);
        limiter.attack.setValueAtTime(0.002, now);
        limiter.release.setValueAtTime(0.16, now);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.72, now + 0.01);
        master.gain.setValueAtTime(0.64, now + 0.72);
        master.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        limiter.connect(master);
        master.connect(ctx.destination);

        // Aggressive soft-clipping distortion for bone-chilling horror shriek
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 6.5);
        }
        shaper.curve = curve;
        shaper.oversample = '2x';
        shaper.connect(limiter);

        // 1. Violent dissonant clanging double tubular-bell crash (minor second + tritone)
        this.playTubularBell(110.0, 0.52, 1.35, { startTime: now, destination: limiter });
        this.playTubularBell(116.54, 0.48, 1.35, { startTime: now + 0.015, destination: limiter });
        this.playTubularBell(155.56, 0.42, 1.25, { startTime: now + 0.03, destination: shaper });

        // 2. Heavy sub-bass slam
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(145, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 1.05);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.85, now + 0.008);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
        sub.connect(subGain);
        subGain.connect(limiter);
        sub.start(now);
        sub.stop(now + 1.20);

        // 3. Bone-chilling distorted horror shriek cluster
        const shriekFreqs = [
            [622.25, 466.16],
            [659.25, 710.0],
            [880.0, 740.0],
            [1244.5, 1480.0],
            [1318.5, 932.3]
        ];
        for (let i = 0; i < shriekFreqs.length; i++) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
            osc.frequency.setValueAtTime(shriekFreqs[i][0], now);
            osc.frequency.exponentialRampToValueAtTime(shriekFreqs[i][1], now + dur * 0.92);
            osc.detune.setValueAtTime((i - 2) * 32, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.20, now + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.96);
            osc.connect(g);
            g.connect(shaper);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        }

        // 4. Ripped metallic-wind shriek noise
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this._getNoiseBuffer(ctx);
        const screechFilter = ctx.createBiquadFilter();
        screechFilter.type = 'bandpass';
        screechFilter.frequency.setValueAtTime(4200, now);
        screechFilter.frequency.exponentialRampToValueAtTime(1150, now + 1.15);
        screechFilter.Q.setValueAtTime(5.2, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, now);
        noiseGain.gain.linearRampToValueAtTime(0.62, now + 0.01);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.18);

        noiseSrc.connect(screechFilter);
        screechFilter.connect(noiseGain);
        noiseGain.connect(shaper);
        noiseSrc.start(now, Math.random() * 0.4);
        noiseSrc.stop(now + dur + 0.02);
    },

    playShadowBreath() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Shimmering ethereal crystalline wind whoosh (~0.65s)
        this._noise(ctx, {
            startTime: now,
            duration: 0.65,
            filterType: 'bandpass',
            filterFreq: 2400,
            filterFreqEnd: 520,
            filterQ: 2.4,
            volume: 0.20,
            attack: 0.05
        });

        // Deep resonant violet hum
        this._tone(ctx, {
            startTime: now,
            duration: 0.64,
            type: 'triangle',
            freq: 128,
            freqEnd: 78,
            filterFreq: 380,
            filterFreqEnd: 140,
            volume: 0.19,
            attack: 0.04
        });
        this._tone(ctx, {
            startTime: now + 0.01,
            duration: 0.60,
            type: 'sine',
            freq: 192,
            freqEnd: 117,
            detune: 9,
            volume: 0.10,
            attack: 0.05
        });

        // Crystalline starlight shimmer overtones
        const shimmer = [987.77, 1318.51, 1567.98, 1975.53];
        for (let i = 0; i < shimmer.length; i++) {
            this._tone(ctx, {
                startTime: now + 0.03 + i * 0.045,
                duration: 0.42,
                type: 'sine',
                freq: shimmer[i],
                freqEnd: shimmer[i] * 1.04,
                detune: (i % 2 === 0 ? 6 : -6),
                volume: 0.045,
                attack: 0.02
            });
        }
    },

    playMorph() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Magical shimmering rising-and-sparkling synth arpeggio (~0.35s)
        const arp = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
        for (let i = 0; i < arp.length; i++) {
            const t = now + i * 0.042;
            this._tone(ctx, {
                startTime: t,
                duration: 0.16,
                type: 'sine',
                freq: arp[i],
                freqEnd: arp[i] * 1.03,
                detune: (i % 2 === 0 ? 5 : -5),
                volume: 0.10,
                attack: 0.004
            });
            this._tone(ctx, {
                startTime: t + 0.006,
                duration: 0.13,
                type: 'triangle',
                freq: arp[i] * 2,
                volume: 0.042,
                attack: 0.003
            });
        }
        // Final crystalline sparkle shimmer
        this._tone(ctx, {
            startTime: now + 0.21,
            duration: 0.16,
            type: 'sine',
            freq: 2093.0,
            freqEnd: 2349.32,
            volume: 0.06,
            attack: 0.006
        });
    },

    playDragonWarning() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Heavy chest thump impact
        this._tone(ctx, {
            startTime: now,
            duration: 0.30,
            type: 'sine',
            freq: 118,
            freqEnd: 28,
            volume: 0.44,
            attack: 0.004
        });
        this._noise(ctx, {
            startTime: now,
            duration: 0.16,
            filterType: 'lowpass',
            filterFreq: 380,
            filterFreqEnd: 95,
            filterQ: 1.8,
            volume: 0.24,
            attack: 0.003
        });

        // Deep ominous dragon growl (~0.65s)
        this._tone(ctx, {
            startTime: now + 0.03,
            duration: 0.62,
            type: 'sawtooth',
            freq: 74,
            freqEnd: 46,
            filterType: 'lowpass',
            filterFreq: 360,
            filterFreqEnd: 120,
            filterQ: 3.2,
            volume: 0.24,
            attack: 0.04
        });
        this._tone(ctx, {
            startTime: now + 0.03,
            duration: 0.62,
            type: 'sawtooth',
            freq: 77.5,
            freqEnd: 48.5,
            detune: -14,
            filterType: 'lowpass',
            filterFreq: 320,
            filterFreqEnd: 110,
            filterQ: 2.8,
            volume: 0.20,
            attack: 0.05
        });
        this._noise(ctx, {
            startTime: now + 0.05,
            duration: 0.58,
            filterType: 'bandpass',
            filterFreq: 260,
            filterFreqEnd: 115,
            filterQ: 2.6,
            volume: 0.22,
            attack: 0.06
        });
    },

    playColossalDragonRoar() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 1.4;

        // Dynamics compressor to keep massive roar thunderous without harsh clipping
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-10, now);
        limiter.knee.setValueAtTime(8, now);
        limiter.ratio.setValueAtTime(14, now);
        limiter.attack.setValueAtTime(0.003, now);
        limiter.release.setValueAtTime(0.18, now);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.75, now + 0.05);
        master.gain.setValueAtTime(0.68, now + 0.85);
        master.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        limiter.connect(master);
        master.connect(ctx.destination);

        // Distortion waveshaper for beastly roar grit
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 4.5);
        }
        shaper.curve = curve;
        shaper.oversample = '2x';
        shaper.connect(limiter);

        // 1. Massive thunderous sub-bass roar
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(98, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 1.32);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.85, now + 0.04);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.36);
        sub.connect(subGain);
        subGain.connect(limiter);
        sub.start(now);
        sub.stop(now + dur + 0.02);

        // 2. Multi-layered roaring dragon vocal cords
        const roarLayers = [
            [86, 42, 'sawtooth', 0.26, -12],
            [128, 62, 'sawtooth', 0.22, 16],
            [172, 84, 'triangle', 0.16, -22]
        ];
        const roarFilter = ctx.createBiquadFilter();
        roarFilter.type = 'lowpass';
        roarFilter.frequency.setValueAtTime(760, now);
        roarFilter.frequency.exponentialRampToValueAtTime(190, now + 1.3);
        roarFilter.Q.setValueAtTime(2.8, now);
        roarFilter.connect(shaper);

        for (let i = 0; i < roarLayers.length; i++) {
            const layer = roarLayers[i];
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = layer[2];
            osc.frequency.setValueAtTime(layer[0], now);
            osc.frequency.exponentialRampToValueAtTime(layer[1], now + 1.32);
            osc.detune.setValueAtTime(layer[4], now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(layer[3], now + 0.06);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 1.36);
            osc.connect(g);
            g.connect(roarFilter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        }

        // 3. Roar breath turbulence noise
        const breathSrc = ctx.createBufferSource();
        breathSrc.buffer = this._getNoiseBuffer(ctx);
        const breathFilter = ctx.createBiquadFilter();
        breathFilter.type = 'bandpass';
        breathFilter.frequency.setValueAtTime(920, now);
        breathFilter.frequency.exponentialRampToValueAtTime(210, now + 1.3);
        breathFilter.Q.setValueAtTime(1.6, now);
        const breathGain = ctx.createGain();
        breathGain.gain.setValueAtTime(0.0001, now);
        breathGain.gain.linearRampToValueAtTime(0.45, now + 0.08);
        breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        breathSrc.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(shaper);
        breathSrc.start(now, Math.random() * 0.3);
        breathSrc.stop(now + dur + 0.02);

        // 4. Deep leathery wingbeat whooshes (two heavy beats)
        const beats = [
            { t: now + 0.02, fStart: 620, fEnd: 110, d: 0.48, vol: 0.34 },
            { t: now + 0.52, fStart: 540, fEnd: 92, d: 0.62, vol: 0.30 }
        ];
        for (let i = 0; i < beats.length; i++) {
            const b = beats[i];
            this._noise(ctx, {
                startTime: b.t,
                duration: b.d,
                filterType: 'bandpass',
                filterFreq: b.fStart,
                filterFreqEnd: b.fEnd,
                filterQ: 1.4,
                volume: b.vol,
                attack: 0.07
            });
            this._tone(ctx, {
                startTime: b.t + 0.04,
                duration: b.d * 0.7,
                type: 'sine',
                freq: 78,
                freqEnd: 32,
                volume: 0.24,
                attack: 0.04
            });
        }
    },

    playDragonSnatch() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Sharp metallic talon snap
        this._noise(ctx, {
            startTime: now,
            duration: 0.065,
            filterType: 'bandpass',
            filterFreq: 3600,
            filterFreqEnd: 1100,
            filterQ: 2.6,
            volume: 0.36,
            attack: 0.001
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.09,
            type: 'triangle',
            freq: 2150,
            freqEnd: 780,
            volume: 0.22,
            attack: 0.001
        });
        this._tone(ctx, {
            startTime: now + 0.006,
            duration: 0.085,
            type: 'sawtooth',
            freq: 2840,
            freqEnd: 1220,
            filterFreq: 4200,
            volume: 0.14,
            attack: 0.001
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.11,
            type: 'sine',
            freq: 190,
            freqEnd: 48,
            volume: 0.30,
            attack: 0.002
        });

        // Startled high pigeon squeak (~0.05s to ~0.45s)
        const sqOsc = ctx.createOscillator();
        const sqHarm = ctx.createOscillator();
        const sqFilter = ctx.createBiquadFilter();
        const sqGain = ctx.createGain();

        sqOsc.type = 'sine';
        sqHarm.type = 'triangle';

        sqOsc.frequency.setValueAtTime(1120, now + 0.05);
        sqOsc.frequency.exponentialRampToValueAtTime(2180, now + 0.14);
        sqOsc.frequency.exponentialRampToValueAtTime(1420, now + 0.24);
        sqOsc.frequency.exponentialRampToValueAtTime(2350, now + 0.33);
        sqOsc.frequency.exponentialRampToValueAtTime(890, now + 0.44);

        sqHarm.frequency.setValueAtTime(2240, now + 0.05);
        sqHarm.frequency.exponentialRampToValueAtTime(4360, now + 0.14);
        sqHarm.frequency.exponentialRampToValueAtTime(2840, now + 0.24);
        sqHarm.frequency.exponentialRampToValueAtTime(4700, now + 0.33);
        sqHarm.frequency.exponentialRampToValueAtTime(1780, now + 0.44);

        sqFilter.type = 'bandpass';
        sqFilter.frequency.setValueAtTime(1950, now + 0.05);
        sqFilter.Q.setValueAtTime(2.5, now + 0.05);

        sqGain.gain.setValueAtTime(0.0001, now + 0.05);
        sqGain.gain.linearRampToValueAtTime(0.28, now + 0.075);
        sqGain.gain.setValueAtTime(0.22, now + 0.34);
        sqGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

        sqOsc.connect(sqFilter);
        sqHarm.connect(sqFilter);
        sqFilter.connect(sqGain);
        sqGain.connect(ctx.destination);

        sqOsc.start(now + 0.05);
        sqHarm.start(now + 0.05);
        sqOsc.stop(now + 0.46);
        sqHarm.stop(now + 0.46);
    },

    playGlitchWhisper() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 2.0;

        // Analog-horror VHS static bed
        const vhsSrc = ctx.createBufferSource();
        vhsSrc.buffer = this._getNoiseBuffer(ctx);
        vhsSrc.loop = true;

        const vhsFilter = ctx.createBiquadFilter();
        vhsFilter.type = 'bandpass';
        vhsFilter.frequency.setValueAtTime(2800, now);
        vhsFilter.frequency.linearRampToValueAtTime(1650, now + 1.0);
        vhsFilter.frequency.linearRampToValueAtTime(3400, now + dur);
        vhsFilter.Q.setValueAtTime(1.8, now);

        const vhsGain = ctx.createGain();
        vhsGain.gain.setValueAtTime(0.0001, now);
        vhsGain.gain.linearRampToValueAtTime(0.16, now + 0.06);
        vhsGain.gain.setValueAtTime(0.14, now + 1.72);
        vhsGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        vhsSrc.connect(vhsFilter);
        vhsFilter.connect(vhsGain);
        vhsGain.connect(ctx.destination);
        vhsSrc.start(now, Math.random() * 0.5);
        vhsSrc.stop(now + dur + 0.03);

        // Staggered VHS glitch crackle pops
        const crackleOffsets = [0.08, 0.27, 0.54, 0.79, 1.05, 1.38, 1.62, 1.84];
        for (let i = 0; i < crackleOffsets.length; i++) {
            const t = now + crackleOffsets[i];
            this._noise(ctx, {
                startTime: t,
                duration: 0.035 + (i % 3) * 0.015,
                filterType: 'highpass',
                filterFreq: 1800 + (i * 320),
                filterQ: 2.5,
                volume: 0.24,
                attack: 0.002
            });
            this._tone(ctx, {
                startTime: t,
                duration: 0.04,
                type: 'square',
                freq: 140 + (i % 4) * 95,
                freqEnd: 70,
                filterFreq: 950,
                volume: 0.08,
                attack: 0.002
            });
        }

        // Hollow eerie whisper formant tone (unsettling beating pair + tritone ghost)
        const formant = ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(620, now);
        formant.frequency.linearRampToValueAtTime(980, now + 0.7);
        formant.frequency.linearRampToValueAtTime(460, now + 1.45);
        formant.frequency.linearRampToValueAtTime(740, now + dur);
        formant.Q.setValueAtTime(6.5, now);

        const toneGain = ctx.createGain();
        toneGain.gain.setValueAtTime(0.0001, now);
        toneGain.gain.linearRampToValueAtTime(0.26, now + 0.14);
        toneGain.gain.setValueAtTime(0.22, now + 1.65);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        formant.connect(toneGain);
        toneGain.connect(ctx.destination);

        const eerieFreqs = [
            { f1: 218.0, f2: 211.0, type: 'sine', vol: 0.45 },
            { f1: 223.5, f2: 217.5, type: 'triangle', vol: 0.35 },
            { f1: 311.1, f2: 299.0, type: 'sine', vol: 0.22 }
        ];
        for (let i = 0; i < eerieFreqs.length; i++) {
            const ef = eerieFreqs[i];
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = ef.type;
            osc.frequency.setValueAtTime(ef.f1, now);
            osc.frequency.linearRampToValueAtTime(ef.f2, now + dur);
            g.gain.setValueAtTime(ef.vol, now);
            osc.connect(g);
            g.connect(formant);
            osc.start(now);
            osc.stop(now + dur + 0.03);
        }

        // Low eerie dread hum underneath
        this._tone(ctx, {
            startTime: now,
            duration: dur,
            type: 'sine',
            freq: 62,
            freqEnd: 54,
            volume: 0.18,
            attack: 0.12
        });
    },

    playNielsDance() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const stepDur = 0.135; // ~111 BPM 16th / upbeat ~2.2s 16-step funky disco groove

        // Bouncy disco octave-jumping funky bassline (C2/C3 -> Eb2/Eb3 -> F2/F3 -> G2/G3)
        const bassNotes = [
            65.41, 130.81, 65.41, 130.81,
            77.78, 155.56, 77.78, 155.56,
            87.31, 174.61, 87.31, 174.61,
            98.00, 196.00, 116.54, 130.81
        ];

        // Cheerful goofy staccato synth disco lead melody
        const leadNotes = [
            523.25, 0, 622.25, 698.46,
            783.99, 698.46, 622.25, 0,
            698.46, 0, 783.99, 932.33,
            1046.50, 932.33, 783.99, 1046.50
        ];

        for (let i = 0; i < 16; i++) {
            const t = now + i * stepDur;

            // Four-on-the-floor punchy disco kick
            if (i % 4 === 0) {
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.12,
                    type: 'sine',
                    freq: 150,
                    freqEnd: 46,
                    volume: 0.28,
                    attack: 0.002
                });
            }

            // Crisp funky snare / handclap on beats 2 & 4
            if (i === 4 || i === 12) {
                this._noise(ctx, {
                    startTime: t,
                    duration: 0.095,
                    filterType: 'bandpass',
                    filterFreq: 1950,
                    filterQ: 1.4,
                    volume: 0.18,
                    attack: 0.002
                });
                this._tone(ctx, {
                    startTime: t,
                    duration: 0.07,
                    type: 'triangle',
                    freq: 230,
                    freqEnd: 115,
                    volume: 0.14,
                    attack: 0.002
                });
            }

            // Sizzling off-beat disco hi-hat
            if (i % 2 === 1) {
                this._noise(ctx, {
                    startTime: t,
                    duration: 0.04,
                    filterType: 'highpass',
                    filterFreq: 6800,
                    filterQ: 1.2,
                    volume: 0.075,
                    attack: 0.001
                });
            }

            // Bouncy square + triangle funky synth bass
            const bFreq = bassNotes[i];
            if (bFreq > 0) {
                this._tone(ctx, {
                    startTime: t,
                    duration: stepDur * 0.82,
                    type: 'square',
                    freq: bFreq,
                    filterFreq: 950,
                    filterFreqEnd: 280,
                    filterQ: 3.2,
                    volume: 0.11,
                    attack: 0.004
                });
                this._tone(ctx, {
                    startTime: t,
                    duration: stepDur * 0.88,
                    type: 'triangle',
                    freq: bFreq,
                    volume: 0.16,
                    attack: 0.004
                });
            }

            // Goofy staccato synth dance lead
            const lFreq = leadNotes[i];
            if (lFreq > 0) {
                const isFinaleNote = (i === 15);
                this._tone(ctx, {
                    startTime: t,
                    duration: isFinaleNote ? 0.24 : 0.085,
                    type: 'square',
                    freq: lFreq,
                    freqEnd: isFinaleNote ? lFreq * 1.12 : lFreq * 1.02,
                    filterFreq: 2600,
                    filterQ: 2.0,
                    volume: 0.10,
                    attack: 0.003
                });
                this._tone(ctx, {
                    startTime: t,
                    duration: isFinaleNote ? 0.24 : 0.09,
                    type: 'triangle',
                    freq: lFreq * 2,
                    volume: 0.045,
                    attack: 0.003
                });
            }
        }

        // Cheeky comedic disco slide-whistle / boing flourish right at the end (~2.05s - 2.24s)
        this._tone(ctx, {
            startTime: now + 2.02,
            duration: 0.20,
            type: 'sine',
            freq: 587.33,
            freqEnd: 1174.66,
            volume: 0.11,
            attack: 0.008
        });
    },

    playExplosion() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // 1. Massive punchy sub-bass drop (140Hz -> 24Hz, ~0.88s)
        this._tone(ctx, {
            startTime: now,
            duration: 0.88,
            type: 'sine',
            freq: 140,
            freqEnd: 24,
            volume: 0.55,
            attack: 0.003
        });

        // Secondary gritty low-end punch body
        this._tone(ctx, {
            startTime: now,
            duration: 0.42,
            type: 'sawtooth',
            freq: 115,
            freqEnd: 28,
            filterFreq: 380,
            filterFreqEnd: 75,
            filterQ: 2.4,
            volume: 0.28,
            attack: 0.002
        });

        // Sharp initial shockwave crack
        this._noise(ctx, {
            startTime: now,
            duration: 0.09,
            filterType: 'highpass',
            filterFreq: 950,
            filterQ: 0.9,
            volume: 0.42,
            attack: 0.001
        });

        // 2. Massive filtered white-noise blast sweeping down (~0.9s)
        this._noise(ctx, {
            startTime: now,
            duration: 0.90,
            filterType: 'lowpass',
            filterFreq: 3200,
            filterFreqEnd: 130,
            filterQ: 1.5,
            volume: 0.44,
            attack: 0.004
        });

        // Mid-range fiery boom roar
        this._noise(ctx, {
            startTime: now + 0.02,
            duration: 0.72,
            filterType: 'bandpass',
            filterFreq: 680,
            filterFreqEnd: 140,
            filterQ: 1.2,
            volume: 0.26,
            attack: 0.01
        });

        // 3. Crunchy debris crackle decay pops across 0.12s -> 0.85s
        const crackles = [
            { dt: 0.11, f: 2200, d: 0.055, v: 0.20 },
            { dt: 0.21, f: 1650, d: 0.065, v: 0.18 },
            { dt: 0.34, f: 2600, d: 0.05,  v: 0.14 },
            { dt: 0.47, f: 1350, d: 0.07,  v: 0.12 },
            { dt: 0.61, f: 1900, d: 0.055, v: 0.09 },
            { dt: 0.74, f: 1100, d: 0.08,  v: 0.07 }
        ];
        for (let i = 0; i < crackles.length; i++) {
            const c = crackles[i];
            this._noise(ctx, {
                startTime: now + c.dt,
                duration: c.d,
                filterType: 'bandpass',
                filterFreq: c.f,
                filterFreqEnd: c.f * 0.45,
                filterQ: 2.8,
                volume: c.v,
                attack: 0.002
            });
        }
    },

    playWormBurrow() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // 1. Deep rumbling earthy subterranean digging tremor (~0.55s)
        this._tone(ctx, {
            startTime: now,
            duration: 0.56,
            type: 'sine',
            freq: 78,
            freqEnd: 34,
            volume: 0.32,
            attack: 0.03
        });
        this._tone(ctx, {
            startTime: now + 0.02,
            duration: 0.52,
            type: 'sawtooth',
            freq: 62,
            freqEnd: 29,
            filterFreq: 180,
            filterFreqEnd: 75,
            filterQ: 2.5,
            volume: 0.16,
            attack: 0.04
        });
        this._noise(ctx, {
            startTime: now,
            duration: 0.50,
            filterType: 'lowpass',
            filterFreq: 420,
            filterFreqEnd: 120,
            filterQ: 1.8,
            volume: 0.24,
            attack: 0.03
        });

        // Crunchy dirt/gravel burrow scrapes
        const dirtBursts = [0.05, 0.15, 0.26, 0.37];
        for (let i = 0; i < dirtBursts.length; i++) {
            this._noise(ctx, {
                startTime: now + dirtBursts[i],
                duration: 0.08,
                filterType: 'bandpass',
                filterFreq: 680 + i * 110,
                filterFreqEnd: 280,
                filterQ: 2.4,
                volume: 0.14,
                attack: 0.008
            });
        }

        // 2. Funny wet gulp / slurp pop as the worm plunges under (~0.36s -> 0.65s)
        this._tone(ctx, {
            startTime: now + 0.36,
            duration: 0.14,
            type: 'sine',
            freq: 210,
            freqEnd: 540,
            volume: 0.20,
            attack: 0.01
        });
        this._tone(ctx, {
            startTime: now + 0.48,
            duration: 0.17,
            type: 'triangle',
            freq: 520,
            freqEnd: 135,
            filterFreq: 950,
            filterFreqEnd: 260,
            filterQ: 4.5,
            volume: 0.22,
            attack: 0.008
        });
        this._noise(ctx, {
            startTime: now + 0.44,
            duration: 0.18,
            filterType: 'bandpass',
            filterFreq: 1350,
            filterFreqEnd: 460,
            filterQ: 5.5,
            volume: 0.11,
            attack: 0.01
        });
    },

    playIceBreath() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // 1. Crisp frost-wind sweeping whoosh (~0.6s)
        this._noise(ctx, {
            startTime: now,
            duration: 0.60,
            filterType: 'bandpass',
            filterFreq: 1600,
            filterFreqEnd: 4400,
            filterQ: 2.2,
            volume: 0.20,
            attack: 0.04
        });
        this._noise(ctx, {
            startTime: now + 0.03,
            duration: 0.56,
            filterType: 'highpass',
            filterFreq: 3200,
            filterFreqEnd: 1800,
            filterQ: 1.4,
            volume: 0.12,
            attack: 0.05
        });

        // Subtle airy cold-breeze harmonic bed
        this._tone(ctx, {
            startTime: now,
            duration: 0.52,
            type: 'sine',
            freq: 587.33,
            freqEnd: 880.0,
            volume: 0.06,
            attack: 0.04
        });

        // 2. Shimmering crystalline frost chimes cascading upward
        const crystals = [1567.98, 2093.0, 2349.32, 2637.02, 3135.96, 3520.0, 4186.01];
        for (let i = 0; i < crystals.length; i++) {
            const t = now + 0.03 + i * 0.058;
            this._tone(ctx, {
                startTime: t,
                duration: 0.28,
                type: 'sine',
                freq: crystals[i],
                freqEnd: crystals[i] * 1.012,
                volume: 0.065,
                attack: 0.004
            });
            this._tone(ctx, {
                startTime: t + 0.01,
                duration: 0.19,
                type: 'triangle',
                freq: crystals[i] * 1.5,
                detune: (i % 2 === 0 ? 1 : -1) * 8,
                volume: 0.028,
                attack: 0.003
            });
        }
    },

    playOmaChiVoice() {
        // 1. SpeechSynthesis eerie dark voice ("Oma chi hi hi hi hi hi hi")
        if (!this.isMuted() && typeof window !== 'undefined' && 'speechSynthesis' in window) {
            try {
                const synth = window.speechSynthesis;
                const utter = new SpeechSynthesisUtterance('Oma chi hi hi hi hi hi hi');
                const voices = synth.getVoices ? synth.getVoices() : [];
                if (voices && voices.length) {
                    const zhVoice = voices.find(function (v) {
                        return v.lang && v.lang.toLowerCase().startsWith('zh');
                    });
                    if (zhVoice) utter.voice = zhVoice;
                }
                utter.pitch = 0.12;
                utter.rate = 0.65;
                utter.volume = 1.0;
                synth.cancel();
                synth.speak(utter);
            } catch (e) {}
        }

        // 2. Simultaneous dark scary procedural Web Audio API Chinese-horror soundscape
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // 2a. Deep haunting dark temple gong strike (82 Hz, 123 Hz, 196 Hz, 278 Hz)
        const gongBus = ctx.createGain();
        gongBus.gain.setValueAtTime(0.0001, now);
        gongBus.gain.linearRampToValueAtTime(0.32, now + 0.018);
        gongBus.gain.exponentialRampToValueAtTime(0.0001, now + 2.85);

        const gongFilter = ctx.createBiquadFilter();
        gongFilter.type = 'lowpass';
        gongFilter.frequency.setValueAtTime(1600, now);
        gongFilter.frequency.exponentialRampToValueAtTime(260, now + 2.8);
        gongFilter.Q.setValueAtTime(2.2, now);

        gongBus.connect(gongFilter);
        gongFilter.connect(ctx.destination);

        const gongFreqs = [82, 123, 196, 278];
        const gongVols = [0.48, 0.34, 0.24, 0.16];
        for (let i = 0; i < gongFreqs.length; i++) {
            const f = gongFreqs[i];
            const oscA = ctx.createOscillator();
            const oscB = ctx.createOscillator();
            const g = ctx.createGain();
            oscA.type = i === 0 ? 'sine' : 'triangle';
            oscB.type = 'sawtooth';
            oscA.frequency.setValueAtTime(f, now);
            oscA.frequency.exponentialRampToValueAtTime(f * 0.96, now + 2.75);
            oscB.frequency.setValueAtTime(f + (i % 2 === 0 ? 1.4 : -1.7), now);
            oscB.frequency.exponentialRampToValueAtTime(f * 0.955, now + 2.75);
            g.gain.setValueAtTime(gongVols[i], now);
            oscA.connect(g);
            oscB.connect(g);
            g.connect(gongBus);
            oscA.start(now);
            oscB.start(now);
            oscA.stop(now + 2.9);
            oscB.stop(now + 2.9);
        }

        // Brief metallic temple-mallet strike transient
        this._noise(ctx, {
            startTime: now,
            duration: 0.14,
            filterType: 'bandpass',
            filterFreq: 720,
            filterFreqEnd: 240,
            filterQ: 3.2,
            volume: 0.24,
            attack: 0.003
        });

        // 2b. Eerie detuned bowed erhu-like horror pitch-slide (D4 -> C#4 -> A3 with slow vibrato)
        const erhuDur = 2.35;
        const erhuStart = now + 0.12;
        const erhuFilter = ctx.createBiquadFilter();
        erhuFilter.type = 'bandpass';
        erhuFilter.frequency.setValueAtTime(920, erhuStart);
        erhuFilter.frequency.linearRampToValueAtTime(760, erhuStart + 1.2);
        erhuFilter.frequency.linearRampToValueAtTime(540, erhuStart + erhuDur);
        erhuFilter.Q.setValueAtTime(4.2, erhuStart);

        const erhuGain = ctx.createGain();
        erhuGain.gain.setValueAtTime(0.0001, erhuStart);
        erhuGain.gain.linearRampToValueAtTime(0.18, erhuStart + 0.28);
        erhuGain.gain.setValueAtTime(0.15, erhuStart + 1.65);
        erhuGain.gain.exponentialRampToValueAtTime(0.0001, erhuStart + erhuDur);

        erhuFilter.connect(erhuGain);
        erhuGain.connect(ctx.destination);

        const erhuLfo = ctx.createOscillator();
        const erhuLfoGain = ctx.createGain();
        erhuLfo.type = 'sine';
        erhuLfo.frequency.setValueAtTime(4.6, erhuStart);
        erhuLfoGain.gain.setValueAtTime(16, erhuStart);
        erhuLfo.connect(erhuLfoGain);
        erhuLfo.start(erhuStart);
        erhuLfo.stop(erhuStart + erhuDur + 0.05);

        const erhuDetunes = [-11, 9];
        for (let d = 0; d < erhuDetunes.length; d++) {
            const osc = ctx.createOscillator();
            osc.type = d === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(293.66, erhuStart); // D4
            osc.frequency.linearRampToValueAtTime(277.18, erhuStart + 0.75); // C#4
            osc.frequency.linearRampToValueAtTime(277.18, erhuStart + 1.15);
            osc.frequency.exponentialRampToValueAtTime(220.0, erhuStart + erhuDur); // A3
            osc.detune.setValueAtTime(erhuDetunes[d], erhuStart);
            erhuLfoGain.connect(osc.detune);
            osc.connect(erhuFilter);
            osc.start(erhuStart);
            osc.stop(erhuStart + erhuDur + 0.05);
        }

        // 2c. 6 creepy dark echoing low-formant cackle pulses (hi-hi-hi-hi-hi-hi)
        const cackleStart = now + 0.42;
        for (let i = 0; i < 6; i++) {
            const t = cackleStart + i * 0.255;
            const pitchDrop = 1 - i * 0.055;
            const decayVol = 1 - i * 0.08;

            // Low-formant vocal pulse
            const cOsc = ctx.createOscillator();
            const cFilter = ctx.createBiquadFilter();
            const cGain = ctx.createGain();

            cOsc.type = 'sawtooth';
            cOsc.frequency.setValueAtTime(148 * pitchDrop, t);
            cOsc.frequency.exponentialRampToValueAtTime(102 * pitchDrop, t + 0.17);

            cFilter.type = 'bandpass';
            cFilter.frequency.setValueAtTime(640 * pitchDrop, t);
            cFilter.frequency.exponentialRampToValueAtTime(380 * pitchDrop, t + 0.17);
            cFilter.Q.setValueAtTime(6.8, t);

            cGain.gain.setValueAtTime(0.0001, t);
            cGain.gain.linearRampToValueAtTime(0.26 * decayVol, t + 0.018);
            cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);

            cOsc.connect(cFilter);
            cFilter.connect(cGain);
            cGain.connect(ctx.destination);
            cOsc.start(t);
            cOsc.stop(t + 0.21);

            // Creepy secondary formant resonance + whispery hiss
            this._noise(ctx, {
                startTime: t,
                duration: 0.15,
                filterType: 'bandpass',
                filterFreq: 1120 * pitchDrop,
                filterFreqEnd: 520 * pitchDrop,
                filterQ: 5.5,
                volume: 0.14 * decayVol,
                attack: 0.012
            });

            // Subtle dark delayed echo ghost of each cackle pulse
            this._tone(ctx, {
                startTime: t + 0.11,
                duration: 0.16,
                type: 'triangle',
                freq: 132 * pitchDrop,
                freqEnd: 88 * pitchDrop,
                filterType: 'bandpass',
                filterFreq: 480 * pitchDrop,
                filterQ: 5.2,
                volume: 0.09 * decayVol,
                attack: 0.014
            });
        }
    },

    playSpiderGrow() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Low visceral chitin-stretching swell (~0.9s)
        this._tone(ctx, {
            startTime: now,
            duration: 0.88,
            type: 'sawtooth',
            freq: 64,
            freqEnd: 118,
            filterType: 'bandpass',
            filterFreq: 210,
            filterFreqEnd: 520,
            filterQ: 4.0,
            volume: 0.22,
            attack: 0.05
        });
        this._tone(ctx, {
            startTime: now + 0.04,
            duration: 0.84,
            type: 'triangle',
            freq: 92,
            freqEnd: 46,
            volume: 0.18,
            attack: 0.03
        });

        // Creepy wet chitin-stretching creak sweeps
        const creaks = [0.08, 0.32, 0.56];
        for (let i = 0; i < creaks.length; i++) {
            const t = now + creaks[i];
            this._noise(ctx, {
                startTime: t,
                duration: 0.22,
                filterType: 'bandpass',
                filterFreq: 480 + i * 190,
                filterFreqEnd: 1450 + i * 240,
                filterQ: 6.5,
                volume: 0.17,
                attack: 0.015
            });
        }

        // Sharp crunchy bone-snapping / joint-cracking bursts across 0.04s -> 0.84s
        const snaps = [
            { dt: 0.04, f: 1900, v: 0.28 },
            { dt: 0.15, f: 2650, v: 0.32 },
            { dt: 0.24, f: 1450, v: 0.25 },
            { dt: 0.38, f: 3100, v: 0.35 },
            { dt: 0.49, f: 1750, v: 0.30 },
            { dt: 0.62, f: 2850, v: 0.34 },
            { dt: 0.74, f: 2200, v: 0.38 },
            { dt: 0.82, f: 3400, v: 0.29 }
        ];
        for (let i = 0; i < snaps.length; i++) {
            const s = snaps[i];
            const t = now + s.dt;
            this._noise(ctx, {
                startTime: t,
                duration: 0.042,
                filterType: 'bandpass',
                filterFreq: s.f,
                filterFreqEnd: s.f * 0.42,
                filterQ: 3.8,
                volume: s.v,
                attack: 0.001
            });
            this._tone(ctx, {
                startTime: t,
                duration: 0.036,
                type: 'square',
                freq: s.f * 0.32,
                freqEnd: 95,
                filterType: 'bandpass',
                filterFreq: s.f * 0.7,
                filterQ: 2.5,
                volume: s.v * 0.48,
                attack: 0.001
            });
        }
    },

    playSpiderSkitter() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Rapid frantic sharp clicking spider-leg scuttling ticks (~0.18s)
        const clicks = 8;
        for (let i = 0; i < clicks; i++) {
            const t = now + i * 0.021 + (Math.random() * 0.005);
            const f = 2700 + (i % 3) * 780 + Math.random() * 420;
            this._noise(ctx, {
                startTime: t,
                duration: 0.016,
                filterType: 'highpass',
                filterFreq: f,
                filterQ: 3.2,
                volume: 0.16 + (i % 2) * 0.05,
                attack: 0.001
            });
            this._tone(ctx, {
                startTime: t,
                duration: 0.015,
                type: 'triangle',
                freq: f * 0.45,
                freqEnd: f * 0.18,
                volume: 0.085,
                attack: 0.001
            });
        }
    },

    playOmaChiJumpscare() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;
        const dur = 1.4;

        // Safe dynamics compressor/limiter + master envelope
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-10, now);
        limiter.knee.setValueAtTime(6, now);
        limiter.ratio.setValueAtTime(16, now);
        limiter.attack.setValueAtTime(0.002, now);
        limiter.release.setValueAtTime(0.16, now);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.76, now + 0.008);
        master.gain.setValueAtTime(0.68, now + 0.85);
        master.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        limiter.connect(master);
        master.connect(ctx.destination);

        // Brutal soft-clipping horror waveshaper
        const shaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 7.5);
        }
        shaper.curve = curve;
        shaper.oversample = '2x';
        shaper.connect(limiter);

        // 1. Heavy sub-bass slam (155Hz -> 22Hz)
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(155, now);
        sub.frequency.exponentialRampToValueAtTime(22, now + 1.15);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.92, now + 0.006);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
        sub.connect(subGain);
        subGain.connect(limiter);
        sub.start(now);
        sub.stop(now + 1.3);

        // 2. Terrifying loud horror shriek cluster
        const shriekFreqs = [
            [587.33, 440.0],
            [622.25, 740.0],
            [830.61, 698.46],
            [1174.66, 1480.0],
            [1396.91, 987.77]
        ];
        for (let i = 0; i < shriekFreqs.length; i++) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
            osc.frequency.setValueAtTime(shriekFreqs[i][0], now);
            osc.frequency.exponentialRampToValueAtTime(shriekFreqs[i][1], now + 0.52);
            osc.frequency.exponentialRampToValueAtTime(shriekFreqs[i][0] * 0.86, now + 1.25);
            osc.detune.setValueAtTime((i - 2) * 24, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.24, now + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);
            osc.connect(g);
            g.connect(shaper);
            osc.start(now);
            osc.stop(now + 1.36);
        }

        // Screaming distorted noise blast
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this._getNoiseBuffer(ctx);
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(2400, now);
        nFilter.frequency.exponentialRampToValueAtTime(760, now + 1.15);
        nFilter.Q.setValueAtTime(2.4, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.55, now + 0.008);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.22);
        nSrc.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(shaper);
        nSrc.start(now, Math.random() * 0.4);
        nSrc.stop(now + 1.26);

        // 3. Distorted manic echoing cackle pulses layered over the shriek
        for (let i = 0; i < 6; i++) {
            const t = now + 0.14 + i * 0.185;
            const cOsc = ctx.createOscillator();
            const cFilt = ctx.createBiquadFilter();
            const cGain = ctx.createGain();
            cOsc.type = 'sawtooth';
            cOsc.frequency.setValueAtTime(210 - i * 16, t);
            cOsc.frequency.exponentialRampToValueAtTime(115 - i * 8, t + 0.14);
            cFilt.type = 'bandpass';
            cFilt.frequency.setValueAtTime(920 - i * 70, t);
            cFilt.Q.setValueAtTime(5.5, t);
            cGain.gain.setValueAtTime(0.0001, t);
            cGain.gain.linearRampToValueAtTime(0.42, t + 0.012);
            cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.155);
            cOsc.connect(cFilt);
            cFilt.connect(cGain);
            cGain.connect(shaper);
            cOsc.start(t);
            cOsc.stop(t + 0.17);
        }
    },

    playCatHiss() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Sharp angry feline "HSSSSS!!" filtered white-noise burst (~0.55s)
        this._noise(ctx, {
            startTime: now,
            duration: 0.54,
            filterType: 'bandpass',
            filterFreq: 3400,
            filterFreqEnd: 2300,
            filterQ: 2.1,
            volume: 0.26,
            attack: 0.014
        });
        // High sibilant spitting air overtone
        this._noise(ctx, {
            startTime: now + 0.01,
            duration: 0.46,
            filterType: 'highpass',
            filterFreq: 5200,
            filterFreqEnd: 3600,
            filterQ: 1.6,
            volume: 0.15,
            attack: 0.012
        });
        // Subtle angry feline throat growl underneath
        this._tone(ctx, {
            startTime: now + 0.02,
            duration: 0.42,
            type: 'sawtooth',
            freq: 148,
            freqEnd: 106,
            filterType: 'bandpass',
            filterFreq: 380,
            filterFreqEnd: 260,
            filterQ: 3.2,
            volume: 0.11,
            attack: 0.03
        });
        this._tone(ctx, {
            startTime: now + 0.03,
            duration: 0.38,
            type: 'triangle',
            freq: 154,
            freqEnd: 112,
            detune: 18,
            filterType: 'lowpass',
            filterFreq: 340,
            volume: 0.075,
            attack: 0.035
        });
    },

    playLaserZap() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Crisp sci-fi pew-beam laser zap (~0.22s)
        this._tone(ctx, {
            startTime: now,
            duration: 0.21,
            type: 'sawtooth',
            freq: 2450,
            freqEnd: 260,
            filterType: 'lowpass',
            filterFreq: 5400,
            filterFreqEnd: 900,
            volume: 0.14,
            attack: 0.002
        });
        this._tone(ctx, {
            startTime: now,
            duration: 0.17,
            type: 'sine',
            freq: 3600,
            freqEnd: 420,
            volume: 0.11,
            attack: 0.002
        });
        this._noise(ctx, {
            startTime: now,
            duration: 0.032,
            filterType: 'highpass',
            filterFreq: 3800,
            filterQ: 2.0,
            volume: 0.09,
            attack: 0.001
        });
    },

    playLightningStrike() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Sharp electric arc crackles (rapid micro-bursts)
        for (let i = 0; i < 4; i++) {
            const t = now + i * 0.026;
            this._noise(ctx, {
                startTime: t,
                duration: 0.032,
                filterType: 'bandpass',
                filterFreq: 3600 + i * 480,
                filterFreqEnd: 1600,
                filterQ: 2.8,
                volume: 0.19 - i * 0.025,
                attack: 0.001
            });
            this._tone(ctx, {
                startTime: t,
                duration: 0.04,
                type: 'square',
                freq: 780 - i * 110,
                freqEnd: 190,
                filterType: 'bandpass',
                filterFreq: 1800,
                filterQ: 2.0,
                volume: 0.075,
                attack: 0.001
            });
        }
        // Short punchy thunder snap (~0.35s)
        this._tone(ctx, {
            startTime: now + 0.015,
            duration: 0.32,
            type: 'sine',
            freq: 120,
            freqEnd: 34,
            volume: 0.28,
            attack: 0.004
        });
        this._noise(ctx, {
            startTime: now + 0.02,
            duration: 0.33,
            filterType: 'lowpass',
            filterFreq: 720,
            filterFreqEnd: 120,
            filterQ: 1.4,
            volume: 0.22,
            attack: 0.005
        });
    },

    playRainbowBeam() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Sparkling shimmering prismatic chord sweep (~0.4s)
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
        for (let i = 0; i < notes.length; i++) {
            const t = now + i * 0.03;
            this._tone(ctx, {
                startTime: t,
                duration: 0.24,
                type: 'sine',
                freq: notes[i],
                freqEnd: notes[i] * 1.02,
                detune: (i % 2 === 0 ? 5 : -5),
                volume: 0.085,
                attack: 0.005
            });
            this._tone(ctx, {
                startTime: t + 0.008,
                duration: 0.18,
                type: 'triangle',
                freq: notes[i] * 2,
                volume: 0.032,
                attack: 0.004
            });
        }
    },

    playEnchantedUnlock() {
        const ctx = this._ready();
        if (!ctx) return;
        const now = ctx.currentTime;

        // Magical fairy harp glissando (~1.3s)
        const harpScale = [
            392.00, 493.88, 587.33, 739.99, 880.00,
            987.77, 1174.66, 1479.98, 1760.00, 1975.53
        ];
        for (let i = 0; i < harpScale.length; i++) {
            const t = now + i * 0.052;
            this._tone(ctx, {
                startTime: t,
                duration: 0.52,
                type: 'triangle',
                freq: harpScale[i],
                detune: -4,
                volume: 0.095,
                attack: 0.004
            });
            this._tone(ctx, {
                startTime: t + 0.006,
                duration: 0.44,
                type: 'sine',
                freq: harpScale[i] * 2,
                detune: 6,
                volume: 0.038,
                attack: 0.005
            });
        }

        // Celestial chime chord bloom sustaining smoothly out to ~1.3s
        const chimes = [587.33, 739.99, 880.00, 1174.66, 1479.98, 2349.32];
        for (let i = 0; i < chimes.length; i++) {
            const t = now + 0.52 + i * 0.028;
            this._tone(ctx, {
                startTime: t,
                duration: 0.72,
                type: 'sine',
                freq: chimes[i],
                detune: (i % 2 === 0 ? 7 : -7),
                volume: 0.072,
                attack: 0.012
            });
            this._tone(ctx, {
                startTime: t + 0.015,
                duration: 0.58,
                type: 'triangle',
                freq: chimes[i] * 1.5,
                volume: 0.024,
                attack: 0.01
            });
        }
    }
};
