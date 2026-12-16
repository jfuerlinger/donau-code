import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvas, texture } from "../geo";
import type { human } from "../models";
import {
  texture as sample,
  uv,
  vec3,
  normalView,
  positionViewDirection,
} from "three/tsl";
import type { Surface } from "./surfaces";

const finish = (color: number, metalness = 0, roughness = 0.65, emissive = 0) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, emissive });
function replace(group: T.Group, compact = false) {
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function add(
    m: T.Material,
    g: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (!batches.has(m)) batches.set(m, []);
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    batches.get(m)!.push(g.index ? g.toNonIndexed() : g);
  }
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.014,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(m, new RoundedBoxGeometry(w, h, d, 2, r), x, y, z, rx, ry, rz);
  }
  function oval(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(
      m,
      new T.SphereGeometry(1, compact ? 9 : 18, compact ? 7 : 12).scale(
        w,
        h,
        d,
      ),
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  function commit() {
    for (const child of [...group.children])
      if (child instanceof T.Mesh) {
        child.removeFromParent();
        child.geometry.dispose();
      }
    if (compact) {
      const pieces: T.BufferGeometry[] = [];
      for (const [m, parts] of batches) {
        for (const g of parts) {
          const count = g.attributes.position.count,
            colors = new Float32Array(count * 3);
          for (let i = 0; i < count; i++)
            (m as T.MeshStandardMaterial).color.toArray(colors, 3 * i);
          g.setAttribute("color", new T.BufferAttribute(colors, 3));
          pieces.push(g);
        }
      }
      const mesh = new T.Mesh(mergeGeometries(pieces), pedestrian);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return;
    }
    for (const [m, parts] of batches) {
      const mesh = new T.Mesh(mergeGeometries(parts), m);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return { add, box, oval, commit };
}

// Elliptical sections run from the hem to the shoulders. Preserve the animation pivots.
function cloth(rings: [number, number, number, number?][]) {
  const p: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  rings.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i <= 24; i++) {
      const a = (i * Math.PI) / 12,
        k = p.length / 3,
        fold = 1 + 0.016 * Math.sin(6 * a + 3 * j);
      p.push(w * Math.sin(a) * fold, y, z + d * Math.cos(a) * fold);
      uv.push(i / 24, y * 1.6);
      if (i && j) idx.push(k - 26, k - 25, k, k - 26, k, k - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function dress(
  { torso, limbs }: ReturnType<typeof human>,
  fabric: Surface,
) {
  function weave(color: number) {
    const material = new T.MeshStandardNodeMaterial({
      normalMap: fabric.normalMap,
      roughnessMap: fabric.roughnessMap,
      normalScale: new T.Vector2(0.79, 0.79),
    });
    const weave = sample(fabric.map, uv()).g.mul(8).add(0.24);
    const edge = normalView.dot(positionViewDirection).abs().oneMinus().pow(3);
    const shadow = uv()
      .y.mul(43)
      .add(uv().x.mul(9).sin().mul(2.2))
      .sin()
      .mul(0.081)
      .add(0.91);
    const tint = new T.Color(color);
    material.colorNode = vec3(tint.r, tint.g, tint.b).mul(weave).mul(shadow);
    material.emissiveNode = vec3(0.061, 0.039, 0.037).mul(edge);
    return material;
  }
  const jeans = new T.MeshStandardMaterial({ ...fabric, color: 0x888a9b });
  const coat = weave(0x108d86),
    hem = weave(0x0d5257),
    bag = weave(0x252731),
    pocket = weave(0x383947);
  const skin = finish(0xb97251),
    hair = finish(0x271815, 0, 0.52),
    strand = finish(0x39251d),
    metal = finish(0x90959c, 0.77, 0.24),
    tag = finish(0xe46e34),
    shoe = finish(0xeae3d8);
  const { add, box, oval, commit } = replace(torso);
  add(
    coat,
    cloth([
      [-0.055, 0.186, 0.134],
      [-0.016, 0.215, 0.145],
      [0.036, 0.227, 0.157],
      [0.053, 0.212, 0.15],
      [0.086, 0.223, 0.149],
      [0.13, 0.209, 0.143],
      [0.26, 0.209, 0.14],
      [0.394, 0.238, 0.151],
      [0.485, 0.253, 0.135],
      [0.535, 0.218, 0.125],
      [0.577, 0.11, 0.094],
      [0.59, 0.065, 0.058],
    ]),
  );
  oval(hem, 0, 0.504, 0.077, 0.235, 0.11, 0.139);
  oval(coat, 0, 0.49, 0.108, 0.223, 0.112, 0.129);
  oval(skin, 0, 0.61, 0, 0.077, 0.121, 0.078);
  oval(skin, 0, 0.746, -0.021, 0.113, 0.154, 0.13);
  oval(skin, 0, 0.7, -0.128, 0.02, 0.034, 0.033);
  oval(hair, 0, 0.797, 0.001, 0.12, 0.128, 0.139);
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 32);
    oval(
      i % 4 ? hair : strand,
      0.092 * r * Math.sin(a),
      0.907 - 0.086 * r * r,
      0.096 * r * Math.cos(a),
      0.041,
      0.039,
      0.056,
      -0.35,
      -0.67,
      -0.32,
    );
  }
  box(bag, 0, 0.744, -0.146, 0.185, 0.012, 0.021);
  box(bag, 0, 0.255, 0.188, 0.37, 0.494, 0.193, 0.075);
  box(pocket, 0, 0.24, 0.207, 0.34, 0.432, 0.172, 0.051);
  box(bag, 0, 0.194, 0.273, 0.324, 0.252, 0.077, 0.038);
  box(pocket, 0, 0.18, 0.286, 0.311, 0.212, 0.08, 0.026);
  box(bag, 0, 0.247, 0.327, 0.296, 0.009, 0.005);
  box(tag, 0.111, 0.227, 0.333, 0.012, 0.041, 0.006, 0.003, 0, 0, 0.24);
  box(metal, 0.115, 0.246, 0.335, 0.014, 0.014, 0.008);
  for (const s of [-1, 1]) {
    box(hem, s * 0.132, 0.17, 0.328, 0.016, 0.143, 0.003, 0.001);
    box(metal, s * 0.132, 0.197, 0.332, 0.023, 0.022, 0.005, 0.002);
    box(hem, s * 0.181, 0.302, 0.233, 0.025, 0.014, 0.11, 0.004);
  }
  box(metal, 0, 0.273, 0.312, 0.262, 0.004, 0.004, 0.002);
  box(tag, 0, 0.393, 0.295, 0.052, 0.054, 0.009, 0.006, 0, 0, Math.PI / 4);
  for (const s of [-1, 1]) {
    oval(skin, s * 0.111, 0.732, 0.001, 0.02, 0.037, 0.023);
    box(bag, s * 0.056, 0.739, -0.139, 0.091, 0.045, 0.02, 0.01, 0, s * 0.14);
    box(bag, s * 0.107, 0.747, -0.069, 0.01, 0.009, 0.15);
    box(
      bag,
      s * 0.158,
      0.532,
      -0.005,
      0.06,
      0.044,
      0.295,
      0.021,
      0,
      0,
      -s * 0.2,
    );
    box(
      bag,
      s * 0.159,
      0.392,
      -0.104,
      0.056,
      0.29,
      0.033,
      0.016,
      0,
      0,
      s * 0.15,
    );
    box(bag, s * 0.171, 0.194, 0.183, 0.07, 0.155, 0.132, 0.022);
    box(metal, s * 0.135, 0.343, 0.285, 0.008, 0.042, 0.01);
    box(bag, s * 0.009, 0.393, 0.301, 0.005, 0.021, 0.005);
  }
  commit();
  for (const { hip, knee, arm, s } of limbs) {
    const a = replace(arm),
      l = replace(hip),
      k = replace(knee);
    a.add(
      coat,
      cloth([
        [-0.505, 0.055, 0.053, -0.073],
        [-0.46, 0.079, 0.077, -0.063],
        [-0.438, 0.074, 0.071, -0.059],
        [-0.405, 0.076, 0.08, -0.048],
        [-0.296, 0.086, 0.084],
        [-0.26, 0.08, 0.075],
        [-0.239, 0.086, 0.09],
        [-0.107, 0.087, 0.09],
        [-0.04, 0.094, 0.1],
        [0.021, 0.086, 0.088],
        [0.058, 0.064, 0.067],
        [0.072, 0.013, 0.012],
      ]),
      -s * 0.012,
    );
    a.oval(hem, 0, -0.493, -0.072, 0.061, 0.041, 0.067);
    a.oval(skin, 0, -0.572, -0.073, 0.042, 0.099, 0.056);
    a.oval(skin, -s * 0.032, -0.565, -0.114, 0.018, 0.048, 0.022, 0.28);
    l.add(
      jeans,
      cloth([
        [-0.457, 0.05, 0.058],
        [-0.405, 0.08, 0.088],
        [-0.35, 0.084, 0.093],
        [-0.33, 0.08, 0.097],
        [-0.18, 0.098, 0.114],
        [-0.082, 0.109, 0.123],
        [0.06, 0.112, 0.133],
      ]),
    );
    k.add(
      jeans,
      cloth([
        [-0.413, 0.068, 0.071],
        [-0.38, 0.078, 0.073],
        [-0.35, 0.069, 0.069],
        [-0.3, 0.064, 0.067],
        [-0.177, 0.075, 0.082, 0.01],
        [-0.08, 0.078, 0.082, 0.009],
        [-0.056, 0.088, 0.089],
        [-0.04, 0.08, 0.08],
        [0.032, 0.081, 0.09],
      ]),
    );
    k.box(shoe, 0, -0.47, -0.057, 0.157, 0.052, 0.3, 0.024);
    k.box(bag, 0, -0.428, -0.053, 0.151, 0.078, 0.289, 0.036);
    k.box(pocket, 0, -0.394, 0.005, 0.152, 0.096, 0.178, 0.033);
    k.box(tag, 0, -0.406, 0.096, 0.039, 0.056, 0.006);
    for (let i = 0; i < 4; i++)
      k.box(
        shoe,
        0,
        -0.386 + i * 0.008,
        -0.132 + i * 0.017,
        0.095,
        0.006,
        0.009,
      );
    a.commit();
    l.commit();
    k.commit();
  }
}

// Cross sections of the body and cabin from bonnet to tailgate.
function shell(
  sections: [number, number, number][],
  base: number,
  taper: number,
) {
  const points: number[] = [],
    triangles: number[] = [];
  const outline = [
    [0, 0],
    [0.9, 0],
    [0.98, 0.06],
    [1, 0.52],
    [0.985, 0.76],
    [taper, 0.94],
    [taper - 0.09, 0.985],
    [0, 1],
  ];
  const profile = outline.concat(
    outline
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  );
  const n = profile.length;
  sections.forEach(([z, w, h], j) => {
    for (const [x, y] of profile) points.push(x * w, base + (h - base) * y, z);
    if (j)
      for (let i = 0; i < n; i++) {
        const a = j * n + i,
          b = j * n + ((i + 1) % n);
        triangles.push(a - n, b - n, b, a - n, b, a);
      }
  });
  const end = (sections.length - 1) * n;
  for (let k = 1; k < n - 1; k++)
    triangles.push(0, k + 1, k, end, end + k, end + k + 1);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2),
  );
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}
export function coupe(car: T.Group) {
  const { box, add, oval, commit } = replace(car);
  const paint = new T.MeshPhysicalMaterial({
    color: 0xc52c12,
    metalness: 0.48,
    roughness: 0.27,
    clearcoat: 1,
    clearcoatRoughness: 0.085,
  });
  const glass = finish(0x263344, 0.76, 0.115),
    chrome = finish(0xb7bdca, 0.86, 0.22);
  const trim = finish(0x101217, 0.28, 0.35),
    tyre = finish(0x141418, 0, 0.9);
  const brake = finish(0x93000a, 0.3, 0.28, 0xff0a04),
    beam = finish(0xffffff, 0.1, 0.25, 0xfff8d7);
  const plate = finish(0xeee9e1, 0.18, 0.34);
  const number = canvas(512, 112);
  number.fillStyle = "#ece7d9";
  number.fillRect(0, 0, 512, 112);
  number.fillStyle = "#214181";
  number.fillRect(0, 0, 46, 112);
  number.fillStyle = "#16192b";
  number.font = "bold 86px monospace";
  number.fillText("DC  042", 86, 88);
  number.fillStyle = "#bb1b25";
  number.fillRect(216, 32, 28, 39);
  number.fillStyle = "#fff";
  number.fillRect(216, 43, 28, 12);
  const badge = new T.Mesh(
    new T.PlaneGeometry(0.475, 0.097),
    new T.MeshStandardMaterial({ map: texture(number), roughness: 0.36 }),
  );
  badge.position.set(0, 0.555, 2.192);
  add(
    paint,
    shell(
      [
        [-2.15, 0.78, 0.62],
        [-2.11, 0.86, 0.675],
        [-1.95, 0.927, 0.77],
        [-1.47, 0.96, 0.859],
        [-0.99, 0.936, 0.913],
        [-0.35, 0.93, 0.938],
        [0.75, 0.93, 0.96],
        [1.39, 0.964, 0.99],
        [1.83, 0.953, 0.992],
        [2.084, 0.915, 0.964],
        [2.166, 0.835, 0.926],
        [2.18, 0.79, 0.885],
      ],
      0.205,
      0.929,
    ),
  );
  add(
    glass,
    shell(
      [
        [-1.14, 0.794, 0.866],
        [-0.51, 0.829, 1.33],
        [-0.317, 0.85, 1.405],
        [0.164, 0.849, 1.445],
        [0.82, 0.85, 1.423],
        [1.16, 0.83, 1.376],
        [1.87, 0.806, 0.922],
      ],
      0.862,
      0.87,
    ),
  );
  add(
    paint,
    shell(
      [
        [-0.447, 0.633, 1.365],
        [-0.315, 0.706, 1.424],
        [0.14, 0.72, 1.473],
        [0.76, 0.72, 1.457],
        [1.17, 0.719, 1.399],
        [1.23, 0.7, 1.364],
      ],
      1.35,
      0.89,
    ),
  );
  box(trim, 0, 0.225, 0, 1.839, 0.132, 4.14, 0.061);
  box(trim, 0, 0.769, 2.14, 1.774, 0.204, 0.123, 0.052);
  box(trim, 0, 0.309, 2.128, 1.769, 0.177, 0.127, 0.065);
  box(trim, 0, 0.955, 2.06, 1.733, 0.05, 0.183, 0.022);
  box(trim, 0, 0.506, -2.131, 1.538, 0.224, 0.098, 0.048);
  box(brake, 0, 0.824, 2.204, 1.45, 0.014, 0.01);
  box(plate, 0, 0.555, 2.183, 0.486, 0.103, 0.015);
  for (const dir of [-1, 1])
    box(trim, dir * 0.182, 0.556, 2.193, 0.012, 0.013, 0.004);
  for (let i = 0; i < 7; i++)
    box(trim, 0, 1.005 + i * 0.047, 1.724 - i * 0.069, 1.35, 0.007, 0.01);
  box(trim, 0, 1.375, 1.215, 1.432, 0.043, 0.118);
  box(brake, 0, 1.372, 1.276, 0.584, 0.016, 0.009);
  box(trim, 0, 0.624, 2.182, 0.532, 0.034, 0.041);
  box(chrome, 0, 0.756, 2.203, 0.082, 0.022, 0.015);
  for (const s of [-1, 1]) {
    box(
      paint,
      s * 0.771,
      1.139,
      -0.747,
      0.08,
      0.865,
      0.068,
      0.025,
      0.954,
      0,
      s * 0.188,
    );
    box(
      paint,
      s * 0.776,
      1.16,
      1.471,
      0.139,
      0.884,
      0.143,
      0.05,
      -1.018,
      0,
      s * 0.19,
    );
    box(
      trim,
      s * 0.833,
      1.15,
      0.188,
      0.064,
      0.497,
      0.104,
      0.01,
      0.095,
      0,
      s * 0.206,
    );
    box(chrome, s * 0.85, 0.953, 0.33, 0.027, 0.02, 2.522, 0.008, -0.025);
    oval(paint, s * 0.962, 1.008, -0.77, 0.144, 0.069, 0.083);
    oval(glass, s * 0.967, 1.009, -0.728, 0.123, 0.056, 0.049);
    box(trim, s * 0.94, 0.276, 0, 0.054, 0.096, 2.64, 0.019);
    box(chrome, s * 0.958, 0.32, 0, 0.031, 0.023, 2.52);
    box(trim, s * 0.932, 0.587, 0.199, 0.013, 0.59, 0.009);
    for (const z of [0.929, -0.054])
      box(chrome, s * 0.924, 0.8, z, 0.055, 0.033, 0.212);
    box(
      trim,
      s * 0.615,
      0.656,
      -2.08,
      0.503,
      0.124,
      0.143,
      0.049,
      0,
      s * 0.304,
    );
    box(
      beam,
      s * 0.618,
      0.676,
      -2.154,
      0.432,
      0.032,
      0.031,
      0.014,
      0,
      s * 0.304,
    );
    box(brake, s * 0.637, 0.81, 2.208, 0.45, 0.045, 0.02);
    box(brake, s * 0.725, 0.745, 2.208, 0.259, 0.024, 0.021);
    box(brake, s * 0.849, 0.778, 2.208, 0.024, 0.091, 0.022);
    box(chrome, s * 0.648, 0.277, 2.197, 0.204, 0.087, 0.064, 0.029);
    box(trim, s * 0.648, 0.277, 2.22, 0.177, 0.07, 0.044, 0.019);
    for (const z of [-1.366, 1.372]) {
      const y = 0.365;
      add(
        trim,
        new T.CylinderGeometry(0.397, 0.397, 0.065, 40),
        s * 0.941,
        y,
        z,
        0,
        0,
        Math.PI / 2,
      );
      add(
        tyre,
        new T.TorusGeometry(0.298, 0.071, 12, 48),
        s * 0.948,
        y,
        z,
        0,
        Math.PI / 2,
      );
      add(
        chrome,
        new T.TorusGeometry(0.234, 0.016, 8, 48),
        s * 1.001,
        y,
        z,
        0,
        Math.PI / 2,
      );
      add(
        trim,
        new T.CylinderGeometry(0.228, 0.228, 0.027, 36),
        s * 0.986,
        y,
        z,
        0,
        0,
        Math.PI / 2,
      );
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5;
        box(
          chrome,
          s * 1.004,
          y + 0.121 * Math.cos(a),
          z + 0.121 * Math.sin(a),
          0.018,
          0.217,
          0.022,
          0.006,
          a + 0.13,
        );
      }
      oval(chrome, s * 1.013, y, z, 0.021, 0.057, 0.057);
      oval(trim, s * 1.027, y, z, 0.014, 0.029, 0.029);
    }
  }
  commit();
  // Contact shading under the chassis also remains visible in full shade.
  const ao = canvas(128, 256);
  ao.shadowColor = "#000";
  ao.shadowBlur = 15;
  ao.fillStyle = "#000";
  ao.fillRect(18, 30, 92, 196);
  const contact = new T.Mesh(
    new T.PlaneGeometry(2.6, 5.1),
    new T.MeshBasicMaterial({
      map: texture(ao),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.024;
  car.add(contact, badge);
  return paint;
}

const pedestrian = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.79,
});
export function streetLife(
  car: T.Group,
  paint: T.MeshPhysicalMaterial,
  cars: T.Group[],
  people: ReturnType<typeof human>[],
) {
  const colors = [0x495c71, 0xe7d6af, 0x236f73, 0x812d41];
  cars.forEach((v, i) => {
    const finish = paint.clone();
    finish.color.set(colors[i % colors.length]);
    for (const child of [...v.children])
      if (child instanceof T.Mesh) {
        child.geometry.dispose();
        child.removeFromParent();
      }
    for (const child of car.children) {
      if (
        child instanceof T.Mesh &&
        child.geometry.type === "PlaneGeometry" &&
        !child.material.transparent
      )
        continue;
      const copy = child.clone();
      if (copy instanceof T.Mesh && copy.material === paint)
        copy.material = finish;
      v.add(copy);
    }
  });
  // Keep one draw per moving limb for the less detailed pedestrians.
  const skin = finish(0xb87550),
    hair = finish(0x261815),
    pants = finish(0x272b3b);
  people.forEach(({ torso, limbs, jacket }, i) => {
    const coat = finish(jacket),
      body = replace(torso, true);
    body.add(
      coat,
      cloth([
        [-0.05, 0.2, 0.14],
        [0.16, 0.19, 0.139],
        [0.4, 0.225, 0.144],
        [0.48, 0.249, 0.119],
        [0.56, 0.116, 0.085],
        [0.57, 0.055, 0.05],
      ]),
    );
    body.oval(skin, 0, 0.62, 0, 0.077, 0.124, 0.08);
    body.oval(skin, 0, 0.748, -0.026, 0.111, 0.154, 0.131);
    body.oval(hair, 0, 0.799, 0.005, 0.126, 0.137, 0.144);
    if (i % 3 === 0) body.oval(hair, 0, 0.704, 0.097, 0.128, 0.187, 0.079);
    body.commit();
    for (const { arm, s } of limbs) {
      const sleeve = replace(arm, true);
      sleeve.add(
        coat,
        cloth([
          [-0.506, 0.058, 0.06, -0.07],
          [-0.3, 0.076, 0.084],
          [-0.108, 0.081, 0.09],
          [-0.005, 0.091, 0.092],
          [0.047, 0.063, 0.071],
          [0.067, 0.01, 0.01],
        ]),
        -s * 0.019,
      );
      sleeve.oval(skin, 0, -0.565, -0.073, 0.04, 0.091, 0.056);
      sleeve.commit();
    }
    for (const { hip, knee } of limbs) {
      const thigh = replace(hip, true),
        shin = replace(knee, true);
      thigh.add(
        pants,
        cloth([
          [-0.457, 0.059, 0.067],
          [-0.405, 0.08, 0.08],
          [-0.208, 0.089, 0.111],
          [0.059, 0.11, 0.13],
        ]),
      );
      shin.add(
        pants,
        cloth([
          [-0.413, 0.068, 0.071],
          [-0.224, 0.073, 0.081],
          [0.031, 0.083, 0.086],
        ]),
      );
      shin.oval(hair, 0, -0.43, -0.049, 0.079, 0.065, 0.167);
      thigh.commit();
      shin.commit();
    }
  });
}
