import { vase, normal, binarySTL, sectionAt } from './vase.mjs';

const canvas = document.getElementById('model');
const height = document.getElementById('height');
const twist = document.getElementById('twist');
const panel = document.querySelector('.model-panel');
const turn = document.getElementById('turn');
const order = document.getElementById('printed-request');
const layer = document.getElementById('layer');
const controls = document.getElementById('layer-controls');
const metrics = document.getElementById('slice-metrics');
const modelLabel = canvas.getAttribute('aria-label');
let sliceMesh;
const settings = new URLSearchParams(location.search);
if (order) {
  for (const field of [height, twist]) {
    const value = settings.get(field.id);
    if (value && /^-?\d+$/.test(value)) field.value = value;
  }
}

let spin = 0,
  frame,
  mesh,
  needsGeometry = true;
const lite = matchMedia('(max-width:600px)').matches || navigator.hardwareConcurrency <= 2;
const ctx = canvas.getContext('2d');
const size = lite ? 320 : 510;
canvas.width = canvas.height = size;
const depth = new Float32Array(size * size);
const pixels = ctx.createImageData(size, size);

// A small opaque triangle renderer. Offscreen and idle previews cost no frames,
// and the demo needs neither a GPU context nor a third-party 3D engine.
function preview() {
  const geo = vase(+height.value, +twist.value, lite ? 90 : 135, lite ? 22 : 36);
  const normals = geo.vertices.map(() => [0, 0, 0]);
  for (const [a, b, c] of geo.faces) {
    const n = normal(geo.vertices[a], geo.vertices[b], geo.vertices[c]);
    for (const i of [a, b, c]) for (let j = 0; j < 3; j++) normals[i][j] += n[j];
  }
  geo.normals = normals.map(n => {
    const length = Math.hypot(...n) || 1;
    return n.map(c => c / length);
  });
  return geo;
}

function drawSection() {
  const z = (Number(layer.value) - 0.5) * 0.2;
  sliceMesh ??= vase(+height.value, +twist.value);
  const { area, span, loops } = sectionAt(sliceMesh, z);
  const scale = size / 96;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(scale, -scale);
  ctx.lineWidth = 0.2;
  ctx.beginPath();
  for (let i = -40; i <= 40; i += 5) {
    ctx.moveTo(i, -40);
    ctx.lineTo(i, 40);
    ctx.moveTo(-40, i);
    ctx.lineTo(40, i);
  }
  ctx.strokeStyle = '#f5eaff22';
  ctx.stroke();
  ctx.beginPath();
  for (const points of loops) {
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
  }
  ctx.fillStyle = '#f0d0ff98';
  ctx.fill('evenodd');
  ctx.lineWidth = 0.45;
  ctx.strokeStyle = '#faecff';
  ctx.stroke();
  ctx.restore();
  const label = z.toFixed(1) + ' mm · ' + span.toFixed(1) + ' mm across · ' + Math.round(area) + ' mm²';
  metrics.textContent = label;
  layer.setAttribute('aria-valuetext', z.toFixed(1) + ' millimeters from base');
  canvas.setAttribute('aria-label', (loops.length === 1 ? 'Solid' : 'Hollow') + ' section at ' + label);
}
function draw() {
  frame = null;
  if (controls && !controls.hidden) {
    drawSection();
    return;
  }
  if (needsGeometry) mesh = preview();
  needsGeometry = false;
  const { vertices, faces, normals, innerStart } = mesh;
  const scale = size / (105 + mesh.height * 0.36);
  const cos = Math.cos(spin),
    sin = Math.sin(spin);
  const image = pixels.data;
  depth.fill(-Infinity);
  image.fill(0);
  const screen = vertices.map(([x, y, z], i) => {
    const horizontal = x * cos - y * sin;
    const toward = x * sin + y * cos;
    const vertical = z - mesh.height * 0.5;
    const [a, b, c] = normals[i];
    const nx = a * cos - b * sin,
      ny = a * sin + b * cos;
    const inside = i >= innerStart;
    const diffuse = Math.max(0, -nx * 0.62 + ny * 0.6 + c * 0.5);
    const spec = Math.max(0, -nx * 0.36 + ny * 0.9 + c * 0.23) ** 16;
    const rim = Math.max(0, nx * 0.9 - ny * 0.3 + c * 0.22);
    const light = inside ? 0.35 + (0.4 * z) / mesh.height : 1;
    const ao = 0.85 + (0.15 * z) / mesh.height;
    return [
      size / 2 + horizontal * scale,
      size / 2 - (vertical * 0.951 - toward * 0.309) * scale,
      toward * 0.951 + vertical * 0.309,
      light * (98 + 126 * diffuse + 46 * spec + 136 * rim) * ao,
      light * (50 + 136 * diffuse + 70 * spec + 82 * rim) * ao,
      light * (133 + 105 * diffuse + 26 * spec + 150 * rim) * ao,
    ];
  });
  for (const [i, j, k] of faces) {
    const a = screen[i],
      b = screen[j],
      c = screen[k];
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      vx = c[0] - a[0],
      vy = c[1] - a[1];
    const det = ux * vy - uy * vx;
    if (det <= 1e-6) continue;
    const minX = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(size - 1, Math.floor(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1])));
    const maxY = Math.min(size - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    for (let y = minY; y <= maxY; y++) {
      const dy = y - a[1];
      for (let x = minX; x <= maxX; x++) {
        const dx = x - a[0];
        const u = (dx * vy - dy * vx) / det,
          v = (dy * ux - dx * uy) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const pos = y * size + x;
        const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (depth[pos] >= z) continue;
        depth[pos] = z;
        const p = pos * 4;
        for (let t = 0; t < 3; t++)
          image[p + t] = a[t + 3] + u * (b[t + 3] - a[t + 3]) + v * (c[t + 3] - a[t + 3]);
        image[p + 3] = 255;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function update() {
  needsGeometry = true;
  sliceMesh = undefined;
  if (layer) {
    const fraction = Number(layer.value) / Number(layer.max);
    layer.max = String(+height.value * 5);
    layer.value = String(Math.max(1, Math.round(+layer.max * fraction)));
  }
  const h = height.value,
    t = twist.value;
  const size = h + ' mm tall';
  const description = 'Spiral vase with 15 ribs and ' + t + '° twist. The sample STL uses millimeters.';
  document.getElementById('model-size').textContent = h + ' mm · ' + t + '°';
  height.setAttribute('aria-valuetext', h + ' millimeters');
  twist.setAttribute('aria-valuetext', t + ' degrees');
  const go = document.getElementById('try-order');
  const dest = new URL(go.href);
  dest.search = new URLSearchParams({ height: h, twist: t });
  go.href = dest.href;
  if (order) {
    order.elements.modelSource.value = 'custom';
    order.elements.modelSize.value = size;
    order.elements.modelDetails.value = description;
    order.dispatchEvent(new Event('input'));
  }
  schedule();
}
let x0, spin0;
canvas.addEventListener('pointerdown', e => {
  if ((controls && !controls.hidden) || !e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  x0 = e.clientX;
  spin0 = spin;
});
canvas.addEventListener('pointermove', e => {
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  spin = spin0 + (e.clientX - x0) * 0.022;
  schedule();
});
turn.onclick = () => {
  spin += 0.6;
  schedule();
};
height.oninput = twist.oninput = update;
document.getElementById('stl').onclick = () => {
  const stl = binarySTL(vase(+height.value, +twist.value));
  const url = URL.createObjectURL(new Blob([stl], { type: 'model/stl' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'twist-' + height.value + 'mm-' + twist.value + 'deg.stl';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
panel.hidden = turn.hidden = false;
if (order) {
  // Apply a deep-linked design exactly once. Future redraws must not
  // overwrite a visitor's edits to the request form.
  const model = document.getElementById('shape-view'),
    layers = document.getElementById('layer-view');
  const select = enabled => {
    model.setAttribute('aria-pressed', String(!enabled));
    layers.setAttribute('aria-pressed', String(enabled));
    controls.hidden = !enabled;
    turn.hidden = enabled;
    if (!enabled) canvas.setAttribute('aria-label', modelLabel);
    canvas.classList.toggle('section-view', enabled);
    schedule();
  };
  model.onclick = () => select(false);
  layers.onclick = () => select(true);
  layer.oninput = schedule;
  const link = document.getElementById('try-order');
  link.onclick = event => {
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    document.querySelector('[data-printed-view="workflow"]').click();
    history.replaceState(null, '', link.href);
    const request = document.getElementById('request');
    request.tabIndex = -1;
    request.focus({ preventScroll: true });
    request.scrollIntoView({ block: 'start' });
  };
}
update();
