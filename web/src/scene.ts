import * as T from "three";

export type Snapshot = {
  angle: number;
  radius: number;
  speed: number;
  charge: number;
  boost: number;
  ticks: number;
  gates: number;
  status: "running" | "finished" | "expired";
};

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const world = new T.Scene();
  world.background = new T.Color(0x8ce3ff);
  world.fog = new T.Fog(0xaceaff, 34, 110);
  const camera = new T.PerspectiveCamera(62, 1, 0.1, 170);
  const sun = new T.DirectionalLight(0xffefd3, 2.4);
  sun.position.set(24, 55, 18);
  world.add(sun, new T.HemisphereLight(0xffffff, 0xc1b4ff, 1.65));
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(canvas);

  const cube = new T.BoxGeometry();
  const materials = new Map<number, T.MeshStandardMaterial>();
  function mesh(
    parent: T.Object3D,
    shape: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, flatShading: true }),
      );
    const obj = new T.Mesh(shape, materials.get(color));
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function box(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const obj = mesh(parent, cube, color, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  function ring(r: number, width: number, color: number, y: number) {
    mesh(
      world,
      new T.RingGeometry(r, r + width, 192),
      color,
      0,
      y,
      0,
    ).rotation.x = -Math.PI / 2;
  }
  ring(0, 150, 0x60bf89, -0.08);
  ring(33.6, 12.8, 0x424462, 0);
  ring(34, 0.15, 0xffefb0, 0.02);
  ring(45.85, 0.15, 0xffefb0, 0.02);
  const peak = new T.ConeGeometry(1, 1, 7);
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48;
    const place = (r: number, h: number) =>
      [r * Math.cos(a), h, -r * Math.sin(a)] as const;
    for (const r of [33.5, 46.5]) {
      box(
        world,
        i % 2 ? 0xff4655 : 0xffffff,
        ...place(r, 0.19),
        0.85,
        0.42,
        r * 0.066,
      ).rotation.y = a;
    }
    if (i % 2 === 0)
      box(world, 0xf4f3cd, ...place(40, 0.015), 0.14, 0.02, 1.8).rotation.y = a;
    if (i % 3 === 0) {
      const h = 10 + ((i * 7) % 24);
      mesh(
        world,
        peak,
        i % 2 ? 0x5762a4 : 0x7776c5,
        ...place(82, h / 2),
      ).scale.set(15, h, 15);
    }
    const r = i % 2 ? 25 - (i % 7) : 52 + (i % 9);
    box(world, 0x80494c, ...place(r, 1), 0.45, 2, 0.45);
    mesh(world, peak, i % 3 ? 0x057961 : 0x10957a, ...place(r, 3)).scale.set(
      1.6,
      4 + (i % 4),
      1.6,
    );
  }
  for (let i = 0; i < 4; i++) {
    const gate = new T.Group();
    gate.rotation.y = (i * Math.PI) / 2;
    world.add(gate);
    for (const x of [33.4, 46.6]) box(gate, 0x191f42, x, 2.5, 0, 0.5, 5, 0.5);
    box(gate, i ? 0xff8e32 : 0xd7ff44, 40, 5, 0, 14, 0.75, 0.55);
    for (let j = 0; j < 24; j++) {
      box(
        gate,
        (j + Math.floor(j / 12)) % 2 ? 0xffffff : 0x171832,
        34.5 + (j % 12),
        0.04,
        Math.floor(j / 12),
        1,
        0.025,
        1,
      );
    }
  }

  function kart(ghost: boolean) {
    const group = new T.Group();
    const paint = ghost ? 0x27efff : 0xff383e;
    box(group, 0x141628, 0, 0.29, 0, 1.68, 0.28, 2.22);
    box(group, paint, 0, 0.56, 0, 1.45, 0.48, 2.08);
    box(group, 0xffdd48, 0, 0.6, 1.05, 0.86, 0.18, 0.1);
    box(group, 0x20213b, 0, 0.98, 0.15, 0.68, 0.7, 0.57);
    mesh(group, new T.SphereGeometry(0.46, 12, 8), 0xffcf30, 0, 1.52, 0.12);
    box(group, paint, 0, 1.04, 0.93, 1.96, 0.12, 0.37);
    for (const x of [-0.52, 0.52]) {
      box(group, 0x28273c, x, 0.85, 0.9, 0.09, 0.34, 0.1);
      for (const z of [-0.72, 0.72]) {
        mesh(
          group,
          new T.CylinderGeometry(0.36, 0.36, 0.4, 14),
          0x181728,
          x * 1.7,
          0.36,
          z,
        ).rotation.z = Math.PI / 2;
      }
    }
    if (ghost)
      group.traverse((obj) => {
        if (obj instanceof T.Mesh)
          obj.material = new T.MeshBasicMaterial({
            color: paint,
            opacity: 0.23,
            transparent: true,
            depthWrite: false,
          });
      });
    world.add(group);
    return group;
  }
  const player = kart(false),
    rival = kart(true);
  function position(obj: T.Group, s: Snapshot) {
    obj.position.set(
      s.radius * Math.cos(s.angle),
      0,
      -s.radius * Math.sin(s.angle),
    );
    obj.rotation.y = s.angle;
  }
  return (s: Snapshot, ghost?: Snapshot) => {
    position(player, s);
    rival.visible = !!ghost;
    if (ghost) position(rival, ghost);
    const { x, z } = player.position;
    camera.position.set(
      x + Math.sin(s.angle) * 6,
      3.55,
      z + Math.cos(s.angle) * 6,
    );
    camera.lookAt(x - Math.sin(s.angle) * 4, 0.87, z - Math.cos(s.angle) * 4);
    renderer.render(world, camera);
  };
}
