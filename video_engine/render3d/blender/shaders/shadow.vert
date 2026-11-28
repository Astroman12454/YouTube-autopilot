#version 330
#include "cloth.glsl"
layout(std140) uniform Transforms { mat4 poses[256]; };
uniform mat4 camera;
in vec3 position;
in float material_profile;
in float actor;
void main() {
    vec3 point=position;
    if(material_profile>7.5 && material_profile<8.5) point.z+=cloth_offset(point.xy).x;
    gl_Position=camera * poses[int(actor)] * vec4(point,1);
}
