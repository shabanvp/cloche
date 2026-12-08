"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export function VendorToast() {
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    const handleToast = (e: Event) => {
      const customEvent = e as CustomEvent<{ message: string; type: "success" | "error" }>;
      if (customEvent.detail) {
        setToast(customEvent.detail);
        setTimeout(() => {
          setToast(null);
        }, 4000);
      }
    };

    window.addEventListener("cloche_toast", handleToast);
    return () => window.removeEventListener("cloche_toast", handleToast);
  }, []);

  if (!toast) return null;

  return (
    <div className="fixed bottom-8 right-8 z-50 animate-in slide-in-from-bottom-5 duration-300 font-sans">
      <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl border backdrop-blur-md shadow-[0_10px_30px_rgba(15,76,69,0.14)] ${
        toast.type === "success" 
          ? "bg-[#0F4C45] text-[#FFFFFF] border-[#C49A45]/45" 
          : "bg-[#FFFFFF] text-[#0F4C45] border-[#C49A45]"
      }`}>
        {toast.type === "success" ? (
          <CheckCircle2 className="w-4 h-4 text-[#C49A45] shrink-0" strokeWidth={1.75} />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#C49A45] shrink-0" strokeWidth={1.75} />
        )}
        <span className="text-xs font-medium tracking-wide">{toast.message}</span>
        <button 
          onClick={() => setToast(null)}
          className={`ml-2 transition-colors ${toast.type === "success" ? "text-[#FFFFFF]/65 hover:text-[#FFFFFF]" : "text-[#0F4C45]/55 hover:text-[#0F4C45]"}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
