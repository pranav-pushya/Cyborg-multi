# Cyborg: TRUE BLAST (Interactive 3D AR Particle System)

**Cyborg: TRUE BLAST** is an immersive, browser-based Augmented Reality (AR) experience that allows users to manipulate a 3D universe of particles using their bare hands and facial expressions. Inspired by the magical aesthetics of Doctor Strange and sci-fi HUDs, this project combines real-time computer vision with a custom-built 3D physics engine.

---

## 🌟 Key Features

*   **Real-Time Hand & Face Tracking**: Utilizes Google MediaPipe to map hand landmarks and facial mesh at 60 FPS directly in the browser, requiring no external hardware other than a webcam.
*   **Custom Particle Physics Engine**: Manages 3,000 independent particles reacting to custom physics algorithms including gravity, wind resistance, magnetic pull, and time-reversal history buffering.
*   **Volumetric Bloom & Rendering**: Built on **Three.js**, the project leverages `EffectComposer` and `UnrealBloomPass` to create glowing, cinematic, neon-drenched visuals.
*   **Interactive Enemy AI (Drones)**: A dynamic combat system where wireframe drones spawn, track the player's palm, and can be destroyed using gesture-based attacks.
*   **Draggable HUD & Scoring**: Includes a dynamic Heads-Up Display with a score tracker, health/damage indicators, and a draggable "Spellbook" to remind the user of available powers.
*   **Zero Dependencies**: Completely vanilla HTML, CSS, and JavaScript. No build tools or Node.js required to run.

---

## ✋ Magic Gestures & Controls

The core gameplay loop is driven by a custom state machine that interprets finger extensions and hand shapes into magical abilities:

| Gesture | Ability Name | Description |
| :--- | :--- | :--- |
| **✊ Fist** | **Gravity / Black Hole** | Charges a massive singularity at your palm. Particles are sucked in. Releasing the fist creates a massive kinetic shockwave. |
| **☝️ Pointing** | **Laser Beam** | Shoots a glowing red laser beam from your index finger that locks onto and destroys enemy AI drones. |
| **✌️ Peace Sign** | **Split Blast** | Conjures two chaotic, glowing green energy orbs that orbit your fingertips. |
| **🖐️ Open Palm** | **Magic Sigil** | Summons a rotating, Doctor Strange-inspired magical rune/shield in front of your hand. |
| **🤘 Rock On** | **Time Reversal** | Triggers the *Eye of Agamotto* effect. Accesses the physics history buffer to literally rewind the trajectory of all particles and drones. |
| **🤏 Dual Pinch** | **Portal Tear** | (Requires two hands). Pulling your pinched hands apart tears open a fiery orange interdimensional portal in 3D space. |
| **👍 Thumbs Up** | **God Mode (Easter Egg)** | Immediately halts normal physics and commands all 3,000 particles to rapidly swarm and spell out **PRANAV** in 3D space. |

---

## 🛠 Technology Stack

*   **HTML5 / CSS3**: Layout, floating UIs, glowing CSS vignettes, and draggable overlay management.
*   **Vanilla JavaScript (ES6+)**: Core game logic, state management, UI updating, and physics calculations.
*   **Three.js (r128)**: 3D scene rendering, cameras, geometries, and materials.
*   **Three.js Post-Processing**: `EffectComposer`, `RenderPass`, and `UnrealBloomPass` for the glowing VFX.
*   **Google MediaPipe (CDN)**:
    *   `hands.js`: Tracks 21 3D landmarks per hand for gesture recognition.
    *   `face_mesh.js`: Tracks 468 facial landmarks to detect head tilt (influences wind direction) and mouth opening (Time Stop trigger).

---

## 🧠 System Architecture & Physics

### The Physics Loop
The `animate()` function runs recursively via `requestAnimationFrame`. Instead of using heavy object instances for particles, the system uses a `THREE.BufferGeometry` with `Float32Array` buffers for positions and colors. This allows for updating 3,000 particles simultaneously on the CPU without frame drops.

### Time Reversal Mechanic
The time reversal feature is achieved by maintaining a `historyBuffer` (a rotating Float32Array). Every frame, the current positions of all particles are saved into this buffer. When the "Rock On" gesture is triggered, the engine stops calculating forward physics and instead iterates backwards through the buffer, applying previous coordinates to the particles.

### The "God Mode" Text Particle System
The "God Mode" dynamically generates text by rendering the word "PRANAV" onto a hidden 2D `<canvas>`. It then reads the `getImageData` pixel array. For every opaque pixel, it maps the 2D `(x, y)` coordinate to a 3D `(x, y, z)` `THREE.Vector3` target. The 3D physics loop then applies a linear interpolation (lerp) to instantly move all background particles to those targets.

---

## 🚀 How to Run Locally

Because this project uses the webcam (which requires secure contexts) and loads external CDN scripts, it must be run via a local web server (opening the `.html` file directly in the browser via `file://` will block the camera).

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/pranav-pushya/Cyborg-multi.git
    cd Cyborg-multi
    ```
2.  **Start a local server.** You can use any simple HTTP server:
    *   *Using VS Code:* Install the **Live Server** extension and click "Go Live".
    *   *Using Python:* Run `python -m http.server 3000` and visit `http://localhost:3000`.
    *   *Using Node/NPM:* Run `npx serve .`
3.  **Grant Camera Permissions:** When prompted by the browser, allow camera access. Step back so your hands are visible, and start casting magic!

---

## 👨‍💻 Created By
Engineered and designed by **Pranav**.
