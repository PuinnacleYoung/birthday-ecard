/**
 * main.js - 核心调度器
 * 场景切换、水墨转场、多BGM管理、全局状态、微信兼容
 */

const App = (() => {
    // ---- 场景状态 ----
    const SCENES = {
        LOADING: 'loading',
        OPENING: 'opening',
        NOODLES: 'noodles',
        TREE: 'tree'
    };

    const SUB_SCENES = {
        FISH: 'fish',
        TURTLE: 'turtle',
        LETTER: 'letter',
        JADE: 'jade'
    };

    let currentScene = SCENES.LOADING;
    let currentSubScene = null;

    // ---- BGM配置 ----
    // 开场和长寿面：视频自带音效，不需要独立BGM
    // 鱼：视频自带音效，暂停大树BGM，退出后恢复
    // 乌龟、信笺：不打断大树BGM
    const BGM_CONFIG = {
        tree:    'assets/audio/bgm-tree.m4a',    // 大树枢纽页BGM（持续播放）
        cake:    'assets/audio/bgm-cake.m4a'     // 蛋糕页BGM（用户提供）
    };

    // ---- 初始化 ----
    function init() {
        // iOS dvh修复
        Utils.fixIosHeight();

        // 初始化BGM
        Utils.initBGM(BGM_CONFIG);

        // 初始化各场景
        SceneOpening.init(() => onOpeningComplete());
        SceneNoodles.init(() => onNoodlesComplete());
        SceneTree.init();

        InteractionFish.init();
        InteractionTurtle.init();
        InteractionLetter.init();
        InteractionJade.init();

        // 监听大树交互事件
        Utils.eventBus.on('tree:interaction', onTreeInteraction);
        Utils.eventBus.on('fish:closed', onSubSceneClosed);
        Utils.eventBus.on('turtle:closed', onSubSceneClosed);
        Utils.eventBus.on('letter:closed', onSubSceneClosed);
        Utils.eventBus.on('jade:closed', onSubSceneClosed);

        // 预加载资源
        preloadAndStart();
    }

    // ---- 预加载 ----
    function preloadAndStart() {
        const assets = [
            'assets/gufeng/tree-bg.png',
            'assets/gufeng/fish.png',
            'assets/gufeng/turtle.png',
            'assets/gufeng/letter.png',
            'assets/gufeng/jade.png',
            'assets/gufeng/turtle-blank.png',
            'assets/gufeng/turtle-text.png',
            'assets/gufeng/clue-note.png'
        ];

        Utils.preloadAssets(
            assets,
            (percent) => {
                Utils.updateLoadingBar(percent);
            },
            () => {
                // 加载完成
                setTimeout(() => {
                    hideLoadingScreen(() => {
                        showScene(SCENES.OPENING);
                    });
                }, 500);
            }
        );

        // 安全超时：5秒后强制开始
        setTimeout(() => {
            if (currentScene === SCENES.LOADING) {
                hideLoadingScreen(() => {
                    showScene(SCENES.OPENING);
                });
            }
        }, 5000);
    }

    // ---- 加载画面 ----
    function hideLoadingScreen(callback) {
        const loadingScreen = document.getElementById('loading-screen');
        if (!loadingScreen) {
            callback && callback();
            return;
        }

        gsap.to(loadingScreen, {
            opacity: 0,
            duration: 0.6,
            ease: 'power2.in',
            onComplete: () => {
                loadingScreen.style.display = 'none';
                callback && callback();
            }
        });
    }

    // ---- 场景切换 ----
    function showScene(sceneName) {
        const prevScene = currentScene;
        currentScene = sceneName;

        // 交叉溶解转场
        crossFadeTransition(prevScene, sceneName);
    }

    function showSceneElement(sceneName) {
        switch (sceneName) {
            case SCENES.OPENING:
                showElement('scene-opening');
                // 开场BGM在用户点击提示后播放（需要解锁音频）
                break;
            case SCENES.NOODLES:
                showElement('scene-noodles');
                SceneNoodles.startScene();
                // 视频自带音效，不需要独立BGM
                break;
            case SCENES.TREE:
                showElement('scene-tree');
                SceneTree.show();
                Utils.playBGM('tree');
                break;
        }
    }

    function hideSceneElement(sceneName) {
        switch (sceneName) {
            case SCENES.LOADING:
                // Already handled by hideLoadingScreen
                break;
            case SCENES.OPENING:
                SceneOpening.destroy();
                hideElement('scene-opening');
                break;
            case SCENES.NOODLES:
                SceneNoodles.destroy();
                hideElement('scene-noodles');
                break;
            case SCENES.TREE:
                SceneTree.hide();
                break;
        }
    }

    function showElement(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'block';
    }

    function hideElement(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    }

    // ---- 交叉溶解转场（cross-fade） ----
    // 下一个场景在底下显示，当前场景淡出，露出下一个场景
    // 不会出现蓝色/空白背景
    function crossFadeTransition(prevScene, nextScene) {
        const prevEl = (prevScene && prevScene !== SCENES.LOADING)
            ? document.getElementById('scene-' + prevScene) : null;
        const nextEl = nextScene ? document.getElementById('scene-' + nextScene) : null;

        if (!prevEl) {
            // 没有上一个场景（首次加载后），简单淡入
            if (nextEl) gsap.set(nextEl, { opacity: 0 });
            showSceneElement(nextScene);
            if (nextEl) {
                gsap.to(nextEl, {
                    opacity: 1,
                    duration: 1,
                    ease: 'power2.inOut'
                });
            }
            return;
        }

        // 1. 先在底下显示下一个场景（全不透明）
        if (nextEl) gsap.set(nextEl, { opacity: 1 });
        showSceneElement(nextScene);

        // 2. Z-index管理：当前场景在上层，下一场景在下层
        prevEl.style.zIndex = 2;
        if (nextEl) nextEl.style.zIndex = 1;

        // 3. 淡出当前场景，自然露出底下的下一个场景
        gsap.to(prevEl, {
            opacity: 0,
            duration: 1,
            ease: 'power2.inOut',
            onComplete: () => {
                // 清理：隐藏旧场景，重置z-index
                hideSceneElement(prevScene);
                prevEl.style.zIndex = '';
                if (nextEl) nextEl.style.zIndex = '';
            }
        });
    }

    // ---- 场景回调 ----
    function onOpeningComplete() {
        showScene(SCENES.NOODLES);
    }

    function onNoodlesComplete() {
        showScene(SCENES.TREE);
    }

    // ---- 大树交互 ----
    function onTreeInteraction(interaction) {
        if (currentSubScene) return; // 已有子场景打开

        currentSubScene = interaction;

        switch (interaction) {
            case 'fish':
                InteractionFish.open();
                break;
            case 'turtle':
                InteractionTurtle.open();
                break;
            case 'letter':
                InteractionLetter.open();
                break;
            case 'jade':
                InteractionJade.open();
                break;
        }
    }

    function onSubSceneClosed() {
        currentSubScene = null;
    }

    // ---- 启动 ----
    // DOM Ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return {
        showScene,
        currentScene: () => currentScene,
        currentSubScene: () => currentSubScene
    };
})();
