"use client";

import type { ReactNode } from "react";
import { SidebarProvider } from "./sidebar-context";
import { AppSidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 overflow-x-hidden px-6 py-6 lg:px-8 lg:py-7">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
