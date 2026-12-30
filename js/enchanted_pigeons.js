// --- ENCHANTED PIGEONS & CHINESE LUNG DRAGON 3D MODEL BUILDER ---
// Classic JS (no ES module import/export) using global THREE, texGen, and pigeonBuilder

const enchantedBuilder = {
    builders: {},
    _texCache: {},

    register: function(id, fn) {
        this.builders[id] = fn;
    },

    has: function(id) {
        return !!this.builders[id];
    },

    create: function(id) {
        const pigeonGroup = new THREE.Group();
        pigeonGroup.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };
        const fn = this.builders[id];
        if (fn) {
            const res = fn(pigeonGroup, this);
            if (res && res !== pigeonGroup && res.isObject3D) {
                return res;
            }
        }
        return pigeonGroup;
    },

    // --- PROCEDURAL TEXTURE HELPERS (CACHED) ---
    _getBump: function(kind) {
        return (typeof texGen !== 'undefined' && texGen.generateBumpMap) ? texGen.generateBumpMap(kind) : null;
    },

    _getCachedTex: function(key, drawFn) {
        if (this._texCache[key]) return this._texCache[key];
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        drawFn(ctx, 256);
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        this._texCache[key] = tex;
        return tex;
    },

    _texWatermelon: function() {
        return this._getCachedTex('watermelon', function(ctx, s) {
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(0, 0, s, s);
            const stripes = 8;
            const sw = s / stripes;
            for (let i = 0; i < stripes; i++) {
                const cx = (i + 0.5) * sw;
                ctx.fillStyle = '#14532d';
                ctx.beginPath();
                ctx.moveTo(cx - sw * 0.24, 0);
                for (let y = 0; y <= s; y += 16) {
                    const jag = Math.sin(y * 0.14 + i) * 5;
                    ctx.lineTo(cx - sw * 0.22 + jag, y);
                }
                for (let y = s; y >= 0; y -= 16) {
                    const jag = Math.cos(y * 0.14 + i) * 5;
                    ctx.lineTo(cx + sw * 0.22 + jag, y);
                }
                ctx.closePath();
                ctx.fill();
            }
        });
    },

    _texCookie: function() {
        return this._getCachedTex('cookie', function(ctx, s) {
            const g = ctx.createRadialGradient(s * 0.5, s * 0.5, 16, s * 0.5, s * 0.5, s * 0.7);
            g.addColorStop(0, '#d99b52');
            g.addColorStop(0.7, '#c27d38');
            g.addColorStop(1, '#9a5b22');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, s, s);
            for (let i = 0; i < 240; i++) {
                const x = (i * 73) % s;
                const y = (i * 41 + Math.floor(i / 6) * 19) % s;
                ctx.fillStyle = (i % 2 === 0) ? 'rgba(92,48,14,0.22)' : 'rgba(255,224,178,0.18)';
                ctx.beginPath();
                ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
                ctx.fill();
            }
        });
    },

    _texSnowOwl: function() {
        return this._getCachedTex('snow_owl', function(ctx, s) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, s, s);
            for (let r = 0; r < 14; r++) {
                for (let c = 0; c < 10; c++) {
                    if ((r * 7 + c * 3) % 4 === 0) {
                        const x = c * (s / 10) + ((r % 2) * 12);
                        const y = r * (s / 14);
                        ctx.fillStyle = 'rgba(51, 65, 85, 0.42)';
                        ctx.beginPath();
                        ctx.ellipse(x, y, 6, 2.2, 0, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        });
    },

    _texTabby: function() {
        return this._getCachedTex('warrior_tabby', function(ctx, s) {
            const g = ctx.createLinearGradient(0, 0, 0, s);
            g.addColorStop(0, '#ea580c');
            g.addColorStop(0.5, '#f97316');
            g.addColorStop(1, '#c2410c');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, s, s);
            ctx.strokeStyle = 'rgba(124, 45, 18, 0.65)';
            ctx.lineWidth = 9;
            for (let i = 0; i < 8; i++) {
                const y = i * (s / 8) + 12;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.bezierCurveTo(s * 0.3, y + 10, s * 0.7, y - 10, s, y);
                ctx.stroke();
            }
        });
    },

    // --- SHARED ANATOMY HELPERS ---
    _makeBone: function(p1, p2, r1, r2, mat) {
        if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.makeBoneSegment) {
            return pigeonBuilder.makeBoneSegment(p1, p2, r1, r2, mat);
        }
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const len = Math.max(0.001, dir.length());
        const geo = new THREE.CylinderGeometry(r2, r1, len, 10);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        mesh.castShadow = true;
        return mesh;
    },

    _addSparkleEye: function(parent, x, y, z, radius, irisColor, emissive) {
        const irisMat = new THREE.MeshStandardMaterial({
            color: irisColor !== undefined ? irisColor : 0x09090b,
            roughness: 0.08,
            metalness: 0.6,
            emissive: emissive ? irisColor : 0x000000,
            emissiveIntensity: emissive ? 0.85 : 0
        });
        const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 14), irisMat);
        eye.position.set(x, y, z);
        parent.add(eye);
        const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const catchLight = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.32, 8, 8), catchMat);
        catchLight.position.set(x * 0.06 + (x >= 0 ? radius * 0.25 : -radius * 0.25), y + radius * 0.28, z + radius * 0.72);
        parent.add(catchLight);
        return eye;
    },

    _addBirdFeet: function(group, footMat, legHeight, spreadX) {
        const h = legHeight || 0.24;
        const sx = spreadX || 0.15;
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h, 8), footMat);
            leg.position.set(s * sx, h * 0.5 + 0.02, 0.04);
            leg.castShadow = true;
            group.add(leg);
            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.14), footMat);
                toe.position.set(s * sx + t * 0.035, 0.015, 0.10);
                toe.rotation.y = t * 0.35;
                group.add(toe);
            }
            const backToe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.09), footMat);
            backToe.position.set(s * sx, 0.015, -0.02);
            group.add(backToe);
        }
    },

    _createStandardPigeonBody: function(group, opts) {
        const bodyMat = opts.bodyMat;
        const headMat = opts.headMat || bodyMat;
        const wingMat = opts.wingMat || bodyMat;
        const tailMat = opts.tailMat || wingMat;
        const beakMat = opts.beakMat || new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
        const footMat = opts.footMat || new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
        const eyeColor = opts.eyeColor !== undefined ? opts.eyeColor : 0x09090b;
        const eyeEmissive = !!opts.eyeEmissive;

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), bodyMat);
        body.scale.set(0.92, 0.96, 1.18);
        body.position.set(0, 0.56, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.05, 0.24);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), headMat);
        head.castShadow = true;
        headGroup.add(head);

        this._addSparkleEye(headGroup, 0.14, 0.05, 0.22, 0.052, eyeColor, eyeEmissive);
        this._addSparkleEye(headGroup, -0.14, 0.05, 0.22, 0.052, eyeColor, eyeEmissive);

        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 14), beakMat);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, -0.02, 0.31);
        beak.castShadow = true;
        headGroup.add(beak);
        group.add(headGroup);

        if (!opts.skipWings) {
            const wingGeo = new THREE.SphereGeometry(0.32, 16, 14);
            wingGeo.scale(0.32, 0.85, 1.35);

            const wingL = new THREE.Group();
            wingL.position.set(0.40, 0.62, -0.02);
            const wLMesh = new THREE.Mesh(wingGeo, wingMat);
            wLMesh.position.set(0.04, -0.04, -0.04);
            wLMesh.castShadow = true;
            wingL.add(wLMesh);
            group.add(wingL);

            const wingR = new THREE.Group();
            wingR.position.set(-0.40, 0.62, -0.02);
            const wRMesh = new THREE.Mesh(wingGeo, wingMat);
            wRMesh.position.set(-0.04, -0.04, -0.04);
            wRMesh.castShadow = true;
            wingR.add(wRMesh);
            group.add(wingR);

            group.userData.wingL = wingL;
            group.userData.wingR = wingR;
        }

        if (!opts.skipTail) {
            const tailGroup = new THREE.Group();
            tailGroup.position.set(0, 0.50, -0.46);
            const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.48, 12), tailMat);
            tailMesh.scale.set(1.2, 1.0, 0.35);
            tailMesh.rotation.x = -Math.PI * 0.42;
            tailMesh.position.set(0, 0.02, -0.18);
            tailMesh.castShadow = true;
            tailGroup.add(tailMesh);
            group.add(tailGroup);
            group.userData.tail = tailGroup;
        }

        if (!opts.skipFeet) {
            this._addBirdFeet(group, footMat, 0.24, 0.15);
        }

        return { body: body, headGroup: headGroup };
    },

    // =========================================================================
    // 1. SHARED HELPER: CHINESE / EASTERN LUNG DRAGON
    // Reused cleanly by js/enchanted_ultimates.js (Zeus, Lava, River God, Frost)
    // =========================================================================
    createChineseDragon: function(opts) {
        opts = opts || {};
        const group = new THREE.Group();
        group.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        const scaleBase = opts.scaleBase || '#dc2626';
        const scaleEdge = opts.scaleEdge || '#7f1d1d';
        const bellyColor = opts.bellyColor !== undefined ? opts.bellyColor : 0xfde68a;
        const maneColor = opts.maneColor !== undefined ? opts.maneColor : 0xf59e0b;
        const hornColor = opts.hornColor !== undefined ? opts.hornColor : 0xfbbf24;
        const eyeColor = opts.eyeColor !== undefined ? opts.eyeColor : 0xfef08a;
        const emissive = opts.emissive !== undefined ? opts.emissive : 0x000000;
        const emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.18;
        const isMagma = !!opts.magma;
        const overallScale = opts.scale || 1.0;

        const scaleTex = texGen.generateScale(scaleBase, scaleEdge, isMagma);
        const scaleBump = this._getBump('scale');
        const matScale = new THREE.MeshStandardMaterial({
            map: scaleTex,
            bumpMap: scaleBump,
            bumpScale: 0.055,
            envMapIntensity: 1.55,
            roughness: isMagma ? 0.36 : 0.40,
            metalness: isMagma ? 0.42 : 0.46,
            emissive: emissive,
            emissiveIntensity: emissiveIntensity
        });
        const matBelly = new THREE.MeshStandardMaterial({
            color: bellyColor,
            roughness: 0.24,
            metalness: 0.48,
            envMapIntensity: 1.45,
            emissive: emissive,
            emissiveIntensity: emissiveIntensity * 0.42
        });
        const matMane = new THREE.MeshStandardMaterial({
            color: maneColor,
            roughness: 0.44,
            metalness: 0.24,
            envMapIntensity: 1.35,
            emissive: maneColor,
            emissiveIntensity: isMagma ? 0.62 : 0.32
        });
        const matSilkFin = new THREE.MeshStandardMaterial({
            color: maneColor,
            emissive: maneColor,
            emissiveIntensity: isMagma ? 0.78 : 0.48,
            roughness: 0.18,
            metalness: 0.28,
            envMapIntensity: 1.6,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide
        });
        const matHorn = new THREE.MeshStandardMaterial({
            color: hornColor,
            roughness: 0.16,
            metalness: 0.82,
            envMapIntensity: 1.75,
            emissive: hornColor,
            emissiveIntensity: 0.24
        });
        const matEye = new THREE.MeshStandardMaterial({
            color: eyeColor,
            emissive: eyeColor,
            emissiveIntensity: 1.55,
            roughness: 0.06,
            metalness: 0.22,
            envMapIntensity: 1.8
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.14,
            envMapIntensity: 2.4,
            transparent: true,
            opacity: 0.36,
            depthWrite: false
        });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x05050a });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matClaw = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            roughness: 0.22,
            metalness: 0.48,
            envMapIntensity: 1.4
        });

        // --- 14 ARTICULATED S-CURVED SERPENTINE BODY SEGMENTS ---
        const segCount = 14;
        const spinePoints = [];
        for (let i = 0; i < segCount; i++) {
            const t = i / (segCount - 1); // 0 = neck/chest front, 1 = rear tail base
            const z = 0.85 - t * 2.55;
            const x = Math.sin(t * Math.PI * 2.1) * 0.34;
            const y = 1.48 - t * 0.55 + Math.cos(t * Math.PI * 2.2) * 0.26;
            spinePoints.push(new THREE.Vector3(x, y, z));
        }

        const segGeo = new THREE.SphereGeometry(1, 18, 14);
        const bellyGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.45, 14);
        const spineManeGeo = new THREE.ConeGeometry(0.085, 0.34, 8);

        // Sculpted curved silk-like dorsal fin ribbon geometry shared across spine segments
        const finRibbonShape = new THREE.Shape();
        finRibbonShape.moveTo(0, 0);
        finRibbonShape.quadraticCurveTo(0.06, 0.18, 0.24, 0.30);
        finRibbonShape.quadraticCurveTo(0.38, 0.36, 0.46, 0.22);
        finRibbonShape.quadraticCurveTo(0.30, 0.16, 0.22, 0.02);
        finRibbonShape.closePath();
        const finRibbonGeo = new THREE.ExtrudeGeometry(finRibbonShape, {
            depth: 0.012,
            bevelEnabled: false,
            curveSegments: 10
        });
        finRibbonGeo.translate(0, 0, -0.006);

        for (let i = 0; i < segCount; i++) {
            const t = i / (segCount - 1);
            const pt = spinePoints[i];
            const nextPt = spinePoints[Math.min(segCount - 1, i + 1)];
            const prevPt = spinePoints[Math.max(0, i - 1)];
            const tangent = new THREE.Vector3().subVectors(prevPt, nextPt).normalize();

            // Muscular chest tapering gracefully to sinuous tail
            const r = 0.27 * (1.0 - t * 0.56) + Math.sin(t * Math.PI) * 0.06;

            const segGroup = new THREE.Group();
            segGroup.position.copy(pt);
            const lookTarget = pt.clone().add(tangent);
            segGroup.lookAt(lookTarget);

            // Scaled overlapping body segment
            const segMesh = new THREE.Mesh(segGeo, matScale);
            segMesh.scale.set(r * 1.02, r * 0.96, r * 1.45);
            segMesh.castShadow = true;
            segMesh.receiveShadow = true;
            segGroup.add(segMesh);

            // Gleaming ventral belly plate
            const belly = new THREE.Mesh(bellyGeo, matBelly);
            belly.rotation.x = Math.PI / 2;
            belly.scale.set(r * 0.78, r * 0.85, r * 0.52);
            belly.position.set(0, -r * 0.62, 0);
            segGroup.add(belly);

            // Flowing dorsal ridge mane along the spine
            const mane = new THREE.Mesh(spineManeGeo, matMane);
            const mScale = 1.05 - t * 0.42;
            mane.scale.set(mScale, mScale * 1.15, mScale * 1.4);
            mane.position.set(0, r * 0.95, -0.04);
            mane.rotation.x = -0.68;
            mane.castShadow = true;
            segGroup.add(mane);

            // Layered translucent silk-like dorsal fin ribbons sweeping backward along the spine
            const silkFin = new THREE.Mesh(finRibbonGeo, matSilkFin);
            const fScale = (1.12 - t * 0.48) * (0.92 + Math.sin(i * 0.9) * 0.14);
            silkFin.scale.set(fScale, fScale, 1.0);
            silkFin.rotation.y = Math.PI / 2;
            silkFin.position.set(0, r * 0.82, 0.02);
            segGroup.add(silkFin);

            // Delicate twin flanking silk fin accents on upper/mid segments
            if (i < segCount - 2) {
                for (let fs = -1; fs <= 1; fs += 2) {
                    const sideRibbon = new THREE.Mesh(finRibbonGeo, matSilkFin);
                    sideRibbon.scale.set(fScale * 0.65, fScale * 0.62, 0.8);
                    sideRibbon.rotation.y = Math.PI / 2 + fs * 0.22;
                    sideRibbon.rotation.z = fs * 0.32;
                    sideRibbon.position.set(fs * r * 0.28, r * 0.74, -0.02);
                    segGroup.add(sideRibbon);
                }
            }

            group.add(segGroup);
        }

        // --- NOBLE SCULPTED CHINESE DRAGON HEAD ---
        const headGroup = new THREE.Group();
        const frontPt = spinePoints[0];
        headGroup.position.set(frontPt.x, frontPt.y + 0.16, frontPt.z + 0.22);

        // Cranium
        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), matScale);
        cranium.scale.set(0.95, 0.88, 1.15);
        cranium.castShadow = true;
        headGroup.add(cranium);

        // Elongated noble dragon muzzle
        const upperMuzzle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.46), matScale);
        upperMuzzle.position.set(0, 0.01, 0.34);
        upperMuzzle.castShadow = true;
        headGroup.add(upperMuzzle);

        // Rounded snout tip with flared nostrils
        const snoutTip = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), matScale);
        snoutTip.scale.set(1.12, 0.78, 0.85);
        snoutTip.position.set(0, 0.02, 0.56);
        headGroup.add(snoutTip);

        for (let s = -1; s <= 1; s += 2) {
            const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), matScale);
            nostril.position.set(s * 0.10, 0.08, 0.52);
            headGroup.add(nostril);
        }

        // Lower jaw slightly parted with ivory fangs
        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.40), matBelly);
        lowerJaw.position.set(0, -0.12, 0.30);
        lowerJaw.rotation.x = 0.14;
        headGroup.add(lowerJaw);

        for (let s = -1; s <= 1; s += 2) {
            const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 8), matClaw);
            fang.rotation.x = Math.PI;
            fang.position.set(s * 0.085, -0.07, 0.48);
            headGroup.add(fang);
        }

        // Mouth anchor for breath attacks
        const mouthAnchor = new THREE.Object3D();
        mouthAnchor.position.set(0, -0.04, 0.62);
        headGroup.add(mouthAnchor);
        group.userData.mouthAnchor = mouthAnchor;

        // Fierce glowing eyes with glossy corneal domes + sculpted brow ridges
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), matEye);
            eye.position.set(s * 0.18, 0.10, 0.18);
            headGroup.add(eye);

            const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.072, 0.024), matPupil);
            pupil.position.set(s * 0.032, 0, 0.044);
            eye.add(pupil);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), matCornea);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), matCatch);
            catchLight.position.set(s * 0.032, 0.024, 0.048);
            eye.add(catchLight);

            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.22), matMane);
            brow.position.set(s * 0.19, 0.17, 0.16);
            brow.rotation.z = s * -0.25;
            brow.rotation.y = s * 0.18;
            headGroup.add(brow);
        }

        // Two long flowing curved Chinese dragon whiskers with ornate metallic golden/crystal spiral curls
        for (let s = -1; s <= 1; s += 2) {
            const wCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * 0.14, -0.01, 0.50),
                new THREE.Vector3(s * 0.38, 0.06, 0.42),
                new THREE.Vector3(s * 0.56, -0.05, 0.16),
                new THREE.Vector3(s * 0.68, 0.10, -0.14),
                new THREE.Vector3(s * 0.78, 0.04, -0.38),
                new THREE.Vector3(s * 0.72, 0.16, -0.46),
                new THREE.Vector3(s * 0.64, 0.11, -0.36)
            ]);
            const whiskerGeo = new THREE.TubeGeometry(wCurve, 26, 0.015, 7, false);
            const whisker = new THREE.Mesh(whiskerGeo, matHorn);
            headGroup.add(whisker);

            // Delicate pearl/crystal bead at the curled whisker tip
            const tipBead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), matEye);
            tipBead.position.set(s * 0.64, 0.11, -0.36);
            headGroup.add(tipBead);

            // Secondary delicate curled cheek whisker tendril
            const curlCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * 0.13, -0.05, 0.44),
                new THREE.Vector3(s * 0.30, -0.12, 0.34),
                new THREE.Vector3(s * 0.38, -0.20, 0.18),
                new THREE.Vector3(s * 0.32, -0.16, 0.10),
                new THREE.Vector3(s * 0.28, -0.21, 0.16)
            ]);
            const curlMesh = new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 18, 0.010, 6, false), matHorn);
            headGroup.add(curlMesh);
        }

        // Branched deer-like golden/crystal antlers
        for (let s = -1; s <= 1; s += 2) {
            const aBase = new THREE.Vector3(s * 0.12, 0.20, -0.02);
            const aMid = new THREE.Vector3(s * 0.24, 0.44, -0.24);
            const aTip = new THREE.Vector3(s * 0.34, 0.66, -0.48);
            const tine1 = new THREE.Vector3(s * 0.36, 0.56, -0.12);
            const tine2 = new THREE.Vector3(s * 0.16, 0.62, -0.34);

            headGroup.add(this._makeBone(aBase, aMid, 0.034, 0.024, matHorn));
            headGroup.add(this._makeBone(aMid, aTip, 0.024, 0.010, matHorn));
            headGroup.add(this._makeBone(aMid, tine1, 0.018, 0.008, matHorn));
            headGroup.add(this._makeBone(aMid, tine2, 0.018, 0.008, matHorn));
        }

        // Flowing cheek mane & imperial beard tufts
        for (let i = 0; i < 6; i++) {
            const ang = (i / 5 - 0.5) * Math.PI * 1.15;
            const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 8), matMane);
            tuft.position.set(Math.sin(ang) * 0.24, -0.06 + Math.cos(ang) * 0.14, -0.14);
            tuft.rotation.x = -Math.PI * 0.42;
            tuft.rotation.z = -ang * 0.5;
            headGroup.add(tuft);
        }
        const beard = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 8), matMane);
        beard.position.set(0, -0.24, 0.28);
        beard.rotation.x = Math.PI + 0.35;
        headGroup.add(beard);

        group.add(headGroup);

        // --- LUMINOUS FLOATING CELESTIAL DRAGON PEARL ---
        const pearlGroup = new THREE.Group();
        pearlGroup.position.set(frontPt.x, frontPt.y + 0.02, frontPt.z + 1.08);

        const matPearlCore = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: eyeColor,
            emissiveIntensity: 2.2,
            roughness: 0.04,
            metalness: 0.18,
            envMapIntensity: 2.2
        });
        const matPearlAura = new THREE.MeshBasicMaterial({
            color: eyeColor,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const pearlOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 22, 18), matPearlCore);
        pearlGroup.add(pearlOrb);

        const pearlShell = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), matCornea);
        pearlGroup.add(pearlShell);

        const pearlAura = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), matPearlAura);
        pearlGroup.add(pearlAura);

        const pearlRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 10, 32), matHorn);
        pearlRing1.rotation.x = Math.PI / 2 - 0.35;
        pearlRing1.rotation.y = 0.25;
        pearlGroup.add(pearlRing1);

        const pearlRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.008, 8, 28), matSilkFin);
        pearlRing2.rotation.x = Math.PI / 2 + 0.45;
        pearlRing2.rotation.y = -0.35;
        pearlGroup.add(pearlRing2);

        group.add(pearlGroup);
        group.userData.dragonPearl = pearlGroup;

        // --- 4 SHORT MUSCULAR DRAGON LEGS WITH 4-TOED CLAWS ---
        const legAnchors = [
            { segIdx: 3, side: 1, front: true },
            { segIdx: 3, side: -1, front: true },
            { segIdx: 9, side: 1, front: false },
            { segIdx: 9, side: -1, front: false }
        ];
        for (let i = 0; i < legAnchors.length; i++) {
            const la = legAnchors[i];
            const anchor = spinePoints[la.segIdx];
            const s = la.side;

            const hip = new THREE.Vector3(anchor.x + s * 0.16, anchor.y - 0.06, anchor.z);
            const elbow = new THREE.Vector3(anchor.x + s * 0.36, anchor.y - 0.28, anchor.z - 0.08);
            const wrist = new THREE.Vector3(anchor.x + s * 0.32, anchor.y - 0.48, anchor.z + 0.14);

            group.add(this._makeBone(hip, elbow, 0.085, 0.065, matScale));
            group.add(this._makeBone(elbow, wrist, 0.062, 0.048, matScale));

            // Flowing elbow flame/hair tuft
            const elbowTuft = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 7), matMane);
            elbowTuft.position.copy(elbow).add(new THREE.Vector3(s * 0.04, -0.02, -0.08));
            elbowTuft.rotation.x = -Math.PI * 0.45;
            group.add(elbowTuft);

            // 4 gripping dragon claws
            const palm = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matScale);
            palm.position.copy(wrist);
            group.add(palm);

            for (let c = 0; c < 4; c++) {
                const spread = (c - 1.5) * 0.38;
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.12, 7), matClaw);
                claw.position.set(
                    wrist.x + Math.sin(spread) * 0.06,
                    wrist.y - 0.05,
                    wrist.z + Math.cos(spread) * 0.06
                );
                claw.rotation.x = Math.PI * 0.65;
                claw.rotation.z = -spread * 0.5;
                group.add(claw);
            }
        }

        // --- FLUFFY TAIL PLUME ---
        const tailBase = spinePoints[segCount - 1];
        const tailGroup = new THREE.Group();
        tailGroup.position.copy(tailBase);
        for (let i = 0; i < 7; i++) {
            const a = (i / 6 - 0.5) * 1.1;
            const plume = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.52, 8), matMane);
            plume.position.set(Math.sin(a) * 0.12, Math.cos(a) * 0.08, -0.22 - (i % 2) * 0.08);
            plume.rotation.x = -Math.PI * 0.52 + (i % 3 - 1) * 0.16;
            plume.rotation.z = -a * 0.6;
            plume.castShadow = true;
            tailGroup.add(plume);
        }
        group.add(tailGroup);
        group.userData.tail = tailGroup;
        group.userData.isDragonTail = true;

        if (opts.lightColor) {
            const light = new THREE.PointLight(opts.lightColor, 2.2, 8);
            light.position.set(0, 1.4, 0.5);
            group.add(light);
        }

        if (overallScale !== 1.0) {
            group.scale.setScalar(overallScale);
        }

        return group;
    }
};

// =============================================================================
// 2. REGISTER ALL 23 ENCHANTED MODELS (COMMON, RARE, MYTHIC, LEGENDARY)
// =============================================================================

// --- ENCHANTED COMMON (5) ---

// 1. Fairy Pigeon
enchantedBuilder.register('e_fairy', function(group, b) {
    const texFairy = texGen.generateFeather('#f9a8d4', '#c084fc');
    const matBody = new THREE.MeshStandardMaterial({
        map: texFairy, roughness: 0.45, metalness: 0.15, emissive: 0xec4899, emissiveIntensity: 0.14
    });
    const matWing = new THREE.MeshStandardMaterial({
        color: 0xf5d0fe, emissive: 0xe879f9, emissiveIntensity: 0.35,
        transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide
    });
    const matGold = new THREE.MeshStandardMaterial({
        color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.8
    });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matBody,
        beakMat: matGold,
        footMat: new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }),
        eyeColor: 0x4c1d95,
        skipWings: true
    });

    // Iridescent butterfly/fairy wings (double-lobed ExtrudeGeometry)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(0.25, 0.48, 0.82, 0.62, 0.86, 0.22);
    wingShape.bezierCurveTo(0.88, 0.02, 0.56, -0.04, 0.44, -0.08);
    wingShape.bezierCurveTo(0.68, -0.22, 0.64, -0.52, 0.32, -0.46);
    wingShape.bezierCurveTo(0.14, -0.40, 0.04, -0.18, 0, 0);

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.016, bevelEnabled: false, curveSegments: 14 });
    wingGeo.translate(0, 0, -0.008);

    const wingL = new THREE.Group();
    wingL.position.set(0.32, 0.68, -0.06);
    const wLMesh = new THREE.Mesh(wingGeo, matWing);
    wLMesh.rotation.y = 0.45;
    wingL.add(wLMesh);
    group.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(-0.32, 0.68, -0.06);
    const wRMesh = new THREE.Mesh(wingGeo, matWing);
    wRMesh.rotation.y = Math.PI - 0.45;
    wingR.add(wRMesh);
    group.add(wingR);

    group.userData.wingL = wingL;
    group.userData.wingR = wingR;
    group.userData.isAngelWing = true;

    // Glowing star halo above head
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 10, 24), matGold);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.42, 0);
    parts.headGroup.add(halo);

    // Floating pastel sparkles
    const sparkColors = [0xfef08a, 0xf9a8d4, 0xa5f3fc, 0xd8b4fe];
    for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.055, 0),
            new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length] })
        );
        sp.position.set(Math.cos(ang) * 0.62, 0.65 + (i % 3) * 0.28, Math.sin(ang) * 0.55);
        group.add(sp);
    }
});

// 2. Cookie Pigeon
enchantedBuilder.register('e_cookie', function(group, b) {
    const matCookie = new THREE.MeshStandardMaterial({
        map: b._texCookie(), roughness: 0.88, metalness: 0.04
    });
    const matChip = new THREE.MeshStandardMaterial({
        color: 0x2c1608, roughness: 0.22, metalness: 0.12
    });
    const matBeak = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matCookie,
        beakMat: matBeak,
        footMat: matBeak
    });

    // Glossy chocolate chip chunks studded all over body & head
    const bodyChips = [
        [0.32, 0.72, 0.24], [-0.30, 0.66, 0.28], [0.16, 0.42, 0.42], [-0.18, 0.80, 0.24],
        [0.38, 0.52, -0.14], [-0.36, 0.56, -0.18], [0.12, 0.84, -0.26], [-0.14, 0.44, -0.40],
        [0.24, 0.64, -0.34], [-0.26, 0.74, -0.24], [0.0, 0.62, 0.50], [0.0, 0.90, -0.05]
    ];
    const chipGeo = new THREE.DodecahedronGeometry(0.068, 0);
    for (let i = 0; i < bodyChips.length; i++) {
        const c = new THREE.Mesh(chipGeo, matChip);
        c.position.set(bodyChips[i][0], bodyChips[i][1], bodyChips[i][2]);
        c.scale.set(1.0, 0.65, 1.0);
        c.rotation.set(i * 0.7, i * 1.1, i * 0.4);
        group.add(c);
    }

    const headChips = [
        [0.14, 0.20, 0.08], [-0.16, 0.18, 0.05], [0.02, 0.25, -0.08],
        [0.20, 0.04, -0.10], [-0.19, 0.02, -0.12]
    ];
    for (let i = 0; i < headChips.length; i++) {
        const hc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.048, 0), matChip);
        hc.position.set(headChips[i][0], headChips[i][1], headChips[i][2]);
        parts.headGroup.add(hc);
    }
});

// 3. Spider Pigeon
enchantedBuilder.register('e_spider', function(group, b) {
    const matBlack = new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.18, metalness: 0.42 });
    const matLeg = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.28, metalness: 0.35 });
    const matRedGlow = new THREE.MeshStandardMaterial({
        color: 0xff1111, emissive: 0xff0000, emissiveIntensity: 1.5, roughness: 0.1
    });

    // Cephalothorax (front) & plump glossy spider abdomen (rear)
    const cephalo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), matBlack);
    cephalo.scale.set(1.0, 0.85, 1.1);
    cephalo.position.set(0, 0.50, 0.20);
    cephalo.castShadow = true;
    group.add(cephalo);

    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 18), matBlack);
    abdomen.scale.set(0.95, 0.92, 1.25);
    abdomen.position.set(0, 0.56, -0.36);
    abdomen.castShadow = true;
    group.add(abdomen);

    // Red hourglass/chevron accent on spider back
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), matRedGlow);
    mark.scale.set(0.9, 0.25, 1.4);
    mark.position.set(0, 0.96, -0.36);
    group.add(mark);

    // 6 glowing red spider eyes in classic arachnid cluster + beak/fangs
    const eyeCoords = [
        [0.09, 0.56, 0.52, 0.052], [-0.09, 0.56, 0.52, 0.052],
        [0.19, 0.54, 0.46, 0.038], [-0.19, 0.54, 0.46, 0.038],
        [0.07, 0.65, 0.48, 0.034], [-0.07, 0.65, 0.48, 0.034]
    ];
    for (let i = 0; i < eyeCoords.length; i++) {
        const ec = eyeCoords[i];
        const eye = new THREE.Mesh(new THREE.SphereGeometry(ec[3], 10, 10), matRedGlow);
        eye.position.set(ec[0], ec[1], ec[2]);
        group.add(eye);
    }

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 10), matLeg);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.43, 0.58);
    group.add(beak);

    // 8 articulated spider legs (4 per side) grounded cleanly at y = 0
    const zOffsets = [0.30, 0.12, -0.06, -0.24];
    for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 4; i++) {
            const z0 = zOffsets[i];
            const spreadZ = (1.5 - i) * 0.24;
            const pHip = new THREE.Vector3(side * 0.24, 0.48, z0);
            const pKnee = new THREE.Vector3(side * 0.64, 0.84, z0 + spreadZ * 0.5);
            const pFoot = new THREE.Vector3(side * 0.92, 0.02, z0 + spreadZ);

            group.add(b._makeBone(pHip, pKnee, 0.036, 0.026, matLeg));
            group.add(b._makeBone(pKnee, pFoot, 0.026, 0.014, matLeg));
        }
    }
});

// 4. Chicken Pigeon
enchantedBuilder.register('e_chicken', function(group, b) {
    const texWhite = texGen.generateFeather('#ffffff', '#e2e8f0');
    const matWhite = new THREE.MeshStandardMaterial({ map: texWhite, roughness: 0.72, metalness: 0.04 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const matYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matWhite,
        beakMat: matYellow,
        footMat: matYellow,
        skipTail: true
    });
    // Make chicken extra plump
    parts.body.scale.set(1.04, 1.02, 1.16);

    // Bright red 4-lobed scalloped comb on top of head
    for (let i = 0; i < 4; i++) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.068 - i * 0.008, 12, 12), matRed);
        lobe.scale.set(0.45, 1.25, 0.85);
        lobe.position.set(0, 0.28 + (i === 1 ? 0.04 : 0), 0.12 - i * 0.08);
        parts.headGroup.add(lobe);
    }

    // Bright red wattle hanging under yellow beak
    for (let s = -1; s <= 1; s += 2) {
        const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), matRed);
        wattle.scale.set(0.75, 1.35, 0.75);
        wattle.position.set(s * 0.036, -0.13, 0.23);
        parts.headGroup.add(wattle);
    }

    // Upright fan of chicken tail feathers
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.62, -0.44);
    for (let i = -2; i <= 2; i++) {
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.46, 10), matWhite);
        feather.scale.set(0.55, 1.0, 1.2);
        feather.position.set(i * 0.06, 0.18 - Math.abs(i) * 0.03, -0.10);
        feather.rotation.x = -0.35;
        feather.rotation.z = -i * 0.18;
        feather.castShadow = true;
        tailGroup.add(feather);
    }
    group.add(tailGroup);
    group.userData.tail = tailGroup;
});

// 5. Berry Pigeon
enchantedBuilder.register('e_berry', function(group, b) {
    const matBerry = new THREE.MeshStandardMaterial({
        color: 0x3730a3, roughness: 0.18, metalness: 0.25, emissive: 0x1e1b4b, emissiveIntensity: 0.18
    });
    const matBerryLight = new THREE.MeshStandardMaterial({
        color: 0x4f46e5, roughness: 0.20, metalness: 0.22
    });
    const matLeaf = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matBerry,
        wingMat: matBerryLight,
        beakMat: new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.3 }),
        footMat: matLeaf
    });

    // Plump blueberry cluster lobes around body
    const lobeOffsets = [
        [0.30, 0.56, 0.26], [-0.30, 0.56, 0.26], [0.28, 0.52, -0.24],
        [-0.28, 0.52, -0.24], [0.0, 0.46, 0.36], [0.0, 0.72, -0.34]
    ];
    for (let i = 0; i < lobeOffsets.length; i++) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 14), i % 2 === 0 ? matBerry : matBerryLight);
        lobe.position.set(lobeOffsets[i][0], lobeOffsets[i][1], lobeOffsets[i][2]);
        group.add(lobe);
    }

    // Cute 5-pointed green leafy calyx crown on top of head
    for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), matLeaf);
        leaf.scale.set(1.0, 1.0, 0.35);
        leaf.position.set(Math.cos(ang) * 0.11, 0.29, Math.sin(ang) * 0.11);
        leaf.rotation.z = -Math.cos(ang) * 0.65;
        leaf.rotation.x = Math.sin(ang) * 0.65;
        parts.headGroup.add(leaf);
    }
});

// --- ENCHANTED RARE (6) ---

// 6. Melon Pigeon
enchantedBuilder.register('e_melon', function(group, b) {
    const matMelon = new THREE.MeshStandardMaterial({ map: b._texWatermelon(), roughness: 0.32, metalness: 0.08 });
    const matPink = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.38 });
    const matSeed = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matMelon,
        wingMat: matGreen,
        beakMat: matPink,
        footMat: matGreen
    });

    // Juicy pink-red melon crest on head with tiny black seeds
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16, 1, false, 0, Math.PI), matPink);
    crest.rotation.z = Math.PI / 2;
    crest.rotation.y = Math.PI / 2;
    crest.position.set(0, 0.24, 0.0);
    parts.headGroup.add(crest);

    for (let i = 0; i < 6; i++) {
        const s = (i % 2 === 0) ? 1 : -1;
        const seed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), matSeed);
        seed.scale.set(0.6, 1.3, 0.8);
        seed.position.set(s * 0.042, 0.30 + (i % 3) * 0.035, -0.08 + i * 0.032);
        parts.headGroup.add(seed);
    }
});

// 7. Lemon Pigeon
enchantedBuilder.register('e_lemon', function(group, b) {
    const matLemon = new THREE.MeshStandardMaterial({
        color: 0xfde047, roughness: 0.26, metalness: 0.08, emissive: 0xeab308, emissiveIntensity: 0.12
    });
    const matLeaf = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.42 });
    const matStem = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.65 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matLemon,
        beakMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }),
        footMat: matStem,
        skipTail: true
    });
    // Tapered lemon silhouette + lemon nibs
    parts.body.scale.set(0.86, 0.88, 1.38);

    const rearNib = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 14), matLemon);
    rearNib.rotation.x = -Math.PI / 2;
    rearNib.position.set(0, 0.56, -0.68);
    group.add(rearNib);
    group.userData.tail = rearNib;

    // Fresh green stem & two crisp curved leaves on top of head
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 8), matStem);
    stem.position.set(0, 0.33, 0);
    parts.headGroup.add(stem);

    for (let s = -1; s <= 1; s += 2) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), matLeaf);
        leaf.scale.set(1.3, 0.22, 0.65);
        leaf.position.set(s * 0.14, 0.38, 0.02);
        leaf.rotation.z = s * 0.35;
        parts.headGroup.add(leaf);
    }
});

// 8. Strawberry Pigeon
enchantedBuilder.register('e_strawberry', function(group, b) {
    const matBerry = new THREE.MeshStandardMaterial({
        color: 0xe11d48, roughness: 0.28, metalness: 0.08, emissive: 0x9f1239, emissiveIntensity: 0.14
    });
    const matSeed = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.35 });
    const matLeaf = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matBerry,
        beakMat: matSeed,
        footMat: matLeaf
    });

    // Tiny golden strawberry seeds dotted around body
    const seedGeo = new THREE.SphereGeometry(0.024, 8, 8);
    for (let r = 0; r < 3; r++) {
        const y = 0.38 + r * 0.18;
        const rad = 0.41 + (r === 1 ? 0.04 : -0.02);
        for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2 + r * 0.3;
            const seed = new THREE.Mesh(seedGeo, matSeed);
            seed.position.set(Math.sin(ang) * rad * 0.92, y, Math.cos(ang) * rad * 1.15);
            group.add(seed);
        }
    }

    // Lush 6-leaf green strawberry cap & stem on head
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.16, 8), matLeaf);
    stem.position.set(0, 0.34, 0);
    parts.headGroup.add(stem);

    for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), matLeaf);
        leaf.scale.set(1.0, 1.0, 0.28);
        leaf.position.set(Math.cos(ang) * 0.14, 0.26, Math.sin(ang) * 0.14);
        leaf.rotation.z = -Math.cos(ang) * 1.15;
        leaf.rotation.x = Math.sin(ang) * 1.15;
        parts.headGroup.add(leaf);
    }
});

// 9. Grape Pigeon
enchantedBuilder.register('e_grape', function(group, b) {
    const matGrape1 = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.14, metalness: 0.22 });
    const matGrape2 = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.16, metalness: 0.22 });
    const matGrape3 = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.18, metalness: 0.25 });
    const matVine = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
    const mats = [matGrape1, matGrape2, matGrape3];

    // Plump cluster of glossy purple grape spheres forming the body
    const grapeGeo = new THREE.SphereGeometry(0.18, 16, 14);
    const clusterCoords = [
        [0, 0.56, 0.0], [0.24, 0.58, 0.18], [-0.24, 0.58, 0.18],
        [0.24, 0.56, -0.18], [-0.24, 0.56, -0.18], [0, 0.58, 0.34],
        [0, 0.54, -0.34], [0.16, 0.38, 0.14], [-0.16, 0.38, 0.14],
        [0.16, 0.38, -0.14], [-0.16, 0.38, -0.14], [0, 0.76, 0.12],
        [0, 0.74, -0.14], [0.34, 0.56, 0.0], [-0.34, 0.56, 0.0],
        [0.18, 0.74, 0.0], [-0.18, 0.74, 0.0], [0, 0.42, 0.32],
        [0, 0.46, -0.44]
    ];
    for (let i = 0; i < clusterCoords.length; i++) {
        const g = new THREE.Mesh(grapeGeo, mats[i % mats.length]);
        g.position.set(clusterCoords[i][0], clusterCoords[i][1], clusterCoords[i][2]);
        g.castShadow = true;
        group.add(g);
    }

    // Grape head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.04, 0.24);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), matGrape2);
    head.castShadow = true;
    headGroup.add(head);
    b._addSparkleEye(headGroup, 0.13, 0.05, 0.21, 0.05, 0x09090b, false);
    b._addSparkleEye(headGroup, -0.13, 0.05, 0.21, 0.05, 0x09090b, false);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 12), new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.3 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.28);
    headGroup.add(beak);

    // Curly spiral green vine & leaf on top
    const vinePts = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const a = t * Math.PI * 4;
        vinePts.push(new THREE.Vector3(Math.cos(a) * (0.06 + t * 0.06), 0.24 + t * 0.32, Math.sin(a) * (0.06 + t * 0.06)));
    }
    const vineCurve = new THREE.CatmullRomCurve3(vinePts);
    const vineMesh = new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 24, 0.018, 6, false), matVine);
    headGroup.add(vineMesh);

    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), matVine);
    leaf.scale.set(1.2, 0.22, 0.9);
    leaf.position.set(0.14, 0.30, 0.02);
    leaf.rotation.z = 0.35;
    headGroup.add(leaf);
    group.add(headGroup);

    b._addBirdFeet(group, matVine, 0.22, 0.15);
});

// 10. Horse Pigeon
enchantedBuilder.register('e_horse', function(group, b) {
    const texCoat = texGen.generateFeather('#92400e', '#78350f');
    const matCoat = new THREE.MeshStandardMaterial({ map: texCoat, roughness: 0.72, metalness: 0.05 });
    const matMane = new THREE.MeshStandardMaterial({ color: 0x1c1008, roughness: 0.85 });
    const matHoof = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.2 });
    const matBlaze = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });

    // Muscular equine barrel body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matCoat);
    body.scale.set(0.88, 0.92, 1.48);
    body.position.set(0, 0.78, -0.04);
    body.castShadow = true;
    group.add(body);

    // Arched equine neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.56, 14), matCoat);
    neck.position.set(0, 1.12, 0.38);
    neck.rotation.x = 0.34;
    neck.castShadow = true;
    group.add(neck);

    // Elongated horse head & muzzle
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.40, 0.54);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 14), matCoat);
    skull.scale.set(0.88, 0.95, 1.15);
    headGroup.add(skull);

    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.19, 0.38), matCoat);
    muzzle.position.set(0, -0.05, 0.26);
    muzzle.rotation.x = 0.18;
    muzzle.castShadow = true;
    headGroup.add(muzzle);

    // White forehead blaze
    const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.26), matBlaze);
    blaze.position.set(0, 0.04, 0.24);
    blaze.rotation.x = 0.18;
    headGroup.add(blaze);

    b._addSparkleEye(headGroup, 0.14, 0.06, 0.10, 0.044, 0x1c1917, false);
    b._addSparkleEye(headGroup, -0.14, 0.06, 0.10, 0.044, 0x1c1917, false);

    // Pointed horse ears
    for (let s = -1; s <= 1; s += 2) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), matCoat);
        ear.position.set(s * 0.11, 0.22, -0.04);
        ear.rotation.z = s * -0.18;
        headGroup.add(ear);
    }
    group.add(headGroup);

    // Dark flowing mane along neck crest
    for (let i = 0; i < 6; i++) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), matMane);
        tuft.position.set(0, 1.46 - i * 0.10, 0.42 - i * 0.07);
        tuft.rotation.x = -1.1;
        group.add(tuft);
    }

    // 4 hooved horse legs grounded at y = 0
    const legPos = [[0.21, 0.36], [-0.21, 0.36], [0.21, -0.40], [-0.21, -0.40]];
    for (let i = 0; i < legPos.length; i++) {
        const lp = legPos[i];
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.60, 10), matCoat);
        leg.position.set(lp[0], 0.36, lp[1]);
        leg.castShadow = true;
        group.add(leg);

        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 10), matHoof);
        hoof.position.set(lp[0], 0.055, lp[1]);
        group.add(hoof);
    }

    // Swishing dark horse tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.86, -0.60);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.66, 10), matMane);
    tailMesh.position.set(0, -0.26, -0.12);
    tailMesh.rotation.x = 0.42;
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);
    group.add(tailGroup);
    group.userData.tail = tailGroup;
});

// 11. Water Pigeon (Rare)
enchantedBuilder.register('e_water_rare', function(group, b) {
    const matWater = new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25,
        transparent: true, opacity: 0.78, roughness: 0.06, metalness: 0.28
    });
    const matCore = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matWater,
        beakMat: new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.08, metalness: 0.3 }),
        footMat: matWater,
        eyeColor: 0x0369a1
    });

    // Shimmering inner aqua droplet core
    const innerCore = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), matCore);
    innerCore.position.set(0, 0.56, 0);
    group.add(innerCore);

    // Tapered water droplet crest on head
    const dropTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 14), matWater);
    dropTip.position.set(0, 0.34, -0.04);
    dropTip.rotation.x = -0.22;
    parts.headGroup.add(dropTip);

    // Glossy water ripple ring at base
    const ripple = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.46, 24), matCore);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(0, 0.02, 0);
    group.add(ripple);
});

// --- ENCHANTED MYTHIC (6) ---

// 12. Snake Pigeon
enchantedBuilder.register('e_snake', function(group, b) {
    const texSnake = texGen.generateScale('#10b981', '#065f46', false);
    const matSnake = new THREE.MeshStandardMaterial({ map: texSnake, roughness: 0.34, metalness: 0.28 });
    const matGoldBelly = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.32, metalness: 0.45 });
    const matTongue = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.3 });

    // Coiled emerald & gold serpent body resting on y = 0 and rising up
    const coilPts = [];
    for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        if (t < 0.72) {
            const ct = t / 0.72;
            const ang = ct * Math.PI * 3.2;
            const rad = 0.56 - ct * 0.22;
            coilPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.14 + ct * 0.38, Math.sin(ang) * rad));
        } else {
            const nt = (t - 0.72) / 0.28;
            coilPts.push(new THREE.Vector3(Math.sin(nt * 1.4) * 0.06, 0.52 + nt * 0.68, 0.12 + nt * 0.22));
        }
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPts);
    const bodyTube = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 44, 0.155, 12, false), matSnake);
    bodyTube.castShadow = true;
    group.add(bodyTube);

    // Golden scale ring accents along coil
    for (let i = 2; i < 24; i += 3) {
        const pt = coilPts[i];
        const ring = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), matGoldBelly);
        ring.scale.set(1.05, 0.55, 1.05);
        ring.position.set(pt.x, pt.y - 0.04, pt.z);
        group.add(ring);
    }

    // Pigeon-serpent head with golden eyes & forked red tongue
    const topPt = coilPts[coilPts.length - 1];
    const headGroup = new THREE.Group();
    headGroup.position.set(topPt.x, topPt.y + 0.08, topPt.z + 0.06);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), matSnake);
    head.scale.set(0.95, 0.82, 1.28);
    head.castShadow = true;
    headGroup.add(head);

    b._addSparkleEye(headGroup, 0.14, 0.05, 0.18, 0.048, 0xfacc15, true);
    b._addSparkleEye(headGroup, -0.14, 0.05, 0.18, 0.048, 0xfacc15, true);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 12), matGoldBelly);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.34);
    headGroup.add(beak);

    // Forked crimson tongue
    const tongueStem = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.18), matTongue);
    tongueStem.position.set(0, -0.05, 0.44);
    headGroup.add(tongueStem);
    for (let s = -1; s <= 1; s += 2) {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.10), matTongue);
        fork.position.set(s * 0.032, -0.05, 0.55);
        fork.rotation.y = s * 0.48;
        headGroup.add(fork);
    }
    group.add(headGroup);
});

// 13. Snow Owl
enchantedBuilder.register('e_snow_owl', function(group, b) {
    const matOwl = new THREE.MeshStandardMaterial({ map: b._texSnowOwl(), roughness: 0.72, metalness: 0.04 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
    const matBlack = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });
    const matGoldEye = new THREE.MeshStandardMaterial({
        color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.75, roughness: 0.1
    });

    // Plump majestic snowy owl body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 18), matOwl);
    body.scale.set(0.95, 1.12, 0.96);
    body.position.set(0, 0.66, 0);
    body.castShadow = true;
    group.add(body);

    // Wide round owl head & facial disc
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.10);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), matWhite);
    head.scale.set(1.06, 0.92, 0.94);
    head.castShadow = true;
    headGroup.add(head);

    // Wide round golden owl eyes + black pupils + feathered brow tufts
    for (let s = -1; s <= 1; s += 2) {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), matGoldEye);
        iris.position.set(s * 0.135, 0.04, 0.26);
        headGroup.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), matBlack);
        pupil.position.set(s * 0.135, 0.04, 0.325);
        headGroup.add(pupil);

        const brow = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), matWhite);
        brow.position.set(s * 0.18, 0.18, 0.20);
        brow.rotation.z = s * -0.55;
        headGroup.add(brow);
    }

    // Hooked black owl beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 10), matBlack);
    beak.rotation.x = Math.PI * 0.64;
    beak.position.set(0, -0.05, 0.33);
    headGroup.add(beak);
    group.add(headGroup);

    // Broad layered white wings
    if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.createAngelWing) {
        const wingL = pigeonBuilder.createAngelWing(1, matOwl, 0.82);
        wingL.position.set(0.38, 0.82, -0.06);
        const wingR = pigeonBuilder.createAngelWing(-1, matOwl, 0.82);
        wingR.position.set(-0.38, 0.82, -0.06);
        group.add(wingL, wingR);
        group.userData.wingL = wingL;
        group.userData.wingR = wingR;
        group.userData.isAngelWing = true;
    }

    // Feathered white legs & black talons
    b._addBirdFeet(group, matBlack, 0.18, 0.16);
    for (let s = -1; s <= 1; s += 2) {
        const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), matWhite);
        fluff.position.set(s * 0.16, 0.16, 0.04);
        group.add(fluff);
    }
});

// 14. Baby Pigeon (tiny ultra-adorable scale 0.48)
enchantedBuilder.register('e_baby', function(group, b) {
    const texBaby = texGen.generateFeather('#e2e8f0', '#cbd5e1');
    const matBaby = new THREE.MeshStandardMaterial({ map: texBaby, roughness: 0.88, metalness: 0.02 });
    const matBlush = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.6 });
    const matBeak = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
    const matFoot = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.5 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matBaby,
        beakMat: matBeak,
        footMat: matFoot
    });

    // Oversized adorable kawaii head
    parts.headGroup.scale.setScalar(1.38);
    parts.headGroup.position.set(0, 1.04, 0.22);

    // Huge glossy kawaii sparkle eyes + rosy blush cheeks
    const matEye = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.04, metalness: 0.7 });
    const matWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let s = -1; s <= 1; s += 2) {
        const bigEye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 16), matEye);
        bigEye.position.set(s * 0.14, 0.04, 0.22);
        parts.headGroup.add(bigEye);

        const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matWhite);
        c1.position.set(s * 0.155, 0.075, 0.295);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), matWhite);
        c2.position.set(s * 0.115, 0.015, 0.298);
        parts.headGroup.add(c1, c2);

        const blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matBlush);
        blush.scale.set(1.2, 0.65, 0.45);
        blush.position.set(s * 0.19, -0.05, 0.20);
        parts.headGroup.add(blush);
    }

    // Fluffy baby tuft on crown
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), matBaby);
    tuft.position.set(0, 0.31, 0.02);
    tuft.rotation.x = -0.25;
    parts.headGroup.add(tuft);

    group.scale.setScalar(0.48);
});

// 15. Warrior Cat (Firestar-inspired ginger-orange tabby)
enchantedBuilder.register('e_warrior', function(group, b) {
    const matTabby = new THREE.MeshStandardMaterial({ map: b._texTabby(), roughness: 0.78, metalness: 0.04 });
    const matGinger = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75 });
    const matCream = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.72 });
    const matEmerald = new THREE.MeshStandardMaterial({
        color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.85, roughness: 0.1
    });
    const matNose = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
    const matScar = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.55 });
    const matWhisker = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

    // Sleek feline torso
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), matTabby);
    body.scale.set(0.84, 0.88, 1.52);
    body.position.set(0, 0.54, 0);
    body.castShadow = true;
    group.add(body);

    // Cream chest ruff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), matCream);
    chest.position.set(0, 0.52, 0.40);
    group.add(chest);

    // Proud feline head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.96, 0.46);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), matTabby);
    head.scale.set(1.04, 0.94, 0.96);
    head.castShadow = true;
    headGroup.add(head);

    // Muzzle + pink nose + proud battle scar across nose bridge
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matCream);
    muzzle.scale.set(1.15, 0.82, 0.95);
    muzzle.position.set(0, -0.06, 0.22);
    headGroup.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), matNose);
    nose.position.set(0, -0.02, 0.31);
    headGroup.add(nose);

    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.02), matScar);
    scar.position.set(0.03, 0.03, 0.26);
    scar.rotation.z = -0.45;
    headGroup.add(scar);

    // Bright emerald eyes
    for (let s = -1; s <= 1; s += 2) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), matEmerald);
        eye.position.set(s * 0.11, 0.05, 0.21);
        headGroup.add(eye);

        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.065, 0.02), new THREE.MeshBasicMaterial({ color: 0x050507 }));
        slit.position.set(s * 0.11, 0.05, 0.258);
        headGroup.add(slit);

        // Whiskers
        for (let w = -1; w <= 1; w++) {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.22, 4), matWhisker);
            wh.rotation.z = Math.PI / 2 + s * w * 0.14;
            wh.position.set(s * 0.18, -0.06 + w * 0.02, 0.22);
            headGroup.add(wh);
        }
    }

    // Triangular cat ears (left ear battle-notched!)
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 4), matGinger);
    earR.position.set(-0.15, 0.24, -0.02);
    earR.rotation.z = 0.22;
    headGroup.add(earR);

    // Battle-notched left ear (shorter chipped outer silhouette)
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.17, 4), matGinger);
    earL.position.set(0.15, 0.22, -0.02);
    earL.rotation.z = -0.24;
    headGroup.add(earL);

    group.add(headGroup);

    // 4 paws grounded at y = 0
    const pawCoords = [[0.19, 0.32], [-0.19, 0.32], [0.19, -0.34], [-0.19, -0.34]];
    for (let i = 0; i < pawCoords.length; i++) {
        const pc = pawCoords[i];
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.054, 0.42, 10), matGinger);
        leg.position.set(pc[0], 0.24, pc[1]);
        leg.castShadow = true;
        group.add(leg);

        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), matCream);
        paw.scale.set(1.0, 0.55, 1.25);
        paw.position.set(pc[0], 0.04, pc[1] + 0.03);
        group.add(paw);
    }

    // Proud curving striped ginger tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.62, -0.48);
    const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.16, -0.22),
        new THREE.Vector3(0, 0.46, -0.34),
        new THREE.Vector3(0, 0.68, -0.22)
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 18, 0.058, 10, false), matTabby);
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);
    group.add(tailGroup);
    group.userData.tail = tailGroup;
});

// 16. Blue Jay
enchantedBuilder.register('e_jay', function(group, b) {
    const texBlue = texGen.generateFeather('#2563eb', '#1d4ed8');
    const matBlue = new THREE.MeshStandardMaterial({ map: texBlue, roughness: 0.62, metalness: 0.08 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const matBlack = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matBlue,
        headMat: matBlue,
        wingMat: matBlue,
        tailMat: matBlue,
        beakMat: matBlack,
        footMat: matBlack
    });

    // Crisp white chest & belly
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), matWhite);
    chest.scale.set(0.86, 0.92, 0.78);
    chest.position.set(0, 0.54, 0.22);
    group.add(chest);

    // Iconic black bridle/collar band around neck
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 22), matBlack);
    collar.rotation.x = Math.PI / 2 + 0.25;
    collar.position.set(0, 0.86, 0.22);
    group.add(collar);

    // White cheek patches on head
    for (let s = -1; s <= 1; s += 2) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matWhite);
        cheek.scale.set(0.65, 0.75, 0.9);
        cheek.position.set(s * 0.20, -0.05, 0.10);
        parts.headGroup.add(cheek);
    }

    // Vibrant royal-blue pointed Blue Jay crest
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 10), matBlue);
    crest.position.set(0, 0.28, -0.08);
    crest.rotation.x = -0.62;
    crest.castShadow = true;
    parts.headGroup.add(crest);

    // Crisp white & black wing bars on both wings
    const barGeo = new THREE.BoxGeometry(0.06, 0.16, 0.26);
    if (group.userData.wingL) {
        const wBarL = new THREE.Mesh(barGeo, matWhite);
        wBarL.position.set(0.12, -0.02, -0.06);
        const bBarL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.26), matBlack);
        bBarL.position.set(0.125, -0.10, -0.06);
        group.userData.wingL.add(wBarL, bBarL);
    }
    if (group.userData.wingR) {
        const wBarR = new THREE.Mesh(barGeo, matWhite);
        wBarR.position.set(-0.12, -0.02, -0.06);
        const bBarR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.26), matBlack);
        bBarR.position.set(-0.125, -0.10, -0.06);
        group.userData.wingR.add(wBarR, bBarR);
    }
});

// 17. Shoebill Stork
enchantedBuilder.register('e_shoebill', function(group, b) {
    const texSlate = texGen.generateFeather('#64748b', '#475569');
    const matBody = new THREE.MeshStandardMaterial({ map: texSlate, roughness: 0.72, metalness: 0.06 });
    const matBill = new THREE.MeshStandardMaterial({ color: 0xd6c7a1, roughness: 0.48, metalness: 0.08 });
    const matLeg = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const matEye = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xca8a04, emissiveIntensity: 0.55 });

    // Long slender dark stilt legs grounded at y = 0
    b._addBirdFeet(group, matLeg, 0.74, 0.16);

    // Tall upright blue-grey Shoebill body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matBody);
    body.scale.set(0.86, 1.18, 1.05);
    body.position.set(0, 1.08, -0.04);
    body.castShadow = true;
    group.add(body);

    // Folded wings
    const wingGeo = new THREE.SphereGeometry(0.32, 16, 12);
    wingGeo.scale(0.28, 1.05, 1.25);
    const wingL = new THREE.Group();
    wingL.position.set(0.34, 1.12, -0.06);
    wingL.add(new THREE.Mesh(wingGeo, matBody));
    const wingR = new THREE.Group();
    wingR.position.set(-0.34, 1.12, -0.06);
    wingR.add(new THREE.Mesh(wingGeo, matBody));
    group.add(wingL, wingR);
    group.userData.wingL = wingL;
    group.userData.wingR = wingR;

    // Thick stork neck & sculpted Shoebill head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.34, 14), matBody);
    neck.position.set(0, 1.54, 0.10);
    group.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.72, 0.14);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), matBody);
    head.scale.set(1.02, 0.92, 1.06);
    head.castShadow = true;
    headGroup.add(head);

    // Iconic HUGE bulbous shoe-shaped hooked bill
    const shoeBill = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), matBill);
    shoeBill.scale.set(0.95, 0.68, 1.65);
    shoeBill.position.set(0, -0.06, 0.38);
    shoeBill.castShadow = true;
    headGroup.add(shoeBill);

    // Sharp downward nail hook at tip of bill
    const billHook = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 8), matLeg);
    billHook.rotation.x = Math.PI * 0.88;
    billHook.position.set(0, -0.14, 0.72);
    headGroup.add(billHook);

    // Intense pale-golden eyes with stern brow
    for (let s = -1; s <= 1; s += 2) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), matEye);
        eye.position.set(s * 0.15, 0.06, 0.18);
        headGroup.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshBasicMaterial({ color: 0x050507 }));
        pupil.position.set(s * 0.155, 0.06, 0.222);
        headGroup.add(pupil);
    }

    // Swept-back tufted head crest
    for (let i = -1; i <= 1; i++) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 7), matBody);
        tuft.position.set(i * 0.05, 0.22, -0.16);
        tuft.rotation.x = -0.85;
        headGroup.add(tuft);
    }
    group.add(headGroup);
});

// --- ENCHANTED LEGENDARY (6) ---

// 18. Ultra-Realistic Secretary Bird (height ~1.8)
enchantedBuilder.register('e_secretary', function(group, b) {
    const texSilver = texGen.generateFeather('#e5e7eb', '#cbd5e1');
    const matSilver = new THREE.MeshStandardMaterial({ map: texSilver, roughness: 0.62, metalness: 0.06 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const matBlack = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.48, metalness: 0.12 });
    const matShin = new THREE.MeshStandardMaterial({ color: 0xd6b89c, roughness: 0.62 });
    const matMask = new THREE.MeshStandardMaterial({
        color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.18, roughness: 0.4
    });
    const matBeak = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.3, metalness: 0.25 });

    // Long slender legs: scaly lower shins + jet-black feathered thighs (grounded at y = 0)
    for (let s = -1; s <= 1; s += 2) {
        // Lower scaly shin
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.56, 10), matShin);
        shin.position.set(s * 0.14, 0.30, 0.02);
        shin.castShadow = true;
        group.add(shin);

        // Iconic black feathered upper thigh ("trousers")
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.048, 0.34, 12), matBlack);
        thigh.position.set(s * 0.14, 0.72, 0.0);
        thigh.castShadow = true;
        group.add(thigh);

        // Grounded raptor talons
        for (let t = -1; t <= 1; t++) {
            const toe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.15), matShin);
            toe.position.set(s * 0.14 + t * 0.036, 0.014, 0.09);
            toe.rotation.y = t * 0.35;
            group.add(toe);
        }
    }

    // Crisp pale silver-grey & white graceful eagle-like torso
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), matSilver);
    body.scale.set(0.84, 1.02, 1.32);
    body.position.set(0, 1.04, -0.02);
    body.rotation.x = -0.22;
    body.castShadow = true;
    group.add(body);

    const breast = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), matWhite);
    breast.scale.set(0.86, 1.0, 0.88);
    breast.position.set(0, 1.12, 0.18);
    group.add(breast);

    // Silver-grey upper wings with jet-black primary flight feathers
    const wingGeo = new THREE.SphereGeometry(0.28, 16, 12);
    wingGeo.scale(0.26, 0.92, 1.55);
    const flightGeo = new THREE.BoxGeometry(0.06, 0.22, 0.56);

    const wingL = new THREE.Group();
    wingL.position.set(0.31, 1.10, -0.06);
    wingL.add(new THREE.Mesh(wingGeo, matSilver));
    const flL = new THREE.Mesh(flightGeo, matBlack);
    flL.position.set(0.04, -0.14, -0.22);
    flL.rotation.x = -0.25;
    wingL.add(flL);
    group.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(-0.31, 1.10, -0.06);
    wingR.add(new THREE.Mesh(wingGeo, matSilver));
    const flR = new THREE.Mesh(flightGeo, matBlack);
    flR.position.set(-0.04, -0.14, -0.22);
    flR.rotation.x = -0.25;
    wingR.add(flR);
    group.add(wingR);
    group.userData.wingL = wingL;
    group.userData.wingR = wingR;

    // Graceful slender white neck rising to head (~1.72 height)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.14, 0.44, 14), matWhite);
    neck.position.set(0, 1.46, 0.18);
    neck.rotation.x = 0.14;
    neck.castShadow = true;
    group.add(neck);

    // Sculpted raptor head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.72, 0.24);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), matWhite);
    head.scale.set(0.88, 0.90, 1.14);
    head.castShadow = true;
    headGroup.add(head);

    // Striking orange-red bare facial mask
    for (let s = -1; s <= 1; s += 2) {
        const mask = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), matMask);
        mask.scale.set(0.55, 0.72, 1.15);
        mask.position.set(s * 0.115, 0.01, 0.10);
        headGroup.add(mask);

        b._addSparkleEye(headGroup, s * 0.145, 0.03, 0.12, 0.036, 0xd97706, false);
    }

    // Sharp hooked grey-black raptor beak
    const beakBase = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.18, 10), matBeak);
    beakBase.rotation.x = Math.PI * 0.56;
    beakBase.position.set(0, -0.02, 0.24);
    headGroup.add(beakBase);
    const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.10, 8), matBlack);
    beakTip.rotation.x = Math.PI * 0.85;
    beakTip.position.set(0, -0.07, 0.32);
    headGroup.add(beakTip);

    // ICONIC FAN OF 8 LONG BLACK-TIPPED QUILL CREST FEATHERS
    for (let i = 0; i < 8; i++) {
        const spread = (i / 7 - 0.5) * 0.95;
        const lift = 0.25 + (i % 3) * 0.16;
        const quillGroup = new THREE.Group();
        quillGroup.position.set(Math.sin(spread) * 0.08, 0.12, -0.10);
        quillGroup.rotation.y = spread * 0.55;
        quillGroup.rotation.x = -lift;

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.36, 6), matSilver);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.set(0, 0, -0.18);
        quillGroup.add(shaft);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matBlack);
        tip.scale.set(0.45, 0.85, 2.2);
        tip.position.set(0, 0, -0.38);
        quillGroup.add(tip);

        headGroup.add(quillGroup);
    }
    group.add(headGroup);

    // Long central black-tipped tail feathers
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.86, -0.46);
    for (let i = -1; i <= 1; i++) {
        const len = (i === 0) ? 0.88 : 0.62;
        const tf = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, len), matSilver);
        tf.position.set(i * 0.07, -0.14, -len * 0.5);
        tf.rotation.x = -0.36;
        tailGroup.add(tf);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 0.18), matBlack);
        tip.position.set(i * 0.07, -0.14 - Math.sin(0.36) * (len * 0.45), -len + 0.05);
        tip.rotation.x = -0.36;
        tailGroup.add(tip);
    }
    group.add(tailGroup);
    group.userData.tail = tailGroup;
});

// 19. Blaze Pigeon
enchantedBuilder.register('e_blaze', function(group, b) {
    const fireTex = texGen.updateFireTexture();
    const matFire = new THREE.MeshStandardMaterial({
        map: fireTex, emissive: 0xff4500, emissiveIntensity: 0.72, roughness: 0.25, metalness: 0.15
    });
    const matFlameBright = new THREE.MeshStandardMaterial({
        color: 0xfef08a, emissive: 0xff6b00, emissiveIntensity: 1.15, roughness: 0.18
    });
    const matEmber = new THREE.MeshStandardMaterial({
        color: 0x450a0a, emissive: 0xdc2626, emissiveIntensity: 0.45, roughness: 0.5
    });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matFire,
        beakMat: matFlameBright,
        footMat: matEmber,
        eyeColor: 0xfef08a,
        eyeEmissive: true,
        skipWings: true,
        skipTail: true
    });

    // Blazing flame crest sweeping back from head
    for (let i = 0; i < 5; i++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.075 - i * 0.008, 0.34 + (i % 2) * 0.10, 8), i % 2 === 0 ? matFlameBright : matFire);
        fl.position.set((i - 2) * 0.055, 0.28 + (i === 2 ? 0.06 : 0), -0.04 - Math.abs(i - 2) * 0.03);
        fl.rotation.x = -0.58;
        parts.headGroup.add(fl);
    }

    // Fiery sweeping wings
    if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.createAngelWing) {
        const wingL = pigeonBuilder.createAngelWing(1, matFire, 0.85);
        wingL.position.set(0.36, 0.68, -0.04);
        const wingR = pigeonBuilder.createAngelWing(-1, matFire, 0.85);
        wingR.position.set(-0.36, 0.68, -0.04);
        group.add(wingL, wingR);
        group.userData.wingL = wingL;
        group.userData.wingR = wingR;
        group.userData.isAngelWing = true;
    }

    // Roaring tail flames
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.54, -0.46);
    for (let i = -2; i <= 2; i++) {
        const tf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.58 - Math.abs(i) * 0.08, 8), i === 0 ? matFlameBright : matFire);
        tf.position.set(i * 0.08, 0.12, -0.22);
        tf.rotation.x = -Math.PI * 0.38;
        tf.rotation.z = -i * 0.18;
        tailGroup.add(tf);
    }
    group.add(tailGroup);
    group.userData.tail = tailGroup;

    const light = new THREE.PointLight(0xff4500, 2.5, 7);
    light.position.set(0, 1.1, 0.2);
    group.add(light);

    group.userData.isFire = true;
    group.userData.isGodly = true;
});

// 20. Snowstorm (Majestic White Wolf with huge feathered/icy wings)
enchantedBuilder.register('e_snowstorm', function(group, b) {
    const texFur = texGen.generateFeather('#ffffff', '#e0f2fe');
    const matFur = new THREE.MeshStandardMaterial({ map: texFur, roughness: 0.65, metalness: 0.08 });
    const matIceWing = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.32,
        roughness: 0.22, metalness: 0.28, transparent: true, opacity: 0.92
    });
    const matCyanEye = new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.4, roughness: 0.08
    });
    const matNose = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });

    // Noble white wolf torso
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matFur);
    body.scale.set(0.88, 0.92, 1.54);
    body.position.set(0, 0.64, 0);
    body.castShadow = true;
    group.add(body);

    // Thick fluffy arctic chest ruff
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), matFur);
    ruff.scale.set(1.02, 1.04, 0.86);
    ruff.position.set(0, 0.72, 0.42);
    group.add(ruff);

    // Sculpted white wolf head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.12, 0.56);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), matFur);
    skull.scale.set(0.96, 0.92, 1.08);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.30), matFur);
    snout.position.set(0, -0.04, 0.24);
    headGroup.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), matNose);
    nose.position.set(0, 0.0, 0.39);
    headGroup.add(nose);

    // Glowing icy-cyan wolf eyes + pointed wolf ears
    for (let s = -1; s <= 1; s += 2) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), matCyanEye);
        eye.position.set(s * 0.11, 0.06, 0.20);
        headGroup.add(eye);

        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 6), matFur);
        ear.position.set(s * 0.14, 0.24, -0.04);
        ear.rotation.z = s * -0.18;
        headGroup.add(ear);
    }
    group.add(headGroup);

    // 4 white wolf paws grounded at y = 0
    const paws = [[0.22, 0.36], [-0.22, 0.36], [0.22, -0.38], [-0.22, -0.38]];
    for (let i = 0; i < paws.length; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.48, 10), matFur);
        leg.position.set(paws[i][0], 0.28, paws[i][1]);
        leg.castShadow = true;
        group.add(leg);

        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), matFur);
        paw.scale.set(1.0, 0.55, 1.3);
        paw.position.set(paws[i][0], 0.045, paws[i][1] + 0.04);
        group.add(paw);
    }

    // Huge sweeping feathered/icy wings
    if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.createAngelWing) {
        const wingL = pigeonBuilder.createAngelWing(1, matIceWing, 1.18);
        wingL.position.set(0.32, 0.88, 0.08);
        const wingR = pigeonBuilder.createAngelWing(-1, matIceWing, 1.18);
        wingR.position.set(-0.32, 0.88, 0.08);
        group.add(wingL, wingR);
        group.userData.wingL = wingL;
        group.userData.wingR = wingR;
        group.userData.isAngelWing = true;
    }

    // Fluffy white wolf tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.72, -0.58);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 12), matFur);
    tailMesh.position.set(0, 0.06, -0.24);
    tailMesh.rotation.x = -Math.PI * 0.42;
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);
    group.add(tailGroup);
    group.userData.tail = tailGroup;

    group.userData.isSnowstorm = true;
});

// 21. Water Legend (Turquoise pigeon with sculpted curving fish/mermaid tail fin)
enchantedBuilder.register('e_water_legend', function(group, b) {
    const texAqua = texGen.generateScale('#06b6d4', '#0e7490', false);
    const matAqua = new THREE.MeshStandardMaterial({
        map: texAqua, color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.25,
        roughness: 0.14, metalness: 0.42
    });
    const matFin = new THREE.MeshStandardMaterial({
        color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 0.38,
        transparent: true, opacity: 0.84, roughness: 0.10, metalness: 0.35, side: THREE.DoubleSide
    });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matAqua,
        wingMat: matFin,
        beakMat: matFin,
        footMat: matAqua,
        eyeColor: 0xe0f2fe,
        eyeEmissive: true,
        skipTail: true
    });

    // Shimmering aqua fin crest on head
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 8), matFin);
    crest.scale.set(0.32, 1.0, 1.3);
    crest.position.set(0, 0.28, -0.06);
    crest.rotation.x = -0.62;
    parts.headGroup.add(crest);

    // Sculpted curving iridescent fish/mermaid tail fin
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.50, -0.46);

    const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.06, -0.26),
        new THREE.Vector3(0, 0.04, -0.54)
    ]);
    const tailStalk = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 14, 0.11, 10, false), matAqua);
    tailStalk.castShadow = true;
    tailGroup.add(tailStalk);

    // Dual sweeping mermaid/fish tail flukes
    const flukeShape = new THREE.Shape();
    flukeShape.moveTo(0, 0);
    flukeShape.quadraticCurveTo(0.28, 0.12, 0.48, -0.10);
    flukeShape.quadraticCurveTo(0.22, -0.18, 0, -0.08);
    flukeShape.quadraticCurveTo(-0.22, -0.18, -0.48, -0.10);
    flukeShape.quadraticCurveTo(-0.28, 0.12, 0, 0);

    const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, { depth: 0.025, bevelEnabled: false, curveSegments: 12 });
    flukeGeo.rotateX(Math.PI / 2);
    const fluke = new THREE.Mesh(flukeGeo, matFin);
    fluke.position.set(0, 0.04, -0.56);
    fluke.castShadow = true;
    tailGroup.add(fluke);

    group.add(tailGroup);
    group.userData.tail = tailGroup;
    group.userData.isOrcaTail = true;
    group.userData.hasWaterDrops = true;
});

// 22. Lightning Pigeon
enchantedBuilder.register('e_lightning', function(group, b) {
    const texElec = texGen.generateFeather('#e0f2fe', '#38bdf8');
    const matElec = new THREE.MeshStandardMaterial({
        map: texElec, color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55,
        roughness: 0.18, metalness: 0.35
    });
    const matBolt = new THREE.MeshStandardMaterial({
        color: 0xfef08a, emissive: 0x38bdf8, emissiveIntensity: 1.15, roughness: 0.12, metalness: 0.5
    });

    const parts = b._createStandardPigeonBody(group, {
        bodyMat: matElec,
        beakMat: matBolt,
        footMat: matBolt,
        eyeColor: 0xfef08a,
        eyeEmissive: true,
        skipWings: true,
        skipTail: true
    });

    // Jagged golden-cyan lightning-bolt crest on head
    for (let i = 0; i < 3; i++) {
        const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), matBolt);
        bolt.position.set((i - 1) * 0.09, 0.32 + (i === 1 ? 0.08 : 0), -0.02);
        bolt.rotation.x = -0.45;
        bolt.rotation.z = (i - 1) * -0.25;
        parts.headGroup.add(bolt);
    }

    // Crackling energy wings
    if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.createAngelWing) {
        const wingL = pigeonBuilder.createAngelWing(1, matElec, 0.92);
        wingL.position.set(0.36, 0.68, -0.04);
        const wingR = pigeonBuilder.createAngelWing(-1, matElec, 0.92);
        wingR.position.set(-0.36, 0.68, -0.04);
        group.add(wingL, wingR);
        group.userData.wingL = wingL;
        group.userData.wingR = wingR;
        group.userData.isAngelWing = true;
    }

    // Jagged lightning-bolt tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.52, -0.46);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.34), matBolt);
    t1.position.set(0.04, 0.04, -0.14);
    t1.rotation.y = 0.35;
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.36, 4), matBolt);
    t2.rotation.x = -Math.PI / 2;
    t2.position.set(-0.04, 0.06, -0.38);
    tailGroup.add(t1, t2);
    group.add(tailGroup);
    group.userData.tail = tailGroup;

    const light = new THREE.PointLight(0x38bdf8, 2.6, 8);
    light.position.set(0, 1.1, 0.2);
    group.add(light);

    group.userData.isLightningPigeon = true;
});

// 23. Prehistoric (Realistic Pteranodon)
enchantedBuilder.register('e_prehistoric', function(group, b) {
    const texHide = texGen.generateScale('#b45309', '#78350f', false);
    const matHide = new THREE.MeshStandardMaterial({ map: texHide, roughness: 0.72, metalness: 0.08 });
    const matMembrane = new THREE.MeshStandardMaterial({
        color: 0xd97706, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide
    });
    const matBeak = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.12 });
    const matEye = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.6 });

    // Sleek angled pterosaur torso (perched quadrupedal posture)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.30, 18, 16), matHide);
    torso.scale.set(0.82, 0.92, 1.42);
    torso.position.set(0, 0.62, -0.06);
    torso.rotation.x = -0.45;
    torso.castShadow = true;
    group.add(torso);

    // S-curved pterosaur neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.48, 12), matHide);
    neck.position.set(0, 0.98, 0.18);
    neck.rotation.x = 0.22;
    neck.castShadow = true;
    group.add(neck);

    // Iconic Pteranodon head: long dramatic swept-back cranial crest + long pointed toothless beak
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.26);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), matHide);
    skull.scale.set(0.76, 0.85, 1.15);
    headGroup.add(skull);

    // Long pointed toothless golden-brown beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.82, 10), matBeak);
    beak.rotation.x = Math.PI / 2 + 0.08;
    beak.position.set(0, -0.04, 0.48);
    beak.castShadow = true;
    headGroup.add(beak);

    // Dramatic swept-back bony cranial crest
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.86, 6), matHide);
    crest.scale.set(0.36, 1.0, 1.0);
    crest.rotation.x = -Math.PI * 0.44;
    crest.position.set(0, 0.12, -0.42);
    crest.castShadow = true;
    headGroup.add(crest);

    // Fierce amber reptilian eyes
    for (let s = -1; s <= 1; s += 2) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matEye);
        eye.position.set(s * 0.10, 0.04, 0.08);
        headGroup.add(eye);
    }
    group.add(headGroup);

    // Wide leathery tan/amber pterosaur wings (using dragon wing builder + isDragonWing = true)
    if (typeof pigeonBuilder !== 'undefined' && pigeonBuilder.createDragonWing) {
        const wingL = pigeonBuilder.createDragonWing(1, matMembrane, matHide, 1.05);
        wingL.position.set(0.24, 0.78, 0.08);
        const wingR = pigeonBuilder.createDragonWing(-1, matMembrane, matHide, 1.05);
        wingR.position.set(-0.24, 0.78, 0.08);
        group.add(wingL, wingR);
        group.userData.wingL = wingL;
        group.userData.wingR = wingR;
        group.userData.isDragonWing = true;
    }

    // Perched quadrupedal pterosaur stance: fore-knuckle props + hind legs grounded at y = 0
    for (let s = -1; s <= 1; s += 2) {
        // Wing-wrist forelimb prop planted on ground
        const pShoulder = new THREE.Vector3(s * 0.24, 0.74, 0.10);
        const pWrist = new THREE.Vector3(s * 0.34, 0.04, 0.26);
        group.add(b._makeBone(pShoulder, pWrist, 0.042, 0.030, matHide));

        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.12), matBeak);
        hand.position.set(s * 0.34, 0.015, 0.30);
        group.add(hand);

        // Hind leg grounded at y = 0
        const pHip = new THREE.Vector3(s * 0.16, 0.44, -0.26);
        const pFoot = new THREE.Vector3(s * 0.20, 0.03, -0.22);
        group.add(b._makeBone(pHip, pFoot, 0.046, 0.030, matHide));

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.14), matBeak);
        foot.position.set(s * 0.20, 0.014, -0.18);
        group.add(foot);
    }

    // Short stubby pterosaur tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 8), matHide);
    tail.rotation.x = -Math.PI * 0.65;
    tail.position.set(0, 0.40, -0.44);
    group.add(tail);
    group.userData.tail = tail;
});
