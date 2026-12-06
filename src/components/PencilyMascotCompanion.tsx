"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import {
  PencilyAssistantDrawer,
  PencilyAssistantLauncher,
} from "./PencilyAssistantDrawer";

export function PencilyMascotCompanion() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // SAT Studio mounts the unified drawer directly so it can also attach active SAT questions & live test repair
  if (pathname?.startsWith("/sat") || pathname?.startsWith("/room/")) {
    return null;
  }

  if (!isOpen) {
    return <PencilyAssistantLauncher onClick={() => setIsOpen(true)} />;
  }

  return (
    <PencilyAssistantDrawer
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      mode="platform"
    />
  );
}
