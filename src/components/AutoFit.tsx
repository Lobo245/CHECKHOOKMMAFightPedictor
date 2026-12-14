import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

interface AutoFitContainerProps {
  children: React.ReactNode;
  baseFontPx?: number;
  minFontPx?: number;
  className?: string;
  contentClassName?: string;
  /** Optional dependency key to re-measure when dynamic data changes */
  fitKey?: string | number;
}

/**
 * Keeps its container width strictly fixed (no horizontal scrollbar).
 * Whenever child content exceeds the fixed container width, it automatically
 * reduces the base font size (which scales em-based children proportionally)
 * until the content fits cleanly inside the container.
 */
export const AutoFitContainer: React.FC<AutoFitContainerProps> = ({
  children,
  baseFontPx = 12,
  minFontPx = 5,
  className = '',
  contentClassName = '',
  fitKey,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const fitContent = useCallback(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    const available = wrapper.clientWidth;
    if (available <= 0) return;

    const measureOverflowWidth = (): number => {
      let maxW = content.scrollWidth;
      const firstChild = content.firstElementChild as HTMLElement | null;
      if (firstChild && firstChild.scrollWidth > maxW) {
        maxW = firstChild.scrollWidth;
      }
      return maxW;
    };

    content.style.fontSize = `${baseFontPx}px`;
    if (measureOverflowWidth() <= available + 1) {
      return;
    }

    let low = minFontPx;
    let high = baseFontPx;
    let best = minFontPx;

    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      content.style.fontSize = `${mid}px`;
      if (measureOverflowWidth() <= available + 1) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    const finalPx = Math.max(minFontPx, Math.floor(best * 20) / 20);
    content.style.fontSize = `${finalPx}px`;
  }, [baseFontPx, minFontPx]);

  useLayoutEffect(() => {
    fitContent();
  }, [fitContent, fitKey]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    let rafId: number | null = null;
    const scheduleFit = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        fitContent();
      });
    };

    let lastWidth = wrapper.clientWidth;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextWidth = Math.round(entry.contentRect.width);
        if (nextWidth !== lastWidth) {
          lastWidth = nextWidth;
          scheduleFit();
        }
      }
    });
    resizeObserver.observe(wrapper);

    // Watch DOM content updates without watching style attributes (avoids feedback loops)
    const mutationObserver = new MutationObserver(() => {
      scheduleFit();
    });
    mutationObserver.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => scheduleFit()).catch(() => {});
    }

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [fitContent]);

  return (
    <div ref={wrapperRef} className={`w-full min-w-0 overflow-hidden ${className}`}>
      <div
        ref={contentRef}
        className={`w-full min-w-0 ${contentClassName}`}
        style={{ fontSize: `${baseFontPx}px` }}
      >
        {children}
      </div>
    </div>
  );
};

interface AutoFitTextProps {
  children: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3' | 'div' | 'span' | 'p';
  className?: string;
  minFontPx?: number;
  singleLine?: boolean;
  fitKey?: string | number;
}

/**
 * Renders text at its natural CSS font size, and automatically reduces the font
 * size if any word/line overflows its fixed container width (scrollWidth > clientWidth).
 */
export const AutoFitText: React.FC<AutoFitTextProps> = ({
  children,
  as: Tag = 'div',
  className = '',
  minFontPx = 10,
  singleLine = false,
  fitKey,
}) => {
  const ref = useRef<HTMLElement>(null);

  const fitText = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    // Reset inline override so responsive CSS classes determine the natural max size
    el.style.fontSize = '';
    const available = el.clientWidth;
    if (available <= 0) return;

    const computedPx = parseFloat(window.getComputedStyle(el).fontSize);
    if (!Number.isFinite(computedPx) || computedPx <= minFontPx) return;

    if (el.scrollWidth <= available + 1) {
      return;
    }

    let low = minFontPx;
    let high = computedPx;
    let best = minFontPx;

    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2;
      el.style.fontSize = `${mid}px`;
      if (el.scrollWidth <= el.clientWidth + 1) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    el.style.fontSize = `${Math.max(minFontPx, Math.floor(best * 10) / 10)}px`;
  }, [minFontPx]);

  useLayoutEffect(() => {
    fitText();
  }, [fitText, children, fitKey]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let rafId: number | null = null;
    let lastWidth = el.clientWidth;

    const scheduleFit = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        fitText();
      });
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextWidth = Math.round(entry.contentRect.width);
        if (nextWidth !== lastWidth) {
          lastWidth = nextWidth;
          scheduleFit();
        }
      }
    });
    resizeObserver.observe(el);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => scheduleFit()).catch(() => {});
    }

    return () => {
      resizeObserver.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [fitText]);

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={`w-full min-w-0 max-w-full ${singleLine ? 'whitespace-nowrap' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
};
