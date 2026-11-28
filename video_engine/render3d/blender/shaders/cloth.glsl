// Local quilting bends under one or two supported pressure points.
uniform vec4 cloth_dents[2];

vec3 cloth_offset(vec2 surface_point) {
    vec3 value=vec3(0);
    for(int i=0;i<2;i++) {
        vec4 dent=cloth_dents[i];
        if(dent.z<=0.) continue;
        vec2 delta=surface_point-dent.xy;
        vec2 falloff=vec2(13.0,9.0);
        float depth=dent.z*exp(-dot(delta*falloff,delta));
        value+=vec3(-depth,2.0*depth*falloff*delta);
    }
    return value;
}
