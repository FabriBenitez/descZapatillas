"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function FloatingMascot() {
  const [isVisible, setIsVisible] = useState(false);

  // Mostrar el botón flotante cuando el usuario scrollea 300px hacia abajo
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 900) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducirMovimiento ? "auto" : "smooth" });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          whileTap={{ scale: 0.94 }}
          className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-linea bg-superficie p-1.5 shadow-[0_1px_2px_rgba(71,47,38,0.06),0_8px_24px_rgba(71,47,38,0.12)] sm:bottom-6 sm:right-6 sm:h-16 sm:w-16"
          aria-label="Volver arriba"
        >
          <img 
            src="/img/mascota-flecha.png" 
            alt=""
            className="pointer-events-none h-full w-full object-contain"
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
