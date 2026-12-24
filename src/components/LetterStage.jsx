import { useEffect, useRef } from 'react';
import { clamp, damp, easeOff, onFrame, reduced } from '../lib/motion.js';
import { whenNeeded } from '../lib/ready.js';
import { isLight } from '../lib/theme.js';

// The Blender-made "न". Drag to spin it, press to load it. `push` lets something else press it: (how hard, how much stays on).
export default function LetterStage({ push }) {
  const canvas = useRef(null);

  useEffect(() => {
    let dead = false;
    let cleanup = () => {};
    const el = canvas.current;
    const cancel = whenNeeded(el, () =>
      import('../gl/LetterScene.js').then(async ({ LetterScene }) => {
        if (dead) return;
        const s = new LetterScene(el);
        await s.load();
        if (dead) { s.dispose(); return; }
        const size = () => { s.resize(el.clientWidth, el.clientHeight); s.render(); };
        const ro = new ResizeObserver(size);
        ro.observe(el);
        let seen = true, down = false, lx = 0, ly = 0, vx = 0.35, vy = 0, ry = -0.5, rx = 0.12, want = 0, kick = 0, weight = 0;
        const io = new IntersectionObserver(([v]) => { seen = v.isIntersecting; });
        io.observe(el);
        const at = (e) => {
          const r = el.getBoundingClientRect();
          return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
        };
        const pd = (e) => {
          el.setPointerCapture(e.pointerId);
          down = true;
          [lx, ly] = [e.clientX, e.clientY];
          want = s.hit(...at(e)) ? 1 : 0.25;
        };
        const pm = (e) => {
          if (down) {
            vx = (e.clientX - lx) * 0.32;
            vy = (e.clientY - ly) * 0.2;
            [lx, ly] = [e.clientX, e.clientY];
          } else if (e.pointerType === 'mouse') want = s.hit(...at(e)) ? 0.4 : 0;
        };
        const pu = () => { down = false; want = 0; };
        if (push) push.current = (hard, stays) => { kick = hard; weight = Math.min(0.5, stays); s.poke(); vx += (Math.random() - 0.5) * hard; };
        el.addEventListener('pointerdown', pd);
        el.addEventListener('pointermove', pm);
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.addEventListener(n, pu));
        const ease = easeOff((q) => { s.q = q; size(); });
        const off = onFrame((t, dt) => {
          if (!seen) return;
          ease(dt);
          if (!reduced || down) {
            ry += vx * dt;
            rx = clamp(rx + vy * dt, -0.7, 0.7);
          }
          vx = damp(vx, down ? 0 : reduced ? 0 : Math.sin(t * 0.4) * 0.32, down ? 10 : 1.2, dt);
          vy = damp(vy, 0, down ? 10 : 3, dt);
          if (!down) {
            rx = damp(rx, 0.1, 0.8, dt);
            ry = damp(ry, Math.round(ry / (Math.PI * 2)) * Math.PI * 2 - 0.2, 0.35, dt);
          }
          s.mesh.rotation.set(rx, ry, 0);
          s.u.uTime.value = reduced ? 0 : t;
          s.u.uLight.value = isLight() ? 1 : 0;
          kick = damp(kick, 0, 5, dt);
          const load = Math.max(want, kick, weight);
          s.u.uLoad.value = damp(s.u.uLoad.value, load, load > 0.5 ? 9 : 7, dt);
          s.u.uTwist.value = damp(s.u.uTwist.value, clamp(vx * 0.25, -1.5, 1.5), 4, dt);
          s.render();
        });
        const show = (e) => el.classList.toggle('is-live', e?.type !== 'webglcontextlost'); // without 3D the typeset letter takes over
        el.addEventListener('webglcontextlost', show);
        el.addEventListener('webglcontextrestored', show);
        show();
        cleanup = () => {
          off();
          ro.disconnect();
          io.disconnect();
          el.removeEventListener('webglcontextlost', show);
          el.removeEventListener('webglcontextrestored', show);
          el.removeEventListener('pointerdown', pd);
          el.removeEventListener('pointermove', pm);
          ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.removeEventListener(n, pu));
          if (push) push.current = null;
          s.dispose();
        };
      }).catch(() => { /* no WebGL: the typeset letter behind the canvas stays */ }));
    return () => {
      dead = true;
      cancel();
      cleanup();
    };
  }, [push]);

  return (
    <div className="letter" role="img" aria-label="The Devanagari letter न in clear plastic, glowing with stress colours">
      <span aria-hidden="true">न</span>
      <canvas ref={canvas} data-cursor="Spin or press" />
    </div>
  );
}
