import assert from 'node:assert/strict';
import { Game2048 } from '../assets/scripts/core/Game2048';

function makeGame(grid: number[][]): Game2048 {
    const g = new Game2048();
    g.grid = grid.map(row => [...row]);
    g.score = 0;
    return g;
}

function zeros(): number[][] {
    return [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
}

function withRow(row: number[]): number[][] {
    const m = zeros();
    m[0] = [...row];
    return m;
}

{
    const g = new Game2048();
    assert.equal(g.grid.flat().filter(v => v !== 0).length, 2);
    assert.equal(g.score, 0);
}
{
    const g = makeGame(zeros());
    const p = g.spawn();
    assert.ok(p);
    assert.ok([2, 4].includes(g.grid[p!.r][p!.c]));
    assert.equal(g.grid.flat().filter(v => v !== 0).length, 1);
}
{
    const g = makeGame([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
    assert.equal(g.spawn(), null);
}
console.log('reset/spawn passed');

{
    const g = makeGame(withRow([0, 2, 0, 0]));
    const r = g.move('left');
    assert.equal(r.moved, true);
    assert.deepEqual(g.grid[0], [2, 0, 0, 0]);
    assert.equal(r.slides.length, 1);
    assert.deepEqual(r.slides[0], { from: { r: 0, c: 1 }, to: { r: 0, c: 0 } });
    assert.equal(r.merges.length, 0);
}
{
    const g = makeGame(withRow([2, 2, 0, 0]));
    const r = g.move('left');
    assert.deepEqual(g.grid[0], [4, 0, 0, 0]);
    assert.equal(r.scoreGain, 4);
    assert.equal(g.score, 4);
    assert.equal(r.merges.length, 1);
    assert.equal(r.merges[0].value, 4);
    assert.deepEqual(r.merges[0].to, { r: 0, c: 0 });
}
{
    const g = makeGame(withRow([2, 2, 2, 2]));
    const r = g.move('left');
    assert.deepEqual(g.grid[0], [4, 4, 0, 0]);
    assert.equal(r.scoreGain, 8);
}
{
    const g = makeGame(withRow([4, 2, 2, 0]));
    g.move('left');
    assert.deepEqual(g.grid[0], [4, 4, 0, 0]);
}
{
    const g = makeGame(withRow([2, 4, 8, 16]));
    const before = JSON.stringify(g.grid);
    const r = g.move('left');
    assert.equal(r.moved, false);
    assert.equal(JSON.stringify(g.grid), before);
    assert.equal(r.scoreGain, 0);
}
console.log('move left passed');

{
    const g = makeGame(withRow([0, 0, 2, 2]));
    g.move('right');
    assert.deepEqual(g.grid[0], [0, 0, 0, 4]);
}
{
    const m = zeros();
    m[2][1] = 2;
    m[3][1] = 2;
    const g = makeGame(m);
    g.move('up');
    assert.equal(g.grid[0][1], 4);
    assert.equal(g.grid[2][1], 0);
    assert.equal(g.grid[3][1], 0);
}
{
    const m = zeros();
    m[0][1] = 2;
    m[1][1] = 2;
    const g = makeGame(m);
    g.move('down');
    assert.equal(g.grid[3][1], 4);
    assert.equal(g.grid[0][1], 0);
    assert.equal(g.grid[1][1], 0);
}
console.log('move directions passed');

{
    const g = makeGame([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
    assert.equal(g.isGameOver(), true);
}
{
    const g = makeGame([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]]);
    assert.equal(g.isGameOver(), false);
}
{
    const g = makeGame([[2, 2, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
    assert.equal(g.isGameOver(), false);
}
console.log('isGameOver passed');
console.log('ALL PASSED');