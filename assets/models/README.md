# 占位素材说明

请将你的FBX蛋糕模型放入此目录：

- `cake.fbx` — 3D蛋糕模型

## 建议
- 格式：FBX（代码内置FBXLoader直接加载）
- 大小：5-20MB
- 如果超过20MB，建议用Blender转GLTF格式减小体积
- 模型加载期间会显示程序化生成的简单蛋糕作为备用

## 转GLTF方法
1. 用 Blender 打开 FBX 文件
2. File → Export → glTF 2.0 (.glb)
3. 将导出的 .glb 文件重命名为 cake.fbx（或修改代码中的路径）
