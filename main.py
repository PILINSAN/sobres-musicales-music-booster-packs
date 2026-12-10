from pathlib import Path
import time
import numpy as np
from PIL import Image

RAMP = " .:-=+*#%@"
BPM = 123.0  # Tempo de Selfless (The New Abnormal)


def render_frame(
    base_rgb: np.ndarray,
    beat_phase: float,
    pulse: float,
    cols: int,
    rows: int,
) -> str:
    # Desplazamiento sutil tipo "cabeceando" al ritmo (y leve vaivén horizontal)
    dy = int(round(pulse * 2.0))
    dx = int(round(np.sin(beat_phase * np.pi) * 1.2 * pulse))

    # Máscara suave para enfocar el movimiento en la parte superior/central (cabeza)
    yy, xx = np.mgrid[0:rows, 0:cols].astype(np.float32)
    ny = yy / max(1, rows - 1)
    nx = (xx - cols * 0.45) / max(1.0, cols * 0.35)

    head_mask = np.exp(-(((ny - 0.30) / 0.24) ** 2 + (nx / 1.15) ** 2))
    head_mask = np.clip(head_mask, 0.0, 1.0)

    rgb = base_rgb.copy()

    # Desplazar píxeles dentro de la zona de la cabeza
    src_y = np.clip(np.round(yy - dy).astype(int), 0, rows - 1)
    src_x = np.clip(np.round(xx - dx).astype(int), 0, cols - 1)
    shifted = base_rgb[src_y, src_x]

    # Mezclar posición original y desplazada según la máscara de la cabeza
    mask_3d = head_mask[..., None]
    rgb = base_rgb * (1.0 - mask_3d) + shifted * mask_3d

    # Realce de brillo ("light") en el pulso del beat, más marcado en la cabeza
    light_boost = 1.0 + pulse * (0.12 + 0.28 * head_mask[..., None])
    rgb = np.clip(rgb * light_boost, 0, 255)

    # Luminancia para elegir el carácter de RAMP
    grey = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    idx = np.clip((grey / 255.0) * (len(RAMP) - 1), 0, len(RAMP) - 1).astype(int)

    rgb_int = rgb.astype(np.int32)
    lines = []
    for y in range(rows):
        row_chars = []
        for x in range(cols):
            r, g, b = rgb_int[y, x]
            ch = RAMP[idx[y, x]]
            row_chars.append(f"\033[38;2;{r};{g};{b}m{ch}")
        row_chars.append("\033[0m")
        lines.append("".join(row_chars))

    return "\n".join(lines)


def run_animation(image_path: str, cols: int = 90, aspect: float = 0.50, fps: int = 24) -> None:
    img = Image.open(image_path).convert("RGB")
    w, h = img.size
    rows = max(1, int((h / w) * cols * aspect))
    resized = img.resize((cols, rows), Image.Resampling.LANCZOS)
    base_rgb = np.asarray(resized, dtype=np.float32)

    beat_duration = 60.0 / BPM
    frame_delay = 1.0 / fps
    start_time = time.perf_counter()

    # Ocultar cursor y limpiar pantalla una vez
    print("\033[?25l\033[2J", end="", flush=True)
    try:
        while True:
            t0 = time.perf_counter()
            elapsed = t0 - start_time

            beats = elapsed / beat_duration
            beat_phase = beats % 1.0
            # Pulso agudo al inicio de cada beat (cae rápido y sube en el siguiente golpe)
            pulse = np.exp(-beat_phase * 4.5) * (0.5 + 0.5 * np.cos((beat_phase - 0.15) * np.pi))
            pulse = float(np.clip(pulse, 0.0, 1.0))

            frame = render_frame(base_rgb, beat_phase, pulse, cols, rows)
            # Mover cursor arriba a la izquierda sin parpadeo brusco
            print(f"\033[H{frame}", end="", flush=True)

            spent = time.perf_counter() - t0
            if spent < frame_delay:
                time.sleep(frame_delay - spent)
    except KeyboardInterrupt:
        pass
    finally:
        # Restaurar cursor y colores
        print("\033[0m\033[?25h", flush=True)


if __name__ == "__main__":
    target = Path("TNA.jpg")
    if not target.exists():
        print("No se encontró 'TNA.jpg' en la carpeta del proyecto.")
    else:
        run_animation(str(target), cols=90, aspect=0.50, fps=24)