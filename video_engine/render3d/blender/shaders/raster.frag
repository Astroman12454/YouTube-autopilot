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
void main() {
    vec3 n = normalize(world_normal);
    vec3 v = normalize(eye - world);
    float broad = noise3(local * vec3(3.35,3.35,2.15) + world*.12);
    float small = lattice(floor(local*156.0));
    float texture_strength = pbr.w;
    float dirt = mix(1.0,.65 + .67*broad + .13*(small-.5),texture_strength);
    vec3 color = albedo*dirt;
    vec3 illumination = color * mix(vec3(.036,.047,.061),vec3(.079,.091,.107),max(0.0,n.z));
    illumination += color * pbr.z * .48;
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
        if(k!=0 && k!=4) cone *= (1.0-smoothstep(-.56,-.05,world.y));
        if(k==4) cone*=practical.y;
        float amount=point.w*cone/(d2+tint.w);
        if(amount>.001) illumination+=direct_light(n,v,d,tint.rgb*amount,color,pbr.x,pbr.y);
    }
    float dist=length(eye-world);
    illumination=mix(illumination,vec3(.011,.015,.021),min(.23,dist*.012)*practical.z);
    vec3 film=illumination * practical.x;
    film=(film*(2.1*film+.037))/(film*(2.1*film+.62)+.128);
    pixel=vec4(pow(max(film,0.0),vec3(.468)),1);
}
