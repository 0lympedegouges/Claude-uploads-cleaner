<div align="center">

<img src="docs/logo.svg" width="96" height="96" alt="Claude Uploads Cleaner logo">

# Claude Uploads Cleaner

**¿Sabes cuántos archivos le has enviado a Claude?**
Claude Uploads Cleaner averigua cuáles siguen sirviendo y elimina solo los que ya nadie necesita.

[English](README.md) · [Français](README.fr.md) · Español · [中文](README.zh.md) · [العربية](README.ar.md)

<img src="docs/visuals/demo-en.gif" width="420" alt="Claude Uploads Cleaner demo">

> ⚠️ **Proyecto independiente y no oficial.** No está afiliado a Anthropic, ni aprobado ni respaldado por Anthropic. «Claude» es una marca de Anthropic, que se usa aquí solo para indicar con qué servicio funciona la herramienta.

</div>

---

Cada PDF, captura de pantalla, currículum o foto que arrastras a una conversación con Claude se queda en tu cuenta, en **Ajustes → Privacidad → Archivos subidos**. Al cabo de unos meses pueden ser cientos o miles de archivos. claude.ai ofrece un botón de eliminar por archivo, una confirmación cada vez y ningún «seleccionar todo».

**Claude Uploads Cleaner** hace esa limpieza por ti, con cuidado. Existe como extensión del navegador, como marcador y como skill para Claude Code:

1. **Analizar**: lista tus archivos subidos, pregunta a cada uno de tus proyectos y chats cuáles siguen necesitando y te muestra el resultado. *No se elimina nada.*
2. **Limpiar**: cuando hayas revisado las listas y digas que sí, elimina solo los archivos que todos declararon inútiles.

> **La regla de oro: ante la duda, se conserva.** Un archivo solo se elimina si la conversación que lo recibió dijo claramente que ya no lo necesita, o si tú lo decidiste.

<p align="center">
  <img src="docs/images/analysis-en.png" alt="Informe de análisis: archivos para eliminar, en duda y conservados" width="860">
  <br><em>El informe de análisis (datos de demostración). Tú decides qué pasa con cada archivo «en duda».</em>
</p>

## Qué hace

| | |
|---|---|
| 🔍 **Analizar y después limpiar** | Como un limpiador de disco: no se elimina nada hasta que hayas visto las listas y dicho que sí. |
| 💬 **Pregunta a tus chats y proyectos** | Cada proyecto y cada conversación, también los nuevos, indica qué archivos sigue necesitando. Los chats sin archivos solo se leen, nunca se les pregunta. |
| ❓ **Lista «en duda»** | Respuestas poco claras, nombres técnicos, falta de respuesta… todo va a una lista que revisas antes de que pase nada. |
| 🔒 **Protecciones a tu elección** | Proyectos que nunca se tocan, palabras protegidas en los nombres de archivo (un cliente, una empresa…) y una antigüedad mínima (por ejemplo, no tocar nunca los archivos de los últimos 30 días). |
| 👯 **Duplicados** | Se señalan las copias idénticas. La más reciente siempre se conserva; las copias sobrantes solo se eliminan si estás de acuerdo. |
| ⏯️ **Reanudación tras un corte** | El progreso se guarda en cada paso. Si la página falla o se cae la conexión, continúa donde lo dejó. |
| 🧠 **Recuerda las respuestas** | A un chat que ya respondió no se le vuelve a preguntar, salvo que hayas escrito en él desde entonces. Ahorra tiempo y cuota. |
| ⏱️ **Estimación previa** | Antes de cualquier trabajo largo te dice cuántos chats va a consultar, cuánto tardará aproximadamente y que preguntar a un chat consume algo de tu cuota. |
| 🛠️ **Modo reparación** (skill) | Comprueba la estructura de la página en cada ejecución. Si claude.ai cambia, se detiene, propone una corrección, la prueba sin eliminar nada y te pide permiso antes de usarla. |
| 📄 **Informes** | Tres listas (eliminados / en duda / sin tocar) en una página HTML y en un archivo CSV para Excel, con el motivo de cada archivo. |

## Tres formas de usarlo

| | Para quién | Qué necesitas |
|---|---|---|
| 🧩 **La extensión** (recomendada) | todo el mundo, plan gratuito incluido | Chrome, Edge o Brave en un ordenador |
| 🔖 **El marcador** | todo el mundo, Firefox incluido | cualquier navegador de ordenador |
| 🤖 **El skill** | planes de pago con Claude Code | Claude Code y un navegador que Claude pueda controlar |

La extensión y el marcador abren el mismo panel pequeño en claude.ai, que te guía en 4 pasos: **Leer** (gratis, no se envía nada), **Preguntar** (opcional, consume algo de cuota), **Analizar** (no elimina nada, con un informe) y **Limpiar** (solo después de tu confirmación). El panel está disponible en español, inglés, francés, chino y árabe. Con el skill, Claude lo hace todo, responde a tus preguntas y se adapta si claude.ai cambia.

**¿Usas la aplicación de escritorio de Claude?** Usa la herramienta en tu navegador: la aplicación y claude.ai comparten la misma cuenta y los mismos archivos subidos, así que limpiar desde el navegador limpia también la aplicación. La aplicación en sí no puede ejecutar extensiones ni marcadores.

## Instalar la extensión (tutorial)

La extensión no está en la Chrome Web Store: se descarga aquí, desde GitHub. Se instala en dos minutos.

1. **Descarga** [`uploads-cleaner-extension.zip`](https://0lympedegouges.github.io/Claude-uploads-cleaner/uploads-cleaner-extension.zip) (o desde la [página de instalación](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html)).
2. **Descomprímelo** (clic derecho → *Extraer todo…* en Windows, doble clic en Mac). Obtienes una carpeta `uploads-cleaner-extension`. Guárdala en un sitio donde vaya a quedarse, como *Documentos*: si la borras, la extensión desaparece.
3. **Abre la página de extensiones**: escribe `chrome://extensions` en la barra de direcciones (`edge://extensions` en Edge, `brave://extensions` en Brave).
4. **Activa el «Modo de desarrollador»** con el interruptor de arriba a la derecha (abajo a la izquierda en Edge).
5. Haz clic en **«Cargar descomprimida»** y elige la carpeta `uploads-cleaner-extension`.
6. **Fija el icono**: haz clic en la pieza de puzle 🧩 junto a la barra de direcciones y luego en la chincheta junto a *Claude Uploads Cleaner*.
7. Ve a **claude.ai**, inicia sesión y haz clic en el icono <img src="docs/logo.svg" width="16" height="16" alt="" align="absmiddle">. Se abre una ventana aparte de claude.ai con el panel dentro: llévala a una esquina y déjala en pantalla mientras trabaja (ver *¿Por qué una ventana aparte?* más abajo).

**Conviene saber.** La extensión solo funciona en claude.ai, y solo cuando haces clic en su icono. Entonces abre claude.ai en una ventana aparte que hace el trabajo: llévala a una esquina y sigue usando el navegador (solo no la minimices). Si la cierras o la página se recarga, el siguiente clic retoma la lectura donde se quedó. No lee ningún otro sitio y no funciona en segundo plano. Chrome puede mostrar al arrancar un aviso sobre las extensiones en modo de desarrollador: es normal para una extensión instalada fuera de la Chrome Web Store, basta con cerrarlo. **Para actualizarla**, descarga el nuevo zip, sustituye el contenido de la carpeta y haz clic en ↻ bajo la extensión en `chrome://extensions`. **Para quitarla**, haz clic en *Quitar* bajo la extensión.

**¿Por qué una ventana aparte?** Claude Uploads Cleaner no tiene servidor y nunca te pide la contraseña: trabaja dentro de claude.ai, en tu propio navegador. Los navegadores duermen las pestañas ocultas y las ventanas minimizadas, y eso importa en dos momentos. **La lectura** (paso 1) abre tus proyectos y conversaciones uno a uno, como lo harías tú, y una página dormida deja de cargarlos: deja la ventana en pantalla mientras lee (pequeña, en una esquina o en parte tapada está bien; minimizada, no). Por eso la extensión abre su propia ventana: sigues navegando en tu ventana principal mientras tanto. **La limpieza** (paso 4) elimina el primer archivo haciendo clic, como lo harías tú: deja la ventana visible unos segundos. Cuando el panel muestra *Modo rápido*, envía la misma petición que claude.ai cuando eliminas un archivo, y puedes minimizar la ventana: el resto continúa, y más rápido. Si cierras la ventana, todo se detiene; el siguiente clic retoma donde estaba. Hacerlo todo con la ventana cerrada exigiría un servidor con tus credenciales de claude.ai, o pasar también la lectura por las peticiones internas de claude.ai, que Anthropic no publica y puede cambiar en cualquier momento: decidimos no hacerlo. Con el marcador, el panel se abre en la pestaña de claude.ai en la que estás: mantenla delante mientras lee.

## El marcador

Abre la [página de instalación](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html), muestra la barra de marcadores (<kbd>Ctrl</kbd>+<kbd>Mayús</kbd>+<kbd>B</kbd>, o <kbd>⌘</kbd>+<kbd>Mayús</kbd>+<kbd>B</kbd> en Mac) y arrastra a ella el botón **🧹 Claude Uploads Cleaner**. Después, haz clic en él dentro de claude.ai. No hay nada que instalar y también funciona en Firefox.

## El skill para Claude Code

Necesitas **Claude Code** (en la [aplicación de escritorio de Claude](https://claude.ai/download), pestaña *Code*, o en un terminal) y **un navegador que Claude pueda usar con la sesión de claude.ai iniciada**: el navegador integrado de la aplicación de escritorio o Claude in Chrome. Tú inicias la sesión; Uploads Cleaner nunca escribe contraseñas.

En Claude Code, escribe:

```
/plugin marketplace add 0lympedegouges/Claude-uploads-cleaner
/plugin install uploads-cleaner@uploads-cleaner
```

Luego dile a Claude **uploads cleaner** o «limpia mis archivos subidos». La primera vez te hace tres preguntas sencillas (proyectos protegidos, palabras protegidas, antigüedad mínima), lanza el análisis, abre el informe y espera tu decisión.

## Tus datos son tuyos

- Todo lo que escribe Uploads Cleaner (ajustes, respuestas, informes) se queda **en tu ordenador**: en una carpeta `.uploads-cleaner` de tu carpeta personal para el skill, en tu navegador para la extensión y el marcador (un botón del panel lo borra). No se envía nada a ningún sitio.
- Usa claude.ai **como lo harías tú**, mediante la página normal. Sin API oculta y sin contraseña.
- **Ten en cuenta:** eliminar un archivo subido **no** borra el texto que Claude ya extrajo de él en una conversación. Para borrarlo también, elimina la propia conversación.
- **Preguntar** a un chat añade un mensaje a ese chat y consume un poco de tu cuota de Claude. Siempre se te dice antes cuántos chats se van a consultar.

## Estado: beta

Funciona en cuentas reales (probado en diciembre de 2026), pero controla la página web de claude.ai, que puede cambiar en cualquier momento. Empieza por **Analizar**, lee las listas y avisa de cualquier cosa rara en [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

## Límites

- **Ante la duda, se conserva.** claude.ai no indica a qué conversación pertenece un archivo, así que se lee todo; un archivo que no se puede situar, una miniatura sin nombre o una respuesta poco clara hacen que el archivo se conserve o quede «en duda».
- **Los archivos que no aparecen en ningún sitio** (conversación eliminada) se eliminan por defecto, solo si se leyeron todos los proyectos y conversaciones hasta el final. Puedes elegir «en duda» o «conservar» en su lugar.
- **Leer es gratis; preguntar cuesta un poco de cuota** (un mensaje por lugar con archivos, respuestas recordadas). El primer análisis de una cuenta grande tarda, los siguientes son más rápidos.
- **Beta:** la página de claude.ai puede cambiar; la lectura de conversaciones normales aún no se ha probado en cuentas grandes; la lectura solo reconoce claude.ai en inglés y francés (otros idiomas: los archivos quedan «en duda»); solo en ordenador, mantén visible la pestaña durante la lectura.

## Licencia

[MIT](LICENSE)

*Claude Uploads Cleaner es un proyecto independiente y no oficial, creado por una usuaria de Claude. No está afiliado a Anthropic, ni aprobado ni respaldado por Anthropic. «Claude» y «Anthropic» son marcas de Anthropic, PBC.*
