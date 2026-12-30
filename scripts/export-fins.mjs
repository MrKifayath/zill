// Evaluate the hero's actual vertex deformation, including its analytic normals.
// Run from the project root before Blender's bake-pricing.py.
import { chromium } from 'playwright-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const source = await readFile('app/glass.ts', 'utf8');
const code = source.split('const vertexShader = `')[1].split('`;')[0]
  .replace('${socket}', '7').replaceAll('varying ', 'out ').replaceAll('attribute ', 'in ');
const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  const data = await page.evaluate(code => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const program = gl.createProgram();
    function shader(type, body) {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + body);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
    }
    shader(gl.VERTEX_SHADER, 'in vec3 position;const mat3 normalMatrix=mat3(1.);const mat4 modelMatrix=mat4(1.),projectionMatrix=mat4(1.),viewMatrix=mat4(1.);\n'+code);
    shader(gl.FRAGMENT_SHADER, 'out vec4 c; void main(){ c=vec4(1.); }');
    gl.transformFeedbackVaryings(program,['world','N'],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.uniform1f(gl.getUniformLocation(program,'incline'),.67);
    const input=[];
    const lat=[-1.570796,-1.24,-.93,-.6,-.345,-.21,-.126,-.073,-.033,0,.033,.073,.126,.21,.345,.6,.93,1.24,1.570796];
    for(let i=0;i<42;i++) for(const a of lat) for(let j=0;j<96;j++){
      const t=j*Math.PI/48;
      input.push(Math.cos(a)*Math.cos(t),Math.cos(a)*Math.sin(t),Math.sin(a),i/42);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(input),gl.STATIC_DRAW);
    for(const [name,size,offset] of [['position',3,0],['blade',1,12]]){
      const index=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,16,offset);
    }
    const out=new Uint8Array(input.length*6);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,gl.createBuffer());
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.length,gl.STREAM_READ);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS,0,input.length/4);
    gl.endTransformFeedback();
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
    if(gl.getError() || !out.some(Boolean)) throw Error('Failed to capture fins');
    let binary='';
    for(let i=0;i<out.length;i+=16384)binary+=String.fromCharCode(...out.subarray(i,i+16384));
    return btoa(binary);
  },code);
  await mkdir('review',{recursive:true});
  await writeFile('review/fins.bin',Buffer.from(data,'base64'));
} finally {await browser.close();}
