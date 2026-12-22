"use client";

import { useBreakpointValue } from "@chakra-ui/react";
import React from "react";

/**
 * Shared mobile bottom-sheet configuration for native APK-like Add, Edit, and View dialogs.
 * On mobile (< md), drawers slide up from the bottom edge and expand to 100% viewport height
 * (full-screen), with safe-area padding and smooth inner scrolling.
 */
export function useMobileBottomSheet() {
  const isMobile = Boolean(useBreakpointValue({ base: true, md: false }));

  return {
    isMobile,
    drawerPlacement: (isMobile ? "bottom" : "right") as "bottom" | "right",
    drawerContentProps: isMobile
      ? {
          borderTopRadius: "0px",
          borderBottomRadius: "0px",
          borderRadius: "0px",
          h: "100dvh",
          minH: "100dvh",
          maxH: "100dvh",
          w: "100%",
          maxW: "100%",
          m: 0,
          pt: "env(safe-area-inset-top, 0px)",
          display: "flex",
          flexDirection: "column" as const,
          overflow: "hidden",
          sx: {
            height: "100dvh",
            minHeight: "100vh",
            maxHeight: "100dvh",
            borderRadius: "0px",
          },
        }
      : {},
    sheetFooterProps: isMobile
      ? {
          pb: "max(env(safe-area-inset-bottom, 0px), 16px)",
          pt: 3,
          flexShrink: 0,
        }
      : {},
    sheetBodyProps: {
      flex: "1 1 auto",
      minH: 0,
      overflowY: "auto" as const,
      sx: {
        WebkitOverflowScrolling: "touch",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      },
    },
    modalSheetClass: "apk-bottom-sheet",
  };
}

/**
 * Kept as a no-op so full-screen (100dvh) mobile sheets stay clean without a floating drag bar.
 */
export const MobileSheetHandle: React.FC<{ mt?: number | string; mb?: number | string }> = () => null;
