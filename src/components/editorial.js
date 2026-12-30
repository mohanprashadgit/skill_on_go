import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useEditorialMotion(ready) {
  useLayoutEffect(() => {
    if (!ready) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const selector of [".workshop-photo", ".campus-photo", ".orange-stage img"]) {
        for (const image of document.querySelectorAll(selector)) {
          gsap.from(image, {
            clipPath: "inset(5% 0 5% 0 round 14px)",
            opacity: .72,
            duration: .52,
            ease: "power2.out",
            clearProps: "opacity,clipPath",
            scrollTrigger: { trigger: image, start: "top 94%", once: true },
          });
        }
      }
      const trainerPhoto = document.querySelector("#trainer .trainer-workshop-photo");
      const trainerTitle = document.querySelector("#trainer .trainer-portrait-title");
      if (trainerPhoto) {
        const portraitMotion = gsap.timeline({
          scrollTrigger: {
            trigger: "#trainer .trainer-visual",
            start: "top 92%",
            end: "bottom 8%",
            scrub: 0.6,
          },
        })
          .fromTo(
            trainerPhoto,
            { x: 80, y: 30, scale: 0.88, rotate: 3, opacity: 0 },
            { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.35, ease: "power2.out" },
          )
          .to(trainerPhoto, { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, duration: 0.3 })
          .to(trainerPhoto, { x: -80, y: -30, scale: 0.88, rotate: -3, opacity: 0, duration: 0.35, ease: "power2.in" });
        if (trainerTitle) {
          portraitMotion
            .fromTo(trainerTitle,
              { xPercent: -31, y: 26, scale: .94, opacity: 0 },
              { xPercent: 0, y: 0, scale: 1, opacity: 1, duration: .35, ease: "power3.out" }, 0)
            .to(trainerTitle, { xPercent: 19, y: -30, scale: 1.06, opacity: 0, duration: .35, ease: "power2.in" }, .65);
        }
      }
      const trainerQuote = document.querySelector("#trainer .trainer-quote");
      if (trainerQuote) {
        gsap.from(trainerQuote, {
          y: 18,
          opacity: 0,
          duration: .45,
          ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: trainerQuote, start: "top 94%", once: true },
        });
      }
    });
    return () => media.revert();
  }, [ready]);
}
