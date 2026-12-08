import levels from '../../data/levels.json';
import catalog from '../../data/SPRITE_CATALOG.v2.json';

export type Family = typeof catalog.families[number];
export type Variant = Family['variants'][number];
export const { seasons } = levels;
export const { families, schemaVersion: catalogVersion } = catalog;
export const byFamily = new Map(families.map(family => [family.familyId, family]));
export const byVariant = new Map(families.flatMap(family => family.variants.map(variant =>
  [variant.id, { ...variant, family }] as const)));
