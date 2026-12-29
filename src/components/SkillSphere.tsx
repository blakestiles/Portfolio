import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/motion';
import { skillGroups } from '@/data/skills';
import { project as throughCamera } from '@/scene/math';
import { dive, orbitView, ringPoint, SYSTEM, type Vec } from '@/scene/orbit';

const TAU = Math.PI * 2;
const IDLE_MS = 5000;
const REST = { yaw: 0.2, pitch: 0.62 };
/** rings turn at different speeds, neighbours in opposite directions */
const SPEED = [0.09, -0.11, 0.15, -0.07, 0.2, 0.055];

const bodies = skillGroups.flatMap((g, group) => g.skills.map((label, i) => ({ label, group, start: (i / g.skills.length) * TAU + group * 0.9 })));
/** where a label can stand: which side of its dot, and how many rows away */
interface Spot { side: number; rows: number }
const SPOTS: Spot[] = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10, 12, -12].flatMap(rows => [{ side: 1, rows }, { side: -1, rows }]);
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Labels for the orbiting skills, laid over the blocks with the same camera and drawn by the
 * scene in the same frame. Without the scene they run on their own and draw the rings too.
 * A picture of the list beside it, so it is hidden from assistive tech. Drag to turn.
 */
const SkillSphere = ({ active }: { active: number | null }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion();
  const focus = useRef<(group: number | null) => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let speedX = 0, speedY = 0, time = 0, frame = 0, last = 0, awakeUntil = 0, visible = false, width = 0, height = 0;
    let group: number | null = null, aim: typeof REST | null = null;
    let drag: { id: number; x: number; y: number } | null = null;
    const lit = skillGroups.map(() => 1), widths = new Map<string, number>(), spots = new Map<string, Spot>();

    // writing a label takes long, moving a picture of it does not
    const tags = new Map<string, HTMLCanvasElement>();
    const tagOf = (label: string, letters: number, w: number, h: number, dpr: number) => {
      const key = `${label}|${letters}|${dpr}`;
      let tag = tags.get(key);
      if (!tag) {
        tag = document.createElement('canvas');
        tag.width = Math.ceil(w * dpr);
        tag.height = Math.ceil(h * dpr);
        const pen = tag.getContext('2d')!;
        pen.scale(dpr, dpr);
        pen.fillStyle = '#0c1119d1';
        pen.beginPath();
        pen.roundRect(0, 0, w, h, h / 2);
        pen.fill();
        pen.font = `500 ${letters}px Geist, sans-serif`;
        pen.textBaseline = 'middle';
        pen.fillStyle = '#eef1f6';
        pen.fillText(label, 7, h / 2 + 1);
        tags.set(key, tag);
      }
      return tag;
    };

    const paint = () => {
      const dpr = canvas.width / width, box = canvas.getBoundingClientRect();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const scene = document.querySelector('.scene')!, sceneWidth = scene.clientWidth, sceneHeight = scene.clientHeight;
      const { camera } = orbitView, scale = Math.min(width, height) / 2.15;
      const cosY = Math.cos(orbitView.yaw), sinY = Math.sin(orbitView.yaw), cosP = Math.cos(orbitView.pitch), sinP = Math.sin(orbitView.pitch);
      const project = ([x, y, z]: Vec) => {
        const x1 = x * cosY + z * sinY, z1 = z * cosY - x * sinY;
        const y1 = y * cosP - z1 * sinP, z2 = z1 * cosP + y * sinP;
        if (camera) {
          // the blocks are on screen, so stand exactly where they do
          const at = throughCamera(camera, [x1 * SYSTEM, y1 * SYSTEM, z2 * SYSTEM]);
          return { x: (at.x * 0.5 + 0.5) * sceneWidth - box.left, y: (0.5 - at.y * 0.5) * sceneHeight - box.top, z: z2, k: at.w > 0.5 ? Math.min(12 / at.w, 1.6) : 0 };
        }
        const k = 3.2 / (3.2 - z2);
        return { x: width / 2 + x1 * scale * k * 0.8, y: height / 2 - y1 * scale * k * 0.8, z: z2, k };
      };
      const small = width < 600;

      const drawn = !!camera;
      skillGroups.forEach((g, i) => {
        // the blocks draw the rings; a line marks the chosen one, or all of them when there are no blocks
        const strength = group === i ? 0.9 : drawn ? 0 : 0.35 * lit[i];
        if (!strength) return;
        ctx.globalAlpha = strength;
        ctx.strokeStyle = g.color;
        ctx.lineWidth = group === i ? 1.6 : 1;
        ctx.beginPath();
        for (let s = 0; s <= 90; s++) {
          const p = project(ringPoint(i, (s / 90) * TAU));
          if (p.k) ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });

      const size = small ? 12 : 14;
      ctx.textBaseline = 'middle';
      const points = bodies.map(b => ({ b, p: project(ringPoint(b.group, b.start + time * SPEED[b.group])) }));
      points.sort((m, n) => m.p.z - n.p.z);
      const widthOf = (label: string) => {
        if (!widths.has(label)) {
          ctx.font = '500 100px Geist, sans-serif';
          widths.set(label, ctx.measureText(label).width / 100);
        }
        return widths.get(label)!;
      };
      // every skill of the chosen group, or of all of them, has its label: beside its dot, or in the nearest free row above or below.
      // one that has a place keeps it for as long as it is free, so that labels do not hop about
      const kept = new Map<string, { x: number; y: number; w: number }>(), row = size + 11;
      // on a phone the title stands over the top of the rings
      const top = small ? Math.max(0, canvas.parentElement!.querySelector('h2')!.getBoundingClientRect().bottom - box.top) : 0;
      [...points].reverse().forEach(({ b, p }) => {
        if (!p.k || (group !== null && group !== b.group)) return;
        const w = widthOf(b.label) * size + 14, gap = 12 * p.k, before = spots.get(b.label);
        const free = ({ side, rows }: Spot) => {
          const x = clamp(side < 0 ? p.x - gap - w : p.x + gap, 4, width - w - 4), y = clamp(p.y + rows * row, top + row / 2 + 2, height - row / 2 - 2);
          for (const k of kept.values()) if (x < k.x + k.w + 4 && k.x < x + w + 4 && Math.abs(y - k.y) < row) return false;
          kept.set(b.label, { x, y, w });
          spots.set(b.label, { side, rows });
          return true;
        };
        if (!before || !free(before)) SPOTS.some(free);
      });
      points.forEach(({ b, p }) => {
        if (!p.k) return;
        const r = (small ? 4.5 : 6.5) * p.k, label = kept.get(b.label);
        ctx.globalAlpha = lit[b.group];
        ctx.fillStyle = ctx.strokeStyle = skillGroups[b.group].color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
        if (!label) return;
        const h = size + 9, tag = tagOf(b.label, size, label.w, h, dpr);
        if (Math.abs(label.y - p.y) > row / 2) {
          // a thread to a label that had to move
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(clamp(p.x, label.x + 8, label.x + label.w - 8), label.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // on whole pixels, or the letters would go soft
        ctx.drawImage(tag, Math.round(label.x * dpr) / dpr, Math.round((label.y - h / 2) * dpr) / dpr, tag.width / dpr, tag.height / dpr);
      });
      ctx.globalAlpha = 1;
    };

    const sceneRuns = () => document.documentElement.dataset.scene === 'on';
    const step = (now: number) => {
      const dt = clamp(now - last, 0, 50) / 1000;
      last = now;
      const energy = clamp((awakeUntil - now) / 1500, 0, 1);
      let busy = energy > 0;
      time += dt * energy * (group !== null ? 0.35 : 1);
      if (!drag) {
        orbitView.yaw += speedX * dt;
        orbitView.pitch = clamp(orbitView.pitch + speedY * dt, -1.3, 1.3);
        speedX *= Math.exp(-dt * 2.5);
        speedY *= Math.exp(-dt * 2.5);
        if (aim) {
          const k = 1 - Math.exp(-dt * 4);
          orbitView.pitch += (aim.pitch - orbitView.pitch) * k;
          orbitView.yaw += (aim.yaw - orbitView.yaw) * k;
        }
      }
      lit.forEach((v, i) => {
        const goal = group === null || group === i ? 1 : 0.2;
        lit[i] = v + (goal - v) * (1 - Math.exp(-dt * 8));
        busy ||= Math.abs(goal - v) > 0.01;
      });
      paint();
      return busy;
    };
    const tick = (now: number) => {
      frame = step(now) && !sceneRuns() && visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    // the scene calls this in the frame it draws the rings, with how clear of mist they are
    const follow = (now: number, shown: number) => {
      if (Number(canvas.style.opacity) !== shown) canvas.style.opacity = String(shown);
      if (shown && visible) step(now);
    };
    if (!calm) orbitView.labels = follow;
    const wake = () => {
      if (calm) {
        skillGroups.forEach((_, i) => { lit[i] = group === null || group === i ? 1 : 0.2; });
        if (width) paint();
        return;
      }
      awakeUntil = performance.now() + IDLE_MS;
      if (sceneRuns()) {
        // nothing to label until the scene has drawn the rings
        if (!orbitView.camera) canvas.style.opacity = '0';
        dive.wake();
        return;
      }
      canvas.style.opacity = '';
      if (frame || !visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    focus.current = nextGroup => {
      // open the rings toward the reader while a group is being looked at
      if (nextGroup !== group) aim = { yaw: orbitView.yaw, pitch: nextGroup === null ? REST.pitch : 1.05 };
      group = nextGroup;
      orbitView.ring = nextGroup ?? -1;
      wake();
    };

    const onDown = (e: PointerEvent) => {
      if (calm || e.button) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      aim = null;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      orbitView.yaw += dx * 0.006;
      orbitView.pitch = clamp(orbitView.pitch + dy * 0.006, -1.3, 1.3);
      speedX = dx * 0.2;
      speedY = dy * 0.2;
      drag = { id: drag.id, x: e.clientX, y: e.clientY };
      wake();
    };
    const onUp = () => { drag = null; };

    const sizes = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      paint();
    });
    sizes.observe(canvas);
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    onScreen.observe(canvas);
    // the ring lines come and go with the blocks
    const scene = new MutationObserver(wake);
    scene.observe(document.documentElement, { attributeFilter: ['data-scene'] });
    document.fonts.ready.then(() => {
      widths.clear();
      tags.clear();
      if (width) paint();
    });
    window.addEventListener('scroll', wake, { passive: true });
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    return () => {
      cancelAnimationFrame(frame);
      if (orbitView.labels === follow) orbitView.labels = null;
      sizes.disconnect();
      onScreen.disconnect();
      scene.disconnect();
      window.removeEventListener('scroll', wake);
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, [calm]);

  useEffect(() => focus.current(active), [active, calm]);

  return <canvas ref={ref} className="skill-sphere" aria-hidden="true" />;
};

export default SkillSphere;
