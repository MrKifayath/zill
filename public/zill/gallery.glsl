#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray thumbs;
uniform vec2 size;
uniform float phase, pitch, card, rail, angle, entry, pulse, hot, over, motion, front;
out vec4 frag;
// Blue Hour's horizon bends down at the outer edge of the glass.
vec2 horizonUV(vec2 uv,float aspectRatio){
  float dx=uv.x-.5;
  float lens=smoothstep(.315,.55,abs(dx));
  lens*=lens;
  // A phone needs the same shallow arch in physical pixels.
  float span=mix(.55,1.,smoothstep(.48,1.38,aspectRatio));
  return vec2(.5+span*(dx+sign(dx)*(.015*lens-.037*lens*lens)), uv.y-.34*span*(uv.y-rail)*lens);
}
float horizon(vec2 pos){
  float x=pos.x-.5;
  return pos.y-(1.19-1.74*front+(.27+.53*sin(front*3.14159))*x*x+.05*sin(x*5.+front*4.));
}
float saturate(float x){return clamp(x,0.,1.);}
float band(float x,float w){return w*w/(w*w+x*x);}
float film(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))))-.5;}
float rect(vec2 p,vec2 halfSize,float r){
 vec2 q=abs(p)-halfSize+r;
 return min(max(q.x,q.y),0.)+length(max(q,vec2(0.)))-r;
}
float gauss(float x){return exp(-x*x);}
float sqr(float x){return x*x;}
// All coordinates refer to the optical field. The card atlas is sampled only below.
float feather(float edge,float radius,float v){
 return .5+.5*(v-edge)/sqrt(sqr(v-edge)+sqr(radius));
}
float grainAt(vec2 p){
 float a=film(p),b=film(floor(.76*p)+29.13),c=film(floor(.41*p)+17.6);
 return (.72*a+.62*b+.40*c);
}
vec3 studio(vec2 uv){
 float a=size.x/size.y;
 float x=uv.x-.5,y=uv.y;

 float drift=1.-smoothstep(.12,1.,entry);
 float X=x*(.91+.09*smoothstep(.6,1.5,a));
 float Y=y+.107*drift;
 float dust=grainAt(gl_FragCoord.xy);
 vec3 col;
 {
   // Reed's uneven glass pitch, with the asymmetric Blue Hour curve below it.
   float c=X-.056;
   float h=Y-.307-.244*c*c+.043*sin(3.51*X+.34)-.031*X;
   float count=mix(7.,14.,smoothstep(.35,1.8,a));
   float u=(X+.49)*count+.15*sin(6.*X)+.38*drift;
   float r=cos(6.28318*u+.13)+.32*sin(12.56636*u+.82);
   float g=cos(6.28318*u);
   float v=h+.024*r+.017*sin(29.*X+2.3)+.037*sin(16.*X+2.1);
   float v2=mix(h,v,smoothstep(-.27,.085,h));
   col=mix(vec3(.010,.031,.115),vec3(.014,.134,.94),feather(-.183,.126,v2));
   col=mix(col,vec3(.009,.345,.997),feather(-.087,.086,v2));
   col+=vec3(.166,.214,.05)*gauss((v2+.04)/.149);
   col+=vec3(.36,.206,.037)*gauss((v2+.029)/.14)*gauss((X+.294)/.316);
   col+=vec3(.162,.05,.03)*gauss((X-.343)/.35)*gauss((h+.074)/.18);
   col=mix(col,vec3(.025,.11,.79),feather(.095,.069,v2));
   col+=vec3(.151,.187,.162)*(.59*g+.165*sin(6.28*u))*gauss((h-.022)/.223);
   col=mix(col,vec3(.008,.018,.077),feather(.179,.074,v2));
   col*=.52+.48*smoothstep(.043,.232,Y);
   col+=dust*.074;
 }
 return col;
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 float dx=uv.x-.5;
 float side=sign(dx);
 float edge=smoothstep(.315,.55,abs(dx));
 float e=edge*edge*motion;
 float lens=e*(1.+.22*pulse);
 vec2 pos=horizonUV(uv,size.x/size.y);
 float f=horizon(pos);
 float glow=f*mix(1.46,1.,smoothstep(.48,1.38,size.x/size.y));
 float mask=smoothstep(-.095,.04,glow);
 if(mask<=.0){frag=vec4(0.);return;}
 // The original Spectrum light concentrates in two fine highlights.
 // Keep the moving blue substrate just under the edge. The vertical
 // flutes settle into view from the bottom as the edge crosses the mark.
 float x=pos.x-.5;
 float h=pos.y-.367-.42*x*x-(1.-entry)*.34+.026*sin(x*9.+entry*2.);
 float beam=h+.025*sin(x*7.+1.)-.011*x;
 vec3 blue=mix(vec3(.011,.061,.286),vec3(.018,.029,.13),smoothstep(.32,.95,pos.y));
 blue+=vec3(.026,.141,.462)*gauss((h+.146)*4.);
 blue+=vec3(.006,.215,.45)*gauss((h-.012)*9.);
 blue+=vec3(.13,.31,.29)*gauss(beam/.063);
 blue+=vec3(.36,.33,.24)*gauss(beam/.016)*(.3+.7*gauss((x+.26)/.42));
 blue+=vec3(.071,.037,.17)*gauss((h-.11)/.156);
 blue+=vec3(.078,.055,.22)*gauss((h-.07)/.044)*gauss((x-.42)/.22);
 blue+=vec3(.29,.42,.6)*gauss((glow-.09)/.091)+vec3(.13,.236,.49)*gauss((glow-.19)/.16);
 blue+=vec3(.54,.68,.82)*gauss((glow-.028)/.023);
 blue+=vec3(.21,.43,.8)*band(glow-.081,.006);
 blue+=film(gl_FragCoord.xy)*.045;
 float reveal=smoothstep(.28,.76,f+.56*smoothstep(.59,.85,front))*smoothstep(.37,.7,front);
 vec3 room=studio(uv);
 room*=1.-.18*(1.-smoothstep(.086,.188,uv.y))-.25*smoothstep(.60,.765,uv.y);
 vec3 col=mix(blue,room,reveal);
 if(entry<=.47){frag=vec4(col,mask);return;}
 vec2 stage=uv*size;
 stage.x+=side*(.016*lens-.034*lens*lens)*size.x;
 stage.y-=(uv.y-rail-.10)*size.y*.34*lens;
 // The filmstrip follows a circular path. The centre has a flat, clear focal plane.
 float mid=floor(phase+.5);
 for(int j=0;j<=6;++j){
  float ord=mid+float((j%2==0?1:-1)*((7-j)/2));
  float d=ord-phase;
  float id=mod(ord,5.);
  float u=d*angle;
  vec2 ctr=vec2(size.x*.5+sin(u)*pitch/angle,rail*size.y+(1.-cos(u))*pitch/angle);
  float focus=1.-smoothstep(0.,.93,abs(d));
  float near=1.-smoothstep(.01,.6,abs(over-ord));
  // A shallow fan travels up behind the crest. The centre leads and
  // decelerates as the outer cards finish opening into the rail.
  float delay=.031*abs(d)+.006*d;
  float t=saturate((entry-.47-delay)/.42);
  float lift=sqr(sqr(1.-t))*(1.+4.*t);
  float arrive=1.-lift;
  float cw=card*(1.+.132*focus+.044*near*hot)*(1.-.12*lift);
  ctr.x=mix(ctr.x,size.x*.5,.33*lift);
  ctr.y+=lift*size.y*(.82+.015*d);
  u+=lift*(.19+.105*d);
  ctr.y-=card*.05*near*hot;
   vec2 s=stage-ctr;
  if(abs(s.x)>card*1.14||abs(s.y)>card*1.32||arrive<=0.)continue;
  vec2 p=mat2(cos(u),-sin(u),sin(u),cos(u))*s/cw;
  vec2 halfSize=vec2(.5,.644);
  float aa=1.05/cw;
  // The 33 degree seam matches the cut in the wordmark.
  float line=p.y+.643*p.x-.108;
  float split=focus*(.008+.021*hot*near+.031*pulse)*motion;
  float diagonal=sign(line);
  vec2 z=p;
  z.x+=diagonal*split*.67;
  z.y-=diagonal*split*.6;
  float sd=max(rect(z,halfSize,.042),split>.001?split*.53-abs(line)-.002:-1.);
  float shadow=rect(p-vec2(.003,.066),halfSize,.06);
  col*=1.-.31*arrive*exp(-9.*max(shadow,0.));
  if(sd<aa){
   vec2 tex=z+vec2(.5,.644);
   tex/=vec2(1.,1.288);
   tex=.5+(tex-.5)*(.98-.055*near*hot);
   if(id==3.)tex=.5+(tex-.5)*.72;
   vec2 normal=normalize(z*vec2(1.,.69)+.00001);
   float bevel=band(sd+.012,.013);
   tex-=normal*(.017*bevel+.025*lens);
   tex.y+=.19*lens*tex.y*(1.-tex.y)*sin(5.*tex.y);
   vec3 paint=textureLod(thumbs,vec3(tex,id),0.).rgb;
   vec2 ca=vec2(.004*lens+.002*bevel,0.);
   paint.r=textureLod(thumbs,vec3(tex+ca,id),0.).r;
   paint.b=textureLod(thumbs,vec3(tex-ca,id),0.).b;
   paint+=vec3(.72,.89,1.)*(.22*band(sd,.004)+.052*bevel+.17*focus*band(line,.027)*motion);
   paint*=.925+.075*focus+.06*near*hot;
   col=mix(col,paint,1.-smoothstep(-aa,aa,sd));
  }
 }
 frag=vec4(col+.013*film(gl_FragCoord.xy),mask);
}