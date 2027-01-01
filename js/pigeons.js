// --- 3D PIGEON & CREATURE MODEL BUILDER ---
// Classic JS (no ES module import/export) using global THREE and texGen

const pigeonBuilder = {

    // Helper: safely retrieve procedural bump map from texGen if available
    _getBump: function(kind) {
        return (typeof texGen !== 'undefined' && texGen.generateBumpMap) ? texGen.generateBumpMap(kind) : null;
    },

    // Helper: create a tapered bone/limb segment connecting two 3D points
    makeBoneSegment: function(p1, p2, r1, r2, mat) {
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const len = dir.length();
        const geo = new THREE.CylinderGeometry(r2, r1, len, 10);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        mesh.castShadow = true;
        return mesh;
    },

    // Helper: realistic organic swept-back dragon/bat wing (replaces boxy planes)
    // side: +1 = left wing (extends +X), -1 = right wing (extends -X)
    createDragonWing: function(side, membraneMat, boneMat, scale) {
        scale = scale || 1.0;
        const wingGroup = new THREE.Group();
        const wingInner = new THREE.Group();

        // Key anatomical points in local +X wing plane (origin = shoulder joint)
        const pShoulder = new THREE.Vector3(0.0, 0.0, 0.0);
        const pElbow    = new THREE.Vector3(0.24, 0.14, 0.0);
        const pWrist    = new THREE.Vector3(0.46, 0.36, 0.0);
        const pTip1     = new THREE.Vector3(1.18, 0.44, 0.0); // Outer leading wingtip
        const pTip2     = new THREE.Vector3(0.98, -0.04, 0.0); // Finger 2 tip
        const pTip3     = new THREE.Vector3(0.64, -0.28, 0.0); // Finger 3 tip
        const pTip4     = new THREE.Vector3(0.28, -0.26, 0.0); // Inner finger tip

        // Leading-edge wing arm bones (shoulder -> elbow -> wrist -> outer wingtip)
        wingInner.add(this.makeBoneSegment(pShoulder, pElbow, 0.042, 0.036, boneMat));
        wingInner.add(this.makeBoneSegment(pElbow, pWrist, 0.036, 0.032, boneMat));
        wingInner.add(this.makeBoneSegment(pWrist, pTip1, 0.028, 0.010, boneMat));

        // 3 radiating finger bone struts fanning from wrist
        wingInner.add(this.makeBoneSegment(pWrist, pTip2, 0.022, 0.008, boneMat));
        wingInner.add(this.makeBoneSegment(pWrist, pTip3, 0.020, 0.008, boneMat));
        wingInner.add(this.makeBoneSegment(pWrist, pTip4, 0.018, 0.008, boneMat));

        // Wrist joint knuckle & sharp wing thumb-claw
        const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), boneMat);
        wristJoint.position.copy(pWrist);
        wingInner.add(wristJoint);

        const clawMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25, metalness: 0.4 });
        const wristClaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.14, 8), clawMat);
        wristClaw.position.set(pWrist.x + 0.03, pWrist.y + 0.07, 0.0);
        wristClaw.rotation.z = -0.35;
        wingInner.add(wristClaw);

        // Organic scalloped bat-wing membrane using THREE.Shape + quadraticCurveTo scallops
        const shape = new THREE.Shape();
        shape.moveTo(0.0, 0.02);
        shape.quadraticCurveTo(0.22, 0.18, pWrist.x, pWrist.y);
        shape.quadraticCurveTo(0.82, 0.45, pTip1.x, pTip1.y);
        // Trailing edge concave scallops between finger tips
        shape.quadraticCurveTo(0.95, 0.16, pTip2.x, pTip2.y);
        shape.quadraticCurveTo(0.74, -0.04, pTip3.x, pTip3.y);
        shape.quadraticCurveTo(0.44, -0.10, pTip4.x, pTip4.y);
        shape.quadraticCurveTo(0.14, -0.12, 0.0, -0.18);
        shape.closePath();

        const memGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.018,
            bevelEnabled: false,
            curveSegments: 12
        });
        memGeo.translate(0, 0, -0.009);
        const membrane = new THREE.Mesh(memGeo, membraneMat);
        membrane.castShadow = true;
        wingInner.add(membrane);

        // Sweep backward gracefully without negative scale (preserves outward normals)
        // side === +1 (left): rotates +0.42 rad around Y -> extends +X and sweeps -Z
        // side === -1 (right): rotates PI - 0.42 rad around Y -> extends -X and sweeps -Z
        wingInner.rotation.y = (side === 1) ? 0.42 : (Math.PI - 0.42);
        wingInner.scale.setScalar(scale);

        wingGroup.add(wingInner);
        return wingGroup;
    },

    // Helper: graceful layered feathered angel wing
    createAngelWing: function(side, featherMat, scale) {
        scale = scale || 1.0;
        const wingGroup = new THREE.Group();
        const wingInner = new THREE.Group();

        // Main outer feathered silhouette
        const shape = new THREE.Shape();
        shape.moveTo(0.0, 0.06);
        shape.quadraticCurveTo(0.32, 0.34, 0.78, 0.38);
        shape.quadraticCurveTo(0.98, 0.34, 0.94, 0.20);
        // Layered primary feather tips along trailing edge
        shape.quadraticCurveTo(0.88, 0.12, 0.80, 0.08);
        shape.quadraticCurveTo(0.72, -0.04, 0.62, -0.06);
        shape.quadraticCurveTo(0.50, -0.16, 0.40, -0.16);
        shape.quadraticCurveTo(0.24, -0.22, 0.0, -0.14);
        shape.closePath();

        const mainGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.03,
            bevelEnabled: true,
            bevelThickness: 0.01,
            bevelSize: 0.01,
            bevelSegments: 2,
            curveSegments: 12
        });
        mainGeo.translate(0, 0, -0.015);
        const mainMesh = new THREE.Mesh(mainGeo, featherMat);
        mainMesh.castShadow = true;
        wingInner.add(mainMesh);

        // Upper secondary covert feather layer for depth
        const covertShape = new THREE.Shape();
        covertShape.moveTo(0.0, 0.08);
        covertShape.quadraticCurveTo(0.28, 0.30, 0.62, 0.28);
        covertShape.quadraticCurveTo(0.54, 0.10, 0.34, 0.04);
        covertShape.quadraticCurveTo(0.16, -0.02, 0.0, -0.02);
        covertShape.closePath();

        const covertGeo = new THREE.ExtrudeGeometry(covertShape, {
            depth: 0.055,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.008,
            bevelSegments: 2,
            curveSegments: 10
        });
        covertGeo.translate(0, 0, -0.0275);
        const covertMesh = new THREE.Mesh(covertGeo, featherMat);
        wingInner.add(covertMesh);

        wingInner.rotation.y = (side === 1) ? 0.38 : (Math.PI - 0.38);
        wingInner.scale.setScalar(scale);

        wingGroup.add(wingInner);
        return wingGroup;
    },

    // Helper: Sigeon Worm Pigeon - matches real assets/sigeon-worm.png
    // Slate-grey plump pigeon head seamlessly attached to a chubby, deeply ribbed
    // horizontal slate-grey caterpillar-worm loaf resting flat on the ground (y = 0)
    createSigeonWorm: function(pigeonGroup) {
        const texSlate = texGen.generateFeather('#6b7280', '#525b68');

        const matSlate = new THREE.MeshStandardMaterial({
            map: texSlate,
            color: 0x6b7280,
            roughness: 0.72,
            metalness: 0.04
        });
        const matCrease = new THREE.MeshStandardMaterial({
            color: 0x4b5563,
            roughness: 0.82,
            metalness: 0.04
        });
        const matBeak = new THREE.MeshStandardMaterial({
            color: 0x374151,
            roughness: 0.36,
            metalness: 0.12
        });
        const matCere = new THREE.MeshStandardMaterial({
            color: 0xe5e7eb,
            roughness: 0.52,
            metalness: 0.02
        });
        const matEye = new THREE.MeshStandardMaterial({
            color: 0x050507,
            roughness: 0.05,
            metalness: 0.65
        });
        const matEyeRing = new THREE.MeshStandardMaterial({
            color: 0xcbd5e1,
            roughness: 0.65
        });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // --- 18 tight overlapping rounded oval slate-grey accordion segments ---
        // Running from front (z = +0.55) to rounded rear tail (z = -0.95),
        // swelling plumply in the middle (rx ~0.44, ry ~0.36) and resting flush on y = 0
        const segCount = 18;
        const zStart = 0.55;
        const zEnd = -0.95;
        const segGeo = new THREE.SphereGeometry(1, 24, 18);
        const creaseGeo = new THREE.TorusGeometry(1, 0.055, 10, 28);

        let prevRx = 0;
        let prevRy = 0;
        let prevZ = zStart;

        for (let i = 0; i < segCount; i++) {
            const t = i / (segCount - 1);
            const z = zStart + (zEnd - zStart) * t;

            // Smooth loaf envelope: plump rounded front, fullest middle, smooth tapered rear
            const env = 0.42 + 0.58 * Math.sin(Math.pow(t, 0.78) * Math.PI * 0.82 + 0.36);
            const rx = 0.44 * env;
            const ry = 0.36 * env;
            const rz = 0.095 + 0.035 * (1 - Math.abs(t - 0.5) * 2);

            const seg = new THREE.Mesh(segGeo, matSlate);
            seg.scale.set(rx, ry, rz);
            // Flatten bottom slightly against y = 0 so the loaf sits flush on the ground
            seg.position.set(0, ry * 0.92, z);
            seg.castShadow = true;
            seg.receiveShadow = true;
            pigeonGroup.add(seg);

            // Slightly darker grey recessed crease ring between adjacent accordion ribs
            if (i > 0) {
                const midRx = (rx + prevRx) * 0.485;
                const midRy = (ry + prevRy) * 0.485;
                const midZ = (z + prevZ) * 0.5;

                const crease = new THREE.Mesh(creaseGeo, matCrease);
                crease.scale.set(midRx, midRy, 0.42);
                crease.position.set(0, midRy * 0.94, midZ);
                pigeonGroup.add(crease);
            }

            prevRx = rx;
            prevRy = ry;
            prevZ = z;
        }

        // Rounded rear cap tucked smoothly at the very back
        const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), matSlate);
        tailCap.scale.set(1.12, 0.92, 0.85);
        tailCap.position.set(0, 0.16, zEnd - 0.04);
        tailCap.castShadow = true;
        pigeonGroup.add(tailCap);

        // --- Seamless plump slate-grey pigeon neck rising from front-top ---
        const neckRibs = [
            { y: 0.30, z: 0.54, rx: 0.25, ry: 0.10, rz: 0.23 },
            { y: 0.38, z: 0.52, rx: 0.22, ry: 0.09, rz: 0.21 },
            { y: 0.46, z: 0.50, rx: 0.19, ry: 0.085, rz: 0.19 }
        ];
        for (let i = 0; i < neckRibs.length; i++) {
            const nr = neckRibs[i];
            const nMesh = new THREE.Mesh(segGeo, matSlate);
            nMesh.scale.set(nr.rx, nr.ry, nr.rz);
            nMesh.position.set(0, nr.y, nr.z);
            nMesh.castShadow = true;
            pigeonGroup.add(nMesh);
        }

        const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.34, 20), matSlate);
        neckCore.position.set(0, 0.42, 0.50);
        neckCore.rotation.x = -0.10;
        neckCore.castShadow = true;
        pigeonGroup.add(neckCore);

        // --- Small round slate-grey pigeon head (y = 0.58, z = 0.48) ---
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), matSlate);
        head.scale.set(0.96, 1.0, 1.08);
        head.position.set(0, 0.58, 0.48);
        head.castShadow = true;
        pigeonGroup.add(head);

        // Cute glossy dark eyes with faint pale eye-ring & crisp white catchlight
        for (let s = -1; s <= 1; s += 2) {
            const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.008, 10, 20), matEyeRing);
            eyeRing.position.set(s * 0.145, 0.032, 0.115);
            eyeRing.rotation.y = s * 0.92;
            head.add(eyeRing);

            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), matEye);
            eye.position.set(s * 0.148, 0.032, 0.116);
            head.add(eye);

            const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), matCatch);
            catchDot.position.set(s * 0.014, 0.014, 0.026);
            eye.add(catchDot);
        }

        // Sleek dark-grey tapered beak angling slightly downward
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.165, 16), matBeak);
        beak.rotation.x = Math.PI / 2 + 0.22;
        beak.position.set(0, -0.025, 0.245);
        head.add(beak);

        // Crisp pale-white fleshy cere bump at the base of the beak
        const cere = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), matCere);
        cere.scale.set(1.22, 0.72, 0.92);
        cere.position.set(0, 0.016, 0.195);
        head.add(cere);
    },

    // Helper: ULTRA-CUTE plump velvety blackbird borb for 'friend'
    createCuteBlackbird: function(pigeonGroup) {
        const matVelvet = new THREE.MeshStandardMaterial({
            color: 0x18181b,
            roughness: 0.92,
            metalness: 0.04
        });
        const matWing = new THREE.MeshStandardMaterial({
            color: 0x121216,
            roughness: 0.90,
            metalness: 0.06
        });
        const matBeak = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            roughness: 0.35,
            metalness: 0.08
        });
        const matFoot = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            roughness: 0.45
        });
        const matKawaiiEye = new THREE.MeshStandardMaterial({
            color: 0x050507,
            roughness: 0.05,
            metalness: 0.2
        });
        const matSparkle = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matBlush = new THREE.MeshStandardMaterial({
            color: 0xf472b6,
            roughness: 0.9,
            metalness: 0.0
        });

        // Chubby round fluffy borb body (y = 0.48)
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 24), matVelvet);
        body.scale.set(1.06, 0.96, 1.12);
        body.position.set(0, 0.48, 0.0);
        body.castShadow = true;
        pigeonGroup.add(body);

        // Soft chest fluff puff
        const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), matVelvet);
        chestFluff.scale.set(1.02, 0.95, 0.88);
        chestFluff.position.set(0, 0.46, 0.24);
        pigeonGroup.add(chestFluff);

        // Slightly oversized cute round head (y = 0.92, z = 0.22)
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.92, 0.22);
        pigeonGroup.add(headGroup);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 24), matVelvet);
        head.scale.set(1.04, 0.98, 1.02);
        head.castShadow = true;
        headGroup.add(head);

        // Two tiny adorable curved head-tuft feathers on top
        const tuft1 = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 12), matVelvet);
        tuft1.position.set(-0.025, 0.36, 0.02);
        tuft1.rotation.z = 0.28;
        tuft1.rotation.x = -0.22;
        headGroup.add(tuft1);

        const tuft2 = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 12), matVelvet);
        tuft2.position.set(0.035, 0.345, -0.02);
        tuft2.rotation.z = -0.34;
        tuft2.rotation.x = -0.28;
        headGroup.add(tuft2);

        // ULTRA-CUTE KAWAII SPARKLE EYES + ROSY BLUSH OVALS
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 24), matKawaiiEye);
            eye.scale.set(1.0, 1.04, 0.92);
            eye.position.set(s * 0.165, 0.03, 0.255);
            headGroup.add(eye);

            // Big bright pure-white top-right starlight catchlight sphere
            const bigSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 14), matSparkle);
            bigSparkle.position.set(0.036, 0.042, 0.092);
            eye.add(bigSparkle);

            // Smaller bottom-left sparkle dot
            const smallSparkle = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), matSparkle);
            smallSparkle.position.set(-0.036, -0.036, 0.096);
            eye.add(smallSparkle);

            // Tiny soft warm rosy-pink blush oval right beneath each eye
            const blush = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), matBlush);
            blush.scale.set(1.28, 0.62, 0.45);
            blush.position.set(s * 0.205, -0.075, 0.255);
            blush.rotation.y = s * 0.35;
            headGroup.add(blush);
        }

        // Cute small bright golden-orange rounded beak
        const beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.155, 16), matBeak);
        beakUpper.rotation.x = Math.PI / 2 + 0.06;
        beakUpper.position.set(0, -0.02, 0.38);
        headGroup.add(beakUpper);

        const beakTip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), matBeak);
        beakTip.scale.set(1.0, 0.85, 1.15);
        beakTip.position.set(0, -0.025, 0.42);
        headGroup.add(beakTip);

        // Small cozy tucked round side wings
        const wingGeo = new THREE.SphereGeometry(0.22, 20, 18);
        const wingL = new THREE.Mesh(wingGeo, matWing);
        wingL.scale.set(0.32, 0.78, 1.15);
        wingL.position.set(0.42, 0.50, -0.04);
        wingL.rotation.z = -0.15;
        wingL.castShadow = true;

        const wingR = new THREE.Mesh(wingGeo, matWing);
        wingR.scale.set(0.32, 0.78, 1.15);
        wingR.position.set(-0.42, 0.50, -0.04);
        wingR.rotation.z = 0.15;
        wingR.castShadow = true;

        pigeonGroup.add(wingL, wingR);
        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;

        // Cute little fan tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.40, -0.44);
        for (let i = -1; i <= 1; i++) {
            const feather = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matWing);
            feather.scale.set(0.75, 0.22, 1.85);
            feather.position.set(i * 0.08, 0.04, -0.14);
            feather.rotation.y = -i * 0.22;
            feather.rotation.x = 0.28;
            feather.castShadow = true;
            tailGroup.add(feather);
        }
        pigeonGroup.add(tailGroup);
        pigeonGroup.userData.tail = tailGroup;

        // Two tiny golden-orange feet standing cleanly on y = 0
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), matFoot);
            leg.position.set(s * 0.14, 0.09, 0.04);
            pigeonGroup.add(leg);

            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), matFoot);
                toe.scale.set(0.85, 0.55, 2.2);
                toe.position.set(s * 0.14 + t * 0.036, 0.015, 0.09);
                toe.rotation.y = t * 0.38;
                pigeonGroup.add(toe);
            }
        }
    },

    // Helper: Shapeshifter Hidden Pigeon (Wolf -> Dragon -> Cat)
    createHiddenPigeon: function(pigeonGroup) {
        // ============================================================
        // FORM 0: STYLISH MYSTICAL WOLF-PIGEON (visible = true)
        // ============================================================
        const formWolf = new THREE.Group();
        formWolf.visible = true;

        const texWolf = texGen.generateFeather('#475569', '#1e293b');
        const matWolfBody = new THREE.MeshStandardMaterial({ map: texWolf, color: 0x475569, roughness: 0.85, metalness: 0.08 });
        const matWolfDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.08 });
        const matWolfSilver = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.78, metalness: 0.1 });
        const matWolfCyanEye = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 1.8,
            roughness: 0.1
        });
        const matWolfNose = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.25 });

        const wBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), matWolfBody);
        wBody.scale.set(0.92, 0.90, 1.38);
        wBody.position.set(0, 0.54, 0.0);
        wBody.castShadow = true;
        formWolf.add(wBody);

        const wRuff = new THREE.Mesh(new THREE.SphereGeometry(0.30, 20, 16), matWolfSilver);
        wRuff.scale.set(0.96, 0.92, 0.78);
        wRuff.position.set(0, 0.62, 0.36);
        formWolf.add(wRuff);

        const wHead = new THREE.Group();
        wHead.position.set(0, 0.96, 0.46);
        formWolf.add(wHead);

        const wSkull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), matWolfBody);
        wSkull.scale.set(1.0, 0.94, 1.08);
        wSkull.castShadow = true;
        wHead.add(wSkull);

        const wSnout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.32), matWolfDark);
        wSnout.position.set(0, -0.02, 0.26);
        wHead.add(wSnout);

        const wJaw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.26), matWolfSilver);
        wJaw.position.set(0, -0.10, 0.23);
        wHead.add(wJaw);

        const wNose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), matWolfNose);
        wNose.position.set(0, 0.01, 0.42);
        wHead.add(wNose);

        for (let s = -1; s <= 1; s += 2) {
            const wEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 10), matWolfDark);
            wEar.position.set(s * 0.15, 0.27, -0.02);
            wEar.rotation.z = -s * 0.18;
            wEar.castShadow = true;
            wHead.add(wEar);

            const wEarIn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), matWolfSilver);
            wEarIn.position.set(0, -0.02, 0.04);
            wEar.add(wEarIn);

            const wEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), matWolfCyanEye);
            wEye.position.set(s * 0.13, 0.05, 0.19);
            wHead.add(wEye);
        }

        // Fluffy mystical wolf tail
        const wTail = new THREE.Group();
        wTail.position.set(0, 0.56, -0.48);
        const wTailBase = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 14), matWolfBody);
        wTailBase.rotation.x = -Math.PI / 2.6;
        wTailBase.position.set(0, 0.14, -0.22);
        wTailBase.castShadow = true;
        wTail.add(wTailBase);

        const wTailTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matWolfSilver);
        wTailTip.scale.set(0.9, 0.9, 1.3);
        wTailTip.position.set(0, 0.28, -0.44);
        wTail.add(wTailTip);
        formWolf.add(wTail);

        // 4 grounded wolf paws standing cleanly on y = 0
        const wolfPaws = [[0.21, 0.28], [-0.21, 0.28], [0.21, -0.28], [-0.21, -0.28]];
        for (let i = 0; i < wolfPaws.length; i++) {
            const lx = wolfPaws[i][0];
            const lz = wolfPaws[i][1];
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.42, 12), matWolfDark);
            leg.position.set(lx, 0.22, lz);
            leg.castShadow = true;
            formWolf.add(leg);

            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), matWolfSilver);
            paw.scale.set(1.0, 0.52, 1.25);
            paw.position.set(lx, 0.042, lz + 0.03);
            formWolf.add(paw);
        }

        // ============================================================
        // FORM 1: COOL FIERCE MINI DRAGON (visible = false)
        // ============================================================
        const formDragon = new THREE.Group();
        formDragon.visible = false;

        const texDrag = texGen.generateScale('#991b1b', '#4c1d95', false);
        const matDragBody = new THREE.MeshStandardMaterial({
            map: texDrag,
            color: 0x991b1b,
            roughness: 0.45,
            metalness: 0.35
        });
        const matDragViolet = new THREE.MeshStandardMaterial({
            color: 0x4c1d95,
            roughness: 0.48,
            metalness: 0.35
        });
        const matDragMem = new THREE.MeshStandardMaterial({
            color: 0x7f1d1d,
            emissive: 0x450a0a,
            emissiveIntensity: 0.35,
            roughness: 0.55,
            side: THREE.DoubleSide
        });
        const matDragHorn = new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            roughness: 0.25,
            metalness: 0.72
        });
        const matDragEye = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 1.9,
            roughness: 0.1
        });

        const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.40, 24, 20), matDragBody);
        dBody.scale.set(0.90, 0.94, 1.38);
        dBody.position.set(0, 0.56, 0.0);
        dBody.castShadow = true;
        formDragon.add(dBody);

        const dBelly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), matDragHorn);
        dBelly.scale.set(0.82, 0.72, 1.22);
        dBelly.position.set(0, 0.44, 0.08);
        formDragon.add(dBelly);

        const dNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.40, 16), matDragBody);
        dNeck.position.set(0, 0.84, 0.38);
        dNeck.rotation.x = 0.35;
        dNeck.castShadow = true;
        formDragon.add(dNeck);

        const dHead = new THREE.Group();
        dHead.position.set(0, 1.06, 0.52);
        formDragon.add(dHead);

        const dSkull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 18), matDragBody);
        dSkull.scale.set(0.95, 0.90, 1.15);
        dSkull.castShadow = true;
        dHead.add(dSkull);

        const dSnout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), matDragViolet);
        dSnout.position.set(0, -0.02, 0.24);
        dHead.add(dSnout);

        for (let s = -1; s <= 1; s += 2) {
            // Curved golden dragon horns
            const hBase = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 10), matDragHorn);
            hBase.position.set(s * 0.12, 0.22, -0.05);
            hBase.rotation.x = -0.52;
            hBase.rotation.z = -s * 0.25;
            dHead.add(hBase);

            const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 10), matDragHorn);
            hTip.position.set(s * 0.18, 0.34, -0.17);
            hTip.rotation.x = -0.88;
            hTip.rotation.z = -s * 0.35;
            dHead.add(hTip);

            // Glowing amber dragon eyes
            const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), matDragEye);
            dEye.position.set(s * 0.14, 0.05, 0.16);
            dHead.add(dEye);
        }

        // Sculpted bat-dragon wings via createDragonWing
        const dWingL = this.createDragonWing(1, matDragMem, matDragViolet, 0.92);
        dWingL.position.set(0.30, 0.72, -0.04);
        const dWingR = this.createDragonWing(-1, matDragMem, matDragViolet, 0.92);
        dWingR.position.set(-0.30, 0.72, -0.04);
        formDragon.add(dWingL, dWingR);

        // Barbed dragon tail
        const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.92, 14), matDragBody);
        dTail.rotation.x = -Math.PI / 2 + 0.15;
        dTail.position.set(0, 0.46, -0.82);
        dTail.castShadow = true;
        formDragon.add(dTail);

        const dBarb = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), matDragHorn);
        dBarb.rotation.x = -Math.PI / 2;
        dBarb.position.set(0, 0.40, -1.32);
        formDragon.add(dBarb);

        // Grounded clawed dragon feet on y = 0
        for (let s = -1; s <= 1; s += 2) {
            const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.34, 12), matDragViolet);
            dLeg.position.set(s * 0.20, 0.19, 0.02);
            dLeg.castShadow = true;
            formDragon.add(dLeg);

            const dFoot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), matDragViolet);
            dFoot.scale.set(1.05, 0.48, 1.35);
            dFoot.position.set(s * 0.20, 0.04, 0.08);
            formDragon.add(dFoot);

            for (let c = -1; c <= 1; c++) {
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 6), matDragHorn);
                claw.rotation.x = Math.PI / 2;
                claw.position.set(s * 0.20 + c * 0.04, 0.024, 0.20);
                formDragon.add(claw);
            }
        }

        // ============================================================
        // FORM 2: ADORABLE SLEEK MYSTIC CAT-PIGEON (visible = false)
        // ============================================================
        const formCat = new THREE.Group();
        formCat.visible = false;

        const matCatCoat = new THREE.MeshStandardMaterial({
            color: 0x312e81,
            roughness: 0.78,
            metalness: 0.10
        });
        const matCatCream = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            roughness: 0.85,
            metalness: 0.04
        });
        const matCatPink = new THREE.MeshStandardMaterial({
            color: 0xf472b6,
            roughness: 0.65
        });
        const matCatEye = new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 1.7,
            roughness: 0.08
        });
        const matWhisker = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

        const cBody = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20), matCatCoat);
        cBody.scale.set(0.88, 0.88, 1.36);
        cBody.position.set(0, 0.48, 0.0);
        cBody.castShadow = true;
        formCat.add(cBody);

        const cChest = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), matCatCream);
        cChest.scale.set(0.92, 0.90, 0.82);
        cChest.position.set(0, 0.50, 0.30);
        formCat.add(cChest);

        const cHead = new THREE.Group();
        cHead.position.set(0, 0.88, 0.38);
        formCat.add(cHead);

        const cSkull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 20), matCatCoat);
        cSkull.scale.set(1.06, 0.94, 0.98);
        cSkull.castShadow = true;
        cHead.add(cSkull);

        // Cream cat muzzle puffs
        for (let s = -1; s <= 1; s += 2) {
            const cMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), matCatCream);
            cMuzzle.position.set(s * 0.06, -0.06, 0.23);
            cHead.add(cMuzzle);

            // Pointed pink-lined cat ears
            const cEar = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 10), matCatCoat);
            cEar.position.set(s * 0.16, 0.24, 0.0);
            cEar.rotation.z = -s * 0.24;
            cEar.castShadow = true;
            cHead.add(cEar);

            const cEarPink = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 8), matCatPink);
            cEarPink.position.set(0, -0.02, 0.036);
            cEar.add(cEarPink);

            // Glowing emerald cat eyes
            const cEye = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 16), matCatEye);
            cEye.scale.set(1.0, 1.05, 0.85);
            cEye.position.set(s * 0.125, 0.03, 0.22);
            cHead.add(cEye);

            // 3 cute whiskers per side
            for (let w = -1; w <= 1; w++) {
                const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.22, 6), matWhisker);
                whisker.rotation.z = Math.PI / 2 + s * w * 0.16;
                whisker.rotation.y = -s * 0.18;
                whisker.position.set(s * 0.18, -0.055 + w * 0.022, 0.22);
                cHead.add(whisker);
            }
        }

        // Tiny pink cat nose
        const cNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), matCatPink);
        cNose.scale.set(1.15, 0.85, 0.8);
        cNose.position.set(0, -0.03, 0.275);
        cHead.add(cNose);

        // Graceful curling cat tail
        const catTailPts = [
            [0, 0.52, -0.44, 0.055],
            [0, 0.64, -0.56, 0.052],
            [0, 0.80, -0.60, 0.048],
            [0, 0.94, -0.54, 0.045],
            [0, 1.00, -0.44, 0.044]
        ];
        for (let i = 0; i < catTailPts.length; i++) {
            const tp = catTailPts[i];
            const segMat = (i === catTailPts.length - 1) ? matCatCream : matCatCoat;
            const tSeg = new THREE.Mesh(new THREE.SphereGeometry(tp[3], 12, 10), segMat);
            tSeg.scale.set(1.0, 1.25, 1.25);
            tSeg.position.set(tp[0], tp[1], tp[2]);
            tSeg.castShadow = true;
            formCat.add(tSeg);
        }

        // 4 grounded cream-tipped cat paws on y = 0
        const catPaws = [[0.18, 0.26], [-0.18, 0.26], [0.18, -0.26], [-0.18, -0.26]];
        for (let i = 0; i < catPaws.length; i++) {
            const lx = catPaws[i][0];
            const lz = catPaws[i][1];
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.36, 12), matCatCoat);
            leg.position.set(lx, 0.19, lz);
            leg.castShadow = true;
            formCat.add(leg);

            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), matCatCream);
            paw.scale.set(1.0, 0.55, 1.22);
            paw.position.set(lx, 0.036, lz + 0.02);
            formCat.add(paw);
        }

        pigeonGroup.add(formWolf, formDragon, formCat);

        pigeonGroup.userData.isHiddenPigeon = true;
        pigeonGroup.userData.morphForms = [formWolf, formDragon, formCat];
        pigeonGroup.userData.morphNames = ['🐺 Wolf Form!', '🐉 Dragon Form!', '🐱 Cat Form!'];
        pigeonGroup.userData.morphIndex = 0;
    },

    // Truly realistic, uncanny tall gaunt humanoid shadow figure (~4.3 units tall, grounded at y = 0)
    // Emerges from the smoky dark fog corners with a twisted/tilted gaunt skull, wide unhinged
    // jagged-toothed screaming mouth, deeply sunken burning crimson-white eyes, 6 writhing jagged
    // shadow-tendrils sprouting from its hunched back, elongated spider-like fingers, and bright orbiting red lights
    createDarkFigure3D: function() {
        const group = new THREE.Group();

        const matVoid = new THREE.MeshStandardMaterial({
            color: 0x0c0b12,
            emissive: 0x5c060e,
            emissiveIntensity: 0.72,
            roughness: 0.86,
            metalness: 0.12
        });
        const matBoneShadow = new THREE.MeshStandardMaterial({
            color: 0x2c171c,
            emissive: 0x7a0d18,
            emissiveIntensity: 0.62,
            roughness: 0.78,
            metalness: 0.16
        });
        const matShroud = new THREE.MeshStandardMaterial({
            color: 0x07060b,
            emissive: 0x42040a,
            emissiveIntensity: 0.50,
            roughness: 0.94,
            metalness: 0.04,
            side: THREE.DoubleSide
        });
        const matSocket = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const matSclera = new THREE.MeshStandardMaterial({
            color: 0xfff5f5,
            emissive: 0xffd6d6,
            emissiveIntensity: 1.05,
            roughness: 0.14,
            metalness: 0.02
        });
        const matEyeGlint = new THREE.MeshStandardMaterial({
            color: 0xff2438,
            emissive: 0xff1024,
            emissiveIntensity: 2.9,
            roughness: 0.06,
            metalness: 0.05
        });
        const matEyeCore = new THREE.MeshBasicMaterial({ color: 0xfff0f0 });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const matTooth = new THREE.MeshStandardMaterial({
            color: 0xe7dfd5,
            emissive: 0x4a0d14,
            emissiveIntensity: 0.35,
            roughness: 0.42,
            metalness: 0.08
        });

        // Bright crimson-red PointLight right in front of its face so its staring eyes & screaming skull glow clearly through the fog
        const redGlowLight = new THREE.PointLight(0xff1e2d, 7.8, 22);
        redGlowLight.position.set(0, 3.30, 1.35);
        group.add(redGlowLight);
        group.userData.redGlowLight = redGlowLight;

        // Second intense red rim light behind its hunched shoulders & writhing tendrils
        const redRimLight = new THREE.PointLight(0xdc1428, 4.4, 15);
        redRimLight.position.set(0, 3.40, -1.05);
        group.add(redRimLight);
        group.userData.redRimLight = redRimLight;

        // Bright orbiting ring of 6 glowing red orb lights + 2 orbiting crimson PointLights around the figure
        const redOrbRing = new THREE.Group();
        redOrbRing.position.set(0, 2.15, 0);
        const matRedOrb = new THREE.MeshStandardMaterial({
            color: 0xff2636,
            emissive: 0xff1828,
            emissiveIntensity: 3.6,
            roughness: 0.08
        });
        const matRedAura = new THREE.MeshBasicMaterial({
            color: 0xff1e2d,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const orbGeo = new THREE.SphereGeometry(0.145, 14, 14);
        const orbAuraGeo = new THREE.SphereGeometry(0.34, 14, 14);
        for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const ox = Math.cos(ang) * 1.28;
            const oz = Math.sin(ang) * 1.28;
            const oy = Math.sin(ang * 2) * 0.28;
            const orb = new THREE.Mesh(orbGeo, matRedOrb);
            orb.position.set(ox, oy, oz);
            redOrbRing.add(orb);

            const aura = new THREE.Mesh(orbAuraGeo, matRedAura);
            aura.position.set(ox, oy, oz);
            redOrbRing.add(aura);

            if (i === 0 || i === 3) {
                const orbitLight = new THREE.PointLight(0xff1e2d, 2.8, 9);
                orbitLight.position.set(ox, oy, oz);
                redOrbRing.add(orbitLight);
            }
        }
        group.add(redOrbRing);
        group.userData.redOrbRing = redOrbRing;

        // Glowing red ritual ground ring right beneath its feet
        const matGroundRing = new THREE.MeshStandardMaterial({
            color: 0xff1e2d,
            emissive: 0xff1122,
            emissiveIntensity: 3.0,
            roughness: 0.18
        });
        const redGroundRing = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 8, 36), matGroundRing);
        redGroundRing.rotation.x = Math.PI / 2;
        redGroundRing.position.set(0, 0.06, 0);
        group.add(redGroundRing);
        group.userData.redGroundRing = redGroundRing;

        // --- 1. Trailing tattered layered cloak/shroud skirt widening at the ground (y = 0 to ~2.38) ---
        const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.58, 2.28, 16), matVoid);
        innerCore.position.set(0, 1.14, 0);
        innerCore.castShadow = true;
        group.add(innerCore);

        const outerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.84, 2.24, 22, 1, true), matShroud);
        outerSkirt.position.set(0, 1.12, -0.02);
        outerSkirt.castShadow = true;
        group.add(outerSkirt);

        const midMantle = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.68, 1.76, 18, 1, true), matShroud);
        midMantle.position.set(0, 1.56, -0.04);
        midMantle.rotation.x = 0.05;
        midMantle.castShadow = true;
        group.add(midMantle);

        // Hanging wispy tattered shadow tendrils trailing near the ground (y = 0)
        for (let i = 0; i < 14; i++) {
            const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.12;
            const tendrilH = 0.80 + (i % 3) * 0.28;
            const tendrilR = 0.072 + (i % 2) * 0.036;
            const rad = 0.60 + (i % 3) * 0.11;
            const tendril = new THREE.Mesh(new THREE.ConeGeometry(tendrilR, tendrilH, 7), matShroud);
            tendril.position.set(
                Math.cos(angle) * rad,
                tendrilH * 0.44,
                Math.sin(angle) * rad - 0.02
            );
            tendril.rotation.z = -Math.cos(angle) * (0.26 + (i % 3) * 0.06);
            tendril.rotation.x = Math.sin(angle) * (0.26 + (i % 2) * 0.08);
            group.add(tendril);
        }

        // --- 2. Narrow gaunt ribcage torso + hunched forward spine + bony collarbones/shoulders ---
        const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.60, 14), matVoid);
        waist.position.set(0, 2.36, 0.03);
        waist.rotation.x = 0.12;
        waist.castShadow = true;
        group.add(waist);

        const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.86, 14), matVoid);
        ribcage.scale.set(1.08, 1.0, 0.78);
        ribcage.position.set(0, 2.92, 0.12);
        ribcage.rotation.x = 0.25;
        ribcage.castShadow = true;
        group.add(ribcage);

        // Gaunt protruding rib ridges & sternum
        const sternum = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.56, 8), matBoneShadow);
        sternum.position.set(0, 2.98, 0.28);
        sternum.rotation.x = 0.25;
        group.add(sternum);

        for (let r = 0; r < 5; r++) {
            const ry = 2.66 + r * 0.12;
            const rz = 0.08 + r * 0.032;
            const ribScaleX = 0.185 + r * 0.017;
            const ribArc = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.075, 6, 16, Math.PI * 1.15), matBoneShadow);
            ribArc.scale.set(ribScaleX, 0.13, 0.13);
            ribArc.position.set(0, ry, rz + 0.06);
            ribArc.rotation.x = Math.PI / 2 + 0.26;
            ribArc.rotation.z = -Math.PI * 0.075;
            group.add(ribArc);
        }

        // Hunched bony spine vertebrae knobs along the back
        for (let v = 0; v < 7; v++) {
            const t = v / 6;
            const vert = new THREE.Mesh(new THREE.SphereGeometry(0.038 - t * 0.004, 8, 8), matBoneShadow);
            vert.scale.set(0.85, 1.15, 1.38);
            vert.position.set(0, 2.48 + t * 0.84, -0.10 + t * 0.20 - Math.sin(t * Math.PI) * 0.07);
            group.add(vert);
        }

        // --- 2B. 6 WRITHING JAGGED SHADOW-TENDRILS SPROUTING FROM ITS HUNCHED BACK ---
        const backTendrils = [];
        const tendrilConfigs = [
            { side: -1, y0: 3.16, spreadX: 0.72, riseY: 0.92, backZ: -0.68, twist:  0.34 },
            { side:  1, y0: 3.16, spreadX: 0.72, riseY: 0.92, backZ: -0.68, twist: -0.34 },
            { side: -1, y0: 2.86, spreadX: 1.04, riseY: 0.36, backZ: -0.58, twist: -0.28 },
            { side:  1, y0: 2.86, spreadX: 1.04, riseY: 0.36, backZ: -0.58, twist:  0.28 },
            { side: -1, y0: 2.54, spreadX: 0.86, riseY: -0.24, backZ: -0.64, twist:  0.24 },
            { side:  1, y0: 2.54, spreadX: 0.86, riseY: -0.24, backZ: -0.64, twist: -0.24 }
        ];
        for (let tIdx = 0; tIdx < tendrilConfigs.length; tIdx++) {
            const cfg = tendrilConfigs[tIdx];
            const s = cfg.side;
            const tendrilGrp = new THREE.Group();
            tendrilGrp.position.set(s * 0.14, cfg.y0, -0.08);

            const p0 = new THREE.Vector3(0, 0, 0);
            const p1 = new THREE.Vector3(s * cfg.spreadX * 0.38, cfg.riseY * 0.35 + 0.12, cfg.backZ * 0.45);
            const p2 = new THREE.Vector3(s * cfg.spreadX * 0.78, cfg.riseY * 0.75 - 0.10, cfg.backZ * 0.82);
            const p3 = new THREE.Vector3(s * cfg.spreadX * 1.12, cfg.riseY * 1.05 + 0.08, cfg.backZ * 0.56);
            const p4 = new THREE.Vector3(s * cfg.spreadX * 1.24, cfg.riseY * 1.18 - 0.14, cfg.backZ * 0.18);

            const pts = [p0, p1, p2, p3, p4];
            const radii = [0.056, 0.044, 0.032, 0.020, 0.005];
            for (let seg = 0; seg < pts.length - 1; seg++) {
                tendrilGrp.add(this.makeBoneSegment(pts[seg], pts[seg + 1], radii[seg], radii[seg + 1], (seg % 2 === 0) ? matVoid : matBoneShadow));
                // Jagged thorn-spike at each bent joint
                if (seg > 0 && seg < pts.length - 1) {
                    const barb = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.18, 5), matBoneShadow);
                    barb.position.copy(pts[seg]);
                    barb.rotation.z = -s * (0.75 + cfg.twist);
                    barb.rotation.x = -0.55;
                    tendrilGrp.add(barb);
                }
            }

            // Sharp curved crimson-tinted tip barb
            const tipBarb = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.16, 5), matBoneShadow);
            tipBarb.position.copy(p4);
            tipBarb.rotation.z = -s * 0.9;
            tipBarb.rotation.x = 0.65;
            tendrilGrp.add(tipBarb);

            group.add(tendrilGrp);
            backTendrils.push(tendrilGrp);
        }
        group.userData.backTendrils = backTendrils;

        // Bony sloping collarbones & gaunt shoulders
        const pSternumTop = new THREE.Vector3(0, 3.26, 0.25);
        const pShoulderL = new THREE.Vector3(0.49, 3.18, 0.12);
        const pShoulderR = new THREE.Vector3(-0.49, 3.18, 0.12);
        group.add(this.makeBoneSegment(pSternumTop, pShoulderL, 0.036, 0.028, matBoneShadow));
        group.add(this.makeBoneSegment(pSternumTop, pShoulderR, 0.036, 0.028, matBoneShadow));

        // Tattered shoulder shroud drape
        const shoulderDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.60, 0.46, 16, 1, true), matShroud);
        shoulderDrape.scale.set(1.14, 1.0, 0.68);
        shoulderDrape.position.set(0, 3.06, 0.12);
        shoulderDrape.rotation.x = 0.22;
        group.add(shoulderDrape);

        // --- 3. Thin elongated hunched neck ---
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.098, 0.56, 12), matVoid);
        neck.position.set(0, 3.52, 0.25);
        neck.rotation.x = 0.34;
        neck.castShadow = true;
        group.add(neck);

        for (let s = -1; s <= 1; s += 2) {
            const tendon = this.makeBoneSegment(
                new THREE.Vector3(s * 0.056, 3.28, 0.22),
                new THREE.Vector3(s * 0.040, 3.74, 0.32),
                0.017, 0.012, matBoneShadow
            );
            group.add(tendon);
        }

        // --- 4. Articulated long spindly arms + LONGER CROOKED SPIDER-LIKE FINGERS ---
        for (let s = -1; s <= 1; s += 2) {
            const armGroup = new THREE.Group();
            armGroup.position.set(s * 0.49, 3.18, 0.12);

            const pSh = new THREE.Vector3(0, 0, 0);
            const pElb = new THREE.Vector3(s * 0.13, -0.96, 0.04);
            const pWrist = new THREE.Vector3(s * 0.08, -1.96, 0.28);

            const shKnob = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), matBoneShadow);
            shKnob.scale.set(1.05, 0.85, 0.9);
            armGroup.add(shKnob);

            armGroup.add(this.makeBoneSegment(pSh, pElb, 0.048, 0.034, matVoid));

            const elbKnob = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), matBoneShadow);
            elbKnob.position.copy(pElb);
            armGroup.add(elbKnob);

            armGroup.add(this.makeBoneSegment(pElb, pWrist, 0.035, 0.024, matVoid));

            const wristKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matBoneShadow);
            wristKnob.position.copy(pWrist);
            armGroup.add(wristKnob);

            // Gaunt palm
            const handGroup = new THREE.Group();
            handGroup.position.copy(pWrist);
            handGroup.rotation.y = -s * 0.24;
            handGroup.rotation.x = -0.18;
            armGroup.add(handGroup);

            const palm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), matVoid);
            palm.scale.set(0.45, 1.65, 0.95);
            palm.position.set(0, -0.095, 0.01);
            handGroup.add(palm);

            // 5 elongated, 3-jointed crooked spider-like bony fingers per hand
            const fingerSpecs = [
                { x: -s * 0.026, z:  0.054, len1: 0.16, len2: 0.15, len3: 0.12, splayZ:  0.34, splayX: -s * 0.34, curl: 0.42 }, // Thumb
                { x:  0.0,       z:  0.042, len1: 0.22, len2: 0.20, len3: 0.16, splayZ:  0.14, splayX: -s * 0.08, curl: 0.36 }, // Index
                { x:  0.0,       z:  0.012, len1: 0.25, len2: 0.23, len3: 0.18, splayZ:  0.02, splayX:  0.0,      curl: 0.38 }, // Middle
                { x:  0.0,       z: -0.018, len1: 0.23, len2: 0.21, len3: 0.16, splayZ: -0.10, splayX:  s * 0.08, curl: 0.40 }, // Ring
                { x:  0.0,       z: -0.046, len1: 0.18, len2: 0.16, len3: 0.13, splayZ: -0.22, splayX:  s * 0.18, curl: 0.45 }  // Pinky
            ];
            for (let f = 0; f < fingerSpecs.length; f++) {
                const fs = fingerSpecs[f];
                const pBase = new THREE.Vector3(fs.x, -0.17, fs.z);
                const pMid1 = new THREE.Vector3(
                    fs.x + fs.splayX * fs.len1,
                    -0.17 - fs.len1,
                    fs.z + fs.splayZ * fs.len1
                );
                const pMid2 = new THREE.Vector3(
                    pMid1.x - s * fs.curl * fs.len2 * 0.65,
                    pMid1.y - fs.len2 * 0.88,
                    pMid1.z + fs.splayZ * fs.len2 * 0.5 + 0.04
                );
                const pTip = new THREE.Vector3(
                    pMid2.x - s * fs.curl * fs.len3 * 1.15,
                    pMid2.y - fs.len3 * 0.72,
                    pMid2.z + 0.05
                );

                handGroup.add(this.makeBoneSegment(pBase, pMid1, 0.014, 0.010, matVoid));
                const kn1 = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), matBoneShadow);
                kn1.position.copy(pMid1);
                handGroup.add(kn1);

                handGroup.add(this.makeBoneSegment(pMid1, pMid2, 0.010, 0.007, matBoneShadow));
                const kn2 = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), matBoneShadow);
                kn2.position.copy(pMid2);
                handGroup.add(kn2);

                handGroup.add(this.makeBoneSegment(pMid2, pTip, 0.007, 0.0025, matBoneShadow));
            }

            group.add(armGroup);
        }

        // --- 5. Eerie twisted/tilted gaunt skull head (top reaches ~4.30 units) ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 3.92, 0.34);
        headGroup.rotation.z = 0.14;
        headGroup.rotation.x = 0.08;
        group.add(headGroup);

        // Inner tilted skull sub-group so even while engine.js sways headGroup.rotation.z,
        // the skull retains an unnatural permanent eerie head-tilt!
        const skullTilt = new THREE.Group();
        skullTilt.rotation.z = 0.16;
        skullTilt.rotation.y = -0.06;
        headGroup.add(skullTilt);

        // Elongated narrow cranium
        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 18), matVoid);
        cranium.scale.set(0.80, 1.24, 0.96);
        cranium.position.set(0, 0.11, -0.02);
        cranium.castShadow = true;
        skullTilt.add(cranium);

        // Shadowed tattered cowl/hood framing the back and crown of the gaunt skull
        const hood = new THREE.Mesh(new THREE.SphereGeometry(0.285, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.66), matShroud);
        hood.scale.set(0.92, 1.28, 1.08);
        hood.position.set(0, 0.12, -0.05);
        hood.rotation.x = -0.34;
        hood.castShadow = true;
        skullTilt.add(hood);

        // Gaunt overhanging cracked brow ridge
        const browRidge = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), matBoneShadow);
        browRidge.scale.set(1.10, 0.28, 0.62);
        browRidge.position.set(0, 0.125, 0.148);
        skullTilt.add(browRidge);

        // Hollow sunken cheekbones & gaunt zygomatic arches
        for (let s = -1; s <= 1; s += 2) {
            const cheekBone = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), matBoneShadow);
            cheekBone.scale.set(0.84, 0.54, 1.22);
            cheekBone.position.set(s * 0.116, -0.015, 0.132);
            cheekBone.rotation.y = s * 0.34;
            skullTilt.add(cheekBone);

            // Deep sunken dark hollow beneath each cheekbone
            const cheekHollow = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), matSocket);
            cheekHollow.scale.set(0.75, 0.98, 0.68);
            cheekHollow.position.set(s * 0.094, -0.09, 0.112);
            skullTilt.add(cheekHollow);
        }

        // Narrow hollow nasal slit / bridge ridge
        const noseBridge = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.105, 6), matBoneShadow);
        noseBridge.position.set(0, 0.028, 0.180);
        noseBridge.rotation.x = 0.18;
        skullTilt.add(noseBridge);

        // Wide unhinged gaunt jaw stretched downward around a horrifying jagged-toothed screaming mouth
        const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.062, 0.34, 12), matVoid);
        jaw.scale.set(1.02, 1.0, 0.90);
        jaw.position.set(0, -0.195, 0.082);
        jaw.rotation.x = 0.12;
        jaw.castShadow = true;
        skullTilt.add(jaw);

        const chinRidge = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), matBoneShadow);
        chinRidge.scale.set(0.98, 0.72, 0.88);
        chinRidge.position.set(0, -0.355, 0.112);
        skullTilt.add(chinRidge);

        // Pale gaunt bony rim framing the wide unhinged screaming mouth
        const mouthRim = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.015, 8, 20), matBoneShadow);
        mouthRim.scale.set(0.96, 1.68, 0.65);
        mouthRim.position.set(0, -0.175, 0.156);
        skullTilt.add(mouthRim);

        // Deep pitch-black gaping screaming mouth cavity
        const mouthHollow = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), matSocket);
        mouthHollow.scale.set(0.94, 1.66, 0.58);
        mouthHollow.position.set(0, -0.175, 0.158);
        skullTilt.add(mouthHollow);

        // Upper & lower rows of sharp jagged uneven needle teeth lining the screaming maw
        const toothGeo = new THREE.ConeGeometry(0.011, 0.058, 5);
        for (let ti = -3; ti <= 3; ti++) {
            const frac = ti / 3;
            const tx = frac * 0.068;
            const archY = Math.cos(frac * Math.PI * 0.45) * 0.018;
            const tz = 0.184 - Math.abs(frac) * 0.022;

            // Upper jagged teeth pointing down
            const uTooth = new THREE.Mesh(toothGeo, matTooth);
            const uScale = 0.82 + ((Math.abs(ti) % 2 === 0) ? 0.32 : 0.05);
            uTooth.scale.set(0.9, uScale, 0.9);
            uTooth.position.set(tx, -0.072 + archY, tz);
            uTooth.rotation.x = Math.PI + 0.12;
            uTooth.rotation.z = frac * 0.14;
            skullTilt.add(uTooth);

            // Lower jagged teeth pointing up
            const lTooth = new THREE.Mesh(toothGeo, matTooth);
            const lScale = 0.78 + ((Math.abs(ti) % 2 === 1) ? 0.34 : 0.08);
            lTooth.scale.set(0.9, lScale, 0.9);
            lTooth.position.set(tx, -0.278 - archY, tz);
            lTooth.rotation.x = -0.12;
            lTooth.rotation.z = -frac * 0.14;
            skullTilt.add(lTooth);
        }

        // --- 6. DEEPLY SUNKEN BURNING CRIMSON-WHITE EYES ---
        const eyeGroup = new THREE.Group();
        eyeGroup.position.set(0, 0.062, 0.146);
        skullTilt.add(eyeGroup);

        const eyeGlints = [];
        for (let s = -1; s <= 1; s += 2) {
            // Deeply recessed pitch-black hollow eye socket carved deep under the brow ridge
            const socket = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), matSocket);
            socket.scale.set(1.22, 0.98, 0.62);
            socket.position.set(s * 0.074, 0, -0.012);
            eyeGroup.add(socket);

            // Glaring eerie pale-white sclera deep within the hollow socket
            const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), matSclera);
            sclera.scale.set(1.10, 0.96, 0.68);
            sclera.position.set(s * 0.074, 0.002, 0.010);
            eyeGroup.add(sclera);

            // Burning crimson-red staring iris
            const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 14), matEyeGlint);
            iris.scale.set(1.0, 1.0, 0.68);
            iris.position.set(s * 0.074, 0.002, 0.032);
            eyeGroup.add(iris);
            eyeGlints.push(iris);

            // Burning white-hot inner ring glint around the pinprick pupil
            const burnRing = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), matEyeCore);
            burnRing.scale.set(1.0, 1.0, 0.5);
            burnRing.position.set(s * 0.074, 0.002, 0.044);
            eyeGroup.add(burnRing);

            // Tiny pinprick pitch-black pupil dead-center for an unhinged stare
            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), matPupil);
            pupil.position.set(s * 0.074, 0.002, 0.050);
            eyeGroup.add(pupil);
        }

        group.userData.head = headGroup;
        group.userData.scaryEye = eyeGroup;
        group.userData.eyeGlints = eyeGlints;

        return group;
    },

    // Hilarious 3D dancing character (~2.2 units tall, grounded at y = 0)
    // Features Niels portrait face, floating 'Niels van valen' 3D nametag sprite,
    // colorful retro shirt, jeans hips, and articulated arms/legs/head for wild dancing!
    createDancingNiels: function() {
        const group = new THREE.Group();

        // Materials
        const matSkin = new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.65, metalness: 0.02 });
        const matHeadBack = new THREE.MeshStandardMaterial({ color: 0x1e1b24, roughness: 0.72, metalness: 0.08 });
        const matShirt = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.55, metalness: 0.05 });
        const matStripePink = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.50, metalness: 0.05 });
        const matStripeYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.08 });
        const matJeans = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.82, metalness: 0.04 });
        const matBelt = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.2 });
        const matBuckle = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 });
        const matShoe = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.52, metalness: 0.08 });
        const matSole = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });

        // --- 1. Jeans hips & belt (y = 0.78 to 0.96) ---
        const hips = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.22, 0.30), matJeans);
        hips.position.set(0, 0.86, 0);
        hips.castShadow = true;
        group.add(hips);

        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.32), matBelt);
        belt.position.set(0, 0.96, 0);
        group.add(belt);

        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.04), matBuckle);
        buckle.position.set(0, 0.96, 0.165);
        group.add(buckle);

        // --- 2. Colorful retro shirt torso (y = 0.98 to 1.54) ---
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.32), matShirt);
        torso.position.set(0, 1.26, 0);
        torso.castShadow = true;
        group.add(torso);

        // Retro horizontal neon stripes across the shirt
        const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.555, 0.09, 0.335), matStripePink);
        stripe1.position.set(0, 1.34, 0);
        group.add(stripe1);

        const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.555, 0.08, 0.335), matStripeYellow);
        stripe2.position.set(0, 1.18, 0);
        group.add(stripe2);

        // Retro popped collar
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 12), matStripeYellow);
        collar.position.set(0, 1.56, 0);
        group.add(collar);

        // Short neck
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.14, 12), matSkin);
        neck.position.set(0, 1.62, 0);
        group.add(neck);

        // --- 3. Articulated Left & Right Legs (grounded cleanly at y = 0) ---
        const buildLeg = function(sideX) {
            const legPivot = new THREE.Group();
            legPivot.position.set(sideX * 0.14, 0.78, 0);

            const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.64, 12), matJeans);
            pant.position.set(0, -0.32, 0);
            pant.castShadow = true;
            legPivot.add(pant);

            const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.28), matShoe);
            shoeUpper.position.set(0, -0.695, 0.055);
            shoeUpper.castShadow = true;
            legPivot.add(shoeUpper);

            const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.30), matSole);
            shoeSole.position.set(0, -0.76, 0.055);
            legPivot.add(shoeSole);

            return legPivot;
        };

        const legL = buildLeg(1);
        const legR = buildLeg(-1);
        group.add(legL, legR);

        // --- 4. Articulated Left & Right Arms (pivoted at shoulders) ---
        const buildArm = function(sideX) {
            const armPivot = new THREE.Group();
            armPivot.position.set(sideX * 0.35, 1.46, 0);

            const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, 0.22, 12), matStripePink);
            sleeve.position.set(0, -0.10, 0);
            sleeve.castShadow = true;
            armPivot.add(sleeve);

            const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.38, 12), matSkin);
            forearm.position.set(0, -0.38, 0);
            forearm.castShadow = true;
            armPivot.add(forearm);

            const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), matSkin);
            hand.scale.set(0.95, 1.15, 0.85);
            hand.position.set(0, -0.59, 0);
            armPivot.add(hand);

            return armPivot;
        };

        const armL = buildArm(1);
        const armR = buildArm(-1);
        group.add(armL, armR);

        // --- 5. Crisp 3D Head featuring assets/hello-niels-creature.png (top ~2.20 units) ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.92, 0);
        group.add(headGroup);

        // Dark rounded head backing so the portrait looks clean & 3D from every angle
        const headBacking = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.32), matHeadBack);
        headBacking.castShadow = true;
        headGroup.add(headBacking);

        const headCrown = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 14), matHeadBack);
        headCrown.scale.set(1.04, 1.04, 0.66);
        headCrown.position.set(0, 0, -0.02);
        headGroup.add(headCrown);

        // Bright front-facing portrait plane using MeshBasicMaterial so Niels's face is always vivid & clear
        const nielsTex = new THREE.TextureLoader().load('assets/hello-niels-creature.png');
        const faceMat = new THREE.MeshBasicMaterial({ map: nielsTex });
        const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), faceMat);
        facePlane.position.set(0, 0, 0.168);
        headGroup.add(facePlane);

        // --- 6. Floating 3D Nametag Sprite directly above his head (y = 2.55) ---
        const tagCanvas = document.createElement('canvas');
        tagCanvas.width = 512;
        tagCanvas.height = 128;
        const ctx = tagCanvas.getContext('2d');
        ctx.clearRect(0, 0, 512, 128);
        ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Subtle cyan-white glow + crisp black outline + bold white fill
        ctx.save();
        ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#000000';
        ctx.lineJoin = 'round';
        ctx.strokeText('Niels van valen', 256, 66);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Niels van valen', 256, 66);
        ctx.restore();

        const tagTex = new THREE.CanvasTexture(tagCanvas);
        const tagMat = new THREE.SpriteMaterial({
            map: tagTex,
            transparent: true,
            depthWrite: false
        });
        const nameSprite = new THREE.Sprite(tagMat);
        nameSprite.position.set(0, 2.55, 0);
        nameSprite.scale.set(2.35, 0.59, 1);
        group.add(nameSprite);

        group.userData.head = headGroup;
        group.userData.armL = armL;
        group.userData.armR = armR;
        group.userData.legL = legL;
        group.userData.legR = legR;
        group.userData.nameSprite = nameSprite;

        return group;
    },

    // Terrifying 3D Oma Chi Spider Stalker (~3.2 units tall, grounded at y = 0)
    // Tattered shadowy robe, gaunt arms, vivid portrait face (assets/omachi-face.png),
    // crimson red point light, and 8 articulated glossy-black spider legs that burst out!
    createOmaChiSpider: function() {
        const group = new THREE.Group();

        // Materials
        const matRobe = new THREE.MeshStandardMaterial({
            color: 0x12080d,
            emissive: 0x3b040a,
            emissiveIntensity: 0.45,
            roughness: 0.92,
            metalness: 0.06,
            side: THREE.DoubleSide
        });
        const matTatter = new THREE.MeshStandardMaterial({
            color: 0x0b0508,
            emissive: 0x2b0308,
            emissiveIntensity: 0.38,
            roughness: 0.95,
            metalness: 0.04,
            side: THREE.DoubleSide
        });
        const matGaunt = new THREE.MeshStandardMaterial({
            color: 0x1c1216,
            emissive: 0x36060c,
            emissiveIntensity: 0.35,
            roughness: 0.85,
            metalness: 0.08
        });
        const matHair = new THREE.MeshStandardMaterial({
            color: 0x080509,
            emissive: 0x1f0307,
            emissiveIntensity: 0.30,
            roughness: 0.90,
            metalness: 0.06,
            side: THREE.DoubleSide
        });
        const matChitin = new THREE.MeshStandardMaterial({
            color: 0x07060a,
            emissive: 0x220308,
            emissiveIntensity: 0.25,
            roughness: 0.14,
            metalness: 0.68
        });
        const matClaw = new THREE.MeshStandardMaterial({
            color: 0x050407,
            emissive: 0x3a050d,
            emissiveIntensity: 0.32,
            roughness: 0.12,
            metalness: 0.78
        });

        // --- 1. Eerie crimson-red PointLight in front of her face ---
        const redFaceLight = new THREE.PointLight(0xff1e2d, 5.8, 16);
        redFaceLight.position.set(0, 2.3, 1.0);
        group.add(redFaceLight);
        group.userData.redFaceLight = redFaceLight;

        // --- 2. Dark tattered shadowy robe/body (grounded at y = 0 up to ~2.25) ---
        const robeMain = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 2.15, 18, 1, false), matRobe);
        robeMain.position.set(0, 1.08, 0);
        robeMain.castShadow = true;
        group.add(robeMain);

        // Hunched shadowy upper torso / mantle
        const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), matRobe);
        shoulders.scale.set(1.22, 0.68, 0.85);
        shoulders.position.set(0, 2.08, -0.02);
        shoulders.castShadow = true;
        group.add(shoulders);

        // Ragged tattered shroud strips hanging around the lower hem
        const tatterCount = 10;
        for (let i = 0; i < tatterCount; i++) {
            const ang = (i / tatterCount) * Math.PI * 2;
            const tH = 0.55 + (i % 3) * 0.22;
            const strip = new THREE.Mesh(new THREE.ConeGeometry(0.16, tH, 4), matTatter);
            strip.rotation.x = Math.PI;
            strip.position.set(Math.cos(ang) * 0.66, tH * 0.5 + 0.02, Math.sin(ang) * 0.66);
            strip.rotation.z = Math.cos(ang) * 0.12;
            group.add(strip);
        }

        // Shadowy draped cape/shawl strips over upper torso
        const shawlL = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.35, 6), matTatter);
        shawlL.position.set(0.34, 1.55, -0.10);
        shawlL.rotation.z = 0.18;
        shawlL.rotation.x = Math.PI;
        group.add(shawlL);

        const shawlR = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.35, 6), matTatter);
        shawlR.position.set(-0.34, 1.55, -0.10);
        shawlR.rotation.z = -0.18;
        shawlR.rotation.x = Math.PI;
        group.add(shawlR);

        // --- 3. Creepy gaunt skeletal arms reaching slightly forward ---
        const buildGauntArm = function(sideX) {
            const armPivot = new THREE.Group();
            armPivot.position.set(sideX * 0.48, 2.02, 0.04);

            const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.66, 10), matGaunt);
            upperArm.position.set(sideX * 0.08, -0.30, 0.08);
            upperArm.rotation.z = sideX * 0.24;
            upperArm.rotation.x = -0.28;
            upperArm.castShadow = true;
            armPivot.add(upperArm);

            const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), matGaunt);
            elbow.position.set(sideX * 0.16, -0.60, 0.18);
            armPivot.add(elbow);

            const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.68, 10), matGaunt);
            forearm.position.set(sideX * 0.14, -0.88, 0.36);
            forearm.rotation.x = -0.58;
            forearm.rotation.z = -sideX * 0.08;
            forearm.castShadow = true;
            armPivot.add(forearm);

            // Creepy elongated clawed fingers
            for (let f = -1; f <= 1; f++) {
                const finger = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.24, 6), matClaw);
                finger.position.set(sideX * 0.13 + f * 0.035, -1.24, 0.56 + Math.abs(f) * -0.02);
                finger.rotation.x = Math.PI - 0.45;
                armPivot.add(finger);
            }

            return armPivot;
        };

        const armL = buildGauntArm(1);
        const armR = buildGauntArm(-1);
        group.add(armL, armR);
        group.userData.armL = armL;
        group.userData.armR = armR;

        // --- 4. Head: Vivid Oma Chi portrait framed by dark shadowy hair/hood (top ~3.2 units) ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 2.66, 0.08);
        group.add(headGroup);

        // Slightly rounded 3D face backing so the portrait looks solid from all angles
        const faceBacking = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), matHair);
        faceBacking.scale.set(1.02, 1.14, 0.68);
        faceBacking.castShadow = true;
        headGroup.add(faceBacking);

        // Crisp bright front-facing portrait of assets/omachi-face.png (MeshBasicMaterial = 100% visible in the dark!)
        const omaChiTex = new THREE.TextureLoader().load('assets/omachi-face.png');
        const faceMat = new THREE.MeshBasicMaterial({ map: omaChiTex });
        const facePlane = new THREE.Mesh(new THREE.CircleGeometry(0.40, 28), faceMat);
        facePlane.scale.set(0.98, 1.10, 1.0);
        facePlane.position.set(0, 0, 0.295);
        headGroup.add(facePlane);

        // Dark shadowy hood & straggly hair framing her face
        const hoodArc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.48, 0.56, 0.96, 20, 1, true, Math.PI * 0.32, Math.PI * 1.36),
            matHair
        );
        hoodArc.position.set(0, 0.02, -0.02);
        headGroup.add(hoodArc);

        const hoodCrown = new THREE.Mesh(new THREE.SphereGeometry(0.50, 18, 14), matHair);
        hoodCrown.scale.set(1.05, 0.68, 0.95);
        hoodCrown.position.set(0, 0.38, -0.04);
        headGroup.add(hoodCrown);

        // Long creepy dark hair strands hanging beside her cheeks
        for (let s = -1; s <= 1; s += 2) {
            for (let h = 0; h < 3; h++) {
                const strand = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.78 + h * 0.14, 6), matHair);
                strand.rotation.x = Math.PI;
                strand.position.set(s * (0.37 + h * 0.05), -0.18 - h * 0.06, 0.14 - h * 0.09);
                strand.rotation.z = s * (0.08 + h * 0.05);
                headGroup.add(strand);
            }
        }

        group.userData.head = headGroup;

        // --- 5. 8 Long Articulated Glossy-Black Spider Legs (4 Left, 4 Right) ---
        const spiderLegGroup = new THREE.Group();
        spiderLegGroup.position.set(0, 1.48, -0.14);
        spiderLegGroup.scale.setScalar(0.01);
        spiderLegGroup.visible = false;
        group.add(spiderLegGroup);

        const spiderLegs = [];
        const upAxis = new THREE.Vector3(0, 1, 0);
        const legAnglesDeg = [-55, -18.5, 18.5, 55];

        for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
            const side = (sideIdx === 0) ? 1 : -1; // +1 = left (+X), -1 = right (-X)
            for (let idx = 0; idx < 4; idx++) {
                const pivot = new THREE.Group();
                pivot.position.set(side * 0.26, 0.24 - idx * 0.16, 0.06 - idx * 0.08);

                const baseRotY = side * (legAnglesDeg[idx] * Math.PI / 180);
                pivot.rotation.y = baseRotY;

                // Angled upward dark glossy femur (CylinderGeometry)
                const kneePos = new THREE.Vector3(side * 1.25, 1.05 - idx * 0.08, 0);
                const femurDir = kneePos.clone();
                const femurLen = femurDir.length();
                const femurGeo = new THREE.CylinderGeometry(0.072, 0.105, femurLen, 10);
                const femurMesh = new THREE.Mesh(femurGeo, matChitin);
                femurMesh.position.copy(kneePos).multiplyScalar(0.5);
                femurMesh.quaternion.setFromUnitVectors(upAxis, femurDir.clone().normalize());
                femurMesh.castShadow = true;
                pivot.add(femurMesh);

                // Knobby knee joint (SphereGeometry)
                const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), matChitin);
                kneeJoint.position.copy(kneePos);
                kneeJoint.castShadow = true;
                pivot.add(kneeJoint);

                // Long sharp downward-pointing tibia/claw (ConeGeometry)
                const clawTipPos = new THREE.Vector3(side * 2.28, -1.72, 0);
                const tibiaVec = new THREE.Vector3().subVectors(clawTipPos, kneePos);
                const tibiaLen = tibiaVec.length();
                const tibiaGeo = new THREE.ConeGeometry(0.082, tibiaLen, 10);
                const tibiaMesh = new THREE.Mesh(tibiaGeo, matClaw);
                tibiaMesh.position.copy(kneePos).add(clawTipPos).multiplyScalar(0.5);
                tibiaMesh.quaternion.setFromUnitVectors(upAxis, tibiaVec.clone().normalize());
                tibiaMesh.castShadow = true;
                pivot.add(tibiaMesh);

                spiderLegGroup.add(pivot);
                spiderLegs.push({
                    pivot: pivot,
                    side: side,
                    idx: idx,
                    baseRotY: baseRotY
                });
            }
        }

        group.userData.spiderLegGroup = spiderLegGroup;
        group.userData.spiderLegs = spiderLegs;

        return group;
    },

    // EXTREMELY HUGE Colossal Pitch-Black Obsidian Dragon with blazing red eyes & grasping talons
    createColossalBlackDragon: function() {
        const dragonGroup = new THREE.Group();

        // Inner scaled model root (~4.0x colossal scale) so grabAnchor stays at scale 1.0 for snatched pigeons
        const modelRoot = new THREE.Group();
        modelRoot.scale.setScalar(4.0);
        modelRoot.position.set(0, 1.35, 0);
        dragonGroup.add(modelRoot);

        // Obsidian scaled materials
        const texObsidian = texGen.generateScale('#121216', '#040406', false);
        const texWingMem = texGen.generateScale('#1b060a', '#060608', false);

        const matObsidian = new THREE.MeshStandardMaterial({
            map: texObsidian,
            color: 0x121216,
            roughness: 0.35,
            metalness: 0.45,
            emissive: 0x160204,
            emissiveIntensity: 0.35
        });
        const matObsidianDark = new THREE.MeshStandardMaterial({
            color: 0x06060a,
            roughness: 0.30,
            metalness: 0.55,
            emissive: 0x120103,
            emissiveIntensity: 0.25
        });
        const matBellyPlate = new THREE.MeshStandardMaterial({
            color: 0x141016,
            roughness: 0.42,
            metalness: 0.48,
            emissive: 0x220408,
            emissiveIntensity: 0.30
        });
        const matWingMem = new THREE.MeshStandardMaterial({
            map: texWingMem,
            color: 0x14080b,
            emissive: 0x2a0408,
            emissiveIntensity: 0.32,
            roughness: 0.55,
            metalness: 0.18,
            side: THREE.DoubleSide
        });
        const matWingBone = new THREE.MeshStandardMaterial({
            color: 0x07070b,
            roughness: 0.32,
            metalness: 0.58,
            emissive: 0x180205,
            emissiveIntensity: 0.25
        });
        const matFang = new THREE.MeshStandardMaterial({
            color: 0xe7e5e4,
            roughness: 0.20,
            metalness: 0.25
        });
        const matBlazingEye = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 2.5,
            roughness: 0.08,
            metalness: 0.1
        });

        // --- 1. Massive Armored Obsidian Torso & Chest ---
        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), matObsidian);
        torso.scale.set(0.96, 0.88, 1.55);
        torso.position.set(0, 0.32, 0.0);
        torso.castShadow = true;
        modelRoot.add(torso);

        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), matObsidian);
        chest.scale.set(1.05, 0.96, 1.05);
        chest.position.set(0, 0.36, 0.36);
        chest.castShadow = true;
        modelRoot.add(chest);

        // Segmented obsidian belly plates
        for (let b = 0; b < 5; b++) {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28 - b * 0.02, 0.30 - b * 0.02, 0.14, 12), matBellyPlate);
            plate.scale.set(1.05, 0.45, 0.95);
            plate.position.set(0, 0.04 + b * 0.015, 0.44 - b * 0.20);
            modelRoot.add(plate);
        }

        // Razor-sharp obsidian dorsal spine ridge running along back
        for (let s = 0; s < 6; s++) {
            const spH = 0.22 + (s === 2 ? 0.08 : 0);
            const spine = new THREE.Mesh(new THREE.ConeGeometry(0.055, spH, 5), matObsidianDark);
            spine.position.set(0, 0.72 - Math.abs(s - 2) * 0.03, 0.42 - s * 0.22);
            spine.rotation.x = -0.45;
            modelRoot.add(spine);
        }

        // --- 2. Powerful Serpentine Neck & Massive Horned/Fanged Dragon Skull ---
        const neck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.28, 0.52, 14), matObsidian);
        neck1.position.set(0, 0.56, 0.68);
        neck1.rotation.x = 0.62;
        neck1.castShadow = true;
        modelRoot.add(neck1);

        const neck2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.46, 14), matObsidian);
        neck2.position.set(0, 0.78, 0.98);
        neck2.rotation.x = 0.42;
        neck2.castShadow = true;
        modelRoot.add(neck2);

        // Neck spines
        for (let ns = 0; ns < 3; ns++) {
            const nSpine = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 5), matObsidianDark);
            nSpine.position.set(0, 0.70 + ns * 0.11, 0.62 + ns * 0.14);
            nSpine.rotation.x = -0.55;
            modelRoot.add(nSpine);
        }

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.94, 1.18);
        modelRoot.add(headGroup);

        // Blazing crimson head point light
        const headLight = new THREE.PointLight(0xff1111, 4.5, 16);
        headLight.position.set(0, 0.12, 0.45);
        headGroup.add(headLight);

        // Broad sculpted cranium & heavy brow ridges
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), matObsidian);
        skull.scale.set(1.06, 0.88, 1.26);
        skull.castShadow = true;
        headGroup.add(skull);

        // Elongated upper snout
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.46), matObsidian);
        snout.position.set(0, -0.01, 0.36);
        snout.castShadow = true;
        headGroup.add(snout);

        const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 6), matObsidianDark);
        noseHorn.position.set(0, 0.11, 0.54);
        noseHorn.rotation.x = -0.35;
        headGroup.add(noseHorn);

        // Snarling open lower jaw
        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.09, 0.42), matObsidianDark);
        lowerJaw.position.set(0, -0.15, 0.32);
        lowerJaw.rotation.x = 0.24;
        headGroup.add(lowerJaw);

        // Sharp gleaming upper & lower fangs
        for (let s = -1; s <= 1; s += 2) {
            for (let f = 0; f < 3; f++) {
                const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.095 - f * 0.012, 6), matFang);
                uFang.rotation.x = Math.PI;
                uFang.position.set(s * (0.088 - f * 0.008), -0.11, 0.52 - f * 0.10);
                headGroup.add(uFang);

                const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.075 - f * 0.01, 6), matFang);
                lFang.position.set(s * (0.072 - f * 0.006), -0.12, 0.46 - f * 0.09);
                headGroup.add(lFang);
            }

            // Fierce blazing crimson-red glowing eyes + heavy angled brow crest
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.20), matObsidianDark);
            brow.position.set(s * 0.15, 0.11, 0.16);
            brow.rotation.z = -s * 0.32;
            brow.rotation.y = s * 0.18;
            headGroup.add(brow);

            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 14), matBlazingEye);
            eye.scale.set(0.85, 0.72, 1.35);
            eye.position.set(s * 0.155, 0.055, 0.19);
            headGroup.add(eye);

            // Massive swept-back curved obsidian dragon horns
            const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.46, 10), matObsidianDark);
            hornBase.position.set(s * 0.17, 0.22, -0.12);
            hornBase.rotation.x = -0.82;
            hornBase.rotation.z = -s * 0.30;
            hornBase.castShadow = true;
            headGroup.add(hornBase);

            const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.38, 8), matObsidianDark);
            hornTip.position.set(s * 0.29, 0.42, -0.40);
            hornTip.rotation.x = -1.18;
            hornTip.rotation.z = -s * 0.38;
            headGroup.add(hornTip);

            // Secondary jagged cheek horn
            const cheekHorn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 8), matObsidianDark);
            cheekHorn.position.set(s * 0.22, -0.02, -0.08);
            cheekHorn.rotation.x = -0.95;
            cheekHorn.rotation.z = -s * 0.55;
            headGroup.add(cheekHorn);
        }

        // --- 3. Colossal Sweeping Pitch-Black Bat-Dragon Wings (scale ~2.6) ---
        const wingL = this.createDragonWing(1, matWingMem, matWingBone, 2.6);
        wingL.position.set(0.36, 0.52, 0.14);
        const wingR = this.createDragonWing(-1, matWingMem, matWingBone, 2.6);
        wingR.position.set(-0.36, 0.52, 0.14);
        modelRoot.add(wingL, wingR);

        // --- 4. Massive Hanging Grasping Legs with Huge Obsidian Talons ---
        for (let s = -1; s <= 1; s += 2) {
            const legGroup = new THREE.Group();
            legGroup.position.set(s * 0.28, 0.12, 0.08);

            const pHip = new THREE.Vector3(0, 0, 0);
            const pKnee = new THREE.Vector3(s * 0.08, -0.28, 0.10);
            const pAnkle = new THREE.Vector3(-s * 0.02, -0.54, 0.02);

            legGroup.add(this.makeBoneSegment(pHip, pKnee, 0.13, 0.095, matObsidian));
            legGroup.add(this.makeBoneSegment(pKnee, pAnkle, 0.095, 0.072, matObsidianDark));

            const footKnob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), matObsidianDark);
            footKnob.position.copy(pAnkle);
            legGroup.add(footKnob);

            // 4 huge curved grasping obsidian talons curling inward toward grabAnchor
            const talonOffsets = [
                { x: -s * 0.05, z: 0.10, rx: 0.55, rz: s * 0.28 },
                { x: 0.0,       z: 0.12, rx: 0.62, rz: s * 0.12 },
                { x: s * 0.055, z: 0.09, rx: 0.52, rz: -s * 0.12 },
                { x: 0.0,       z: -0.09, rx: -0.68, rz: 0 } // Rear opposable hallux claw
            ];
            for (let t = 0; t < talonOffsets.length; t++) {
                const to = talonOffsets[t];
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22, 8), matObsidianDark);
                claw.position.set(pAnkle.x + to.x, pAnkle.y - 0.09, pAnkle.z + to.z);
                claw.rotation.x = Math.PI + to.rx;
                claw.rotation.z = to.rz;
                claw.castShadow = true;
                legGroup.add(claw);
            }

            modelRoot.add(legGroup);
        }

        // --- 5. Long Colossal Sinuous Spiked Tail ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.28, -0.62);
        modelRoot.add(tailGroup);

        let prevZ = 0;
        let prevY = 0;
        const tailSegs = 8;
        for (let i = 0; i < tailSegs; i++) {
            const frac = i / tailSegs;
            const r1 = 0.22 * (1 - frac * 0.78);
            const r2 = 0.22 * (1 - ((i + 1) / tailSegs) * 0.78);
            const segLen = 0.34;
            const nextZ = prevZ - segLen;
            const nextY = prevY - 0.04 + Math.sin(frac * Math.PI * 1.5) * 0.05;

            const seg = this.makeBoneSegment(
                new THREE.Vector3(0, prevY, prevZ),
                new THREE.Vector3(0, nextY, nextZ),
                r1, r2, matObsidian
            );
            tailGroup.add(seg);

            // Dorsal tail spike
            const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.036 * (1 - frac * 0.5), 0.16 * (1 - frac * 0.35), 5), matObsidianDark);
            tSpike.position.set(0, (prevY + nextY) * 0.5 + r1 * 0.9, (prevZ + nextZ) * 0.5);
            tSpike.rotation.x = -0.55;
            tailGroup.add(tSpike);

            prevZ = nextZ;
            prevY = nextY;
        }

        // Massive barbed obsidian tail spade
        const tailSpade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 4), matObsidianDark);
        tailSpade.scale.set(1.25, 1.0, 0.35);
        tailSpade.rotation.x = -Math.PI / 2;
        tailSpade.position.set(0, prevY, prevZ - 0.18);
        tailGroup.add(tailSpade);

        // --- 6. Unscaled Grab Anchor directly beneath the talons for attaching snatched pigeons ---
        const grabAnchor = new THREE.Object3D();
        grabAnchor.position.set(0, -0.75, 0.3);
        dragonGroup.add(grabAnchor);

        dragonGroup.userData.wingL = wingL;
        dragonGroup.userData.wingR = wingR;
        dragonGroup.userData.tail = tailGroup;
        dragonGroup.userData.head = headGroup;
        dragonGroup.userData.headLight = headLight;
        dragonGroup.userData.grabAnchor = grabAnchor;

        return dragonGroup;
    },

    // Helper: HALF WOLF, HALF ORCA hybrid for 'worca'
    createWorca: function(pigeonGroup) {
        // --- Wolf materials ---
        const texWolfFur = texGen.generateFeather('#374151', '#111827');
        const texSilverMane = texGen.generateFeather('#cbd5e1', '#64748b');
        const matWolfFur = new THREE.MeshStandardMaterial({
            map: texWolfFur,
            color: 0x374151,
            roughness: 0.90,
            metalness: 0.06
        });
        const matWolfDark = new THREE.MeshStandardMaterial({
            map: texWolfFur,
            color: 0x1f2937,
            roughness: 0.92,
            metalness: 0.05
        });
        const matMane = new THREE.MeshStandardMaterial({
            map: texSilverMane,
            color: 0xdbeafe,
            roughness: 0.88,
            metalness: 0.05
        });
        const matInnerEar = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 });
        const matWolfNose = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.22, metalness: 0.35 });
        const matFang = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.1 });
        const matIceEye = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 1.7,
            roughness: 0.1
        });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x020617 });

        // --- Orca materials ---
        const orcaTex = texGen.generateOrca();
        const matOrcaBlack = new THREE.MeshStandardMaterial({
            map: orcaTex,
            color: 0x0c1017,
            roughness: 0.18,
            metalness: 0.15
        });
        const matOrcaWhite = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.20,
            metalness: 0.08
        });
        const matSaddle = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.24,
            metalness: 0.10
        });

        // === FRONT HALF (z > -0.05): FIERCE MUSCULAR WOLF ===
        // Muscular furry wolf chest & shoulders
        const wolfChest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 26, 20), matWolfFur);
        wolfChest.scale.set(0.94, 0.96, 1.08);
        wolfChest.position.set(0, 0.62, 0.30);
        wolfChest.castShadow = true;
        pigeonGroup.add(wolfChest);

        // Lighter silver-grey chest ruff / mane tufts
        const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.33, 22, 18), matMane);
        chestRuff.scale.set(0.92, 0.96, 0.72);
        chestRuff.position.set(0, 0.56, 0.54);
        pigeonGroup.add(chestRuff);

        for (let s = -1; s <= 1; s += 2) {
            const shoulderMane = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 10), matMane);
            shoulderMane.position.set(s * 0.28, 0.74, 0.26);
            shoulderMane.rotation.z = -s * 0.45;
            shoulderMane.rotation.x = -0.35;
            pigeonGroup.add(shoulderMane);

            // Fur transition tufts overlapping onto the glossy orca back
            const blendTuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 8), matWolfDark);
            blendTuft.position.set(s * 0.24, 0.70, 0.02);
            blendTuft.rotation.x = -Math.PI / 2.4;
            blendTuft.rotation.z = -s * 0.25;
            pigeonGroup.add(blendTuft);
        }

        // Muscular wolf neck
        const wolfNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.42, 18), matWolfFur);
        wolfNeck.position.set(0, 0.88, 0.54);
        wolfNeck.rotation.x = 0.42;
        wolfNeck.castShadow = true;
        pigeonGroup.add(wolfNeck);

        const neckRuff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), matMane);
        neckRuff.scale.set(1.05, 0.85, 0.85);
        neckRuff.position.set(0, 0.80, 0.64);
        pigeonGroup.add(neckRuff);

        // Sculpted fierce Wolf Head
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.06, 0.74);
        pigeonGroup.add(headGroup);

        const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), matWolfFur);
        cranium.scale.set(1.02, 0.92, 1.12);
        cranium.castShadow = true;
        headGroup.add(cranium);

        // Cheek fur tufts
        for (let s = -1; s <= 1; s += 2) {
            const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), matMane);
            cheek.position.set(s * 0.22, -0.05, 0.02);
            cheek.rotation.z = -s * 1.15;
            cheek.rotation.y = -s * 0.25;
            headGroup.add(cheek);
        }

        // Elongated sculpted wolf snout
        const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.36), matWolfFur);
        upperSnout.position.set(0, -0.01, 0.30);
        upperSnout.rotation.x = 0.06;
        upperSnout.castShadow = true;
        headGroup.add(upperSnout);

        const snoutBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.34, 14), matWolfDark);
        snoutBridge.rotation.x = Math.PI / 2 + 0.08;
        snoutBridge.position.set(0, 0.02, 0.28);
        headGroup.add(snoutBridge);

        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.30), matMane);
        lowerJaw.position.set(0, -0.10, 0.27);
        lowerJaw.rotation.x = 0.10;
        headGroup.add(lowerJaw);

        // Glossy black wolf nose
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), matWolfNose);
        nose.scale.set(1.15, 0.85, 0.95);
        nose.position.set(0, 0.01, 0.48);
        headGroup.add(nose);

        // White fangs peeking out from upper & lower jaw
        for (let s = -1; s <= 1; s += 2) {
            const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 8), matFang);
            upperFang.rotation.x = Math.PI;
            upperFang.position.set(s * 0.068, -0.095, 0.36);
            headGroup.add(upperFang);

            const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.052, 8), matFang);
            lowerFang.position.set(s * 0.055, -0.058, 0.32);
            headGroup.add(lowerFang);

            // Fierce glowing ice-blue wolf eyes + angled brow
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.12), matWolfDark);
            brow.position.set(s * 0.135, 0.105, 0.18);
            brow.rotation.z = -s * 0.30;
            headGroup.add(brow);

            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 14), matIceEye);
            eye.scale.set(0.85, 0.88, 1.05);
            eye.position.set(s * 0.135, 0.055, 0.20);
            headGroup.add(eye);

            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 10), matPupil);
            pupil.position.set(s * 0.012, 0, 0.036);
            eye.add(pupil);

            // Pointed furry wolf ears with inner ear detail
            const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 10), matWolfDark);
            earOuter.position.set(s * 0.16, 0.28, -0.02);
            earOuter.rotation.z = -s * 0.20;
            earOuter.rotation.x = 0.12;
            earOuter.castShadow = true;
            headGroup.add(earOuter);

            const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 8), matInnerEar);
            earInner.position.set(0, -0.02, 0.042);
            earOuter.add(earInner);
        }

        // 2 muscular furry front wolf legs with paws grounded firmly at y = 0
        for (let s = -1; s <= 1; s += 2) {
            const legGroup = new THREE.Group();
            legGroup.position.set(s * 0.28, 0, 0.38);

            const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), matWolfFur);
            shoulder.scale.set(0.85, 1.25, 1.05);
            shoulder.position.set(0, 0.46, 0);
            shoulder.castShadow = true;
            legGroup.add(shoulder);

            const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.28, 12), matWolfFur);
            upperArm.position.set(0, 0.32, -0.01);
            upperArm.castShadow = true;
            legGroup.add(upperArm);

            const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.24, 12), matWolfDark);
            lowerArm.position.set(0, 0.14, 0.02);
            lowerArm.castShadow = true;
            legGroup.add(lowerArm);

            // Grounded wolf paw resting at y = 0
            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), matMane);
            paw.scale.set(1.0, 0.52, 1.32);
            paw.position.set(0, 0.048, 0.06);
            paw.castShadow = true;
            legGroup.add(paw);

            // 3 subtle claws on each front paw
            for (let c = -1; c <= 1; c++) {
                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 6), matWolfNose);
                claw.rotation.x = Math.PI / 2 + 0.15;
                claw.position.set(c * 0.036, 0.024, 0.16);
                legGroup.add(claw);
            }

            pigeonGroup.add(legGroup);
        }

        // === BACK HALF (z <= 0): SLEEK GLOSSY ORCA (KILLER WHALE) ===
        // Seamless glossy black orca mid-body emerging from the wolf torso
        const orcaBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), matOrcaBlack);
        orcaBody.scale.set(0.90, 0.84, 1.55);
        orcaBody.position.set(0, 0.54, -0.22);
        orcaBody.castShadow = true;
        pigeonGroup.add(orcaBody);

        // Crisp white orca underbelly
        const orcaBelly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), matOrcaWhite);
        orcaBelly.scale.set(0.82, 0.50, 1.48);
        orcaBelly.position.set(0, 0.34, -0.20);
        pigeonGroup.add(orcaBelly);

        // Iconic white flank flares sweeping up the rear sides
        for (let s = -1; s <= 1; s += 2) {
            const flank = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), matOrcaWhite);
            flank.scale.set(0.36, 0.52, 1.42);
            flank.position.set(s * 0.26, 0.44, -0.52);
            flank.rotation.x = 0.24;
            flank.rotation.y = -s * 0.16;
            pigeonGroup.add(flank);
        }

        // Light-grey saddle patch behind the dorsal fin
        const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 16), matSaddle);
        saddle.scale.set(0.92, 0.40, 0.90);
        saddle.position.set(0, 0.72, -0.44);
        pigeonGroup.add(saddle);

        // Tapering glossy black tail peduncle
        const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.30, 0.84, 22), matOrcaBlack);
        peduncle.rotation.x = Math.PI / 2;
        peduncle.position.set(0, 0.46, -0.96);
        peduncle.castShadow = true;
        pigeonGroup.add(peduncle);

        // Tall curved beveled dorsal fin (THREE.Shape + ExtrudeGeometry)
        const dorsalShape = new THREE.Shape();
        dorsalShape.moveTo(0.22, 0.0);
        dorsalShape.quadraticCurveTo(0.08, 0.42, -0.16, 0.76);
        dorsalShape.quadraticCurveTo(-0.22, 0.78, -0.22, 0.70);
        dorsalShape.quadraticCurveTo(-0.08, 0.34, -0.20, 0.0);
        dorsalShape.closePath();

        const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
            depth: 0.048,
            bevelEnabled: true,
            bevelThickness: 0.020,
            bevelSize: 0.016,
            bevelSegments: 4,
            curveSegments: 16
        });
        dorsalGeo.translate(0, 0, -0.024);
        const dorsalFin = new THREE.Mesh(dorsalGeo, matOrcaBlack);
        dorsalFin.rotation.y = -Math.PI / 2;
        dorsalFin.position.set(0, 0.80, -0.18);
        dorsalFin.castShadow = true;
        pigeonGroup.add(dorsalFin);

        // Horizontal notched crescent whale tail flukes attached to userData.tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.46, -1.32);

        const tailStub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.10, 0.22, 16), matOrcaBlack);
        tailStub.rotation.x = Math.PI / 2;
        tailStub.position.set(0, 0, -0.08);
        tailGroup.add(tailStub);

        const flukeShape = new THREE.Shape();
        flukeShape.moveTo(0.0, 0.08);
        flukeShape.quadraticCurveTo(0.28, 0.02, 0.62, -0.34);
        flukeShape.quadraticCurveTo(0.54, -0.42, 0.32, -0.30);
        flukeShape.quadraticCurveTo(0.14, -0.22, 0.0, -0.14); // Central tail notch
        flukeShape.quadraticCurveTo(-0.14, -0.22, -0.32, -0.30);
        flukeShape.quadraticCurveTo(-0.54, -0.42, -0.62, -0.34);
        flukeShape.quadraticCurveTo(-0.28, 0.02, 0.0, 0.08);
        flukeShape.closePath();

        const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
            depth: 0.036,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.012,
            bevelSegments: 3,
            curveSegments: 14
        });
        flukeGeo.translate(0, 0, -0.018);

        const flukeMesh = new THREE.Mesh(flukeGeo, matOrcaBlack);
        flukeMesh.rotation.x = -Math.PI / 2;
        flukeMesh.position.set(0, 0, -0.14);
        flukeMesh.castShadow = true;
        tailGroup.add(flukeMesh);

        pigeonGroup.add(tailGroup);
        pigeonGroup.userData.tail = tailGroup;
        pigeonGroup.userData.isOrcaTail = true;
    },

    // Helper: Chocolate Australian Labradoodle for 'pepper'
    createPepperLabradoodle: function(pigeonGroup) {
        const texCurl = texGen.generateFeather('#4a2c1d', '#2b160c', 'curly');
        const texCurlLight = texGen.generateFeather('#5c3826', '#3a2014', 'curly');

        const matChoc = new THREE.MeshStandardMaterial({
            map: texCurl,
            color: 0x5a3522,
            roughness: 0.95,
            metalness: 0.02
        });
        const matChocLight = new THREE.MeshStandardMaterial({
            map: texCurlLight,
            color: 0x6b412b,
            roughness: 0.95,
            metalness: 0.02
        });
        const matNose = new THREE.MeshStandardMaterial({ color: 0x26130b, roughness: 0.25, metalness: 0.2 });
        const matEye = new THREE.MeshStandardMaterial({ color: 0x3b1d0a, roughness: 0.08, metalness: 0.65 });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // Fluffy curly chocolate torso
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), matChoc);
        body.scale.set(0.92, 0.90, 1.38);
        body.position.set(0, 0.56, 0.0);
        body.castShadow = true;
        pigeonGroup.add(body);

        // Layered soft fleece curl puffs along chest & back for realistic doodle coat
        const bodyPuffs = [
            [ 0.00, 0.62,  0.34, 0.24, matChocLight],
            [ 0.16, 0.68,  0.14, 0.18, matChoc],
            [-0.16, 0.68,  0.14, 0.18, matChoc],
            [ 0.15, 0.64, -0.22, 0.19, matChoc],
            [-0.15, 0.64, -0.22, 0.19, matChoc],
            [ 0.00, 0.72, -0.06, 0.20, matChocLight]
        ];
        for (let i = 0; i < bodyPuffs.length; i++) {
            const bp = bodyPuffs[i];
            const puff = new THREE.Mesh(new THREE.SphereGeometry(bp[3], 14, 12), bp[4]);
            puff.position.set(bp[0], bp[1], bp[2]);
            pigeonGroup.add(puff);
        }

        // 4 sturdy fluffy curly chocolate legs with rounded paws grounded at y = 0
        const legCoords = [
            [ 0.21,  0.30],
            [-0.21,  0.30],
            [ 0.21, -0.28],
            [-0.21, -0.28]
        ];
        for (let i = 0; i < legCoords.length; i++) {
            const lx = legCoords[i][0];
            const lz = legCoords[i][1];

            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.44, 14), matChoc);
            leg.position.set(lx, 0.24, lz);
            leg.castShadow = true;
            pigeonGroup.add(leg);

            // Curly leg fluff puffs
            const ankleFluff = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), matChocLight);
            ankleFluff.scale.set(1.0, 0.85, 1.0);
            ankleFluff.position.set(lx, 0.16, lz);
            pigeonGroup.add(ankleFluff);

            // Rounded curly paw grounded cleanly at y = 0
            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), matChoc);
            paw.scale.set(1.02, 0.56, 1.24);
            paw.position.set(lx, 0.052, lz + 0.03);
            paw.castShadow = true;
            pigeonGroup.add(paw);
        }

        // Cute rounded teddy-bear Labradoodle head
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.98, 0.44);
        pigeonGroup.add(headGroup);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), matChoc);
        skull.scale.set(1.02, 0.96, 1.04);
        skull.castShadow = true;
        headGroup.add(skull);

        // Fluffy crown puff on top of head
        const crownPuff = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 14), matChocLight);
        crownPuff.scale.set(1.12, 0.72, 1.05);
        crownPuff.position.set(0, 0.20, 0.02);
        headGroup.add(crownPuff);

        // Fluffy teddy-bear cheeks & muzzle/beard puffs
        for (let s = -1; s <= 1; s += 2) {
            const cheekPuff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), matChocLight);
            cheekPuff.position.set(s * 0.17, -0.05, 0.12);
            headGroup.add(cheekPuff);

            const browPuff = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), matChocLight);
            browPuff.scale.set(1.2, 0.7, 0.9);
            browPuff.position.set(s * 0.11, 0.11, 0.21);
            headGroup.add(browPuff);
        }

        // Rounded fluffy muzzle & beard
        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 16), matChocLight);
        muzzle.scale.set(1.12, 0.92, 1.12);
        muzzle.position.set(0, -0.05, 0.24);
        headGroup.add(muzzle);

        const beardPuff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), matChoc);
        beardPuff.scale.set(1.15, 0.78, 0.95);
        beardPuff.position.set(0, -0.14, 0.22);
        headGroup.add(beardPuff);

        // Glossy chocolate-brown button nose
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 14), matNose);
        nose.scale.set(1.18, 0.85, 0.92);
        nose.position.set(0, -0.01, 0.39);
        headGroup.add(nose);

        // Warm dark-amber eyes with crisp white catchlights
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.050, 16, 16), matEye);
            eye.position.set(s * 0.125, 0.055, 0.24);
            headGroup.add(eye);

            const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), matCatch);
            catch1.position.set(s * 0.015, 0.018, 0.042);
            eye.add(catch1);

            // Long floppy curly chocolate ears framing the face
            const earGroup = new THREE.Group();
            earGroup.position.set(s * 0.25, 0.06, 0.02);
            earGroup.rotation.z = s * 0.18;
            earGroup.rotation.x = 0.08;

            const earMain = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 14), matChoc);
            earMain.scale.set(0.75, 1.0, 1.15);
            earMain.position.set(0, -0.14, 0);
            earMain.castShadow = true;
            earGroup.add(earMain);

            const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matChocLight);
            earTip.scale.set(0.78, 0.95, 1.12);
            earTip.position.set(0, -0.28, 0.01);
            earGroup.add(earTip);

            headGroup.add(earGroup);
        }

        // Fluffy curved wagging chocolate tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.62, -0.46);
        pigeonGroup.add(tailGroup);

        const tailPts = [
            [0, 0.06, -0.10, 0.105],
            [0, 0.18, -0.20, 0.110],
            [0, 0.30, -0.22, 0.100],
            [0, 0.40, -0.16, 0.088]
        ];
        for (let i = 0; i < tailPts.length; i++) {
            const tp = tailPts[i];
            const tPuff = new THREE.Mesh(new THREE.SphereGeometry(tp[3], 14, 12), (i % 2 === 0) ? matChoc : matChocLight);
            tPuff.position.set(tp[0], tp[1], tp[2]);
            tPuff.castShadow = true;
            tailGroup.add(tPuff);
        }
        pigeonGroup.userData.tail = tailGroup;
    },

    // Helper: Real Golden Retriever for 'ozzy'
    createOzzyGoldenRetriever: function(pigeonGroup) {
        const texGold = texGen.generateFeather('#e6b35a', '#c88a32');
        const texCream = texGen.generateFeather('#f8e4b7', '#e6b35a');

        const matGold = new THREE.MeshStandardMaterial({
            map: texGold,
            color: 0xebb960,
            roughness: 0.86,
            metalness: 0.04
        });
        const matDeepGold = new THREE.MeshStandardMaterial({
            map: texGold,
            color: 0xd4963b,
            roughness: 0.88,
            metalness: 0.04
        });
        const matCream = new THREE.MeshStandardMaterial({
            map: texCream,
            color: 0xfdf0d1,
            roughness: 0.88,
            metalness: 0.03
        });
        const matNose = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.18, metalness: 0.35 });
        const matEye = new THREE.MeshStandardMaterial({ color: 0x261408, roughness: 0.06, metalness: 0.72 });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matTongue = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.38 });

        // Warm honey-gold athletic Golden Retriever body
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.39, 26, 20), matGold);
        body.scale.set(0.88, 0.86, 1.46);
        body.position.set(0, 0.56, 0.0);
        body.castShadow = true;
        pigeonGroup.add(body);

        // Soft cream-gold chest feathering
        const chestFeather = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), matCream);
        chestFeather.scale.set(0.90, 1.05, 0.72);
        chestFeather.position.set(0, 0.54, 0.44);
        pigeonGroup.add(chestFeather);

        // 4 sturdy golden legs with soft cream-gold feathering on back of legs, grounded at y = 0
        const legSpecs = [
            { x:  0.22, z:  0.34 },
            { x: -0.22, z:  0.34 },
            { x:  0.22, z: -0.32 },
            { x: -0.22, z: -0.32 }
        ];
        for (let i = 0; i < legSpecs.length; i++) {
            const ls = legSpecs[i];
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.070, 0.46, 14), matGold);
            leg.position.set(ls.x, 0.25, ls.z);
            leg.castShadow = true;
            pigeonGroup.add(leg);

            // Soft cream-gold feathering along back of each leg
            const feather = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 8), matCream);
            feather.position.set(ls.x, 0.24, ls.z - 0.075);
            feather.rotation.x = Math.PI + 0.22;
            pigeonGroup.add(feather);

            // Grounded golden paw resting cleanly at y = 0
            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), matCream);
            paw.scale.set(1.0, 0.54, 1.32);
            paw.position.set(ls.x, 0.048, ls.z + 0.04);
            paw.castShadow = true;
            pigeonGroup.add(paw);
        }

        // Graceful neck connecting body to head
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 16), matGold);
        neck.position.set(0, 0.80, 0.42);
        neck.rotation.x = 0.34;
        neck.castShadow = true;
        pigeonGroup.add(neck);

        // Sculpted friendly Golden Retriever head
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.98, 0.54);
        pigeonGroup.add(headGroup);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), matGold);
        skull.scale.set(1.04, 0.95, 1.08);
        skull.castShadow = true;
        headGroup.add(skull);

        // Longer tapered golden muzzle
        const upperMuzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.32, 16), matGold);
        upperMuzzle.rotation.x = Math.PI / 2 + 0.06;
        upperMuzzle.scale.set(1.12, 1.0, 0.85);
        upperMuzzle.position.set(0, -0.02, 0.26);
        upperMuzzle.castShadow = true;
        headGroup.add(upperMuzzle);

        // Soft cream lower jaw forming a gentle smile
        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.24), matCream);
        lowerJaw.position.set(0, -0.10, 0.24);
        lowerJaw.rotation.x = 0.14;
        headGroup.add(lowerJaw);

        // Cute happy pink tongue peeking slightly out of the smile
        const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), matTongue);
        tongue.scale.set(0.95, 0.36, 1.45);
        tongue.position.set(0, -0.095, 0.34);
        tongue.rotation.x = 0.32;
        headGroup.add(tongue);

        // Glossy black button nose
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 14), matNose);
        nose.scale.set(1.18, 0.84, 0.92);
        nose.position.set(0, 0.005, 0.42);
        headGroup.add(nose);

        // Warm soulful dark-brown eyes with white catchlights & soft golden brows
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), matEye);
            eye.position.set(s * 0.125, 0.06, 0.21);
            headGroup.add(eye);

            const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), matCatch);
            catch1.position.set(s * 0.014, 0.018, 0.040);
            eye.add(catch1);

            const brow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), matCream);
            brow.scale.set(1.25, 0.55, 0.80);
            brow.position.set(s * 0.12, 0.12, 0.19);
            brow.rotation.z = s * 0.18;
            headGroup.add(brow);

            // Triangular folded floppy golden ears resting along the cheeks
            const earShape = new THREE.Shape();
            earShape.moveTo(0.0, 0.04);
            earShape.quadraticCurveTo(0.11, -0.02, 0.12, -0.16);
            earShape.quadraticCurveTo(0.08, -0.32, -0.02, -0.30);
            earShape.quadraticCurveTo(-0.10, -0.22, -0.08, -0.04);
            earShape.closePath();

            const earGeo = new THREE.ExtrudeGeometry(earShape, {
                depth: 0.032,
                bevelEnabled: true,
                bevelThickness: 0.012,
                bevelSize: 0.010,
                bevelSegments: 2
            });
            earGeo.translate(0, 0, -0.016);

            const ear = new THREE.Mesh(earGeo, matDeepGold);
            ear.position.set(s * 0.24, 0.08, 0.02);
            ear.rotation.y = s * (Math.PI / 2 - 0.18);
            ear.rotation.z = -s * 0.12;
            ear.castShadow = true;
            headGroup.add(ear);
        }

        // Long feathery wagging golden tail
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.62, -0.50);
        pigeonGroup.add(tailGroup);

        const tailCore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.078, 0.62, 12), matGold);
        tailCore.rotation.x = -Math.PI / 3.2;
        tailCore.position.set(0, 0.18, -0.22);
        tailCore.castShadow = true;
        tailGroup.add(tailCore);

        // Soft cream-gold plume feathers draping underneath the tail
        for (let i = 0; i < 4; i++) {
            const plume = new THREE.Mesh(new THREE.ConeGeometry(0.068 - i * 0.008, 0.24, 8), matCream);
            plume.position.set(0, 0.04 + i * 0.075, -0.10 - i * 0.11);
            plume.rotation.x = Math.PI + 0.35;
            tailGroup.add(plume);
        }
        pigeonGroup.userData.tail = tailGroup;
    },

    // Helper: ULTIMATE PIGEON - Shadow Dragon (ethereal, realistic, pretty)
    createShadowDragon: function(pigeonGroup) {
        const dragonRoot = new THREE.Group();
        dragonRoot.scale.setScalar(1.30);
        pigeonGroup.add(dragonRoot);

        // Iridescent midnight-sapphire & royal-violet dragon scales with procedural scale bump
        const scaleTex = texGen.generateScale('#160a2c', '#060210', false);
        const scaleBump = this._getBump('scale');
        const matScales = new THREE.MeshStandardMaterial({
            map: scaleTex,
            bumpMap: scaleBump,
            bumpScale: 0.05,
            envMapIntensity: 1.6,
            color: 0x1e1446,
            roughness: 0.28,
            metalness: 0.52,
            emissive: 0x241052,
            emissiveIntensity: 0.54
        });
        const matBelly = new THREE.MeshStandardMaterial({
            color: 0xe2ccff,
            roughness: 0.22,
            metalness: 0.76,
            envMapIntensity: 1.5,
            emissive: 0x3b0764,
            emissiveIntensity: 0.36
        });
        const matSilver = new THREE.MeshStandardMaterial({
            color: 0xf1f5f9,
            roughness: 0.14,
            metalness: 0.90,
            envMapIntensity: 1.85,
            emissive: 0x6d28d9,
            emissiveIntensity: 0.28
        });
        const matPearlMoon = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            emissive: 0xd8b4fe,
            emissiveIntensity: 0.78,
            roughness: 0.12,
            metalness: 0.72,
            envMapIntensity: 1.95
        });
        const matCrystalViolet = new THREE.MeshStandardMaterial({
            color: 0xd8b4fe,
            emissive: 0xa855f7,
            emissiveIntensity: 1.65,
            roughness: 0.08,
            metalness: 0.28,
            envMapIntensity: 1.9,
            transparent: true,
            opacity: 0.84
        });
        const matCrystalCyan = new THREE.MeshStandardMaterial({
            color: 0x80f0ff,
            emissive: 0x38bdf8,
            emissiveIntensity: 1.75,
            roughness: 0.08,
            metalness: 0.25,
            envMapIntensity: 1.95,
            transparent: true,
            opacity: 0.86
        });
        const matEyeGlow = new THREE.MeshStandardMaterial({
            color: 0x67e8f9,
            emissive: 0xc084fc,
            emissiveIntensity: 2.2,
            roughness: 0.06,
            metalness: 0.25,
            envMapIntensity: 1.8
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.12,
            envMapIntensity: 2.4,
            transparent: true,
            opacity: 0.34,
            depthWrite: false
        });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x05020a });
        const matWingMembrane = new THREE.MeshStandardMaterial({
            map: texGen.generateScale('#3b0764', '#090314', false),
            bumpMap: scaleBump,
            bumpScale: 0.032,
            envMapIntensity: 1.45,
            color: 0x4c1d95,
            emissive: 0x6b21a8,
            emissiveIntensity: 0.68,
            roughness: 0.28,
            metalness: 0.28,
            transparent: true,
            opacity: 0.90,
            side: THREE.DoubleSide
        });
        const matWingBone = new THREE.MeshStandardMaterial({
            color: 0x1a102b,
            roughness: 0.22,
            metalness: 0.80,
            envMapIntensity: 1.5,
            emissive: 0x3b0764,
            emissiveIntensity: 0.32
        });

        // --- 1. FOUR SLENDER, SCULPTED CLAWED LEGS (Grounded cleanly at y = 0) ---
        const buildLeg = (xSide, zPos, isFront) => {
            const leg = new THREE.Group();
            leg.position.set(xSide * 0.38, 0, zPos);

            const thigh = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.17 : 0.20, 16, 14), matScales);
            thigh.scale.set(0.82, 1.28, 1.08);
            thigh.position.set(0, 0.68, 0);
            thigh.castShadow = true;
            leg.add(thigh);

            const pHip   = new THREE.Vector3(0, 0.68, 0);
            const pKnee  = new THREE.Vector3(xSide * 0.05, 0.39, isFront ? -0.08 : 0.11);
            const pAnkle = new THREE.Vector3(xSide * 0.03, 0.10, isFront ? 0.04 : -0.02);

            leg.add(this.makeBoneSegment(pHip, pKnee, isFront ? 0.11 : 0.13, 0.082, matScales));
            leg.add(this.makeBoneSegment(pKnee, pAnkle, 0.078, 0.064, matScales));

            const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 12), matScales);
            kneeJoint.position.copy(pKnee);
            leg.add(kneeJoint);

            const kneeCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.12, 6), matCrystalViolet);
            kneeCrystal.position.set(pKnee.x, pKnee.y, pKnee.z + (isFront ? -0.075 : 0.075));
            kneeCrystal.rotation.x = isFront ? -Math.PI / 2.2 : Math.PI / 2.2;
            leg.add(kneeCrystal);

            const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.115, 0.075, 12), matScales);
            footPad.position.set(pAnkle.x, 0.038, pAnkle.z + 0.03);
            footPad.castShadow = true;
            leg.add(footPad);

            // 3 sharp metallic silver-amethyst forward claws gripping y = 0
            const clawAngles = [-0.42, 0, 0.42];
            for (let c = 0; c < clawAngles.length; c++) {
                const toeGroup = new THREE.Group();
                toeGroup.position.set(pAnkle.x, 0.038, pAnkle.z + 0.05);
                toeGroup.rotation.y = clawAngles[c];

                const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.10, 8), matScales);
                toe.rotation.x = Math.PI / 2;
                toe.position.set(0, 0, 0.055);
                toeGroup.add(toe);

                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.135, 8), matSilver);
                claw.rotation.x = Math.PI / 2 + 0.22;
                claw.position.set(0, -0.008, 0.14);
                claw.castShadow = true;
                toeGroup.add(claw);

                leg.add(toeGroup);
            }

            // Rear dewclaw
            const dewClaw = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.10, 8), matSilver);
            dewClaw.rotation.x = -Math.PI / 2.2;
            dewClaw.position.set(pAnkle.x, 0.032, pAnkle.z - 0.09);
            leg.add(dewClaw);

            dragonRoot.add(leg);
        };

        buildLeg( 1,  0.42, true);
        buildLeg(-1,  0.42, true);
        buildLeg( 1, -0.44, false);
        buildLeg(-1, -0.44, false);

        // --- 2. SLEEK MUSCULAR TORSO, SILVER-LAVENDER BELLY & STARLIGHT CORE ---
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), matScales);
        chest.scale.set(0.90, 0.88, 1.15);
        chest.position.set(0, 0.84, 0.34);
        chest.castShadow = true;
        dragonRoot.add(chest);

        const midTorso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), matScales);
        midTorso.scale.set(0.80, 0.78, 1.28);
        midTorso.position.set(0, 0.78, -0.10);
        midTorso.castShadow = true;
        dragonRoot.add(midTorso);

        const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), matScales);
        haunches.scale.set(0.88, 0.82, 1.04);
        haunches.position.set(0, 0.76, -0.46);
        haunches.castShadow = true;
        dragonRoot.add(haunches);

        // Glowing starlight-amethyst crystal core on the chest
        const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), matCrystalCyan);
        coreCrystal.scale.set(0.88, 1.25, 0.65);
        coreCrystal.position.set(0, 0.78, 0.66);
        dragonRoot.add(coreCrystal);

        const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 24), matSilver);
        coreHalo.position.set(0, 0.78, 0.64);
        dragonRoot.add(coreHalo);

        // Shimmering silver-lavender armored belly plates
        for (let i = 0; i < 6; i++) {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.25 - i * 0.011, 0.27 - i * 0.011, 0.13, 14), matBelly);
            plate.scale.set(1.0, 0.42, 0.95);
            plate.rotation.x = Math.PI / 2 - 0.15;
            plate.position.set(0, 0.52 - Math.sin(i * 0.5) * 0.025, 0.52 - i * 0.185);
            dragonRoot.add(plate);
        }

        // Translucent shimmering layered violet-cyan crystal dorsal fins along spine
        for (let i = 0; i < 7; i++) {
            const finMat = (i % 2 === 0) ? matCrystalViolet : matCrystalCyan;
            const subMat = (i % 2 === 0) ? matCrystalCyan : matCrystalViolet;
            const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.056 - i * 0.002, 0), finMat);
            fin.scale.set(0.32, 2.6 - i * 0.12, 1.15);
            fin.position.set(0, 1.17 - i * 0.032, 0.46 - i * 0.18);
            fin.rotation.x = -0.62;
            dragonRoot.add(fin);

            // Delicate translucent flanking shimmer shard
            const subFin = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 - i * 0.001, 0), subMat);
            subFin.scale.set(0.26, 1.85 - i * 0.08, 0.88);
            subFin.position.set(0, 1.12 - i * 0.032, 0.39 - i * 0.18);
            subFin.rotation.x = -0.78;
            dragonRoot.add(subFin);
        }

        // --- 3. GRACEFUL LONG S-CURVED NECK ---
        const neckPts = [
            { pos: [0, 1.02, 0.62], r: 0.22 },
            { pos: [0, 1.20, 0.70], r: 0.19 },
            { pos: [0, 1.40, 0.74], r: 0.17 },
            { pos: [0, 1.58, 0.82], r: 0.15 },
            { pos: [0, 1.72, 0.94], r: 0.14 }
        ];
        for (let i = 0; i < neckPts.length; i++) {
            const np = neckPts[i];
            const seg = new THREE.Mesh(new THREE.SphereGeometry(np.r, 16, 14), matScales);
            seg.scale.set(0.90, 1.30, 1.08);
            seg.position.set(np.pos[0], np.pos[1], np.pos[2]);
            seg.castShadow = true;
            dragonRoot.add(seg);

            const scute = new THREE.Mesh(new THREE.BoxGeometry(np.r * 1.1, 0.07, 0.12), matBelly);
            scute.position.set(0, np.pos[1] - 0.03, np.pos[2] + np.r * 0.80);
            scute.rotation.x = -0.32;
            dragonRoot.add(scute);

            const nFin = new THREE.Mesh(
                new THREE.ConeGeometry(0.034, 0.18, 5),
                (i % 2 === 0) ? matCrystalCyan : matCrystalViolet
            );
            nFin.scale.set(0.42, 1.0, 1.35);
            nFin.position.set(0, np.pos[1] + 0.04, np.pos[2] - np.r * 0.95);
            nFin.rotation.x = -0.90;
            dragonRoot.add(nFin);
        }

        // --- 4. PRETTY, NOBLE SHADOW DRAGON HEAD ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.78, 1.04);
        dragonRoot.add(headGroup);

        // Sleek sculpted cranium
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), matScales);
        skull.scale.set(0.92, 0.80, 1.24);
        skull.position.set(0, 0.06, 0.02);
        skull.castShadow = true;
        headGroup.add(skull);

        // Sleek tapered noble snout
        const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.135, 0.44, 14), matScales);
        snout.rotation.x = Math.PI / 2 + 0.06;
        snout.scale.set(1.08, 1.0, 0.78);
        snout.position.set(0, 0.03, 0.34);
        snout.castShadow = true;
        headGroup.add(snout);

        // Delicate silver nasal crest
        const noseCrest = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), matSilver);
        noseCrest.position.set(0, 0.11, 0.46);
        noseCrest.rotation.x = -0.55;
        headGroup.add(noseCrest);

        // Forehead starlight gem
        const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), matCrystalCyan);
        crownGem.scale.set(0.85, 1.1, 0.65);
        crownGem.position.set(0, 0.18, 0.12);
        headGroup.add(crownGem);

        for (let s = -1; s <= 1; s += 2) {
            // Luminous cyan nostril glow
            const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), matCrystalCyan);
            nostril.position.set(s * 0.058, 0.05, 0.50);
            headGroup.add(nostril);

            // Graceful sculpted brow ridge
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.038, 0.20), matSilver);
            brow.position.set(s * 0.135, 0.135, 0.15);
            brow.rotation.z = -s * 0.22;
            brow.rotation.y = s * 0.16;
            headGroup.add(brow);

            // Luminous jewel-like amethyst-cyan eyes with vertical slit pupils & glossy corneal sheen
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), matEyeGlow);
            eye.scale.set(0.76, 0.88, 1.14);
            eye.position.set(s * 0.145, 0.082, 0.17);
            headGroup.add(eye);

            const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.068, 0.022), matPupil);
            pupil.position.set(s * 0.030, 0, 0.042);
            eye.add(pupil);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), matCornea);
            cornea.scale.set(1.04, 1.04, 1.06);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), matCatch);
            catchLight.position.set(s * 0.028, 0.020, 0.044);
            eye.add(catchLight);

            // Twin swept-back curved silver-crescent royal horns (4-segment graceful arc)
            const h1 = new THREE.Vector3(s * 0.11, 0.17, -0.04);
            const h2 = new THREE.Vector3(s * 0.22, 0.34, -0.26);
            const h3 = new THREE.Vector3(s * 0.28, 0.44, -0.56);
            const h4 = new THREE.Vector3(s * 0.20, 0.62, -0.78);
            headGroup.add(this.makeBoneSegment(h1, h2, 0.042, 0.032, matSilver));
            headGroup.add(this.makeBoneSegment(h2, h3, 0.032, 0.020, matSilver));
            headGroup.add(this.makeBoneSegment(h3, h4, 0.020, 0.006, matSilver));

            // Delicate glowing crystalline ear & cheek frills
            for (let f = 0; f < 3; f++) {
                const frill = new THREE.Mesh(
                    new THREE.ConeGeometry(0.022 - f * 0.003, 0.20 - f * 0.035, 5),
                    (f % 2 === 0) ? matCrystalViolet : matCrystalCyan
                );
                frill.scale.set(0.45, 1.0, 1.25);
                frill.position.set(s * (0.17 - f * 0.015), 0.06 - f * 0.055, -0.08 - f * 0.02);
                frill.rotation.x = -Math.PI / 2.2 + f * 0.12;
                frill.rotation.z = -s * (0.52 - f * 0.08);
                headGroup.add(frill);
            }

            // Delicate silver upper fangs
            for (let f = 0; f < 2; f++) {
                const fang = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.058, 6), matSilver);
                fang.rotation.x = Math.PI;
                fang.position.set(s * 0.078, -0.052, 0.28 + f * 0.12);
                headGroup.add(fang);
            }
        }

        // Slender lower jaw with glowing violet-cyan inner throat
        const lowerJaw = new THREE.Group();
        lowerJaw.position.set(0, -0.05, 0.08);
        lowerJaw.rotation.x = 0.22;
        headGroup.add(lowerJaw);

        const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.38), matScales);
        jawMesh.position.set(0, -0.025, 0.22);
        lowerJaw.add(jawMesh);

        const chinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.32), matBelly);
        chinPlate.position.set(0, -0.055, 0.20);
        lowerJaw.add(chinPlate);

        const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), matCrystalCyan);
        throatGlow.scale.set(0.88, 0.60, 1.32);
        throatGlow.position.set(0, -0.035, 0.24);
        headGroup.add(throatGlow);

        const mouthAnchor = new THREE.Object3D();
        mouthAnchor.position.set(0, -0.035, 0.54);
        headGroup.add(mouthAnchor);
        pigeonGroup.userData.mouthAnchor = mouthAnchor;

        // Delicate pearlescent floating crescent-moon & starlight crown halo above head
        const crownHaloGroup = new THREE.Group();
        crownHaloGroup.position.set(0, 0.48, -0.05);
        headGroup.add(crownHaloGroup);

        const starlightRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 10, 36), matPearlMoon);
        starlightRing.rotation.x = Math.PI / 2 - 0.18;
        crownHaloGroup.add(starlightRing);

        const starlightInner = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.007, 8, 28), matCrystalCyan);
        starlightInner.rotation.x = Math.PI / 2 - 0.18;
        starlightInner.position.y = 0.02;
        crownHaloGroup.add(starlightInner);

        // Sculpted pearlescent crescent moon floating at the front peak of the halo
        const moonShape = new THREE.Shape();
        moonShape.absarc(0, 0, 0.135, -0.75 * Math.PI, 0.75 * Math.PI, false);
        moonShape.absarc(0.058, 0, 0.102, 0.65 * Math.PI, -0.65 * Math.PI, true);
        const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
            depth: 0.020,
            bevelEnabled: true,
            bevelThickness: 0.006,
            bevelSize: 0.005,
            bevelSegments: 2,
            curveSegments: 16
        });
        moonGeo.translate(0, 0, -0.010);
        const crescentMoon = new THREE.Mesh(moonGeo, matPearlMoon);
        crescentMoon.position.set(0, 0.15, 0.08);
        crescentMoon.rotation.z = Math.PI / 2;
        crownHaloGroup.add(crescentMoon);

        // Luminous starlight diamond nestled inside the crescent + orbiting star motes
        const centerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), matCrystalCyan);
        centerStar.scale.set(0.85, 1.35, 0.85);
        centerStar.position.set(0, 0.16, 0.085);
        crownHaloGroup.add(centerStar);

        for (let st = 0; st < 6; st++) {
            const ang = (st / 6) * Math.PI * 2;
            const mote = new THREE.Mesh(
                new THREE.OctahedronGeometry(st % 2 === 0 ? 0.028 : 0.020, 0),
                st % 2 === 0 ? matCrystalCyan : matCrystalViolet
            );
            mote.position.set(Math.cos(ang) * 0.28, Math.sin(ang) * 0.05 + 0.02, Math.sin(ang) * 0.28);
            crownHaloGroup.add(mote);
        }

        // --- 5. MASSIVE GOSSAMER-PRETTY STARLIT SHADOW WINGS ---
        const wingL = this.createDragonWing(1, matWingMembrane, matWingBone, 1.55);
        wingL.position.set(0.34, 1.06, 0.24);
        wingL.rotation.z = 0.22;
        dragonRoot.add(wingL);

        const wingR = this.createDragonWing(-1, matWingMembrane, matWingBone, 1.55);
        wingR.position.set(-0.34, 1.06, 0.24);
        wingR.rotation.z = -0.22;
        dragonRoot.add(wingR);

        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;
        pigeonGroup.userData.isDragonWing = true;
        pigeonGroup.userData.isUltimateWing = true;

        // --- 6. LONG FLOWING 7-SEGMENT SINUOUS TAIL WITH CRESCENT-MOON STARLIGHT PLUME ---
        const tailRoot = new THREE.Group();
        tailRoot.position.set(0, 0.74, -0.72);
        dragonRoot.add(tailRoot);

        let prevPt = new THREE.Vector3(0, 0, 0);
        const tailPoints = [
            new THREE.Vector3( 0.05, -0.05, -0.30),
            new THREE.Vector3( 0.12, -0.08, -0.60),
            new THREE.Vector3( 0.08, -0.04, -0.90),
            new THREE.Vector3(-0.02,  0.04, -1.18),
            new THREE.Vector3(-0.10,  0.14, -1.44),
            new THREE.Vector3(-0.08,  0.26, -1.68),
            new THREE.Vector3( 0.00,  0.38, -1.90)
        ];

        for (let i = 0; i < tailPoints.length; i++) {
            const pt = tailPoints[i];
            const r1 = 0.20 - i * 0.023;
            const r2 = Math.max(0.032, r1 - 0.023);
            tailRoot.add(this.makeBoneSegment(prevPt, pt, r1, r2, matScales));

            const mid = prevPt.clone().add(pt).multiplyScalar(0.5);
            const tFin = new THREE.Mesh(
                new THREE.ConeGeometry(0.032 - i * 0.002, 0.16 - i * 0.010, 5),
                (i % 2 === 0) ? matCrystalViolet : matCrystalCyan
            );
            tFin.scale.set(0.42, 1.0, 1.35);
            tFin.position.set(mid.x, mid.y + r1 * 0.9, mid.z);
            tFin.rotation.x = -0.55;
            tailRoot.add(tFin);

            prevPt = pt;
        }

        // Glowing crescent-moon starlight tail plume
        const tailEnd = tailPoints[tailPoints.length - 1];
        const crescentShape = new THREE.Shape();
        crescentShape.moveTo(0.0, 0.14);
        crescentShape.quadraticCurveTo(0.24, 0.12, 0.30, -0.14);
        crescentShape.quadraticCurveTo(0.14, 0.02, 0.0, -0.06);
        crescentShape.quadraticCurveTo(-0.14, 0.02, -0.30, -0.14);
        crescentShape.quadraticCurveTo(-0.24, 0.12, 0.0, 0.14);
        crescentShape.closePath();

        const crescentGeo = new THREE.ExtrudeGeometry(crescentShape, {
            depth: 0.032,
            bevelEnabled: true,
            bevelThickness: 0.010,
            bevelSize: 0.008,
            bevelSegments: 2
        });
        crescentGeo.translate(0, 0, -0.016);
        const tailCrescent = new THREE.Mesh(crescentGeo, matCrystalViolet);
        tailCrescent.rotation.x = -Math.PI / 2 + 0.35;
        tailCrescent.position.set(tailEnd.x, tailEnd.y + 0.02, tailEnd.z - 0.06);
        tailRoot.add(tailCrescent);

        const tailStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matCrystalCyan);
        tailStar.position.set(tailEnd.x, tailEnd.y + 0.04, tailEnd.z - 0.16);
        tailRoot.add(tailStar);

        pigeonGroup.userData.tail = tailRoot;
        pigeonGroup.userData.isDragonTail = true;

        // Shadow Dragon flags (distinct from Inferno Dragon fire)
        pigeonGroup.userData.isShadowDragon = true;
        pigeonGroup.userData.isUltimateDragon = true;
        pigeonGroup.userData.isFire = false;
    },

    // Helper: ULTIMATE PIGEON - Inferno Dragon standing on 4 clawed legs with fire breath
    createUltimateDragon: function(pigeonGroup) {
        const dragonRoot = new THREE.Group();
        dragonRoot.scale.setScalar(1.28);
        pigeonGroup.add(dragonRoot);

        // Materials: obsidian-crimson magma scales with procedural bump & richer golden-bronze metallic armor
        const scaleTex = texGen.generateScale('#2b0909', '#0f0303', true);
        const scaleBump = this._getBump('scale');
        const matScales = new THREE.MeshStandardMaterial({
            map: scaleTex,
            bumpMap: scaleBump,
            bumpScale: 0.055,
            envMapIntensity: 1.4,
            roughness: 0.40,
            metalness: 0.42,
            emissive: 0x3b0900,
            emissiveIntensity: 0.48
        });
        const matBelly = new THREE.MeshStandardMaterial({
            color: 0xe69516,
            roughness: 0.22,
            metalness: 0.82,
            envMapIntensity: 1.65,
            emissive: 0x5c1a00,
            emissiveIntensity: 0.34
        });
        const matBone = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            roughness: 0.22,
            metalness: 0.48,
            envMapIntensity: 1.35
        });
        const matMagma = new THREE.MeshStandardMaterial({
            color: 0xff6600,
            emissive: 0xff4400,
            emissiveIntensity: 1.65,
            roughness: 0.18,
            envMapIntensity: 1.3
        });
        const matEyeGlow = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            emissive: 0xff7700,
            emissiveIntensity: 2.2,
            roughness: 0.06,
            metalness: 0.25,
            envMapIntensity: 1.8
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.15,
            envMapIntensity: 2.4,
            transparent: true,
            opacity: 0.34,
            depthWrite: false
        });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x050202 });
        const matWingMembrane = new THREE.MeshStandardMaterial({
            map: texGen.generateScale('#7f1d1d', '#1f0505', true),
            bumpMap: scaleBump,
            bumpScale: 0.035,
            envMapIntensity: 1.25,
            color: 0xdc2626,
            emissive: 0x991b00,
            emissiveIntensity: 0.62,
            roughness: 0.42,
            metalness: 0.25,
            side: THREE.DoubleSide
        });
        const matWingBone = new THREE.MeshStandardMaterial({
            color: 0x1c0808,
            roughness: 0.30,
            metalness: 0.62,
            envMapIntensity: 1.4,
            emissive: 0x2a0600,
            emissiveIntensity: 0.32
        });

        // --- 1. FOUR SCULPTED CLAWED LEGS (Grounded cleanly at y = 0) ---
        const buildLeg = (xSide, zPos, isFront) => {
            const leg = new THREE.Group();
            leg.position.set(xSide * 0.42, 0, zPos);

            // Muscular shoulder / thigh
            const thigh = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.20 : 0.23, 16, 14), matScales);
            thigh.scale.set(0.85, 1.25, 1.1);
            thigh.position.set(0, 0.66, 0);
            thigh.castShadow = true;
            leg.add(thigh);

            // Upper leg to knee/elbow
            const pHip   = new THREE.Vector3(0, 0.66, 0);
            const pKnee  = new THREE.Vector3(xSide * 0.06, 0.38, isFront ? -0.08 : 0.10);
            const pAnkle = new THREE.Vector3(xSide * 0.04, 0.10, isFront ? 0.04 : -0.02);

            leg.add(this.makeBoneSegment(pHip, pKnee, isFront ? 0.13 : 0.15, 0.095, matScales));
            leg.add(this.makeBoneSegment(pKnee, pAnkle, 0.09, 0.075, matScales));

            // Knee joint armor spur
            const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), matScales);
            kneeJoint.position.copy(pKnee);
            leg.add(kneeJoint);

            const kneeSpur = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), matBone);
            kneeSpur.position.set(pKnee.x, pKnee.y, pKnee.z + (isFront ? -0.08 : 0.08));
            kneeSpur.rotation.x = isFront ? -Math.PI / 2.2 : Math.PI / 2.2;
            leg.add(kneeSpur);

            // Sturdy reptilian foot resting on y = 0
            const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.08, 12), matScales);
            footPad.position.set(pAnkle.x, 0.04, pAnkle.z + 0.03);
            footPad.castShadow = true;
            leg.add(footPad);

            // 3 curved razor-sharp forward claws gripping y = 0
            const clawAngles = [-0.42, 0, 0.42];
            for (let c = 0; c < clawAngles.length; c++) {
                const ang = clawAngles[c];
                const toeGroup = new THREE.Group();
                toeGroup.position.set(pAnkle.x, 0.04, pAnkle.z + 0.05);
                toeGroup.rotation.y = ang;

                const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.11, 8), matScales);
                toe.rotation.x = Math.PI / 2;
                toe.position.set(0, 0, 0.06);
                toeGroup.add(toe);

                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.14, 8), matBone);
                claw.rotation.x = Math.PI / 2 + 0.22;
                claw.position.set(0, -0.008, 0.15);
                claw.castShadow = true;
                toeGroup.add(claw);

                leg.add(toeGroup);
            }

            // 1 rear dewclaw
            const dewClaw = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 8), matBone);
            dewClaw.rotation.x = -Math.PI / 2.2;
            dewClaw.position.set(pAnkle.x, 0.035, pAnkle.z - 0.10);
            leg.add(dewClaw);

            dragonRoot.add(leg);
        };

        buildLeg( 1,  0.44, true);  // Front-left
        buildLeg(-1,  0.44, true);  // Front-right
        buildLeg( 1, -0.46, false); // Back-left
        buildLeg(-1, -0.46, false); // Back-right

        // --- 2. MUSCULAR QUADRUPEDAL TORSO & ARMORED BELLY ---
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), matScales);
        chest.scale.set(0.95, 0.90, 1.15);
        chest.position.set(0, 0.84, 0.34);
        chest.castShadow = true;
        dragonRoot.add(chest);

        const midTorso = new THREE.Mesh(new THREE.SphereGeometry(0.40, 24, 20), matScales);
        midTorso.scale.set(0.84, 0.82, 1.25);
        midTorso.position.set(0, 0.78, -0.10);
        midTorso.castShadow = true;
        dragonRoot.add(midTorso);

        const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), matScales);
        haunches.scale.set(0.92, 0.84, 1.02);
        haunches.position.set(0, 0.76, -0.46);
        haunches.castShadow = true;
        dragonRoot.add(haunches);

        // Glowing magma chest core accent
        const fireCore = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), matMagma);
        fireCore.scale.set(0.95, 0.65, 0.65);
        fireCore.position.set(0, 0.72, 0.62);
        dragonRoot.add(fireCore);

        // Layered overlapping golden bronze belly armor plates
        for (let i = 0; i < 6; i++) {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28 - i * 0.012, 0.30 - i * 0.012, 0.14, 14), matBelly);
            plate.scale.set(1.0, 0.45, 0.95);
            plate.rotation.x = Math.PI / 2 - 0.15;
            plate.position.set(0, 0.50 - Math.sin(i * 0.5) * 0.03, 0.54 - i * 0.19);
            dragonRoot.add(plate);
        }

        // Glowing magma dorsal ridge spines along torso
        for (let i = 0; i < 6; i++) {
            const spine = new THREE.Mesh(new THREE.ConeGeometry(0.055 - i * 0.004, 0.24 - i * 0.012, 6), matMagma);
            spine.position.set(0, 1.18 - i * 0.03, 0.46 - i * 0.21);
            spine.rotation.x = -0.55;
            dragonRoot.add(spine);
        }

        // --- 3. LONG ARCHED SERPENTINE NECK ---
        const neckPts = [
            { pos: [0, 1.02, 0.64], r: 0.25, rotX: 0.45 },
            { pos: [0, 1.20, 0.76], r: 0.22, rotX: 0.30 },
            { pos: [0, 1.38, 0.85], r: 0.19, rotX: 0.15 },
            { pos: [0, 1.54, 0.91], r: 0.17, rotX: 0.08 },
            { pos: [0, 1.66, 0.96], r: 0.16, rotX: 0.20 }
        ];
        for (let i = 0; i < neckPts.length; i++) {
            const np = neckPts[i];
            const seg = new THREE.Mesh(new THREE.SphereGeometry(np.r, 16, 14), matScales);
            seg.scale.set(0.95, 1.25, 1.1);
            seg.position.set(np.pos[0], np.pos[1], np.pos[2]);
            seg.castShadow = true;
            dragonRoot.add(seg);

            // Ventral gold armor scute on neck
            const scute = new THREE.Mesh(new THREE.BoxGeometry(np.r * 1.15, 0.08, 0.14), matBelly);
            scute.position.set(0, np.pos[1] - 0.04, np.pos[2] + np.r * 0.82);
            scute.rotation.x = -0.35;
            dragonRoot.add(scute);

            // Glowing magma neck spine
            const nSpine = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.19, 6), matMagma);
            nSpine.position.set(0, np.pos[1] + 0.05, np.pos[2] - np.r * 0.92);
            nSpine.rotation.x = -0.85;
            dragonRoot.add(nSpine);
        }

        // --- 4. FIERCE SCULPTED DRAGON HEAD ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.72, 1.04);
        dragonRoot.add(headGroup);

        // Angular cranium
        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.42), matScales);
        skull.position.set(0, 0.06, 0.02);
        skull.castShadow = true;
        headGroup.add(skull);

        // Elongated upper snout
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.44), matScales);
        snout.position.set(0, 0.03, 0.36);
        snout.rotation.x = 0.06;
        snout.castShadow = true;
        headGroup.add(snout);

        // Nose ridge & flared nostrils
        const noseTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 6), matBone);
        noseTip.position.set(0, 0.13, 0.50);
        noseTip.rotation.x = -0.35;
        headGroup.add(noseTip);

        for (let s = -1; s <= 1; s += 2) {
            const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), matMagma);
            nostril.position.set(s * 0.075, 0.06, 0.54);
            headGroup.add(nostril);

            // Angry sculpted brow ridge
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.22), matScales);
            brow.position.set(s * 0.16, 0.15, 0.16);
            brow.rotation.z = -s * 0.28;
            brow.rotation.y = s * 0.18;
            headGroup.add(brow);

            // Fierce glowing molten-gold slit eye with glossy corneal specular lens
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), matEyeGlow);
            eye.scale.set(0.75, 0.9, 1.15);
            eye.position.set(s * 0.165, 0.09, 0.18);
            headGroup.add(eye);

            const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.075, 0.025), matPupil);
            pupil.position.set(s * 0.035, 0, 0.045);
            eye.add(pupil);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), matCornea);
            cornea.scale.set(1.04, 1.04, 1.06);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), matCatch);
            catchLight.position.set(s * 0.032, 0.022, 0.048);
            eye.add(catchLight);

            // Long sweeping backward-curved horns (3 segments each)
            const h1 = new THREE.Vector3(s * 0.13, 0.18, -0.06);
            const h2 = new THREE.Vector3(s * 0.24, 0.34, -0.28);
            const h3 = new THREE.Vector3(s * 0.30, 0.44, -0.56);
            const h4 = new THREE.Vector3(s * 0.26, 0.56, -0.74);
            headGroup.add(this.makeBoneSegment(h1, h2, 0.052, 0.040, matBone));
            headGroup.add(this.makeBoneSegment(h2, h3, 0.040, 0.026, matBone));
            headGroup.add(this.makeBoneSegment(h3, h4, 0.026, 0.008, matBone));

            // Cheek / jaw spikes
            const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 6), matBone);
            cheekSpike.position.set(s * 0.20, -0.02, -0.08);
            cheekSpike.rotation.x = -Math.PI / 2.4;
            cheekSpike.rotation.z = -s * 0.45;
            headGroup.add(cheekSpike);

            // Upper fangs
            for (let f = 0; f < 3; f++) {
                const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.068, 6), matBone);
                fang.rotation.x = Math.PI;
                fang.position.set(s * 0.095, -0.06, 0.26 + f * 0.12);
                headGroup.add(fang);
            }
        }

        // Slightly open lower jaw with sharp fangs
        const lowerJaw = new THREE.Group();
        lowerJaw.position.set(0, -0.06, 0.08);
        lowerJaw.rotation.x = 0.28;
        headGroup.add(lowerJaw);

        const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.42), matScales);
        jawMesh.position.set(0, -0.03, 0.22);
        lowerJaw.add(jawMesh);

        const chinArmor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.36), matBelly);
        chinArmor.position.set(0, -0.065, 0.20);
        lowerJaw.add(chinArmor);

        for (let s = -1; s <= 1; s += 2) {
            for (let f = 0; f < 2; f++) {
                const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.058, 6), matBone);
                lFang.position.set(s * 0.075, 0.03, 0.22 + f * 0.13);
                lowerJaw.add(lFang);
            }
        }

        // Glowing molten-orange inner throat/mouth
        const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), matMagma);
        throatGlow.scale.set(0.9, 0.65, 1.35);
        throatGlow.position.set(0, -0.04, 0.26);
        headGroup.add(throatGlow);

        // Mouth anchor for 3D roaring fire breath emitted by engine.js
        const mouthAnchor = new THREE.Object3D();
        mouthAnchor.position.set(0, -0.04, 0.56);
        headGroup.add(mouthAnchor);
        pigeonGroup.userData.mouthAnchor = mouthAnchor;

        // Intricate glowing molten crest halo behind its horned head
        const crestHaloGroup = new THREE.Group();
        crestHaloGroup.position.set(0, 0.24, -0.22);
        crestHaloGroup.rotation.x = -0.18;
        headGroup.add(crestHaloGroup);

        const outerCrestRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.020, 10, 36), matBelly);
        crestHaloGroup.add(outerCrestRing);

        const innerMagmaRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 8, 32), matMagma);
        crestHaloGroup.add(innerMagmaRing);

        // 12 radiating forged golden-bronze & molten-ember flame-crest spokes
        for (let sp = 0; sp < 12; sp++) {
            const ang = (sp / 12) * Math.PI * 2;
            const isMajor = (sp % 2 === 0);
            const spokeLen = isMajor ? 0.19 : 0.12;
            const spokeMat = isMajor ? matMagma : matBelly;
            const spoke = new THREE.Mesh(new THREE.ConeGeometry(isMajor ? 0.028 : 0.020, spokeLen, 5), spokeMat);
            spoke.position.set(Math.cos(ang) * (0.37 + spokeLen * 0.42), Math.sin(ang) * (0.37 + spokeLen * 0.42), 0);
            spoke.rotation.z = ang - Math.PI / 2;
            crestHaloGroup.add(spoke);

            if (isMajor) {
                const emberGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), matEyeGlow);
                emberGem.position.set(Math.cos(ang) * 0.32, Math.sin(ang) * 0.32, 0.018);
                crestHaloGroup.add(emberGem);
            }
        }

        // --- 5. MASSIVE ARTICULATED DRAGON WINGS ---
        const wingL = this.createDragonWing(1, matWingMembrane, matWingBone, 1.55);
        wingL.position.set(0.36, 1.06, 0.24);
        wingL.rotation.z = 0.22;
        dragonRoot.add(wingL);

        const wingR = this.createDragonWing(-1, matWingMembrane, matWingBone, 1.55);
        wingR.position.set(-0.36, 1.06, 0.24);
        wingR.rotation.z = -0.22;
        dragonRoot.add(wingR);

        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;
        pigeonGroup.userData.isDragonWing = true;
        pigeonGroup.userData.isUltimateWing = true;

        // --- 6. LONG SINUOUS MULTI-SEGMENT TAIL WITH FLAME-SPADE TIP ---
        const tailRoot = new THREE.Group();
        tailRoot.position.set(0, 0.74, -0.74);
        dragonRoot.add(tailRoot);

        let prevPt = new THREE.Vector3(0, 0, 0);
        const tailPoints = [
            new THREE.Vector3(0.04, -0.06, -0.32),
            new THREE.Vector3(0.10, -0.10, -0.64),
            new THREE.Vector3(0.06, -0.06, -0.96),
            new THREE.Vector3(-0.04, 0.02, -1.26),
            new THREE.Vector3(-0.10, 0.14, -1.52),
            new THREE.Vector3(-0.06, 0.28, -1.74)
        ];

        for (let i = 0; i < tailPoints.length; i++) {
            const pt = tailPoints[i];
            const r1 = 0.22 - i * 0.028;
            const r2 = Math.max(0.04, r1 - 0.028);
            tailRoot.add(this.makeBoneSegment(prevPt, pt, r1, r2, matScales));

            // Glowing dorsal spine on each tail segment
            const mid = prevPt.clone().add(pt).multiplyScalar(0.5);
            const tSpine = new THREE.Mesh(new THREE.ConeGeometry(0.035 - i * 0.003, 0.16 - i * 0.012, 6), matMagma);
            tSpine.position.set(mid.x, mid.y + r1 * 0.9, mid.z);
            tSpine.rotation.x = -0.5;
            tailRoot.add(tSpine);

            prevPt = pt;
        }

        // Glowing barbed flame-spade tail tip
        const spadeShape = new THREE.Shape();
        spadeShape.moveTo(0, 0.16);
        spadeShape.quadraticCurveTo(0.18, 0.06, 0.22, -0.10);
        spadeShape.quadraticCurveTo(0.08, -0.06, 0.0, -0.34);
        spadeShape.quadraticCurveTo(-0.08, -0.06, -0.22, -0.10);
        spadeShape.quadraticCurveTo(-0.18, 0.06, 0, 0.16);
        spadeShape.closePath();

        const spadeGeo = new THREE.ExtrudeGeometry(spadeShape, {
            depth: 0.04,
            bevelEnabled: true,
            bevelThickness: 0.012,
            bevelSize: 0.01,
            bevelSegments: 2
        });
        spadeGeo.translate(0, 0, -0.02);
        const tailSpade = new THREE.Mesh(spadeGeo, matMagma);
        tailSpade.rotation.x = -Math.PI / 2 + 0.4;
        tailSpade.position.copy(tailPoints[tailPoints.length - 1]);
        tailSpade.position.z -= 0.08;
        tailRoot.add(tailSpade);

        pigeonGroup.userData.tail = tailRoot;
        pigeonGroup.userData.isDragonTail = true;

        // Fire & Ultimate aura flags
        pigeonGroup.userData.isUltimateDragon = true;
        pigeonGroup.userData.isFire = true;
        pigeonGroup.userData.isGodly = true;
    },

    // Helper: ULTIMATE PHOENIX - Towering majestic solar-fire raptor with 4-tier sculpted wings, 9-plume crown & rotating solar heart rings
    createUltimatePhoenix: function(pigeonGroup) {
        const phoenixRoot = new THREE.Group();
        phoenixRoot.scale.setScalar(1.82);
        phoenixRoot.position.y = 0.72;
        pigeonGroup.add(phoenixRoot);

        // Radiant molten-crimson, solar-amber, fiery-orange & white-gold materials with feather bump
        const featherTex = texGen.generateFeather('#f97316', '#991b1b');
        const goldFeatherTex = texGen.generateFeather('#fde047', '#d97706');
        const featherBump = this._getBump('feather');

        const matCrimson = new THREE.MeshStandardMaterial({
            map: featherTex,
            bumpMap: featherBump,
            bumpScale: 0.048,
            envMapIntensity: 1.6,
            color: 0xdc2626,
            emissive: 0x991b1b,
            emissiveIntensity: 0.65,
            roughness: 0.28,
            metalness: 0.36
        });
        const matScarletTip = new THREE.MeshStandardMaterial({
            map: featherTex,
            bumpMap: featherBump,
            bumpScale: 0.042,
            envMapIntensity: 1.6,
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 1.15,
            roughness: 0.24,
            metalness: 0.30,
            side: THREE.DoubleSide
        });
        const matFieryOrange = new THREE.MeshStandardMaterial({
            map: featherTex,
            bumpMap: featherBump,
            bumpScale: 0.044,
            envMapIntensity: 1.6,
            color: 0xff6b1a,
            emissive: 0xea580c,
            emissiveIntensity: 0.96,
            roughness: 0.22,
            metalness: 0.38,
            side: THREE.DoubleSide
        });
        const matSolarAmber = new THREE.MeshStandardMaterial({
            map: goldFeatherTex,
            bumpMap: featherBump,
            bumpScale: 0.045,
            envMapIntensity: 1.65,
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.86,
            roughness: 0.20,
            metalness: 0.56,
            side: THREE.DoubleSide
        });
        const matArmorGold = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xd97706,
            emissiveIntensity: 0.62,
            roughness: 0.14,
            metalness: 0.90,
            envMapIntensity: 1.85
        });
        const matObsidianBeak = new THREE.MeshStandardMaterial({
            color: 0x1c1917,
            emissive: 0x78350f,
            emissiveIntensity: 0.35,
            roughness: 0.12,
            metalness: 0.88,
            envMapIntensity: 1.9
        });
        const matWhiteGold = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfff3a0,
            emissiveIntensity: 2.45,
            roughness: 0.06,
            metalness: 0.18,
            envMapIntensity: 2.0,
            side: THREE.DoubleSide
        });
        const matCornea = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.02,
            metalness: 0.15,
            envMapIntensity: 2.4,
            transparent: true,
            opacity: 0.38,
            depthWrite: false
        });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // Warm solar point light radiating powerfully from the phoenix
        const solarLight = new THREE.PointLight(0xff6a00, 3.8, 12);
        solarLight.position.set(0, 0.92, 0.55);
        phoenixRoot.add(solarLight);

        // --- 1. AERODYNAMIC SCULPTED RAPTOR-PHOENIX BODY & ROTATING SOLAR HEART RINGS ---
        const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 26, 22), matCrimson);
        torso.scale.set(0.82, 0.92, 1.52);
        torso.position.set(0, 0.64, -0.04);
        torso.rotation.x = -0.24;
        torso.castShadow = true;
        phoenixRoot.add(torso);

        // Sculpted muscular burning-gold breast & keel
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.30, 24, 20), matSolarAmber);
        chest.scale.set(0.88, 0.94, 1.02);
        chest.position.set(0, 0.70, 0.26);
        chest.rotation.x = -0.15;
        chest.castShadow = true;
        phoenixRoot.add(chest);

        const keelArmor = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 6), matArmorGold);
        keelArmor.scale.set(1.05, 1.0, 0.58);
        keelArmor.rotation.x = Math.PI + 0.32;
        keelArmor.position.set(0, 0.48, 0.24);
        phoenixRoot.add(keelArmor);

        // Swept muscular dorsal mantle over the upper back
        const backMantle = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), matFieryOrange);
        backMantle.scale.set(1.18, 0.52, 1.38);
        backMantle.position.set(0, 0.86, -0.06);
        backMantle.rotation.x = -0.22;
        phoenixRoot.add(backMantle);

        // Incandescent white-hot solar heart core + TWO CROSSED ROTATING GOLDEN ENERGY HALO RINGS
        const heartOrigin = new THREE.Group();
        heartOrigin.position.set(0, 0.71, 0.52);
        phoenixRoot.add(heartOrigin);

        const solarHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 1), matWhiteGold);
        solarHeart.scale.set(0.88, 1.18, 0.65);
        heartOrigin.add(solarHeart);

        const heartRingA = new THREE.Group();
        heartRingA.rotation.set(0.42, 0.35, 0.0);
        const torusA = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.015, 10, 32), matArmorGold);
        heartRingA.add(torusA);
        for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), matWhiteGold);
            node.position.set(Math.cos(a) * 0.20, Math.sin(a) * 0.20, 0);
            heartRingA.add(node);
        }
        heartOrigin.add(heartRingA);

        const heartRingB = new THREE.Group();
        heartRingB.rotation.set(-0.48, -0.35, Math.PI / 4);
        const torusB = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.012, 10, 32), matWhiteGold);
        heartRingB.add(torusB);
        for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
            const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), matArmorGold);
            node.position.set(Math.cos(a) * 0.245, Math.sin(a) * 0.245, 0);
            heartRingB.add(node);
        }
        heartOrigin.add(heartRingB);

        // --- 2. ARMORED GOLDEN RAPTOR TALONS TUCKED DYNAMICALLY UNDERNEATH ---
        for (let s = -1; s <= 1; s += 2) {
            const legGroup = new THREE.Group();
            legGroup.position.set(s * 0.16, 0.38, 0.02);
            legGroup.rotation.x = 0.32;

            const thighPlume = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.26, 12), matSolarAmber);
            thighPlume.rotation.x = Math.PI;
            thighPlume.position.set(0, -0.02, 0);
            legGroup.add(thighPlume);

            const shinArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.24, 10), matArmorGold);
            shinArmor.position.set(0, -0.18, -0.02);
            shinArmor.rotation.x = -0.32;
            legGroup.add(shinArmor);

            const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), matArmorGold);
            kneeGuard.position.set(0, -0.10, 0.02);
            legGroup.add(kneeGuard);

            // 3 curved forward armored raptor talons + 1 rear spur talon
            const talonAngles = [-0.42, 0, 0.42];
            for (let t = 0; t < talonAngles.length; t++) {
                const tHolder = new THREE.Group();
                tHolder.position.set(0, -0.28, -0.04);
                tHolder.rotation.y = talonAngles[t];

                const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.095, 8), matArmorGold);
                toe.rotation.x = Math.PI / 2 + 0.48;
                toe.position.set(0, -0.025, 0.042);
                tHolder.add(toe);

                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.105, 8), matObsidianBeak);
                claw.rotation.x = Math.PI / 2 + 1.15;
                claw.position.set(0, -0.068, 0.088);
                tHolder.add(claw);

                legGroup.add(tHolder);
            }

            const rearTalon = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.09, 8), matObsidianBeak);
            rearTalon.rotation.x = -Math.PI / 2 - 0.85;
            rearTalon.position.set(0, -0.31, -0.09);
            legGroup.add(rearTalon);

            phoenixRoot.add(legGroup);
        }

        // --- 3. NOBLE SCULPTED EAGLE-PHOENIX HEAD & 9-PLUME ROYAL FLAME CROWN ---
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.20, 0.44, 16), matSolarAmber);
        neck.position.set(0, 0.98, 0.34);
        neck.rotation.x = 0.26;
        neck.castShadow = true;
        phoenixRoot.add(neck);

        // Swept golden hackle collar feathers around the neck base
        for (let h = 0; h < 6; h++) {
            const ang = (h / 6) * Math.PI * 2;
            const hackle = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.22, 6), (h % 2 === 0) ? matFieryOrange : matSolarAmber);
            hackle.scale.set(0.65, 1.0, 1.2);
            hackle.position.set(Math.sin(ang) * 0.15, 0.86, 0.32 + Math.cos(ang) * 0.15);
            hackle.rotation.x = Math.PI + Math.cos(ang) * 0.42;
            hackle.rotation.z = -Math.sin(ang) * 0.42;
            phoenixRoot.add(hackle);
        }

        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.22, 0.45);
        phoenixRoot.add(headGroup);

        // Sleek aerodynamic eagle-phoenix skull
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), matCrimson);
        skull.scale.set(0.88, 0.92, 1.18);
        skull.castShadow = true;
        headGroup.add(skull);

        // Golden forehead crest plate
        const browPlate = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 6), matArmorGold);
        browPlate.rotation.x = -Math.PI / 2 + 0.38;
        browPlate.scale.set(1.15, 1.0, 0.48);
        browPlate.position.set(0, 0.11, 0.08);
        headGroup.add(browPlate);

        // Fierce glowing white-gold flame-trailed eyes with glossy corneal lenses
        for (let s = -1; s <= 1; s += 2) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), matWhiteGold);
            eye.scale.set(0.82, 0.88, 1.18);
            eye.position.set(s * 0.122, 0.036, 0.135);
            headGroup.add(eye);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.053, 16, 16), matCornea);
            cornea.scale.set(1.04, 1.04, 1.06);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), matCatch);
            catchLight.position.set(s * 0.016, 0.018, 0.044);
            eye.add(catchLight);

            // Sharp golden raptor brow ridge
            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.026, 0.14), matArmorGold);
            brow.position.set(s * 0.115, 0.082, 0.12);
            brow.rotation.z = -s * 0.34;
            brow.rotation.y = s * 0.22;
            headGroup.add(brow);

            // Swept-back incandescent flame-trail streaming behind each eye
            const eyeFlame1 = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24, 6), matWhiteGold);
            eyeFlame1.scale.set(0.45, 1.0, 1.0);
            eyeFlame1.rotation.x = -Math.PI / 2 + 0.18;
            eyeFlame1.rotation.z = -s * 0.24;
            eyeFlame1.position.set(s * 0.152, 0.052, 0.02);
            headGroup.add(eyeFlame1);

            const eyeFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.20, 6), matFieryOrange);
            eyeFlame2.scale.set(0.45, 1.0, 1.0);
            eyeFlame2.rotation.x = -Math.PI / 2 + 0.08;
            eyeFlame2.rotation.z = -s * 0.32;
            eyeFlame2.position.set(s * 0.165, 0.022, -0.02);
            headGroup.add(eyeFlame2);
        }

        // Razor-sharp curved golden-obsidian hooked raptor beak
        const beakBase = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 12), matArmorGold);
        beakBase.rotation.x = Math.PI / 2 + 0.10;
        beakBase.position.set(0, 0.005, 0.245);
        headGroup.add(beakBase);

        const beakBlade = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 10), matObsidianBeak);
        beakBlade.rotation.x = Math.PI / 2 + 0.42;
        beakBlade.position.set(0, -0.018, 0.335);
        headGroup.add(beakBlade);

        const beakHook = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.125, 10), matObsidianBeak);
        beakHook.rotation.x = Math.PI / 2 + 1.12;
        beakHook.position.set(0, -0.068, 0.382);
        headGroup.add(beakHook);

        const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.15, 10), matArmorGold);
        lowerBeak.rotation.x = Math.PI / 2 + 0.20;
        lowerBeak.position.set(0, -0.056, 0.225);
        headGroup.add(lowerBeak);

        // DRAMATIC SWEPT-BACK 9-PLUME ROYAL FLAME CROWN
        const crownSpecs = [
            { x:  0.00, y: 0.175, z: -0.02, h: 0.56, w: 0.042, rx: -0.82, rz:  0.00, mat: matWhiteGold },
            { x:  0.04, y: 0.170, z: -0.03, h: 0.49, w: 0.038, rx: -0.88, rz: -0.16, mat: matArmorGold },
            { x: -0.04, y: 0.170, z: -0.03, h: 0.49, w: 0.038, rx: -0.88, rz:  0.16, mat: matArmorGold },
            { x:  0.08, y: 0.155, z: -0.05, h: 0.43, w: 0.035, rx: -0.96, rz: -0.34, mat: matSolarAmber },
            { x: -0.08, y: 0.155, z: -0.05, h: 0.43, w: 0.035, rx: -0.96, rz:  0.34, mat: matSolarAmber },
            { x:  0.12, y: 0.125, z: -0.07, h: 0.36, w: 0.032, rx: -1.04, rz: -0.52, mat: matFieryOrange },
            { x: -0.12, y: 0.125, z: -0.07, h: 0.36, w: 0.032, rx: -1.04, rz:  0.52, mat: matFieryOrange },
            { x:  0.14, y: 0.075, z: -0.09, h: 0.28, w: 0.028, rx: -1.14, rz: -0.72, mat: matScarletTip },
            { x: -0.14, y: 0.075, z: -0.09, h: 0.28, w: 0.028, rx: -1.14, rz:  0.72, mat: matScarletTip }
        ];
        for (let i = 0; i < crownSpecs.length; i++) {
            const cs = crownSpecs[i];
            const plumeGroup = new THREE.Group();
            plumeGroup.position.set(cs.x, cs.y, cs.z);
            plumeGroup.rotation.x = cs.rx;
            plumeGroup.rotation.z = cs.rz;

            const pShape = new THREE.Shape();
            pShape.moveTo(0, 0);
            pShape.quadraticCurveTo(cs.w, cs.h * 0.38, 0, cs.h);
            pShape.quadraticCurveTo(-cs.w, cs.h * 0.38, 0, 0);
            const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.012, bevelEnabled: false, curveSegments: 8 });
            pGeo.translate(0, 0, -0.006);
            const plumeMesh = new THREE.Mesh(pGeo, cs.mat);
            plumeGroup.add(plumeMesh);
            headGroup.add(plumeGroup);
        }

        // --- 4. MASSIVE 4-TIER SCULPTED FEATHERED PHOENIX WINGS (flaps smoothly UP & DOWN) ---
        const makeSculptedFeather = (len, width, mat, addQuill) => {
            const fGroup = new THREE.Group();
            const fShape = new THREE.Shape();
            fShape.moveTo(0, 0);
            fShape.quadraticCurveTo(width * 0.85, len * 0.28, width * 0.52, len * 0.72);
            fShape.quadraticCurveTo(width * 0.18, len * 0.92, 0, len);
            fShape.quadraticCurveTo(-width * 0.18, len * 0.92, -width * 0.52, len * 0.72);
            fShape.quadraticCurveTo(-width * 0.85, len * 0.28, 0, 0);
            const fGeo = new THREE.ExtrudeGeometry(fShape, {
                depth: 0.016,
                bevelEnabled: true,
                bevelThickness: 0.004,
                bevelSize: 0.004,
                bevelSegments: 1,
                curveSegments: 8
            });
            fGeo.translate(0, 0, -0.008);
            const fMesh = new THREE.Mesh(fGeo, mat);
            fMesh.castShadow = true;
            fGroup.add(fMesh);

            if (addQuill) {
                const quill = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.010, len * 0.82, 5), matArmorGold);
                quill.position.set(0, len * 0.42, 0);
                fGroup.add(quill);
            }
            return fGroup;
        };

        const buildPhoenixWing = (side) => {
            const wingGroup = new THREE.Group();
            const wingInner = new THREE.Group();

            // Curved golden-armored leading wing edge (Shoulder -> Elbow -> Wrist -> Outer Wingtip)
            const pSh = new THREE.Vector3(0.00, 0.02, 0.00);
            const pEl = new THREE.Vector3(0.42, 0.26, 0.01);
            const pWr = new THREE.Vector3(0.92, 0.42, 0.00);
            const pTp = new THREE.Vector3(1.52, 0.48, -0.02);

            wingInner.add(this.makeBoneSegment(pSh, pEl, 0.052, 0.044, matArmorGold));
            wingInner.add(this.makeBoneSegment(pEl, pWr, 0.044, 0.036, matArmorGold));
            wingInner.add(this.makeBoneSegment(pWr, pTp, 0.034, 0.012, matArmorGold));

            // Armored shoulder pauldron & gleaming wrist spur
            const pauldron = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matArmorGold);
            pauldron.scale.set(1.3, 0.85, 0.9);
            pauldron.position.set(0.08, 0.08, 0.0);
            wingInner.add(pauldron);

            const wristSpur = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.22, 6), matWhiteGold);
            wristSpur.position.set(pWr.x + 0.05, pWr.y + 0.11, 0.0);
            wristSpur.rotation.z = -0.52;
            wingInner.add(wristSpur);

            // Helper to sample a point along the curved leading wing arch (t in 0..1)
            const sampleEdge = (t) => {
                if (t < 0.35) {
                    return new THREE.Vector3().lerpVectors(pSh, pEl, t / 0.35);
                } else if (t < 0.72) {
                    return new THREE.Vector3().lerpVectors(pEl, pWr, (t - 0.35) / 0.37);
                }
                return new THREE.Vector3().lerpVectors(pWr, pTp, (t - 0.72) / 0.28);
            };

            // TIER 4 (Outermost / Longest): Blazing Scarlet Ember Primary Flight Feathers (7 sculpted blades)
            for (let i = 0; i < 7; i++) {
                const u = i / 6; // 0 = inner, 1 = outermost tip
                const origin = sampleEdge(0.18 + u * 0.80);
                const len = 0.76 + u * 0.56;
                const wid = 0.115 - u * 0.022;
                const f = makeSculptedFeather(len, wid, matScarletTip, true);
                f.position.copy(origin);
                f.position.z = -0.026;
                // Fan smoothly from downward-sweeping inner feathers to outward-soaring primary tips
                f.rotation.z = -Math.PI + 0.34 + u * 1.18;
                f.rotation.y = -0.10 + u * 0.08;
                wingInner.add(f);
            }

            // TIER 3 (Mid-Outer Secondary Feathers): Vivid Fiery Orange (7 sculpted feathers)
            for (let i = 0; i < 7; i++) {
                const u = i / 6;
                const origin = sampleEdge(0.12 + u * 0.74);
                const len = 0.56 + u * 0.38;
                const wid = 0.115 - u * 0.018;
                const f = makeSculptedFeather(len, wid, matFieryOrange, false);
                f.position.copy(origin);
                f.position.z = 0.004;
                f.rotation.z = -Math.PI + 0.28 + u * 1.12;
                wingInner.add(f);
            }

            // TIER 2 (Mid-Inner Coverts): Molten Solar Amber (6 sculpted feathers)
            for (let i = 0; i < 6; i++) {
                const u = i / 5;
                const origin = sampleEdge(0.08 + u * 0.60);
                const len = 0.38 + u * 0.26;
                const wid = 0.105 - u * 0.012;
                const f = makeSculptedFeather(len, wid, matSolarAmber, false);
                f.position.copy(origin);
                f.position.z = 0.026;
                f.rotation.z = -Math.PI + 0.24 + u * 1.02;
                wingInner.add(f);
            }

            // TIER 1 (Inner Shoulder Mantle): Blinding White-Gold Solar Plumes (5 sculpted feathers)
            for (let i = 0; i < 5; i++) {
                const u = i / 4;
                const origin = sampleEdge(0.04 + u * 0.42);
                const len = 0.24 + u * 0.16;
                const wid = 0.088;
                const f = makeSculptedFeather(len, wid, matWhiteGold, false);
                f.position.copy(origin);
                f.position.z = 0.044;
                f.rotation.z = -Math.PI + 0.22 + u * 0.90;
                wingInner.add(f);
            }

            // Sweep wings gracefully back while keeping +X (left) and -X (right) for clean UP/DOWN Z-axis flapping
            wingInner.rotation.y = (side === 1) ? 0.24 : (Math.PI - 0.24);
            wingGroup.add(wingInner);
            return wingGroup;
        };

        const wingL = buildPhoenixWing(1);
        wingL.position.set(0.26, 0.80, 0.06);
        phoenixRoot.add(wingL);

        const wingR = buildPhoenixWing(-1);
        wingR.position.set(-0.26, 0.80, 0.06);
        phoenixRoot.add(wingR);

        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;
        pigeonGroup.userData.isPhoenixWing = true;

        // --- 5. FIVE FLOWING S-CURVED PEACOCK-FLAME TAIL RIBBONS WITH TEARDROP EYESPOTS ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.48, -0.46);
        phoenixRoot.add(tailGroup);

        const tailSpecs = [
            { yaw: -0.46, len: 1.15, wave: -0.14, mat: matScarletTip },
            { yaw: -0.22, len: 1.42, wave:  0.12, mat: matFieryOrange },
            { yaw:  0.00, len: 1.72, wave:  0.00, mat: matArmorGold },
            { yaw:  0.22, len: 1.42, wave: -0.12, mat: matFieryOrange },
            { yaw:  0.46, len: 1.15, wave:  0.14, mat: matScarletTip }
        ];

        for (let i = 0; i < tailSpecs.length; i++) {
            const ts = tailSpecs[i];
            const isCenter = (i === 2);
            const plumeHolder = new THREE.Group();
            plumeHolder.rotation.y = ts.yaw;

            // Smooth 3D S-curve undulating downward and back
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(ts.wave * 0.6, -0.10, -ts.len * 0.28),
                new THREE.Vector3(-ts.wave * 0.9, -0.02, -ts.len * 0.58),
                new THREE.Vector3(ts.wave * 0.5, -0.18, -ts.len * 0.84),
                new THREE.Vector3(0, -0.08, -ts.len)
            ]);

            const ribbonGeo = new THREE.TubeGeometry(curve, 20, isCenter ? 0.044 : 0.036, 6, false);
            ribbonGeo.scale(1.35, 0.24, 1.0);
            const ribbonMesh = new THREE.Mesh(ribbonGeo, ts.mat);
            ribbonMesh.castShadow = true;
            plumeHolder.add(ribbonMesh);

            // Glowing teardrop solar-flame eyespot at the tip of each S-curved ribbon
            const tipPos = curve.getPoint(1.0);
            const eyeSpot = new THREE.Group();
            eyeSpot.position.copy(tipPos);
            eyeSpot.rotation.x = Math.PI / 2 - 0.15;

            const spotScale = isCenter ? 1.22 : (Math.abs(i - 2) === 1 ? 1.0 : 0.84);
            const outerDrop = new THREE.Mesh(new THREE.SphereGeometry(0.085 * spotScale, 12, 10), matScarletTip);
            outerDrop.scale.set(0.88, 1.45, 0.22);
            eyeSpot.add(outerDrop);

            const midDrop = new THREE.Mesh(new THREE.SphereGeometry(0.062 * spotScale, 12, 10), matArmorGold);
            midDrop.scale.set(0.84, 1.38, 0.28);
            midDrop.position.z = 0.008;
            eyeSpot.add(midDrop);

            const coreDrop = new THREE.Mesh(new THREE.SphereGeometry(0.038 * spotScale, 10, 10), matWhiteGold);
            coreDrop.scale.set(0.82, 1.35, 0.34);
            coreDrop.position.z = 0.014;
            eyeSpot.add(coreDrop);

            plumeHolder.add(eyeSpot);
            tailGroup.add(plumeHolder);
        }

        pigeonGroup.userData.tail = tailGroup;
        pigeonGroup.userData.phoenixRings = [heartRingA, heartRingB];
        pigeonGroup.userData.isUltimatePhoenix = true;
        pigeonGroup.userData.isUltimateDragon = false;
        pigeonGroup.userData.isFire = true;
        pigeonGroup.userData.isGodly = true;
    },

    // Helper: NIELS PIGEON - Legendary royal-gold & sapphire pigeon with portrait head, jeweled crown & floating nametag
    createNielsPigeon: function(pigeonGroup) {
        const featherTex = texGen.generateFeather('#2563eb', '#1e3a8a');
        const goldTex = texGen.generateFeather('#facc15', '#b45309');
        const featherBump = this._getBump('feather');

        const matSapphire = new THREE.MeshStandardMaterial({
            map: featherTex,
            bumpMap: featherBump,
            bumpScale: 0.04,
            color: 0x2563eb,
            emissive: 0x1e3a8a,
            emissiveIntensity: 0.28,
            roughness: 0.30,
            metalness: 0.45,
            envMapIntensity: 1.5
        });
        const matRoyalGold = new THREE.MeshStandardMaterial({
            map: goldTex,
            bumpMap: featherBump,
            bumpScale: 0.038,
            color: 0xfacc15,
            emissive: 0xb45309,
            emissiveIntensity: 0.32,
            roughness: 0.30,
            metalness: 0.45,
            envMapIntensity: 1.65
        });
        const matCrownGold = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xd97706,
            emissiveIntensity: 0.42,
            roughness: 0.16,
            metalness: 0.92,
            envMapIntensity: 1.85
        });
        const matRuby = new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 1.2,
            roughness: 0.10,
            metalness: 0.25
        });
        const matCyanGem = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0ea5e9,
            emissiveIntensity: 1.25,
            roughness: 0.10,
            metalness: 0.25
        });
        const matAuraGold = new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const matHeadBack = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.42,
            metalness: 0.55
        });

        // Warm golden point light
        const nielsLight = new THREE.PointLight(0xfacc15, 2.2, 7);
        nielsLight.position.set(0, 1.15, 0.55);
        pigeonGroup.add(nielsLight);

        // Glowing floating golden aura ring around his feet (y = 0.04)
        const footAura = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.024, 10, 40), matAuraGold);
        footAura.rotation.x = Math.PI / 2;
        footAura.position.set(0, 0.04, 0.02);
        pigeonGroup.add(footAura);

        // --- 1. SLEEK SHIMMERING ROYAL-GOLD & SAPPHIRE PIGEON BODY ---
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 26, 22), matSapphire);
        body.scale.set(0.92, 0.90, 1.28);
        body.position.set(0, 0.54, 0.0);
        body.castShadow = true;
        body.receiveShadow = true;
        pigeonGroup.add(body);

        // Shimmering royal-gold breast & chest collar
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 18), matRoyalGold);
        chest.scale.set(0.94, 0.90, 0.92);
        chest.position.set(0, 0.58, 0.24);
        chest.castShadow = true;
        pigeonGroup.add(chest);

        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 16), matSapphire);
        neck.position.set(0, 0.84, 0.22);
        neck.rotation.x = 0.14;
        neck.castShadow = true;
        pigeonGroup.add(neck);

        // --- 2. GOLDEN FEATHERED WINGS (wingL, wingR) ---
        const wingGeo = new THREE.SphereGeometry(0.24, 18, 16);
        const wingL = new THREE.Group();
        wingL.position.set(0.33, 0.58, -0.02);
        const wingLMesh = new THREE.Mesh(wingGeo, matRoyalGold);
        wingLMesh.scale.set(0.30, 0.82, 1.48);
        wingLMesh.position.set(0.04, -0.02, -0.04);
        wingLMesh.castShadow = true;
        wingL.add(wingLMesh);

        const wingR = new THREE.Group();
        wingR.position.set(-0.33, 0.58, -0.02);
        const wingRMesh = new THREE.Mesh(wingGeo, matRoyalGold);
        wingRMesh.scale.set(0.30, 0.82, 1.48);
        wingRMesh.position.set(-0.04, -0.02, -0.04);
        wingRMesh.castShadow = true;
        wingR.add(wingRMesh);

        pigeonGroup.add(wingL, wingR);
        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;

        // --- 3. ROYAL SAPPHIRE & GOLD FAN TAIL ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.44, -0.44);
        for (let i = -1; i <= 1; i++) {
            const fMat = (i === 0) ? matRoyalGold : matSapphire;
            const feather = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), fMat);
            feather.scale.set(0.76, 0.20, 1.95);
            feather.position.set(i * 0.09, 0.04, -0.16);
            feather.rotation.y = -i * 0.24;
            feather.rotation.x = 0.26;
            feather.castShadow = true;
            tailGroup.add(feather);
        }
        pigeonGroup.add(tailGroup);
        pigeonGroup.userData.tail = tailGroup;

        // --- 4. GOLDEN FEET STANDING CLEANLY ON y = 0 ---
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.24, 10), matCrownGold);
            leg.position.set(s * 0.14, 0.13, 0.04);
            leg.castShadow = true;
            pigeonGroup.add(leg);

            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), matCrownGold);
                toe.scale.set(0.82, 0.50, 2.25);
                toe.position.set(s * 0.14 + t * 0.036, 0.014, 0.095);
                toe.rotation.y = t * 0.36;
                pigeonGroup.add(toe);
            }
        }

        // --- 5. HEAD WITH BRIGHT PORTRAIT OF assets/hello-niels-creature.png + JEWELED ROYAL CROWN ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.14, 0.26);
        pigeonGroup.add(headGroup);

        // Rounded 3D head backing
        const headBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.26), matHeadBack);
        headBack.castShadow = true;
        headGroup.add(headBack);

        const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 16), matSapphire);
        headSphere.scale.set(1.04, 1.04, 0.68);
        headSphere.position.set(0, 0, -0.02);
        headGroup.add(headSphere);

        // Golden trim frame around portrait
        const trimBox = new THREE.Mesh(new THREE.BoxGeometry(0.485, 0.485, 0.04), matCrownGold);
        trimBox.position.set(0, 0, 0.12);
        headGroup.add(trimBox);

        // Bright front-facing portrait of assets/hello-niels-creature.png
        const nielsTex = new THREE.TextureLoader().load('assets/hello-niels-creature.png');
        const faceMat = new THREE.MeshBasicMaterial({ map: nielsTex });
        const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), faceMat);
        facePlane.position.set(0, 0, 0.146);
        headGroup.add(facePlane);

        // Gleaming metallic golden royal crown studded with ruby & cyan gems
        const crownGroup = new THREE.Group();
        crownGroup.position.set(0, 0.26, 0.02);
        headGroup.add(crownGroup);

        const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.11, 20), matCrownGold);
        crownBand.position.y = 0.055;
        crownBand.castShadow = true;
        crownGroup.add(crownBand);

        const spikeCount = 6;
        for (let i = 0; i < spikeCount; i++) {
            const ang = (i / spikeCount) * Math.PI * 2;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), matCrownGold);
            spike.position.set(Math.sin(ang) * 0.165, 0.175, Math.cos(ang) * 0.165);
            crownGroup.add(spike);

            const gemMat = (i % 2 === 0) ? matRuby : matCyanGem;
            const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), gemMat);
            tipGem.position.set(Math.sin(ang) * 0.165, 0.255, Math.cos(ang) * 0.165);
            crownGroup.add(tipGem);

            const bandGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), (i % 2 === 0) ? matCyanGem : matRuby);
            bandGem.position.set(Math.sin(ang) * 0.175, 0.055, Math.cos(ang) * 0.175);
            crownGroup.add(bandGem);
        }

        // --- 6. FLOATING CRISP 512x128 CANVAS SPRITE NAMETAG DIRECTLY ABOVE CROWN (y = 1.85) ---
        const tagCanvas = document.createElement('canvas');
        tagCanvas.width = 512;
        tagCanvas.height = 128;
        const ctx = tagCanvas.getContext('2d');
        ctx.clearRect(0, 0, 512, 128);
        ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.save();
        ctx.shadowColor = 'rgba(250, 204, 21, 0.95)';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineJoin = 'round';
        ctx.strokeText('\uD83D\uDC51 Niels Pigeon', 256, 66);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('\uD83D\uDC51 Niels Pigeon', 256, 66);
        ctx.restore();

        const tagTex = new THREE.CanvasTexture(tagCanvas);
        const tagMat = new THREE.SpriteMaterial({
            map: tagTex,
            transparent: true,
            depthWrite: false
        });
        const nameSprite = new THREE.Sprite(tagMat);
        nameSprite.position.set(0, 1.85, 0.22);
        nameSprite.scale.set(2.15, 0.54, 1);
        pigeonGroup.add(nameSprite);

        pigeonGroup.userData.isNielsPigeon = true;
    },

    // Helper: ICE DRAGON - Majestic quadrupedal frost dragon with glacier-crystal talons, spikes & frost breath
    createIceDragon: function(pigeonGroup) {
        const dragonRoot = new THREE.Group();
        dragonRoot.scale.setScalar(1.34);
        pigeonGroup.add(dragonRoot);

        // Shimmering diamond-ice & glacier-blue scale materials with procedural scale bump
        const scaleTex = texGen.generateScale('#38bdf8', '#0c4a6e', false);
        const scaleBump = this._getBump('scale');
        const matScales = new THREE.MeshStandardMaterial({
            map: scaleTex,
            bumpMap: scaleBump,
            bumpScale: 0.05,
            envMapIntensity: 1.85,
            color: 0x56ccf2,
            roughness: 0.20,
            metalness: 0.48,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.38
        });
        const matBelly = new THREE.MeshStandardMaterial({
            color: 0xeaf8ff,
            roughness: 0.18,
            metalness: 0.62,
            envMapIntensity: 1.75,
            emissive: 0x7dd3fc,
            emissiveIntensity: 0.32
        });
        const matIceCrystal = new THREE.MeshStandardMaterial({
            color: 0xbef8ff,
            emissive: 0x22d3ee,
            emissiveIntensity: 1.35,
            roughness: 0.08,
            metalness: 0.25,
            envMapIntensity: 2.0,
            transparent: true,
            opacity: 0.84,
            flatShading: true
        });
        const matGlacierClaw = new THREE.MeshStandardMaterial({
            color: 0xdffbff,
            emissive: 0x38bdf8,
            emissiveIntensity: 1.05,
            roughness: 0.08,
            metalness: 0.25,
            envMapIntensity: 2.0,
            transparent: true,
            opacity: 0.88,
            flatShading: true
        });
        const matEyeGlow = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x22d3ee,
            emissiveIntensity: 2.35,
            roughness: 0.05,
            metalness: 0.25,
            envMapIntensity: 2.1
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
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x042f2e });
        const matWingMembrane = new THREE.MeshStandardMaterial({
            map: texGen.generateScale('#7dd3fc', '#0369a1', false),
            bumpMap: scaleBump,
            bumpScale: 0.032,
            envMapIntensity: 1.65,
            color: 0x7dd3fc,
            emissive: 0x0284c7,
            emissiveIntensity: 0.58,
            roughness: 0.18,
            metalness: 0.36,
            transparent: true,
            opacity: 0.86,
            side: THREE.DoubleSide
        });
        const matWingBone = new THREE.MeshStandardMaterial({
            color: 0xd0f0ff,
            roughness: 0.16,
            metalness: 0.72,
            envMapIntensity: 1.8,
            emissive: 0x0369a1,
            emissiveIntensity: 0.32
        });

        // Frosty cyan PointLight
        const frostLight = new THREE.PointLight(0x38bdf8, 2.8, 10);
        frostLight.position.set(0, 1.3, 0.7);
        dragonRoot.add(frostLight);

        // --- 1. FOUR SCULPTED FROST-CLAWED LEGS (Grounded cleanly at y = 0) ---
        const buildLeg = (xSide, zPos, isFront) => {
            const leg = new THREE.Group();
            leg.position.set(xSide * 0.41, 0, zPos);

            const thigh = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.19 : 0.22, 16, 14), matScales);
            thigh.scale.set(0.85, 1.26, 1.08);
            thigh.position.set(0, 0.66, 0);
            thigh.castShadow = true;
            leg.add(thigh);

            const pHip   = new THREE.Vector3(0, 0.66, 0);
            const pKnee  = new THREE.Vector3(xSide * 0.06, 0.38, isFront ? -0.08 : 0.10);
            const pAnkle = new THREE.Vector3(xSide * 0.04, 0.10, isFront ? 0.04 : -0.02);

            leg.add(this.makeBoneSegment(pHip, pKnee, isFront ? 0.125 : 0.145, 0.09, matScales));
            leg.add(this.makeBoneSegment(pKnee, pAnkle, 0.086, 0.072, matScales));

            const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), matScales);
            kneeJoint.position.copy(pKnee);
            leg.add(kneeJoint);

            const kneeCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.15, 5), matIceCrystal);
            kneeCrystal.position.set(pKnee.x, pKnee.y, pKnee.z + (isFront ? -0.08 : 0.08));
            kneeCrystal.rotation.x = isFront ? -Math.PI / 2.2 : Math.PI / 2.2;
            leg.add(kneeCrystal);

            const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.078, 12), matScales);
            footPad.position.set(pAnkle.x, 0.039, pAnkle.z + 0.03);
            footPad.castShadow = true;
            leg.add(footPad);

            // 3 translucent glacier-crystal forward talons gripping y = 0
            const clawAngles = [-0.42, 0, 0.42];
            for (let c = 0; c < clawAngles.length; c++) {
                const toeGroup = new THREE.Group();
                toeGroup.position.set(pAnkle.x, 0.039, pAnkle.z + 0.05);
                toeGroup.rotation.y = clawAngles[c];

                const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.035, 0.105, 8), matScales);
                toe.rotation.x = Math.PI / 2;
                toe.position.set(0, 0, 0.058);
                toeGroup.add(toe);

                const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.15, 5), matGlacierClaw);
                claw.rotation.x = Math.PI / 2 + 0.22;
                claw.position.set(0, -0.008, 0.15);
                claw.castShadow = true;
                toeGroup.add(claw);

                leg.add(toeGroup);
            }

            const dewClaw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 5), matGlacierClaw);
            dewClaw.rotation.x = -Math.PI / 2.2;
            dewClaw.position.set(pAnkle.x, 0.034, pAnkle.z - 0.10);
            leg.add(dewClaw);

            dragonRoot.add(leg);
        };

        buildLeg( 1,  0.44, true);
        buildLeg(-1,  0.44, true);
        buildLeg( 1, -0.46, false);
        buildLeg(-1, -0.46, false);

        // --- 2. MUSCULAR GLACIAL TORSO & FROSTED SILVER-WHITE BELLY ARMOR PLATES ---
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 20), matScales);
        chest.scale.set(0.94, 0.90, 1.15);
        chest.position.set(0, 0.84, 0.34);
        chest.castShadow = true;
        dragonRoot.add(chest);

        const midTorso = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 20), matScales);
        midTorso.scale.set(0.84, 0.82, 1.26);
        midTorso.position.set(0, 0.78, -0.10);
        midTorso.castShadow = true;
        dragonRoot.add(midTorso);

        const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), matScales);
        haunches.scale.set(0.90, 0.84, 1.04);
        haunches.position.set(0, 0.76, -0.46);
        haunches.castShadow = true;
        dragonRoot.add(haunches);

        // Glowing glacial crystal heart on chest
        const frostCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), matIceCrystal);
        frostCore.scale.set(0.90, 1.20, 0.62);
        frostCore.position.set(0, 0.75, 0.65);
        dragonRoot.add(frostCore);

        // Frosted silver-white armored belly plates
        for (let i = 0; i < 6; i++) {
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.27 - i * 0.012, 0.29 - i * 0.012, 0.14, 14), matBelly);
            plate.scale.set(1.0, 0.44, 0.95);
            plate.rotation.x = Math.PI / 2 - 0.15;
            plate.position.set(0, 0.50 - Math.sin(i * 0.5) * 0.028, 0.54 - i * 0.19);
            dragonRoot.add(plate);
        }

        // Jagged translucent cyan-ice crystal dorsal spikes along torso
        for (let i = 0; i < 6; i++) {
            const spine = new THREE.Mesh(new THREE.ConeGeometry(0.062 - i * 0.004, 0.30 - i * 0.015, 5), matIceCrystal);
            spine.position.set(0, 1.20 - i * 0.03, 0.46 - i * 0.21);
            spine.rotation.x = -0.52;
            dragonRoot.add(spine);
        }

        // --- 3. ARCHED FROST NECK ---
        const neckPts = [
            { pos: [0, 1.02, 0.64], r: 0.24 },
            { pos: [0, 1.20, 0.76], r: 0.21 },
            { pos: [0, 1.38, 0.85], r: 0.185 },
            { pos: [0, 1.54, 0.91], r: 0.165 },
            { pos: [0, 1.66, 0.96], r: 0.155 }
        ];
        for (let i = 0; i < neckPts.length; i++) {
            const np = neckPts[i];
            const seg = new THREE.Mesh(new THREE.SphereGeometry(np.r, 16, 14), matScales);
            seg.scale.set(0.94, 1.24, 1.1);
            seg.position.set(np.pos[0], np.pos[1], np.pos[2]);
            seg.castShadow = true;
            dragonRoot.add(seg);

            const scute = new THREE.Mesh(new THREE.BoxGeometry(np.r * 1.15, 0.08, 0.14), matBelly);
            scute.position.set(0, np.pos[1] - 0.04, np.pos[2] + np.r * 0.82);
            scute.rotation.x = -0.35;
            dragonRoot.add(scute);

            const nSpine = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.24, 5), matIceCrystal);
            nSpine.position.set(0, np.pos[1] + 0.06, np.pos[2] - np.r * 0.92);
            nSpine.rotation.x = -0.82;
            dragonRoot.add(nSpine);
        }

        // --- 4. FIERCE FROST-HORNED SKULL WITH ICY-CYAN SLIT EYES & CRYSTALLINE CHEEK SPIKES ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.72, 1.04);
        dragonRoot.add(headGroup);

        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.42), matScales);
        skull.position.set(0, 0.06, 0.02);
        skull.castShadow = true;
        headGroup.add(skull);

        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.44), matScales);
        snout.position.set(0, 0.03, 0.36);
        snout.rotation.x = 0.06;
        snout.castShadow = true;
        headGroup.add(snout);

        const noseCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 5), matIceCrystal);
        noseCrystal.position.set(0, 0.14, 0.50);
        noseCrystal.rotation.x = -0.35;
        headGroup.add(noseCrystal);

        for (let s = -1; s <= 1; s += 2) {
            const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matEyeGlow);
            nostril.position.set(s * 0.075, 0.06, 0.54);
            headGroup.add(nostril);

            const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.22), matBelly);
            brow.position.set(s * 0.16, 0.15, 0.16);
            brow.rotation.z = -s * 0.28;
            brow.rotation.y = s * 0.18;
            headGroup.add(brow);

            // Luminous icy-cyan jewel eye with glossy corneal dome & diamond catchlight
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), matEyeGlow);
            eye.scale.set(0.75, 0.9, 1.15);
            eye.position.set(s * 0.165, 0.09, 0.18);
            headGroup.add(eye);

            const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.075, 0.025), matPupil);
            pupil.position.set(s * 0.035, 0, 0.045);
            eye.add(pupil);

            const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), matCornea);
            cornea.scale.set(1.04, 1.04, 1.06);
            eye.add(cornea);

            const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), matCatch);
            catchLight.position.set(s * 0.032, 0.022, 0.048);
            eye.add(catchLight);

            // Sweeping crystalline frost horns
            const h1 = new THREE.Vector3(s * 0.13, 0.18, -0.06);
            const h2 = new THREE.Vector3(s * 0.24, 0.36, -0.30);
            const h3 = new THREE.Vector3(s * 0.31, 0.48, -0.60);
            const h4 = new THREE.Vector3(s * 0.26, 0.62, -0.80);
            headGroup.add(this.makeBoneSegment(h1, h2, 0.052, 0.040, matIceCrystal));
            headGroup.add(this.makeBoneSegment(h2, h3, 0.040, 0.026, matIceCrystal));
            headGroup.add(this.makeBoneSegment(h3, h4, 0.026, 0.008, matGlacierClaw));

            // Crystalline cheek spikes (2 per side)
            const cheekSpike1 = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.20, 5), matIceCrystal);
            cheekSpike1.position.set(s * 0.21, 0.00, -0.08);
            cheekSpike1.rotation.x = -Math.PI / 2.4;
            cheekSpike1.rotation.z = -s * 0.48;
            headGroup.add(cheekSpike1);

            const cheekSpike2 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.15, 5), matGlacierClaw);
            cheekSpike2.position.set(s * 0.20, -0.07, -0.02);
            cheekSpike2.rotation.x = -Math.PI / 2.6;
            cheekSpike2.rotation.z = -s * 0.58;
            headGroup.add(cheekSpike2);

            // Upper frost fangs
            for (let f = 0; f < 3; f++) {
                const fang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.068, 5), matGlacierClaw);
                fang.rotation.x = Math.PI;
                fang.position.set(s * 0.095, -0.06, 0.26 + f * 0.12);
                headGroup.add(fang);
            }
        }

        // Open lower jaw with frost fangs
        const lowerJaw = new THREE.Group();
        lowerJaw.position.set(0, -0.06, 0.08);
        lowerJaw.rotation.x = 0.28;
        headGroup.add(lowerJaw);

        const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.42), matScales);
        jawMesh.position.set(0, -0.03, 0.22);
        lowerJaw.add(jawMesh);

        const chinArmor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.36), matBelly);
        chinArmor.position.set(0, -0.065, 0.20);
        lowerJaw.add(chinArmor);

        for (let s = -1; s <= 1; s += 2) {
            for (let f = 0; f < 2; f++) {
                const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.058, 5), matGlacierClaw);
                lFang.position.set(s * 0.075, 0.03, 0.22 + f * 0.13);
                lowerJaw.add(lFang);
            }
        }

        // Frosty glowing inner throat
        const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), matEyeGlow);
        throatGlow.scale.set(0.9, 0.65, 1.35);
        throatGlow.position.set(0, -0.04, 0.26);
        headGroup.add(throatGlow);

        // Mouth anchor for 3D Frost Breath
        const mouthAnchor = new THREE.Object3D();
        mouthAnchor.position.set(0, -0.04, 0.56);
        headGroup.add(mouthAnchor);
        pigeonGroup.userData.mouthAnchor = mouthAnchor;

        // Regal faceted translucent glacier-crystal crown diadem on forehead
        const iceCrown = new THREE.Group();
        iceCrown.position.set(0, 0.21, 0.06);
        headGroup.add(iceCrown);

        const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 20, Math.PI * 1.15), matWingBone);
        crownBand.rotation.x = Math.PI / 2;
        crownBand.rotation.z = -Math.PI * 0.075;
        iceCrown.add(crownBand);

        const crownSpecs = [
            { x:  0.00, y: 0.11, z:  0.11, h: 0.24, r: 0.038, rz:  0.00, rx: -0.22 },
            { x:  0.07, y: 0.08, z:  0.08, h: 0.17, r: 0.028, rz: -0.26, rx: -0.26 },
            { x: -0.07, y: 0.08, z:  0.08, h: 0.17, r: 0.028, rz:  0.26, rx: -0.26 },
            { x:  0.12, y: 0.05, z:  0.02, h: 0.13, r: 0.022, rz: -0.45, rx: -0.32 },
            { x: -0.12, y: 0.05, z:  0.02, h: 0.13, r: 0.022, rz:  0.45, rx: -0.32 }
        ];
        for (let c = 0; c < crownSpecs.length; c++) {
            const cs = crownSpecs[c];
            const prong = new THREE.Mesh(new THREE.ConeGeometry(cs.r, cs.h, 5), c === 0 ? matGlacierClaw : matIceCrystal);
            prong.position.set(cs.x, cs.y, cs.z);
            prong.rotation.z = cs.rz;
            prong.rotation.x = cs.rx;
            iceCrown.add(prong);
        }

        // --- 5. MASSIVE FROST-VEINED BAT-DRAGON WINGS WITH FACETED WING-EDGE ICICLES ---
        const addWingIcicles = (wingGroup, side) => {
            const wingInner = wingGroup.children[0];
            if (!wingInner) return;
            const iciclePts = [
                { x: 0.34, y: 0.26, h: 0.18, r: 0.024, rz:  0.28 },
                { x: 0.62, y: 0.40, h: 0.22, r: 0.026, rz: -0.12 },
                { x: 0.94, y: 0.44, h: 0.24, r: 0.024, rz: -0.35 },
                { x: 1.18, y: 0.44, h: 0.28, r: 0.022, rz: -1.15 },
                { x: 0.98, y: -0.04, h: 0.22, r: 0.022, rz: -2.15 },
                { x: 0.64, y: -0.28, h: 0.20, r: 0.020, rz: -2.65 },
                { x: 0.28, y: -0.26, h: 0.16, r: 0.018, rz: -2.95 }
            ];
            for (let ic = 0; ic < iciclePts.length; ic++) {
                const ip = iciclePts[ic];
                const shard = new THREE.Mesh(
                    new THREE.ConeGeometry(ip.r, ip.h, 5),
                    ic % 2 === 0 ? matIceCrystal : matGlacierClaw
                );
                shard.position.set(ip.x, ip.y, 0);
                shard.rotation.z = ip.rz;
                wingInner.add(shard);
            }
        };

        const wingL = this.createDragonWing(1, matWingMembrane, matWingBone, 1.55);
        addWingIcicles(wingL, 1);
        wingL.position.set(0.36, 1.06, 0.24);
        wingL.rotation.z = 0.22;
        dragonRoot.add(wingL);

        const wingR = this.createDragonWing(-1, matWingMembrane, matWingBone, 1.55);
        addWingIcicles(wingR, -1);
        wingR.position.set(-0.36, 1.06, 0.24);
        wingR.rotation.z = -0.22;
        dragonRoot.add(wingR);

        pigeonGroup.userData.wingL = wingL;
        pigeonGroup.userData.wingR = wingR;
        pigeonGroup.userData.isDragonWing = true;
        pigeonGroup.userData.isUltimateWing = true;

        // --- 6. 6-SEGMENT ICY SPIKED TAIL WITH GLACIAL CRYSTAL BLADE TIP ---
        const tailRoot = new THREE.Group();
        tailRoot.position.set(0, 0.74, -0.74);
        dragonRoot.add(tailRoot);

        let prevPt = new THREE.Vector3(0, 0, 0);
        const tailPoints = [
            new THREE.Vector3(0.04, -0.06, -0.32),
            new THREE.Vector3(0.10, -0.10, -0.64),
            new THREE.Vector3(0.06, -0.06, -0.96),
            new THREE.Vector3(-0.04, 0.02, -1.26),
            new THREE.Vector3(-0.10, 0.14, -1.52),
            new THREE.Vector3(-0.06, 0.28, -1.74)
        ];

        for (let i = 0; i < tailPoints.length; i++) {
            const pt = tailPoints[i];
            const r1 = 0.21 - i * 0.027;
            const r2 = Math.max(0.04, r1 - 0.027);
            tailRoot.add(this.makeBoneSegment(prevPt, pt, r1, r2, matScales));

            const mid = prevPt.clone().add(pt).multiplyScalar(0.5);
            const tSpine = new THREE.Mesh(new THREE.ConeGeometry(0.042 - i * 0.004, 0.20 - i * 0.015, 5), matIceCrystal);
            tSpine.position.set(mid.x, mid.y + r1 * 0.9, mid.z);
            tSpine.rotation.x = -0.5;
            tailRoot.add(tSpine);

            prevPt = pt;
        }

        // Translucent glacial crystal spearhead tail tip
        const iceTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matIceCrystal);
        iceTip.scale.set(0.75, 0.28, 1.85);
        iceTip.position.copy(tailPoints[tailPoints.length - 1]);
        iceTip.position.z -= 0.14;
        iceTip.rotation.x = 0.28;
        tailRoot.add(iceTip);

        pigeonGroup.userData.tail = tailRoot;
        pigeonGroup.userData.isDragonTail = true;

        pigeonGroup.userData.isIceDragon = true;
        pigeonGroup.userData.isUltimateDragon = true;
        pigeonGroup.userData.isFire = false;
    },

    // Helper: add standard bird face (eyes + beak)
    addFace: function(headObject, matEye, matBeak) {
        const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
        eye1.position.set(0.15, 0.05, 0.25);
        const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
        eye2.position.set(-0.15, 0.05, 0.25);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 16), matBeak);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, 0, 0.3);
        headObject.add(eye1, eye2, beak);
    },

    // Helper: add eyes only (for mammals/custom beaks)
    addEyesOnly: function(headObject, matEye) {
        const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
        eye1.position.set(0.15, 0.1, 0.2);
        const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
        eye2.position.set(-0.15, 0.1, 0.2);
        headObject.add(eye1, eye2);
    },

    // Helper: cute grounded feet so standard pigeons don't float awkwardly
    addBirdFeet: function(pigeonGroup, footMat) {
        for (let s = -1; s <= 1; s += 2) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), footMat);
            leg.position.set(s * 0.15, 0.14, 0.04);
            pigeonGroup.add(leg);

            // 3 little toes resting on y = 0.02
            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.14), footMat);
                toe.position.set(s * 0.15 + t * 0.035, 0.016, 0.10);
                toe.rotation.y = t * 0.35;
                pigeonGroup.add(toe);
            }
        }
    },

    // Helper: cute grounded paws for quadrupedal dog/cat/wolf/dino pigeons
    addPaws: function(pigeonGroup, pawMat, scaleX, scaleZ) {
        scaleX = scaleX || 0.22;
        scaleZ = scaleZ || 0.28;
        const positions = [
            [ scaleX, 0.08,  scaleZ],
            [-scaleX, 0.08,  scaleZ],
            [ scaleX, 0.08, -scaleZ],
            [-scaleX, 0.08, -scaleZ]
        ];
        for (let i = 0; i < positions.length; i++) {
            const pos = positions[i];
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.18, 10), pawMat);
            leg.position.set(pos[0], 0.12, pos[2]);
            pigeonGroup.add(leg);

            const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), pawMat);
            paw.scale.set(1.0, 0.55, 1.25);
            paw.position.set(pos[0], 0.04, pos[2] + 0.03);
            pigeonGroup.add(paw);
        }
    },

    // Helper: REAL European Woodpigeon (Columba palumbus) for 'sunny'
    // Soft blue-grey head/neck/back/rump, warm vinous-pink breast, crisp white neck patches
    // with iridescent green-violet collar sheen, dark slate folded wings with crisp white wing-bars,
    // dark slate tail with black tip band, yellow-orange beak with pink-red base & white cere,
    // pale yellow-amber eyes, and reddish-pink feet grounded cleanly at y = 0.
    createWoodpigeon: function(pigeonGroup) {
        const texBlueGrey = texGen.generateFeather('#7c8a99', '#5b6878');
        const texBreast   = texGen.generateFeather('#b07c86', '#94626d');
        const texWing     = texGen.generateFeather('#525e6b', '#3b444f');

        const matBlueGrey = new THREE.MeshStandardMaterial({
            map: texBlueGrey,
            color: 0x7c8a99,
            roughness: 0.84,
            metalness: 0.05
        });
        const matBreast = new THREE.MeshStandardMaterial({
            map: texBreast,
            color: 0xb07c86,
            roughness: 0.86,
            metalness: 0.04
        });
        const matWing = new THREE.MeshStandardMaterial({
            map: texWing,
            color: 0x525e6b,
            roughness: 0.82,
            metalness: 0.06
        });
        const matWhitePatch = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.72,
            metalness: 0.02
        });
        const matIridescentGreen = new THREE.MeshStandardMaterial({
            color: 0x2d7a5e,
            emissive: 0x10382a,
            emissiveIntensity: 0.28,
            roughness: 0.34,
            metalness: 0.42
        });
        const matIridescentViolet = new THREE.MeshStandardMaterial({
            color: 0x7e4d82,
            emissive: 0x2a1430,
            emissiveIntensity: 0.22,
            roughness: 0.38,
            metalness: 0.38
        });
        const matTailDark = new THREE.MeshStandardMaterial({
            color: 0x47525e,
            roughness: 0.84,
            metalness: 0.05
        });
        const matTailBand = new THREE.MeshStandardMaterial({
            color: 0x181b20,
            roughness: 0.82,
            metalness: 0.08
        });
        const matBeakTip = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            roughness: 0.32,
            metalness: 0.08
        });
        const matBeakBase = new THREE.MeshStandardMaterial({
            color: 0xd94f6a,
            roughness: 0.38,
            metalness: 0.05
        });
        const matCere = new THREE.MeshStandardMaterial({
            color: 0xf1f5f9,
            roughness: 0.55,
            metalness: 0.02
        });
        const matEyeIris = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0x854d0e,
            emissiveIntensity: 0.18,
            roughness: 0.12,
            metalness: 0.18
        });
        const matPupil = new THREE.MeshBasicMaterial({ color: 0x050507 });
        const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const matFoot = new THREE.MeshStandardMaterial({
            color: 0xc95a6e,
            roughness: 0.58,
            metalness: 0.04
        });

        // --- 1. Plump real Woodpigeon torso (blue-grey back & rump + warm vinous-pink breast) ---
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 26, 20), matBlueGrey);
        body.scale.set(0.92, 0.86, 1.38);
        body.position.set(0, 0.56, -0.02);
        body.rotation.x = -0.14;
        body.castShadow = true;
        body.receiveShadow = true;
        pigeonGroup.add(body);

        // Warm vinous-pink / dusty-rose full rounded breast
        const breast = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), matBreast);
        breast.scale.set(0.96, 1.02, 0.92);
        breast.position.set(0, 0.58, 0.28);
        breast.castShadow = true;
        pigeonGroup.add(breast);

        // Soft pale-grey lower belly & rump transition
        const rump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), matBlueGrey);
        rump.scale.set(0.95, 0.78, 1.15);
        rump.position.set(0, 0.48, -0.44);
        pigeonGroup.add(rump);

        // --- 2. Upright blue-grey neck with iconic crisp WHITE NECK PATCHES & iridescent sheen collar ---
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.235, 0.38, 18), matBlueGrey);
        neck.position.set(0, 0.88, 0.26);
        neck.rotation.x = 0.16;
        neck.castShadow = true;
        pigeonGroup.add(neck);

        // Subtle iridescent green-violet metallic sheen collar wrapping around mid-neck
        const sheenGreen = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.036, 10, 24), matIridescentGreen);
        sheenGreen.rotation.x = Math.PI / 2 + 0.14;
        sheenGreen.position.set(0, 0.91, 0.26);
        pigeonGroup.add(sheenGreen);

        const sheenViolet = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.032, 10, 24), matIridescentViolet);
        sheenViolet.rotation.x = Math.PI / 2 + 0.14;
        sheenViolet.position.set(0, 0.84, 0.27);
        pigeonGroup.add(sheenViolet);

        // Iconic crisp bright white neck patches on BOTH sides of the neck
        for (let s = -1; s <= 1; s += 2) {
            const patch = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), matWhitePatch);
            patch.scale.set(0.42, 0.78, 1.24);
            patch.position.set(s * 0.168, 0.89, 0.23);
            patch.rotation.y = s * 0.24;
            patch.rotation.z = -s * 0.14;
            pigeonGroup.add(patch);
        }

        // --- 3. Sculpted blue-grey Woodpigeon head, yellow-amber eyes, and yellow-orange/pink-red/white-cere beak ---
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.12, 0.34);
        pigeonGroup.add(headGroup);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 22, 18), matBlueGrey);
        skull.scale.set(0.92, 0.95, 1.08);
        skull.castShadow = true;
        headGroup.add(skull);

        // Realistic two-tone Woodpigeon beak: pink-red base + bright yellow-orange tip + powdery white cere
        const beakBase = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.12, 14), matBeakBase);
        beakBase.rotation.x = Math.PI / 2 + 0.08;
        beakBase.position.set(0, -0.025, 0.22);
        headGroup.add(beakBase);

        const beakTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 14), matBeakTip);
        beakTip.rotation.x = Math.PI / 2 + 0.10;
        beakTip.position.set(0, -0.035, 0.31);
        headGroup.add(beakTip);

        // Powdery white cere (fleshy saddle at top base of beak)
        const cere = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), matCere);
        cere.scale.set(1.18, 0.68, 0.95);
        cere.position.set(0, 0.012, 0.205);
        headGroup.add(cere);

        // Pale yellow-amber eyes with dark pupils & subtle catchlights
        for (let s = -1; s <= 1; s += 2) {
            const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), matEyeIris);
            iris.scale.set(0.72, 1.0, 1.0);
            iris.position.set(s * 0.168, 0.038, 0.085);
            headGroup.add(iris);

            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), matPupil);
            pupil.position.set(s * 0.194, 0.038, 0.095);
            headGroup.add(pupil);

            const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), matCatch);
            catchDot.position.set(s * 0.204, 0.048, 0.108);
            headGroup.add(catchDot);
        }

        // --- 4. Dark slate folded wings with CRISP BRIGHT WHITE WING-BARS ---
        for (let s = -1; s <= 1; s += 2) {
            const wingGroup = new THREE.Group();
            wingGroup.position.set(s * 0.37, 0.60, -0.04);

            const wingMain = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), matWing);
            wingMain.scale.set(0.34, 0.80, 1.72);
            wingMain.rotation.x = -0.14;
            wingMain.rotation.z = -s * 0.12;
            wingMain.castShadow = true;
            wingGroup.add(wingMain);

            // Crisp bright white Woodpigeon wing-bar running along the folded wing edge
            const wingBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.068, 0.56), matWhitePatch);
            wingBar.position.set(s * 0.085, 0.025, 0.04);
            wingBar.rotation.x = -0.15;
            wingBar.rotation.y = s * 0.08;
            wingGroup.add(wingBar);

            // Dark primary feather tips extending cleanly back
            const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 10), matTailBand);
            wingTip.scale.set(0.45, 1.0, 0.85);
            wingTip.position.set(s * 0.02, -0.06, -0.44);
            wingTip.rotation.x = -Math.PI / 2 - 0.14;
            wingGroup.add(wingTip);

            pigeonGroup.add(wingGroup);
            if (s === 1) pigeonGroup.userData.wingL = wingGroup;
            else pigeonGroup.userData.wingR = wingGroup;
        }

        // --- 5. Dark slate tail with crisp BLACK TIP BAND ---
        const tailGroup = new THREE.Group();
        tailGroup.position.set(0, 0.42, -0.56);
        tailGroup.rotation.x = -0.18;

        const tailBase = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.56), matTailDark);
        tailBase.position.set(0, 0, -0.26);
        tailBase.castShadow = true;
        tailGroup.add(tailBase);

        // Pale grey subterminal bar + broad black terminal tip band
        const tailSubBar = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.058, 0.10), matBlueGrey);
        tailSubBar.position.set(0, 0.002, -0.40);
        tailGroup.add(tailSubBar);

        const tailTipBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.060, 0.18), matTailBand);
        tailTipBand.position.set(0, 0.003, -0.54);
        tailTipBand.castShadow = true;
        tailGroup.add(tailTipBand);

        pigeonGroup.add(tailGroup);
        pigeonGroup.userData.tail = tailGroup;

        // --- 6. Reddish-pink pigeon legs & 3-toed feet grounded cleanly at y = 0 ---
        for (let s = -1; s <= 1; s += 2) {
            // Feathered upper thigh puff
            const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), matBlueGrey);
            thigh.scale.set(0.85, 1.15, 0.95);
            thigh.position.set(s * 0.15, 0.25, 0.02);
            pigeonGroup.add(thigh);

            // Slender reddish-pink tarsus
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.020, 0.22, 10), matFoot);
            leg.position.set(s * 0.15, 0.12, 0.02);
            leg.castShadow = true;
            pigeonGroup.add(leg);

            // 3 forward reddish-pink toes resting flat on y = 0
            for (let t = -1; t <= 1; t++) {
                const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.15, 8), matFoot);
                toe.rotation.x = Math.PI / 2;
                toe.rotation.z = -t * 0.34;
                toe.position.set(s * 0.15 + t * 0.036, 0.014, 0.09);
                pigeonGroup.add(toe);
            }

            // Rear hallux toe resting on y = 0
            const rearToe = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.013, 0.09, 8), matFoot);
            rearToe.rotation.x = Math.PI / 2;
            rearToe.position.set(s * 0.15, 0.014, -0.025);
            pigeonGroup.add(rearToe);
        }
    },

    // Main factory: builds any pigeon ID from PIGEON_TYPES
    createPigeon: function(type) {
        if (typeof enchantedBuilder !== 'undefined' && enchantedBuilder.has(type)) {
            return enchantedBuilder.create(type);
        }

        const pigeonGroup = new THREE.Group();
        pigeonGroup.userData = { jumpVelocity: 0, rotationSpeed: 0, initialY: 0 };

        // Dedicated showstopper builders
        if (type === 'sunny') {
            this.createWoodpigeon(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'worm') {
            this.createSigeonWorm(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'friend') {
            this.createCuteBlackbird(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'hidden_pigeon') {
            this.createHiddenPigeon(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'worca') {
            this.createWorca(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'pepper') {
            this.createPepperLabradoodle(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'ozzy') {
            this.createOzzyGoldenRetriever(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'ultimate_dragon') {
            this.createUltimateDragon(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'shadow_dragon') {
            this.createShadowDragon(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'ultimate_phoenix') {
            this.createUltimatePhoenix(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'niels_pigeon') {
            this.createNielsPigeon(pigeonGroup);
            return pigeonGroup;
        }
        if (type === 'ice_dragon') {
            this.createIceDragon(pigeonGroup);
            return pigeonGroup;
        }

        // Procedural textures via global texGen
        const texGrey     = texGen.generateFeather('#9ca3af', '#4b5563');
        const texBrown    = texGen.generateFeather('#8b5a2b', '#5c3a21');
        const texDarkGrey = texGen.generateFeather('#222222', '#000000');
        const texPink     = texGen.generateFeather('#f472b6', '#be185d', 'worm');
        const texAlien    = texGen.generateFeather('#22c55e', '#16a34a');
        const texDragon   = texGen.generateScale('#ef4444', '#991b1b', false);
        const texZombie   = texGen.generateFeather('#166534', '#14532d');
        const texOzzy     = texGen.generateFeather('#fdf8f5', '#fde68a');
        const texPepper   = texGen.generateFeather('#3f271d', '#291913', 'curly');
        const texDemon    = texGen.generateScale('#7f1d1d', '#450a0a', false);
        const texChrono   = texGen.generateFeather('#b45309', '#d97706');
        const texDino     = texGen.generateScale('#15803d', '#14532d', false);

        // Shared materials
        const matGrey     = new THREE.MeshStandardMaterial({ map: texGrey, roughness: 0.9, metalness: 0.1 });
        const matBrown    = new THREE.MeshStandardMaterial({ map: texBrown, roughness: 0.9, metalness: 0.1 });
        const matDarkGrey = new THREE.MeshStandardMaterial({ map: texDarkGrey, roughness: 0.9, metalness: 0.1 });
        const matBeak     = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
        const matOrange   = new THREE.MeshStandardMaterial({ color: 0xff8c00, roughness: 0.5 });
        const matEye      = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.1, metalness: 0.8 });
        const matPink     = new THREE.MeshStandardMaterial({ map: texPink, roughness: 0.6, metalness: 0.1 });
        const matGold     = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.2, metalness: 1.0 });
        const matAlien    = new THREE.MeshStandardMaterial({ map: texAlien, roughness: 0.5 });
        const matDragon   = new THREE.MeshStandardMaterial({ map: texDragon, roughness: 0.7, metalness: 0.3 });
        const matWhite    = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
        const matGlitch   = new THREE.MeshStandardMaterial({ map: texGen.generateGlitch(), emissive: 0x222222 });
        const matZombie   = new THREE.MeshStandardMaterial({ map: texZombie, roughness: 1.0 });
        const matRainbow  = new THREE.MeshStandardMaterial({ map: texGen.generateRainbow(), roughness: 0.4 });
        const matPixel    = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8, flatShading: true });
        const matOzzy     = new THREE.MeshStandardMaterial({ map: texOzzy, roughness: 1.0 });
        const matPepper   = new THREE.MeshStandardMaterial({ map: texPepper, roughness: 1.0 });
        const matDiamond  = new THREE.MeshStandardMaterial({ color: 0xaaffff, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0.5 });
        const matVoid     = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const matNeon     = new THREE.MeshStandardMaterial({ map: texGen.generateNeon(), emissive: 0x220033, emissiveIntensity: 0.4 });
        const matQuantum  = new THREE.MeshStandardMaterial({ map: texGen.generateQuantum(), emissive: 0x1e1b4b, emissiveIntensity: 0.35 });
        const matDemon    = new THREE.MeshStandardMaterial({ map: texDemon, roughness: 0.7 });
        const matChrono   = new THREE.MeshStandardMaterial({ map: texChrono, metalness: 0.6, roughness: 0.4 });
        const matDino     = new THREE.MeshStandardMaterial({ map: texDino, roughness: 0.85, metalness: 0.1 });
        const matLion     = new THREE.MeshStandardMaterial({ color: 0xcd853f, roughness: 0.9 });
        const matPhoenix  = new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0x882200, roughness: 0.25 });
        const matFire     = new THREE.MeshStandardMaterial({ map: texGen.updateFireTexture(), transparent: true, opacity: 0.95, emissive: 0xff3300, emissiveIntensity: 0.4 });

        // Special non-standard body shapes
        if (type === 'car') {
            const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.5), matGrey);
            body.position.y = 0.6;
            body.castShadow = true;
            pigeonGroup.add(body);

            const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), matDarkGrey);
            head.position.set(0, 1.0, 0.5);
            head.castShadow = true;
            pigeonGroup.add(head);

            const matWheel = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
            const wheelPositions = [[0.6, 0.25, 0.5], [-0.6, 0.25, 0.5], [0.6, 0.25, -0.5], [-0.6, 0.25, -0.5]];
            for (let i = 0; i < wheelPositions.length; i++) {
                const pos = wheelPositions[i];
                const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.15, 24), matWheel);
                wheel.rotation.z = Math.PI / 2;
                wheel.position.set(pos[0], pos[1], pos[2]);
                wheel.castShadow = true;
                pigeonGroup.add(wheel);
            }
            return pigeonGroup;
        }

        if (type === 'pixel') {
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.8), matPixel);
            body.position.y = 0.68;
            body.castShadow = true;
            pigeonGroup.add(body);

            const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), matPixel);
            head.position.set(0, 1.18, 0.4);
            head.castShadow = true;
            pigeonGroup.add(head);

            const eye1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), matEye);
            eye1.position.set(0.15, 0.05, 0.26);
            const eye2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), matEye);
            eye2.position.set(-0.15, 0.05, 0.26);
            const beak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.2), matBeak);
            beak.position.set(0, -0.1, 0.3);
            head.add(eye1, eye2, beak);

            // Pixel feet
            const footL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.2), matOrange);
            footL.position.set(0.18, 0.09, 0.05);
            const footR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.2), matOrange);
            footR.position.set(-0.18, 0.09, 0.05);
            pigeonGroup.add(footL, footR);
            return pigeonGroup;
        }

        // Standard & themed pigeons
        let customMat = matGrey;
        if (type === 'brown_pigeon') customMat = matBrown;
        if (type === 'dove' || type === 'swan' || type === 'angel') customMat = matWhite;
        if (type === 'hawk') customMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
        if (type === 'phoenix') customMat = matPhoenix;
        if (type === 'griffin') customMat = matLion;
        if (type === 'friend') customMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });
        if (type === 'wolf' || type === 'vampire' || type === 'dragon_wolf') customMat = matDarkGrey;
        if (type === 'robot') customMat = new THREE.MeshStandardMaterial({ color: 0xa3a3a3, metalness: 0.8, roughness: 0.2 });
        if (type === 'ninja') customMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        if (type === 'golden' || type === 'king') customMat = matGold;
        if (type === 'ghost') customMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
        if (type === 'alien') customMat = matAlien;
        if (type === 'astronaut') customMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
        if (type === 'dragon') customMat = matDragon;
        if (type === 'glitch') customMat = matGlitch;
        if (type === 'cyborg' || type === 'mecha_dog') customMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.9, roughness: 0.4 });
        if (type === 'zombie') customMat = matZombie;
        if (type === 'diamond') customMat = matDiamond;
        if (type === 'rainbow') customMat = matRainbow;
        if (type === 'fire' || type === 'godly_fire') customMat = matFire;
        if (type === 'ozzy') customMat = matOzzy;
        if (type === 'pepper' || type === 'guinea_pig') customMat = matPepper;
        if (type === 'void') customMat = matVoid;
        if (type === 'neon') customMat = matNeon;
        if (type === 'quantum' || type === 'space_dog') customMat = matQuantum;
        if (type === 'demon') customMat = matDemon;
        if (type === 'time_traveler') customMat = matChrono;
        if (type === 'dino') customMat = matDino;
        if (type === 'waffle' || type === 'sunny') customMat = matGrey;

        // Body
        const bodyGeo = (type === 'guinea_pig')
            ? new THREE.CylinderGeometry(0.45, 0.45, 1.15, 32)
            : new THREE.SphereGeometry(0.45, 24, 24);
        const body = new THREE.Mesh(bodyGeo, customMat);

        if (type === 'guinea_pig') {
            body.rotation.x = Math.PI / 2;
            body.position.y = 0.46;
            body.castShadow = true;
        } else {
            body.scale.set(0.9, 1.4, 0.9);
            body.rotation.x = Math.PI / 2;
            body.position.y = 0.62;
            body.castShadow = true;
        }
        pigeonGroup.add(body);

        if (type === 'swan') body.scale.set(1.1, 1.6, 1.1);

        // Feet / Paws so creatures stand cleanly on y = 0
        const pawTypes = ['wolf', 'dragon_wolf', 'ozzy', 'pepper', 'cat', 'mecha_dog', 'space_dog', 'guinea_pig'];
        if (pawTypes.includes(type)) {
            this.addPaws(pigeonGroup, customMat, 0.22, 0.28);
        } else if (type === 'dino') {
            this.addPaws(pigeonGroup, customMat, 0.30, 0.36);
        } else if (type !== 'friend' && type !== 'ghost') {
            const footMat = (type === 'golden' || type === 'king') ? matGold : matOrange;
            this.addBirdFeet(pigeonGroup, footMat);
        }

        // Head
        const headMat = (type === 'griffin') ? matWhite : customMat;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 24), headMat);
        head.position.set(0, 1.02, 0.4);
        head.castShadow = true;

        if (type === 'swan') {
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.8, 16), customMat);
            neck.position.set(0, 1.02, 0.3);
            neck.rotation.x = 0.3;
            head.position.set(0, 1.42, 0.5);
            pigeonGroup.add(neck);
        } else if (type === 'guinea_pig') {
            head.position.set(0, 0.50, 0.58);
        } else if (type === 'sunny') {
            const spotGeo = new THREE.SphereGeometry(0.08, 12, 12);
            const spotL = new THREE.Mesh(spotGeo, matWhite);
            spotL.position.set(0.25, -0.1, 0);
            const spotR = new THREE.Mesh(spotGeo, matWhite);
            spotR.position.set(-0.25, -0.1, 0);
            head.add(spotL, spotR);
        }

        pigeonGroup.add(head);

        // Tails
        const hasTail = ['wolf', 'dragon_wolf', 'ozzy', 'pepper', 'cat', 'mecha_dog', 'space_dog', 'dino', 'sunny', 'friend', 'phoenix', 'griffin'];
        if (hasTail.includes(type)) {
            let tailGeo = new THREE.ConeGeometry(0.12, 0.5, 16);
            if (type === 'cat') tailGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.6, 12);
            if (type === 'ozzy' || type === 'space_dog') tailGeo = new THREE.ConeGeometry(0.18, 0.6, 16);
            if (type === 'dino') tailGeo = new THREE.ConeGeometry(0.3, 1.2, 16);
            if (type === 'sunny' || type === 'friend') tailGeo = new THREE.BoxGeometry(0.3, 0.05, 0.6);

            const tailMat = (type === 'mecha_dog')
                ? new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8 })
                : customMat;

            if (type === 'phoenix') {
                const tailGroup = new THREE.Group();
                for (let i = 0; i < 3; i++) {
                    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.2, 8), matPhoenix);
                    feather.position.set((i - 1) * 0.15, 0, 0);
                    feather.rotation.x = -Math.PI / 3;
                    feather.geometry.translate(0, 0.6, 0);
                    tailGroup.add(feather);
                }
                tailGroup.position.set(0, 0.42, -0.6);
                pigeonGroup.add(tailGroup);
                pigeonGroup.userData.tail = tailGroup;
            } else if (type === 'griffin') {
                const tailGroup = new THREE.Group();
                const lionTail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 10), matLion);
                lionTail.rotation.x = -Math.PI / 3;
                const puff = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), matDarkGrey);
                puff.position.set(0, -0.3, 0);
                lionTail.add(puff);
                tailGroup.add(lionTail);
                tailGroup.position.set(0, 0.37, -0.6);
                pigeonGroup.add(tailGroup);
                pigeonGroup.userData.tail = tailGroup;
            } else {
                const tail = new THREE.Mesh(tailGeo, tailMat);
                tail.position.set(0, type === 'dino' ? 0.44 : 0.37, type === 'dino' ? -0.8 : -0.6);

                if (type === 'sunny' || type === 'friend') {
                    tail.geometry.translate(0, 0, -0.3);
                    tail.rotation.x = 0.2;
                    if (type === 'sunny') {
                        const blackTip = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.06, 0.15), matDarkGrey);
                        blackTip.position.set(0, 0, -0.55);
                        tail.add(blackTip);
                    }
                } else {
                    tail.geometry.translate(0, type === 'dino' ? 0.6 : 0.25, 0);
                    if (type !== 'cat') tail.rotation.x = -Math.PI / 3;
                    else { tail.position.y = 0.52; tail.rotation.x = Math.PI / 4; }
                }

                pigeonGroup.add(tail);
                pigeonGroup.userData.tail = tail;
            }
        }

        // Standard bird wings (skip non-winged & custom-winged types)
        const noWings = [
            'dragon', 'dragon_wolf', 'demon', 'angel', 'wolf', 'ozzy', 'pepper',
            'cat', 'mecha_dog', 'space_dog', 'dino', 'super', 'vampire', 'guinea_pig'
        ];
        if (!noWings.includes(type)) {
            const wingGeo = new THREE.SphereGeometry(0.2, 16, 16);
            const wMat = (type === 'griffin') ? matWhite : customMat;

            const wingL = new THREE.Mesh(wingGeo, wMat);
            wingL.scale.set(0.2, 0.8, 1.2);
            wingL.position.set(0.45, 0.55, -0.1);

            const wingR = new THREE.Mesh(wingGeo, wMat);
            wingR.scale.set(0.2, 0.8, 1.2);
            wingR.position.set(-0.45, 0.55, -0.1);

            if (type === 'swan') {
                wingL.scale.set(0.2, 1.0, 1.5);
                wingR.scale.set(0.2, 1.0, 1.5);
            }
            if (type === 'hawk') {
                wingL.scale.set(0.15, 1.0, 1.6); wingL.rotation.z = -0.2; wingL.position.y = 0.64;
                wingR.scale.set(0.15, 1.0, 1.6); wingR.rotation.z = 0.2;  wingR.position.y = 0.64;
            }

            pigeonGroup.add(wingL, wingR);
            pigeonGroup.userData.wingL = wingL;
            pigeonGroup.userData.wingR = wingR;
        }

        // Faces & species features
        if (type === 'friend') {
            const cEyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
            const eyeGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.02, 32);

            const cEye1 = new THREE.Mesh(eyeGeo, cEyeMat);
            cEye1.rotation.x = Math.PI / 2; cEye1.rotation.y = Math.PI / 6;
            cEye1.position.set(0.12, 0.1, 0.24);

            const cEye2 = new THREE.Mesh(eyeGeo, cEyeMat);
            cEye2.rotation.x = Math.PI / 2; cEye2.rotation.y = -Math.PI / 6;
            cEye2.position.set(-0.12, 0.1, 0.24);

            const matCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const spot1Geo = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16);
            const lc1 = new THREE.Mesh(spot1Geo, matCatch); lc1.position.set(0.05, 0.01, -0.05); cEye1.add(lc1);
            const lc2 = new THREE.Mesh(spot1Geo, matCatch); lc2.position.set(0.05, 0.01, -0.05); cEye2.add(lc2);

            const spot2Geo = new THREE.CylinderGeometry(0.015, 0.015, 0.03, 8);
            const s1_1 = new THREE.Mesh(spot2Geo, matCatch); s1_1.position.set(-0.06, 0.01, 0.06); cEye1.add(s1_1);
            const s1_2 = new THREE.Mesh(spot2Geo, matCatch); s1_2.position.set(-0.06, 0.01, 0.06); cEye2.add(s1_2);

            const cBeak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 16), matOrange);
            cBeak.rotation.x = Math.PI / 2; cBeak.position.set(0, -0.05, 0.35);
            head.add(cEye1, cEye2, cBeak);

            const fluff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 1), customMat);
            fluff1.position.set(0, 0.62, 0);
            pigeonGroup.add(fluff1);

            this.addBirdFeet(pigeonGroup, matOrange);
        } else if (type === 'guinea_pig') {
            this.addEyesOnly(head, matEye);
            const snout = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xffaaaa }));
            snout.position.set(0, -0.05, 0.28);
            head.add(snout);
            const gpEarGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16);
            const eL = new THREE.Mesh(gpEarGeo, matDarkGrey); eL.position.set(0.2, 0.2, 0); eL.rotation.z = Math.PI / 2;
            const eR = new THREE.Mesh(gpEarGeo, matDarkGrey); eR.position.set(-0.2, 0.2, 0); eR.rotation.z = Math.PI / 2;
            head.add(eL, eR);
        } else if (type === 'hawk') {
            this.addEyesOnly(head, matEye);
            const hawkBeak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 16), matBeak);
            hawkBeak.position.set(0, -0.05, 0.35);
            hawkBeak.rotation.x = Math.PI / 2.5;
            head.add(hawkBeak);
        } else if (type === 'swan') {
            this.addEyesOnly(head, matEye);
            const swanBeak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 16), matOrange);
            swanBeak.rotation.x = Math.PI / 2; swanBeak.position.set(0, 0, 0.35);
            const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), matDarkGrey);
            knob.position.set(0, 0.05, -0.1);
            swanBeak.add(knob);
            head.add(swanBeak);
        } else if (type === 'dino') {
            body.scale.set(1.3, 2.0, 1.5);
            head.scale.set(1.5, 1.5, 1.5);
            head.position.set(0, 1.44, 0.6);
            this.addFace(head, matEye, matBeak);
            const spikeGeo = new THREE.ConeGeometry(0.1, 0.3, 8);
            const sMat = new THREE.MeshStandardMaterial({ color: 0x166534 });
            for (let i = 0; i < 4; i++) {
                const spike = new THREE.Mesh(spikeGeo, sMat);
                spike.position.set(0, 1.32 - (i * 0.3), -0.4 - (i * 0.15));
                spike.rotation.x = -Math.PI / 3;
                pigeonGroup.add(spike);
            }
        } else if (type === 'waffle') {
            this.addFace(head, matEye, matBeak);
            const waffleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
            const waffle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16), waffleMat);
            waffle.position.y = 0.3;
            head.add(waffle);
            const icMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.9 });
            const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), icMat);
            scoop.position.y = 0.45;
            head.add(scoop);
        } else if (type === 'wolf' || type === 'dragon_wolf') {
            const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.3, 16), matDarkGrey);
            snout.rotation.x = Math.PI / 2; snout.position.set(0, 0, 0.3);
            head.add(snout);
            const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
            nose.position.set(0, 0, 0.15);
            snout.add(nose);
            const ear1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 16), matDarkGrey); ear1.position.set(0.2, 0.3, -0.1);
            const ear2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 16), matDarkGrey); ear2.position.set(-0.2, 0.3, -0.1);
            head.add(ear1, ear2);
            if (type === 'dragon_wolf') {
                this.addEyesOnly(head, new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xaa0000 }));
            } else {
                this.addEyesOnly(head, matEye);
            }
        } else if (type === 'ozzy' || type === 'pepper' || type === 'space_dog') {
            const snout = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.3), customMat);
            snout.position.set(0, -0.05, 0.35);
            const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), matEye);
            nose.position.set(0, 0.1, 0.15);
            snout.add(nose);
            head.add(snout);
            const earGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.35, 16);
            const earL = new THREE.Mesh(earGeo, customMat);
            earL.position.set(0.28, 0, 0); earL.rotation.z = Math.PI / 4; earL.rotation.x = Math.PI / 8;
            const earR = new THREE.Mesh(earGeo, customMat);
            earR.position.set(-0.28, 0, 0); earR.rotation.z = -Math.PI / 4; earR.rotation.x = Math.PI / 8;
            head.add(earL, earR);
            this.addEyesOnly(head, matEye);
        } else if (type === 'mecha_dog') {
            const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0x333333 }));
            snout.position.set(0, -0.05, 0.35);
            const roboEye = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.1), new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
            roboEye.position.set(0, 0.1, 0.26);
            head.add(snout, roboEye);
            const ear1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x888888 })); ear1.position.set(0.2, 0.2, 0);
            const ear2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x888888 })); ear2.position.set(-0.2, 0.2, 0);
            head.add(ear1, ear2);
        } else if (type === 'robot') {
            const roboEye = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
            roboEye.position.set(0, 0.1, 0.26);
            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.8 }));
            beak.rotation.x = Math.PI / 2; beak.position.set(0, 0, 0.3);
            head.add(roboEye, beak);
        } else if (type === 'cyborg') {
            const roboEye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
            roboEye.position.set(0.12, 0.05, 0.26);
            const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye);
            eye2.position.set(-0.15, 0.05, 0.25);
            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), matBeak);
            beak.rotation.x = Math.PI / 2; beak.position.set(0, 0, 0.3);
            head.add(roboEye, eye2, beak);
        } else if (type === 'alien') {
            const bigEye1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), matEye);
            bigEye1.scale.set(1, 1.5, 0.5); bigEye1.position.set(0.18, 0.1, 0.2); bigEye1.rotation.z = Math.PI / 6;
            const bigEye2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), matEye);
            bigEye2.scale.set(1, 1.5, 0.5); bigEye2.position.set(-0.18, 0.1, 0.2); bigEye2.rotation.z = -Math.PI / 6;
            head.add(bigEye1, bigEye2);
        } else if (type === 'zombie') {
            const redEye = new THREE.MeshStandardMaterial({ color: 0xff0000 });
            const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), redEye); eye1.position.set(0.15, 0.05, 0.25);
            const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), matEye); eye2.position.set(-0.15, 0.05, 0.25);
            const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 16), matBeak); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0, 0.3);
            head.add(eye1, eye2, beak);
        } else if (type === 'vampire') {
            const vampEyeMat = new THREE.MeshStandardMaterial({
                color: 0xff1111,
                emissive: 0xdc2626,
                emissiveIntensity: 1.6,
                roughness: 0.12
            });
            this.addFace(head, vampEyeMat, matBeak);
            const fangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.1 });
            const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 8), fangMat);
            fangL.rotation.x = Math.PI;
            fangL.position.set(0.048, -0.075, 0.28);
            const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 8), fangMat);
            fangR.rotation.x = Math.PI;
            fangR.position.set(-0.048, -0.075, 0.28);
            head.add(fangL, fangR);
        } else if (type === 'demon') {
            const redEye = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xaa0000 });
            this.addFace(head, redEye, matBeak);
            const hornGeo = new THREE.ConeGeometry(0.05, 0.22, 16);
            const hornMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a });
            const horn1 = new THREE.Mesh(hornGeo, hornMat); horn1.position.set(0.15, 0.25, 0); horn1.rotation.z = -0.3;
            const horn2 = new THREE.Mesh(hornGeo, hornMat); horn2.position.set(-0.15, 0.25, 0); horn2.rotation.z = 0.3;
            head.add(horn1, horn2);
        } else {
            this.addFace(head, matEye, matBeak);
        }

        // Sculpted flowing curved capes (CylinderGeometry partial arc, thetaLength = Math.PI * 0.85)
        if (type === 'super' || type === 'vampire') {
            const capeArc = Math.PI * 0.85;
            const capeStart = Math.PI - capeArc / 2; // Centered cleanly behind the back (-Z)
            const capeGroup = new THREE.Group();
            capeGroup.position.set(0, 1.04, 0.04);
            capeGroup.rotation.x = Math.PI / 6;

            if (type === 'vampire') {
                // Dramatic black outer / crimson-red inner gothic Dracula cloak
                const outerMat = new THREE.MeshStandardMaterial({
                    color: 0x0d0d12,
                    roughness: 0.72,
                    metalness: 0.12,
                    side: THREE.FrontSide
                });
                const innerMat = new THREE.MeshStandardMaterial({
                    color: 0xb91c1c,
                    emissive: 0x450a0a,
                    emissiveIntensity: 0.28,
                    roughness: 0.62,
                    metalness: 0.08,
                    side: THREE.BackSide
                });

                const outerGeo = new THREE.CylinderGeometry(0.32, 0.56, 1.04, 24, 1, true, capeStart, capeArc);
                outerGeo.translate(0, -0.52, 0);
                const outerMesh = new THREE.Mesh(outerGeo, outerMat);
                outerMesh.castShadow = true;
                capeGroup.add(outerMesh);

                const innerGeo = new THREE.CylinderGeometry(0.312, 0.548, 1.03, 24, 1, true, capeStart, capeArc);
                innerGeo.translate(0, -0.52, 0);
                const innerMesh = new THREE.Mesh(innerGeo, innerMat);
                capeGroup.add(innerMesh);

                // High upturned crimson-lined Dracula collar rising behind the head
                const collarArc = Math.PI * 0.92;
                const collarStart = Math.PI - collarArc / 2;
                const collarGroup = new THREE.Group();
                collarGroup.position.set(0, 1.02, 0.28);

                const collarOuterGeo = new THREE.CylinderGeometry(0.42, 0.28, 0.42, 22, 1, true, collarStart, collarArc);
                collarOuterGeo.translate(0, 0.20, 0);
                const collarOuter = new THREE.Mesh(collarOuterGeo, outerMat);
                collarOuter.castShadow = true;
                collarGroup.add(collarOuter);

                const collarInnerGeo = new THREE.CylinderGeometry(0.412, 0.272, 0.41, 22, 1, true, collarStart, collarArc);
                collarInnerGeo.translate(0, 0.20, 0);
                const collarInner = new THREE.Mesh(collarInnerGeo, innerMat);
                collarGroup.add(collarInner);

                pigeonGroup.add(collarGroup);

                // Ornate gold & ruby cloak clasp at the chest
                const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), matGold);
                clasp.scale.set(1.2, 0.9, 0.5);
                clasp.position.set(0, 0.90, 0.44);
                pigeonGroup.add(clasp);
            } else {
                // Heroic flowing curved red cape for 'super'
                const superCapeMat = new THREE.MeshStandardMaterial({
                    color: 0xef4444,
                    roughness: 0.58,
                    metalness: 0.08,
                    side: THREE.DoubleSide
                });
                const superGeo = new THREE.CylinderGeometry(0.32, 0.54, 1.02, 24, 1, true, capeStart, capeArc);
                superGeo.translate(0, -0.51, 0);
                const superMesh = new THREE.Mesh(superGeo, superCapeMat);
                superMesh.castShadow = true;
                capeGroup.add(superMesh);
            }

            pigeonGroup.add(capeGroup);
            pigeonGroup.userData.cape = capeGroup;
        }

        // Realistic sculpted Dragon / Demon wings (using createDragonWing)
        if (type === 'dragon' || type === 'dragon_wolf' || type === 'demon') {
            const wingMemMat = new THREE.MeshStandardMaterial({
                color: type === 'demon' ? 0x260808 : 0xb91c1c,
                roughness: 0.6,
                metalness: 0.15,
                side: THREE.DoubleSide
            });
            const wingBoneMat = new THREE.MeshStandardMaterial({
                color: type === 'demon' ? 0x0a0a0a : 0x450a0a,
                roughness: 0.45,
                metalness: 0.35
            });

            const w1 = this.createDragonWing(1, wingMemMat, wingBoneMat, 0.85);
            w1.position.set(0.32, 0.74, -0.08);
            const w2 = this.createDragonWing(-1, wingMemMat, wingBoneMat, 0.85);
            w2.position.set(-0.32, 0.74, -0.08);

            pigeonGroup.add(w1, w2);
            pigeonGroup.userData.wingL = w1;
            pigeonGroup.userData.wingR = w2;
            pigeonGroup.userData.isDragonWing = true;

            if (type !== 'demon') {
                const hM = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });
                const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 16), hM);
                h1.position.set(0.15, 0.25, -0.1); h1.rotation.x = -0.5;
                const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 16), hM);
                h2.position.set(-0.15, 0.25, -0.1); h2.rotation.x = -0.5;
                head.add(h1, h2);
            }
        }

        // Accessories
        if (type === 'pirate') {
            const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
            patch.rotation.x = Math.PI / 2; patch.position.set(0.15, 0.05, 0.26);
            const strap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.4), new THREE.MeshBasicMaterial({ color: 0x000000 }));
            strap.position.set(0, 0.05, 0);
            head.add(patch, strap);
        }
        if (type === 'ninja') {
            const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 32), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
            hb.position.y = 0.1;
            head.add(hb);
        }
        if (type === 'hat') {
            const hatMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
            const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 32), hatMat); brim.position.y = 0.25;
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 32), hatMat); top.position.y = 0.45;
            head.add(brim, top);
        }
        if (type === 'chef') {
            const hatB = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 32), matWhite); hatB.position.y = 0.25;
            const hatT = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), matWhite); hatT.position.y = 0.4;
            head.add(hatB, hatT);
        }
        if (type === 'time_traveler') {
            const gMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8 });
            const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), gMat); g1.rotation.x = Math.PI / 2; g1.position.set(0.15, 0.05, 0.28);
            const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), gMat); g2.rotation.x = Math.PI / 2; g2.position.set(-0.15, 0.05, 0.28);
            const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x333333 })); strap.position.y = 0.05;
            head.add(g1, g2, strap);
        }
        if (type === 'cool') {
            const g = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), new THREE.MeshStandardMaterial({ color: 0x111111 }));
            g.position.set(0, 0.05, 0.26);
            head.add(g);
        }
        if (type === 'cat') {
            const e1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 16), matGrey); e1.position.set(0.2, 0.25, 0);
            const e2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 16), matGrey); e2.position.set(-0.2, 0.25, 0);
            head.add(e1, e2);
        }
        if (type === 'wizard') {
            const wizMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });
            const wH = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 32), wizMat); wH.position.y = 0.5; wH.rotation.x = -0.1;
            const wB = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 32), wizMat); wB.position.y = 0.15;
            head.add(wH, wB);
        }
        if (type === 'astronaut') {
            const h = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, roughness: 0.1, metalness: 0.5 }));
            head.add(h);
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.3), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
            p.position.set(0, 0.62, -0.5);
            pigeonGroup.add(p);
        }
        if (type === 'king') {
            const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.2, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 1.0, roughness: 0.2, side: THREE.DoubleSide }));
            cr.position.y = 0.3;
            head.add(cr);
        }
        if (type === 'angel') {
            const halo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 16, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
            halo.rotation.x = Math.PI / 2; halo.position.y = 0.45;
            head.add(halo);

            const angelFeatherMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                emissive: 0xfff7ed,
                emissiveIntensity: 0.15,
                roughness: 0.35
            });
            const w1 = this.createAngelWing(1, angelFeatherMat, 0.95);
            w1.position.set(0.28, 0.74, -0.08);
            const w2 = this.createAngelWing(-1, angelFeatherMat, 0.95);
            w2.position.set(-0.28, 0.74, -0.08);

            pigeonGroup.add(w1, w2);
            pigeonGroup.userData.wingL = w1;
            pigeonGroup.userData.wingR = w2;
            pigeonGroup.userData.isDragonWing = true;
        }
        if (type === 'fire' || type === 'godly_fire' || type === 'phoenix') {
            pigeonGroup.userData.isFire = true;
            if (type === 'godly_fire' || type === 'phoenix') pigeonGroup.userData.isGodly = true;
        }

        return pigeonGroup;
    }
};
