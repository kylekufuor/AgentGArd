"use client";

import { useEffect, useState, useCallback } from "react";

interface ToastState {
  message: string;
  type: "success" | "error";
  id: number;
}

let toastId = 0;
const listeners: Set<(t: ToastState) => void> = new Set();

export function showToast(message: string, type: "success" | "error" = "success") {
  const t: ToastState = { message, type, id: ++toastId };
  listeners.forEach((fn) => fn(t));
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<(ToastState & { exiting?: boolean })[]>([]);

  const addToast = useCallback((t: ToastState) => {
    setToasts((prev) => [...prev, t]);
    setTimeout(() => {
      setToasts((prev) =>
        prev.map((x) => (x.id === t.id ? { ...x, exiting: true } : x)),
      );
      setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== t.id));
      }, 300);
    }, 3000);
  }, []);

  useEffect(() => {
    listeners.add(addToast);
    return () => { listeners.delete(addToast); };
  }, [addToast]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-lg text-sm font-medium shadow-lg ${
            t.exiting ? "animate-toast-out" : "animate-toast-in"
          } ${
            t.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
