import type { motionPreference } from '../motionPreference';

export type Playback = ReturnType<typeof motionPreference>;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
type Values = Record<string, number | [number, number]>;
type Painter = (values: Values) => void;

const vertex = `#version 300 es
void main(){
  vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(a*2.-1.,0.,1.);
}`;

// Keep static cover artwork visible until the shader and its textures are ready.
export function surface(
  canvas: HTMLCanvasElement,
  scene: 'seam' | 'gallery' | 'reed',
  images: string[],
  signal: AbortSignal,
  ready: () => void,
  fallback?: () => void,
): Painter {
  let draw: Painter | undefined;
  let dispose = () => {};
  async function load() {
    const gallery = scene === 'gallery';
    const gl = canvas.getContext('webgl2', {
      alpha: gallery,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
    });
    if (!gl) {
      fallback?.();
      return;
    }
    const [source, ...textures] = await Promise.all([
      fetch('/zill/' + scene + '.glsl', { signal }).then((r) => {
        if (!r.ok) throw Error(scene);
        return r.text();
      }),
      ...images.map(async (src) => {
        const im = new Image();
        im.fetchPriority = gallery ? 'low' : 'high';
        im.src = src;
        await im.decode();
        return im;
      }),
    ]);
    if (signal.aborted) return;
    const program = gl.createProgram()!;
    const texture = gl.createTexture();
    dispose = () => {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      delete canvas.dataset.ready;
      draw = undefined;
    };
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader) || scene);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program) || scene);
    gl.useProgram(program);
    const uniforms = new Map<string, WebGLUniformLocation | null>();
    function uniform(key: string) {
      if (!uniforms.has(key)) uniforms.set(key, gl!.getUniformLocation(program, key));
      return uniforms.get(key) ?? null;
    }
    if (textures.length) {
      const target = gallery ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
      gl.bindTexture(target, texture);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (gallery) {
        const w = 500,
          h = 644;
        const tile = document.createElement('canvas');
        tile.width = w;
        tile.height = h;
        const ctx = tile.getContext('2d', { alpha: false })!;
        gl.texStorage3D(target, 1, gl.RGBA8, w, h, textures.length);
        for (const [i, im] of textures.entries()) {
          const scale = Math.max(w / im.width, h / im.height);
          ctx.drawImage(
            im,
            (w - im.width * scale) * (i === 4 ? 0.68 : 0.5),
            (h - im.height * scale) / 2,
            im.width * scale,
            im.height * scale,
          );
          gl.texSubImage3D(target, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, tile);
        }
      } else {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textures[0]);
      }
    }
    if (gl.getError() !== gl.NO_ERROR) throw Error('Could not load ' + scene + ' textures');
    // The Services reveal only translates and dims the gallery. Reuse its
    // composited frame while the cards and the refraction are stationary.
    let previous: Values | undefined;
    draw = (values) => {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio, 1.75, Math.sqrt(2200000 / (width * height)));
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      } else if (
        previous &&
        Object.keys(values).every((key) => {
          const a = values[key],
            b = previous?.[key];
          return a === b || (Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1]);
        })
      ) {
        return;
      }
      previous = values;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniform(gallery ? 'size' : 'resolution'), w, h);
      for (const [key, value] of Object.entries(values)) {
        if (Array.isArray(value)) gl.uniform2f(uniform(key), ...value);
        else gl.uniform1f(uniform(key), value * (key === 'pitch' || key === 'card' ? ratio : 1));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    };
    ready();
  }
  function start() {
    load().catch((error) => {
      if (!signal.aborted) {
        dispose();
        fallback?.();
        console.warn('Using static ' + scene, error);
      }
    });
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      dispose();
      fallback?.();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', start, { signal });
  signal.addEventListener('abort', () => dispose(), { once: true });
  start();
  return (values) => draw?.(values);
}

export function mountReed(canvas: HTMLCanvasElement, mode: Playback) {
  const events = new AbortController(),
    { signal } = events;
  let frame = 0,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    down = 0,
    press = 0;
  const parent = canvas.parentElement!;
  const anchor = parent.closest<HTMLElement>('#contact')!;
  function request() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const draw = surface(canvas, 'reed', [], signal, request);
  function update() {
    frame = 0;
    const rect = anchor.getBoundingClientRect();
    if (rect.top >= innerHeight || rect.bottom <= 0) return;
    const entry = mode.matches ? 1 : ease((innerHeight - rect.top) / (0.97 * innerHeight));
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    press += (down - press) * 0.12;
    draw({ pointer: mode.matches ? [0, 0] : [x, y], hold: mode.matches ? 0 : press, scroll: entry });
    if (!mode.matches && Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(press - down) > 0.001) request();
  }
  parent.addEventListener(
    'pointermove',
    (e) => {
      const r = parent.getBoundingClientRect();
      tx = (e.clientX / r.width) * 2 - 1;
      ty = 1 - (2 * (e.clientY - r.top)) / r.height;
      request();
    },
    { signal },
  );
  parent.addEventListener(
    'pointerleave',
    () => {
      tx = ty = down = 0;
      request();
    },
    { signal },
  );
  const plan = parent.querySelector('.zButton')!;
  plan.addEventListener(
    'pointerenter',
    () => {
      down = 1;
      request();
    },
    { signal },
  );
  plan.addEventListener(
    'pointerleave',
    () => {
      down = 0;
      request();
    },
    { signal },
  );
  window.addEventListener('resize', request, { signal });
  window.addEventListener('scroll', request, { signal, passive: true });
  mode.addEventListener('change', request, { signal });
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
  };
}
