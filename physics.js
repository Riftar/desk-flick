"use strict";

const DeskPhysics = (() => {
  const STEP = 1 / 120;
  const MAX_SPEED = 1450;
  const WORLD = {
    width: 960, height: 540, floor: 493, radius: 15, gravity: 780,
    spawn: {x: 197, y: 374},
    basket: {left: 697, right: 825, top: 351, bottom: 488, inset: 14},
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function releaseVelocity(samples) {
    if (samples.length < 2) return {vx: 0, vy: 0};
    const last = samples[samples.length - 1];
    const first = samples[0];
    const cutoff = Math.max(first.time, last.time - 84);
    const elapsed = last.time - cutoff;
    if (elapsed < 14) return {vx: 0, vy: 0};

    let index = 0;
    while (index + 1 < samples.length && samples[index + 1].time <= cutoff) index += 1;
    const before = samples[index];
    const after = samples[index + 1];
    const ratio = (cutoff - before.time) / (after.time - before.time);
    const x = before.x + (after.x - before.x) * ratio;
    const y = before.y + (after.y - before.y) * ratio;
    const vx = (last.x - x) * 1080 / elapsed;
    const vy = (last.y - y) * 1080 / elapsed;
    const speed = Math.hypot(vx, vy);
    const scale = Math.min(1, MAX_SPEED / (speed || 1));
    return {vx: vx * scale, vy: vy * scale};
  }

  function launch({x, y, vx, vy}) {
    return {x, y, vx, vy, angle: 0, spin: clamp(vx * .014, -12, 12),
      time: 0, entered: false, result: null};
  }

  function bounceOffSegment(ball, ax, ay, bx, by, radius) {
    const dx = bx - ax, dy = by - ay;
    const along = clamp(((ball.x - ax) * dx + (ball.y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const rx = ball.x - (ax + dx * along), ry = ball.y - (ay + dy * along);
    const distance = Math.hypot(rx, ry);
    if (distance >= radius) return;
    const edgeLength = Math.hypot(dx, dy);
    const normalX = distance ? rx / distance : -dy / edgeLength;
    const normalY = distance ? ry / distance : dx / edgeLength;
    ball.x += normalX * (radius - distance);
    ball.y += normalY * (radius - distance);
    const inward = ball.vx * normalX + ball.vy * normalY;
    if (inward >= 0) return;
    ball.vx -= 1.55 * inward * normalX;
    ball.vy -= 1.55 * inward * normalY;
    ball.spin *= -.65;
  }

  function step(ball, world = WORLD) {
    if (ball.result) return ball;
    const previousX = ball.x, previousY = ball.y;
    const {radius, floor, basket} = world;
    ball.time += STEP;
    ball.vx *= 1 - .075 * STEP;
    ball.vy = ball.vy * (1 - .075 * STEP) + world.gravity * STEP;
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    ball.angle += ball.spin * STEP;
    ball.spin *= 1 - .45 * STEP;

    if (ball.x < radius || ball.x > world.width - radius) {
      ball.x = clamp(ball.x, radius, world.width - radius);
      ball.vx *= -.55;
      ball.spin *= -.65;
    }

    bounceOffSegment(ball, basket.left, basket.top, basket.left + basket.inset, basket.bottom, radius + 3);
    bounceOffSegment(ball, basket.right, basket.top, basket.right - basket.inset, basket.bottom, radius + 3);

    if (previousY < basket.top && ball.y >= basket.top && ball.vy > 0) {
      const fraction = (basket.top - previousY) / (ball.y - previousY);
      const crossing = previousX + fraction * (ball.x - previousX);
      ball.entered = crossing >= basket.left + radius + 3 && crossing <= basket.right - radius - 3;
    }
    if (ball.entered && ball.y >= basket.top + radius + 26) {
      ball.result = "basket";
      return ball;
    }
    if (ball.y < basket.top - radius) ball.entered = false;

    if (ball.y >= floor - radius) {
      ball.y = floor - radius;
      ball.vy = ball.vy > 60 ? -ball.vy * .34 : 0;
      ball.vx *= ball.vy === 0 ? .86 : .74;
      ball.spin = ball.vx * .015;
      if (ball.vy === 0 && Math.abs(ball.vx) < 26) ball.result = "miss";
    }
    if (ball.time >= 6) ball.result = "miss";
    return ball;
  }

  return {WORLD, STEP, MAX_SPEED, clamp, releaseVelocity, launch, step};
})();
