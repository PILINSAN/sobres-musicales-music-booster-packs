# Sobres Musicales · Music Booster Packs

## Enlace de la aplicación
- **Abrir aplicación:** [https://design-further-thoroughly-success.trycloudflare.com](https://design-further-thoroughly-success.trycloudflare.com)

> Nota: si usas un túnel rápido de `trycloudflare.com`, la URL se mantiene mientras el túnel y tu servidor local estén activos o cambia si reinicias `cloudflared`.

## Descripción

### ¿Qué es?
Es una aplicación web interactiva inspirada en sobres coleccionables y música de The Strokes, dividida en dos vistas principales conectadas mediante hash (`Inicio` y `#album` / `Álbum de Cartas`).

### ¿Qué hace?
- **Colección y Álbum de Cartas (`AlbumView`):** muestra cartas coleccionables vinculadas a canciones, permite filtrar por *Todas*, *En el álbum* o *Por descubrir*, abrir sobres sorpresa para desbloquear cartas y inspeccionar cada carta en un modal con información, carrusel/deslizamiento y reproducción de fragmentos con *fade-in* y *fade-out*.
- **Reproductor y navegación (`InicioView`):** permite desplazarse entre secciones (*Colección*, *Inicio* y *Música*), reproducir pistas locales o cargar un archivo de audio desde el dispositivo, controlar pista anterior/siguiente, mantener presionado para velocidad `x2`, visualizar ondas de audio y mostrar u ocultar la barra inferior del reproductor.
- **Experiencia móvil y de escritorio:** optimiza el deslizamiento táctil de cartas, detiene o pausa el audio al cambiar de pestaña o salir de la vista/navegador y elimina el destello azul nativo al tocar botones o elementos.

### ¿Cómo está hecha?
La interfaz está construida con **React** (`App.jsx`, `InicioView.jsx` y `AlbumView.jsx`) y estilos en **CSS** (`album.css` y hojas de estilos de la vista principal). Combina componentes de React con módulos y scripts en **JavaScript** (`galaxy-bg.js`, `holo-webgl.js`, `music-namida.js`, `music-dock.js`, `sling-buttons.js`, `lenticular.js` y `neon-glyphs.js`) para los efectos visuales con **WebGL** / **Canvas**, el análisis de audio con **Web Audio API** y la persistencia local de cartas desbloqueadas en `localStorage`. Para exponer la aplicación local (`localhost:3000`) hacia el exterior durante pruebas se utiliza **Cloudflare Tunnel (`cloudflared`)**.

## Lo que utilicé

| Categoría | Elemento utilizado | Enlace / Uso en el proyecto |
| :--- | :--- | :--- |
| **Aplicación web** | Sobres Musicales · Music Booster Packs | [https://design-further-thoroughly-success.trycloudflare.com](https://design-further-thoroughly-success.trycloudflare.com) |
| **Frontend** | React + JavaScript + CSS | Estructura de vistas (`InicioView`, `AlbumView`), estados, eventos y estilos responsivos |
| **Gráficos y efectos** | WebGL & HTML5 Canvas | Fondo de galaxia (`galaxy-bg.js`), cartas holográficas (`holo-webgl.js`) y glifos (`neon-glyphs.js`) |
| **Audio** | HTML5 `<audio>` & Web Audio API | Reproducción de pistas/fragmentos, barra de ondas (`music-namida.js`) y dock (`music-dock.js`) |
| **Almacenamiento** | `localStorage` | Guarda las cartas desbloqueadas en el álbum (`strokes_music_album_unlocked_v1`) |
| **Túnel / Pruebas** | Cloudflare Tunnel (`cloudflared`) | Exposición temporal de `http://localhost:3000` mediante `trycloudflare.com` |
| **Repositorio** | Git & GitHub | Control de versiones y alojamiento del código fuente |

## Desarrollo local

```bash
npm install
npm run dev
