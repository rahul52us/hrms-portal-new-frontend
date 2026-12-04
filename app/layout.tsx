"use client";

import { observer } from "mobx-react-lite";
import { ChakraProvider, ColorModeScript, ThemeProvider, useColorMode } from "@chakra-ui/react";
import {
  buildAppTheme,
  lato,
  resolveModuleColorEntry,
  shouldUseCompanyDashboardBranding,
} from "./theme/theme";
import "./globals.css";
import MainLayout from "./layouts/mainLayout/MainLayout";
import AuthenticationLayout from "./layouts/authenticationLayout/AuthenticationLayout";
import DashboardLayout from "./layouts/dashboardLayout/DashboardLayout";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import stores from "./store/stores";
import Notification from "./component/common/Notification/Notification";
import { Montserrat } from "next/font/google";
import { getMetadataForPath, PageMetadata } from "./metadata";
import EmotionRegistry from "./theme/EmotionRegistry";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const RootLayout = observer(({ children }: { children: React.ReactNode }) => {
  const {
    companyStore: { getCompanyDetails },
    auth: { user, company },
    themeStore: { themeConfig },
  } = stores;
  const pathname = usePathname();
  const [metadata, setMetadata] = useState<PageMetadata>({
    title: "HRMS Portal",
    description:
      "HRMS Portal",
  });

  useEffect(() => {
    if (user && company) {
      getCompanyDetails();
    }
  }, [company, getCompanyDetails, user]);

  useEffect(() => {
    if (pathname) {
      const pageMetadata = getMetadataForPath(pathname);
      setMetadata(pageMetadata);
      if (typeof window !== "undefined") {
        document.title = pageMetadata.title;
      }
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // // // console.log('RootLayout hydrated, body classes:', document.body.className);
    }
  }, []);

  const getLayout = () => {
    if (
      pathname === "/login" ||
      pathname === "/register" ||
      pathname === "/forgot-password" ||
      pathname?.startsWith("/reset-password")
    ) {
      return AuthenticationLayout;
    } else if (pathname?.startsWith("/dashboard") || pathname?.startsWith("/employee")) {
      return DashboardLayout;
    }
    return MainLayout;
  };

  const LayoutComponent = getLayout();
  const isDashboardPath = pathname?.startsWith("/dashboard") || pathname?.startsWith("/employee");
  const isLearnerThemeEnabled = !isDashboardPath;
  const isDashboardThemeEnabled = isDashboardPath && shouldUseCompanyDashboardBranding(user);
  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
  const themeConfigSnapshot = isLearnerThemeEnabled
    ? "{}"
    : JSON.stringify(themeConfig || {});

  const isCreatedByAdmin = Boolean(user?.createdBy);
  const activeLearnerPrimaryColor = isCreatedByAdmin ? user?.companyDetails?.primaryThemeColor : undefined;
  const moduleEntry = useMemo(
    () =>
      isDashboardPath && isSuperadmin
        ? resolveModuleColorEntry(pathname, themeConfig?.sidebarColors)
        : null,
    [isDashboardPath, isSuperadmin, pathname, themeConfig?.sidebarColors]
  );

  const activeTheme = useMemo(
    () =>
      buildAppTheme({
        enableLearnerBranding: isLearnerThemeEnabled,
        enableDashboardBranding: isDashboardThemeEnabled,
        enableModuleBranding: Boolean(moduleEntry?.color),
        learnerPrimaryColor: activeLearnerPrimaryColor,
        dashboardPrimaryColor: user?.companyDetails?.primaryThemeColor,
        modulePrimaryColor: moduleEntry?.color?.light,
        themeConfig: isLearnerThemeEnabled ? {} : JSON.parse(themeConfigSnapshot),
      }),
    [
      isLearnerThemeEnabled,
      isDashboardThemeEnabled,
      moduleEntry,
      themeConfigSnapshot,
      activeLearnerPrimaryColor,
      user?.companyDetails?.primaryThemeColor,
    ]
  );

  return (
    <html lang="en">
      <head>
        <title>{metadata.title}</title>
        <meta name="description" content={metadata.description} />
        <meta
          property="og:image"
          content="https://www.Dentalhealth.com/images/logo.png"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta charSet="UTF-8" />
        <ColorModeScript initialColorMode="light" />
      </head>
      <body className={`${lato.className} ${montserrat.className}`}>
        <EmotionRegistry>
        <ChakraProvider theme={activeTheme}>
          <ModuleThemeBridge
            isDashboardPath={Boolean(isDashboardPath)}
            isSuperadmin={isSuperadmin}
            moduleEntry={moduleEntry}
            themeConfigSnapshot={themeConfigSnapshot}
          >
            <Notification />
            <Suspense fallback={null}>
              <LayoutComponent>{children}</LayoutComponent>
            </Suspense>
          </ModuleThemeBridge>
        </ChakraProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
});

const ModuleThemeBridge = ({
  isDashboardPath,
  isSuperadmin,
  moduleEntry,
  themeConfigSnapshot,
  children,
}: {
  isDashboardPath: boolean;
  isSuperadmin: boolean;
  moduleEntry: { name: string; color: { light: string; dark: string } } | null;
  themeConfigSnapshot: string;
  children: React.ReactNode;
}) => {
  const { colorMode } = useColorMode();
  const activeHex = moduleEntry
    ? colorMode === "dark"
      ? moduleEntry.color.dark || moduleEntry.color.light
      : moduleEntry.color.light || moduleEntry.color.dark
    : undefined;

  const moduleTheme = useMemo(() => {
    if (!isDashboardPath || !isSuperadmin || !activeHex) return null;
    return buildAppTheme({
      enableModuleBranding: true,
      modulePrimaryColor: activeHex,
      themeConfig: JSON.parse(themeConfigSnapshot || "{}"),
    });
  }, [activeHex, isDashboardPath, isSuperadmin, themeConfigSnapshot]);

  if (!moduleTheme) {
    return <>{children}</>;
  }

  return <ThemeProvider theme={moduleTheme}>{children}</ThemeProvider>;
};

export default RootLayout;
