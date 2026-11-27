/* ═══════════════════════════════════════════════════════════════════════════
   Calendário Olímpico — wordmark.js
   Vector Wordmark: a gradient wordmark whose glyph fill switches to a dotted
   vector outline inside a disc around the cursor, framed by a drifting
   three-handle rig with coordinate readouts.

   Vanilla WebGL port of the Originkit "Vector Wordmark" effect:
   - bakes a two-channel atlas at runtime (solid fill in red, dashed stroke
     outline in green) so any word and typeface works;
   - one fullscreen fragment shader crossfades a blurred fill into the sharp
     outline on a cubed smoothstep falloff from the pointer;
   - three handle squares snap to the 2nd–4th nearest cells of a lattice
     around the cursor, with dashed connectors drawn in-shader;
   - a fake pointer sweeps across the wordmark until a real pointermove
     arrives, so the band stays alive on first load;
   - degrades to a styled static wordmark when WebGL is unavailable.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    const VERT = `
        attribute vec2 aPos;
        void main() {
            gl_Position = vec4(aPos, 0.0, 1.0);
        }
    `;

    const FRAG = `
        precision highp float;

        uniform sampler2D uAtlas;
        uniform vec2 uRes;
        uniform vec2 uPointer;
        uniform float uReach;
        uniform vec3 uText;
        uniform vec3 uShade;
        uniform vec3 uAccent;
        uniform vec2 uH0;
        uniform vec2 uH1;
        uniform vec2 uH2;
        uniform float uHandleHalf;

        float sdBox(vec2 p, vec2 b) {
            vec2 d = abs(p) - b;
            return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
        }

        float segDist(vec2 p, vec2 a, vec2 b) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
            return length(pa - ba * h);
        }

        float dashedLine(vec2 p, vec2 a, vec2 b) {
            float d = segDist(p, a, b);
            float dash = step(0.45, fract(length(p - a) / 10.0));
            return (1.0 - smoothstep(0.4, 1.4, d)) * dash;
        }

        float handleBox(vec2 p, vec2 c, float halfSize) {
            float d = sdBox(p - c, vec2(halfSize));
            return 1.0 - smoothstep(0.5, 1.5, abs(d));
        }

        float fillAt(vec2 uv, float blur) {
            if (blur < 0.4) return texture2D(uAtlas, uv).r;
            float sum = 0.0;
            for (int i = -1; i <= 1; i++) {
                for (int j = -1; j <= 1; j++) {
                    vec2 off = vec2(float(i), float(j)) * blur / uRes;
                    sum += texture2D(uAtlas, uv + off).r;
                }
            }
            return sum / 9.0;
        }

        void main() {
            vec2 frag = gl_FragCoord.xy;
            vec2 uv = frag / uRes;
            vec2 texUv = vec2(uv.x, 1.0 - uv.y);
            float y = 1.0 - uv.y; /* 0 at top, 1 at bottom */

            float blur = 16.0 * smoothstep(0.62, 1.0, y);
            float fill = fillAt(texUv, blur);
            float outline = texture2D(uAtlas, texUv).g;

            float dist = length(frag - uPointer);
            float reveal = pow(clamp(1.0 - dist / uReach, 0.0, 1.0), 3.0);

            vec3 grad = mix(uShade, uText, clamp(1.0 - y, 0.0, 1.0));
            float alpha = mix(fill, outline, reveal);

            float foot = smoothstep(0.68, 1.0, y);
            alpha *= mix(1.0, pow(clamp(1.0 - y, 0.0, 1.0), 0.7) * 0.92, foot);

            float rig = 0.0;
            rig += handleBox(frag, uH0, uHandleHalf);
            rig += handleBox(frag, uH1, uHandleHalf);
            rig += handleBox(frag, uH2, uHandleHalf);
            rig += dashedLine(frag, uPointer, uH0);
            rig += dashedLine(frag, uPointer, uH1);
            rig += dashedLine(frag, uPointer, uH2);
            rig = clamp(rig, 0.0, 1.0);

            float ring = 1.0 - smoothstep(0.0, 1.6, abs(dist - uReach));

            vec3 color = mix(grad, uAccent, rig);
            float outAlpha = max(alpha, rig * 0.9);
            color = mix(color, uAccent, ring * 0.10);
            outAlpha = max(outAlpha, ring * 0.10);

            gl_FragColor = vec4(color, outAlpha);
        }
    `;

    function toRgb(value, fallback) {
        const str = String(value || '').trim() || fallback;
        if (!str) return [1, 1, 1];
        if (str.charAt(0) === '#') {
            let hex = str.slice(1);
            if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
            const n = parseInt(hex.slice(0, 6), 16);
            if (Number.isNaN(n)) return [1, 1, 1];
            return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
        }
        const rgb = str.match(/rgba?\(([^)]+)\)/);
        if (rgb) {
            const parts = rgb[1].split(',').map((p) => parseFloat(p));
            return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
        }
        return [1, 1, 1];
    }

    function readVar(name, fallback, element) {
        const value = getComputedStyle(element || document.documentElement).getPropertyValue(name).trim();
        return value || fallback;
    }

    function compile(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.warn('[wordmark] shader error:', gl.getShaderInfoLog(shader));
            return null;
        }
        return shader;
    }

    function initWordmark(root) {
        const canvas = root.querySelector('canvas');
        if (!canvas) return;

        const gl = canvas.getContext('webgl', {
            antialias: true,
            alpha: true,
            premultipliedAlpha: false,
            preserveDrawingBuffer: true
        });
        if (!gl) return;

        const text = root.getAttribute('data-text') || 'Calendário Olímpico';
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const vertexShader = compile(gl, gl.VERTEX_SHADER, VERT);
        const fragmentShader = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        if (!vertexShader || !fragmentShader) return;

        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
        );

        const aPos = gl.getAttribLocation(program, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        const uniforms = {};
        ['uAtlas', 'uRes', 'uPointer', 'uReach', 'uText', 'uShade', 'uAccent', 'uH0', 'uH1', 'uH2', 'uHandleHalf']
            .forEach((name) => { uniforms[name] = gl.getUniformLocation(program, name); });

        // ─── Two-channel atlas (R = solid fill, G = dotted outline) ──────────
        const atlas = document.createElement('canvas');
        const actx = atlas.getContext('2d');
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

        let dpr = 1;
        let W = 1;
        let H = 1;
        let cssW = 1;
        let cssH = 1;

        function bakeAtlas() {
            if (!W || !H) return;
            atlas.width = W;
            atlas.height = H;
            actx.clearRect(0, 0, W, H);

            const family = getComputedStyle(document.documentElement)
                .getPropertyValue('--font-display').trim() || 'Fraunces, Georgia, serif';

            let size = H * 0.62;
            actx.textAlign = 'center';
            actx.textBaseline = 'middle';
            actx.font = '900 ' + size + 'px ' + family;

            const measured = actx.measureText(text).width || 1;
            const maxWidth = W * 0.9;
            if (measured > maxWidth) {
                size *= maxWidth / measured;
                actx.font = '900 ' + size + 'px ' + family;
            }

            const cx = W / 2;
            const cy = H * 0.52;

            actx.fillStyle = '#ff0000';
            actx.fillText(text, cx, cy);

            actx.lineCap = 'round';
            actx.lineJoin = 'round';
            actx.setLineDash([Math.max(1.2, size * 0.012), Math.max(4, size * 0.03)]);
            actx.lineWidth = Math.max(1.4, size * 0.009);
            actx.strokeStyle = '#00ff00';
            actx.strokeText(text, cx, cy);
            actx.setLineDash([]);

            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
        }

        function resize() {
            const rect = canvas.getBoundingClientRect();
            cssW = Math.max(1, rect.width);
            cssH = Math.max(1, rect.height);
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = Math.round(cssW * dpr);
            H = Math.round(cssH * dpr);
            canvas.width = W;
            canvas.height = H;
            gl.viewport(0, 0, W, H);
            bakeAtlas();
        }

        // ─── Colors driven by CSS custom properties ──────────────────────────
        const colors = { text: [1, 1, 1], shade: [0.5, 0.5, 0.5], accent: [1, 0.5, 0.3] };

        function refreshColors() {
            colors.text = toRgb(readVar('--wm-text', '#F2ECE0', root), '#F2ECE0');
            colors.shade = toRgb(readVar('--wm-shade', '#5C7186', root), '#5C7186');
            colors.accent = toRgb(readVar('--wm-accent', '#FF7A55', root), '#FF7A55');
        }
        refreshColors();

        // ─── Pointer state (CSS pixels) ──────────────────────────────────────
        const pointer = { x: cssW / 2, y: cssH / 2 };
        const target = { x: cssW / 2, y: cssH / 2 };
        let hasPointer = false;

        canvas.addEventListener('pointermove', (event) => {
            const rect = canvas.getBoundingClientRect();
            target.x = event.clientX - rect.left;
            target.y = event.clientY - rect.top;
            hasPointer = true;
        }, { passive: true });

        canvas.addEventListener('pointerleave', () => { hasPointer = false; });

        const readoutX = root.querySelector('[data-wordmark-x]');
        const readoutY = root.querySelector('[data-wordmark-y]');

        let frameId = 0;
        let last = performance.now();
        let running = false;

        function draw(now) {
            if (!running) return;
            frameId = requestAnimationFrame(draw);

            const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
            last = now;
            const t = now / 1000;

            // Idle sweep keeps the effect alive until the first real pointermove.
            if (!hasPointer && !reduce) {
                target.x = ((t * 0.07) % 1) * cssW;
                target.y = cssH * (0.48 + Math.sin(t * 0.6) * 0.12);
            }

            const k = reduce ? 1 : 1 - Math.exp(-dt * 11);
            pointer.x += (target.x - pointer.x) * k;
            pointer.y += (target.y - pointer.y) * k;

            const px = pointer.x * dpr;
            const py = H - pointer.y * dpr;
            const reach = Math.max(150, Math.min(cssW * 0.24, 340)) * dpr;

            // Lattice: frame the pointer with the 2nd–4th nearest cell centres.
            const cell = Math.max(96, cssH * 0.3);
            const ci = Math.floor(pointer.x / cell);
            const cj = Math.floor(pointer.y / cell);
            const candidates = [];

            for (let i = -2; i <= 2; i++) {
                for (let j = -2; j <= 2; j++) {
                    const hx = (ci + i + 0.5) * cell;
                    const hy = (cj + j + 0.5) * cell;
                    candidates.push({
                        x: hx,
                        y: hy,
                        d: Math.hypot(hx - pointer.x, hy - pointer.y)
                    });
                }
            }

            candidates.sort((a, b) => a.d - b.d);
            const picks = candidates.slice(1, 4);
            const half = 11 * dpr;
            const handles = [];

            picks.forEach((pick, index) => {
                const drift = reduce ? 0 : cell * 0.16;
                const hx = Math.min(cssW - 16, Math.max(16, pick.x + Math.sin(t * 0.9 + index * 2.1) * drift));
                const hy = Math.min(cssH - 16, Math.max(16, pick.y + Math.cos(t * 1.1 + index * 1.7) * drift));
                handles.push([hx * dpr, H - hy * dpr]);
            });

            while (handles.length < 3) handles.push([px, py]);

            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            gl.uniform2f(uniforms.uRes, W, H);
            gl.uniform2f(uniforms.uPointer, px, py);
            gl.uniform1f(uniforms.uReach, reach);
            gl.uniform1f(uniforms.uHandleHalf, half);
            gl.uniform3fv(uniforms.uText, colors.text);
            gl.uniform3fv(uniforms.uShade, colors.shade);
            gl.uniform3fv(uniforms.uAccent, colors.accent);
            gl.uniform2fv(uniforms.uH0, handles[0]);
            gl.uniform2fv(uniforms.uH1, handles[1]);
            gl.uniform2fv(uniforms.uH2, handles[2]);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.uniform1i(uniforms.uAtlas, 0);

            gl.drawArrays(gl.TRIANGLES, 0, 6);

            if (readoutX) {
                readoutX.textContent = 'x ' + String(Math.max(0, Math.round(pointer.x))).padStart(4, '0');
            }
            if (readoutY) {
                readoutY.textContent = 'y ' + String(Math.max(0, Math.round(pointer.y))).padStart(4, '0');
            }
        }

        function start() {
            if (running) return;
            running = true;
            last = performance.now();
            // Paint the first frame synchronously so the band is never blank
            // while rAF is throttled (background tab, reduced motion, etc.).
            draw(last);
        }

        function stop() {
            running = false;
            cancelAnimationFrame(frameId);
        }

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(resize).catch(() => {});
        }

        window.addEventListener('co:theme-changed', refreshColors);

        resize();
        root.classList.add('is-live');
        start();

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop();
            else start();
        });

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) start();
                    else stop();
                });
            }, { rootMargin: '120px' });
            observer.observe(root);
        }
    }

    function boot() {
        document.querySelectorAll('[data-wordmark]').forEach(initWordmark);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
