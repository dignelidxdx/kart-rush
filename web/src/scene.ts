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
  const ball = new T.SphereGeometry(1, 18, 12);
  function oval(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const o = mesh(parent, ball, color, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function texture(
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d")!);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(142, 48, 32),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      fog: false,
      map: texture(8, 512, (c) => {
        const gradient = c.createLinearGradient(0, 160, 0, 265);
        gradient.addColorStop(0, "#1667ed");
        gradient.addColorStop(0.7, "#50caff");
        gradient.addColorStop(1, "#fff3c6");
        c.fillStyle = gradient;
        c.fillRect(0, 0, 8, 512);
      }),
    }),
  );
  world.add(sky);
  world.fog = new T.Fog(0xb4edff, 42, 128);
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 6, 32, 32, 32);
      g.addColorStop(0, "#100926aa");
      g.addColorStop(0.72, "#10092666");
      g.addColorStop(1, "#10092600");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }),
  });
  const plane = new T.PlaneGeometry();
  function shadow(
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
  ) {
    const o = new T.Mesh(plane, shade);
    o.rotation.x = -Math.PI / 2;
    o.scale.set(w, d, 1);
    o.position.set(x, y, z);
    parent.add(o);
  }
  function sign(
    parent: T.Object3D,
    text: string,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) {
    const map = texture(512, 96, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 96);
      c.fillStyle = "#fff";
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          c.fillRect(24 * (((i + j) % 2) + 2 * j * 9), 24 * i, 24, 24);
        }
      c.font = "italic 1000 64px Arial";
      c.textAlign = "center";
      c.fillText(text, 256, 71, 350);
    });
    const label = new T.Mesh(plane, new T.MeshBasicMaterial({ map }));
    label.position.set(x, y, z);
    label.scale.set(w, h, 1);
    parent.add(label);
  }
  ring(0, 150, 0x83ce36, -0.08);
  ring(0, 19, 0x18cfdf, -0.06);
  ring(19, 2, 0xffdb82, -0.05);
  const road = texture(512, 512, (c) => {
    c.fillStyle = "#595971";
    c.fillRect(0, 0, 512, 512);
    let seed = 73;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let i = 0; i < 45000; i++) {
      c.fillStyle = i % 2 ? "#ffffff22" : "#11092f30";
      c.fillRect(rand() * 512, rand() * 512, 2, 1);
    }
  });
  road.wrapS = road.wrapT = T.RepeatWrapping;
  road.repeat.set(14, 14);
  road.anisotropy = 4;
  const asphalt = new T.Mesh(
    new T.RingGeometry(33.5, 46.5, 256),
    new T.MeshStandardMaterial({ map: road }),
  );
  asphalt.rotation.x = -Math.PI / 2;
  world.add(asphalt);
  for (const r of [34, 45.8]) ring(r, 0.2, 0xfff7d4, 0.015);
  const cone = new T.ConeGeometry(1, 1, 12);
  const blades: T.Group[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48;
    const sector = new T.Group();
    sector.rotation.y = a;
    world.add(sector);
    for (const r of [33.5, 46.5]) {
      box(
        sector,
        i % 2 ? 0xf73852 : 0xfff8e8,
        r,
        0.13,
        0,
        0.92,
        0.32,
        r * 0.066,
      );
    }
    if (i % 2 === 0) box(sector, 0xfff3cd, 40, 0.012, 0, 0.16, 0.02, 1.45);
    if (i % 4 === 0) {
      const h = 7 + 9 * (1 + Math.sin(i * 47));
      oval(sector, i % 8 ? 0x178da1 : 0x297ead, 85, 0, 0, 17, h, 22);
      oval(sector, 0x5ac541, 64, -2, 0, 12, 6 + (i % 9), 10);
      const cloud = new T.Group();
      cloud.position.set(78, 16 + (i % 13), 0);
      sector.add(cloud);
      for (let j = -1; j <= 1; j++)
        oval(cloud, 0xffffff, 0, 0, j * 4, 4, j ? 2 : 4, 5);
    }
    if (i % 12 === 3) {
      const r = i % 24 === 3 ? 55 : 25;
      const mill = new T.Group();
      mill.position.set(r, 0, 0);
      mill.rotation.y = r > 40 ? -1 : 1;
      sector.add(mill);
      mesh(mill, new T.CylinderGeometry(1.15, 2, 7, 12), 0xffedc7, 0, 3.4, 0);
      mesh(mill, cone, 0xff5140, 0, 8, 0).scale.set(2, 2.6, 2);
      const rotor = new T.Group();
      rotor.position.set(0, 6.3, 1.7);
      mill.add(rotor);
      blades.push(rotor);
      for (let j = 0; j < 4; j++) {
        const arm = new T.Group();
        arm.rotation.z = (j * Math.PI) / 2;
        rotor.add(arm);
        box(arm, 0x864432, 0, 2, 0, 0.14, 4, 0.16);
        box(arm, 0xfff9df, 0.37, 2.7, 0, 0.65, 2.6, 0.13);
      }
      oval(rotor, 0xffbc19, 0, 0, 0.2, 0.49, 0.49, 0.4);
    } else {
      const r = i % 2 ? 29 - (i % 6) : 50 + (i % 5);
      const h = 2 + (i % 4);
      shadow(sector, r, -0.065, 0, 6, 5);
      box(sector, 0x854126, r, 1.5, 0, 0.54, 3.2, 0.54);
      oval(
        sector,
        i % 3 ? 0x119868 : 0x46b52b,
        r,
        h * 0.45 + 1.6,
        0,
        1.7,
        h * 0.6,
        1.65,
      );
      oval(
        sector,
        i % 3 ? 0x63ce38 : 0xa1dc30,
        r - 0.25,
        h * 0.7 + 1.8,
        0.1,
        1.45,
        h * 0.43,
        1.4,
      );
    }
    if (i % 8 === 2) {
      const y = 10 + (i % 9);
      const color = [0xff3757, 0xffac0b, 0x8649ed][i % 3];
      oval(sector, color, 57, y, 0, 2.4, 3, 2.4);
      oval(sector, 0xfff9d5, 57, y, 0, 2.45, 0.62, 2.45);
      box(sector, 0x995129, 57, y - 3.4, 0, 1, 0.8, 1);
    }
    if (i % 4 === 1) {
      for (const r of [32, 48]) {
        box(sector, 0x173567, r, 1.5, 0, 0.1, 3, 0.1);
        box(
          sector,
          i % 8 === 1 ? 0xff4262 : 0xffb814,
          r,
          2.55,
          -0.69,
          0.08,
          0.85,
          1.4,
        );
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const gate = new T.Group();
    gate.rotation.y = (i * Math.PI) / 2;
    world.add(gate);
    for (const x of [33.4, 46.6]) {
      box(gate, 0x202053, x, 3.4, 0, 0.65, 6.8, 0.75);
      for (let j = 0; j < 3; j++)
        box(gate, 0xffc018, x, 1 + j * 0.95, 0, 0.7, 0.49, 0.8);
    }
    box(gate, 0x202053, 40, 6.8, 0, 14.2, 1.8, 0.7);
    sign(
      gate,
      i ? "GATE 0" + i : "KART RUSH",
      i ? "#304dd0" : "#f33254",
      40,
      6.8,
      0.36,
      13.8,
      1.55,
    );
    if (!i)
      for (let j = 0; j < 24; j++) {
        box(
          gate,
          (j + Math.floor(j / 12)) % 2 ? 0xffffff : 0x171832,
          34.5 + (j % 12),
          0.035,
          Math.floor(j / 12),
          1,
          0.025,
          1,
        );
      }
  }
  function kart(ghost: boolean) {
    const group = new T.Group();
    const paint = 0xe71d44,
      dark = 0x18182e;
    if (!ghost) shadow(group, 0, 0.062, 0, 3.7, 4.2);
    box(group, dark, 0, 0.31, 0, 1.85, 0.25, 2.36);
    oval(group, paint, 0, 0.58, 0, 1.04, 0.49, 1.48);
    box(group, 0xffc922, 0, 0.47, 1.21, 1.64, 0.19, 0.25);
    box(group, dark, 0, 0.64, 1.18, 1.35, 0.23, 0.25);
    const driver = new T.Group();
    group.add(driver);
    oval(driver, 0x2253cb, 0, 1, 0, 0.55, 0.57, 0.47);
    oval(driver, 0xff3727, 0, 1.34, 0, 0.59, 0.16, 0.51);
    oval(driver, 0xf97818, 0, 1.88, 0, 0.695, 0.62, 0.6);
    mesh(driver, new T.CylinderGeometry(.708,.708,.145,32),dark,0,1.96,0).scale.z=.87;
    box(driver,0xffb30f,0,1.96,.62,.27,.17,.045);
    box(driver,dark,0,1.96,.65,.15,.075,.015);
    oval(driver,0xffeaca,0,1.64,.47,.36,.16,.1);
    oval(driver,0xf97818,.47,1.28,.58,.21,.5,.17).rotation.z=-.9;
    oval(driver,0xfff4ce,.82,1.57,.58,.16,.23,.15).rotation.z=-.9;
    oval(driver, 0xfff4ce, 0, 1.71, -0.42, 0.58, 0.33, 0.34);
    const flames: T.Mesh[] = [];
    for (const side of [-1, 1]) {
      const x = side * 0.56;
      oval(driver, 0xff951c, x * 0.97, 1.76, 0.03, 0.22, 0.22, 0.31);
      oval(driver, dark, side * 0.26, 1.98, -0.53, 0.061, 0.11, 0.07);
      mesh(driver, cone, dark, x * 0.8, 2.42, 0).scale.set(0.25, 0.6, 0.23);
      mesh(driver, cone, 0xf97818, x * 0.8, 2.32, 0).scale.set(
        0.28,
        0.55,
        0.26,
      );
      oval(driver, 0x2357c3, x, 1.05, -0.24, 0.16, 0.17, 0.39);
      oval(driver, 0xfffaf0, x, 1.08, -0.62, 0.18, 0.17, 0.17);
      box(group, dark, x, 0.92, 1.02, 0.1, 0.47, 0.13);
      box(group, paint, x * 1.8, 1.14, 1.04, 0.11, 0.29, 0.48);
      for (const z of [-0.83, 0.83]) {
        const tire = mesh(
          group,
          new T.CylinderGeometry(0.419, 0.419, 0.51, 24),
          dark,
          side * 0.97,
          0.43,
          z,
        );
        tire.rotation.z = Math.PI / 2;
        oval(group, 0xffae12, side * 1.23, 0.43, z, 0.055, 0.27, 0.27);
        oval(group, dark, side * 1.28, 0.43, z, 0.04, 0.13, 0.13);
      }
      for (const [z, r, col] of [
        [1.33, 0.165, 0x939ebe],
        [1.41, 0.115, 0x20192e],
      ]) {
        mesh(
          group,
          new T.CylinderGeometry(r, r, 0.17, 16),
          col,
          x,
          0.49,
          z,
        ).rotation.x = Math.PI / 2;
      }
      const fire = mesh(group, cone, 0xffb013, x, 0.49, 1.55);
      fire.rotation.x = Math.PI / 2;
      fire.visible = false;
      flames.push(fire);
    }
    box(group, paint, 0, 1.16, 1.03, 2, 0.14, 0.37);
    box(group, 0xfff7d9, 0, 1.17, 1.225, 0.41, 0.14, 0.02);
    oval(driver, dark, 0, 1.7, -0.75, 0.1, 0.08, 0.08);
    if (ghost) {
      const glass = new T.MeshBasicMaterial({
        color: 0x34faff,
        opacity: 0.24,
        transparent: true,
        depthWrite: false,
      });
      group.traverse((o) => {
        if (o instanceof T.Mesh) o.material = glass;
      });
    }
    world.add(group);
    return { group, driver, flames };
  }
  const player = kart(false),
    rival = kart(true);
  const sparks = Array.from({ length: 22 }, (_, i) =>
    box(player.group, i % 3 ? 0xffcd00 : 0xffffff, 0, 0, 0, 0.04, 0.04, 0.2),
  );
  let turn = 0,
    previous = 40,
    lastTick = -1;
  function position(k: typeof player, s: Snapshot, steer: number) {
    const o = k.group;
    o.position.set(
      s.radius * Math.cos(s.angle),
      0,
      -s.radius * Math.sin(s.angle),
    );
    o.rotation.y = s.angle - steer * (s.charge ? 0.38 : 0.19);
    k.driver.rotation.z = -steer * 0.12;
    k.flames.forEach((f) => {
      f.visible = s.boost > 0;
      const len = 0.94 + 0.4 * Math.sin(s.ticks * 2);
      f.scale.set(0.16, len, 0.16);
      f.position.z = 1.47 + len / 2;
    });
  }
  return (s: Snapshot, ghost?: Snapshot) => {
    if (lastTick !== s.ticks) {
      turn = s.ticks ? turn * 0.7 + 0.3 * Math.sign(s.radius - previous) : 0;
      previous = s.radius;
      lastTick = s.ticks;
    }
    position(player, s, turn);
    rival.group.visible = !!ghost;
    if (ghost) position(rival, ghost, 0);
    sparks.forEach((spark, i) => {
      spark.visible = s.charge > 0;
      const t = ((s.ticks + i * 7) % 23) / 23;
      spark.position.set(
        (i % 2 ? 1 : -1) * (1 + t * 0.65),
        0.13 + t * (1 - t) * (i % 5) * 0.45,
        1 + t * 1.6,
      );
      spark.scale.z = s.charge >= 30 ? 0.44 : 0.15;
    });
    blades.forEach((b, i) => (b.rotation.z = i + s.ticks * 0.017));
    const { x, z } = player.group.position;
    const distance = 5.5 + s.speed * 0.027;
    camera.position.set(
      x + Math.sin(s.angle) * distance,
      3.12,
      z + Math.cos(s.angle) * distance,
    );
    camera.lookAt(x - Math.sin(s.angle) * 5, 0.94, z - Math.cos(s.angle) * 5);
    sky.position.copy(camera.position);
    renderer.render(world, camera);
  };
}
