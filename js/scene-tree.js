/**
 * scene-tree.js - 大树枢纽页
 * 古风大树背景 + 花瓣Canvas粒子 + 4个可交互元素
 */

const SceneTree = (() => {
    let canvas = null;
    let ctx = null;
    let petals = [];
    let animFrameId = null;
    let isActive = false;

    // 花瓣配置
    const PETAL_COUNT = 35;
    const PETAL_COLORS = [
        'rgba(255, 183, 197, 0.7)',  // 樱花粉
        'rgba(255, 218, 185, 0.6)',  // 杏花色
        'rgba(255, 192, 203, 0.5)',  // 粉红
        'rgba(255, 215, 0, 0.3)',    // 金色
    ];

    // ---- 花瓣粒子 ----
    class Petal {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * (canvas ? canvas.width : 390);
            this.y = -20 - Math.random() * 100;
            this.size = 4 + Math.random() * 8;
            this.speedY = 0.3 + Math.random() * 0.8;
            this.speedX = -0.2 + Math.random() * 0.4;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = -1 + Math.random() * 2;
            this.opacity = 0.3 + Math.random() * 0.5;
            this.color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
            this.swingAmplitude = 0.5 + Math.random() * 1.5;
            this.swingSpeed = 0.02 + Math.random() * 0.03;
            this.phase = Math.random() * Math.PI * 2;
        }

        update() {
            this.y += this.speedY;
            this.phase += this.swingSpeed;
            this.x += this.speedX + Math.sin(this.phase) * this.swingAmplitude;
            this.rotation += this.rotationSpeed;

            // Off screen: reset
            if (this.y > (canvas ? canvas.height : 900) + 20) {
                this.reset();
            }
        }

        draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate((this.rotation * Math.PI) / 180);
            ctx.globalAlpha = this.opacity;

            // 花瓣形状：椭圆
            ctx.beginPath();
            ctx.ellipse(0, 0, this.size * 0.5, this.size, 0, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();

            // 花瓣纹理线
            ctx.beginPath();
            ctx.moveTo(0, -this.size * 0.8);
            ctx.quadraticCurveTo(this.size * 0.2, 0, 0, this.size * 0.8);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 0.5;
            ctx.stroke();

            ctx.restore();
        }
    }

    // ---- 初始化 ----
    function init() {
        canvas = document.getElementById('petal-canvas');
        if (!canvas) return;

        ctx = canvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // 创建花瓣
        for (let i = 0; i < PETAL_COUNT; i++) {
            const petal = new Petal();
            // Randomize initial positions
            petal.y = Math.random() * (canvas.height || 900);
            petals.push(petal);
        }

        // 绑定交互元素点击
        bindElements();
    }

    function resizeCanvas() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function bindElements() {
        const elements = document.querySelectorAll('.tree-element');
        elements.forEach(el => {
            Utils.addTapEvent(el, () => {
                const interaction = el.getAttribute('data-interaction');
                if (interaction) {
                    // 点击反馈动画
                    gsap.fromTo(el, 
                        { scale: 1 }, 
                        { scale: 1.2, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' }
                    );
                    // 通知 main.js 打开对应子场景
                    Utils.eventBus.emit('tree:interaction', interaction);
                }
            });
        });
    }

    // ---- 动画循环 ----
    function startAnimation() {
        if (isActive) return;
        isActive = true;
        animate();
    }

    function stopAnimation() {
        isActive = false;
        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }
    }

    function animate() {
        if (!isActive || !ctx || !canvas) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        petals.forEach(petal => {
            petal.update();
            petal.draw(ctx);
        });

        animFrameId = requestAnimationFrame(animate);
    }

    // ---- 显示/隐藏 ----
    function show() {
        const scene = document.getElementById('scene-tree');
        if (scene) {
            scene.style.display = 'block';
            startAnimation();
        }
    }

    function hide() {
        stopAnimation();
    }

    function destroy() {
        stopAnimation();
        petals = [];
        window.removeEventListener('resize', resizeCanvas);
    }

    return { init, show, hide, destroy, startAnimation, stopAnimation };
})();
