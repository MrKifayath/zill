// One full-screen pass over selectable HTML. The baked texture stores
// near, medium and wide photon footprints in R,G,B (no colour transform).
export const lightShader = `
varying vec2 coord;
uniform sampler2D bake,maskMap,wakeMap;
uniform float wakeGain;
uniform vec2 edgeTime;
uniform vec2 size,pointer;
uniform vec4 typeBox,maskBox,pill,state,light,material;
uniform vec3 gold;
float bell(float x){return exp(-x*x);}
float shadow(float y,float width){return bell(y/(material.x*width));}
vec3 field(vec2 pos){
  vec3 l=texture2D(bake,clamp(pos/512.,.001,.999)).rgb;
  // Subtract the local unfocused transmission. Only concentrated light
  // should go warm, with a wider, much fainter penumbra.
  vec2 peak=max(l.rg-l.bb*vec2(.93,.71),0.);
  return vec3(mix(peak.x,peak.y,light.y)*1.92,peak.y,l.b*.78);
}
float typeAt(vec2 p){
  return texture2D(maskMap,clamp(p,0.,1.)).a;
}
// Bend the projected glass in its local coordinates. Crossing waves change
// the spacing of adjacent highlights and concentrate light where they meet.
vec3 refractEdge(vec2 arc, float phase, float amplitude){
  vec2 s=arc-vec2(288.,355.);
  float u=.079*s.x+.124*s.y+phase;
  float v=.119*s.x-.073*s.y-phase*.71+.63*sin(.047*s.y+phase*.53);
  float w=.178*s.y-.042*s.x+phase*1.27;
  vec2 bend=vec2(5.4*sin(u)+3.6*sin(v)+1.8*sin(w),
                 3.7*sin(u)-2.8*sin(v)+3.3*sin(w));
  float focus=clamp(.51+.26*cos(u)+.22*cos(v)+.19*cos(w),0.,1.);
  vec2 base=arc+amplitude*bend;
  vec2 split=vec2(3.9+3.2*sin(v),-2.8*cos(u))*amplitude;
  vec3 a=field(base);
  vec3 b=field(arc-.57*amplitude*bend+split);
  vec3 transmission=mix(a,b,.16+.32*(1.-focus));
  return transmission*(.62+.82*focus);
}
void main(){
  vec2 p=coord*size;
  float t=state.x, touch=state.y, hover=state.z, burst=state.w;
  float rim=smoothstep(0.,1.,hover);
  vec2 wave=texture2D(wakeMap,coord).rg;
  float height=(wave.r-128./255.)*2.*wakeGain;
  float crest=wave.g*wakeGain;
  // The gradients of the travelling surface, rather than cursor coordinates,
  // set the local direction of refraction.
  vec2 slopeXY=vec2(0.);
  if(wakeGain>0.){
    vec2 h=1.5/vec2(textureSize(wakeMap,0));
    slopeXY=vec2(texture2D(wakeMap,coord+vec2(h.x,0.)).r-texture2D(wakeMap,coord-vec2(h.x,0.)).r,
                 texture2D(wakeMap,coord+vec2(0.,h.y)).r-texture2D(wakeMap,coord-vec2(0.,h.y)).r)*wakeGain;
  }
  float scale=clamp(max(size.x/1440.,min(size.y/1050.,size.x/1040.)),.58,1.4);
  vec2 delta=(p-pointer*size)/scale;
  float nearPoint=exp(-dot(delta,delta)/14900.);
  vec2 drift=sin(vec2(.58,.45)*t+vec2(.3,2.));
  vec2 q=coord+(8.*drift+4.*slopeXY)/size;
  // The penumbra widens with distance from the window.
  float spread=.036+.028*q.x;
  float slope=mix(.41,1.16,smoothstep(.4,1.85,size.x/size.y));
  float z=q.y-slope*q.x;
  float shade=.72*shadow(z-.29-.29*q.x,spread*1.32)+
    .76*shadow(z-.135-.14*q.x,spread*1.21)+
    .95*shadow(z+.078+.058*q.x,spread*1.35)+
    .72*shadow(z+.25+.095*q.x,spread*1.23);
  shade*=material.y*(.97-.23*q.x)*(.89+.11*cos(4.*q.y));
  // Resolve two different arcs of the same torus around the margins.
  vec2 flow=sin(vec2(9.*q.y+.8*t,8.*q.x-.91*t)+.57*cos(q.yx*9.+t));
  vec2 uv=coord+light.z*(flow+.66*drift)
    +light.w*(1.2*slopeXY+height*vec2(.21,-.32))/size;
  float left=bell((uv.x+.01)/.079)*bell((uv.y-.265)/.193);
  float corner=bell((1.04-uv.x)/.235)*bell((1.035-uv.y)/.19);
  // End the faint spill before it reaches the central copy. The corner
  // brightness can then vary without even a one-level change behind text.
  left*=1.-smoothstep(.13,.22,coord.x);
  corner*=smoothstep(.65,.86,coord.x)*smoothstep(.68,.84,coord.y);
  vec3 energy=vec3(0.);
  if(left>.001) {
    vec2 arc=vec2(255.+uv.x*405.+uv.y*89.,397.-uv.y*195.);
    float breaks=.43+.57*bell(sin(uv.y*17.+uv.x*16.+edgeTime.x*.6)/.74);
    energy+=refractEdge(arc,edgeTime.x,edgeTime.y)*left*breaks*4.1;
  }
  if(corner>.001) {
    vec2 edge=1.-uv;
    vec2 arc=vec2(263.+edge.y*196.+edge.x*145.,383.-edge.x*111.+edge.y*57.);
    vec3 fringe=refractEdge(arc,1.8-.84*edgeTime.x,edgeTime.y);
    energy+=fringe*corner*(3.05+.64*cos(uv.x*29.-edgeTime.x*.45));
  }
  // Two parts of the torus project across the entire receiver. Curvature
  // changes from one side to the other. A passing wave reveals these same
  // folds, so a stroke across the section leaves light in its wake.
  vec2 world=uv*size/(scale*320.);
  float a1=world.y-.52*world.x+.19*sin(world.x*2.4+.72*t)+.11*sin(3.7*world.y-.55*t);
  float a2=world.x+.67*world.y+.22*sin(2.7*world.y-.62*t)+.08*cos(world.x*4.+t);
  vec2 ca=vec2(292.+32.*sin(a1*1.87+.33*sin(t)) + height*6.,
               348.+28.*sin(a2*.93+.35*t));
  vec2 cb=vec2(296.+23.*cos(a2*2.14+.42*cos(.79*t)) - height*4.,
               339.+32.*cos(a1*1.46-.45*t));
  vec3 first=field(ca), second=field(cb);
  float balance=.5+.34*sin(world.x*2.8-world.y*1.2+.47*t);
  vec3 folds=mix(first,second,balance);
  float disturbance=1.-exp(-1.35*crest-1.6*length(slopeXY));
  float ambient=.084+.085*(left+corner)+.044*sin(a1*3.1+a2+.8*t);
  // Compress only the added light where folds converge. Keep detail in
  // the narrow highlights instead of clipping the whole crossing to white.
  energy+=folds*ambient;
  energy+=(folds*1.94/(1.+.83*folds.r)+vec3(.017,.034,.065))*disturbance;
  float pulse=1.+.08*sin(1.3*t+4.*uv.x+.51*cos(t*.57));
  energy*=light.x*pulse;
  float core=energy.r, glow=energy.g, haze=energy.b;
  float warm=1.-exp(-core*2.4-glow*1.25-haze*.57);
  vec3 colour=mix(vec3(.27,.44,.6),mix(vec3(1.,.959,.851),vec3(1.,.997,.97),smoothstep(.18,.78,core)),warm/(warm+shade+.0001));
  float alpha=min(.975,warm+shade*(1.-warm));
  // Ink picks up a narrow specular response on the edges facing the source.
  vec2 a=(p-maskBox.xy)/maskBox.zw;
  if(min(a.x,a.y)>0. && max(a.x,a.y)<1.){
    float ink=typeAt(a);
    float heading=step(abs(p.y-typeBox.y-typeBox.w*.5),typeBox.w*.64);
    vec2 d=vec2(mix(.81,1.95,heading))/maskBox.zw;
    float bevel=clamp(ink-typeAt(a-d),0.,1.);
    float reverse=clamp(ink-typeAt(a+d),0.,1.);
    float edge=bevel+.87*reverse;
    // Persistent hover is confined to the glyph bevels.
    float gleam=nearPoint*touch*(.52+min(.64,folds.r*2.+folds.g));
    float spec=clamp(2.85*core+2.2*glow+.9*haze+gleam,0.,1.);
    vec3 tint=mix(gold,vec3(1.,1.,.93),.62*spec*edge);
    float shine=material.z*(spec*(.19+1.24*edge)+.21*glow)*mix(.61,1.,heading);
    colour=mix(colour,tint,ink);
    alpha=mix(alpha,min(shine,mix(.62,.98,heading)),ink);
  }
  // Signed distance to the real rounded link, in CSS pixels.
  float r=pill.w*.5;
  vec2 b=p-pill.xy;
  vec2 center=vec2(clamp(b.x,r,pill.z-r),r);
  float sdf=length(b-center)-r;
  // The bevel catches the existing folds. There is no hover light source
  // upstream of the button. The rim grows brighter wherever a fold crosses it.
  float reflected=1.-exp(-4.*folds.r-2.*folds.g-.7*folds.b);
  float bevelLight=bell(b.y/(r*.87));
  float shoulder=bell((b.x-r*1.38)/(r*2.12));
  float flare=(.42*shoulder+reflected*.81+.14*disturbance)*bevelLight;
  float catchLight=(.055+.83*rim+.10*burst)*material.w;
  if(sdf<0.){
    float edge=bell((sdf+1.)/1.48);
    float grazing=bell(b.y/(r*.42));
    float shield=smoothstep(.17*r,.76*r,abs(b.y-r));
    float shine=edge*(flare*1.67+.38*grazing)+flare*bell(sdf/8.)*.55;
    colour=mix(gold,vec3(1.,1.,.94),min(1.,max(edge,flare*.77)));
    alpha=clamp(shine*catchLight+shield*(.18*warm+.11*flare*rim),0.,1.);
  }else{
    float halo=min(.7,flare*catchLight*bell(sdf/13.));
    colour=mix(colour,vec3(1.,.965,.72),halo);
    alpha=mix(alpha,1.,halo*.9);
  }
  gl_FragColor=vec4(colour,alpha);
}`;
