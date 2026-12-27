import { describe, expect, it } from "vitest";
import { createPlayheadDrag } from "@/views/timeline/playhead-drag";

function buildHarness(snapTime: (time: number, bypass: boolean) => number = (t) => t) {
  const container = document.createElement("div");
  const scrollContainer = document.createElement("div");
  const calls = {
    play: [] as boolean[],
    dragging: [] as boolean[],
    dragTime: [] as number[],
    seek: [] as number[],
    snap: [] as Array<{ time: number; bypass: boolean }>,
  };
  const drag = createPlayheadDrag({
    getContainerRect: () => container.getBoundingClientRect(),
    getScrollContainer: () => scrollContainer,
    getDuration: () => 60,
    getZoom: () => 50,
    getCurrentTime: () => 3,
    setIsPlaying: (v) => calls.play.push(v),
    setDraggingPlayhead: (v) => calls.dragging.push(v),
    setDragTime: (t) => calls.dragTime.push(t),
    seekTo: (t) => calls.seek.push(t),
    snapTime: (time, bypass) => {
      calls.snap.push({ time, bypass });
      return snapTime(time, bypass);
    },
  });
  return { drag, calls };
}

describe("createPlayheadDrag", () => {
  it("pauses playback and enters dragging state on pointerdown", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200 }));
    expect(calls.play).toEqual([false]);
    expect(calls.dragging).toEqual([true]);
    drag.dispose();
  });

  it("ignores non-primary pointers", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 2, pointerId: 1, clientX: 200 }));
    expect(calls.play).toEqual([]);
    expect(calls.dragging).toEqual([]);
  });

  it("seeks and leaves dragging state on pointerup", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 200 }));
    expect(calls.seek.length).toBe(1);
    expect(calls.dragging).toEqual([true, false]);
  });

  it("ignores another pointer's release while dragging", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200 }));
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 300 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientX: 300 }));
    expect(calls.seek).toEqual([]);
    expect(calls.dragging).toEqual([true]);
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 200 }));
    expect(calls.seek).toHaveLength(1);
  });

  it("cancels without seeking when the pointer is cancelled", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200 }));
    document.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1 }));
    expect(calls.seek).toEqual([]);
    expect(calls.dragging).toEqual([true, false]);
  });

  it("dispose ends an in-flight drag without seeking", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200 }));
    drag.dispose();
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 200 }));
    expect(calls.seek).toEqual([]);
  });
});

describe("createPlayheadDrag snapping", () => {
  const SENTINEL = 42;

  it("passes the moved time through snapTime before setDragTime", () => {
    const { drag, calls } = buildHarness(() => SENTINEL);
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 300 }));
    expect(calls.dragTime).toContain(SENTINEL);
    drag.dispose();
  });

  it("passes the released time through snapTime before seekTo", () => {
    const { drag, calls } = buildHarness(() => SENTINEL);
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 300 }));
    expect(calls.seek).toContain(SENTINEL);
  });

  it("passes bypass false to snapTime on a plain move", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 300 }));
    expect(calls.snap.some((c) => c.bypass === false)).toBe(true);
    expect(calls.snap.some((c) => c.bypass === true)).toBe(false);
    drag.dispose();
  });

  it("passes bypass true to snapTime when a modifier is held on move", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 300, metaKey: true }));
    expect(calls.snap.some((c) => c.bypass === true)).toBe(true);
    drag.dispose();
  });

  it("passes bypass true to snapTime when a modifier is held on pointerup", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 300, metaKey: true }));
    expect(calls.snap.some((c) => c.bypass === true)).toBe(true);
  });

  it("still routes the modifier-held release through snapTime's return, never the raw time", () => {
    const { drag, calls } = buildHarness(() => SENTINEL);
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 300, metaKey: true }));
    expect(calls.seek).toEqual([SENTINEL]);
  });

  it("calls snapTime with the (time, bypass) shape", () => {
    const { drag, calls } = buildHarness();
    drag.onPointerDown(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100 }));
    document.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 300 }));
    expect(calls.snap.length).toBeGreaterThan(0);
    for (const call of calls.snap) {
      expect(typeof call.time).toBe("number");
      expect(typeof call.bypass).toBe("boolean");
    }
  });
});
