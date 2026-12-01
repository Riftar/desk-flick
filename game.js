"use strict";

const {WORLD, STEP, MAX_SPEED, clamp, releaseVelocity, launch, step} = DeskPhysics;
const {width, height, basket, radius, spawn} = WORLD;
const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const room = new Image();
const paper = new Image();
const defaultPower = 680;
const defaultAngle = 46;
const maximumHoldX = 440;

let phase = "ready";
let held = null;
let shot = null;
let lastThrow = null;
let flight = null;
let previousFrame = null;
let carry = 0;
let baskets = 0;
let throws = 0;
let aim = {power: defaultPower, angle: defaultAngle};
let keyboardAim = false;

function status(message, outcome = "") {
  $("status").textContent = message;
  $("status").dataset.outcome = outcome;
}

function keyLaunch(angle, power) {
  const radians = angle * Math.PI / 180;
  return {...spawn, vx: Math.cos(radians) * power, vy: -Math.sin(radians) * power};
}

function updateActions() {
  canvas.dataset.phase = phase;
  const busy = phase === "held" || phase === "flight";
  $("example").disabled = busy;
  $("replay").disabled = busy || !lastThrow;
}

function showReadings(initial, seconds) {
  const velocity = Math.hypot(initial.vx, initial.vy);
  $("speed").textContent = Math.round(velocity) + " px/s";
  $("angle").textContent = velocity < 1 ? "—" : Math.round(Math.atan2(-initial.vy, initial.vx) * 180 / Math.PI) + "°";
  $("time").textContent = seconds === null ? "—" : seconds.toFixed(2) + " s";
}

function ellipse(x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawRoom() {
  if (room.complete && room.naturalWidth) {
    ctx.drawImage(room, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#a3ad97";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#5d747f";
    ctx.fillRect(0, WORLD.floor - 14, width, height - WORLD.floor + 14);
  }
}

function drawBasketBack() {
  const {left, right, top, bottom} = basket;
  const center = (left + right) / 2;
  ellipse(center + 8, bottom + 4, 71, 11, "#23313555");
  ellipse(center, top, (right - left) / 2 + 3, 15, "#465f60");
  ellipse(center, top + 1, (right - left) / 2 - 3, 9, "#172d32");
}

function drawBasketFront(glow) {
  const {left, right, top, bottom, inset} = basket;
  const center = (left + right) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.quadraticCurveTo(center, top + 25, right, top);
  ctx.lineTo(right - inset, bottom - 6);
  ctx.quadraticCurveTo(center, bottom + 9, left + inset, bottom - 6);
  ctx.closePath();
  const body = ctx.createLinearGradient(left, top, right, bottom);
  body.addColorStop(0, "#2d5353");
  body.addColorStop(.53, "#23444a");
  body.addColorStop(1, "#183238");
  ctx.fillStyle = body;
  ctx.fill();
  ctx.clip();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#95b4a355";
  for (let x = left + 10; x < right; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, top + 5);
    ctx.lineTo(center + (x - center) * .78, bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = "#8da9a33d";
  for (let y = top + 21; y < bottom; y += 10) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.quadraticCurveTo(center, y + 11, right, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(left - 1, top);
  ctx.quadraticCurveTo(center, top + 27, right + 1, top);
  ctx.strokeStyle = glow ? "#f6dc97" : "#9eb8aa";
  ctx.lineWidth = 4;
  ctx.stroke();
}

function arrow(x, y, vx, vy, color) {
  const speed = Math.hypot(vx, vy);
  if (speed < 25) return;
  const angle = Math.atan2(vy, vx);
  const length = 29 + 103 * speed / MAX_SPEED;
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.lineTo(endX - Math.cos(angle - .5) * 12, endY - Math.sin(angle - .5) * 12);
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - Math.cos(angle + .5) * 12, endY - Math.sin(angle + .5) * 12);
  ctx.stroke();
  ctx.restore();
}

function drawTrail() {
  if (!$("trail").checked || !flight || phase === "held") return;
  const {initial, path} = flight;
  ctx.save();
  ctx.strokeStyle = "#354d4d";
  ctx.lineWidth = 2.1;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.moveTo(initial.x, initial.y);
  for (const point of path) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.restore();
  arrow(initial.x, initial.y, initial.vx, initial.vy, "#854a2f");
}

function drawPaper(ball) {
  const {x, y, angle = 0} = ball;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = "#1b282d68";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  if (paper.complete && paper.naturalWidth) {
    ctx.drawImage(paper, -radius - 2, -radius - 2, (radius + 2) * 2, (radius + 2) * 2);
  } else {
    ellipse(0, 0, radius, radius, "#faf1d7");
  }
  ctx.restore();
}

function render() {
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  drawRoom();
  const ball = phase === "flight" ? shot : held?.position ?? spawn;
  if (ball.y > 0) {
    const floorGap = Math.max(0, WORLD.floor - ball.y - radius);
    const nearFloor = clamp(1 - floorGap / 470, 0, 1);
    ellipse(ball.x + 3, WORLD.floor + 1, 10 + nearFloor * 8, 3 + nearFloor * 2,
      "rgba(32,44,45," + (.10 + .14 * nearFloor) + ")");
  }
  drawTrail();
  drawBasketBack();
  const inside = phase === "flight" && shot.entered && shot.y >= basket.top;
  if (inside) drawPaper(ball);
  drawBasketFront(phase === "result" && shot?.result === "basket");

  if ((phase === "ready" || phase === "result") && !keyboardAim) {
    ctx.save();
    ctx.strokeStyle = "#4b5c48";
    ctx.lineWidth = 1.7;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (phase === "held") {
    const {vx, vy} = releaseVelocity(held.samples);
    arrow(ball.x, ball.y, vx, vy, "#854a2f");
  } else if (keyboardAim && phase !== "flight") {
    const {vx, vy} = keyLaunch(aim.angle, aim.power);
    arrow(spawn.x, spawn.y, vx, vy, "#854a2f");
  }
  if (!inside) drawPaper(ball);
}

function startThrow(initial, mode) {
  if (mode === "play") $("throws").textContent = ++throws;
  flight = {initial, mode, path: [{x: initial.x, y: initial.y}]};
  shot = launch(initial);
  phase = "flight";
  previousFrame = null;
  carry = 0;
  keyboardAim = false;
  canvas.dataset.grabbable = "false";
  status(mode === "replay" ? "Replaying last throw" : mode === "example" ? "Example throw" : "In the air");
  showReadings(initial, null);
  updateActions();
  render();
  requestAnimationFrame(tick);
}

function tick(now) {
  if (previousFrame !== null) carry += Math.min(.10, (now - previousFrame) / 1000);
  previousFrame = now;
  while (carry >= STEP && !shot.result) {
    step(shot);
    flight.path.push({x: shot.x, y: shot.y});
    carry -= STEP;
  }
  if (!shot.result) {
    render();
    requestAnimationFrame(tick);
    return;
  }

  if (flight.mode === "play") {
    lastThrow = flight.initial;
    if (shot.result === "basket") $("baskets").textContent = ++baskets;
  }
  phase = "result";
  const outcome = shot.result === "basket" ? "Basket!" : "Missed. Try another flick.";
  status(flight.mode === "play" ? outcome :
    (flight.mode === "replay" ? "Replay · " : "Example · ") + outcome, shot.result);
  showReadings(flight.initial, shot.time);
  updateActions();
  render();
}

function pointerPosition(event) {
  const box = canvas.getBoundingClientRect();
  return {x: (event.clientX - box.left) * width / box.width,
    y: (event.clientY - box.top) * height / box.height};
}

function recordPointer(event) {
  const point = pointerPosition(event);
  const {samples} = held;
  const last = samples[samples.length - 1];
  const time = event.timeStamp;
  if (last && time < last.time) return;
  if (last && time === last.time) samples.pop();
  samples.push({...point, time});
  while (samples.length > 2 && samples[1].time < time - 180) samples.shift();
  held.position = {x: clamp(point.x + held.offset.x, radius, maximumHoldX),
    y: clamp(point.y + held.offset.y, radius, WORLD.floor - radius)};
}

function nearBall(point) {
  // Keep the grab target usable at small display sizes.
  const hitRadius = Math.max(27, 19 * width / canvas.clientWidth);
  return Math.hypot(point.x - spawn.x, point.y - spawn.y) <= hitRadius;
}

canvas.addEventListener("pointerdown", event => {
  if (phase === "flight" || held || event.button !== 0 || !event.isPrimary) return;
  const point = pointerPosition(event);
  if (!nearBall(point)) return;
  held = {id: event.pointerId, samples: [],
    offset: {x: spawn.x - point.x, y: spawn.y - point.y}, position: spawn};
  recordPointer(event);
  canvas.setPointerCapture(event.pointerId);
  canvas.focus({preventScroll: true});
  phase = "held";
  keyboardAim = false;
  status("Flick and release");
  updateActions();
  render();
});

canvas.addEventListener("pointermove", event => {
  if (held?.id === event.pointerId) {
    for (const sample of event.getCoalescedEvents?.() ?? []) recordPointer(sample);
    recordPointer(event);
    render();
  } else if (phase !== "flight") {
    canvas.dataset.grabbable = String(nearBall(pointerPosition(event)));
  }
});

canvas.addEventListener("pointerup", event => {
  if (held?.id !== event.pointerId) return;
  recordPointer(event);
  const initial = {...held.position, ...releaseVelocity(held.samples)};
  held = null;
  startThrow(initial, "play");
});

function cancelHold(event) {
  if (held?.id !== event.pointerId) return;
  held = null;
  phase = "ready";
  status("Ready to throw");
  updateActions();
  render();
}
canvas.addEventListener("pointercancel", cancelHold);
canvas.addEventListener("lostpointercapture", cancelHold);

canvas.addEventListener("keydown", event => {
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) return;
  event.preventDefault();
  if (phase === "held" || phase === "flight" || (event.key === " " && event.repeat)) return;
  if (event.key === " ") {
    startThrow(keyLaunch(aim.angle, aim.power), "play");
    return;
  }
  keyboardAim = true;
  if (event.key === "ArrowUp") aim.angle = clamp(aim.angle + 3, 8, 84);
  if (event.key === "ArrowDown") aim.angle = clamp(aim.angle - 3, 8, 84);
  if (event.key === "ArrowLeft") aim.power = clamp(aim.power - 35, 150, MAX_SPEED);
  if (event.key === "ArrowRight") aim.power = clamp(aim.power + 35, 150, MAX_SPEED);
  showReadings(keyLaunch(aim.angle, aim.power), null);
  status("Aiming with keyboard");
  render();
});

$("trail").addEventListener("change", render);
$("example").addEventListener("click", () => startThrow(keyLaunch(defaultAngle, defaultPower), "example"));
$("replay").addEventListener("click", () => {
  if (lastThrow) startThrow(lastThrow, "replay");
});

function sizeCanvas() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  render();
}
room.addEventListener("load", render);
paper.addEventListener("load", render);
room.src = "assets/office.png";
paper.src = "assets/paper.png";
new ResizeObserver(sizeCanvas).observe(canvas);
updateActions();
sizeCanvas();
