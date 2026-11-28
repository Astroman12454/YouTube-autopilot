#version 330
in vec3 world;
in vec3 local;
in vec3 world_normal;
in vec3 albedo;
in vec4 pbr;
in vec4 torch_uv;
in vec4 hall_uv;
uniform sampler2DShadow torch_shadow;
uniform sampler2DShadow hall_shadow;
uniform vec3 eye;
uniform vec4 lights[15];
uniform vec3 practical;
uniform float bulb;
uniform float airborne;
uniform float hall_mask;
uniform mat4 torch_camera;
out vec4 pixel;

float lattice(vec3 p) {
    p = fract(p * vec3(.1031,.11369,.13787));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
}
float noise3(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.0-2.0*f);
    vec2 z0=mix(vec2(lattice(i),lattice(i+vec3(0,1,0))),
                vec2(lattice(i+vec3(1,0,0)),lattice(i+vec3(1,1,0))),f.x);
    vec2 z1=mix(vec2(lattice(i+vec3(0,0,1)),lattice(i+vec3(0,1,1))),
                vec2(lattice(i+vec3(1,0,1)),lattice(i+vec3(1,1,1))),f.x);
    return mix(mix(z0.x,z0.y,f.y),mix(z1.x,z1.y,f.y),f.z);
}
float visibility(sampler2DShadow map, vec4 clip, float bias, float radius) {
    vec3 uv = clip.xyz / clip.w * .5 + .5;
    if(clip.w <= 0 || any(lessThan(uv,vec3(0))) || any(greaterThan(uv,vec3(1)))) return 1.0;
    float z = uv.z - bias;
    return .25 * (texture(map,vec3(uv.xy+vec2(-radius,0),z))
                 + texture(map,vec3(uv.xy+vec2(radius,0),z))
                 + texture(map,vec3(uv.xy+vec2(0,-radius),z))
                 + texture(map,vec3(uv.xy+vec2(0,radius),z)));
}
vec3 direct_light(vec3 n, vec3 v, vec3 d, vec3 power, vec3 c, float rough, float metal) {
    float lambert = max(dot(n,d),0);
    vec3 h = normalize(d + v);
    float spec = pow(max(0,dot(n,h)), mix(110.,10.,rough));
    return power * lambert * (c * (1.0-metal*.62) +
                             mix(vec3(.035),c,metal) * spec * mix(2.0,.33,rough));
}
vec3 lit_air(vec3 direction, float distance) {
    // Integrate along the camera ray only to the first surface. The torch shadow
    // map also applies to the medium, so concrete blocks the beam and its dust.
    float range = min(distance, 6.0);
    float scatter = 0.0;
    for (int j=0; j<5; ++j) {
        vec3 p = eye + direction * (range * ((float(j)+.5)/5.0));
        vec3 delta = p - lights[0].xyz;
        float d2 = max(dot(delta,delta),.01);
        float a = dot(delta * inversesqrt(d2),lights[1].xyz);
        float cone = smoothstep(lights[1].w,mix(lights[1].w,1.0,.36),a);
        if (cone>.01) {
            vec4 light_clip = torch_camera * vec4(p,1);
            vec3 uv = light_clip.xyz/light_clip.w*.5+.5;
            float unblocked = texture(torch_shadow,vec3(clamp(uv.xy,0.0,1.0),uv.z-.002));
            scatter += cone*unblocked/(d2+1.18);
        }
    }
    return lights[2].rgb * (scatter*range*lights[0].w*airborne*.059);
}

void main() {
    vec3 n = normalize(world_normal);
    vec3 v = normalize(eye - world);

    float broad = noise3(local * vec3(3.35,3.35,2.15) + world*.12);
    float fine = lattice(floor(local*132.0));
    float close_up = 1.0-smoothstep(.0012,.007,max(length(dFdx(local)),length(dFdy(local))));
    float dirt = pbr.w>.5 ? .81+.33*broad+.045*(fine-.5)*close_up : 1.0;
    float rough = pbr.x;
    if((pbr.w>1.5 && pbr.w<2.5) || (pbr.w>5.5 && pbr.w<6.5)) {
        float worn_tread=step(5.5,pbr.w);
        float aggregate=noise3(world*mix(63.,106.,worn_tread));
        dirt+=(aggregate-.5)*mix(.19,.31,worn_tread)*close_up;
        vec3 dx=dFdx(world),dy=dFdy(world);
        vec3 r1=cross(dy,n),r2=cross(n,dx);
        float det=dot(dx,r1);
        vec3 grad=sign(det)*(dFdx(aggregate)*r1+dFdy(aggregate)*r2);
        n=normalize(n-grad/max(abs(det),.000001)*mix(.00063,.00048,worn_tread)*close_up);
        float runoff = noise3(world*vec3(7.5,7.5,1.1)+broad*.58);
        float damp = smoothstep(.54,.81,runoff);
        dirt *= 1.0-mix(.19,.075,abs(n.z))*damp;
        rough *= 1.0-.34*damp;
    } else if(pbr.w>2.5 && pbr.w<3.5) {
        float grain=noise3(local*vec3(38.,8.,145.));
        dirt += (.20*grain-.07)*close_up;
        rough=mix(rough*.7,rough*1.22,broad);
    } else if((pbr.w>3.5 && pbr.w<4.5) || (pbr.w>7.5 && pbr.w<8.5)) {
        float weave=sin(local.x*720.)*sin((local.y+local.z)*890.);
        dirt+=weave*.062*close_up;
    } else if(pbr.w>4.5 && pbr.w<5.5) {
        vec2 grains=local.xy*156.0;
        vec2 cell=floor(grains);
        float pick=lattice(vec3(cell,9.2));
        vec2 center=.33+.34*vec2(lattice(vec3(cell,2.)),lattice(vec3(cell,5.)));
        float radial=length(fract(grains)-center);
        float size=mix(.10,.25,pick);
        float chip=step(.49,pick)*(1.-smoothstep(size-.045,size+.045,radial));
        dirt += chip*.24*close_up;
        rough *= .96-.14*broad;
    }
    vec3 color = albedo*dirt;
    vec3 illumination = color * mix(vec3(.036,.047,.061),vec3(.079,.091,.107),max(0.0,n.z));
    illumination += color * pbr.z * .48 * (pbr.w>6.5 && pbr.w<7.5 ? bulb : 1.0);
    for(int k=0; k<5; ++k) {
        vec4 point=lights[k*3], direction=lights[k*3+1], tint=lights[k*3+2];
        vec3 ray=point.xyz-world;
        float d2=dot(ray,ray);
        vec3 d=ray*inversesqrt(max(d2,.001));
        float cone=1.0;
        if(k==0) {
            float inner=mix(direction.w,1.0,.44);
            cone=smoothstep(direction.w,inner,dot(-d,direction.xyz));
            if(cone>.002) cone*=visibility(torch_shadow,torch_uv,.001*(1.4-.55*max(dot(n,d),0.0)),.0024);
        }
        if(k==1) {
            cone=pow(max(0.0,dot(-d,direction.xyz)),1.8);
            if(cone>.002) cone*=visibility(hall_shadow,hall_uv,.0010,.0029);
        }
        if(k==2 || k==3) cone=pow(max(0.0,dot(-d,direction.xyz)),1.45);
        if(k!=0 && k!=4) cone *= (1.0-hall_mask*smoothstep(-.56,-.05,world.y));
        if(k==4) cone*=practical.y;
        float amount=point.w*cone/(d2+tint.w);
        if(amount>.001) illumination+=direct_light(n,v,d,tint.rgb*amount,color,rough,pbr.y);
    }
    float dist=length(eye-world);
    if (airborne>0 && lights[0].w>.02) illumination+=lit_air(-v,dist);
    illumination=mix(illumination,vec3(.011,.015,.021),min(.23,dist*.012)*practical.z);
    vec3 film=illumination * practical.x;
    film=(film*(2.1*film+.037))/(film*(2.1*film+.62)+.128);
    pixel=vec4(pow(max(film,0.0),vec3(.468)),1);
}
