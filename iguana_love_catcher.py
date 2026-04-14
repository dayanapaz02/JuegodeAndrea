from pathlib import Path
import random

import pygame

# Inicializar
pygame.init()

# Pantalla (resolución lógica)
ancho = 600
alto = 800
ZOOM_MIN = 0.75
ZOOM_MAX = 2.5
zoom = 1.0
fullscreen = False

ventana = pygame.display.set_mode(
    (int(ancho * zoom), int(alto * zoom)), pygame.RESIZABLE
)
pygame.display.set_caption("🦎 Iguana Love Catcher")
canvas = pygame.Surface((ancho, alto))

# Rutas
BASE_DIR = Path(__file__).resolve().parent
RUTA_RECORD = BASE_DIR / "mejor_puntuacion.txt"

# Colores
blanco = (255, 255, 255)
negro = (0, 0, 0)
rosa = (255, 170, 220)
rosa_suave = (255, 235, 245)

# Fondo
img_fondo = pygame.image.load(BASE_DIR / "fondo.png").convert()
img_fondo = pygame.transform.smoothscale(img_fondo, (ancho, alto))

# Iguana
img_iguana = pygame.image.load(BASE_DIR / "iguana.png").convert_alpha()
img_iguana = pygame.transform.smoothscale(img_iguana, (120, 70))
iguana = img_iguana.get_rect(midbottom=(ancho // 2, alto - 20))
velocidad_iguana = 7

# Corazón
img_corazon_src = pygame.image.load(BASE_DIR / "corazon.png").convert_alpha()
img_corazon = pygame.transform.smoothscale(img_corazon_src, (45, 45))
img_corazon_vida = pygame.transform.smoothscale(img_corazon_src, (26, 26))
corazon = img_corazon.get_rect(topleft=(random.randint(0, ancho - 45), -45))
velocidad_corazon = 5.0
incremento_velocidad = 0.35

# Puntuación y vidas
puntos = 0
vidas = 5
mejor_puntuacion = 0
fuente = pygame.font.SysFont(None, 40)
fuente_efecto = pygame.font.SysFont(None, 28)
fuente_mensaje = pygame.font.SysFont(None, 30)
fuente_final = pygame.font.SysFont(None, 46)

mensajes_ganar = [

    "Andrea, cada corazón que atrapo me acerca más a ti",
    "Un corazón más para ti, Andrea… porque uno nunca es suficiente",
    "Andrea, mira… lo atrapé pensando en ti",
    "Cada punto es un latido que dice tu nombre, Andrea",
    "Andrea, esta iguana solo caza corazones que te pertenecen",
    "Otro corazón para Andrea… colección infinita",
    "Andrea, esto ya parece amor… no solo un juego",
    "Si ganar significa pensar en ti, Andrea… voy invencible",
]

mensajes_perder = [
    "Andrea… se me escapó, igual que tú",
    "Perdí un corazón… y dolió como perderte, Andrea",
    "Andrea, fallé… pero sigo intentando por ti",
    "Ese corazón cayó… como yo caí por ti, Andrea",
    "Andrea, incluso perdiendo… sigo pensando en ti ",
    "Se fue un corazón… pero no lo que siento por ti, Andrea",
    "Andrea, esto duele más de lo que debería ",
    "Perdí uno… pero tú sigues siendo mi mayor puntuación, Andrea",
]

# Efectos visuales
efectos_captura = []
mensaje_actual = ""
mensaje_timer = 0
pausado = False
mostrando_panel_mensajes = False
scroll_mensajes = 0

# Reloj
clock = pygame.time.Clock()


def cargar_mejor_puntuacion():
    if not RUTA_RECORD.exists():
        return 0

    try:
        return int(RUTA_RECORD.read_text(encoding="utf-8").strip() or "0")
    except ValueError:
        return 0


def guardar_mejor_puntuacion(nuevo_record):
    RUTA_RECORD.write_text(str(nuevo_record), encoding="utf-8")


def reiniciar_corazon():
    corazon.x = random.randint(0, ancho - corazon.width)
    corazon.y = -corazon.height


def mostrar_mensaje(lista_mensajes):
    global mensaje_actual, mensaje_timer
    mensaje_actual = random.choice(lista_mensajes)
    mensaje_timer = 180


def dibujar_texto_centrado(destino, texto, fuente_texto, color, y):
    superficie = fuente_texto.render(texto, True, color)
    destino.blit(superficie, (ancho // 2 - superficie.get_width() // 2, y))


def ajustar_ventana_por_zoom():
    global ventana
    if fullscreen:
        return
    ventana = pygame.display.set_mode(
        (int(ancho * zoom), int(alto * zoom)), pygame.RESIZABLE
    )


def aplicar_fullscreen(nuevo_fullscreen):
    global ventana, fullscreen
    fullscreen = nuevo_fullscreen
    if fullscreen:
        ventana = pygame.display.set_mode((0, 0), pygame.FULLSCREEN)
    else:
        ajustar_ventana_por_zoom()


def envolver_texto(texto, fuente_texto, max_ancho):
    palabras = texto.split()
    lineas = []
    actual = ""
    for palabra in palabras:
        candidato = f"{actual} {palabra}".strip()
        if fuente_texto.size(candidato)[0] <= max_ancho:
            actual = candidato
        else:
            if actual:
                lineas.append(actual)
            actual = palabra
    if actual:
        lineas.append(actual)
    return lineas


def presentar_frame():
    w, h = ventana.get_size()
    escala = min(w / ancho, h / alto)
    render_w = max(1, int(ancho * escala))
    render_h = max(1, int(alto * escala))
    frame = pygame.transform.smoothscale(canvas, (render_w, render_h))
    x = (w - render_w) // 2
    y = (h - render_h) // 2
    ventana.fill(negro)
    ventana.blit(frame, (x, y))
    pygame.display.flip()


def dibujar_panel_mensajes():
    global scroll_mensajes
    caja = pygame.Rect(20, 80, ancho - 40, alto - 160)
    pygame.draw.rect(canvas, rosa_suave, caja, border_radius=18)
    pygame.draw.rect(canvas, rosa, caja, width=2, border_radius=18)

    titulo = fuente.render("Todos los mensajes de amor", True, negro)
    canvas.blit(titulo, (ancho // 2 - titulo.get_width() // 2, caja.y + 14))

    instrucciones = fuente_mensaje.render("M cerrar | Flechas arriba/abajo para scroll", True, negro)
    canvas.blit(
        instrucciones,
        (ancho // 2 - instrucciones.get_width() // 2, caja.y + 52),
    )

    lista = [f"❤️ {mensaje}" for mensaje in mensajes_ganar] + [f"💔 {mensaje}" for mensaje in mensajes_perder]
    y_inicio = caja.y + 90
    y_fin = caja.bottom - 16
    alto_linea = 30
    max_ancho_texto = caja.width - 24

    lineas = []
    for item in lista:
        envueltas = envolver_texto(item, fuente_mensaje, max_ancho_texto)
        lineas.extend(envueltas)
        lineas.append("")

    lineas_visibles = max(1, (y_fin - y_inicio) // alto_linea)
    max_scroll = max(0, len(lineas) - lineas_visibles)
    scroll_mensajes = max(0, min(scroll_mensajes, max_scroll))

    y = y_inicio
    for linea in lineas[scroll_mensajes : scroll_mensajes + lineas_visibles]:
        if linea:
            surf = fuente_mensaje.render(linea, True, negro)
            canvas.blit(surf, (caja.x + 12, y))
        y += alto_linea


mejor_puntuacion = cargar_mejor_puntuacion()

ejecutando = True
while ejecutando:
    clock.tick(60)
    canvas.blit(img_fondo, (0, 0))

    # Eventos
    for evento in pygame.event.get():
        if evento.type == pygame.QUIT:
            ejecutando = False
        if evento.type == pygame.VIDEORESIZE and not fullscreen:
            ventana = pygame.display.set_mode(evento.size, pygame.RESIZABLE)
        if evento.type == pygame.KEYDOWN:
            if evento.key == pygame.K_p:
                pausado = not pausado
            if evento.key == pygame.K_m:
                mostrando_panel_mensajes = not mostrando_panel_mensajes
            if evento.key == pygame.K_F11:
                aplicar_fullscreen(not fullscreen)
            if evento.key in (pygame.K_PLUS, pygame.K_KP_PLUS, pygame.K_EQUALS):
                zoom = min(ZOOM_MAX, zoom + 0.1)
                ajustar_ventana_por_zoom()
            if evento.key in (pygame.K_MINUS, pygame.K_KP_MINUS):
                zoom = max(ZOOM_MIN, zoom - 0.1)
                ajustar_ventana_por_zoom()
            if mostrando_panel_mensajes and evento.key == pygame.K_UP:
                scroll_mensajes = max(0, scroll_mensajes - 1)
            if mostrando_panel_mensajes and evento.key == pygame.K_DOWN:
                scroll_mensajes += 1

    if mostrando_panel_mensajes:
        dibujar_panel_mensajes()
        presentar_frame()
        continue

    if pausado:
        caja = pygame.Rect(20, alto // 2 - 60, ancho - 40, 120)
        pygame.draw.rect(canvas, rosa_suave, caja, border_radius=18)
        pygame.draw.rect(canvas, rosa, caja, width=2, border_radius=18)
        dibujar_texto_centrado(canvas, "PAUSA", fuente_final, negro, caja.y + 18)
        dibujar_texto_centrado(
            canvas, "P seguir | M mensajes | + / - zoom | F11 pantalla completa", fuente_mensaje, negro, caja.y + 72
        )
        presentar_frame()
        continue

    # Movimiento iguana
    teclas = pygame.key.get_pressed()
    if teclas[pygame.K_LEFT] and iguana.x > 0:
        iguana.x -= velocidad_iguana
    if teclas[pygame.K_RIGHT] and iguana.x < ancho - iguana.width:
        iguana.x += velocidad_iguana
    if teclas[pygame.K_UP] and iguana.y > 0:
        iguana.y -= velocidad_iguana
    if teclas[pygame.K_DOWN] and iguana.y < alto - iguana.height:
        iguana.y += velocidad_iguana

    # Movimiento corazón
    corazon.y += velocidad_corazon

    # Colisión
    if iguana.colliderect(corazon):
        puntos += 1
        velocidad_corazon = min(14, velocidad_corazon + incremento_velocidad)
        mejor_puntuacion = max(mejor_puntuacion, puntos)
        # Guardamos un pequeño popup temporal +1 en el punto de captura.
        efectos_captura.append(
            {"x": corazon.centerx, "y": corazon.centery, "timer": 24}
        )
        mostrar_mensaje(mensajes_ganar)
        reiniciar_corazon()

    # Si se escapa
    if corazon.y > alto:
        vidas -= 1
        mostrar_mensaje(mensajes_perder)
        reiniciar_corazon()
        if vidas <= 0:
            ejecutando = False

    # Dibujar
    canvas.blit(img_iguana, iguana)
    canvas.blit(img_corazon, corazon)

    texto_puntos = fuente.render(f"Puntos: {puntos}", True, negro)
    texto_record = fuente.render(f"Mejor: {mejor_puntuacion}", True, negro)
    texto_velocidad = fuente.render(f"Vel: {velocidad_corazon:.1f}", True, negro)
    texto_vidas = fuente.render("Vidas:", True, negro)

    canvas.blit(texto_puntos, (10, 10))
    canvas.blit(texto_record, (10, 45))
    canvas.blit(texto_velocidad, (10, 80))
    canvas.blit(texto_vidas, (10, 115))

    x_vidas = 110
    y_vidas = 116
    for _ in range(vidas):
        canvas.blit(img_corazon_vida, (x_vidas, y_vidas))
        x_vidas += img_corazon_vida.get_width() + 6

    # Animamos y dibujamos los efectos de captura.
    for efecto in efectos_captura[:]:
        efecto["y"] -= 1.2
        efecto["timer"] -= 1
        texto_efecto = fuente_efecto.render("+1 LOVE!", True, rosa)
        canvas.blit(
            texto_efecto,
            (efecto["x"] - texto_efecto.get_width() // 2, efecto["y"]),
        )
        if efecto["timer"] <= 0:
            efectos_captura.remove(efecto)

    if mensaje_timer > 0:
        mensaje_timer -= 1
        caja = pygame.Rect(20, alto - 150, ancho - 40, 110)
        pygame.draw.rect(canvas, rosa_suave, caja, border_radius=18)
        pygame.draw.rect(canvas, rosa, caja, width=2, border_radius=18)
        max_ancho_texto = caja.width - 24
        lineas = envolver_texto(mensaje_actual, fuente_mensaje, max_ancho_texto)
        total_alto = sum(fuente_mensaje.size(linea)[1] for linea in lineas)
        y = caja.y + (caja.height - total_alto) // 2
        for linea in lineas[:3]:
            surf = fuente_mensaje.render(linea, True, negro)
            canvas.blit(surf, (ancho // 2 - surf.get_width() // 2, y))
            y += surf.get_height()

    presentar_frame()

guardar_mejor_puntuacion(max(mejor_puntuacion, puntos))

# Pantalla final
canvas.blit(img_fondo, (0, 0))
dibujar_texto_centrado(canvas, "Juego terminado", fuente_final, negro, alto // 2 - 80)
dibujar_texto_centrado(canvas, f"Puntos: {puntos}", fuente, negro, alto // 2 - 10)
dibujar_texto_centrado(
    canvas, f"Mejor puntuación: {max(mejor_puntuacion, puntos)}", fuente, negro, alto // 2 + 30
)
dibujar_texto_centrado(
    canvas, "Tip: M mensajes | + / - zoom | F11 pantalla completa | P pausa", fuente_mensaje, negro, alto // 2 + 80
)
presentar_frame()
pygame.time.wait(2400)

pygame.quit()

