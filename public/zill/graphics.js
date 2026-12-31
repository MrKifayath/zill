const vertex = `#version 300 es
void main(){
  vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(a*2.-1.,0.,1.);
}`;
/**
 * Shared by the opening worker and the main-thread fallback, gallery and contact.
 * @param {WebGL2RenderingContext} gl
 * @param {string} scene
 * @param {string} source
 * @param {(HTMLImageElement | ImageBitmap)[]} textures
 */
export function renderer(gl, scene, source, textures) {
  const canvas = gl.canvas;
  const gallery = scene === 'gallery';
  const program = gl.createProgram();
  const texture = gl.createTexture();
  const dispose = () => {
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, source],
  ]) {
    const shader = gl.createShader(kind);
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
  const uniforms = new Map();
  function uniform(key) {
    if (!uniforms.has(key)) uniforms.set(key, gl.getUniformLocation(program, key));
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
      const ctx = tile.getContext('2d', { alpha: false });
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
  let previous;
  const draw = (values, width, height, dpr) => {
    if (!width || !height) return;
    const ratio = Math.min(dpr, 1.75, Math.sqrt(2200000 / (width * height)));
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
  };
  return { draw, dispose };
}

// Serve the worker in one request, without a client framework runtime.
if (typeof DedicatedWorkerGlobalScope !== 'undefined' && self instanceof DedicatedWorkerGlobalScope) {
  let gpu;
  let painted = false;
  self.onmessage = ({ data }) => {
    try {
      if ('canvas' in data) {
        const gl = data.canvas.getContext('webgl2', {
          alpha: false,
          premultipliedAlpha: false,
          antialias: false,
          depth: false,
        });
        if (!gl) throw Error('WebGL unavailable');
        data.canvas.addEventListener('webglcontextlost', () => self.postMessage('fallback'));
        context = gl;
      } else if ('source' in data) {
        gpu = renderer(context, 'seam', data.source, [data.image]);
        data.image.close();
        self.postMessage('ready');
      } else {
        gpu.draw(data.values, data.width, data.height, data.dpr);
        if (!painted) {
          painted = true;
          self.postMessage('painted');
        }
      }
    } catch {
      self.postMessage('fallback');
    }
  };
  let context;
}
