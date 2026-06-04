/**
 * interaction-turtle.js - 乌龟刮刮乐交互
 * 点击乌龟 → 弹出刮刮乐Canvas → 触摸擦除 → 显示有字龟壳 → 回大树
 */

const InteractionTurtle = (() => {
    let subSceneEl = null;
    let canvas = null;
    let ctx = null;
    let backBtn = null;
    let isScratching = false;
    let isComplete = false;
    let blankImg = null;

    // 擦除阈值：60%后自动完成
    const SCRATCH_THRESHOLD = 0.6;

    function init() {
        subSceneEl = document.getElementById('sub-turtle');
        canvas = document.getElementById('scratch-canvas');
        backBtn = document.querySelector('.back-btn-turtle');

        if (!subSceneEl || !canvas) return;

        ctx = canvas.getContext('2d');

        // 触摸事件（手机）
        canvas.addEventListener('touchstart', onScratchStart, { passive: false });
        canvas.addEventListener('touchmove', onScratchMove, { passive: false });
        canvas.addEventListener('touchend', onScratchEnd, false);

        // 鼠标事件（电脑）
        canvas.addEventListener('mousedown', onScratchStart, false);
        canvas.addEventListener('mousemove', onScratchMove, false);
        canvas.addEventListener('mouseup', onScratchEnd, false);
        canvas.addEventListener('mouseleave', onScratchEnd, false);

        // 返回按钮
        if (backBtn) {
            Utils.addTapEvent(backBtn, close);
        }
    }

    function open() {
        if (!subSceneEl) return;

        isComplete = false;
        subSceneEl.style.display = 'block';

        // 淡入
        gsap.fromTo(subSceneEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.5, ease: 'power2.out' }
        );

        // 设置Canvas尺寸并绘制无字龟壳
        setupCanvas();

        // 乌龟不打断大树BGM
    }

    function setupCanvas() {
        if (!canvas || !ctx) return;

        // 等DOM布局完成后再获取尺寸，避免offsetWidth=0
        requestAnimationFrame(() => {
            const cardEl = canvas.parentElement;
            const w = cardEl.offsetWidth;
            const h = cardEl.offsetHeight;

            if (w === 0 || h === 0) {
                console.warn('[Turtle] scratch-card size is 0, retrying...');
                requestAnimationFrame(() => setupCanvas());
                return;
            }

            canvas.width = w;
            canvas.height = h;

            // 绘制无字龟壳素材
            blankImg = new Image();
            blankImg.crossOrigin = 'anonymous';
            blankImg.onload = () => {
                // 用和CSS object-fit:cover一致的方式绘制
                drawImageCover(ctx, blankImg, 0, 0, w, h);
            };
            blankImg.onerror = () => {
                // 占位：绘制一个纯色龟壳
                drawPlaceholderShell(w, h);
            };
            blankImg.src = 'assets/gufeng/turtle-blank.png';
        });
    }

    // 模拟CSS object-fit:cover的绘制方式
    function drawImageCover(ctx, img, x, y, w, h) {
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = w / h;
        let sx, sy, sw, sh;

        if (imgRatio > canvasRatio) {
            // 图片更宽，裁剪左右
            sh = img.naturalHeight;
            sw = sh * canvasRatio;
            sx = (img.naturalWidth - sw) / 2;
            sy = 0;
        } else {
            // 图片更高，裁剪上下
            sw = img.naturalWidth;
            sh = sw / canvasRatio;
            sx = 0;
            sy = (img.naturalHeight - sh) / 2;
        }

        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    }

    function drawPlaceholderShell(w, h) {
        // 绘制占位龟壳（渐变圆）
        const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
        gradient.addColorStop(0, '#6B8E4E');
        gradient.addColorStop(0.7, '#4A6B2E');
        gradient.addColorStop(1, '#3D5A26');

        ctx.beginPath();
        ctx.ellipse(w/2, h/2, w * 0.45, h * 0.45, 0, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // 龟壳纹理
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
            const angle = (i * 60 * Math.PI) / 180;
            ctx.beginPath();
            ctx.moveTo(w/2, h/2);
            ctx.lineTo(w/2 + Math.cos(angle) * w * 0.4, h/2 + Math.sin(angle) * h * 0.4);
            ctx.stroke();
        }

        // 中心提示
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '16px PingFang SC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('刮一刮', w/2, h/2);
    }

    // ---- 擦除逻辑 ----
    function onScratchStart(e) {
        e.preventDefault();
        isScratching = true;
        scratch(e);
    }

    function onScratchMove(e) {
        e.preventDefault();
        if (!isScratching || isComplete) return;
        scratch(e);
    }

    function onScratchEnd(e) {
        isScratching = false;
    }

    function scratch(e) {
        if (!ctx || isComplete) return;

        const rect = canvas.getBoundingClientRect();
        let x, y;

        if (e.touches && e.touches.length > 0) {
            x = e.touches[0].clientX - rect.left;
            y = e.touches[0].clientY - rect.top;
        } else if (e.clientX !== undefined) {
            x = e.clientX - rect.left;
            y = e.clientY - rect.top;
        } else {
            return;
        }

        // 考虑Canvas缩放比
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        x *= scaleX;
        y *= scaleY;

        // 擦除：圆形笔刷
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // 节流检查擦除比例（不要每次都检查，性能优化）
        if (Math.random() < 0.15) {
            checkScratchProgress();
        }
    }

    function checkScratchProgress() {
        if (!ctx || isComplete) return;

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        let transparent = 0;
        const total = pixels.length / 4;

        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] === 0) transparent++;
        }

        const ratio = transparent / total;
        if (ratio >= SCRATCH_THRESHOLD) {
            completeScratch();
        }
    }

    function completeScratch() {
        isComplete = true;

        // 淡出Canvas，底层图片自然露出
        gsap.to(canvas, {
            opacity: 0,
            duration: 0.6,
            ease: 'power2.out',
            onComplete: () => {
                canvas.style.opacity = '0';
                // 底层有字龟壳图片已经可见，无需额外操作

                // 2.5秒后自动回大树
                setTimeout(() => close(), 2500);
            }
        });
    }

    function close() {
        if (!subSceneEl) return;

        gsap.to(subSceneEl, {
            opacity: 0,
            duration: 0.5,
            ease: 'power2.in',
            onComplete: () => {
                subSceneEl.style.display = 'none';
                // 重置Canvas
                if (canvas) {
                    canvas.style.opacity = '1';
                    ctx && ctx.clearRect(0, 0, canvas.width, canvas.height);
                }
                // 乌龟不打断BGM，大树BGM一直在播
                Utils.eventBus.emit('turtle:closed');
            }
        });
    }

    function destroy() {
        if (canvas) {
            canvas.removeEventListener('mousedown', onScratchStart);
            canvas.removeEventListener('mousemove', onScratchMove);
            canvas.removeEventListener('mouseup', onScratchEnd);
            canvas.removeEventListener('mouseleave', onScratchEnd);
            canvas.removeEventListener('touchstart', onScratchStart);
            canvas.removeEventListener('touchmove', onScratchMove);
            canvas.removeEventListener('touchend', onScratchEnd);
        }
    }

    return { init, open, close, destroy };
})();
