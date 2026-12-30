import { flushSync } from "react-dom";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";
import { reducedMotion } from "./phaseMotion";

gsap.registerPlugin(Flip, CustomEase);
const ease = CustomEase.create("showcase", ".22,.75,.22,1");

export function morphLayout(root, selector, update, duration = .55) {
  if (reducedMotion() || !root) {
    flushSync(update);
    return;
  }
  const targets = root.querySelectorAll(selector);
  const before = Flip.getState(targets);
  flushSync(update);
  Flip.from(before, { duration, ease, scale: true, nested: true, prune: true });
}
