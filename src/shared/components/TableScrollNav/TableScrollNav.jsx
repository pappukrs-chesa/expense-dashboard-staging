import React, { useState, useEffect, useCallback, useRef } from "react";
import styled from "styled-components";

const NavContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 900;
  pointer-events: none;
`;

const NavPill = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12), 0 1px 4px rgba(0, 0, 0, 0.08);
  pointer-events: auto;
  transition: opacity 0.25s ease;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};

  @media (prefers-color-scheme: dark) {
    background: rgba(50, 50, 50, 0.85);
    border-color: rgba(255, 255, 255, 0.12);
  }
`;

const ArrowBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: ${({ disabled }) => (disabled ? "#e5e7eb" : "#4caf50")};
  color: ${({ disabled }) => (disabled ? "#9ca3af" : "#fff")};
  cursor: ${({ disabled }) => (disabled ? "default" : "pointer")};
  font-size: 14px;
  font-weight: 700;
  transition: all 0.2s;
  flex-shrink: 0;
  padding: 0;
  line-height: 1;

  &:hover:not(:disabled) {
    background: #43a047;
    transform: scale(1.1);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }
`;

const SliderTrack = styled.div`
  position: relative;
  width: 140px;
  height: 6px;
  background: #e5e7eb;
  border-radius: 3px;
  cursor: pointer;

  @media (min-width: 768px) {
    width: 200px;
  }
`;

const SliderFill = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: linear-gradient(90deg, #4caf50, #66bb6a);
  border-radius: 3px;
  transition: width 0.05s linear;
  pointer-events: none;
`;

const SliderThumb = styled.div`
  position: absolute;
  top: 50%;
  width: 18px;
  height: 18px;
  background: #fff;
  border: 2px solid #4caf50;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  cursor: grab;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  transition: box-shadow 0.2s, transform 0.15s;

  &:hover {
    box-shadow: 0 2px 8px rgba(76, 175, 80, 0.35);
    transform: translate(-50%, -50%) scale(1.15);
  }

  &:active {
    cursor: grabbing;
    box-shadow: 0 2px 12px rgba(76, 175, 80, 0.4);
  }
`;

const PercentLabel = styled.span`
  font-size: 10px;
  font-weight: 600;
  color: #6b7280;
  min-width: 28px;
  text-align: center;
  user-select: none;
`;

const TableScrollNav = ({ scrollRef }) => {
  const [scrollPercent, setScrollPercent] = useState(0);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef(null);
  const rafRef = useRef(null);

  const getScrollData = useCallback(() => {
    const el = scrollRef?.current;
    if (!el) return { scrollLeft: 0, maxScroll: 0, overflows: false };
    const maxScroll = el.scrollWidth - el.clientWidth;
    return {
      scrollLeft: el.scrollLeft,
      maxScroll,
      overflows: maxScroll > 5,
    };
  }, [scrollRef]);

  const updateFromScroll = useCallback(() => {
    const { scrollLeft, maxScroll, overflows } = getScrollData();
    setIsOverflowing(overflows);
    if (maxScroll > 0) {
      setScrollPercent((scrollLeft / maxScroll) * 100);
    }
  }, [getScrollData]);

  // Listen to scroll events on the container
  useEffect(() => {
    const el = scrollRef?.current;
    if (!el) return;

    const onScroll = () => {
      if (!isDragging) updateFromScroll();
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    updateFromScroll();

    // Watch for resize / content changes
    const observer = new ResizeObserver(() => updateFromScroll());
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);

    return () => {
      el.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [scrollRef, isDragging, updateFromScroll]);

  const scrollToPercent = useCallback(
    (percent) => {
      const el = scrollRef?.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      el.scrollLeft = (percent / 100) * maxScroll;
    },
    [scrollRef]
  );

  const handleArrowClick = (direction) => {
    const el = scrollRef?.current;
    if (!el) return;
    const step = el.clientWidth * 0.4;
    el.scrollBy({ left: direction === "right" ? step : -step, behavior: "smooth" });
  };

  // Drag logic on the custom slider
  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    updateSliderFromPointer(e);

    const onMove = (ev) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateSliderFromPointer(ev));
    };
    const onUp = () => {
      setIsDragging(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const updateSliderFromPointer = (e) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.min(100, Math.max(0, (x / rect.width) * 100));
    setScrollPercent(pct);
    scrollToPercent(pct);
  };

  if (!isOverflowing) return null;

  const atStart = scrollPercent <= 1;
  const atEnd = scrollPercent >= 99;

  return (
    <NavContainer>
      <NavPill $visible={isOverflowing}>
        <ArrowBtn
          onClick={() => handleArrowClick("left")}
          disabled={atStart}
          title="Scroll left"
        >
          &#8249;
        </ArrowBtn>

        <SliderTrack ref={trackRef} onPointerDown={handlePointerDown}>
          <SliderFill style={{ width: `${scrollPercent}%` }} />
          <SliderThumb style={{ left: `${scrollPercent}%` }} />
        </SliderTrack>

        <PercentLabel>{Math.round(scrollPercent)}%</PercentLabel>

        <ArrowBtn
          onClick={() => handleArrowClick("right")}
          disabled={atEnd}
          title="Scroll right"
        >
          &#8250;
        </ArrowBtn>
      </NavPill>
    </NavContainer>
  );
};

export default TableScrollNav;
