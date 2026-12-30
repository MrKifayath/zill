import {
  WebGLRenderer, BufferGeometry, Float32BufferAttribute, Mesh, Scene, Camera,
  ShaderMaterial, Texture, CanvasTexture, Vector2, Vector4, NoBlending,
} from 'three';
import type { optics } from './quoteLight';
import { lightShader } from './sunlightShader';
import { lightWake } from './lightWake';

// Group words by the browser's actual line breaks, including balanced mobile
// copy and nested no-wrap spans. This runs only when the layout changes.
function linesOf(el:HTMLElement) {
  const lines = new Map<number,string[]>();
  const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node=nodes.nextNode(); node; node=nodes.nextNode()) {
    for (const word of node.textContent!.matchAll(/\S+/g)) {
      range.setStart(node,word.index);
      range.setEnd(node,word.index+word[0].length);
      const y = Math.round(range.getBoundingClientRect().top);
      if (!lines.has(y)) lines.set(y,[]);
      lines.get(y)!.push(word[0]);
    }
  }
  return Array.from(lines.values(), words => words.join(' '));
}

export function createSunlight(canvas: HTMLCanvasElement, title: HTMLElement,
  button: HTMLElement, image: HTMLImageElement, settings: typeof optics) {
  const section = canvas.parentElement!;
  const gl = canvas.getContext('webgl2', {alpha:true, premultipliedAlpha:false, antialias:false});
  if (!gl) throw Error('WebGL2 unavailable');
  const renderer = new WebGLRenderer({canvas, context:gl, alpha:true, premultipliedAlpha:false});
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const scene = new Scene(), camera = new Camera();
  const mask = document.createElement('canvas');
  const ctx = mask.getContext('2d')!;
  const ink = new CanvasTexture(mask), projection = new Texture(image);
  const wake = lightWake();
  const label = section.querySelector<HTMLElement>('.quote-label')!;
  const copy = section.querySelector<HTMLElement>('.quote-copy')!;
  projection.flipY = ink.flipY = false;
  projection.needsUpdate = true;
  const uniforms = {
    bake:{ value:projection }, maskMap:{ value:ink },
    size:{ value:new Vector2() }, typeBox:{ value:new Vector4() }, pill:{ value:new Vector4() },
    pointer:{ value:new Vector2() }, state:{ value:new Vector4() }, edgeTime:{ value:new Vector2() },
    wakeMap:{ value:wake.texture }, wakeGain:{ value:0 }, maskBox:{ value:new Vector4() },
    light:{ value:new Vector4(settings.intensity,settings.thickness,settings.distortion,settings.pointerTravel) },
    material:{ value:new Vector4(settings.shadowSoftness,settings.shadowOpacity,settings.ink,settings.rim) },
    gold:{ value:settings.gold },
  };
  const material = new ShaderMaterial({
    uniforms, blending:NoBlending, depthTest:false, depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=vec2(.5)+position.xy*vec2(.5,-.5);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:lightShader,
  });
  const mesh = new Mesh(geometry,material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let density = 1, slow = 0;
  function fit() {
    const {x,y} = uniforms.size.value;
    renderer.setSize(Math.round(x*density),Math.round(y*density),false);
  }
  function measure() {
    const width = section.clientWidth, height = section.clientHeight;
    uniforms.size.value.set(width,height);
    wake.resize(width,height);
    density = Math.min(devicePixelRatio, width<700 ? 1.45 : 1.65, Math.sqrt(2100000/(width*height)));
    fit();
    const box = (el:HTMLElement) => new Vector4(el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight);
    uniforms.pill.value.copy(box(button));
    uniforms.typeBox.value.copy(box(title));
    const area = uniforms.maskBox.value.set(0,label.offsetTop-6,width,
      copy.offsetTop+copy.offsetHeight-label.offsetTop+12);
    const ratio = Math.min(2,4096/area.z);
    mask.width = Math.round(area.z*ratio);
    mask.height = Math.round(area.w*ratio);
    ctx.scale(ratio,ratio);
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    for (const el of [label,title,...copy.querySelectorAll<HTMLElement>(':scope > span')]) {
      const style = getComputedStyle(el);
      ctx.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      ctx.letterSpacing = style.letterSpacing;
      const y = el.offsetTop + (el.parentElement === copy ? copy.offsetTop : 0);
      const baseline = y + el.querySelector('i')!.offsetTop - area.y;
      const lines = linesOf(el);
      lines.forEach((line,i) => ctx.fillText(line,area.z/2,
        baseline-(lines.length-i-1)*parseFloat(style.lineHeight)));
    }
    ink.needsUpdate = true;
  }
  return {
    measure,
    clearWake: wake.clear,
    render(time:number,x:number,y:number,influence:number,
      hover:number,click:number,active:boolean,elapsed:number,waveStrength:number,
      edgePhase:number,quiet:boolean) {
      if (gl.isContextLost()) return;
      if (active && density > .78) {
        slow = elapsed > 34 ? slow+1 : Math.max(0,slow-1);
        if (slow > 12) { density = Math.max(.78,density*.8); fit(); slow=0; }
      }
      wake.advance(x,y,elapsed,waveStrength);
      uniforms.wakeGain.value = Math.min(1,waveStrength*2);
      uniforms.pointer.value.set(x,y);
      uniforms.edgeTime.value.set(edgePhase,quiet ? 0 : 1);
      uniforms.state.value.set(time,influence,hover,click);
      renderer.render(scene,camera);
      if (!section.hasAttribute('data-renderer') || section.dataset.renderer === 'fallback') {
        section.dataset.renderer = renderer.info.programs?.some(p =>
          'diagnostics' in p && !(p.diagnostics as {runnable:boolean}).runnable) ? 'fallback' : 'webgl';
      }
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      ink.dispose();
      wake.texture.dispose();
      projection.dispose();
      renderer.dispose();
    },
  };
}
