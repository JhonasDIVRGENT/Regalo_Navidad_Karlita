"""Convierte los originales de FotosKarla/ en recuerdos livianos para la web.

Uso:  npm run fotos          (convierte archivos nuevos o modificados)
      npm run fotos -- --todo  (vuelve a convertir todo)

Qué hace:
  1. HEIC/JPG/PNG  -> public/recuerdos/<id>.webp   (máx. 1600 px)
     MOV/MP4       -> public/recuerdos/<id>.mp4    (H.264, máx. 1280 px) + portada .webp
  2. Borra los metadatos (ubicación GPS, modelo del celular).
  3. Crea public/recuerdos/atlas.webp: la miniatura que se ve dentro de cada bola.
  4. Agrega los recuerdos nuevos a src/datos/recuerdos.json SIN tocar tus textos.
"""
import json
import re
import shutil
import time
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

RAIZ = Path(__file__).resolve().parent.parent
ORIGINALES = RAIZ / "FotosKarla"
SALIDA = RAIZ / "public" / "recuerdos"
DATOS = RAIZ / "src" / "datos" / "recuerdos.json"
DATOS_ATLAS = RAIZ / "src" / "datos" / "atlas.json"
IGNORAR = RAIZ / "herramientas" / "ignorar.txt"

FOTOS = {".heic", ".heif", ".jpg", ".jpeg", ".png", ".webp"}
VIDEOS = {".mov", ".mp4", ".m4v"}
LADO_MAXIMO_FOTO = 1600
LADO_MAXIMO_VIDEO = 1280
CELDA = 256
COLUMNAS = 6


def crear_id(nombre: str) -> str:
    """IMG_6357.JPG.jpeg -> img-6357"""
    base = nombre.split(".")[0].lower()
    return re.sub(r"[^a-z0-9]+", "-", base).strip("-")


def leer_ignorados() -> set[str]:
    lineas = IGNORAR.read_text(encoding="utf-8").splitlines()
    return {l.strip().casefold() for l in lineas if l.strip() and not l.startswith("#")}


def fecha_de_foto(imagen: Image.Image) -> str | None:
    crudo = imagen.getexif().get_ifd(0x8769).get(36867)
    return str(crudo)[:10].replace(":", "-") if crudo else None


def convertir_foto(origen: Path, id_: str) -> dict:
    with Image.open(origen) as imagen:
        fecha = fecha_de_foto(imagen)
        limpia = ImageOps.exif_transpose(imagen).convert("RGB")
    limpia.thumbnail((LADO_MAXIMO_FOTO, LADO_MAXIMO_FOTO), Image.Resampling.LANCZOS)
    limpia.info.clear()
    limpia.save(SALIDA / f"{id_}.webp", quality=82, method=5)
    return {"fecha": fecha}


def sondear_video(origen: Path) -> dict:
    orden = ["ffprobe", "-v", "error", "-select_streams", "v:0", "-of", "json",
             "-show_entries", "stream=color_transfer:format_tags", str(origen)]
    return json.loads(subprocess.run(orden, capture_output=True, text=True, check=True).stdout)


def convertir_video(origen: Path, id_: str) -> dict:
    datos = sondear_video(origen)
    es_hdr = datos["streams"][0].get("color_transfer") in {"arib-std-b67", "smpte2084"}
    etiquetas = datos["format"].get("tags", {})
    fecha = etiquetas.get("com.apple.quicktime.creationdate", "")[:10] or None

    filtros = []
    if es_hdr:  # los iPhone graban en HDR; sin esto los colores salen lavados
        filtros.append("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,"
                       "tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv")
    lado = LADO_MAXIMO_VIDEO
    filtros.append(f"scale='if(gt(iw,ih),min({lado},iw),-2)':'if(gt(iw,ih),-2,min({lado},ih))'")
    filtros.append("format=yuv420p")

    video = SALIDA / f"{id_}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(origen), "-map", "0:v:0", "-map", "0:a:0?",
                    "-vf", ",".join(filtros), "-r", "30", "-c:v", "libx264", "-crf", "25", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "96k", "-map_metadata", "-1", "-movflags", "+faststart",
                    str(video)], check=True)
    portada = SALIDA / f"{id_}.webp"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0", "-i", str(video), "-frames:v", "1",
                    "-map_metadata", "-1", str(portada)], check=True)
    return {"fecha": fecha}


def recortar_celda(recuerdo: dict) -> Image.Image:
    """Recorte cuadrado alrededor de 'foco' ([x, y] de 0 a 1) y 'zoom' (1 = lo más amplio)."""
    x, y = recuerdo.get("foco", [0.5, 0.42])
    with Image.open(SALIDA / f"{recuerdo['id']}.webp") as imagen:
        ancho, alto = imagen.size
        lado = min(ancho, alto) / recuerdo.get("zoom", 1)
        izquierda = min(max(x * ancho - lado / 2, 0), ancho - lado)
        arriba = min(max(y * alto - lado / 2, 0), alto - lado)
        caja = (izquierda, arriba, izquierda + lado, arriba + lado)
        return imagen.convert("RGB").resize((CELDA, CELDA), Image.Resampling.LANCZOS, box=caja)


def crear_atlas(recuerdos: list[dict]) -> None:
    filas = max(1, -(-len(recuerdos) // COLUMNAS))
    atlas = Image.new("RGB", (COLUMNAS * CELDA, filas * CELDA))
    celdas = {}
    for i, recuerdo in enumerate(recuerdos):
        atlas.paste(recortar_celda(recuerdo), (i % COLUMNAS * CELDA, i // COLUMNAS * CELDA))
        celdas[recuerdo["id"]] = i
    atlas.save(SALIDA / "atlas.webp", quality=84, method=5)
    guardar_json(DATOS_ATLAS, {"columnas": COLUMNAS, "filas": filas, "celdas": celdas})


def guardar_json(ruta: Path, datos) -> None:
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    todo = "--todo" in sys.argv
    SALIDA.mkdir(parents=True, exist_ok=True)
    ignorados = leer_ignorados()
    guardados = json.loads(DATOS.read_text(encoding="utf-8")) if DATOS.exists() else []
    por_id = {r["id"]: r for r in guardados}

    tareas, vistos = [], {}
    for origen in sorted(ORIGINALES.iterdir()):
        extension = origen.suffix.lower()
        if origen.name.casefold() in ignorados or extension not in FOTOS | VIDEOS:
            continue
        id_ = crear_id(origen.name)
        if not id_ or id_ == "atlas":
            sys.exit(f"Cambia el nombre de {origen.name} por uno con letras o números.")
        if id_ in vistos:
            sys.exit(f"Dos archivos darían el mismo nombre: {vistos[id_]} y {origen.name}. Renombra uno.")
        vistos[id_] = origen.name
        es_video = extension in VIDEOS
        listo = (SALIDA / f"{id_}.webp").exists() and (not es_video or (SALIDA / f"{id_}.mp4").exists())
        actual = por_id.get(id_, {})
        mismo_tipo = actual.get("tipo") == ("video" if es_video else "foto")
        vigente = listo and origen.stat().st_mtime <= (SALIDA / f"{id_}.webp").stat().st_mtime
        tareas.append((origen, id_, es_video, vigente and mismo_tipo and not todo))

    if not tareas:
        sys.exit("No se encontraron originales. Se conservan los recuerdos actuales.")
    if DATOS.exists():
        respaldo = RAIZ / "output" / "respaldo"
        respaldo.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(DATOS, respaldo / f"recuerdos-{time.time_ns()}.json")

    def procesar(tarea):
        origen, id_, es_video, omitir = tarea
        if omitir:
            return id_, es_video, None
        return id_, es_video, (convertir_video if es_video else convertir_foto)(origen, id_)

    with ThreadPoolExecutor(max_workers=4) as grupo:
        resultados = list(grupo.map(procesar, tareas))

    nuevos = 0
    for id_, es_video, info in resultados:
        if id_ not in por_id:
            nuevos += 1
            por_id[id_] = {"id": id_, "tipo": "video" if es_video else "foto", "titulo": "Un recuerdo nuestro",
                           "mensaje": "", "fecha": info["fecha"], "foco": [0.5, 0.42], "zoom": 1}
            guardados.append(por_id[id_])
        elif info is not None:
            por_id[id_]["tipo"] = "video" if es_video else "foto"
            por_id[id_]["fecha"] = info["fecha"]

    # Si un original se borró o se ignoró, sale de la lista y de la web.
    recuerdos = [r for r in guardados if r["id"] in vistos]
    for archivo in SALIDA.iterdir():
        if archivo.suffix not in {".webp", ".mp4"} or archivo.stem == "atlas":
            continue
        if archivo.stem not in vistos or (archivo.suffix == ".mp4" and por_id[archivo.stem]["tipo"] != "video"):
            archivo.unlink()

    crear_atlas(recuerdos)
    guardar_json(DATOS, recuerdos)
    peso = sum(a.stat().st_size for a in SALIDA.iterdir()) / 1e6
    print(f"{len(recuerdos)} recuerdos ({nuevos} nuevos). Peso total: {peso:.1f} MB")


if __name__ == "__main__":
    main()
