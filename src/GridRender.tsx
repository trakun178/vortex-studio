import { useEffect, useRef } from "react";

const CELL = 40; // размер клетки, как у прежнего .grid-bg
const BUCKET_CELLS = 4; // бакет = 4×4 клетки (160 px)
const TOTAL_MS = 2400; // сколько длится «рендер» всего фона
const FLASH_MS = 420; // сколько горит рамка у только что собранного куска
const LINE = "rgba(30, 45, 61, 0.4)";
const NEON = "57, 255, 110";

type Bucket = { x: number; y: number; at: number };

/**
 * Фон-сетка, который «рендерится» кусками от центра к краям,
 * как бакеты в 3D-рендере. После окончания остаётся статичная сетка.
 * Должен лежать первым ребёнком в контейнере с position: relative.
 */
export default function GridRender() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const parent = canvas.parentElement as HTMLElement;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const BS = CELL * BUCKET_CELLS;

    let raf = 0;
    let w = 0;
    let h = 0;
    let buckets: Bucket[] = [];
    let startTime = 0;
    let finished = reduce;

    const drawBucket = (b: Bucket) => {
      const bw = Math.min(BS, w - b.x);
      const bh = Math.min(BS, h - b.y);
      ctx.fillStyle = LINE;
      for (let x = b.x; x < b.x + bw; x += CELL) ctx.fillRect(x, b.y, 1, bh);
      for (let y = b.y; y < b.y + bh; y += CELL) ctx.fillRect(b.x, y, bw, 1);
    };

    const drawAll = () => {
      ctx.clearRect(0, 0, w, h);
      buckets.forEach(drawBucket);
    };

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(w / BS);
      const rows = Math.ceil(h / BS);
      const cx = (cols - 1) / 2;
      const cy = (rows - 1) / 2;
      const list: Bucket[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          list.push({ x: c * BS, y: r * BS, at: 0 });
        }
      }
      // порядок «рендера»: от центра к краям, с лёгким шумом, чтобы выглядело живее
      const key = (b: Bucket) => {
        const dx = b.x / BS - cx;
        const dy = b.y / BS - cy;
        return Math.hypot(dx, dy) + Math.random() * 0.9;
      };
      const keyed = list.map((b) => ({ b, k: key(b) })).sort((a, z) => a.k - z.k);
      keyed.forEach(({ b }, i) => {
        b.at = (i / Math.max(1, keyed.length - 1)) * (TOTAL_MS - FLASH_MS);
      });
      buckets = keyed.map(({ b }) => b);
    };

    const frame = (now: number) => {
      if (!startTime) startTime = now;
      const t = now - startTime;
      ctx.clearRect(0, 0, w, h);

      for (const b of buckets) {
        if (t < b.at) continue;
        drawBucket(b);
        const age = t - b.at;
        if (age < FLASH_MS) {
          const a = 1 - age / FLASH_MS;
          const bw = Math.min(BS, w - b.x);
          const bh = Math.min(BS, h - b.y);
          ctx.fillStyle = `rgba(${NEON}, ${0.07 * a})`;
          ctx.fillRect(b.x, b.y, bw, bh);
          ctx.strokeStyle = `rgba(${NEON}, ${0.85 * a})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(b.x + 0.5, b.y + 0.5, bw - 1, bh - 1);
        }
      }

      if (t >= TOTAL_MS) {
        finished = true;
        drawAll();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    build();
    if (finished) drawAll();
    else raf = requestAnimationFrame(frame);

    // при ресайзе пересобираем сетку уже без анимации
    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        cancelAnimationFrame(raf);
        build();
        finished = true;
        drawAll();
      }, 150);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 z-0 pointer-events-none"
    />
  );
}
