# Ahmed Montaser — Interactive Electrical & Robotics Engineering Portfolio

**Live Site:** [https://vhmedofficial.github.io](https://vhmedofficial.github.io)  
**Terminal Card:** `npx vhmedofficial`

A zero-build, vanilla HTML/CSS/JS engineering portfolio built as a working browser workbench rather than a static resume. It pairs real hardware CAD/PCB exports with interactive embedded systems, robotics, optics, and digital logic labs.

---

## What's Inside

* **3D CAD & PCB Workbench (`Three.js`):**
  * **Sky-Racer Micro-Quadcopter:** Loads the real 3D-printed chassis (`drone-chassis.STL`) with photo-matched XIAO ESP32-S3 flight stack, MPU-9250 IMU, 4× vertical IRLB8721 motor driver perfboards, prop guards, and cavity-seated BETAFPV LAVA 1S LiPo.
  * **24V AMR Magnetic Sensor Board:** Loads the KiCad 3D export (`amr-board.glb`) with scale-safe component explode, off-axis camera lighting, and a **Board Only** toggle to inspect bare solder mask and silkscreen.
  * **A2Bot ROS 2 Platform:** Multi-deck educational mobile robot assembly with 3D cross-probing highlights between the inspector panel and 3D sub-assemblies.
* **Interactive Engineering Labs:**
  * **Ray-Optics & Fresnel Hero:** Draggable prism, lens, and slab simulation with live refractive index control (`n = 1.00–2.00`) inspired by FYP OTDR sensor research.
  * **Phosphor Oscilloscope & PID Sandbox:** Real-time drone pitch PID tuning, low-side MOSFET PWM duty-cycle view, and OTDR Fresnel backscatter with EMA filtering.
  * **Digital Logic & CPLD Counter Lab:** Interactive 16-cycle logic analyzer supporting Binary, BCD Mod-10, Gray Code, and Johnson counters with live `Q0–Q5` LEDs, synthesizable Verilog, and prompt export.
  * **Rule-Based PCB DRC Engine:** Live IPC-2221 ampacity, IPC-2221B clearance, and 100 mm voltage-drop checker with a dynamic cross-section SVG and JSON rule pool export.
  * **Robotics, Optics & AI Tooling:** RViz2 SLAM simulation, OTDR liquid refractive-index lab, MCP Protocol Inspector, Web Serial USB monitor, and a `Ctrl + K` command palette.

---

## Repository Architecture

| File | Role |
| :--- | :--- |
| `index.html` | Main page structure, Three.js ES module `importmap`, and section layouts |
| `app.js` | Gerber X-Ray trace router, case-study modals, Ray-Optics hero, Oscilloscope/PID sandbox, Serial monitor, and Three.js 3D Workbench |
| `labs.js` / `labs.css` | RViz2 SLAM, OTDR liquid lab, MCP inspector, Web Serial bridge, and Digital Logic & CPLD Counter Lab |
| `pro-features.js` / `pro-features.css` | `Ctrl + K` command palette, live telemetry bar, DRC pipeline builder, Multi-Agent tree, and Rule-Based PCB DRC Lab |
| `ui-upgrades.js` / `ui-upgrades.css` | Motion easing (`VHBezier`), animated numeric readouts (`VHOdometer`), and micro-interaction polish |
| `style.css` | Core dark-mode PCB theme, typography, responsive grids, and X-Ray overlay styles |
| `drone-chassis.STL` | Custom SolidWorks airframe mesh for the Sky-Racer micro-quadcopter |
| `amr-board.glb` | Compressed KiCad 10.0 binary glTF export of the 24V AMR magnetic sensor PCB |
| `CV.pdf` | Downloadable engineering CV |

---

## Running Locally

Because the 3D workbench uses ES module imports and fetches `.STL` / `.GLB` files, serve the folder over a local HTTP server instead of opening `index.html` directly via `file://`:

```bash
# Python 3
python -m http.server 8000

# or Node.js
npx serve .
```

Then open `http://localhost:8000` in your browser.

---

## Related Open-Source Tools

* **[ee-workbench-calc](https://vhmedofficial.github.io/ee-workbench-calc/)** — IPC-2221 trace width, LM2596 buck, and LiPo runtime workbench calculator
* **[sky-racer-drone](https://github.com/vhmedofficial/sky-racer-drone)** — Firmware, KiCad PCB, and build gallery for the ESP32-S3 micro-quadcopter
* **[vhmedofficial-cli](https://github.com/vhmedofficial/vhmedofficial-cli)** — Interactive terminal business card (`npx vhmedofficial`)
* **[oscilloscope-readme-action](https://github.com/vhmedofficial/oscilloscope-readme-action)** — Automated oscilloscope-style GitHub profile README generator
* **[embedded-robotics-interview](https://github.com/vhmedofficial/embedded-robotics-interview)** — Embedded systems and robotics interview prep reference
