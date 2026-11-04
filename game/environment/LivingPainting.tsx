/**
 * `<LivingPainting>`: one of the world's paintings, brought to life on the GPU (Tyler, 2026-10-17:
 * "the whole screen should be animated, it shouldn't be blurry"). A single WebGL2 fragment shader
 * draws the painting itself and moves it: its water ripples and glints, its leaves sway (more in the
 * canopy than near the ground), warm sun rays drift across the whole screen and a few pollen motes
 * float upward. What moves where comes from the painting's motion mask (`mask_<name>.webp`, made by
 * `scripts/sprites/pack.py masks`: red is water, green is leaves, the guides' stages are cleared so
 * no guide ever floats). Past the painting's edge it continues as its mirror image, so the screen has
 * no empty or blurred margin whatever its shape.
 *
 * Motion off (reduced motion, calm mode) draws one still frame. Until the first frame is on screen,
 * and wherever WebGL2 is unavailable (and in tests), the `fallback` is shown instead. Purely
 * decorative (`aria-hidden`).
 */

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Where a painting is drawn, in CSS pixels of the box it fills. */
export interface PaintRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LivingPaintingProps {
  src: string;
  maskSrc: string;
  /** Where the painting sits inside this box, in CSS pixels; without it, it covers the box. */
  rect?: PaintRect | null;
  /**
   * How far the image file reaches past `rect` on each side, as a share of the rect's width (x) and
   * height (y): the world map's file is painted wider than the part its stations are placed on.
   */
  pad?: { x: number; y: number };
  /** Aspect (width / height) of the painting, for covering the box before the image has loaded. */
  aspect: number;
  still: boolean;
  calm?: boolean;
  fallback: ReactNode;
}

/** Ambient motion runs at 30 frames a second: every movement in it is slow, and a tablet's battery lasts. */
const FRAME_MS = 1000 / 30;
/**
 * Where WebGL has no GPU (a software rasteriser such as SwiftShader or llvmpipe draws every pixel on the
 * CPU), the painting still moves, but at a quarter of the resolution and 10 frames a second, so the page
 * stays responsive: at full size and 30 fps the main thread never idled there (Lighthouse performance 53,
 * total blocking time over 30 s). Devices with a GPU are unchanged.
 */
const SOFTWARE_FRAME_MS = 1000 / 10;
const SOFTWARE_SCALE = 0.25;
const SOFTWARE_RENDERER = /SwiftShader|llvmpipe|softpipe|software|Microsoft Basic Render/i;

/** Whether this WebGL context draws in software (no GPU): read from the renderer's name. */
export function isSoftwareRenderer(name: string): boolean {
  return SOFTWARE_RENDERER.test(name);
}

function rendererName(g: WebGL2RenderingContext): string {
  try {
    const info = g.getExtension("WEBGL_debug_renderer_info");
    return String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER) ?? "");
  } catch {
    return "";
  }
}
/** The phase a still frame is drawn at (a pleasant arrangement of rays and motes). */
const STILL_T = 14;
const NO_PAD = { x: 0, y: 0 };

export function coverRect(aspect: number, w: number, h: number): PaintRect {
  const width = Math.max(w, h * aspect);
  const height = width / aspect;
  return { left: (w - width) / 2, top: (h - height) / 2, width, height };
}

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPaint;
uniform sampler2D uMask;
uniform vec2 uView;   // canvas size, device pixels
uniform vec4 uRect;   // painting left, top, width, height, device pixels
uniform float uTime;
uniform float uCalm;
out vec4 outColor;

float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }

// Pollen motes on a grid in screen space, drifting upward with a little sideways wander.
float motes(vec2 px, float cell, float speed, float t) {
  vec2 q = px / cell;
  q.y += t * speed;
  q.x += sin(q.y * 0.7 + t * 0.3) * 0.3;
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.8) return 0.0;
  vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) * 0.6 + 0.2;
  float d = length(f - o);
  float twinkle = 0.55 + 0.45 * sin(t * 2.3 + h * 50.0);
  return (smoothstep(0.08, 0.0, d) + smoothstep(0.3, 0.0, d) * 0.25) * twinkle;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 uv = (px - uRect.xy) / uRect.zw;
  float t = uTime;
  vec2 m = texture(uMask, uv).rg;
  float aspect = uRect.z / uRect.w;
  vec2 p = uv * vec2(aspect, 1.0);

  // Water: two crossing ripples bend what is under them.
  vec2 ripple = vec2(
    sin(p.y * 70.0 + t * 1.6) + sin((p.x + p.y) * 41.0 - t * 1.1),
    cos(p.x * 63.0 - t * 1.3) + sin(p.y * 37.0 + t * 0.9)
  );
  vec2 offset = ripple * m.r * vec2(0.0009, 0.0009 * aspect);
  // Leaves: a slow sideways sway, travelling across the canopy like a breeze.
  float sway = sin(t * 1.1 + p.x * 7.0 + p.y * 3.0) * 0.65 + sin(t * 0.63 + p.x * 19.0) * 0.35;
  offset.x += sway * m.g * 0.0016;
  vec3 col = texture(uPaint, uv + offset).rgb;

  // Glints of sunlight on the water.
  float g = sin(p.x * 52.0 + t * 1.3) * sin(p.y * 71.0 - t * 1.0) + sin((p.x * 0.7 + p.y) * 39.0 + t * 0.8) * 0.6;
  col += vec3(1.0, 1.0, 0.92) * smoothstep(1.2, 1.55, g) * m.r * 0.32;

  // Sun rays from the top left, drifting slowly across the whole screen.
  vec2 s = px / uView.y;
  float across = s.x * 0.85 - s.y * 0.53;
  float rays = pow(0.5 + 0.5 * sin(across * 9.0 + t * 0.12 + sin(across * 2.7 + t * 0.07) * 2.0), 5.0);
  float reach = exp(-dot(s, vec2(0.53, 0.85)) * 1.25);
  vec3 sun = vec3(1.0, 0.9, 0.62) * rays * reach * (0.13 + 0.03 * sin(t * 0.5));
  col = 1.0 - (1.0 - col) * (1.0 - sun);

  // Pollen in two depths.
  float mo = motes(px, uView.y * 0.075, 0.22, t) * 0.5 + motes(px + 37.0, uView.y * 0.12, 0.14, t) * 0.38;
  col += vec3(1.0, 0.95, 0.72) * mo * (1.0 - uCalm * 0.7);

  outColor = vec4(col, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("no shader");
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
  return sh;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  return img.decode().then(() => img);
}

function texture(gl: WebGL2RenderingContext, unit: number, img: HTMLImageElement): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("no texture");
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

export function LivingPainting({ src, maskSrc, rect = null, pad = NO_PAD, aspect, still, calm = false, fallback }: LivingPaintingProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [live, setLive] = useState(false);
  // The latest placement and settings, read by the draw loop without restarting it.
  const state = useRef({ rect, pad, aspect, still, calm });
  state.current = { rect, pad, aspect, still, calm };
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    if (!gl) return;
    const g = gl;
    const software = isSoftwareRenderer(rendererName(g));
    const frameMs = software ? SOFTWARE_FRAME_MS : FRAME_MS;
    let disposed = false;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    let draw: (now: number) => void = () => {};
    const textures: WebGLTexture[] = [];

    const prog = g.createProgram();
    if (!prog) return;
    try {
      g.attachShader(prog, compile(g, g.VERTEX_SHADER, VERT));
      g.attachShader(prog, compile(g, g.FRAGMENT_SHADER, FRAG));
      g.linkProgram(prog);
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    } catch {
      return;
    }
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const aPos = g.getAttribLocation(prog, "aPos");
    g.enableVertexAttribArray(aPos);
    g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0);
    const u = (name: string) => g.getUniformLocation(prog, name);
    const uView = u("uView");
    const uRect = u("uRect");
    const uTime = u("uTime");
    const uCalm = u("uCalm");
    g.uniform1i(u("uPaint"), 0);
    g.uniform1i(u("uMask"), 1);

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (software ? SOFTWARE_SCALE : 1);
      const w = Math.max(1, Math.round(box.clientWidth * dpr));
      const h = Math.max(1, Math.round(box.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return dpr;
    };

    Promise.all([loadImage(src), loadImage(maskSrc)])
      .then(([paint, mask]) => {
        if (disposed) return;
        textures.push(texture(g, 0, paint), texture(g, 1, mask));
        draw = (now: number) => {
          const dpr = fit();
          const s = state.current;
          const c = s.rect ?? coverRect(s.aspect, box.clientWidth, box.clientHeight);
          // The whole image file, of which the placed painting is the middle.
          const r = {
            left: c.left - c.width * s.pad.x,
            top: c.top - c.height * s.pad.y,
            width: c.width * (1 + 2 * s.pad.x),
            height: c.height * (1 + 2 * s.pad.y),
          };
          g.viewport(0, 0, canvas.width, canvas.height);
          g.uniform2f(uView, canvas.width, canvas.height);
          g.uniform4f(uRect, r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr);
          g.uniform1f(uTime, s.still ? STILL_T : (now - start) / 1000);
          g.uniform1f(uCalm, s.calm ? 1 : 0);
          g.drawArrays(g.TRIANGLES, 0, 3);
        };
        const loop = (now: number) => {
          raf = 0;
          if (disposed || state.current.still || document.hidden) return;
          if (now - last >= frameMs - 2) {
            last = now;
            draw(now);
          }
          raf = requestAnimationFrame(loop);
        };
        redraw.current = () => {
          draw(performance.now());
          if (!raf && !state.current.still) raf = requestAnimationFrame(loop);
        };
        redraw.current();
        setLive(true);
      })
      .catch(() => {});

    const onVisible = () => {
      if (!document.hidden) redraw.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => redraw.current());
    ro?.observe(box);
    const onLost = (e: Event) => {
      e.preventDefault();
      setLive(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      redraw.current = () => {};
      document.removeEventListener("visibilitychange", onVisible);
      canvas.removeEventListener("webglcontextlost", onLost);
      ro?.disconnect();
      // The context is left to the canvas: losing it here would break React's development remount,
      // which runs this effect again on the same canvas.
      g.deleteProgram(prog);
      g.deleteBuffer(buf);
      for (const tex of textures) g.deleteTexture(tex);
    };
  }, [src, maskSrc]);

  // A new placement or a change of motion settings redraws at once (and restarts the loop).
  useLayoutEffect(() => {
    redraw.current();
  }, [rect?.left, rect?.top, rect?.width, rect?.height, still, calm]);

  return (
    <div ref={boxRef} aria-hidden="true" data-testid="living-painting" data-live={live ? "true" : "false"} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {!live && fallback}
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", opacity: live ? 1 : 0 }} />
    </div>
  );
}
