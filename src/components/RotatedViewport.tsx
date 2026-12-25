// 竖屏手机旋转视口 —— 仅将牌桌旋转 90° 横置展示
// 仅针对「竖屏 + 触屏 + 手机尺寸」（最小边 < 768）启用；
// PC（非触屏）与平板（最小边 ≥ 768）完全不受影响。
import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useDeviceStore } from '@/store/deviceStore';

// 实际可见区域尺寸：优先用 visualViewport（浏览器地址栏/工具栏显隐、
// 页面缩放时它才是真实可见尺寸；window.innerHeight 在部分移动浏览器
// 与 fixed 定位的布局视口不一致，会导致旋转容器尺寸/缩放比例异常）
function readSize(): { w: number; h: number } {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  if (vv && vv.width > 0 && vv.height > 0) return { w: vv.width, h: vv.height };
  return { w: window.innerWidth, h: window.innerHeight };
}

function computeViewport(table: boolean, frame: HTMLDivElement) {
  const size = readSize();
  const css = getComputedStyle(frame);
  const w = Math.max(1, size.w - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight));
  const h = Math.max(1, size.h - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom));
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const rotated = table && h > w && coarse && Math.min(w, h) < 768;
  return {
    coarse,
    rotated,
    availW: rotated ? h : w,
    availH: rotated ? w : h,
  };
}

export default function RotatedViewport({ children }: { children: React.ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const table = pathname === '/game';
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    const apply = () => {
      if (!frame.current) return;
      const size = computeViewport(table, frame.current);
      useDeviceStore.setState(size);
      document.body.classList.toggle('ddz-rotated', size.rotated);
    };
    apply();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    if (frame.current) observer?.observe(frame.current);
    const vv = window.visualViewport;
    const onResize = () => apply();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    // visualViewport 的 resize/scroll：工具栏显隐、捏合缩放时可见区域变化
    if (vv) {
      vv.addEventListener('resize', onResize);
      vv.addEventListener('scroll', onResize);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (vv) {
        vv.removeEventListener('resize', onResize);
        vv.removeEventListener('scroll', onResize);
      }
      document.body.classList.remove('ddz-rotated');
    };
  }, [pathname, table]);

  const rotated = useDeviceStore((s) => s.rotated);
  const availW = useDeviceStore((s) => s.availW);
  const availH = useDeviceStore((s) => s.availH);

  // Keep the router tree mounted when Safari switches orientation.
  return (
    <div ref={frame} className={table ? 'ddz-viewport' : undefined}>
      <div className={rotated ? 'ddz-rotate-root' : undefined}
        style={rotated ? { width: availW, height: availH } : undefined}>
        {children}
      </div>
    </div>
  );
}
