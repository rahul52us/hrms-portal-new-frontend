'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useToast } from '@chakra-ui/react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { overlayManager } from '../services/overlayManager';
import { navigationHistory } from './RouteTracker';
import stores from '../store/stores';
import { getDefaultAuthenticatedRoute } from '../config/utils/roleAccess';

const ROOT_ROUTES = new Set(['/', '/login', '/dashboard', '/dashboard/hr', '/employee']);

/**
 * NativeMobileProvider
 *
 * Coordinates Android hardware/gesture back-button navigation:
 * 1. Dismisses open overlays, drawers, and modals first.
 * 2. Navigates back through nested routes instead of closing the app.
 * 3. Prompts "Press back again to exit" on root screens before exiting.
 */
export const NativeMobileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const lastBackPressRef = useRef<number>(0);
  const lastNavBackRef = useRef<number>(0);
  const currentPathRef = useRef<string>(pathname || '/');

  useEffect(() => {
    currentPathRef.current = (pathname || '/').replace(/\/+$/, '') || '/';
  }, [pathname]);

  useEffect(() => {
    const handleBackButton = async () => {
      // 1. Priority 1: Check and close any registered overlay
      if (overlayManager.hasOpenOverlays()) {
        const closed = overlayManager.closeTopOverlay();
        if (closed) return;
      }

      // 1b. Check LayoutStore drawers/dialogs
      if (stores.layout?.openMobileSideDrawer) {
        stores.layout.setOpenMobileSideDrawer(false);
        return;
      }
      if (stores.layout?.MobileSidebar) {
        stores.layout.MobileSidebarFun(false);
        return;
      }
      if (stores.layout?.headerSettingDrawer) {
        stores.layout.headerSettingDrawerFun(false);
        return;
      }
      if (stores.layout?.SearchDialog) {
        stores.layout.SearchDialogFun(false);
        return;
      }
      if (stores.layout?.openNotification) {
        stores.layout.setOpenNotification(false);
        return;
      }

      // 1c. Fallback: If an unregistered Chakra/Radix dialog is open, trigger Escape to close it
      if (typeof document !== 'undefined') {
        const openDialog = document.querySelector(
          '[role="dialog"][data-state="open"], .chakra-modal__content-container, [role="alertdialog"]'
        );
        if (openDialog) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          return;
        }
      }

      // 2. Priority 2: Nested page navigation
      const rawPath =
        (typeof window !== 'undefined' ? window.location.pathname : '') ||
        currentPathRef.current ||
        '/';
      const currentPath = rawPath.replace(/\/+$/, '') || '/';
      const currentSearch = typeof window !== 'undefined' ? window.location.search : '';

      const defaultHome = stores.auth?.user
        ? (getDefaultAuthenticatedRoute(stores.auth.user) || '/dashboard').replace(/\/+$/, '') || '/'
        : '/';
      const isRoot =
        (ROOT_ROUTES.has(currentPath) || currentPath === defaultHome) && !currentSearch;

      if (!isRoot) {
        const now = Date.now();
        if (now - lastNavBackRef.current < 250) {
          return;
        }
        lastNavBackRef.current = now;

        if (navigationHistory.length > 1) {
          const prevUrl = navigationHistory.popToPrevious();
          if (prevUrl) {
            router.push(prevUrl);
            return;
          }
        }

        if (typeof window !== 'undefined' && window.history.length > 1) {
          window.history.back();
          return;
        }

        router.push(defaultHome);
        return;
      }

      // 3. Priority 3: On Root screen -> Exit App with double-press protection
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        try {
          await App.exitApp();
        } catch {
          // ignore on non-native web
        }
      } else {
        lastBackPressRef.current = now;
        toast({
          title: 'Press back again to exit',
          status: 'info',
          duration: 2000,
          isClosable: false,
          position: 'bottom',
          variant: 'solid',
        });
      }
    };

    let backButtonHandle: { remove: () => Promise<void> } | null = null;
    let documentListenerAttached = false;

    const onDocumentBackButton = (e: Event) => {
      e?.preventDefault?.();
      handleBackButton();
    };

    const registerCapacitorBack = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          backButtonHandle = await App.addListener('backButton', () => {
            handleBackButton();
          });
          return;
        } catch (e) {
          console.warn('[NativeMobileProvider] App.addListener error:', e);
        }
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('backbutton', onDocumentBackButton);
        documentListenerAttached = true;
      }
    };

    registerCapacitorBack();

    return () => {
      if (backButtonHandle && typeof backButtonHandle.remove === 'function') {
        backButtonHandle.remove();
      }
      if (documentListenerAttached && typeof document !== 'undefined') {
        document.removeEventListener('backbutton', onDocumentBackButton);
      }
    };
  }, [router, toast]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlayManager.hasOpenOverlays()) {
        overlayManager.closeTopOverlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return <>{children}</>;
};

export default NativeMobileProvider;
