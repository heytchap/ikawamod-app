import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { useEffect, useMemo, useState } from "react";

// ---- SIAM .151 BLE Proxy Shim (enables iPhone Safari, iPad, HTTP & any browser) ----
(function installSiamBleProxy() {
    if (typeof window === "undefined") return;
    const pref = window.localStorage.getItem("siam.ikawaProxy");
    const nativeAvail = !!(navigator as any).bluetooth && window.isSecureContext;
    const shouldProxy = pref === "1" || (pref !== "0" && !nativeAvail);
    if (!shouldProxy) return;

    const toB64 = (buf: ArrayBuffer | ArrayBufferView): string => {
        const u8 = buf instanceof ArrayBuffer ? new Uint8Array(buf) : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        let s = "";
        for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
        return btoa(s);
    };
    const fromB64 = (b64: string): DataView => {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new DataView(u8.buffer);
    };

    const proxyBluetooth = {
        async requestDevice() {
            const r = await fetch("/api/ikawa/connect", { method: "POST" });
            const j = await r.json();
            if (!r.ok || !j.ok) throw new Error(j.error || "Failed to connect to IKAWA via .151 BLE proxy");
            let seq = Number(j.seq || 0);
            let polling = false;
            const discListeners = new Set<() => void>();
            const notifyListeners = new Set<(ev: any) => void>();

            const notifyChar: any = {
                uuid: "948c5059-7f00-46d9-ac55-bf090ae066e3",
                value: new DataView(new ArrayBuffer(0)),
                addEventListener(t: string, fn: any) { if (t === "characteristicvaluechanged") notifyListeners.add(fn); },
                removeEventListener(t: string, fn: any) { if (t === "characteristicvaluechanged") notifyListeners.delete(fn); },
                async startNotifications() {
                    if (polling) return notifyChar;
                    polling = true;
                    (async () => {
                        while (polling) {
                            try {
                                const pr = await fetch(`/api/ikawa/poll?since=${seq}`);
                                const pj = await pr.json();
                                if (!pj.connected) {
                                    polling = false;
                                    device.gatt.connected = false;
                                    discListeners.forEach((fn) => fn());
                                    break;
                                }
                                for (const pkt of (pj.packets || [])) {
                                    seq = Math.max(seq, Number(pkt.seq || 0));
                                    notifyChar.value = fromB64(pkt.b64);
                                    notifyListeners.forEach((fn) => fn({ target: notifyChar }));
                                }
                            } catch {
                                await new Promise((res) => setTimeout(res, 500));
                            }
                        }
                    })();
                    return notifyChar;
                },
                async stopNotifications() { polling = false; return notifyChar; },
            };

            const writeChar: any = {
                uuid: "851a4582-19c1-4e6c-ab37-e7a03766ba16",
                async writeValue(val: ArrayBuffer | ArrayBufferView) {
                    const wr = await fetch("/api/ikawa/write", {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ b64: toB64(val) }),
                    });
                    if (!wr.ok) throw new Error("BLE proxy write failed");
                },
                async writeValueWithResponse(val: ArrayBuffer | ArrayBufferView) { return this.writeValue(val); },
                async writeValueWithoutResponse(val: ArrayBuffer | ArrayBufferView) { return this.writeValue(val); },
            };

            const service: any = {
                uuid: "c92a6046-6c8d-4116-9d1d-d20a8f6a245f",
                async getCharacteristic(uuid: string) {
                    const u = String(uuid).toLowerCase();
                    if (u.includes("948c5059")) return notifyChar;
                    return writeChar;
                },
            };

            const device: any = {
                id: "siam-ikawa-151",
                name: j.deviceName || "IKAWA (.151 Proxy)",
                addEventListener(t: string, fn: any) { if (t === "gattserverdisconnected") discListeners.add(fn); },
                removeEventListener(t: string, fn: any) { if (t === "gattserverdisconnected") discListeners.delete(fn); },
                gatt: {
                    connected: true,
                    async connect() { this.connected = true; return this; },
                    disconnect() {
                        polling = false;
                        this.connected = false;
                        fetch("/api/ikawa/disconnect", { method: "POST" }).catch(() => {});
                        discListeners.forEach((fn) => fn());
                    },
                    async getPrimaryService() { return service; },
                },
            };
            return device;
        },
    };

    try {
        Object.defineProperty(navigator, "bluetooth", { value: proxyBluetooth, configurable: true });
    } catch {
        (navigator as any).bluetooth = proxyBluetooth;
    }
})();

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "freekawa-theme-mode-v2";

function RootApp() {
    const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
        const stored =
            typeof window !== "undefined"
                ? window.localStorage.getItem(THEME_STORAGE_KEY)
                : null;
        return stored === "light" || stored === "dark" ? stored : "dark";
    });

    useEffect(() => {
        window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
        document.documentElement.dataset.theme = themeMode;
    }, [themeMode]);

    const theme = useMemo(() => {
        const isDark = themeMode === "dark";
        return createTheme({
            palette: {
                mode: themeMode,
                primary: {
                    main: isDark ? "#FDC352" : "#b87a00",
                    contrastText: isDark ? "#09090b" : "#ffffff",
                },
                secondary: {
                    main: isDark ? "#78D6FF" : "#0284c7",
                },
                success: {
                    main: isDark ? "#7BEEBF" : "#15803d",
                },
                warning: {
                    main: "#FF9800",
                },
                error: {
                    main: "#FF5844",
                },
                background: {
                    default: isDark ? "#09090b" : "#f5f7fa",
                    paper: isDark ? "#121216" : "#ffffff",
                },
                divider: isDark ? "#25252e" : "#e2e8f0",
                text: isDark
                    ? { primary: "#f4f4f5", secondary: "#8b8b98" }
                    : { primary: "#0f172a", secondary: "#475569" },
            },
            shape: {
                borderRadius: 12,
            },
            typography: {
                fontFamily:
                    '-apple-system, BlinkMacSystemFont, "SF Pro Display", Inter, system-ui, sans-serif',
                fontSize: 13,
                h5: { fontWeight: 600, letterSpacing: "-0.01em" },
                h6: { fontWeight: 600, letterSpacing: "-0.01em" },
                subtitle1: { fontWeight: 600 },
                subtitle2: {
                    fontSize: "0.72rem",
                    letterSpacing: "0.09em",
                    textTransform: "uppercase",
                },
                button: { textTransform: "none", fontWeight: 600 },
            },
            components: {
                MuiCssBaseline: {
                    styleOverrides: {
                        body: {
                            backgroundColor: isDark ? "#09090b" : "#f5f7fa",
                            color: isDark ? "#f4f4f5" : "#0f172a",
                            fontVariantNumeric: "tabular-nums",
                        },
                    },
                },
                MuiAppBar: {
                    styleOverrides: {
                        root: {
                            backgroundColor: isDark ? "#101015" : "#ffffff",
                            backgroundImage: "none",
                            color: isDark ? "#f4f4f5" : "#0f172a",
                            borderBottom: `1px solid ${isDark ? "#25252e" : "#e2e8f0"}`,
                            boxShadow: "none",
                        },
                    },
                },
                MuiPaper: {
                    styleOverrides: {
                        root: {
                            backgroundImage: "none",
                            borderRadius: 14,
                            border: isDark ? "1px solid #25252e" : "1px solid #e2e8f0",
                            boxShadow: "none",
                        },
                    },
                },
                MuiCard: {
                    styleOverrides: {
                        root: {
                            backgroundColor: isDark ? "#121216" : "#ffffff",
                            backgroundImage: "none",
                            borderRadius: 14,
                            border: `1px solid ${isDark ? "#25252e" : "#e2e8f0"}`,
                            boxShadow: "none",
                        },
                    },
                },
                MuiButton: {
                    styleOverrides: {
                        root: {
                            borderRadius: 9,
                            boxShadow: "none",
                            "&:hover": { boxShadow: "none" },
                        },
                        outlined: {
                            borderColor: isDark ? "#2e2e3a" : "#cbd5e1",
                            backgroundColor: isDark ? "#18181f" : "transparent",
                            "&:hover": {
                                borderColor: isDark ? "#FDC352" : "#b87a00",
                                backgroundColor: isDark ? "#1f1d16" : "rgba(184,122,0,0.06)",
                            },
                        },
                    },
                },
                MuiTabs: {
                    styleOverrides: {
                        indicator: {
                            backgroundColor: isDark ? "#FDC352" : "#b87a00",
                            height: 2,
                        },
                    },
                },
                MuiTab: {
                    styleOverrides: {
                        root: {
                            minHeight: 40,
                            fontWeight: 600,
                            fontSize: "0.8rem",
                            color: isDark ? "#8b8b98" : "#64748b",
                            "&.Mui-selected": {
                                color: isDark ? "#FDC352" : "#b87a00",
                            },
                        },
                    },
                },
                MuiChip: {
                    styleOverrides: {
                        root: {
                            borderRadius: 999,
                            fontWeight: 600,
                            fontSize: "0.72rem",
                        },
                    },
                },
                MuiOutlinedInput: {
                    styleOverrides: {
                        root: {
                            backgroundColor: isDark ? "#0c0c10" : "#ffffff",
                            borderRadius: 8,
                            "& fieldset": {
                                borderColor: isDark ? "#2a2a35" : "#cbd5e1",
                            },
                            "&:hover fieldset": {
                                borderColor: isDark ? "#444455" : "#94a3b8",
                            },
                        },
                    },
                },
                MuiTableCell: {
                    styleOverrides: {
                        root: {
                            borderBottomColor: isDark ? "#1b1b22" : "#e2e8f0",
                            fontVariantNumeric: "tabular-nums",
                        },
                        head: {
                            fontSize: "0.68rem",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            color: isDark ? "#8b8b98" : "#64748b",
                            backgroundColor: isDark ? "#0e0e13" : "#f8fafc",
                        },
                    },
                },
                MuiAlert: {
                    styleOverrides: {
                        root: {
                            borderRadius: 10,
                            border: isDark ? "1px solid #25252e" : "1px solid #e2e8f0",
                        },
                    },
                },
                MuiDialog: {
                    styleOverrides: {
                        paper: {
                            backgroundColor: isDark ? "#121216" : "#ffffff",
                            border: `1px solid ${isDark ? "#2e2e3a" : "#e2e8f0"}`,
                        },
                    },
                },
            },
        });
    }, [themeMode]);

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <App
                themeMode={themeMode}
                onToggleTheme={() =>
                    setThemeMode((current) =>
                        current === "dark" ? "light" : "dark",
                    )
                }
            />
        </ThemeProvider>
    );
}

const rootEl = document.getElementById("root");
if (!rootEl) {
    throw new Error("Root element '#root' not found");
}

createRoot(rootEl).render(
    <React.StrictMode>
        <RootApp />
    </React.StrictMode>,
);
