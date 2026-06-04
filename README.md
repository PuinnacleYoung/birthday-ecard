# 🏮 古风生辰贺卡 H5

> 一款古风生日主题电子贺卡，微信分享链接，手机直接打开。

## 交互流程

```
开场视频(自动播) → 水墨转场 → 长寿面(点筷子) → 水墨转场 → 大树枢纽页
                                                           ├─ 🐟 金鱼 → 全屏视频 → 回大树
                                                           ├─ 🐢 乌龟 → 刮刮乐 → 回大树  
                                                           ├─ 📜 信笺 → 贺卡弹窗 → 回大树
                                                           └─ 🌀 玉佩 → 3D蛋糕 → 吹蜡烛 → "生辰快乐！"纸条
```

## 本地测试

1. 进入项目目录
2. 启动本地服务器（任选一种）：
   ```bash
   # Python
   python -m http.server 8080
   
   # Node.js (需安装 npx)
   npx serve -p 8080
   
   # VS Code: 安装 Live Server 扩展，右键 index.html → Open with Live Server
   ```
3. 浏览器打开 `http://localhost:8080`
4. 手机测试：确保电脑和手机在同一WiFi，访问 `http://你的电脑IP:8080`

> ⚠️ 直接双击打开 `index.html` 可能无法加载视频/3D模型等资源，必须通过HTTP服务器访问。

## 素材替换指南

### 目录结构

```
assets/
├── models/           # 3D蛋糕模型
│   └── cake.fbx      # ← 替换为你的FBX蛋糕模型
├── videos/           # 视频文件
│   ├── opening.mp4   # ← 开场视频
│   ├── noodles-idle.mp4  # ← 长寿面静止画面视频
│   ├── noodles-eat.mp4   # ← 吃面视频
│   └── fish-video.mp4    # ← 金鱼视频
├── gufeng/           # 古风素材
│   ├── tree-bg.jpg       # ← 大树背景图（9:16竖屏最佳）
│   ├── fish.png          # ← 金鱼元素图（透明PNG）
│   ├── turtle.png        # ← 乌龟元素图（透明PNG）
│   ├── turtle-blank.png  # ← 无字龟壳素材（刮刮乐上层）
│   ├── turtle-text.png   # ← 有字龟壳素材（刮刮乐底层）
│   ├── letter.png        # ← 信笺元素图（透明PNG）
│   ├── jade.png          # ← 玉佩元素图（透明PNG）
│   └── chopsticks.png    # ← 筷子元素图（透明PNG）
├── audio/            # 背景音乐
│   ├── bgm-opening.mp3   # ← 开场BGM
│   ├── bgm-noodles.mp3   # ← 长寿面BGM
│   ├── bgm-tree.mp3      # ← 大树主页BGM
│   ├── bgm-fish.mp3      # ← 金鱼视频BGM
│   ├── bgm-turtle.mp3    # ← 刮刮乐BGM
│   ├── bgm-cake.mp3      # ← 3D蛋糕BGM
│   └── bgm-letter.mp3    # ← 贺卡BGM
└── images/           # 其他图片
```

### 替换规则

1. **保持文件名一致**：将你的素材文件重命名为上方列出的文件名，放入对应目录
2. **视频格式**：推荐 MP4 (H.264)，兼容性最好
3. **图片格式**：
   - 背景图用 JPG（体积小），9:16竖屏
   - 树上元素用 PNG（带透明通道），推荐 200×200px 以上
4. **音频格式**：推荐 MP3，文件大小控制在 3MB 以内
5. **FBX模型**：放入 `assets/models/cake.fbx`，建议 5-20MB
   - 如果超过20MB，建议转GLTF格式以优化加载速度
   - 转换方法：使用 [Blender](https://www.blender.org/) 导入FBX → 导出为 glTF

### 素材比例建议

| 素材 | 推荐比例 | 说明 |
|------|---------|------|
| 开场视频 | 9:16 竖屏 | 全屏播放，`object-fit: cover` |
| 长寿面视频 | 9:16 竖屏 | 同上 |
| 金鱼视频 | 9:16 竖屏 | 全屏播放 |
| 大树背景 | 9:16 竖屏 | 核心内容居中，边缘可能被裁切 |
| 树上元素 | 1:1 正方形 | 透明PNG，挂在树枝上 |
| 龟壳素材 | 1:1 正方形 | 刮刮乐卡片内容，280×280px以上 |

### 贺卡文字自定义

编辑 `index.html` 中以下位置：
- **信笺贺卡内容**：搜索 `letter-body`，修改 `<p>` 标签中的文字
- **信笺标题**：搜索 `letter-title`，修改标题文字
- **纸条内容**：搜索 `clue-note-text`，修改"生辰快乐！"文字

### 元素位置调整

树上4个元素的位置在 `css/style.css` 中调整：
```css
.element-fish   { top: 25%; left: 15%; }   /* 金鱼位置 */
.element-turtle { top: 45%; right: 12%; }  /* 乌龟位置 */
.element-letter { top: 60%; left: 20%; }   /* 信笺位置 */
.element-jade   { top: 35%; right: 25%; }  /* 玉佩位置 */
```

根据你的大树背景图调整这些百分比，让元素挂在合适的位置。

## 部署到 GitHub Pages

### 方法1：创建新仓库
1. 注册/登录 [GitHub](https://github.com)
2. 点击 "New repository" 创建新仓库，名字随意（如 `birthday-ecard`）
3. 上传整个 `birthday-ecard` 文件夹内容到仓库
4. 进入仓库 Settings → Pages → Source 选 `main` 分支 → Save
5. 等待1-2分钟，访问 `https://你的用户名.github.io/birthday-ecard/`

### 方法2：命令行（如果已有Git）
```bash
cd birthday-ecard
git init
git add .
git commit -m "古风生辰贺卡"
git remote add origin https://github.com/你的用户名/birthday-ecard.git
git push -u origin main
```
然后按方法1的步骤4-5操作。

### 注意事项
- GitHub 单文件限制 100MB，视频如果太大需要压缩或用外部CDN
- 建议视频压缩到 10MB 以内（用 HandBrake 等工具）
- 部署后微信打开链接可能需要等几秒加载

## 技术栈

- **HTML5 + CSS3 + ES6 JavaScript**（零构建工具）
- **Three.js** — 3D蛋糕渲染 + FBXLoader
- **GSAP** — 场景切换动画、水墨转场
- **Howler.js** — 多BGM管理，微信兼容
- **Canvas** — 花瓣粒子、刮刮乐

## 兼容性

- ✅ iPhone (Safari/微信内置浏览器)
- ✅ Android (Chrome/微信内置浏览器)
- ✅ 桌面浏览器 (Chrome/Firefox/Edge)
- 🎯 主要适配：iPhone 14 (390×844pt)

## 常见问题

**Q: 微信里视频不自动播放？**  
A: 微信对视频自动播放有限制。代码已做兼容处理：首次点击页面后触发播放。确保视频设置了 `muted` 属性。

**Q: 3D蛋糕模型加载很慢？**  
A: FBX模型5-20MB，加载需要时间。建议转GLTF格式（体积更小），或用Draco压缩。

**Q: 背景音乐不播放？**  
A: 微信/手机浏览器要求用户交互后才能播放音频。点击"轻触开始"后会自动播放。

**Q: 刮刮乐在手机上不好用？**  
A: 确保手指在龟壳区域滑动，不要点一下就松开。代码会检测触摸移动轨迹来擦除。
