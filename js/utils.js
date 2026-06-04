/**
 * utils.js - 工具函数
 * 资源预加载、进度条、微信检测、iOS dvh修复、占位素材生成
 */

const Utils = (() => {
    // ---- 微信环境检测 ----
    const isWechat = /MicroMessenger/i.test(navigator.userAgent);
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isAndroid = /Android/i.test(navigator.userAgent);

    // ---- iOS dvh 修复 ----
    function fixIosHeight() {
        const setVH = () => {
            const vh = window.innerHeight * 0.01;
            document.documentElement.style.setProperty('--vh', `${vh}px`);
        };
        setVH();
        window.addEventListener('resize', setVH);
        window.addEventListener('orientationchange', () => {
            setTimeout(setVH, 100);
        });
    }

    // ---- 资源预加载 ----
    function preloadAssets(assets, onProgress, onComplete) {
        let loaded = 0;
        const total = assets.length;

        if (total === 0) {
            onComplete && onComplete();
            return;
        }

        assets.forEach(url => {
            const ext = url.split('.').pop().toLowerCase();
            let el;

            if (['mp4', 'webm'].includes(ext)) {
                el = document.createElement('video');
                el.preload = 'auto';
                el.muted = true;
                el.src = url;
                el.oncanplaythrough = () => onItemDone();
                el.onerror = () => onItemDone(); // Continue even on error
                el.load();
            } else if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
                el = new Image();
                el.onload = () => onItemDone();
                el.onerror = () => onItemDone();
                el.src = url;
            } else if (['mp3', 'wav', 'ogg'].includes(ext)) {
                // Audio preloaded by Howler.js, just count it
                onItemDone();
            } else {
                onItemDone();
            }
        });

        function onItemDone() {
            loaded++;
            const pct = Math.round((loaded / total) * 100);
            onProgress && onProgress(pct);
            if (loaded >= total) {
                onComplete && onComplete();
            }
        }
    }

    // ---- 进度条更新 ----
    function updateLoadingBar(percent) {
        const bar = document.getElementById('loading-bar');
        const text = document.getElementById('loading-percent');
        if (bar) bar.style.width = percent + '%';
        if (text) text.textContent = percent + '%';
    }

    // ---- 触摸/点击事件兼容 ----
    function addTapEvent(el, handler) {
        if (!el) return;
        let touchStartY = 0;
        let touchStartX = 0;
        let lastFireTime = 0;
        const FIRE_COOLDOWN = 300; // 防止touch+click双触发

        function fireHandler(e) {
            const now = Date.now();
            if (now - lastFireTime < FIRE_COOLDOWN) return;
            lastFireTime = now;
            handler(e);
        }

        el.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        el.addEventListener('touchend', (e) => {
            const touch = e.changedTouches[0];
            const dx = Math.abs(touch.clientX - touchStartX);
            const dy = Math.abs(touch.clientY - touchStartY);
            // Only fire if finger didn't move much (not a scroll)
            if (dx < 10 && dy < 10) {
                fireHandler(e);
            }
        }, { passive: true });

        // Mouse click for desktop testing
        el.addEventListener('click', (e) => {
            fireHandler(e);
        });
    }

    // ---- 音频管理 (基于Howler.js) ----
    const bgmInstances = {};
    let currentBGM = null;
    let audioInitialized = false;
    let pausedBGMKey = null; // 被暂停的BGM key，用于恢复

    function initBGM(config) {
        Object.keys(config).forEach(key => {
            const src = config[key];
            const bgm = new Howl({
                src: [src],
                loop: true,
                volume: 0.6,
                preload: true,
                html5: true // Better mobile compatibility
            });

            bgmInstances[key] = bgm;

            bgm.on('loaderror', (id, err) => {
                console.warn(`[BGM] Load error [${key}]:`, err);
            });

            bgm.on('playerror', (id, err) => {
                console.warn(`[BGM] Play error [${key}]:`, err);
                setTimeout(() => {
                    bgm.load();
                    bgm.play();
                }, 500);
            });
        });
    }

    function playBGM(key) {
        if (!bgmInstances[key]) return;
        if (currentBGM === key && bgmInstances[key].playing()) return;

        // 先解锁音频上下文
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
            Howler.ctx.resume();
        }

        // 停止当前BGM
        if (currentBGM && bgmInstances[currentBGM] && currentBGM !== key) {
            const prevKey = currentBGM;
            const prevVol = bgmInstances[prevKey].volume();
            bgmInstances[prevKey].fade(prevVol, 0, 300);
            setTimeout(() => {
                if (bgmInstances[prevKey]) {
                    bgmInstances[prevKey].stop();
                }
            }, 350);
        }

        // 播放新BGM
        currentBGM = key;
        pausedBGMKey = null;
        const bgm = bgmInstances[key];

        // html5模式下stop()后再play()不可靠，只在播放中才stop
        if (bgm.playing()) {
            bgm.stop();
        }
        bgm.seek(0);
        bgm.volume(0.6);
        bgm.play();

        // 800ms后检查是否真的在播放
        setTimeout(() => {
            const isPlaying = bgm.playing();
            const vol = bgm.volume();
            if (currentBGM === key && !isPlaying) {
                if (Howler.ctx && Howler.ctx.state === 'suspended') {
                    Howler.ctx.resume();
                }
                bgm.seek(0);
                bgm.volume(0.6);
                bgm.play();
            }
            // 如果播放了但音量还是0，强制设回来
            if (isPlaying && vol < 0.01) {
                bgm.volume(0.6);
            }
        }, 800);
    }

    // 暂停当前BGM（不切换，记住以便恢复）
    function pauseBGM() {
        if (!currentBGM || !bgmInstances[currentBGM]) return;
        pausedBGMKey = currentBGM;
        const key = currentBGM;
        const vol = bgmInstances[key].volume();
        bgmInstances[key].fade(vol, 0, 400);
        setTimeout(() => {
            if (bgmInstances[key]) {
                bgmInstances[key].stop(); // stop比pause更彻底
            }
        }, 450);
        currentBGM = null;
    }

    // 恢复之前被暂停的BGM，返回是否成功
    function resumeBGM() {
        if (!pausedBGMKey || !bgmInstances[pausedBGMKey]) return false;
        const key = pausedBGMKey;
        currentBGM = key;
        pausedBGMKey = null;

        // 确保音频上下文已解锁
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
            Howler.ctx.resume();
        }

        const bgm = bgmInstances[key];
        bgm.seek(0);
        bgm.volume(0.6);
        bgm.play();

        // 800ms后检查播放状态
        setTimeout(() => {
            const isPlaying = bgm.playing();
            const vol = bgm.volume();
            if (currentBGM === key && !isPlaying) {
                if (Howler.ctx && Howler.ctx.state === 'suspended') {
                    Howler.ctx.resume();
                }
                bgm.seek(0);
                bgm.volume(0.6);
                bgm.play();
            }
            if (isPlaying && vol < 0.01) {
                bgm.volume(0.6);
            }
        }, 800);

        return true;
    }

    function stopAllBGM() {
        Object.values(bgmInstances).forEach(howl => {
            howl.stop();
        });
        currentBGM = null;
        pausedBGMKey = null;
    }

    function unlockAudio() {
        if (audioInitialized) return;
        audioInitialized = true;

        // Resume Howler audio context
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
            Howler.ctx.resume();
        }

        // Play a silent sound to unlock
        const silent = new Howl({
            src: ['data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='],
            volume: 0
        });
        silent.play();
        silent.unload();
    }

    // ---- 简易事件总线 ----
    const eventBus = {
        _handlers: {},
        on(event, handler) {
            if (!this._handlers[event]) this._handlers[event] = [];
            this._handlers[event].push(handler);
        },
        off(event, handler) {
            if (!this._handlers[event]) return;
            this._handlers[event] = this._handlers[event].filter(h => h !== handler);
        },
        emit(event, data) {
            if (!this._handlers[event]) return;
            this._handlers[event].forEach(h => h(data));
        }
    };

    return {
        isWechat,
        isIOS,
        isAndroid,
        fixIosHeight,
        preloadAssets,
        updateLoadingBar,
        addTapEvent,
        initBGM,
        playBGM,
        pauseBGM,
        resumeBGM,
        stopAllBGM,
        unlockAudio,
        eventBus
    };
})();
