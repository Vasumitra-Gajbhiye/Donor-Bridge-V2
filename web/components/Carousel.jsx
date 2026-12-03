"use client";

// Carousel.jsx: cards stand around a ring that turns in 2.5D.
// Drag, scroll, use the arrow keys, or click a card to turn to it. Clicking the front card "picks" it.
//
// Props:
//   items       the things to show, one card each
//   spinIn      true: when the items change, the cards swing into place
//   renderCard  function (item, index) -> what goes on the card
//   cardSize    function (carouselWidth) -> { width, height }
//   onFocus     called with (index, item) when a new card turns to the front
//   onPick      called with (index, item) when the front card is clicked (or Enter is pressed)
//   emptyText   shown when there are no items
//   controls    optional ref; the carousel puts { turn(direction) } on it for outside buttons
//
// React draws the cards. Where each card stands is worked out on every animation frame
// and written straight into its style, so React does not redraw sixty times a second.

import { useEffect, useRef } from "react";
import { Spring, addTicker, clamp, reduceMotion } from "@/lib/motion";

export default function Carousel({ id, className, label, items, spinIn, renderCard, cardSize, onFocus, onPick, emptyText, controls }) {
  const rootRef = useRef(null);
  const cardRefs = useRef([]);
  // Everything the animation needs between frames, kept out of React state on purpose.
  const motionRef = useRef(null);
  if (motionRef.current === null) {
    motionRef.current = { position: new Spring(0, 170, 17), focused: -1, dirty: true, count: 0 };
  }
  // The newest props, for the event handlers and the animation loop to read.
  const propsRef = useRef({});
  useEffect(() => {
    propsRef.current = { items: items, cardSize: cardSize, onFocus: onFocus, onPick: onPick };
    motionRef.current.dirty = true;
  });

  // ---------- helpers that turn the ring ----------
  function loops() {
    return motionRef.current.count >= 6;
  }
  function stepAngle() {
    return (Math.PI * 2) / Math.max(motionRef.current.count, 12);
  }
  function currentCardSize() {
    return propsRef.current.cardSize(rootRef.current.clientWidth);
  }
  function radius() {
    return (currentCardSize().width / 2 / Math.tan(stepAngle() / 2)) * 1.04;
  }
  function pixelsPerItem() {
    return Math.max(60, radius() * Math.sin(stepAngle()));
  }
  function limit(position) {
    if (loops()) {
      return position;
    }
    return clamp(position, 0, Math.max(0, motionRef.current.count - 1));
  }
  function turn(direction) {
    const position = motionRef.current.position;
    position.target = limit(Math.round(position.target) + direction);
    motionRef.current.dirty = true;
  }
  function goTo(index) {
    const motion = motionRef.current;
    const count = motion.count;
    if (count === 0) {
      return;
    }
    if (loops()) {
      // Turn the short way round.
      const current = Math.round(motion.position.target);
      let difference = (((index - current) % count) + count) % count;
      if (difference > count / 2) {
        difference = difference - count;
      }
      motion.position.target = current + difference;
    } else {
      motion.position.target = limit(index);
    }
    motion.dirty = true;
  }
  function pick(index) {
    const latest = propsRef.current;
    if (latest.onPick) {
      latest.onPick(index, latest.items[index]);
    }
  }

  // Let outside buttons (like the home page's arrows) turn the ring.
  useEffect(() => {
    if (controls) {
      controls.current = { turn: turn };
    }
  });

  // New items: start again from the nearest card, swinging in if asked.
  useEffect(() => {
    const motion = motionRef.current;
    motion.count = items.length;
    let start = limit(Math.min(Math.round(motion.position.target), Math.max(0, items.length - 1)));
    if (!loops()) {
      start = clamp(start, 0, Math.max(0, items.length - 1));
    }
    motion.position.target = start;
    if (spinIn && !reduceMotion()) {
      motion.position.value = start - 2.2;
    } else {
      motion.position.value = start;
    }
    motion.position.velocity = 0;
    motion.focused = -1;
    motion.dirty = true;
    // spinIn is read only when the items change, on purpose.
  }, [items]);

  // ---------- the animation: stand each card in its place ----------
  useEffect(() => {
    function layout() {
      const motion = motionRef.current;
      const count = motion.count;
      if (count === 0) {
        return;
      }
      const size = currentCardSize();
      const step = stepAngle();
      const ringRadius = radius();
      const isLoop = loops();
      for (let i = 0; i < count; i++) {
        const card = cardRefs.current[i];
        if (!card) {
          continue;
        }
        let offset = i - motion.position.value;
        if (isLoop) {
          offset = ((offset % count) + count) % count;
          if (offset > count / 2) {
            offset = offset - count;
          }
        }
        const theta = offset * step;
        const x = Math.sin(theta) * ringRadius;
        const z = (Math.cos(theta) - 1) * ringRadius;
        const facing = Math.cos(theta);
        let opacity;
        if (isLoop) {
          opacity = 0.1 + 0.9 * Math.pow((facing + 1) / 2, 2.4);
        } else {
          opacity = clamp(1 - Math.abs(offset) * 0.24, 0, 1);
        }
        card.style.width = size.width + "px";
        card.style.height = size.height + "px";
        card.style.transform = "translate3d(" + (x - size.width / 2) + "px," + -size.height / 2 + "px," + z + "px) rotateY(" + theta + "rad)";
        card.style.opacity = opacity.toFixed(3);
        card.style.visibility = opacity < 0.02 || facing < -0.05 ? "hidden" : "visible";
        card.style.zIndex = String(Math.round(1000 + z));
        card.style.setProperty("--sheen", (offset * -70).toFixed(1) + "%");
        card.classList.toggle("front", Math.abs(offset) < 0.5);
      }
      let nearest = Math.round(motion.position.value);
      if (isLoop) {
        nearest = ((nearest % count) + count) % count;
      } else {
        nearest = clamp(nearest, 0, count - 1);
      }
      if (nearest !== motion.focused) {
        motion.focused = nearest;
        const latest = propsRef.current;
        if (latest.onFocus) {
          latest.onFocus(nearest, latest.items[nearest]);
        }
      }
    }

    const removeTicker = addTicker((dt) => {
      const motion = motionRef.current;
      const moving = motion.position.step(dt);
      if (!moving && !motion.dirty) {
        return;
      }
      motion.dirty = false;
      layout();
    });
    const resizeObserver = new ResizeObserver(() => {
      motionRef.current.dirty = true;
    });
    resizeObserver.observe(rootRef.current);
    return () => {
      removeTicker();
      resizeObserver.disconnect();
    };
  }, []);

  // ---------- dragging, scrolling and keys ----------
  const dragRef = useRef(null);

  function onPointerDown(event) {
    if (event.button !== 0 || motionRef.current.count === 0) {
      return;
    }
    const card = event.target.closest(".card3d");
    dragRef.current = {
      startX: event.clientX,
      startPosition: motionRef.current.position.value,
      lastX: event.clientX,
      lastTime: performance.now(),
      speed: 0,
      moved: false,
      cardIndex: card ? Number(card.dataset.index) : -1
    };
  }

  useEffect(() => {
    const root = rootRef.current;

    function onPointerMove(event) {
      const drag = dragRef.current;
      if (!drag) {
        return;
      }
      const dx = event.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        root.classList.add("dragging");
      }
      if (!drag.moved) {
        return;
      }
      const now = performance.now();
      const seconds = Math.max(0.008, (now - drag.lastTime) / 1000);
      const newSpeed = -(event.clientX - drag.lastX) / pixelsPerItem() / seconds;
      drag.speed = drag.speed * 0.6 + newSpeed * 0.4;
      drag.lastX = event.clientX;
      drag.lastTime = now;
      const position = motionRef.current.position;
      position.value = drag.startPosition - dx / pixelsPerItem();
      position.target = position.value;
      position.velocity = 0;
      motionRef.current.dirty = true;
    }

    function onPointerUp() {
      const drag = dragRef.current;
      if (!drag) {
        return;
      }
      const motion = motionRef.current;
      if (drag.moved) {
        // Let it coast, then spring onto the nearest card.
        motion.position.velocity = drag.speed;
        motion.position.target = limit(Math.round(motion.position.value + drag.speed * 0.22));
      } else if (drag.cardIndex >= 0) {
        if (drag.cardIndex === motion.focused) {
          pick(drag.cardIndex);
        } else {
          goTo(drag.cardIndex);
        }
      }
      root.classList.remove("dragging");
      dragRef.current = null;
    }

    // Scrolling turns one card at a time. (Added by hand so it can stop the page scrolling.)
    let wheelTotal = 0;
    let wheelLock = 0;
    function onWheel(event) {
      if (motionRef.current.count < 2) {
        return;
      }
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      event.preventDefault();
      wheelTotal = wheelTotal + (sideways ? event.deltaX : event.deltaY);
      const now = performance.now();
      if (Math.abs(wheelTotal) > 28 && now > wheelLock) {
        turn(wheelTotal > 0 ? 1 : -1);
        wheelTotal = 0;
        wheelLock = now + 140;
      }
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      root.removeEventListener("wheel", onWheel);
    };
  }, []);

  function onKeyDown(event) {
    if (event.key === "ArrowRight") {
      turn(1);
      event.preventDefault();
    }
    if (event.key === "ArrowLeft") {
      turn(-1);
      event.preventDefault();
    }
    if (event.key === "Enter" && motionRef.current.focused >= 0) {
      pick(motionRef.current.focused);
    }
  }

  // Forget refs to cards that are gone.
  cardRefs.current.length = items.length;

  return (
    <div
      className={"carousel " + (className || "")}
      id={id}
      ref={rootRef}
      tabIndex={0}
      aria-label={label}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <div className="carousel-floor">
        {items.map((item, index) => (
          <div
            key={index}
            className="card3d"
            data-index={index}
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
          >
            <div className="card3d-face">{renderCard(item, index)}</div>
          </div>
        ))}
      </div>
      <div className="carousel-empty micro" hidden={items.length > 0}>
        {emptyText || "Nothing here"}
      </div>
    </div>
  );
}
