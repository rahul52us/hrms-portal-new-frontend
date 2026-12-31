"use client";

import { observer } from "mobx-react-lite";
import { ChakraProvider, ColorModeScript } from "@chakra-ui/react";
import {
  buildAppTheme,
  lato,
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
import NativeMobileProvider from "./providers/NativeMobileProvider";
import RouteTracker from "./providers/RouteTracker";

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

  const normalizedPathname = (pathname || "/").replace(/\/+$/, "") || "/";
  const isAuthRoute =
    normalizedPathname === "/login" ||
    normalizedPathname === "/register" ||
    normalizedPathname === "/forgot-password" ||
    normalizedPathname === "/set-password" ||
    normalizedPathname.startsWith("/reset-password");
  const isRootRoute = normalizedPathname === "/";
  const isDashboardPath =
    normalizedPathname.startsWith("/dashboard") ||
    normalizedPathname.startsWith("/employee");

  const getLayout = () => {
    if (isAuthRoute || (isRootRoute && !user)) {
      return AuthenticationLayout;
    } else if (isDashboardPath) {
      return DashboardLayout;
    }
    if (isRootRoute) {
      return AuthenticationLayout;
    }
    return MainLayout;
  };

  const LayoutComponent = getLayout();
  const isLearnerThemeEnabled = !isDashboardPath;
  const isDashboardThemeEnabled = isDashboardPath && shouldUseCompanyDashboardBranding(user);
  const themeConfigSnapshot = isLearnerThemeEnabled
    ? "{}"
    : JSON.stringify(themeConfig || {});
  const isCreatedByAdmin = Boolean(user?.createdBy);
  const activeLearnerPrimaryColor = isCreatedByAdmin ? user?.companyDetails?.primaryThemeColor : undefined;
  const customPrimaryColor = String(themeConfig?.colors?.custom?.light?.primary || "").trim();
  const hasExplicitCustomColor = Boolean(customPrimaryColor) && customPrimaryColor.toUpperCase() !== "#1E90FF";
  const applyCustomGlobalTheme =
    isDashboardPath && Boolean(customPrimaryColor) && (!isDashboardThemeEnabled || hasExplicitCustomColor);

  const activeTheme = useMemo(
    () =>
      buildAppTheme({
        enableLearnerBranding: isLearnerThemeEnabled,
        enableDashboardBranding: isDashboardThemeEnabled,
        enableCustomThemeBranding: applyCustomGlobalTheme,
        learnerPrimaryColor: activeLearnerPrimaryColor,
        dashboardPrimaryColor: user?.companyDetails?.primaryThemeColor,
        customPrimaryColor,
        themeConfig: isLearnerThemeEnabled ? {} : JSON.parse(themeConfigSnapshot),
      }),
    [
      isLearnerThemeEnabled,
      isDashboardThemeEnabled,
      applyCustomGlobalTheme,
      customPrimaryColor,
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
        <meta property="og:image" content="/images/hrms-icon.png" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#0D1436" />
        <meta charSet="UTF-8" />
        <ColorModeScript initialColorMode="light" />
      </head>
      <body className={`${lato.className} ${montserrat.className}`}>
        <EmotionRegistry>
        <ChakraProvider theme={activeTheme}>
          <NativeMobileProvider>
            <Suspense fallback={null}>
              <RouteTracker />
            </Suspense>
            <Notification />
            <Suspense fallback={null}>
              <LayoutComponent>{children}</LayoutComponent>
            </Suspense>
          </NativeMobileProvider>
        </ChakraProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
});

export default RootLayout;
