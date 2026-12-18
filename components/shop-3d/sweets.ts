import * as THREE from "three";
import type { Product } from "@/lib/types";

// Builds a small 3D pile for each sweet or namkeen, from simple shapes.

type Look = { shape: string; colour: string; extra?: string };

const LOOKS: Record<string, Look> = {
  "kaju-katli": { shape: "diamond", colour: "#f3e6c8", extra: "#dfe5ea" },
  "motichoor-laddoo": { shape: "ball", colour: "#f07c12", extra: "#5e8a35" },
  "besan-laddoo": { shape: "ball", colour: "#d9a23a", extra: "#f7e3b5" },
  pinni: { shape: "ball", colour: "#a9713a", extra: "#f0dcb4" },
  rosogolla: { shape: "ball", colour: "#fffdf6" },
  "gulab-jamun": { shape: "ball", colour: "#7a2f14" },
  jalebi: { shape: "coil", colour: "#ff8a12" },
  chakli: { shape: "coil", colour: "#d99a45" },
  murukku: { shape: "coil", colour: "#ecc98a" },
  "kesar-peda": { shape: "disc", colour: "#f6c62e", extra: "#f4efe0" },
  "dharwad-peda": { shape: "disc", colour: "#7d4a26", extra: "#f6ebdd" },
  mathri: { shape: "disc", colour: "#e6bf78", extra: "#8a5a20" },
  "soan-papdi": { shape: "slab", colour: "#f3dc9c", extra: "#6f9a3b" },
  "mysore-pak": { shape: "slab", colour: "#e0a030" },
  "coconut-barfi": { shape: "slab", colour: "#ffffff" },
  "rose-sandesh": { shape: "slab", colour: "#f0a3bf", extra: "#f6d98a" },
  mohanthal: { shape: "slab", colour: "#a8662a", extra: "#e9eef1" },
  "chhena-poda": { shape: "slab", colour: "#c98a4a", extra: "#5c2c0e" },
  "agra-petha": { shape: "slab", colour: "#f2c14a" },
  khaja: { shape: "roll", colour: "#e3ae5c" },
  bhakarwadi: { shape: "wheel", colour: "#e2a94b", extra: "#8c3b12" },
  ghevar: { shape: "ghevar", colour: "#eeb04a", extra: "#fffaf0" },
  "puran-poli": { shape: "flat", colour: "#f0cb82" },
  "methi-khakhra": { shape: "flat", colour: "#d9a866" },
  "banana-chips": { shape: "chips", colour: "#ffd23d" },
  "ribbon-pakoda": { shape: "ribbon", colour: "#e8872a" },
  nimki: { shape: "triangle", colour: "#d8a455" },
  "aloo-bhujia": { shape: "sticks", colour: "#e8b23a" },
  "moong-dal": { shape: "grains", colour: "#f2c230" },
  "poha-chivda": { shape: "mix", colour: "#f6e08a", extra: "#4f8a2c" },
  "jhal-muri-mix": { shape: "mix", colour: "#f3e3bd", extra: "#b4561e" },
};

// The same sweet always gets the same pile.
function randomFrom(text: string) {
  let seed = [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Place = { at: [number, number, number]; turn?: [number, number, number]; size?: number };

function pieces(geometry: THREE.BufferGeometry, colour: string, places: Place[], random: () => number, shine = 0.5) {
  const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: shine });
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  const dummy = new THREE.Object3D();
  const base = new THREE.Color(colour);
  places.forEach(({ at, turn = [0, 0, 0], size = 1 }, i) => {
    dummy.position.set(...at);
    dummy.rotation.set(...turn);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, base.clone().multiplyScalar(0.9 + random() * 0.16));
  });
  return mesh;
}

// Rings of places that get smaller as they go up, like a shop's sweet pyramid.
function pyramid(step: number, rise: number, rings = [12, 6, 1], turnWithRing = false): Place[] {
  const places: Place[] = [];
  const layers = [rings, rings.slice(1), rings.slice(2)];
  layers.forEach((layer, level) =>
    layer.forEach((count) => {
      const radius = count === 1 ? 0 : count === 6 ? step : step * 1.95;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + level * 0.5;
        places.push({ at: [Math.cos(angle) * radius, rise * (level + 0.5), Math.sin(angle) * radius], turn: [0, turnWithRing ? -angle : 0, 0] });
      }
    }),
  );
  return places;
}

// Pieces dropped in a loose heap, for namkeen.
function heap(count: number, height: number, random: () => number): Place[] {
  return Array.from({ length: count }, () => {
    const distance = Math.sqrt(random()) * 0.36;
    const angle = random() * Math.PI * 2;
    const top = height * (1 - (distance / 0.38) ** 2);
    return {
      at: [Math.cos(angle) * distance, 0.015 + top * (0.35 + random() * 0.65), Math.sin(angle) * distance],
      turn: [random() * 3, random() * 3, random() * 3],
    };
  });
}

const coil = () => {
  const points = Array.from({ length: 46 }, (_, i) => {
    const angle = (i / 45) * Math.PI * 5.4;
    const radius = 0.016 + (i / 45) * 0.092;
    return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 70, 0.0125, 6);
};

export function makeSweet(product: Product): THREE.Group {
  const random = randomFrom(product.slug);
  const look = LOOKS[product.slug] ?? (product.type === "sweet" ? { shape: "ball", colour: "#e7b65a" } : { shape: "sticks", colour: "#e0a43a" });
  const { colour, extra } = look;
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, tint: string, places: Place[], shine?: number) => group.add(pieces(geometry, tint, places, random, shine));
  const onTop = (places: Place[], lift: number, share = 1): Place[] =>
    places.filter(() => random() < share).map((place) => ({ ...place, at: [place.at[0], place.at[1] + lift, place.at[2]] }));

  switch (look.shape) {
    case "ball": {
      const places = pyramid(0.155, 0.125);
      add(new THREE.SphereGeometry(0.08, 18, 14), colour, places, product.slug === "gulab-jamun" ? 0.18 : 0.6);
      if (extra) add(new THREE.SphereGeometry(0.018, 8, 6), extra, onTop(places, 0.076));
      break;
    }
    case "diamond": {
      const places = pyramid(0.16, 0.05, [12, 6, 1], true);
      const piece = new THREE.CylinderGeometry(0.1, 0.1, 0.045, 4).scale(1, 1, 0.62);
      add(piece, colour, places);
      add(piece.clone().scale(0.82, 0.12, 0.82), extra!, onTop(places, 0.023), 0.2);
      break;
    }
    case "disc": {
      const places = pyramid(0.16, 0.06);
      add(new THREE.CylinderGeometry(0.07, 0.082, 0.055, 20), colour, places);
      add(new THREE.SphereGeometry(0.02, 8, 6).scale(1, 0.5, 1), extra!, onTop(places, 0.03));
      break;
    }
    case "slab": {
      const places: Place[] = [];
      [[4, 3], [3, 2], [2, 1]].forEach(([across, deep], level) => {
        for (let x = 0; x < across; x++)
          for (let z = 0; z < deep; z++) places.push({ at: [(x - (across - 1) / 2) * 0.165, 0.045 + level * 0.088, (z - (deep - 1) / 2) * 0.15], turn: [0, (random() - 0.5) * 0.12, 0] });
      });
      add(new THREE.BoxGeometry(0.145, 0.084, 0.125), colour, places);
      if (product.slug === "chhena-poda") add(new THREE.BoxGeometry(0.147, 0.012, 0.127), extra!, onTop(places, 0.04));
      else if (extra) add(new THREE.BoxGeometry(0.05, 0.006, 0.035), extra, onTop(places, 0.045), 0.3);
      break;
    }
    case "coil":
      add(coil(), colour, Array.from({ length: 15 }, (_, i) => {
        const angle = i * 2.4;
        const distance = i < 9 ? 0.25 : i < 13 ? 0.13 : 0.02;
        const level = i < 9 ? i % 2 : i < 13 ? 2 + (i % 2) : 4 + (i % 2);
        return { at: [Math.cos(angle) * distance, 0.02 + level * 0.028, Math.sin(angle) * distance], turn: [(random() - 0.5) * 0.25, random() * 6, (random() - 0.5) * 0.25], size: 1.05 };
      }), product.slug === "jalebi" ? 0.15 : 0.7);
      break;
    case "roll":
      add(new THREE.CapsuleGeometry(0.045, 0.16, 4, 10).rotateZ(Math.PI / 2), colour, Array.from({ length: 12 }, (_, i) => {
        const level = i < 6 ? 0 : i < 10 ? 1 : 2;
        const inLevel = level === 0 ? i : level === 1 ? i - 6 : i - 10;
        const count = [6, 4, 2][level];
        return { at: [level % 2 ? 0.02 : -0.02, 0.045 + level * 0.078, (inLevel - (count - 1) / 2) * 0.1], turn: [0, (random() - 0.5) * 0.2, 0] };
      }));
      break;
    case "wheel": {
      const places = heap(26, 0.2, random).map((place) => ({ ...place, turn: [(random() - 0.5) * 1.1, random() * 6, (random() - 0.5) * 1.1] as Place["turn"] }));
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), colour, places);
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.054, 12), extra!, places);
      break;
    }
    case "ghevar": {
      const places: Place[] = [{ at: [-0.16, 0.05, 0.04] }, { at: [0.17, 0.05, -0.02] }, { at: [0.01, 0.15, 0.02] }];
      add(new THREE.CylinderGeometry(0.19, 0.2, 0.09, 28), colour, places, 0.8);
      add(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 24), extra!, onTop(places, 0.047));
      add(new THREE.BoxGeometry(0.03, 0.01, 0.014), "#6f9a3b", places.flatMap((place) => Array.from({ length: 7 }, (): Place => ({ at: [place.at[0] + (random() - 0.5) * 0.2, place.at[1] + 0.057, place.at[2] + (random() - 0.5) * 0.2], turn: [0, random() * 3, 0] }))));
      break;
    }
    case "flat":
      add(new THREE.CylinderGeometry(0.3, 0.3, 0.014, 32), colour, Array.from({ length: 9 }, (_, i) => ({ at: [(random() - 0.5) * 0.05, 0.012 + i * 0.02, (random() - 0.5) * 0.05], turn: [(random() - 0.5) * 0.05, random() * 3, (random() - 0.5) * 0.05] })), 0.85);
      break;
    case "chips":
      add(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 16), colour, heap(120, 0.2, random));
      break;
    case "ribbon":
      add(new THREE.BoxGeometry(0.15, 0.007, 0.045), colour, heap(95, 0.2, random));
      break;
    case "triangle":
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 3), colour, heap(85, 0.2, random));
      break;
    case "grains":
      add(new THREE.SphereGeometry(0.016, 6, 5).scale(1, 0.6, 0.7), colour, heap(520, 0.2, random));
      break;
    case "mix":
      add(new THREE.SphereGeometry(0.024, 6, 5).scale(1.2, 0.5, 0.8), colour, heap(260, 0.2, random), 0.9);
      add(new THREE.SphereGeometry(0.018, 6, 5), "#b4561e", heap(34, 0.21, random));
      add(new THREE.BoxGeometry(0.05, 0.004, 0.022), extra!, heap(26, 0.22, random));
      break;
    default:
      add(new THREE.CylinderGeometry(0.007, 0.007, 0.13, 5), colour, heap(300, 0.2, random));
  }
  return group;
}
