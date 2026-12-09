"use client";

import { useEffect } from "react";
import { UserAuthClient } from "@/components/UserAuthClient";

export function SignupClient() {
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const t = (params.get("account_type") || params.get("type") || params.get("role") || "").toLowerCase();
      if (t === "vendor" || t === "partner") {
        window.location.href = "/partner?tab=register";
      }
    }
  }, []);

  return <UserAuthClient initialMode="register" />;
}
