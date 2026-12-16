"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Menu, Search } from "lucide-react";
import { usePayflowStore } from "@/lib/store";
import { formatDateLong } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { useSidebar } from "./sidebar-context";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export function Topbar() {
  const router = useRouter();
  const companies = usePayflowStore((s) => s.companies);
  const vouchers = usePayflowStore((s) => s.vouchers);
  const activity = usePayflowStore((s) => s.activity);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    // Client-only: avoids a server/client render mismatch on the current date.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(formatDateLong(new Date().toISOString()));
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const recentActivity = useMemo(() => activity.slice(0, 6), [activity]);
  const { setMobileOpen } = useSidebar();

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-5">
      <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" onClick={() => setMobileOpen(true)}>
        <Menu className="h-5 w-5" />
      </Button>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full max-w-sm items-center gap-2 rounded-md border bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search companies, vouchers…</span>
        <kbd className="hidden rounded border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-2">
        {today && <span className="hidden text-sm text-muted-foreground md:inline">{today}</span>}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-[18px] w-[18px]" />
              {recentActivity.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-overdue" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Recent Activity</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {recentActivity.length === 0 && (
              <div className="px-2 py-3 text-sm text-muted-foreground">No activity yet.</div>
            )}
            {recentActivity.map((a) => (
              <DropdownMenuItem key={a.id} className="flex flex-col items-start gap-0.5 whitespace-normal">
                <span className="text-sm">{a.message}</span>
                <span className="text-xs text-muted-foreground">{a.timestamp}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-primary/15 text-xs font-medium text-primary">AT</AvatarFallback>
              </Avatar>
              <div className="hidden text-left leading-tight lg:block">
                <div className="text-sm font-medium">Accounts Team</div>
                <div className="text-xs text-muted-foreground">Financial Accounting</div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Financial Accounting Dept.</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}>Settings</DropdownMenuItem>
            <DropdownMenuItem disabled>Sign out (Phase 2)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search companies or voucher numbers…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Companies">
            {companies.slice(0, 8).map((c) => (
              <CommandItem
                key={c.id}
                value={c.name}
                onSelect={() => {
                  setOpen(false);
                  router.push(`/companies?focus=${c.id}`);
                }}
              >
                {c.name}
                {c.excluded && (
                  <Badge variant="secondary" className="ml-auto">
                    Excluded
                  </Badge>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Vouchers">
            {vouchers.slice(0, 8).map((v) => (
              <CommandItem
                key={v.id}
                value={v.voucherNo}
                onSelect={() => {
                  setOpen(false);
                  router.push(`/receivables?focus=${v.id}`);
                }}
              >
                {v.voucherNo}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
