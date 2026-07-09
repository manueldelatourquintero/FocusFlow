# PROJECT_ARCHITECTURE.md

> **Documento de Arquitectura Oficial — FocusFlow**
> **Versión:** 2.0
> **Fecha de Creación:** 2026-07-08
> **Estado:** Activo — Fuente Única de Verdad (Single Source of Truth)

---

> [!IMPORTANT]
> Este documento es la **fuente oficial de verdad** del proyecto FocusFlow. Antes de realizar cualquier modificación al código — sin excepción — se debe leer este documento en su totalidad. Consulta la sección 20 (Protocolo Obligatorio) para el procedimiento formal.

---

## Tabla de Contenidos

1. [Visión General](#1-visión-general)
2. [Filosofía del Proyecto](#2-filosofía-del-proyecto)
3. [Arquitectura General](#3-arquitectura-general)
4. [Árbol Completo del Proyecto](#4-árbol-completo-del-proyecto)
5. [Módulos](#5-módulos)
6. [Clases](#6-clases)
7. [Servicios](#7-servicios)
8. [Componentes Reutilizables](#8-componentes-reutilizables)
9. [Flujo Completo de Ejecución](#9-flujo-completo-de-ejecución)
10. [Comunicación entre Módulos](#10-comunicación-entre-módulos)
11. [Dependencias](#11-dependencias)
12. [Persistencia](#12-persistencia)
13. [Configuración](#13-configuración)
14. [Convenciones del Proyecto](#14-convenciones-del-proyecto)
15. [Decisiones Arquitectónicas (ADR)](#15-decisiones-arquitectónicas-adr)
16. [Escalabilidad](#16-escalabilidad)
17. [Riesgos Técnicos](#17-riesgos-técnicos)
18. [Roadmap Técnico](#18-roadmap-técnico)
19. [Checklist de Calidad](#19-checklist-de-calidad)
20. [Protocolo Obligatorio para Modificar el Proyecto](#20-protocolo-obligatorio-para-modificar-el-proyecto)

---

## 1. Visión General

### 1.1 Objetivo del Proyecto

**FocusFlow** es una aplicación web de productividad personal basada en la **Técnica Pomodoro**. Su objetivo es proporcionar al usuario un entorno de concentración premium, visualmente refinado y funcionalmente completo, que maximice la productividad diaria mediante sesiones de trabajo cronometradas, descansos estructurados, gestión de tareas y estadísticas detalladas de productividad.

El nombre refleja su propósito central: mantener al usuario en un estado de *flujo* (flow) mental profundo a través del *foco* (focus) dirigido.

### 1.2 Problema que Resuelve

El problema principal es la **fragmentación de la atención** en el entorno de trabajo digital moderno. Los usuarios enfrentan:

- Dificultad para mantener concentración prolongada.
- Ausencia de métricas de productividad personal asequibles.
- Herramientas Pomodoro genéricas sin capacidad de gestión de tareas integrada.
- Interfaz de usuario poco motivadora que no fomenta el hábito de trabajo concentrado.

FocusFlow resuelve esto con:
- Un temporizador Pomodoro preciso con modos (concentración, descanso corto, descanso largo).
- Estadísticas persistentes (sesiones, tiempo acumulado, racha de días, promedios).
- Gráficos visuales de progreso semanal y mensual.
- Lista de tareas integrada con prioridades y contador de Pomodoros por tarea.
- Diseño visual premium con animaciones, glassmorphism y modo foco.

### 1.3 Público Objetivo

| Perfil | Descripción |
|---|---|
| Profesionales del conocimiento | Desarrolladores, diseñadores, escritores que trabajan frente a una computadora |
| Estudiantes universitarios | Que necesitan técnicas de estudio estructurado |
| Freelancers | Que requieren control de tiempo propio |
| Cualquier persona | Que desee mejorar sus hábitos de concentración |

La interfaz en idioma **español** indica un público objetivo hispanohablante primario.

### 1.4 Estado Actual

| Dimensión | Estado |
|---|---|
| Versión | 2.0 — Rearquitecturado |
| Tecnología | HTML5 + Vanilla CSS + Vanilla JavaScript (ES Modules) |
| Entorno de ejecución | Navegador web moderno (sin backend) |
| Persistencia | `localStorage` del navegador |
| Build system | Ninguno — archivos estáticos servidos directamente |
| Servidor de desarrollo | Python `http.server` (local, puerto 8000) |
| Estado de la arquitectura | Completamente rearquitecturado: `script.js` monolítico → módulos ES6 en `src/` |
| Cobertura de pruebas | Sin pruebas automatizadas actualmente |

> [!WARNING]
> El archivo `script.js` en la raíz del proyecto es la **versión anterior monolítica** (v1). Está **abandonado** y **NO es utilizado** por la aplicación actual. El punto de entrada real es `src/main.js`, referenciado como `type="module"` desde `index.html`. Ver ADR-001 para detalles.

### 1.5 Visión a Futuro

La arquitectura está diseñada explícitamente para crecer hacia:
- Autenticación de usuarios y perfiles personales.
- Backend con API REST o GraphQL.
- Base de datos para sincronización multi-dispositivo.
- Progressive Web App (PWA) con soporte offline.
- Dashboard avanzado de productividad con análisis por IA.
- Sistema de suscripciones (Free/Premium/Teams).
- Modo colaborativo (sesiones Pomodoro compartidas).

---

## 2. Filosofía del Proyecto

### 2.1 Principios Fundacionales

La arquitectura de FocusFlow está guiada por los siguientes principios de ingeniería de software. Cada decisión técnica debe evaluarse contra estos principios antes de ser implementada.

#### 2.1.1 SOLID

Los cinco principios SOLID se aplican de forma explícita en todo el código:

| Principio | Aplicación en FocusFlow |
|---|---|
| **S** — Single Responsibility | Cada clase tiene una única razón para cambiar. `TasksController` solo gestiona lógica de tareas. `TaskList` solo renderiza la UI de tareas. `StorageService` solo abstrae el acceso a `localStorage`. |
| **O** — Open/Closed | Los módulos están abiertos a extensión sin modificación. Para añadir un nuevo tipo de notificación, se añade un nuevo listener en `EventBus`, no se modifica `NotificationService`. |
| **L** — Liskov Substitution | Aplicable al reemplazar `StorageService` (localStorage) por un servicio equivalente basado en API sin que los módulos consumidores (`StateStore`) necesiten cambios. |
| **I** — Interface Segregation | Los módulos exportan solo lo que necesitan. `EventBus` expone `on`, `emit`, `clear`. No hay interfaces infladas con métodos irrelevantes. |
| **D** — Dependency Inversion | Los módulos de alto nivel (`TimerController`) dependen de abstracciones (`EventBus`, `StateStore`) y no de implementaciones concretas de UI. |

#### 2.1.2 DRY (Don't Repeat Yourself)

- El código de renderizado de gráficos está centralizado en `ChartsRenderer.drawBars()`.
- La lógica de formateo de tiempo (`formatTime`) existe en un único lugar: `TimerDisplay`.
- El escape de HTML para seguridad (`escapeHtml`) está centralizado en `TaskList`.
- Todos los toasts se generan desde `ToastController.show()`, nunca directamente desde el DOM.

#### 2.1.3 KISS (Keep It Simple, Stupid)

- Sin frameworks de terceros. Sin librerías de charts (Chart.js, D3). Todo implementado con Canvas API nativo.
- Sin sistema de rutas: es una Single-Page Application con una sola vista.
- Sin transpilación (Babel) ni bundler (Webpack/Vite): ES Modules nativos del navegador.
- El bus de eventos (`EventBus`) sigue el patrón pub/sub más simple posible.

#### 2.1.4 Clean Architecture (Arquitectura Limpia)

El proyecto sigue una separación conceptual de capas:

```
Presentación → Dominio → Infraestructura
```

- **Presentación**: Módulos en `src/modules/` — solo interactúan con el DOM y reaccionan a eventos.
- **Dominio**: `src/domain/` — lógica de negocio pura (`StateStore`, `Timer`), sin dependencias de UI.
- **Infraestructura**: `src/services/` — adaptadores hacia APIs del sistema (`localStorage`, Web Audio API, Notifications API).
- **Core**: `src/core/` — utilidades transversales (`EventBus`, `Logger`) sin dependencias hacia ninguna capa.

La regla fundamental es: **las capas internas nunca dependen de las capas externas**.

#### 2.1.5 Modularidad

Cada característica del producto es un módulo independiente con su propia carpeta en `src/modules/`. Un módulo se puede añadir, eliminar o reemplazar sin impactar a los demás, siempre que respete el contrato de eventos del `EventBus`.

#### 2.1.6 Bajo Acoplamiento — Alta Cohesión

- **Bajo acoplamiento**: Los módulos no se importan directamente entre sí (excepto Controller→View dentro del mismo feature). La comunicación cross-módulo pasa exclusivamente por el `EventBus`.
- **Alta cohesión**: Todo el código relacionado con "tareas" vive en `src/modules/tasks/`. Todo el código de "estadísticas" vive en `src/modules/statistics/`.

#### 2.1.7 Escalabilidad

La arquitectura basada en eventos (`EventBus`) permite que cualquier nuevo módulo suscriba a eventos existentes sin modificar el código que los emite. Agregar un módulo de "gamificación" que reaccione a `timer:complete` no requiere tocar ningún módulo existente.

#### 2.1.8 Mantenibilidad

- Todos los archivos tienen un propósito claro indicado en su comentario de cabecera.
- El `Logger` estructurado permite rastrear operaciones del sistema sin `console.log` dispersos.
- El `EventBus` centraliza la comunicación, haciendo que el flujo de datos sea predecible y fácil de depurar.

---

## 3. Arquitectura General

### 3.1 Descripción

FocusFlow adopta una **arquitectura de módulos desacoplados basada en eventos**, sin framework, ejecutándose puramente en el navegador. La arquitectura está inspirada en principios de Clean Architecture pero adaptada a la realidad de una SPA sin backend.

La pieza central de comunicación es el `EventBus` (patrón Publisher/Subscriber). Los módulos no se conocen entre sí; solo conocen los eventos que publican y a cuáles se suscriben.

### 3.2 Diagrama de Arquitectura General

```mermaid
graph TB
    subgraph HTML["index.html — Estructura Visual"]
        DOM["DOM / UI Estática"]
    end

    subgraph CORE["src/core — Utilidades Transversales"]
        EventBus["EventBus (Pub/Sub)"]
        Logger["Logger (Logs estructurados)"]
    end

    subgraph DOMAIN["src/domain — Lógica de Negocio"]
        StateStore["StateStore (Estado global)"]
        Timer["Timer (Countdown engine)"]
    end

    subgraph SERVICES["src/services — Infraestructura"]
        StorageService["StorageService (localStorage)"]
        AudioService["AudioService (Web Audio API)"]
        NotificationService["NotificationService (Notifications API)"]
    end

    subgraph MODULES["src/modules — Presentación / Feature Modules"]
        subgraph TIMER_MOD["timer/"]
            TimerController
            TimerDisplay
            CompletionOverlay
            Confetti
        end
        subgraph TASKS_MOD["tasks/"]
            TasksController
            TaskList
        end
        subgraph STATS_MOD["statistics/"]
            StatisticsController
            StatsPanel
            ChartsRenderer
        end
        subgraph SETTINGS_MOD["settings/"]
            SettingsController
            SettingsModal
        end
        subgraph SHARED_MODS["Módulos Compartidos"]
            ClockController
            ThemeController
            ToastController
            TooltipController
            QuotesController
            ParticlesBg
        end
    end

    subgraph SHARED["src/shared — Datos Estáticos"]
        QuotesData["QuotesData (Frases motivacionales)"]
    end

    DOM --> MODULES
    MODULES --> EventBus
    EventBus --> MODULES
    DOMAIN --> EventBus
    SERVICES --> EventBus
    StateStore --> StorageService
    Timer --> StateStore
    TimerController --> Timer
    TimerController --> StateStore
    StatisticsController --> StateStore
    TasksController --> StateStore
    SettingsController --> StateStore
    QuotesController --> QuotesData
    ThemeController --> StateStore
```

### 3.3 Capas de la Arquitectura

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| **Core** | `src/core/` | Herramientas transversales. No depende de ninguna otra capa. |
| **Domain** | `src/domain/` | Estado global de la aplicación y lógica de negocio pura. Depende solo de Core y Services. |
| **Services** | `src/services/` | Adaptadores hacia APIs externas del navegador. Depende de Domain y Core. |
| **Modules** | `src/modules/` | Lógica de presentación y control de features. Depende de Domain, Core y Services vía EventBus. |
| **Shared** | `src/shared/` | Datos estáticos y utilidades compartidas entre módulos. |

### 3.4 Flujo de Comunicación

```mermaid
sequenceDiagram
    participant UI as DOM / User
    participant MC as Module Controller
    participant EB as EventBus
    participant DM as Domain (StateStore/Timer)
    participant SV as Service (Audio/Notify)

    UI->>MC: click / keydown
    MC->>DM: StateStore.getRuntime() / Timer.start()
    DM->>EB: emit('timer:tick' | 'timer:complete')
    EB->>MC: Listener callback
    MC->>EB: emit('audio:complete' | 'ui:show-toast')
    EB->>SV: AudioService.playComplete()
    EB->>MC: ToastController.show()
```

### 3.5 Regla de Dependencias de Capas (Fundamental)

```
Core <- Domain <- Services <- Modules <- Shared
```

Las flechas indican "puede depender de":
- `Core` no depende de nada.
- `Domain` puede depender de `Core` y `Services`.
- `Modules` pueden depender de cualquier capa inferior, pero **NUNCA de otro módulo directamente** (solo vía `EventBus`).

---

## 4. Árbol Completo del Proyecto

```
WorkFlow/
│
├── index.html
│   Punto de entrada HTML. Define toda la estructura visual estática.
│   Referencia src/main.js como type="module". Define IDs de todos los
│   elementos DOM que los módulos accederán por ID. Incluye metadatos SEO,
│   preconnect a Google Fonts, y la estructura de tres columnas (stats | timer | tasks).
│   Contiene el HTML de: header, panel de estadísticas (aside), sección del timer
│   (section), panel de tareas (aside), overlay de completado, modal de configuración,
│   tooltip global y contenedor de toasts.
│
├── styles.css
│   Sistema de diseño completo en ~1793 líneas. No se divide en archivos parciales.
│   Contiene: variables CSS (design tokens), tema dark (default), overrides tema light,
│   reset CSS, layout base (body, app-wrapper), canvas de partículas, orbes de fondo
│   animados, glassmorphism panels, header, sección del timer con anillo SVG animado,
│   mode tabs, botones de control, barra de estado, session dots, panel de estadísticas,
│   tarjetas de stats, gráficos canvas, panel de tareas, formulario, lista de tareas,
│   filtros, completion overlay, modal de configuración, toast notifications, tooltips,
│   modo foco, y responsive design (mobile breakpoints).
│
├── script.js  [ARCHIVO LEGACY - NO USAR]
│   Versión anterior monolítica (~1596 líneas) de la aplicación completa.
│   Contiene 11 módulos en un único archivo mediante IIFEs: State, Sound, Particles,
│   Charts, Confetti, Timer, Tasks, Notifications, Quotes, UI, App.
│   NO es referenciado por index.html. Conservado como referencia histórica.
│
├── run.bat
│   Script Windows para servidor de desarrollo local.
│   Ejecuta: python -m http.server 8000
│   Abre automáticamente http://localhost:8000 en el navegador.
│   Prerequisito: Python 3.x instalado en el sistema.
│
├── PROJECT_ARCHITECTURE.md
│   Este documento. Fuente única de verdad del proyecto.
│
└── src/
    │
    ├── main.js
    │   Bootstrap y punto de entrada de la aplicación modular.
    │   Importa e inicializa 17 módulos en el orden correcto:
    │   StateStore, AudioService, NotificationService, ClockController,
    │   ThemeController, TooltipController, ToastController, ParticlesBg,
    │   QuotesController, TasksController, TaskList, StatisticsController,
    │   StatsPanel, ChartsRenderer, SettingsModal, TimerController,
    │   TimerDisplay, CompletionOverlay.
    │   Configura setInterval de 60s para refrescar gráficos.
    │   Envuelto en try/catch con Logger.error en caso de fallo.
    │
    ├── core/
    │   Utilidades transversales. Sin dependencias de dominio ni UI.
    │   Usables desde cualquier capa del sistema.
    │   │
    │   ├── EventBus.js
    │   │   Implementación del patrón Pub/Sub para comunicación desacoplada.
    │   │   Clase estática con private static field #listeners (mapa evento→callbacks).
    │   │   Métodos: on(event, callback) → Function (unsub), emit(event, data), clear([event]).
    │   │   Los errores en listeners son capturados individualmente (no propagan).
    │   │
    │   └── Logger.js
    │       Logger estructurado con colores CSS en la consola del navegador.
    │       Métodos estáticos: info (azul), success (verde), warn (ámbar), error (rojo).
    │       Formato: [ModuleName] mensaje. Usado en main.js para bootstrap.
    │
    ├── domain/
    │   Lógica de negocio pura y estado global de la aplicación.
    │   │
    │   ├── StateStore.js
    │   │   Único almacén de estado de la aplicación (SSOT del estado en RAM).
    │   │   Gestiona tres particiones: settings (configuración persistida),
    │   │   data (sesiones, tareas, estadísticas acumuladas) y runtime (estado volátil).
    │   │   Delega I/O de persistencia a StorageService. Emite state:saved y settings:reset.
    │   │   Clave de storage: 'focusflow_v2'. Solo settings y data se persisten.
    │   │
    │   └── Timer.js
    │       Motor del temporizador (countdown puro de dominio).
    │       Private static #intervalId para gestionar setInterval.
    │       Al iniciar: timerRunning = true, emite timer:status { running: true }.
    │       Cada tick: decrementa runtime.timeRemaining, emite timer:tick.
    │       Al llegar a 0: emite timer:tick final luego timer:complete { mode }.
    │       Al detener: timerRunning = false, emite timer:status { running: false }.
    │       Al resetear: stop() + actualiza timeRemaining/totalTime, emite timer:tick.
    │
    ├── services/
    │   Adaptadores hacia APIs externas del navegador. Infraestructura pura.
    │   │
    │   ├── AudioService.js
    │   │   Sintetizador de audio con Web Audio API. Sin archivos de audio externos.
    │   │   #audioCtx inicializado de forma lazy (requiere interacción previa del usuario).
    │   │   Registra en init(): listener audio:start→playStart, audio:pause→playPause,
    │   │   audio:complete→playComplete. Método interno playSequence() crea osciladores
    │   │   con envelope ADSR simplificado. Respeta settings.soundEnabled y runtime.isMuted.
    │   │
    │   ├── NotificationService.js
    │   │   Wrapper sobre Notifications API del navegador.
    │   │   Registra en init(): listener timer:complete para notificar automáticamente.
    │   │   Métodos: requestPermission() async → boolean, send(title, body, icon).
    │   │   Es no-op silencioso si notificationsEnabled=false o permiso no otorgado.
    │   │
    │   └── StorageService.js
    │       Abstracción sobre localStorage con manejo de errores y serialización JSON.
    │       Métodos estáticos: get(key) → Object|null, set(key, value) → boolean,
    │       remove(key) → boolean. Todos envueltos en try/catch.
    │       Usado exclusivamente por StateStore. No debe importarse desde módulos.
    │
    ├── modules/
    │   Feature modules. Cada subfolder es una característica completa del producto.
    │   Los módulos NUNCA se importan entre sí excepto Controller→View del mismo feature.
    │   La comunicación cross-módulo pasa EXCLUSIVAMENTE por EventBus.
    │   │
    │   ├── clock/
    │   │   └── ClockController.js
    │   │       Actualiza reloj y fecha en el header cada segundo.
    │   │       Cachea #timeEl (#currentTime) y #dateEl (#currentDate).
    │   │       No depende de EventBus ni StateStore. Completamente autónomo.
    │   │       Locale: es-ES. Formato hora: HH:MM:SS. Formato fecha: "martes, 8 de julio".
    │   │
    │   ├── particles/
    │   │   └── ParticlesBg.js
    │   │       Sistema de partículas en canvas de fondo (#particleCanvas).
    │   │       60 partículas con hue azul (220), violeta (260) o verde (160).
    │   │       Loop con requestAnimationFrame. Física: movimiento + fade de alpha.
    │   │       Recicla partículas al salir del viewport. Redimensiona en window resize.
    │   │       No depende de EventBus ni StateStore.
    │   │
    │   ├── quotes/
    │   │   └── QuotesController.js
    │   │       Gestiona presentación de frases motivacionales en #quoteText.
    │   │       Rotación automática cada 30 segundos con fade-in/fade-out (opacity 0→1).
    │   │       También rota cuando el timer inicia (listener timer:status { running: true }).
    │   │       Delega gestión de datos a QuotesManager (shared).
    │   │
    │   ├── settings/
    │   │   ├── SettingsController.js
    │   │   │   Controlador de lógica del panel de configuración.
    │   │   │   Métodos: open() → emite settings:open, close() → emite settings:close,
    │   │   │   save(settings) async → persiste + emite settings:updated,
    │   │   │   reset() → StateStore.resetSettings() + emite settings:open.
    │   │   │
    │   │   └── SettingsModal.js
    │   │       Vista del modal de configuración (#settingsModal).
    │   │       Cachea todos los inputs: pomodoro, shortBreak, longBreak, sessions,
    │   │       autoBreak, autoPomodoro, sound, notifications, volume.
    │   │       Escucha settings:open → show(), settings:close → hide().
    │   │       show() puebla inputs con StateStore.getSettings().
    │   │       Gestiona botones +/- para inputs numéricos.
    │   │
    │   ├── statistics/
    │   │   ├── StatisticsController.js
    │   │   │   Controlador de lógica de estadísticas.
    │   │   │   Listener timer:complete: registra sesión, incrementa contadores,
    │   │   │   llama updateStreak, computeTodayStats, save. Emite stats:updated.
    │   │   │   Listener timer:status: emite stats:updated (para badge de productividad).
    │   │   │   Expone getStats() → objeto con todas las métricas calculadas.
    │   │   │
    │   │   ├── StatsPanel.js
    │   │   │   Vista del panel lateral izquierdo de estadísticas.
    │   │   │   Cachea: statSessions, statTimeToday, statTotalTime, statStreak,
    │   │   │   statTotalSessions, statLongest, statAvg, productivityLabel, productivityIcon.
    │   │   │   Escucha stats:updated → render(). Gestiona botón de colapso del panel.
    │   │   │
    │   │   └── ChartsRenderer.js
    │   │       Renderizador de gráficos de barras con Canvas 2D API.
    │   │       Dibuja gráfico semanal (7 barras, últimos 7 días desde hoy)
    │   │       y mensual (4 barras, semanas S1-S4 del mes actual).
    │   │       Soporte HiDPI (devicePixelRatio). Colores desde CSS variables.
    │   │       Escucha stats:updated y theme:change. Debounce 300ms en resize.
    │   │
    │   ├── tasks/
    │   │   ├── TasksController.js
    │   │   │   Controlador CRUD de tareas. Toda la lógica de negocio de tareas.
    │   │   │   Métodos: getAll(), getFiltered(filter), add(text, priority, pomodoros),
    │   │   │   remove(id), toggle(id), clearCompleted(), toggleActive(id), setFilter(filter),
    │   │   │   scheduleSave() (debounce 500ms), getPendingCount().
    │   │   │   Listener timer:complete: incrementa pomodorosDone del activeTaskId.
    │   │   │   Emite tasks:updated en cada operación de escritura.
    │   │   │   Emite tasks:saved tras la persistencia debounced.
    │   │   │
    │   │   └── TaskList.js
    │   │       Vista de la lista de tareas (panel lateral derecho).
    │   │       Cachea: taskList, addTaskForm, taskInput, taskPriority, taskPomodoros,
    │   │       tasksCount, clearCompletedBtn, tasksSavedIndicator, filterBtns, collapseBtn.
    │   │       render() reconstruye la lista completa según el filtro activo.
    │   │       Usa escapeHtml() para todo contenido de usuario (prevención XSS).
    │   │       Delegación de eventos: un listener de click en el UL gestiona todo.
    │   │       Escucha tasks:updated → render(), tasks:saved → showSavedIndicator().
    │   │
    │   ├── theme/
    │   │   └── ThemeController.js
    │   │       Gestiona temas visual dark/light.
    │   │       Aplica data-theme al elemento html raíz. Persiste en StateStore.
    │   │       Actualiza ícono SVG del botón de toggle según tema.
    │   │       Emite theme:change para que ChartsRenderer redibuje con colores correctos.
    │   │
    │   ├── timer/
    │   │   ├── TimerController.js
    │   │   │   Controlador principal del Pomodoro. Orquesta el flujo completo.
    │   │   │   Conecta botones DOM (#startPauseBtn, #resetBtn, #skipBtn, #focusModeBtn,
    │   │   │   .mode-tab) con la lógica de dominio (Timer, StateStore).
    │   │   │   Gestiona atajos de teclado: Space (start/pause), R (reset),
    │   │   │   S (skip), M (mute), Escape (cerrar modales).
    │   │   │   applyTimerMode(mode, softReset): actualiza runtime, Timer.reset, emite timer:modechange.
    │   │   │   startNextMode(): lógica de avance Pomodoro→Descanso→Pomodoro.
    │   │   │   toggleFocusMode(): fullscreen + CSS class 'focus-mode' en body.
    │   │   │   Escucha timer:complete → emite timer:showcompletion.
    │   │   │   Escucha timer:complete:continue → startNextMode().
    │   │   │   Escucha settings:updated → applyTimerMode(softReset=true).
    │   │   │
    │   │   ├── TimerDisplay.js
    │   │   │   Vista completa del temporizador. Toda la actualización del DOM del timer.
    │   │   │   Cachea 14 referencias DOM con private static fields.
    │   │   │   updateTimerDisplay(): actualiza número MM:SS, título de pestaña del navegador,
    │   │   │   anillo de progreso SVG (stroke-dashoffset), estado de advertencia (<5 min).
    │   │   │   updateProgressRing(): CIRCUMFERENCE = 2*PI*126. offset = CIRCUM * (1 - progress).
    │   │   │   updateWarningState(): warning-active si mode=pomodoro y timeRemaining<=300.
    │   │   │   updateModeLabel(): texto, tabs activos, data-timer-mode en body.
    │   │   │   updateStartPauseBtn(): ícono SVG play/pause + texto + aria-label.
    │   │   │   updateStatus(): barra de estado inferior (dot color + texto).
    │   │   │   updateSessionDots(): regenera dots según sessionsPerCycle y sessionCount.
    │   │   │   Escucha: timer:tick, timer:status, timer:modechange, timer:skipped, settings:updated.
    │   │   │
    │   │   ├── CompletionOverlay.js
    │   │   │   Modal de celebración al completar una sesión (#completionOverlay).
    │   │   │   Cachea: overlayEl, emojiEl, titleEl, subtitleEl, sessionsEl, timeEl, continueBtn.
    │   │   │   show(mode): renderiza contenido (emoji, título, subtítulo, stats del día),
    │   │   │   lanza Confetti si es Pomodoro, programa auto-dismiss en 5 segundos.
    │   │   │   dismiss(): hide() + emite timer:complete:continue.
    │   │   │   Escucha timer:showcompletion → show(), timer:hidecompletion → hide().
    │   │   │
    │   │   └── Confetti.js
    │   │       Animación canvas de confetti (#confettiCanvas) al completar un Pomodoro.
    │   │       80 partículas de 6 colores del design system.
    │   │       Física: gravedad (+0.3 vy/frame), fricción (vx*0.99), alpha decreciente (-0.016/frame).
    │   │       No tiene dependencias externas (ni EventBus ni StateStore).
    │   │
    │   ├── toast/
    │   │   └── ToastController.js
    │   │       Sistema de notificaciones temporales (#toastContainer).
    │   │       Escucha ui:show-toast { message, type } desde cualquier módulo.
    │   │       Crea elementos div.toast con ícono según tipo (success/error/info/warning).
    │   │       Auto-remove tras 3000ms: addClass('removing') → espera animationend → remove().
    │   │
    │   └── tooltip/
    │       └── TooltipController.js
    │           Tooltips dinámicos para cualquier elemento con data-tooltip="texto".
    │           Un único elemento #globalTooltip reposicionado dinámicamente.
    │           Viewport-clamping: Math.max(8, Math.min(left, window.innerWidth - tipW - 8)).
    │           Fallback vertical: si desborda abajo, se mueve encima del elemento.
    │           No depende de EventBus ni StateStore.
    │
    └── shared/
        Datos estáticos y utilidades compartidas entre múltiples módulos.
        └── quotes/
            └── QuotesData.js
                Array QUOTES con 14 frases motivacionales en español sobre productividad y foco.
                Clase QuotesManager con private static #currentIdx (inicializado aleatoriamente).
                Métodos: getCurrent() → string, next() → string (avanza índice circular).
                Usado exclusivamente por QuotesController.
```

---

## 5. Módulos

### 5.1 Módulo: `timer`

**Ubicación:** `src/modules/timer/`

**Objetivo:** Gestionar el ciclo completo del Pomodoro — conteo regresivo, transición entre modos, celebración de completado y atajos de teclado.

**Archivos:**

| Archivo | Rol |
|---|---|
| `TimerController.js` | Controlador — lógica, eventos, atajos |
| `TimerDisplay.js` | Vista — renderizado de toda la UI del timer |
| `CompletionOverlay.js` | Vista — modal de celebración |
| `Confetti.js` | Utilidad visual — animación de confetti |

**Eventos emitidos por este módulo:**

| Evento | Emisor | Payload | Descripción |
|---|---|---|---|
| `timer:modechange` | TimerController | `{ mode, duration }` | Cambio de modo |
| `timer:skipped` | TimerController | `{}` | Sesión saltada manualmente |
| `timer:showcompletion` | TimerController | `{ mode }` | Solicita mostrar overlay de completado |
| `timer:hidecompletion` | TimerController | `{}` | Solicita ocultar overlay |
| `timer:complete:continue` | CompletionOverlay | `{}` | Usuario continúa tras overlay |
| `audio:start` | TimerController | `{}` | Solicita sonido de inicio |
| `audio:pause` | TimerController | `{}` | Solicita sonido de pausa |
| `ui:show-toast` | TimerController | `{ message, type }` | Solicita toast de notificación |
| `ui:focusmodechange` | TimerController | `{ focusMode }` | Cambio de estado modo foco |

**Eventos consumidos:**

| Evento | Consumidor | Acción |
|---|---|---|
| `timer:complete` | TimerController | Emite timer:showcompletion |
| `timer:complete:continue` | TimerController | Avanzar al siguiente modo |
| `settings:updated` | TimerController | Re-aplicar modo con nueva duración |
| `timer:tick` | TimerDisplay | Actualizar reloj, anillo, advertencia |
| `timer:status` | TimerDisplay | Actualizar botón play/pause, barra de estado |
| `timer:modechange` | TimerDisplay | Actualizar etiqueta, dots, barra de estado |
| `timer:skipped` | TimerDisplay | Actualizar session dots |
| `settings:updated` | TimerDisplay | Actualizar session dots y status |
| `timer:showcompletion` | CompletionOverlay | Mostrar overlay con datos |
| `timer:hidecompletion` | CompletionOverlay | Ocultar overlay |

**Posibles extensiones futuras:**
- Modo Pomodoro con música de fondo (emitir `audio:ambient:start`).
- Alertas de advertencia a los 5 minutos con sonido específico.
- Estadísticas en tiempo real durante el conteo.

---

### 5.2 Módulo: `tasks`

**Ubicación:** `src/modules/tasks/`

**Objetivo:** Proveer gestión completa de tareas personales integrada con el ciclo Pomodoro.

**Archivos:**

| Archivo | Rol |
|---|---|
| `TasksController.js` | Controlador — toda la lógica de negocio de tareas |
| `TaskList.js` | Vista — renderizado de la lista, formulario, filtros |

**Eventos emitidos:**

| Evento | Emisor | Payload | Descripción |
|---|---|---|---|
| `tasks:updated` | TasksController | `{}` | Estado de tareas ha cambiado |
| `tasks:saved` | TasksController | `{}` | Persistencia completada (debounced) |
| `ui:show-toast` | TaskList | `{ message, type }` | Notificaciones al usuario |

**Eventos consumidos:**

| Evento | Consumidor | Acción |
|---|---|---|
| `timer:complete` | TasksController | Incrementar pomodorosDone del activeTaskId |
| `tasks:updated` | TaskList | Re-renderizar lista completa |
| `tasks:saved` | TaskList | Mostrar indicador visual "Guardado" |

**Estructura de un objeto Task:**

```javascript
{
  id: string,             // UUID: Date.now().toString(36) + Math.random().toString(36)
  text: string,           // Texto (máx 100 chars)
  completed: boolean,
  priority: 'low' | 'medium' | 'high',
  pomodoros: number,      // Estimado (1–20)
  pomodorosDone: number,  // Completados
  createdAt: number,      // Unix timestamp
}
```

**Posibles extensiones futuras:**
- Subtareas. Fechas de vencimiento. Etiquetas/tags. Drag-and-drop.

---

### 5.3 Módulo: `statistics`

**Ubicación:** `src/modules/statistics/`

**Objetivo:** Registrar, calcular y visualizar métricas de productividad del usuario.

**Archivos:**

| Archivo | Rol |
|---|---|
| `StatisticsController.js` | Controlador — cálculo y persistencia de métricas |
| `StatsPanel.js` | Vista — panel lateral con números y badge |
| `ChartsRenderer.js` | Vista — gráficos Canvas semanales y mensuales |

**Eventos emitidos:**

| Evento | Emisor | Payload |
|---|---|---|
| `stats:updated` | StatisticsController | `{}` |

**Eventos consumidos:**

| Evento | Consumidor | Acción |
|---|---|---|
| `timer:complete` | StatisticsController | Registrar sesión, calcular, persistir |
| `timer:status` | StatisticsController | Refrescar badge de productividad |
| `stats:updated` | StatsPanel | Re-renderizar panel numérico |
| `stats:updated` | ChartsRenderer | Redibujar ambos gráficos |
| `theme:change` | ChartsRenderer | Redibujar con nuevos colores de tema |

**Métricas calculadas por `StatisticsController.getStats()`:**

| Métrica | Descripción |
|---|---|
| `completedToday` | Sesiones Pomodoro del día actual |
| `todayHours` | Tiempo de trabajo hoy formateado "Xh Ym" |
| `totalHours` | Tiempo total acumulado en horas con decimal |
| `streak` | Días consecutivos con al menos 1 sesión |
| `totalSessions` | Total histórico de sesiones Pomodoro |
| `longest` | Duración máxima de sesión individual |
| `avg` | Promedio de sesiones por día activo |
| `productivityLabel` | "Listo" / "Calentando" / "En flujo" / "Productivo" |
| `productivityBadge` | Emoji correspondiente al nivel |

**Umbrales del badge de productividad:**

| Sesiones del día | Label | Badge |
|---|---|---|
| >= 8 | Productivo | 🔥 |
| >= 4 | En flujo | ⚡ |
| >= 2 | Calentando | 🌱 |
| Timer activo | Activo | 💪 |
| Default | Listo | ⚡ |

---

### 5.4 Módulo: `settings`

**Ubicación:** `src/modules/settings/`

**Objetivo:** Gestionar las preferencias del usuario: duraciones del timer, automatización, sonido, notificaciones.

**Archivos:**

| Archivo | Rol |
|---|---|
| `SettingsController.js` | Controlador — lógica de operaciones de configuración |
| `SettingsModal.js` | Vista — modal HTML con todos los inputs |

**Parámetros de configuración:**

| Parámetro | Tipo | Defecto | Rango |
|---|---|---|---|
| `pomodoroTime` | number | 25 | 1–99 min |
| `shortBreakTime` | number | 5 | 1–30 min |
| `longBreakTime` | number | 15 | 1–60 min |
| `sessionsPerCycle` | number | 4 | 1–10 |
| `autoStartBreaks` | boolean | false | — |
| `autoStartPomodoros` | boolean | false | — |
| `soundEnabled` | boolean | true | — |
| `notificationsEnabled` | boolean | false | — |
| `volume` | number | 70 | 0–100 |
| `theme` | string | 'dark' | 'dark'/'light' |

---

### 5.5 Módulos de Presentación Transversales

| Módulo | Archivo | Descripción breve |
|---|---|---|
| `clock` | `ClockController.js` | Reloj en tiempo real en el header. Autónomo (sin EventBus). |
| `theme` | `ThemeController.js` | Toggle dark/light. Persiste preferencia. Emite theme:change. |
| `toast` | `ToastController.js` | Toasts temporales. Escucha ui:show-toast. |
| `tooltip` | `TooltipController.js` | Tooltips globales via data-tooltip. Autónomo. |
| `quotes` | `QuotesController.js` | Frases motivacionales rotativas cada 30s. |
| `particles` | `ParticlesBg.js` | Partículas de fondo en canvas. Autónomo. |

---

## 6. Clases

### 6.1 `EventBus` — `src/core/EventBus.js`

**Razón de Existir:** Desacoplar completamente los módulos entre sí.

| Método | Parámetros | Retorno | Descripción |
|---|---|---|---|
| `on(event, callback)` | `string, Function` | `Function` (unsub) | Suscribe callback. Retorna función de desuscripción. |
| `emit(event, data)` | `string, any` | `void` | Notifica a todos los listeners. Captura errores individuales. |
| `clear([event])` | `string?` | `void` | Limpia listeners de un evento o todos. |

**Principios SOLID:** SRP (solo pub/sub), OCP (nuevos eventos sin modificar clase), DIP (módulos dependen de esta abstracción).

---

### 6.2 `Logger` — `src/core/Logger.js`

| Método | Color | Descripción |
|---|---|---|
| `info(module, message)` | Azul #3B82F6 | Información general |
| `success(module, message)` | Verde #22C55E | Operaciones exitosas |
| `warn(module, message)` | Ámbar #F59E0B | Advertencias no fatales |
| `error(module, message, error)` | Rojo #EF4444 | Errores y excepciones |

---

### 6.3 `StateStore` — `src/domain/StateStore.js`

**Razón de Existir:** Única fuente de verdad del estado de la aplicación en RAM.

**Estado gestionado:**

```javascript
_state = {
  settings: { pomodoroTime, shortBreakTime, longBreakTime,
    sessionsPerCycle, autoStartBreaks, autoStartPomodoros,
    soundEnabled, notificationsEnabled, volume, theme },

  data: {
    sessions: [{ date, mode, duration, timestamp }],
    tasks: [{ id, text, completed, priority, pomodoros, pomodorosDone, createdAt }],
    stats: { totalSessions, totalMinutes, streak, lastActiveDate },
    lastReset: null
  },

  runtime: {  // VOLÁTIL — no se persiste
    currentMode, timerRunning, timeRemaining, totalTime,
    sessionCount, completedToday, todayMinutes, isMuted,
    focusMode, activeTaskId, taskFilter
  }
}
```

**Métodos:**

| Método | Descripción |
|---|---|
| `get()` | Retorna estado completo |
| `getSettings()` | Referencia directa a `_state.settings` |
| `getRuntime()` | Referencia directa a `_state.runtime` |
| `getData()` | Referencia directa a `_state.data` |
| `load()` | Carga settings y data desde localStorage |
| `save()` | Persiste settings y data. Emite `state:saved`. |
| `todayStr()` | ISO date `YYYY-MM-DD` |
| `computeTodayStats()` | Recalcula `completedToday` y `todayMinutes` |
| `updateStreak()` | Actualiza racha de días consecutivos |
| `resetSettings()` | Restaura DEFAULT_SETTINGS. Emite `settings:reset`. |

> [!IMPORTANT]
> `getSettings()`, `getRuntime()` y `getData()` retornan **referencias directas** (no copias). Modificar sus propiedades muta el estado directamente. Esto es intencional (ver ADR-003).

---

### 6.4 `Timer` — `src/domain/Timer.js`

**Razón de Existir:** Aislar la lógica del countdown del temporizador, separada de cualquier UI.

| Método | Descripción |
|---|---|
| `start()` | Inicia countdown. Guard contra doble inicio. Emite timer:status y timer:tick. |
| `stop()` | Detiene countdown. Limpia interval. Emite timer:status { running: false }. |
| `reset(seconds)` | stop() + actualiza timeRemaining/totalTime. Emite timer:tick para sync UI. |
| `getDuration(mode)` | Lee settings y retorna duración en segundos para el modo dado. |

---

### 6.5 `StorageService` — `src/services/StorageService.js`

| Método | Retorno | Descripción |
|---|---|---|
| `get(key)` | `Object\|null` | Lee y parsea JSON de localStorage |
| `set(key, value)` | `boolean` | Serializa a JSON y guarda |
| `remove(key)` | `boolean` | Elimina la clave |

---

### 6.6 `AudioService` — `src/services/AudioService.js`

| Método público | Tonos | Volumen base |
|---|---|---|
| `playStart()` | 440Hz→523Hz→659Hz | 0.4 |
| `playPause()` | 523Hz→440Hz | 0.3 |
| `playComplete()` | 523Hz→659Hz→784Hz→1047Hz | 0.5 |
| `playBreakStart()` | 784Hz→659Hz→523Hz (triangle) | 0.35 |
| `playTick()` | 880Hz (breve) | 0.08 |

**Método interno `playSequence(notes, volume)`:** Crea osciladores con envelope ADSR simplificado (linearRamp + exponentialRamp). Respeta `settings.soundEnabled` y `runtime.isMuted`.

---

### 6.7 `NotificationService` — `src/services/NotificationService.js`

| Método | Descripción |
|---|---|
| `init()` | Registra listener `timer:complete` para notificaciones automáticas |
| `requestPermission()` | Async. Solicita permiso. Retorna boolean. |
| `send(title, body, icon)` | Envía notificación si permisos y settings lo permiten |

---

### 6.8 `TimerController` — `src/modules/timer/TimerController.js`

| Método | Descripción |
|---|---|
| `handleStartPause()` | Alterna Timer.start()/stop(). Emite audio y toast. |
| `handleReset()` | Reinicia al tiempo inicial del modo actual |
| `handleSkip()` | Salta sesión actual, avanza al siguiente modo |
| `handleModeTabClick(mode)` | Cambia el modo al hacer click en un tab |
| `applyTimerMode(mode, softReset)` | Actualiza runtime, Timer.reset, emite timer:modechange |
| `handleComplete(mode)` | Callback al completar. Emite timer:showcompletion. |
| `startNextMode()` | Lógica de avance Pomodoro→Descanso→Pomodoro con autoStart |
| `toggleFocusMode()` | Alterna fullscreen y clase CSS 'focus-mode' en body |
| `handleKeyboard(e)` | Switch: Space, R, S, M, Escape |
| `wireEvents()` | Registra todos los listeners de botones DOM y EventBus |

---

### 6.9 `TimerDisplay` — `src/modules/timer/TimerDisplay.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea 14 refs DOM, render(), registra listeners EventBus |
| `render()` | Renderizado completo: modo, dots, status, timer |
| `formatTime(seconds)` | Convierte segundos a `MM:SS` |
| `updateTimerDisplay()` | Número, título de pestaña, anillo, warning |
| `updateProgressRing()` | Calcula stroke-dashoffset: `CIRCUMF * (1 - progress)` |
| `updateWarningState()` | Activa warning-active si mode=pomodoro y timeRemaining<=300 |
| `updateModeLabel(mode)` | Texto, tabs activos, data-timer-mode en body |
| `updateStartPauseBtn(running)` | Ícono SVG play/pause + texto + aria-label |
| `updateStatus()` | Barra de estado inferior (dot color + texto) |
| `updateSessionDots()` | Regenera dots según sessionsPerCycle y sessionCount |

---

### 6.10 `CompletionOverlay` — `src/modules/timer/CompletionOverlay.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea DOM, wireEvents(), registra listeners EventBus |
| `show(mode)` | Renderiza contenido, lanza Confetti si Pomodoro, auto-dismiss en 5s |
| `hide()` | Remueve clase 'visible', limpia timeout |
| `dismiss()` | hide() + emite timer:complete:continue |
| `wireEvents()` | Asocia click "Continuar" a dismiss() |

---

### 6.11 `Confetti` — `src/modules/timer/Confetti.js`

80 partículas rectangulares de 6 colores. Física: gravedad (+0.3 vy/frame), fricción (×0.99), alpha (-0.016/frame). Sin dependencias externas.

---

### 6.12 `TasksController` — `src/modules/tasks/TasksController.js`

| Método | Descripción |
|---|---|
| `init()` | Listener timer:complete → incrementa pomodorosDone |
| `getAll()` | Array completo de tareas |
| `getFiltered(filter)` | Filtra por 'all', 'pending', 'completed' |
| `add(text, priority, pomodoros)` | Crea tarea, unshift al array, emite tasks:updated |
| `remove(id)` | Elimina tarea, limpia activeTaskId si era activa |
| `toggle(id)` | Alterna completed |
| `clearCompleted()` | Elimina todas las completadas |
| `toggleActive(id)` | Alterna la tarea activa para tracking de Pomodoros |
| `setFilter(filter)` | Actualiza runtime.taskFilter |
| `scheduleSave()` | Debounce 500ms → StateStore.save() → emite tasks:saved |
| `getPendingCount()` | Cantidad de tareas no completadas |

---

### 6.13 `TaskList` — `src/modules/tasks/TaskList.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea DOM, wireEvents(), render(), registra listeners EventBus |
| `render()` | Reconstruye lista según filtro activo. Actualiza contador de pendientes. |
| `showSavedIndicator()` | Muestra "Guardado" durante 2 segundos |
| `escapeHtml(str)` | Escapa HTML de texto de usuario (prevención XSS) |
| `wireEvents()` | Form submit, click delegado en lista, keydown checkboxes, filtros, colapso |

---

### 6.14 `StatisticsController` — `src/modules/statistics/StatisticsController.js`

| Método | Descripción |
|---|---|
| `init()` | Listeners: timer:complete (registrar sesión), timer:status (refrescar badge) |
| `getStats()` | Retorna objeto completo de métricas calculadas |

---

### 6.15 `StatsPanel` — `src/modules/statistics/StatsPanel.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea 9 refs DOM, wireEvents(), render(), escucha stats:updated |
| `render()` | Actualiza todos los spans con StatisticsController.getStats() |
| `wireEvents()` | Bind botón de colapso del panel |

---

### 6.16 `ChartsRenderer` — `src/modules/statistics/ChartsRenderer.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea canvas, renderAll(), escucha stats:updated y theme:change, debounce resize |
| `renderAll()` | Llama updateWeekly() y updateMonthly() |
| `drawBars(canvasEl, data, labels, color)` | Algoritmo canvas: HiDPI, colores CSS vars, gradiente |
| `roundRect(ctx, x, y, w, h, r)` | Helper para rectángulos con bordes redondeados |
| `updateWeekly()` | Agrupa sesiones últimos 7 días por día de semana, desde hoy hacia atrás |
| `updateMonthly()` | Agrupa sesiones del mes en 4 semanas (S1-S4) |

---

### 6.17 `SettingsController` — `src/modules/settings/SettingsController.js`

| Método | Descripción |
|---|---|
| `open()` | Emite settings:open |
| `close()` | Emite settings:close |
| `save(settings)` | Async. Asigna campos, solicita permisos si necesario, persiste, emite settings:updated |
| `reset()` | StateStore.resetSettings(), emite settings:open para refrescar modal |

---

### 6.18 `SettingsModal` — `src/modules/settings/SettingsModal.js`

| Método | Descripción |
|---|---|
| `init()` | Cachea 13 inputs DOM, wireEvents(), escucha settings:open/close |
| `show()` | Puebla inputs con StateStore.getSettings(), muestra modal, foca cerrar |
| `hide()` | Oculta modal, devuelve foco al botón de apertura |
| `wireEvents()` | Click apertura/cierre, backdrop, guardar, resetear, volumen, +/- |

---

### 6.19 Clases de Módulos Simples

| Clase | Método clave | Descripción |
|---|---|---|
| `ThemeController` | `applyTheme(theme)` | data-theme en html, ícono SVG, theme:change |
| `ClockController` | `update()` | Formatea hora/fecha es-ES cada 1s |
| `ToastController` | `show(message, type)` | Crea toast, auto-remove en 3s |
| `TooltipController` | `init()` | Listeners mouseover/out globales |
| `QuotesController` | `rotate()` | Fade + QuotesManager.next() |
| `ParticlesBg` | `loop()` | rAF loop: física + dibujo de partículas |
| `QuotesManager` | `next()` | Índice circular en array QUOTES |
| `Confetti` | `launch()` | Crea 80 partículas, inicia draw() |

---

## 7. Servicios

### 7.1 Mapa de Servicios

| Servicio | API Nativa | Quién lo usa | Cómo se activa |
|---|---|---|---|
| `StorageService` | `localStorage` | Solo `StateStore` | Llamada directa |
| `AudioService` | `Web Audio API` | EventBus (eventos audio:*) | Evento del bus |
| `NotificationService` | `Notifications API` | EventBus (timer:complete) + SettingsController | Evento + llamada directa |

### 7.2 `StorageService`

**Qué hace:** Abstrae el acceso a `localStorage` con manejo de errores y serialización JSON.
**Qué retorna:** `Object|null` en get(), `boolean` en set() y remove().
**Flujo de migración a API:** Crear `ApiStorageService.js` con misma interfaz, cambiar import en `StateStore.js`. Sin impacto en otros módulos.

### 7.3 `AudioService`

**Qué hace:** Sintetiza sonidos usando osciladores Web Audio API sin archivos externos.
**`playSequence()` internamente:** OscillatorNode → GainNode → AudioContext.destination. Envelope: linearRamp (attack) + exponentialRamp (decay). Volumen respeta `settings.volume/100` y `runtime.isMuted`.

### 7.4 `NotificationService`

**Qué hace:** Envía notificaciones nativas del sistema operativo.
**Prerequisito:** Permiso concedido + `notificationsEnabled=true` en settings.

---

## 8. Componentes Reutilizables

### 8.1 `EventBus` (Core)

Reutilizable desde cualquier módulo:
```javascript
import { EventBus } from '../../core/EventBus.js';

const unsub = EventBus.on('mi:evento', (data) => { /* handler */ });
EventBus.emit('mi:evento', { payload: 'valor' });
unsub(); // cleanup
```

### 8.2 `Logger` (Core)

```javascript
import { Logger } from '../../core/Logger.js';
Logger.info('MiModulo', 'Inicializado');
Logger.error('MiModulo', 'Error', error);
```

### 8.3 Sistema de Toasts

Desde cualquier módulo, sin importar `ToastController`:
```javascript
EventBus.emit('ui:show-toast', {
  message: 'Operación completada',
  type: 'success'  // 'success' | 'error' | 'info' | 'warning'
});
```

Consumidores actuales: TimerController, TaskList, SettingsController.

### 8.4 Sistema de Tooltips

Añadir tooltip a cualquier elemento HTML:
```html
<button data-tooltip="Descripción del botón">Botón</button>
```
`TooltipController` intercepta el mouseover globalmente. Sin código adicional.

### 8.5 Glassmorphism Panel

```html
<div class="glass-panel">Contenido</div>
```
Aplica: fondo semitransparente, backdrop-filter blur, borde sutil, box-shadow, hover effect.

### 8.6 `ChartsRenderer.drawBars()` (Module)

```javascript
ChartsRenderer.drawBars(
  canvasElement,
  [4, 2, 6, 1, 3],
  ['L', 'M', 'X', 'J', 'V'],
  '#3B82F6'
);
```

---

## 9. Flujo Completo de Ejecución

### 9.1 Inicialización (Bootstrap)

```mermaid
sequenceDiagram
    participant Browser as Navegador
    participant HTML as index.html
    participant Main as src/main.js
    participant SS as StateStore
    participant Modules as Todos los Módulos

    Browser->>HTML: Carga la página
    HTML->>HTML: Renderiza estructura DOM estática
    HTML->>Main: DOMContentLoaded + import type="module"
    Main->>SS: StateStore.load()
    Main->>SS: StateStore.computeTodayStats()
    Main->>Modules: AudioService.init()
    Main->>Modules: NotificationService.init()
    Main->>Modules: ClockController.init()
    Main->>Modules: ThemeController.init()
    Main->>Modules: TooltipController.init()
    Main->>Modules: ToastController.init()
    Main->>Modules: ParticlesBg.init()
    Main->>Modules: QuotesController.init()
    Main->>Modules: TasksController.init()
    Main->>Modules: TaskList.init()
    Main->>Modules: StatisticsController.init()
    Main->>Modules: StatsPanel.init()
    Main->>Modules: ChartsRenderer.init()
    Main->>Modules: SettingsModal.init()
    Main->>Modules: TimerController.init()
    Main->>Modules: TimerDisplay.init()
    Main->>Modules: CompletionOverlay.init()
    Main->>Main: setInterval(ChartsRenderer.renderAll, 60000)
    Note over Browser: App visible y completamente funcional
```

### 9.2 Flujo: El Usuario Inicia un Pomodoro

```mermaid
sequenceDiagram
    participant User as Usuario
    participant TC as TimerController
    participant T as Timer
    participant EB as EventBus
    participant TD as TimerDisplay
    participant AS as AudioService
    participant QC as QuotesController

    User->>TC: Click #startPauseBtn (o Space)
    TC->>T: Timer.start()
    T->>EB: emit('timer:status', { running: true })
    EB->>TD: updateStartPauseBtn(true) + updateStatus()
    EB->>QC: rotate()
    TC->>EB: emit('audio:start')
    EB->>AS: AudioService.playStart()
    loop Cada segundo
        T->>EB: emit('timer:tick', { timeRemaining, totalTime })
        EB->>TD: updateTimerDisplay()
    end
```

### 9.3 Flujo: El Timer Llega a 0 (Completado)

```mermaid
sequenceDiagram
    participant T as Timer
    participant EB as EventBus
    participant SC as StatisticsController
    participant TC as TimerController
    participant NS as NotificationService
    participant CO as CompletionOverlay
    participant TaskC as TasksController

    T->>EB: emit('timer:complete', { mode: 'pomodoro' })

    EB->>SC: Registrar sesión, updateStreak, save
    SC->>EB: emit('stats:updated')

    EB->>TC: handleComplete('pomodoro')
    TC->>EB: emit('timer:showcompletion', { mode })
    EB->>CO: CompletionOverlay.show('pomodoro')
    CO->>CO: Confetti.launch() + setTimeout(dismiss, 5000)

    EB->>NS: send('Sesion completada', ...)
    EB->>TaskC: pomodorosDone++ del activeTaskId
```

### 9.4 Flujo: El Usuario Guarda Configuración

```mermaid
sequenceDiagram
    participant User as Usuario
    participant SM as SettingsModal
    participant SC as SettingsController
    participant SS as StateStore
    participant EB as EventBus
    participant TC as TimerController
    participant TD as TimerDisplay

    User->>SM: Click "Guardar cambios"
    SM->>SC: SettingsController.save({ formValues })
    SC->>SS: Asigna campos + StateStore.save()
    SC->>EB: emit('settings:updated')
    EB->>TC: applyTimerMode(currentMode, softReset=true)
    TC->>EB: emit('timer:modechange')
    EB->>TD: updateSessionDots() + updateStatus()
    SC->>EB: emit('ui:show-toast', 'Guardado')
    SC->>SM: SettingsController.close()
```

### 9.5 Flujo: El Usuario Agrega una Tarea

```mermaid
sequenceDiagram
    participant User as Usuario
    participant TL as TaskList
    participant TC as TasksController
    participant SS as StateStore
    participant EB as EventBus

    User->>TL: Submit #addTaskForm
    TL->>TC: TasksController.add(text, priority, pomodoros)
    TC->>SS: data.tasks.unshift(task)
    TC->>EB: emit('tasks:updated')
    EB->>TL: TaskList.render()
    TC->>TC: scheduleSave() [debounce 500ms]
    Note over TC: Tras 500ms...
    TC->>SS: StateStore.save()
    TC->>EB: emit('tasks:saved')
    EB->>TL: showSavedIndicator()
```

---

## 10. Comunicación entre Módulos

### 10.1 Catálogo Completo de Eventos

| Evento | Emisor(es) | Consumidor(es) | Payload |
|---|---|---|---|
| `timer:tick` | `Timer` | `TimerDisplay` | `{ timeRemaining, totalTime }` |
| `timer:status` | `Timer` | `TimerDisplay`, `QuotesController`, `StatisticsController` | `{ running: boolean }` |
| `timer:complete` | `Timer` | `TimerController`, `StatisticsController`, `TasksController`, `NotificationService` | `{ mode: string }` |
| `timer:modechange` | `TimerController` | `TimerDisplay` | `{ mode, duration }` |
| `timer:skipped` | `TimerController` | `TimerDisplay` | `{}` |
| `timer:showcompletion` | `TimerController` | `CompletionOverlay` | `{ mode }` |
| `timer:hidecompletion` | `TimerController` | `CompletionOverlay` | `{}` |
| `timer:complete:continue` | `CompletionOverlay` | `TimerController` | `{}` |
| `audio:start` | `TimerController` | `AudioService` | `{}` |
| `audio:pause` | `TimerController` | `AudioService` | `{}` |
| `audio:complete` | _(no emitido actualmente)_ | `AudioService` | `{}` |
| `tasks:updated` | `TasksController` | `TaskList` | `{}` |
| `tasks:saved` | `TasksController` | `TaskList` | `{}` |
| `stats:updated` | `StatisticsController` | `StatsPanel`, `ChartsRenderer` | `{}` |
| `settings:open` | `SettingsController` | `SettingsModal` | `{}` |
| `settings:close` | `SettingsController` | `SettingsModal` | `{}` |
| `settings:updated` | `SettingsController` | `TimerController`, `TimerDisplay` | `{ settings }` |
| `settings:reset` | `StateStore` | _(sin consumidores activos)_ | `{}` |
| `theme:change` | `ThemeController` | `ChartsRenderer` | `{ theme }` |
| `state:saved` | `StateStore` | _(sin consumidores activos)_ | `{}` |
| `ui:show-toast` | Múltiples | `ToastController` | `{ message, type }` |
| `ui:focusmodechange` | `TimerController` | _(sin consumidores activos)_ | `{ focusMode }` |

---

## 11. Dependencias

### 11.1 Mapa de Dependencias por Módulo (Imports directos)

| Módulo | Depende de |
|---|---|
| `EventBus` | _(sin dependencias)_ |
| `Logger` | _(sin dependencias)_ |
| `StorageService` | _(sin dependencias)_ |
| `StateStore` | `StorageService`, `EventBus` |
| `Timer` | `StateStore`, `EventBus` |
| `AudioService` | `StateStore`, `EventBus` |
| `NotificationService` | `StateStore`, `EventBus` |
| `ClockController` | _(solo DOM nativo)_ |
| `ParticlesBg` | _(solo Canvas API)_ |
| `TooltipController` | _(solo DOM nativo)_ |
| `ToastController` | `EventBus` |
| `ThemeController` | `StateStore`, `EventBus` |
| `QuotesController` | `QuotesManager`, `EventBus` |
| `QuotesManager` | _(sin dependencias)_ |
| `TasksController` | `StateStore`, `EventBus` |
| `TaskList` | `TasksController`, `StateStore`, `EventBus` |
| `StatisticsController` | `StateStore`, `EventBus` |
| `StatsPanel` | `StatisticsController`, `EventBus` |
| `ChartsRenderer` | `StateStore`, `EventBus` |
| `SettingsController` | `StateStore`, `NotificationService`, `EventBus` |
| `SettingsModal` | `SettingsController`, `StateStore`, `EventBus` |
| `TimerController` | `Timer`, `StateStore`, `EventBus` |
| `TimerDisplay` | `StateStore`, `EventBus` |
| `Confetti` | _(solo Canvas API)_ |
| `CompletionOverlay` | `StateStore`, `EventBus`, `Confetti` |

### 11.2 Dependencias Externas (third-party)

| Dependencia | Tipo | Uso |
|---|---|---|
| Google Fonts — Inter | CDN / CSS | Tipografía principal |
| Google Fonts — JetBrains Mono | CDN / CSS | Tipografía monoespacio del timer |

**No hay dependencias npm. No hay package.json. No hay node_modules.**

### 11.3 Dependencias de APIs del Navegador

| API | Clase que la usa | Compatibilidad |
|---|---|---|
| `localStorage` | `StorageService` | Universal |
| `AudioContext` | `AudioService` | Chrome, Firefox, Edge, Safari |
| `Notification` API | `NotificationService` | Chrome, Firefox, Edge (limitado en Safari) |
| `Canvas API` 2D | `ParticlesBg`, `ChartsRenderer`, `Confetti` | Universal |
| `requestFullscreen` | `TimerController` | Universal |
| ES Modules (`import/export`) | Todos los archivos `src/` | Chrome 61+, Firefox 60+, Safari 10.1+ |
| `requestAnimationFrame` | `ParticlesBg`, `Confetti` | Universal |
| `devicePixelRatio` | `ChartsRenderer` | Universal |

---

## 12. Persistencia

### 12.1 Mecanismo Actual

FocusFlow utiliza **`localStorage`** como único sistema de persistencia. El acceso está encapsulado en `StorageService`, accedido únicamente por `StateStore`.

**Clave de almacenamiento:** `'focusflow_v2'`

### 12.2 Estructura del JSON Persistido

```json
{
  "settings": {
    "pomodoroTime": 25,
    "shortBreakTime": 5,
    "longBreakTime": 15,
    "sessionsPerCycle": 4,
    "autoStartBreaks": false,
    "autoStartPomodoros": false,
    "soundEnabled": true,
    "notificationsEnabled": false,
    "volume": 70,
    "theme": "dark"
  },
  "data": {
    "sessions": [
      {
        "date": "2026-07-08",
        "mode": "pomodoro",
        "duration": 25,
        "timestamp": 1752019200000
      }
    ],
    "tasks": [
      {
        "id": "lq3x7ab2k1m",
        "text": "Revisar documentación",
        "completed": false,
        "priority": "high",
        "pomodoros": 3,
        "pomodorosDone": 1,
        "createdAt": 1752019000000
      }
    ],
    "stats": {
      "totalSessions": 47,
      "totalMinutes": 1175,
      "streak": 5,
      "lastActiveDate": "2026-07-08"
    },
    "lastReset": null
  }
}
```

### 12.3 Qué NO se Persiste (Runtime)

El objeto `runtime` es **volátil** y no se guarda:

```javascript
runtime: {
  currentMode,     // → siempre inicia en 'pomodoro'
  timerRunning,    // → siempre false
  timeRemaining,   // → calculado desde settings.pomodoroTime
  totalTime,
  sessionCount,    // → 0
  completedToday,  // → recalculado desde data.sessions
  todayMinutes,    // → recalculado desde data.sessions
  isMuted,         // → false
  focusMode,       // → false
  activeTaskId,    // → null
  taskFilter       // → 'all'
}
```

### 12.4 Momentos de Persistencia

| Evento | Cuándo se guarda |
|---|---|
| Pomodoro completado | Inmediato |
| Configuración guardada | Inmediato |
| Cambio de tema | Inmediato |
| Operación de tarea | Debounced 500ms |
| Reset de configuración | Inmediato |
| Durante el countdown | NUNCA (solo RAM) |

### 12.5 Estrategia de Racha (Streak)

En `StateStore.updateStreak()`:
1. Si `lastActiveDate === today`: no hacer nada.
2. Si `lastActiveDate === yesterday`: `streak++`.
3. Cualquier otro caso: `streak = 1` (racha rota).
4. Siempre: `lastActiveDate = today`.

### 12.6 Migración a API/Base de Datos

**Paso 1:** Crear `ApiStorageService.js` con misma interfaz:
```javascript
export class ApiStorageService {
  static async get(key) { /* fetch GET /api/state */ }
  static async set(key, value) { /* fetch POST /api/state */ }
  static async remove(key) { /* fetch DELETE /api/state */ }
}
```

**Paso 2:** Cambiar import en `StateStore.js`:
```javascript
import { ApiStorageService as StorageService } from '../services/ApiStorageService.js';
```

**Paso 3:** Hacer `load()` y `save()` async, actualizar callers.

**Impacto:** Solo 3 archivos. Ningún módulo de feature necesita cambios.

---

## 13. Configuración

### 13.1 Constantes del Sistema

| Constante | Valor | Ubicación |
|---|---|---|
| `STORAGE_KEY` | `'focusflow_v2'` | `StateStore.js` |
| Partículas (NUM) | `60` | `ParticlesBg.js` |
| Circunferencia SVG | `2π × 126 ≈ 791.68` | `TimerDisplay.js` |
| Debounce tareas | `500ms` | `TasksController.js` |
| Auto-dismiss overlay | `5000ms` | `CompletionOverlay.js` |
| Intervalo frases | `30000ms` | `QuotesController.js` |
| Refresh charts | `60000ms` | `main.js` |
| Intervalo reloj | `1000ms` | `ClockController.js` |
| Duración toast | `3000ms` | `ToastController.js` |
| Debounce resize | `300ms` | `ChartsRenderer.js` |
| Umbral advertencia | `300s` (5 min) | `TimerDisplay.js` |

### 13.2 Valores por Defecto (DEFAULT_SETTINGS)

```javascript
const DEFAULT_SETTINGS = {
  pomodoroTime: 25,      // min
  shortBreakTime: 5,     // min
  longBreakTime: 15,     // min
  sessionsPerCycle: 4,
  autoStartBreaks: false,
  autoStartPomodoros: false,
  soundEnabled: true,
  notificationsEnabled: false,
  volume: 70,            // 0–100
  theme: 'dark',
};
```

### 13.3 Variables CSS (Design Tokens)

**Colores (Dark Mode):**

| Variable | Valor | Descripción |
|---|---|---|
| `--bg-base` | `#0F172A` | Fondo base de la página |
| `--bg-panel` | `#1E293B` | Fondo de paneles |
| `--bg-card` | `#334155` | Fondo de cards |
| `--color-primary` | `#3B82F6` | Color primario (azul) |
| `--color-secondary` | `#6366F1` | Color secundario (índigo) |
| `--color-success` | `#22C55E` | Verde éxito |
| `--color-warning` | `#F59E0B` | Ámbar advertencia |
| `--color-break` | `#10B981` | Verde descanso |
| `--color-danger` | `#EF4444` | Rojo peligro |
| `--text-primary` | `#F8FAFC` | Texto principal |
| `--text-secondary` | `#94A3B8` | Texto secundario |
| `--text-muted` | `#64748B` | Texto atenuado |

**Espaciado:** `--spacing-xs: 4px`, `--spacing-sm: 8px`, `--spacing-md: 16px`, `--spacing-lg: 24px`, `--spacing-xl: 32px`, `--spacing-2xl: 48px`

**Bordes:** `--radius-sm: 8px`, `--radius-md: 16px`, `--radius-lg: 24px`, `--radius-xl: 32px`, `--radius-full: 9999px`

**Transiciones:** `--transition-fast: 150ms ease`, `--transition-base: 250ms ease`, `--transition-slow: 400ms ease`, `--transition-spring: 500ms cubic-bezier(0.34,1.56,0.64,1)`

**Tipografías:** `--font-sans: 'Inter', system-ui, sans-serif` | `--font-mono: 'JetBrains Mono', 'Fira Code', monospace`

### 13.4 Atributos de Tema

```html
<html data-theme="dark">   <!-- default -->
<html data-theme="light">
```

El CSS usa: `[data-theme="light"] { --bg-base: #F1F5F9; ... }`

### 13.5 Servidor de Desarrollo

`run.bat` → `python -m http.server 8000` → `http://localhost:8000`

> [!NOTE]
> ES Modules requieren protocolo HTTP (no `file://`). Siempre usar el servidor local para desarrollo.

---

## 14. Convenciones del Proyecto

### 14.1 Nombres de Archivos

| Tipo | Convención | Ejemplo |
|---|---|---|
| Clases ES6 | PascalCase | `TimerController.js` |
| Datos estáticos | PascalCase + Data | `QuotesData.js` |
| Entrypoint | lowercase | `main.js` |
| Documentación | SCREAMING_SNAKE_CASE | `PROJECT_ARCHITECTURE.md` |

### 14.2 Sufijos de Nombres de Clases

| Sufijo | Significado |
|---|---|
| `Controller` | Lógica de negocio del feature |
| `Display` / `Panel` / `Modal` / `List` / `Overlay` | Vista / presentación |
| `Service` | Adaptador de infraestructura |
| `Manager` | Gestión de datos estáticos |
| `Renderer` | Renderizado gráfico (canvas) |
| `Store` | Almacén de estado |
| `Bus` | Sistema de mensajería |

### 14.3 Prefijos de Nombres de Métodos

| Prefijo | Convención |
|---|---|
| `handle*` | Manejador de evento del usuario |
| `update*` | Actualizar parte específica de la UI |
| `render*` | Re-renderizado completo de un componente |
| `init()` | Inicialización del módulo (obligatorio) |
| `wireEvents()` | Registro de event listeners DOM |
| `get*` | Getter de datos |
| `set*` | Setter de estado |
| `apply*` | Cambio de estado con efectos secundarios |
| `compute*` | Cálculo derivado sin efectos secundarios |
| `schedule*` | Operación diferida (debounce) |
| `play*` | Reproducir audio |

### 14.4 Convenciones de Eventos EventBus

**Formato:** `dominio:accion` o `dominio:accion:contexto` (minúsculas, guiones)

| Prefijo | Dominio |
|---|---|
| `timer:` | Dominio del temporizador |
| `audio:` | Infraestructura de audio |
| `ui:` | Operaciones de UI transversales |
| `tasks:` | Feature de tareas |
| `stats:` | Feature de estadísticas |
| `settings:` | Feature de configuración |
| `theme:` | Feature de tema |
| `state:` | Dominio de estado |

### 14.5 Estilo de Código

- `'use strict';` al inicio de cada archivo.
- Clases `static` para módulos singletons.
- Private class fields (`#property`) para propiedades internas.
- `const` por defecto, `let` solo cuando necesario, nunca `var`.
- Punto y coma al final de sentencias.
- Comillas simples para strings literales.
- Template literals para strings con interpolación.
- Optional chaining (`?.`) para acceso a elementos DOM.
- `parseInt()` explícito al leer inputs numéricos.
- `!!value` para coerción a boolean.

### 14.6 Comentarios JSDoc Obligatorios

```javascript
/**
 * Descripción de lo que hace.
 * @param {string} mode - 'pomodoro' | 'shortBreak' | 'longBreak'
 * @param {boolean} [softReset] - Parámetro opcional
 * @returns {Object} Descripción del retorno
 */
static applyTimerMode(mode, softReset = false) { ... }
```

Cabecera de archivo:
```javascript
/**
 * FocusFlow — NombreDelModulo
 * Descripción en una línea.
 */
```

### 14.7 Formato HTML/CSS

- IDs en camelCase: `#taskInput`, `#startPauseBtn`.
- Clases CSS en kebab-case: `.task-item`, `.glass-panel`.
- Atributos `aria-*` en todos los elementos interactivos.
- Atributos de datos: `data-tooltip`, `data-mode`, `data-id`, `data-filter`, `data-action`, `data-target`.
- CSS: comentarios de sección `/* ── NOMBRE ── */`.
- CSS: variables para todos los valores de diseño repetibles.

---

## 15. Decisiones Arquitectónicas (ADR)

### ADR-001: Abandono del Script Monolítico por Módulos ES6

**Problema:** `script.js` (~1596 líneas) era un único IIFE imposible de mantener y testear.

**Alternativas:** (1) Scripts concatenados, (2) Bundler + CommonJS/ESM, (3) ES Modules nativos.

**Decisión:** ES Modules nativos del navegador.

**Razón:** Zero dependencias. Sin npm. Soportado nativamente. Migración a bundler posible en el futuro sin cambios en el código.

**Consecuencias:** Requiere HTTP (no file://). Sin tree-shaking automático. `script.js` queda como referencia histórica.

---

### ADR-002: EventBus como Mecanismo de Comunicación

**Problema:** Los módulos necesitan comunicarse sin conocerse.

**Alternativas:** (1) Imports directos, (2) EventBus propio, (3) Estado observable, (4) CustomEvent nativo.

**Decisión:** EventBus propio.

**Razón:** 56 líneas de implementación. Desacoplamiento total. Sin dependencias. `CustomEvent` es más verboso.

**Consecuencias:** Requiere catálogo de eventos documentado. Los errores en listeners no propagan. El flujo puede ser difícil de seguir sin el catálogo.

---

### ADR-003: Mutación Directa del Estado Centralizado

**Problema:** ¿Inmutabilidad estricta o referencias mutables?

**Alternativas:** (1) Inmutabilidad (retornar nuevos objetos), (2) Referencias directas mutables.

**Decisión:** Referencias directas mutables.

**Razón:** JavaScript es single-threaded. Sin overhead de librerías. Reduce complejidad. Apropiado para el tamaño actual.

**Consecuencias:** Posible mutación accidental. Testing requiere snapshots explícitos. Migración necesaria si se adopta React/Vue.

---

### ADR-004: Clases Estáticas en Lugar de Instancias

**Problema:** Los módulos son singletons. ¿Instancias o clases estáticas?

**Alternativas:** (1) Instancias con `new`, (2) Clases estáticas, (3) Objetos literales.

**Decisión:** Clases estáticas.

**Razón:** Los módulos son singletons por diseño. Las clases estáticas permiten `#privateField`. Los objetos literales no soportan campos privados.

**Consecuencias:** No es posible crear múltiples instancias. Si se necesita multi-instancia (colaborativo), refactorizar a instancias.

---

### ADR-005: Sin Framework de UI

**Problema:** ¿Usar React/Vue/Svelte?

**Alternativas:** (1) React, (2) Vue 3, (3) Svelte, (4) Vanilla JS.

**Decisión:** Vanilla JS.

**Razón:** Proyecto relativamente simple. Zero dependencias. Sin overhead de framework.

**Consecuencias:** Re-renders de lista son reconstrucción completa del innerHTML. Riesgo de XSS si se omite `escapeHtml`. Gestión manual del DOM difícil si crece mucho.

---

### ADR-006: Sin Bundler ni Proceso de Build

**Problema:** ¿Incluir un proceso de build?

**Alternativas:** (1) Vite, (2) Webpack, (3) Sin bundler.

**Decisión:** Sin bundler.

**Razón:** Elimina fricción de configuración. ES Modules nativos son suficientes. Compatibilidad futura con Vite asegurada.

**Consecuencias:** Sin minificación. Sin tree-shaking. Múltiples requests HTTP (cacheados eficientemente).

---

### ADR-007: Síntesis de Audio con Web Audio API

**Problema:** ¿Cómo implementar sonidos?

**Alternativas:** (1) Archivos MP3/WAV, (2) Web Audio API con osciladores, (3) AudioWorklet.

**Decisión:** Web Audio API con osciladores.

**Razón:** Zero activos externos. Sin latencia de carga. Disponible en todos los navegadores modernos.

**Consecuencias:** Sonidos simples (no melodías complejas). Inicialización lazy obligatoria (política de autoplay del navegador).

---

## 16. Escalabilidad

### 16.1 Añadir Autenticación

1. Crear `src/services/AuthService.js` con `login()`, `logout()`, `getToken()`, `isAuthenticated()`.
2. `AuthService` emite `auth:loggedin`, `auth:loggedout`.
3. Crear `src/modules/auth/AuthModal.js`.
4. `StateStore.load()` verifica autenticación antes de cargar datos.
5. Impacto en código existente: mínimo (solo `main.js` y `StateStore`).

### 16.2 Añadir Backend + API REST

1. Crear `src/services/ApiStorageService.js` con misma interfaz que `StorageService`.
2. Cambiar import en `StateStore.js` (1 línea).
3. Hacer `load()` y `save()` async.
4. Actualizar `await` en callers.
5. Módulos de feature: sin cambios.

### 16.3 Añadir Base de Datos + Sincronización

1. `ApiStorageService` persiste en backend (Supabase/Firebase/custom API).
2. `SyncService.js` gestiona conflictos multi-dispositivo.
3. `SyncService` escucha `state:saved`.
4. WebSockets opcionales para sincronización en tiempo real.

### 16.4 Convertir a PWA

1. Crear `manifest.json` con nombre, ícono, theme_color.
2. Crear `service-worker.js` con Cache-First para assets estáticos.
3. Registrar SW en `main.js`.
4. Módulos de feature: sin cambios.

### 16.5 Añadir Dashboard con IA

1. Crear `src/modules/dashboard/DashboardController.js` y `DashboardView.js`.
2. El módulo escucha `stats:updated`.
3. Crear `src/services/AiService.js` (OpenAI/Gemini API).
4. Añadir tab de "Dashboard" en `index.html`.

### 16.6 Añadir Pagos y Suscripciones

1. Crear `src/services/PaymentService.js` (Stripe).
2. Crear `src/modules/subscription/SubscriptionController.js`.
3. `AuthService` gestiona el plan del usuario.
4. Los módulos verifican permisos según plan antes de operaciones premium.
5. El EventBus permite gate-keeping sin modificar módulos existentes.

### 16.7 Multi-Usuarios

1. `StateStore` parametrizado por `userId`.
2. Clave de localStorage: `'focusflow_v2_${userId}'`.
3. `StateStore.load(userId)` recibe userId del `AuthService`.

---

## 17. Riesgos Técnicos

### R-001: Pérdida del Timer al Recargar la Página

**Descripción:** El estado `runtime` (incluyendo `timeRemaining` y `timerRunning`) no se persiste. Recargar durante un Pomodoro activo reinicia el timer.

**Probabilidad:** Alta (comportamiento actual inevitable).

**Impacto:** Medio (usuario pierde progreso de la sesión actual).

**Mitigación:** Persistir `timeRemaining` y `timerRunning` en runtime, o usar `beforeunload` para guardar timestamp y calcular tiempo restante al recargar.

---

### R-002: Crecimiento Ilimitado de `data.sessions`

**Descripción:** Cada Pomodoro añade un objeto al array. Sin purga, el localStorage podría superar el límite (5–10 MB).

**Probabilidad:** Baja a corto plazo (cada sesión ~100 bytes).

**Impacto:** Alto si se alcanza el límite (saves fallan silenciosamente).

**Mitigación:** Función de purga que archive sesiones de más de N días. Notificar al usuario si el save falla.

---

### R-003: `audio:complete` No se Emite

**Descripción:** `AudioService.init()` registra listener para `audio:complete`, pero ningún módulo emite este evento actualmente. El sonido de completado no suena en v2.

**Probabilidad:** El bug está presente.

**Impacto:** Medio (el sonido de completado de sesión no funciona en la arquitectura modular).

**Mitigación:** `StatisticsController` (listener de `timer:complete`) debe emitir `audio:complete` después de procesar la sesión.

---

### R-004: Código Legacy `script.js` Confuso

**Descripción:** `script.js` existe en la raíz con código funcional obsoleto. Un desarrollador podría modificarlo creyendo que es el código activo.

**Probabilidad:** Media para desarrolladores nuevos.

**Impacto:** Alto (modificaciones en código inerte, pérdida de tiempo).

**Mitigación:** Renombrar a `_LEGACY_script.js` o añadir un aviso prominente en la cabecera del archivo.

---

### R-005: Vulnerabilidad XSS Potencial en Renderizado Futuro

**Descripción:** `TaskList.render()` usa `escapeHtml()` correctamente, pero cualquier futuro renderizado de contenido de usuario que omita esta llamada introducirá una vulnerabilidad XSS.

**Probabilidad:** Baja actualmente.

**Impacto:** Crítico si se omite en futuras implementaciones.

**Mitigación:** Documentar como regla obligatoria (incluido en la sección 14 y en el Checklist de Calidad). Considerar un módulo centralizado de sanitización.

---

### R-006: Sin Pruebas Automatizadas

**Descripción:** El proyecto no tiene tests (unitarios, de integración o e2e).

**Impacto:** Alto (regresiones silenciosas posibles en refactorizaciones).

**Mitigación:** Implementar tests unitarios para `StateStore` y `Timer` con Vitest (compatible con ES Modules sin bundler) como primera prioridad.

---

### R-007: Dependencia de Google Fonts via CDN

**Descripción:** Inter y JetBrains Mono se cargan desde CDN externo.

**Impacto:** Bajo (la app sigue funcionando con fuentes del sistema).

**Mitigación:** Para PWA offline-first, auto-hospedar las fuentes con `@font-face`.

---

## 18. Roadmap Técnico

### Fase 1: Estabilización (Inmediato)

| Tarea | Prioridad | Complejidad |
|---|---|---|
| Corregir R-003: emitir `audio:complete` en `StatisticsController` | Alta | Muy baja |
| Renombrar/archivar `script.js` legacy | Media | Muy baja |
| Implementar purga de sesiones antiguas | Media | Media |
| Añadir tests unitarios para `StateStore` y `Timer` | Alta | Media |

### Fase 2: Mejoras de Producto (Corto Plazo)

| Tarea | Descripción |
|---|---|
| Persistencia del timer entre recargas | Guardar `timeRemaining` en runtime persistido |
| Exportación de estadísticas a CSV | Función en `StatisticsController` |
| Edición de tareas | `TasksController.update(id, fields)` + edición inline |
| Reordenamiento drag-and-drop | HTML5 Drag and Drop API en `TaskList` |
| Sonido de advertencia a los 5 minutos | Nuevo evento `audio:warning` |

### Fase 3: Infraestructura (Mediano Plazo)

| Tarea | Descripción |
|---|---|
| PWA con Service Worker | Cache-First para cero-latencia offline |
| Backend mínimo (Node.js/Express) | Persistencia en base de datos |
| Autenticación (JWT) | `AuthService` + modal de login |
| Migración `StorageService` → `ApiStorageService` | Sin impacto en módulos de feature |

### Fase 4: Escalado (Largo Plazo)

| Tarea | Descripción |
|---|---|
| Dashboard con IA | Análisis de patrones de productividad |
| Modo colaborativo | Sesiones Pomodoro compartidas via WebSockets |
| Mobile App | React Native o Capacitor.js |
| Suscripciones | Integración con Stripe para planes Premium |

---

## 19. Checklist de Calidad

Antes de aceptar cualquier cambio, verificar:

### Arquitectura y Principios

- [ ] El cambio respeta la separación de capas. No hay dependencias inversas.
- [ ] Los módulos no se importan directamente entre sí (cross-módulo). La comunicación usa EventBus.
- [ ] El nuevo código sigue SRP. Cada clase tiene una única razón para cambiar.
- [ ] No se duplica lógica que ya existe (DRY).
- [ ] El código es lo más simple posible para resolver el problema (KISS).

### Implementación

- [ ] Toda comunicación cross-módulo usa EventBus con eventos del catálogo (sección 10.1) o se añade un nuevo evento documentado.
- [ ] Todo contenido de usuario renderizado en HTML usa `escapeHtml()`.
- [ ] Los nuevos elementos DOM interactivos tienen atributos `aria-*`.
- [ ] Las constantes no están hardcoded; están centralizadas (sección 13.1).
- [ ] Los nuevos métodos públicos tienen comentario JSDoc.
- [ ] El nuevo archivo tiene el comentario de cabecera estándar.

### Persistencia

- [ ] Toda nueva entidad persistida pasa por `StateStore.save()` → `StorageService.set()`.
- [ ] Los cambios en el esquema de datos consideran retrocompatibilidad con datos existentes en localStorage.

### Convenciones

- [ ] Nombres siguen las convenciones de la sección 14.
- [ ] El código usa `'use strict'` y sigue las reglas de estilo.
- [ ] Si se añade un nuevo evento, está documentado en el catálogo (sección 10.1).

### Documentación

- [ ] Si el cambio impacta la arquitectura, `PROJECT_ARCHITECTURE.md` se actualizó **primero**.

---

## 20. Protocolo Obligatorio para Modificar el Proyecto

> [!CAUTION]
> El incumplimiento de este protocolo puede resultar en regresiones, violaciones de arquitectura y deuda técnica difícil de revertir. Este protocolo es **OBLIGATORIO** sin excepción.

---

### PROTOCOLO OBLIGATORIO PARA MODIFICAR EL PROYECTO

Independientemente de la naturaleza del cambio — nueva funcionalidad, corrección de bug, refactorización, optimización de rendimiento o cambio cosmético — el siguiente protocolo debe seguirse **siempre**, **sin excepción**, **en el orden indicado**:

---

#### PASO 1: Leer `PROJECT_ARCHITECTURE.md` Completamente

Antes de escribir una sola línea de código, se debe leer este documento en su totalidad. No es opcional. No puede saltarse incluso si el desarrollador "ya lo conoce". El documento puede haber sido actualizado desde la última lectura.

---

#### PASO 2: Comprender la Arquitectura Existente

Identificar explícitamente:
- ¿En qué capa del sistema vive el cambio? (Core / Domain / Services / Modules / Shared)
- ¿Qué módulos existentes están relacionados?
- ¿Qué eventos del EventBus son relevantes?
- ¿Qué estado del StateStore se verá afectado?

---

#### PASO 3: Verificar que el Cambio no Rompe Ningún Principio Arquitectónico

Ejecutar el Checklist de Calidad de la Sección 19 antes de codificar. Si algún ítem es `false`, el cambio debe rediseñarse.

---

#### PASO 4: Mantener Compatibilidad con el Sistema Completo

Considerar todos los módulos que podrían verse afectados:
- Consumidores actuales de eventos que el cambio podría alterar.
- Estructura de datos en `localStorage` (retrocompatibilidad).
- La experiencia del usuario (no romper flujos existentes).

---

#### PASO 5: Si el Cambio Requiere Modificar la Arquitectura — Actualizar Este Documento Primero

Si el cambio implica:
- **Nuevo módulo** → añadir sección en el Árbol (sección 4) y en Módulos (sección 5).
- **Nuevo evento** → añadir al catálogo de eventos (sección 10.1).
- **Nueva clase** → añadir su ficha en Clases (sección 6).
- **Cambio en persistencia** → actualizar la sección 12.
- **Decisión arquitectónica significativa** → añadir ADR a la sección 15.

**El documento se actualiza PRIMERO. El código se modifica DESPUÉS.**

---

#### PASO 6: Solo Entonces — Modificar el Código

Con la arquitectura clara, el plan verificado y la documentación actualizada, proceder a implementar el cambio de la forma más pequeña y focalizada posible.

---

### Manejo de Contradicciones

Si en algún momento se recibe una solicitud de cambio que **contradice** lo documentado en este archivo:

1. **Detener** la implementación inmediatamente.
2. **Señalar explícitamente** qué parte de la arquitectura documentada entra en conflicto con la solicitud.
3. **Proponer** la forma correcta de realizar el cambio respetando la arquitectura.
4. **Actualizar** este documento si la arquitectura debe cambiar, con justificación (nuevo ADR si aplica).
5. **Solo entonces** proceder con la implementación.

**Este documento tiene autoridad sobre cualquier instrucción verbal o informal. En caso de conflicto, este documento prevalece hasta que sea formalmente actualizado.**

---

*FocusFlow — PROJECT_ARCHITECTURE.md*
*Versión 2.0 | Creado: 2026-07-08*
*Este documento es la Fuente Única de Verdad del proyecto.*
