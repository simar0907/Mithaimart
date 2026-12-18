import * as THREE from "three";
import { formatPrice, priceFor } from "@/lib/store-rules";
import type { FestivalBox, Product } from "@/lib/types";
import { makeSweet } from "./sweets";

// The 3D shop: a street front with doors, then a room with one counter for each region.
// Distances are in metres. The doors are at z = 0 and the shop goes back from there.

export type Stop = "outside" | "inside" | "North" | "West" | "East" | "South" | "boxes";
export const REGIONS = ["North", "West", "East", "South"] as const;

const PINK = "#b4125a";
const YELLOW = "#ffc233";
const GREEN = "#dde9c4";
const PLUM = "#3b0b26";
const BRASS = "#d9a441";
const BOX_COLOURS = ["#b4125a", "#e8731a", "#1e6fd9", "#2e6b3a", "#7a2fa0"];
const ROOM = { width: 15, depth: 15, height: 4.4 };

type View = { from: THREE.Vector3; to: THREE.Vector3 };
type Tray = { product: Product; stand: THREE.Group; counter: THREE.Group; x: number; y: number; z: number };
type Options = {
  canvas: HTMLCanvasElement;
  products: Product[];
  boxes: FestivalBox[];
  calm: boolean; // The visitor asked their device for less motion.
  onPickProduct: (id: number) => void;
  onPickDoor: () => void;
  onPickBoxes: () => void;
};

export function createShop({ canvas, products, boxes, calm, onPickProduct, onPickDoor, onPickBoxes }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#bfe0ee");
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80);

  const styles = getComputedStyle(document.body);
  const bodyFont = styles.fontFamily;
  const signFont = getComputedStyle(document.documentElement).getPropertyValue("--font-yatra") || "serif";

  // ---------- Small helpers ----------

  const paint = (colour: string, roughness = 0.75, metalness = 0) => new THREE.MeshStandardMaterial({ color: colour, roughness, metalness });
  const brass = paint(BRASS, 0.35, 0.6);
  const plum = paint(PLUM);
  const pink = paint(PINK, 0.6);
  const white = paint("#fffaf2");
  const glass = new THREE.MeshStandardMaterial({ color: "#e8f7fb", transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false });

  function box(parent: THREE.Object3D, size: [number, number, number], at: [number, number, number], material: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  }

  // Draws text or pictures on a canvas and turns it into a flat panel.
  function panel(parent: THREE.Object3D, size: [number, number], at: [number, number, number], pixels: number, draw: (pen: CanvasRenderingContext2D, w: number, h: number, refresh: () => void) => void) {
    const picture = document.createElement("canvas");
    picture.width = pixels;
    picture.height = Math.round((pixels * size[1]) / size[0]);
    const texture = new THREE.CanvasTexture(picture);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const refresh = () => {
      texture.needsUpdate = true;
    };
    draw(picture.getContext("2d")!, picture.width, picture.height, refresh);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  }

  function sign(parent: THREE.Object3D, text: string, size: [number, number], at: [number, number, number], back: string, front: string, small = "") {
    box(parent, [size[0] + 0.12, size[1] + 0.12, 0.08], [at[0], at[1], at[2] - 0.05], brass);
    panel(parent, size, at, 1024, (pen, w, h) => {
      pen.fillStyle = back;
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = front;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      let letters = h * (small ? 0.5 : 0.66);
      pen.font = `${letters}px ${signFont}`;
      letters *= Math.min(1, (w * 0.9) / pen.measureText(text).width);
      pen.font = `${letters}px ${signFont}`;
      pen.fillText(text, w / 2, h * (small ? 0.4 : 0.53));
      if (small) {
        pen.font = `${Math.min(h * 0.19, 62)}px ${bodyFont}`;
        pen.fillText(small, w / 2, h * 0.79, w * 0.94);
      }
    });
  }

  function dots(parent: THREE.Object3D, places: THREE.Vector3[], size: number, colours: string[]) {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), places.length);
    const matrix = new THREE.Matrix4();
    places.forEach((place, i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(place.x, place.y, place.z));
      mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    });
    parent.add(mesh);
  }

  // Marigold flowers on a string between two points.
  function garland(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, drop: number, count: number) {
    const places = Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const point = a.clone().lerp(b, t);
      point.y -= Math.sin(t * Math.PI) * drop;
      return point;
    });
    dots(parent, places, 0.065, ["#ff8a12", "#ffb81f", "#ff8a12", "#f4c430"]);
  }

  // ---------- Light ----------

  scene.add(new THREE.HemisphereLight("#fff6e6", "#b98aa0", 1.9));
  const sun = new THREE.DirectionalLight("#fff0d4", 1.7);
  sun.position.set(5, 9, 10);
  scene.add(sun);
  const inside = new THREE.DirectionalLight("#ffe9c9", 1.1);
  inside.position.set(-3, 8, 3);
  scene.add(inside);

  // ---------- Street front ----------

  const front = new THREE.Group();
  scene.add(front);
  box(front, [60, 0.1, 14], [0, -0.06, 7.1], paint("#c9bfc3", 0.95));
  box(front, [16, 0.12, 2], [0, 0, 1.1], paint("#ead9c4", 0.9));
  const wall = paint("#f7d3e0", 0.85);
  // The wall leaves gaps for the doors and two windows.
  box(front, [ROOM.width + 0.6, 2.4, 0.3], [0, 4, 0], wall);
  box(front, [ROOM.width + 0.6, 0.35, 0.5], [0, 5.35, 0], plum);
  for (const side of [-1, 1]) {
    box(front, [0.55, 2.9, 0.3], [side * 1.6, 1.4, 0], wall);
    box(front, [4, 0.75, 0.3], [side * 3.85, 0.35, 0], pink);
    box(front, [2, 2.9, 0.3], [side * 6.8, 1.4, 0], wall);
    box(front, [3.95, 2.1, 0.04], [side * 3.85, 1.77, 0], glass);
    for (const x of [1.95, 3.85, 5.8]) box(front, [0.08, 2.1, 0.1], [side * x, 1.77, 0.02], plum);
    // Plant pots by the door.
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.5, 18), paint("#c2562c"));
    pot.position.set(side * 1.75, 0.31, 0.85);
    front.add(pot);
    dots(front, Array.from({ length: 40 }, (_, i) => new THREE.Vector3(side * 1.75 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.62 + ((i * 7) % 10) * 0.035, 0.85 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i))), 0.07, ["#3f7d3a", "#57994a", "#3f7d3a", "#ff8a12"]);
  }
  // Striped awning.
  for (let i = 0; i < 26; i++) {
    const strip = box(front, [0.58, 0.05, 1.5], [(i - 12.5) * 0.58, 3.12, 0.82], i % 2 ? paint("#fffaf2") : pink);
    strip.rotation.x = 0.32;
    const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 18, 1, false, -Math.PI / 2, Math.PI), strip.material);
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(strip.position.x, 2.88, 1.53);
    front.add(scallop);
  }
  sign(front, "MithaiMart", [6.4, 1.25], [0, 4.3, 0.24], PINK, YELLOW);
  garland(front, new THREE.Vector3(-1.35, 2.72, 0.28), new THREE.Vector3(0, 2.72, 0.28), 0.3, 18);
  garland(front, new THREE.Vector3(0, 2.72, 0.28), new THREE.Vector3(1.35, 2.72, 0.28), 0.3, 18);

  // Two glass doors that swing in from their outer edges.
  const doors = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.32, 0, 0);
    const middle = -side * 0.66;
    box(hinge, [1.28, 2.75, 0.03], [middle, 1.42, 0], new THREE.MeshStandardMaterial({ color: "#ffe9c4", transparent: true, opacity: 0.42, roughness: 0.1 }));
    for (const y of [0.16, 2.72]) box(hinge, [1.3, 0.18, 0.08], [middle, y, 0], plum);
    for (const x of [-0.6, 0.6]) box(hinge, [0.1, 2.7, 0.08], [middle + x, 1.42, 0], plum);
    box(hinge, [0.05, 0.6, 0.16], [middle - side * 0.48, 1.35, 0], brass);
    front.add(hinge);
    return { hinge, side };
  });
  const doorHit = box(front, [2.7, 2.9, 0.5], [0, 1.4, 0.1], new THREE.MeshBasicMaterial({ visible: false }));
  doorHit.userData.door = true;

  // ---------- The room ----------

  const room = new THREE.Group();
  scene.add(room);
  const floorPicture = document.createElement("canvas");
  floorPicture.width = floorPicture.height = 128;
  const pen = floorPicture.getContext("2d")!;
  pen.fillStyle = "#fff6ea";
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = "#efb3c9";
  pen.fillRect(0, 0, 64, 64);
  pen.fillRect(64, 64, 64, 64);
  const tiles = new THREE.CanvasTexture(floorPicture);
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(8, 8);
  tiles.colorSpace = THREE.SRGBColorSpace;
  tiles.anisotropy = 8;
  const back = -ROOM.depth;
  box(room, [ROOM.width, 0.1, ROOM.depth], [0, 0, back / 2], new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.45 }));
  box(room, [ROOM.width, 0.1, ROOM.depth], [0, ROOM.height, back / 2], white);
  const walls = paint(GREEN, 0.9);
  box(room, [ROOM.width, ROOM.height, 0.2], [0, ROOM.height / 2, back], walls);
  for (const side of [-1, 1]) box(room, [0.2, ROOM.height, ROOM.depth], [(side * ROOM.width) / 2, ROOM.height / 2, back / 2], walls);
  for (const x of [-3.6, 0, 3.6]) {
    for (const z of [-3.5, -8]) {
      box(room, [0.02, 0.9, 0.02], [x, ROOM.height - 0.45, z], brass);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), new THREE.MeshStandardMaterial({ color: YELLOW, side: THREE.DoubleSide, roughness: 0.5 }));
      shade.position.set(x, ROOM.height - 1, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: "#fff3cf" }));
      bulb.position.set(x, ROOM.height - 1.1, z);
      room.add(shade, bulb);
    }
  }
  for (let x = -7; x < 7; x += 2) garland(room, new THREE.Vector3(x, 4.15, back + 0.3), new THREE.Vector3(x + 2, 4.15, back + 0.3), 0.35, 16);

  // ---------- Counters ----------

  const trays: Tray[] = [];
  const hits: THREE.Object3D[] = [doorHit];
  const counters = new Map<string, { group: THREE.Group; width: number }>();
  const spots: Record<string, { at: [number, number, number]; turn: number; room: number }> = {
    North: { at: [-6.5, 0, -6.2], turn: Math.PI / 2, room: 8.6 },
    West: { at: [6.5, 0, -6.2], turn: -Math.PI / 2, room: 8.6 },
    East: { at: [-4, 0, back + 1.15], turn: 0, room: 4.5 },
    South: { at: [4, 0, back + 1.15], turn: 0, room: 4.5 },
  };

  function label(parent: THREE.Object3D, product: Product, width: number, at: [number, number, number]) {
    panel(parent, [width, 0.3], at, 512, (pen, w, h, refresh) => {
      const write = () => {
        pen.fillStyle = "#fffaf2";
        pen.fillRect(h, 0, w - h, h);
        pen.fillStyle = PLUM;
        pen.textBaseline = "middle";
        pen.font = `700 ${h * 0.27}px ${bodyFont}`;
        pen.fillText(product.name, h + 14, h * 0.33, w - h - 24);
        pen.fillStyle = PINK;
        pen.font = `700 ${h * 0.25}px ${bodyFont}`;
        pen.fillText(`${formatPrice(priceFor(product.price_per_kg, 500))} / 500 g`, h + 14, h * 0.7, w - h - 24);
        refresh();
      };
      pen.fillStyle = YELLOW;
      pen.fillRect(0, 0, h, h);
      write();
      if (!product.image.startsWith("/photos/")) return;
      const photo = new Image();
      photo.onload = () => {
        const side = Math.min(photo.width, photo.height);
        pen.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, h, h);
        refresh();
      };
      photo.src = `/_next/image?url=${encodeURIComponent(product.image)}&w=256&q=75`;
    });
  }

  for (const region of REGIONS) {
    const spot = spots[region];
    const group = new THREE.Group();
    group.position.set(...spot.at);
    group.rotation.y = spot.turn;
    room.add(group);

    const here = products.filter((product) => product.region === region).sort((a, b) => (a.type === b.type ? a.id - b.id : a.type === "sweet" ? -1 : 1));
    const columns = Math.max(3, Math.ceil(here.length / 2));
    const gap = Math.min(1.18, spot.room / columns);
    const width = columns * gap + 0.3;
    counters.set(region, { group, width });

    box(group, [width, 0.5, 1.5], [0, 0.3, 0], pink);
    box(group, [width + 0.06, 0.06, 1.56], [0, 0.56, 0], brass);
    box(group, [width, 0.34, 1.4], [0, 0.74, -0.03], white);
    box(group, [width, 0.6, 0.7], [0, 1.2, -0.4], white);
    for (const y of [0.93, 1.52]) box(group, [width, 0.025, 0.03], [0, y, y < 1 ? 0.68 : -0.04], brass);
    // Glass on top and at the ends, held by brass posts.
    box(group, [width, 0.02, 0.9], [0, 2.2, -0.32], glass);
    for (const end of [-1, 1]) {
      box(group, [0.02, 1.27, 1.4], [(end * width) / 2, 1.555, -0.03], glass);
      for (const z of [0.1, -0.74]) box(group, [0.035, 1.29, 0.035], [(end * width) / 2, 1.555, z], brass);
    }
    // Jars on shelves behind.
    for (const y of [2.32, 2.74]) {
      box(group, [width * 0.94, 0.05, 0.3], [0, y, -0.85], paint("#b07a45"));
      const count = Math.floor(width / 0.42);
      const jars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14), new THREE.MeshStandardMaterial({ roughness: 0.25 }), count);
      const lids = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 14), brass, count);
      const matrix = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.42;
        jars.setMatrixAt(i, matrix.makeTranslation(x, y + 0.18, -0.85));
        jars.setColorAt(i, new THREE.Color(["#f2a52b", "#f7d77a", "#c9632b", "#e9c9a0", "#9fb65a", "#f0a3bf"][(i + (y > 2.5 ? 3 : 0)) % 6]));
        lids.setMatrixAt(i, matrix.makeTranslation(x, y + 0.355, -0.85));
      }
      group.add(jars, lids);
    }
    const places = [...new Set(here.map((product) => product.place).filter(Boolean))].slice(0, 5).join(", ");
    sign(group, `${region} India`, [Math.min(3.6, width * 0.85), 0.78], [0, 3.56, -0.72], PLUM, YELLOW, places);

    here.forEach((product, i) => {
      const row = i % 2; // 0 is the front row, 1 is the raised row behind.
      const x = (Math.floor(i / 2) - (columns - 1) / 2) * gap;
      const y = row ? 1.52 : 0.93;
      const z = row ? -0.4 : 0.33;
      const stand = new THREE.Group();
      stand.position.set(x, y, z);
      stand.scale.setScalar(Math.min(0.86, gap * 0.74));
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.035, 36), paint("#e9edf0", 0.25, 0.55));
      plate.position.y = 0.018;
      const sweet = makeSweet(product);
      sweet.position.y = 0.035;
      stand.add(plate, sweet);
      group.add(stand);
      label(group, product, Math.min(0.98, gap * 0.9), row ? [x, 1.345, -0.045] : [x, 0.745, 0.675]);

      const hit = box(group, [gap * 0.95, 0.72, 0.7], [x, y + 0.12, z], new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.productId = product.id;
      hits.push(hit);
      trays.push({ product, stand, counter: group, x, y, z });
    });
  }

  // ---------- Festival box table and the mithai wala ----------

  const table = new THREE.Group();
  table.position.set(0, 0, back + 2.6);
  room.add(table);
  box(table, [2.5, 0.08, 1.15], [0, 0.86, 0], paint("#8a5429"));
  box(table, [2.3, 0.78, 0.95], [0, 0.45, 0], paint(YELLOW, 0.8));
  sign(table, "Festival boxes", [1.9, 0.42], [0, 0.5, 0.53], PINK, YELLOW);
  boxes.slice(0, 5).forEach((item, i) => {
    const count = Math.min(boxes.length, 5);
    const x = (i - (count - 1) / 2) * 0.52;
    const colour = paint(BOX_COLOURS[i], 0.5);
    for (let level = 0; level < 3; level++) {
      const size = 0.44 - level * 0.07;
      const y = 0.975 + level * 0.155;
      box(table, [size, 0.14, size], [x, y, 0.12], colour);
      box(table, [size + 0.01, 0.145, 0.05], [x, y, 0.12], brass);
      box(table, [0.05, 0.145, size + 0.01], [x, y, 0.12], brass);
    }
  });
  const tableHit = box(table, [2.5, 1.5, 1.2], [0, 0.8, 0.1], new THREE.MeshBasicMaterial({ visible: false }));
  tableHit.userData.boxes = true;
  hits.push(tableHit);

  const seller = new THREE.Group();
  seller.position.set(0, 0, back + 1.45);
  room.add(seller);
  const skin = paint("#a8683f", 0.8);
  const round = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };
  round(seller, new THREE.CapsuleGeometry(0.3, 0.75, 6, 18), white, [0, 1.05, 0]);
  box(seller, [0.46, 0.75, 0.06], [0, 0.95, 0.29], pink);
  round(seller, new THREE.SphereGeometry(0.2, 22, 18), skin, [0, 1.82, 0]);
  round(seller, new THREE.SphereGeometry(0.235, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), paint(YELLOW, 0.8), [0, 1.88, -0.01]);
  const band = round(seller, new THREE.TorusGeometry(0.205, 0.05, 10, 26), paint("#f2a012", 0.8), [0, 1.9, 0]);
  band.rotation.x = Math.PI / 2 + 0.12;
  for (const side of [-1, 1]) {
    round(seller, new THREE.SphereGeometry(0.022, 8, 8), plum, [side * 0.07, 1.82, 0.185]);
    const whisker = round(seller, new THREE.CapsuleGeometry(0.018, 0.07, 4, 8), plum, [side * 0.045, 1.745, 0.185]);
    whisker.rotation.z = Math.PI / 2 - side * 0.35;
  }
  const leftArm = round(seller, new THREE.CapsuleGeometry(0.075, 0.5, 4, 10), white, [-0.37, 1.15, 0.12]);
  leftArm.rotation.set(-0.5, 0, -0.15);
  const wave = new THREE.Group();
  wave.position.set(0.32, 1.42, 0.05);
  seller.add(wave);
  round(wave, new THREE.CapsuleGeometry(0.07, 0.42, 4, 10), white, [0, 0.24, 0]);
  round(wave, new THREE.SphereGeometry(0.085, 12, 10), skin, [0, 0.55, 0]);
  wave.rotation.z = -0.5;

  // ---------- Where the camera stands ----------

  // How far back to stand so that something this wide fits on the screen.
  const distanceFor = (width: number) => width / 2 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);

  function viewFor(stop: Stop, productId: number | null): View {
    if (stop === "outside") {
      const z = THREE.MathUtils.clamp(distanceFor(8.6), 7.6, 13.5);
      return { from: new THREE.Vector3(0, 1.75, z), to: new THREE.Vector3(0, 2.45, 0) };
    }
    if (stop === "boxes") return { from: new THREE.Vector3(0, 1.75, back + 3 + THREE.MathUtils.clamp(distanceFor(3), 2.5, 4.6)), to: new THREE.Vector3(0, 1.25, back + 2) };
    const counter = counters.get(stop);
    if (!counter) return { from: new THREE.Vector3(0, 2.15, -0.9), to: new THREE.Vector3(0, 1.75, back) };

    const tray = trays.find((item) => item.product.id === productId && item.counter === counter.group);
    const wide = camera.aspect > 1;
    const from = tray
      ? new THREE.Vector3(tray.x + (wide ? 0.42 : 0), tray.y + 0.72, tray.z + (wide ? 1.75 : 2.1))
      : new THREE.Vector3(0, 2.15, THREE.MathUtils.clamp(distanceFor(counter.width + 0.4) + 0.5, 4.1, 6.6));
    const to = tray ? new THREE.Vector3(tray.x + (wide ? 0.42 : 0), tray.y + (wide ? 0.18 : -0.4), tray.z) : new THREE.Vector3(0, 1.9, 0);
    counter.group.updateWorldMatrix(true, false);
    return { from: counter.group.localToWorld(from), to: counter.group.localToWorld(to) };
  }

  // ---------- Movement ----------

  let stop: Stop = "outside";
  let chosen: number | null = null;
  let doorsOpen = 0;
  const now: View = { from: new THREE.Vector3(), to: new THREE.Vector3() };
  let trip: { start: View; end: View; bend: THREE.Vector3; seconds: number; wait: number; passed: number } | null = null;
  const pointer = new THREE.Vector2();

  function travel(seconds: number, wait = 0) {
    const end = viewFor(stop, chosen);
    if (calm || seconds === 0) {
      now.from.copy(end.from);
      now.to.copy(end.to);
      trip = null;
      return;
    }
    const start = { from: now.from.clone(), to: now.to.clone() };
    // Walk in a gentle curve through the middle of the shop, not through the counters.
    const bend = start.from.clone().lerp(end.from, 0.5);
    if (start.from.z < 0 && start.from.distanceTo(end.from) > 4) bend.lerp(new THREE.Vector3(0, 2, -6), 0.45);
    trip = { start, end, bend, seconds, wait, passed: 0 };
  }

  function show(nextStop: Stop, productId: number | null) {
    if (nextStop === stop && productId === chosen) return;
    const entering = stop === "outside" && nextStop !== "outside";
    const leaving = stop !== "outside" && nextStop === "outside";
    const sameCounter = stop === nextStop;
    stop = nextStop;
    chosen = productId;
    if (calm) doorsOpen = nextStop === "outside" ? 0 : 1;
    travel(entering ? 2.8 : leaving ? 2.4 : sameCounter ? 0.9 : 1.8, entering ? 0.7 : 0);
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 60 : 50;
    camera.updateProjectionMatrix();
    // Opening a counter changes the height of the picture, so a walk in progress must carry on.
    if (trip) trip.end = viewFor(stop, chosen);
    else travel(0);
  }

  const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  let last = performance.now();

  // On a slow device, draw a simpler picture, and draw less often when nobody is walking.
  let averageGap = 16;
  let light = false;

  function frame(time: number) {
    if (light && !trip && time - last < 300) return;
    const gap = time - last;
    const passed = Math.min(1, gap / 1000);
    last = time;
    // Longer gaps mean the browser paused this page, not that the device is slow.
    if (!light && gap < 500) {
      averageGap += (gap - averageGap) * 0.1;
      if (averageGap > 70) {
        light = true;
        renderer.setPixelRatio(0.75);
      }
    }

    if (trip) {
      trip.passed += passed;
      const t = ease(THREE.MathUtils.clamp((trip.passed - trip.wait) / trip.seconds, 0, 1));
      const { start, end, bend } = trip;
      now.from.set(0, 0, 0).addScaledVector(start.from, (1 - t) ** 2).addScaledVector(bend, 2 * t * (1 - t)).addScaledVector(end.from, t * t);
      now.to.lerpVectors(start.to, end.to, t);
      if (t === 1) trip = null;
    }
    camera.position.copy(now.from);
    camera.lookAt(now.to);
    if (!calm) {
      camera.translateX(pointer.x * 0.12);
      camera.translateY(pointer.y * 0.06);
      camera.lookAt(now.to);
    }

    const target = stop === "outside" && !(trip && trip.passed < trip.seconds * 0.8) ? 0 : 1;
    if (!calm) doorsOpen = THREE.MathUtils.damp(doorsOpen, target, 3.2, passed);
    doors.forEach(({ hinge, side }) => {
      hinge.rotation.y = side * doorsOpen * -1.65;
    });

    // The chosen sweet rises and turns, so every side can be seen.
    trays.forEach(({ product, stand, y }) => {
      const isChosen = product.id === chosen;
      const height = y + (isChosen ? 0.16 : 0);
      stand.position.y = calm ? height : THREE.MathUtils.damp(stand.position.y, height, 6, passed);
      if (isChosen && !calm) stand.rotation.y += passed * 0.7;
    });
    if (!calm) wave.rotation.z = -0.5 + Math.sin(time / 260) * 0.22;

    renderer.render(scene, camera);
  }

  // ---------- Clicks ----------

  const ray = new THREE.Raycaster();
  function under(event: PointerEvent | MouseEvent) {
    const area = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2);
    ray.setFromCamera(point, camera);
    const found = ray.intersectObjects(stop === "outside" ? [doorHit] : hits.slice(1), false)[0];
    return { point, data: found?.object.userData };
  }
  function move(event: PointerEvent) {
    const { point, data } = under(event);
    if (event.pointerType === "mouse") pointer.copy(point);
    canvas.style.cursor = data ? "pointer" : "";
  }
  function click(event: MouseEvent) {
    const { data } = under(event);
    if (data?.door) onPickDoor();
    else if (data?.boxes) onPickBoxes();
    else if (data?.productId) onPickProduct(data.productId);
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("click", click);

  // Only draw while the shop is on the screen.
  const watcher = new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  });
  watcher.observe(canvas);
  const sizer = new ResizeObserver(resize);
  sizer.observe(canvas);
  resize();

  return {
    show,
    dispose() {
      watcher.disconnect();
      sizer.disconnect();
      renderer.setAnimationLoop(null);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("click", click);
      scene.traverse((item) => {
        if (!(item instanceof THREE.Mesh)) return;
        item.geometry.dispose();
        const materials: THREE.Material[] = Array.isArray(item.material) ? item.material : [item.material];
        materials.forEach((material) => {
          if ("map" in material && material.map instanceof THREE.Texture) material.map.dispose();
          material.dispose();
        });
      });
      renderer.dispose();
    },
  };
}
