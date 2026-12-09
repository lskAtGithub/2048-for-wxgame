# 2048-for-wxgame

用 Cocos Creator 3.8.8（TypeScript）实现的经典 2048，目标发布到微信小游戏。

## 玩法

- 4×4 棋盘，滑动使方块移动、同值合并
- 每次有效移动后随机生成新块（90% 出 2，10% 出 4）
- 合并累加分数，死局时弹出结束遮罩，可重新开始
- 输入：触摸滑动（微信端）/ 键盘方向键（浏览器预览调试）

## 架构

逻辑与渲染分离，纯代码绘制（Graphics 圆角方块 + Label 数字），无美术素材、无第三方库。

| 文件 | 职责 |
| --- | --- |
| `assets/scripts/core/Game2048.ts` | 纯 TS 逻辑类，不依赖 Cocos：网格、分数、`move` / `spawn` / `isGameOver` |
| `assets/scripts/GameView.ts` | Cocos 组件：绘制棋盘与 HUD、接收输入、按 `move` 结果播 tween 动画 |
| `assets/scripts/Main.ts` | 入口组件：设置 720×1280 设计分辨率、相机背景色，挂载 GameView |
| `assets/scenes/main.scene` | 唯一场景 |

数据流：输入 → GameView 判定方向 → `core.move()` → 播动画 → `core.spawn()` → 更新分数 → 死局判定。动画期间忽略输入。

## 运行

1. 用 Cocos Creator 3.8.8 打开本项目
2. 打开 `assets/scenes/main.scene`，点击预览即可在浏览器游玩

## 测试

核心逻辑测试不依赖引擎，直接运行：

```bash
npx tsx tests/game2048.test.ts
```

覆盖 reset/spawn、四方向移动与合并、死局判定，全部通过输出 `ALL PASSED`。

## 构建到微信小游戏

1. Cocos 构建面板选择 `wechatgame` 目标并构建
2. 用微信开发者工具打开构建产物（`build/wechatgame`）预览
3. 需要自行注册微信小游戏 AppID；打包私钥位于 `tools/`（已 gitignore，不入库）

## 文档

- 设计文档：[docs/superpowers/specs/2026-12-08-2048-design.md](docs/superpowers/specs/2026-12-08-2048-design.md)
- 实现计划：[docs/superpowers/plans/2026-12-08-2048.md](docs/superpowers/plans/2026-12-08-2048.md)