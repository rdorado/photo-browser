import { useEffect } from 'react';

interface ShortcutCallbacks {
  isLightboxOpen: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
}

export function useKeyboardShortcuts({
  isLightboxOpen,
  onSelectAll,
  onClearSelection,
}: ShortcutCallbacks): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isLightboxOpen) return;

      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditable) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        onSelectAll();
      } else if (event.key === 'Escape') {
        onClearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, onSelectAll, onClearSelection]);
}
