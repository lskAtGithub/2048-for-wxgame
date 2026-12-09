import { _decorator, Component, Node, Graphics, Label, Color, UITransform, Vec3, tween, Tween, view, input, Input, EventKeyboard, EventTouch, KeyCode, BlockInputEvents } from 'cc';
import { Game2048, Direction, Pos } from './core/Game2048';

const { ccclass } = _decorator;

const TILE = 140;
const GAP = 16;
const BOARD = TILE * 4 + GAP * 5;
const BOARD_Y = -80;

const TILE_COLORS: Record<number, string> = {
    2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563',
    32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61',
    512: '#edc850', 1024: '#edc53f', 2048: '#edc22e',
};

@ccclass('GameView')
export class GameView extends Component {
    protected core = new Game2048();
    private tileLayer: Node = null!;
    private tiles: (Node | null)[][] = [];
    private scoreLabel: Label = null!;
    private animating = false;
    private overlay: Node = null!;
    private home: Node = null!;
    private homeTiles: Node[] = [];
    private phase: 'home' | 'playing' | 'over' = 'home';
    private moveTween: Tween<Node> | null = null;
    private viewHeight = 1280;
    private touchStart: { id: number; x: number; y: number } | null = null;

    onLoad() {
        this.viewHeight = Math.max(1280, view.getVisibleSize().height);
        this.node.addComponent(UITransform).setContentSize(720, this.viewHeight);
        this.buildBoard();
        this.buildHud();
        this.tileLayer = new Node('Tiles');
        this.tileLayer.setParent(this.node);
        this.tileLayer.setPosition(0, BOARD_Y, 0);
        this.buildOverlay();
        this.rebuildTiles([]);
        this.buildHome();
        this.registerInput();
    }

    private registerInput() {
        this.node.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            const p = e.getUILocation();
            this.touchStart = { id: e.getID(), x: p.x, y: p.y };
        }, this);
        this.node.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            if (!this.touchStart || e.getID() !== this.touchStart.id) return;
            const p = e.getUILocation();
            const dx = p.x - this.touchStart.x;
            const dy = p.y - this.touchStart.y;
            this.touchStart = null;
            if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
            const dir: Direction = Math.abs(dx) > Math.abs(dy)
                ? (dx > 0 ? 'right' : 'left')
                : (dy > 0 ? 'up' : 'down');
            this.handleMove(dir);
        }, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, () => {
            this.touchStart = null;
        }, this);
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    }

    private onKey(e: EventKeyboard) {
        const map: Partial<Record<KeyCode, Direction>> = {
            [KeyCode.ARROW_UP]: 'up',
            [KeyCode.ARROW_DOWN]: 'down',
            [KeyCode.ARROW_LEFT]: 'left',
            [KeyCode.ARROW_RIGHT]: 'right',
        };
        const dir = map[e.keyCode];
        if (dir) this.handleMove(dir);
    }

    private handleMove(dir: Direction) {
        if (this.animating || this.phase !== 'playing') return;
        const result = this.core.move(dir);
        if (!result.moved) return;
        this.animating = true;
        for (const s of result.slides) {
            const n = this.tiles[s.from.r][s.from.c];
            if (n) tween(n).to(0.1, { position: this.cellPos(s.to) }).start();
        }
        for (const m of result.merges) {
            for (const f of m.from) {
                const n = this.tiles[f.r][f.c];
                if (n) tween(n).to(0.1, { position: this.cellPos(m.to) }).start();
            }
        }
        this.moveTween = tween(this.node).delay(0.12).call(() => {
            this.moveTween = null;
            this.afterMove(result.merges.map(m => m.to));
        }).start();
    }

    private afterMove(mergePositions: Pos[]) {
        const spawned = this.core.spawn();
        const pops = spawned ? [...mergePositions, spawned] : mergePositions;
        this.rebuildTiles(pops);
        for (const p of pops) {
            const n = this.tiles[p.r][p.c];
            if (n) tween(n).to(0.12, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        }
        this.scoreLabel.string = `分数 ${this.core.score}`;
        this.moveTween = tween(this.node).delay(0.12).call(() => {
            this.moveTween = null;
            this.animating = false;
        }).start();
        if (this.core.isGameOver()) {
            this.phase = 'over';
            this.overlay.active = true;
        }
    }

    private buildOverlay() {
        this.overlay = new Node('Overlay');
        this.overlay.setParent(this.node);
        this.overlay.setPosition(0, BOARD_Y, 0);
        this.overlay.addComponent(UITransform).setContentSize(BOARD, BOARD);
        this.overlay.addComponent(BlockInputEvents);
        const g = this.overlay.addComponent(Graphics);
        g.fillColor = new Color(238, 228, 218, 210);
        g.roundRect(-BOARD / 2, -BOARD / 2, BOARD, BOARD, 16);
        g.fill();

        const textNode = new Node('GameOverText');
        textNode.setParent(this.overlay);
        textNode.setPosition(0, 80, 0);
        const text = textNode.addComponent(Label);
        text.string = '游戏结束';
        text.fontSize = 64;
        text.lineHeight = 74;
        text.color = new Color().fromHEX('#776e65');

        const btn = new Node('RestartBtn');
        btn.setParent(this.overlay);
        btn.setPosition(-135, -80, 0);
        btn.addComponent(UITransform).setContentSize(240, 88);
        const bg = btn.addComponent(Graphics);
        bg.fillColor = new Color().fromHEX('#8f7a66');
        bg.roundRect(-120, -44, 240, 88, 12);
        bg.fill();
        const btnLabelNode = new Node('Label');
        btnLabelNode.setParent(btn);
        const btnLabel = btnLabelNode.addComponent(Label);
        btnLabel.string = '重新开始';
        btnLabel.fontSize = 38;
        btnLabel.lineHeight = 48;
        btnLabel.color = new Color().fromHEX('#f9f6f2');
        this.bindButton(btn, () => this.restart());

        const homeBtn = new Node('HomeBtn');
        homeBtn.setParent(this.overlay);
        homeBtn.setPosition(135, -80, 0);
        homeBtn.addComponent(UITransform).setContentSize(240, 88);
        const hbg = homeBtn.addComponent(Graphics);
        hbg.fillColor = new Color().fromHEX('#bbada0');
        hbg.roundRect(-120, -44, 240, 88, 12);
        hbg.fill();
        const hLabelNode = new Node('Label');
        hLabelNode.setParent(homeBtn);
        const hLabel = hLabelNode.addComponent(Label);
        hLabel.string = '返回主页';
        hLabel.fontSize = 38;
        hLabel.lineHeight = 48;
        hLabel.color = new Color().fromHEX('#f9f6f2');
        this.bindButton(homeBtn, () => this.showHome());

        this.overlay.active = false;
    }

    private buildHome() {
        this.home = new Node('Home');
        this.home.setParent(this.node);
        this.home.addComponent(UITransform).setContentSize(720, this.viewHeight);
        this.home.addComponent(BlockInputEvents);
        const g = this.home.addComponent(Graphics);
        g.fillColor = new Color().fromHEX('#faf8ef');
        g.rect(-360, -this.viewHeight / 2, 720, this.viewHeight);
        g.fill();

        const titleNode = new Node('HomeTitle');
        titleNode.setParent(this.home);
        titleNode.setPosition(0, 300, 0);
        const title = titleNode.addComponent(Label);
        title.string = '2048';
        title.fontSize = 150;
        title.lineHeight = 160;
        title.color = new Color().fromHEX('#776e65');

        const tagNode = new Node('Tagline');
        tagNode.setParent(this.home);
        tagNode.setPosition(0, 170, 0);
        const tag = tagNode.addComponent(Label);
        tag.string = '滑动合并方块，冲击 2048';
        tag.fontSize = 36;
        tag.lineHeight = 46;
        tag.color = new Color().fromHEX('#8f7a66');

        this.homeTiles = [];
        const samples = [2, 4, 8, 16];
        for (let i = 0; i < samples.length; i++) {
            const n = this.createTile(samples[i], { r: 0, c: 0 });
            n.setParent(this.home);
            n.setPosition(-234 + i * 156, 20, 0);
            n.setScale(0.5, 0.5, 1);
            this.homeTiles.push(n);
        }

        const startBtn = new Node('StartBtn');
        startBtn.setParent(this.home);
        startBtn.setPosition(0, -220, 0);
        startBtn.addComponent(UITransform).setContentSize(320, 96);
        const sbg = startBtn.addComponent(Graphics);
        sbg.fillColor = new Color().fromHEX('#8f7a66');
        sbg.roundRect(-160, -48, 320, 96, 14);
        sbg.fill();
        const sLabelNode = new Node('Label');
        sLabelNode.setParent(startBtn);
        const sLabel = sLabelNode.addComponent(Label);
        sLabel.string = '开始游戏';
        sLabel.fontSize = 48;
        sLabel.lineHeight = 58;
        sLabel.color = new Color().fromHEX('#f9f6f2');
        this.bindButton(startBtn, () => this.startGame());

        const hintNode = new Node('Hint');
        hintNode.setParent(this.home);
        hintNode.setPosition(0, -360, 0);
        const hint = hintNode.addComponent(Label);
        hint.string = '手机滑动屏幕 / 电脑方向键';
        hint.fontSize = 28;
        hint.lineHeight = 38;
        hint.color = new Color().fromHEX('#8f7a66');

        this.playHomeIntro();
    }

    private playHomeIntro() {
        this.homeTiles.forEach((n, i) => {
            Tween.stopAllByTarget(n);
            n.setScale(0, 0, 1);
            tween(n).delay(0.1 + i * 0.07).to(0.25, { scale: new Vec3(0.5, 0.5, 1) }, { easing: 'backOut' }).start();
        });
    }

    private startGame() {
        this.restart();
        this.home.active = false;
    }

    private showHome() {
        this.moveTween?.stop();
        this.moveTween = null;
        this.animating = false;
        this.phase = 'home';
        this.overlay.active = false;
        this.home.active = true;
        this.playHomeIntro();
    }

    private restart() {
        this.moveTween?.stop();
        this.moveTween = null;
        this.core.reset();
        this.phase = 'playing';
        this.overlay.active = false;
        this.animating = false;
        this.rebuildTiles([]);
        this.scoreLabel.string = '分数 0';
    }

    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.onKey, this);
    }

    protected cellPos(p: Pos): Vec3 {
        const x = -BOARD / 2 + GAP + TILE / 2 + p.c * (TILE + GAP);
        const y = BOARD / 2 - GAP - TILE / 2 - p.r * (TILE + GAP);
        return new Vec3(x, y, 0);
    }

    private buildBoard() {
        const board = new Node('Board');
        board.setParent(this.node);
        board.setPosition(0, BOARD_Y, 0);
        const g = board.addComponent(Graphics);
        g.fillColor = new Color().fromHEX('#bbada0');
        g.roundRect(-BOARD / 2, -BOARD / 2, BOARD, BOARD, 16);
        g.fill();
        g.fillColor = new Color().fromHEX('#cdc1b4');
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const p = this.cellPos({ r, c });
                g.roundRect(p.x - TILE / 2, p.y - TILE / 2, TILE, TILE, 12);
                g.fill();
            }
        }
    }

    private buildHud() {
        const titleNode = new Node('Title');
        titleNode.setParent(this.node);
        titleNode.setPosition(0, 430, 0);
        const title = titleNode.addComponent(Label);
        title.string = '2048';
        title.fontSize = 90;
        title.lineHeight = 100;
        title.color = new Color().fromHEX('#776e65');

        const scoreNode = new Node('Score');
        scoreNode.setParent(this.node);
        scoreNode.setPosition(0, 330, 0);
        this.scoreLabel = scoreNode.addComponent(Label);
        this.scoreLabel.string = '分数 0';
        this.scoreLabel.fontSize = 44;
        this.scoreLabel.lineHeight = 54;
        this.scoreLabel.color = new Color().fromHEX('#776e65');

        const restartBtn = new Node('HudRestart');
        restartBtn.setParent(this.node);
        restartBtn.setPosition(240, 330, 0);
        restartBtn.addComponent(UITransform).setContentSize(160, 64);
        const rbg = restartBtn.addComponent(Graphics);
        rbg.fillColor = new Color().fromHEX('#8f7a66');
        rbg.roundRect(-80, -32, 160, 64, 10);
        rbg.fill();
        const rLabelNode = new Node('Label');
        rLabelNode.setParent(restartBtn);
        const rLabel = rLabelNode.addComponent(Label);
        rLabel.string = '重新开始';
        rLabel.fontSize = 30;
        rLabel.lineHeight = 40;
        rLabel.color = new Color().fromHEX('#f9f6f2');
        this.bindButton(restartBtn, () => this.restart());
    }

    private bindButton(btn: Node, onTap: () => void) {
        btn.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            e.propagationStopped = true;
            btn.setScale(0.94, 0.94, 1);
        }, this);
        btn.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            e.propagationStopped = true;
            btn.setScale(1, 1, 1);
            onTap();
        }, this);
        btn.on(Node.EventType.TOUCH_CANCEL, () => btn.setScale(1, 1, 1), this);
    }

    protected createTile(value: number, p: Pos): Node {
        const n = new Node(`Tile_${value}`);
        n.addComponent(UITransform).setContentSize(TILE, TILE);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color().fromHEX(TILE_COLORS[value] ?? '#3c3a32');
        g.roundRect(-TILE / 2, -TILE / 2, TILE, TILE, 12);
        g.fill();
        const labelNode = new Node('Num');
        labelNode.setParent(n);
        const label = labelNode.addComponent(Label);
        label.string = String(value);
        label.fontSize = value < 100 ? 64 : value < 1000 ? 52 : 40;
        label.lineHeight = label.fontSize + 10;
        label.color = new Color().fromHEX(value <= 4 ? '#776e65' : '#f9f6f2');
        n.setPosition(this.cellPos(p));
        return n;
    }

    protected rebuildTiles(popPositions: Pos[]) {
        this.tileLayer.destroyAllChildren();
        this.tileLayer.removeAllChildren();
        this.tiles = [];
        for (let r = 0; r < 4; r++) {
            const row: (Node | null)[] = [];
            for (let c = 0; c < 4; c++) {
                const v = this.core.grid[r][c];
                if (v === 0) { row.push(null); continue; }
                const n = this.createTile(v, { r, c });
                n.setParent(this.tileLayer);
                if (popPositions.some(p => p.r === r && p.c === c)) {
                    n.setScale(0.5, 0.5, 1);
                }
                row.push(n);
            }
            this.tiles.push(row);
        }
    }
}