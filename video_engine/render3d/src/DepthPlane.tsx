/**
 * Parallax 2.5D de una ilustración IA: la imagen se proyecta sobre una malla desplazada por su mapa de profundidad
 * (video_engine/depth_parallax.py) y se filma con una cámara en perspectiva. Lo cercano se mueve más que el fondo.
 *
 * Equivalencia con el Ken Burns plano de Still2D: `zoom`, `x`, `y` significan lo mismo (escala y desplazamiento
 * en px de pantalla), así que los presets de cámara y los keyframes de animation.camera sirven sin cambios.
 * En el plano focal (profundidad 0 = fondo) el encuadre coincide con el de Still2D.
 */
import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

const W = 1080;
const H = 1920;
const FOV = 30;
const Z0 = (H / 2) / Math.tan((FOV / 2) * Math.PI / 180); // distancia a la que el plano llena el cuadro
export const DEPTH_RANGE = 0.16 * Z0;                       // cuánto se acerca lo más cercano (px de mundo)

function useTexture(src: string): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender("depth texture " + src));
  useEffect(() => {
    new THREE.TextureLoader().load(staticFile(src), (t) => {
      // Sin gestión de color: el shader copia los valores sRGB tal cual (igual que <Img>)
      t.colorSpace = THREE.NoColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      setTex(t);
      continueRender(handle);
    }, undefined, () => continueRender(handle));
  }, [src, handle]);
  return tex;
}

const vertex = `
uniform sampler2D depthMap; uniform float range;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += texture2D(depthMap, uv).r * range;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const fragment = `
uniform sampler2D map; varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }`;

const Rig: React.FC<{ zoom: number; x: number; y: number }> = ({ zoom, x, y }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = FOV;
  cam.aspect = W / H;
  cam.near = 10;
  cam.far = Z0 * 3;
  // translate(x,y) scale(zoom) en CSS ≡ cámara a Z0/zoom desplazada -x/zoom, +y/zoom (y de three hacia arriba)
  const cx = -x / zoom, cy = y / zoom;
  cam.position.set(cx, cy, Z0 / zoom);
  cam.lookAt(cx, cy, 0);
  cam.updateProjectionMatrix();
  return null;
};

export const DepthPlane: React.FC<{ image: string; depth: string; zoom: number; x: number; y: number }> =
  ({ image, depth, zoom, x, y }) => {
    const map = useTexture(image);
    const dmap = useTexture(depth);
    const geo = useMemo(() => new THREE.PlaneGeometry(W, H, 96, 170), []);
    if (!map || !dmap) return null;
    return (
      <ThreeCanvas width={W} height={H} gl={{ antialias: false, powerPreference: "high-performance" }}>
        <Rig zoom={zoom} x={x} y={y} />
        <mesh geometry={geo}>
          <shaderMaterial vertexShader={vertex} fragmentShader={fragment} toneMapped={false}
            uniforms={{ map: { value: map }, depthMap: { value: dmap }, range: { value: DEPTH_RANGE } }} />
        </mesh>
      </ThreeCanvas>
    );
  };
