/**
 * scene-noodles.js - 长寿面场景
 * 一个视频：面+筷子都在画面中
 * 初始：视频暂停在第1帧（显示面和筷子）
 * 用户点击筷子区域 → 视频从头播放吃面动画 → 播完转场
 */

const SceneNoodles = (() => {
    let videoEl = null;
    let noodlesScene = null;
    let chopstickArea = null;
    let hintEl = null;
    let onComplete = null;
    let isEating = false;
    let videoLoaded = false;

    function init(callback) {
        videoEl = document.getElementById('noodles-video');
        noodlesScene = document.getElementById('scene-noodles');
        chopstickArea = document.getElementById('chopstick-area');
        hintEl = document.querySelector('.noodles-hint');
        onComplete = callback;

        if (!videoEl) return;

        // 视频加载完成 → 暂停在第1帧
        videoEl.addEventListener('loadeddata', onVideoLoaded);
        videoEl.addEventListener('error', onVideoError);

        // 视频播完 → 转场
        videoEl.addEventListener('ended', onVideoEnded);

        // 点击筷子区域
        if (chopstickArea) {
            Utils.addTapEvent(chopstickArea, onChopstickTap);
        } else {
            // 没有单独的筷子区域，点击整个画面也行
            Utils.addTapEvent(noodlesScene, onChopstickTap);
        }
    }

    function onVideoLoaded() {
        videoLoaded = true;
        // 暂停在第1帧，显示"点击筷子吃面"
        videoEl.pause();
        videoEl.currentTime = 0;
    }

    function startScene() {
        if (!videoEl) {
            // 没有视频，3秒后跳过
            setTimeout(() => { if (onComplete) onComplete(); }, 3000);
            return;
        }

        if (videoLoaded) {
            // 已加载，暂停在第1帧
            videoEl.currentTime = 0;
            videoEl.pause();
        } else {
            // 还没加载好，尝试加载
            videoEl.load();
        }
    }

    function onChopstickTap() {
        if (isEating) return;
        isEating = true;

        // 隐藏提示和筷子区域高亮
        if (hintEl) {
            gsap.to(hintEl, { opacity: 0, duration: 0.3 });
        }
        if (chopstickArea) {
            gsap.to(chopstickArea, { opacity: 0, duration: 0.3 });
        }

        // 从头播放视频
        if (videoEl) {
            videoEl.currentTime = 0;
            videoEl.muted = false;
            const playPromise = videoEl.play();
            if (playPromise !== undefined) {
                playPromise.catch(() => {
                    // 带声音播不了，muted再试
                    videoEl.muted = true;
                    videoEl.play().catch(() => {
                        // 完全播不了，3秒后跳过
                        setTimeout(() => {
                            if (onComplete) onComplete();
                        }, 3000);
                    });
                });
            }
            // 启动视频末尾淡出监控
        }
    }

    function onVideoEnded() {
        isEating = false;
        if (onComplete) {
            onComplete();
        }
    }

    function onVideoError() {
        console.warn('Noodles video failed to load, skipping...');
        setTimeout(() => {
            if (onComplete) onComplete();
        }, 3000);
    }

    function destroy() {
        if (videoEl) {
            videoEl.pause();
            videoEl.removeEventListener('loadeddata', onVideoLoaded);
            videoEl.removeEventListener('error', onVideoError);
            videoEl.removeEventListener('ended', onVideoEnded);
            videoEl.src = '';
            videoEl.load();
        }
        isEating = false;
        videoLoaded = false;
    }

    return { init, startScene, destroy };
})();
