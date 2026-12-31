import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Loader2, type LucideIcon } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** A page: its title, what can be done, and the content, no wider than can be read. */
export function Page({ title, about, actions, children, wide }: { title: ReactNode; about?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className={cn("mx-auto flex flex-col gap-5 p-4 sm:p-6", wide ? "max-w-[1500px]" : "max-w-5xl")}>
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
            {about ? <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{about}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
        {children}
      </div>
    </div>
  );
}

export function Section({ title, about, action, children, className }: { title: string; about?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id={id} className="text-sm font-semibold">
            {title}
          </h2>
          {about ? <p className="text-xs text-muted-foreground">{about}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

interface Loaded<T> {
  data: T | undefined;
  error: Error | null;
  refetch: () => unknown;
}

/** Waiting, a failure that can be tried again, or the content. */
export function Load<T>({ from, children, rows = 4 }: { from: Loaded<T>; children: (data: T) => ReactNode; rows?: number }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error)
    return (
      <Nothing icon={CircleAlert} title="This could not be loaded" about={from.error.message}>
        <Button variant="outline" size="lg" onClick={() => from.refetch()}>
          Try again
        </Button>
      </Nothing>
    );
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function Nothing({ icon: Icon = CircleCheck, title, about, children }: { icon?: LucideIcon; title: string; about?: string; children?: ReactNode }) {
  return (
    <Empty className="border border-dashed py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {about ? <EmptyDescription>{about}</EmptyDescription> : null}
      </EmptyHeader>
      {children ? <EmptyContent>{children}</EmptyContent> : null}
    </Empty>
  );
}

/** A label, its control, a hint, and what is wrong, tied together for screen readers. */
export function Field({ label, hint, error, optional, children, className }: { label: string; hint?: ReactNode; error?: string; optional?: boolean; children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode; className?: string }) {
  const id = useId();
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id}>
        {label} {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
      </Label>
      {children({ id, "aria-describedby": described || undefined, "aria-invalid": error ? true : undefined })}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** A button that shows it is at work, and cannot be pressed twice. */
export function BusyButton({ busy, children, disabled, size = "lg", ...props }: { busy?: boolean } & ComponentProps<typeof Button>) {
  return (
    <Button size={size} disabled={busy || disabled} aria-busy={busy || undefined} {...props}>
      {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {children}
    </Button>
  );
}

/** Asks before something that cannot be taken back. */
export function Confirm({ title, about, action, destructive, onConfirm, children }: { title: string; about: ReactNode; action: string; destructive?: boolean; onConfirm: () => void; children: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {children(() => setOpen(true))}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{about}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
              {action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
