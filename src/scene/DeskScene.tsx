import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bookCovers, profile, screenCode, type BookKey } from "../data";
import { resumeFilename, resumePreview } from "../derived";
import { getSignatures } from "../signature";
import { PlatformGame } from "./platformGame";

RectAreaLightUniformsLib.init();

export interface DeskSceneProps {
  sceneOn: boolean;
  bookOpen: boolean;
  lampOn: boolean;
  compact: boolean;
  reduced: boolean;
  progressRef: MutableRefObject<number>;
  pulled: BookKey | null;
  gameActive: boolean;
  resumeScreen: boolean;
  onToggleLamp: () => void;
  onPowerOn: () => void;
  onPullBook: (key: BookKey) => void;
  onStartGame: () => void;
  onExitGame: () => void;
  onCloseResumeScreen: () => void;
  onHoverLabel: (label: string | null) => void;
  onSceneReady: () => void;
}

const BOOK_SECTION_MAP: Record<string, BookKey> = {
  ShelfBook1: "about",
  ShelfBook2: "work",
  ShelfBook3: "projects",
  BookA: "journey",
  BookB: "skills",
  BookC: "contact",
};

const SECTION_DISPLAY_NAMES: Record<BookKey, string> = {
  resume: "Resume",
  about: "About",
  work: "Work",
  projects: "Projects",
  journey: "Journey",
  skills: "Skills",
  contact: "Contact",
};

function shadeHex(hex: string, pct: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (pct >= 0) {
    r = Math.round(r + (255 - r) * pct);
    g = Math.round(g + (255 - g) * pct);
    b = Math.round(b + (255 - b) * pct);
  } else {
    const f = 1 + pct;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }
  return `rgb(${Math.max(0, Math.min(255, r))},${Math.max(0, Math.min(255, g))},${Math.max(0, Math.min(255, b))})`;
}

function createWindowSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 400;
  const ctx = canvas.getContext("2d")!;

  // Vertical gradient #0d1a4a -> #3a4f9a
  const grad = ctx.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, "#0d1a4a");
  grad.addColorStop(1, "#3a4f9a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 400);

  // Seeded RNG
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // ~160 stars
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512;
    const y = rand() * 290;
    const r = 0.6 + rand() * 1.4;
    const alpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = `rgba(255, 250, 240, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft glowing moon at (380, 110), radius 30, halo 90
  const halo = ctx.createRadialGradient(380, 110, 10, 380, 110, 90);
  halo.addColorStop(0, "rgba(255, 244, 214, 0.55)");
  halo.addColorStop(0.45, "rgba(210, 225, 255, 0.18)");
  halo.addColorStop(1, "rgba(210, 225, 255, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(380, 110, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff6dc";
  ctx.beginPath();
  ctx.arc(380, 110, 30, 0, Math.PI * 2);
  ctx.fill();

  // Silhouette skyline #070c1e with warm lit windows
  let bx = 0;
  while (bx < 512) {
    const bw = 28 + Math.floor(rand() * 44);
    const bh = 65 + Math.floor(rand() * 115);
    const by = 400 - bh;
    ctx.fillStyle = "#070c1e";
    ctx.fillRect(bx, by, bw + 1, bh);

    // Small warm lit windows
    for (let wy = by + 10; wy < 386; wy += 14) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
        if (rand() < 0.24) {
          ctx.fillStyle = "rgba(255,200,120,.55)";
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    bx += bw;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBookCoverTexture(
  key: BookKey,
  goldSigImg: HTMLImageElement | null,
  dimFactor = 1
): THREE.CanvasTexture {
  const info = bookCovers[key];
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(220, 210, 30, 256, 340, 440);
  grad.addColorStop(0, shadeHex(info.color, 0.18));
  grad.addColorStop(1, shadeHex(info.color, -0.45));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  // Thin gold frame
  ctx.strokeStyle = "rgba(233,214,170,.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 624);
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, 436, 604);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(233,214,170,.82)";
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText("C H A P T E R", 256, 108);

  if (goldSigImg && goldSigImg.complete && goldSigImg.naturalWidth > 0) {
    const sw = 210;
    const sh = (goldSigImg.naturalHeight / goldSigImg.naturalWidth) * sw;
    ctx.drawImage(goldSigImg, 256 - sw / 2, 165, sw, sh);
  }

  // Title in display font cream #f3e6c6
  ctx.fillStyle = "#f3e6c6";
  ctx.font = '700 48px "Bricolage Grotesque", sans-serif';
  ctx.fillText(info.title, 256, 360, 400);

  // Subtitle in italic Instrument Serif gold #e9d6aa
  ctx.fillStyle = "#e9d6aa";
  ctx.font = 'italic 32px "Instrument Serif", Georgia, serif';
  ctx.fillText(info.sub, 256, 415, 400);

  if (dimFactor < 0.999) {
    ctx.fillStyle = `rgba(0, 0, 0, ${(1 - dimFactor).toFixed(3)})`;
    ctx.fillRect(0, 0, 512, 680);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBookSpineTexture(
  key: BookKey,
  vertical: boolean
): THREE.CanvasTexture {
  const info = bookCovers[key];
  const canvas = document.createElement("canvas");
  if (vertical) {
    canvas.width = 128;
    canvas.height = 640;
  } else {
    canvas.width = 640;
    canvas.height = 128;
  }
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = shadeHex(info.color, -0.18);
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(233,214,170,.68)";
  ctx.lineWidth = 3;

  if (vertical) {
    // Four gold rules near top and bottom
    for (const y of [38, 52, 588, 602]) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(112, y);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(64, 320);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e9d6aa";
    ctx.font = '700 28px "Bricolage Grotesque", sans-serif';
    ctx.fillText(info.title.toUpperCase(), 0, 0, 460);
    ctx.restore();
  } else {
    for (const x of [38, 52, 588, 602]) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, 110);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e9d6aa";
    ctx.font = '700 30px "Bricolage Grotesque", sans-serif';
    ctx.fillText(info.title.toUpperCase(), 320, 64, 470);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface BookRig {
  mesh: THREE.Mesh;
  isShelf: boolean;
  key: BookKey;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  mat: THREE.MeshStandardMaterial;
  decalMats: THREE.MeshLambertMaterial[];
  pullT: number;
}

interface DraggableGroup {
  id: string;
  meshes: THREE.Object3D[];
  restPositions: THREE.Vector3[];
  offsetX: number;
  offsetZ: number;
}

interface BuiltDesk {
  root: THREE.Group;
  screenMesh: THREE.Mesh;
  bulbMat: THREE.MeshStandardMaterial;
  books: Record<BookKey, BookRig>;
  meshToDraggable: Map<string, DraggableGroup>;
  meshToBook: Map<string, BookKey>;
  dispose: () => void;
}

function buildProceduralDesk(
  screenTexture: THREE.CanvasTexture,
  goldSigImg: HTMLImageElement | null,
  shadows: boolean
): BuiltDesk {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const makeMat = (
    color: string,
    opts: Partial<THREE.MeshStandardMaterialParameters> = {}
  ) =>
    track(
      new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.72,
        metalness: opts.metalness ?? 0,
        ...opts,
      })
    );

  const addMesh = (
    name: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    cast = true,
    receive = true
  ) => {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    if (shadows) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
    root.add(m);
    return m;
  };

  const matWood = makeMat("#846950", { roughness: 0.65 });
  const matMetal = makeMat("#505255", { metalness: 0.8, roughness: 0.35 });
  const matPlastic = makeMat("#3f4245", { roughness: 0.55 });
  const matCeramic = makeMat("#f1efea", { roughness: 0.28 });
  const matOrange = makeMat("#eda076", { metalness: 0.2, roughness: 0.42 });

  // Room structure
  addMesh("Floor", new THREE.BoxGeometry(4, 0.02, 3), makeMat("#614b38", { roughness: 0.8 }), [0, -0.01, 0.9], [0, 0, 0], false, true);
  addMesh("Wall", new THREE.BoxGeometry(4, 2.6, 0.05), makeMat("#454b59", { roughness: 0.88 }), [0, 1.3, -0.55], [0, 0, 0], false, true);

  // Desk
  addMesh("DeskTop", new THREE.BoxGeometry(1.6, 0.045, 0.75), matWood, [0, 0.7275, 0], [0, 0, 0], true, true);
  const legCoords: [number, number][] = [
    [-0.74, -0.32],
    [0.74, -0.32],
    [-0.74, 0.32],
    [0.74, 0.32],
  ];
  legCoords.forEach(([lx, lz], idx) => {
    addMesh(`DeskLeg${idx}`, new THREE.BoxGeometry(0.045, 0.705, 0.045), matMetal, [lx, 0.3525, lz]);
  });
  addMesh("DeskMat", new THREE.BoxGeometry(0.9, 0.004, 0.38), makeMat("#4b5059", { roughness: 0.9 }), [0.02, 0.752, 0.12], [0, 0, 0], false, true);

  // Monitor
  addMesh("MonitorBase", new THREE.BoxGeometry(0.24, 0.012, 0.17), matMetal, [0, 0.756, -0.19]);
  addMesh("MonitorNeck", new THREE.BoxGeometry(0.05, 0.2, 0.03), matMetal, [0, 0.88, -0.205], [THREE.MathUtils.degToRad(-8), 0, 0]);
  addMesh("MonitorBezel", new THREE.BoxGeometry(0.64, 0.385, 0.025), matPlastic, [0, 1.11, -0.16], [THREE.MathUtils.degToRad(-6), 0, 0]);

  // Screen: plane .61 x .345 at (0, 1.11, -0.147), tilted -6 deg about X so it sits flush on MonitorBezel facing +Z.
  // Note: PlaneGeometry in Three.js natively faces +Z! With flipY=false on CanvasTexture, we flip V in UV so origin is top-left!
  const screenGeo = new THREE.PlaneGeometry(0.61, 0.345);
  const uvAttr = screenGeo.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setY(i, 1 - uvAttr.getY(i));
  }
  uvAttr.needsUpdate = true;

  const screenMat = track(
    new THREE.MeshBasicMaterial({
      map: screenTexture,
      toneMapped: false,
    })
  );
  const screenMesh = addMesh(
    "Screen",
    screenGeo,
    screenMat,
    [0, 1.11, -0.146],
    [THREE.MathUtils.degToRad(-6), 0, 0],
    false,
    false
  );

  // KeyboardBase + Keycaps (merged grid of keys)
  const kbBase = addMesh(
    "KeyboardBase",
    new THREE.BoxGeometry(0.44, 0.018, 0.14),
    matPlastic,
    [-0.02, 0.763, 0.12],
    [THREE.MathUtils.degToRad(3), 0, 0]
  );

  const keyParts: THREE.BufferGeometry[] = [];
  const cols = 14;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kw = r === 3 && c >= 4 && c <= 8 ? 0.026 : 0.024;
      const g = new THREE.BoxGeometry(kw, 0.009, 0.015);
      g.translate(c * 0.0295, r * -0.001, r * 0.0195);
      keyParts.push(g);
    }
  }
  const mergedKeys = mergeGeometries(keyParts, false)!;
  keyParts.forEach((g) => g.dispose());
  const keycaps = addMesh(
    "Keycaps",
    mergedKeys,
    makeMat("#f9c47c", { roughness: 0.48 }),
    [-0.2135, 0.776, 0.09],
    [THREE.MathUtils.degToRad(3), 0, 0]
  );

  // Mouse (squashed rounded blob ~ .064 x .036 x .11)
  const mouseGeo = new THREE.SphereGeometry(0.055, 20, 16);
  mouseGeo.scale(0.58, 0.34, 1.0);
  const mouseMesh = addMesh("Mouse", mouseGeo, matPlastic, [0.3, 0.766, 0.12]);

  // Mug + MugHandle + Coffee
  const mugMesh = addMesh("Mug", new THREE.CylinderGeometry(0.04, 0.038, 0.095, 24), matCeramic, [0.5, 0.7975, 0.05]);
  const mugHandle = addMesh(
    "MugHandle",
    new THREE.TorusGeometry(0.026, 0.006, 12, 24),
    matCeramic,
    [0.542, 0.8, 0.05],
    [Math.PI / 2, 0, 0]
  );
  const coffeeMesh = addMesh(
    "Coffee",
    new THREE.CylinderGeometry(0.036, 0.036, 0.004, 20),
    makeMat("#614530", { roughness: 0.2 }),
    [0.5, 0.835, 0.05],
    [0, 0, 0],
    false,
    false
  );

  // PlantPot + PlantSoil + PlantLeaves
  const plantPot = addMesh(
    "PlantPot",
    new THREE.CylinderGeometry(0.07, 0.055, 0.13, 24),
    makeMat("#c4957c", { roughness: 0.78 }),
    [0.62, 0.815, -0.22]
  );
  const plantSoil = addMesh(
    "PlantSoil",
    new THREE.CylinderGeometry(0.064, 0.064, 0.006, 20),
    makeMat("#503f30", { roughness: 0.95 }),
    [0.62, 0.877, -0.22],
    [0, 0, 0],
    false,
    false
  );
  const leafGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const lg = new THREE.SphereGeometry(0.055, 14, 10);
    lg.scale(1.2, 0.42, 0.75);
    lg.rotateZ(0.35);
    lg.rotateY(ang);
    lg.translate(Math.cos(ang) * 0.055, (i % 3) * 0.025 - 0.02, Math.sin(ang) * 0.05);
    leafGeos.push(lg);
  }
  const mergedLeaves = mergeGeometries(leafGeos, false)!;
  leafGeos.forEach((g) => g.dispose());
  const plantLeaves = addMesh(
    "PlantLeaves",
    mergedLeaves,
    makeMat("#61a67c", { roughness: 0.62 }),
    [0.62, 0.945, -0.22]
  );

  // Notebook
  const notebookMesh = addMesh(
    "Notebook",
    new THREE.BoxGeometry(0.15, 0.008, 0.2),
    makeMat("#f6f3ec", { roughness: 0.82 }),
    [0.3, 0.754, -0.05],
    [0, THREE.MathUtils.degToRad(-14), 0]
  );

  // Helper to attach non-raycast decals onto a book mesh
  const noRaycast = () => {};
  const booksMap = {} as Record<BookKey, BookRig>;
  const meshToBook = new Map<string, BookKey>();

  const buildBook = (
    name: string,
    size: [number, number, number],
    pos: [number, number, number],
    rot: [number, number, number],
    baseColor: string,
    isShelf: boolean
  ) => {
    const key = BOOK_SECTION_MAP[name];
    const mat = makeMat(baseColor, {
      roughness: 0.65,
      emissive: new THREE.Color(baseColor),
      emissiveIntensity: 0,
    });
    const mesh = addMesh(name, new THREE.BoxGeometry(size[0], size[1], size[2]), mat, pos, rot);
    const decalMats: THREE.MeshLambertMaterial[] = [];

    if (!isShelf) {
      // Flat desk book: top-face cover decal (dimmed x 0.6) + front-edge (+Z) spine decal
      const coverTex = track(createBookCoverTexture(key, goldSigImg, 0.6));
      const coverMat = track(
        new THREE.MeshLambertMaterial({
          map: coverTex,
          emissive: new THREE.Color("#e9d6aa"),
          emissiveIntensity: 0,
        })
      );
      decalMats.push(coverMat);
      const topPlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(size[0] * 0.96, size[2] * 0.96)),
        coverMat
      );
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.position.y = size[1] / 2 + 0.0008;
      topPlane.raycast = noRaycast;
      mesh.add(topPlane);

      const spineTex = track(createBookSpineTexture(key, false));
      const spineMat = track(
        new THREE.MeshLambertMaterial({
          map: spineTex,
          emissive: new THREE.Color("#e9d6aa"),
          emissiveIntensity: 0,
        })
      );
      decalMats.push(spineMat);
      const frontPlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(size[0] * 0.98, size[1] * 0.92)),
        spineMat
      );
      frontPlane.position.z = size[2] / 2 + 0.0008;
      frontPlane.raycast = noRaycast;
      mesh.add(frontPlane);
    } else {
      // Shelf book: spine facing +Z with vertical rotated gold title, cover on +X side face
      const spineTex = track(createBookSpineTexture(key, true));
      const spineMat = track(
        new THREE.MeshLambertMaterial({
          map: spineTex,
          emissive: new THREE.Color("#e9d6aa"),
          emissiveIntensity: 0,
        })
      );
      decalMats.push(spineMat);
      const spinePlane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(size[0] * 0.94, size[1] * 0.96)),
        spineMat
      );
      spinePlane.position.z = size[2] / 2 + 0.0008;
      spinePlane.raycast = noRaycast;
      mesh.add(spinePlane);

      const coverTex = track(createBookCoverTexture(key, goldSigImg, 0.9));
      const coverMat = track(
        new THREE.MeshLambertMaterial({
          map: coverTex,
          emissive: new THREE.Color("#e9d6aa"),
          emissiveIntensity: 0,
        })
      );
      decalMats.push(coverMat);
      const rightCover = new THREE.Mesh(
        track(new THREE.PlaneGeometry(size[2] * 0.96, size[1] * 0.96)),
        coverMat
      );
      rightCover.rotation.y = Math.PI / 2;
      rightCover.position.x = size[0] / 2 + 0.0008;
      rightCover.raycast = noRaycast;
      mesh.add(rightCover);
    }

    booksMap[key] = {
      mesh,
      isShelf,
      key,
      restPos: mesh.position.clone(),
      restQuat: mesh.quaternion.clone(),
      mat,
      decalMats,
      pullT: 0,
    };
    meshToBook.set(name, key);
    return mesh;
  };

  // Desk stack nudged +0.13 x, +0.05 z per spec 6.6 so covers aren't blown out by lamp
  const bookA = buildBook(
    "BookA",
    [0.2, 0.03, 0.15],
    [-0.5 + 0.13, 0.765, 0.12 + 0.05],
    [0, THREE.MathUtils.degToRad(8), 0],
    "#6c89b3",
    false
  );
  const bookB = buildBook(
    "BookB",
    [0.19, 0.026, 0.14],
    [-0.49 + 0.13, 0.793, 0.115 + 0.05],
    [0, THREE.MathUtils.degToRad(-4), 0],
    "#c46c61",
    false
  );
  const bookC = buildBook(
    "BookC",
    [0.17, 0.022, 0.13],
    [-0.505 + 0.13, 0.817, 0.12 + 0.05],
    [0, THREE.MathUtils.degToRad(12), 0],
    "#eddaa0",
    false
  );

  // Shelf + 3 standing books
  addMesh("Shelf", new THREE.BoxGeometry(0.6, 0.025, 0.16), matWood, [-0.7, 1.45, -0.46]);
  buildBook("ShelfBook1", [0.03, 0.2, 0.12], [-0.92, 1.56, -0.46], [0, 0, 0], "#6c89b3", true);
  buildBook("ShelfBook2", [0.035, 0.18, 0.12], [-0.88, 1.55, -0.46], [0, 0, 0], "#eddaa0", true);
  buildBook(
    "ShelfBook3",
    [0.03, 0.21, 0.12],
    [-0.84, 1.567, -0.46],
    [0, 0, THREE.MathUtils.degToRad(8)],
    "#c46c61",
    true
  );

  // Lamp
  addMesh("LampBase", new THREE.BoxGeometry(0.15, 0.02, 0.15), matOrange, [-0.66, 0.76, -0.2]);
  addMesh(
    "LampArm1",
    new THREE.BoxGeometry(0.018, 0.41, 0.018),
    matMetal,
    [-0.64, 0.97, -0.16],
    [THREE.MathUtils.degToRad(11), 0, THREE.MathUtils.degToRad(-6)]
  );
  addMesh("LampJoint", new THREE.SphereGeometry(0.018, 16, 16), matOrange, [-0.62, 1.17, -0.12]);
  addMesh(
    "LampArm2",
    new THREE.BoxGeometry(0.018, 0.214, 0.018),
    matMetal,
    [-0.54, 1.16, -0.05],
    [THREE.MathUtils.degToRad(52), 0, THREE.MathUtils.degToRad(-58)]
  );
  addMesh(
    "LampHead",
    new THREE.ConeGeometry(0.07, 0.11, 24, 1, true),
    track(
      new THREE.MeshStandardMaterial({
        color: "#eda076",
        metalness: 0.2,
        roughness: 0.4,
        side: THREE.DoubleSide,
      })
    ),
    [-0.44, 1.105, 0.03],
    [THREE.MathUtils.degToRad(26), 0, THREE.MathUtils.degToRad(-24)]
  );

  const bulbMat = track(
    new THREE.MeshStandardMaterial({
      name: "LampBulb",
      color: "#ffedcb",
      emissive: new THREE.Color(1, 0.85, 0.6),
      emissiveIntensity: 6.05,
      toneMapped: false,
    })
  );
  addMesh("LampBulb", new THREE.SphereGeometry(0.028, 16, 16), bulbMat, [-0.43, 1.06, 0.045], [0, 0, 0], false, false);

  // Sticky notes positioned along monitor bezel edges so screen toolbar stays 100% readable
  addMesh(
    "Sticky0",
    new THREE.PlaneGeometry(0.06, 0.06),
    makeMat("#fded95", { roughness: 0.85 }),
    [0.315, 1.24, -0.14],
    [THREE.MathUtils.degToRad(-6), 0, THREE.MathUtils.degToRad(-4)],
    false,
    false
  );
  addMesh(
    "Sticky1",
    new THREE.PlaneGeometry(0.06, 0.06),
    makeMat("#f9bccb", { roughness: 0.85 }),
    [0.32, 1.15, -0.14],
    [THREE.MathUtils.degToRad(-6), 0, THREE.MathUtils.degToRad(5)],
    false,
    false
  );
  addMesh(
    "Sticky2",
    new THREE.PlaneGeometry(0.06, 0.06),
    makeMat("#b3e1f9", { roughness: 0.85 }),
    [-0.315, 1.23, -0.14],
    [THREE.MathUtils.degToRad(-6), 0, THREE.MathUtils.degToRad(6)],
    false,
    false
  );

  // Night Window
  const skyTex = track(createWindowSkyTexture());
  const skyMat = track(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      toneMapped: false,
    })
  );
  addMesh("WindowSky", new THREE.PlaneGeometry(0.7, 0.55), skyMat, [0.75, 1.42, -0.52], [0, 0, 0], false, false);

  const matWinFrame = makeMat("#595961", { roughness: 0.6, metalness: 0.25 });
  addMesh("WinFrameTop", new THREE.BoxGeometry(0.8, 0.03, 0.03), matWinFrame, [0.75, 1.71, -0.51]);
  addMesh("WinFrameBottom", new THREE.BoxGeometry(0.82, 0.035, 0.045), matWinFrame, [0.75, 1.13, -0.51]);
  addMesh("WinFrameL", new THREE.BoxGeometry(0.03, 0.6, 0.03), matWinFrame, [0.365, 1.42, -0.51]);
  addMesh("WinFrameR", new THREE.BoxGeometry(0.03, 0.6, 0.03), matWinFrame, [1.135, 1.42, -0.51]);
  addMesh("WinFrameMidH", new THREE.BoxGeometry(0.74, 0.016, 0.022), matWinFrame, [0.75, 1.42, -0.51]);
  addMesh("WinFrameMidV", new THREE.BoxGeometry(0.016, 0.56, 0.022), matWinFrame, [0.75, 1.42, -0.51]);

  // Draggable groups
  const groups: DraggableGroup[] = [
    {
      id: "mug",
      meshes: [mugMesh, mugHandle, coffeeMesh],
      restPositions: [mugMesh.position.clone(), mugHandle.position.clone(), coffeeMesh.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
    {
      id: "plant",
      meshes: [plantPot, plantSoil, plantLeaves],
      restPositions: [plantPot.position.clone(), plantSoil.position.clone(), plantLeaves.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
    {
      id: "mouse",
      meshes: [mouseMesh],
      restPositions: [mouseMesh.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
    {
      id: "notebook",
      meshes: [notebookMesh],
      restPositions: [notebookMesh.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
    {
      id: "books",
      meshes: [bookA, bookB, bookC],
      restPositions: [bookA.position.clone(), bookB.position.clone(), bookC.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
    {
      id: "keyboard",
      meshes: [kbBase, keycaps],
      restPositions: [kbBase.position.clone(), keycaps.position.clone()],
      offsetX: 0,
      offsetZ: 0,
    },
  ];

  const meshToDraggable = new Map<string, DraggableGroup>();
  for (const grp of groups) {
    for (const m of grp.meshes) {
      meshToDraggable.set(m.name, grp);
    }
  }

  return {
    root,
    screenMesh,
    bulbMat,
    books: booksMap,
    meshToDraggable,
    meshToBook,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

interface Token {
  text: string;
  color: string;
}

function buildCodeLines(): Token[][] {
  const kw = "#c792ea";
  const id = "#82aaff";
  const str = "#c3e88d";
  const val = "#f2a65a";
  const st = "#7fe0c3";
  const p = "#cfd8e3";

  const stackItems = profile.stack.slice(0, 4);
  const s = screenCode.shipped;

  return [
    [
      { text: "const ", color: kw },
      { text: "engineer", color: id },
      { text: " = {", color: p },
    ],
    [
      { text: "  name", color: id },
      { text: ": ", color: p },
      { text: `"${profile.name}"`, color: str },
      { text: ",", color: p },
    ],
    [
      { text: "  role", color: id },
      { text: ": ", color: p },
      { text: `"${profile.role}"`, color: str },
      { text: ",", color: p },
    ],
    [
      { text: "  stack", color: id },
      { text: ": [", color: p },
      ...stackItems.flatMap((item, idx) => [
        { text: `"${item}"`, color: str },
        ...(idx < stackItems.length - 1 ? [{ text: ", ", color: p }] : []),
      ]),
      { text: "],", color: p },
    ],
    [
      { text: "  shipped", color: id },
      { text: ": {", color: p },
    ],
    ...s.map((entry) => [
      { text: `    ${entry.key}`, color: id },
      { text: ": ", color: p },
      { text: `"${entry.value}"`, color: val },
      { text: ",", color: p },
    ]),
    [{ text: "  },", color: p }],
    [
      { text: "  status", color: id },
      { text: ": ", color: p },
      { text: `"open to work"`, color: st },
    ],
    [{ text: "};", color: p }],
    [],
    [
      { text: "ship", color: id },
      { text: "(", color: p },
      { text: "engineer", color: id },
      { text: ");", color: p },
    ],
  ];
}

const DESKTOP_SHOTS: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [-0.55, 1.42, 1.95], look: [-0.42, 1.0, -0.05] },
  { pos: [-0.32, 1.32, 1.4], look: [-0.12, 1.02, -0.12] },
  { pos: [0.04, 1.19, 1.05], look: [0, 1.1, -0.16] },
  // Ends with the monitor filling the frame. Pushing closer than this crops the
  // screen into unreadable pixels at the end of the scroll.
  { pos: [0, 1.11, 0.75], look: [0, 1.11, -0.16] },
];

const COMPACT_SHOTS: { pos: [number, number, number]; look: [number, number, number] }[] = [
  // Kept inside the room's floor (z 2.4) so the bottom of the frame never shows
  // the hard edge where the floor plane ends.
  { pos: [0.1, 1.7, 2.62], look: [0, 0.68, -0.1] },
  { pos: [-0.15, 1.5, 2.2], look: [0, 0.84, -0.12] },
  { pos: [0, 1.22, 1.9], look: [0, 1.11, -0.16] },
  { pos: [0, 1.11, 0.85], look: [0, 1.11, -0.16] },
];

const SHOT_STOPS = [0, 0.3, 0.64, 1];

function cubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sampleRig(
  p: number,
  compact: boolean,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3
) {
  const shots = compact ? COMPACT_SHOTS : DESKTOP_SHOTS;
  const clamped = Math.max(0, Math.min(1, p));
  let seg = 0;
  for (let i = 0; i < SHOT_STOPS.length - 1; i++) {
    if (clamped >= SHOT_STOPS[i] && clamped <= SHOT_STOPS[i + 1]) {
      seg = i;
      break;
    }
  }
  const t0 = SHOT_STOPS[seg];
  const t1 = SHOT_STOPS[seg + 1];
  const localT = t1 > t0 ? (clamped - t0) / (t1 - t0) : 0;
  const e = cubicInOut(localT);

  const a = shots[seg];
  const b = shots[seg + 1];
  outPos.set(
    THREE.MathUtils.lerp(a.pos[0], b.pos[0], e),
    THREE.MathUtils.lerp(a.pos[1], b.pos[1], e),
    THREE.MathUtils.lerp(a.pos[2], b.pos[2], e)
  );
  outLook.set(
    THREE.MathUtils.lerp(a.look[0], b.look[0], e),
    THREE.MathUtils.lerp(a.look[1], b.look[1], e),
    THREE.MathUtils.lerp(a.look[2], b.look[2], e)
  );
}

function InnerDeskScene(props: DeskSceneProps) {
  const {
    lampOn,
    compact,
    reduced,
    progressRef,
    pulled,
    gameActive,
    resumeScreen,
    onToggleLamp,
    onPowerOn,
    onPullBook,
    onStartGame,
    onExitGame,
    onCloseResumeScreen,
    onHoverLabel,
    onSceneReady,
  } = props;

  const { camera, gl, scene } = useThree();

  // Configure renderer, fog, background once
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    scene.background = new THREE.Color("#04060d");
    scene.fog = new THREE.Fog("#04060d", 3.5, 7);
  }, [gl, scene]);

  // Adjust camera FOV on compact switch
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = compact ? 52 : 38;
      camera.updateProjectionMatrix();
    }
  }, [camera, compact]);

  // Monitor canvas + texture (2048x1152 drawn at 1280x720 via scale 1.6)
  const screenBundle = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1152;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas, tex };
  }, []);

  useEffect(() => {
    return () => {
      screenBundle.tex.dispose();
    };
  }, [screenBundle]);

  // Gold signature image for book covers
  const goldSigImg = useMemo(() => {
    const sigs = getSignatures();
    const img = new Image();
    img.src = sigs.gold;
    return img;
  }, []);

  // Build procedural desk model
  const desk = useMemo(() => {
    return buildProceduralDesk(screenBundle.tex, goldSigImg, !compact);
  }, [screenBundle.tex, goldSigImg, compact]);

  useEffect(() => {
    onSceneReady();
    return () => {
      desk.dispose();
    };
  }, [desk, onSceneReady]);

  // Resume image loader for monitor resume mode
  const resumeImgRef = useRef<HTMLImageElement | null>(null);
  const resumeLoadedRef = useRef(false);
  const resumeScrollRef = useRef({ y: 0, target: 0, max: 900, dragging: false, lastClientY: 0 });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      resumeLoadedRef.current = true;
      const drawH = (img.naturalHeight / img.naturalWidth) * 1240;
      resumeScrollRef.current.max = Math.max(0, drawH + 160 - 720);
    };
    img.src = resumePreview;
    resumeImgRef.current = img;
  }, []);

  useEffect(() => {
    if (resumeScreen) {
      resumeScrollRef.current.y = 0;
      resumeScrollRef.current.target = 0;
    }
  }, [resumeScreen]);

  // Resume mode scroll & keyboard listeners
  useEffect(() => {
    if (!resumeScreen || compact) return;
    const clampTarget = (v: number) =>
      Math.max(0, Math.min(resumeScrollRef.current.max, v));

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      resumeScrollRef.current.target = clampTarget(
        resumeScrollRef.current.target + e.deltaY * 1.4
      );
    };
    const onKey = (e: KeyboardEvent) => {
      const s = resumeScrollRef.current;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseResumeScreen();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        s.target = clampTarget(s.target + 120);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        s.target = clampTarget(s.target - 120);
      } else if (e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        s.target = clampTarget(s.target + 600);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        s.target = clampTarget(s.target - 600);
      } else if (e.key === "Home") {
        e.preventDefault();
        s.target = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        s.target = s.max;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest(".screen-bar, .topbar, .dock, .pull-cord")) return;
      resumeScrollRef.current.dragging = true;
      resumeScrollRef.current.lastClientY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!resumeScrollRef.current.dragging) return;
      const dy = resumeScrollRef.current.lastClientY - e.clientY;
      resumeScrollRef.current.lastClientY = e.clientY;
      resumeScrollRef.current.target = clampTarget(
        resumeScrollRef.current.target + dy * 2.2
      );
    };
    const onPointerUp = () => {
      resumeScrollRef.current.dragging = false;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [resumeScreen, compact, onCloseResumeScreen]);

  // Mini-game instance & keyboard bindings
  const gameRef = useRef<PlatformGame | null>(null);
  if (!gameRef.current) {
    gameRef.current = new PlatformGame();
  }

  useEffect(() => {
    if (!gameActive) {
      gameRef.current?.resetToTitle();
      return;
    }
    const handleDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onExitGame();
        return;
      }
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "Space",
          "KeyA",
          "KeyD",
          "KeyW",
          "Enter",
        ].includes(e.code)
      ) {
        e.preventDefault();
        gameRef.current?.setKey(e.code, true);
      }
    };
    const handleUp = (e: KeyboardEvent) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "Space",
          "KeyA",
          "KeyD",
          "KeyW",
        ].includes(e.code)
      ) {
        e.preventDefault();
        gameRef.current?.setKey(e.code, false);
      }
    };
    window.addEventListener("keydown", handleDown);
    window.addEventListener("keyup", handleUp);
    return () => {
      window.removeEventListener("keydown", handleDown);
      window.removeEventListener("keyup", handleUp);
    };
  }, [gameActive, onExitGame]);

  // Dust particles
  const dustCount = compact ? 44 : 120;
  const dustData = useMemo(() => {
    const positions = new Float32Array(dustCount * 3);
    const speeds = new Float32Array(dustCount);
    const phases = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      positions[i * 3] = -0.75 + Math.random() * 0.8;
      positions[i * 3 + 1] = 0.8 + Math.random() * 0.55;
      positions[i * 3 + 2] = -0.25 + Math.random() * 0.55;
      speeds[i] = 0.018 + Math.random() * 0.025;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geo, positions, speeds, phases };
  }, [dustCount]);

  useEffect(() => {
    return () => {
      dustData.geo.dispose();
    };
  }, [dustData]);

  // Lights refs
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const pointRef = useRef<THREE.PointLight>(null);
  const rectRef = useRef<THREE.RectAreaLight>(null);
  const dustMatRef = useRef<THREE.PointsMaterial>(null);

  // Animation & interaction refs
  const lampLevelRef = useRef(1);
  const camPosRef = useRef(new THREE.Vector3(-0.55, 1.42, 1.95));
  const camLookRef = useRef(new THREE.Vector3(-0.42, 1.0, -0.05));
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Drag state
  const dragRef = useRef<{
    group: DraggableGroup | null;
    startHit: THREE.Vector3;
    baseOffsetX: number;
    baseOffsetZ: number;
    moved: boolean;
    suppressUntil: number;
  }>({
    group: null,
    startHit: new THREE.Vector3(),
    baseOffsetX: 0,
    baseOffsetZ: 0,
    moved: false,
    suppressUntil: 0,
  });

  const deskPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75),
    []
  );

  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.group) return;
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(deskPlane, hit)) {
        const dx = hit.x - d.startHit.x;
        const dz = hit.z - d.startHit.z;
        if (Math.hypot(dx, dz) > 0.006) {
          d.moved = true;
        }
        const grp = d.group;
        const anchor = grp.restPositions[0];
        const nextX = THREE.MathUtils.clamp(anchor.x + d.baseOffsetX + dx, -0.72, 0.72);
        const nextZ = THREE.MathUtils.clamp(anchor.z + d.baseOffsetZ + dz, -0.3, 0.3);
        grp.offsetX = nextX - anchor.x;
        grp.offsetZ = nextZ - anchor.z;

        grp.meshes.forEach((m, idx) => {
          const base = grp.restPositions[idx];
          m.position.x = base.x + grp.offsetX;
          m.position.z = base.z + grp.offsetZ;
        });

        // If dragging the desk book stack, sync their restPos for pull animation
        if (grp.id === "books") {
          (["journey", "skills", "contact"] as BookKey[]).forEach((bk) => {
            const rig = desk.books[bk];
            if (rig && rig.pullT < 0.01) {
              rig.restPos.copy(rig.mesh.position);
            }
          });
        }
      }
    };

    const onWindowPointerUp = () => {
      const d = dragRef.current;
      if (!d.group) return;
      if (d.moved) {
        d.suppressUntil = performance.now() + 80;
      }
      d.group = null;
      d.moved = false;
      document.body.style.cursor = "";
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
    };
  }, [camera, desk.books, deskPlane, gl]);

  // Code typing state
  const codeLines = useMemo(() => buildCodeLines(), []);
  const totalCodeChars = useMemo(
    () =>
      codeLines.reduce(
        (acc, line) => acc + line.reduce((s, tok) => s + tok.text.length, 0) + 1,
        0
      ),
    [codeLines]
  );
  const typeClockRef = useRef(0);
  const lastScreenDrawRef = useRef(0);

  // Reusable temp vectors/quats for useFrame
  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetLook = useMemo(() => new THREE.Vector3(), []);
  const tmpForward = useMemo(() => new THREE.Vector3(), []);
  const tmpPullTarget = useMemo(() => new THREE.Vector3(), []);
  const tmpPullOut = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpEulerQuat = useMemo(() => new THREE.Quaternion(), []);
  const bulbDimColor = useMemo(() => new THREE.Color(0.25, 0.22, 0.2), []);
  const bulbWarmColor = useMemo(() => new THREE.Color(1, 0.85, 0.6), []);

  const drawMonitorCanvas = (dt: number, nowSec: number, lamp: number) => {
    const ctx = screenBundle.canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(1.6, 1.6); // 1280 x 720 logical space

    if (lamp > 0.5 && gameActive && gameRef.current) {
      gameRef.current.update(dt);
      gameRef.current.draw(ctx);
    } else if (lamp > 0.5 && resumeScreen && !compact) {
      // Résumé mode on 3D monitor
      const s = resumeScrollRef.current;
      s.y += (s.target - s.y) * Math.min(1, dt * 12);

      ctx.fillStyle = "#3b404c";
      ctx.fillRect(0, 0, 1280, 720);

      if (resumeLoadedRef.current && resumeImgRef.current) {
        const img = resumeImgRef.current;
        const drawW = 1240;
        const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
        const drawX = 20;
        const drawY = 118 - s.y;

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(drawX, drawY, drawW, drawH);
        ctx.restore();

        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        // Custom scrollbar on right
        if (s.max > 0) {
          const trackY = 100;
          const trackH = 608;
          ctx.fillStyle = "rgba(10, 14, 24, 0.35)";
          ctx.beginPath();
          ctx.roundRect(1266, trackY, 8, trackH, 4);
          ctx.fill();

          const thumbH = Math.max(48, (600 / (drawH + 160)) * trackH);
          const thumbY = trackY + (s.y / s.max) * (trackH - thumbH);
          ctx.fillStyle = "#f2a65a";
          ctx.beginPath();
          ctx.roundRect(1266, thumbY, 8, thumbH, 4);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#e9edf5";
        ctx.font = '500 28px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("Opening resume…", 640, 380);
        ctx.textAlign = "left";
      }

      // 92px toolbar drawn last so page scrolls beneath
      ctx.fillStyle = "#121a30";
      ctx.fillRect(0, 0, 1280, 92);
      ctx.strokeStyle = "rgba(160, 180, 230, 0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 92);
      ctx.lineTo(1280, 92);
      ctx.stroke();

      // Traffic lights
      const dots = ["#ff5f57", "#febc2e", "#28c840"];
      dots.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(34 + idx * 26, 46, 8, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "#e9edf5";
      ctx.font = '500 22px "JetBrains Mono", monospace';
      ctx.textBaseline = "middle";
      ctx.fillText(resumeFilename, 124, 46);

      ctx.textAlign = "right";
      ctx.fillStyle = "#8f9ab2";
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.fillText("Page 1 / 1 · scroll to read", 1248, 46);
      ctx.textAlign = "left";
    } else {
      // Idle typing editor
      ctx.fillStyle = "#0b1020";
      ctx.fillRect(0, 0, 1280, 720);

      // 56px title bar
      ctx.fillStyle = "#121a30";
      ctx.fillRect(0, 0, 1280, 56);

      const dots = ["#ff5f57", "#febc2e", "#28c840"];
      dots.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(28 + idx * 22, 28, 7, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tab "engineer.ts"
      ctx.fillStyle = "#1a2442";
      ctx.fillRect(108, 8, 210, 48);
      ctx.fillStyle = "#e9edf5";
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.textBaseline = "middle";
      ctx.fillText("engineer.ts", 136, 32);

      // Left gutter
      ctx.fillStyle = "#0e1428";
      ctx.fillRect(0, 56, 76, 622);

      // Typing progress: 22 chars/s, hold 5 s, loop
      const typeDuration = totalCodeChars / 22;
      const cycle = typeDuration + 5;
      typeClockRef.current = (typeClockRef.current + dt) % cycle;
      const visibleChars = Math.min(
        totalCodeChars,
        Math.floor(typeClockRef.current * 22)
      );

      ctx.font = '500 27px "JetBrains Mono", monospace';
      ctx.textBaseline = "alphabetic";

      let rem = visibleChars;
      let cursorX = 98;
      let cursorY = 108;
      let activeLine = 1;

      for (let li = 0; li < codeLines.length; li++) {
        const y = 108 + li * 44;
        // Line number
        ctx.fillStyle = "#3a4668";
        ctx.textAlign = "right";
        ctx.fillText(String(li + 1), 58, y);
        ctx.textAlign = "left";

        let x = 98;
        const line = codeLines[li];
        for (const tok of line) {
          if (rem <= 0) break;
          const slice = tok.text.slice(0, rem);
          ctx.fillStyle = tok.color;
          ctx.fillText(slice, x, y);
          x += ctx.measureText(slice).width;
          rem -= slice.length;
          cursorX = x;
          cursorY = y;
          activeLine = li + 1;
        }
        if (rem > 0) {
          rem -= 1; // newline
          if (li + 1 < codeLines.length) {
            cursorX = 98;
            cursorY = 108 + (li + 1) * 44;
            activeLine = li + 2;
          }
        } else {
          break;
        }
      }

      // Blinking amber cursor (2 Hz)
      if (Math.floor(nowSec * 4) % 2 === 0) {
        ctx.fillStyle = "#f2a65a";
        ctx.fillRect(cursorX + 3, cursorY - 24, 13, 30);
      }

      // Blue status bar #1d6fd8 at bottom
      ctx.fillStyle = "#1d6fd8";
      ctx.fillRect(0, 678, 1280, 42);
      ctx.fillStyle = "#ffffff";
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.textBaseline = "middle";
      ctx.fillText(
        `main · TypeScript · Ln ${activeLine} · ${profile.location}`,
        22,
        699
      );
      ctx.textAlign = "right";
      ctx.fillText("▶ click the screen to play Debug Run", 1258, 699);
      ctx.textAlign = "left";
    }

    // Power-off CRT shutdown overlay driven by lamp level
    if (lamp < 0.995) {
      const alpha = Math.min(1, (1 - lamp) * 1.15);
      ctx.fillStyle = `rgba(2, 4, 10, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, 1280, 720);

      if (lamp > 0.03 && lamp < 0.9) {
        const t = (lamp - 0.03) / 0.87;
        const barW = 1280 * Math.min(1, t * 1.6);
        const barH = Math.max(3, 720 * Math.pow(t, 3.2));
        ctx.fillStyle = `rgba(180, 215, 255, ${(0.35 + t * 0.6).toFixed(2)})`;
        ctx.fillRect((1280 - barW) / 2, (720 - barH) / 2, barW, barH);
      } else if (lamp <= 0.03) {
        ctx.fillStyle = "rgba(160, 180, 220, 0.42)";
        ctx.font = '500 22px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("● standby · click to power on", 640, 360);
        ctx.textAlign = "left";
      }
    }

    ctx.restore();
    screenBundle.tex.needsUpdate = true;
  };

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.1, rawDelta);
    const nowSec = state.clock.elapsedTime;

    // 1. Lamp level smoothing: level += (target - level) * (1 - 0.002^dt)
    const lampTarget = lampOn ? 1 : 0;
    const lampLerp = 1 - Math.pow(0.002, dt);
    lampLevelRef.current += (lampTarget - lampLevelRef.current) * lampLerp;
    const lamp = lampLevelRef.current;

    // Update lights & bulb
    if (ambientRef.current) {
      ambientRef.current.intensity = 0.12 + 0.06 * lamp;
    }
    if (pointRef.current) {
      pointRef.current.intensity = 2.6 * lamp;
    }
    if (rectRef.current) {
      rectRef.current.intensity = 4 * lamp;
    }
    desk.bulbMat.emissiveIntensity = 0.05 + lamp * 6;
    desk.bulbMat.emissive.lerpColors(bulbDimColor, bulbWarmColor, lamp);

    // 2. Dust drift
    const posArr = dustData.positions;
    for (let i = 0; i < dustCount; i++) {
      posArr[i * 3 + 1] += dustData.speeds[i] * dt;
      posArr[i * 3] += Math.sin(nowSec * 0.7 + dustData.phases[i]) * 0.008 * dt;
      if (posArr[i * 3 + 1] > 1.4) {
        posArr[i * 3 + 1] = 0.8;
      }
    }
    dustData.geo.attributes.position.needsUpdate = true;
    if (dustMatRef.current) {
      dustMatRef.current.opacity = 0.7 * lamp;
    }

    // 3. Camera rig
    const p = progressRef.current;
    const inScreenMode = gameActive || (resumeScreen && !compact);
    if (inScreenMode) {
      tmpTargetPos.set(0, 1.115, compact ? 1.38 : 0.5);
      tmpTargetLook.set(0, 1.11, -0.16);
    } else {
      sampleRig(p, compact, tmpTargetPos, tmpTargetLook);
      if (!reduced && !dragRef.current.group) {
        const pxOff = pointerRef.current.x * (1 - p) * 0.08;
        const pyOff = pointerRef.current.y * (1 - p) * 0.04;
        tmpTargetPos.x += pxOff;
        tmpTargetPos.y += pyOff;
      }
    }

    const followK = 1 - Math.pow(inScreenMode ? 0.01 : 0.03, dt);
    camPosRef.current.lerp(tmpTargetPos, followK);
    camLookRef.current.lerp(tmpTargetLook, followK);
    camera.position.copy(camPosRef.current);
    camera.lookAt(camLookRef.current);

    // 4. Book pull-out / return animation
    camera.getWorldDirection(tmpForward);
    (Object.keys(desk.books) as BookKey[]).forEach((bk) => {
      const rig = desk.books[bk];
      if (!rig) return;
      const isPulled = pulled === bk;

      if (isPulled) {
        rig.pullT = Math.min(1, rig.pullT + dt);
        const t = rig.pullT;

        // Phase 1 (0..0.32s): slide out from rest spot
        const p1 = Math.min(1, t / 0.32);
        const p1Ease = p1 * p1 * (3 - 2 * p1);
        tmpPullOut.copy(rig.restPos);
        if (rig.isShelf) {
          tmpPullOut.z += 0.16 * p1Ease;
        } else {
          tmpPullOut.y += 0.12 * p1Ease;
        }

        // Phase 2 (from 0.26s..1.0s): fly to point in front of camera
        const dist = rig.isShelf ? 0.52 : 0.58;
        tmpPullTarget
          .copy(camera.position)
          .addScaledVector(tmpForward, dist);
        tmpPullTarget.y -= 0.02;

        if (t <= 0.26) {
          rig.mesh.position.copy(tmpPullOut);
          rig.mesh.quaternion.copy(rig.restQuat);
        } else {
          const p2 = Math.min(1, (t - 0.26) / 0.74);
          const p2Ease = p2 * p2 * (3 - 2 * p2);
          rig.mesh.position.lerpVectors(tmpPullOut, tmpPullTarget, p2Ease);
          rig.mesh.position.y += Math.sin(p2 * Math.PI) * 0.08;

          // Slerp quaternion to face camera
          tmpQuat.copy(camera.quaternion);
          if (rig.isShelf) {
            tmpEulerQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
          } else {
            tmpEulerQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
          }
          tmpQuat.multiply(tmpEulerQuat);
          rig.mesh.quaternion.slerpQuaternions(rig.restQuat, tmpQuat, p2Ease);
        }

        const glow = Math.min(1, t * 2);
        rig.mat.emissiveIntensity = 0.45 * glow;
        rig.decalMats.forEach((dm) => {
          dm.emissiveIntensity = 0.55 * glow;
        });
      } else if (rig.pullT > 0 || rig.mesh.position.distanceToSquared(rig.restPos) > 1e-6) {
        rig.pullT = 0;
        const backK = 1 - Math.pow(0.004, dt);
        rig.mesh.position.lerp(rig.restPos, backK);
        rig.mesh.quaternion.slerp(rig.restQuat, backK);
        rig.mat.emissiveIntensity *= 1 - backK;
        rig.decalMats.forEach((dm) => {
          dm.emissiveIntensity *= 1 - backK;
        });
      }
    });

    // 5. Monitor canvas redraw (throttled ~25fps idle, ~60fps when playing/reading/powering)
    const minInterval =
      gameActive || resumeScreen || (lamp > 0.01 && lamp < 0.99)
        ? 1 / 62
        : 1 / 25;
    if (nowSec - lastScreenDrawRef.current >= minInterval) {
      const elapsedStep =
        lastScreenDrawRef.current === 0
          ? dt
          : Math.min(0.1, nowSec - lastScreenDrawRef.current);
      lastScreenDrawRef.current = nowSec;
      drawMonitorCanvas(elapsedStep, nowSec, lamp);
    }
  });

  const classifyObject = (name: string): {
    kind: "lamp" | "screen" | "book" | "drag" | null;
    label: string | null;
    bookKey?: BookKey;
    dragGroup?: DraggableGroup;
  } => {
    if (/^Lamp/.test(name)) {
      return {
        kind: "lamp",
        label: lampOn ? "Switch everything off" : "Switch the lamp on",
      };
    }
    if (name === "Screen") {
      if (!lampOn) return { kind: "screen", label: "Power on the computer" };
      if (resumeScreen) return { kind: "screen", label: "Scroll to read" };
      if (gameActive) return { kind: "screen", label: "Click to start / jump" };
      return { kind: "screen", label: "Play “Debug Run”" };
    }
    const bk = desk.meshToBook.get(name);
    if (bk) {
      return {
        kind: "book",
        bookKey: bk,
        label: `📖 ${SECTION_DISPLAY_NAMES[bk]} · click to read`,
      };
    }
    if (!compact) {
      const grp = desk.meshToDraggable.get(name);
      if (grp) {
        return {
          kind: "drag",
          dragGroup: grp,
          label: "Drag to move",
        };
      }
    }
    return { kind: null, label: null };
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (dragRef.current.group) return;
    e.stopPropagation();
    const info = classifyObject(e.object.name);
    onHoverLabel(info.label);
    if (info.kind === "drag") {
      document.body.style.cursor = "grab";
    } else if (info.kind) {
      document.body.style.cursor = "pointer";
    } else {
      document.body.style.cursor = "";
    }
  };

  const handlePointerOut = () => {
    if (dragRef.current.group) return;
    onHoverLabel(null);
    document.body.style.cursor = "";
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (compact) return;
    const name = e.object.name;
    const grp = desk.meshToDraggable.get(name);
    if (!grp) return;

    // Allow dragging desk books too without firing click if moved
    e.stopPropagation();
    const hit = new THREE.Vector3();
    if (e.ray.intersectPlane(deskPlane, hit)) {
      dragRef.current.group = grp;
      dragRef.current.startHit.copy(hit);
      dragRef.current.baseOffsetX = grp.offsetX;
      dragRef.current.baseOffsetZ = grp.offsetZ;
      dragRef.current.moved = false;
      document.body.style.cursor = "grabbing";
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (performance.now() < dragRef.current.suppressUntil) return;

    const info = classifyObject(e.object.name);
    if (info.kind === "lamp") {
      onToggleLamp();
    } else if (info.kind === "screen") {
      if (!lampOn) {
        onPowerOn();
      } else if (resumeScreen) {
        // nothing
      } else if (!gameActive) {
        onStartGame();
      } else {
        gameRef.current?.press();
      }
    } else if (info.kind === "book" && info.bookKey) {
      onPullBook(info.bookKey);
    }
  };

  return (
    <>
      <ambientLight ref={ambientRef} color="#5a6fb0" intensity={0.18} />
      <pointLight
        ref={pointRef}
        color="#ffb26b"
        position={[-0.4, 0.95, 0.05]}
        intensity={2.6}
        distance={3}
        decay={2}
        castShadow={!compact}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.002}
      />
      <rectAreaLight
        ref={rectRef}
        color="#7aa8ff"
        width={0.6}
        height={0.34}
        position={[0, 1.11, -0.12]}
        rotation={[0, Math.PI, 0]}
        intensity={4}
      />
      <directionalLight
        color="#7f93ff"
        position={[0.9, 1.7, -0.6]}
        intensity={0.45}
      />

      <primitive
        object={desk.root}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      />

      <points geometry={dustData.geo}>
        <pointsMaterial
          ref={dustMatRef}
          size={0.005}
          color="#ffd9a8"
          transparent
          opacity={0.7}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {!compact && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            intensity={0.55}
            luminanceThreshold={0.85}
            luminanceSmoothing={0.2}
          />
          <Vignette offset={0.3} darkness={0.75} />
        </EffectComposer>
      )}
    </>
  );
}

/**
 * Frame-rate governor: keeps the desk scene pinned near 60fps on lighter GPUs
 * by stepping the pixel ratio down (never below 1) when frames run long, and
 * gently recovering resolution when there is headroom.
 */
function FrameGovernor({ compact }: { compact: boolean }) {
  const { gl } = useThree();
  const acc = useRef({ t: 0, frames: 0, cool: 0 });

  useEffect(() => {
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      compact ? 1.5 : 2
    );
    gl.setPixelRatio(dpr);
  }, [gl, compact]);

  useFrame((_, rawDelta) => {
    const a = acc.current;
    if (rawDelta > 0.25) return; // tab switch / stall — ignore sample
    a.t += rawDelta;
    a.frames += 1;
    if (a.t < 1.5) return;

    const fps = a.frames / a.t;
    a.t = 0;
    a.frames = 0;
    if (a.cool > 0) {
      a.cool -= 1;
      return;
    }

    const maxDpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
    const cur = gl.getPixelRatio();
    if (fps < 54 && cur > 1) {
      gl.setPixelRatio(Math.max(1, cur - 0.25));
      a.cool = 2;
    } else if (fps > 58.5 && cur < maxDpr - 0.01 && !compact) {
      gl.setPixelRatio(Math.min(maxDpr, cur + 0.25));
      a.cool = 4;
    }
  });

  return null;
}

export function DeskScene(props: DeskSceneProps) {
  const { sceneOn, bookOpen, compact } = props;
  const activeLoop = sceneOn && !bookOpen ? "always" : "never";

  return (
    <div className="hero__canvas" aria-hidden="true">
      <Canvas
        frameloop={activeLoop}
        shadows={!compact}
        dpr={compact ? [1, 1.5] : [1, 2]}
        camera={{
          fov: compact ? 52 : 38,
          near: 0.05,
          far: 30,
          position: [-0.55, 1.42, 1.95],
        }}
        gl={{
          powerPreference: "high-performance",
          antialias: !compact,
          stencil: false,
          alpha: false,
        }}
      >
        <FrameGovernor compact={compact} />
        <InnerDeskScene {...props} />
      </Canvas>
    </div>
  );
}
