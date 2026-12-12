import * as T from 'three'
import {buildModel} from './models.js'
export const pose=[
// Width scale, pitch, yaw
 [1,.28,.07],[.97,.079,0],[.961,.218,0],[.99,.48,-.17],[.96,.155,.05],[1,.115,-.01],
 [1.095,.136,-.316],[1.052,.14,-.473],[.98,.087,.08],[1,.06,0],[.96,.14,0],[1,.09,.04]
]
export async function loadModels(){
  const bytes=new Uint8Array(await (await fetch('./art/ao.bin')).arrayBuffer())
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 paint; attribute vec3 color; attribute float visibility;
      varying vec3 nrm, base;
      varying float ao; varying vec4 pat;
      void main(){
        nrm=normalMatrix*normal; base=color; ao=visibility;pat=paint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 nrm, base;
      varying float ao; varying vec4 pat;
      float positive(float a){return max(0.,a);}
      void main(){
        vec3 n=normalize(nrm);
        if(n.z<0.)n=-n;
        vec3 sun=normalize(vec3(-.52,.79,.44));
        float diffuse=dot(n,sun);
        float vis=clamp(ao,0.,1.);
        float rim=1.-positive(n.z);
        float gloss=.1+.9*smoothstep(0.,.52,dot(base,vec3(.33)));
        vec3 tone=mix(vec3(.76,.75,.814),vec3(1.095,1.096,1.04),.5+.5*diffuse);
        vec3 pigment=base;
        float x=pat.x,y=pat.y,z=pat.z;
        if(pat.a>.5&&pat.a<1.5){
          float d=min(min(abs(x-.165-.29*y*y),abs(x+.251+.39*y*y)),abs(x+.522));
          pigment=mix(vec3(1.,.986,.964),vec3(.206,.082,.06),smoothstep(.058,.064,d));
          pigment=mix(pigment,base,smoothstep(.075,.082,d));
        }else if(pat.a>1.5&&pat.a<2.5){
          float q=x-.35*y*y;
          float d=min(min(abs(q+.343),abs(q+.192)),abs(q+.037));
          pigment=mix(base,vec3(.076,.676,1.),(1.-smoothstep(.029,.037,d))*smoothstep(-.125,.2,y));
        }else if(pat.a>2.5){
          vec2 v=vec2(x/.608,z/.515)*(1.28-y*.82);
          float a=atan(v.x,v.y);
          float best=length(v),second=3.;
          for(int i=0;i<8;i++){
            float an=float(i)*.785398;
            float d=length(v-.705*vec2(sin(an),cos(an)));
            second=min(second,max(best,d));best=min(best,d);
          }
          float edge=min(abs(.945-length(v)),second-best);
          pigment=mix(vec3(.02,.29,.102),vec3(.263,.79,.17),smoothstep(.025,.132,edge));
          pigment+=vec3(.11,.09,.005)*(1.-smoothstep(.013,.024,abs(edge-.06)));
        }
        vec3 col=pigment*tone;
        col+=vec3(.048,.031,.055)*positive(n.y);
        col*=mix(vec3(.5,.39,.46),vec3(1.),pow(vis,1.12));
        col+=vec3(.046,.094,.08)*positive(-n.y)*vis;
        col+=vec3(.13,.1,.09)*pow(positive(diffuse),4.)*vis*gloss;
        vec3 refl=reflect(vec3(0.,0.,-1.),n);
        float key=positive(dot(refl,sun));
        float lightbox=.19*pow(key,5.)+.35*pow(key,39.)+.52*smoothstep(.973,.995,key);
        float b=positive(dot(refl,normalize(vec3(.51,.73,-.58))));
        lightbox+=.16*pow(b,7.)+.64*pow(b,56.);
        float back=positive(dot(refl,normalize(vec3(-.37,.252,-.89))));
        lightbox+=.42*pow(back,10.);
        float band=pow(positive(1.-abs(refl.y-.38)),24.)*positive(-refl.z);
        col+=vec3(.95,.98,1.)*(lightbox+.29*band)*vis*(.55+.45*gloss);
        col+=pow(rim,2.)*vec3(.27,.4,.51)*(.58+.35*n.y)*vis;
        col+=vec3(.037,.075,.09)*positive(n.x)*vis*gloss;
        gl_FragColor=vec4(col,1.);
      }`
  })
  let offset=0
  return pose.map((entry,i)=>{
    const geo=buildModel(i)
    const count=geo.attributes.position.count
    geo.setAttribute('visibility',new T.Uint8BufferAttribute(bytes.subarray(offset,offset+count),1,true))
    offset+=count
    return new T.Mesh(geo,mat)
  })
}
export function orient(mesh,type,facing,scale,angle=0,pitch=0,yaw=0){
  const [size,rx,ry]=pose[type]
  mesh.scale.set(facing,1,1).multiplyScalar(size*scale)
  mesh.rotation.set(rx+pitch,ry*facing+yaw,angle,'ZXY')
}
