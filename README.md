# Navidad de Karlita

Aplicación web estática que convierte un álbum de fotos y videos en un árbol de Navidad interactivo. **Vite** sirve y compila los módulos de JavaScript, **Three.js** dibuja la escena con WebGL y **GSAP** sincroniza las frases de luz con el crecimiento del árbol. El álbum y los diálogos usan HTML y CSS.

[Arranque local](#arranque-local) · [Arquitectura](#arquitectura) · [Editar contenido](#editar-contenido) · [Procesar fotos y videos](#procesar-fotos-y-videos) · [Pruebas y entrega](#pruebas-y-entrega)

## Arranque local

Usa **Node.js 24** y npm, como en [Netlify](netlify.toml). El repositorio incluye las copias web de los recuerdos. Python y FFmpeg solo hacen falta al regenerarlas.

Desde la raíz de una copia recién clonada, ejecuta estos comandos en PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

En las siguientes sesiones basta con `npm.cmd run dev`. En macOS o Linux usa `npm` en lugar de `npm.cmd`. También puedes abrir [Abrir regalo.cmd](Abrir%20regalo.cmd) en Windows con las dependencias instaladas.

| Vista | Cómo comprobarla |
| --- | --- |
| [Portada](http://127.0.0.1:5174/) | Usa el reloj del dispositivo. A partir del 25 de diciembre de 2026 a las 00:00 de Perú muestra el saludo. |
| [Apertura inmediata](http://127.0.0.1:5174/?ver=karlita) | Pulsa **Abrir mi regalo** para iniciar la experiencia. |
| [Ensayo de medianoche](http://127.0.0.1:5174/?ver=karlita-medianoche) | Espera diez segundos. El saludo debe aparecer sin recargar. |
| [Editor local](http://127.0.0.1:5174/editar) | Modifica los mensajes y revisa las miniaturas. Solo funciona con el servidor de desarrollo. |

[Vite](vite.config.js) escucha en `127.0.0.1:5174` con `strictPort`. Los enlaces funcionan en el equipo que ejecuta el servidor. Si Vite avisa que el proyecto ya está activo, usa la instancia abierta. Para detenerla, pulsa `Ctrl+C` en la terminal que la inició.

## Arquitectura

Empieza por [index.html](index.html) para identificar los elementos de la página y por [src/main.js](src/main.js) para seguir los eventos. La interfaz y la escena comparten una colección de recuerdos. Por eso una foto abierta desde el árbol también cuenta como vista en el álbum.

La colección actual contiene **29 recuerdos** (24 imágenes y 5 videos). El árbol intercala 8 esferas vacías, así que tiene 37 esferas interactivas. El visor calcula el total del álbum a partir de los datos.

```mermaid
flowchart TD
    HTML["index.html"] --> Main["src/main.js"]
    Main --> Portada["ui/portada.js"]
    Portada --> Tiempo["servicios/modo.js y tiempo.js"]
    Portada -->|Al llegar a la hora| Carga["precargar()"]
    Carga -->|import dinámico| Escena["escena3d/index.js"]
    JSON["recuerdos.json y atlas.json"] --> Datos["datos/index.js"]
    Datos -->|RECUERDOS y ATLAS| Escena
    Datos -->|RECUERDOS| Visor["ui/visor.js"]
    Escena -->|alTocar| Visor
    Main --> Vista["ui/constelacion.js"]
    Vista -->|Foto seleccionada| Visor
    Visor --> Deseos["servicios/propositos.js"]
    Deseos --> Almacen["localStorage"]
```

### De la cuenta regresiva al árbol

1. [modo.js](src/servicios/modo.js) resuelve la hora de apertura a partir de `?ver=` y [ajustes.js](src/config/ajustes.js). [tiempo.js](src/servicios/tiempo.js) calcula la diferencia con `Date.now()`. El sufijo `-05:00` fija la medianoche de Perú aunque el visitante esté en otra zona horaria.
2. [portada.js](src/ui/portada.js) actualiza la cuenta, vuelve a comprobar la hora al recuperar la pestaña y llama a `precargar()` cuando muestra el saludo. [main.js](src/main.js) conserva la promesa de carga para que el botón de apertura reutilice la misma escena.
3. Al pulsar el botón, [musica.js](src/servicios/musica.js) intenta reproducir `public/navidad.mp3`. [crearEscena()](src/escena3d/index.js) prepara la cámara, las texturas y los controles. Si la escena falla al iniciar, la aplicación abre la vista de [fotos flotantes](src/ui/constelacion.js).
4. [frases.js](src/escena3d/frases.js) dibuja texto en un lienzo auxiliar y toma muestras de los píxeles para situar las partículas. GSAP anima el paso de las letras a las ramas. **Saltar** y la preferencia de movimiento reducido permiten ir directamente al árbol completo.

### Cómo una esfera abre la foto correcta

- [datos/index.js](src/datos/index.js) busca cada `id` en `atlas.json`, obtiene su celda y construye las rutas de la imagen y del video. Descarta las fichas sin celda. [intercalar.js](src/datos/intercalar.js) añade las esferas vacías conservando el orden del álbum.
- [forma.js](src/escena3d/forma.js) calcula la posición y el radio de cada esfera. [bolas.js](src/escena3d/bolas.js) dibuja las esferas mediante `InstancedMesh`. El shader usa el número de celda para extraer la miniatura de una sola textura, `atlas.webp`.
- [toques.js](src/escena3d/toques.js) proyecta los centros visibles a coordenadas de pantalla y distingue un toque de un arrastre. Devuelve el índice de la esfera o el valor `'estrella'`. En `main.js`, ese índice selecciona `RECUERDOS[id]`. La estrella abre la dedicatoria.
- [visor.js](src/ui/visor.js) muestra el archivo completo y registra el **identificador de la ficha** en un `Set`. El índice de la esfera cambia al intercalar elementos. El identificador se mantiene al reordenar el álbum.

Para depurar un toque, coloca un punto de interrupción en esta función de [main.js](src/main.js) y examina `id` y `RECUERDOS[id]`.

```js
alTocar: id => id === 'estrella' ? visor.carta() : visor.recuerdo(RECUERDOS[id]),
```

Si la esfera muestra una miniatura equivocada, compara `RECUERDOS[id].celda` con [atlas.json](src/datos/atlas.json). Si el problema está en el visor, comprueba la ruta `RECUERDOS[id].imagen` y el campo `mensaje` de esa ficha.

### Estado y rendimiento

| Estado | Dónde vive | Cuándo cambia |
| --- | --- | --- |
| Recuerdos abiertos | `vistos` en [visor.js](src/ui/visor.js) | Cada apertura agrega un ID único. Al alcanzar `fotos.length` aparece **Una sorpresa más**. Recargar reinicia el progreso. |
| Deseos | [propositos.js](src/servicios/propositos.js), clave `navidad-karla:propositos` | Persisten en el navegador para ese origen. Si el almacenamiento falla, se mantienen en memoria durante la visita. |
| Música | [musica.js](src/servicios/musica.js) | Se pausa al reproducir un video y se reanuda según la preferencia de sonido. |
| Renderizado | [main.js](src/main.js) y [escena3d/index.js](src/escena3d/index.js) | Se pausa al abrir un diálogo, dispersar las fotos u ocultar la pestaña. |

El perfil móvil se elige al crear la escena si el puntero es poco preciso o el ancho es inferior a 760 px. En [arbol.js](src/config/arbol.js), ajusta `ramitas`, `copos` y `luzPorFrase` por perfil. `segundosPorFrase` controla la duración de cada frase.

## Editar contenido

| Quiero cambiar | Archivo y campos |
| --- | --- |
| Saludo, frases, carta y sorpresa final | [textos.json](src/config/textos.json) → `bienvenida`, `frases`, `dedicatoria` y `secreto` |
| Mensajes de las esferas vacías | [textos.json](src/config/textos.json) → `futuro`. Los mensajes se repiten en orden si hay más esferas que frases. |
| Texto de una foto o un video | [recuerdos.json](src/datos/recuerdos.json) → busca su `id` y edita `titulo` y `mensaje` |
| Fecha, parámetro de ensayo y cantidad de esferas vacías | [ajustes.js](src/config/ajustes.js) → `fechaNavidad`, `claveSecreta` y `bolasVacias` |

**Para cambiar solo textos**, guarda el JSON o usa el [editor local](http://127.0.0.1:5174/editar). En el editor pulsa **Guardar** antes de cambiar de sección. [El complemento de Vite](herramientas/editor-local.js) valida la estructura, guarda la versión anterior en `output/respaldo/` y reemplaza el archivo. Si otra ventana modificó el JSON, devuelve HTTP 409. Copia tus cambios antes de recargar.

### Ejemplo de ficha

```json
{
  "id": "paseo-01",
  "tipo": "foto",
  "titulo": "Una tarde juntos",
  "mensaje": "Todavía me acuerdo de esa tarde.",
  "fecha": null,
  "foco": [0.5, 0.4],
  "zoom": 1.2
}
```

El ejemplo corresponde a `public/recuerdos/paseo-01.webp`. Si `tipo` es `video`, la imagen sirve de portada y el reproductor usa `paseo-01.mp4`. La opción `"lectura": true` muestra las páginas manuscritas a todo el ancho del visor. Para cambiar el orden, mueve las fichas completas conservando sus identificadores.

## Procesar fotos y videos

> [!WARNING]
> `npm.cmd run fotos` sincroniza el álbum con **todos** los originales de `FotosKarla/`. Una carpeta parcial puede eliminar fichas y copias web de los archivos ausentes. Los originales están excluidos de Git. Antes de ejecutar el comando, restaura la colección completa y revisa [ignorar.txt](herramientas/ignorar.txt).

Instala Python, FFmpeg y FFprobe. Desde la raíz ejecuta lo siguiente en PowerShell.

```powershell
python -m pip install -r herramientas/requirements.txt
npm.cmd run fotos
```

[convertir_fotos.py](herramientas/convertir_fotos.py) convierte HEIC, HEIF, JPG, JPEG, PNG y WebP en imágenes WebP. Convierte MOV, M4V y MP4 en video H.264 y extrae una portada. Luego genera [atlas.json](src/datos/atlas.json) y una textura con miniaturas de 256 × 256 px. Revisa los cambios en `src/datos/` y `public/recuerdos/` antes de hacer commit.

- **Para añadir una foto**, usa un nombre único antes del primer punto. Por ejemplo, `Paseo_01.HEIC` genera el ID `paseo-01`.
- **Para reemplazar un archivo**, conserva el ID para mantener los mensajes. Si cambias la extensión, retira el original anterior de la carpeta. Usa `npm.cmd run fotos -- --todo` para forzar la conversión si el archivo tiene una fecha antigua.
- **Para reencuadrar**, ajusta `foco` como coordenadas `[x, y]` entre 0 y 1 y `zoom` desde 1. Regenera el atlas para actualizar la miniatura.
- **Para excluir un archivo**, añade el nombre completo a [ignorar.txt](herramientas/ignorar.txt) y vuelve a sincronizar. Conserva las exclusiones existentes de originales privados.

## Pruebas y entrega

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Las [pruebas de Node.js](pruebas/) verifican el reloj, la distribución de esferas, los archivos del álbum, la validación del editor y el almacenamiento de deseos. Para comprobar la interacción, abre la URL que imprime `preview` y realiza este recorrido en una pantalla estrecha y otra de escritorio.

1. Añade `?ver=karlita-medianoche` a la URL y comprueba la transición al saludo.
2. Abre el regalo, gira el árbol, toca una esfera y comprueba que la estrella abre la carta.
3. En **Álbum**, abre cada recuerdo una vez sin recargar. Los videos cuentan al abrirlos y las esferas vacías quedan fuera. Al final debe aparecer **Una sorpresa más**.
4. Añade un deseo, recarga y comprueba que siga disponible en el mismo navegador.

[netlify.toml](netlify.toml) configura Node 24, `npm run build` y la publicación de `dist/`. Para una entrega manual, compila después del último cambio y sube únicamente esa carpeta. El editor y los respaldos quedan fuera de la compilación.

**El repositorio público** incluye las copias web, las cartas manuscritas y los mensajes. El contador, los parámetros de ensayo y la cabecera `X-Robots-Tag` no restringen el acceso. Para compartir la experiencia con la cuenta normal, usa la URL base sin parámetros.
