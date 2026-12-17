/** True for the main home page, including a trailing slash. */
export function isHomePath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path === "/";
}

/**
 * Home-logo click. On the home page, stay put and scroll to the top.
 * Anywhere else, leave the link's navigation alone.
 * Returns true when it handled the click.
 */
export function homeLogoClick(
  pathname: string,
  event: { preventDefault(): void },
  scroll: (options: ScrollToOptions) => void,
  reducedMotion = false,
): boolean {
  if (!isHomePath(pathname)) return false;
  event.preventDefault();
  scroll({ top: 0, left: 0, behavior: reducedMotion ? "auto" : "smooth" });
  return true;
}
