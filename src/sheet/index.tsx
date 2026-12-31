/** A table and the same rows as a sheet. Needs `@devdenvino/ledgerline`, which is loaded when a sheet is first opened. */
import { lazy, Suspense, useState, type ComponentProps } from "react";
import type { DataSheet as DataSheetType, DataSheetProps, OptionGroup } from "@devdenvino/ledgerline";
import { Rows3, Sheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Loaded when somebody first opens a sheet. */
const DataSheet = lazy(() => import("@devdenvino/ledgerline").then((m) => ({ default: m.DataSheet as unknown as (props: ComponentProps<typeof DataSheetType<never>>) => ReturnType<typeof DataSheetType> })));

export type View = "table" | "sheet";
const VIEWS = [
  ["table", "Table", Rows3],
  ["sheet", "Sheet", Sheet],
] as const;

/** Which view of a table somebody likes, kept on this device under `key`. The table comes first. */
export function useView(key: string) {
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem(key) === "sheet" ? "sheet" : "table";
    } catch {
      return "table";
    }
  });
  const change = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // It holds for this visit.
    }
  };
  return [view, change] as const;
}

export function ViewToggle({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex shrink-0 overflow-hidden rounded-lg border">
      {VIEWS.map(([value, label, Icon]) => (
        <Button key={value} size="sm" variant={view === value ? "secondary" : "ghost"} className="h-8 rounded-none" aria-pressed={view === value} onClick={() => onChange(value)}>
          <Icon /> {label}
        </Button>
      ))}
    </div>
  );
}

/** All rows as in Excel: cells to walk through, copy, sort and filter, and to change where a column says how. */
export function SheetView<T>({ className, ...props }: DataSheetProps<T>) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <DataSheet {...(props as unknown as DataSheetProps<never>)} className={cn("overflow-hidden rounded-xl border", className)} />
    </Suspense>
  );
}

/** The choices of a list cell, narrowed by what is typed. */
export const choices = (options: Record<string, string>) => (typed: string): OptionGroup[] => [
  { options: Object.entries(options).filter(([, label]) => label.toLowerCase().includes(typed.trim().toLowerCase())).map(([value, label]) => ({ value, label })) },
];
