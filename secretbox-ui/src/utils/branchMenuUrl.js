import { specialMapUrl } from './specialMapPoints.js';

// Shared network IDs match SecretBox Menus; older static tabs use aliases.
const MENU_TABS = new Map([
  ['ayu', 'ayu_menu'],
  ['master', 'master_coffee'],
  ['dodo-pizza', 'dodo_pizza'],
]);
const SEED_NETWORKS = new Map([
  ['ayu', 'ayu'],
  ['master', 'master'],
  ['zebra', 'zebra'],
  ['slon', 'slon'],
  ['espressoday', 'espressoday'],
]);
const MENUS_URL = 'https://the-fabulous.github.io/secretbox_menus/';
const VALID_ID = /^[a-z0-9-]+$/;

export function branchMenuUrl(branch) {
  if (typeof branch?.id !== 'string' || !VALID_ID.test(branch.id)) return null;
  const network = branch.network_id ?? SEED_NETWORKS.get(branch.shop?.trim().toLowerCase());
  if (typeof network !== 'string' || !VALID_ID.test(network)) return null;
  const cafe = MENU_TABS.get(network) || network;
  const url = new URL(MENUS_URL);
  url.search = new URLSearchParams({ cafe, branch: branch.id });
  return url.href;
}

export function branchMapHref(branch) {
  return specialMapUrl(branch.id) || branchMenuUrl(branch) || `#/branch/${encodeURIComponent(branch.id)}`;
}
