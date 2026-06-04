/**
 * interaction-jade.js - 玉佩→3D蛋糕交互
 * 点击玉佩 → 3D蛋糕浮层（FBX模型+程序化蛋糕）→ 吹蜡烛 → "生辰快乐！"纸条
 */

const InteractionJade = (() => {
    let subSceneEl = null;
    let cakeContainer = null;
    let candleHintEl = null;
    let backBtn = null;

    // Three.js 相关
    let scene = null;
    let camera = null;
    let renderer = null;
    let controls = null;
    let cakeModel = null;
    let flames = [];
    let candlesLit = 0;
    let totalCandles = 3;
    let isRendering = false;
    let animFrameId = null;
    let isOpen = false;

    // 烟花特效相关
    let fireworksCanvas = null;
    let fireworksCtx = null;
    let fireworksAnimId = null;
    let fireworksActive = false;
    let stars = [];
    let rockets = [];
    let particles = [];
    let sparkles = [];

    function init() {
        subSceneEl = document.getElementById('sub-jade');
        cakeContainer = document.getElementById('cake-container');
        candleHintEl = document.getElementById('candle-hint');
        backBtn = document.querySelector('.back-btn-jade');

        if (!subSceneEl) return;

        // 返回按钮（蛋糕阶段）
        if (backBtn) {
            Utils.addTapEvent(backBtn, close);
        }

        // 烟花关闭按钮
        const fireworksCloseBtn = document.getElementById('fireworks-close');
        if (fireworksCloseBtn) {
            Utils.addTapEvent(fireworksCloseBtn, close);
        }
    }

    function open() {
        if (!subSceneEl || isOpen) return;

        isOpen = true;
        subSceneEl.style.display = 'block';
        candleHintEl.style.display = 'block';

        // 确保烟花隐藏
        const showEl = document.getElementById('fireworks-show');
        if (showEl) showEl.style.display = 'none';

        // 确保3D容器可见
        if (cakeContainer) gsap.set(cakeContainer, { opacity: 1 });

        // 淡入
        gsap.fromTo(subSceneEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.5, ease: 'power2.out' }
        );

        // 初始化3D场景
        initThreeScene();

        // 蛋糕场景切换BGM
        Utils.playBGM('cake');
    }

    // ---- Three.js 场景 ----
    function initThreeScene() {
        if (!cakeContainer) return;

        // 确保DOM已布局
        const w = cakeContainer.clientWidth;
        const h = cakeContainer.clientHeight;
        if (w === 0 || h === 0) {
            requestAnimationFrame(() => initThreeScene());
            return;
        }

        // 场景
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xE8F0FE);

        // 相机
        camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
        camera.position.set(0, 3, 6);
        camera.lookAt(0, 1.5, 0);

        // 渲染器
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        cakeContainer.appendChild(renderer.domElement);

        // 控制器
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.maxPolarAngle = Math.PI / 2;
        controls.minDistance = 3;
        controls.maxDistance = 10;
        controls.target.set(0, 1.5, 0);

        // 灯光
        const ambientLight = new THREE.AmbientLight(0xCCDDFF, 0.7);
        scene.add(ambientLight);

        const mainLight = new THREE.DirectionalLight(0xFFFFFF, 1.0);
        mainLight.position.set(3, 6, 4);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.width = 1024;
        mainLight.shadow.mapSize.height = 1024;
        scene.add(mainLight);

        const fillLight = new THREE.PointLight(0x6699CC, 0.5, 10);
        fillLight.position.set(-3, 3, -2);
        scene.add(fillLight);

        // 加载蛋糕底座 + xuan.fbx 角色模型
        createProceduralCake();
        loadXuanModel();

        // 触摸/点击事件（吹蜡烛）
        // 使用 pointerdown/pointerup 检测短点击（非拖拽）
        let pointerDownTime = 0;
        let pointerDownPos = { x: 0, y: 0 };

        renderer.domElement.addEventListener('pointerdown', (e) => {
            pointerDownTime = Date.now();
            pointerDownPos = { x: e.clientX, y: e.clientY };
        });

        renderer.domElement.addEventListener('pointerup', (e) => {
            const elapsed = Date.now() - pointerDownTime;
            const dx = Math.abs(e.clientX - pointerDownPos.x);
            const dy = Math.abs(e.clientY - pointerDownPos.y);
            // 短点击且没移动太多 → 吹蜡烛
            if (elapsed < 300 && dx < 10 && dy < 10) {
                handleBlowCandle(e.clientX, e.clientY);
            }
        });

        // resize
        window.addEventListener('resize', onResize);

        // 开始渲染
        isRendering = true;
        animate();
    }

    function loadFBXModel() {
        if (typeof THREE.FBXLoader === 'undefined') {
            console.warn('[Jade] FBXLoader not available, using procedural cake');
            createProceduralCake();
            return;
        }
        const loader = new THREE.FBXLoader();
        loader.load(
            'assets/models/cake.fbx',
            (object) => {
                // FBX加载成功
                const box = new THREE.Box3().setFromObject(object);
                const size = box.getSize(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 2.5 / maxDim;
                object.scale.set(scale, scale, scale);
                object.position.set(0, 0, 0);

                // 清除程序化蛋糕
                if (cakeModel) {
                    scene.remove(cakeModel);
                }

                cakeModel = object;
                scene.add(object);

                // 添加蜡烛（在蛋糕上方）
                addCandles(1.5);
            },
            (progress) => {
                // Loading progress
                if (progress.total > 0) {
                    const pct = Math.round((progress.loaded / progress.total) * 100);
                    console.log(`FBX Loading: ${pct}%`);
                }
            },
            (error) => {
                console.warn('FBX load failed, using procedural cake:', error);
                createProceduralCake();
            }
        );
    }

    // ---- 加载 xuan.fbx 角色模型 ----
    function loadXuanModel() {
        if (typeof THREE.FBXLoader === 'undefined') {
            console.warn('[Jade] FBXLoader not available, skip xuan model');
            return;
        }
        const loader = new THREE.FBXLoader();
        loader.load(
            'assets/models/xuan.fbx',
            (object) => {
                console.log('[Jade] xuan.fbx loaded, applying vertex colors...');

                // 遍历所有 Mesh，应用顶点颜色
                object.traverse((child) => {
                    if (child.isMesh) {
                        applyVertexColorsToMesh(child);
                    }
                });

                // 计算包围盒，调整缩放
                const box = new THREE.Box3().setFromObject(object);
                const size = box.getSize(new THREE.Vector3());
                console.log('[Jade] xuan model size:', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2));

                // 目标高度约 1.2，放在蛋糕顶部
                const targetHeight = 1.2;
                const scale = targetHeight / size.y;
                object.scale.set(scale, scale, scale);

                // 放在蛋糕顶部（蛋糕最高点约 y=2.1）
                // 让模型底部对齐蛋糕顶部
                const bottomY = box.min.y * scale;
                object.position.set(0, 2.1 - bottomY, 0);

                // 添加到 cakeModel（跟随旋转）
                if (cakeModel) {
                    cakeModel.add(object);
                } else {
                    scene.add(object);
                }

                // 微调相机目标到角色中心
                if (controls) {
                    controls.target.set(0, 2.5, 0);
                }
            },
            undefined,
            (error) => {
                console.warn('[Jade] xuan.fbx load failed:', error);
            }
        );
    }

    // ---- 根据空间位置和法线给 Mesh 分配顶点颜色 ----
    function applyVertexColorsToMesh(mesh) {
        const geo = mesh.geometry;
        const posAttr = geo.attributes.position;
        const normalAttr = geo.attributes.normal;
        const count = posAttr.count;

        if (count % 3 !== 0) {
            console.warn('[Jade] Geometry not triangulated, vertex colors may be incorrect');
        }

        geo.computeBoundingBox();
        const min = geo.boundingBox.min;
        const max = geo.boundingBox.max;
        const minY = min.y, maxY = max.y;
        const height = maxY - minY;
        const centerX = (min.x + max.x) / 2;
        const centerZ = (min.z + max.z) / 2;

        // 颜色定义 (RGB 0-1)
        const COLORS = {
            hair:       [0.55, 0.37, 0.24],  // 棕色头发
            hairBand:   [0.83, 0.69, 0.26],  // 金色发带
            skin:       [0.96, 0.82, 0.76],  // 肤色
            eye:        [0.23, 0.35, 0.60],  // 蓝色眼睛
            robeOut:    [0.66, 0.77, 0.85],  // 外袍浅蓝
            robeIn:     [1.00, 1.00, 1.00],  // 内搭白
            belt:       [0.29, 0.44, 0.65],  // 腰带蓝
            sword:      [0.50, 0.55, 0.65],  // 剑灰蓝
            swordHilt:  [0.75, 0.70, 0.55],  // 剑柄金
            shoe:       [0.45, 0.30, 0.20],  // 鞋深棕
        };

        function pickColor(cx, cy, cz, nx, ny, nz) {
            const yNorm = (cy - minY) / height;
            const dx = cx - centerX;
            const dz = cz - centerZ;
            const distXZ = Math.sqrt(dx * dx + dz * dz);
            const frontness = nz; // 越大越朝前

            // ---- 顶部：头发 ----
            if (yNorm > 0.85) return COLORS.hair;

            // ---- 发带/头顶装饰 ----
            if (yNorm > 0.75) {
                // 中间朝前可能是发带，其余是头发
                if (frontness > 0.5 && Math.abs(dx) < 0.12) return COLORS.hairBand;
                return COLORS.hair;
            }

            // ---- 脸部区域 ----
            if (yNorm > 0.60) {
                if (frontness > 0.3 && Math.abs(dx) < 0.18) return COLORS.skin;
                return COLORS.hair;
            }

            // ---- 眼睛区域 ----
            if (yNorm > 0.52) {
                if (frontness > 0.4 && Math.abs(dx) < 0.12 && Math.abs(dx) > 0.03) return COLORS.eye;
                if (frontness > 0.2 && Math.abs(dx) < 0.18) return COLORS.skin;
                return COLORS.hair;
            }

            // ---- 脖子/衣领 ----
            if (yNorm > 0.42) {
                if (Math.abs(dx) < 0.12 && frontness > 0.15) return COLORS.robeIn;
                return COLORS.robeOut;
            }

            // ---- 胸部 ----
            if (yNorm > 0.32) {
                if (Math.abs(dx) < 0.12 && frontness > 0.15) return COLORS.robeIn;
                return COLORS.robeOut;
            }

            // ---- 腰部/腰带/剑 ----
            if (yNorm > 0.23) {
                // 侧面伸出的部分 - 剑
                if (distXZ > 0.20 && Math.abs(dx) > Math.abs(dz) * 1.2) {
                    if (yNorm > 0.28) return COLORS.swordHilt; // 剑柄在上
                    return COLORS.sword;
                }
                // 中间一圈 - 腰带
                if (Math.abs(dx) < 0.12 && Math.abs(dz) < 0.12) return COLORS.belt;
                return COLORS.robeOut;
            }

            // ---- 裙子/下摆 ----
            if (yNorm > 0.10) {
                if (Math.abs(dx) < 0.12 && Math.abs(dz) < 0.12) return COLORS.robeIn;
                return COLORS.robeOut;
            }

            // ---- 底部：鞋 ----
            return COLORS.shoe;
        }

        const colors = new Float32Array(count * 3);

        // 按三角形遍历（每3个顶点一个面）
        for (let f = 0; f < count; f += 3) {
            // 计算三角形重心
            let cx = 0, cy = 0, cz = 0;
            let nx = 0, ny = 0, nz = 0;
            for (let j = 0; j < 3; j++) {
                cx += posAttr.getX(f + j);
                cy += posAttr.getY(f + j);
                cz += posAttr.getZ(f + j);
                if (normalAttr) {
                    nx += normalAttr.getX(f + j);
                    ny += normalAttr.getY(f + j);
                    nz += normalAttr.getZ(f + j);
                }
            }
            cx /= 3; cy /= 3; cz /= 3;
            nx /= 3; ny /= 3; nz /= 3;

            const [r, g, b] = pickColor(cx, cy, cz, nx, ny, nz);

            // 给三角形的3个顶点分配相同颜色
            for (let j = 0; j < 3; j++) {
                colors[(f + j) * 3] = r;
                colors[(f + j) * 3 + 1] = g;
                colors[(f + j) * 3 + 2] = b;
            }
        }

        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // 设置材质使用顶点颜色
        if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => {
                if (m) {
                    m.vertexColors = true;
                    m.needsUpdate = true;
                }
            });
        } else if (mesh.material) {
            mesh.material.vertexColors = true;
            mesh.material.needsUpdate = true;
        }
    }

    // ---- 程序化蛋糕（占位用） ----
    function createProceduralCake() {
        const cakeGroup = new THREE.Group();

        // 底层蛋糕 - 白色
        const bottomGeo = new THREE.CylinderGeometry(1.2, 1.3, 0.8, 32);
        const bottomMat = new THREE.MeshPhongMaterial({
            color: 0xFFFFFF,
            specular: 0x999999,
            shininess: 40
        });
        const bottomLayer = new THREE.Mesh(bottomGeo, bottomMat);
        bottomLayer.position.y = 0.4;
        bottomLayer.castShadow = true;
        bottomLayer.receiveShadow = true;
        cakeGroup.add(bottomLayer);

        // 中层蛋糕 - 浅蓝
        const midGeo = new THREE.CylinderGeometry(0.9, 1.0, 0.7, 32);
        const midMat = new THREE.MeshPhongMaterial({
            color: 0xD6E8FA,
            specular: 0x999999,
            shininess: 40
        });
        const midLayer = new THREE.Mesh(midGeo, midMat);
        midLayer.position.y = 1.15;
        midLayer.castShadow = true;
        cakeGroup.add(midLayer);

        // 顶层蛋糕 - 白色
        const topGeo = new THREE.CylinderGeometry(0.65, 0.75, 0.6, 32);
        const topMat = new THREE.MeshPhongMaterial({
            color: 0xFFFFFF,
            specular: 0xAAAAAA,
            shininess: 50
        });
        const topLayer = new THREE.Mesh(topGeo, topMat);
        topLayer.position.y = 1.8;
        topLayer.castShadow = true;
        cakeGroup.add(topLayer);

        // 蓝色装饰带 - 底层
        const bandGeo = new THREE.TorusGeometry(1.25, 0.04, 8, 32);
        const bandMat = new THREE.MeshPhongMaterial({ color: 0x4A90D9 });
        const band = new THREE.Mesh(bandGeo, bandMat);
        band.position.y = 0.8;
        band.rotation.x = Math.PI / 2;
        cakeGroup.add(band);

        // 浅蓝装饰带 - 中层
        const bandGeo2 = new THREE.TorusGeometry(0.95, 0.03, 8, 32);
        const bandMat2 = new THREE.MeshPhongMaterial({ color: 0x7BB8E8 });
        const band2 = new THREE.Mesh(bandGeo2, bandMat2);
        band2.position.y = 1.5;
        band2.rotation.x = Math.PI / 2;
        cakeGroup.add(band2);

        // 底座 - 银白
        const plateGeo = new THREE.CylinderGeometry(1.5, 1.6, 0.1, 32);
        const plateMat = new THREE.MeshPhongMaterial({
            color: 0xC0C8D4,
            specular: 0xCCCCCC,
            shininess: 70
        });
        const plate = new THREE.Mesh(plateGeo, plateMat);
        plate.position.y = 0.05;
        plate.receiveShadow = true;
        cakeGroup.add(plate);

        cakeModel = cakeGroup;
        scene.add(cakeGroup);

        // 添加蜡烛
        addCandles(2.1);
    }

    // ---- 蜡烛 ----
    function addCandles(baseY) {
        flames = [];
        candlesLit = totalCandles;

        const candlePositions = [
            { x: -0.3, z: 0 },
            { x: 0.3, z: 0 },
            { x: 0, z: 0.3 }
        ];

        candlePositions.forEach((pos, index) => {
            // 蜡烛体
            const candleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8);
            const candleMat = new THREE.MeshPhongMaterial({ color: 0x7BB8E8 });
            const candle = new THREE.Mesh(candleGeo, candleMat);
            candle.position.set(pos.x, baseY + 0.2, pos.z);
            candle.userData = { isCandle: true, candleIndex: index };
            scene.add(candle);

            // 火焰（用小球+发光）
            const flameGroup = new THREE.Group();
            flameGroup.position.set(pos.x, baseY + 0.45, pos.z);
            flameGroup.userData = { isFlame: true, candleIndex: index, lit: true };

            // 火焰核心
            const flameGeo = new THREE.SphereGeometry(0.06, 8, 8);
            flameGeo.scale(1, 1.5, 1);
            const flameMat = new THREE.MeshBasicMaterial({ 
                color: 0xFF6600,
                transparent: true,
                opacity: 0.9
            });
            const flameCore = new THREE.Mesh(flameGeo, flameMat);
            flameGroup.add(flameCore);

            // 火焰外层
            const outerGeo = new THREE.SphereGeometry(0.1, 8, 8);
            outerGeo.scale(1, 1.3, 1);
            const outerMat = new THREE.MeshBasicMaterial({ 
                color: 0xFFAA00,
                transparent: true,
                opacity: 0.3
            });
            const flameOuter = new THREE.Mesh(outerGeo, outerMat);
            flameGroup.add(flameOuter);

            // 点光源
            const flameLight = new THREE.PointLight(0xFF6600, 0.5, 2);
            flameLight.position.set(0, 0.1, 0);
            flameGroup.add(flameLight);

            scene.add(flameGroup);
            flames.push(flameGroup);
        });
    }

    // ---- 吹蜡烛交互 ----
    function onCanvasClick(event) {
        handleBlowCandle(event.clientX, event.clientY);
    }

    function onCanvasTouchEnd(event) {
        if (event.changedTouches.length > 0) {
            const touch = event.changedTouches[0];
            handleBlowCandle(touch.clientX, touch.clientY);
        }
    }

    function handleBlowCandle(clientX, clientY) {
        if (!renderer || !camera || !scene) return;
        if (candlesLit <= 0) return;

        const rect = renderer.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -((clientY - rect.top) / rect.height) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        // 检测火焰和蜡烛
        const allFlameObjects = [];
        flames.forEach(flameGroup => {
            if (flameGroup.userData.lit) {
                flameGroup.traverse(child => {
                    if (child.isMesh) {
                        child.userData.parentFlame = flameGroup;
                        allFlameObjects.push(child);
                    }
                });
            }
        });

        const intersects = raycaster.intersectObjects(allFlameObjects);

        if (intersects.length > 0) {
            // 精确点击了火焰
            const hitFlame = intersects[0].object.userData.parentFlame;
            if (hitFlame && hitFlame.userData.lit) {
                blowCandle(hitFlame);
            }
        } else {
            // 未精确点击火焰 → 找最近的未熄灭蜡烛（方便手机操作）
            const litFlames = flames.filter(f => f.userData.lit);
            if (litFlames.length > 0) {
                // 找屏幕上距离点击位置最近的火焰
                let closestFlame = null;
                let closestDist = Infinity;

                litFlames.forEach(flameGroup => {
                    const screenPos = flameGroup.position.clone().project(camera);
                    const sx = (screenPos.x + 1) / 2 * rect.width + rect.left;
                    const sy = (-screenPos.y + 1) / 2 * rect.height + rect.top;
                    const dist = Math.sqrt((clientX - sx) ** 2 + (clientY - sy) ** 2);
                    if (dist < closestDist) {
                        closestDist = dist;
                        closestFlame = flameGroup;
                    }
                });

                // 距离在合理范围内即可吹灭
                if (closestFlame && closestDist < rect.width * 0.3) {
                    blowCandle(closestFlame);
                }
            }
        }
    }

    function blowCandle(flameGroup) {
        flameGroup.userData.lit = false;
        candlesLit--;

        // 熄灭动画
        gsap.to(flameGroup.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 0.3,
            ease: 'power2.in',
            onComplete: () => {
                // 关闭点光源
                flameGroup.traverse(child => {
                    if (child.isPointLight) {
                        child.intensity = 0;
                    }
                });

                // 添加烟雾效果
                createSmoke(flameGroup.position.clone());
            }
        });

        // 全部熄灭
        if (candlesLit <= 0) {
            setTimeout(() => {
                onAllCandlesOut();
            }, 600);
        }
    }

    function createSmoke(position) {
        const smokeGeo = new THREE.SphereGeometry(0.08, 6, 6);
        const smokeMat = new THREE.MeshBasicMaterial({
            color: 0xAAAAAA,
            transparent: true,
            opacity: 0.6
        });
        const smoke = new THREE.Mesh(smokeGeo, smokeMat);
        smoke.position.copy(position);
        smoke.position.y += 0.1;
        scene.add(smoke);

        gsap.to(smoke.position, { y: position.y + 0.8, duration: 1, ease: 'power2.out' });
        gsap.to(smoke.material, {
            opacity: 0,
            duration: 1,
            ease: 'power2.out',
            onComplete: () => {
                scene.remove(smoke);
                smoke.geometry.dispose();
                smoke.material.dispose();
            }
        });
        gsap.to(smoke.scale, { x: 2, y: 2, z: 2, duration: 1, ease: 'power2.out' });
    }

    function onAllCandlesOut() {
        // 隐藏提示
        if (candleHintEl) {
            gsap.to(candleHintEl, { opacity: 0, duration: 0.3 });
        }

        // 彩纸粒子效果（3D场景内）
        createConfetti();

        // 1.5秒后切换到烟花表演
        setTimeout(() => {
            startFireworksShow();
        }, 1500);
    }

    function createConfetti() {
        const colors = [0x4A90D9, 0x7BB8E8, 0xFFFFFF, 0xA8D4F0, 0x5B9BD5];
        for (let i = 0; i < 30; i++) {
            const geo = new THREE.PlaneGeometry(0.08, 0.08);
            const mat = new THREE.MeshBasicMaterial({
                color: colors[Math.floor(Math.random() * colors.length)],
                transparent: true,
                opacity: 1,
                side: THREE.DoubleSide
            });
            const confetti = new THREE.Mesh(geo, mat);
            confetti.position.set(
                (Math.random() - 0.5) * 2,
                2.5 + Math.random(),
                (Math.random() - 0.5) * 2
            );
            confetti.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            scene.add(confetti);

            gsap.to(confetti.position, {
                y: -1,
                duration: 2 + Math.random() * 2,
                ease: 'power1.in',
                delay: Math.random() * 0.5
            });
            gsap.to(confetti.rotation, {
                x: Math.random() * 10,
                z: Math.random() * 10,
                duration: 3,
                ease: 'power1.in'
            });
            gsap.to(confetti.material, {
                opacity: 0,
                duration: 3,
                delay: 1,
                onComplete: () => {
                    scene.remove(confetti);
                    confetti.geometry.dispose();
                    confetti.material.dispose();
                }
            });
        }
    }

    // ---- 烟花特效表演 ----
    function startFireworksShow() {
        const showEl = document.getElementById('fireworks-show');
        fireworksCanvas = document.getElementById('fireworks-canvas');
        if (!showEl || !fireworksCanvas) return;

        // 停止3D渲染循环
        isRendering = false;
        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }

        // 清空粒子
        rockets = [];
        particles = [];
        sparkles = [];

        // 先显示容器（让浏览器计算布局），再设置canvas尺寸
        showEl.style.display = 'block';

        // 等一帧让布局生效后再初始化canvas
        requestAnimationFrame(() => {
            const dpr = Math.min(window.devicePixelRatio, 2);
            const displayW = fireworksCanvas.clientWidth;
            const displayH = fireworksCanvas.clientHeight;

            // 防止布局仍未生效
            if (displayW === 0 || displayH === 0) {
                requestAnimationFrame(() => startFireworksShow());
                showEl.style.display = 'none';
                return;
            }

            fireworksCanvas.width = displayW * dpr;
            fireworksCanvas.height = displayH * dpr;
            fireworksCtx = fireworksCanvas.getContext('2d');
            fireworksCtx.scale(dpr, dpr);

            const w = displayW;
            const h = displayH;

            // 初始化星空
            stars = [];
            for (let i = 0; i < 120; i++) {
                stars.push({
                    x: Math.random() * w,
                    y: Math.random() * h * 0.7,
                    size: Math.random() * 2 + 0.5,
                    twinkleSpeed: 0.01 + Math.random() * 0.03,
                    twinklePhase: Math.random() * Math.PI * 2,
                    brightness: 0.3 + Math.random() * 0.7
                });
            }

            gsap.fromTo(showEl,
                { opacity: 0 },
                { opacity: 1, duration: 1, ease: 'power2.out' }
            );

            fireworksActive = true;

            // 开始自动发射烟花
            autoLaunchFirework(w, h);

            // 开始渲染循环
            animateFireworks(w, h);
        });
    }

    function autoLaunchFirework(w, h) {
        if (!fireworksActive) return;

        // 随机发射1-2个烟花
        const count = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < count; i++) {
            const delay = Math.random() * 600;
            setTimeout(() => {
                if (!fireworksActive) return;
                launchRocket(w, h);
            }, delay);
        }

        // 下次发射间隔 800-2000ms
        const nextInterval = 800 + Math.random() * 1200;
        setTimeout(() => autoLaunchFirework(w, h), nextInterval);
    }

    function launchRocket(w, h) {
        // 烟花颜色方案（古风：金/红/蓝/紫/粉/白）
        const palettes = [
            ['#FFD700', '#FFA500', '#FF8C00'],       // 金色
            ['#FF4444', '#FF6B6B', '#FF8888'],       // 红色
            ['#4A90D9', '#7BB8E8', '#A8D4F0'],       // 蓝色
            ['#9B59B6', '#C39BD3', '#D7BDE2'],       // 紫色
            ['#FF69B4', '#FFB6C1', '#FFC0CB'],       // 粉色
            ['#FFFFFF', '#F0E68C', '#FAFAD2'],       // 白金
            ['#00CED1', '#48D1CC', '#7FFFD4'],       // 青色
            ['#FF6347', '#FF7F50', '#FFA07A'],       // 珊瑚
        ];
        const palette = palettes[Math.floor(Math.random() * palettes.length)];

        rockets.push({
            x: w * 0.15 + Math.random() * w * 0.7,
            y: h,
            targetY: h * 0.15 + Math.random() * h * 0.35,
            speed: 4 + Math.random() * 3,
            palette: palette,
            trail: [],
            type: Math.random() < 0.3 ? 'ring' : (Math.random() < 0.5 ? 'willow' : 'peony')
        });
    }

    function explodeRocket(rocket, w, h) {
        const count = 60 + Math.floor(Math.random() * 40);
        const palette = rocket.palette;
        const type = rocket.type;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
            let speed, life, gravity;

            if (type === 'willow') {
                speed = 1.5 + Math.random() * 2;
                life = 120 + Math.random() * 60;
                gravity = 0.015;
            } else if (type === 'ring') {
                speed = 3 + Math.random() * 0.5;
                life = 60 + Math.random() * 30;
                gravity = 0.02;
            } else {
                speed = 2 + Math.random() * 3;
                life = 80 + Math.random() * 40;
                gravity = 0.02;
            }

            const color = palette[Math.floor(Math.random() * palette.length)];
            particles.push({
                x: rocket.x,
                y: rocket.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: life,
                maxLife: life,
                color: color,
                size: type === 'willow' ? 2.5 : (1.5 + Math.random() * 1.5),
                gravity: gravity,
                friction: type === 'willow' ? 0.985 : 0.975
            });
        }

        // 中心闪光
        sparkles.push({
            x: rocket.x,
            y: rocket.y,
            size: 15,
            life: 8,
            maxLife: 8,
            color: '#FFFFFF'
        });
    }

    function animateFireworks(w, h) {
        if (!fireworksActive) return;
        fireworksAnimId = requestAnimationFrame(() => animateFireworks(w, h));

        const ctx = fireworksCtx;
        // 半透明覆盖实现拖尾效果
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fillRect(0, 0, w, h);

        const time = Date.now() * 0.001;

        // 绘制星空
        stars.forEach(star => {
            const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * star.twinkleSpeed * 60 + star.twinklePhase));
            const alpha = star.brightness * twinkle;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
            ctx.fill();

            // 大星星加十字光芒
            if (star.size > 1.5) {
                ctx.strokeStyle = `rgba(255, 255, 240, ${alpha * 0.4})`;
                ctx.lineWidth = 0.5;
                const len = star.size * 3;
                ctx.beginPath();
                ctx.moveTo(star.x - len, star.y);
                ctx.lineTo(star.x + len, star.y);
                ctx.moveTo(star.x, star.y - len);
                ctx.lineTo(star.x, star.y + len);
                ctx.stroke();
            }
        });

        // 更新和绘制火箭
        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.trail.push({ x: r.x, y: r.y });
            if (r.trail.length > 8) r.trail.shift();

            r.y -= r.speed;
            // 微微抖动
            r.x += (Math.random() - 0.5) * 0.5;

            // 绘制火箭尾迹
            for (let t = 0; t < r.trail.length; t++) {
                const alpha = (t / r.trail.length) * 0.8;
                ctx.beginPath();
                ctx.arc(r.trail[t].x, r.trail[t].y, 1.5, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 200, 100, ${alpha})`;
                ctx.fill();
            }

            // 到达目标高度 → 爆炸
            if (r.y <= r.targetY) {
                explodeRocket(r, w, h);
                rockets.splice(i, 1);
            }
        }

        // 更新和绘制粒子
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.vx *= p.friction;
            p.vy *= p.friction;
            p.vy += p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.life--;

            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = alpha;
            ctx.fill();
            ctx.globalAlpha = 1;

            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }

        // 更新和绘制中心闪光
        for (let i = sparkles.length - 1; i >= 0; i--) {
            const s = sparkles[i];
            s.life--;
            const alpha = s.life / s.maxLife;
            const size = s.size * (1 - alpha * 0.5);

            ctx.beginPath();
            ctx.arc(s.x, s.y, size, 0, Math.PI * 2);
            const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, size);
            grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            grad.addColorStop(1, `rgba(255, 255, 255, 0)`);
            ctx.fillStyle = grad;
            ctx.fill();

            if (s.life <= 0) {
                sparkles.splice(i, 1);
            }
        }
    }

    function stopFireworks() {
        fireworksActive = false;
        if (fireworksAnimId) {
            cancelAnimationFrame(fireworksAnimId);
            fireworksAnimId = null;
        }
        const showEl = document.getElementById('fireworks-show');
        if (showEl) {
            showEl.style.display = 'none';
        }
        rockets = [];
        particles = [];
        sparkles = [];
        stars = [];
    }

    // ---- 渲染循环 ----
    function animate() {
        if (!isRendering) return;

        animFrameId = requestAnimationFrame(animate);

        // 蜡烛火焰动画
        const time = Date.now() * 0.001;
        flames.forEach((flameGroup, i) => {
            if (flameGroup.userData.lit) {
                flameGroup.rotation.y = Math.sin(time * 3 + i) * 0.2;
                flameGroup.position.y += Math.sin(time * 5 + i) * 0.001;
            }
        });

        // 蛋糕缓慢旋转（始终微微转动）
        if (cakeModel) {
            cakeModel.rotation.y += 0.002;
        }

        controls.update();
        renderer.render(scene, camera);
    }

    function onResize() {
        if (!renderer || !camera || !cakeContainer) return;
        const w = cakeContainer.clientWidth;
        const h = cakeContainer.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    }

    // ---- 关闭 ----
    function close() {
        if (!subSceneEl || !isOpen) return;

        isOpen = false;
        isRendering = false;

        // 停止烟花
        stopFireworks();

        // 先立即停止蛋糕BGM（不依赖playBGM的淡出，更可靠）
        Utils.stopAllBGM();

        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }

        gsap.to(subSceneEl, {
            opacity: 0,
            duration: 0.5,
            ease: 'power2.in',
            onComplete: () => {
                subSceneEl.style.display = 'none';
                destroyThreeScene();
                // 重新播放大树BGM
                Utils.playBGM('tree');
                Utils.eventBus.emit('jade:closed');
            }
        });
    }

    function destroyThreeScene() {
        window.removeEventListener('resize', onResize);

        // 先从DOM移除canvas（安全移除，避免报错）
        if (renderer && renderer.domElement && renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
        }

        // 释放Three.js资源
        if (scene) {
            scene.traverse(obj => {
                if (obj.geometry) obj.geometry.dispose();
                if (obj.material) {
                    if (Array.isArray(obj.material)) {
                        obj.material.forEach(m => m.dispose());
                    } else {
                        obj.material.dispose();
                    }
                }
            });
        }

        // 释放渲染器
        if (renderer) {
            renderer.dispose();
        }

        scene = null;
        camera = null;
        renderer = null;
        controls = null;
        cakeModel = null;
        flames = [];
        candlesLit = totalCandles;
    }

    function destroy() {
        destroyThreeScene();
    }

    return { init, open, close, destroy };
})();
