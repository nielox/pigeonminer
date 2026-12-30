// Procedural Three.js CanvasTexture Generator for Pigeon Miner 3D
const texGen = {
    cache: {},
    fireTex: null,
    _fireCanvas: null,
    _fireCtx: null,
    _firePhase: 0,
    _glitchCanvas: null,
    _glitchCtx: null,
    _glitchTex: null,

    _toHex(color) {
        if (typeof color === 'number') {
            return '#' + (color & 0xffffff).toString(16).padStart(6, '0');
        }
        const s = String(color || '#888888').trim();
        if (/^#[0-9a-fA-F]{3}$/.test(s)) {
            return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
        }
        return s;
    },

    _hexToRgba(hex, alpha) {
        const h = this._toHex(hex);
        if (/^#[0-9a-fA-F]{6}$/.test(h)) {
            const r = parseInt(h.slice(1, 3), 16);
            const g = parseInt(h.slice(3, 5), 16);
            const b = parseInt(h.slice(5, 7), 16);
            return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
        }
        return h;
    },

    _makeCanvas(size) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        return canvas;
    },

    _finalizeTex(canvas, repeat) {
        const tex = new THREE.CanvasTexture(canvas);
        if (repeat) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
        }
        tex.needsUpdate = true;
        return tex;
    },

    generateFeather(baseColor, accentColor, format) {
        const fmt = format || 'normal';
        const base = this._toHex(baseColor);
        const accent = this._toHex(accentColor);
        const key = 'feather_' + base + '_' + accent + '_' + fmt;
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Base gradient
        const bgGrad = ctx.createLinearGradient(0, 0, 0, size);
        bgGrad.addColorStop(0, base);
        bgGrad.addColorStop(1, accent);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, size, size);

        if (fmt === 'worm') {
            // Segmented glossy earthworm rings
            const bands = 16;
            const bandH = size / bands;
            for (let i = 0; i < bands; i++) {
                const y = i * bandH;
                const g = ctx.createLinearGradient(0, y, 0, y + bandH);
                g.addColorStop(0, 'rgba(0,0,0,0.28)');
                g.addColorStop(0.25, 'rgba(255,255,255,0.22)');
                g.addColorStop(0.55, 'rgba(255,255,255,0.05)');
                g.addColorStop(1, 'rgba(0,0,0,0.32)');
                ctx.fillStyle = g;
                ctx.fillRect(0, y, size, bandH);
            }
            // Subtle organic speckles
            ctx.fillStyle = 'rgba(255,255,255,0.09)';
            for (let i = 0; i < 90; i++) {
                ctx.beginPath();
                ctx.arc((i * 73) % size, (i * 41) % size, 1.5 + (i % 3), 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (fmt === 'curly') {
            // Fluffy curly wool/feather swirls
            ctx.lineWidth = 3.2;
            const step = 28;
            for (let y = 12; y < size + 16; y += step) {
                for (let x = 12; x < size + 16; x += step) {
                    const ox = x + ((Math.floor(y / step) % 2) * 14);
                    ctx.strokeStyle = 'rgba(255,255,255,0.30)';
                    ctx.beginPath();
                    ctx.arc(ox, y, 11, 0.2, Math.PI * 1.65);
                    ctx.stroke();

                    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
                    ctx.beginPath();
                    ctx.arc(ox + 2, y + 2, 7.5, Math.PI * 0.5, Math.PI * 1.9);
                    ctx.stroke();
                }
            }
        } else {
            // Detailed layered feather barbs
            const rows = 12;
            const cols = 8;
            const cellW = size / cols;
            const cellH = size / rows;
            for (let r = -1; r <= rows; r++) {
                for (let c = -1; c <= cols; c++) {
                    const cx = (c + (r % 2) * 0.5) * cellW;
                    const cy = r * cellH;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Feather body
                    ctx.beginPath();
                    ctx.ellipse(0, 0, cellW * 0.56, cellH * 0.72, 0, 0, Math.PI * 2);
                    ctx.fillStyle = (r + c) % 2 === 0 ? base : accent;
                    ctx.globalAlpha = 0.75;
                    ctx.fill();

                    // Feather highlight edge
                    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
                    ctx.lineWidth = 1.4;
                    ctx.stroke();

                    // Central quill & fine barbs
                    ctx.globalAlpha = 0.28;
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(0, -cellH * 0.55);
                    ctx.lineTo(0, cellH * 0.55);
                    ctx.stroke();

                    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
                    for (let b = -2; b <= 2; b++) {
                        const by = b * (cellH * 0.16);
                        ctx.beginPath();
                        ctx.moveTo(0, by);
                        ctx.lineTo(-cellW * 0.36, by + 4);
                        ctx.moveTo(0, by);
                        ctx.lineTo(cellW * 0.36, by + 4);
                        ctx.stroke();
                    }

                    ctx.restore();
                }
            }
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateScale(baseColor, edgeColor, magmaVeins) {
        const base = this._toHex(baseColor);
        const edge = this._toHex(edgeColor);
        const magma = !!magmaVeins;
        const key = 'scale_' + base + '_' + edge + '_' + (magma ? 'magma' : 'plain');
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Dark under-skin or glowing molten base
        ctx.fillStyle = magma ? '#ff4500' : edge;
        ctx.fillRect(0, 0, size, size);

        if (magma) {
            // Molten glow layer beneath scales
            const glowGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.75);
            glowGrad.addColorStop(0, '#ffdd55');
            glowGrad.addColorStop(0.5, '#ff6600');
            glowGrad.addColorStop(1, '#aa1100');
            ctx.fillStyle = glowGrad;
            ctx.fillRect(0, 0, size, size);
        }

        const cols = 8;
        const rows = 9;
        const w = size / cols;
        const h = size / rows;

        for (let r = -1; r <= rows; r++) {
            for (let c = -1; c <= cols; c++) {
                const cx = (c + (r % 2) * 0.5) * w;
                const cy = r * h;

                ctx.save();
                ctx.translate(cx, cy);

                // Pointed reptilian dragon scale shield shape
                ctx.beginPath();
                ctx.moveTo(0, -h * 0.65);
                ctx.quadraticCurveTo(w * 0.58, -h * 0.1, w * 0.44, h * 0.42);
                ctx.quadraticCurveTo(0, h * 0.85, 0, h * 0.88);
                ctx.quadraticCurveTo(0, h * 0.85, -w * 0.44, h * 0.42);
                ctx.quadraticCurveTo(-w * 0.58, -h * 0.1, 0, -h * 0.65);
                ctx.closePath();

                const scaleGrad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.85);
                if (magma) {
                    scaleGrad.addColorStop(0, '#14080a');
                    scaleGrad.addColorStop(0.55, base);
                    scaleGrad.addColorStop(1, edge);
                } else {
                    scaleGrad.addColorStop(0, edge);
                    scaleGrad.addColorStop(0.45, base);
                    scaleGrad.addColorStop(1, edge);
                }
                ctx.fillStyle = scaleGrad;
                ctx.fill();

                // Central scale ridge highlight
                ctx.strokeStyle = magma ? 'rgba(255, 130, 40, 0.35)' : 'rgba(255, 255, 255, 0.24)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -h * 0.35);
                ctx.lineTo(0, h * 0.62);
                ctx.stroke();

                // Scale outline / glowing magma seam
                if (magma) {
                    ctx.shadowColor = '#ff5500';
                    ctx.shadowBlur = 5;
                    ctx.strokeStyle = '#ffaa22';
                    ctx.lineWidth = 2.0;
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                } else {
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                }

                ctx.restore();
            }
        }

        if (magma) {
            // Extra jagged fiery cracks/veins coursing across the obsidian scales
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const veins = [
                [[0, 42], [48, 64], [92, 52], [148, 86], [204, 72], [256, 96]],
                [[0, 172], [58, 152], [116, 188], [178, 166], [228, 198], [256, 182]],
                [[118, 0], [104, 62], [134, 128], [112, 196], [132, 256]]
            ];
            for (let v = 0; v < veins.length; v++) {
                const pts = veins[v];
                ctx.beginPath();
                ctx.moveTo(pts[0][0], pts[0][1]);
                for (let p = 1; p < pts.length; p++) {
                    ctx.lineTo(pts[p][0], pts[p][1]);
                }
                ctx.strokeStyle = 'rgba(255, 70, 0, 0.75)';
                ctx.lineWidth = 5;
                ctx.stroke();

                ctx.strokeStyle = '#ffdd66';
                ctx.lineWidth = 1.8;
                ctx.stroke();
            }
            ctx.restore();
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateOrca() {
        const key = 'orca_skin';
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Glossy jet-black marine skin base
        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0, '#07090d');
        grad.addColorStop(0.45, '#11161f');
        grad.addColorStop(0.75, '#0b0e14');
        grad.addColorStop(1, '#05070a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // Faint smoky grey saddle-patch gradient
        const saddle = ctx.createRadialGradient(size * 0.5, size * 0.42, 8, size * 0.5, size * 0.42, size * 0.36);
        saddle.addColorStop(0, 'rgba(130, 148, 168, 0.26)');
        saddle.addColorStop(0.6, 'rgba(90, 108, 128, 0.10)');
        saddle.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = saddle;
        ctx.fillRect(0, 0, size, size);

        // Subtle organic marine sheen streaks
        ctx.strokeStyle = 'rgba(180, 215, 255, 0.055)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 18; i++) {
            const y = (i / 18) * size;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(size * 0.33, y - 6, size * 0.66, y + 6, size, y);
            ctx.stroke();
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateGlitch() {
        if (this._glitchTex) return this._glitchTex;

        const size = 128;
        this._glitchCanvas = this._makeCanvas(size);
        this._glitchCtx = this._glitchCanvas.getContext('2d');
        this._glitchTex = this._finalizeTex(this._glitchCanvas, true);
        this._glitchTex.magFilter = THREE.NearestFilter;
        this._glitchTex.minFilter = THREE.NearestFilter;
        this.cache['glitch'] = this._glitchTex;
        this.refreshGlitch();
        return this._glitchTex;
    },

    refreshGlitch() {
        if (!this._glitchCtx || !this._glitchTex) return;
        const ctx = this._glitchCtx;
        const size = this._glitchCanvas.width;
        const palette = ['#00ffff', '#ff00ff', '#ffff00', '#00ff66', '#ff0044', '#110022', '#ffffff', '#050510'];

        ctx.fillStyle = '#090014';
        ctx.fillRect(0, 0, size, size);

        // Pixel blocks
        const block = 16;
        for (let y = 0; y < size; y += block) {
            for (let x = 0; x < size; x += block) {
                ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
                ctx.fillRect(x, y, block, block);
            }
        }

        // Horizontal glitch tear bars
        for (let i = 0; i < 10; i++) {
            const y = Math.floor(Math.random() * size);
            const h = 2 + Math.floor(Math.random() * 6);
            ctx.fillStyle = palette[Math.floor(Math.random() * 6)];
            ctx.fillRect(0, y, size, h);
        }

        this._glitchTex.needsUpdate = true;
    },

    generateRainbow() {
        const key = 'rainbow';
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        const grad = ctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0.00, '#ff2a55');
        grad.addColorStop(0.17, '#ff8800');
        grad.addColorStop(0.33, '#ffee00');
        grad.addColorStop(0.50, '#22ee66');
        grad.addColorStop(0.67, '#00ccff');
        grad.addColorStop(0.83, '#6644ff');
        grad.addColorStop(1.00, '#ff22cc');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // Soft glossy diagonal shimmer bands
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        for (let i = -size; i < size * 2; i += 48) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + 16, 0);
            ctx.lineTo(i - 60, size);
            ctx.lineTo(i - 76, size);
            ctx.closePath();
            ctx.fill();
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateQuantum() {
        const key = 'quantum';
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Deep cosmic space background
        ctx.fillStyle = '#050214';
        ctx.fillRect(0, 0, size, size);

        // Swirling nebula clouds
        const clouds = [
            { x: 70, y: 80, r: 105, c1: 'rgba(0, 240, 255, 0.35)', c2: 'rgba(0, 40, 120, 0)' },
            { x: 185, y: 170, r: 115, c1: 'rgba(255, 0, 210, 0.34)', c2: 'rgba(60, 0, 90, 0)' },
            { x: 145, y: 65, r: 80, c1: 'rgba(120, 60, 255, 0.32)', c2: 'rgba(20, 0, 60, 0)' }
        ];
        for (let i = 0; i < clouds.length; i++) {
            const cl = clouds[i];
            const g = ctx.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.r);
            g.addColorStop(0, cl.c1);
            g.addColorStop(1, cl.c2);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
        }

        // Cyan, magenta, and crisp white stars
        const starColors = ['#ffffff', '#00ffff', '#ff66ff', '#aaf0ff'];
        for (let i = 0; i < 140; i++) {
            const sx = (i * 97 + 31) % size;
            const sy = (i * 53 + 17) % size;
            const sr = (i % 7 === 0) ? 2.2 : (i % 3 === 0 ? 1.3 : 0.8);
            ctx.fillStyle = starColors[i % starColors.length];
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateNeon() {
        const key = 'neon';
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Dark carbon weave base
        ctx.fillStyle = '#090b10';
        ctx.fillRect(0, 0, size, size);

        ctx.fillStyle = '#121620';
        const tile = 8;
        for (let y = 0; y < size; y += tile) {
            for (let x = 0; x < size; x += tile) {
                if (((x + y) / tile) % 2 === 0) {
                    ctx.fillRect(x, y, tile - 1, tile - 1);
                }
            }
        }

        // Glowing neon laser grid lines
        const step = 32;
        ctx.save();
        ctx.shadowColor = '#00f5ff';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 2;
        for (let i = 0; i <= size; i += step) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, size);
            ctx.stroke();
        }

        ctx.shadowColor = '#ff00cc';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ff00cc';
        for (let i = 0; i <= size; i += step) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(size, i);
            ctx.stroke();
        }
        ctx.restore();

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateGround(baseColor, accentColor) {
        const base = this._toHex(baseColor);
        const accent = this._toHex(accentColor);
        const key = 'ground_' + base + '_' + accent;
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = base;
        ctx.fillRect(0, 0, size, size);

        // Earthy mottled patches
        for (let i = 0; i < 45; i++) {
            const x = (i * 67 + 19) % size;
            const y = (i * 113 + 43) % size;
            const r = 10 + (i % 24);
            ctx.fillStyle = i % 2 === 0 ? accent : 'rgba(0,0,0,0.12)';
            ctx.globalAlpha = 0.24;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        // Rocky pebbles
        for (let i = 0; i < 95; i++) {
            const x = (i * 83 + 7) % size;
            const y = (i * 47 + 29) % size;
            const rx = 2.5 + (i % 5);
            const ry = 2 + ((i * 3) % 4);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, (i % 6) * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Subtle surface cracks
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 10; i++) {
            let cx = (i * 59 + 15) % size;
            let cy = (i * 91 + 23) % size;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
                cx += ((i * 17 + s * 29) % 31) - 15;
                cy += ((i * 23 + s * 19) % 31) - 15;
                ctx.lineTo(cx, cy);
            }
            ctx.stroke();
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    updateFireTexture() {
        if (!this._fireCanvas) {
            this._fireCanvas = this._makeCanvas(128);
            this._fireCtx = this._fireCanvas.getContext('2d');
            this.fireTex = this._finalizeTex(this._fireCanvas, true);
        }

        this._firePhase += 0.14;
        const p = this._firePhase;
        const ctx = this._fireCtx;
        const size = this._fireCanvas.width;

        // Roaring deep red-to-bright-yellow gradient base
        const bg = ctx.createLinearGradient(0, size, 0, 0);
        bg.addColorStop(0.0, '#fff7cc');
        bg.addColorStop(0.25, '#ffcc00');
        bg.addColorStop(0.55, '#ff5500');
        bg.addColorStop(0.85, '#aa0a00');
        bg.addColorStop(1.0, '#2a0000');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);

        // Swirling flame tongues
        for (let i = 0; i < 14; i++) {
            const x = ((i * 23 + Math.sin(p * 1.3 + i) * 18) % size + size) % size;
            const y = size - (((p * 26 + i * 19) % (size + 28)) - 14);
            const r = 10 + (i % 4) * 5;
            const g = ctx.createRadialGradient(x, y, 1, x, y, r);
            if (i % 3 === 0) {
                g.addColorStop(0, 'rgba(255, 255, 230, 0.95)');
                g.addColorStop(0.5, 'rgba(255, 190, 20, 0.65)');
                g.addColorStop(1, 'rgba(255, 60, 0, 0)');
            } else {
                g.addColorStop(0, 'rgba(255, 140, 0, 0.85)');
                g.addColorStop(0.6, 'rgba(220, 30, 0, 0.45)');
                g.addColorStop(1, 'rgba(80, 0, 0, 0)');
            }
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        this.fireTex.needsUpdate = true;
        return this.fireTex;
    },

    generateGlowSprite(colorHex) {
        const hex = this._toHex(colorHex !== undefined ? colorHex : '#ffaa33');
        const key = 'glow_' + hex;
        if (this.cache[key]) return this.cache[key];

        const size = 128;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');
        const half = size * 0.5;

        const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0.0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.22, this._hexToRgba(hex, 0.95));
        grad.addColorStop(0.58, this._hexToRgba(hex, 0.4));
        grad.addColorStop(1.0, this._hexToRgba(hex, 0));

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const tex = this._finalizeTex(canvas, false);
        this.cache[key] = tex;
        return tex;
    },

    generateBumpMap(type) {
        const bumpType = String(type || 'rock').toLowerCase();
        const key = 'bump_' + bumpType;
        if (this.cache[key]) return this.cache[key];

        const size = 256;
        const canvas = this._makeCanvas(size);
        const ctx = canvas.getContext('2d');

        // Deterministic pseudo-random generator for consistent procedural relief
        let seed = 1337;
        for (let i = 0; i < bumpType.length; i++) {
            seed = (seed * 31 + bumpType.charCodeAt(i)) & 0x7fffffff;
        }
        const rand = function () {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        if (bumpType === 'scale') {
            // Crisp overlapping diamond/hexagonal reptilian dragon scale heightmap
            ctx.fillStyle = '#0e0e0e';
            ctx.fillRect(0, 0, size, size);

            const cols = 8;
            const rows = 9;
            const w = size / cols;
            const h = size / rows;

            for (let r = -1; r <= rows; r++) {
                for (let c = -1; c <= cols; c++) {
                    const cx = (c + ((r & 1) ? 0.5 : 0)) * w;
                    const cy = r * h;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Overlapping hexagonal/diamond reptilian scale shield
                    ctx.beginPath();
                    ctx.moveTo(0, -h * 0.66);
                    ctx.lineTo(w * 0.48, -h * 0.14);
                    ctx.lineTo(w * 0.42, h * 0.42);
                    ctx.lineTo(0, h * 0.86);
                    ctx.lineTo(-w * 0.42, h * 0.42);
                    ctx.lineTo(-w * 0.48, -h * 0.14);
                    ctx.closePath();

                    // Raised center dome -> bevelled edges
                    const g = ctx.createRadialGradient(0, h * 0.06, w * 0.06, 0, h * 0.08, Math.max(w, h) * 0.72);
                    g.addColorStop(0.0, '#fafafa');
                    g.addColorStop(0.45, '#c8c8c8');
                    g.addColorStop(0.82, '#626262');
                    g.addColorStop(1.0, '#222222');
                    ctx.fillStyle = g;
                    ctx.fill();

                    // Central raised reptilian keel ridge
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(0, -h * 0.42);
                    ctx.lineTo(0, h * 0.64);
                    ctx.stroke();

                    // Deep dark recessed crevice border
                    ctx.strokeStyle = '#080808';
                    ctx.lineWidth = 2.0;
                    ctx.stroke();

                    ctx.restore();
                }
            }
        } else if (bumpType === 'feather') {
            // Fine directional overlapping feather barb heightmap
            ctx.fillStyle = '#242424';
            ctx.fillRect(0, 0, size, size);

            const rows = 12;
            const cols = 8;
            const cellW = size / cols;
            const cellH = size / rows;

            for (let r = -1; r <= rows; r++) {
                for (let c = -1; c <= cols; c++) {
                    const cx = (c + ((r & 1) ? 0.5 : 0)) * cellW;
                    const cy = r * cellH;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Layered feather vane silhouette
                    ctx.beginPath();
                    ctx.ellipse(0, 0, cellW * 0.54, cellH * 0.74, 0, 0, Math.PI * 2);
                    const fg = ctx.createLinearGradient(0, -cellH * 0.72, 0, cellH * 0.72);
                    fg.addColorStop(0.0, '#d8d8d8');
                    fg.addColorStop(0.45, '#b4b4b4');
                    fg.addColorStop(0.85, '#686868');
                    fg.addColorStop(1.0, '#2a2a2a');
                    ctx.fillStyle = fg;
                    ctx.fill();

                    // Recessed feather overlap edge
                    ctx.strokeStyle = 'rgba(12, 12, 12, 0.78)';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();

                    // Raised central rachis (quill)
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
                    ctx.lineWidth = 1.25;
                    ctx.beginPath();
                    ctx.moveTo(0, -cellH * 0.62);
                    ctx.lineTo(0, cellH * 0.62);
                    ctx.stroke();

                    // Fine directional barbs fanning outward and downward
                    for (let b = -4; b <= 4; b++) {
                        const by = b * (cellH * 0.13);
                        ctx.strokeStyle = (b & 1) === 0 ? 'rgba(245, 245, 245, 0.36)' : 'rgba(15, 15, 15, 0.42)';
                        ctx.lineWidth = 0.85;
                        ctx.beginPath();
                        ctx.moveTo(0, by);
                        ctx.lineTo(-cellW * 0.44, by + cellH * 0.22);
                        ctx.moveTo(0, by);
                        ctx.lineTo(cellW * 0.44, by + cellH * 0.22);
                        ctx.stroke();
                    }

                    ctx.restore();
                }
            }
        } else if (bumpType === 'fur') {
            // Soft directional layered fur strand heightmap
            ctx.fillStyle = '#262626';
            ctx.fillRect(0, 0, size, size);

            const drawWrappedStrand = function (x0, y0, len, bend, width, color) {
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.lineCap = 'round';
                for (let oy = -size; oy <= size; oy += size) {
                    const sy = y0 + oy;
                    if (sy + len < -10 || sy > size + 10) continue;
                    ctx.beginPath();
                    ctx.moveTo(x0, sy);
                    ctx.quadraticCurveTo(x0 + bend, sy + len * 0.5, x0 + bend * 0.6, sy + len);
                    ctx.stroke();
                }
            };

            // Deep undercoat shadow grooves
            for (let i = 0; i < 180; i++) {
                drawWrappedStrand(
                    rand() * size,
                    rand() * size,
                    18 + rand() * 26,
                    (rand() - 0.5) * 10,
                    2.4 + rand() * 1.8,
                    'rgba(14, 14, 14, 0.55)'
                );
            }
            // Mid-layer dense directional fur tufts
            for (let i = 0; i < 320; i++) {
                const v = Math.floor(110 + rand() * 85);
                drawWrappedStrand(
                    rand() * size,
                    rand() * size,
                    14 + rand() * 22,
                    (rand() - 0.5) * 9,
                    1.6 + rand() * 1.4,
                    'rgba(' + v + ',' + v + ',' + v + ',0.55)'
                );
            }
            // Bright fine top guard-hair highlights
            for (let i = 0; i < 240; i++) {
                const v = Math.floor(205 + rand() * 50);
                drawWrappedStrand(
                    rand() * size,
                    rand() * size,
                    10 + rand() * 18,
                    (rand() - 0.5) * 7,
                    0.9 + rand() * 0.8,
                    'rgba(' + v + ',' + v + ',' + v + ',0.48)'
                );
            }
        } else {
            // 'rock' or 'ground': multi-octave procedural craggy stone/pebble/crack heightmap
            const isGround = (bumpType === 'ground');
            ctx.fillStyle = '#787878';
            ctx.fillRect(0, 0, size, size);

            // Octave 1 & 2: broad undulating rock/terrain elevation patches (tiled cleanly)
            const drawWrappedBlob = function (cx, cy, r, innerCol, outerCol) {
                for (let ox = -size; ox <= size; ox += size) {
                    for (let oy = -size; oy <= size; oy += size) {
                        const x = cx + ox;
                        const y = cy + oy;
                        if (x + r < 0 || x - r > size || y + r < 0 || y - r > size) continue;
                        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
                        g.addColorStop(0, innerCol);
                        g.addColorStop(1, outerCol);
                        ctx.fillStyle = g;
                        ctx.beginPath();
                        ctx.arc(x, y, r, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            };

            for (let i = 0; i < 36; i++) {
                const bright = (i & 1) === 0;
                const r = 24 + rand() * 34;
                drawWrappedBlob(
                    rand() * size,
                    rand() * size,
                    r,
                    bright ? 'rgba(220,220,220,0.34)' : 'rgba(25,25,25,0.36)',
                    bright ? 'rgba(220,220,220,0)' : 'rgba(25,25,25,0)'
                );
            }

            // Octave 3: angular rock facets or rounded ground pebbles
            if (!isGround) {
                for (let i = 0; i < 42; i++) {
                    const cx = rand() * size;
                    const cy = rand() * size;
                    const rad = 10 + rand() * 18;
                    const sides = 4 + Math.floor(rand() * 3);
                    const shade = Math.floor(90 + rand() * 145);
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(rand() * Math.PI * 2);
                    ctx.beginPath();
                    for (let s = 0; s < sides; s++) {
                        const a = (s / sides) * Math.PI * 2;
                        const rr = rad * (0.72 + rand() * 0.45);
                        if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                    }
                    ctx.closePath();
                    ctx.fillStyle = 'rgba(' + shade + ',' + shade + ',' + shade + ',0.45)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(18,18,18,0.45)';
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                    ctx.restore();
                }
            } else {
                for (let i = 0; i < 110; i++) {
                    const cx = rand() * size;
                    const cy = rand() * size;
                    const rx = 3 + rand() * 6.5;
                    const ry = 2.5 + rand() * 5.2;
                    const rot = rand() * Math.PI;
                    const shade = Math.floor(155 + rand() * 90);
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(rot);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(' + shade + ',' + shade + ',' + shade + ',0.62)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(20,20,20,0.55)';
                    ctx.lineWidth = 1.1;
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // Octave 4: fine mineral grit speckles
            for (let i = 0; i < 420; i++) {
                const v = (i & 1) === 0 ? 235 : 30;
                ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.24)';
                ctx.fillRect(rand() * size, rand() * size, 1.5 + rand() * 2, 1.5 + rand() * 2);
            }

            // Craggy dark fracture cracks
            const crackCount = isGround ? 12 : 18;
            for (let i = 0; i < crackCount; i++) {
                let x = rand() * size;
                let y = rand() * size;
                ctx.strokeStyle = 'rgba(8, 8, 8, 0.72)';
                ctx.lineWidth = isGround ? 1.3 : 1.8;
                ctx.beginPath();
                ctx.moveTo(x, y);
                for (let s = 0; s < 5; s++) {
                    x += (rand() - 0.5) * 38;
                    y += (rand() - 0.5) * 38;
                    ctx.lineTo(x, y);
                }
                ctx.stroke();

                // Subtle bright ridge lip along crack edge
                ctx.strokeStyle = 'rgba(240, 240, 240, 0.22)';
                ctx.lineWidth = 0.8;
                ctx.stroke();
            }
        }

        const tex = this._finalizeTex(canvas, true);
        this.cache[key] = tex;
        return tex;
    },

    generateEnvMap(renderer, topHex, midHex, botHex) {
        const top = this._toHex(topHex !== undefined ? topHex : 0x0f172a);
        const mid = this._toHex(midHex !== undefined ? midHex : 0x60a5fa);
        const bot = this._toHex(botHex !== undefined ? botHex : 0x111827);
        const key = 'env_' + top + '_' + mid + '_' + bot;
        if (this.cache[key]) return this.cache[key];

        const w = 512;
        const h = 256;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        // Rich vertical studio-sky to horizon to ground gradient
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.00, top);
        grad.addColorStop(0.36, top);
        grad.addColorStop(0.49, mid);
        grad.addColorStop(0.54, this._hexToRgba(mid, 0.72));
        grad.addColorStop(0.64, bot);
        grad.addColorStop(1.00, bot);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Luminous horizon reflection strip for jewel/metal specular wrap
        const horizonBand = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.56);
        horizonBand.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
        horizonBand.addColorStop(0.5, 'rgba(255, 255, 255, 0.28)');
        horizonBand.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = horizonBand;
        ctx.fillRect(0, h * 0.42, w, h * 0.14);

        // Soft glowing sun / key-light specular hotspot
        const sunX = w * 0.28;
        const sunY = h * 0.25;
        const sunHalo = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, w * 0.18);
        sunHalo.addColorStop(0.00, 'rgba(255, 252, 240, 1.0)');
        sunHalo.addColorStop(0.14, 'rgba(255, 244, 214, 0.92)');
        sunHalo.addColorStop(0.40, 'rgba(255, 226, 175, 0.32)');
        sunHalo.addColorStop(1.00, 'rgba(255, 220, 160, 0.0)');
        ctx.fillStyle = sunHalo;
        ctx.fillRect(0, 0, w, h);

        // Subtle cool fill reflection band / studio rim light on opposite azimuth
        const fillX = w * 0.76;
        const fillY = h * 0.34;
        const fillGrad = ctx.createRadialGradient(fillX, fillY, 4, fillX, fillY, w * 0.22);
        fillGrad.addColorStop(0.00, 'rgba(210, 240, 255, 0.62)');
        fillGrad.addColorStop(0.35, 'rgba(145, 210, 255, 0.24)');
        fillGrad.addColorStop(1.00, 'rgba(120, 195, 255, 0.0)');
        ctx.fillStyle = fillGrad;
        ctx.fillRect(0, 0, w, h);

        // Secondary soft overhead studio reflection highlight
        const topRim = ctx.createRadialGradient(w * 0.52, h * 0.12, 4, w * 0.52, h * 0.12, w * 0.26);
        topRim.addColorStop(0.0, 'rgba(255, 255, 255, 0.22)');
        topRim.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = topRim;
        ctx.fillRect(0, 0, w, h);

        const srcTex = new THREE.CanvasTexture(canvas);
        srcTex.mapping = THREE.EquirectangularReflectionMapping;
        if (THREE.sRGBEncoding !== undefined) {
            srcTex.encoding = THREE.sRGBEncoding;
        }
        srcTex.needsUpdate = true;

        if (renderer && typeof THREE.PMREMGenerator === 'function') {
            try {
                const pmrem = new THREE.PMREMGenerator(renderer);
                pmrem.compileEquirectangularShader();
                const envRT = pmrem.fromEquirectangular(srcTex);
                const envTex = envRT.texture;
                srcTex.dispose();
                pmrem.dispose();
                this.cache[key] = envTex;
                return envTex;
            } catch (e) {
                // Fallback to raw equirectangular texture if PMREM fails
            }
        }

        this.cache[key] = srcTex;
        return srcTex;
    }
};
