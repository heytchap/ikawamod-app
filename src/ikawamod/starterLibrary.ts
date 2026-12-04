import { compileBurnerStepsToProfile } from "./algorithms";
import type { BurnerBuilderSpec, LibraryProfile } from "./types";

const WASHED_LIGHT_ESPRESSO_SPEC: BurnerBuilderSpec = {
  kind: "burner",
  name: "Washed Light Espresso (Stepped)",
  ambientTempC: 22,
  chargeTempC: 155,
  thermalTauSeconds: 55,
  cooldownSeconds: 90,
  steps: [
    { id: "wle1", label: "Drying", heatPowerPct: 78, fanPercent: 76, durationSeconds: 105 },
    { id: "wle2", label: "Maillard", heatPowerPct: 88, fanPercent: 76, durationSeconds: 105 },
    { id: "wle3", label: "Pre-1C", heatPowerPct: 93, fanPercent: 76, durationSeconds: 80 },
    { id: "wle4", label: "Dev Coast", heatPowerPct: 95, fanPercent: 76, durationSeconds: 75 },
  ],
  dropTrigger: {
    mode: "after_1c",
    totalTimeSeconds: 345,
    firstCrackSeconds: 290,
    afterFirstCrackSeconds: 55,
    targetTempC: 244,
  },
};

const WASHED_LIGHT_ESPRESSO_PROFILE: LibraryProfile = {
  id: "starter_stepped_washed_light_espresso",
  name: "Washed Light Espresso (Stepped)",
  folder: "Stepped Burner",
  tags: ["burner", "stepped", "espresso", "light", "washed", "starter"],
  beanOrigin: "Washed Single Origin",
  beanProcess: "Washed",
  batchGrams: 50,
  notes:
    "50g washed light espresso stepped-burner preset: 155°C charge, steady 76% fan, 4 monotonic power steps (78→88→93→95%), 1C ~4:50, 55s dev → drop ~5:45 @ 244°C (~15.9% DTR). Pre-heat chamber before roasting.",
  createdAt: "2026-12-04T00:00:00.000Z",
  updatedAt: "2026-12-04T00:00:00.000Z",
  profile: compileBurnerStepsToProfile(WASHED_LIGHT_ESPRESSO_SPEC).profile,
  builderSpec: WASHED_LIGHT_ESPRESSO_SPEC,
};

export const STARTER_LIBRARY_PROFILES: LibraryProfile[] = [
  WASHED_LIGHT_ESPRESSO_PROFILE,
  {
    "id": "starter_hb_las_palmas",
    "name": "EXU1 Las Palmas (145-245 D610)",
    "folder": "Community (Home-Barista)",
    "tags": [
      "community",
      "filter",
      "beandecoder",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "",
    "batchGrams": 50,
    "notes": "Community profile from Home-Barista beandecoder thread",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "EXU1 Las Palmas (145-245 D610)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 300,
          "y": 1450
        },
        {
          "x": 1160,
          "y": 2038
        },
        {
          "x": 2030,
          "y": 2398
        },
        {
          "x": 2900,
          "y": 2530
        },
        {
          "x": 3160,
          "y": 2525
        },
        {
          "x": 3430,
          "y": 2498
        },
        {
          "x": 3700,
          "y": 2450
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 3700,
          "y": 204
        }
      ],
      "meta_points": [
        {
          "x": 4300,
          "y": 179
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_hb_gdm528_warmup",
    "name": "GDM528 Fast Warm-Up",
    "folder": "Warmup & Utility",
    "tags": [
      "warmup",
      "gdm528",
      "utility",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "",
    "batchGrams": 50,
    "notes": "Shaves ~3 min off cold chamber warm-up before first roast",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "GDM528 Fast Warm-Up",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 1200,
          "y": 2500
        },
        {
          "x": 3009,
          "y": 2599
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3009,
          "y": 206
        }
      ],
      "meta_points": [
        {
          "x": 3721,
          "y": 177
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_hb_gdm528_ror",
    "name": "GDM528 6-Point Declining RoR Base",
    "folder": "Community (Home-Barista)",
    "tags": [
      "gdm528",
      "ror",
      "community",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "",
    "batchGrams": 50,
    "notes": "GDM528 Home-Barista editable 6-point declining RoR base profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "GDM528 6-Point Declining RoR Base",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 301,
          "y": 1698
        },
        {
          "x": 1200,
          "y": 2007
        },
        {
          "x": 2104,
          "y": 2260
        },
        {
          "x": 2995,
          "y": 2451
        },
        {
          "x": 3901,
          "y": 2559
        },
        {
          "x": 4801,
          "y": 2616
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 4801,
          "y": 206
        }
      ],
      "meta_points": [
        {
          "x": 5513,
          "y": 177
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_dark_high_hr9vmfvzmdheax8ygnes",
    "name": "Natural Espresso Dark (High Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 65.37%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 441,
          "y": 2029
        },
        {
          "x": 1838,
          "y": 2280
        },
        {
          "x": 2762,
          "y": 2671
        },
        {
          "x": 4359,
          "y": 2607
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2103,
          "y": 201
        },
        {
          "x": 4359,
          "y": 177
        }
      ],
      "meta_points": [
        {
          "x": 5011,
          "y": 195
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_dark_low_jawnbmwedztcemdyxybl",
    "name": "Natural Espresso Dark (Low Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 70.23%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 921,
          "y": 2179
        },
        {
          "x": 1838,
          "y": 2280
        },
        {
          "x": 2306,
          "y": 2597
        },
        {
          "x": 3322,
          "y": 2696
        },
        {
          "x": 3904,
          "y": 2518
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2103,
          "y": 201
        },
        {
          "x": 3904,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4556,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_dark_medium_rx6vbr8gwviec1bbqewg",
    "name": "Natural Espresso Dark (Medium Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 66.12%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 656,
          "y": 2036
        },
        {
          "x": 1838,
          "y": 2280
        },
        {
          "x": 3199,
          "y": 2700
        },
        {
          "x": 3606,
          "y": 2701
        },
        {
          "x": 4304,
          "y": 2625
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2103,
          "y": 201
        },
        {
          "x": 4304,
          "y": 177
        }
      ],
      "meta_points": [
        {
          "x": 4956,
          "y": 195
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_high_hvsu09i2iq8yltyvgtef",
    "name": "Natural Espresso Light (High Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 72.76%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 624,
          "y": 1541
        },
        {
          "x": 1698,
          "y": 2453
        },
        {
          "x": 4229,
          "y": 2380
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 215
        },
        {
          "x": 1261,
          "y": 210
        },
        {
          "x": 4229,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 4881,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_low_efffbyr3kdaz3djprqra",
    "name": "Natural Espresso Light (Low Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 90.04%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 546,
          "y": 2312
        },
        {
          "x": 1305,
          "y": 2210
        },
        {
          "x": 2073,
          "y": 2242
        },
        {
          "x": 2947,
          "y": 2489
        },
        {
          "x": 3187,
          "y": 2485
        },
        {
          "x": 3652,
          "y": 2441
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 2707,
          "y": 187
        },
        {
          "x": 3652,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4303,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_medium_le8dorhxtvlu7e5plyg5",
    "name": "Natural Espresso Light (Medium Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 87.61%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 1305,
          "y": 2210
        },
        {
          "x": 2196,
          "y": 2397
        },
        {
          "x": 3187,
          "y": 2485
        },
        {
          "x": 3812,
          "y": 2441
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 2707,
          "y": 187
        },
        {
          "x": 3812,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4463,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_medium_high_xoyqgsql6dxh9u40pdzp",
    "name": "Natural Espresso Light-Medium (High Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light-medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 69.18%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light-Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 90,
          "y": 1019
        },
        {
          "x": 502,
          "y": 2113
        },
        {
          "x": 1629,
          "y": 2143
        },
        {
          "x": 2891,
          "y": 2543
        },
        {
          "x": 4407,
          "y": 2433
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 208
        },
        {
          "x": 2776,
          "y": 191
        },
        {
          "x": 4407,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5119,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_medium_low_mlhmo3iy1zks2oq47ah2",
    "name": "Natural Espresso Light-Medium (Low Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light-medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 84.33%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light-Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 604,
          "y": 1914
        },
        {
          "x": 2553,
          "y": 2189
        },
        {
          "x": 3235,
          "y": 2598
        },
        {
          "x": 4216,
          "y": 2416
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 196
        },
        {
          "x": 1824,
          "y": 195
        },
        {
          "x": 4216,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 5157,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_light_medium_medium_tgbbvea9yxqokhzl2nnb",
    "name": "Natural Espresso Light-Medium (Medium Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "light-medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 80.31%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Light-Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 457,
          "y": 1738
        },
        {
          "x": 3310,
          "y": 2551
        },
        {
          "x": 4358,
          "y": 2379
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 215
        },
        {
          "x": 1261,
          "y": 210
        },
        {
          "x": 4358,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 5010,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_high_4irzvzjyu6jqrymsfh18",
    "name": "Natural Espresso Medium (High Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 65.29%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 551,
          "y": 2076
        },
        {
          "x": 2311,
          "y": 2498
        },
        {
          "x": 3273,
          "y": 2558
        },
        {
          "x": 3840,
          "y": 2458
        },
        {
          "x": 4200,
          "y": 2448
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 212
        },
        {
          "x": 4200,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5398,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_low_suuvj46du8b1wrjxass6",
    "name": "Natural Espresso Medium (Low Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 80.07%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 979,
          "y": 1979
        },
        {
          "x": 2103,
          "y": 2192
        },
        {
          "x": 3235,
          "y": 2598
        },
        {
          "x": 4302,
          "y": 2450
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 196
        },
        {
          "x": 1824,
          "y": 195
        },
        {
          "x": 4302,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 5243,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_medium_ohcvesthhgtqrdjonpml",
    "name": "Natural Espresso Medium (Medium Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 70.23%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 305,
          "y": 1490
        },
        {
          "x": 804,
          "y": 1961
        },
        {
          "x": 1629,
          "y": 2346
        },
        {
          "x": 2411,
          "y": 2601
        },
        {
          "x": 3906,
          "y": 2518
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 202
        },
        {
          "x": 3906,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 4618,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_dark_high_o3roozyms0bnig2qhncx",
    "name": "Natural Espresso Medium-Dark (High Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium-dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 59.70%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium-Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 933,
          "y": 2314
        },
        {
          "x": 2947,
          "y": 2595
        },
        {
          "x": 3655,
          "y": 2566
        },
        {
          "x": 4604,
          "y": 2432
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 208
        },
        {
          "x": 2776,
          "y": 191
        },
        {
          "x": 4604,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5316,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_dark_low_28y1ar4knuv3uour2qdb",
    "name": "Natural Espresso Medium-Dark (Low Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium-dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 69.18%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium-Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 188,
          "y": 1202
        },
        {
          "x": 1598,
          "y": 2336
        },
        {
          "x": 2947,
          "y": 2595
        },
        {
          "x": 3858,
          "y": 2575
        },
        {
          "x": 4407,
          "y": 2433
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 208
        },
        {
          "x": 2776,
          "y": 191
        },
        {
          "x": 4407,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5119,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_espresso_medium_dark_medium_gypd9yb3zvsvl3qw6pzd",
    "name": "Natural Espresso Medium-Dark (Medium Dev)",
    "folder": "Natural Espresso",
    "tags": [
      "natural",
      "espresso",
      "medium-dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 63.50%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Espresso Medium-Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 979,
          "y": 1979
        },
        {
          "x": 2103,
          "y": 2192
        },
        {
          "x": 3235,
          "y": 2598
        },
        {
          "x": 4302,
          "y": 2450
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 196
        },
        {
          "x": 1824,
          "y": 195
        },
        {
          "x": 4302,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 5243,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_dark_high_aztox6mw5zjlhjokkdc3",
    "name": "Natural Filter Dark (High Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 67.67%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 299,
          "y": 2040
        },
        {
          "x": 699,
          "y": 1505
        },
        {
          "x": 2234,
          "y": 2481
        },
        {
          "x": 3212,
          "y": 2699
        },
        {
          "x": 4358,
          "y": 2618
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2064,
          "y": 197
        },
        {
          "x": 4358,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 5010,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_dark_low_dzzvionmofprkxtz86xr",
    "name": "Natural Filter Dark (Low Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 69.35%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 451,
          "y": 1626
        },
        {
          "x": 1243,
          "y": 2334
        },
        {
          "x": 2473,
          "y": 2494
        },
        {
          "x": 3427,
          "y": 2699
        },
        {
          "x": 3959,
          "y": 2623
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 1881,
          "y": 191
        },
        {
          "x": 3959,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 5089,
          "y": 195
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_dark_medium_7n2ritafa2qtwugu6b1m",
    "name": "Natural Filter Dark (Medium Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 65.00%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 90,
          "y": 1019
        },
        {
          "x": 502,
          "y": 2113
        },
        {
          "x": 1598,
          "y": 2336
        },
        {
          "x": 2423,
          "y": 2700
        },
        {
          "x": 3009,
          "y": 2708
        },
        {
          "x": 3754,
          "y": 2624
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 206
        },
        {
          "x": 3754,
          "y": 183
        }
      ],
      "meta_points": [
        {
          "x": 4466,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_high_olnlcu9nmoa4wyhti8rs",
    "name": "Natural Filter Light (High Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 83.72%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 554,
          "y": 1737
        },
        {
          "x": 1796,
          "y": 2120
        },
        {
          "x": 3072,
          "y": 2556
        },
        {
          "x": 4055,
          "y": 2515
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 4055,
          "y": 183
        }
      ],
      "meta_points": [
        {
          "x": 4859,
          "y": 203
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_low_d7nnvmhuutil1ylbdi0f",
    "name": "Natural Filter Light (Low Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 93.11%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 287,
          "y": 1206
        },
        {
          "x": 1041,
          "y": 1643
        },
        {
          "x": 1796,
          "y": 2120
        },
        {
          "x": 3072,
          "y": 2556
        },
        {
          "x": 3815,
          "y": 2506
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3815,
          "y": 183
        }
      ],
      "meta_points": [
        {
          "x": 4619,
          "y": 203
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_medium_bp6ctmnnfeipzs32ljet",
    "name": "Natural Filter Light (Medium Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 76.00%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 149,
          "y": 1509
        },
        {
          "x": 551,
          "y": 2076
        },
        {
          "x": 1406,
          "y": 2549
        },
        {
          "x": 2367,
          "y": 2423
        },
        {
          "x": 2999,
          "y": 2401
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 212
        },
        {
          "x": 1056,
          "y": 189
        },
        {
          "x": 2999,
          "y": 164
        }
      ],
      "meta_points": [
        {
          "x": 4197,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_medium_high_1coxoiol1uu4hlt4iiwk",
    "name": "Natural Filter Light-Medium (High Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light-medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 73.22%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light-Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 213,
          "y": 844
        },
        {
          "x": 701,
          "y": 2095
        },
        {
          "x": 2559,
          "y": 2556
        },
        {
          "x": 3604,
          "y": 2351
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 3604,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 4659,
          "y": 192
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_medium_low_ndd1bzcr7m47vtewd2c6",
    "name": "Natural Filter Light-Medium (Low Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light-medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 87.36%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light-Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 399,
          "y": 2071
        },
        {
          "x": 2879,
          "y": 2552
        },
        {
          "x": 3302,
          "y": 2440
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 208
        },
        {
          "x": 3302,
          "y": 181
        }
      ],
      "meta_points": [
        {
          "x": 4357,
          "y": 192
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_light_medium_medium_y5mbpiukf798kqpwhcwf",
    "name": "Natural Filter Light-Medium (Medium Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "light-medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 78.94%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Light-Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 149,
          "y": 1509
        },
        {
          "x": 551,
          "y": 2076
        },
        {
          "x": 2249,
          "y": 2567
        },
        {
          "x": 3405,
          "y": 2506
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 212
        },
        {
          "x": 1056,
          "y": 189
        },
        {
          "x": 3405,
          "y": 164
        }
      ],
      "meta_points": [
        {
          "x": 4603,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_high_qzi2zrozjis5qobs8fzt",
    "name": "Natural Filter Medium (High Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 70.05%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 313,
          "y": 1625
        },
        {
          "x": 2055,
          "y": 2441
        },
        {
          "x": 3151,
          "y": 2649
        },
        {
          "x": 3766,
          "y": 2620
        },
        {
          "x": 4204,
          "y": 2497
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2064,
          "y": 197
        },
        {
          "x": 4204,
          "y": 183
        }
      ],
      "meta_points": [
        {
          "x": 4856,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_low_dlnirftcb80rhy0lkx1d",
    "name": "Natural Filter Medium (Low Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 77.92%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 451,
          "y": 1626
        },
        {
          "x": 1311,
          "y": 2162
        },
        {
          "x": 2436,
          "y": 2536
        },
        {
          "x": 3143,
          "y": 2600
        },
        {
          "x": 3903,
          "y": 2550
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 201
        },
        {
          "x": 3903,
          "y": 164
        }
      ],
      "meta_points": [
        {
          "x": 5070,
          "y": 187
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_medium_onwxk05qmyi2xkmncyqd",
    "name": "Natural Filter Medium (Medium Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 73.50%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 422,
          "y": 1636
        },
        {
          "x": 1103,
          "y": 2083
        },
        {
          "x": 2667,
          "y": 2646
        },
        {
          "x": 3054,
          "y": 2334
        },
        {
          "x": 4005,
          "y": 2424
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 4005,
          "y": 181
        }
      ],
      "meta_points": [
        {
          "x": 4657,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_dark_high_9twisucxy5uzi6y9gb0w",
    "name": "Natural Filter Medium-Dark (High Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium-dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 69.75%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium-Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 86,
          "y": 1504
        },
        {
          "x": 1863,
          "y": 2377
        },
        {
          "x": 3328,
          "y": 2646
        },
        {
          "x": 4000,
          "y": 2608
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 2272,
          "y": 197
        },
        {
          "x": 4000,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 4712,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_dark_low_jhgrrbotmyckzaydy55x",
    "name": "Natural Filter Medium-Dark (Low Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium-dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 73.19%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium-Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 451,
          "y": 1626
        },
        {
          "x": 1243,
          "y": 2334
        },
        {
          "x": 2473,
          "y": 2494
        },
        {
          "x": 3427,
          "y": 2699
        },
        {
          "x": 3749,
          "y": 2646
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 1881,
          "y": 191
        },
        {
          "x": 3749,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4880,
          "y": 195
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_natural_filter_medium_dark_medium_f0ajaoxbeg1omvmoddhm",
    "name": "Natural Filter Medium-Dark (Medium Dev)",
    "folder": "Natural Filter",
    "tags": [
      "natural",
      "filter",
      "medium-dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "IKAWA natural template \u2022 Development 72.60%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Natural Filter Medium-Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 299,
          "y": 2040
        },
        {
          "x": 699,
          "y": 1505
        },
        {
          "x": 2234,
          "y": 2481
        },
        {
          "x": 3144,
          "y": 2650
        },
        {
          "x": 4044,
          "y": 2624
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2064,
          "y": 197
        },
        {
          "x": 4044,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4696,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_dark_high_goxyaklo5pzwqh8xotcs",
    "name": "Washed Espresso Dark (High Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 61.61%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 489,
          "y": 2617
        },
        {
          "x": 1043,
          "y": 1976
        },
        {
          "x": 1875,
          "y": 2324
        },
        {
          "x": 2368,
          "y": 2481
        },
        {
          "x": 3746,
          "y": 2673
        },
        {
          "x": 5068,
          "y": 2456
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 211
        },
        {
          "x": 1056,
          "y": 188
        },
        {
          "x": 5068,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 6266,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_dark_low_ygu7d7gxcdfcjgovn6hj",
    "name": "Washed Espresso Dark (Low Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 78.38%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 207,
          "y": 1599
        },
        {
          "x": 1524,
          "y": 2715
        },
        {
          "x": 2042,
          "y": 2196
        },
        {
          "x": 3254,
          "y": 2360
        },
        {
          "x": 4203,
          "y": 2524
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3255,
          "y": 184
        },
        {
          "x": 4203,
          "y": 165
        }
      ],
      "meta_points": [
        {
          "x": 5144,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_dark_medium_icen0lhufynypjpuxmsf",
    "name": "Washed Espresso Dark (Medium Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 69.97%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 451,
          "y": 1626
        },
        {
          "x": 1243,
          "y": 2334
        },
        {
          "x": 2473,
          "y": 2494
        },
        {
          "x": 3150,
          "y": 2607
        },
        {
          "x": 4359,
          "y": 2624
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 188
        },
        {
          "x": 1290,
          "y": 172
        },
        {
          "x": 4359,
          "y": 164
        }
      ],
      "meta_points": [
        {
          "x": 5495,
          "y": 179
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_high_gn6euksd10us8rrrrn1v",
    "name": "Washed Espresso Light (High Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 82.61%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 418,
          "y": 1187
        },
        {
          "x": 2053,
          "y": 2284
        },
        {
          "x": 3569,
          "y": 2498
        },
        {
          "x": 4353,
          "y": 2462
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 211
        },
        {
          "x": 4353,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 5551,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_low_vkyxysuz9x6jlamtrcfp",
    "name": "Washed Espresso Light (Low Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 93.86%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 642,
          "y": 2322
        },
        {
          "x": 1043,
          "y": 1976
        },
        {
          "x": 1937,
          "y": 2306
        },
        {
          "x": 2454,
          "y": 2339
        },
        {
          "x": 3192,
          "y": 2340
        },
        {
          "x": 4215,
          "y": 2312
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 211
        },
        {
          "x": 1056,
          "y": 188
        },
        {
          "x": 4215,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5413,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_medium_tahziet0hr7q7xyzyqkw",
    "name": "Washed Espresso Light (Medium Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 83.05%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 664,
          "y": 1999
        },
        {
          "x": 1963,
          "y": 2238
        },
        {
          "x": 2674,
          "y": 2446
        },
        {
          "x": 3908,
          "y": 2397
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 216
        },
        {
          "x": 596,
          "y": 213
        },
        {
          "x": 3908,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 4849,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_medium_high_wjjrr6ml1odfc29h9o2q",
    "name": "Washed Espresso Light-Medium (High Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light-medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 78.55%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light-Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 207,
          "y": 1599
        },
        {
          "x": 1598,
          "y": 2444
        },
        {
          "x": 2042,
          "y": 2196
        },
        {
          "x": 3304,
          "y": 2310
        },
        {
          "x": 4985,
          "y": 2452
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3255,
          "y": 184
        },
        {
          "x": 4985,
          "y": 165
        }
      ],
      "meta_points": [
        {
          "x": 5926,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_medium_low_ped7y1ub8qtfjxn9nbpx",
    "name": "Washed Espresso Light-Medium (Low Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light-medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 89.24%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light-Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 582,
          "y": 1341
        },
        {
          "x": 3849,
          "y": 2661
        },
        {
          "x": 4598,
          "y": 2399
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 4598,
          "y": 171
        }
      ],
      "meta_points": [
        {
          "x": 5250,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_light_medium_medium_x2bytndr0enmco0ofi8c",
    "name": "Washed Espresso Light-Medium (Medium Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "light-medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 79.16%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Light-Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 1103,
          "y": 1776
        },
        {
          "x": 2654,
          "y": 2618
        },
        {
          "x": 3288,
          "y": 2498
        },
        {
          "x": 4359,
          "y": 2432
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 222
        },
        {
          "x": 830,
          "y": 203
        },
        {
          "x": 4359,
          "y": 180
        }
      ],
      "meta_points": [
        {
          "x": 5300,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_high_grz504uoobczbz6rfebj",
    "name": "Washed Espresso Medium (High Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 77.92%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 436,
          "y": 1303
        },
        {
          "x": 1714,
          "y": 2076
        },
        {
          "x": 4436,
          "y": 2509
        },
        {
          "x": 5203,
          "y": 2457
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 211
        },
        {
          "x": 5203,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 6401,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_low_sntflioqz86ekpzpucci",
    "name": "Washed Espresso Medium (Low Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 84.56%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 404,
          "y": 2297
        },
        {
          "x": 728,
          "y": 1971
        },
        {
          "x": 2215,
          "y": 2448
        },
        {
          "x": 3384,
          "y": 2588
        },
        {
          "x": 3651,
          "y": 2520
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 989,
          "y": 192
        },
        {
          "x": 3651,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4451,
          "y": 188
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_medium_swd3tykksoqf1nfr3gex",
    "name": "Washed Espresso Medium (Medium Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 74.75%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 551,
          "y": 2076
        },
        {
          "x": 2907,
          "y": 2492
        },
        {
          "x": 4009,
          "y": 2478
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 211
        },
        {
          "x": 1056,
          "y": 188
        },
        {
          "x": 4009,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5207,
          "y": 206
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_dark_high_ki0sdmocfpc1h56ato4w",
    "name": "Washed Espresso Medium-Dark (High Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium-dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 67.28%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium-Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 502,
          "y": 2113
        },
        {
          "x": 1598,
          "y": 2336
        },
        {
          "x": 2947,
          "y": 2655
        },
        {
          "x": 3858,
          "y": 2575
        },
        {
          "x": 4302,
          "y": 2569
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 206
        },
        {
          "x": 2776,
          "y": 191
        },
        {
          "x": 4302,
          "y": 173
        }
      ],
      "meta_points": [
        {
          "x": 5014,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_dark_low_zosjhabrfmuvgln7mjpp",
    "name": "Washed Espresso Medium-Dark (Low Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium-dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 71.67%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium-Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 252,
          "y": 2596
        },
        {
          "x": 559,
          "y": 1542
        },
        {
          "x": 3156,
          "y": 2685
        },
        {
          "x": 4106,
          "y": 2510
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 215
        },
        {
          "x": 4106,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4770,
          "y": 191
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_espresso_medium_dark_medium_mwjrykjjsrmnvoele63y",
    "name": "Washed Espresso Medium-Dark (Medium Dev)",
    "folder": "Washed Espresso",
    "tags": [
      "washed",
      "espresso",
      "medium-dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 72.43%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Espresso Medium-Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 683,
          "y": 2099
        },
        {
          "x": 2110,
          "y": 2298
        },
        {
          "x": 3321,
          "y": 2648
        },
        {
          "x": 4209,
          "y": 2624
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 216
        },
        {
          "x": 596,
          "y": 213
        },
        {
          "x": 4209,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 5150,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_dark_high_w7aqlmibdhmwj2xohtqu",
    "name": "Washed Filter Dark (High Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 62.45%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 266,
          "y": 2510
        },
        {
          "x": 867,
          "y": 1681
        },
        {
          "x": 1636,
          "y": 2312
        },
        {
          "x": 3151,
          "y": 2698
        },
        {
          "x": 4155,
          "y": 2642
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 215
        },
        {
          "x": 4155,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4820,
          "y": 191
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_dark_low_nkjtizxod6eqqvk7u0ow",
    "name": "Washed Filter Dark (Low Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 69.70%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 539,
          "y": 2713
        },
        {
          "x": 1012,
          "y": 1906
        },
        {
          "x": 2774,
          "y": 2718
        },
        {
          "x": 3686,
          "y": 2697
        },
        {
          "x": 4153,
          "y": 2602
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 219
        },
        {
          "x": 810,
          "y": 196
        },
        {
          "x": 4153,
          "y": 158
        }
      ],
      "meta_points": [
        {
          "x": 5351,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_dark_medium_kufpqn5nkwkxsxsc3kkx",
    "name": "Washed Filter Dark (Medium Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 68.09%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 381,
          "y": 2156
        },
        {
          "x": 1032,
          "y": 2038
        },
        {
          "x": 3054,
          "y": 2700
        },
        {
          "x": 3959,
          "y": 2491
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 1216,
          "y": 194
        },
        {
          "x": 3959,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4611,
          "y": 193
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_high_x0gjx5w07tjgjxjm7r5u",
    "name": "Washed Filter Light (High Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 77.25%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 623,
          "y": 2572
        },
        {
          "x": 1612,
          "y": 2136
        },
        {
          "x": 2505,
          "y": 2396
        },
        {
          "x": 3163,
          "y": 2450
        },
        {
          "x": 4002,
          "y": 2395
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 2064,
          "y": 197
        },
        {
          "x": 4002,
          "y": 182
        }
      ],
      "meta_points": [
        {
          "x": 4654,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_low_j3d88th1twpfasdp4ycb",
    "name": "Washed Filter Light (Low Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 87.49%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 294,
          "y": 1211
        },
        {
          "x": 1099,
          "y": 2192
        },
        {
          "x": 2073,
          "y": 2517
        },
        {
          "x": 3054,
          "y": 2395
        },
        {
          "x": 3692,
          "y": 2267
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3692,
          "y": 185
        }
      ],
      "meta_points": [
        {
          "x": 5082,
          "y": 199
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_medium_zgcsg5ylmtre7htxse6s",
    "name": "Washed Filter Light (Medium Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 83.05%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 705,
          "y": 2515
        },
        {
          "x": 1135,
          "y": 1915
        },
        {
          "x": 2756,
          "y": 2545
        },
        {
          "x": 3353,
          "y": 2552
        },
        {
          "x": 4101,
          "y": 2459
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 219
        },
        {
          "x": 810,
          "y": 196
        },
        {
          "x": 4101,
          "y": 164
        }
      ],
      "meta_points": [
        {
          "x": 5299,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_medium_high_ga1ipoxvffsg5krsnege",
    "name": "Washed Filter Light-Medium (High Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light-medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 70.23%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light-Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 141,
          "y": 1243
        },
        {
          "x": 1764,
          "y": 2436
        },
        {
          "x": 2140,
          "y": 2623
        },
        {
          "x": 2847,
          "y": 2437
        },
        {
          "x": 3908,
          "y": 2427
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 3908,
          "y": 178
        }
      ],
      "meta_points": [
        {
          "x": 4849,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_medium_low_wcgmv6wyrbr29vvq2xht",
    "name": "Washed Filter Light-Medium (Low Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light-medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 85.52%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light-Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 604,
          "y": 1914
        },
        {
          "x": 2553,
          "y": 2189
        },
        {
          "x": 3235,
          "y": 2598
        },
        {
          "x": 4209,
          "y": 2416
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 1824,
          "y": 195
        },
        {
          "x": 4209,
          "y": 179
        }
      ],
      "meta_points": [
        {
          "x": 5150,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_light_medium_medium_d9rwphyffnzlu6drxgtn",
    "name": "Washed Filter Light-Medium (Medium Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "light-medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 82.48%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Light-Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 249,
          "y": 2010
        },
        {
          "x": 1535,
          "y": 2305
        },
        {
          "x": 2469,
          "y": 2172
        },
        {
          "x": 3229,
          "y": 2551
        },
        {
          "x": 3630,
          "y": 2520
        },
        {
          "x": 4053,
          "y": 2401
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 1824,
          "y": 195
        },
        {
          "x": 4053,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 4994,
          "y": 204
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_high_vlov2lkbngaixnqulrcs",
    "name": "Washed Filter Medium (High Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 71.89%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 419,
          "y": 2271
        },
        {
          "x": 750,
          "y": 1790
        },
        {
          "x": 1636,
          "y": 2312
        },
        {
          "x": 3033,
          "y": 2475
        },
        {
          "x": 3163,
          "y": 2615
        },
        {
          "x": 3958,
          "y": 2575
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 215
        },
        {
          "x": 3958,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4623,
          "y": 191
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_low_ajma0mhxfpxvwdrtxhuu",
    "name": "Washed Filter Medium (Low Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 85.70%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 637,
          "y": 2644
        },
        {
          "x": 1012,
          "y": 1906
        },
        {
          "x": 2990,
          "y": 2648
        },
        {
          "x": 3461,
          "y": 2651
        },
        {
          "x": 3738,
          "y": 2572
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 219
        },
        {
          "x": 810,
          "y": 196
        },
        {
          "x": 3738,
          "y": 160
        }
      ],
      "meta_points": [
        {
          "x": 4936,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_medium_zl0doftstitkvkgrmk6g",
    "name": "Washed Filter Medium (Medium Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 79.57%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 435,
          "y": 2217
        },
        {
          "x": 759,
          "y": 1819
        },
        {
          "x": 2652,
          "y": 2468
        },
        {
          "x": 3427,
          "y": 2601
        },
        {
          "x": 4205,
          "y": 2486
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 989,
          "y": 192
        },
        {
          "x": 4205,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4857,
          "y": 192
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_dark_high_xdgcyapxvmsc623iecdj",
    "name": "Washed Filter Medium-Dark (High Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium-dark",
      "high-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 71.93%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium-Dark (High Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 612,
          "y": 2532
        },
        {
          "x": 1018,
          "y": 1801
        },
        {
          "x": 2995,
          "y": 2714
        },
        {
          "x": 4300,
          "y": 2600
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 219
        },
        {
          "x": 810,
          "y": 196
        },
        {
          "x": 4300,
          "y": 158
        }
      ],
      "meta_points": [
        {
          "x": 5498,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_dark_low_0eclhbm8imbs30hrw1sp",
    "name": "Washed Filter Medium-Dark (Low Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium-dark",
      "low-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 82.82%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium-Dark (Low Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 484,
          "y": 2593
        },
        {
          "x": 771,
          "y": 2067
        },
        {
          "x": 2491,
          "y": 2648
        },
        {
          "x": 3301,
          "y": 2602
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 214
        },
        {
          "x": 989,
          "y": 192
        },
        {
          "x": 3301,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 3953,
          "y": 192
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_washed_filter_medium_dark_medium_t4ovlqxmaib9i8sldg6d",
    "name": "Washed Filter Medium-Dark (Medium Dev)",
    "folder": "Washed Filter",
    "tags": [
      "washed",
      "filter",
      "medium-dark",
      "medium-dev",
      "starter"
    ],
    "beanOrigin": "",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "IKAWA washed template \u2022 Development 76.90%",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Washed Filter Medium-Dark (Medium Dev)",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 612,
          "y": 2532
        },
        {
          "x": 1018,
          "y": 1801
        },
        {
          "x": 3205,
          "y": 2698
        },
        {
          "x": 3458,
          "y": 2610
        },
        {
          "x": 4153,
          "y": 2602
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 219
        },
        {
          "x": 810,
          "y": 196
        },
        {
          "x": 4153,
          "y": 158
        }
      ],
      "meta_points": [
        {
          "x": 5351,
          "y": 197
        }
      ],
      "metadata": {}
    }
  },
  {
    "id": "starter_origin_1",
    "name": "Honduras La B\u00e1scula Espresso",
    "folder": "Origin Classics",
    "tags": [
      "honduras",
      "washed",
      "espresso",
      "origin",
      "starter"
    ],
    "beanOrigin": "Honduras La B\u00e1scula Espresso",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Honduras La B\u00e1scula Espresso",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 589,
          "y": 2053
        },
        {
          "x": 967,
          "y": 2644
        },
        {
          "x": 1679,
          "y": 2438
        },
        {
          "x": 2280,
          "y": 2322
        },
        {
          "x": 4088,
          "y": 2456
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 4088,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 5029,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Honduras La B\u00e1scula Espresso"
      }
    }
  },
  {
    "id": "starter_origin_2",
    "name": "Honduras La B\u00e1scula Filter",
    "folder": "Origin Classics",
    "tags": [
      "honduras",
      "washed",
      "filter",
      "origin",
      "starter"
    ],
    "beanOrigin": "Honduras La B\u00e1scula Filter",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Honduras La B\u00e1scula Filter",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 289,
          "y": 1208
        },
        {
          "x": 656,
          "y": 2489
        },
        {
          "x": 1998,
          "y": 2597
        },
        {
          "x": 2848,
          "y": 2500
        },
        {
          "x": 3900,
          "y": 2420
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 3900,
          "y": 162
        }
      ],
      "meta_points": [
        {
          "x": 4841,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Honduras La B\u00e1scula Filter"
      }
    }
  },
  {
    "id": "starter_origin_3",
    "name": "Burundi Muninya Hill",
    "folder": "Origin Classics",
    "tags": [
      "burundi",
      "washed",
      "omni",
      "origin",
      "starter"
    ],
    "beanOrigin": "Burundi Muninya Hill",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Burundi Muninya Hill",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 441,
          "y": 2120
        },
        {
          "x": 1055,
          "y": 2501
        },
        {
          "x": 1679,
          "y": 2445
        },
        {
          "x": 2200,
          "y": 2322
        },
        {
          "x": 3612,
          "y": 2409
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 198
        },
        {
          "x": 3612,
          "y": 161
        }
      ],
      "meta_points": [
        {
          "x": 4553,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Burundi Muninya Hill"
      }
    }
  },
  {
    "id": "starter_origin_4",
    "name": "Colombia Los Vascos Espresso",
    "folder": "Origin Classics",
    "tags": [
      "colombia",
      "washed",
      "espresso",
      "origin",
      "starter"
    ],
    "beanOrigin": "Colombia Los Vascos Espresso",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Colombia Los Vascos Espresso",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 792,
          "y": 2058
        },
        {
          "x": 2133,
          "y": 2370
        },
        {
          "x": 2880,
          "y": 2467
        },
        {
          "x": 4313,
          "y": 2112
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 204
        },
        {
          "x": 3001,
          "y": 189
        },
        {
          "x": 4313,
          "y": 174
        }
      ],
      "meta_points": [
        {
          "x": 5018,
          "y": 197
        }
      ],
      "metadata": {
        "origin": "Colombia Los Vascos Espresso"
      }
    }
  },
  {
    "id": "starter_origin_5",
    "name": "Colombia Los Vascos Filter",
    "folder": "Origin Classics",
    "tags": [
      "colombia",
      "washed",
      "filter",
      "origin",
      "starter"
    ],
    "beanOrigin": "Colombia Los Vascos Filter",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Colombia Los Vascos Filter",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 269,
          "y": 899
        },
        {
          "x": 1310,
          "y": 1978
        },
        {
          "x": 1503,
          "y": 2377
        },
        {
          "x": 2722,
          "y": 2585
        },
        {
          "x": 2884,
          "y": 2473
        },
        {
          "x": 3949,
          "y": 2438
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3007,
          "y": 188
        },
        {
          "x": 3949,
          "y": 170
        }
      ],
      "meta_points": [
        {
          "x": 4674,
          "y": 196
        }
      ],
      "metadata": {
        "origin": "Colombia Los Vascos Filter"
      }
    }
  },
  {
    "id": "starter_origin_6",
    "name": "Ethiopia Zeleke Baraso Esp",
    "folder": "Origin Classics",
    "tags": [
      "ethiopia",
      "washed",
      "espresso",
      "origin",
      "starter"
    ],
    "beanOrigin": "Ethiopia Zeleke Baraso Esp",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Ethiopia Zeleke Baraso Esp",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 292,
          "y": 1213
        },
        {
          "x": 1031,
          "y": 1643
        },
        {
          "x": 1248,
          "y": 2332
        },
        {
          "x": 1603,
          "y": 2431
        },
        {
          "x": 3057,
          "y": 2563
        },
        {
          "x": 3907,
          "y": 2265
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3907,
          "y": 175
        }
      ],
      "meta_points": [
        {
          "x": 4712,
          "y": 201
        }
      ],
      "metadata": {
        "origin": "Ethiopia Zeleke Baraso Esp"
      }
    }
  },
  {
    "id": "starter_origin_7",
    "name": "Ethiopia Zeleke Baraso Filter",
    "folder": "Origin Classics",
    "tags": [
      "ethiopia",
      "washed",
      "filter",
      "origin",
      "starter"
    ],
    "beanOrigin": "Ethiopia Zeleke Baraso Filter",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Ethiopia Zeleke Baraso Filter",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 287,
          "y": 1206
        },
        {
          "x": 1041,
          "y": 1643
        },
        {
          "x": 2372,
          "y": 2225
        },
        {
          "x": 3072,
          "y": 2556
        },
        {
          "x": 4551,
          "y": 2218
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 4551,
          "y": 177
        }
      ],
      "meta_points": [
        {
          "x": 5355,
          "y": 200
        }
      ],
      "metadata": {
        "origin": "Ethiopia Zeleke Baraso Filter"
      }
    }
  },
  {
    "id": "starter_origin_8",
    "name": "Ethiopia Bekele Guye Nat Esp",
    "folder": "Origin Classics",
    "tags": [
      "ethiopia",
      "natural",
      "espresso",
      "origin",
      "starter"
    ],
    "beanOrigin": "Ethiopia Bekele Guye Nat Esp",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Ethiopia Bekele Guye Nat Esp",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 212,
          "y": 837
        },
        {
          "x": 623,
          "y": 1544
        },
        {
          "x": 1470,
          "y": 2486
        },
        {
          "x": 4610,
          "y": 2400
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 4610,
          "y": 170
        }
      ],
      "meta_points": [
        {
          "x": 5266,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Ethiopia Bekele Guye Nat Esp"
      }
    }
  },
  {
    "id": "starter_origin_9",
    "name": "Ethiopia Bekele Guye Nat Fil",
    "folder": "Origin Classics",
    "tags": [
      "ethiopia",
      "natural",
      "filter",
      "origin",
      "starter"
    ],
    "beanOrigin": "Ethiopia Bekele Guye Nat Fil",
    "beanProcess": "Natural",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Ethiopia Bekele Guye Nat Fil",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 114,
          "y": 1062
        },
        {
          "x": 1203,
          "y": 1323
        },
        {
          "x": 1656,
          "y": 2326
        },
        {
          "x": 2515,
          "y": 2563
        },
        {
          "x": 3995,
          "y": 2395
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 205
        },
        {
          "x": 3995,
          "y": 172
        }
      ],
      "meta_points": [
        {
          "x": 4639,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Ethiopia Bekele Guye Nat Fil"
      }
    }
  },
  {
    "id": "starter_origin_10",
    "name": "Kenya Kimoini AA Espresso",
    "folder": "Origin Classics",
    "tags": [
      "kenya",
      "washed",
      "espresso",
      "origin",
      "starter"
    ],
    "beanOrigin": "Kenya Kimoini AA Espresso",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Kenya Kimoini AA Espresso",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 542,
          "y": 2852
        },
        {
          "x": 1498,
          "y": 1899
        },
        {
          "x": 3138,
          "y": 2523
        },
        {
          "x": 4949,
          "y": 2404
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 4949,
          "y": 163
        }
      ],
      "meta_points": [
        {
          "x": 5890,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Kenya Kimoini AA Espresso"
      }
    }
  },
  {
    "id": "starter_origin_11",
    "name": "Kenya Kimoini AA Filter",
    "folder": "Origin Classics",
    "tags": [
      "kenya",
      "washed",
      "filter",
      "origin",
      "starter"
    ],
    "beanOrigin": "Kenya Kimoini AA Filter",
    "beanProcess": "Washed",
    "batchGrams": 50,
    "notes": "Official IKAWA Home origin profile",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "profile": {
      "version": 1,
      "profile_name": "Kenya Kimoini AA Filter",
      "curve_points": [
        {
          "x": 0,
          "y": 500
        },
        {
          "x": 542,
          "y": 2852
        },
        {
          "x": 1498,
          "y": 1899
        },
        {
          "x": 2411,
          "y": 2437
        },
        {
          "x": 3866,
          "y": 2386
        }
      ],
      "annotations": [
        {
          "x": 0,
          "y": 197
        },
        {
          "x": 2137,
          "y": 192
        },
        {
          "x": 3866,
          "y": 163
        }
      ],
      "meta_points": [
        {
          "x": 4807,
          "y": 204
        }
      ],
      "metadata": {
        "origin": "Kenya Kimoini AA Filter"
      }
    }
  }
];
