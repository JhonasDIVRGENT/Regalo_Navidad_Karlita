# Navidad de Karlita

## Abrir en esta computadora

Desde PowerShell en D:\Navidad_Karla ejecuta `npm.cmd run dev` y deja la ventana abierta. Si acabas de descargar una copia, usa antes `npm.cmd ci` con Node 24.

| Enlace | Qué verás |
| --- | --- |
| [Regalo abierto](http://127.0.0.1:5174/?ver=karlita) | Saludo de Navidad y botón para iniciar el árbol |
| [Ensayo de medianoche](http://127.0.0.1:5174/?ver=karlita-medianoche) | Últimos diez segundos y saludo automático |
| [Portada normal](http://127.0.0.1:5174/) | Hora real del dispositivo con apertura el 25 de diciembre de 2026 a las 00:00 en Perú |
| [Editor local](http://127.0.0.1:5174/editar) | Textos y miniaturas de los recuerdos |

Los enlaces locales funcionan en el equipo que ejecuta Vite. Repite la historia tocando el copo de nieve. Al abrir el regalo se activa la música, salvo que ya la hayas silenciado. Toca la estrella para ver la carta. Al abrir los 27 recuerdos en la misma visita aparece una sorpresa. Los deseos se guardan en ese navegador.

## Personalizar

1. En el editor abre **Mensajes** para la carta, el saludo y las frases de luz. Usa **Fotos y videos** para identificar un recuerdo por su miniatura y editar su título y mensaje.
2. Pulsa **Guardar** antes de cambiar de sección. El editor crea copias previas en `output/respaldo`. Si también cambiaste un archivo a mano, recarga el editor. Al editar, la vista previa de Vite puede reiniciarse.
3. Para cambiar fotos, trabaja con los originales en `FotosKarla`. Conserva una copia aparte de todo el material. El editor nunca modifica los originales.
4. Ejecuta `npm.cmd run fotos` después de cualquier cambio a los archivos. Revisa las miniaturas y los mensajes. Para forzar la conversión aunque la fecha del archivo sea antigua, usa `npm.cmd run fotos -- --todo`.

| Acción | Cómo hacerlo |
| --- | --- |
| Añadir una foto o video | Copia el HEIC, HEIF, JPG, PNG, WebP, MOV, M4V o MP4 con un nombre único en FotosKarla |
| Reemplazar un recuerdo | Conserva la parte del nombre anterior al primer punto. Si cambias la extensión, mueve el original anterior fuera de FotosKarla |
| Quitar un recuerdo | Añade el nombre completo a herramientas/ignorar.txt. Al regenerar, se quitan su copia web y su ficha del álbum |
| Ajustar el encuadre | En src/datos/recuerdos.json cambia foco y zoom. El centro es [0.5, 0.5] y el zoom mínimo es 1. Regenera las fotos |

La conversión sincroniza toda la carpeta. No la ejecutes con una selección parcial de los originales. Requiere Python, FFmpeg y FFprobe. Para instalar las dependencias de Python usa `python -m pip install -r herramientas/requirements.txt`. No quites las dos cartas privadas de la lista de exclusiones.

## Archivos para editar a mano

- `src/config/textos.json` contiene las frases generales, la dedicatoria y los ocho mensajes de las esferas vacías.
- `src/datos/recuerdos.json` contiene los títulos y mensajes individuales. Conserva los identificadores. El orden de las fichas determina el recorrido.
- `src/config/ajustes.js` controla la fecha, la clave de ensayo y la cantidad de esferas vacías.
- `src/config/arbol.js` controla los colores, la densidad y el ritmo. La escena de Three.js vive en `src/escena3d`. La interfaz está en `src/ui` y la coordinación en `src/main.js`.
- `public/navidad.mp3` contiene la música instrumental. Las fotos web y sus miniaturas se generan automáticamente.

## Preparar una entrega

Ejecuta `npm.cmd test` y `npm.cmd run build`. Netlify puede compilar con netlify.toml. Para una entrega manual usa únicamente la carpeta `dist` recién compilada. Después de editar vuelve a compilar. El editor local y las copias de respaldo quedan fuera del paquete.

La cuenta regresiva es una sorpresa visual. Tanto los parámetros de prueba como los archivos de recuerdos son accesibles a quien conozca sus direcciones si se publica la web. Las instrucciones de no indexar no son una contraseña. Para mantener las fotos privadas usa acceso restringido en el alojamiento. El enlace para Karlita es la dirección base sin parámetros.
