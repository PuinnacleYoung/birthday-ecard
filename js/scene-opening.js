/**
* scene-opening.js - 开场视频场景
* 视频muted自动播放，用户点击解锁声音
* 视频播完自动触发水墨转场
*/

const SceneOpening = (() => {
    let videoEl = null;
    let hintEl = null;
    let isPlaying = false;
    let onComplete = null;
    let autoPlayStarted = false;

    function init(callback) {
        videoEl = document.getElementById('opening-video');
        hintEl = document.getElementById('touch-hint');
        onComplete = callback;

        if (!videoEl) {
            // 没有视频元素，1秒后直接跳过
            setTimeout(() => { if (onComplete) onComplete(); }, 1000);
            return;
        }

        // 视频播完事件
        videoEl.addEventListener('ended', onVideoEnded);
        videoEl.addEventListener('error', onVideoError);

        // 点击提示：解锁音频（视频本身已经在muted播放了）
        Utils.addTapEvent(hintEl, onTapToUnmute);

        // 自动尝试muted播放
        tryAutoPlay();
    }

    function tryAutoPlay() {
        if (!videoEl) return;

        // 确保视频是muted的（muted视频可以自动播放）
        videoEl.muted = true;
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                isPlaying = true;
                autoPlayStarted = true;
                // 视频已在muted播放，显示"点击开启声音"提示
                showHint();
            }).catch(() => {
                // 即使muted也被浏览器阻止了，显示"轻触开始"提示
                showHint();
            });
        }
    }

    function showHint() {
        if (hintEl) {
            // 更新提示文字
            const hintP = hintEl.querySelector('p');
            const hintIcon = hintEl.querySelector('.touch-icon');
            if (autoPlayStarted) {
                // 视频已经在播了，只需要解锁声音
                if (hintIcon) hintIcon.textContent = '🎶';
                if (hintP) hintP.textContent = '轻触开启声音';
                hintEl.style.background = 'rgba(10, 14, 39, 0.3)';
            } else {
                // 视频还没开始播
                if (hintIcon) hintIcon.textContent = '👆';
                if (hintP) hintP.textContent = '轻触开始';
                hintEl.style.background = 'rgba(10, 14, 39, 0.6)';
            }
            hintEl.style.display = 'flex';
        }
    }

    function hideHint() {
        if (hintEl) {
            gsap.to(hintEl, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    hintEl.style.display = 'none';
                }
            });
        }
    }

    function onTapToUnmute() {
        // 解锁音频上下文
        Utils.unlockAudio();
        hideHint();

        if (!isPlaying && videoEl) {
            // 视频还没在播，尝试带声音播放
            videoEl.muted = false;
            videoEl.currentTime = 0;
            videoEl.play().then(() => {
                isPlaying = true;
            }).catch(() => {
                // 即使带声音播不了，muted也该能播
                videoEl.muted = true;
                    videoEl.play().then(() => {
                        isPlaying = true;
                    }).catch(() => {
                    // 完全无法播放，跳过
                    isPlaying = true;
                    if (onComplete) onComplete();
                });
            });
        } else if (isPlaying && videoEl) {
            // 视频已在muted播放，尝试取消静音
            videoEl.muted = false;
            // 如果取消静音失败，保持muted继续播放
        }

        // 视频自带音效，不需要独立BGM
    }

    function onVideoEnded() {
        isPlaying = false;
        if (onComplete) {
            onComplete();
        }
    }

    function onVideoError() {
        // 视频加载失败，3秒后自动跳过
        console.warn('Opening video failed to load, skipping...');
        setTimeout(() => {
            if (onComplete) onComplete();
        }, 3000);
    }

    function destroy() {
        if (videoEl) {
            videoEl.pause();
            videoEl.removeEventListener('ended', onVideoEnded);
            videoEl.removeEventListener('error', onVideoError);
            videoEl.src = '';
            videoEl.load();
        }
        isPlaying = false;
    }

    return { init, destroy };
})();
