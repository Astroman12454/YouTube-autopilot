import { CINE_DAY, CINE_TINT } from "./CineStreet"; import { CINE_SET_GLSL, CINE_SET_HELP } from "./CineSet";
import { CINE_CAST_GLSL, CINE_T, cineFragment, cineVertex, furOf, tagCast } from "./CineCast";
import * as THREE from "three";
import { crisp } from "./Hd";
import { has } from "./upgrades";

/** ACABADO DE SERIE DE DIBUJOS (24-12-2026, Luis: «mejorar los gráficos hasta que parezca un dibujo animado, que parezca que es una serie»).
 *
 *  Hasta ahora los personajes eran figuras de plástico con luz de estudio: degradados, brillos, bordes con reflejo, y una tinta hecha de dos sitios a la vez
 *  (una cáscara negra alrededor de cada pieza y otra línea buscada en la imagen) que salía doble, a trozos y con puntos. En una serie pasa otra cosa:
 *    1. COLOR PLANO. Cada color tiene dos tonos y ya: el suyo y su sombra, con el corte limpio. Lo decide la luz principal, no veinte luces sumadas.
 *    2. UNA SOLA LÍNEA. Continua, redonda y del mismo grosor: gorda en la silueta del personaje, más fina entre sus colores, y fina y del color de la
 *       pieza en el fondo. Se saca de la imagen: dónde cambia la pieza (cada color lleva su número), dónde salta la distancia y dónde hay un pliegue.
 *    3. EL FONDO ES UN FONDO. Tonos suaves, línea ligera: el personaje se despega sin necesidad de halos.
 *  Todo va en los materiales y en el pase final: vale para lo ya hecho y para lo que se haga, sin tocar ningún modelo. */

/** Número de cada color, guardado en el alfa de la imagen: 0,4 lo menudo del fondo que va sin línea (hierba, florecillas: `softMaterial`); 0,45 lo de alambre (`userData.thin`), con una línea fina; 0,52–0,98 lo que da luz propia (pantallas, tulipas, neones); 1–1,5 el sitio; 1,5–2 la gente y los animales del sitio; 2–3 el reparto (y dentro de su número, un paso para cada brazo); 3,5, lo pintado en la cara (ahí no hay línea que buscar). */
const ID_GLSL = `
	#ifdef CEL_PAINT
	gl_FragColor.a = 3.5;
	#endif
	#if defined( OPAQUE ) && ! defined( CEL_PAINT )
	{ vec3 idc = diffuse;
	#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
		idc *= vColor.rgb;
	#endif
		float celN = dot( idc, vec3( 17.13, 41.97, 73.51 ) ) + 0.137;
	#ifdef USE_MAP
		celN += 0.29;   // una tela estampada y una lisa pueden tener el mismo color de base (la camisa de cuadros sobre la camiseta blanca): son dos prendas
	#endif
		celN = 0.46 * fract( celN );
	#if defined( CEL_THIN )
		gl_FragColor.a = 0.45;
	#elif defined( CEL_CAST )
		gl_FragColor.a = 2.0234375 + 0.009765625 * floor( celN * 212. );   // 98 números, de cinco en cinco pasos de los que caben en la imagen (1/512)
		#ifdef CEL_LIMB
			gl_FragColor.a += 0.001953125 * float( CEL_LIMB );   // y los de en medio: 1 y 2, cada manga; 3 y 4, cada mano
		#endif
	#elif defined( CEL_EXTRA )
		gl_FragColor.a = 1.52 + celN;
	#elif defined( CEL_SOFT )
		gl_FragColor.a = 0.4;
	#elif defined( CEL_LAMP )
		gl_FragColor.a = 0.52 + celN;
	#else
		gl_FragColor.a = CEL_BASE + celN;
	#endif
	}
	#endif`;

/** Luz de dibujo: sustituye a la suma de luces de Three (que era lo más caro de cada píxel). */
const LIGHT_GLSL = `
	{	// luz de dibujo (Cel.ts)
		vec3 celP = - vViewPosition, amb = ambientLightColor, key = vec3( 0. ), lamps = vec3( 0. ); float sun = 0., lit = 0., sh = 1.;
		#if defined( CEL_TIDY ) && ! defined( CEL_CAST ) && ! defined( CEL_EXTRA )
			// FONDO LIMPIO (26-12-2026): una cosa redonda, dos tonos (su color y su sombra); una cara plana, su tono entero. Antes cada luz ponía sus propias bandas y un cubo de basura tenía seis grises
			float celUp = dot( normal, normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) ), celFlat = 1. - smoothstep( 0.00001, 0.00006, max( length( dFdx( normal ) ), length( dFdy( normal ) ) ) );   /* plana de verdad (una pared, la cara de una caja): en una curva muy abierta vista de cerca (una piedra, el capó, una bañera) cada triángulo daba un tono y la luz salía a escalones (31-12-2026) */
			#define CEL_TAKES ( receiveShadow || celUp > 0.8 )
		#else
			#define CEL_TAKES receiveShadow
		#endif
		#if NUM_HEMI_LIGHTS > 0
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
				#if defined( CEL_CAST ) || defined( CEL_EXTRA )
				amb += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, 0.66 );
				#elif defined( CEL_TIDY )
				amb += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, mix( 0.62, celSteps( 0.5 * celUp + 0.5 ), celFlat ) );
				#else
				amb += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, celSteps( 0.5 * dot( normal, hemisphereLights[ i ].direction ) + 0.5 ) );
				#endif
			}
			#pragma unroll_loop_end
		#endif
		#if NUM_DIR_LIGHTS > 0
			#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			DirectionalLightShadow dls;
			#endif
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
				{ float nl = dot( normal, directionalLights[ i ].direction );
				#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
					dls = directionalLightShadows[ i ];
					#if defined( CEL_CAST ) || defined( CEL_EXTRA )
					// al personaje no le cae encima la sombra del sitio: lo que se tapa a sí mismo lo mira en su propio mapa (celOwn, abajo)
					#else
					sh = CEL_TAKES && nl > 0. ? getShadow( directionalShadowMap[ i ], dls.shadowMapSize, dls.shadowIntensity, dls.shadowBias, dls.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
					#endif
					#if ! defined( CEL_CAST ) && ! defined( CEL_EXTRA )
					sh = celCut( sh, 0.5 );
					#endif
					// el borde de la sombra, limpio: cortar por la mitad la penumbra da un contorno suave, sin escalones
					#if defined( CEL_CAST ) || defined( CEL_EXTRA )
					key += directionalLights[ i ].color * 0.78; sun += 1.;
					#elif defined( CEL_TIDY )
					key += directionalLights[ i ].color * mix( 0.62 * celCut( nl, 0.12 ), celBand( nl ), celFlat ) * sh; sun += 1.;
					#else
					key += directionalLights[ i ].color * celBand( nl ) * sh; sun += 1.;
					#endif
				#else
					#if defined( CEL_CAST ) || defined( CEL_EXTRA )
					amb += directionalLights[ i ].color * 0.4;
					#elif defined( CEL_TIDY )
					amb += directionalLights[ i ].color * mix( 0.4, celBand( nl ), celFlat );
					#else
					amb += directionalLights[ i ].color * celBand( nl );
					#endif
				#endif
				}
			}
			#pragma unroll_loop_end
		#endif
		#if NUM_POINT_LIGHTS > 0
			IncidentLight pl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
				getPointLightInfo( pointLights[ i ], celP, pl );
				#if defined( CEL_CAST ) || defined( CEL_EXTRA )
				lamps += pl.color * 0.5;
				#else
				lamps += pl.color * max( dot( normal, pl.direction ), 0. );
				#endif
			}
			#pragma unroll_loop_end
		#endif
		#if NUM_SPOT_LIGHTS > 0
			IncidentLight sl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
				getSpotLightInfo( spotLights[ i ], celP, sl );
				#if defined( CEL_CAST ) || defined( CEL_EXTRA )
				lamps += sl.color * 0.5;
				#else
				lamps += sl.color * max( dot( normal, sl.direction ), 0. );
				#endif
			}
			#pragma unroll_loop_end
		#endif
		#if defined( CEL_CAST ) || defined( CEL_EXTRA )
			// una sola luz de estudio para el reparto, casi de frente y del lado del sol: la cara iluminada y la sombra en el borde, como en una hoja de
			// modelo; y con la misma luz, la que hacen la visera, la barbilla y los brazos
			lit = celCut( dot( normal, celKey ), 0.06 ) * celOwn( celP, normal );
			vec3 full = ( amb + key + lamps ) * RECIPROCAL_PI;
			full = mix( full, vec3( dot( full, vec3( 0.3, 0.5, 0.2 ) ) ), 0.72 * clamp( ( full.b - full.r ) / max( full.b, 0.01 ), 0., 1. ) );   // de noche la piel se quedaba gris violeta: el azul de la luna, a medias
			full *= clamp( 0.74 / max( dot( full, vec3( 0.3, 0.5, 0.2 ) ), 0.01 ), 1., 1.9 );   // de noche se tiñe de azul, pero al personaje se le ve la cara: en los dibujos nadie se queda a oscuras
			float top = max( full.r, max( full.g, full.b ) ); if ( top > 1.12 ) full *= ( 1.12 + min( ( top - 1.12 ) * 0.25, 0.25 ) ) / top;
			reflectedLight.directDiffuse = diffuseColor.rgb * full * mix( CEL_SHADE, CEL_LIT, lit );
		#else
			vec3 all3 = ( amb + key + lamps ) * RECIPROCAL_PI; float top = max( all3.r, max( all3.g, all3.b ) ); if ( top > 1.15 ) all3 *= ( 1.15 + min( ( top - 1.15 ) * 0.3, 0.3 ) ) / top;   // como mucho, 0,3 de más: en un dibujo una bombilla no quema el cartel que tiene detrás («POPCORN $19» con un sol en medio, 27-12-2026)
			reflectedLight.directDiffuse = diffuseColor.rgb * all3;
		#endif
	}`;

const HELP_GLSL = `
	float celCut( float x, float at ) { float w = max( fwidth( x ) * 0.8, 0.004 ); return smoothstep( at - w, at + w, x ); }
	#if defined( CEL_CAST ) || defined( CEL_EXTRA )
	uniform sampler2D celMap; uniform mat4 celM; uniform vec3 celKey; uniform float celSize; uniform float celGap; uniform vec3 celShade; uniform vec3 celTint;
	/* la sombra del personaje y el color de su luz; sin enganchar (0), los de siempre */
	#define CEL_SHADE ( celShade + vec3( 0.56, 0.5, 0.64 ) * step( celShade.x, 0.0001 ) )
	#define CEL_LIT ( celTint + vec3( 1. ) * step( celTint.x, 0.0001 ) )
	/* le da la luz: no tiene nada delante, o lo tiene a más de un palmo. La sombra de una mano o de un vaso a treinta centímetros caía en medio de la barriga, suelta, y parecía una mancha en la camiseta (31-12-2026); la de la visera, la barbilla o el brazo apoyado va pegada a lo que la hace */
	float celFree( float z, float m ) { return max( step( z, m ), step( celGap, z - m ) ); }
	/* lo que el reparto se tapa a sí mismo, visto desde la luz de estudio: 36 lecturas en forma de tienda; al cortarla por la mitad el borde sale curvo, sin dientes de sierra */
	float celOwn( vec3 p, vec3 n ) {
		vec3 c = ( celM * vec4( p + n * 0.006, 1. ) ).xyz * 0.5 + 0.5; if ( celSize < 1. || c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. || c.z < 0. ) return 1.;
		float d = 1. / celSize, s = 0.; vec2 q = c.xy * celSize - 0.5, f = fract( q ), b = ( floor( q ) + 0.5 ) * d;
		for ( int y = - 2; y < 4; y ++ ) { float wy = 3. - abs( float( y ) - f.y ); for ( int x = - 2; x < 4; x ++ ) s += ( 3. - abs( float( x ) - f.x ) ) * wy * celFree( c.z, texture2D( celMap, b + vec2( float( x ), float( y ) ) * d ).x ); }
		return celCut( s / 81., 0.5 );
	}
	#endif
	/* luz del cielo por escalones: por arriba, de lado y por debajo (en el fondo, con el corte blando, como pintado) */
	float celSteps( float w ) { return mix( mix( 0.12, 0.62, smoothstep( 0.2, 0.3, w ) ), 1., smoothstep( 0.78, 0.9, w ) ); }
	float celBand( float nl ) { return mix( mix( 0., 0.52, smoothstep( 0.02, 0.12, nl ) ), 0.86, smoothstep( 0.56, 0.68, nl ) ); }`;

let done = false;
/** Cambia los sombreadores de Three antes de que se compile el primero. */
export function installCel() {
  if (done) return; done = true; const L = THREE.ShaderLib as unknown as Record<string, { fragmentShader: string }>;
  for (const k of ["physical", "standard", "toon", "lambert", "phong", "basic"]) { const l = L[k]; if (!l || l.fragmentShader.includes("celN")) continue; let f = l.fragmentShader;
    const a = f.search(/#include <lights_(?:physical|toon|lambert|phong)_fragment>/), end = "#include <lights_fragment_end>", b = f.indexOf(end);
    if (a > 0 && b > a) f = f.slice(0, a) + (has("cine_look") ? `
#ifdef CINE_PBR
${f.slice(a, b + end.length)}
#elif defined( CEL_CAST ) || defined( CEL_EXTRA )
${CINE_CAST_GLSL}
#else
${CINE_SET_GLSL}
#endif
` : LIGHT_GLSL) + f.slice(b + end.length);   // CINE_PBR: los materiales físicos de la calle de cine llevan la luz de Three (CineStreet.ts)
    if (a > 0) f = f.replace("void main() {", `${has("clean_frame") ? "#define CEL_TIDY\n" : ""}${HELP_GLSL}${has("cine_look") ? CINE_SET_HELP : ""}\nvoid main() {`);
    f = `#define CEL_BASE ${/uniform vec3 emissive/.test(f) ? "( max( emissive.r, max( emissive.g, emissive.b ) ) > 0.34 ? 0.52 : 1.02 )" : "1.02"}\n${f}`;
    f = f.replace("#include <dithering_fragment>", `#include <dithering_fragment>${ID_GLSL}`);
    l.fragmentShader = f; }
}

/** LA LUZ DE ESTUDIO DEL REPARTO (24-12-2026). La luz del sitio puede venir de lado o de detrás, y entonces la cara se partía en dos por la mitad, o se quedaba
 *  entera en sombra. En una serie la cara está siempre iluminada: la luz de los personajes va con la cámara, del lado del que viene el sol. Este mapa guarda
 *  qué tapa a qué DENTRO del reparto visto desde esa luz (visera, barbilla, brazos, lo que llevan en la mano); los muebles y los techos no les hacen sombra. */
const OWN = { map: { value: null as THREE.Texture | null }, m: { value: new THREE.Matrix4() }, key: { value: new THREE.Vector3(0.5, 0.56, 0.66).normalize() }, size: { value: 0 }, gap: { value: 0 }, shade: { value: new THREE.Vector3(0.56, 0.5, 0.64) }, tint: { value: new THREE.Vector3(1, 1, 1) } };
/** LA PANTALLA EN LA CARA (25-12-2026): a oscuras y mirando el móvil, la luz le viene de abajo, azulada, y el resto se queda en penumbra. `k`: de 0 (la luz de siempre) a 1. */
let GLOW = 0;
export function screenGlow(k: number) { GLOW = k; OWN.shade.value.set(0.56, 0.5, 0.64).lerp(new THREE.Vector3(0.32, 0.34, 0.6), k); OWN.tint.value.set(1, 1, 1).lerp(new THREE.Vector3(0.82, 1.06, 1.36), k); }
/** DEBAJO DE UNA FAROLA (31-12-2026): de noche en la calle la piel salía gris malva hasta en medio del charco de luz, como recortada de otro sitio. A quien le llega la luz de una farola o de un escaparate, el tono se le calienta. `k`: cuánto (0…1). Va detrás de `screenGlow`, que es quien pone los valores de cada fotograma. */
/** Y a la luz de la luna, sin nada cerca que alumbre, un poco también: en los dibujos nadie tiene cara de difunto por ser de noche. */
export const MOONLIT = 0.5;
const WARM = new THREE.Vector3(1.27, 1.11, 0.77), warm = new THREE.Vector3();
export function poolGlow(k: number) { if (!(k > 0)) return; warm.set(1, 1, 1).lerp(WARM, Math.min(1, k)); OWN.tint.value.multiply(warm); OWN.shade.value.multiply(warm); }
const wired = new WeakSet<THREE.Material>(), LIT = 9, OWN_SIZE = 1536; /** metros de aire a partir de los que lo de delante ya no hace sombra */ const OWN_GAP = 0.19;
/** Engancha el mapa a un material del reparto (una vez): los valores son compartidos, cambian para todos a la vez. */
function wireLight(m: THREE.Material) { if (wired.has(m)) return; wired.add(m); const before = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey") ? m.customProgramCacheKey.bind(m) : null, text = before.toString();
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.celMap = OWN.map; sh.uniforms.celM = OWN.m; sh.uniforms.celKey = OWN.key; sh.uniforms.celSize = OWN.size; sh.uniforms.celGap = OWN.gap; sh.uniforms.celShade = OWN.shade; sh.uniforms.celTint = OWN.tint; if (has("cine_look")) { sh.vertexShader = cineVertex(sh.vertexShader); sh.fragmentShader = cineFragment(sh.fragmentShader); sh.uniforms.cineT = CINE_T; sh.uniforms.cineDay = CINE_DAY; sh.uniforms.cineTint = CINE_TINT; } };
  m.customProgramCacheKey = () => `cel|${own ? own() : text}`; m.needsUpdate = true; }

/** Lo que no hace sombra sobre el reparto: lo menudo y lo que es una varilla (el mango de un tenedor le cruzaba la cara como una cicatriz, 31-12-2026). */
export const tiny = (m: THREE.Mesh) => { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere?.radius ?? 1, k = m.matrixWorld.getMaxScaleOnAxis(); if (r <= 0) return false; if (r * k < 0.034) return true; if (m.userData.limb || m.userData.handRig) return false; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox!.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b); return q[1] * k < 0.05; };
let studioRt: THREE.WebGLRenderTarget | undefined; const studioCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), studioMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide, fog: false });
/** Se dibuja antes del color, una vez por fotograma: solo profundidad y solo el reparto. */
export function castLight(r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.Camera) {
  s.updateMatrixWorld(); c.updateMatrixWorld(); const meshes: THREE.Mesh[] = [], furry: [THREE.Mesh, THREE.InstancedMesh][] = [];
  s.traverseVisible((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.material || Array.isArray(m.material)) return; const d = m.material.defines; if (!d || !("CEL_CAST" in d || "CEL_EXTRA" in d) || (m.material as THREE.Material & { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial) return;
    wireLight(m.material); if (has("cine_look")) { tagCast(m); const f = furOf(m); if (f) furry.push([m, f]); } let casts = m.castShadow; if (has("clean_frame")) { casts = m.userData.caster ??= m.castShadow && !tiny(m) /* un botón o una perla dejaban una mota gris al lado (27-12-2026) */; m.castShadow = false; }   // fondo limpio: el reparto se hace sombra a sí mismo, pero en el suelo solo deja su óvalo (ClayDepth.ovals)
    if (!("CEL_CAST" in d)) return; if (casts) { m.layers.enable(LIT); meshes.push(m); } else m.layers.disable(LIT); });
  for (const [m, f] of furry) { m.add(f); f.updateMatrixWorld(true); wired.add(f.material as THREE.Material); /* la copia ya trae el enganche */ }
  // de qué lado viene el sol en este plano; si está justo delante o detrás, la luz va centrada (así no salta de lado cuando la cámara gira)
  let sun: THREE.DirectionalLight | undefined; s.traverseVisible((o) => { const l = o as THREE.DirectionalLight; if (!sun && l.isDirectionalLight && l.castShadow) sun = l; });
  const inv = c.matrixWorldInverse.copy(c.matrixWorld).invert(), key = OWN.key.value; let side = 1; if (sun) { const a = new THREE.Vector3().setFromMatrixPosition(sun.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(sun.target.matrixWorld)).normalize().transformDirection(inv); side = THREE.MathUtils.clamp(a.x * 5, -1, 1); }
  (has("clean_frame") ? key.set(0.5 * side, 0.26, 0.83) : key.set(0.4 * side, 0.52, 0.76)).lerp(new THREE.Vector3(0.1 * side, -0.86, 0.48), GLOW).normalize(); if (!meshes.length) { OWN.size.value = 0; return; }
  const dir = key.clone().transformDirection(c.matrixWorld); studioCam.position.set(0, 0, 0); studioCam.up.set(0, 1, 0).transformDirection(c.matrixWorld); studioCam.lookAt(dir.clone().negate()); studioCam.updateMatrixWorld(true);
  const box = new THREE.Box3(), q = new THREE.Vector3(), toLight = studioCam.matrixWorld.clone().invert();
  for (const m of meshes) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere!; if (!(b.radius > 0)) continue; q.copy(b.center).applyMatrix4(m.matrixWorld).applyMatrix4(toLight); const R = b.radius * m.matrixWorld.getMaxScaleOnAxis(); box.min.min(new THREE.Vector3(q.x - R, q.y - R, q.z - R)); box.max.max(new THREE.Vector3(q.x + R, q.y + R, q.z + R)); }
  // tamaño a escalones y centro sobre la rejilla del mapa: el borde de la sombra no baila cuando alguien mueve un brazo
  const half = Math.ceil((Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 2 + 0.06) / 0.3) * 0.3, px = (2 * half) / OWN_SIZE, cx = Math.round((box.min.x + box.max.x) / 2 / px) * px, cy = Math.round((box.min.y + box.max.y) / 2 / px) * px;
  studioCam.left = cx - half; studioCam.right = cx + half; studioCam.bottom = cy - half; studioCam.top = cy + half; studioCam.near = -box.max.z - 0.5; studioCam.far = -box.min.z + 0.5; studioCam.updateProjectionMatrix(); studioCam.layers.set(LIT);
  if (!studioRt) { studioRt = new THREE.WebGLRenderTarget(OWN_SIZE, OWN_SIZE, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(OWN_SIZE, OWN_SIZE, THREE.UnsignedIntType) }); }
  const bg = s.background, fog = s.fog, over = s.overrideMaterial, on = r.shadowMap.enabled, rt = r.getRenderTarget(); s.background = null; s.fog = null; s.overrideMaterial = studioMat; r.shadowMap.enabled = false;
  try { r.setRenderTarget(studioRt); r.clear(); r.render(s, studioCam); } finally { s.background = bg; s.fog = fog; s.overrideMaterial = over; r.shadowMap.enabled = on; r.setRenderTarget(rt); }
  OWN.map.value = studioRt.depthTexture; OWN.size.value = OWN_SIZE; OWN.gap.value = OWN_GAP / Math.max(0.1, studioCam.far - studioCam.near); OWN.m.value.multiplyMatrices(studioCam.projectionMatrix, toLight).multiply(c.matrixWorld);
}

type Copies = Map<THREE.Material, THREE.Material>; const kinds = new WeakMap<object, Map<string, Copies>>();
/** Las copias de un mismo material según lo que lleve la pieza: varillas, un brazo o el otro. */
const kindOf = (c: Copies, kind: string): Copies => { if (!kind) return c; let q = kinds.get(c); if (!q) kinds.set(c, (q = new Map())); let v = q.get(kind); if (!v) q.set(kind, (v = new Map())); return v; };
/** 1 o 2, la manga de cada brazo (`userData.armSide`, ClayArms.ts); 3 o 4, su mano y su antebrazo al aire; 0, lo demás. */
const armOf = (o: THREE.Object3D): number => { let bare = false; for (let q: THREE.Object3D | null = o; q && !q.userData.rig; q = q.parent) { if (q.userData.handRig || q.userData.antebrazo) bare = true; if (q.userData.armSide) return (q.userData.armSide < 0 ? 1 : 2) + (bare ? 2 : 0); } return 0; };
/** Los materiales del reparto: copia propia con la luz y la línea de personaje. Los que no llevan luz (caras, calcomanías) solo se marcan. */
export function castMaterials(root: THREE.Object3D, skip: Set<THREE.Material>, as: "CEL_CAST" | "CEL_EXTRA" = "CEL_CAST", copies = new Map<THREE.Material, THREE.Material>()) {
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || !m.material || skip.has(m.material)) return; const src = m.material as THREE.Material & { isMeshBasicMaterial?: boolean };
    if (src.defines && "CINE_SOFA" in src.defines) return;   // lo tapizado, entero del mismo cuero (28-12-2026: el reposapiés que sale parecía de plástico)
    if (src.defines && ("CEL_CAST" in src.defines || "CEL_EXTRA" in src.defines || "CEL_PAINT" in src.defines)) return;
    if (src.isMeshBasicMaterial) { src.defines = { ...(src.defines ?? {}), [as]: "" }; return; }
    const arm = as === "CEL_CAST" && has("clean_frame") ? armOf(m) : 0, L = kindOf(copies, `${as === "CEL_CAST" ? "" : "gente"}${m.userData.thin ? "fino" : ""}${arm || ""}`); let c = L.get(src); if (!c) { c = src.clone(); c.onBeforeCompile = src.onBeforeCompile; c.defines = { ...(src.defines ?? {}), [as]: "", ...(m.userData.thin ? { CEL_THIN: "" } : {}), ...(arm ? { CEL_LIMB: String(arm) } : {}) }; keepCel(c); L.set(src, c); follow(src, c); } m.material = c; });
}
/** Quien copie luego este material (la barba que encanece, un disfraz) se lleva también su acabado: `clone` de Three se lo deja por el camino y salía con el sombreado de antes. */
function keepCel(c: THREE.Material) { c.clone = function (this: THREE.Material) { const d = THREE.Material.prototype.clone.call(this) as THREE.Material; d.onBeforeCompile = this.onBeforeCompile; d.defines = { ...(this.defines ?? {}) }; keepCel(d); return d; } as THREE.Material["clone"]; }
/** La copia sigue a su original (25-12-2026): quien cambia el color o el brillo de una pieza guarda el material con el que la hizo, y con la copia puesta no pasaba
 *  nada: la camiseta del equipo salía siempre verde, y la capa del héroe, morada. El color es el mismo objeto; lo demás se pasa al cambiarlo. */
function follow(src: THREE.Material, c: THREE.Material) {
  type A = Record<string, unknown> & { celCopies?: THREE.Material[] }; const s = src as unknown as A, d = c as unknown as A;
  for (const q of ["color", "emissive"]) if (s[q]) d[q] = s[q];
  if (s.celCopies) { s.celCopies.push(c); return; } const L = [c]; Object.defineProperty(s, "celCopies", { value: L, enumerable: false });
  for (const q of ["opacity", "emissiveIntensity", "map"]) { if (!(q in s)) continue; let v = s[q]; Object.defineProperty(s, q, { configurable: true, enumerable: true, get: () => v, set: (x) => { v = x; L.forEach((m) => { (m as unknown as A)[q] = x; }); } }); }
}

/** Lo menudo del fondo (hierba, florecillas): color plano sin línea. Con ella, una brizna de tres píxeles es toda tinta y el prado se llenaba de garabatos. */
export function softMaterial<M extends THREE.Material>(m: M): M { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.defines = { ...(m.defines ?? {}), CEL_SOFT: "" }; return c; }

/** LO PINTADO EN LA CARA (ojos, boca, cejas) ya lleva su propia línea. Una copia de la calcomanía escribe solo el número «pintura» donde es opaca: la línea de
 *  la barba no cruza la boca y el pliegue del párpado no se repasa. Y la calcomanía deja de escribir su distancia, que sembraba la cara de puntitos. */
export function paintMask(face: THREE.Mesh) {
  if (face.userData.celPaint) return; face.userData.celPaint = true; const src = face.material as THREE.MeshBasicMaterial; src.depthWrite = false;
  const m = new THREE.MeshBasicMaterial({ map: src.map, alphaTest: 0.8, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  crisp(m); m.defines = { CEL_PAINT: "" }; const q = new THREE.Mesh(face.geometry, m); q.userData.celPaint = true; q.userData.noInk = true; q.renderOrder = face.renderOrder + 1; q.layers.mask = face.layers.mask; face.add(q);
}

/** Lo transparente (cara, cristal, humo) no cambia el número de lo que tiene detrás: el alfa se queda con el mayor de los dos. */
export function keepIds(gl: WebGL2RenderingContext & { celIds?: boolean }) {
  if (gl.celIds) return; gl.celIds = true; const sep = gl.blendEquationSeparate.bind(gl);
  gl.blendEquation = (m: number) => sep(m, m === gl.FUNC_ADD ? gl.MAX : m); sep(gl.FUNC_ADD, gl.MAX);
}

/** Un resplandor (el halo del sol, el abanico de una lámpara) no es una cosa: no cambia el número de lo que tiene detrás ni a más ni a menos (27-12-2026: la hierba del horizonte, que va sin línea, salía como un garabato
 *  negro justo donde la pisaba el halo del sol). La ecuación del alfa es otra a propósito: así three.js vuelve a poner la de `keepIds` para lo siguiente que dibuje. */
export function noLine(m: THREE.Material) {
  if (m.userData.noLine) return; m.userData.noLine = true; const add = m.blending === THREE.AdditiveBlending; if (!add && m.blending !== THREE.NormalBlending) return;
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendEquationAlpha = THREE.ReverseSubtractEquation; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
}

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
/** Grosores (radio en píxeles a 1080 de ancho) y fuerza de cada clase de línea. */
export const LINE = { out: 3.0, in: 1.75, fold: 1.3, setNear: 1.45, setFar: 0.65, wire: 0.85 };

/** Las líneas, en tres pases: dónde hay borde y de qué clase; y el borde engordado a su grosor en redondo, primero en horizontal y luego en vertical
 *  (el máximo de «grosor² − distancia²» se puede hacer por separado en cada eje, así que sale un trazo redondo con 14 lecturas en vez de 49). */
export function celLines(w: number, h: number, color: THREE.Texture, normals: THREE.Texture, depth: THREE.Texture) {
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, samples: 0 } as const, k = w / 1080, px = { value: new THREE.Vector2(1 / w, 1 / h) }, zk = { value: new THREE.Vector2(1, 0) }, up = { value: new THREE.Vector3(0, 1, 0) };
  const rtE = new THREE.WebGLRenderTarget(w, h, { ...near, type: THREE.UnsignedByteType }), rtH = new THREE.WebGLRenderTarget(w, h, { ...near, type: THREE.HalfFloatType }), rtL = new THREE.WebGLRenderTarget(w, h, { ...near, type: THREE.HalfFloatType });
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const find = pass(`uniform sampler2D tC; uniform sampler2D tN; uniform sampler2D tD; uniform vec2 px; uniform vec2 zk; uniform vec3 up; varying vec2 vUv;
    // un escalón o un pliegue de la misma pieza que va pegado y paralelo a su contorno (el borde del flequillo en la coronilla) daba una segunda línea a puntadas: se queda la de
    // fuera, y la de dentro nace fina al separarse. «q»: hacia dónde cruza la línea; las que van hacia el contorno (las de los dedos) no lo tocan por ahí y se quedan enteras.
    // Fuera = lo que está más de un palmo detrás (puede ser otra persona)
    float alone(vec2 q, float z0){ float m = length(q); if (m == 0.) return 1.; q *= px / m;
      for (int j = 1; j < 7; j++) { float s = 2.5 * float(j) * ${k.toFixed(3)}, d = max(texture2D(tD, vUv + q * s).x, texture2D(tD, vUv - q * s).x); if (d >= 1. || 1. / (zk.x + zk.y * d) - z0 > 0.2) return smoothstep(0.45, 1.05, float(j) / 6.); } return 1.; }
    float wire(float i){ return step(0.43, i) * step(i, 0.49); }
    void main(){
      vec2 X = vec2(px.x, 0.), Y = vec2(0., px.y);
      float d0 = texture2D(tD, vUv).x, dr = texture2D(tD, vUv + X).x, dl = texture2D(tD, vUv - X).x, du = texture2D(tD, vUv + Y).x, dd = texture2D(tD, vUv - Y).x;
      vec4 c0 = texture2D(tC, vUv), cr = texture2D(tC, vUv + X), cl = texture2D(tC, vUv - X), cu = texture2D(tC, vUv + Y), cd = texture2D(tC, vUv - Y); float i0 = c0.a, ir = cr.a, il = cl.a, iu = cu.a, id = cd.a;
      if (i0 > 3.25) { gl_FragColor = vec4(0.); return; } bool paint = max(max(ir, il), max(iu, id)) > 3.25; ir = ir > 3.25 ? i0 : ir; il = il > 3.25 ? i0 : il; iu = iu > 3.25 ? i0 : iu; id = id > 3.25 ? i0 : id;   // la pintura de la cara no cuenta
      float dn = min(d0, min(min(dr, dl), min(du, dd))), zn = 1. / (zk.x + zk.y * dn);
      gl_FragColor = vec4(0.); if (dn >= 1.) return;
      // el contorno es de lo que está delante: si es algo que va sin línea (una mata de hierba al pie de una casa), no hay ninguno. Se pintaba el de la casa por cada brizna y salía una mata negra (31-12-2026)
      { float iN = d0 <= dn ? i0 : dr <= dn ? ir : dl <= dn ? il : du <= dn ? iu : id; if (iN > 0.3 && iN < 0.43) return; }
      // en 1/z (que es lo que guarda la profundidad) un plano da cero por muy inclinado que esté: solo saltan los bordes de verdad
      float jx = dr + dl - 2. * d0, jy = du + dd - 2. * d0, jump = max(abs(jx), abs(jy)) * abs(zk.y) * zn;   // salto, en parte de la distancia
      float metres = jump * zn, hi = max(i0, max(max(ir, il), max(iu, id))), lo = min(i0, min(min(ir, il), min(iu, id)));
      bool who = hi >= 2., some = hi >= 1.5, edge = some && lo < (who ? 2. : 1.5), other = hi - lo > 0.0015, gap = jump > (paint ? 0.0013 : 0.0042), soft = lo > 0.3 && lo < 0.43, seam = false;
      // EL BRAZO, DELANTE DEL CUERPO (31-12-2026): una manga del color de la sudadera, o una mano delante de la cara, solo tenía línea donde despegaba más de un dedo; al rozar salía a puntos o no salía. Cuerpo,
      // mangas y manos llevan el mismo número y un paso distinto: una mano (o el otro brazo) delante de lo que sea va siempre perfilada; la manga, donde despegue un par de milímetros, que del hombro nace sin raya
      if (other && lo >= 2. && hi - lo < 0.0085) { float a = floor((hi - 2.0234375) * 512. + 0.5), b = floor((lo - 2.0234375) * 512. + 0.5), n = floor(a / 5.); if (n == floor(b / 5.)) { a -= 5. * n; b -= 5. * n; if (b < 0.5) { if (a < 2.5) { other = false; seam = true; } } else if (abs(a - b - 2.) < 0.5) other = false; } }
      // LA CARA DE UN TUBO VISTA CASI DE CANTO no es un escalón: la distancia sigue bajando igual en el punto siguiente. Pegada al contorno de una manga salía una segunda línea a puntos
      if (!other && jump > 0.0005) { if (jx > 0.) jx = clamp(max(dr - d0 - (texture2D(tD, vUv + 2. * X).x - dr), dl - d0 - (texture2D(tD, vUv - 2. * X).x - dl)), 0., jx); if (jy > 0.) jy = clamp(max(du - d0 - (texture2D(tD, vUv + 2. * Y).x - du), dd - d0 - (texture2D(tD, vUv - 2. * Y).x - dd)), 0., jy); jump = max(abs(jx), abs(jy)) * abs(zk.y) * zn; metres = jump * zn; gap = jump > (paint ? 0.0013 : 0.0042); }
      // el escalón de un sitio nace fino y engorda con lo que levanta. Era sí o no, y los listones de una fachada (un centímetro, visto a seis metros) rozan el límite: cada tabla salía con una línea a puntadas (31-12-2026)
      float rise = smoothstep(paint ? 0.0017 : 0.0034, paint ? 0.0034 : 0.0062, jump);
      // ALAMBRE (26-12-2026): la cesta del carrito son varillas de cuatro píxeles, y con la línea del reparto a cada lado (y la de él, asomando entre ellas) salía un borrón negro
      if (max(max(wire(i0), max(wire(ir), wire(il))), max(wire(iu), wire(id))) > 0.) { if (gap || other) gl_FragColor = vec4(${LINE.wire.toFixed(2)} * ${k.toFixed(4)} / 8., 0.94, 0., 1.); return; }
      // dos piezas del sitio pegadas y del mismo color son una sola para el ojo: el rótulo pintado en una caja de cartón no lleva un recuadro alrededor
      if (other && !some && !gap) { vec3 v = max(max(abs(cr.rgb - c0.rgb), abs(cl.rgb - c0.rgb)), max(abs(cu.rgb - c0.rgb), abs(cd.rgb - c0.rgb))); if (max(v.r, max(v.g, v.b)) < 0.05 * max(c0.r, max(c0.g, c0.b)) + 0.003) other = false; }
      float t = 0., ink = 0., far = smoothstep(7., 30., zn); vec4 n0 = texture2D(tN, vUv), nr = texture2D(tN, vUv + X), nl = texture2D(tN, vUv - X), nu = texture2D(tN, vUv + Y), nd = texture2D(tN, vUv - Y);
      if (some) { float k = who ? mix(1., 0.6, smoothstep(5.5, 14., zn)) : mix(0.72, 0.5, far);   // en un plano general la gente mide un palmo: con la línea de un primer plano era un borrón
        bool slit = false; if (who && edge && gap) { vec2 q = (abs(jx) > abs(jy) ? X : Y) * 3.2 * ${k.toFixed(3)}; slit = texture2D(tC, vUv + q).a >= 2. && texture2D(tC, vUv - q).a >= 2.; }   // una rendija entre el brazo y el cuerpo, de un par de puntos, no es el contorno: ahí la línea gorda salía a goterones
        if (!slit && (edge && gap || gap && metres > 0.3)) { t = ${LINE.out.toFixed(2)} * k; ink = 1.; } else { float g = other || slit ? 1. : smoothstep(seam ? 0.0006 : paint ? (who ? 0.0009 : 0.0016) : 0.0026, seam ? 0.0018 : paint ? (who ? 0.0019 : 0.0032) : 0.0058, jump);   // el umbral fino es para las caras del reparto; en un mueble, las tablas pintadas salían a puntadas
          if (g > 0.03 && !other && !slit && !paint) g *= alone(vec2(dr - dl, du - dd), zn);
          if (g > 0.03) { t = ${LINE.in.toFixed(2)} * k * mix(seam ? 0.12 : 0.42, 1., g); ink = other || paint ? 0.96 : 0.92; } }
      } else if (soft) return; else if (rise > 0.03 || other && lo > 0.5) {
        // dos colores pegados y los dos mirando al techo (o con un par de centímetros de escalón): una mancha, una huella, una alfombra o una junta del suelo, no el borde de nada
        bool flatTop = metres < 0.5 && n0.a > 0.5 && dot(n0.xyz * 2. - 1., up) > 0.97 && min(min(dot(nr.xyz * 2. - 1., up), dot(nl.xyz * 2. - 1., up)), min(dot(nu.xyz * 2. - 1., up), dot(nd.xyz * 2. - 1., up))) > 0.97;
        if (!flatTop) { float g = other && lo > 0.5 ? 1. : rise; t = mix(${LINE.setNear.toFixed(2)}, ${LINE.setFar.toFixed(2)}, far) * mix(0.45, 1., g); ink = mix(0.62, 0.3, far) * (gap ? 1. : 0.85) * mix(0.3, 1., g); } else return; }
      if (t == 0. && n0.a > 0.5) { vec3 a = n0.xyz * 2. - 1.;
        float c = min(min(nr.a > 0.5 ? dot(a, nr.xyz * 2. - 1.) : 1., nl.a > 0.5 ? dot(a, nl.xyz * 2. - 1.) : 1.), min(nu.a > 0.5 ? dot(a, nu.xyz * 2. - 1.) : 1., nd.a > 0.5 ? dot(a, nd.xyz * 2. - 1.) : 1.));
        /* el trazo de un pliegue nace fino y engorda donde el pliegue es más hondo, como con pincel; de golpe, donde el ángulo rozaba el límite salía a puntadas */
        if (some) { float f = smoothstep(0.7, 0.5, c); if (f > 0.02 && !paint) { vec3 hx = nr.xyz - nl.xyz, hy = nu.xyz - nd.xyz; f *= alone(vec2(length(hx), length(hy) * (dot(hx, hy) < 0. ? -1. : 1.)), zn); } if (f > 0.02) { t = ${LINE.fold.toFixed(2)} * (who ? 1. : 0.7) * mix(0.5, 1.08, f); ink = 0.9; } } else { float f = paint ? 0. : smoothstep(0.84, 0.7, c) * (1. - smoothstep(12., 24., zn)); /* el canto de algo pintado encima no es un pliegue */ if (f > 0.02) { t = mix(1.05, 0.55, far) * mix(0.5, 1., f); ink = mix(0.45, 0.2, far); } } }   // a lo lejos, solo siluetas: los pliegues de un árbol a treinta metros eran un garabato
      gl_FragColor = vec4(t * ${k.toFixed(4)} / 8., ink, 0., 1.);
    }`, { tC: { value: color }, tN: { value: normals }, tD: { value: depth }, px, zk, up });
  const R = Math.max(2, Math.ceil(LINE.out * k)), taps = [...Array(2 * R + 1)].map((_, i) => i - R);
  // DÓNDE HAY LÍNEA CERCA (29-12-2026): un cuadradito de 8 × 8 a cero no tiene ningún borde a menos de R; ahí engordar la línea eran 22 lecturas por punto para nada (ocho de cada diez puntos de la imagen)
  const cell = (cw: number, ch: number) => new THREE.WebGLRenderTarget(cw, ch, { ...near, type: THREE.UnsignedByteType }), mw = Math.ceil(w / 8), mh = Math.ceil(h / 8), rtA = cell(mw, h), rtM = cell(mw, mh), reach = [...Array(8 + 2 * R)].map((_, i) => i - R);
  const most = (t: THREE.Texture, axis: "x" | "y") => pass(`uniform sampler2D t; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(t, 0) - 1; float m = 0.; ${axis === "x" ? "p.x *= 8;" : "p.y *= 8;"}
      ${reach.map((i) => `m = max(m, texelFetch(t, clamp(p + ivec2(${axis === "x" ? `${i}, 0` : `0, ${i}`}), ivec2(0), top), 0).r);`).join(" ")} gl_FragColor = vec4(m > 0. ? 1. : 0., 0., 0., 1.); }`, { t: { value: t } });
  const none = "if (texelFetch(tM, ivec2(gl_FragCoord.xy) / 8, 0).r == 0.) { gl_FragColor = vec4(-99., 0., 1., 1.); return; }";
  const acrossX = pass(`uniform sampler2D tE; uniform sampler2D tM; uniform vec2 px; varying vec2 vUv; void main(){ ${none} vec4 best = vec4(-99., 0., 1., 1.); vec4 e; float t, v;
      ${taps.map((i) => `e = texture2D(tE, vUv + vec2(${i.toFixed(1)} * px.x, 0.)); t = e.r * 8.; if (t > 0.) { v = t * t - ${(i * i).toFixed(1)}; if (v > best.x) best = vec4(v, e.g, t, 1.); }`).join("\n      ")}
      gl_FragColor = best; }`, { tE: { value: rtE.texture }, tM: { value: rtM.texture }, px });
  const acrossY = pass(`uniform sampler2D tE; uniform sampler2D tM; uniform vec2 px; varying vec2 vUv; void main(){ ${none} vec4 best = vec4(-99., 0., 1., 1.); vec4 e; float v;
      ${taps.map((i) => `e = texture2D(tE, vUv + vec2(0., ${i.toFixed(1)} * px.y)); v = e.x - ${(i * i).toFixed(1)}; if (v > best.x) best = vec4(v, e.y, e.z, 1.);`).join("\n      ")}
      gl_FragColor = best; }`, { tE: { value: rtH.texture }, tM: { value: rtM.texture }, px });
  return { tex: rtL.texture, steps: [[find, rtE], [most(rtE.texture, "x"), rtA], [most(rtA.texture, "y"), rtM], [acrossX, rtH], [acrossY, rtL]] as [THREE.ShaderMaterial, THREE.WebGLRenderTarget][],
    /** 1/z = a + b · profundidad, con los planos de recorte de la cámara de este fotograma. */
    camera(c: THREE.PerspectiveCamera) { zk.value.set(1 / c.near, 1 / c.far - 1 / c.near); up.value.set(0, 1, 0).transformDirection(c.matrixWorldInverse); } };
}

/** La línea sobre el color ya iluminado: la del personaje, negra; la del fondo, del color de la pieza oscurecido. */
export const CEL_INK_GLSL = `uniform sampler2D tL;
  float inkAt(vec2 o){ vec4 q = texture2D(tL, vUv + o * pn); return clamp(q.x / (2. * max(q.z, 0.5)) + 0.5, 0., 1.); }
  vec3 inked(vec3 c){ vec4 e = texture2D(tL, vUv); if (e.x < -50.) return c;
    // el borde se encuentra de píxel en píxel y una línea casi vertical va dando saltos: la media con los cuatro vecinos quita los dientes y el corte la deja igual de firme
    float a = smoothstep(0.1, 0.84, 0.36 * inkAt(vec2(0.)) + 0.16 * (inkAt(vec2(1., 0.)) + inkAt(vec2(-1., 0.)) + inkAt(vec2(0., 1.)) + inkAt(vec2(0., -1.)))); if (a <= 0.) return c;
    // por dentro de algo casi negro (unas manos negras, un traje, el pelo) la línea va clara, como en los dibujos: negra no se vería dónde acaba cada dedo
    float dark = (1. - smoothstep(0.028, 0.06, dot(c, vec3(0.2126, 0.7152, 0.0722)))) * (1. - smoothstep(0.93, 0.95, e.y));
    vec3 self = c * vec3(0.2, 0.15, 0.2), black = mix(vec3(0.012, 0.008, 0.016), c * 2.4 + vec3(0.03, 0.03, 0.045), dark); return mix(c, mix(self, black, smoothstep(0.62, 0.96, e.y)), a * mix(e.y * 1.35, 1., smoothstep(0.5, 0.75, e.y))); }`;
