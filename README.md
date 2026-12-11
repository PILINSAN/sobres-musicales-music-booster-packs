# Sobres Musicales · Music Booster Packs

Aplicación web interactiva con colección de cartas musicales holográficas (WebGL), apertura de sobres sorpresa, reproductor con onda estilo Namida y transición entre vistas (`Inicio` y `Álbum de Cartas`).

## Enlace de la aplicación
- **Abrir aplicación:** [https://design-further-thoroughly-success.trycloudflare.com](https://design-further-thoroughly-success.trycloudflare.com)

> Nota: si usas un túnel rápido de `trycloudflare.com`, la URL cambia cada vez que reinicias `cloudflared` o mientras el túnel esté levantado en tu PC.

## Características principales
- **Álbum de Cartas (`#album`):** filtros por estado (*Todas*, *En el álbum*, *Por descubrir*), apertura de sobres y vista detallada con cartas holográficas y fragmentos de audio.
- **Reproductor y navegación (`InicioView`):** cambio entre secciones, reproductor de pistas con barra de ondas y control de visibilidad de la barra en escritorio y móvil.
- **Soporte móvil:** gestos táctiles optimizados, control de reproducción al salir de la pestaña/navegador y sin destello azul al tocar elementos.

## Desarrollo local

```bash
npm install
npm run dev
