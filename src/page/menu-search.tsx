import { prefixHrefs, useNav, type NavMenu } from '@devdenvino/rts-platform-sdk';
import type { SearchResult } from '../app-shell/record-search';

/** The pages of a menu with every word of the search in their name or in the name of their section. */
export function findInMenu(items: NavMenu[], query: string): SearchResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return items
    .filter((item) => !item.disabled)
    .flatMap((item) =>
      // A section only opens and closes in the menu; its pages are what one can go to.
      item.pageLinks?.length
        ? item.pageLinks.filter((page) => !page.disabled).map((page) => ({ ...page, title: `${item.title} · ${page.title}`, icon: page.icon ?? item.icon }))
        : [item],
    )
    // The space is not seen. The palette puts its results in order by words after a space, and has the address right before the title.
    .flatMap(({ title, href, icon: Icon }) =>
      // The search can only open pages of this site, not a full address.
      href?.startsWith('/') && words.every((word) => title.toLowerCase().includes(word)) ? [{ href, title: ` ${title}`, icon: Icon && <Icon className="size-4" /> }] : [],
    );
}

/** Finds pages in the menu that is shown now, for the shell's search (Ctrl/Cmd+K). */
export function useMenuSearch() {
  const { navItems, endNavItems } = useNav();
  return (query: string) => findInMenu([...prefixHrefs(navItems), ...prefixHrefs(endNavItems)], query);
}
