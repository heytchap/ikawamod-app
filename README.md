# Ikawamod — IKAWA Home Pro Suite

A local-first, browser-based controller and profile lab for **IKAWA Home** roasters over **Web Bluetooth** — built so your roaster keeps working (and gets Pro-grade capabilities) with zero cloud or vendor app dependency.

Built on top of [`freekawa-web`](https://github.com/tylergunderson/freekawa-web) (`@freekawa/ikawa-home-protocol` & `@freekawa/ikawa-home-web-bluetooth`) and protocol research from [`libikawa`](https://github.com/nkraetzschmar/libikawa).

## Features
- **Unlocked 20-Point Pro Resolution:** Native 20 temperature points + 20 fan points on IKAWA Home v4 firmware (bypassing the Home app's 7-temp / 3-fan cap).
- **RoR / Burner Lab:**
  - **RoR Segments Mode:** Author monotonic ramps by exact Rate of Rise (`°C/min` or `°F/min`) per segment.
  - **Stepped Burner Mode:** Fluid-bed physics-based stepped heat power + thermal inertia ($\tau$).
  - **Decoupled Steady Fan Lock:** Keep fan speed locked steady across the roast, or unlock per-segment fan control.
  - **Runway Drop Trigger:** Author a full runway past 1C and set exact drop by **seconds after 1C**, **total time**, or **target temp**.
- **Point Editor:** Interactive chart drag + **4-direction D-pad** (`±1s`, `±1°C/°F`) + persistent `°C / °F` preference.
- **Local Profile & Roast Library:** Folders, `#tags`, bean metadata, cupping notes, JSON backup/import, CSV log export, and **Roast A vs. Roast B repeatability overlay**.
- **Pro Live Roaster Controls & PID-J Diagnostics:**
  - Live **RoR**, **Development Time (s)**, **DTR %**, **Mark 1C**, and **Reference Roast Overlay**.
  - Mid-roast **Target Dev auto-drop** (`+Xs` after 1C or `% DTR`), **`+15s` / `+30s` Extend**, and **Drop Now**.
  - Live **Monotonicity %**, **RMS Tracking Error**, **Heater % smoothness ($\sigma$)**, **Fan RPM error**, and **P/I/D/J** terms.

## Quick Start for Testers
1. Open the hosted HTTPS page (or `http://localhost:5173`) in **Chrome** or **Edge** (Web Bluetooth is required; iOS Safari is not supported).
2. **Disconnect the official IKAWA phone app first** (BLE roasters only accept one connection at a time).
3. Go to the **Roaster** tab → click **Connect** → pick your `IKAWA #...` roaster → click **Read Profile** and **Start Live**.

> **Safety Note:** Mid-roast profile updates (`Target Dev`, `+15s/+30s`, `Drop Now`) take effect immediately at the current roast time. Always supervise the roaster in person and validate changes carefully on your own hardware.

## Local Development
```bash
npm install
npm run dev
```

## Deploy to GitHub Pages
1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repo: **Settings → Pages → Source: GitHub Actions**.
3. The included `.github/workflows/deploy.yml` automatically builds and publishes your live HTTPS tester URL.

## License
MIT (retaining upstream MIT attribution to `freekawa-web`).
