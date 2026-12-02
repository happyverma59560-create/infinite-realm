import * as THREE from 'three';

// ==========================================
// 1. ENGINE CONSTANTS & BLOCK REGISTRY
// ==========================================
const CHUNK_SIZE = 16;
const WORLD_HEIGHT = 48;
const WATER_LEVEL = 12;

const IS_TOUCH_DEVICE =
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0 ||
  window.matchMedia('(pointer: coarse)').matches ||
  window.innerWidth <= 900;

const RENDER_DISTANCE = IS_TOUCH_DEVICE ? 2 : 3;

const BLOCK_TYPES = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  WATER: 7
};

const HOTBAR_BLOCKS = [
  BLOCK_TYPES.GRASS,
  BLOCK_TYPES.DIRT,
  BLOCK_TYPES.STONE,
  BLOCK_TYPES.SAND,
  BLOCK_TYPES.WOOD,
  BLOCK_TYPES.LEAVES
];

// ==========================================
// 2. PROCEDURAL TEXTURES & MATERIALS
// ==========================================
function generateTexture(kind) {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const paintNoise = (rBase, gBase, bBase, jitter, density = 1) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (Math.random() > density) continue;
        const delta = (Math.random() - 0.5) * jitter;
        const r = Math.max(0, Math.min(255, rBase + delta)) | 0;
        const g = Math.max(0, Math.min(255, gBase + delta)) | 0;
        const b = Math.max(0, Math.min(255, bBase + delta)) | 0;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  if (kind === 'grass_top') {
    paintNoise(78, 144, 58, 34);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(124, 188, 76, 0.55)' : 'rgba(42, 92, 32, 0.55)';
      ctx.fillRect((Math.random() * size) | 0, (Math.random() * size) | 0, 1, 2);
    }
  } else if (kind === 'grass_side') {
    paintNoise(118, 84, 56, 28);
    for (let x = 0; x < size; x++) {
      const overhang = 4 + (((Math.sin(x * 0.65) + 1) * 2.4) | 0);
      for (let y = 0; y < overhang; y++) {
        const delta = (Math.random() - 0.5) * 24;
        const r = Math.max(0, Math.min(255, 78 + delta)) | 0;
        const g = Math.max(0, Math.min(255, 144 + delta)) | 0;
        const b = Math.max(0, Math.min(255, 58 + delta)) | 0;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === 'dirt') {
    paintNoise(118, 84, 56, 30);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = 'rgba(72, 47, 29, 0.45)';
      ctx.fillRect((Math.random() * (size - 1)) | 0, (Math.random() * size) | 0, 2, 1);
    }
  } else if (kind === 'stone') {
    paintNoise(128, 132, 138, 36);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = 'rgba(82, 86, 92, 0.5)';
      ctx.fillRect((Math.random() * (size - 3)) | 0, (Math.random() * size) | 0, 3, 1);
    }
  } else if (kind === 'sand') {
    paintNoise(220, 203, 145, 24);
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = 'rgba(185, 164, 108, 0.4)';
      ctx.fillRect((Math.random() * size) | 0, (Math.random() * size) | 0, 1, 1);
    }
  } else if (kind === 'wood') {
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(x * 0.85) * 14;
      for (let y = 0; y < size; y++) {
        const delta = (Math.random() - 0.5) * 16 + grain;
        const r = Math.max(0, Math.min(255, 102 + delta)) | 0;
        const g = Math.max(0, Math.min(255, 70 + delta)) | 0;
        const b = Math.max(0, Math.min(255, 44 + delta)) | 0;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (kind === 'leaves') {
    paintNoise(50, 114, 46, 36);
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = 'rgba(22, 62, 20, 0.55)';
      ctx.fillRect((Math.random() * (size - 1)) | 0, (Math.random() * (size - 1)) | 0, 2, 2);
    }
  } else if (kind === 'water') {
    paintNoise(34, 120, 202, 18);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture, canvas };
}

const TEXTURES = {
  grassTop: generateTexture('grass_top'),
  grassSide: generateTexture('grass_side'),
  dirt: generateTexture('dirt'),
  stone: generateTexture('stone'),
  sand: generateTexture('sand'),
  wood: generateTexture('wood'),
  leaves: generateTexture('leaves'),
  water: generateTexture('water')
};

const BLOCK_MATERIALS = {
  [BLOCK_TYPES.GRASS]: [
    new THREE.MeshLambertMaterial({ map: TEXTURES.grassSide.texture }),
    new THREE.MeshLambertMaterial({ map: TEXTURES.grassSide.texture }),
    new THREE.MeshLambertMaterial({ map: TEXTURES.grassTop.texture }),
    new THREE.MeshLambertMaterial({ map: TEXTURES.dirt.texture }),
    new THREE.MeshLambertMaterial({ map: TEXTURES.grassSide.texture }),
    new THREE.MeshLambertMaterial({ map: TEXTURES.grassSide.texture })
  ],
  [BLOCK_TYPES.DIRT]: new THREE.MeshLambertMaterial({ map: TEXTURES.dirt.texture }),
  [BLOCK_TYPES.STONE]: new THREE.MeshLambertMaterial({ map: TEXTURES.stone.texture }),
  [BLOCK_TYPES.SAND]: new THREE.MeshLambertMaterial({ map: TEXTURES.sand.texture }),
  [BLOCK_TYPES.WOOD]: new THREE.MeshLambertMaterial({ map: TEXTURES.wood.texture }),
  [BLOCK_TYPES.LEAVES]: new THREE.MeshLambertMaterial({ map: TEXTURES.leaves.texture }),
  [BLOCK_TYPES.WATER]: new THREE.MeshLambertMaterial({
    map: TEXTURES.water.texture,
    transparent: true,
    opacity: 0.74,
    depthWrite: false
  })
};

const SLOT_ICON_SOURCES = {
  [BLOCK_TYPES.GRASS]: TEXTURES.grassSide.canvas,
  [BLOCK_TYPES.DIRT]: TEXTURES.dirt.canvas,
  [BLOCK_TYPES.STONE]: TEXTURES.stone.canvas,
  [BLOCK_TYPES.SAND]: TEXTURES.sand.canvas,
  [BLOCK_TYPES.WOOD]: TEXTURES.wood.canvas,
  [BLOCK_TYPES.LEAVES]: TEXTURES.leaves.canvas
};

document.querySelectorAll('#hotbar .slot').forEach((slotEl, idx) => {
  const iconCanvas = slotEl.querySelector('.slot-icon');
  if (!iconCanvas) return;
  const ctx = iconCanvas.getContext('2d');
  const src = SLOT_ICON_SOURCES[HOTBAR_BLOCKS[idx]];
  if (src) {
    ctx.clearRect(0, 0, iconCanvas.width, iconCanvas.height);
    ctx.drawImage(src, 0, 0, iconCanvas.width, iconCanvas.height);
  }
});

// ==========================================
// 3. PROCEDURAL NOISE & TERRAIN MATH
// ==========================================
function hash2(x, z) {
  const val = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return val - Math.floor(val);
}

function smoothNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmNoise(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

function getSurfaceHeight(wx, wz) {
  const hills = fbmNoise(wx * 0.014, wz * 0.014, 4);
  const peaks = Math.pow(fbmNoise(wx * 0.0085 + 140, wz * 0.0085 - 90, 3), 2.35) * 22;

  // River carving channel
  const riverVal = Math.abs(fbmNoise(wx * 0.011 - 65, wz * 0.011 + 85, 3) - 0.5);
  const riverCut = riverVal < 0.044 ? (1 - riverVal / 0.044) * 9.5 : 0;

  const height = Math.floor(8 + hills * 13 + peaks - riverCut);
  return Math.max(2, Math.min(WORLD_HEIGHT - 8, height));
}

// ==========================================
// 4. THREE.JS SCENE, LIGHTING & CAMERA
// ==========================================
const gameCanvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas: gameCanvas,
  antialias: !IS_TOUCH_DEVICE,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x7ec0ee);
scene.background = skyColor.clone();
scene.fog = new THREE.FogExp2(0x7ec0ee, IS_TOUCH_DEVICE ? 0.022 : 0.015);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 145);
camera.rotation.order = 'YXZ';

const ambientLight = new THREE.AmbientLight(0xffffff, 0.58);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.15);
sunLight.position.set(45, 75, 30);
scene.add(sunLight);

const sunMesh = new THREE.Mesh(
  new THREE.BoxGeometry(8, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xfff3a1, fog: false })
);
const moonMesh = new THREE.Mesh(
  new THREE.BoxGeometry(6, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0xdbe9ff, fog: false })
);
scene.add(sunMesh, moonMesh);

// ==========================================
// 5. CHUNK SYSTEM & BLOCK WORLD STATE
// ==========================================
const loadedChunks = new Map();
const blockOverrides = new Map();
const blockGeo = new THREE.BoxGeometry(1, 1, 1);

function getChunkKey(cx, cz) {
  return `${cx},${cz}`;
}

function getBlockKey(x, y, z) {
  return `${x},${y},${z}`;
}

function getBlock(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  if (iy < 0 || iy >= WORLD_HEIGHT) return BLOCK_TYPES.AIR;

  const override = blockOverrides.get(getBlockKey(ix, iy, iz));
  if (override !== undefined) return override;

  const cx = Math.floor(ix / CHUNK_SIZE);
  const cz = Math.floor(iz / CHUNK_SIZE);
  const chunk = loadedChunks.get(getChunkKey(cx, cz));
  if (!chunk) return BLOCK_TYPES.AIR;

  const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return chunk.data[lx + lz * CHUNK_SIZE + iy * CHUNK_SIZE * CHUNK_SIZE];
}

function isBlockSolid(x, y, z) {
  const b = getBlock(x, y, z);
  return b !== BLOCK_TYPES.AIR && b !== BLOCK_TYPES.WATER;
}

function createChunkData(cx, cz) {
  const data = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * WORLD_HEIGHT);

  const writeLocal = (lx, y, lz, type) => {
    if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE && y >= 0 && y < WORLD_HEIGHT) {
      data[lx + lz * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE] = type;
    }
  };

  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wz = cz * CHUNK_SIZE + lz;
      const surfaceY = getSurfaceHeight(wx, wz);
      const topY = Math.max(surfaceY, WATER_LEVEL);

      for (let y = 0; y <= topY; y++) {
        if (y > surfaceY) {
          writeLocal(lx, y, lz, BLOCK_TYPES.WATER);
        } else if (y === surfaceY) {
          if (surfaceY <= WATER_LEVEL + 1) writeLocal(lx, y, lz, BLOCK_TYPES.SAND);
          else if (surfaceY > 25) writeLocal(lx, y, lz, BLOCK_TYPES.STONE);
          else writeLocal(lx, y, lz, BLOCK_TYPES.GRASS);
        } else if (y >= surfaceY - 3) {
          writeLocal(lx, y, lz, surfaceY <= WATER_LEVEL + 1 ? BLOCK_TYPES.SAND : BLOCK_TYPES.DIRT);
        } else {
          writeLocal(lx, y, lz, BLOCK_TYPES.STONE);
        }
      }

      // Procedural Trees
      if (
        surfaceY > WATER_LEVEL + 2 &&
        surfaceY <= 23 &&
        lx >= 2 &&
        lx <= CHUNK_SIZE - 3 &&
        lz >= 2 &&
        lz <= CHUNK_SIZE - 3
      ) {
        if (hash2(wx * 1.73, wz * 2.31) > 0.982) {
          const trunkH = 4 + ((hash2(wx, wz) * 2) | 0);
          for (let ty = 1; ty <= trunkH; ty++) {
            writeLocal(lx, surfaceY + ty, lz, BLOCK_TYPES.WOOD);
          }
          for (let ox = -2; ox <= 2; ox++) {
            for (let oz = -2; oz <= 2; oz++) {
              for (let oy = trunkH - 1; oy <= trunkH + 1; oy++) {
                if (Math.abs(ox) + Math.abs(oz) + Math.max(0, oy - trunkH) <= 3) {
                  if (ox === 0 && oz === 0 && oy <= trunkH) continue;
                  writeLocal(lx + ox, surfaceY + oy, lz + oz, BLOCK_TYPES.LEAVES);
                }
              }
            }
          }
        }
      }
    }
  }

  // Apply any player edits in this chunk
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wz = cz * CHUNK_SIZE + lz;
      for (let y = 0; y < WORLD_HEIGHT; y++) {
        const mod = blockOverrides.get(getBlockKey(wx, y, wz));
        if (mod !== undefined) {
          data[lx + lz * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE] = mod;
        }
      }
    }
  }

  return data;
}

function rebuildChunkMesh(cx, cz) {
  const key = getChunkKey(cx, cz);
  const prev = loadedChunks.get(key);
  const data = prev ? prev.data : createChunkData(cx, cz);

  if (prev && prev.group) {
    scene.remove(prev.group);
  }

  const group = new THREE.Group();
  const buckets = {
    [BLOCK_TYPES.GRASS]: [],
    [BLOCK_TYPES.DIRT]: [],
    [BLOCK_TYPES.STONE]: [],
    [BLOCK_TYPES.SAND]: [],
    [BLOCK_TYPES.WOOD]: [],
    [BLOCK_TYPES.LEAVES]: [],
    [BLOCK_TYPES.WATER]: []
  };

  const sampleNeighbor = (lx, y, lz) => {
    if (y < 0 || y >= WORLD_HEIGHT) return BLOCK_TYPES.AIR;
    if (lx >= 0 && lx < CHUNK_SIZE && lz >= 0 && lz < CHUNK_SIZE) {
      return data[lx + lz * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE];
    }
    const wx = cx * CHUNK_SIZE + lx;
    const wz = cz * CHUNK_SIZE + lz;
    const mod = blockOverrides.get(getBlockKey(wx, y, wz));
    if (mod !== undefined) return mod;
    const h = getSurfaceHeight(wx, wz);
    if (y <= h) return BLOCK_TYPES.STONE;
    if (y <= WATER_LEVEL) return BLOCK_TYPES.WATER;
    return BLOCK_TYPES.AIR;
  };

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const type = data[lx + lz * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE];
        if (type === BLOCK_TYPES.AIR) continue;

        const wx = cx * CHUNK_SIZE + lx;
        const wz = cz * CHUNK_SIZE + lz;

        if (type === BLOCK_TYPES.WATER) {
          if (sampleNeighbor(lx, y + 1, lz) === BLOCK_TYPES.AIR) {
            buckets[BLOCK_TYPES.WATER].push(wx, y, wz);
          }
          continue;
        }

        const nRight = sampleNeighbor(lx + 1, y, lz);
        const nLeft = sampleNeighbor(lx - 1, y, lz);
        const nTop = sampleNeighbor(lx, y + 1, lz);
        const nBot = sampleNeighbor(lx, y - 1, lz);
        const nFront = sampleNeighbor(lx, y, lz + 1);
        const nBack = sampleNeighbor(lx, y, lz - 1);

        const isExposed =
          nRight === BLOCK_TYPES.AIR || nRight === BLOCK_TYPES.WATER ||
          nLeft === BLOCK_TYPES.AIR || nLeft === BLOCK_TYPES.WATER ||
          nTop === BLOCK_TYPES.AIR || nTop === BLOCK_TYPES.WATER ||
          nBot === BLOCK_TYPES.AIR || nBot === BLOCK_TYPES.WATER ||
          nFront === BLOCK_TYPES.AIR || nFront === BLOCK_TYPES.WATER ||
          nBack === BLOCK_TYPES.AIR || nBack === BLOCK_TYPES.WATER;

        if (isExposed) {
          buckets[type].push(wx, y, wz);
        }
      }
    }
  }

  const dummy = new THREE.Object3D();
  for (const [typeKey, coords] of Object.entries(buckets)) {
    const count = coords.length / 3;
    if (count === 0) continue;
    const type = Number(typeKey);
    const instMesh = new THREE.InstancedMesh(blockGeo, BLOCK_MATERIALS[type], count);

    for (let i = 0; i < count; i++) {
      const bx = coords[i * 3];
      const by = coords[i * 3 + 1];
      const bz = coords[i * 3 + 2];
      const isWater = type === BLOCK_TYPES.WATER;

      dummy.position.set(bx + 0.5, by + (isWater ? 0.42 : 0.5), bz + 0.5);
      dummy.scale.set(1, isWater ? 0.84 : 1, 1);
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }

    instMesh.instanceMatrix.needsUpdate = true;
    group.add(instMesh);
  }

  scene.add(group);
  loadedChunks.set(key, { cx, cz, data, group });
}

function syncChunksAround(px, pz) {
  const pcx = Math.floor(px / CHUNK_SIZE);
  const pcz = Math.floor(pz / CHUNK_SIZE);
  const activeKeys = new Set();

  for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
    for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
      const cx = pcx + dx;
      const cz = pcz + dz;
      const key = getChunkKey(cx, cz);
      activeKeys.add(key);
      if (!loadedChunks.has(key)) {
        rebuildChunkMesh(cx, cz);
      }
    }
  }

  for (const [key, chunk] of loadedChunks.entries()) {
    if (!activeKeys.has(key)) {
      scene.remove(chunk.group);
      loadedChunks.delete(key);
    }
  }
}

function modifyWorldBlock(wx, wy, wz, type) {
  if (wy < 1 || wy >= WORLD_HEIGHT - 1) return;
  blockOverrides.set(getBlockKey(wx, wy, wz), type);

  const cx = Math.floor(wx / CHUNK_SIZE);
  const cz = Math.floor(wz / CHUNK_SIZE);
  const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

  const chunk = loadedChunks.get(getChunkKey(cx, cz));
  if (chunk) {
    chunk.data[lx + lz * CHUNK_SIZE + wy * CHUNK_SIZE * CHUNK_SIZE] = type;
    rebuildChunkMesh(cx, cz);
  }

  if (lx === 0) rebuildChunkMesh(cx - 1, cz);
  if (lx === CHUNK_SIZE - 1) rebuildChunkMesh(cx + 1, cz);
  if (lz === 0) rebuildChunkMesh(cx, cz - 1);
  if (lz === CHUNK_SIZE - 1) rebuildChunkMesh(cx, cz + 1);
}

// ==========================================
// 6. PLAYER STATE, COLLISION & RAYCASTING
// ==========================================
const spawnX = 8;
const spawnZ = 8;
syncChunksAround(spawnX, spawnZ);
const initialGroundY = getSurfaceHeight(spawnX, spawnZ);
const spawnY = Math.max(initialGroundY, WATER_LEVEL) + 2.5;

const player = {
  pos: new THREE.Vector3(spawnX + 0.5, spawnY, spawnZ + 0.5),
  vel: new THREE.Vector3(0, 0, 0),
  yaw: 0,
  pitch: -0.12,
  width: 0.6,
  height: 1.72,
  eyeHeight: 1.54,
  onGround: false,
  selectedSlot: 0
};

function hasCollisionAt(pos) {
  const halfW = player.width * 0.5;
  const minX = Math.floor(pos.x - halfW);
  const maxX = Math.floor(pos.x + halfW);
  const minY = Math.floor(pos.y);
  const maxY = Math.floor(pos.y + player.height);
  const minZ = Math.floor(pos.z - halfW);
  const maxZ = Math.floor(pos.z + halfW);

  for (let x = minX; x <= maxX; x++) {
    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (isBlockSolid(x, y, z)) return true;
      }
    }
  }
  return false;
}

// Voxel DDA Raycast (no mesh raycast overhead on large instanced worlds)
function castVoxelRay(maxReach = 6.5) {
  const origin = camera.position.clone();
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();

  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dir.x > 0 ? 1 : dir.x < 0 ? -1 : 0;
  const stepY = dir.y > 0 ? 1 : dir.y < 0 ? -1 : 0;
  const stepZ = dir.z > 0 ? 1 : dir.z < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / dir.x) : Infinity;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / dir.y) : Infinity;
  const tDeltaZ = stepZ !== 0 ? Math.abs(1 / dir.z) : Infinity;

  let tMaxX = stepX > 0 ? (x + 1 - origin.x) * tDeltaX : stepX < 0 ? (origin.x - x) * tDeltaX : Infinity;
  let tMaxY = stepY > 0 ? (y + 1 - origin.y) * tDeltaY : stepY < 0 ? (origin.y - y) * tDeltaY : Infinity;
  let tMaxZ = stepZ > 0 ? (z + 1 - origin.z) * tDeltaZ : stepZ < 0 ? (origin.z - z) * tDeltaZ : Infinity;

  const normal = new THREE.Vector3(0, 0, 0);
  let traveled = 0;

  while (traveled <= maxReach) {
    const block = getBlock(x, y, z);
    if (block !== BLOCK_TYPES.AIR && block !== BLOCK_TYPES.WATER) {
      return { x, y, z, normal: normal.clone() };
    }

    if (tMaxX < tMaxY) {
      if (tMaxX < tMaxZ) {
        traveled = tMaxX;
        x += stepX;
        tMaxX += tDeltaX;
        normal.set(-stepX, 0, 0);
      } else {
        traveled = tMaxZ;
        z += stepZ;
        tMaxZ += tDeltaZ;
        normal.set(0, 0, -stepZ);
      }
    } else {
      if (tMaxY < tMaxZ) {
        traveled = tMaxY;
        y += stepY;
        tMaxY += tDeltaY;
        normal.set(0, -stepY, 0);
      } else {
        traveled = tMaxZ;
        z += stepZ;
        tMaxZ += tDeltaZ;
        normal.set(0, 0, -stepZ);
      }
    }
  }

  return null;
}

const targetOutline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012, 1.012, 1.012)),
  new THREE.LineBasicMaterial({ color: 0x111827 })
);
targetOutline.visible = false;
scene.add(targetOutline);

function breakTargetedBlock() {
  const hit = castVoxelRay();
  if (!hit) return;
  modifyWorldBlock(hit.x, hit.y, hit.z, BLOCK_TYPES.AIR);
}

function placeSelectedBlock() {
  const hit = castVoxelRay();
  if (!hit) return;

  const tx = hit.x + hit.normal.x;
  const ty = hit.y + hit.normal.y;
  const tz = hit.z + hit.normal.z;

  const halfW = player.width * 0.5;
  const overlapsPlayer =
    player.pos.x + halfW > tx &&
    player.pos.x - halfW < tx + 1 &&
    player.pos.y + player.height > ty &&
    player.pos.y < ty + 1 &&
    player.pos.z + halfW > tz &&
    player.pos.z - halfW < tz + 1;

  if (!overlapsPlayer) {
    modifyWorldBlock(tx, ty, tz, HOTBAR_BLOCKS[player.selectedSlot]);
  }
}

// ==========================================
// 7. CONTROLS (KEYBOARD, POINTER LOCK & TOUCH)
// ==========================================
const overlayEl = document.getElementById('overlay');
const hudEl = document.getElementById('hud');
const playBtn = document.getElementById('play-btn');
const coordsEl = document.getElementById('coords');
const timeDisplayEl = document.getElementById('time-display');
const slotElements = Array.from(document.querySelectorAll('#hotbar .slot'));

const pressedKeys = new Set();
const joystickVector = { x: 0, y: 0 };
let jumpHeld = false;
let gameActive = false;

function setHotbarSlot(index) {
  const wrapped = ((index % HOTBAR_BLOCKS.length) + HOTBAR_BLOCKS.length) % HOTBAR_BLOCKS.length;
  player.selectedSlot = wrapped;
  slotElements.forEach((el, idx) => {
    el.classList.toggle('active', idx === wrapped);
  });
}

slotElements.forEach((slotEl, idx) => {
  slotEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    setHotbarSlot(idx);
  });
});

function enterGameplay() {
  gameActive = true;
  overlayEl.classList.add('hidden');
  hudEl.classList.remove('hidden');

  if (!IS_TOUCH_DEVICE && gameCanvas.requestPointerLock) {
    try {
      gameCanvas.requestPointerLock();
    } catch (_) {
      // Fallback if browser blocks pointer lock outside strict user gesture
    }
  }
}

playBtn.addEventListener('click', () => {
  enterGameplay();
});

document.addEventListener('pointerlockchange', () => {
  if (IS_TOUCH_DEVICE) return;
  const locked = document.pointerLockElement === gameCanvas;
  if (!locked && gameActive) {
    gameActive = false;
    pressedKeys.clear();
    overlayEl.classList.remove('hidden');
    hudEl.classList.add('hidden');
  } else if (locked) {
    gameActive = true;
    overlayEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
  }
});

window.addEventListener('keydown', (e) => {
  pressedKeys.add(e.code);
  if (e.code.startsWith('Digit')) {
    const num = Number(e.code.replace('Digit', ''));
    if (num >= 1 && num <= HOTBAR_BLOCKS.length) {
      setHotbarSlot(num - 1);
    }
  }
});

window.addEventListener('keyup', (e) => {
  pressedKeys.delete(e.code);
});

window.addEventListener('wheel', (e) => {
  if (!gameActive) return;
  const delta = Math.sign(e.deltaY);
  if (delta !== 0) {
    setHotbarSlot(player.selectedSlot + delta);
  }
}, { passive: true });

window.addEventListener('mousemove', (e) => {
  if (!gameActive) return;
  if (!IS_TOUCH_DEVICE && document.pointerLockElement !== gameCanvas) return;

  const sensitivity = 0.0022;
  player.yaw -= e.movementX * sensitivity;
  player.pitch = Math.max(
    -Math.PI / 2 + 0.015,
    Math.min(Math.PI / 2 - 0.015, player.pitch - e.movementY * sensitivity)
  );
});

window.addEventListener('mousedown', (e) => {
  if (!gameActive) return;
  if (!IS_TOUCH_DEVICE && document.pointerLockElement !== gameCanvas) return;
  if (e.button === 0) breakTargetedBlock();
  else if (e.button === 2) placeSelectedBlock();
});

window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

// Mobile Virtual Joystick
const joystickZone = document.getElementById('joystick-zone');
const joystickStick = document.getElementById('joystick-stick');
let activeStickTouchId = null;

function updateJoystickFromTouch(touch) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxDist = rect.width * 0.5 - 22;

  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const len = Math.hypot(dx, dy);

  if (len > maxDist) {
    dx = (dx / len) * maxDist;
    dy = (dy / len) * maxDist;
  }

  joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joystickVector.x = dx / maxDist;
  joystickVector.y = dy / maxDist;
}

function releaseJoystick(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === activeStickTouchId) {
      activeStickTouchId = null;
      joystickVector.x = 0;
      joystickVector.y = 0;
      joystickStick.style.transform = 'translate(0px, 0px)';
    }
  }
}

joystickZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  activeStickTouchId = t.identifier;
  updateJoystickFromTouch(t);
}, { passive: false });

joystickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === activeStickTouchId) {
      updateJoystickFromTouch(t);
    }
  }
}, { passive: false });

joystickZone.addEventListener('touchend', releaseJoystick);
joystickZone.addEventListener('touchcancel', releaseJoystick);

// Mobile Camera Touch Drag
let lookTouchId = null;
let prevTouchX = 0;
let prevTouchY = 0;

gameCanvas.addEventListener('touchstart', (e) => {
  if (!gameActive) return;
  for (const t of e.changedTouches) {
    if (t.identifier !== activeStickTouchId && lookTouchId === null) {
      lookTouchId = t.identifier;
      prevTouchX = t.clientX;
      prevTouchY = t.clientY;
    }
  }
}, { passive: true });

gameCanvas.addEventListener('touchmove', (e) => {
  if (!gameActive) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - prevTouchX;
      const dy = t.clientY - prevTouchY;
      prevTouchX = t.clientX;
      prevTouchY = t.clientY;

      const touchSens = 0.0055;
      player.yaw -= dx * touchSens;
      player.pitch = Math.max(
        -Math.PI / 2 + 0.015,
        Math.min(Math.PI / 2 - 0.015, player.pitch - dy * touchSens)
      );
    }
  }
}, { passive: true });

const clearLookTouch = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      lookTouchId = null;
    }
  }
};
gameCanvas.addEventListener('touchend', clearLookTouch);
gameCanvas.addEventListener('touchcancel', clearLookTouch);

// Mobile Jump, Break & Place Buttons
const btnJump = document.getElementById('btn-jump');
const btnBreak = document.getElementById('btn-break');
const btnPlace = document.getElementById('btn-place');

btnJump.addEventListener('touchstart', (e) => {
  e.preventDefault();
  jumpHeld = true;
}, { passive: false });

btnJump.addEventListener('touchend', (e) => {
  e.preventDefault();
  jumpHeld = false;
}, { passive: false });

btnJump.addEventListener('touchcancel', () => {
  jumpHeld = false;
});

btnBreak.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (gameActive) breakTargetedBlock();
}, { passive: false });

btnPlace.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (gameActive) placeSelectedBlock();
}, { passive: false });

// ==========================================
// 8. DAY/NIGHT CYCLE, PHYSICS & RENDER LOOP
// ==========================================
let dayPhase = 0.28; // Morning light
let lastFrameTime = performance.now();
let lastChunkScanTime = 0;

const colorDay = new THREE.Color(0x7ec0ee);
const colorDusk = new THREE.Color(0xf28b50);
const colorNight = new THREE.Color(0x090e1c);
const blendedSky = new THREE.Color();

function stepDayNight(dt) {
  dayPhase = (dayPhase + dt / 240) % 1;
  const sunAngle = dayPhase * Math.PI * 2;
  const sunElevation = Math.sin(sunAngle);
  const sunAzimuth = Math.cos(sunAngle);

  sunMesh.position.set(
    player.pos.x + sunAzimuth * 78,
    player.pos.y + sunElevation * 78,
    player.pos.z + 24
  );
  moonMesh.position.set(
    player.pos.x - sunAzimuth * 78,
    player.pos.y - sunElevation * 78,
    player.pos.z - 24
  );

  sunLight.position.set(sunAzimuth * 52, Math.max(8, sunElevation * 62), 24);

  if (sunElevation > 0.25) {
    blendedSky.copy(colorDay);
    sunLight.intensity = 1.15;
    ambientLight.intensity = 0.6;
  } else if (sunElevation > -0.22) {
    const t = (sunElevation + 0.22) / 0.47;
    blendedSky.copy(colorNight).lerp(colorDusk, Math.min(1, t * 1.45));
    if (t > 0.5) blendedSky.lerp(colorDay, (t - 0.5) * 2);
    sunLight.intensity = 0.22 + t * 0.93;
    ambientLight.intensity = 0.24 + t * 0.36;
  } else {
    blendedSky.copy(colorNight);
    sunLight.intensity = 0.18;
    ambientLight.intensity = 0.22;
  }

  scene.background.copy(blendedSky);
  scene.fog.color.copy(blendedSky);

  const clockFraction = (dayPhase + 0.25) % 1;
  const hours = Math.floor(clockFraction * 24);
  const minutes = Math.floor((clockFraction * 24 - hours) * 60);
  timeDisplayEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function stepPlayer(dt) {
  const keyForward = (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
                     (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0);
  const keyStrafe = (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
                    (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0);

  let forward = keyForward - joystickVector.y;
  let strafe = keyStrafe + joystickVector.x;

  const inputLen = Math.hypot(forward, strafe);
  if (inputLen > 1) {
    forward /= inputLen;
    strafe /= inputLen;
  }

  const moveSpeed = 6.2;
  const sinYaw = Math.sin(player.yaw);
  const cosYaw = Math.cos(player.yaw);

  const vx = (-sinYaw * forward + cosYaw * strafe) * moveSpeed;
  const vz = (-cosYaw * forward - sinYaw * strafe) * moveSpeed;

  const wantsJump = pressedKeys.has('Space') || jumpHeld;
  const submerged = getBlock(player.pos.x, player.pos.y + 0.45, player.pos.z) === BLOCK_TYPES.WATER;

  if (submerged) {
    player.vel.y = wantsJump ? 4.4 : Math.max(-2.6, player.vel.y - 11 * dt);
  } else {
    player.vel.y -= 24 * dt;
    if (wantsJump && player.onGround) {
      player.vel.y = 8.4;
      player.onGround = false;
    }
  }

  // Axis-by-axis collision resolution to prevent getting stuck or falling through ground
  const candidate = player.pos.clone();

  candidate.x += vx * dt;
  if (!hasCollisionAt(candidate)) {
    player.pos.x = candidate.x;
  } else {
    candidate.x = player.pos.x;
  }

  candidate.z += vz * dt;
  if (!hasCollisionAt(candidate)) {
    player.pos.z = candidate.z;
  } else {
    candidate.z = player.pos.z;
  }

  candidate.y += player.vel.y * dt;
  if (!hasCollisionAt(candidate)) {
    player.pos.y = candidate.y;
    player.onGround = false;
  } else {
    if (player.vel.y < 0) {
      player.onGround = true;
    }
    player.vel.y = 0;
  }

  // Ground safety snap if terrain loads underneath while falling
  if (player.pos.y < 1) {
    const safeY = getSurfaceHeight(Math.floor(player.pos.x), Math.floor(player.pos.z)) + 2;
    player.pos.y = Math.max(2, safeY);
    player.vel.y = 0;
    player.onGround = true;
  }

  camera.position.set(player.pos.x, player.pos.y + player.eyeHeight, player.pos.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  coordsEl.textContent = `XYZ: ${Math.floor(player.pos.x)}, ${Math.floor(player.pos.y)}, ${Math.floor(player.pos.z)}`;
}

function renderLoop(now) {
  requestAnimationFrame(renderLoop);

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (gameActive) {
    stepPlayer(dt);
    stepDayNight(dt);

    const hit = castVoxelRay();
    if (hit) {
      targetOutline.visible = true;
      targetOutline.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    } else {
      targetOutline.visible = false;
    }

    if (now - lastChunkScanTime > 350) {
      syncChunksAround(player.pos.x, player.pos.z);
      lastChunkScanTime = now;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2));
});

requestAnimationFrame(renderLoop);
