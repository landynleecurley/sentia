// Layout breakpoints for behaviour CSS can't express, read when something is
// tapped. They match Tailwind's sm and lg.
const below = (px: number) => window.matchMedia(`(max-width: ${px - 1}px)`).matches;

export const isPhone = () => below(640);
/** Below lg, side-by-side panes become one screen at a time. */
export const isSinglePane = () => below(1024);
