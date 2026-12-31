import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { useDebounced } from "./use-debounced";

/** Tells the page the words once someone stops typing. */
export function SearchBox({ label, placeholder, value = "", onChange }: { label: string; placeholder: string; value?: string; onChange: (value: string | undefined) => void }) {
  const [text, setText] = useState(value);
  const words = useDebounced(text, 250);
  useEffect(() => {
    if (words !== value) onChange(words || undefined);
    // Only when the words change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);
  return (
    <InputGroup className="h-9 max-w-xs flex-1 basis-48">
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput aria-label={label} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
    </InputGroup>
  );
}
