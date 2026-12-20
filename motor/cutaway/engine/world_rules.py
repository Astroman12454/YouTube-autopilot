"""Normas comunes de objetos y tamaños — valen para TODOS los estilos (corte 2D, infografía/humor, 3D de investigación, 3D de dibujos).

Luis, 11-12-2026: «las normas de objetos, tamaños y tal tienen que ser las mismas siempre; parece que cada vez que reiniciamos algo
estamos reiniciando todo». El estilo de dibujo puede cambiar; estas normas no. Cada motor las aplica con estas mismas cifras:

1. Una persona mide 1,8 m y todo lo demás va a su escala real (coche ~1,5 m de alto, puerta 2 m, casa de una planta ~5–7 m).
2. Una persona nunca ocupa más de 1/4 del alto de la pantalla (480 px de 1920), con el zoom de la escena incluido.
   Excepción (Luis, 11-12-2026): el narrador del humor (Earl) ocupa 1/3; para eso se acerca a la cámara, nunca se agranda respecto al mundo.
3. Todo lo que se apoya toca el suelo (pies, ruedas, muebles, cajas) o toca algo que ya está apoyado; solo flota lo que de verdad
   vuela o flota (humo, pájaros, aviones en vuelo, restos en el agua).
4. El personaje no se despega del suelo por su cuenta (sin balanceo vertical del cuerpo entero; los saltos son del propio rig).
5. Nada queda delante del personaje que deba taparlo: si el personaje se dibuja encima del decorado, se coloca por delante de todo
   lo que tiene cerca.

Dónde se aplican:
- 3D de dibujos (`render/src/Toon3D.tsx`): `personOnSet` coloca y mide al personaje 2D con la cámara 3D (1,8 m, tope 1/4); al construir
  un escenario se para el render si algo flota o queda delante del personaje.
- Humor en 2D (`render/src/Comedy.tsx`, `MascotG`): tope de 1/4 de pantalla y sin balanceo vertical.
- Corte transversal (`World.tsx`): los actores se apoyan solos en el suelo (`snap`); tamaño 0,25–0,5 junto a barcos, aviones o edificios.
- 3D de investigación (`Inv3D.tsx`, `InvFigure.ts`): mundo en metros con personas de tamaño real.
"""
PERSON_M = 1.8
MAX_PERSON_FRAC = 0.25
SCREEN_H = 1920
MAX_PERSON_PX = int(SCREEN_H * MAX_PERSON_FRAC)
NARRATOR_FRAC = 0.33   # Earl en el humor (elegido por Luis entre 25, 33 y 40 %). Desde el 20-12-2026 el 3D va además un 19 % más cerrado
                       # (tight_frame, aprobado por Luis): en pantalla queda en ~0,39; el tamaño respecto al mundo no cambia.
