'use client';

import { useEffect, useRef } from 'react';
import { overlayManager } from '../services/overlayManager';

/**
 * Hook to automatically register/unregister an overlay (modal, drawer, dialog)
 * with the global OverlayManager for Android native back button support.
 */
export function useRegisterOverlay(
  isOpen: boolean,
  onClose: () => void,
  id?: string,
  priority: number = 0
) {
  const generatedId = useRef(id || `overlay_${Math.random().toString(36).substring(2, 9)}`);

  useEffect(() => {
    const overlayId = generatedId.current;
    if (isOpen) {
      overlayManager.register(overlayId, onClose, priority);
      return () => {
        overlayManager.unregister(overlayId);
      };
    } else {
      overlayManager.unregister(overlayId);
    }
  }, [isOpen, onClose, priority]);
}

export default useRegisterOverlay;
