import { useEffect } from "react";
import { flushSync } from "react-dom";
import { useAppStore } from "../store/appStore";

type VTDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

const applyTheme = (dark: boolean) => {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
};

export function useTheme() {
  const { isDark, toggleTheme } = useAppStore();

  useEffect(() => { applyTheme(isDark); }, [isDark]);

  /**
   * Flip morning ⇄ night. The new theme spreads out in a circle from the
   * click point (View Transitions); engines without it get a quick color
   * crossfade; reduced-motion users get an instant switch.
   */
  const switchTheme = (origin?: { x: number; y: number }) => {
    const flip = () => {
      flushSync(() => toggleTheme());
      applyTheme(useAppStore.getState().isDark);
    };
    const root = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { flip(); return; }

    const doc = document as VTDocument;
    if (!doc.startViewTransition) {
      root.classList.add("theme-fade");
      flip();
      window.setTimeout(() => root.classList.remove("theme-fade"), 400);
      return;
    }

    const x = origin?.x ?? innerWidth / 2;
    const y = origin?.y ?? innerHeight / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = doc.startViewTransition(flip);
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 560, easing: "cubic-bezier(0.32, 0.72, 0, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => { /* transition skipped */ });
  };

  return { isDark, toggleTheme, switchTheme };
}
