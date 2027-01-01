// --- THREE.JS 3D ENGINE ---
const engine = {
    scene: null,
    camera: null,
    renderer: null,
    pigeonGroups: [],
    dirLight: null,
    ambientLight: null,
    hemiLight: null,
    backLight: null,
    crystalLight: null,

    mineBlock: null,
    mineHalos: [],
    nielsMineMonument: null,
    skyDome: null,
    groundMesh: null,
    pedestalMesh: null,
    envGroup: null,
    envRocks: [],
    envCrystals: [],
    envPylons: [],
    envPebbles: [],
    ambientMotes: null,
    ambientMoteData: [],

    particles: [],
    shockwaves: [],
    activeBeams: [],
    isAnimatingMine: false,
    mineAnimationProgress: 0,
    mineScale: 1,
    mineScaleVel: 0,
    crystalPulseBoost: 0,
    clock: new THREE.Clock(),

    shakeIntensity: 0,
    goldenPigeon: null,
    goldenActive: false,
    goldenLife: 0,
    goldenTrailTimer: 0,
    autoTimer: 0,
    _lastFireSfxTime: 0,
    _lastShadowSfxTime: 0,
    _lastIceSfxTime: 0,
    _lastLaserSfxTime: 0,
    _lastLightningSfxTime: 0,
    _lastRainbowSfxTime: 0,

    // 3D Scary Black Figure & Pitch-Black Fog World state
    darkFigure3D: null,
    darkFigureActive: false,
    darkFigureStartTime: 0,
    darkFigureEndTime: 0,
    darkFigureNextTeleport: 0,
    darkFigureCornerIdx: -1,
    darkWorldBlend: 0,
    _wasDarkBlended: false,
    _normalFogDensity: 0.018,

    // Colossal 3D Black Dragon Snatch Sequence state
    colossalDragon: null,
    colossalState: null,

    // 3D Oma Chi Hi Spider Stalker & Chase state
    omaChiMesh: null,
    omaChiState: null,

    // Active Dancing, Pooping & Exploding Niels instances
    activeNiels: [],

    // Active Worm Sigeon Underground Abduction instances
    activeWormAbductions: [],

    // Interactive orbit camera state
    cameraAngle: 0,
    targetCameraAngle: 0,
    cameraRadius: 8.6,
    cameraHeight: 4.3,
    _isDragging: false,
    _dragStartX: 0,
    _dragStartY: 0,
    _dragLastX: 0,
    _dragDist: 0,
    _activePointerId: null,

    // Reusable scratch objects (zero per-frame GC churn)
    _tmpVec: new THREE.Vector3(),
    _tmpVec2: new THREE.Vector3(),
    _mouthWorldPos: new THREE.Vector3(),
    _eyeLWorldPos: new THREE.Vector3(),
    _eyeRWorldPos: new THREE.Vector3(),
    _beamDir: new THREE.Vector3(),
    _upVec: new THREE.Vector3(0, 1, 0),
    _mineTargetPos: new THREE.Vector3(0, 1.15, -2.5),
    _tmpColorA: new THREE.Color(),
    _tmpColorB: new THREE.Color(),
    _tmpColorC: new THREE.Color(),
    _horrorBgColor: new THREE.Color(0x1c1016),
    _horrorDirColor: new THREE.Color(0x553844),
    _horrorHemiSkyColor: new THREE.Color(0x281620),
    _horrorHemiGroundColor: new THREE.Color(0x0c060a),
    _horrorCrystalColor: new THREE.Color(0x64748b),
    _horrorSkyTopColor: new THREE.Color(0x090307),
    _horrorSkyHorizonColor: new THREE.Color(0x36101b),
    _horrorSkyBottomColor: new THREE.Color(0x0b0508),
    _normalSunColor: new THREE.Color(0xfff4d6),
    _horrorSunColor: new THREE.Color(0x7f1d1d),
    _tmpSkyTop: new THREE.Color(),
    _tmpSkyHorizon: new THREE.Color(),
    _tmpSkyBottom: new THREE.Color(),
    _tmpSunColor: new THREE.Color(),
    _fireColorYellow: new THREE.Color(0xfff3a0),
    _fireColorOrange: new THREE.Color(0xff7b00),
    _fireColorRed: new THREE.Color(0xdc2626),
    _fireColorSmoke: new THREE.Color(0x1f2937),
    _shadowColorViolet: new THREE.Color(0x4c1d95),
    _shadowColorAmethyst: new THREE.Color(0xc084fc),
    _shadowColorCyan: new THREE.Color(0x38bdf8),
    _shadowColorMist: new THREE.Color(0x0f0720),
    _iceColorWhite: new THREE.Color(0xf0f9ff),
    _iceColorCyan: new THREE.Color(0x67e8f9),
    _iceColorBlue: new THREE.Color(0x0284c7),
    _iceColorMist: new THREE.Color(0x0c4a6e),

    // Shared particle geometries (never disposed per-particle)
    _sharedShardGeo: null,
    _sharedEmberGeo: null,
    _sharedFlameGeo: null,
    _sharedSparkGeo: null,
    _sharedSnowGeo: null,
    _sharedDropGeo: null,

    init: function () {
        try {
            const container = document.getElementById('game-canvas');
            const w = window.innerWidth || window.screen.width || 800;
            const h = window.innerHeight || window.screen.height || 600;

            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance'
            });
            this.renderer.setSize(w, h);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            if (THREE.sRGBEncoding !== undefined) {
                this.renderer.outputEncoding = THREE.sRGBEncoding;
            }
            if (THREE.ACESFilmicToneMapping !== undefined) {
                this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
                this.renderer.toneMappingExposure = 1.16;
            }
            container.appendChild(this.renderer.domElement);

            // Init shared particle geometries once
            this._sharedShardGeo = new THREE.DodecahedronGeometry(0.14, 0);
            this._sharedEmberGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
            this._sharedFlameGeo = new THREE.DodecahedronGeometry(0.16, 0);
            this._sharedSparkGeo = new THREE.OctahedronGeometry(0.09, 0);
            this._sharedSnowGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.014, 6);
            this._sharedDropGeo = new THREE.SphereGeometry(0.068, 8, 8);

            this.preloadIcons(function () {
                engine.scene = new THREE.Scene();
                engine.scene.background = new THREE.Color(0x0f172a);
                engine.scene.fog = new THREE.FogExp2(0x0f172a, engine._normalFogDensity);

                engine.camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 120);
                engine.camera.position.set(0, engine.cameraHeight, engine.cameraRadius);
                engine.camera.lookAt(0, 1.0, -0.6);

                engine.setupLighting();
                engine.setupSkyDome();
                engine.setupEnvironment();
                engine.buildMine(GAME_STATE.currentMine || 0);
                engine.loadSquad(GAME_STATE.equipped || ['base']);

                window.addEventListener('resize', engine.onWindowResize.bind(engine));
                setTimeout(function () { engine.onWindowResize(); }, 250);

                engine._setupInputHandlers();

                const loadScreen = document.getElementById('loading-screen');
                const uiLayer = document.getElementById('ui-layer');
                const mineHint = document.getElementById('mine-hint');
                if (loadScreen) loadScreen.style.display = 'none';
                if (uiLayer) uiLayer.style.display = 'flex';
                if (mineHint) mineHint.style.display = 'block';

                if (typeof animateLoop === 'function') {
                    animateLoop();
                } else {
                    const fallbackLoop = function () {
                        requestAnimationFrame(fallbackLoop);
                        engine.update();
                    };
                    fallbackLoop();
                }

                if (window.Android && window.Android.onGameReady) {
                    window.Android.onGameReady();
                }
            });
        } catch (err) {
            console.error('Engine Init Error:', err);
            const ls = document.getElementById('loading-screen');
            if (ls) {
                ls.innerHTML = '<h2 style="color:#ef4444">Graphics Error: ' + err.message + '</h2>';
            }
        }
    },

    _setupInputHandlers: function () {
        const catcher = document.getElementById('touch-catcher');
        if (!catcher) return;

        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        const _this = this;

        const initAudioOnce = function () {
            if (typeof sfx !== 'undefined' && sfx && typeof sfx.init === 'function') {
                sfx.init();
            }
        };

        const performTapAction = function (clientX, clientY) {
            if (typeof isSpinning !== 'undefined' && isSpinning) return;
            if (!_this.camera) return;

            // FIRST: If "NO CLICKING!" warning is active, every click counts toward the 3 clicks!
            if (typeof ui !== 'undefined' && ui && ui.noClickingActive) {
                if (typeof ui.handleNoClickingClick === 'function') {
                    ui.handleNoClickingClick();
                }
            }

            const vw = window.innerWidth || 1;
            const vh = window.innerHeight || 1;
            mouse.x = (clientX / vw) * 2 - 1;
            mouse.y = -(clientY / vh) * 2 + 1;

            raycaster.setFromCamera(mouse, _this.camera);

            // 1. Check Golden Pigeon first
            if (_this.goldenActive && _this.goldenPigeon) {
                const gpHits = raycaster.intersectObject(_this.goldenPigeon, true);
                if (gpHits.length > 0) {
                    if (typeof game !== 'undefined' && game.catchGoldenPigeon) {
                        game.catchGoldenPigeon(clientX, clientY);
                    }
                    return;
                }
            }

            // 2. Check regular squad pigeons for click interactions (NO turning!)
            let hitPigeon = false;
            for (let i = 0; i < _this.pigeonGroups.length; i++) {
                const p = _this.pigeonGroups[i];
                if (!p.visible || (p.userData && p.userData.isAbducted)) continue;
                const pHits = raycaster.intersectObject(p, true);
                if (pHits.length > 0) {
                    _this._handlePigeonClick(p, clientX, clientY);
                    hitPigeon = true;
                    break;
                }
            }

            // 3. Default mining logic if rock hit or tap didn't hit a pigeon
            const mineHits = _this.mineBlock ? raycaster.intersectObject(_this.mineBlock, true) : [];
            if (mineHits.length > 0 || !hitPigeon) {
                if (typeof game !== 'undefined' && game.mine) {
                    game.mine(clientX, clientY);
                }
            }
        };

        // Ensure first touch also initializes audio on iOS/mobile Safari
        catcher.addEventListener('touchstart', function () {
            initAudioOnce();
        }, { passive: true });

        catcher.addEventListener('pointerdown', function (e) {
            initAudioOnce();
            if (typeof isSpinning !== 'undefined' && isSpinning) return;
            if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

            _this._isDragging = true;
            _this._activePointerId = e.pointerId;
            _this._dragStartX = e.clientX;
            _this._dragStartY = e.clientY;
            _this._dragLastX = e.clientX;
            _this._dragDist = 0;
        });

        window.addEventListener('pointermove', function (e) {
            if (!_this._isDragging) return;
            if (_this._activePointerId !== null && e.pointerId !== _this._activePointerId) return;

            const dxTotal = e.clientX - _this._dragStartX;
            const dyTotal = e.clientY - _this._dragStartY;
            _this._dragDist = Math.max(_this._dragDist, Math.hypot(dxTotal, dyTotal));

            const stepX = e.clientX - _this._dragLastX;
            _this._dragLastX = e.clientX;

            if (_this._dragDist > 4) {
                _this.targetCameraAngle -= stepX * 0.0075;
            }
        });

        const endPointer = function (e, isCancel) {
            if (!_this._isDragging) return;
            if (_this._activePointerId !== null && e.pointerId !== _this._activePointerId) return;

            const wasTap = !isCancel && _this._dragDist <= 8;
            const tapX = e.clientX;
            const tapY = e.clientY;

            _this._isDragging = false;
            _this._activePointerId = null;

            if (wasTap) {
                performTapAction(tapX, tapY);
            }
        };

        window.addEventListener('pointerup', function (e) { endPointer(e, false); });
        window.addEventListener('pointercancel', function (e) { endPointer(e, true); });
    },

    _handlePigeonClick: function (p, clientX, clientY) {
        if (!p || !p.userData) return;

        // Hidden Pigeon ONLY morphs between Wolf, Dragon, and Cat (no normal click effects!)
        if (p.userData.type === 'hidden_pigeon' || p.userData.isHiddenPigeon) {
            this.morphHiddenPigeon(p, clientX, clientY);
            return;
        }

        p.userData.rotationSpeed = 0;
        const roll = Math.random() * 132.7;
        if (roll < 0.1) {
            // 0.1% chance: Unlock Hidden Pigeon!
            if (typeof game !== 'undefined' && typeof game.unlockHiddenPigeon === 'function') {
                game.unlockHiddenPigeon();
            }
        } else if (roll < 0.2) {
            // 0.1% chance: "Hello, NIels." for 2 seconds!
            if (typeof ui !== 'undefined' && typeof ui.triggerHelloNiels === 'function') {
                ui.triggerHelloNiels();
            }
        } else if (roll < 0.7) {
            // 0.5% chance: 1-minute red-glowing Black Figure + smoky fog + finale jumpscare!
            this.startDarkFigure3D();
        } else if (roll < 1.7) {
            // 1% chance: "NO CLICKING!" dragon warning!
            if (typeof ui !== 'undefined' && typeof ui.triggerNoClickingWarning === 'function') {
                ui.triggerNoClickingWarning();
            }
        } else if (roll < 2.7) {
            // 1% chance: Sigeon Worm Pigeon picture for 3 seconds
            if (typeof ui !== 'undefined' && typeof ui.triggerSigeonWorm === 'function') {
                ui.triggerSigeonWorm();
            }
        } else if (roll < 7.7) {
            // 5% chance: Oma Chi Hi Spider Chase & Jumpscare!
            this.startOmaChiEvent();
        } else if (roll < 12.7) {
            // 5% chance: Worm Sigeon takes pigeon underground!
            this.spawnWormSigeonAbduction(p, clientX, clientY);
        } else if (roll < 17.7) {
            // 5% chance: Very scary pigeon face jumpscare
            if (typeof ui !== 'undefined' && typeof ui.triggerScaryJumpscare === 'function') {
                ui.triggerScaryJumpscare();
            }
        } else if (roll < 37.7) {
            // 20% chance: Sky-Poop & Explode Niels!
            this.spawnDancingNiels(p, clientX, clientY);
        } else if (roll < 57.7) {
            // 20% chance: Pigeon poops!
            this.spawnPigeonPoop(p, clientX, clientY);
        } else if (roll < 82.7) {
            // 25% chance: Jumpscare with this pigeon's face
            if (typeof ui !== 'undefined' && typeof ui.triggerPigeonJumpscare === 'function') {
                ui.triggerPigeonJumpscare(p.userData.type || 'base');
            }
        } else {
            // 50% chance: Pigeon jumps straight up (no turning)
            p.userData.jumpVelocity = 4.6;
            p.userData.rotationSpeed = 0;
            if (typeof sfx !== 'undefined' && sfx && typeof sfx.playJump === 'function') {
                sfx.playJump();
            }
        }
    },

    clickRandomPigeon: function () {
        if (!this.pigeonGroups || this.pigeonGroups.length === 0) return;
        const candidates = [];
        for (let i = 0; i < this.pigeonGroups.length; i++) {
            const p = this.pigeonGroups[i];
            if (p && p.visible && !(p.userData && p.userData.isAbducted)) {
                candidates.push(p);
            }
        }
        if (candidates.length === 0) return;

        const target = candidates[Math.floor(Math.random() * candidates.length)];
        let sx = (window.innerWidth || 800) / 2;
        let sy = (window.innerHeight || 600) / 2;

        if (this.camera) {
            this._tmpVec.copy(target.position);
            this._tmpVec.y += 0.9;
            this._tmpVec.project(this.camera);
            sx = (this._tmpVec.x * 0.5 + 0.5) * (window.innerWidth || 800);
            sy = (-this._tmpVec.y * 0.5 + 0.5) * (window.innerHeight || 600);
        }

        if (typeof ui !== 'undefined' && ui && ui.noClickingActive && typeof ui.handleNoClickingClick === 'function') {
            ui.handleNoClickingClick();
        }
        this._handlePigeonClick(target, sx, sy);
    },

    preloadIcons: function (callback) {
        const iconScene = new THREE.Scene();
        const iconCamera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
        iconCamera.position.set(0, 0.65, 2.75);
        iconCamera.lookAt(0, 0.22, 0);

        // Studio lighting so glossy, metallic, crystal, and magma materials pop
        const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
        keyLight.position.set(4, 6, 5);
        const warmAccent = new THREE.PointLight(0xffb86c, 1.45, 14);
        warmAccent.position.set(-3, 2.6, 3.6);
        const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.7);
        rimLight.position.set(-4, 4, -4);
        iconScene.add(hemi, keyLight, warmAccent, rimLight);

        const keys = Object.keys(PIGEON_TYPES);
        let index = 0;
        const _this = this;

        const origW = window.innerWidth || window.screen.width || 800;
        const origH = window.innerHeight || window.screen.height || 600;
        const origPixelRatio = _this.renderer.getPixelRatio();
        _this.renderer.setPixelRatio(1);
        _this.renderer.setSize(256, 256);

        function processNext() {
            if (index >= keys.length) {
                _this.renderer.setPixelRatio(origPixelRatio);
                _this.renderer.setSize(origW, origH);
                callback();
                return;
            }

            const key = keys[index];
            try {
                const p = _this.createPigeon(key);

                // Reset camera to default framing before per-model overrides
                iconCamera.fov = 48;
                iconCamera.updateProjectionMatrix();

                if (key === 'ultimate_phoenix') {
                    iconCamera.position.set(2.3, 1.65, 4.5);
                    iconCamera.lookAt(0, 0.9, 0);
                    p.position.set(0, -0.05, 0);
                    p.rotation.y = 0.25;
                } else if (key === 'niels_pigeon') {
                    iconCamera.position.set(0.3, 0.75, 2.8);
                    iconCamera.lookAt(0, 0.45, 0);
                    p.position.set(0, -0.18, 0);
                    p.rotation.y = 0.16;
                } else if (
                    key === 'e_lava_dragon' || key === 'e_river_god' || key === 'e_frost_dragon' ||
                    key === 'e_zeus' || key === 'e_rainbow_dragon' || key === 'e_the_cat' ||
                    key === 'e_secretary' || key === 'e_shoebill' || key === 'e_prehistoric'
                ) {
                    iconCamera.position.set(1.9, 1.35, 3.7);
                    iconCamera.lookAt(0, 0.55, 0);
                    p.position.set(0, -0.05, 0);
                    p.rotation.y = 0.24;
                } else if (key === 'ultimate_dragon' || key === 'shadow_dragon' || key === 'ice_dragon') {
                    iconCamera.position.set(1.85, 1.38, 3.65);
                    iconCamera.lookAt(0, 0.55, 0);
                    p.position.set(0, -0.05, 0);
                    p.rotation.y = 0.2;
                } else if (key === 'hidden_pigeon') {
                    iconCamera.position.set(1.25, 0.92, 2.85);
                    iconCamera.lookAt(0, 0.38, 0);
                    p.position.set(0, -0.15, 0);
                    p.rotation.y = 0.3;
                } else if (key === 'friend') {
                    iconCamera.position.set(0.45, 0.92, 3.05);
                    iconCamera.lookAt(0, 0.42, 0);
                    p.position.set(0, -0.22, 0);
                    p.rotation.y = 0.28;
                } else if (key === 'worm') {
                    iconCamera.position.set(1.45, 0.88, 2.65);
                    iconCamera.lookAt(0, 0.32, 0);
                    p.position.set(0, -0.12, 0);
                    p.rotation.y = 0.35;
                } else if (key === 'ozzy' || key === 'pepper') {
                    iconCamera.position.set(1.5, 0.85, 2.55);
                    iconCamera.lookAt(0, 0.35, 0);
                    p.position.set(0, -0.15, 0);
                    p.rotation.y = 0.25;
                } else if (key === 'worca') {
                    iconCamera.position.set(1.9, 0.85, 2.6);
                    iconCamera.lookAt(0, 0.4, 0);
                    p.position.set(0, -0.05, 0);
                    p.rotation.y = 0.05;
                } else if (key === 'dino') {
                    iconCamera.position.set(0.55, 0.75, 2.9);
                    iconCamera.lookAt(0, 0.22, 0);
                    p.scale.set(0.65, 0.65, 0.65);
                    p.position.set(0, -0.5, 0);
                    p.rotation.y = 0.35;
                } else {
                    iconCamera.position.set(0, 0.65, 2.75);
                    iconCamera.lookAt(0, 0.22, 0);
                    p.position.set(0, -0.28, 0);
                    p.rotation.y = 0.35;
                }

                iconScene.add(p);
                _this.renderer.render(iconScene, iconCamera);
                PIGEON_TYPES[key].iconUrl = _this.renderer.domElement.toDataURL('image/png');

                iconScene.remove(p);
                _this.disposeHierarchy(p);
            } catch (e) {
                console.error('Failed to preload icon:', key, e);
            } finally {
                index++;
                const bar = document.getElementById('loading-bar');
                if (bar) bar.style.width = ((index / keys.length) * 100) + '%';
                setTimeout(processNext, 4);
            }
        }
        processNext();
    },

    setupLighting: function () {
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
        this.scene.add(this.ambientLight);

        this.hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x2d1c10, 0.78);
        this.hemiLight.position.set(0, 20, 0);
        this.scene.add(this.hemiLight);

        this.dirLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
        this.dirLight.position.set(9, 16, 9);
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = 2048;
        this.dirLight.shadow.mapSize.height = 2048;
        this.dirLight.shadow.camera.near = 1;
        this.dirLight.shadow.camera.far = 48;
        this.dirLight.shadow.camera.top = 16;
        this.dirLight.shadow.camera.bottom = -16;
        this.dirLight.shadow.camera.left = -16;
        this.dirLight.shadow.camera.right = 16;
        this.dirLight.shadow.bias = -0.0004;
        if (this.dirLight.shadow.normalBias !== undefined) {
            this.dirLight.shadow.normalBias = 0.02;
        }
        this.scene.add(this.dirLight);

        this.backLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
        this.backLight.position.set(-8, 10, -12);
        this.scene.add(this.backLight);

        this.crystalLight = new THREE.PointLight(0x38bdf8, 2.2, 16, 1.5);
        this.crystalLight.position.set(0, 1.65, -2.5);
        this.scene.add(this.crystalLight);
    },

    setupSkyDome: function () {
        if (!this.scene) return;
        const defaultMine = MINES[0] || { skyTop: 0x0f172a, skyBottom: 0x60a5fa, groundBase: '#111827' };

        const skyGeo = new THREE.SphereGeometry(68, 32, 20);
        const skyMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
            uniforms: {
                uTopColor: { value: new THREE.Color(defaultMine.skyTop || 0x0f172a) },
                uHorizonColor: { value: new THREE.Color(defaultMine.skyBottom || 0x60a5fa) },
                uBottomColor: { value: new THREE.Color(defaultMine.groundBase || 0x111827) },
                uSunDir: { value: new THREE.Vector3(0.42, 0.38, -0.82).normalize() },
                uSunColor: { value: new THREE.Color(0xfff4d6) },
                uTime: { value: 0.0 },
                uStarIntensity: { value: 0.25 }
            },
            vertexShader: [
                'varying vec3 vWorldDir;',
                'void main() {',
                '    vWorldDir = normalize(position);',
                '    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'uniform vec3 uTopColor;',
                'uniform vec3 uHorizonColor;',
                'uniform vec3 uBottomColor;',
                'uniform vec3 uSunDir;',
                'uniform vec3 uSunColor;',
                'uniform float uTime;',
                'uniform float uStarIntensity;',
                'varying vec3 vWorldDir;',
                '',
                'float hash31(vec3 p) {',
                '    p = fract(p * 0.1031);',
                '    p += dot(p, p.yzx + 33.33);',
                '    return fract((p.x + p.y) * p.z);',
                '}',
                '',
                'void main() {',
                '    vec3 dir = normalize(vWorldDir);',
                '    float h = clamp(dir.y, -1.0, 1.0);',
                '',
                '    // Smooth atmospheric zenith -> horizon -> nadir gradient',
                '    vec3 col;',
                '    if (h >= 0.0) {',
                '        float t = pow(h, 0.56);',
                '        col = mix(uHorizonColor, uTopColor, t);',
                '    } else {',
                '        float t = pow(-h, 0.45);',
                '        col = mix(uHorizonColor, uBottomColor, t);',
                '    }',
                '',
                '    // Subtle atmospheric horizon scattering glow',
                '    float horizonGlow = exp(-abs(h) * 6.5) * 0.18;',
                '    col += uHorizonColor * horizonGlow;',
                '',
                '    // Subtle procedural drifting sky shimmer / high-altitude wisps',
                '    float skyMask = smoothstep(0.02, 0.45, dir.y);',
                '    float w1 = sin(dir.x * 5.2 + dir.z * 3.7 + uTime * 0.18);',
                '    float w2 = cos(dir.z * 6.4 - dir.x * 4.1 - uTime * 0.13);',
                '    float shimmer = smoothstep(0.15, 1.0, (w1 * w2) * 0.5 + 0.5);',
                '    col += mix(uHorizonColor, uSunColor, 0.35) * shimmer * skyMask * 0.085;',
                '',
                '    // Glowing sun/moon disc & Mie-like solar halo',
                '    vec3 sunD = normalize(uSunDir);',
                '    float sunDot = max(dot(dir, sunD), 0.0);',
                '    float aboveHorizon = smoothstep(-0.08, 0.12, dir.y);',
                '    float sunDisc = smoothstep(0.9968, 0.9992, sunDot);',
                '    float sunCorona = pow(sunDot, 42.0) * 0.52;',
                '    float mieHalo = pow(sunDot, 6.0) * 0.22;',
                '    col += uSunColor * (sunDisc * 1.15 + sunCorona + mieHalo) * aboveHorizon;',
                '',
                '    // Crisp twinkling starfield in cosmic & dark mines',
                '    if (uStarIntensity > 0.01 && dir.y > 0.02) {',
                '        vec3 starCell = floor(dir * 165.0);',
                '        float rnd = hash31(starCell);',
                '        if (rnd > 0.992) {',
                '            vec3 cellCenter = normalize(starCell + 0.5);',
                '            float d = length(dir - cellCenter) * 165.0;',
                '            float pin = smoothstep(0.42, 0.05, d);',
                '            float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 90.0);',
                '            float starMask = smoothstep(0.04, 0.32, dir.y);',
                '            vec3 starCol = mix(vec3(0.82, 0.92, 1.0), vec3(1.0, 0.95, 0.85), fract(rnd * 37.0));',
                '            col += starCol * pin * twinkle * starMask * uStarIntensity * 1.35;',
                '        }',
                '    }',
                '',
                '    gl_FragColor = vec4(col, 1.0);',
                '}'
            ].join('\n')
        });

        this.skyDome = new THREE.Mesh(skyGeo, skyMat);
        this.skyDome.frustumCulled = false;
        this.skyDome.renderOrder = -1;
        this.scene.add(this.skyDome);
    },

    _getGroundTexture: function (baseColor, accentColor) {
        let tex = null;
        if (typeof texGen !== 'undefined' && texGen && typeof texGen.generateGround === 'function') {
            tex = texGen.generateGround(baseColor, accentColor);
        } else {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = baseColor || '#2d1c10';
            ctx.fillRect(0, 0, 256, 256);
            ctx.fillStyle = accentColor || '#1a1008';
            for (let i = 0; i < 600; i++) {
                ctx.globalAlpha = Math.random() * 0.35;
                ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 8, 4 + Math.random() * 8);
            }
            tex = new THREE.CanvasTexture(canvas);
        }
        if (tex) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(10, 10);
        }
        return tex;
    },

    setupEnvironment: function () {
        const defaultMine = MINES[0] || {
            groundBase: '#2d1c10',
            groundAccent: '#1a1008',
            rockColor: 0x475569,
            crystalColor: 0x38bdf8,
            ambientParticle: 0x7dd3fc
        };

        // Sculpted circular mining arena ground with procedural bump relief
        const hasBump = (typeof texGen !== 'undefined' && texGen && typeof texGen.generateBumpMap === 'function');
        const groundBump = hasBump ? texGen.generateBumpMap('ground') : null;
        if (groundBump) {
            groundBump.wrapS = THREE.RepeatWrapping;
            groundBump.wrapT = THREE.RepeatWrapping;
            groundBump.repeat.set(10, 10);
        }
        const rockBump = hasBump ? texGen.generateBumpMap('rock') : null;
        if (rockBump) {
            rockBump.wrapS = THREE.RepeatWrapping;
            rockBump.wrapT = THREE.RepeatWrapping;
            rockBump.repeat.set(2, 2);
        }

        const groundGeo = new THREE.CircleGeometry(46, 48);
        const groundTex = this._getGroundTexture(defaultMine.groundBase, defaultMine.groundAccent);
        const groundMat = new THREE.MeshStandardMaterial({
            map: groundTex,
            bumpMap: groundBump,
            bumpScale: 0.12,
            roughness: 0.90,
            metalness: 0.06,
            envMapIntensity: 0.45
        });
        this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
        this.groundMesh.rotation.x = -Math.PI / 2;
        this.groundMesh.receiveShadow = true;
        this.scene.add(this.groundMesh);

        // Subtle beveled stone dais under the mine block
        const pedestalGeo = new THREE.CylinderGeometry(2.3, 2.85, 0.24, 8);
        const pedestalMat = new THREE.MeshStandardMaterial({
            color: defaultMine.rockColor,
            bumpMap: rockBump,
            bumpScale: 0.16,
            roughness: 0.82,
            metalness: 0.20,
            envMapIntensity: 0.65,
            flatShading: true
        });
        this.pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
        this.pedestalMesh.position.set(0, 0.1, -2.5);
        this.pedestalMesh.receiveShadow = true;
        this.pedestalMesh.castShadow = true;
        this.scene.add(this.pedestalMesh);

        // Perimeter ring of rocky outcrops, glowing crystal spires, arena pylons & scattered pebbles
        this.envGroup = new THREE.Group();
        this.envRocks = [];
        this.envCrystals = [];
        this.envPylons = [];
        this.envPebbles = [];

        const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
        const rockMat = new THREE.MeshStandardMaterial({
            color: defaultMine.rockColor,
            bumpMap: rockBump,
            bumpScale: 0.16,
            roughness: 0.86,
            metalness: 0.20,
            envMapIntensity: 0.65,
            flatShading: true
        });

        const rockCount = 22;
        for (let i = 0; i < rockCount; i++) {
            const angle = (i / rockCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
            const radius = 11.5 + Math.random() * 7.5;
            const rock = new THREE.Mesh(rockGeo, rockMat);
            const sx = 0.7 + Math.random() * 1.4;
            const sy = 0.55 + Math.random() * 1.5;
            const sz = 0.7 + Math.random() * 1.3;
            rock.scale.set(sx, sy, sz);
            rock.position.set(
                Math.cos(angle) * radius,
                sy * 0.35,
                Math.sin(angle) * radius - 1.5
            );
            rock.rotation.set(Math.random() * 0.5, Math.random() * Math.PI * 2, Math.random() * 0.5);
            rock.castShadow = true;
            rock.receiveShadow = true;
            this.envGroup.add(rock);
            this.envRocks.push(rock);
        }

        const spireGeo = new THREE.ConeGeometry(0.45, 2.4, 5);
        const spireMat = new THREE.MeshStandardMaterial({
            color: defaultMine.crystalColor,
            emissive: defaultMine.crystalColor,
            emissiveIntensity: 0.42,
            roughness: 0.08,
            metalness: 0.22,
            envMapIntensity: 1.75,
            transparent: true,
            opacity: 0.92,
            flatShading: true
        });

        const spireCount = 12;
        for (let i = 0; i < spireCount; i++) {
            const angle = (i / spireCount) * Math.PI * 2 + 0.18;
            const radius = 12.2 + Math.random() * 6.5;
            const cluster = new THREE.Group();
            cluster.position.set(
                Math.cos(angle) * radius,
                0,
                Math.sin(angle) * radius - 1.5
            );

            const subCount = 2 + (i % 2);
            for (let j = 0; j < subCount; j++) {
                const spire = new THREE.Mesh(spireGeo, spireMat);
                const s = (j === 0 ? 1.0 : 0.55 + Math.random() * 0.35) * (0.75 + Math.random() * 0.6);
                spire.scale.set(s * 0.85, s, s * 0.85);
                spire.position.set((Math.random() - 0.5) * 0.7, s * 0.9, (Math.random() - 0.5) * 0.7);
                spire.rotation.set((Math.random() - 0.5) * 0.45, Math.random() * Math.PI, (Math.random() - 0.5) * 0.45);
                spire.castShadow = true;
                cluster.add(spire);
                this.envCrystals.push(spire);
            }
            this.envGroup.add(cluster);
        }

        // 6 subtle glowing crystal-tipped arena pylons framing the mining arena
        const pylonBaseGeo = new THREE.CylinderGeometry(0.24, 0.36, 1.35, 6);
        const pylonCollarGeo = new THREE.CylinderGeometry(0.30, 0.28, 0.14, 6);
        const pylonTipGeo = new THREE.OctahedronGeometry(0.26, 0);
        const pylonCollarMat = new THREE.MeshStandardMaterial({
            color: 0x334155,
            roughness: 0.32,
            metalness: 0.82,
            envMapIntensity: 1.2
        });
        const pylonTipMat = new THREE.MeshStandardMaterial({
            color: defaultMine.crystalColor,
            emissive: defaultMine.crystalColor,
            emissiveIntensity: 0.65,
            roughness: 0.08,
            metalness: 0.22,
            envMapIntensity: 1.85,
            transparent: true,
            opacity: 0.92,
            flatShading: true
        });
        const pylonCoreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.85
        });

        const pylonCount = 6;
        for (let i = 0; i < pylonCount; i++) {
            const angle = (i / pylonCount) * Math.PI * 2 + Math.PI / 6;
            const radius = 8.85;
            const pylon = new THREE.Group();
            pylon.position.set(
                Math.sin(angle) * radius,
                0,
                Math.cos(angle) * radius - 2.0
            );
            pylon.rotation.y = angle;

            const shaft = new THREE.Mesh(pylonBaseGeo, rockMat);
            shaft.position.y = 0.68;
            shaft.castShadow = true;
            shaft.receiveShadow = true;
            pylon.add(shaft);

            const collar = new THREE.Mesh(pylonCollarGeo, pylonCollarMat);
            collar.position.y = 1.38;
            collar.castShadow = true;
            pylon.add(collar);

            const tip = new THREE.Mesh(pylonTipGeo, pylonTipMat);
            tip.scale.set(0.85, 1.55, 0.85);
            tip.position.y = 1.82;
            tip.castShadow = true;
            pylon.add(tip);

            const tipCore = new THREE.Mesh(pylonTipGeo, pylonCoreMat);
            tipCore.scale.set(0.42, 0.82, 0.42);
            tipCore.position.y = 1.82;
            pylon.add(tipCore);

            pylon.userData = { tip: tip, tipCore: tipCore, phase: i * 1.05 };
            this.envGroup.add(pylon);
            this.envPylons.push(pylon);
        }

        // Small scattered mineral pebbles & crystal flecks around the stone dais
        const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 0);
        const pebbleCrystalMat = new THREE.MeshStandardMaterial({
            color: defaultMine.crystalColor,
            emissive: defaultMine.crystalColor,
            emissiveIntensity: 0.35,
            roughness: 0.1,
            metalness: 0.25,
            envMapIntensity: 1.7,
            flatShading: true
        });
        const pebbleCount = 26;
        for (let i = 0; i < pebbleCount; i++) {
            const angle = (i / pebbleCount) * Math.PI * 2 + ((i * 37) % 10) * 0.04;
            const radius = 2.68 + ((i * 19) % 17) * 0.065;
            const isCrystalFleck = (i % 4 === 0);
            const pebble = new THREE.Mesh(pebbleGeo, isCrystalFleck ? pebbleCrystalMat : rockMat);
            const sc = isCrystalFleck ? (0.45 + (i % 3) * 0.2) : (0.65 + (i % 4) * 0.28);
            pebble.scale.set(sc * 1.15, sc * 0.65, sc * 0.95);
            pebble.position.set(
                Math.cos(angle) * radius,
                sc * 0.06,
                Math.sin(angle) * radius - 2.5
            );
            pebble.rotation.set((i * 1.3) % 3.14, (i * 2.1) % 6.28, (i * 0.7) % 3.14);
            pebble.receiveShadow = true;
            pebble.castShadow = true;
            pebble.userData = { isCrystalFleck: isCrystalFleck };
            this.envGroup.add(pebble);
            this.envPebbles.push(pebble);
        }

        this.scene.add(this.envGroup);

        // Ambient floating mine particles (52 glowing motes/embers/stars)
        this._setupAmbientMotes(defaultMine.ambientParticle);
    },

    _setupAmbientMotes: function (colorHex) {
        const count = 52;
        const positions = new Float32Array(count * 3);
        this.ambientMoteData = [];

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 2.0 + Math.random() * 14.0;
            const y = 0.6 + Math.random() * 7.0;
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = Math.sin(angle) * radius - 1.5;

            this.ambientMoteData.push({
                angle: angle,
                radius: radius,
                baseY: y,
                driftSpeed: 0.08 + Math.random() * 0.16,
                riseSpeed: 0.25 + Math.random() * 0.45,
                phase: Math.random() * Math.PI * 2
            });
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        let spriteTex = null;
        if (typeof texGen !== 'undefined' && texGen && typeof texGen.generateGlowSprite === 'function') {
            spriteTex = texGen.generateGlowSprite('#ffffff');
        }

        const mat = new THREE.PointsMaterial({
            color: colorHex || 0x7dd3fc,
            map: spriteTex,
            size: 0.42,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.ambientMotes = new THREE.Points(geo, mat);
        this.scene.add(this.ambientMotes);
    },

    buildMine: function (mineIndex) {
        const idx = Math.max(0, Math.min((mineIndex || 0), MINES.length - 1));
        const mineData = MINES[idx];

        if (this.nielsMineMonument) {
            this.scene.remove(this.nielsMineMonument);
            this.disposeHierarchy(this.nielsMineMonument);
            this.nielsMineMonument = null;
        }
        if (this.mineBlock) {
            this.scene.remove(this.mineBlock);
            this.disposeHierarchy(this.mineBlock);
            this.mineBlock = null;
        }
        this.mineHalos = [];

        // Update PBR Environment Reflection Map to match current mine's sky
        if (this.renderer && typeof texGen !== 'undefined' && texGen && typeof texGen.generateEnvMap === 'function') {
            this.scene.environment = texGen.generateEnvMap(this.renderer, mineData.skyTop, mineData.skyBottom, 0x111827);
        }

        // Update lighting & atmosphere colors
        if (this.dirLight) this.dirLight.color.setHex(mineData.lightOffset || 0xffffff);
        if (this.hemiLight) {
            this.hemiLight.color.setHex(mineData.skyBottom || 0x60a5fa);
            this.hemiLight.groundColor.set(mineData.groundBase || '#2d1c10');
        }
        if (this.backLight) this.backLight.color.setHex(mineData.crystalColor);
        if (this.crystalLight) {
            this.crystalLight.color.setHex(mineData.crystalColor);
            this.crystalLight.intensity = 2.2;
        }

        // Update ground texture to match current mine
        if (this.groundMesh && this.groundMesh.material) {
            this.groundMesh.material.map = this._getGroundTexture(mineData.groundBase, mineData.groundAccent);
            this.groundMesh.material.needsUpdate = true;
        }

        // Update pedestal, perimeter rocks, background crystal spires, pylons & crystal pebbles
        if (this.pedestalMesh && this.pedestalMesh.material) {
            this.pedestalMesh.material.color.setHex(mineData.rockColor);
        }
        if (this.envRocks.length > 0 && this.envRocks[0].material) {
            this.envRocks[0].material.color.setHex(mineData.rockColor);
        }
        if (this.envCrystals.length > 0 && this.envCrystals[0].material) {
            this.envCrystals[0].material.color.setHex(mineData.crystalColor);
            this.envCrystals[0].material.emissive.setHex(mineData.crystalColor);
        }
        if (this.envPylons.length > 0 && this.envPylons[0].userData && this.envPylons[0].userData.tip) {
            const pTipMat = this.envPylons[0].userData.tip.material;
            if (pTipMat) {
                pTipMat.color.setHex(mineData.crystalColor);
                pTipMat.emissive.setHex(mineData.crystalColor);
            }
        }
        for (let i = 0; i < this.envPebbles.length; i++) {
            const pb = this.envPebbles[i];
            if (pb.userData && pb.userData.isCrystalFleck && pb.material) {
                pb.material.color.setHex(mineData.crystalColor);
                pb.material.emissive.setHex(mineData.crystalColor);
                break; // Shared material across crystal flecks
            }
        }
        if (this.ambientMotes && this.ambientMotes.material) {
            this.ambientMotes.material.color.setHex(mineData.ambientParticle || mineData.crystalColor);
        }

        // Build upgraded multifaceted Mine Block with procedural rock bump & jewel-like crystals
        this.mineBlock = new THREE.Group();

        const rockBump = (typeof texGen !== 'undefined' && texGen && typeof texGen.generateBumpMap === 'function')
            ? texGen.generateBumpMap('rock')
            : null;
        const rockMat = new THREE.MeshStandardMaterial({
            color: mineData.rockColor,
            bumpMap: rockBump,
            bumpScale: 0.16,
            roughness: 0.72,
            metalness: 0.28,
            envMapIntensity: 0.7,
            flatShading: true
        });

        const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), rockMat);
        baseRock.position.y = 1.15;
        baseRock.castShadow = true;
        baseRock.receiveShadow = true;
        this.mineBlock.add(baseRock);

        // Interlocking sculpted sub-boulders around the base
        const subOffsets = [
            { x: -1.15, y: 0.55, z: 0.65, s: 0.68 },
            { x: 1.12, y: 0.52, z: 0.55, s: 0.62 },
            { x: 0.15, y: 0.5, z: -1.15, s: 0.74 },
            { x: -0.75, y: 0.48, z: -0.95, s: 0.56 }
        ];
        const subGeo = new THREE.DodecahedronGeometry(1.0, 0);
        for (let i = 0; i < subOffsets.length; i++) {
            const o = subOffsets[i];
            const sub = new THREE.Mesh(subGeo, rockMat);
            sub.position.set(o.x, o.y, o.z);
            sub.scale.set(o.s, o.s * 0.85, o.s);
            sub.rotation.set(i * 0.9, i * 1.4, i * 0.5);
            sub.castShadow = true;
            sub.receiveShadow = true;
            this.mineBlock.add(sub);
        }

        // Jewel-like glossy multi-faceted crystals with inner glowing crystal cores
        const crystalGeo = new THREE.ConeGeometry(0.36, 1.55, 6);
        const crystalMat = new THREE.MeshStandardMaterial({
            color: mineData.crystalColor,
            emissive: mineData.crystalColor,
            emissiveIntensity: 0.45,
            roughness: 0.08,
            metalness: 0.22,
            envMapIntensity: 1.85,
            transparent: true,
            opacity: 0.92,
            flatShading: true
        });

        const innerCoreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        // Luminous inner crystal heart nestled inside the mine core
        const heartCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), innerCoreMat);
        heartCrystal.position.set(0, 1.18, 0);
        this.mineBlock.add(heartCrystal);

        const crystalCount = 11;
        for (let i = 0; i < crystalCount; i++) {
            const phi = 0.35 + (i / crystalCount) * 1.25;
            const theta = i * 2.39996; // Golden angle distribution for natural look
            const dir = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.cos(phi),
                Math.sin(phi) * Math.sin(theta)
            ).normalize();

            const crystal = new THREE.Mesh(crystalGeo, crystalMat);
            const scale = 0.65 + (i % 3) * 0.24;
            crystal.scale.set(scale * 0.9, scale, scale * 0.9);
            crystal.position.copy(dir).multiplyScalar(1.38);
            crystal.position.y += 1.1;
            crystal.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            crystal.castShadow = true;

            // Inner glowing crystal core prism
            const innerPrism = new THREE.Mesh(crystalGeo, innerCoreMat);
            innerPrism.scale.set(0.46, 0.58, 0.46);
            innerPrism.position.y = -0.14;
            crystal.add(innerPrism);

            this.mineBlock.add(crystal);
        }

        // Floating energy ring / halo in higher mines
        if (idx >= 2) {
            const haloGeo = new THREE.TorusGeometry(2.15, 0.045, 10, 48);
            const haloMat = new THREE.MeshBasicMaterial({
                color: mineData.crystalColor,
                transparent: true,
                opacity: 0.55,
                blending: THREE.AdditiveBlending
            });
            const halo = new THREE.Mesh(haloGeo, haloMat);
            halo.position.y = 1.25;
            halo.rotation.x = Math.PI / 2 + 0.22;
            halo.userData.spinSpeed = 0.7;
            this.mineBlock.add(halo);
            this.mineHalos.push(halo);

            if (idx >= 5) {
                const innerHaloGeo = new THREE.TorusGeometry(1.75, 0.035, 8, 40);
                const innerHaloMat = new THREE.MeshBasicMaterial({
                    color: mineData.ambientParticle || 0xffffff,
                    transparent: true,
                    opacity: 0.45,
                    blending: THREE.AdditiveBlending
                });
                const innerHalo = new THREE.Mesh(innerHaloGeo, innerHaloMat);
                innerHalo.position.y = 1.35;
                innerHalo.rotation.x = Math.PI / 2 - 0.35;
                innerHalo.rotation.y = 0.5;
                innerHalo.userData.spinSpeed = -1.15;
                this.mineBlock.add(innerHalo);
                this.mineHalos.push(innerHalo);
            }
        }

        this.mineBlock.position.set(0, 0, -2.5);
        this.mineScale = 1;
        this.mineScaleVel = 0;
        this.scene.add(this.mineBlock);

        // --- SECRET NIELS MINE 3D MONUMENT ---
        if (mineData && mineData.secretMine === true) {
            const monGroup = new THREE.Group();
            monGroup.position.set(0, 0, -6.2);

            const matMonGold = new THREE.MeshStandardMaterial({
                color: 0xfacc15,
                emissive: 0xd97706,
                emissiveIntensity: 0.55,
                roughness: 0.18,
                metalness: 0.88,
                envMapIntensity: 1.8
            });
            const matMonTrim = new THREE.MeshStandardMaterial({
                color: 0xfef08a,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.95,
                roughness: 0.15,
                metalness: 0.92
            });
            const matMonBase = new THREE.MeshStandardMaterial({
                color: 0x1e293b,
                roughness: 0.55,
                metalness: 0.45
            });
            const matCyanCrystal = new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: 0x0ea5e9,
                emissiveIntensity: 1.25,
                roughness: 0.12,
                metalness: 0.35,
                transparent: true,
                opacity: 0.92,
                flatShading: true
            });

            // Stepped royal monument plinth
            const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 1.8), matMonBase);
            plinth1.position.set(0, 0.225, 0);
            plinth1.castShadow = true;
            plinth1.receiveShadow = true;
            monGroup.add(plinth1);

            const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 1.3), matMonGold);
            plinth2.position.set(0, 0.625, 0);
            plinth2.castShadow = true;
            monGroup.add(plinth2);

            // Ornate glowing golden portrait frame (BoxGeometry beams + backing)
            const frameY = 2.65;
            const frameBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 0.28), matMonBase);
            frameBack.position.set(0, frameY, -0.06);
            frameBack.castShadow = true;
            monGroup.add(frameBack);

            const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.28, 0.42), matMonGold);
            topBar.position.set(0, frameY + 1.72, 0.02);
            topBar.castShadow = true;
            monGroup.add(topBar);

            const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.28, 0.42), matMonGold);
            botBar.position.set(0, frameY - 1.72, 0.02);
            botBar.castShadow = true;
            monGroup.add(botBar);

            const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.72, 0.42), matMonGold);
            leftBar.position.set(-1.78, frameY, 0.02);
            leftBar.castShadow = true;
            monGroup.add(leftBar);

            const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.72, 0.42), matMonGold);
            rightBar.position.set(1.78, frameY, 0.02);
            rightBar.castShadow = true;
            monGroup.add(rightBar);

            // Glowing golden corner jewels on the frame
            const corners = [[-1.78, frameY + 1.72], [1.78, frameY + 1.72], [-1.78, frameY - 1.72], [1.78, frameY - 1.72]];
            for (let c = 0; c < corners.length; c++) {
                const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matMonTrim);
                gem.position.set(corners[c][0], corners[c][1], 0.26);
                monGroup.add(gem);
            }

            // Giant bright portrait of assets/hello-niels-creature.png
            const nielsPortraitTex = new THREE.TextureLoader().load('assets/hello-niels-creature.png');
            const portraitMat = new THREE.MeshBasicMaterial({ map: nielsPortraitTex });
            const portraitMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 3.22), portraitMat);
            portraitMesh.position.set(0, frameY, 0.14);
            monGroup.add(portraitMesh);

            // 2 flanking glowing golden-cyan crystal pillars
            for (let s = -1; s <= 1; s += 2) {
                const px = s * 2.55;
                const pillarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.6, 6), matMonGold);
                pillarBase.position.set(px, 0.72, 0.12);
                pillarBase.castShadow = true;
                monGroup.add(pillarBase);

                const pillarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 3.05, 6), matCyanCrystal);
                pillarShaft.position.set(px, 2.55, 0.12);
                pillarShaft.castShadow = true;
                monGroup.add(pillarShaft);

                const pillarRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18), matMonTrim);
                pillarRing.rotation.x = Math.PI / 2;
                pillarRing.position.set(px, 4.02, 0.12);
                monGroup.add(pillarRing);

                const pillarCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), matCyanCrystal);
                pillarCrystal.scale.set(0.85, 1.55, 0.85);
                pillarCrystal.position.set(px, 4.55, 0.12);
                monGroup.add(pillarCrystal);
            }

            // Floating glowing 3D Sprite sign right above the monument (y = 5.4)
            const signCanvas = document.createElement('canvas');
            signCanvas.width = 768;
            signCanvas.height = 160;
            const sCtx = signCanvas.getContext('2d');
            sCtx.clearRect(0, 0, 768, 160);
            sCtx.font = '900 72px "Segoe UI", Arial, sans-serif';
            sCtx.textAlign = 'center';
            sCtx.textBaseline = 'middle';
            sCtx.save();
            sCtx.shadowColor = 'rgba(250, 204, 21, 1.0)';
            sCtx.shadowBlur = 24;
            sCtx.lineWidth = 12;
            sCtx.strokeStyle = '#78350f';
            sCtx.lineJoin = 'round';
            sCtx.strokeText('\u2728 NIELS MINE \u2728', 384, 82);
            sCtx.fillStyle = '#fef08a';
            sCtx.fillText('\u2728 NIELS MINE \u2728', 384, 82);
            sCtx.restore();

            const signTex = new THREE.CanvasTexture(signCanvas);
            const signMat = new THREE.SpriteMaterial({
                map: signTex,
                transparent: true,
                depthWrite: false
            });
            const signSprite = new THREE.Sprite(signMat);
            signSprite.position.set(0, 5.4, 0.25);
            signSprite.scale.set(5.4, 1.12, 1);
            monGroup.add(signSprite);

            // Warm golden PointLight illuminating the Niels Monument
            const monLight = new THREE.PointLight(0xfacc15, 3.5, 16);
            monLight.position.set(0, 3.2, 2.1);
            monGroup.add(monLight);

            this.nielsMineMonument = monGroup;
            this.scene.add(monGroup);
        }
    },

    createPigeon: function (type) {
        const pg = pigeonBuilder.createPigeon(type);
        if (pg && pg.userData) {
            pg.userData.type = type;
        }
        return pg;
    },

    disposeHierarchy: function (node) {
        if (!node) return;

        // Protect shared cached textures in texGen so we never corrupt live materials
        const protectedTex = new Set();
        if (typeof texGen !== 'undefined' && texGen) {
            if (texGen.cache) {
                const cacheKeys = Object.keys(texGen.cache);
                for (let i = 0; i < cacheKeys.length; i++) {
                    if (texGen.cache[cacheKeys[i]]) protectedTex.add(texGen.cache[cacheKeys[i]]);
                }
            }
            if (texGen.fireTex) protectedTex.add(texGen.fireTex);
            if (texGen._glitchTex) protectedTex.add(texGen._glitchTex);
        }

        const disposeMat = function (mat) {
            if (!mat) return;
            if (mat.map && !protectedTex.has(mat.map)) mat.map.dispose();
            if (mat.emissiveMap && !protectedTex.has(mat.emissiveMap)) mat.emissiveMap.dispose();
            if (mat.normalMap && !protectedTex.has(mat.normalMap)) mat.normalMap.dispose();
            mat.dispose();
        };

        node.traverse(function (child) {
            if (child.geometry) {
                child.geometry.dispose();
            }
            if (child.material) {
                if (Array.isArray(child.material)) {
                    for (let i = 0; i < child.material.length; i++) {
                        disposeMat(child.material[i]);
                    }
                } else {
                    disposeMat(child.material);
                }
            }
        });
    },

    loadSquad: function (typesArray) {
        // Clean up any in-progress worm abductions before rebuilding squad
        if (this.activeWormAbductions && this.activeWormAbductions.length > 0) {
            for (let i = 0; i < this.activeWormAbductions.length; i++) {
                const ab = this.activeWormAbductions[i];
                if (ab && ab.worm) {
                    this.scene.remove(ab.worm);
                    this.disposeHierarchy(ab.worm);
                }
            }
            this.activeWormAbductions = [];
        }

        for (let i = 0; i < this.pigeonGroups.length; i++) {
            this.scene.remove(this.pigeonGroups[i]);
            this.disposeHierarchy(this.pigeonGroups[i]);
        }
        this.pigeonGroups = [];

        if (!typesArray || typesArray.length === 0) return;

        // Partition squad into semicircular rows: row 0 up to 7, row 1 up to 11, row 2 up to 15, etc.
        const rows = [];
        let cursor = 0;
        let rowIndex = 0;
        while (cursor < typesArray.length) {
            const cap = 7 + rowIndex * 4;
            const rowItems = [];
            let usedUnits = 0;

            while (cursor < typesArray.length) {
                const t = typesArray[cursor];
                const isBigDragon = (
                    t === 'ultimate_dragon' || t === 'shadow_dragon' || t === 'ice_dragon' ||
                    t === 'e_lava_dragon' || t === 'e_river_god' || t === 'e_frost_dragon' || t === 'e_rainbow_dragon'
                );
                const weight = (t === 'ultimate_phoenix') ? 1.75 : (isBigDragon ? 1.65 : 1.0);
                if (rowItems.length > 0 && usedUnits + weight > cap) break;
                rowItems.push({ type: t, weight: weight, slotIndex: cursor });
                usedUnits += weight;
                cursor++;
            }
            rows.push({ items: rowItems, totalWeight: usedUnits });
            rowIndex++;
        }

        const mineCenterX = 0;
        const mineCenterZ = -2.5;

        for (let r = 0; r < rows.length; r++) {
            const row = rows[r];
            const items = row.items;
            const radius = 3.85 + r * 1.55;

            // Arc span scales gently with row occupancy so small squads stay cozy & large squads fan out
            const unitAngle = 0.28 / (1 + r * 0.14);
            const maxArc = Math.PI * 0.78;
            const span = Math.min(maxArc, Math.max(0, (row.totalWeight - 1) * unitAngle));

            let accWeight = 0;
            for (let j = 0; j < items.length; j++) {
                const item = items[j];
                const pg = this.createPigeon(item.type);

                const centerWeight = accWeight + item.weight * 0.5;
                accWeight += item.weight;

                let theta = 0;
                if (items.length > 1) {
                    const tNorm = (centerWeight / row.totalWeight) - 0.5;
                    theta = tNorm * span;
                }

                const posX = mineCenterX + Math.sin(theta) * radius;
                const posZ = mineCenterZ + Math.cos(theta) * radius;
                const faceAngle = Math.atan2(mineCenterX - posX, mineCenterZ - posZ);

                pg.position.set(posX, 0, posZ);
                pg.rotation.y = faceAngle;

                const squadSlotIdx = item.slotIndex;
                pg.userData.type = item.type;
                pg.userData.slotIndex = squadSlotIdx;
                pg.userData.birthTime = (typeof GAME_STATE !== 'undefined' && GAME_STATE.equippedBirthTimes && GAME_STATE.equippedBirthTimes[squadSlotIdx]) || 0;
                pg.userData.initialY = 0;
                pg.userData.homeX = posX;
                pg.userData.homeZ = posZ;
                pg.userData.homeRotY = faceAngle;
                pg.userData.jumpVelocity = 0;
                pg.userData.rotationSpeed = 0;
                pg.userData.phase = (r * 1.7 + j * 0.9);

                // Apply initial mini baby growth scale immediately so there is no pop-in
                if (pg.userData.birthTime > 0) {
                    const initElapsed = Date.now() - pg.userData.birthTime;
                    const growthDuration = 300000;
                    if (initElapsed < growthDuration) {
                        const s = 0.42 + 0.58 * Math.max(0, initElapsed / growthDuration);
                        pg.scale.setScalar(s);
                    } else {
                        pg.scale.setScalar(1);
                        pg.userData.birthTime = 0;
                        if (typeof GAME_STATE !== 'undefined' && GAME_STATE.equippedBirthTimes) {
                            GAME_STATE.equippedBirthTimes[squadSlotIdx] = 0;
                        }
                    }
                }

                if (item.type === 'ultimate_dragon' || item.type === 'shadow_dragon' || item.type === 'ice_dragon' || item.type === 'ultimate_phoenix') {
                    pg.userData.fireBreathTimer = 2.0 + Math.random() * 3.5;
                }
                if (pg.userData.isLavaDragon || pg.userData.isRiverGod || item.type === 'e_lava_dragon' || item.type === 'e_river_god') {
                    pg.userData.loopTimer = 3.0 + Math.random() * 7.0;
                    pg.userData.loopActive = false;
                    pg.userData.loopProgress = 0;
                }
                if (pg.userData.isFrostDragon || item.type === 'e_frost_dragon') {
                    pg.userData.frostBeamTimer = 1.8 + Math.random() * 2.0;
                }
                if (pg.userData.isZeus || item.type === 'e_zeus') {
                    pg.userData.zeusBoltTimer = 1.8 + Math.random() * 2.0;
                }
                if (pg.userData.isLightningPigeon || item.type === 'e_lightning') {
                    pg.userData.miniBoltTimer = 1.0 + Math.random() * 1.5;
                }
                if (pg.userData.isLaserPigeon || item.type === 'e_laser') {
                    pg.userData.laserTimer = 1.2 + Math.random() * 1.5;
                }
                if (pg.userData.isTheCat || item.type === 'e_the_cat') {
                    pg.userData.hissTimer = 20.0;
                    pg.userData.hissState = null;
                    pg.userData.pawSwipeTimer = 0;
                }

                this.scene.add(pg);
                this.pigeonGroups.push(pg);
            }
        }
    },

    spawnGoldenPigeon: function () {
        if (this.goldenActive) return;
        this.goldenActive = true;
        this.goldenLife = 0;
        this.goldenTrailTimer = 0;

        if (!this.goldenPigeon) {
            this.goldenPigeon = this.createPigeon('golden');
            this.goldenPigeon.scale.setScalar(1.5);

            const auraMat = new THREE.MeshBasicMaterial({
                color: 0xffdd00,
                transparent: true,
                opacity: 0.42,
                blending: THREE.AdditiveBlending
            });
            const aura = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 16), auraMat);
            this.goldenPigeon.add(aura);
            this.goldenPigeon.userData.aura = aura;

            this.scene.add(this.goldenPigeon);
        }

        this.goldenPigeon.visible = true;
        this.goldenPigeon.position.set(-15, 5.5, -4.5);
        this.goldenPigeon.rotation.y = Math.PI / 2;

        const el = document.createElement('div');
        el.className = 'floating-alert';
        el.innerText = '✨ GOLDEN PIGEON APPEARED! ✨';
        document.body.appendChild(el);
        setTimeout(function () { el.remove(); }, 2500);
    },

    despawnGoldenPigeon: function () {
        if (!this.goldenActive) return;
        this.goldenActive = false;
        if (this.goldenPigeon) this.goldenPigeon.visible = false;
    },

    spawnFireBreath: function (dragonGroup, playSound) {
        if (!dragonGroup || !this.scene) return;

        // Find mouth world position from mouthAnchor or fallback offset
        dragonGroup.updateMatrixWorld(true);
        const anchor = dragonGroup.userData && dragonGroup.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.05, 0.95).applyMatrix4(dragonGroup.matrixWorld);
        }

        // Target center of mine block
        if (this.mineBlock) {
            this._mineTargetPos.set(
                this.mineBlock.position.x,
                this.mineBlock.position.y + 1.15,
                this.mineBlock.position.z
            );
        } else {
            this._mineTargetPos.set(0, 1.15, -2.5);
        }

        const dir = this._tmpVec.subVectors(this._mineTargetPos, this._mouthWorldPos);
        const dist = Math.max(1.5, dir.length());
        dir.normalize();

        const count = 16;
        for (let i = 0; i < count; i++) {
            const isEmber = (i % 4 === 0);
            const pMat = new THREE.MeshBasicMaterial({
                color: isEmber ? 0xfff3a0 : 0xffae00,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            const geo = isEmber ? this._sharedEmberGeo : this._sharedFlameGeo;
            const p = new THREE.Mesh(geo, pMat);
            p.position.copy(this._mouthWorldPos);
            p.position.x += (Math.random() - 0.5) * 0.14;
            p.position.y += (Math.random() - 0.5) * 0.14;
            p.position.z += (Math.random() - 0.5) * 0.14;

            const speed = (dist * 1.45) + Math.random() * 2.4;
            const spread = isEmber ? 0.28 : 0.18;
            const vel = new THREE.Vector3(
                dir.x + (Math.random() - 0.5) * spread,
                dir.y + (Math.random() - 0.5) * spread + 0.05,
                dir.z + (Math.random() - 0.5) * spread
            ).normalize().multiplyScalar(speed);

            const maxLife = 0.42 + Math.random() * 0.32;
            p.scale.setScalar(isEmber ? 0.7 : 0.65 + Math.random() * 0.35);
            p.userData = {
                velocity: vel,
                life: maxLife,
                maxLife: maxLife,
                isFireBreath: true,
                isEmber: isEmber,
                sharedGeo: true
            };

            this.scene.add(p);
            this.particles.push(p);
        }

        if (playSound && typeof sfx !== 'undefined' && sfx && typeof sfx.playFireBreath === 'function') {
            const now = performance.now();
            if (now - this._lastFireSfxTime > 900) {
                this._lastFireSfxTime = now;
                sfx.playFireBreath();
            }
        }
    },

    spawnShadowBreath: function (pg, playSfx) {
        if (!pg || !this.scene) return;

        pg.updateMatrixWorld(true);
        const anchor = pg.userData && pg.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.05, 0.95).applyMatrix4(pg.matrixWorld);
        }

        if (this.mineBlock) {
            this._mineTargetPos.set(
                this.mineBlock.position.x,
                this.mineBlock.position.y + 1.15,
                this.mineBlock.position.z
            );
        } else {
            this._mineTargetPos.set(0, 1.15, -2.5);
        }

        const dir = this._tmpVec.subVectors(this._mineTargetPos, this._mouthWorldPos);
        const dist = Math.max(1.5, dir.length());
        dir.normalize();

        const count = 18;
        for (let i = 0; i < count; i++) {
            const isStarSpark = (i % 3 === 0);
            const pMat = new THREE.MeshBasicMaterial({
                color: isStarSpark ? 0x38bdf8 : 0x4c1d95,
                transparent: true,
                opacity: 0.94,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            const geo = isStarSpark ? this._sharedSparkGeo : this._sharedFlameGeo;
            const p = new THREE.Mesh(geo, pMat);
            p.position.copy(this._mouthWorldPos);
            p.position.x += (Math.random() - 0.5) * 0.16;
            p.position.y += (Math.random() - 0.5) * 0.16;
            p.position.z += (Math.random() - 0.5) * 0.16;

            const speed = (dist * 1.38) + Math.random() * 2.2;
            const spread = isStarSpark ? 0.30 : 0.20;
            const vel = new THREE.Vector3(
                dir.x + (Math.random() - 0.5) * spread,
                dir.y + (Math.random() - 0.5) * spread + 0.06,
                dir.z + (Math.random() - 0.5) * spread
            ).normalize().multiplyScalar(speed);

            const maxLife = 0.48 + Math.random() * 0.34;
            p.scale.setScalar(isStarSpark ? 0.72 : 0.62 + Math.random() * 0.35);
            p.userData = {
                velocity: vel,
                life: maxLife,
                maxLife: maxLife,
                isShadowBreath: true,
                isStarSpark: isStarSpark,
                swirlPhase: Math.random() * Math.PI * 2,
                swirlSpeed: (Math.random() > 0.5 ? 1 : -1) * (5.0 + Math.random() * 4.0),
                sharedGeo: true
            };

            this.scene.add(p);
            this.particles.push(p);
        }

        if (playSfx && typeof sfx !== 'undefined' && sfx && typeof sfx.playShadowBreath === 'function') {
            const now = performance.now();
            if (now - this._lastShadowSfxTime > 900) {
                this._lastShadowSfxTime = now;
                sfx.playShadowBreath();
            }
        }
    },

    spawnIceBreath: function (pg, playSfx) {
        if (!pg || !this.scene) return;

        pg.updateMatrixWorld(true);
        const anchor = pg.userData && pg.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.05, 0.95).applyMatrix4(pg.matrixWorld);
        }

        if (this.mineBlock) {
            this._mineTargetPos.set(
                this.mineBlock.position.x,
                this.mineBlock.position.y + 1.15,
                this.mineBlock.position.z
            );
        } else {
            this._mineTargetPos.set(0, 1.15, -2.5);
        }

        const dir = this._tmpVec.subVectors(this._mineTargetPos, this._mouthWorldPos);
        const dist = Math.max(1.5, dir.length());
        dir.normalize();

        const count = 18;
        for (let i = 0; i < count; i++) {
            const isFlake = (i % 3 === 0);
            const pMat = new THREE.MeshBasicMaterial({
                color: isFlake ? 0xf0f9ff : 0x67e8f9,
                transparent: true,
                opacity: 0.92,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            const geo = isFlake ? this._sharedSnowGeo : this._sharedFlameGeo;
            const p = new THREE.Mesh(geo, pMat);
            p.position.copy(this._mouthWorldPos);
            p.position.x += (Math.random() - 0.5) * 0.16;
            p.position.y += (Math.random() - 0.5) * 0.16;
            p.position.z += (Math.random() - 0.5) * 0.16;

            const speed = (dist * 1.40) + Math.random() * 2.2;
            const spread = isFlake ? 0.30 : 0.20;
            const vel = new THREE.Vector3(
                dir.x + (Math.random() - 0.5) * spread,
                dir.y + (Math.random() - 0.5) * spread + 0.04,
                dir.z + (Math.random() - 0.5) * spread
            ).normalize().multiplyScalar(speed);

            const maxLife = 0.48 + Math.random() * 0.32;
            p.scale.setScalar(isFlake ? (1.1 + Math.random() * 0.6) : (0.62 + Math.random() * 0.35));
            p.userData = {
                velocity: vel,
                life: maxLife,
                maxLife: maxLife,
                isIceBreath: true,
                isFlake: isFlake,
                swirlPhase: Math.random() * Math.PI * 2,
                swirlSpeed: (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 3.5),
                sharedGeo: true
            };

            this.scene.add(p);
            this.particles.push(p);
        }

        if (playSfx && typeof sfx !== 'undefined' && sfx) {
            const now = performance.now();
            if (now - this._lastIceSfxTime > 900) {
                this._lastIceSfxTime = now;
                if (typeof sfx.playIceBreath === 'function') {
                    sfx.playIceBreath();
                } else if (typeof sfx.playShadowBreath === 'function') {
                    sfx.playShadowBreath();
                }
            }
        }
    },

    spawnCritShockwave: function (posX, posZ, colorHex) {
        if (!this.scene) return;
        const mineData = MINES[GAME_STATE.currentMine || 0] || MINES[0];
        const sx = (typeof posX === 'number') ? posX : (this.mineBlock ? this.mineBlock.position.x : 0);
        const sz = (typeof posZ === 'number') ? posZ : (this.mineBlock ? this.mineBlock.position.z : -2.5);

        const ringGeo = new THREE.RingGeometry(0.95, 1.35, 36);
        const ringMat = new THREE.MeshBasicMaterial({
            color: (colorHex !== undefined) ? colorHex : mineData.crystalColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(sx, 0.35, sz);
        ring.userData = {
            life: 0.55,
            maxLife: 0.55,
            expandSpeed: 9.5
        };

        this.scene.add(ring);
        this.shockwaves.push(ring);
    },

    spawnBeam: function (startPos, endPos, colorHex, radius, duration, rainbowMode) {
        if (!this.scene || !startPos || !endPos) return null;

        const dir = this._beamDir.subVectors(endPos, startPos);
        const dist = dir.length();
        if (dist < 0.05) return null;
        dir.normalize();

        const dur = duration || 0.42;
        const r = radius || 0.075;
        const mid = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5);
        const quat = new THREE.Quaternion().setFromUnitVectors(this._upVec, dir);

        if (rainbowMode) {
            const grp = new THREE.Group();
            grp.position.copy(mid);
            grp.quaternion.copy(quat);

            // Radiant white inner core
            const coreGeo = new THREE.CylinderGeometry(r * 0.45, r * 0.55, dist, 10, 1, true);
            const coreMat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            });
            grp.add(new THREE.Mesh(coreGeo, coreMat));

            // Layered concentric rainbow prism shells
            const prismColors = [0xff2a6d, 0xffd166, 0x06d6a0, 0x38bdf8, 0xc084fc];
            for (let i = 0; i < prismColors.length; i++) {
                const segLen = dist / prismColors.length;
                const segGeo = new THREE.CylinderGeometry(r * (0.95 + i * 0.14), r * (1.1 + i * 0.14), dist, 10, 1, true);
                const segMat = new THREE.MeshBasicMaterial({
                    color: prismColors[i],
                    transparent: true,
                    opacity: 0.42,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    side: THREE.DoubleSide
                });
                const shell = new THREE.Mesh(segGeo, segMat);
                shell.position.y = (i - (prismColors.length - 1) * 0.5) * (segLen * 0.08);
                grp.add(shell);
            }

            // Bright impact orb at the mine rock end
            const orbGeo = new THREE.SphereGeometry(r * 2.6, 12, 10);
            const orbMat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const orb = new THREE.Mesh(orbGeo, orbMat);
            orb.position.y = dist * 0.5;
            grp.add(orb);

            this.scene.add(grp);
            this.activeBeams.push({
                mesh: grp,
                life: dur,
                maxLife: dur,
                isGroup: true,
                isRainbow: true
            });
            return grp;
        }

        const grp = new THREE.Group();
        grp.position.copy(mid);
        grp.quaternion.copy(quat);

        const outerGeo = new THREE.CylinderGeometry(r, r * 1.15, dist, 10, 1, true);
        const outerMat = new THREE.MeshBasicMaterial({
            color: (colorHex !== undefined) ? colorHex : 0x38bdf8,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        grp.add(new THREE.Mesh(outerGeo, outerMat));

        const innerGeo = new THREE.CylinderGeometry(r * 0.42, r * 0.48, dist, 8, 1, true);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        grp.add(new THREE.Mesh(innerGeo, innerMat));

        this.scene.add(grp);
        this.activeBeams.push({
            mesh: grp,
            life: dur,
            maxLife: dur,
            isGroup: true
        });
        return grp;
    },

    spawnLightningBolt: function (startPos, endPos, colorHex, segments, jitter, duration) {
        if (!this.scene || !startPos || !endPos) return null;

        const segs = Math.max(3, segments || 8);
        const jit = (jitter !== undefined) ? jitter : 0.28;
        const dur = duration || 0.36;
        const col = (colorHex !== undefined) ? colorHex : 0x38bdf8;

        const dir = this._beamDir.subVectors(endPos, startPos);
        const dist = dir.length();
        if (dist < 0.05) return null;
        dir.normalize();

        // Build perpendicular basis for jagged 3D displacement
        const refUp = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const perpA = new THREE.Vector3().crossVectors(dir, refUp).normalize();
        const perpB = new THREE.Vector3().crossVectors(dir, perpA).normalize();

        const points = [];
        for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const pt = new THREE.Vector3().lerpVectors(startPos, endPos, t);
            if (i > 0 && i < segs) {
                const env = Math.sin(t * Math.PI);
                const offA = (Math.random() - 0.5) * 2 * jit * env;
                const offB = (Math.random() - 0.5) * 2 * jit * env;
                pt.addScaledVector(perpA, offA);
                pt.addScaledVector(perpB, offB);
            }
            points.push(pt);
        }

        const grp = new THREE.Group();

        // Bright white core zigzag line
        const coreGeo = new THREE.BufferGeometry().setFromPoints(points);
        const coreMat = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        grp.add(new THREE.Line(coreGeo, coreMat));

        // Glowing cyan-electric outer crackling segments (thin cylinders so it's visibly thick on all GPUs)
        const cylMat = new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const tmpSegDir = new THREE.Vector3();
        const tmpSegMid = new THREE.Vector3();
        const tmpSegQuat = new THREE.Quaternion();
        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i];
            const b = points[i + 1];
            tmpSegDir.subVectors(b, a);
            const segLen = tmpSegDir.length();
            if (segLen < 0.01) continue;
            tmpSegDir.normalize();
            tmpSegMid.addVectors(a, b).multiplyScalar(0.5);
            tmpSegQuat.setFromUnitVectors(this._upVec, tmpSegDir);

            const segGeo = new THREE.CylinderGeometry(0.032, 0.032, segLen, 5, 1, true);
            const segMesh = new THREE.Mesh(segGeo, cylMat.clone());
            segMesh.position.copy(tmpSegMid);
            segMesh.quaternion.copy(tmpSegQuat);
            grp.add(segMesh);
        }
        cylMat.dispose();

        this.scene.add(grp);
        this.activeBeams.push({
            mesh: grp,
            life: dur,
            maxLife: dur,
            isGroup: true,
            isLightning: true
        });
        return grp;
    },

    spawnRockScratch: function (targetPos) {
        if (!this.scene) return null;

        const basePos = targetPos ? targetPos.clone() : new THREE.Vector3(
            this.mineBlock ? this.mineBlock.position.x : 0,
            (this.mineBlock ? this.mineBlock.position.y : 0) + 1.25,
            (this.mineBlock ? this.mineBlock.position.z : -2.5) + 1.48
        );

        const grp = new THREE.Group();
        grp.position.copy(basePos);
        // Angle slightly toward camera / squad
        grp.rotation.z = -0.45 + (Math.random() - 0.5) * 0.25;

        // 3 glowing white/gold claw-scratch slash arcs across the mine rock
        for (let i = -1; i <= 1; i++) {
            const curve = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(-0.75, i * 0.26 + 0.18, -0.05),
                new THREE.Vector3(0, i * 0.26 + 0.02, 0.16),
                new THREE.Vector3(0.75, i * 0.26 - 0.22, -0.05)
            );
            const outerGeo = new THREE.TubeGeometry(curve, 12, 0.052, 6, false);
            const outerMat = new THREE.MeshBasicMaterial({
                color: 0xfacc15,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            grp.add(new THREE.Mesh(outerGeo, outerMat));

            const innerGeo = new THREE.TubeGeometry(curve, 12, 0.024, 6, false);
            const innerMat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 1.0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            grp.add(new THREE.Mesh(innerGeo, innerMat));
        }

        const dur = 0.50;
        this.scene.add(grp);
        this.activeBeams.push({
            mesh: grp,
            life: dur,
            maxLife: dur,
            isGroup: true,
            isScratch: true
        });
        return grp;
    },

    _getMineTargetPos: function (outVec) {
        if (this.mineBlock) {
            outVec.set(
                this.mineBlock.position.x,
                this.mineBlock.position.y + 1.15,
                this.mineBlock.position.z
            );
        } else {
            outVec.set(0, 1.15, -2.5);
        }
        return outVec;
    },

    spawnRainbowBeam: function (pg, playSfx) {
        if (!pg || !this.scene) return;
        pg.updateMatrixWorld(true);
        const anchor = pg.userData && pg.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.05, 0.95).applyMatrix4(pg.matrixWorld);
        }
        this._getMineTargetPos(this._mineTargetPos);
        this.spawnBeam(this._mouthWorldPos, this._mineTargetPos, 0xffffff, 0.14, 0.48, true);

        // Prismatic sparkle burst around beam target
        const prismCols = [0xff2a6d, 0xffd166, 0x06d6a0, 0x38bdf8, 0xc084fc];
        for (let i = 0; i < 8; i++) {
            const sMat = new THREE.MeshBasicMaterial({
                color: prismCols[i % prismCols.length],
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const spark = new THREE.Mesh(this._sharedSparkGeo, sMat);
            spark.position.copy(this._mineTargetPos);
            spark.position.x += (Math.random() - 0.5) * 0.7;
            spark.position.y += (Math.random() - 0.5) * 0.7;
            spark.position.z += (Math.random() - 0.5) * 0.7;
            spark.userData = {
                velocity: new THREE.Vector3((Math.random() - 0.5) * 3.5, 1.2 + Math.random() * 2.5, (Math.random() - 0.5) * 3.5),
                life: 0.55,
                maxLife: 0.55,
                isGoldSpark: true,
                sharedGeo: true
            };
            this.scene.add(spark);
            this.particles.push(spark);
        }

        if (playSfx && typeof sfx !== 'undefined' && sfx && typeof sfx.playRainbowBeam === 'function') {
            const now = performance.now();
            if (now - this._lastRainbowSfxTime > 450) {
                this._lastRainbowSfxTime = now;
                sfx.playRainbowBeam();
            }
        }
    },

    spawnFrostBeam: function (pg, playSfx) {
        if (!pg || !this.scene) return;
        pg.updateMatrixWorld(true);
        const anchor = pg.userData && pg.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.05, 0.95).applyMatrix4(pg.matrixWorld);
        }
        this._getMineTargetPos(this._mineTargetPos);
        this.spawnBeam(this._mouthWorldPos, this._mineTargetPos, 0x7dd3fc, 0.13, 0.48, false);
        this._spawnSnowflakeAround(pg, 2.4, 6);

        if (playSfx && typeof sfx !== 'undefined' && sfx) {
            const now = performance.now();
            if (now - this._lastIceSfxTime > 650) {
                this._lastIceSfxTime = now;
                if (typeof sfx.playIceBreath === 'function') {
                    sfx.playIceBreath();
                }
            }
        }
    },

    spawnZeusBolt: function (pg, playSfx) {
        if (!pg || !this.scene) return;
        pg.updateMatrixWorld(true);
        const anchor = pg.userData && pg.userData.mouthAnchor;
        if (anchor && typeof anchor.getWorldPosition === 'function') {
            anchor.getWorldPosition(this._mouthWorldPos);
        } else {
            this._mouthWorldPos.set(0, 1.25, 0.55).applyMatrix4(pg.matrixWorld);
        }
        this._getMineTargetPos(this._mineTargetPos);
        this.spawnLightningBolt(this._mouthWorldPos, this._mineTargetPos, 0x38bdf8, 9, 0.34, 0.38);

        if (playSfx && typeof sfx !== 'undefined' && sfx && typeof sfx.playLightningStrike === 'function') {
            const now = performance.now();
            if (now - this._lastLightningSfxTime > 500) {
                this._lastLightningSfxTime = now;
                sfx.playLightningStrike();
            }
        }
    },

    spawnMiniLightningArcs: function (pg) {
        if (!pg || !this.scene) return;
        const cx = pg.position.x;
        const cy = pg.position.y + 0.65;
        const cz = pg.position.z;
        for (let k = 0; k < 2; k++) {
            const a1 = Math.random() * Math.PI * 2;
            const a2 = a1 + 1.2 + Math.random() * 1.4;
            const r = 0.55 + Math.random() * 0.35;
            const sPos = new THREE.Vector3(cx + Math.cos(a1) * r, cy + (Math.random() - 0.3) * 0.65, cz + Math.sin(a1) * r);
            const ePos = new THREE.Vector3(cx + Math.cos(a2) * r, cy + (Math.random() - 0.3) * 0.65, cz + Math.sin(a2) * r);
            this.spawnLightningBolt(sPos, ePos, 0x7dd3fc, 6, 0.22, 0.34);
        }
    },

    spawnLaserEyes: function (pg, playSfx) {
        if (!pg || !this.scene) return;
        pg.updateMatrixWorld(true);
        const ud = pg.userData || {};
        if (ud.eyeLAnchor && typeof ud.eyeLAnchor.getWorldPosition === 'function') {
            ud.eyeLAnchor.getWorldPosition(this._eyeLWorldPos);
        } else {
            this._eyeLWorldPos.set(-0.14, 0.92, 0.38).applyMatrix4(pg.matrixWorld);
        }
        if (ud.eyeRAnchor && typeof ud.eyeRAnchor.getWorldPosition === 'function') {
            ud.eyeRAnchor.getWorldPosition(this._eyeRWorldPos);
        } else {
            this._eyeRWorldPos.set(0.14, 0.92, 0.38).applyMatrix4(pg.matrixWorld);
        }
        this._getMineTargetPos(this._mineTargetPos);
        this._tmpVec2.copy(this._mineTargetPos);
        this._tmpVec2.x -= 0.14;
        this.spawnBeam(this._eyeLWorldPos, this._tmpVec2, 0xff1e42, 0.042, 0.36, false);

        this._tmpVec2.copy(this._mineTargetPos);
        this._tmpVec2.x += 0.14;
        this.spawnBeam(this._eyeRWorldPos, this._tmpVec2, 0x22d3ee, 0.042, 0.36, false);

        if (playSfx && typeof sfx !== 'undefined' && sfx && typeof sfx.playLaserZap === 'function') {
            const now = performance.now();
            if (now - this._lastLaserSfxTime > 380) {
                this._lastLaserSfxTime = now;
                sfx.playLaserZap();
            }
        }
    },

    _spawnSnowflakeAround: function (pg, spread, count) {
        if (!pg || !this.scene) return;
        const snowColors = [0xffffff, 0xe0f2fe, 0x7dd3fc, 0x67e8f9];
        const sp = spread || 2.2;
        const n = count || 1;
        for (let i = 0; i < n; i++) {
            const sMat = new THREE.MeshBasicMaterial({
                color: snowColors[Math.floor(Math.random() * snowColors.length)],
                transparent: true,
                opacity: 0.90,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const flake = new THREE.Mesh(this._sharedSnowGeo, sMat);
            flake.scale.setScalar(0.68 + Math.random() * 0.85);
            flake.position.set(
                pg.position.x + (Math.random() - 0.5) * sp,
                pg.position.y + 1.15 + Math.random() * 1.7,
                pg.position.z + (Math.random() - 0.5) * sp
            );
            flake.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            flake.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.35,
                    -(0.55 + Math.random() * 0.65),
                    (Math.random() - 0.5) * 0.35
                ),
                life: 2.0 + Math.random() * 1.1,
                maxLife: 3.1,
                isSnowflake: true,
                swirlPhase: Math.random() * Math.PI * 2,
                swirlAmp: 0.4 + Math.random() * 0.45,
                rotSpeed: new THREE.Vector3(
                    (Math.random() - 0.5) * 3.5,
                    (Math.random() - 0.5) * 3.5,
                    (Math.random() - 0.5) * 3.5
                ),
                sharedGeo: true
            };
            this.scene.add(flake);
            this.particles.push(flake);
        }
    },

    _spawnWaterDropAround: function (pg, count) {
        if (!pg || !this.scene) return;
        const dropColors = [0x38bdf8, 0x7dd3fc, 0x0ea5e9, 0xbae6fd];
        const n = count || 1;
        for (let i = 0; i < n; i++) {
            const wMat = new THREE.MeshStandardMaterial({
                color: dropColors[Math.floor(Math.random() * dropColors.length)],
                emissive: 0x0284c7,
                emissiveIntensity: 0.35,
                roughness: 0.08,
                metalness: 0.15,
                transparent: true,
                opacity: 0.88
            });
            const drop = new THREE.Mesh(this._sharedDropGeo, wMat);
            const sc = 0.75 + Math.random() * 0.65;
            drop.scale.set(sc * 0.85, sc * 1.25, sc * 0.85);
            drop.position.set(
                pg.position.x + (Math.random() - 0.5) * 1.5,
                pg.position.y + 0.55 + Math.random() * 1.25,
                pg.position.z + (Math.random() - 0.5) * 1.5
            );
            drop.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.65,
                    0.35 - Math.random() * 0.85,
                    (Math.random() - 0.5) * 0.65
                ),
                life: 0.95 + Math.random() * 0.5,
                maxLife: 1.45,
                isWaterDrop: true,
                sharedGeo: true
            };
            this.scene.add(drop);
            this.particles.push(drop);
        }
    },

    _spawnMagicSparkleAround: function (pg) {
        if (!pg || !this.scene) return;
        const magicCols = [0xc084fc, 0x38bdf8, 0xfde047, 0xf472b6];
        const sMat = new THREE.MeshBasicMaterial({
            color: magicCols[Math.floor(Math.random() * magicCols.length)],
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const sp = new THREE.Mesh(this._sharedSparkGeo, sMat);
        sp.scale.setScalar(0.55 + Math.random() * 0.5);
        sp.position.set(
            pg.position.x + (Math.random() - 0.5) * 1.15,
            pg.position.y + 0.15 + Math.random() * 0.95,
            pg.position.z + (Math.random() - 0.5) * 1.15
        );
        sp.userData = {
            velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 0.5,
                0.85 + Math.random() * 1.1,
                (Math.random() - 0.5) * 0.5
            ),
            life: 0.85,
            maxLife: 0.85,
            isGoldSpark: true,
            sharedGeo: true
        };
        this.scene.add(sp);
        this.particles.push(sp);
    },

    triggerMineAnimation: function (isCrit) {
        if (!this.mineBlock) return;

        this.isAnimatingMine = true;
        this.mineAnimationProgress = 0;

        const mineData = MINES[GAME_STATE.currentMine || 0] || MINES[0];
        const shardCount = isCrit ? 16 : 9;

        for (let i = 0; i < shardCount; i++) {
            const pMat = new THREE.MeshStandardMaterial({
                color: (isCrit && i % 3 === 0) ? 0xffd700 : mineData.crystalColor,
                emissive: mineData.crystalColor,
                emissiveIntensity: isCrit ? 0.7 : 0.35,
                roughness: 0.12,
                metalness: 0.85,
                flatShading: true
            });

            const p = new THREE.Mesh(this._sharedShardGeo, pMat);
            const size = (Math.random() * 0.9 + 0.45) * (isCrit ? 1.25 : 1.0);
            p.scale.setScalar(size);
            p.position.set(
                this.mineBlock.position.x + (Math.random() - 0.5) * 0.8,
                this.mineBlock.position.y + 1.15 + Math.random() * 0.5,
                this.mineBlock.position.z + (Math.random() - 0.5) * 0.8
            );

            p.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * (isCrit ? 11 : 8),
                    Math.random() * (isCrit ? 7.5 : 5.5) + 3.5,
                    (Math.random() - 0.5) * (isCrit ? 11 : 8)
                ),
                rotSpeed: new THREE.Vector3(
                    Math.random() * 10,
                    Math.random() * 10,
                    Math.random() * 10
                ),
                life: 1.35,
                maxLife: 1.35,
                baseScale: size,
                sharedGeo: true
            };

            this.scene.add(p);
            this.particles.push(p);
        }

        // Smooth squash-and-bounce impulse on the mine block
        this.mineScale = isCrit ? 0.76 : 0.84;
        this.mineScaleVel = isCrit ? 2.6 : 1.7;
        this.crystalPulseBoost = isCrit ? 2.4 : 1.0;

        if (isCrit) {
            this.spawnCritShockwave();
        }

        // Ultimate Dragons, Enchanted Dragons, Zeus, Laser Pigeon, and The Cat special strike FX!
        for (let i = 0; i < this.pigeonGroups.length; i++) {
            const pg = this.pigeonGroups[i];
            if (!pg.userData || pg.userData.isAbducted) continue;
            const ud = pg.userData;
            const isShadow = (ud.isShadowDragon || ud.type === 'shadow_dragon');
            const isIce = (ud.isIceDragon || ud.type === 'ice_dragon');
            const isFrost = (ud.isFrostDragon || ud.type === 'e_frost_dragon');
            const isRainbow = (ud.isRainbowDragon || ud.type === 'e_rainbow_dragon');
            const isZeus = (ud.isZeus || ud.type === 'e_zeus');
            const isLaser = (ud.isLaserPigeon || ud.type === 'e_laser');
            const isCat = (ud.isTheCat || ud.type === 'e_the_cat');
            const isUlt = !isShadow && !isIce && !isFrost && !isRainbow && (ud.isUltimateDragon || ud.type === 'ultimate_dragon');

            if (isShadow) {
                this.spawnShadowBreath(pg, !!isCrit);
            } else if (isIce) {
                this.spawnIceBreath(pg, !!isCrit);
            } else if (isUlt) {
                this.spawnFireBreath(pg, !!isCrit);
            }

            if (isRainbow) {
                this.spawnRainbowBeam(pg, true);
            }
            if (isFrost) {
                this.spawnFrostBeam(pg, !!isCrit);
            }
            if (isZeus) {
                this.spawnZeusBolt(pg, true);
            }
            if (isLaser) {
                this.spawnLaserEyes(pg, true);
            }
            if (isCat) {
                ud.pawSwipeTimer = 0.38;
                this.spawnRockScratch();
            }
        }
    },

    update: function () {
        const rawDelta = this.clock.getDelta();
        const delta = Math.min(rawDelta, 0.1);
        const time = this.clock.getElapsedTime();

        // Refresh dynamic glitch texture once per frame if active
        if (typeof texGen !== 'undefined' && texGen && texGen._glitchTex && typeof texGen.refreshGlitch === 'function') {
            texGen.refreshGlitch();
        }

        // Smooth camera orbit + gentle idle sway + shake decay
        this.cameraAngle += (this.targetCameraAngle - this.cameraAngle) * Math.min(1, delta * 10);
        const idleSway = Math.sin(time * 0.35) * 0.16;
        const angle = this.cameraAngle + idleSway;

        let camX = Math.sin(angle) * this.cameraRadius;
        let camY = this.cameraHeight + Math.sin(time * 0.5) * 0.12;
        let camZ = Math.cos(angle) * this.cameraRadius;

        if (this.shakeIntensity > 0) {
            camX += (Math.random() - 0.5) * this.shakeIntensity;
            camY += (Math.random() - 0.5) * this.shakeIntensity;
            camZ += (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= Math.pow(0.02, delta);
            if (this.shakeIntensity < 0.008) this.shakeIntensity = 0;
        }

        if (this.camera) {
            this.camera.position.set(camX, camY, camZ);
            this.camera.lookAt(0, 1.0, -0.8);
        }

        // Mine block hover, spring squash-bounce, energy halos, and pulsing crystal light
        if (this.mineBlock) {
            // Spring physics toward scale 1.0
            const springForce = (1.0 - this.mineScale) * 140;
            this.mineScaleVel += springForce * delta;
            this.mineScaleVel *= Math.pow(0.002, delta);
            this.mineScale += this.mineScaleVel * delta;
            const clampedScale = Math.max(0.65, Math.min(1.25, this.mineScale));
            const stretchY = 1.0 + (1.0 - clampedScale) * 0.45;
            this.mineBlock.scale.set(clampedScale, clampedScale * stretchY, clampedScale);
            this.mineBlock.position.y = Math.sin(time * 1.6) * 0.08;

            for (let i = 0; i < this.mineHalos.length; i++) {
                const halo = this.mineHalos[i];
                halo.rotation.z += delta * (halo.userData.spinSpeed || 0.7);
            }
        }

        if (this.crystalLight) {
            this.crystalPulseBoost *= Math.pow(0.05, delta);
            this.crystalLight.intensity = 2.0 + Math.sin(time * 2.8) * 0.45 + this.crystalPulseBoost;
        }

        // Ambient floating mine motes
        if (this.ambientMotes && this.ambientMoteData.length > 0) {
            const posAttr = this.ambientMotes.geometry.attributes.position;
            const arr = posAttr.array;
            for (let i = 0; i < this.ambientMoteData.length; i++) {
                const d = this.ambientMoteData[i];
                d.angle += d.driftSpeed * delta;
                let y = arr[i * 3 + 1] + d.riseSpeed * delta;
                if (y > 8.2) y = 0.5;
                arr[i * 3] = Math.cos(d.angle) * d.radius + Math.sin(time + d.phase) * 0.25;
                arr[i * 3 + 1] = y;
                arr[i * 3 + 2] = Math.sin(d.angle) * d.radius - 1.5;
            }
            posAttr.needsUpdate = true;
        }

        // Update Golden Pigeon + gold trail sparkles
        if (this.goldenActive && this.goldenPigeon) {
            this.goldenLife += delta;
            this.goldenPigeon.position.x += delta * 5.8;
            this.goldenPigeon.position.y = 5.2 + Math.sin(time * 4.5) * 0.55;

            if (this.goldenPigeon.userData.aura) {
                this.goldenPigeon.userData.aura.rotation.y += delta * 1.4;
                this.goldenPigeon.userData.aura.rotation.x += delta * 0.7;
            }
            if (this.goldenPigeon.userData.wingL && this.goldenPigeon.userData.wingR) {
                const gFlap = Math.sin(time * 16) * 0.45;
                this.goldenPigeon.userData.wingL.rotation.z = gFlap;
                this.goldenPigeon.userData.wingR.rotation.z = -gFlap;
            }

            this.goldenTrailTimer += delta;
            if (this.goldenTrailTimer >= 0.05) {
                this.goldenTrailTimer = 0;
                const sMat = new THREE.MeshBasicMaterial({
                    color: Math.random() > 0.35 ? 0xffd700 : 0xfff8b0,
                    transparent: true,
                    opacity: 0.95,
                    blending: THREE.AdditiveBlending
                });
                const spark = new THREE.Mesh(this._sharedSparkGeo, sMat);
                spark.position.copy(this.goldenPigeon.position);
                spark.position.x -= 0.4;
                spark.position.y += (Math.random() - 0.5) * 0.6;
                spark.position.z += (Math.random() - 0.5) * 0.6;
                spark.userData = {
                    velocity: new THREE.Vector3(-1.2 + (Math.random() - 0.5), (Math.random() - 0.5) * 1.2, (Math.random() - 0.5)),
                    life: 0.7,
                    maxLife: 0.7,
                    isGoldSpark: true,
                    sharedGeo: true
                };
                this.scene.add(spark);
                this.particles.push(spark);
            }

            if (this.goldenPigeon.position.x > 16) {
                this.despawnGoldenPigeon();
            }
        }

        // Update squad pigeons
        let fireTexUpdated = false;
        const nowMs = Date.now();
        for (let i = 0; i < this.pigeonGroups.length; i++) {
            const pg = this.pigeonGroups[i];
            const ud = pg.userData || {};

            if (ud.isAbducted) continue;

            // Mini Baby Growth (5 minutes = 300,000 ms)
            if (ud.birthTime > 0) {
                const elapsed = nowMs - ud.birthTime;
                const growthDuration = 300000;
                if (elapsed < growthDuration) {
                    const s = 0.42 + 0.58 * Math.max(0, elapsed / growthDuration);
                    pg.scale.setScalar(s);
                } else {
                    pg.scale.setScalar(1);
                    ud.birthTime = 0;
                    if (typeof GAME_STATE !== 'undefined' && GAME_STATE.equippedBirthTimes && ud.slotIndex !== undefined) {
                        GAME_STATE.equippedBirthTimes[ud.slotIndex] = 0;
                    }
                }
            }

            const phase = ud.phase || pg.position.x;
            const isShadowDragon = (ud.type === 'shadow_dragon' || ud.isShadowDragon);
            const isIceDragon = (ud.type === 'ice_dragon' || ud.isIceDragon);
            const isFrostDragon = (ud.type === 'e_frost_dragon' || ud.isFrostDragon);
            const isLavaDragon = (ud.type === 'e_lava_dragon' || ud.isLavaDragon);
            const isRiverGod = (ud.type === 'e_river_god' || ud.isRiverGod);
            const isRainbowDragon = (ud.type === 'e_rainbow_dragon' || ud.isRainbowDragon);
            const isZeus = (ud.type === 'e_zeus' || ud.isZeus);
            const isLightningPigeon = (ud.type === 'e_lightning' || ud.isLightningPigeon);
            const isLaserPigeon = (ud.type === 'e_laser' || ud.isLaserPigeon);
            const isTheCat = (ud.type === 'e_the_cat' || ud.isTheCat);
            const isLevitating = (ud.isLevitating || ud.type === 'e_magic_pepper' || ud.type === 'e_magic_ozzy');
            const isSnowstorm = (ud.isSnowstorm || ud.type === 'e_snowstorm');
            const hasWaterDrops = (ud.hasWaterDrops || ud.type === 'e_water' || isRiverGod);
            const isPhoenix = (ud.type === 'ultimate_phoenix' || ud.isUltimatePhoenix);
            const isUltimate = !isShadowDragon && !isIceDragon && !isPhoenix && !isFrostDragon && !isLavaDragon && !isRiverGod && !isRainbowDragon && (ud.type === 'ultimate_dragon' || ud.isUltimateDragon || ud.isUltimate);
            const isDragon = isUltimate || isShadowDragon || isIceDragon || isFrostDragon || isLavaDragon || isRiverGod || isRainbowDragon;
            const isWorca = (ud.type === 'worca' || ud.isOrcaTail);

            // Rainbow Dragon: smoothly cycle HSL colors across rainbowMats every frame
            if (isRainbowDragon && ud.rainbowMats && ud.rainbowMats.length > 0) {
                const hue = (time * 0.25) % 1;
                for (let rm = 0; rm < ud.rainbowMats.length; rm++) {
                    const mat = ud.rainbowMats[rm];
                    if (!mat) continue;
                    if (mat.color) mat.color.setHSL(hue, 0.9, 0.55);
                    if (mat.emissive) mat.emissive.setHSL(hue, 0.9, 0.35);
                }
            }

            // Frost Dragon: snowflakes around it + periodic white-and-ice-blue 3D Ice Beam (~3.5s)
            if (isFrostDragon) {
                if (Math.random() < 0.42) {
                    this._spawnSnowflakeAround(pg, 2.5, 1);
                }
                ud.frostBeamTimer = (ud.frostBeamTimer !== undefined ? ud.frostBeamTimer : 3.5) - delta;
                if (ud.frostBeamTimer <= 0) {
                    ud.frostBeamTimer = 3.2 + Math.random() * 0.7;
                    this.spawnFrostBeam(pg, true);
                }
            }

            // Snowstorm Pigeon: continuously spawns delicate falling 3D snowflakes
            if (isSnowstorm) {
                if (Math.random() < 0.65) {
                    this._spawnSnowflakeAround(pg, 2.2, 1);
                }
            }

            // Tidal Water Pigeon & River God: continuously spawns glistening cyan-blue 3D water drops
            if (hasWaterDrops) {
                if (Math.random() < (isRiverGod ? 0.52 : 0.38)) {
                    this._spawnWaterDropAround(pg, 1);
                }
            }

            // Magic Pepper & Magic Ozzy: gentle rising magic sparkles
            if (isLevitating && Math.random() < 0.26) {
                this._spawnMagicSparkleAround(pg);
            }

            // Zeus Pigeon: periodic crackling white-cyan 3D Lightning Bolt (~3.5s)
            if (isZeus) {
                ud.zeusBoltTimer = (ud.zeusBoltTimer !== undefined ? ud.zeusBoltTimer : 3.5) - delta;
                if (ud.zeusBoltTimer <= 0) {
                    ud.zeusBoltTimer = 3.2 + Math.random() * 0.7;
                    this.spawnZeusBolt(pg, true);
                }
            }

            // Lightning Pigeon: periodic crackling mini 3D lightning bolts arcing around its body (~2.5s)
            if (isLightningPigeon) {
                ud.miniBoltTimer = (ud.miniBoltTimer !== undefined ? ud.miniBoltTimer : 2.5) - delta;
                if (ud.miniBoltTimer <= 0) {
                    ud.miniBoltTimer = 2.2 + Math.random() * 0.6;
                    this.spawnMiniLightningArcs(pg);
                }
            }

            // Laser Pigeon: periodic twin red/cyan 3D eye laser beams (~2.5s)
            if (isLaserPigeon) {
                ud.laserTimer = (ud.laserTimer !== undefined ? ud.laserTimer : 2.5) - delta;
                if (ud.laserTimer <= 0) {
                    ud.laserTimer = 2.2 + Math.random() * 0.6;
                    this.spawnLaserEyes(pg, true);
                }
            }

            // The Cat: paw swipe animation on mine hits + every 20s hiss at another equipped pigeon
            if (isTheCat) {
                if (ud.pawSwipeTimer > 0) {
                    ud.pawSwipeTimer = Math.max(0, ud.pawSwipeTimer - delta);
                    const sp = Math.sin((ud.pawSwipeTimer / 0.38) * Math.PI);
                    if (ud.pawL) ud.pawL.rotation.x = -sp * 1.15;
                    if (ud.pawR) ud.pawR.rotation.x = -sp * 0.95;
                } else {
                    if (ud.pawL) ud.pawL.rotation.x += (0 - ud.pawL.rotation.x) * Math.min(1, delta * 12);
                    if (ud.pawR) ud.pawR.rotation.x += (0 - ud.pawR.rotation.x) * Math.min(1, delta * 12);
                }

                if (ud.hissState) {
                    ud.hissState.timer += delta;
                    if (ud.hissState.timer >= 1.8) {
                        ud.hissState = null;
                        ud.hissTimer = 20.0;
                    }
                } else {
                    ud.hissTimer = (ud.hissTimer !== undefined ? ud.hissTimer : 20.0) - delta;
                    if (ud.hissTimer <= 0) {
                        ud.hissTimer = 20.0;
                        const others = [];
                        for (let oi = 0; oi < this.pigeonGroups.length; oi++) {
                            const cand = this.pigeonGroups[oi];
                            if (cand && cand !== pg && cand.visible && !(cand.userData && cand.userData.isAbducted)) {
                                others.push(cand);
                            }
                        }
                        if (others.length > 0) {
                            const targetP = others[Math.floor(Math.random() * others.length)];
                            const targetYaw = Math.atan2(targetP.position.x - pg.position.x, targetP.position.z - pg.position.z);
                            ud.hissState = { timer: 0, targetYaw: targetYaw };
                            if (typeof sfx !== 'undefined' && sfx && typeof sfx.playCatHiss === 'function') {
                                sfx.playCatHiss();
                            }
                            if (this.camera && typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
                                this._tmpVec.copy(pg.position);
                                this._tmpVec.y += 1.35;
                                this._tmpVec.project(this.camera);
                                const sx = (this._tmpVec.x * 0.5 + 0.5) * (window.innerWidth || 800);
                                const sy = (-this._tmpVec.y * 0.5 + 0.5) * (window.innerHeight || 600);
                                ui.showFloatingText(sx, sy, '😾 HSSS!!', true, false);
                            }
                        }
                    }
                }
            }

            // Lava Dragon & River God: every 10s soar up and execute a full 360° 3D loop around the mine rock (~3.2s)
            let isLooping = false;
            if (isLavaDragon || isRiverGod) {
                if (ud.loopActive) {
                    isLooping = true;
                    ud.loopProgress += delta / 3.2;
                    if (ud.loopProgress >= 1.0) {
                        ud.loopActive = false;
                        ud.loopProgress = 0;
                        ud.loopTimer = 10.0;
                        isLooping = false;
                    } else {
                        const p = ud.loopProgress;
                        const smoothEnv = Math.sin(p * Math.PI);
                        const mineCX = 0;
                        const mineCZ = -2.5;
                        const hX = ud.homeX !== undefined ? ud.homeX : 0;
                        const hZ = ud.homeZ !== undefined ? ud.homeZ : 1.5;
                        const homeRadius = Math.hypot(hX - mineCX, hZ - mineCZ) || 3.85;
                        const startAngle = Math.atan2(hX - mineCX, hZ - mineCZ);

                        // Full 360° smooth sweep starting and ending right above home angle
                        const easeP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                        const loopAngle = startAngle + easeP * Math.PI * 2;
                        const radius = homeRadius + (3.4 - homeRadius) * smoothEnv;

                        const nextX = mineCX + Math.sin(loopAngle) * radius;
                        const nextZ = mineCZ + Math.cos(loopAngle) * radius;
                        const nextY = (ud.initialY || 0) + smoothEnv * (2.6 + Math.sin(p * Math.PI * 3) * 0.35);

                        const vx = nextX - pg.position.x;
                        const vz = nextZ - pg.position.z;
                        if (vx * vx + vz * vz > 0.00001) {
                            pg.rotation.y = Math.atan2(vx, vz);
                        }
                        pg.position.set(nextX, nextY, nextZ);
                        pg.rotation.z = -0.24 * smoothEnv;

                        // Leave lava embers or swirling water drops along the 360° loop!
                        if (isLavaDragon && Math.random() < 0.72) {
                            const lavaCols = [0xfff3a0, 0xff7b00, 0xff2200];
                            const eMat = new THREE.MeshBasicMaterial({
                                color: lavaCols[Math.floor(Math.random() * lavaCols.length)],
                                transparent: true,
                                opacity: 0.92,
                                blending: THREE.AdditiveBlending,
                                depthWrite: false
                            });
                            const em = new THREE.Mesh(this._sharedEmberGeo, eMat);
                            em.position.set(
                                nextX + (Math.random() - 0.5) * 0.7,
                                nextY + 0.3 + (Math.random() - 0.5) * 0.5,
                                nextZ + (Math.random() - 0.5) * 0.7
                            );
                            em.userData = {
                                velocity: new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.7 + Math.random() * 1.2, (Math.random() - 0.5) * 1.1),
                                life: 0.75,
                                maxLife: 0.75,
                                isFireP: true,
                                sharedGeo: true
                            };
                            this.scene.add(em);
                            this.particles.push(em);
                        } else if (isRiverGod && Math.random() < 0.75) {
                            this._spawnWaterDropAround(pg, 2);
                        }
                    }
                } else {
                    ud.loopTimer = (ud.loopTimer !== undefined ? ud.loopTimer : 10.0) - delta;
                    if (ud.loopTimer <= 0) {
                        ud.loopActive = true;
                        ud.loopProgress = 0;
                    }
                }
            }

            // Ice Dragon: continuous delicate white & icy-cyan 3D snowflakes swirling around it + periodic Frost Breath
            if (isIceDragon) {
                for (let l = 0; l < 2; l++) {
                    if (Math.random() < 0.45) {
                        const snowColors = [0xffffff, 0xe0f2fe, 0x7dd3fc, 0x67e8f9];
                        const sMat = new THREE.MeshBasicMaterial({
                            color: snowColors[Math.floor(Math.random() * snowColors.length)],
                            transparent: true,
                            opacity: 0.90,
                            side: THREE.DoubleSide,
                            depthWrite: false
                        });
                        const flake = new THREE.Mesh(this._sharedSnowGeo, sMat);
                        const flakeScale = 0.7 + Math.random() * 0.9;
                        flake.scale.setScalar(flakeScale);
                        flake.position.set(
                            pg.position.x + (Math.random() - 0.5) * 2.6,
                            pg.position.y + 1.4 + Math.random() * 1.9,
                            pg.position.z + (Math.random() - 0.5) * 2.6
                        );
                        flake.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                        flake.userData = {
                            velocity: new THREE.Vector3(
                                (Math.random() - 0.5) * 0.35,
                                -(0.55 + Math.random() * 0.65),
                                (Math.random() - 0.5) * 0.35
                            ),
                            life: 2.2 + Math.random() * 1.2,
                            maxLife: 3.4,
                            isSnowflake: true,
                            swirlPhase: Math.random() * Math.PI * 2,
                            swirlAmp: 0.4 + Math.random() * 0.5,
                            rotSpeed: new THREE.Vector3(
                                (Math.random() - 0.5) * 3.5,
                                (Math.random() - 0.5) * 3.5,
                                (Math.random() - 0.5) * 3.5
                            ),
                            sharedGeo: true
                        };
                        this.scene.add(flake);
                        this.particles.push(flake);
                    }
                }

                // Periodic Frost Breath every 4-6 seconds
                ud.fireBreathTimer = (ud.fireBreathTimer !== undefined ? ud.fireBreathTimer : 4.5) - delta;
                if (ud.fireBreathTimer <= 0) {
                    ud.fireBreathTimer = 4.0 + Math.random() * 2.0;
                    this.spawnIceBreath(pg, true);
                }
            }

            // Shadow Dragon gentle rising violet & cyan starlight shadow-wisps
            if (isShadowDragon) {
                for (let l = 0; l < 2; l++) {
                    if (Math.random() < 0.34) {
                        const shadowColors = [0x4c1d95, 0xc084fc, 0x38bdf8, 0x6d28d9];
                        const isSpark = Math.random() < 0.4;
                        const pMat = new THREE.MeshBasicMaterial({
                            color: shadowColors[Math.floor(Math.random() * shadowColors.length)],
                            transparent: true,
                            opacity: 0.85,
                            blending: THREE.AdditiveBlending,
                            depthWrite: false
                        });
                        const p = new THREE.Mesh(isSpark ? this._sharedSparkGeo : this._sharedEmberGeo, pMat);
                        p.position.set(
                            pg.position.x + (Math.random() - 0.5) * 1.55,
                            pg.position.y + 0.3 + Math.random() * 1.45,
                            pg.position.z + (Math.random() - 0.5) * 1.55
                        );
                        p.userData = {
                            velocity: new THREE.Vector3((Math.random() - 0.5) * 0.75, Math.random() * 1.9 + 0.9, (Math.random() - 0.5) * 0.75),
                            life: 0.78,
                            maxLife: 0.78,
                            isFireP: true,
                            sharedGeo: true
                        };
                        this.scene.add(p);
                        this.particles.push(p);
                    }
                }

                // Periodic shadow-starlight breath every 4-6 seconds
                ud.fireBreathTimer = (ud.fireBreathTimer !== undefined ? ud.fireBreathTimer : 4.5) - delta;
                if (ud.fireBreathTimer <= 0) {
                    ud.fireBreathTimer = 4.0 + Math.random() * 2.0;
                    this.spawnShadowBreath(pg, true);
                }
            }

            // Ultimate Phoenix: animate crossed rotating solar heart rings
            if (isPhoenix && ud.phoenixRings && ud.phoenixRings.length > 0) {
                for (let pr = 0; pr < ud.phoenixRings.length; pr++) {
                    const ring = ud.phoenixRings[pr];
                    if (!ring) continue;
                    const dir = (pr % 2 === 0) ? 1 : -1;
                    ring.rotation.z += delta * 2.4 * dir;
                    ring.rotation.x += delta * 0.95 * dir;
                    ring.rotation.y += delta * 1.35 * -dir;
                }
            }

            // Fire / Godly / Ultimate Dragon / Ultimate Phoenix ember & solar flame aura
            if (!isShadowDragon && !isIceDragon && (ud.isFire || isUltimate || isPhoenix)) {
                if (!fireTexUpdated && typeof texGen !== 'undefined' && texGen && typeof texGen.updateFireTexture === 'function') {
                    texGen.updateFireTexture();
                    fireTexUpdated = true;
                }
                const loops = isPhoenix ? 4 : (isUltimate ? 2 : (ud.isGodly ? 3 : 1));
                const spread = isPhoenix ? 2.4 : (isUltimate ? 1.5 : (ud.isGodly ? 1.4 : 0.8));
                for (let l = 0; l < loops; l++) {
                    if (Math.random() < (isPhoenix ? 0.52 : (isUltimate ? 0.35 : 0.28))) {
                        const colors = isPhoenix ? [0xffffff, 0xfff3a0, 0xfacc15, 0xff7b00, 0xff2200] : [0xff2200, 0xff8800, 0xffee33];
                        const isGoldenSpark = isPhoenix && (Math.random() < 0.45);
                        const pMat = new THREE.MeshBasicMaterial({
                            color: colors[Math.floor(Math.random() * colors.length)],
                            transparent: true,
                            opacity: 0.92,
                            blending: THREE.AdditiveBlending,
                            depthWrite: false
                        });
                        const p = new THREE.Mesh(isGoldenSpark ? this._sharedSparkGeo : this._sharedEmberGeo, pMat);
                        p.position.set(
                            pg.position.x + (Math.random() - 0.5) * spread,
                            pg.position.y + (isPhoenix ? 0.72 : 0.3) + Math.random() * (isPhoenix ? 2.1 : (isUltimate ? 1.4 : 0.9)),
                            pg.position.z + (Math.random() - 0.5) * spread
                        );
                        p.userData = {
                            velocity: new THREE.Vector3((Math.random() - 0.5) * 1.15, Math.random() * (isPhoenix ? 3.0 : 2.2) + 1.15, (Math.random() - 0.5) * 1.15),
                            life: isPhoenix ? 0.86 : 0.65,
                            maxLife: isPhoenix ? 0.86 : 0.65,
                            isFireP: true,
                            sharedGeo: true
                        };
                        this.scene.add(p);
                        this.particles.push(p);
                    }
                }
            }

            // Periodic roaring fire breath for Ultimate Dragon (~4-6 seconds)
            if (isUltimate) {
                ud.fireBreathTimer = (ud.fireBreathTimer !== undefined ? ud.fireBreathTimer : 4.5) - delta;
                if (ud.fireBreathTimer <= 0) {
                    ud.fireBreathTimer = 4.0 + Math.random() * 2.2;
                    this.spawnFireBreath(pg, true);
                }
            }

            // Jump & flip interaction physics
            const baseY = isLevitating
                ? (0.72 + Math.sin(time * 2.6 + phase) * 0.22)
                : (ud.initialY || 0);
            const isJumping = !isLooping && (ud.jumpVelocity > 0 || (!isLevitating && pg.position.y > baseY + 0.005));
            if (isLooping) {
                // Position/height already controlled by the 360° soaring loop
            } else if (isJumping) {
                pg.position.y += ud.jumpVelocity * delta;
                ud.jumpVelocity -= 15 * delta;
                if (pg.position.y <= baseY) {
                    pg.position.y = baseY;
                    ud.jumpVelocity = 0;
                    ud.rotationSpeed = 0;
                    pg.rotation.z = 0;
                } else if (ud.rotationSpeed > 0) {
                    pg.rotation.z += ud.rotationSpeed * delta;
                }
            } else if (isLevitating) {
                pg.position.y = baseY;
            } else if (!this.isAnimatingMine) {
                // Idle bobbing / breathing / phoenix soaring hover
                if (isPhoenix) {
                    pg.position.y = baseY + Math.sin(time * 2.2 + phase) * 0.18;
                } else if (isDragon) {
                    pg.position.y = baseY + Math.sin(time * 2.2 + phase) * 0.045;
                } else if (isWorca) {
                    pg.position.y = baseY + Math.sin(time * 2.8 + phase) * 0.08;
                    pg.rotation.x = Math.sin(time * 2.8 + phase - 0.5) * 0.06;
                } else {
                    pg.position.y = baseY + Math.sin(time * 2.4 + phase) * 0.05;
                }
            }

            // Tail animations
            if (ud.tail) {
                const tailUd = ud.tail.userData || {};
                if (isPhoenix) {
                    ud.tail.rotation.x = Math.sin(time * 3.0 + phase) * 0.14;
                    ud.tail.rotation.y = Math.sin(time * 2.2 + phase) * 0.16;
                } else if (ud.isDragonTail || tailUd.isDragonTail || isDragon) {
                    // Sinuous side-to-side dragon tail sway
                    ud.tail.rotation.y = Math.sin(time * 3.4 + phase) * 0.28;
                    ud.tail.rotation.x = Math.sin(time * 1.7 + phase) * 0.06;
                } else if (ud.isOrcaTail || tailUd.isOrcaTail || isWorca) {
                    // Realistic smooth vertical swimming undulation of horizontal orca flukes
                    ud.tail.rotation.x = Math.sin(time * 4.2 + phase) * 0.26;
                } else if (!this.isAnimatingMine) {
                    ud.tail.rotation.z = Math.sin(time * 10 + phase) * 0.22;
                }
            }

            // Cape flutter
            if (ud.cape) {
                ud.cape.rotation.x = (Math.PI / 6) + Math.sin(time * 3.5 + phase) * 0.1;
            }

            // Wing animations (Ultimate Phoenix, Ultimate Dragon, Shadow Dragon, Ice Dragon, Dragon, Angel, Normal)
            if (ud.wingL && ud.wingR) {
                const wLUd = ud.wingL.userData || {};
                const flapBoost = isJumping ? 2.4 : 1.0;

                if (ud.isPhoenixWing || wLUd.isPhoenixWing || isPhoenix) {
                    // Big majestic UP-AND-DOWN phoenix wing flaps
                    ud.wingL.rotation.z = 0.1 + Math.sin(time * 4.2 + phase) * 0.65;
                    ud.wingR.rotation.z = -0.1 - Math.sin(time * 4.2 + phase) * 0.65;
                } else if (ud.isUltimateWing || wLUd.isUltimateWing || isDragon) {
                    // Powerful sweeping dragon wing flaps
                    const sweep = Math.sin(time * 4.4 * flapBoost + phase);
                    ud.wingL.rotation.z = 0.22 + sweep * 0.36;
                    ud.wingR.rotation.z = -0.22 - sweep * 0.36;
                    ud.wingL.rotation.y = -0.18 + Math.cos(time * 4.4 * flapBoost + phase) * 0.14;
                    ud.wingR.rotation.y = 0.18 - Math.cos(time * 4.4 * flapBoost + phase) * 0.14;
                } else if (ud.isDragonWing || wLUd.isDragonWing) {
                    const flap = Math.sin(time * 7.5 * flapBoost + phase) * 0.22;
                    ud.wingL.rotation.y = -Math.PI / 6 + flap;
                    ud.wingR.rotation.y = Math.PI / 6 - flap;
                } else if (ud.isAngelWing || wLUd.isAngelWing) {
                    const flap = Math.sin(time * 5.2 * flapBoost + phase) * 0.24;
                    ud.wingL.rotation.z = 0.12 + flap;
                    ud.wingR.rotation.z = -0.12 - flap;
                } else if (!this.isAnimatingMine || isJumping) {
                    const flap = Math.sin(time * 9.5 * flapBoost + phase) * 0.16 * flapBoost;
                    ud.wingL.rotation.z = flap;
                    ud.wingR.rotation.z = -flap;
                }
            }

            // Mining strike lunge along each pigeon's facing vector toward the mine
            const homeX = ud.homeX !== undefined ? ud.homeX : pg.position.x;
            const homeZ = ud.homeZ !== undefined ? ud.homeZ : pg.position.z;
            const homeRotY = ud.homeRotY !== undefined ? ud.homeRotY : pg.rotation.y;

            if (isLooping) {
                // Flying smoothly around the 360° loop
            } else if (isTheCat && ud.hissState) {
                // Turn to face target pigeon and arch/lunge slightly while hissing!
                const hs = ud.hissState;
                let diffY = hs.targetYaw - pg.rotation.y;
                while (diffY > Math.PI) diffY -= Math.PI * 2;
                while (diffY < -Math.PI) diffY += Math.PI * 2;
                pg.rotation.y += diffY * Math.min(1, delta * 12);

                const lungeArch = Math.sin(Math.min(1, hs.timer / 0.55) * Math.PI);
                pg.position.x = homeX + Math.sin(hs.targetYaw) * lungeArch * 0.28;
                pg.position.z = homeZ + Math.cos(hs.targetYaw) * lungeArch * 0.28;
                pg.rotation.x = -lungeArch * 0.18;
            } else if (this.isAnimatingMine) {
                if (this.mineAnimationProgress < Math.PI) {
                    const lunge = Math.sin(this.mineAnimationProgress);
                    const lungeDist = isDragon ? 0.32 : 0.48;
                    pg.rotation.x = lunge * (isDragon ? 0.22 : Math.PI / 6);
                    pg.position.x = homeX + Math.sin(homeRotY) * lunge * lungeDist;
                    pg.position.z = homeZ + Math.cos(homeRotY) * lunge * lungeDist;
                } else {
                    pg.rotation.x = 0;
                    pg.position.x = homeX;
                    pg.position.z = homeZ;
                }
            } else {
                if (!isWorca) pg.rotation.x += (0 - pg.rotation.x) * Math.min(1, delta * 12);
                if (!isJumping) pg.rotation.z += (0 - pg.rotation.z) * Math.min(1, delta * 10);
                let diffHomeY = homeRotY - pg.rotation.y;
                while (diffHomeY > Math.PI) diffHomeY -= Math.PI * 2;
                while (diffHomeY < -Math.PI) diffHomeY += Math.PI * 2;
                pg.rotation.y += diffHomeY * Math.min(1, delta * 10);
                pg.position.x += (homeX - pg.position.x) * Math.min(1, delta * 10);
                pg.position.z += (homeZ - pg.position.z) * Math.min(1, delta * 10);
            }
        }

        if (this.isAnimatingMine) {
            this.mineAnimationProgress += delta * 15;
            if (this.mineAnimationProgress >= Math.PI) {
                this.isAnimatingMine = false;
            }
        }

        // Combo timeout reset
        const now = Date.now();
        if (GAME_STATE.combo > 0 && now - GAME_STATE.lastClickTime > 1500) {
            GAME_STATE.combo = 0;
            const cd = document.getElementById('combo-display');
            if (cd) {
                cd.style.opacity = 0;
                cd.className = '';
            }
        }

        // Auto-miner & Bread Factory tick
        if (!(typeof isSpinning !== 'undefined' && isSpinning) && (GAME_STATE.autoSpeed > 0 || GAME_STATE.factoryLevel > 0)) {
            this.autoTimer += delta;
            if (this.autoTimer >= 1.0) {
                this.autoTimer = 0;
                if (GAME_STATE.autoSpeed > 0) {
                    const mult = (typeof game !== 'undefined' && game.getPigeonMultiplier) ? game.getPigeonMultiplier() : 1;
                    const amt = GAME_STATE.autoSpeed * MINES[GAME_STATE.currentMine || 0].multiplier * mult;
                    GAME_STATE.diamonds += amt;
                    this.triggerMineAnimation(false);
                    const hint = document.getElementById('mine-hint');
                    if (hint && hint.style.display === 'none' && typeof ui !== 'undefined' && ui.showFloatingText) {
                        ui.showFloatingText(window.innerWidth / 2, window.innerHeight / 2 + 50, '+' + ui.formatNumber(amt) + ' 💎');
                    }
                }
                if (GAME_STATE.factoryLevel > 0) {
                    const breadGen = GAME_STATE.factoryLevel * 15;
                    GAME_STATE.bread += breadGen;
                    if (typeof ui !== 'undefined' && ui.showFloatingText) {
                        ui.showFloatingText(window.innerWidth / 2 - 100, 100, '+' + ui.formatNumber(breadGen) + ' 🍞', false, true);
                    }
                }
                if (typeof ui !== 'undefined' && ui.updateStats) ui.updateStats();
                if (typeof game !== 'undefined' && game.checkGoldenSpawn) game.checkGoldenSpawn();
            }
        }

        // 3D Scary Black Figure & Oma Chi update + Pitch-Black Fog World Transformation blend
        const targetDarkBlend = (this.darkFigureActive || !!this.omaChiState) ? 1 : 0;
        this.darkWorldBlend += (targetDarkBlend - this.darkWorldBlend) * Math.min(1, delta * 2.4);
        if (!this.darkFigureActive && !this.omaChiState && this.darkWorldBlend < 0.002) {
            this.darkWorldBlend = 0;
        }

        // 3D Oma Chi Hi Spider Stalker & Chase animation loop
        if (this.omaChiState && this.omaChiMesh) {
            const st = this.omaChiState;
            const mesh = this.omaChiMesh;
            const ud = mesh.userData || {};
            st.timer += delta;

            // Always face the camera horizontally
            if (this.camera) {
                mesh.rotation.y = Math.atan2(
                    this.camera.position.x - mesh.position.x,
                    this.camera.position.z - mesh.position.z
                );
            }

            if (st.timer < 2.2) {
                // Phase 1: 'stand' (0s - 2.2s) - stands eerily in the corner with subtle creepy head/body twitching
                st.phase = 'stand';
                const twitch = (Math.sin(time * 27) > 0.84) ? (Math.sin(time * 63) * 0.24) : 0;
                mesh.rotation.z = Math.sin(time * 3.2) * 0.03 + twitch * 0.35;
                mesh.position.y = Math.sin(time * 2.1) * 0.03;
                if (ud.head) {
                    ud.head.rotation.z = Math.sin(time * 4.5) * 0.08 + twitch;
                    ud.head.rotation.y = Math.sin(time * 19) * 0.04;
                }
                if (ud.armL) ud.armL.rotation.x = Math.sin(time * 5.2) * 0.08;
                if (ud.armR) ud.armR.rotation.x = -Math.sin(time * 5.2) * 0.08;
            } else if (st.timer < 3.3) {
                // Phase 2: 'grow_legs' (2.2s - 3.3s) - 8 spider legs burst out and lift her upward
                if (st.phase === 'stand') {
                    st.phase = 'grow_legs';
                    if (ud.spiderLegGroup) {
                        ud.spiderLegGroup.visible = true;
                    }
                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.playSpiderGrow === 'function') {
                        sfx.playSpiderGrow();
                    }
                    this.shakeIntensity = Math.max(this.shakeIntensity, 0.75);
                }

                const p = Math.min(1, (st.timer - 2.2) / 1.1);
                const easeOut = 1 - Math.pow(1 - p, 3);
                const legScale = 0.01 + 0.99 * easeOut;

                if (ud.spiderLegGroup) {
                    ud.spiderLegGroup.scale.setScalar(legScale);
                }
                mesh.position.y = 0.75 * easeOut;
                mesh.rotation.z = Math.sin(time * 26) * 0.07;

                if (ud.head) {
                    ud.head.rotation.z = Math.sin(time * 22) * 0.14;
                    ud.head.rotation.x = -0.10 * easeOut;
                }
                if (ud.armL) ud.armL.rotation.z = 0.45 * easeOut + Math.sin(time * 16) * 0.12;
                if (ud.armR) ud.armR.rotation.z = -0.45 * easeOut - Math.sin(time * 16) * 0.12;

                if (ud.spiderLegs && ud.spiderLegs.length > 0) {
                    for (let i = 0; i < ud.spiderLegs.length; i++) {
                        const leg = ud.spiderLegs[i];
                        const phaseOff = leg.idx * 0.9 + (leg.side > 0 ? 0 : Math.PI);
                        leg.pivot.rotation.z = leg.side * (0.28 * (1 - p) + Math.sin(time * 14 + phaseOff) * 0.18);
                        leg.pivot.rotation.y = (leg.baseRotY || 0) + Math.cos(time * 12 + phaseOff) * 0.14;
                    }
                }
                this.shakeIntensity = Math.max(this.shakeIntensity, 0.45 + p * 0.35);
            } else if (st.timer < 4.15) {
                // Phase 3: 'charge' (3.3s - 4.15s) - brutally fast exponential spider lunge into the camera lens!
                if (st.phase !== 'charge') {
                    st.phase = 'charge';
                    st.skitterTimer = 0.16; // Trigger immediate skitter burst
                    if (ud.spiderLegGroup) {
                        ud.spiderLegGroup.visible = true;
                        ud.spiderLegGroup.scale.setScalar(1.0);
                    }
                }

                const p = Math.min(1, (st.timer - 3.3) / 0.85);
                const ease = p * p;

                if (this.camera) {
                    mesh.position.x = st.startPos.x + (this.camera.position.x - st.startPos.x) * ease;
                    mesh.position.z = st.startPos.z + (this.camera.position.z - st.startPos.z) * ease;
                    const targetY = Math.max(0.75, this.camera.position.y - 2.35);
                    mesh.position.y = 0.75 + (targetY - 0.75) * ease + Math.abs(Math.sin(time * 34)) * 0.14;
                }

                mesh.rotation.z = Math.sin(time * 38) * 0.12;
                if (ud.head) {
                    ud.head.rotation.z = Math.sin(time * 42) * 0.16;
                }

                if (ud.spiderLegs && ud.spiderLegs.length > 0) {
                    for (let i = 0; i < ud.spiderLegs.length; i++) {
                        const leg = ud.spiderLegs[i];
                        const alt = ((leg.idx + (leg.side > 0 ? 0 : 1)) % 2 === 0) ? 1 : -1;
                        const wave = Math.sin(time * 42 + leg.idx * 1.15) * alt;
                        const cosWave = Math.cos(time * 42 + leg.idx * 1.15) * alt;
                        leg.pivot.rotation.z = leg.side * (0.18 + wave * 0.52);
                        leg.pivot.rotation.y = (leg.baseRotY || 0) + cosWave * 0.42;
                    }
                }

                st.skitterTimer += delta;
                if (st.skitterTimer >= 0.16) {
                    st.skitterTimer -= 0.16;
                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.playSpiderSkitter === 'function') {
                        sfx.playSpiderSkitter();
                    }
                }

                this.shakeIntensity = Math.max(this.shakeIntensity, 0.8 + p * 1.0);
            } else {
                // At >= 4.15s: Cleanup & trigger Oma Chi Jumpscare!
                this.scene.remove(mesh);
                this.disposeHierarchy(mesh);
                this.omaChiMesh = null;
                this.omaChiState = null;

                if (!this.darkFigureActive) {
                    const vig = document.getElementById('horror-vignette');
                    if (vig) vig.classList.remove('active');
                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.setMusicMood === 'function') {
                        sfx.setMusicMood('happy');
                    }
                }
                if (typeof ui !== 'undefined' && typeof ui.triggerOmaChiJumpscare === 'function') {
                    ui.triggerOmaChiJumpscare();
                }
            }
        }

        if (this.darkFigureActive) {
            if (now >= this.darkFigureEndTime) {
                this.stopDarkFigure3D(true);
            } else {
                if (now >= this.darkFigureNextTeleport) {
                    this.teleportDarkFigure3D(false);
                }
                if (this.darkFigure3D && this.camera) {
                    const dx = this.camera.position.x - this.darkFigure3D.position.x;
                    const dz = this.camera.position.z - this.darkFigure3D.position.z;
                    const dist = Math.hypot(dx, dz);

                    // Subtle slow creeping drift toward the camera/arena center even between teleports
                    if (dist > 2.6) {
                        const creepStep = 0.12 * delta;
                        this.darkFigure3D.position.x += (dx / dist) * creepStep;
                        this.darkFigure3D.position.z += (dz / dist) * creepStep;
                    }

                    // Always staring directly at the camera
                    this.darkFigure3D.rotation.y = Math.atan2(dx, dz);
                    this.darkFigure3D.position.y = Math.sin(time * 1.4) * 0.03;

                    // Subtle uncanny head tilt, orbiting red light orbs & pale-bone eye glint flicker
                    if (this.darkFigure3D.userData) {
                        if (this.darkFigure3D.userData.redOrbRing) {
                            this.darkFigure3D.userData.redOrbRing.rotation.y += delta * 1.8;
                        }
                        if (this.darkFigure3D.userData.head) {
                            this.darkFigure3D.userData.head.rotation.z = Math.sin(time * 0.9) * 0.055;
                        }
                        if (this.darkFigure3D.userData.eyeGlints) {
                            const glints = this.darkFigure3D.userData.eyeGlints;
                            const glintIntensity = 1.65 + Math.sin(time * 4.2) * 0.35;
                            for (let g = 0; g < glints.length; g++) {
                                if (glints[g] && glints[g].material) {
                                    glints[g].material.emissiveIntensity = glintIntensity;
                                }
                            }
                        }
                    }

                    // Occasional dark smoky void wisps rising silently around the figure
                    if (Math.random() < 0.24) {
                        const wispColors = [0x020204, 0x09090d, 0x14141c, 0x1f222a];
                        const wMat = new THREE.MeshBasicMaterial({
                            color: wispColors[Math.floor(Math.random() * wispColors.length)],
                            transparent: true,
                            opacity: 0.72,
                            depthWrite: false
                        });
                        const wisp = new THREE.Mesh(this._sharedEmberGeo, wMat);
                        wisp.position.set(
                            this.darkFigure3D.position.x + (Math.random() - 0.5) * 1.1,
                            this.darkFigure3D.position.y + 0.3 + Math.random() * 2.4,
                            this.darkFigure3D.position.z + (Math.random() - 0.5) * 1.1
                        );
                        wisp.scale.setScalar(0.95 + Math.random() * 1.15);
                        wisp.userData = {
                            velocity: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.7 + Math.random() * 0.9, (Math.random() - 0.5) * 0.4),
                            life: 0.9,
                            maxLife: 0.9,
                            isFireP: true,
                            sharedGeo: true
                        };
                        this.scene.add(wisp);
                        this.particles.push(wisp);
                    }
                }
            }
        }

        // Colossal 3D Black Dragon Snatch Sequence update
        if (this.colossalDragon && this.colossalState) {
            const cs = this.colossalState;
            cs.timer += delta;

            const dUd = this.colossalDragon.userData || {};
            const flapSpeed = cs.phase === 'grab' ? 11.0 : 7.5;
            const flapVal = Math.sin(time * flapSpeed);
            if (dUd.wingL && dUd.wingR) {
                dUd.wingL.rotation.z = 0.22 + flapVal * 0.54;
                dUd.wingR.rotation.z = -0.22 - flapVal * 0.54;
                dUd.wingL.rotation.y = -0.14 + Math.cos(time * flapSpeed) * 0.16;
                dUd.wingR.rotation.y = 0.14 - Math.cos(time * flapSpeed) * 0.16;
            }
            if (dUd.tail) {
                dUd.tail.rotation.y = Math.sin(time * 4.8) * 0.26;
                dUd.tail.rotation.x = Math.sin(time * 2.4) * 0.08;
            }

            if (cs.phase === 'swoop_in') {
                const t = Math.min(1, cs.timer / 1.5);
                const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                this.colossalDragon.position.lerpVectors(cs.startPos, cs.targetPos, ease);
                this.colossalDragon.lookAt(cs.targetPos.x, cs.targetPos.y - 1.5, cs.targetPos.z);

                if (cs.timer >= 1.5) {
                    cs.phase = 'grab';
                    cs.timer = 0;
                    this.shakeIntensity = 2.4;

                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.playDragonSnatch === 'function') {
                        sfx.playDragonSnatch();
                    }

                    const pg = cs.targetPg;
                    if (pg) {
                        const idxInSquad = this.pigeonGroups.indexOf(pg);
                        if (idxInSquad !== -1) {
                            this.pigeonGroups.splice(idxInSquad, 1);
                        }
                        this.scene.remove(pg);
                        if (dUd.grabAnchor) {
                            pg.position.set(0, 0, 0);
                            pg.rotation.set(0, 0, 0);
                            dUd.grabAnchor.add(pg);
                            cs.grabbedMesh = pg;
                        }
                    }

                    if (cs.targetSlotIndex >= 0 && typeof game !== 'undefined' && typeof game.stealActivePigeon === 'function') {
                        game.stealActivePigeon(cs.targetSlotIndex);
                    }
                }
            } else if (cs.phase === 'grab') {
                this.colossalDragon.position.set(
                    cs.targetPos.x,
                    cs.targetPos.y + Math.sin(time * 18) * 0.12,
                    cs.targetPos.z
                );
                if (cs.grabbedMesh) {
                    cs.grabbedMesh.rotation.z = Math.sin(time * 26) * 0.25;
                }

                if (cs.timer >= 0.45) {
                    cs.phase = 'fly_away';
                    cs.timer = 0;
                    this.shakeIntensity = 1.5;
                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.playColossalDragonRoar === 'function') {
                        sfx.playColossalDragonRoar();
                    }
                }
            } else if (cs.phase === 'fly_away') {
                const t = Math.min(1, cs.timer / 2.6);
                const ease = t * t * (3 - 2 * t);
                this.colossalDragon.position.lerpVectors(cs.targetPos, cs.exitPos, ease);
                this.colossalDragon.lookAt(cs.exitPos);

                if (cs.grabbedMesh) {
                    cs.grabbedMesh.rotation.z = Math.sin(time * 22) * 0.30;
                }

                if (cs.timer >= 2.6) {
                    this.scene.remove(this.colossalDragon);
                    this.disposeHierarchy(this.colossalDragon);
                    this.colossalDragon = null;
                    this.colossalState = null;

                    if (typeof GAME_STATE !== 'undefined' && GAME_STATE.equipped) {
                        this.loadSquad(GAME_STATE.equipped);
                    }
                }
            }
        }

        // Active Dancing, SKY-POOPING & Exploding Niels animation loop
        if (this.activeNiels && this.activeNiels.length > 0) {
            for (let i = this.activeNiels.length - 1; i >= 0; i--) {
                const entry = this.activeNiels[i];
                const mesh = entry.mesh;
                if (!mesh) {
                    this.activeNiels.splice(i, 1);
                    continue;
                }

                entry.timer += delta;
                const t = entry.timer;
                const ud = mesh.userData || {};

                if (t < 2.0) {
                    // 0s - 2.0s: Wild goofy disco/spin dance!
                    mesh.position.x = entry.baseX + Math.sin(t * 9) * 0.18;
                    mesh.position.y = Math.abs(Math.sin(t * 11)) * 0.48;
                    mesh.position.z = entry.baseZ;
                    mesh.rotation.z = Math.sin(t * 14) * 0.26;
                    mesh.rotation.y = entry.baseRotY + t * 5.2 + Math.sin(t * 7) * 0.35;

                    if (ud.armL) {
                        ud.armL.rotation.z = 1.85 + Math.sin(t * 18) * 1.1;
                        ud.armL.rotation.x = Math.cos(t * 15) * 0.9;
                    }
                    if (ud.armR) {
                        ud.armR.rotation.z = -1.85 - Math.cos(t * 18) * 1.1;
                        ud.armR.rotation.x = Math.sin(t * 15) * 0.9;
                    }
                    if (ud.legL) {
                        ud.legL.rotation.x = Math.sin(t * 16) * 0.78;
                        ud.legL.rotation.z = Math.abs(Math.cos(t * 8)) * 0.24;
                    }
                    if (ud.legR) {
                        ud.legR.rotation.x = -Math.sin(t * 16) * 0.78;
                        ud.legR.rotation.z = -Math.abs(Math.sin(t * 8)) * 0.24;
                    }
                    if (ud.head) {
                        ud.head.rotation.z = Math.sin(t * 16) * 0.30;
                        ud.head.rotation.x = Math.sin(t * 20) * 0.20;
                    }
                } else if (t < 2.75) {
                    // 2.0s - 2.75s: Launches a rapid fountain of 7 glossy 3D poops STRAIGHT UP INTO THE SKY!
                    mesh.position.x = entry.baseX + Math.sin(t * 24) * 0.08;
                    mesh.position.y = Math.abs(Math.sin(t * 20)) * 0.16;
                    mesh.position.z = entry.baseZ;
                    mesh.rotation.y = entry.baseRotY + Math.sin(t * 16) * 0.25;
                    mesh.rotation.z = Math.sin(t * 22) * 0.14;

                    if (ud.armL) ud.armL.rotation.z = 2.6 + Math.sin(t * 32) * 0.35;
                    if (ud.armR) ud.armR.rotation.z = -2.6 - Math.sin(t * 32) * 0.35;
                    if (ud.head) ud.head.rotation.x = -0.35 + Math.sin(t * 28) * 0.18;

                    if (entry.poopCount < 7 && t >= entry.nextPoopTime) {
                        const isFirst = (entry.poopCount === 0);
                        entry.poopCount++;
                        entry.nextPoopTime += 0.1;
                        this._spawnSkyPoop(mesh, entry.clientX, entry.clientY, isFirst);
                    }
                } else if (t < 3.15) {
                    // 2.75s - 3.15s: Niels inflates to 1.65x shaking violently!
                    const swellProg = Math.min(1, (t - 2.75) / 0.4);
                    const s = 1.0 + swellProg * 0.65;
                    mesh.scale.setScalar(s);

                    const shakeAmp = 0.08 + swellProg * 0.22;
                    mesh.position.x = entry.baseX + (Math.random() - 0.5) * shakeAmp * 2;
                    mesh.position.y = Math.abs(Math.sin(t * 32)) * 0.18;
                    mesh.position.z = entry.baseZ + (Math.random() - 0.5) * shakeAmp * 2;
                    mesh.rotation.z = (Math.random() - 0.5) * 0.42;

                    if (ud.armL) ud.armL.rotation.z = 2.5 + Math.sin(t * 45) * 0.5;
                    if (ud.armR) ud.armR.rotation.z = -2.5 - Math.sin(t * 45) * 0.5;
                    if (ud.head) ud.head.rotation.z = Math.sin(t * 48) * 0.38;
                } else {
                    // At t >= 3.15s: KABOOM!! Huge 3D fireball explosion!
                    const ex = mesh.position.x;
                    const ey = mesh.position.y + 1.1;
                    const ez = mesh.position.z;

                    const fireColors = [0xfff3a0, 0xffae00, 0xff5500, 0xdc2626, 0x262626];
                    for (let k = 0; k < 34; k++) {
                        const isSmoke = (k >= 25);
                        const col = fireColors[isSmoke ? 4 : (k % 4)];
                        const pMat = new THREE.MeshBasicMaterial({
                            color: col,
                            transparent: true,
                            opacity: isSmoke ? 0.82 : 0.96,
                            blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
                            depthWrite: false
                        });
                        const geo = (k % 3 === 0) ? this._sharedEmberGeo : this._sharedFlameGeo;
                        const p = new THREE.Mesh(geo, pMat);
                        p.position.set(
                            ex + (Math.random() - 0.5) * 0.65,
                            ey + (Math.random() - 0.5) * 0.65,
                            ez + (Math.random() - 0.5) * 0.65
                        );
                        const theta = Math.random() * Math.PI * 2;
                        const phi = Math.random() * Math.PI;
                        const spd = (isSmoke ? 2.5 : 4.8) + Math.random() * 6.8;
                        const vel = new THREE.Vector3(
                            Math.sin(phi) * Math.cos(theta) * spd,
                            Math.abs(Math.cos(phi)) * spd + 2.0,
                            Math.sin(phi) * Math.sin(theta) * spd
                        );
                        const maxLife = 0.65 + Math.random() * 0.55;
                        p.scale.setScalar(isSmoke ? (1.1 + Math.random() * 0.9) : (0.95 + Math.random() * 1.15));
                        p.userData = {
                            velocity: vel,
                            life: maxLife,
                            maxLife: maxLife,
                            isFireBreath: !isSmoke,
                            isFireP: isSmoke,
                            isEmber: (k % 3 === 0),
                            sharedGeo: true
                        };
                        this.scene.add(p);
                        this.particles.push(p);
                    }

                    this.spawnCritShockwave(ex, ez, 0xff5500);

                    if (typeof sfx !== 'undefined' && sfx && typeof sfx.playExplosion === 'function') {
                        sfx.playExplosion();
                    }
                    if (typeof controller !== 'undefined' && controller && typeof controller.pulseEvent === 'function') {
                        controller.pulseEvent('explosion');
                    }
                    this.shakeIntensity = 1.75;
                    if (typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
                        ui.showFloatingText(entry.clientX, entry.clientY - 30, '💥 NIELS EXPLODED! 💥', true, false);
                    }

                    this.scene.remove(mesh);
                    this.disposeHierarchy(mesh);
                    this.activeNiels.splice(i, 1);
                }
            }
        }

        // Active Worm Sigeon Underground Abduction animation loop
        if (this.activeWormAbductions && this.activeWormAbductions.length > 0) {
            for (let i = this.activeWormAbductions.length - 1; i >= 0; i--) {
                const ab = this.activeWormAbductions[i];
                const pg = ab.targetPg;
                if (!pg || !pg.parent) {
                    if (ab.worm) {
                        this.scene.remove(ab.worm);
                        this.disposeHierarchy(ab.worm);
                    }
                    this.activeWormAbductions.splice(i, 1);
                    continue;
                }

                ab.timer += delta;
                ab.dirtTimer += delta;

                if (ab.phase === 'emerge') {
                    // Phase 0 (0.7s): Giant Sigeon Worm bursts straight up out of the dirt (y: -1.6 -> 0.1)
                    const p = Math.min(1, ab.timer / 0.7);
                    const easeOut = 1 - Math.pow(1 - p, 3);
                    if (ab.worm) {
                        ab.worm.position.y = -1.6 + (0.1 - (-1.6)) * easeOut;
                        ab.worm.rotation.z = Math.sin(time * 22) * 0.12;
                    }
                    if (ab.dirtTimer >= 0.12) {
                        ab.dirtTimer = 0;
                        this._spawnDirtBurst(ab.baseX, ab.baseZ + 0.2, 5);
                    }
                    if (ab.timer >= 0.7) {
                        ab.phase = 'drag_down';
                        ab.timer = 0;
                        ab.dirtTimer = 0;
                    }
                } else if (ab.phase === 'drag_down') {
                    // Phase 1 (1.4s): Worm coils alongside targetPg and drags BOTH straight DOWN UNDERGROUND (y -> -2.4)
                    const p = Math.min(1, ab.timer / 1.4);
                    const easeIn = p * p;
                    const dragY = ab.initialY + (-2.4 - ab.initialY) * easeIn;
                    pg.position.y = dragY;
                    pg.rotation.z = Math.sin(time * 24) * 0.22;
                    if (ab.worm) {
                        ab.worm.position.y = 0.1 + (-2.4 - 0.1) * easeIn;
                        ab.worm.position.x = ab.baseX + Math.sin(time * 12) * 0.18;
                        ab.worm.rotation.y = ab.wormBaseRotY + Math.sin(time * 10) * 0.35;
                    }
                    if (ab.dirtTimer >= 0.14) {
                        ab.dirtTimer = 0;
                        this._spawnDirtBurst(ab.baseX, ab.baseZ, 6);
                    }
                    if (ab.timer >= 1.4) {
                        ab.phase = 'underground';
                        ab.timer = 0;
                        pg.visible = false;
                        pg.rotation.z = 0;
                        if (ab.worm) {
                            this.scene.remove(ab.worm);
                            this.disposeHierarchy(ab.worm);
                            ab.worm = null;
                        }
                    }
                } else if (ab.phase === 'underground') {
                    // Phase 2 (4.5s): Stays hidden underground
                    if (ab.timer >= 4.5) {
                        ab.phase = 'return';
                        ab.timer = 0;
                        pg.visible = true;
                        pg.position.y = -1.5;
                        this._spawnDirtBurst(ab.baseX, ab.baseZ, 12);
                        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playJump === 'function') {
                            sfx.playJump();
                        }
                        if (typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
                            ui.showFloatingText(ab.clientX, ab.clientY - 24, '🐦 Escaped from underground!', false, false);
                        }
                    }
                } else if (ab.phase === 'return') {
                    // Phase 3 (0.6s): Pops back up out of the ground (y: -1.5 -> initialY)
                    const p = Math.min(1, ab.timer / 0.6);
                    const easeOut = 1 - Math.pow(1 - p, 3);
                    pg.position.y = -1.5 + (ab.initialY - (-1.5)) * easeOut + Math.sin(p * Math.PI) * 0.45;
                    if (ab.timer >= 0.6) {
                        pg.position.y = ab.initialY;
                        pg.rotation.z = 0;
                        if (pg.userData) pg.userData.isAbducted = false;
                        this.activeWormAbductions.splice(i, 1);
                    }
                }
            }
        }

        // Dynamic sky dome, fog color blending + Smoky Dark Horror Fog World Transformation
        const targetMineIdx = GAME_STATE.currentMine || 0;
        const targetMine = MINES[targetMineIdx] || MINES[0];
        if (this.scene && this.scene.background) {
            const cycle = (Math.sin(time * 0.06) + 1) * 0.5;
            this._tmpColorA.setHex(targetMine.skyTop);
            this._tmpColorB.setHex(targetMine.skyBottom);
            this.scene.background.lerpColors(this._tmpColorA, this._tmpColorB, cycle);

            if (this.darkWorldBlend > 0.005) {
                this.scene.background.lerp(this._horrorBgColor, this.darkWorldBlend);
            }
            if (this.scene.fog) {
                this.scene.fog.color.copy(this.scene.background);
                this.scene.fog.density = this._normalFogDensity + (0.026 - this._normalFogDensity) * this.darkWorldBlend;
            }
        }

        // Update procedural atmospheric sky dome smoothly
        if (this.skyDome && this.skyDome.material && this.skyDome.material.uniforms) {
            if (this.camera) {
                this.skyDome.position.copy(this.camera.position);
            }
            const u = this.skyDome.material.uniforms;
            u.uTime.value = time;

            const skyLerp = Math.min(1, delta * 3.5);
            this._tmpSkyTop.setHex(targetMine.skyTop);
            this._tmpSkyHorizon.setHex(targetMine.skyBottom);
            this._tmpSkyBottom.set(targetMine.groundBase || '#111827');
            this._tmpSunColor.copy(this._normalSunColor);

            // Bright twinkling stars in cosmic / dark / starlight / aether mines
            const topLum = this._tmpSkyTop.r * 0.299 + this._tmpSkyTop.g * 0.587 + this._tmpSkyTop.b * 0.114;
            let targetStars = (targetMineIdx === 5 || targetMineIdx === 9 || targetMineIdx === 11)
                ? 0.95
                : (topLum < 0.09 ? 0.72 : (topLum < 0.16 ? 0.42 : 0.18));

            if (this.darkWorldBlend > 0.005) {
                const hb = this.darkWorldBlend;
                this._tmpSkyTop.lerp(this._horrorSkyTopColor, hb);
                this._tmpSkyHorizon.lerp(this._horrorSkyHorizonColor, hb);
                this._tmpSkyBottom.lerp(this._horrorSkyBottomColor, hb);
                this._tmpSunColor.lerp(this._horrorSunColor, hb);
                targetStars *= (1 - hb * 0.85);
            }

            u.uTopColor.value.lerp(this._tmpSkyTop, skyLerp);
            u.uHorizonColor.value.lerp(this._tmpSkyHorizon, skyLerp);
            u.uBottomColor.value.lerp(this._tmpSkyBottom, skyLerp);
            u.uSunColor.value.lerp(this._tmpSunColor, skyLerp);
            u.uStarIntensity.value += (targetStars - u.uStarIntensity.value) * skyLerp;
        }

        // Subtle hover/spin shimmer on the 6 arena pylon crystal tips
        if (this.envPylons && this.envPylons.length > 0) {
            for (let i = 0; i < this.envPylons.length; i++) {
                const pud = this.envPylons[i].userData;
                if (pud && pud.tip) {
                    const hoverY = 1.82 + Math.sin(time * 2.1 + pud.phase) * 0.055;
                    pud.tip.position.y = hoverY;
                    pud.tip.rotation.y = time * 0.65 + pud.phase;
                    if (pud.tipCore) {
                        pud.tipCore.position.y = hoverY;
                        pud.tipCore.rotation.y = -time * 0.9 + pud.phase;
                    }
                }
            }
        }

        if (this.darkWorldBlend > 0.005) {
            this._wasDarkBlended = true;
            const b = this.darkWorldBlend;
            if (this.dirLight) {
                this._tmpColorC.setHex(targetMine.lightOffset || 0xffffff);
                this.dirLight.color.lerpColors(this._tmpColorC, this._horrorDirColor, b);
                this.dirLight.intensity = 1.35 + (0.85 - 1.35) * b;
            }
            if (this.hemiLight) {
                this._tmpColorC.setHex(targetMine.skyBottom || 0x60a5fa);
                this.hemiLight.color.lerpColors(this._tmpColorC, this._horrorHemiSkyColor, b);
                this._tmpColorC.set(targetMine.groundBase || '#2d1c10');
                this.hemiLight.groundColor.lerpColors(this._tmpColorC, this._horrorHemiGroundColor, b);
                this.hemiLight.intensity = 0.78 + (0.55 - 0.78) * b;
            }
            if (this.crystalLight) {
                this._tmpColorC.setHex(targetMine.crystalColor);
                this.crystalLight.color.lerpColors(this._tmpColorC, this._horrorCrystalColor, b);
                this.crystalLight.intensity = this.crystalLight.intensity + (0.6 - this.crystalLight.intensity) * b;
            }
            if (this.backLight) {
                this.backLight.intensity = 0.65 + (0.12 - 0.65) * b;
            }
            if (this.ambientLight) {
                this.ambientLight.intensity = 0.25 + (0.06 - 0.25) * b;
            }
        } else if (this._wasDarkBlended) {
            this._wasDarkBlended = false;
            if (this.scene && this.scene.fog) {
                this.scene.fog.density = this._normalFogDensity;
            }
            if (this.dirLight) {
                this.dirLight.color.setHex(targetMine.lightOffset || 0xffffff);
                this.dirLight.intensity = 1.35;
            }
            if (this.hemiLight) {
                this.hemiLight.color.setHex(targetMine.skyBottom || 0x60a5fa);
                this.hemiLight.groundColor.set(targetMine.groundBase || '#2d1c10');
                this.hemiLight.intensity = 0.78;
            }
            if (this.crystalLight) {
                this.crystalLight.color.setHex(targetMine.crystalColor);
            }
            if (this.backLight) {
                this.backLight.intensity = 0.65;
            }
            if (this.ambientLight) {
                this.ambientLight.intensity = 0.25;
            }
        }

        // Update crit shockwave rings
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.userData.life -= delta;
            const progress = 1 - Math.max(0, sw.userData.life / sw.userData.maxLife);
            const s = 1 + progress * sw.userData.expandSpeed;
            sw.scale.set(s, s, 1);
            sw.material.opacity = (1 - progress) * 0.9;

            if (sw.userData.life <= 0) {
                if (sw.geometry) sw.geometry.dispose();
                if (sw.material) sw.material.dispose();
                this.scene.remove(sw);
                this.shockwaves.splice(i, 1);
            }
        }

        // Update active 3D beams, lightning bolts, and claw scratches
        for (let i = this.activeBeams.length - 1; i >= 0; i--) {
            const b = this.activeBeams[i];
            b.life -= delta;
            const ratio = Math.max(0, b.life / (b.maxLife || 0.4));

            if (b.mesh) {
                const flicker = b.isLightning ? (0.55 + Math.random() * 0.45) : 1.0;
                const fade = ratio * flicker;
                if (b.isScratch) {
                    const sc = 0.85 + (1 - ratio) * 0.35;
                    b.mesh.scale.setScalar(sc);
                }
                if (b.isGroup) {
                    b.mesh.traverse(function (ch) {
                        if (ch.material && ch.material.opacity !== undefined) {
                            ch.material.opacity = fade * 0.92;
                        }
                    });
                } else if (b.mesh.material) {
                    b.mesh.material.opacity = fade * 0.92;
                }
            }

            if (b.life <= 0) {
                if (b.mesh) {
                    this.scene.remove(b.mesh);
                    this.disposeHierarchy(b.mesh);
                }
                this.activeBeams.splice(i, 1);
            }
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            const pud = p.userData;
            p.position.addScaledVector(pud.velocity, delta);
            pud.life -= delta;

            const ratio = Math.max(0, pud.life / (pud.maxLife || 1));

            if (pud.isFireBreath) {
                // Expanding fiery yellow -> orange -> red -> dark smoke transition
                const progress = 1 - ratio;
                if (progress < 0.3) {
                    p.material.color.lerpColors(this._fireColorYellow, this._fireColorOrange, progress / 0.3);
                } else if (progress < 0.7) {
                    p.material.color.lerpColors(this._fireColorOrange, this._fireColorRed, (progress - 0.3) / 0.4);
                } else {
                    p.material.color.lerpColors(this._fireColorRed, this._fireColorSmoke, (progress - 0.7) / 0.3);
                }
                const growth = pud.isEmber ? (0.7 * ratio) : (0.65 + progress * 1.45);
                p.scale.setScalar(Math.max(0.05, growth));
                p.material.opacity = ratio * 0.92;
                pud.velocity.y += 1.2 * delta; // Slight thermal rise
            } else if (pud.isShadowBreath) {
                // Ethereal violet -> electric amethyst -> moonlit cyan -> dark shadow mist
                const progress = 1 - ratio;
                if (progress < 0.3) {
                    p.material.color.lerpColors(this._shadowColorViolet, this._shadowColorAmethyst, progress / 0.3);
                } else if (progress < 0.65) {
                    p.material.color.lerpColors(this._shadowColorAmethyst, this._shadowColorCyan, (progress - 0.3) / 0.35);
                } else {
                    p.material.color.lerpColors(this._shadowColorCyan, this._shadowColorMist, (progress - 0.65) / 0.35);
                }
                const swirlAngle = (pud.swirlPhase || 0) + progress * (pud.swirlSpeed || 6.0);
                p.position.x += Math.cos(swirlAngle) * 1.15 * delta;
                p.position.z += Math.sin(swirlAngle) * 1.15 * delta;
                pud.velocity.y += 1.05 * delta; // Gentle ethereal rise
                p.rotation.y += delta * 5.0;
                p.rotation.x += delta * 3.0;
                const growth = pud.isStarSpark ? (0.8 * ratio) : (0.62 + progress * 1.4);
                p.scale.setScalar(Math.max(0.05, growth));
                p.material.opacity = ratio * 0.92;
            } else if (pud.isIceBreath) {
                // Frosty white -> electric cyan -> glacier blue -> icy mist
                const progress = 1 - ratio;
                if (progress < 0.3) {
                    p.material.color.lerpColors(this._iceColorWhite, this._iceColorCyan, progress / 0.3);
                } else if (progress < 0.7) {
                    p.material.color.lerpColors(this._iceColorCyan, this._iceColorBlue, (progress - 0.3) / 0.4);
                } else {
                    p.material.color.lerpColors(this._iceColorBlue, this._iceColorMist, (progress - 0.7) / 0.3);
                }
                const swirlAngle = (pud.swirlPhase || 0) + progress * (pud.swirlSpeed || 5.0);
                p.position.x += Math.cos(swirlAngle) * 0.95 * delta;
                p.position.z += Math.sin(swirlAngle) * 0.95 * delta;
                p.rotation.y += delta * 6.0;
                p.rotation.x += delta * 4.0;
                const growth = pud.isFlake ? (0.95 * ratio + 0.25) : (0.65 + progress * 1.35);
                p.scale.setScalar(Math.max(0.05, growth));
                p.material.opacity = ratio * 0.90;
            } else if (pud.isSnowflake) {
                // Delicate 3D falling & swaying crystal snowflake
                const sway = Math.cos(time * 2.4 + (pud.swirlPhase || 0)) * (pud.swirlAmp || 0.45);
                const swayZ = Math.sin(time * 2.1 + (pud.swirlPhase || 0)) * (pud.swirlAmp || 0.45);
                p.position.x += sway * delta;
                p.position.z += swayZ * delta;
                if (pud.rotSpeed) {
                    p.rotation.x += pud.rotSpeed.x * delta;
                    p.rotation.y += pud.rotSpeed.y * delta;
                    p.rotation.z += pud.rotSpeed.z * delta;
                }
                p.material.opacity = Math.min(0.9, ratio * 1.5);
                if (p.position.y <= 0.05) {
                    pud.life = 0;
                }
            } else if (pud.isWaterDrop) {
                pud.velocity.y -= 3.8 * delta;
                p.material.opacity = Math.min(0.88, ratio * 1.35);
                if (p.position.y <= 0.04) {
                    pud.life = 0;
                }
            } else if (pud.isFireP || pud.isGoldSpark) {
                p.scale.multiplyScalar(Math.pow(0.18, delta));
                p.material.opacity = ratio * 0.9;
                p.rotation.y += delta * 6;
            } else if (pud.isPoop) {
                if (!pud.landed) {
                    pud.velocity.y -= 16 * delta;
                    if (p.position.y <= 0.03) {
                        p.position.y = 0.03;
                        pud.velocity.set(0, 0, 0);
                        pud.landed = true;
                        p.scale.set(1.65, 0.16, 1.65);
                    }
                } else if (pud.life < 1.5) {
                    const fade = Math.max(0, pud.life / 1.5);
                    p.traverse(function (ch) {
                        if (ch.material) ch.material.opacity = fade * 0.95;
                    });
                }
            } else {
                // Bouncing crystal shard physics
                pud.velocity.y -= 15.5 * delta;
                if (p.position.y <= 0.08 && pud.velocity.y < 0) {
                    p.position.y = 0.08;
                    pud.velocity.y *= -0.48;
                    pud.velocity.x *= 0.78;
                    pud.velocity.z *= 0.78;
                }
                p.rotation.x += pud.rotSpeed.x * delta;
                p.rotation.y += pud.rotSpeed.y * delta;
                p.rotation.z += pud.rotSpeed.z * delta;
                const sc = (pud.baseScale || 1) * ratio;
                p.scale.setScalar(Math.max(0.01, sc));
            }

            if (pud.life <= 0 || ((pud.isFireP || pud.isFireBreath || pud.isShadowBreath || pud.isIceBreath) && p.position.y < -1)) {
                if (pud.isPoop) {
                    this.disposeHierarchy(p);
                } else {
                    if (p.material) p.material.dispose();
                    if (p.geometry && !pud.sharedGeo) p.geometry.dispose();
                }
                this.scene.remove(p);
                this.particles.splice(i, 1);
            }
        }

        if (this.renderer && this.scene && this.camera) {
            try {
                if (isNaN(this.camera.aspect)) this.onWindowResize();
                this.renderer.render(this.scene, this.camera);
            } catch (e) {
                // Ignore transient render errors
            }
        }
    },

    spawnDancingNiels: function (pg, clientX, clientY) {
        if (!this.scene || !pg) return;
        if (typeof pigeonBuilder === 'undefined' || typeof pigeonBuilder.createDancingNiels !== 'function') return;

        const mesh = pigeonBuilder.createDancingNiels();

        // Spawn right next to the clicked pigeon (slight lateral offset so they don't clip), facing the camera
        const sideDir = (Math.random() > 0.5) ? 1 : -1;
        const posX = pg.position.x + sideDir * 1.15;
        const posZ = pg.position.z + 0.35;
        mesh.position.set(posX, 0, posZ);

        let faceRotY = 0;
        if (this.camera) {
            faceRotY = Math.atan2(this.camera.position.x - posX, this.camera.position.z - posZ);
        }
        mesh.rotation.y = faceRotY;

        this.scene.add(mesh);

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playNielsDance === 'function') {
            sfx.playNielsDance();
        }

        this.activeNiels.push({
            mesh: mesh,
            timer: 0,
            pooped: false,
            poopCount: 0,
            nextPoopTime: 2.0,
            clientX: clientX,
            clientY: clientY,
            baseX: posX,
            baseZ: posZ,
            baseRotY: faceRotY
        });
    },

    _spawnSkyPoop: function (mesh, clientX, clientY, showText) {
        if (!this.scene || !mesh) return;

        const poopGroup = new THREE.Group();
        const brownMat = new THREE.MeshStandardMaterial({
            color: 0x6b3e1b,
            roughness: 0.18,
            metalness: 0.12,
            transparent: true,
            opacity: 0.96
        });
        const highlightMat = new THREE.MeshStandardMaterial({
            color: 0x8b5a2b,
            roughness: 0.15,
            metalness: 0.15,
            transparent: true,
            opacity: 0.96
        });

        const tier1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), brownMat);
        tier1.scale.set(1.15, 0.72, 1.15);
        const tier2 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), highlightMat);
        tier2.scale.set(1.1, 0.75, 1.1);
        tier2.position.set(0, 0.10, 0);
        const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 10), brownMat);
        tier3.position.set(0, 0.19, 0);
        poopGroup.add(tier1, tier2, tier3);

        poopGroup.position.set(
            mesh.position.x + (Math.random() - 0.5) * 0.25,
            mesh.position.y + 0.95,
            mesh.position.z + (Math.random() - 0.5) * 0.25
        );
        poopGroup.userData = {
            velocity: new THREE.Vector3(
                (Math.random() - 0.5) * 2.2,
                12 + Math.random() * 5,
                (Math.random() - 0.5) * 2.2
            ),
            life: 6.5,
            maxLife: 6.5,
            isPoop: true,
            landed: false
        };

        this.scene.add(poopGroup);
        this.particles.push(poopGroup);

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playPoop === 'function') {
            sfx.playPoop();
        }
        if (showText && typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
            ui.showFloatingText(clientX, clientY - 30, '💩 SKY POOP! 🚀', true, false);
        }
    },

    _spawnDirtBurst: function (x, z, count) {
        if (!this.scene) return;
        const dirtColors = [0x5c3a21, 0x3e2723, 0x78502e, 0x4a321f];
        const n = count || 8;
        for (let i = 0; i < n; i++) {
            const dMat = new THREE.MeshStandardMaterial({
                color: dirtColors[i % dirtColors.length],
                roughness: 0.92,
                metalness: 0.04,
                flatShading: true
            });
            const clod = new THREE.Mesh(this._sharedShardGeo, dMat);
            const sz = 0.55 + Math.random() * 0.75;
            clod.scale.setScalar(sz);
            clod.position.set(
                x + (Math.random() - 0.5) * 0.9,
                0.15 + Math.random() * 0.3,
                z + (Math.random() - 0.5) * 0.9
            );
            clod.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 5.5,
                    3.2 + Math.random() * 4.2,
                    (Math.random() - 0.5) * 5.5
                ),
                rotSpeed: new THREE.Vector3(
                    Math.random() * 9,
                    Math.random() * 9,
                    Math.random() * 9
                ),
                life: 0.95 + Math.random() * 0.35,
                maxLife: 1.3,
                baseScale: sz,
                sharedGeo: true
            };
            this.scene.add(clod);
            this.particles.push(clod);
        }
    },

    spawnWormSigeonAbduction: function (targetPg, clientX, clientY) {
        if (!this.scene || !targetPg || !targetPg.userData) return;
        if (targetPg.userData.isAbducted) return;
        if (typeof pigeonBuilder === 'undefined' || typeof pigeonBuilder.createPigeon !== 'function') return;

        targetPg.userData.isAbducted = true;

        const worm = pigeonBuilder.createPigeon('worm');
        worm.scale.setScalar(1.8);
        const baseX = targetPg.position.x;
        const baseZ = targetPg.position.z;
        const wormRotY = targetPg.rotation.y || 0;
        worm.position.set(baseX, -1.6, baseZ + 0.3);
        worm.rotation.y = wormRotY;
        this.scene.add(worm);

        this._spawnDirtBurst(baseX, baseZ + 0.25, 12);

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playWormBurrow === 'function') {
            sfx.playWormBurrow();
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.6);
        if (typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
            ui.showFloatingText(clientX, clientY - 28, '🪱 SIGEON WORM TOOK IT UNDERGROUND!', true, false);
        }

        this.activeWormAbductions.push({
            targetPg: targetPg,
            worm: worm,
            phase: 'emerge',
            timer: 0,
            dirtTimer: 0,
            baseX: baseX,
            baseZ: baseZ,
            wormBaseRotY: wormRotY,
            initialY: targetPg.userData.initialY || 0,
            clientX: clientX,
            clientY: clientY
        });
    },

    spawnPigeonPoop: function (pg, clientX, clientY) {
        if (!this.scene || !pg) return;

        // Place behind the pigeon based on its facing angle
        const rotY = pg.rotation.y || 0;
        const backX = -Math.sin(rotY);
        const backZ = -Math.cos(rotY);

        const poopGroup = new THREE.Group();
        const whiteMat = new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            roughness: 0.25,
            metalness: 0.05,
            transparent: true,
            opacity: 0.95
        });
        const darkMat = new THREE.MeshStandardMaterial({
            color: 0x4b5320,
            roughness: 0.35,
            metalness: 0.05,
            transparent: true,
            opacity: 0.95
        });

        const baseBlob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), whiteMat);
        baseBlob.scale.set(1.15, 0.85, 1.15);
        const centerDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), darkMat);
        centerDot.position.set(0.02, 0.05, 0.01);
        const sideDrop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), whiteMat);
        sideDrop.position.set(-0.11, -0.02, 0.07);
        poopGroup.add(baseBlob, centerDot, sideDrop);

        poopGroup.position.set(
            pg.position.x + backX * 0.55,
            pg.position.y + 0.42,
            pg.position.z + backZ * 0.55
        );
        poopGroup.userData = {
            velocity: new THREE.Vector3(backX * 1.1 + (Math.random() - 0.5) * 0.4, 0.8, backZ * 1.1 + (Math.random() - 0.5) * 0.4),
            life: 7.5,
            maxLife: 7.5,
            isPoop: true,
            landed: false
        };

        this.scene.add(poopGroup);
        this.particles.push(poopGroup);

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playPoop === 'function') {
            sfx.playPoop();
        }
        if (typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
            ui.showFloatingText(clientX, clientY - 20, '💩 *splat*', false, false);
        }
    },

    morphHiddenPigeon: function (p, clientX, clientY) {
        if (!p || !p.userData) return;
        const ud = p.userData;
        const forms = ud.morphForms;
        const count = (forms && forms.length > 0) ? forms.length : 3;
        const nextIdx = ((ud.morphIndex || 0) + 1) % count;
        ud.morphIndex = nextIdx;

        if (forms && forms.length > 0) {
            for (let k = 0; k < forms.length; k++) {
                if (forms[k]) forms[k].visible = (k === nextIdx);
            }
        }

        // Burst of 14 glowing purple/cyan/gold transformation sparkles
        if (this.scene) {
            const sparkleColors = [0xa855f7, 0x38bdf8, 0xfacc15, 0xe879f9];
            for (let i = 0; i < 14; i++) {
                const sMat = new THREE.MeshBasicMaterial({
                    color: sparkleColors[i % sparkleColors.length],
                    transparent: true,
                    opacity: 0.95,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
                const spark = new THREE.Mesh(this._sharedSparkGeo, sMat);
                spark.position.set(
                    p.position.x + (Math.random() - 0.5) * 0.6,
                    p.position.y + 0.55 + (Math.random() - 0.5) * 0.5,
                    p.position.z + (Math.random() - 0.5) * 0.6
                );
                const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.35;
                const speed = 1.8 + Math.random() * 2.2;
                spark.scale.setScalar(0.85 + Math.random() * 0.65);
                spark.userData = {
                    velocity: new THREE.Vector3(
                        Math.cos(angle) * speed,
                        1.4 + Math.random() * 2.4,
                        Math.sin(angle) * speed
                    ),
                    life: 0.72,
                    maxLife: 0.72,
                    isGoldSpark: true,
                    sharedGeo: true
                };
                this.scene.add(spark);
                this.particles.push(spark);
            }
        }

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playMorph === 'function') {
            sfx.playMorph();
        }

        const defaultNames = ['🐺 Wolf Form', '🐉 Dragon Form', '🐱 Cat Form'];
        const label = (ud.morphNames && ud.morphNames[nextIdx]) ? ud.morphNames[nextIdx] : defaultNames[nextIdx % defaultNames.length];
        if (typeof ui !== 'undefined' && typeof ui.showFloatingText === 'function') {
            ui.showFloatingText(clientX, clientY - 24, label, true, false);
        }
    },

    startDarkFigure3D: function () {
        if (!this.scene) return;
        if (!this.darkFigure3D) {
            if (typeof pigeonBuilder !== 'undefined' && typeof pigeonBuilder.createDarkFigure3D === 'function') {
                this.darkFigure3D = pigeonBuilder.createDarkFigure3D();
                this.scene.add(this.darkFigure3D);
            } else {
                return;
            }
        }

        this.darkFigureActive = true;
        this.darkFigureStartTime = Date.now();
        this.darkFigureEndTime = this.darkFigureStartTime + 60000; // 1 minute
        this.darkFigure3D.visible = true;

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playDarkFigureAppear === 'function') {
            sfx.playDarkFigureAppear();
        }
        if (typeof sfx !== 'undefined' && sfx && typeof sfx.setMusicMood === 'function') {
            sfx.setMusicMood('horror');
        }

        this.teleportDarkFigure3D(true);

        const vig = document.getElementById('horror-vignette');
        if (vig) vig.classList.add('active');
        this.shakeIntensity = 0.7;
    },

    teleportDarkFigure3D: function (isInitial) {
        if (!this.darkFigure3D || !this.scene) return;
        const progress = isInitial
            ? 0
            : Math.min(1, Math.max(0, (Date.now() - (this.darkFigureStartTime || Date.now())) / 60000));

        // 4 true map corners of the arena
        const trueCorners = [
            [-9.5, -9.5],
            [9.5, -9.5],
            [-9.5, 4.5],
            [9.5, 4.5]
        ];

        let idx = Math.floor(Math.random() * trueCorners.length);
        if (idx === this.darkFigureCornerIdx) {
            idx = (idx + 1 + Math.floor(Math.random() * (trueCorners.length - 1))) % trueCorners.length;
        }
        this.darkFigureCornerIdx = idx;

        const corner = trueCorners[idx];
        // Start at the exact true map corner when isInitial (progress = 0),
        // then interpolate smoothly inward toward the arena center (0, -2.5) as progress goes 0 -> 1
        const lerpT = progress * 0.72;
        const posX = corner[0] + (0 - corner[0]) * lerpT;
        const posZ = corner[1] + (-2.5 - corner[1]) * lerpT;
        this.darkFigure3D.position.set(posX, 0, posZ);

        // Puff of dark smoky void particles at its position
        const smokeColors = [0x020204, 0x09090d, 0x16161e, 0x242630];
        for (let i = 0; i < 16; i++) {
            const pMat = new THREE.MeshBasicMaterial({
                color: smokeColors[i % smokeColors.length],
                transparent: true,
                opacity: 0.85,
                depthWrite: false
            });
            const p = new THREE.Mesh(this._sharedFlameGeo, pMat);
            p.position.set(
                posX + (Math.random() - 0.5) * 1.25,
                0.35 + Math.random() * 2.4,
                posZ + (Math.random() - 0.5) * 1.25
            );
            p.scale.setScalar(0.95 + Math.random() * 1.25);
            p.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 1.8,
                    0.7 + Math.random() * 1.5,
                    (Math.random() - 0.5) * 1.8
                ),
                life: 0.9 + Math.random() * 0.35,
                maxLife: 1.25,
                isFireP: true,
                sharedGeo: true
            };
            this.scene.add(p);
            this.particles.push(p);
        }

        if (!isInitial && typeof sfx !== 'undefined' && sfx && typeof sfx.playDarkFigureTeleport === 'function') {
            sfx.playDarkFigureTeleport();
        }
        this.darkFigureNextTeleport = Date.now() + (8500 - progress * 3500) + Math.random() * 3000;
    },

    stopDarkFigure3D: function (triggerFinaleJumpscare) {
        if (this.darkFigure3D) {
            this.darkFigure3D.visible = false;
        }
        this.darkFigureActive = false;
        if (!this.omaChiState) {
            const vig = document.getElementById('horror-vignette');
            if (vig) vig.classList.remove('active');
            if (typeof sfx !== 'undefined' && sfx && typeof sfx.setMusicMood === 'function') {
                sfx.setMusicMood('happy');
            }
        }
        if (triggerFinaleJumpscare === true) {
            if (typeof ui !== 'undefined' && typeof ui.triggerDarkFigureJumpscare === 'function') {
                ui.triggerDarkFigureJumpscare();
            }
        }
    },

    startOmaChiEvent: function () {
        if (this.omaChiState || !this.scene) return;
        if (typeof pigeonBuilder === 'undefined' || typeof pigeonBuilder.createOmaChiSpider !== 'function') return;

        this.omaChiMesh = pigeonBuilder.createOmaChiSpider();
        const isLeft = Math.random() < 0.5;
        const posX = isLeft ? -6.8 : 6.8;
        const posZ = -5.8;
        this.omaChiMesh.position.set(posX, 0, posZ);

        if (this.camera) {
            this.omaChiMesh.rotation.y = Math.atan2(
                this.camera.position.x - posX,
                this.camera.position.z - posZ
            );
        }

        this.scene.add(this.omaChiMesh);

        this.omaChiState = {
            phase: 'stand',
            timer: 0,
            startPos: this.omaChiMesh.position.clone(),
            skitterTimer: 0
        };

        const vig = document.getElementById('horror-vignette');
        if (vig) vig.classList.add('active');

        if (typeof sfx !== 'undefined' && sfx) {
            if (typeof sfx.setMusicMood === 'function') sfx.setMusicMood('horror');
            if (typeof sfx.playOmaChiVoice === 'function') sfx.playOmaChiVoice();
        }
        if (typeof ui !== 'undefined' && typeof ui.showOmaChiText === 'function') {
            ui.showOmaChiText();
        }
        if (typeof controller !== 'undefined' && typeof controller.pulseEvent === 'function') {
            controller.pulseEvent('horror');
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.6);
    },

    spawnColossalBlackDragonSnatch: function () {
        if (this.colossalDragon || this.colossalState || !this.scene) return;
        if (typeof pigeonBuilder === 'undefined' || typeof pigeonBuilder.createColossalBlackDragon !== 'function') return;

        let targetPg = null;
        let targetSlotIndex = -1;
        let targetBasePos = new THREE.Vector3(0, 0, 1.5);

        if (this.pigeonGroups && this.pigeonGroups.length > 0) {
            const targetIdx = Math.floor(Math.random() * this.pigeonGroups.length);
            targetPg = this.pigeonGroups[targetIdx];
            if (targetPg) {
                targetSlotIndex = (targetPg.userData && targetPg.userData.slotIndex !== undefined)
                    ? targetPg.userData.slotIndex
                    : targetIdx;
                targetBasePos.copy(targetPg.position);
            }
        }

        this.colossalDragon = pigeonBuilder.createColossalBlackDragon();
        this.colossalDragon.position.set(0, 19, -28);
        this.scene.add(this.colossalDragon);

        if (typeof sfx !== 'undefined' && sfx && typeof sfx.playColossalDragonRoar === 'function') {
            sfx.playColossalDragonRoar();
        }
        this.shakeIntensity = 2.0;

        this.colossalState = {
            phase: 'swoop_in',
            timer: 0,
            targetSlotIndex: targetSlotIndex,
            targetPg: targetPg,
            grabbedMesh: null,
            startPos: new THREE.Vector3(0, 19, -28),
            targetPos: new THREE.Vector3(targetBasePos.x, targetBasePos.y + 1.5, targetBasePos.z),
            exitPos: new THREE.Vector3(targetBasePos.x + 12, 34, -48)
        };
    },

    resetCamera: function () {
        this._cameraMode = ((this._cameraMode || 0) + 1) % 3;
        this.targetCameraAngle = 0;
        if (this._cameraMode === 0) {
            this.cameraRadius = 8.6;
            this.cameraHeight = 4.3;
            return 'Arena View';
        } else if (this._cameraMode === 1) {
            this.cameraRadius = 6.2;
            this.cameraHeight = 2.6;
            return 'Squad Close-Up';
        } else {
            this.cameraRadius = 11.2;
            this.cameraHeight = 6.2;
            return 'Wide Arena';
        }
    },

    onWindowResize: function () {
        if (!this.camera || !this.renderer) return;
        const w = window.innerWidth || window.screen.width || 800;
        const h = window.innerHeight || window.screen.height || 600;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
    }
};
