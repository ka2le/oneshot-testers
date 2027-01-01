import test from "node:test";
import assert from "node:assert/strict";
import "../games/snowfall/game/physics.js";

// Hold right through the first row. The fox reaches x=.5 at the top
// of the ball, moving at the keyboard cruise speed of .96 widths/s.
function approach(gap) {
  const game = new Ascent({ random: () => .5, radius: .18, reach: .034 });
  game.x = .4;
  for (const ball of game.balls) ball.x = ball.row === 1 ? .5 + game.reach + gap : .9;
  game.start();
  game.step(game.apexTime);
  const untilTop = game.apexTime * Math.sqrt(1 - 1 / game.y);
  const travel = .1 / .96 + .06;
  game.step(untilTop - travel);
  game.step(travel - .01, .94, true);
  return game;
}

test("a late edge catch matches the predicted landing across frame rates", () => {
  for (const frames of [[.06], [.01, .005, .005, .04]]) {
    const game = approach(.0096);
    const eta = game.timeToLanding();
    assert.ok(Math.abs(eta - .02) < 1e-8);
    const hits = frames.flatMap(dt => game.step(dt, .94, true));
    assert.equal(hits.length, 1);
    assert.equal(hits[0].row, 1);
    assert.equal(hits[0].fromBelow, undefined);
    assert.equal(game.score, 10);
    assert.ok(Math.abs(game.flightTime - (.06 - eta)) < 1e-8);
  }
});

test("steering in after falling past the edge still misses", () => {
  const game = approach(.03);
  assert.equal(game.timeToLanding(), Infinity);
  assert.deepEqual(game.step(.06, .94, true), []);
  assert.equal(game.score, 0);
  assert.ok(game.vy < 0);
});
