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
 * With a `loop` (Tyler, 2026-11-05: "water flowing, the animals moving"), a seamless video of the painting made by
 * `scripts/sprites/loop.py` (Wan 2.2, first frame = last frame) is played muted and drawn INSIDE the motion mask
 * only: the water really flows and the leaves really sway, while everything outside the mask stays the sharp still
 * painting. The shader's own ripple steps back where the video moves; rays and pollen stay on top.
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
  /** A seamless loop of the painting (`<name>.loop.webm` AV1 and `.loop.mp4` H.264), drawn inside the motion mask. */
  loop?: { webm: string; mp4: string } | null;
}

/** Ambient motion runs at 30 frames a second: every movement in it is slow, and a tablet's battery lasts. */
const FRAME_MS = 1000 / 30;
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
uniform sampler2D uLoop;   // the video loop's current frame
uniform float uLoopOn;     // 1 while a loop frame is ready, else 0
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
  offset *= 1.0 - 0.75 * uLoopOn; // where a real loop moves the water and leaves, the shader's ripple steps back
  vec3 col = texture(uPaint, uv + offset).rgb;
  // The video loop, mirrored past the painting's edge like the painting itself, only where something may move.
  vec2 mu = 1.0 - abs(mod(uv, 2.0) - 1.0);
  float moving = clamp(max(m.r, m.g * 0.85), 0.0, 1.0) * uLoopOn;
  col = mix(col, texture(uLoop, mu).rgb, moving);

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

/**
 * A hidden, muted, inline, looping video of the painting, appended to `box` so every browser decodes it (iOS Safari
 * pauses detached or display:none videos). Inputs: the loop's sources, the painting's box. Returns the video element.
 * Changes the DOM (one invisible 1 px element); playback starts at once, and a refusal (iOS Low Power Mode) simply
 * leaves the still painting on screen.
 */
function makeLoopVideo(loop: { webm: string; mp4: string }, box: HTMLElement): HTMLVideoElement {
  const v = document.createElement("video"); // the player
  v.muted = true; // muted: allowed to autoplay
  v.loop = true; // the clip's last frame leads into its first
  v.playsInline = true; // never full screen on a phone
  v.autoplay = true; // start as soon as it can
  v.preload = "auto"; // fetch it all (it is a few MB)
  v.setAttribute("aria-hidden", "true"); // decoration only
  v.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none"; // invisible, still decoded
  const sources: Array<[string, string]> = [[loop.webm, 'video/webm; codecs="av01.0.08M.08"'], [loop.mp4, "video/mp4"]]; // AV1 first, H.264 for the rest
  for (const [url, type] of sources) { // each encoding
    const source = document.createElement("source"); // one encoding
    source.src = url; // its file
    source.type = type; // so the browser skips what it cannot play
    v.appendChild(source); // offer it
  }
  box.appendChild(v); // in the page, so it decodes everywhere
  v.play().catch(() => {}); // start it (a refusal keeps the still painting)
  return v; // the player
}

/** A texture for video frames: no mipmaps (a frame is uploaded every draw), clamped, smooth. Input: the context. */
function videoTexture(g: WebGL2RenderingContext): WebGLTexture {
  const tex = g.createTexture(); // the texture
  if (!tex) throw new Error("no texture"); // the context is gone
  g.activeTexture(g.TEXTURE2); // unit 2, the loop's
  g.bindTexture(g.TEXTURE_2D, tex); // bind it
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); // the shader mirrors the coordinates itself
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); // same vertically
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); // smooth when drawn smaller
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); // smooth when drawn bigger
  return tex; // ready for frames
}

export function LivingPainting({ src, maskSrc, rect = null, pad = NO_PAD, aspect, still, calm = false, fallback, loop = null }: LivingPaintingProps) {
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
    g.uniform1i(u("uLoop"), 2); // the video loop's texture unit
    const uLoopOn = u("uLoopOn"); // whether a loop frame is drawn
    g.uniform1f(uLoopOn, 0); // none until the video has a frame
    // The video loop: muted, inline and looping (so it may autoplay on every phone), never while motion is off.
    const video = loop !== null && !still ? makeLoopVideo(loop, box) : null; // the hidden player, or none
    let loopTex: WebGLTexture | null = null; // its texture, made on its first frame
    let lastVideoTime = -1; // avoid redundant full-frame GPU uploads between decoded video frames

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
          if (video !== null && video.readyState >= 2 && !s.still) { // a frame of the loop is ready
            if (loopTex === null) { loopTex = videoTexture(g); textures.push(loopTex); } // its texture, once
            if (video.currentTime !== lastVideoTime) {
              lastVideoTime = video.currentTime;
              g.activeTexture(g.TEXTURE2); // unit 2
              g.bindTexture(g.TEXTURE_2D, loopTex); // the loop's texture
              g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, video); // upload only when the frame advanced
            }
            g.uniform1f(uLoopOn, 1); // blend it in
          } else g.uniform1f(uLoopOn, 0); // the still painting only
          g.drawArrays(g.TRIANGLES, 0, 3);
        };
        const loop = (now: number) => {
          raf = 0;
          if (disposed || state.current.still || document.hidden) return;
          if (now - last >= FRAME_MS - 2) {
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
      if (document.hidden) video?.pause(); // a hidden page plays nothing (battery)
      else {
        video?.play().catch(() => {}); // back on screen: the loop plays again (a refusal keeps the still painting)
        redraw.current(); // and the painting draws
      }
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
      if (video !== null) { video.pause(); video.remove(); } // stop and drop the loop player
    };
  }, [src, maskSrc, loop?.webm, loop?.mp4, still]);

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
