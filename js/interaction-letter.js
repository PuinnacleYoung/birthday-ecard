/**
 * interaction-letter.js - 信笺贺卡交互
 * 点击信笺 → 弹出密封信封 → 点击封印拆开 → 显示贺卡内容 → 点击"封"关闭
 */

const InteractionLetter = (() => {
    let subSceneEl = null;
    let closeBtn = null;
    let sealBtn = null;
    let sealedEl = null;
    let openedEl = null;
    let isOpen = false;
    let isRevealed = false;

    function init() {
        subSceneEl = document.getElementById('sub-letter');
        closeBtn = document.getElementById('letter-close');
        sealBtn = document.getElementById('letter-seal-btn');
        sealedEl = document.getElementById('letter-sealed');
        openedEl = document.getElementById('letter-opened');

        if (!subSceneEl) return;

        // 点击封印拆开信笺
        if (sealBtn) {
            Utils.addTapEvent(sealBtn, revealLetter);
        }

        // 点击"封"按钮关闭
        if (closeBtn) {
            Utils.addTapEvent(closeBtn, close);
        }

        // 点击遮罩也关闭
        subSceneEl.addEventListener('click', (e) => {
            if (e.target === subSceneEl) {
                close();
            }
        });
    }

    function open() {
        if (!subSceneEl || isOpen) return;

        isOpen = true;
        isRevealed = false;

        // 显示密封状态
        if (sealedEl) sealedEl.style.display = 'flex';
        if (openedEl) openedEl.style.display = 'none';
        subSceneEl.style.display = 'flex';

        // 淡入遮罩
        gsap.fromTo(subSceneEl,
            { opacity: 0 },
            { opacity: 1, duration: 0.4, ease: 'power2.out' }
        );

        // 信封弹入动画
        const envelope = sealedEl ? sealedEl.querySelector('.letter-envelope') : null;
        if (envelope) {
            gsap.fromTo(envelope,
                { scale: 0.8, y: 30 },
                { scale: 1, y: 0, duration: 0.6, ease: 'back.out(1.4)', delay: 0.2 }
            );
        }

        // 封印脉动
        if (sealBtn) {
            gsap.fromTo(sealBtn,
                { scale: 1 },
                { scale: 1.1, duration: 0.8, ease: 'power2.inOut', yoyo: true, repeat: -1, delay: 0.8 }
            );
        }

        // 信笺不打断大树BGM
    }

    function revealLetter() {
        if (isRevealed || !sealedEl || !openedEl) return;
        isRevealed = true;

        // 停止封印脉动
        if (sealBtn) {
            gsap.killTweensOf(sealBtn);
        }

        // 信封淡出
        const envelope = sealedEl.querySelector('.letter-envelope');
        if (envelope) {
            gsap.to(envelope, {
                scale: 0.9,
                opacity: 0,
                duration: 0.3,
                ease: 'power2.in',
                onComplete: () => {
                    sealedEl.style.display = 'none';

                    // 显示信笺内容
                    openedEl.style.display = 'flex';
                    const card = openedEl.querySelector('.letter-card');
                    if (card) {
                        gsap.fromTo(card,
                            { scale: 0.8, y: 30, opacity: 0 },
                            { scale: 1, y: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.4)' }
                        );
                    }
                }
            });
        }
    }

    function close() {
        if (!subSceneEl || !isOpen) return;

        // 如果信笺已展开，先收缩卡片
        if (isRevealed && openedEl) {
            const card = openedEl.querySelector('.letter-card');
            if (card) {
                gsap.to(card, {
                    scale: 0.8,
                    y: 30,
                    opacity: 0,
                    duration: 0.3,
                    ease: 'power2.in'
                });
            }
        }

        // 遮罩淡出
        gsap.to(subSceneEl, {
            opacity: 0,
            duration: 0.4,
            ease: 'power2.in',
            delay: 0.1,
            onComplete: () => {
                subSceneEl.style.display = 'none';
                isOpen = false;
                isRevealed = false;

                // 重置封印动画
                if (sealBtn) {
                    gsap.killTweensOf(sealBtn);
                    gsap.set(sealBtn, { scale: 1 });
                }

                // 信笺不打断BGM
                Utils.eventBus.emit('letter:closed');
            }
        });
    }

    function destroy() {
        isOpen = false;
        isRevealed = false;
    }

    return { init, open, close, destroy };
})();
