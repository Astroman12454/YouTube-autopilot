# Shorts de crímenes reales en investigación 3D

Las [normas fijas de ORYNAX v2](normas-orynax-v2.md) se aplican desde el guion hasta la revisión previa a la exportación final. Esta guía actualiza el pack original y conserva sus indicaciones compatibles de estilo visual, ética, técnica y entregables.

## Selección y guion

Empieza cada `guion.md` con estas tres líneas, antes de la narración:

- **Acción de los 5 primeros segundos** — Qué acción ya está ocurriendo en el fotograma 0, qué está en juego y cuál es el segundo golpe visual antes de 2,5 s.
- **Protagonista y su meta** — Nombre, meta concreta, aparición en los primeros ~8 s y regreso en el cierre. Puede ser un grupo identificado. El agresor nunca ocupa el papel de héroe.
- **Promesa → escena en la que se responde** — Qué promete el relato antes de ~10 s y en cuál de las dos últimas escenas se responde con una imagen concreta y un dato nuevo.

Si falta cualquiera de las tres, elige otro caso. En las propuestas de casos, incluye el gancho, el protagonista y su meta, la promesa y su respuesta final, 4–5 pistas visuales y las fuentes. Entrega el guion con fuentes, los planos y la hoja de fotogramas para aprobación antes del render completo.

- Abre con el delito verificado, una acción en curso y riesgo. Si hay homicidios, explica qué ocurrió y usa la cifra confirmada dentro de la acción. En la escena 1, combina contexto, intriga y giro en ≤22 palabras. La primera frase tiene ≤14 palabras. Da prioridad a la contradicción o al desenlace primero con el cómo reservado.
- En la primera frase y el primer titular, identifica el delito o el suceso investigado y qué está en juego. Si abres con un objeto o una acción cotidiana, identifica el caso en pantalla y en la voz desde ese momento. Comprueba el primer fotograma sin audio y escucha la primera frase sin imagen. En ambos casos debe entenderse de qué trata el Short.
- Escribe una historia con personas y una meta. Pasa del gancho a una frase de contexto, escalada con fechas, la pregunta que el espectador ya se hace, respuesta visual y cierre. Cada pista acerca a la respuesta. Reserva el dato que la resuelve para una de las dos últimas escenas y úsalo para cerrar la historia del protagonista.
- Frases cortas, en presente, con fechas y cifras documentadas. Cada frase se puede mostrar y cada sustantivo importante tiene su imagen o su prueba. Usa de 3 a 6 rótulos con datos dentro de las escenas. Cierra con la imagen más fuerte o con un eco del inicio y una pregunta para comentarios.
- Duración objetivo 55–62 s. Entre 130 y 180 palabras, idealmente 150–170. Redacta el título con un objeto, una persona o una contradicción que sostenga el misterio.
- Si el caso gira en torno a un objeto concreto, ponlo en acción en los primeros cinco segundos. Enseña qué contradicción revela o por qué importa, y reserva para el cierre cómo permitió resolver el caso. Incluye la familia del gancho en el registro de [medición editorial](medicion-editorial.md).
- Identifica la procedencia de las pruebas, confirma las cifras y distingue sospecha, pista, corroboración y condena. Etiqueta las recreaciones. Evita detalles gráficos, citas, chats o comentarios inventados, fotos reales de víctimas y datos que identifiquen a menores. Atribuye cada hallazgo a quien lo documentó.

## Imagen, cámara y montaje

- Formato vertical 9:16, 1080 × 1920 a 30 fps. Deja margen en los bordes. El primer fotograma muestra una acción legible y el segundo golpe visual entra antes de 2,5 s.
- Un cambio de plano requiere pasar a otra imagen: otro escenario, otro personaje, otro objeto o un primer plano de un objeto nuevo. Un desplazamiento, giro, zoom, cambio de foco, cambio de titular u otro ángulo en el mismo decorado no suma una imagen nueva.
- Diseña al menos 20 imágenes distintas por minuto y cambia de imagen cada 2–3 s. Al menos el 80 % de los cortes debe llevar a una imagen nueva. Hasta el 20 % puede ser un cambio de ángulo dentro del mismo escenario. Usa al menos 10 escenarios u objetos diferentes. Cada elemento importante mencionado en la voz tiene su imagen propia.
- Como máximo dos planos seguidos en el mismo escenario. Para regresar a un escenario tras salir de él, espera a que se hayan visto al menos cuatro imágenes distintas. Una misma ficha o documento tiene un máximo de 3 s consecutivos en pantalla, aunque cambie su titular.
- Mantén la cámara en movimiento visible y rápido con acercamientos, giros, barridos o travellings. En cada fotograma debe moverse algo. En cada plano, anima también al menos un elemento del encuadre: manos, papel, polvo, luces, cursor, una flecha, un sello o un subrayado, entre otros. Recorre de cerca los documentos y anima un detalle sobre ellos. El MP4 final no puede tener ningún tramo de más de 0,3 s sin cambio visible.
- Introduce un titular o una prueba nueva cada 2–3 s, con un máximo de 12 palabras sin novedad visual. Conserva la lectura y la continuidad. Las transiciones deben mostrar el cambio de imagen con claridad y permitir que el archivo supere el umbral de FFmpeg. Estas reglas sustituyen los límites de movimiento, tipos de transición y recuento de composiciones de versiones anteriores.

### Controles obligatorios de planos

**Antes de renderizar**, prepara una tabla de todos los planos. Registra la imagen principal y el elemento animado de forma concreta. Revisa las rachas y los regresos de escenarios, el porcentaje de cortes a imágenes nuevas, la variedad total y la duración de las fichas. Corrige el plan si alguna fila carece de animación dentro del plano.

| Nº de plano | Segundo de inicio | Escenario / objeto | Qué se mueve dentro del plano |
|---:|---:|---|---|
| 1 | 0,00 | Ejemplo: bandeja de evidencias | Un papel entra en la bandeja y se dobla al tocarla |

**Sobre el MP4 final**, ejecuta el recuento de cortes exigido:

```bash
ffmpeg -i video.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null - 2>&1 | grep -c pts_time
```

El resultado debe ser al menos la duración en segundos dividida entre 3, redondeada hacia arriba. Para 60 s, el mínimo es 20. Si sale por debajo, incorpora imágenes nuevas y vuelve a renderizar. El recuento automático y la tabla son dos comprobaciones independientes y ambas son bloqueantes.

Genera una hoja de contactos del MP4 final con un fotograma cada 0,5 s y sus tiempos. Úsala para revisar a simple vista la variedad de imágenes, los retornos y la permanencia de las fichas. Revisa el movimiento del archivo a resolución temporal suficiente para detectar tramos quietos de más de 0,3 s. Al entregar, pega el recuento real y su mínimo, e incluye la tabla de planos y la hoja de contactos.

## Locución, subtítulos y mezcla

- Narra a ~3 palabras/s. Recorta silencios de más de 0,4 s sin tocar las palabras. Ajusta el tempo entre ×0,9 y ×1,25 sin cambiar el tono. Voz cercana y comprimida. Reserva la pausa larga para antes de la revelación.
- Sitúa los subtítulos en la franja del 62–72 % de la altura, por unidades de sentido. Escribe cifras y horas en dígitos y mantén los textos de fichas, objetos y rótulos fuera de la franja. Comprueba la sincronía con el audio final, con desfase <0,15 s.
- Objetivos medidos de voz −16 LUFS, música −36 LUFS y efectos −28 LUFS. Máster −14 LUFS con pico real ≤−2 dBTP. Comprueba el MP4 codificado.
- Whoosh suave en uno de cada dos cambios de plano. Golpe o campanilla en la entrada de un rótulo o una prueba. Medio segundo de silencio y golpe seco antes de la revelación.

## Lista de control final

- [ ] Fotograma 0 con acción y riesgo. Segundo golpe visual antes de 2,5 s.
- [ ] Protagonista con nombre y meta en los primeros ~8 s, de vuelta en el cierre.
- [ ] Promesa en los primeros ~10 s. Respuesta con dato nuevo en una de las dos últimas escenas.
- [ ] FFmpeg detecta al menos la duración en segundos dividida entre 3. Pega el resultado junto al mínimo.
- [ ] Tabla de planos revisada: ≥20 imágenes distintas por minuto, cambio de imagen cada 2–3 s, ≥80 % de cortes a imágenes nuevas, ≥10 escenarios u objetos, máximo dos planos consecutivos por escenario y cuatro imágenes distintas antes de regresar.
- [ ] Cámara en movimiento visible y al menos un elemento del encuadre animado en cada plano. Ningún tramo quieto >0,3 s.
- [ ] Titular o prueba nueva cada 2–3 s, ≤12 palabras sin novedad visual y máximo 3 s seguidos por ficha.
- [ ] Hoja de contactos extraída del MP4 final, un fotograma cada 0,5 s.
- [ ] Voz a ~3 palabras/s, subtítulos por unidades de sentido en la franja reservada y desfase <0,15 s.
- [ ] 55–62 s y 130–180 palabras.
- [ ] Voz −16 LUFS, música −36 LUFS, efectos −28 LUFS, máster −14 LUFS y pico real ≤−2 dBTP.
- [ ] Todas las cifras en pantalla se oyen. Texto dentro de los márgenes.
- [ ] Sin imágenes gráficas, citas o chats inventados, fotos reales de víctimas ni atribuciones de culpabilidad sin condena.
