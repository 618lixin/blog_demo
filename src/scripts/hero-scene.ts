/**
 * 月之暗面 · 实时有序抖动（ordered dithering）场景
 * 纯黑底 + 单色灰阶 + Bayer 4x4 抖动，低分辨率渲染后像素化放大。
 */

const BAYER4 = new Float32Array(
  [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16),
);

const PALETTE: [number, number, number][] = [
  [0, 0, 0],
  [34, 34, 34],
  [72, 72, 72],
  [118, 118, 118],
  [172, 172, 172],
  [255, 255, 255],
];
const LEVELS = PALETTE.length;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(x: number, y: number, seed: number): number {
  let h =
    (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise(x * f, y * f, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Star = { x: number; y: number; b: number; ph: number; sp: number; big: boolean };

export function initHeroScene(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;

  let W = 0;
  let H = 0;
  let img: ImageData | null = null;
  let field = new Float32Array(0);
  let stars: Star[] = [];

  let raf = 0;
  let lastDraw = 0;
  let startedAt = performance.now();
  let onScreen = true;

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    const targetPx = cssW < 640 ? 3 : 4.6;
    W = clamp(Math.ceil(cssW / targetPx), 120, 340);
    const actualPx = cssW / W;
    H = Math.max(80, Math.ceil(cssH / actualPx));

    canvas.width = W;
    canvas.height = H;
    img = ctx!.createImageData(W, H);
    field = new Float32Array(W * H);

    const rand = mulberry32(20261219);
    const count = Math.round((W * H) / 480);
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.floor(rand() * W),
        y: Math.floor(rand() * H),
        b: 0.35 + rand() * 0.65,
        ph: rand() * Math.PI * 2,
        sp: 0.6 + rand() * 2.2,
        big: rand() > 0.86,
      });
    }

    if (reduced) render(4.2);
  }

  function render(t: number): void {
    if (!img || W === 0) return;
    const data = img.data;

    // smooth parallax
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    const R = Math.min(H * 0.3, W * 0.34);
    const cx = W * 0.52 + mouse.x * R * 0.07;
    const cy = H * 0.46 + mouse.y * R * 0.05;
    const sweep = t * 0.55;
    const moonOffX = Math.sin(t * 0.17) * R * 0.03;
    const moonOffY = Math.cos(t * 0.13) * R * 0.02;
    const moonR = R * 0.17;
    const mcx = cx + moonOffX;
    const mcy = cy + moonOffY;
    const invR = 1 / R;

    // Bayer quantizer precompute for 4 rows
    // ---------- Pass 1: 场景亮度场 ----------
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const u = (x - cx) * invR;
        const v = (y - cy) * invR;
        const r = Math.hypot(u, v);
        let val = 0;

        // --- 环外星云 / 碎屑 ---
        if (r > 1.06) {
          const wx = u * 1.9 + 3.1;
          const wy = v * 1.9 + 1.7;
          const warp = fbm(wx * 0.7 + t * 0.022, wy * 0.7 - t * 0.016, 11, 3);
          const n = fbm(wx * 1.4 + warp * 1.5, wy * 1.4 + warp * 0.9 + t * 0.012, 23, 4);
          const cloud = clamp((n - 0.43) * 2.5, 0, 1);
          const grow = smoothstep(1.06, 1.9, r);
          const halo = Math.exp(-Math.pow((r - 1.05) / 0.24, 2)) * 0.42;
          val = cloud * (0.08 + 0.5 * grow) + halo * (0.65 + 0.35 * cloud);

          // 稀疏像素尘埃
          const speck = vnoise(x * 0.42 + t * 0.015, y * 0.42, 77);
          if (speck > 0.892) val = Math.max(val, 0.5 + (speck - 0.892) * 3);
        }

        // --- 星环 ---
        if (r > 0.955 && r < 1.12) {
          const ang = Math.atan2(v, u);
          const lit = 0.42 + 0.58 * (0.5 - 0.5 * Math.cos(ang)); // 左侧受光
          const ringMask = smoothstep(0.965, 0.995, r) * (1 - smoothstep(1.07, 1.115, r));
          const rn = fbm(ang * 2.4 + 5.3, r * 3.2 + t * 0.03, 31, 3);
          let ring = 0.34 + 0.34 * rn + 0.16 * lit;
          // 内缘高光
          const rim = smoothstep(0.99, 1.005, r) * (1 - smoothstep(1.005, 1.045, r));
          ring += rim * 0.5 * lit;
          // 外缘细线
          const outerLine = smoothstep(1.06, 1.072, r) * (1 - smoothstep(1.072, 1.09, r));
          ring += outerLine * 0.28;
          // 雷达扫描
          const dAng = ang - sweep;
          const sw = Math.pow(Math.max(0, Math.cos(dAng)), 16);
          ring += sw * 0.55;
          // 径向暗纹
          ring *= 0.72 + 0.28 * Math.sin(r * 58 + t * 0.6) ** 2;
          val = Math.max(val, ring * ringMask);
        }

        // --- 环内：黑域 + 细轨道线 ---
        if (r < 0.965) {
          const track = Math.exp(-Math.pow((r - 0.56) / 0.008, 2));
          const lit = 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(Math.atan2(v, u)));
          val = Math.max(val, track * 0.34 * lit);
        }

        // --- 月球 ---
        const du = (x - mcx) / moonR;
        const dv = (y - mcy) / moonR;
        const md2 = du * du + dv * dv;
        if (md2 < 1) {
          const mz = Math.sqrt(1 - md2);
          // 光从左上方来
          let diff = du * -0.62 + dv * -0.48 + mz * 0.62;
          diff = Math.max(0, diff);
          const surf = fbm(du * 2.6 + 7.3 + t * 0.04, dv * 2.6 + 3.1, 41, 3);
          const crater = Math.pow(surf, 1.7);
          let m = diff * 0.56 + crater * diff * 0.62 + 0.07;
          const rimGlow = Math.pow(1 - mz, 2.6) * Math.max(0, du * -0.72 + dv * -0.56);
          m += rimGlow * 0.5;
          val = Math.max(val, clamp(m, 0, 1));
        } else if (md2 < 1.5) {
          const md = Math.sqrt(md2);
          const halo = (1 - (md - 1) / 0.225) * (0.3 + 0.08 * Math.sin(t * 1.4));
          val = Math.max(val, Math.max(0, halo));
        }

        field[row + x] = val;
      }
    }

    // ---------- Pass 2: 星星 ----------
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const tw = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
      const b = s.b * (0.3 + 0.7 * tw);
      const idx = s.y * W + s.x;
      if (b > field[idx]) field[idx] = b;
      if (s.big && b > 0.72) {
        // 十字星芒
        const dim = b * 0.45;
        if (s.x > 0) field[idx - 1] = Math.max(field[idx - 1], dim);
        if (s.x < W - 1) field[idx + 1] = Math.max(field[idx + 1], dim);
        if (s.y > 0) field[idx - W] = Math.max(field[idx - W], dim);
        if (s.y < H - 1) field[idx + W] = Math.max(field[idx + W], dim);
      }
    }

    // ---------- Pass 3: 轨道卫星 + 尾迹 ----------
    const satTheta = t * 0.32 + 1.1;
    const satR = R * 0.56;
    for (let k = 0; k < 7; k++) {
      const th = satTheta - k * 0.055;
      const px = Math.round(cx + Math.cos(th) * satR);
      const py = Math.round(cy + Math.sin(th) * satR);
      if (px >= 0 && px < W && py >= 0 && py < H) {
        const b = k === 0 ? 1 : 0.72 * Math.pow(0.62, k);
        const idx = py * W + px;
        if (b > field[idx]) field[idx] = b;
      }
    }

    // ---------- Pass 4: 流星（每 6.5 秒一颗） ----------
    const cycle = 6.5;
    const local = t % cycle;
    if (local < 0.75) {
      const seed = Math.floor(t / cycle) + 101;
      const p = local / 0.75;
      const ease = 1 - Math.pow(1 - p, 2);
      const sx = W * (0.5 + hash2(seed, 1, 3) * 0.34);
      const sy = H * (0.06 + hash2(seed, 2, 3) * 0.2);
      const dirX = -0.9;
      const dirY = 0.42;
      const len = W * 0.26;
      const tail = W * 0.085;
      const headT = ease * len;
      const steps = Math.ceil(tail * 1.4);
      for (let k = 0; k < steps; k++) {
        const d = (k / steps) * tail;
        const px = Math.round(sx + dirX * (headT - d));
        const py = Math.round(sy + dirY * (headT - d));
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        const b = (1 - k / steps) * (1 - p * 0.35);
        const idx = py * W + px;
        if (b > field[idx]) field[idx] = b;
      }
      // 亮头
      const hx = Math.round(sx + dirX * headT);
      const hy = Math.round(sy + dirY * headT);
      if (hx >= 0 && hx < W && hy >= 0 && hy < H) {
        field[hy * W + hx] = 1;
      }
    }

    // ---------- Pass 5: 量化输出 ----------
    for (let y = 0; y < H; y++) {
      const brow = (y & 3) * 4;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const v = clamp(field[i], 0, 1);
        const th = BAYER4[brow + (x & 3)] - 0.5;
        let qi = Math.round(v * (LEVELS - 1) + th);
        qi = qi < 0 ? 0 : qi >= LEVELS ? LEVELS - 1 : qi;
        const c = PALETTE[qi];
        const o = i * 4;
        data[o] = c[0];
        data[o + 1] = c[1];
        data[o + 2] = c[2];
        data[o + 3] = 255;
      }
    }

    ctx!.putImageData(img, 0, 0);
  }

  function loop(now: number): void {
    raf = requestAnimationFrame(loop);
    if (!onScreen || document.hidden) return;
    const interval = 1000 / 14;
    if (now - lastDraw < interval) return;
    lastDraw = now;
    render((now - startedAt) / 1000);
  }

  function start(): void {
    if (raf) return;
    lastDraw = 0;
    raf = requestAnimationFrame(loop);
  }

  function stop(): void {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  // 鼠标视差（仅精确指针）
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true },
    );
  }

  // 视口可见性
  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  motionQuery.addEventListener('change', () => {
    reduced = motionQuery.matches;
    if (reduced) {
      stop();
      render(4.2);
    } else {
      startedAt = performance.now();
      start();
    }
  });

  const ro = new ResizeObserver(() => {
    resize();
  });
  ro.observe(canvas);

  resize();
  if (!reduced) start();
}
