export interface MobileThemeTokens {
  themeKey: string;
  fontFamily: string;
  primary50: string;
  primary100: string;
  primary500: string;
  primary600: string;
  primary700: string;
  surface50: string;
  surface100: string;
  surface200: string;
  surface950: string;
}

const THEME_PALETTES: Record<
  string,
  Pick<
    MobileThemeTokens,
    "primary50" | "primary100" | "primary500" | "primary600" | "primary700"
  >
> = {
  blue: {
    primary50: "#EEFBF0",
    primary100: "#D7F5DC",
    primary500: "#22C55E",
    primary600: "#16A34A",
    primary700: "#15803D",
  },
  emerald: {
    primary50: "#ECFDF5",
    primary100: "#D1FAE5",
    primary500: "#10B981",
    primary600: "#059669",
    primary700: "#047857",
  },
  violet: {
    primary50: "#F5F3FF",
    primary100: "#EDE9FE",
    primary500: "#8B5CF6",
    primary600: "#7C3AED",
    primary700: "#6D28D9",
  },
  rose: {
    primary50: "#FFF1F2",
    primary100: "#FFE4E6",
    primary500: "#F43F5E",
    primary600: "#E11D48",
    primary700: "#BE123C",
  },
  amber: {
    primary50: "#FFFBEB",
    primary100: "#FEF3C7",
    primary500: "#F59E0B",
    primary600: "#D97706",
    primary700: "#B45309",
  },
};

const FONT_MAP: Record<string, string> = {
  cairo: "Cairo",
  tajawal: "Tajawal",
  almarai: "Almarai",
  readex: "Readex Pro",
  ibm: "IBM Plex Sans Arabic",
  changa: "Changa",
  amiri: "Amiri",
  messiri: "El Messiri",
  ruqaa: "Aref Ruqaa",
  lalezar: "Lalezar",
  inter: "Inter",
};

export function resolveMobileTheme(setting?: {
  dashboardTheme?: string | null;
  dashboardFont?: string | null;
  dashboardCustomColor?: string | null;
} | null): MobileThemeTokens {
  const themeKey = setting?.dashboardTheme || "blue";
  const fontKey = setting?.dashboardFont || "cairo";
  const customHex = setting?.dashboardCustomColor;

  const basePalette =
    themeKey === "custom" && customHex && /^#[0-9A-Fa-f]{6}$/.test(customHex)
      ? {
          primary50: `${customHex}1A`,
          primary100: `${customHex}33`,
          primary500: customHex,
          primary600: customHex,
          primary700: customHex,
        }
      : THEME_PALETTES[themeKey] || THEME_PALETTES.blue;

  return {
    themeKey,
    fontFamily: FONT_MAP[fontKey] || "Cairo",
    ...basePalette,
    surface50: "#F9FAFB",
    surface100: "#F3F4F6",
    surface200: "#E5E7EB",
    surface950: "#111827",
  };
}
