import { DataTexture, LinearFilter, RGFormat } from 'three';

// Small, fixed-timestep wave surface. R bends the baked projection, G retains
// the energy of the passing crest so the light trails behind a direction change.
export function lightWake() {
  const texture = new DataTexture(new Uint8Array([128,0]),1,1,RGFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  let cols = 1, rows = 1;
  let height = new Float32Array(1), velocity = new Float32Array(1);
  let pixels = new Uint8Array(2);
  let lastX = 0, lastY = 0, running = false, elapsed = 0;

  function clear() {
    running = false;
    elapsed = 0;
    height.fill(0);
    velocity.fill(0);
    for (let i=0;i<pixels.length;i+=2) {
      pixels[i] = 128;
      pixels[i+1] = 0;
    }
    texture.needsUpdate = true;
  }
  function resize(width:number, h:number) {
    const pitch = Math.max(6,Math.max(width,h)/176);
    cols = Math.ceil(width/pitch);
    rows = Math.ceil(h/pitch);
    height = new Float32Array(cols*rows);
    velocity = new Float32Array(cols*rows);
    pixels = new Uint8Array(cols*rows*2);
    texture.dispose();
    texture.image = {data:pixels,width:cols,height:rows};
    clear();
  }
  function disturb(x:number,y:number,strength:number) {
    for (let j=Math.max(1,Math.floor(y)-14);j<=Math.min(rows-2,y+14);j++) {
      for (let i=Math.max(1,Math.floor(x)-14);i<=Math.min(cols-2,x+14);i++) {
        const d = ((x-i)**2 + (y-j)**2)/35;
        velocity[j*cols+i] += strength*(1-d)*Math.exp(-d);
      }
    }
  }
  function advance(x:number,y:number,dt:number,amount:number) {
    if (amount < .008) {
      if (running) clear();
      return;
    }
    x *= cols;
    y *= rows;
    if (!running) {
      lastX = x;
      lastY = y;
      running = true;
      disturb(x,y,.14*amount);
    }
    elapsed += Math.min(dt,80)*.09;
    const steps = Math.floor(elapsed);
    elapsed -= steps;
    const dx = (x-lastX)/Math.max(1,steps), dy = (y-lastY)/Math.max(1,steps);
    const strength = Math.min(.215,Math.hypot(dx,dy)*.104)*amount;
    for (let step=0;step<steps;step++) {
      lastX += dx;
      lastY += dy;
      if (strength > .001) disturb(lastX,lastY,strength);
      for (let j=1;j<rows-1;j++) {
        for (let i=j*cols+1;i<(j+1)*cols-1;i++) {
          const lap = height[i-1]+height[i+1]+height[i-cols]+height[i+cols]-4*height[i];
          velocity[i] = .952*velocity[i]+.238*lap;
        }
      }
      for (let i=0;i<height.length;i++) {
        height[i] += velocity[i];
        pixels[2*i+1] = Math.max(pixels[2*i+1]*.972, Math.min(255,Math.abs(height[i])*242));
      }
    }
    // Interpolate between solver ticks on 60, 120 and 144 Hz displays.
    for (let i=0;i<height.length;i++) {
      const h = height[i] - velocity[i]*(1-elapsed);
      pixels[2*i] = Math.round(128 + 127*h/(1+Math.abs(h)));
    }
    texture.needsUpdate = true;
  }
  return { texture, resize, clear, advance };
}
