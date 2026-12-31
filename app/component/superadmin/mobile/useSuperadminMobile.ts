"use client";

import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import stores from "@/app/store/stores";

/**
 * Shared mobile-app viewport breakpoint matching DashboardLayout's sidebar boundary (xl = 1280px).
 * Below 1280px Super Admin and HR Admin receive the dedicated native APK mobile UI.
 * At 1280px+ the original desktop UI renders completely untouched.
 */
export const MOBILE_APP_MAX_WIDTH = "(max-width: 1279px)";

export function useIsMobileAppViewport() {
  const [isBelowXl, setIsBelowXl] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mq = window.matchMedia(MOBILE_APP_MAX_WIDTH);
    const update = () => setIsBelowXl(mq.matches);
    update();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }

    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return isBelowXl;
}

export function useIsSuperadminMobile() {
  const isMobileViewport = useIsMobileAppViewport();
  const role = String(stores.auth.role || stores.auth.user?.role || "")
    .trim()
    .toLowerCase();
  return isMobileViewport && role === "superadmin";
}

export function useIsHrAdminMobile() {
  const isMobileViewport = useIsMobileAppViewport();
  const role = String(stores.auth.role || stores.auth.user?.role || "")
    .trim()
    .toLowerCase();
  return isMobileViewport && role === "hradmin";
}

export function useIsNativeMobileApp() {
  const isMobileViewport = useIsMobileAppViewport();
  const role = String(stores.auth.role || stores.auth.user?.role || "")
    .trim()
    .toLowerCase();
  return isMobileViewport && (role === "superadmin" || role === "hradmin");
}

/**
 * Constant bottom dock clearance so scrollable screens and floating bars never collide with the dock.
 */
export const MOBILE_DOCK_HEIGHT = 76;
export const MOBILE_DOCK_CLEARANCE = "calc(96px + env(safe-area-inset-bottom, 0px))";
export const MOBILE_BAR_BOTTOM_OFFSET = "calc(80px + max(env(safe-area-inset-bottom, 0px), 10px))";
export const MOBILE_FAB_BOTTOM_OFFSET = "calc(88px + max(env(safe-area-inset-bottom, 0px), 10px))";

export function isSuperadminRole(user?: any) {
  return String(user?.role || "").trim().toLowerCase() === "superadmin";
}

export { observer };
