import * as THREE from "three";

/** LOS PERSONAJES DE LA CALLE DE CINE (27-12-2026, en prueba con `cine_look`; Luis: «habría que hacer lo mismo con los personajes para que pegaran con el estilo»). El diseño no se toca: mismas
 *  formas, colores y caras. Cambia de qué están hechos: cada pieza sabe si es piel, algodón, franela, vaquero, pelo, cuero o metal, y le da la luz de verdad de los neones y la farola.
 *  El tejido va pegado a la pieza (en su propio espacio, y en brazos y piernas a lo largo del tubo): no resbala al moverse. */
export const MAT = { cotton: 0, denim: 1, skin: 2, hair: 3, leather: 4, metal: 5, flannel: 6, plastic: 7, fur: 8, thing: 9 } as const;
const HSL = { h: 0, s: 0, l: 0 };
const SKIN = new WeakMap<THREE.Object3D, number>();
/** El color de la piel de cada uno: el de su cráneo (la primera pieza de la cabeza). Así un polo salmón no es piel. */
function skinOf(m: THREE.Object3D): number { let top = m; while (top.parent && !(top.parent as THREE.Scene).isScene) top = top.parent; let c = SKIN.get(top); if (c === undefined) { c = -1; top.traverse((o) => { if (c! < 0 && o.userData.head) { const k = o.children.find((q) => (q as THREE.Mesh).isMesh) as THREE.Mesh | undefined, col = (k?.material as THREE.MeshToonMaterial | undefined)?.color; if (col) c = col.getHex(); } }); SKIN.set(top, c); } return c; }
/** De qué está hecha una pieza, por su color y por dónde va. */
export function madeOf(m: THREE.Mesh): number {
  const q = m.material as THREE.MeshToonMaterial; let head = false, hand = false; for (let o: THREE.Object3D | null = m; o; o = o.parent) { if (o.userData.head) head = true; if (o.userData.upright || o.userData.thing) hand = true; }
  const sk = skinOf(m); if (sk < 0 && !head && !m.userData.limb && !m.userData.handRig) return MAT.thing;   // una cosa (la furgoneta, un volante), no alguien: ni tela ni piel
  if (sk >= 0 && q.color && !q.map && !hand) { new THREE.Color(sk).getHSL(HSL, THREE.SRGBColorSpace); if (HSL.s < 0.15 || HSL.h * 360 > 60 && HSL.h * 360 < 340) { const own = q.color.getHex() === sk || m.userData.tuft; q.color.getHSL(HSL, THREE.SRGBColorSpace); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (head && HSL.l < 0.2 && m.geometry.boundingSphere!.radius < 0.1 && !m.userData.ear && m.position.z > 0.15) return MAT.leather; m.geometry.computeBoundingBox(); const bx = m.geometry.boundingBox!.getSize(new THREE.Vector3()), thin = Math.min(bx.x, bx.y, bx.z) * m.matrixWorld.getMaxScaleOnAxis() < 0.03; if (thin && !own && !head) return MAT.cotton; /* los cordones de la sudadera */ if (own || HSL.s < 0.2 && (head || HSL.l < 0.35 || !m.userData.addon)) return MAT.fur; return MAT.cotton; } }   // un animal: pelaje, y el hocico, de cuero
  if (m.userData.beard || m.userData.tuft) return MAT.hair; if (q.color && !q.map && q.color.getHex() === skinOf(m)) return MAT.skin; if (hand) return MAT.plastic; if (q.map) return head ? MAT.cotton : MAT.flannel; if (!q.color) return MAT.cotton;
  q.color.getHSL(HSL, THREE.SRGBColorSpace); const { h, s, l } = HSL, deg = h * 360; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const r = m.geometry.boundingSphere!.radius;
  if (head) return r < 0.13 && (deg < 35 || deg > 340) && l > 0.5 ? MAT.skin : deg > 8 && deg < 62 || s < 0.12 && l < 0.9 ? MAT.hair : MAT.cotton;   // nariz, pelo y gorra
  if (deg > 40 && deg < 58 && s > 0.55 && l > 0.4) return MAT.metal; if (deg > 8 && deg < 50 && l < 0.42 || l < 0.16) return MAT.leather; if (deg > 200 && deg < 235 && l < 0.6 && s > 0.2) return MAT.denim; return MAT.cotton;
}
const inHead = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (o.userData.head) return true; return false; };
/** Lo apunta en la geometría, una vez por pieza: materia y si el tejido sigue el tubo del brazo o la pierna. */
export function tagCast(m: THREE.Mesh) { if (m.userData.cineK) return; m.userData.cineK = true; const g = m.geometry; if (g.attributes.cineK) return; const n = g.attributes.position.count, a = new Float32Array(n * 2), k = madeOf(m), t = m.userData.limb && g.attributes.uv ? 1 : inHead(m) ? -1 : 0; for (let i = 0; i < n; i++) { a[2 * i] = k; a[2 * i + 1] = t; } g.setAttribute("cineK", new THREE.BufferAttribute(a, 2)); }
/** PELO DE VERDAD (28-12-2026): sobre la piel del mapache, la barba y el pelo se dibujan capas cada vez más separadas de la superficie, y de cada una solo quedan los pelitos que llegan a esa altura. La silueta deja de ser
 *  una bola lisa. Los pelos nacen siempre en el mismo punto de la pieza: al moverse van con ella. No escriben distancia: la cara dibujada queda por delante. */
const LAYERS = 14; export const CINE_T = { value: 0 };
export function furOf(m: THREE.Mesh): THREE.InstancedMesh | null {
  if (m.userData.furred || (m as THREE.InstancedMesh).isInstancedMesh) return null; m.userData.furred = true; const a = m.geometry.attributes.cineK; if (!a || a.count < 60) return null; const k = a.getX(0); if (k !== MAT.fur && k !== MAT.hair || m.userData.handRig) return null;
  for (let o: THREE.Object3D | null = m; o; o = o.parent) if (o.userData.foot) return null; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const R = g.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis(); if (R < 0.05) return null;
  const len = Math.min(k === MAT.fur ? 0.026 : m.userData.beard ? 0.03 : 0.018, R * 0.22), mat = (m.material as THREE.Material).clone(); mat.defines = { ...mat.defines, CINE_FUR: "", FUR_LEN: len.toFixed(4), FUR_N: LAYERS.toFixed(1) }; (mat as THREE.MeshToonMaterial).color = (m.material as THREE.MeshToonMaterial).color; mat.depthWrite = false;
  const f = new THREE.InstancedMesh(g, mat, LAYERS), I = new THREE.Matrix4(); for (let i = 0; i < LAYERS; i++) f.setMatrixAt(i, I); f.frustumCulled = false; f.castShadow = false; f.renderOrder = 40; Object.assign(f.userData, { cineK: true, furred: true, noInk: true, caster: false, addon: true }); return f; }
export function cineVertex(v: string) { return v.replace("#include <common>", "#include <common>\nattribute vec2 cineK; varying vec2 cK; varying vec3 cO; varying vec3 cON; varying vec2 cU;\n#ifdef CINE_FUR\nvarying float fH;\n#endif").replace("#include <project_vertex>", "#include <project_vertex>\n cK = cineK; cO = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); cON = normal; cU = uv;").replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef CINE_FUR
{ fH = (float(gl_InstanceID) + 1.) / FUR_N; vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)), dn = (vec3(0., -1., 0.) * mat3(modelMatrix)) / (sc * sc); vec3 pw = position * sc * 24.; vec3 comb = vec3(sin(pw.y * 1.7 + pw.z), sin(pw.z * 1.3 + pw.x * 2.1), sin(pw.x * 1.9 + pw.y)) * .5; transformed += (normal / sc * fH + (dn * .42 + comb / sc * .3) * fH * fH) * FUR_LEN; }
#endif`); }
export function cineFragment(f: string) { return f.replace("void main() {", `varying vec2 cK; varying vec3 cO; varying vec3 cON; varying vec2 cU; uniform float cineT; uniform float cineDay; uniform vec3 cineTint;
  #ifdef CINE_FUR
  varying float fH;
  #endif
  vec3 ch3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float ch(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1., 0.)), f.x), mix(ch(i + vec2(0., 1.)), ch(i + vec2(1., 1.)), f.x), f.y); }
  float cf(vec2 p){ return .53 * cn(p) + .27 * cn(p * 2.03 + 7.1) + .2 * cn(p * 4.1 + 3.7); }
  float cineOwn(vec3 p, vec3 n){ vec3 c = (celM * vec4(p + n * .012, 1.)).xyz * .5 + .5; if (celSize < 1. || c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. || c.z < 0.) return 1.; float s = 0., w = 0., d = 4.5 / celSize;
    for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) { vec2 o = vec2(float(x), float(y)); float g = exp(-dot(o, o) * .16); s += g * smoothstep(-.004, .001, texture2D(celMap, c.xy + o * d).x - c.z); w += g; } return s / w; }
  float cggx(float nh, float a){ a *= a; float d = nh * nh * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d); }
  void main() {`); }
/** La luz: principal suave desde la cámara, los neones y la farola de la calle, el cielo y lo que rebota del suelo mojado. */
export const CINE_CAST_GLSL = `
	{ vec3 V = normalize( vViewPosition ), P = - vViewPosition, nr = normal, alb = diffuseColor.rgb, an = abs( normalize( cON ) ); float kind = floor( cK.x + 0.5 ), H = 0., rough = 0.85, F0 = 0.04, fuzz = 0., soft = 0.12, metal = 0.;
		vec2 q = cK.y > 0.5 ? cU * vec2( 0.62, 0.68 ) : an.y > 0.8 ? cO.xz : vec2( atan( cO.x, cO.z ) * 0.27, cO.y ); vec2 px = fwidth( q ); float fine = 1. - smoothstep( 0.0025, 0.007, min( px.x, px.y ) );
		#ifdef CINE_FUR
		{ vec3 fp = cO * 175., id = floor( fp ), rn = ch3( id ), c = fract( fp ) - 0.5 - ( rn - 0.5 ) * 0.45; float up1 = 0.42 + 0.58 * rn.x * ( 0.55 + 0.6 * cf( q * 13. ) ); if ( length( c ) > 0.62 * ( 1. - 0.72 * fH ) || fH > up1 ) discard; alb *= mix( 0.62, 1.42, fH ) * ( 0.84 + 0.32 * rn.y ); }   // cada celdilla, un pelo: de distinto largo, oscuro en la raíz y claro en la punta
		#endif
		// arrugas de la tela: pliegues blandos y anchos, más marcados abajo de cada pieza
		float fold = cf( q * vec2( 9., 15. ) + 3. ), crease = 1. - abs( 2. * cf( q * vec2( 6., 13. ) + 11. ) - 1. );
		if ( kind < 0.5 ) { float wv = sin( q.x * 640. ) * sin( q.y * 640. ); H = 0.009 * fold + 0.00012 * wv * fine; alb *= ( 0.84 + 0.3 * fold ) * ( 1. + 0.05 * wv * fine ); fuzz = 0.3; }
		else if ( kind < 1.5 ) { float tw = sin( ( q.x + q.y ) * 520. ), wear = smoothstep( 0.52, 0.75, cf( q * 7. + 21. ) ); H = 0.011 * crease * crease + 0.0002 * tw * fine; alb = mix( alb, alb * 1.55 + 0.035, wear * 0.55 ); alb *= ( 0.8 + 0.35 * cf( q * vec2( 130., 24. ) ) ) * ( 1. + 0.16 * tw * fine ); fuzz = 0.16;
			if ( cK.y > 0.5 ) { float su = abs( fract( cU.x * 2. + 0.5 ) - 0.5 ) * 0.31, st = smoothstep( 0.0035, 0.0018, abs( su - 0.007 ) ) * step( 0.36, fract( q.y * 95. ) ); alb *= 1. - 0.35 * smoothstep( 0.004, 0.0, su ); H -= 0.002 * smoothstep( 0.005, 0.0, su ); alb = mix( alb, vec3( 0.62, 0.36, 0.12 ), 0.75 * st * fine ); } }   // la costura de los lados, con su pespunte

		else if ( kind < 2.5 ) { float mo = cf( q * 22. ); H = 0.0008 * cf( q * 95. ); alb *= mix( vec3( 1.03, 0.95, 0.93 ), vec3( 1., 1.02, 1.01 ), mo ); rough = 0.44 + 0.14 * mo; soft = 0.5; F0 = 0.035; float thin = pow( 1. - max( dot( normal, V ), 0. ), 2. ); alb = mix( alb, alb * vec3( 1.12, 0.78, 0.7 ), 0.45 * thin + 0.25 * smoothstep( 0.5, 0.8, cf( q * 6. + 31. ) ) ); H += 0.00035 * cn( q * 420. ) * fine; }
		else if ( kind < 3.5 ) { float st = cf( vec2( q.x * 170. + 2.5 * cn( q * 16. ), q.y * 9. ) ); H = 0.006 * st; alb *= 0.5 + 1.0 * st; rough = 0.42; soft = 0.25; fuzz = 0.12; }
		else if ( kind < 4.5 ) { float gr = cf( q * 70. ); H = 0.0012 * gr + 0.004 * smoothstep( 0.62, 0.8, cf( q * vec2( 14., 34. ) ) ); alb *= 0.65 + 0.55 * cf( q * 11. ); rough = 0.3 + 0.2 * gr; F0 = 0.05; }
		else if ( kind < 5.5 ) { rough = 0.24; metal = 1.; }
		else if ( kind < 6.5 ) { float wv = sin( q.x * 460. ) * sin( q.y * 460. ); H = 0.010 * fold + 0.0002 * wv * fine; alb *= ( 0.84 + 0.3 * fold ) * ( 1. + 0.1 * wv * fine ); fuzz = 0.42; rough = 0.95; }
		else if ( kind < 7.5 ) { rough = 0.32; }
		else if ( kind > 8.5 ) { float mx = max( alb.r, max( alb.g, alb.b ) ), sa = ( mx - min( alb.r, min( alb.g, alb.b ) ) ) / max( mx, 0.001 ); rough = mix( 0.62, 0.34, smoothstep( 0.35, 0.05, sa ) ); if ( mx < 0.05 ) rough = 0.7; alb *= 0.95 + 0.1 * cf( q * 3. ); H = 0.0002 * cf( q * 60. ) * fine; }
		else { vec2 f = vec2( q.x * 150. + 5. * cn( q * 26. ), q.y * 34. + 2. * cn( q * 19. + 4. ) ); float st = cf( f ), tuft = cf( q * vec2( 34., 20. ) + 5. ); H = 0.007 * st + 0.008 * tuft; alb *= ( 0.5 + 0.75 * st ) * ( 0.72 + 0.5 * tuft ); alb += 0.02 * st; rough = 0.9; soft = 0.3; fuzz = 0.55; }   // pelo corto: mechones y puntas
		float bead = 0.; if ( cineDay < 0.5 && ( kind > 1.5 && kind < 2.5 || kind > 3.5 && kind < 5.5 || kind < 0.5 && cK.y < -0.5 ) ) {   // gotas de lluvia: aparecen, resbalan un poco y se van
			for ( int k = 0; k < 2; k ++ ) { float s = k == 0 ? 0.03 : 0.017; vec2 g = q / s + float( k ) * 3.7; vec2 id = floor( g ); float r1 = ch( id + 0.5 ), life = fract( r1 * 7. + cineT * ( 0.1 + 0.12 * r1 ) ), on = step( kind > 1.5 && kind < 2.5 ? 0.86 : 0.72, ch( id + 9. ) ) * smoothstep( 0., 0.12, life ) * smoothstep( 1., 0.75, life ); vec2 c = fract( g ) - vec2( 0.3 + 0.4 * r1, 0.72 - 0.42 * life * life ); c.y *= c.y > 0. ? 0.75 : 1.; float rd = 0.1 + 0.09 * ch( id + 4. ), d = length( c ) / rd; float b = on * ( 1. - smoothstep( 0.7, 1., d ) ); bead = max( bead, b ); H += on * 0.0035 * sqrt( max( 1. - d * d, 0. ) ); } }
		{ vec3 sx = dFdx( P ), sy = dFdy( P ), r1 = cross( sy, nr ), r2 = cross( nr, sx ); float det = dot( sx, r1 ), lim = 0.6 * length( sx ); vec3 gr = sign( det ) * ( clamp( dFdx( H ), - lim, lim ) * r1 + clamp( dFdy( H ), - lim, lim ) * r2 ); nr = normalize( abs( det ) * nr - gr * 0.85 ); }
		vec3 upV = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ); float up = dot( nr, upV ), rain = ( 1. - cineDay ) * smoothstep( 0.1, 0.85, up ) * ( kind > 1.5 && kind < 2.5 ? 0.5 : 0.75 ); alb *= mix( 1., 0.72, rain * step( 0.01, abs( kind - 2. ) ) ); bool cloth = kind < 1.5 || kind > 5.5 && kind < 6.5 || kind > 7.5 && kind < 8.5; rough = mix( rough, cloth ? 0.52 : 0.26, rain * ( kind > 1.5 && kind < 3.5 ? 0.35 : 0.8 ) );   // lo que mira al cielo está mojado
		vec3 dif = vec3( 0. ), spe = vec3( 0. ), sp = mix( vec3( F0 ), alb, metal ); rough = mix( rough, 0.12, bead ); alb *= 1. - 0.12 * bead; float a = max( rough * rough, 0.02 ), face = gl_FrontFacing ? 1. : 0., own = mix( 0.35, cineOwn( P, normal ), face ), nv = max( dot( nr, V ), 0.001 ), fr = pow( 1. - nv, 5. );
		vec3 bleed = kind > 1.5 && kind < 2.5 ? vec3( 1., 0.34, 0.2 ) : vec3( 1. );
		#define CINE_L( Ld, Lc, Sh ) { float nl = dot( nr, Ld ), wr = max( ( nl + soft ) / ( 1. + soft ), 0. ), hd = max( nl, 0. ); vec3 w3 = mix( vec3( hd ), vec3( wr ), bleed ) ; dif += Lc * w3 * mix( Sh, 1., 0.0 ); vec3 hv = normalize( Ld + V ); float nh = max( dot( nr, hv ), 0. ), vh = max( dot( V, hv ), 0. ); spe += Lc * hd * Sh * ( sp + ( 1. - sp ) * pow( 1. - vh, 5. ) ) * cggx( nh, a ) / ( 4. * mix( nv, 1., 0.35 ) * mix( hd, 1., 0.35 ) ) * 3.1416; dif += Lc * fuzz * pow( 1. - nv, 3. ) * ( 0.25 + 0.75 * hd ) * Sh; }
		CINE_L( celKey, mix( vec3( 0.6, 0.5, 0.47 ), vec3( 0.74, 0.70, 0.64 ), cineDay ), mix( mix( 0.16, 0.3, cineDay ), 1., own ) )
		if ( cineDay > 0.5 ) { vec3 sd = normalize( ( viewMatrix * vec4( - 0.42, 0.55, - 0.72, 0. ) ).xyz ); CINE_L( sd, vec3( 0.75, 0.62, 0.44 ), 1. ) }   // el sol de la ventana, por detrás
		#if NUM_POINT_LIGHTS > 0
			IncidentLight pl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { getPointLightInfo( pointLights[ i ], P, pl ); CINE_L( pl.direction, ( pl.color * mix( 1.5, 0.05, cineDay ) ), 1. ) }
			#pragma unroll_loop_end
		#endif
		#if NUM_SPOT_LIGHTS > 0
			IncidentLight sl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) { getSpotLightInfo( spotLights[ i ], P, sl ); CINE_L( sl.direction, ( sl.color * 0.4 ), 1. ) }
			#pragma unroll_loop_end
		#endif
		vec3 sky = mix( vec3( 0.13, 0.075, 0.12 ), vec3( 0.15, 0.19, 0.31 ), 0.5 + 0.5 * up ) * mix( 0.6, 1., own ); sky = mix( sky, mix( vec3( 0.34, 0.27, 0.21 ), vec3( 0.40, 0.42, 0.44 ), 0.5 + 0.5 * up ) * mix( 0.7, 1., own ), cineDay );
		vec3 wr = normalize( inverseTransformDirection( reflect( - V, nr ), viewMatrix ) ); float sh = mix( 26., 2., rough ); vec3 env = mix( vec3( 0.03, 0.025, 0.04 ), vec3( 0.07, 0.09, 0.17 ), smoothstep( -0.1, 0.7, wr.y ) );
		env += vec3( 1.5, 0.18, 0.75 ) * pow( max( dot( wr, normalize( vec3( - 0.6, 0.35, - 0.35 ) ) ), 0. ), sh ) + vec3( 0.1, 0.85, 1.3 ) * pow( max( dot( wr, normalize( vec3( 0.65, 0.4, - 0.3 ) ) ), 0. ), sh ) + vec3( 1.3, 0.75, 0.3 ) * pow( max( dot( wr, normalize( vec3( - 0.1, 0.75, 0.5 ) ) ), 0. ), sh );
		env = mix( env, mix( vec3( 0.2, 0.16, 0.12 ), vec3( 0.42, 0.44, 0.46 ), smoothstep( -0.3, 0.6, wr.y ) ) + vec3( 1.6 ) * pow( max( dot( wr, normalize( vec3( - 0.25, 0.4, 0.88 ) ) ), 0. ), sh * 2. ), cineDay );
		reflectedLight.directDiffuse = alb * ( 1. - 0.6 * metal ) * ( dif + sky ); reflectedLight.directSpecular = min( spe, vec3( cloth ? 0.35 : 0.9 ) ) * smoothstep( 0.02, 0.2, nv ) * face + env * mix( 1., 0.15, rough ) * ( sp + ( 1. - sp ) * fr * ( 1. - rough ) ) * mix( 0.4, 1., own ) * face * ( cloth || kind > 2.5 && kind < 3.5 ? 0.45 : 1. );
		// el neón que asoma por detrás dibuja el borde: rosa por la izquierda, cian por la derecha
		{ float e = pow( 1. - max( dot( normal, V ), 0. ), 2.6 ), sx = normal.x; reflectedLight.directDiffuse += e * face * ( kind > 2.5 && kind < 3.5 ? 0.4 : 1. ) * ( alb * 0.7 + 0.16 ) * mix( vec3( 1.7, 0.2, 0.85 ) * smoothstep( 0.1, 0.9, - sx ) + vec3( 0.12, 1.0, 1.5 ) * smoothstep( 0.1, 0.9, sx ), vec3( 0.95, 0.80, 0.55 ) * smoothstep( 0.1, 0.9, - sx ) + vec3( 0.42, 0.46, 0.5 ) * smoothstep( 0.2, 0.95, sx ), cineDay ) * 1.25; }
		reflectedLight.directDiffuse *= cineTint; reflectedLight.directSpecular *= cineTint;
	}`;
