#version 300 es
precision highp float;
uniform vec2 resolution, pointer;
uniform float hold,scroll;
out vec4 frag;

float bell(float x){return exp(-x*x);}
float film(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;}

void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float aspect=resolution.x/resolution.y;
  float x=uv.x-.5-.026*pointer.x;
  float y=1.-uv.y;
  // The sloping cut in the wordmark, stretched through a bank of glass.
  float phase=(x+.5)*mix(8.,19.,smoothstep(.3,1.95,aspect))
              +.15*pointer.x+.46*(1.-scroll);
  float rib=6.283185*phase;
  float bend=.009*sin(rib)+.003*sin(2.*rib+.4)+.017*cos(6.*x+.6);
  float d=y-.18+x*min(.45,aspect*.38)+.16*(1.-scroll)
          -.035*pointer.y-.052*hold+bend;
  float light=.81+.14*cos(rib)+.04*sin(2.*rib);
  vec3 ink=vec3(.012,.042,.10);
  vec3 col=ink+vec3(.006,.033,.077)*bell((y-.56)/.49);
  col+=vec3(.024,.10,.38)*bell((d+.014)/.24);
  col+=vec3(.02,.215,.52)*bell(d/.119)*light;
  col+=vec3(.58,.58,.28)*bell((d-.004)/.062)*light;
  col+=vec3(.08,.09,.045)*bell((d+.008)/.033);
  col=mix(ink,col,.38+.62*smoothstep(.05,.17,y));
  // Reserve the middle of the frame for the invitation.
  col=mix(col,ink,.72*smoothstep(.18,.38,y)*(1.-smoothstep(.39,.61,abs(x))));
  float dust=.74*film(gl_FragCoord.xy)+.32*film(floor(.59*gl_FragCoord.xy));
  frag=vec4(col+.046*dust,1.);
}
