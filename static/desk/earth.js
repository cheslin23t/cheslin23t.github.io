// Orthographic projection of Natural Earth 1:110m land. Each row stores its
// latitude band and successive west/east longitude pairs in tenths of a degree.
const rad = Math.PI / 180;
const unit = (lon, lat) => [Math.cos(lon) * Math.cos(lat), Math.sin(lon) * Math.cos(lat), Math.sin(lat)];
const vector = ([, lon, lat]) => unit(lon * rad, lat * rad);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function points(rows) {
  const land = [];
  for (const [degree, ...bands] of rows) {
    const phi = (degree + 0.5) * rad;
    const step = 1 / Math.cos(phi);
    for (let k = 0; k < bands.length; k += 2) {
      const first = Math.ceil(bands[k] / 10 / step);
      const last = Math.floor(bands[k + 1] / 10 / step);
      for (let i = first; i <= last; i++) land.push(unit(i * step * rad, phi));
    }
  }
  return land;
}

export async function createEarth(canvas, reset, home, away) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  const data = await fetch(new URL('./land.json', import.meta.url), { signal: AbortSignal.timeout?.(15000) });
  if (!data.ok) throw new Error('Map unavailable');
  const land = points(await data.json());
  const weight = matchMedia('(prefers-reduced-motion: reduce)');
  const size = navigator.hardwareConcurrency <= 2 ? 540 : 860;
  canvas.width = canvas.height = size;
  const c = size / 2;
  const r = c * 0.823;
  const midnight = '#071b34';
  const start = vector(home);
  let longitude = -71 * rad,
    latitude = 35 * rad,
    frame,
    drag,
    destination;
  const grid = [];
  for (let lat = -75; lat <= 75; lat += 15) {
    grid.push(Array.from({ length: 181 }, (_, i) => unit(i * 2 * rad, lat * rad)));
  }
  for (let lon = 0; lon < 360; lon += 15) {
    grid.push(Array.from({ length: 91 }, (_, i) => unit(lon * rad, (-90 + i * 2) * rad)));
  }

  function draw() {
    const cos = Math.cos(longitude),
      sin = Math.sin(longitude),
      tilt = Math.sin(latitude),
      upright = Math.cos(latitude);
    const project = ([x, y, z]) => {
      const u = x * cos + y * sin;
      return [c + r * (y * cos - x * sin), c - r * (z * upright - u * tilt), u * upright + z * tilt];
    };
    function circle(x, y, radius, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.clearRect(0, 0, size, size);
    const halo = ctx.createRadialGradient(c, c, r * 0.96, c, c, r * 1.2);
    halo.addColorStop(0, '#1392f552');
    halo.addColorStop(0.42, '#2077eb14');
    halo.addColorStop(1, '#106ce600');
    circle(c, c, r * 1.2, halo);
    const sea = ctx.createRadialGradient(c - r * 0.39, c - r * 0.64, 0, c, c, r * 1.15);
    sea.addColorStop(0, '#164c76');
    sea.addColorStop(0.57, '#0c3059');
    sea.addColorStop(0.86, midnight);
    sea.addColorStop(1, '#0a3054');
    circle(c, c, r, sea);
    ctx.strokeStyle = '#a9e5ff20';
    ctx.lineWidth = size / 870;
    ctx.beginPath();
    for (const line of grid) {
      let open = false;
      for (const v of line) {
        const [x, y, depth] = project(v);
        if (depth < 0) open = false;
        else if (open) ctx.lineTo(x, y);
        else {
          ctx.moveTo(x, y);
          open = true;
        }
      }
    }
    ctx.stroke();
    const ink = ctx.createLinearGradient(c - r * 0.3, c - r, c + r * 0.6, c + r);
    ink.addColorStop(0, '#9acff4');
    ink.addColorStop(0.5, '#63b9df');
    ink.addColorStop(1, '#327ac3');
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (const v of land) {
      const [x, y, depth] = project(v);
      if (depth <= 0) continue;
      const radius = r * (0.0021 + 0.00365 * depth);
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.fill();
    const air = ctx.createRadialGradient(c, c, r * 0.83, c, c, r);
    air.addColorStop(0, '#3d96ff00');
    air.addColorStop(0.86, '#36caff27');
    air.addColorStop(1, '#8ee2ff99');
    circle(c, c, r, air);
    ctx.strokeStyle = '#c0f8ffe6';
    ctx.lineWidth = size / 695;
    ctx.stroke();
    if (destination) {
      const angle = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            start.reduce((sum, v, i) => sum + v * destination[i], 0),
          ),
        ),
      );
      if (angle > 0.01 && angle < Math.PI) {
        const route = ctx.createLinearGradient(0, 0, size, 0);
        route.addColorStop(0, '#6affe2');
        route.addColorStop(0.85, '#fff9e6');
        ctx.strokeStyle = route;
        ctx.shadowColor = '#2ffff0';
        ctx.shadowBlur = size / 75;
        ctx.lineWidth = size / 270;
        ctx.beginPath();
        let open = false;
        for (let i = 0; i <= 100; i++) {
          const t = i / 100;
          const path = start.map(
            (v, j) =>
              (v * Math.sin(angle * (1 - t)) + destination[j] * Math.sin(angle * t)) / Math.sin(angle),
          );
          const d = 1 + 0.13 * Math.sin(t * Math.PI);
          const [x, y, depth] = project(path.map(v => v * d));
          if (depth < 0 && Math.hypot(x - c, y - c) < r) open = false;
          else if (open) ctx.lineTo(x, y);
          else {
            ctx.moveTo(x, y);
            open = true;
          }
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
    function marker(v, color) {
      const [x, y, depth] = project(v);
      if (depth < 0) return;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 0.15);
      glow.addColorStop(0, color + 'aa');
      glow.addColorStop(1, color + '00');
      circle(x, y, r * 0.15, glow);
      circle(x, y, r * 0.048, color + '44');
      ctx.lineWidth = size / 620;
      ctx.strokeStyle = color + 'ca';
      ctx.stroke();
      circle(x, y, r * 0.024, color);
      circle(x, y, r * 0.013, '#fff');
    }
    if (destination) marker(destination, '#ffb55d');
    marker(start, '#12f8ca');
    const angle = Math.round(wrap(longitude) / rad);
    canvas.setAttribute('aria-valuenow', String(angle));
    canvas.setAttribute('aria-valuetext', Math.abs(angle) + ' degrees ' + (angle < 0 ? 'west' : 'east'));
  }
  function compare(city, animate = true) {
    destination = city[1] != null && city !== home ? vector(city) : null;
    const lon = home[1] * rad + (destination ? wrap((city[1] - home[1]) * rad) * 0.5 : 14 * rad);
    const lat = destination ? Math.min(55, (home[2] + city[2]) / 2 + 3) * rad : 31 * rad;
    const x = longitude,
      y = latitude,
      turn = wrap(lon - x),
      begin = performance.now();
    cancelAnimationFrame(frame);
    const move = now => {
      const t = weight.matches || !animate ? 1 : Math.min(1, Math.max(0, (now - begin) / 580));
      const eased = t * t * (3 - 2 * t);
      longitude = x + turn * eased;
      latitude = y + (lat - y) * eased;
      draw();
      if (t < 1) frame = requestAnimationFrame(move);
    };
    away = city;
    move(begin);
  }
  const repaint = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, start: longitude, pointer: event.pointerId, width: canvas.clientWidth };
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    longitude = wrap(drag.start - ((event.clientX - drag.x) / drag.width) * 3.5);
    repaint();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  canvas.removeAttribute('aria-hidden');
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', 'Rotate globe. Home recenters the view.');
  canvas.setAttribute('aria-valuemin', '-180');
  canvas.setAttribute('aria-valuemax', '180');
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const shift = { ArrowLeft: -10, ArrowRight: 10, ArrowUp: 10, ArrowDown: -10 }[e.key];
    if (e.key === 'Home') compare(away);
    else if (shift) {
      longitude = wrap(longitude + shift * rad);
      repaint();
    } else return;
    e.preventDefault();
  });
  reset.hidden = false;
  reset.onclick = () => compare(away);
  compare(away, false);
  return { compare };
}
