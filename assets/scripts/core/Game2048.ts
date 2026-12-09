export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Pos { r: number; c: number; }
export interface Slide { from: Pos; to: Pos; }
export interface Merge { from: [Pos, Pos]; to: Pos; value: number; }
export interface MoveResult { moved: boolean; slides: Slide[]; merges: Merge[]; scoreGain: number; }

export class Game2048 {
    readonly size = 4;
    grid: number[][] = [];
    score = 0;

    constructor() {
        this.reset();
    }

    reset(): void {
        this.grid = [];
        for (let r = 0; r < this.size; r++) this.grid.push([0, 0, 0, 0]);
        this.score = 0;
        this.spawn();
        this.spawn();
    }

    spawn(): Pos | null {
        const empty: Pos[] = [];
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === 0) empty.push({ r, c });
            }
        }
        if (empty.length === 0) return null;
        const p = empty[Math.floor(Math.random() * empty.length)];
        this.grid[p.r][p.c] = Math.random() < 0.9 ? 2 : 4;
        return p;
    }

    move(dir: Direction): MoveResult {
        const result: MoveResult = { moved: false, slides: [], merges: [], scoreGain: 0 };
        const next: number[][] = [];
        for (let r = 0; r < this.size; r++) next.push([0, 0, 0, 0]);
        for (const track of this.tracks(dir)) {
            const cells: { pos: Pos; value: number }[] = [];
            for (const p of track) {
                if (this.grid[p.r][p.c] !== 0) cells.push({ pos: p, value: this.grid[p.r][p.c] });
            }
            let write = 0;
            let i = 0;
            while (i < cells.length) {
                const target = track[write];
                if (i + 1 < cells.length && cells[i].value === cells[i + 1].value) {
                    const value = cells[i].value * 2;
                    next[target.r][target.c] = value;
                    result.merges.push({ from: [cells[i].pos, cells[i + 1].pos], to: target, value });
                    result.scoreGain += value;
                    result.moved = true;
                    i += 2;
                } else {
                    next[target.r][target.c] = cells[i].value;
                    if (cells[i].pos.r !== target.r || cells[i].pos.c !== target.c) {
                        result.slides.push({ from: cells[i].pos, to: target });
                        result.moved = true;
                    }
                    i += 1;
                }
                write++;
            }
        }
        if (result.moved) {
            this.grid = next;
            this.score += result.scoreGain;
        }
        return result;
    }

    isGameOver(): boolean {
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                const v = this.grid[r][c];
                if (v === 0) return false;
                if (c + 1 < this.size && this.grid[r][c + 1] === v) return false;
                if (r + 1 < this.size && this.grid[r + 1][c] === v) return false;
            }
        }
        return true;
    }

    private tracks(dir: Direction): Pos[][] {
        const list: Pos[][] = [];
        for (let i = 0; i < this.size; i++) {
            const line: Pos[] = [];
            for (let j = 0; j < this.size; j++) {
                if (dir === 'left') line.push({ r: i, c: j });
                else if (dir === 'right') line.push({ r: i, c: this.size - 1 - j });
                else if (dir === 'up') line.push({ r: j, c: i });
                else line.push({ r: this.size - 1 - j, c: i });
            }
            list.push(line);
        }
        return list;
    }
}