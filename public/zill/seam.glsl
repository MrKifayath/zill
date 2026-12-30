#version 300 es
precision highp float;
uniform vec2 resolution, pointer;
uniform float registration, pivot, fan, steer, exposure, scroll, front, rail;
uniform sampler2D word;
out vec4 frag;
float bell(float x){return exp(-x*x);}
float band(float x,float r){return r*r/(r*r+x*x);}
float noise(vec2 u){return fract(52.982*fract(dot(u,vec2(.06711056,.00583715))))-.5;}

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

// The original signed distance field carries the actual cuts of the logo.
float letter(vec2 st,float softness){
  vec2 uv=st*vec2(214./242.,214./147.)+.5;
  vec2 c=texture(word,uv).rg;
  float d=(c.x*255.+c.y*(255./256.)-128.)/1712.;
  return smoothstep(-softness,softness,d);
}

void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float aspect=resolution.x/resolution.y;
  vec2 p=(uv-.5)*vec2(aspect,1.);
  bool narrow=aspect<.93;
  float w=narrow?aspect*.82:min(.825,aspect*.61);
  float aa=1./(resolution.y*w);
  vec2 q=(p-vec2(0.,narrow?.04:.022))/w;

  // The horizon refracts the ink only where the lip crosses the drawing.
  float f=horizon(horizonUV(vec2(uv.x,1.-uv.y),aspect));
  q+=vec2(.018*(uv.x-.5),.043)*bell((f+.075)/.059)*smoothstep(.04,.27,front);

  // One sheet throughout. The highlight begins inside the cut and becomes
  // the central flute as the other ridges open out on either side.
  vec2 hinge=vec2(.298,.298*.643-.2093);
  float theta=mix(2.14233,3.2224,pivot);
  vec2 normal=vec2(cos(theta),sin(theta));
  vec2 tangent=vec2(normal.y,-normal.x);
  float h=dot(q-hinge,normal)+steer*(pointer.x-hinge.x-.081*hinge.y);
  float along=dot(q,tangent);
  float velocity=4.*pivot*(1.-pivot);
  float radius=.004+(.14+.048*pointer.y*steer)*fan+.028*velocity;
  float soft=.003+min(.038/w,.048)*fan;
  float aperture=1.-smoothstep(radius-soft,radius+soft,abs(h));

  // The type opens out of the cut. Each face is cropped by the very same
  // glass plane it passes through. A short offset keeps the two in tension.
  float face=smoothstep(-aa,aa,h);
  float unfold=1.-exposure;
  vec2 travel=mix(vec2(.009,-.404),vec2(-.071,.796),face);
  vec2 z=q+travel*unfold+vec2(.041,.018)*(face-.72)*(1.-registration);
  float softness=aa*.64+.004*unfold+.002*(1.-registration);
  float pitch=mix(.018,.034,fan);
  float strip=fract(-h/pitch+.5)-.5;
  float glass=aperture*(.18*velocity+.82*fan+.18*fan*fan);
  vec3 ridge=normalize(vec3(-normal*strip,sqrt(.31-strip*strip)));
  vec3 ray=refract(normalize(vec3(q*w,-2.85)),ridge,.665);
  z+=glass*(.055*ray.xy*vec2(1.,.556)+vec2(0.,.007*sin(28.*h*w)));
  vec2 dispersion=normal*(.0016*glass+.001*(1.-registration));
  vec3 inkMask=vec3(letter(z+dispersion,softness),letter(z,softness),letter(z-dispersion,softness));
  inkMask*=smoothstep(.0,.018,abs(h)+.018*registration);

  float ay=p.y-.48*p.x-.08*pointer.y*steer;
  vec3 ice=mix(vec3(.957,.976,.98),vec3(.774,.91,1.),smoothstep(0.,.8,h*1.19));
  vec3 ambient=mix(vec3(.775,.915,.985),vec3(.965,.985,1.),smoothstep(-.72,.35,p.y)*.59);
  ambient+=.055*bell((ay+.35)/.16)-vec3(.088,.034,.016)*bell((ay+.08)/.068)+.04*bell((ay-.26)/.08);
  vec3 paper=mix(ice,ambient,pivot);
  float lower=(1.-face)*(1.-pivot);
  paper-=vec3(.24,.105,.018)*lower*(.19+.61*(1.-registration))*smoothstep(.01,.39,-h);
  vec3 ink=mix(vec3(.017,.147,.218),vec3(.019,.139,.387),pivot);
  ink=mix(ink,vec3(.016,.231,.645),lower*(1.-registration)*.84+.71*glass);
  vec3 col=mix(paper,ink,inkMask);

  float angle=p.y-.643*p.x+.10*pointer.y*steer;
  float shine=band(strip+.428,.033)+.58*band(strip-.364,.065);
  col=mix(col,vec3(.06,.39,.85),glass*(.135+.7*pow(1.-abs(ridge.z),2.)));
  col+=vec3(.34,.55,.75)*glass*(shine*.79+.35*band(angle,.018)+.15*bell(angle/.14));
  float highlight=.31+.55*bell((along+.61-1.14*exposure)/.22)+.32*velocity;
  float caustic=band(h,.0018)+.41*band(h-.005,.002)+.15*band(h,.017);
  col+=vec3(.66,.84,1.)*highlight*caustic*(1.-.89*fan);
  col+=vec3(.16,.27,.33)*bell((h+.015)/(.02+.035*velocity))*(1.-fan);
  col+=vec3(.09,.11,.15)*bell((angle+.1)/.037)*bell(h*w/.21)*fan;
  frag=vec4(col+noise(gl_FragCoord.xy)*.021,1.);
}
