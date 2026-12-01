"use strict";

const {WORLD, STEP, MAX_SPEED, releaseVelocity, launch, step} = DeskPhysics;
const results = [];
const check = (name, condition) => results.push({name, condition});
const close = (a, b) => Math.abs(a - b) < 1e-7;

function track(times) {
  return times.map(time => ({x: time * .5, y: -time * .25, time}));
}

const slowEvents = releaseVelocity(track([0, 16, 45, 80, 108]));
const fastEvents = releaseVelocity(track([0, 8, 16, 24, 33, 41, 53, 64, 76, 89, 104, 108]));
check("Release speed and direction are stable across event rates",
  close(slowEvents.vx, 540) && close(slowEvents.vy, -270) &&
  close(fastEvents.vx, slowEvents.vx) && close(fastEvents.vy, slowEvents.vy));

const stop = releaseVelocity([...track([0, 40, 60]), {x: 30, y: -15, time: 190}]);
check("A pointer held still before release has no launch velocity", stop.vx === 0 && stop.vy === 0);

const fast = releaseVelocity([{x: 0, y: 0, time: 0}, {x: 200, y: -100, time: 30}]);
check("Fast flicks respect the speed cap and preserve direction",
  close(Math.hypot(fast.vx, fast.vy), MAX_SPEED) && close(fast.vy / fast.vx, -.5));
check("A click with no measurable motion starts at rest",
  releaseVelocity([{x: 40, y: 30, time: 4}]).vx === 0);

const gravity = launch({x: 100, y: 120, vx: 0, vy: 0});
step(gravity);
check("A resting ball accelerates downwards by the fixed timestep",
  close(gravity.vy, WORLD.gravity * STEP) &&
  close(gravity.y, 120 + WORLD.gravity * STEP ** 2));

function finish(initial) {
  const ball = launch(initial);
  while (!ball.result) step(ball);
  return ball;
}

const middle = (WORLD.basket.left + WORLD.basket.right) / 2;
const drop = finish({x: middle, y: WORLD.basket.top - 75, vx: 0, vy: 0});
check("A downward crossing through the opening scores", drop.result === "basket");

const beside = finish({x: WORLD.basket.left - 75, y: WORLD.basket.top - 75, vx: 0, vy: 0});
check("A drop outside the basket settles at the floor without scoring",
  beside.result === "miss" && close(beside.y, WORLD.floor - WORLD.radius));

const wall = launch({x: WORLD.radius + 1, y: 150, vx: -460, vy: 0});
step(wall);
check("A wall collision reflects horizontal velocity without overshooting the room",
  wall.x === WORLD.radius && wall.vx > 0);

const sample = {...WORLD.spawn, vx: Math.cos(46 * Math.PI / 180) * 680, vy: -Math.sin(46 * Math.PI / 180) * 680};
const shot = finish(sample);
const replay = finish(sample);
check("The example scores and replay reaches the exact same final state",
  shot.result === "basket" && JSON.stringify(shot) === JSON.stringify(replay));

const report = document.getElementById("results");
report.textContent = results.map(({name, condition}) => (condition ? "PASS " : "FAIL ") + name).join("\n");
const passed = results.every(result => result.condition);
report.dataset.result = passed ? "passed" : "failed";
if (!passed) throw new Error(report.textContent);
