// tooltip.js: the small glass box that follows the pointer.
// The box itself (<div id="tip">) lives in components/Shell.jsx; these two functions fill and move it.

import { clamp } from "@/lib/motion";

export function showTip(x, y, lines) {
  const tip = document.getElementById("tip");
  if (!tip) {
    return;
  }
  tip.textContent = "";
  for (let index = 0; index < lines.length; index++) {
    const span = document.createElement("span");
    span.className = index === 0 ? "micro on" : "micro";
    span.textContent = lines[index];
    tip.appendChild(span);
  }
  const left = clamp(x + 16, 8, window.innerWidth - tip.offsetWidth - 8);
  const top = clamp(y + 16, 8, window.innerHeight - tip.offsetHeight - 8);
  tip.style.left = left + "px";
  tip.style.top = top + "px";
  tip.classList.add("show");
}

export function hideTip() {
  const tip = document.getElementById("tip");
  if (tip) {
    tip.classList.remove("show");
  }
}
