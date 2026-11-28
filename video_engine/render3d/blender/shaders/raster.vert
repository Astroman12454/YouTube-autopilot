#version 330
layout(std140) uniform Transforms { mat4 poses[256]; };
uniform mat4 camera;
uniform mat4 torch_camera;
uniform mat4 hall_camera;
in vec3 position;
in vec3 normal;
in vec3 base;
in vec4 surface;
in float actor;
out vec3 world;
out vec3 local;
out vec3 world_normal;
out vec3 albedo;
out vec4 pbr;
out vec4 torch_uv;
out vec4 hall_uv;
void main() {
    mat4 pose = poses[int(actor)];
    vec4 p = pose * vec4(position, 1);
    world = p.xyz;
    local = position;
    mat3 basis = mat3(pose);
    vec3 scale2 = vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    world_normal = basis * (normal / max(scale2, vec3(.00001)));
    albedo = base;
    pbr = surface;
    torch_uv = torch_camera * p;
    hall_uv = hall_camera * p;
    gl_Position = camera * p;
}
