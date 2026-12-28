import * as THREE from "three";
import { type CineSet } from "./CineStreet";

/** CUALQUIER SITIO, EN CINE (28-12-2026, en prueba con `cine_look`; Luis: «¿se podrían llevar estos gráficos a todo lo que hacemos?»). Los vídeos usan de 15 a 50 sitios cada uno: hechos a mano no salen. Aquí el sitio de
 *  siempre no se toca; cada píxel decide de qué está hecho por su color y hacia dónde mira (madera, hoja, pintura, metal, tela, suelo) y recibe la luz del propio sitio con sus sombras. El relieve sale de la posición en el mundo. */
export const CINE_SET_HELP = `
	#if ! defined( CEL_CAST ) && ! defined( CEL_EXTRA ) && ! defined( CINE_PBR )
	float sh2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
	float sn2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( sh2( i ), sh2( i + vec2( 1., 0. ) ), f.x ), mix( sh2( i + vec2( 0., 1. ) ), sh2( i + vec2( 1., 1. ) ), f.x ), f.y ); }
	float sf2( vec2 p ) { return 0.53 * sn2( p ) + 0.27 * sn2( p * 2.03 + 7.1 ) + 0.2 * sn2( p * 4.1 + 3.7 ); }
	float sggx( float nh, float a ) { a *= a; float d = nh * nh * ( a * a - 1. ) + 1.; return a * a / ( 3.1416 * d * d ); }
	#endif`;
export const CINE_SET_GLSL = `
	{ vec3 celP = - vViewPosition, V = normalize( vViewPosition ), W = cameraPosition + celP * mat3( viewMatrix ), wn = normalize( normal * mat3( viewMatrix ) ), an = abs( wn ), alb = diffuseColor.rgb, nr = normal;
		vec2 q = an.y > 0.6 ? W.xz : an.x > an.z ? W.zy : W.xy; vec2 px = fwidth( q ); float fine = 1. - smoothstep( 0.006, 0.02, max( px.x, px.y ) ), mid = 1. - smoothstep( 0.03, 0.09, max( px.x, px.y ) );
		float mx = max( alb.r, max( alb.g, alb.b ) ), mn = min( alb.r, min( alb.g, alb.b ) ), sat = ( mx - mn ) / max( mx, 0.001 ), H = 0., rough = 0.6, F0 = 0.04;
		float warm = smoothstep( 0., 0.06, ( alb.r - alb.g ) / max( mx, 0.001 ) ) * smoothstep( 0.02, 0.12, ( alb.g - alb.b ) / max( mx, 0.001 ) ), wood = warm * smoothstep( 0.35, 0.5, sat ) * ( 1. - smoothstep( 0.42, 0.6, mx ) ), green = smoothstep( 0.04, 0.16, ( alb.g - max( alb.r, alb.b ) ) / max( mx, 0.001 ) ), grey = 1. - smoothstep( 0.08, 0.2, sat );
		#ifdef CINE_SOFA
			float sofa = 1.; wood = 0.; green = 0.; { float f1 = sf2( q * vec2( 5., 8. ) ), f2 = sf2( q * 90. ); H += 0.007 * f1 + 0.0009 * f2 * fine; alb *= 0.84 + 0.26 * f1; rough = 0.5 + 0.25 * f2; }   // tapizado: pliegues blandos y grano fino
		#endif
		#ifdef USE_MAP
			wood *= 0.35; green *= 0.5;   // lo que ya lleva dibujo (un cartel, un suelo pintado) conserva su color
		#endif
		float big = sf2( q * 1.7 ), sml = sf2( q * 42. );
		vec2 g2 = an.y > 0.6 ? vec2( q.y * 46., q.x * 2.1 ) : vec2( q.x * 46., q.y * 2.1 ); float grain = sf2( g2 + 1.5 * sn2( q * 3. ) );
		alb *= mix( 0.93 + 0.13 * big, 1., 0.35 ) * mix( 1., 0.95 + 0.1 * sml, fine );
		alb *= mix( 1., 0.66 + 0.62 * grain, wood * mid ); H += wood * 0.0022 * grain * mid; rough = mix( rough, 0.42 + 0.25 * grain, wood );
		float lf = sf2( q * 15. ), lf2 = sf2( q * 58. ); alb *= mix( 1., 0.62 + 0.75 * ( 0.6 * lf + 0.4 * lf2 ), green * mid ); H += green * 0.006 * lf2 * fine; rough = mix( rough, 0.8, green );
		H += ( 1. - wood ) * ( 1. - green ) * 0.0007 * sml * fine; rough = mix( rough, 0.36 + 0.12 * sml, grey * ( 1. - green ) );
		{ vec3 sx = dFdx( celP ), sy = dFdy( celP ), r1 = cross( sy, nr ), r2 = cross( nr, sx ); float det = dot( sx, r1 ), lim = 0.4 * length( sx ); vec3 gr = sign( det ) * ( clamp( dFdx( H ), - lim, lim ) * r1 + clamp( dFdy( H ), - lim, lim ) * r2 ); nr = normalize( abs( det ) * nr - gr ); }
		vec3 amb = ambientLightColor, key = vec3( 0. ), spe = vec3( 0. ), hs = vec3( 0. ), hg = vec3( 0. ); float a = max( rough * rough, 0.03 ), nv = max( dot( nr, V ), 0.02 ), sh = 1.;
		#define SET_L( Ld, Lc ) { float nl = max( dot( nr, Ld ), 0. ); key += ( Lc ) * nl; vec3 hv = normalize( Ld + V ); spe += ( Lc ) * nl * sggx( max( dot( nr, hv ), 0. ), a ) * ( F0 + ( 1. - F0 ) * pow( 1. - max( dot( V, hv ), 0. ), 5. ) ) / ( 4. * mix( nv, 1., 0.4 ) * mix( nl, 1., 0.4 ) ); }
		#if NUM_HEMI_LIGHTS > 0
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) { hs += hemisphereLights[ i ].skyColor; hg += hemisphereLights[ i ].groundColor; amb += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, 0.5 + 0.5 * dot( nr, hemisphereLights[ i ].direction ) ); }
			#pragma unroll_loop_end
		#endif
		#if NUM_DIR_LIGHTS > 0
			#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
			DirectionalLightShadow dls;
			#endif
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { sh = 1.;
				#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
				dls = directionalLightShadows[ i ]; if ( dot( nr, directionalLights[ i ].direction ) > 0. ) sh = getShadow( directionalShadowMap[ i ], dls.shadowMapSize, dls.shadowIntensity, dls.shadowBias, dls.shadowRadius * 1.6, vDirectionalShadowCoord[ i ] );
				#endif
				SET_L( directionalLights[ i ].direction, ( directionalLights[ i ].color * sh * 1.12 ) ) }
			#pragma unroll_loop_end
		#endif
		#if NUM_POINT_LIGHTS > 0
			IncidentLight pl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { getPointLightInfo( pointLights[ i ], celP, pl ); SET_L( pl.direction, pl.color ) }
			#pragma unroll_loop_end
		#endif
		#if NUM_SPOT_LIGHTS > 0
			IncidentLight sl;
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) { getSpotLightInfo( spotLights[ i ], celP, sl ); SET_L( sl.direction, sl.color ) }
			#pragma unroll_loop_end
		#endif
		vec3 all3 = ( amb * 0.92 + key ) * RECIPROCAL_PI; float top = max( all3.r, max( all3.g, all3.b ) ); if ( top > 1.05 ) all3 *= ( 1.05 + ( top - 1.05 ) / ( 1. + 1.6 * ( top - 1.05 ) ) ) / top;
		vec3 wr = normalize( reflect( - V, nr ) * mat3( viewMatrix ) ); vec3 env = mix( hg, hs, smoothstep( -0.4, 0.7, wr.y ) ) * RECIPROCAL_PI; env += env * 1.4 * smoothstep( 0.72, 0.9, sin( wr.x * 3.1 + 0.6 ) * smoothstep( 0., 0.4, wr.y ) ) * ( 1. - rough );   // un cielo o un techo con una ventana, para que lo pulido tenga qué reflejar
		float fr = pow( 1. - nv, 5. ); reflectedLight.directDiffuse = alb * all3; reflectedLight.directSpecular = min( spe, vec3( 0.6 ) ) * 0.8 + env * ( F0 + ( 1. - rough ) * ( 0.05 + 0.6 * fr ) );
	}`;
const PADDED = /sofa|couch|chair|recliner|bed|cushion|pillow|mattress|ottoman|bench_soft/;
/** Lo tapizado, por el nombre de la pieza: por el color, un sillón marrón parecía de madera. */
const made = new Map<THREE.Material, THREE.Material>();
/** Se llama al montar cada pieza, antes de fundir el sitio en una sola malla. */
export function padPiece(piece: string, root: THREE.Object3D) { if (!PADDED.test(piece)) return; root.traverse((o) => { const m = o as THREE.Mesh, src = m.material as THREE.Material | undefined; if (!m.isMesh || !src || Array.isArray(src) || (src as THREE.MeshBasicMaterial).isMeshBasicMaterial || src.defines && "CINE_SOFA" in src.defines) return; let c = made.get(src); if (!c) { c = src.clone(); c.onBeforeCompile = src.onBeforeCompile; c.defines = { ...(src.defines ?? {}), CINE_SOFA: "" }; made.set(src, c); } m.material = c; }); }
/** El sitio de siempre como sitio de cine: no añade nada, solo dice cómo tratar la imagen. */
export function plainSet(scene: THREE.Object3D, indoor: boolean): CineSet { const root = new THREE.Group(); root.userData.cine = true; scene.add(root); const ground = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); return { root, ground, lights: [], plain: true, gloss: indoor ? 0.75 : 0, day: { sun: new THREE.Vector3(0, -1, 1), win: [0, 0, 0, 0], z: -99 }, update() { /* nada */ } }; }
