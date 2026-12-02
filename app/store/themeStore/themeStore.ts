import { action, makeObservable, observable } from "mobx";
import _ from "lodash";

type SidebarModuleColor = {
  light: string;
  dark: string;
};

const createDefaultThemeConfig = () => ({
  fonts: {
    size: {
      xs: "0.8rem",
      sm: "1rem",
      md: "1.5rem",
      lg: "1.8rem",
      xl: "2rem",
      "2xl": "2.5rem",
      "3xl": "3rem",
      "4xl": "3.5rem",
    },
  },
  colors: {
    brand: {
      50: "#f7fafc",
      100: "#edf2f7",
      200: "#e2e8f0",
      300: "#cbd5e0",
      400: "#a0aec0",
      500: "#718096",
      600: "#4a5568",
      700: "#2d3748",
      800: "#1a202c",
      900: "#171923",
    },
    light: {
      primary: {
        50: "#FFEBEE",
        100: "#FFCDD2",
        200: "#EF9A9A",
        300: "#E57373",
        400: "#EF5350",
        500: "#F44336",
        600: "#E53935",
        700: "#D32F2F",
        800: "#C62828",
        900: "#B71C1C",
      },
      secondary: "#ffffff",
    },
    dark: {
      primary: {
        50: "#FFEBEE",
        100: "#FFCDD2",
        200: "#EF9A9A",
        300: "#E57373",
        400: "#EF5350",
        500: "#F44336",
        600: "#E53935",
        700: "#D32F2F",
        800: "#C62828",
        900: "#B71C1C",
      },
      secondary: "#000000",
    },
    custom: {
      light: {
        primary: "#1E90FF",
        secondary: "#ffffff",
      },
      dark: {
        primary: "#1A202C",
        secondary: "#000000",
      },
    },
  },
  config: {
    initialColorMode: "light",
    useSystemColorMode: false,
  },
  sidebarColors: {} as Record<string, SidebarModuleColor>,
});

class ThemeStore {
  openThemeDrawer = {
    open: false,
  };

  backthemeConfig = createDefaultThemeConfig();

  themeConfig = createDefaultThemeConfig();

  constructor() {
    makeObservable(this, {
      themeConfig: observable,
      openThemeDrawer: observable,
      setOpenThemeDrawer: action,
      setThemeConfig: action,
      setSidebarColor: action,
      setSidebarColors: action,
      resetTheme: action,
    });

    if (typeof window !== "undefined") {
      // Ensure this only runs on the client-side
      const storedThemeConfig = localStorage.getItem(
        process.env.NEXT_PUBLIC_THEME_STORE || "theme_config"
      );
      if (storedThemeConfig) {
        try {
          const parsedConfig = JSON.parse(storedThemeConfig);
          // Ensure sidebarColors exists even if loading old config
          if (!parsedConfig.sidebarColors || typeof parsedConfig.sidebarColors !== "object") {
            parsedConfig.sidebarColors = {};
          }
          this.themeConfig = parsedConfig;
        } catch ({ }) {
          this.resetTheme();
        }
      }
    }
  }

  private persistThemeConfig = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        process.env.NEXT_PUBLIC_THEME_STORE || "theme_config",
        JSON.stringify(this.themeConfig)
      );
    }
  };

  setSidebarColor = (name: string, color: SidebarModuleColor | null) => {
    const nextColors = { ...(this.themeConfig.sidebarColors || {}) };
    if (color) {
      nextColors[name] = { light: color.light, dark: color.dark };
    } else {
      delete nextColors[name];
    }
    this.themeConfig = {
      ...this.themeConfig,
      sidebarColors: nextColors,
    };
    this.persistThemeConfig();
  };

  setSidebarColors = (colors: Record<string, SidebarModuleColor>) => {
    this.themeConfig = {
      ...this.themeConfig,
      sidebarColors: { ...(colors || {}) },
    };
    this.persistThemeConfig();
  };

  setThemeConfig = (key: string, value: any) => {
    if (key === "sidebarColors") {
      this.setSidebarColors(value || {});
      return;
    }
    if (key.startsWith("sidebarColors.")) {
      const moduleName = key.slice("sidebarColors.".length);
      this.setSidebarColor(moduleName, value || null);
      return;
    }
    _.set(this.themeConfig, key, value);
    this.themeConfig = { ...this.themeConfig };
    this.persistThemeConfig();
  };

  setOpenThemeDrawer = () => {
    this.openThemeDrawer.open = !this.openThemeDrawer.open;
  };

  resetTheme = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(process.env.NEXT_PUBLIC_THEME_STORE || "theme_config");
    }
    this.themeConfig = createDefaultThemeConfig();
  };
}

export const themeStore = new ThemeStore();
