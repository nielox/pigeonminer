// --- ENCHANTED SILENT & ENCHANTED ULTIMATE 3D MODELS ---
// Classic JS (no ES module import/export) using global THREE, texGen, pigeonBuilder, enchantedBuilder
// Runs right after js/enchanted_pigeons.js and registers all 10 Enchanted Silent & Ultimate models.

(function () {
    if (typeof enchantedBuilder === 'undefined') {
        window.enchantedBuilder = {
            builders: {},
            register: function (id, fn) { this.builders[id] = fn; },
            has: function (id) { return !!this.builders[id]; },
            create: function (id) {
                if (this.builders[id]) return this.builders[id]();
                return null;
            }
        };
    }

    function registerEnchanted(id, fn) {
        if (typeof enchantedBuilder.register === 'function') {
            enchantedBuilder.register(id, fn);
        } else {
            if (!enchantedBuilder.builders) enchantedBuilder.builders = {};
            enchantedBuilder.builders[id] = fn;
        }
    }

    function getBump(kind) {
        return (typeof texGen !== 'undefined' && texGen.generateBumpMap) ? texGen.generateBumpMap(kind) : null;
    }

    // Helper: upgrade existing dog eyes (pepper / ozzy) to bright glowing magical eyes
    // and attach floating magic halo rings + PointLight + levitating flag
    function buildMagicDog(baseType, origEyeHex, eyeBaseColor, glowColorHex) {
        const g = pigeonBuilder.createPigeon(baseType);

        const matMagicEye = new THREE.MeshStandardMaterial({
            color: eyeBaseColor,
            emissive: glowColorHex,
            emissiveIntensity: 2.2,
            roughness: 0.06,
            metalness: 0.10
        });
        const matEyeAura = new THREE.MeshBasicMaterial({
            color: glowColorHex,
            transparent: true,
            opacity: 0.36,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const eyeMeshes = [];
        g.traverse(function (child) {
            if (child.isMesh && child.material && child.material.color) {
                if (child.material.color.getHex() === origEyeHex) {
                    eyeMeshes.push(child);
                }
            }
        });

        for (let i = 0; i < eyeMeshes.length; i++) {
            const eye = eyeMeshes[i];
            eye.material = matMagicEye;
            const aura = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), matEyeAura);
            eye.add(aura);
        }

        // Glowing floating magic halo ring beneath & subtle crown halo above
        const matHalo = new THREE.MeshStandardMaterial({
            color: eyeBaseColor,
            emissive: glowColorHex,
            emissiveIntensity: 2.4,
            roughness: 0.15,
            metalness: 0.25
        });
        const matHaloGlow = new THREE.MeshBasicMaterial({
            color: glowColorHex,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        // Lower levitation magic ring beneath paws
        const lowerHaloGroup = new THREE.Group();
        lowerHaloGroup.position.set(0, 0.05, 0.04);

        const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.026, 10, 36), matHalo);
        lowerRing.rotation.x = Math.PI / 2;
        lowerHaloGroup.add(lowerRing);

        const lowerInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 8, 32), matHaloGlow);
        lowerInnerRing.rotation.x = Math.PI / 2;
        lowerHaloGroup.add(lowerInnerRing);

        // 6 tiny orbiting arcane sparkle motes on the lower ring
        const moteGeo = new THREE.OctahedronGeometry(0.045, 0);
        for (let m = 0; m < 6; m++) {
            const ang = (m / 6) * Math.PI * 2;
            const mote = new THREE.Mesh(moteGeo, matHalo);
            mote.position.set(Math.cos(ang) * 0.58, 0.03, Math.sin(ang) * 0.58);
            lowerHaloGroup.add(mote);
        }
        g.add(lowerHaloGroup);

        // Upper floating angelic/arcane halo ring above head
        const upperHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.020, 10, 28), matHalo);
        upperHalo.rotation.x = Math.PI / 2;
        upperHalo.position.set(0, 1.44, 0.46);
        g.add(upperHalo);

        const upperHaloAura = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 8, 28), matHaloGlow);
        upperHaloAura.rotation.x = Math.PI / 2;
        upperHaloAura.position.set(0, 1.44, 0.46);
        g.add(upperHaloAura);

        // Magical PointLight
        const magicLight = new THREE.PointLight(glowColorHex, 2.2, 7);
        magicLight.position.set(0, 0.92, 0.36);
        g.add(magicLight);

        g.userData.magicHaloLower = lowerHaloGroup;
        g.userData.magicHaloUpper = upperHalo;
        g.userData.magicLight = magicLight;
        g.userData.isLevitating = true;

        return g;
    }

    // =========================================================================
    // ENCHANTED SILENT (5 MODELS)
    // =========================================================================

    // 1. e_magic_pepper: Levitating Magic Pepper with glowing cyan-violet eyes & lavender halo
    registerEnchanted('e_magic_pepper', function () {
        return buildMagicDog('pepper', 0x3b1d0a, 0xe0f2fe, 0xc084fc);
    });

    // 2. e_magic_ozzy: Levitating Magic Ozzy with glowing golden-white eyes & golden halo
    registerEnchanted('e_magic_ozzy', function () {
        return buildMagicDog('ozzy', 0x261408, 0xfefce8, 0xfacc15);
    });

    // 3. e_zeus: Glowing all-white lightning Chinese Dragon
    registerEnchanted('e_zeus', function () {
        const g = enchantedBuilder.createChineseDragon({
            scaleBase: '#f8fafc',
            scaleEdge: '#bae6fd',
            bellyColor: 0xe0f2fe,
            maneColor: 0xffffff,
            hornColor: 0xfef08a,
            eyeColor: 0x38bdf8,
            emissive: 0xe0f2fe,
            emissiveIntensity: 0.75,
            scale: 1.25,
            lightColor: 0x7dd3fc
        });
        g.userData.isZeus = true;
        g.userData.isChineseDragon = true;
        return g;
    });

    // 4. e_laser: Sleek cyber-armored pigeon with glowing crimson-red laser emitter eyes
    registerEnchanted('e_laser', function () {
        const g = new THREE.Group();
        g.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        const texCyber = texGen.generateFeather('#334155', '#0f172a');
        const matArmorDark = new THREE.MeshStandardMaterial({
            map: texCyber,
            color: 0x1e293b,
            roughness: 0.28,
            metalness: 0.82
        });
        const matArmorSilver = new THREE.MeshStandardMaterial({
            color: 0xcbd5e1,
            roughness: 0.20,
            metalness: 0.90
        });
        const matObsidian = new THREE.MeshStandardMaterial({
            color: 0x090d14,
            roughness: 0.22,
            metalness: 0.88
        });
        const matLaserRed = new THREE.MeshStandardMaterial({
            color: 0xff2233,
            emissive: 0xff0022,
            emissiveIntensity: 3.2,
            roughness: 0.08,
            metalness: 0.15
        });
        const matLaserAura = new THREE.MeshBasicMaterial({
            color: 0xff1133,
            transparent: true,
            opacity: 0.40,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        // --- 1. Sleek armored cyber-pigeon torso ---
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), matArmorDark);
        body.scale.set(0.92, 0.88, 1.38);
        body.position.set(0, 0.58, 0.0);
        body.rotation.x = -0.10;
        body.castShadow = true;
        g.add(body);

        // Sculpted metallic silver chest plate + glowing crimson reactor core
        const chestPlate = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), matArmorSilver);
        chestPlate.scale.set(0.92, 0.92, 0.72);
        chestPlate.position.set(0, 0.58, 0.34);
        chestPlate.castShadow = true;
        g.add(chestPlate);

        const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), matObsidian);
        coreRing.position.set(0, 0.58, 0.56);
        g.add(coreRing);

        const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), matLaserRed);
        coreGlow.scale.set(1.0, 1.0, 0.45);
        coreGlow.position.set(0, 0.58, 0.56);
        g.add(coreGlow);

        // Dorsal cyber-spine ridge plates
        for (let i = 0; i < 4; i++) {
            const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18 - i * 0.02, 0.06, 0.16), matArmorSilver);
            plate.position.set(0, 0.86 - i * 0.05, 0.06 - i * 0.18);
            plate.rotation.x = -0.25;
            g.add(plate);
        }

        // --- 2. Armored neck & sleek cyber-helmeted head ---
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.32, 16), matObsidian);
        neck.position.set(0, 0.88, 0.28);
        neck.rotation.x = 0.18;
        neck.castShadow = true;
        g.add(neck);

        const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 24), matArmorSilver);
        neckCollar.rotation.x = Math.PI / 2 + 0.16;
        neckCollar.position.set(0, 0.80, 0.29);
        g.add(neckCollar);

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.12, 0.34);
        g.add(headGroup);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), matArmorDark);
        skull.scale.set(0.95, 0.96, 1.12);
        skull.castShadow = true;
        headGroup.add(skull);

        // Swept-back silver cyber-crest fin on crown
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.34), matArmorSilver);
        crest.position.set(0, 0.20, -0.02);
        crest.rotation.x = -0.24;
        headGroup.add(crest);

        const crestStrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.28), matLaserRed);
        crestStrip.position.set(0, 0.25, -0.03);
        crestStrip.rotation.x = -0.24;
        headGroup.add(crestStrip);

        // Dark titanium wraparound visor housing for the laser emitter eyes
        const visorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.115, 0.16), matObsidian);
        visorHousing.position.set(0, 0.035, 0.155);
        headGroup.add(visorHousing);

        // Twin glowing crimson-red laser emitter eyes + eyeLAnchor / eyeRAnchor
        const eyeLAnchor = new THREE.Object3D();
        const eyeRAnchor = new THREE.Object3D();

        for (let s = -1; s <= 1; s += 2) {
            // Metallic emitter bezel ring
            const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 10, 18), matArmorSilver);
            bezel.position.set(s * 0.105, 0.035, 0.232);
            headGroup.add(bezel);

            // Bright glowing crimson laser emitter lens
            const lens = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), matLaserRed);
            lens.scale.set(1.0, 1.0, 0.65);
            lens.position.set(s * 0.105, 0.035, 0.228);
            headGroup.add(lens);

            // Additive crimson glow halo on each emitter eye
            const aura = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), matLaserAura);
            aura.position.set(s * 0.105, 0.035, 0.24);
            headGroup.add(aura);
        }

        eyeLAnchor.position.set(0.105, 0.035, 0.255);
        eyeRAnchor.position.set(-0.105, 0.035, 0.255);
        headGroup.add(eyeLAnchor);
        headGroup.add(eyeRAnchor);

        g.userData.eyeLAnchor = eyeLAnchor;
        g.userData.eyeRAnchor = eyeRAnchor;

        // Sleek chrome metallic beak
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.22, 12), matArmorSilver);
        beak.rotation.x = Math.PI / 2 + 0.08;
        beak.position.set(0, -0.045, 0.30);
        headGroup.add(beak);

        // --- 3. Cyber-armored folded wings with glowing crimson energy veins ---
        for (let s = -1; s <= 1; s += 2) {
            const wingGroup = new THREE.Group();
            wingGroup.position.set(s * 0.38, 0.62, -0.02);

            const wingPlate = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), matArmorDark);
            wingPlate.scale.set(0.32, 0.78, 1.70);
            wingPlate.rotation.x = -0.12;
            wingPlate.rotation.z = -s * 0.14;
            wingPlate.castShadow = true;
            wingGroup.add(wingPlate);

            const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.56), matArmorSilver);
            wingTrim.position.set(s * 0.08, 0.04, 0.02);
            wingTrim.rotation.x = -0.12;
            wingGroup.add(wingTrim);

            const wingLaserStrip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 0.48), matLaserRed);
            wingLaserStrip.position.set(s * 0.095, -0.02, -0.02);
            wingLaserStrip.rotation.x = -0.12;
            wingGroup.add(wingLaserStrip);

            g.add(wingGroup);
            if (s === 1) g.userData.wingL = wingGroup;
            else g.userData.wingR = wingGroup;
        }

        // --- 4. Angular armored cyber-tail ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.44, -0.54);
        tailGroup.rotation.x = -0.18;

        const tailMain = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.54), matObsidian);
        tailMain.position.set(0, 0, -0.25);
        tailMain.castShadow = true;
        tailGroup.add(tailMain);

        const tailTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.12), matLaserRed);
        tailTrim.position.set(0, 0.02, -0.46);
        tailGroup.add(tailTrim);

        g.add(tailGroup);
        g.userData.tail = tailGroup;

        // --- 5. Articulated metallic silver-black cyber legs grounded cleanly at y = 0 ---
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.024, 0.24, 10), matArmorSilver);
            leg.position.set(s * 0.15, 0.13, 0.04);
            leg.castShadow = true;
            g.add(leg);

            const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), matObsidian);
            ankle.position.set(s * 0.15, 0.04, 0.04);
            g.add(ankle);

            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.15), matArmorSilver);
                toe.position.set(s * 0.15 + t * 0.038, 0.012, 0.10);
                toe.rotation.y = t * 0.34;
                g.add(toe);
            }
        }

        // Crimson eye-emitter PointLight
        const laserLight = new THREE.PointLight(0xff1133, 2.4, 7);
        laserLight.position.set(0, 1.15, 0.72);
        g.add(laserLight);
        g.userData.laserLight = laserLight;

        g.userData.isLaserPigeon = true;
        return g;
    });

    // 5. e_fluffy: Ultra-fluffy adorable cloud-like puffball pigeon (16 overlapping wooly puffs)
    registerEnchanted('e_fluffy', function () {
        const g = new THREE.Group();
        g.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        const matPuffWhite = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfff8eb,
            emissiveIntensity: 0.14,
            roughness: 0.92,
            metalness: 0.02
        });
        const matPuffCream = new THREE.MeshStandardMaterial({
            color: 0xfef7ec,
            emissive: 0xfdebd0,
            emissiveIntensity: 0.12,
            roughness: 0.94,
            metalness: 0.01
        });
        const matPuffPearl = new THREE.MeshStandardMaterial({
            color: 0xf5f3ff,
            emissive: 0xede9fe,
            emissiveIntensity: 0.14,
            roughness: 0.88,
            metalness: 0.04
        });
        const matKawaiiEye = new THREE.MeshStandardMaterial({
            color: 0x050507,
            roughness: 0.04,
            metalness: 0.25
        });
        const matSparkle = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matBlush = new THREE.MeshStandardMaterial({
            color: 0xf9a8d4,
            emissive: 0xf472b6,
            emissiveIntensity: 0.22,
            roughness: 0.85
        });
        const matOrange = new THREE.MeshStandardMaterial({
            color: 0xfb923c,
            roughness: 0.38,
            metalness: 0.05
        });

        // 16 overlapping soft pearly-white / cream wooly feather puffs forming an irresistibly round cloud borb
        const puffSpecs = [
            // Core & chest cloud puffs (1-6)
            [ 0.00, 0.54,  0.00, 0.44, matPuffWhite],
            [ 0.00, 0.50,  0.28, 0.34, matPuffCream],
            [ 0.26, 0.52,  0.14, 0.30, matPuffWhite],
            [-0.26, 0.52,  0.14, 0.30, matPuffWhite],
            [ 0.24, 0.50, -0.18, 0.31, matPuffCream],
            [-0.24, 0.50, -0.18, 0.31, matPuffCream],
            // Upper back, belly & cloud skirt puffs (7-12)
            [ 0.00, 0.68, -0.16, 0.32, matPuffPearl],
            [ 0.00, 0.46, -0.34, 0.29, matPuffWhite],
            [ 0.20, 0.36,  0.10, 0.24, matPuffCream],
            [-0.20, 0.36,  0.10, 0.24, matPuffCream],
            [ 0.00, 0.35,  0.24, 0.25, matPuffWhite],
            [ 0.00, 0.36, -0.14, 0.26, matPuffPearl],
            // Plush collar & crown cloud puffs (13-16)
            [ 0.17, 0.78,  0.14, 0.23, matPuffWhite],
            [-0.17, 0.78,  0.14, 0.23, matPuffWhite],
            [ 0.00, 0.78,  0.24, 0.25, matPuffCream],
            [ 0.00, 1.18,  0.14, 0.22, matPuffPearl]
        ];
        const puffGeo = new THREE.SphereGeometry(1, 20, 16);
        for (let i = 0; i < puffSpecs.length; i++) {
            const p = puffSpecs[i];
            const puff = new THREE.Mesh(puffGeo, p[4]);
            puff.scale.setScalar(p[3]);
            puff.position.set(p[0], p[1], p[2]);
            puff.castShadow = true;
            puff.receiveShadow = true;
            g.add(puff);
        }

        // Adorable oversized round fluffy head
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.94, 0.18);
        g.add(headGroup);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), matPuffWhite);
        head.scale.set(1.06, 0.98, 1.02);
        head.castShadow = true;
        headGroup.add(head);

        // Two fluffy cheek wool tufts
        for (let s = -1; s <= 1; s += 2) {
            const cheekFluff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), matPuffCream);
            cheekFluff.position.set(s * 0.24, -0.06, 0.06);
            headGroup.add(cheekFluff);
        }

        // Huge glossy kawaii sparkle eyes with DOUBLE catchlights + rosy pink cheeks
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 24), matKawaiiEye);
            eye.scale.set(1.0, 1.05, 0.90);
            eye.position.set(s * 0.165, 0.03, 0.265);
            headGroup.add(eye);

            // Large top-right catchlight sparkle
            const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 14), matSparkle);
            catchBig.position.set(0.038, 0.044, 0.095);
            eye.add(catchBig);

            // Smaller bottom-left catchlight sparkle
            const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), matSparkle);
            catchSmall.position.set(-0.038, -0.040, 0.098);
            eye.add(catchSmall);

            // Soft rosy pink cheek oval
            const blush = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), matBlush);
            blush.scale.set(1.32, 0.62, 0.45);
            blush.position.set(s * 0.215, -0.082, 0.260);
            blush.rotation.y = s * 0.36;
            headGroup.add(blush);
        }

        // Tiny cute rounded orange beak
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.13, 16), matOrange);
        beak.rotation.x = Math.PI / 2 + 0.06;
        beak.position.set(0, -0.025, 0.38);
        headGroup.add(beak);

        const beakTip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), matOrange);
        beakTip.position.set(0, -0.028, 0.415);
        headGroup.add(beakTip);

        // Cozy little puffy cloud wings
        for (let s = -1; s <= 1; s += 2) {
            const wingGroup = new THREE.Group();
            wingGroup.position.set(s * 0.48, 0.54, -0.02);

            const w1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), matPuffWhite);
            w1.scale.set(0.55, 0.85, 1.15);
            w1.castShadow = true;
            wingGroup.add(w1);

            const w2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), matPuffCream);
            w2.position.set(s * 0.02, -0.04, -0.14);
            wingGroup.add(w2);

            g.add(wingGroup);
            if (s === 1) g.userData.wingL = wingGroup;
            else g.userData.wingR = wingGroup;
        }

        // Cute fluffy pom-pom cloud tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.46, -0.52);
        const tailPuff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), matPuffWhite);
        tailPuff.scale.set(1.05, 0.88, 1.15);
        tailPuff.castShadow = true;
        tailGroup.add(tailPuff);
        g.add(tailGroup);
        g.userData.tail = tailGroup;

        // Tiny orange feet grounded cleanly at y = 0
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.14, 10), matOrange);
            leg.position.set(s * 0.14, 0.08, 0.04);
            g.add(leg);

            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), matOrange);
                toe.scale.set(0.85, 0.55, 2.1);
                toe.position.set(s * 0.14 + t * 0.034, 0.014, 0.085);
                toe.rotation.y = t * 0.38;
                g.add(toe);
            }
        }

        // Soft cloud-white halo light
        const softLight = new THREE.PointLight(0xfffbeb, 1.2, 5);
        softLight.position.set(0, 0.9, 0.3);
        g.add(softLight);

        return g;
    });

    // =========================================================================
    // ENCHANTED ULTIMATES (5 MODELS)
    // =========================================================================

    // 6. e_lava_dragon: Magma Chinese Dragon that loops around the rock every 10s
    registerEnchanted('e_lava_dragon', function () {
        const g = enchantedBuilder.createChineseDragon({
            scaleBase: '#dc2626',
            scaleEdge: '#450a0a',
            bellyColor: 0xf59e0b,
            maneColor: 0xff6600,
            hornColor: 0xfef08a,
            eyeColor: 0xffff00,
            emissive: 0x991b1b,
            emissiveIntensity: 0.85,
            magma: true,
            scale: 1.4,
            lightColor: 0xff4500
        });
        g.userData.isLavaDragon = true;
        g.userData.isLoopingDragon = true;
        g.userData.isFire = true;
        g.userData.isChineseDragon = true;
        return g;
    });

    // 7. e_river_god: Turquoise-cyan Chinese Dragon that loops around the rock with water all around it
    registerEnchanted('e_river_god', function () {
        const g = enchantedBuilder.createChineseDragon({
            scaleBase: '#0d9488',
            scaleEdge: '#042f2e',
            bellyColor: 0x67e8f9,
            maneColor: 0x38bdf8,
            hornColor: 0xe0f2fe,
            eyeColor: 0x00ffff,
            emissive: 0x0e7490,
            emissiveIntensity: 0.65,
            scale: 1.4,
            lightColor: 0x22d3ee
        });
        g.userData.isRiverGod = true;
        g.userData.isLoopingDragon = true;
        g.userData.hasWaterDrops = true;
        g.userData.isChineseDragon = true;
        return g;
    });

    // 8. e_rainbow_dragon: Majestic winged quadrupedal Rainbow Dragon (scale 1.38)
    // Iridescent rainbow-shifting materials in userData.rainbowMats, crystalline horns,
    // massive sweeping wings (isUltimateWing = true), glowing mouthAnchor.
    registerEnchanted('e_rainbow_dragon', function () {
        const g = new THREE.Group();
        g.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        const dragonRoot = new THREE.Group();
        dragonRoot.scale.setScalar(1.38);
        g.add(dragonRoot);

        const texRainbow = texGen.generateRainbow();
        const scaleBump = getBump('scale');
        const matScales = new THREE.MeshStandardMaterial({
            map: texRainbow,
            bumpMap: scaleBump,
            bumpScale: 0.05,
            envMapIntensity: 1.8,
            color: 0xff55bb,
            emissive: 0x6622aa,
            emissiveIntensity: 0.58,
            roughness: 0.20,
            metalness: 0.62
        });
        const matBelly = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0x443399,
            emissiveIntensity: 0.42,
            roughness: 0.24,
            metalness: 0.52,
            envMapIntensity: 1.55
        });
        const matWingMembrane = new THREE.MeshStandardMaterial({
            map: texRainbow,
            bumpMap: scaleBump,
            bumpScale: 0.032,
            envMapIntensity: 1.6,
            color: 0x38bdf8,
            emissive: 0x7c3aed,
            emissiveIntensity: 0.68,
            roughness: 0.18,
            metalness: 0.38,
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide
        });
        const matCrystal = new THREE.MeshStandardMaterial({
            color: 0xe8f7ff,
            emissive: 0xec4899,
            emissiveIntensity: 1.05,
            roughness: 0.06,
            metalness: 0.45,
            envMapIntensity: 2.1,
            transparent: true,
            opacity: 0.88,
            flatShading: true
        });
        const matAurora = new THREE.MeshStandardMaterial({
            color: 0xa5f3fc,
            emissive: 0xc084fc,
            emissiveIntensity: 1.45,
            roughness: 0.08,
            metalness: 0.35,
            envMapIntensity: 2.0,
            transparent: true,
            opacity: 0.82
        });
        const matGlow = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0x22d3ee,
            emissiveIntensity: 1.85,
            roughness: 0.06,
            metalness: 0.28,
            envMapIntensity: 2.1,
            flatShading: true
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.15,
            envMapIntensity: 2.5,
            transparent: true,
            opacity: 0.36,
            depthWrite: false
        });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matClaw = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            emissive: 0xc084fc,
            emissiveIntensity: 0.38,
            roughness: 0.14,
            metalness: 0.78,
            envMapIntensity: 1.7
        });

        const rainbowMats = [matScales, matBelly, matWingMembrane, matCrystal, matAurora, matGlow];

        // --- 1. Sculpted muscular quadrupedal dragon torso ---
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), matScales);
        chest.scale.set(0.92, 0.96, 1.32);
        chest.position.set(0, 0.84, 0.22);
        chest.castShadow = true;
        dragonRoot.add(chest);

        const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), matScales);
        abdomen.scale.set(0.88, 0.84, 1.48);
        abdomen.position.set(0, 0.76, -0.34);
        abdomen.castShadow = true;
        dragonRoot.add(abdomen);

        // Armored prismatic belly plates
        for (let b = 0; b < 5; b++) {
            const plate = new THREE.Mesh(new THREE.SphereGeometry(0.24 - b * 0.015, 14, 10), matBelly);
            plate.scale.set(1.05, 0.38, 0.78);
            plate.position.set(0, 0.56 - b * 0.01, 0.42 - b * 0.22);
            dragonRoot.add(plate);
        }

        // Crystalline dorsal ridge spines along back
        for (let d = 0; d < 6; d++) {
            const spine = new THREE.Mesh(new THREE.OctahedronGeometry(0.085 - d * 0.006, 0), matCrystal);
            spine.scale.set(0.45, 2.2, 0.85);
            spine.position.set(0, 1.24 - d * 0.04, 0.38 - d * 0.22);
            spine.rotation.x = -0.36;
            dragonRoot.add(spine);
        }

        // --- 2. 4 powerful clawed dragon legs grounded cleanly at y = 0 ---
        const legSpecs = [
            { x:  0.34, z:  0.38, front: true },
            { x: -0.34, z:  0.38, front: true },
            { x:  0.32, z: -0.44, front: false },
            { x: -0.32, z: -0.44, front: false }
        ];
        for (let i = 0; i < legSpecs.length; i++) {
            const ls = legSpecs[i];
            const pHip = new THREE.Vector3(ls.x, 0.74, ls.z);
            const pKnee = new THREE.Vector3(ls.x * 1.12, 0.40, ls.z + (ls.front ? 0.08 : -0.10));
            const pAnkle = new THREE.Vector3(ls.x * 1.06, 0.07, ls.z + (ls.front ? 0.14 : -0.02));

            dragonRoot.add(pigeonBuilder.makeBoneSegment(pHip, pKnee, 0.13, 0.095, matScales));
            dragonRoot.add(pigeonBuilder.makeBoneSegment(pKnee, pAnkle, 0.09, 0.068, matScales));

            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), matScales);
            paw.scale.set(1.12, 0.52, 1.38);
            paw.position.set(pAnkle.x, 0.052, pAnkle.z + 0.05);
            paw.castShadow = true;
            dragonRoot.add(paw);

            // 3 crystalline claws resting at y = 0
            for (let c = -1; c <= 1; c++) {
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.13, 6), matClaw);
                claw.rotation.x = Math.PI / 2 + 0.15;
                claw.rotation.z = -c * 0.22;
                claw.position.set(pAnkle.x + c * 0.052, 0.032, pAnkle.z + 0.18);
                dragonRoot.add(claw);
            }
        }

        // --- 3. Graceful arched dragon neck ---
        const neckPts = [
            new THREE.Vector3(0, 0.96, 0.54),
            new THREE.Vector3(0, 1.24, 0.74),
            new THREE.Vector3(0, 1.54, 0.84),
            new THREE.Vector3(0, 1.76, 0.94)
        ];
        for (let n = 0; n < neckPts.length - 1; n++) {
            const r1 = 0.22 - n * 0.03;
            const r2 = 0.19 - n * 0.03;
            dragonRoot.add(pigeonBuilder.makeBoneSegment(neckPts[n], neckPts[n + 1], r1, r2, matScales));

            const mid = neckPts[n].clone().add(neckPts[n + 1]).multiplyScalar(0.5);
            const nCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), matCrystal);
            nCrest.scale.set(0.4, 1.9, 0.75);
            nCrest.position.set(mid.x, mid.y + 0.12, mid.z - 0.12);
            nCrest.rotation.x = -0.65;
            dragonRoot.add(nCrest);
        }

        // --- 4. Sculpted Rainbow Dragon head, crystalline horns & glowing mouthAnchor ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.80, 0.98);
        dragonRoot.add(headGroup);

        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), matScales);
        cranium.scale.set(1.02, 0.88, 1.28);
        cranium.castShadow = true;
        headGroup.add(cranium);

        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.42), matScales);
        snout.position.set(0, 0.01, 0.30);
        snout.castShadow = true;
        headGroup.add(snout);

        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.38), matBelly);
        lowerJaw.position.set(0, -0.095, 0.26);
        lowerJaw.rotation.x = 0.16;
        headGroup.add(lowerJaw);

        // Glowing prismatic throat inside mouth
        const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 12), matGlow);
        throatGlow.scale.set(0.85, 0.60, 1.35);
        throatGlow.position.set(0, -0.04, 0.25);
        headGroup.add(throatGlow);

        // Faceted jewel eyes & gleaming prismatic crystal horns
        for (let s = -1; s <= 1; s += 2) {
            // Faceted jewel iris encased in glossy specular corneal dome
            const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.048, 0), matGlow);
            eye.scale.set(0.88, 0.96, 1.12);
            eye.position.set(s * 0.145, 0.065, 0.14);
            headGroup.add(eye);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 16), matCornea);
            cornea.scale.set(0.95, 1.0, 1.12);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), matCatch);
            catchLight.position.set(s * 0.022, 0.022, 0.042);
            eye.add(catchLight);

            // Gleaming faceted prismatic crystal horns (base collar + primary & secondary crystal prisms)
            const hornCollar = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 6, 8), matAurora);
            hornCollar.position.set(s * 0.11, 0.14, -0.04);
            hornCollar.rotation.x = 0.65;
            hornCollar.rotation.y = s * 0.30;
            headGroup.add(hornCollar);

            const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.60, 6), matCrystal);
            horn1.position.set(s * 0.14, 0.24, -0.20);
            horn1.rotation.x = -0.95;
            horn1.rotation.z = -s * 0.26;
            horn1.castShadow = true;
            headGroup.add(horn1);

            // Faceted prismatic crystal tip shard crowning the main horn
            const hornPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), matAurora);
            hornPrism.scale.set(0.75, 2.2, 0.75);
            hornPrism.position.set(s * 0.22, 0.40, -0.44);
            hornPrism.rotation.x = -0.95;
            hornPrism.rotation.z = -s * 0.26;
            headGroup.add(hornPrism);

            const horn2 = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.34, 6), matCrystal);
            horn2.position.set(s * 0.21, 0.09, -0.15);
            horn2.rotation.x = -1.15;
            horn2.rotation.z = -s * 0.52;
            headGroup.add(horn2);
        }

        // Luminous iridescent aurora halo ring behind its head
        const auroraHalo = new THREE.Group();
        auroraHalo.position.set(0, 0.20, -0.22);
        auroraHalo.rotation.x = -0.16;
        headGroup.add(auroraHalo);

        const auroraOuterRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.016, 10, 36), matAurora);
        auroraHalo.add(auroraOuterRing);

        const auroraInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.010, 8, 32), matCrystal);
        auroraHalo.add(auroraInnerRing);

        const auroraRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 6, 36), matWingMembrane);
        auroraRibbon.scale.set(1.0, 1.0, 0.22);
        auroraHalo.add(auroraRibbon);

        for (let st = 0; st < 10; st++) {
            const ang = (st / 10) * Math.PI * 2;
            const starMote = new THREE.Mesh(
                new THREE.OctahedronGeometry(st % 2 === 0 ? 0.034 : 0.022, 0),
                st % 2 === 0 ? matGlow : matCrystal
            );
            starMote.scale.set(0.85, 1.35, 0.85);
            starMote.position.set(Math.cos(ang) * 0.39, Math.sin(ang) * 0.39, 0);
            starMote.rotation.z = ang;
            auroraHalo.add(starMote);
        }

        // Mouth anchor for dazzling rainbow beam emitted by engine.js
        const mouthAnchor = new THREE.Object3D();
        mouthAnchor.position.set(0, -0.04, 0.54);
        headGroup.add(mouthAnchor);
        g.userData.mouthAnchor = mouthAnchor;

        // --- 5. MASSIVE SWEEPING PRISMATIC WINGS ---
        const wingL = pigeonBuilder.createDragonWing(1, matWingMembrane, matCrystal, 1.58);
        wingL.position.set(0.36, 1.06, 0.22);
        wingL.rotation.z = 0.22;
        dragonRoot.add(wingL);

        const wingR = pigeonBuilder.createDragonWing(-1, matWingMembrane, matCrystal, 1.58);
        wingR.position.set(-0.36, 1.06, 0.22);
        wingR.rotation.z = -0.22;
        dragonRoot.add(wingR);

        g.userData.wingL = wingL;
        g.userData.wingR = wingR;
        g.userData.isDragonWing = true;
        g.userData.isUltimateWing = true;

        // --- 6. Sinuous multi-segment tail with crystalline prism spade tip ---
        const tailRoot = new THREE.Group();
        tailRoot.position.set(0, 0.72, -0.76);
        dragonRoot.add(tailRoot);

        let prevPt = new THREE.Vector3(0, 0, 0);
        const tailPts = [
            new THREE.Vector3( 0.04, -0.05, -0.34),
            new THREE.Vector3( 0.09, -0.08, -0.68),
            new THREE.Vector3( 0.04, -0.04, -1.02),
            new THREE.Vector3(-0.05,  0.04, -1.32),
            new THREE.Vector3(-0.08,  0.18, -1.58)
        ];
        for (let i = 0; i < tailPts.length; i++) {
            const pt = tailPts[i];
            const r1 = 0.20 - i * 0.030;
            const r2 = Math.max(0.04, r1 - 0.030);
            tailRoot.add(pigeonBuilder.makeBoneSegment(prevPt, pt, r1, r2, matScales));

            const mid = prevPt.clone().add(pt).multiplyScalar(0.5);
            const tSp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 - i * 0.005, 0), matCrystal);
            tSp.scale.set(0.42, 1.9, 0.85);
            tSp.position.set(mid.x, mid.y + r1 * 0.9, mid.z);
            tSp.rotation.x = -0.45;
            tailRoot.add(tSp);
            prevPt = pt;
        }

        const tailCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matCrystal);
        tailCrystal.scale.set(0.95, 0.35, 1.85);
        tailCrystal.position.copy(prevPt).add(new THREE.Vector3(0, 0.05, -0.14));
        tailRoot.add(tailCrystal);

        g.userData.tail = tailRoot;

        // Radiant rainbow aura PointLight
        const rainbowLight = new THREE.PointLight(0xffffff, 2.8, 11);
        rainbowLight.position.set(0, 1.85, 0.8);
        g.add(rainbowLight);
        g.userData.rainbowLight = rainbowLight;

        g.userData.rainbowMats = rainbowMats;
        g.userData.isRainbowDragon = true;
        g.userData.isUltimateDragon = true;

        return g;
    });

    // 9. e_the_cat: A BIG CAT (scale 1.75, grounded cleanly on 4 muscular paws)
    // Sleek majestic charcoal-gold striped big cat with animated swiping front paws (pawL, pawR),
    // swishing tail, pointed ears, glowing fierce amber eyes, and long whiskers!
    registerEnchanted('e_the_cat', function () {
        const g = new THREE.Group();
        g.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        const catRoot = new THREE.Group();
        catRoot.scale.setScalar(1.75);
        g.add(catRoot);

        const texCoat = texGen.generateFeather('#c88a36', '#7c4d18');
        const furBump = getBump('fur');
        const matCoat = new THREE.MeshStandardMaterial({
            map: texCoat,
            bumpMap: furBump,
            bumpScale: 0.045,
            color: 0xdca048,
            roughness: 0.74,
            metalness: 0.05
        });
        const matStripe = new THREE.MeshStandardMaterial({
            bumpMap: furBump,
            bumpScale: 0.035,
            color: 0x1c1917,
            roughness: 0.80,
            metalness: 0.06
        });
        const matBelly = new THREE.MeshStandardMaterial({
            bumpMap: furBump,
            bumpScale: 0.042,
            color: 0xfff6dc,
            roughness: 0.84,
            metalness: 0.02
        });
        const matInnerEar = new THREE.MeshStandardMaterial({
            bumpMap: furBump,
            bumpScale: 0.022,
            color: 0xf4a6b8,
            emissive: 0x5c1d2e,
            emissiveIntensity: 0.10,
            roughness: 0.92,
            metalness: 0.0
        });
        const matNose = new THREE.MeshStandardMaterial({
            color: 0xc96b78,
            roughness: 0.38,
            metalness: 0.06
        });
        const matEmeraldIris = new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 1.45,
            roughness: 0.05,
            metalness: 0.20,
            envMapIntensity: 1.9
        });
        const matAmberEye = new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.65,
            roughness: 0.05,
            metalness: 0.22,
            envMapIntensity: 1.9
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.14,
            envMapIntensity: 2.5,
            transparent: true,
            opacity: 0.36,
            depthWrite: false
        });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x050507 });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matWhisker = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.30,
            metalness: 0.12
        });
        const matClaw = new THREE.MeshStandardMaterial({
            color: 0xfefce8,
            roughness: 0.20,
            metalness: 0.32
        });

        // --- 1. Sleek muscular feline torso + dark charcoal tiger/tabby stripes ---
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), matCoat);
        chest.scale.set(0.84, 0.90, 1.18);
        chest.position.set(0, 0.56, 0.24);
        chest.castShadow = true;
        catRoot.add(chest);

        const midBody = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.72, 20), matCoat);
        midBody.rotation.x = Math.PI / 2;
        midBody.scale.set(0.96, 1.0, 0.92);
        midBody.position.set(0, 0.55, -0.06);
        midBody.castShadow = true;
        catRoot.add(midBody);

        const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), matCoat);
        haunch.scale.set(0.88, 0.92, 1.12);
        haunch.position.set(0, 0.55, -0.36);
        haunch.castShadow = true;
        catRoot.add(haunch);

        // Warm cream belly & fluffy layered cream chest ruff
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), matBelly);
        belly.scale.set(0.85, 0.55, 2.25);
        belly.position.set(0, 0.38, 0.0);
        catRoot.add(belly);

        const ruffSpecs = [
            { x:  0.00, y: 0.62, z: 0.47, rx: 0.96, ry: 0.92, rz: 0.76, r: 0.21 },
            { x:  0.00, y: 0.50, z: 0.52, rx: 0.88, ry: 0.96, rz: 0.70, r: 0.19 },
            { x:  0.00, y: 0.39, z: 0.50, rx: 0.72, ry: 0.82, rz: 0.64, r: 0.15 },
            { x:  0.14, y: 0.56, z: 0.44, rx: 0.76, ry: 0.92, rz: 0.68, r: 0.16 },
            { x: -0.14, y: 0.56, z: 0.44, rx: 0.76, ry: 0.92, rz: 0.68, r: 0.16 }
        ];
        for (let rf = 0; rf < ruffSpecs.length; rf++) {
            const rs = ruffSpecs[rf];
            const ruffPuff = new THREE.Mesh(new THREE.SphereGeometry(rs.r, 16, 14), matBelly);
            ruffPuff.scale.set(rs.rx, rs.ry, rs.rz);
            ruffPuff.position.set(rs.x, rs.y, rs.z);
            ruffPuff.castShadow = true;
            catRoot.add(ruffPuff);
        }

        // Bold charcoal stripes wrapping over back and flanks
        for (let st = 0; st < 6; st++) {
            const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.026, 8, 22, Math.PI * 1.15), matStripe);
            stripe.position.set(0, 0.56, 0.32 - st * 0.14);
            stripe.rotation.z = -Math.PI * 0.075;
            catRoot.add(stripe);
        }

        // --- 2. Front animated swiping legs/paws (userData.pawL & userData.pawR) ---
        for (let s = -1; s <= 1; s += 2) {
            const frontLegGroup = new THREE.Group();
            // Pivot at shoulder so swiping animations arc naturally forward
            frontLegGroup.position.set(s * 0.21, 0.52, 0.36);

            const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.32, 14), matCoat);
            upperLeg.position.set(0, -0.15, 0.01);
            upperLeg.castShadow = true;
            frontLegGroup.add(upperLeg);

            // Foreleg stripe band
            const legBand = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 6, 14), matStripe);
            legBand.rotation.x = Math.PI / 2;
            legBand.position.set(0, -0.22, 0.01);
            frontLegGroup.add(legBand);

            const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.22, 12), matCoat);
            lowerLeg.position.set(0, -0.37, 0.03);
            lowerLeg.castShadow = true;
            frontLegGroup.add(lowerLeg);

            // Muscular padded cat paw resting flush at y = 0 (local y = -0.475)
            const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), matBelly);
            pawPad.scale.set(1.06, 0.54, 1.38);
            pawPad.position.set(0, -0.476, 0.07);
            pawPad.castShadow = true;
            frontLegGroup.add(pawPad);

            // 3 sharp retractable claws peeking from the front of the paw
            for (let c = -1; c <= 1; c++) {
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.075, 6), matClaw);
                claw.rotation.x = Math.PI / 2 + 0.12;
                claw.position.set(c * 0.036, -0.49, 0.175);
                frontLegGroup.add(claw);
            }

            catRoot.add(frontLegGroup);
            if (s === 1) g.userData.pawL = frontLegGroup;
            else g.userData.pawR = frontLegGroup;
        }

        // --- 3. Muscular hind legs grounded cleanly at y = 0 ---
        for (let s = -1; s <= 1; s += 2) {
            const pHip = new THREE.Vector3(s * 0.21, 0.52, -0.38);
            const pHock = new THREE.Vector3(s * 0.22, 0.26, -0.48);
            const pFoot = new THREE.Vector3(s * 0.21, 0.05, -0.40);

            catRoot.add(pigeonBuilder.makeBoneSegment(pHip, pHock, 0.105, 0.070, matCoat));
            catRoot.add(pigeonBuilder.makeBoneSegment(pHock, pFoot, 0.068, 0.054, matCoat));

            const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.080, 14, 12), matBelly);
            hindPaw.scale.set(1.02, 0.54, 1.38);
            hindPaw.position.set(s * 0.21, 0.044, -0.35);
            hindPaw.castShadow = true;
            catRoot.add(hindPaw);
        }

        // --- 4. Strong neck & sculpted fierce feline head ---
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 16), matCoat);
        neck.position.set(0, 0.74, 0.44);
        neck.rotation.x = 0.36;
        neck.castShadow = true;
        catRoot.add(neck);

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.90, 0.56);
        catRoot.add(headGroup);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 18), matCoat);
        skull.scale.set(1.08, 0.94, 1.04);
        skull.castShadow = true;
        headGroup.add(skull);

        // Forehead charcoal tabby M-stripes
        for (let fs = -1; fs <= 1; fs++) {
            const fStripe = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.025, 0.18), matStripe);
            fStripe.position.set(fs * 0.055, 0.195, 0.04);
            fStripe.rotation.x = 0.18;
            headGroup.add(fStripe);
        }

        // Sculpted soft feline whisker pads, dimples, whiskers & chin
        for (let s = -1; s <= 1; s += 2) {
            const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), matBelly);
            muzzlePad.scale.set(1.08, 0.86, 1.06);
            muzzlePad.position.set(s * 0.068, -0.056, 0.208);
            headGroup.add(muzzlePad);

            // Tiny soft whisker-pore dimples on each pad
            for (let p = 0; p < 3; p++) {
                const pore = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), matStripe);
                pore.position.set(s * (0.088 + p * 0.014), -0.052 + (p - 1) * 0.018, 0.285 - p * 0.008);
                headGroup.add(pore);
            }

            // 3 long graceful white whiskers fanning out from each whisker pad
            for (let w = -1; w <= 1; w++) {
                const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0018, 0.36, 6), matWhisker);
                whisker.rotation.z = Math.PI / 2 - s * (0.14 + w * 0.12);
                whisker.rotation.y = -s * (0.18 - w * 0.06);
                whisker.position.set(s * 0.23, -0.055 + w * 0.024, 0.22);
                headGroup.add(whisker);
            }

            // Sharp feline canine fang peeking slightly
            const fang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.046, 6), matClaw);
            fang.rotation.x = Math.PI;
            fang.position.set(s * 0.048, -0.105, 0.23);
            headGroup.add(fang);
        }

        const chin = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), matBelly);
        chin.scale.set(1.12, 0.72, 0.92);
        chin.position.set(0, -0.115, 0.195);
        headGroup.add(chin);

        // Sculpted soft feline nose bridge + velvety heart-shaped nose pad + philtrum
        const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), matCoat);
        noseBridge.scale.set(0.95, 0.72, 1.35);
        noseBridge.position.set(0, 0.012, 0.225);
        headGroup.add(noseBridge);

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), matNose);
        nose.scale.set(1.18, 0.82, 0.76);
        nose.position.set(0, -0.016, 0.278);
        headGroup.add(nose);

        const noseTipLow = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.032, 8), matNose);
        noseTipLow.rotation.x = Math.PI;
        noseTipLow.position.set(0, -0.036, 0.282);
        headGroup.add(noseTipLow);

        // Gorgeous jewel-like glossy emerald-amber eyes with crisp vertical slit pupils & specular highlights
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 18), matEmeraldIris);
            eye.scale.set(1.12, 0.94, 0.78);
            eye.position.set(s * 0.112, 0.056, 0.195);
            eye.rotation.z = -s * 0.14;
            headGroup.add(eye);

            // Warm golden-amber inner iris ring around the vertical slit pupil
            const amberInner = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 8, 18), matAmberEye);
            amberInner.scale.set(0.92, 1.08, 0.45);
            amberInner.position.set(0, 0, 0.042);
            eye.add(amberInner);

            // Crisp vertical feline slit pupil
            const slit = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), matPupil);
            slit.scale.set(0.28, 1.18, 0.42);
            slit.position.set(0, 0, 0.042);
            eye.add(slit);

            // Glossy transparent corneal dome for realistic jewel-like sheen
            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.060, 18, 18), matCornea);
            cornea.scale.set(1.03, 1.03, 1.08);
            eye.add(cornea);

            // Bright dual specular corneal catchlight highlights
            const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), matCatch);
            catchBig.position.set(0.018, 0.020, 0.049);
            eye.add(catchBig);

            const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), matCatch);
            catchSmall.position.set(-0.015, -0.014, 0.051);
            eye.add(catchSmall);

            // Pointed triangular feline ears with velvety pink inner ear & cream ear-tuft furnishings
            const earGroup = new THREE.Group();
            earGroup.position.set(s * 0.155, 0.20, -0.02);
            earGroup.rotation.z = -s * 0.24;
            earGroup.rotation.y = s * 0.18;

            const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.23, 5), matCoat);
            earOuter.scale.set(0.90, 1.0, 0.56);
            earOuter.castShadow = true;
            earGroup.add(earOuter);

            const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.16, 5), matInnerEar);
            earInner.scale.set(0.86, 1.0, 0.40);
            earInner.position.set(0, -0.012, 0.028);
            earGroup.add(earInner);

            const earFluff = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), matBelly);
            earFluff.scale.set(1.1, 0.65, 0.65);
            earFluff.position.set(-s * 0.012, -0.065, 0.038);
            earGroup.add(earFluff);

            const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.072, 5), matStripe);
            earTip.position.set(0, 0.10, 0);
            earGroup.add(earTip);

            headGroup.add(earGroup);
        }

        // --- 5. Graceful arched striped feline tail with plush tip puff (userData.tail) ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.62, -0.58);
        catRoot.add(tailGroup);

        let tPrev = new THREE.Vector3(0, 0, 0);
        const tailPts = [
            new THREE.Vector3(0.00,  0.10, -0.22),
            new THREE.Vector3(0.02,  0.28, -0.40),
            new THREE.Vector3(0.04,  0.48, -0.48),
            new THREE.Vector3(0.02,  0.66, -0.40),
            new THREE.Vector3(0.00,  0.76, -0.28)
        ];
        for (let i = 0; i < tailPts.length; i++) {
            const pt = tailPts[i];
            const segMat = (i % 2 === 0) ? matCoat : matStripe;
            tailGroup.add(pigeonBuilder.makeBoneSegment(tPrev, pt, 0.058 - i * 0.005, 0.052 - i * 0.005, segMat));
            tPrev = pt;
        }
        // Plush feathery tail tip puff (charcoal base + soft cream tip plume)
        const tailTipBase = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), matStripe);
        tailTipBase.scale.set(0.95, 1.15, 1.25);
        tailTipBase.position.copy(tPrev);
        tailGroup.add(tailTipBase);

        const tailTipPuff = new THREE.Mesh(new THREE.SphereGeometry(0.050, 12, 10), matBelly);
        tailTipPuff.scale.set(0.90, 1.10, 1.25);
        tailTipPuff.position.copy(tPrev).add(new THREE.Vector3(0, 0.035, 0.042));
        tailGroup.add(tailTipPuff);

        g.userData.tail = tailGroup;
        g.userData.head = headGroup;

        // Warm amber eye-glow PointLight
        const catLight = new THREE.PointLight(0xf59e0b, 1.5, 6);
        catLight.position.set(0, 1.65, 1.25);
        g.add(catLight);

        g.userData.isTheCat = true;
        return g;
    });

    // 10. e_frost_dragon: Glowing white & blue Ice Chinese Dragon that shoots an ice beam
    registerEnchanted('e_frost_dragon', function () {
        const g = enchantedBuilder.createChineseDragon({
            scaleBase: '#e0f2fe',
            scaleEdge: '#0284c7',
            bellyColor: 0xffffff,
            maneColor: 0x7dd3fc,
            hornColor: 0xbae6fd,
            eyeColor: 0xffffff,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.78,
            scale: 1.4,
            lightColor: 0x67e8f9
        });
        g.userData.isFrostDragon = true;
        g.userData.isIceDragon = true;
        g.userData.isChineseDragon = true;
        return g;
    });
})();
