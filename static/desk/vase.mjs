// Dimensions are millimeters. A single strip runs up the exterior, over the
// lip and down the interior. Two separate disks close the bottom and the floor.
export function vase(height, twist, segments = 180, levels = 48) {
  const vertices = [],
    faces = [];
  const rings = [];
  function ring(z, inset) {
    const h = z / height;
    const phase = (h * twist * Math.PI) / 180;
    const radius = 24 + 8.5 * Math.sin(1.82 * Math.PI * h) + 3 * h;
    const start = vertices.length;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * 2 * Math.PI + phase;
      const r = radius + 2 * Math.cos(15 * (a - phase)) - inset;
      vertices.push([r * Math.cos(a), r * Math.sin(a), z]);
    }
    if (rings.length) {
      const last = rings.at(-1);
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments;
        faces.push([last + i, last + j, start + i], [start + i, last + j, start + j]);
      }
    }
    rings.push(start);
  }
  // Use the same layer heights on the inner and outer walls.
  ring(0, 0);
  for (let i = 0; i <= levels; i++) ring(3 + ((height - 3) * i) / levels, 0);
  for (let i = levels; i >= 0; i--) ring(3 + ((height - 3) * i) / levels, 2.5);
  const base = vertices.length,
    floor = rings.at(-1);
  vertices.push([0, 0, 0], [0, 0, 3]);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    faces.push([base, j, i], [base + 1, floor + i, floor + j]);
  }
  return { vertices, faces, innerStart: rings[levels + 2], height };
}

export function normal(a, b, c) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2];
  const i = c[0] - a[0],
    j = c[1] - a[1],
    k = c[2] - a[2];
  const u = y * k - z * j,
    v = z * i - x * k,
    w = x * j - y * i;
  const len = Math.hypot(u, v, w) || 1;
  return [u / len, v / len, w / len];
}

export function binarySTL({ vertices, faces }) {
  const data = new DataView(new ArrayBuffer(84 + faces.length * 50));
  data.setUint32(80, faces.length, true);
  let offset = 84;
  for (const face of faces) {
    const points = face.map(i => vertices[i]);
    for (const v of [normal(...points), ...points]) {
      for (const component of v) {
        data.setFloat32(offset, component, true);
        offset += 4;
      }
    }
    offset += 2;
  }
  return data.buffer;
}

// Intersect triangles at an interior height. Each crossed edge belongs to two
// faces on a closed mesh. Keying by mesh edge keeps the two half-segments
// connected even when the plane hits an exact vertex or ring.
export function sectionAt(mesh, z) {
  const { vertices, faces, height } = mesh;
  if (!(z > 0 && z < height)) throw new RangeError('Pick an interior layer');
  const edges = new Map();
  function crossing(i, j) {
    const key = Math.min(i, j) * vertices.length + Math.max(i, j);
    if (!edges.has(key)) {
      const a = vertices[i],
        b = vertices[j];
      const t = (z - a[2]) / (b[2] - a[2]);
      const point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      edges.set(key, { point, links: [] });
    }
    return edges.get(key);
  }
  for (const face of faces) {
    const a = vertices[face[0]][2] > z,
      b = vertices[face[1]][2] > z,
      c = vertices[face[2]][2] > z;
    if (a === b && b === c) continue;
    const solo = a === b ? 2 : b === c ? 0 : 1;
    const first = crossing(face[solo], face[(solo + 1) % 3]);
    const second = crossing(face[solo], face[(solo + 2) % 3]);
    first.links.push(second);
    second.links.push(first);
  }
  const loops = [];
  let min = Infinity,
    max = -Infinity;
  for (const start of edges.values()) {
    if (start.seen) continue;
    const points = [];
    let node = start,
      previous;
    do {
      node.seen = true;
      points.push(node.point);
      min = Math.min(min, node.point[0]);
      max = Math.max(max, node.point[0]);
      const next = node.links[0] === previous ? node.links[1] : node.links[0];
      previous = node;
      node = next;
    } while (node !== start);
    loops.push(points);
  }
  // This single vase has at most one nested cavity.
  const areas = loops
    .map(points => {
      let area = 0;
      for (let i = 0; i < points.length; i++) {
        const a = points[i],
          b = points[(i + 1) % points.length];
        area += a[0] * b[1] - a[1] * b[0];
      }
      return Math.abs(area) / 2;
    })
    .sort((a, b) => b - a);
  return { loops, span: max - min, area: areas[0] - (areas[1] ?? 0) };
}
