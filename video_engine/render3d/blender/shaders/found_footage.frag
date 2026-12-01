#version 330
uniform sampler2D picture;
uniform vec2 size;
uniform vec4 tape; // autofocus failure, dropout, blackout, exposure
uniform float frame;
in vec2 uv;
out vec4 color;

float hash(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*.1031);
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
}

void main() {
    if(tape.z>.5) {
        color=vec4(0.,0.,0.,1.);
        return;
    }
    vec2 center=uv-.5;
    float radius=dot(center,center);
    vec2 sample_uv=uv;
    if(tape.y>.01) {
        float block=hash(vec2(floor(uv.y*42.),frame+4.));
        if(block>.72) sample_uv.x+=(block-.83)*.17*tape.y;
        float tile=hash(floor(uv*vec2(23.,31.))+frame);
        if(tile>.91) sample_uv=mix(sample_uv,floor(sample_uv*size/13.)*13./size,.72*tape.y);
    }
    vec3 rgb=texture(picture,sample_uv).rgb;
    if(tape.x>.01) {
        vec2 blur=vec2(6.7,4.7)*tape.x/size;
        rgb=rgb*.40+.15*(texture(picture,sample_uv+vec2(blur.x,0.)).rgb
            +texture(picture,sample_uv-vec2(blur.x,0.)).rgb
            +texture(picture,sample_uv+vec2(0.,blur.y)).rgb
            +texture(picture,sample_uv-vec2(0.,blur.y)).rgb);
    }
    vec2 fringe=center*.0038*radius;
    rgb.r=mix(rgb.r,texture(picture,sample_uv+fringe).r,.67);
    rgb.b=mix(rgb.b,texture(picture,sample_uv-fringe).b,.67);
    float luma=dot(rgb,vec3(.2126,.7152,.0722));
    rgb=mix(vec3(luma),rgb,.44)*tape.w;
    float vignette=1.-.73*smoothstep(.04,.48,radius);
    rgb=pow(max(vec3(0.),rgb-.026),vec3(1.17))*vignette;
    float grain=hash(floor(uv*size*.85)+vec2(frame*23.,frame*7.))-.5;
    float fixed_noise=hash(floor(uv*size/vec2(3.1,2.4))+vec2(frame*2.,0.))-.5;
    float line=hash(vec2(floor(uv.y*size.y/4.),frame))-.5;
    float intensity=.050+.027*(1.-smoothstep(.06,.41,luma));
    rgb+=grain*intensity+fixed_noise*.019+line*.007;
    if(tape.y>.01 && mod(floor(uv.y*size.y)+frame*7.,53.)<1.)
        rgb+=.060*tape.y;
    color=vec4(clamp(rgb,0.,1.),1.);
}
