import { Loader } from "../motion/loader";
import { cn } from "@/lib/utils";

interface LoadingProps {
  message?: string;
  /** Fills most of the page. Off: only as tall as a panel. */
  fullScreen?: boolean;
}

/** While the app starts, someone is signed in, or a page is fetched. */
export function Loading({ message = "Loading...", fullScreen = true }: LoadingProps) {
  return (
    <div className={cn("flex items-center justify-center", fullScreen ? "min-h-[70dvh]" : "min-h-[400px]")}>
      <Loader message={message} />
    </div>
  );
}
