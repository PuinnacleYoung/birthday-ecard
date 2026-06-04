/**
 * interaction-fish.js - 金鱼交互
 * 点击金鱼 → 全屏视频播放 → 播完自动转场回大树
 */

const InteractionFish = (() => {
    let videoEl = null;
    let subSceneEl = null;
    let backBtn = null;
    let isPlaying = false;

    function init() {
        subSceneEl = document.getElementById('sub-fish');
        videoEl = document.getElementById('fish-video');
        backBtn = document.querySelector('.back-btn-fish');

        if (!subSceneEl || !videoEl) return;

        // 视频播完自动关闭
        videoEl.addEventListener('ended', onVideoEnded);
        videoEl.addEventListener('error', onVideoError);

        // 返回按钮
        if (backBtn) {
            Utils.addTapEvent(backBtn, close);
        }
    }

    function open() {
        if (!subSceneEl || !videoEl) return;

        isPlaying = true;
        subSceneEl.style.display = 'block';

        // 淡入
        gsap.fromTo(subSceneEl, 
            { opacity: 0 }, 
            { opacity: 1, duration: 0.5, ease: 'power2.out' }
        );

        // 播放视频
        videoEl.currentTime = 0;
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
            playPromise.catch(() => {
                videoEl.muted = true;
                videoEl.play().catch(() => {
                    // Fallback
                    setTimeout(() => close(), 3000);
                });
            });
        }

        // 鱼缸视频自带音效，暂停大树BGM
        Utils.pauseBGM();
    }

    function onVideoEnded() {
        isPlaying = false;
        close();
    }

    function onVideoError() {
        console.warn('Fish video failed to load, auto-closing...');
        setTimeout(() => close(), 2000);
    }

    function close() {
        if (!subSceneEl) return;

        isPlaying = false;
        if (videoEl) {
            videoEl.pause();
            videoEl.muted = true;        // 释放iOS音频焦点
            videoEl.currentTime = 0;     // 重置视频位置
        }

        // 淡出
        gsap.to(subSceneEl, {
            opacity: 0,
            duration: 0.5,
            ease: 'power2.in',
            onComplete: () => {
                subSceneEl.style.display = 'none';
                // 直接重新播放大树BGM
                Utils.playBGM('tree');
                Utils.eventBus.emit('fish:closed');
            }
        });
    }

    function destroy() {
        if (videoEl) {
            videoEl.pause();
            videoEl.removeEventListener('ended', onVideoEnded);
            videoEl.removeEventListener('error', onVideoError);
            videoEl.src = '';
            videoEl.load();
        }
    }

    return { init, open, close, destroy };
})();
