import type { MotionProps } from "framer-motion";

/** Animate the wrapper, leaving the sheet's inner drag transform independent. */
export function bottomSheetMotion(reduceMotion: boolean | null): MotionProps {
    return {
        initial: reduceMotion ? false : { transform: "translateY(100%)" },
        // When the media query switches from the desktop fade on mount, reset its opacity.
        animate: { transform: "translateY(0%)", opacity: 1 },
        exit: {
            transform: reduceMotion ? "translateY(0%)" : "translateY(100%)",
            transition: { type: "tween", duration: reduceMotion ? 0 : 0.18, ease: "easeIn" },
        },
        transition: { type: "tween", duration: reduceMotion ? 0 : 0.25, ease: [0.22, 0.61, 0.36, 1] },
    };
}
