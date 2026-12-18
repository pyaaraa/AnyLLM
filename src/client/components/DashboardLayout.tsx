// SPDX-License-Identifier: MIT
// Copyright (c) 2025 AnyLLM

import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { AppShell } from "./AppShell";
import { SettingsModal } from "./SettingsModal";
import { GatewayStatus } from "../types";

interface DashboardLayoutProps {
  status: GatewayStatus | null;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ status }) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <AppShell status={status} onOpenSettings={() => setIsSettingsOpen(true)}>
      <Outlet />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </AppShell>
  );
};
