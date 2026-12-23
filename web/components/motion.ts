import { createContext, useContext } from "react";

/** Seconds each GSAP tween should take. Shorter at high speed, 0 for reduced motion. */
export const TweenTime = createContext(0.3);
export const useTweenTime = () => useContext(TweenTime);
