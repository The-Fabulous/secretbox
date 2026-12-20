// Only show links for chains with a published catalogue in SecretBox Menus.
const MENU_TABS = new Map([
  ['ayu', 'ayu_menu'],
  ['master', 'master_coffee'],
]);
const MENUS_URL = 'https://the-fabulous.github.io/secretbox_menus/';

export function branchMenuUrl(branch) {
  const cafe = MENU_TABS.get(branch?.shop?.trim().toLowerCase());
  if (!cafe || typeof branch?.id !== 'string' || !/^[a-z0-9-]+$/.test(branch.id)) return null;
  const url = new URL(MENUS_URL);
  url.search = new URLSearchParams({ cafe, branch: branch.id });
  return url.href;
}
