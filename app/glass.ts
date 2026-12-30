import {
  BufferGeometry,
  DataTexture,
  LinearFilter,
  RepeatWrapping,
  Float32BufferAttribute,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import type { View } from './ring';
import { flightPath, socket } from './flight';
import { illumination, radialSamples } from './illumination';

function skylight() {
  const rgb = atob(illumination);
  const data = new Uint8Array((rgb.length / 3) * 4);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    data[j] = rgb.charCodeAt(i);
    data[j + 1] = rgb.charCodeAt(i + 1);
    data[j + 2] = rgb.charCodeAt(i + 2);
    data[j + 3] = 255;
  }
  const light = new DataTexture(data, radialSamples, data.length / (4 * radialSamples));
  light.magFilter = light.minFilter = LinearFilter;
  light.wrapT = RepeatWrapping;
  light.needsUpdate = true;
  return light;
}

// Each fin is a closed, bent lens. Fit the sweep at three sections
// (inner, belly, tip) using the first three harmonics of the rim angles.
const vertexShader = `
  uniform float spin,press,incline;
  uniform vec4 route[42];
  uniform float dial;
  attribute float blade;
  varying vec3 N,world;
  varying vec4 optical;
  varying vec2 polar;
  void main(){
    // Each mark leaves the dial in clockwise sequence. Only the travelling
    // pane opens, turns in depth, and eases into its final overlapping slot.
    vec4 path=dial>0.?route[int(blade*42.+.5)]:vec4(0.,0.,1.,0.);
    float flight=path.z;
    float roll=blade*6.2831853+spin;
    if(flight<1. && dial>0.) roll=6.2831853*${socket}.0/42.;
    vec2 r=vec2(cos(roll),sin(roll));
    float u=position.x,v=position.y,h=position.z;
    // Broaden the outer shoulder without shifting the inner rim. Carry the
    // derivative through the normal transform so the bevel catches light.
    float original=u;
    float load=press*(.5+.5*cos(roll*2.+spin*3.));
    vec3 drift=(vec3(46.2,-25.36,-63.73)
      +vec3(60.09,55.87,24.25)*r.x+vec3(44.97,41.88,30.46)*r.y
      +vec3(-13.79,-1.91,-1.49)*cos(2.*roll)+vec3(-10.72,.89,10.77)*sin(2.*roll)
      +vec3(2.72,4.89,5.31)*cos(3.*roll)+vec3(.99,1.19,.32)*sin(3.*roll))*.004363323
      +vec3(.198,.245,.142+.023*r.x);
    float roundness=smoothstep(.23,.98,r.x+.15*r.y);
    #ifndef WORK_PANE
      float outward=smoothstep(-.25,.25,r.x-.16*r.y);
      roundness*=1.-.66*outward;
    #endif
    float du=1.+roundness*.334*max(u,0.)*(2.-4.*u*u);
    u+=roundness*.334*max(u,0.)*u*(1.-u*u);
    float k=u*1.28;
    float narrow=max(0.,dot(r,vec2(-.25,-.968)));
    float pinch=.148*pow(narrow,6.);
    float bow=.043+.035*r.x;
    float headOn=1.-incline/.67;
    float inside=.21*max(0.,-r.x)-.075*max(0.,r.x)+.169*headOn;
    // The front of each lens extends towards decreasing azimuth. This
    // exposes the leading rim over the pane below it on the left.
    float fan=pow(max(dot(r,vec2(-.703,.711)),0.),3.);
    float lip=min(u,0.), tip=max(u,0.);
    float trim=.093*fan-.021-.103*max(0.,r.x);
    float curl=.128-.239*r.x+.086*r.y+(.23+.131*r.x)*headOn;
    float tail=.039-.021*r.y-.047*r.x+.043*fan-.149*max(0.,r.x)+.425*max(0.,-r.y)*max(0.,r.x)+.024*narrow*narrow;
    #ifndef WORK_PANE
      tail+=outward*(.022+.072*r.y-.065*max(0.,-r.y)+.08*narrow*narrow);
      trim+=outward*(.145-.115*max(0.,-r.y));
    #endif
    float width=.245-.05*u+bow*u*u+inside*lip*lip-(pinch+trim)*tip*tip;
    float dw=-.05+2.*(bow*u+inside*lip-(pinch+trim)*tip);
    #ifndef WORK_PANE
      float joint=dot(r,vec2(.158,.987));
      float joinWidth=1.-.68*pow(max(0.,-joint),8.)-.42*pow(max(0.,joint),9.);
      width*=joinWidth;
      dw*=joinWidth;
      float pad=.125*pow(narrow,8.)+.072*pow(max(0.,joint),8.);
      float root=.13*pow(abs(joint),8.);
      width+=pad*tip*tip*tip*tip+root*lip*lip*lip*lip;
      dw+=4.*(pad*tip*tip*tip+root*lip*lip*lip);
    #endif
    float sweep=.076-.05*r.x+.008*r.y;
    float bend=drift.y+.5*k*(drift.z-drift.x+k*(drift.x+drift.z-2.*drift.y));
    float db=.64*(drift.z-drift.x+2.*k*(drift.x+drift.z-2.*drift.y));
    float a=roll+bend-sweep*u*u*u+(curl-.55*inside)*lip*lip+(.18*pinch+tail*tip*tip)*tip*tip;
    float da=db-dw*v-3.*sweep*u*u+(2.*curl-1.1*inside)*lip+(.36*pinch+4.*tail*tip*tip)*tip;
    float height=68.;
    float t=.5+.5*u;
    float axis=133.-load*8.;
    float radius=251.+axis*u;
    float cant=incline;
    float tilt=cant/.67;
    vec2 radii=vec2(radius+6.-5.*u)-tilt*vec2(0.,53.5-13.5*u);
    vec2 slope=vec2(axis-5.)+tilt*vec2(0.,13.5);
    float extent=-width;
    float thick=12./radius;
    float depth=0.;
    float bridge=0.;
    #ifndef WORK_PANE
      // Roll the broad face outward on the right. Turn the bevel into
      // depth at the two joins so the lens never collapses to a sheet.
      height*=1.-2.*outward;
      thick*=1.-2.*outward;
      depth=52.*outward*(1.-outward);
      bridge=depth*(r.y>0.?3.6:2.2)*r.y;
      float turnBack=.41-.09*u-.185*u*u;
      float bias=smoothstep(-.78,.8,r.x-.09*r.y);
      a-=bias*turnBack;
      da+=bias*(.09+.37*u);
    #endif
    #ifdef WORK_PANE
      // A single broad face, uncurled from the annulus.
      a*=.128;
      da*=.128;
      extent*=.655;
    #endif
    a+=extent*v+thick*h;
    da-=axis/radius*thick*h;
    vec2 normal=vec2(cos(a),sin(a));
    vec2 side=vec2(-normal.y,normal.x);
    float bump=max(0.,dot(normal,vec2(-.82,-.572)));
    float flare=23.*tilt*pow(bump,6.);
    radii+=flare*t;
    slope+=.5*flare;
    vec2 arc=radii*side+normal*t*138.*tilt*pow(bump,5.)*dot(side,vec2(-.82,-.572));
    vec3 p=vec3(normal*radii+vec2(-7.3*(1.-t),2.9-3.9*t)*tilt,height*v+depth*h+bridge);
    vec3 A=vec3(normal*slope+vec2(3.65,-1.95)*tilt+arc*da,0.);
    vec3 B=vec3(arc*extent,height);
    vec3 H=vec3(arc*thick,depth);
    float ct=cos(cant),s=sin(cant);
    mat3 turn=mat3(1.,0.,0.,0.,ct,s,0.,-s,ct);
    p=turn*p;
    #ifdef WORK_PANE
      p-=vec3(255.,3.,0.);
    #endif
    // Inverse transpose of the deformed surface's local Jacobian.
    N=normalMatrix*turn*normalize(-cross(B,H)*original-du*(cross(H,A)*v+cross(A,B)*h));
    polar=vec2(a,t);
    optical=vec4(u,v*height/68.,h,1.);
    world=(modelMatrix*vec4(p,1.)).xyz;
    if(dial>0. && flight<1.){
      float f=path.z;
      float bloom=smoothstep(0.,.76,f);
      float join=smoothstep(.70,1.,f);
      float bank=.43*sin(f*6.2831853);
      vec2 axis=vec2(cos(path.w),sin(path.w));
      vec2 sideAxis=vec2(-axis.y,axis.x);
      float len=mix(.077*dial,89.,bloom);
      float width=mix(1.38,21.,bloom);
      float depth=mix(.7,5.5,bloom);
      vec3 along=vec3(axis,0.);
      vec3 across=vec3(-sideAxis*cos(bank),sin(bank));
      vec3 front=vec3(-sideAxis*sin(bank),-cos(bank));
      vec3 moving=vec3(path.xy,140.*sin(3.14159265*f))
        +along*(original*len)+across*(v*width+bloom*12.*original*original)+front*(h*depth);
      vec3 face=normalize(along*(original/len)+across*(v/width)+front*(h/depth));
      world=mix(moving,world,join);
      N=mix(face,N,join);
      optical.w=mix(.73*bloom,1.,join);
    }
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

const fragmentShader = `
  varying vec3 N,world;
  varying vec4 optical;
  varying vec2 polar;
  uniform sampler2D sky;
  uniform float incline;
  float stripe(float x,float w){float t=x/w;return exp(-t*t);}
  void main(){
    vec3 n=normalize(N);
    vec3 V=normalize(cameraPosition-world);
    vec3 R=reflect(-V,n);
    vec3 T=refract(-V,n,1./1.49);
    float nv=clamp(dot(n,V),0.,1.);
    float fresnel=.039+.961*pow(1.-nv,5.);
    float u=optical.x,v=optical.y,h=abs(optical.z),fold=optical.w;
    float a=polar.x;
    #ifdef WORK_PANE
      a+=2.5;
    #endif
    vec2 spoke=vec2(cos(a+.35),sin(a+.35));
    vec2 tangent=vec2(-spoke.y,spoke.x);
    vec2 shift=vec2(dot(T.xy,spoke),dot(T.xy,tangent));
    vec2 st=vec2(polar.y,a*.159155+.0078125);
    vec3 body=texture2D(sky,st+shift*vec2(.039,.008)).rgb;
    vec3 layer=texture2D(sky,st+shift*vec2(.18,.043)).rgb;
    float rim=1.-smoothstep(.08,.32,h);
    float line=1.-smoothstep(.04,.13+.45*fwidth(h),h);
    vec3 col=mix(body,layer,.09+.24*rim);
    // The adjacent plate seen through the curved face.
    float lower=smoothstep(.02,.87,-spoke.y);
    float key=smoothstep(-.48,1.,dot(spoke,vec2(-.8,.6)));
    float top=key*smoothstep(.72,1.,u);
    float foot=lower*smoothstep(.47,.84,u);
    float back=length(vec2(u,v-.82+.089*R.x+.084*spoke.x));
    float ghost=stripe(back-1.,.026)*foot;
    float pool=.694+.065*spoke.x+.04*R.x+.026*v;
    float caustic=stripe(u-pool,.019)*foot;
    col+=vec3(.25,.198,.024)*stripe(u-pool+.06,.051)*foot;
    float seam=stripe(h-.28,.084);
    col*=1.-.085*seam-.094*stripe(back-.93,.06)*foot-.12*stripe(u-pool+.024,.03)*foot;
    col+=vec3(.28,.23,.091)*(ghost+.7*caustic);
    col+=vec3(.045,.034,.004)*stripe(h-.62,.15);
    col=mix(col,vec3(.93,.98,.96),.19*top);
    // Amber edge absorption and narrow reflections from the light panels.
    float bevel=stripe(h-.19,.068);
    float daylight=.5+.5*sin(4.*a+3.*u+2.*R.y);
    float clear=smoothstep(.55,1.,abs(u));
    vec3 amber=mix(vec3(.48,.287,.0),vec3(1.,.785,.012),.27*key+.67*clear);
    col=mix(col,amber,.82*rim);
    col+=vec3(.21,.156,.004)*line*(.31+.69*daylight);
    col+=vec3(.26,.18,.005)*bevel*(.23+.77*daylight);
    // Multiple internal images of the rim, displaced by the exit ray.
    float lip=h+.1*shift.y+.045*R.z;
    float panel=stripe(lip-.40,.036);
    float band=stripe(lip-.49-.026*sin(15.*u),.048);
    float angle=.5+.5*cos(a*6.+v*9.+R.y*5.);
    col*=1.-.085*stripe(lip-.34,.069)-.117*band*angle;
    col+=vec3(.141,.114,.012)*panel*(1.-angle);
    float inner=stripe(u+.66,.26);
    col+=vec3(.163,.113,.01)*inner*smoothstep(-.12,.68,spoke.x);
    col+=vec3(.144,.096,.007)*inner*stripe(spoke.x,.56)*(1.-lower);
    // Inverted rim behind the front lip near the ground.
    float rear=length(vec2(u+.056+.035*R.x,v-.34+.06*T.y));
    float bottom=foot*smoothstep(.42,.98,lower);
    col+=vec3(.29,.228,.052)*bottom*stripe(rear-1.,.016);
    col*=1.-.13*stripe(rear-.968,.021)*bottom;
    col+=vec3(.195,.151,.018)*bottom*stripe(h-.31,.06);
    col+=vec3(.18,.136,.005)*stripe(h-.18,.105)*clear;
    col*=1.-.081*stripe(h-.307,.089)*smoothstep(-.92,.02,-spoke.x);
    col+=vec3(.149,.121,.043)*bevel*lower;
    col+=vec3(.13,.089,.016)*stripe(u+.64,.27)*stripe(h-.41,.133)*key;
    col*=1.-.07*bottom*stripe(u-.874,.1);
    float glass=clamp(.45+.55*R.y,0.,1.);
    col+=vec3(.095,.074,.02)*stripe(h-.48,.17)*glass;
    col+=vec3(.113,.092,.012)*stripe(u+.28+.13*R.x,.064)*stripe(v-.66,.31);
    col+=vec3(.21,.174,.012)*rim*key;
    col+=vec3(.25,.21,.008)*stripe(h-.275,.13)*clear*key;
    col=mix(col,body,.53*top+.41*smoothstep(.58,1.,-u)*max(.0,spoke.x));
    // Short paths through the exposed edges transmit the pale surroundings.
    float thin=smoothstep(.53,.98,u)*(1.-smoothstep(.07,.41,h));
    col=mix(col,body,.43*thin);
    col=mix(col,vec3(.99,.988,.919),.22*thin*key);
    float bounce=stripe(h+.099*R.y-.46,.152)*stripe(u-.19-.21*R.x,.27);
    col+=vec3(.132,.095,.012)*bounce;
    col*=1.-.117*stripe(h-.308+.04*R.y,.113)*stripe(u+.22,.42);
    float reflectedPool=stripe(u-.719+.032*R.x,.027)*bottom;
    col+=vec3(.26,.185,.01)*reflectedPool;
    col*=1.-.118*stripe(u-.744+.032*R.x,.019)*bottom;
    col+=vec3(.196,.131,.007)*stripe(h-.28,.13)*smoothstep(.63,.96,-u);
    float corner=smoothstep(.48,.94,u)*smoothstep(.22,.84,-spoke.x);
    col=mix(col,body,.39*corner);
    // Small, hard sources and long window strips in the reflected ray.
    float glint=.5+.5*cos(a*7.+R.y*4.+u*8.);
    float window=stripe(h-.224+.03*R.x,.041);
    float shine=window*(.03+.19*glint+.058*glass);
    shine+=.79*window*stripe(u-.5*R.x+.25,.14)*key;
    shine+=.95*stripe(u+.54,.09)*stripe(h-.227,.04)*smoothstep(.31,.87,spoke.x);
    shine+=.71*stripe(h-.248,.041)*stripe(u+.38+.19*R.x,.09);
    shine+=.81*stripe(h-.17,.043)*stripe(u+.47,.27)*glint;
    shine+=.62*stripe(h-.19,.035)*stripe(u-.51,.22)*key;
    shine+=.78*stripe(u+.33+.31*spoke.y,.11)*stripe(h-.21,.031)*smoothstep(.45,.8,spoke.y);
    float focus=stripe(u-.285+.046*R.x,.024)*stripe(h-.64,.054)*stripe(spoke.x+.94,.039)*smoothstep(-.23,.14,-spoke.y);
    focus+=stripe(u-.53,.017)*stripe(h-.52,.026)*stripe(spoke.x-.56,.118)*lower;
    focus+=stripe(u-.33-.046*R.z,.02)*stripe(h-.68,.048)*stripe(spoke.x+.95,.18)*lower;
    focus+=stripe(u-.254-.023*R.x,.022)*stripe(h-.701,.033)*stripe(spoke.x+.86,.14)*lower;
    focus+=stripe(u-.298-.097*R.y,.02)*stripe(h-.44,.033)*stripe(spoke.x+.78,.183)*lower;
    shine+=.92*stripe(h-.256,.041)*stripe(u+.58+.19*R.x,.119)*stripe(spoke.x-.885,.152);
    shine+=.73*stripe(h-.206,.046)*stripe(u-.23+.21*R.y,.042)*stripe(spoke.x+.85,.22);
    float sun=stripe(u+.59,.19)*stripe(h-.226,.041)*stripe(spoke.x-.91,.24);
    // The exposed pane tips pick up the blue of the surroundings.
    float edge=smoothstep(.64,.99,u);
    float left=smoothstep(-.22,.94,-spoke.x);
    float throat=smoothstep(-.36,.61,-u)*left;
    col=mix(col,body,.56*edge+.41*throat);
    col*=1.-.158*throat*stripe(h-.27,.24);
    col+=vec3(.079,.065,.012)*throat*stripe(h-.16,.042);
    col+=vec3(.093,.07,.017)*stripe(h-.329,.22)*edge;
    col=mix(col,vec3(.83,.931,1.),edge*key*.32*(1.-line));
    col+=vec3(.15,.12,.01)*stripe(u-.29,.077)*left*smoothstep(-.26,.36,-spoke.y);
    shine*=1.-.96*throat;
    shine+=.96*stripe(h-.194,.052)*stripe(u-.554-.153*R.y,.18)*left;
    shine+=.38*stripe(h-.237,.053)*stripe(u-.02-.18*R.x,.033)*key;
    focus+=.46*stripe(h-.61,.061)*stripe(u-.285-.043*R.z,.014)*left*smoothstep(-.24,.3,-spoke.y);
    col*=1.-.11*edge*(1.-key)*stripe(h-.218,.097);
    col+=vec3(.19,.146,.013)*stripe(u+.775,.17)*stripe(h-.324,.15);
    shine+=.82*stripe(u+.63+.17*R.x,.158)*stripe(h-.212,.052)*smoothstep(.28,.8,spoke.x);
    col*=1.-.155*edge*line;
    col+=vec3(.215,.172,.015)*stripe(h-.294,.115)*stripe(u-.754,.226)*key;
    col+=vec3(.22,.175,.024)*stripe(h-.212,.056)*lower;
    shine+=.79*stripe(h-.253,.046)*stripe(u-.385+.088*R.y,.093)*lower*left;
    shine+=.74*stripe(h-.211,.041)*stripe(u-.556,.141)*stripe(spoke.x+.35,.31);
    shine*=1.-.64*left*stripe(u+.096,.29);
    // Reflect the illuminated floor through the lower glass. The displaced
    // gold edge doubles at grazing angles, then fades towards the sky.
    float ground=smoothstep(.04,.84,-spoke.y)*smoothstep(.29,.89,u);
    float horizon=u-.687+.076*spoke.x-.034*T.x-.038*R.y;
    float contact=ground*stripe(u-.902,.162)*stripe(spoke.x+.22,.45);
    float foldLine=stripe(horizon,.016);
    float flare=stripe(h-.197-.033*R.z,.031);
    col=min(col,vec3(1.025,.983,1.));
    col.rgb*=1.-.098*contact-.14*ground*stripe(horizon-.014,.019);
    col+=vec3(.246,.2,.065)*foldLine*ground;
    col+=vec3(.047,.039,.01)*ground*stripe(horizon-.15+.13*v,.014);
    col+=vec3(.081,.069,.012)*ground*stripe(v-.21+.031*R.y,.037);
    col+=vec3(.11,.069,.001)*flare*ground;
    shine+=.58*stripe(horizon+.026,.014)*stripe(h-.256,.042)*lower;
    focus+=stripe(h-.461,.028)*stripe(horizon-.003,.019)*lower*stripe(spoke.x-.68,.18);
    // At the portal the rim turns away from the skylight. It reflects the
    // studio panels, retaining amber bands between the sharp glints.
    col*=1.-.08*ground*stripe(h-.41,.14);
    col+=vec3(.112,.084,.016)*ground*stripe(h-.293,.052);
    float portal=1.-incline/.67;
    float innerWall=portal*(1.-smoothstep(-.93,-.23,u));
    float variation=.5+.5*cos(3.*a+4.*R.y);
    col=mix(col,layer,.41*innerWall);
    col*=1.-innerWall*(.14+.22*variation+.13*seam);
    col+=vec3(.38,.29,.035)*innerWall*stripe(h-.22,.092);
    col+=vec3(.13,.09,.02)*innerWall*stripe(h-.455,.093);
    float lamp=stripe(h-.233+.041*R.y,.043);
    float ray=stripe(h-.51+.125*R.y,.075);
    float edgeLight=stripe(h-.15-.04*R.x,.045);
    col*=1.-.11*innerWall*stripe(h-.34,.065);
    col+=vec3(.18,.16,.027)*innerWall*(ray+edgeLight);
    col+=vec3(.15,.095,.012)*portal*stripe(h-.25,.118);
    shine*=1.-.83*portal;
    shine+=portal*(.043+.57*glint)*lamp;
    shine+=portal*edgeLight*stripe(u+.68+.28*spoke.y,.12);
    shine+=portal*stripe(h-.3,.023)*stripe(u+.404-.138*R.y,.056);
    sun*=1.-.76*portal;
    // Adjacent panes cast a second, softer image of each bevel in the glass.
    float facing=smoothstep(-.45,.2,spoke.x);
    float reflection=h+.036*R.x+.035*sin(u*15.+a*11.+R.y*4.);
    float recess=stripe(reflection-.395,.126);
    float shoulder=stripe(reflection-.5,.065);
    float depth=1.-smoothstep(-.86,-.24,u);
    vec3 light=texture2D(sky,st+shift*vec2(.012,.003)).rgb;
    col=mix(col,light,(1.-portal)*(.045+.38*depth)*(1.-.6*rim));
    col*=1.-.045*depth*stripe(h-.4,.18)*(1.-portal);
    float incident=(1.-portal)*(.49+.51*facing)*(1.-smoothstep(.33,.8,u));
    col*=1.-incident*(.19*recess+.087*shoulder)*(.66+.34*glint);
    col+=incident*vec3(.18,.126,.013)*stripe(reflection-.32,.065)*(.15+.85*daylight);
    col+=incident*vec3(.11,.084,.008)*stripe(reflection-.53,.043)*angle;
    col*=1.-.09*incident*stripe(h-.175,.075);
    shine*=1.-.38*depth*(1.-portal);
    shine*=.14+.62*daylight;
    shine+=incident*.8*stripe(h-.24,.062)*stripe(u+.4+.22*R.x-.12*spoke.y,.127);
    shine+=incident*.51*stripe(h-.29,.05)*stripe(u+.3+.3*cos(3.*a+R.y),.14);
    float arch=stripe(h-.28-.055*R.x,.085)*stripe(u+.41,.437);
    shine+=.54*incident*arch*(.55+.45*sin(a*12.+u*9.+R.y*5.));
    col+=vec3(.127,.087,.01)*incident*arch;
    focus*=.81;
    col=mix(col,light,.53*top);
    float split=1.-smoothstep(-.68,-.19,u);
    col=mix(col,light,.58*split*(1.-portal)*(1.-.8*rim));
    col*=1.-.16*stripe(h-.36,.085)*split*(1.-portal);
    col+=vec3(.18,.132,.034)*split*stripe(h-.245,.043)*(1.-portal);
    float sheet=(1.-portal)*(.42+.58*smoothstep(-.82,.28,spoke.x));
    float shade=stripe(h-.42+.07*R.y,.101);
    float caustics=.5+.5*sin(a*21.+u*15.+v*21.+1.7*sin(u*31.+R.x*5.+a*11.));
    float trace=stripe(h-.36+.12*R.y+.05*caustics,.056);
    float causticDepth=stripe(u+.32,.6);
    col*=1.-sheet*causticDepth*(.22*shade+.1*trace)*(.53+.47*caustics);
    col+=sheet*causticDepth*vec3(.24,.169,.022)*trace*(.3+.7*angle);
    shine*=1.-sheet*(.29+.69*caustics);
    shine+=sheet*stripe(h-.214+.018*R.y,.052)*causticDepth*(.25+.71*caustics)*(.42+.58*glint);
    // Expose the short transmitted path at the aperture separately from
    // the longer, amber paths where two curved panes overlap.
    float aperture=stripe(u+.92,.265)*(1.-portal);
    col+=aperture*vec3(.169,.105,.019)*(.6+.4*caustics)*(1.-.98*left);
    col*=1.-left*(1.-portal)*.082*stripe(u+.63,.35);
    col+=vec3(.008,.023,.001)*stripe(u-.28,.2);
    float ghostEdge=stripe(h-.445+.1*T.x+.041*sin(u*18.+R.z*5.),.044);
    float grazing=(1.-portal)*stripe(u-.1,.66);
    col+=ghostEdge*vec3(.144,.106,.009)*grazing*(.3+.7*daylight);
    col-=vec3(.041,.076,.087)*smoothstep(.66,1.,u)*(1.-portal)*key;
    float upper=stripe(spoke.x+.61,.26)*smoothstep(.24,.71,spoke.y)*stripe(u+.72,.31);
    col+=vec3(.124,.09,.013)*upper*(1.-portal);
    col*=1.-.045*stripe(u+.42,.39)*incident*(.23+.77*daylight);
    col+=vec3(.043,.021,.004)*recess*left*(1.-portal);
    // A second image of the amber rim inside the transmitted front face.
    float echo=h+.073*R.y-.053*R.z+.025*sin(28.*u+9.*a);
    float reflectedRim=stripe(echo-.51,.066);
    col*=1.-.148*reflectedRim*(1.-portal)*(.39+.61*caustics)*stripe(u+.14,.786);
    col+=vec3(.18,.142,.025)*stripe(echo-.455,.038)*(.51+.49*angle)*grazing;
    col+=vec3(.108,.09,.024)*stripe(h-.085,.06)*(1.-portal)*stripe(u+.046,.78);
    shine+=.55*stripe(h-.267,.053)*stripe(u+.43+.28*R.y,.071)*(1.-portal);
    // Thin strips of skylight reflect along the exposed upper edges.
    float edgeSky=key*stripe(u-.59,.29)*(1.-portal);
    shine+=edgeSky*stripe(h-.23,.064)*(.2+.72*daylight);
    col*=1.-.085*stripe(h-.32,.072)*edgeSky;
    col*=1.-.123*ground*stripe(u-.86,.135)*stripe(v-.36,.21);
    col+=vec3(.163,.124,.017)*ground*stripe(h-.25,.066);
    float sparkle=clamp(shine+1.3*focus+.79*sun+.045*fresnel,0.,1.);
    vec3 highlight=vec3(1.,1.,mix(.21,.99,smoothstep(.24,.79,sparkle)));
    col=mix(col,highlight,sparkle);
    // The camera focuses past the near facets. Retain the broad reflected
    // light while subduing individual seams before the canvas blur.
    float nearGlass=1.-smoothstep(885.,1870.,cameraPosition.z);
    vec3 spill=mix(body,layer,.53);
    spill=mix(spill,vec3(1.,.80,.086),.3);
    col=mix(col,spill,.64*nearGlass);
    vec3 pale=mix(vec3(1.,.81,.01),vec3(.96,.99,.94),
      clamp(.44*stripe(h-.39,.28)+.33*R.y+.22*key+.26,0.,1.));
    pale=mix(pale,vec3(1.,.72,.001),rim);
    col=mix(pale,col,fold);
    col=mix(vec3(1.,.73,.005),col,smoothstep(0.,.31,fold));
    #ifdef WORK_PANE
      // Without the neighbouring panes the centre transmits the sky.
      float lipLight=stripe(h-.22,.065);
      col+=vec3(.21,.18,.04)*stripe(v+.28,.15);
      col=mix(col,vec3(1.,1.,.88),.68*lipLight+.55*stripe(u-.28+.2*v,.06)*stripe(v+.2,.29));
      float edgeBand=h+.095*R.x;
      float glints=stripe(edgeBand-.36,.022)*stripe(u-.23,.39)
        +stripe(h-.48,.021)*stripe(u+.53,.22)+stripe(v+.32-.1*u,.024)*stripe(u-.31,.024);
      float reflected=stripe(h-.47,.086)*stripe(u-.15,.73);
      float sunbeam=stripe(u-.26+.27*v,.055);
      col=mix(col,vec3(.87,.96,1.),.4*stripe(h-.72,.19));
      col*=1.-.22*reflected-.12*stripe(edgeBand-.28,.04);
      col+=vec3(.14,.113,.03)*stripe(h-.567,.045);
      col=mix(col,vec3(1.,.995,.91),clamp(.82*glints+.22*reflected+.26*sunbeam,0.,1.));
      float opacity=.29+.54*rim+.46*lipLight+.52*stripe(v+.37,.3)+.38*stripe(h-.47,.24);
      gl_FragColor=vec4(col,clamp(opacity+.63*glints+.1*sunbeam,0.,1.));
    #else
      gl_FragColor=vec4(col,1.-.85*fold*(1.-fold)*(1.-rim));
    #endif
  }`;

// One indexed mesh with a closed shell per fin. Concentrate loops near the bevel.
function lenses(count: number) {
  const positions = [],
    ids = [],
    triangles = [];
  const segments = 96;
  const lat = [
    -1.570796, -1.24, -0.93, -0.6, -0.345, -0.21, -0.126, -0.073, -0.033, 0, 0.033, 0.073, 0.126, 0.21,
    0.345, 0.6, 0.93, 1.24, 1.570796,
  ];
  for (let i = 0; i < count; i++)
    for (let j = 0; j < lat.length; j++) {
      const r = Math.cos(lat[j]);
      for (let k = 0; k <= segments; k++) {
        const t = (k * Math.PI * 2) / segments,
          n = ids.length;
        positions.push(r * Math.cos(t), r * Math.sin(t), Math.sin(lat[j]));
        ids.push(i / count);
        if (j && k)
          triangles.push(n - 1, n, n - segments - 1, n - 1, n - segments - 1, n - segments - 2);
      }
    }
  const geometry = new BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('blade', new Float32BufferAttribute(ids, 1));
  return geometry;
}

export function gpu(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  count: number,
  surface = fragmentShader,
) {
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const route = new Float32Array(42 * 4);
  const scene = new Scene(),
    camera = new PerspectiveCamera(12, 1, 1, 20000);
  const uniforms = {
    route: { value: route },
    dial: { value: 0 },
    sky: { value: skylight() },
    incline: { value: 0.67 },
    spin: { value: 0 },
    press: { value: 0 },
  };
  const material = new ShaderMaterial({
    defines: count === 1 ? { WORK_PANE: 1 } : {},
    vertexShader,
    fragmentShader: surface,
    uniforms,
    transparent: true,
  });
  const mesh = new Mesh(lenses(count), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    draw(s: View) {
      camera.position.z = s.distance;
      // Maintain sub-pane depth precision at the long-lens hero distance.
      // Let the near plane follow the camera into the opening on scroll.
      camera.near = Math.max(1, s.distance - 600);
      camera.far = s.distance + 600;
      camera.aspect = s.width / s.height;
      camera.fov = (360 / Math.PI) * Math.atan(s.height / (2 * s.focal));
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] = 1 - (2 * s.cx) / s.width;
      camera.projectionMatrix.elements[9] = (2 * s.cy) / s.height - 1;
      mesh.rotation.set(s.pitch, s.yaw, s.roll, 'ZXY');
      // Open a clear sight line through the fins on the camera move.
      uniforms.incline.value = Math.min(0.67, Math.max(0, -s.pitch * 1.25));
      uniforms.spin.value = s.spin;
      uniforms.press.value = s.press;
      uniforms.dial.value = s.origin?.diameter ?? 0;
      if (s.origin) {
        for (let i = 0; i < count; i++) flightPath(s, i, count, route);
      }
      renderer.render(scene, camera);
    },
    size(w: number, h: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    },
    dispose() {
      mesh.geometry.dispose();
      uniforms.sky.value.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
