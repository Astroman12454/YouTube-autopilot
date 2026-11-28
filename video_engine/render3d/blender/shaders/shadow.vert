#version 330
layout(std140) uniform Transforms { mat4 poses[256]; };
uniform mat4 camera;
in vec3 position;
in float actor;
void main() { gl_Position = camera * poses[int(actor)] * vec4(position,1); }
