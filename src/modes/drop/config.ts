import config from '../../../data/drop.json';
import colliderData from '../../../data/drop-colliders.json';
import { byFamily, byVariant } from '../../content/catalog';

declare const __SPRITES_RUNTIME_FILES__: string[] | undefined;
export const drop = config;
export type DropPool = { id: string; season: 'c7s3'; families: string[]; specialId: string | null };
type ApprovedCollider = { pivot: [number, number]; radiusPx: number; hull: [number, number][] };
export const colliders: Record<string, ApprovedCollider | undefined> = colliderData;
export const release = import.meta.env.VITE_SPRITES_RELEASE === '1';
const runtimeFiles = new Set(typeof __SPRITES_RUNTIME_FILES__ === 'undefined' ? [] : __SPRITES_RUNTIME_FILES__);

export function readyForRelease(id: string, files = runtimeFiles) {
  const form = byVariant.get(id);
  return !!form && form.assetStatus === 'approved' && form.releaseStatus === 'released' &&
    form.permissionStatus === 'approved' && files.has(form.runtime) && !!colliders[id];
}

export function makePools(strict: boolean, files = runtimeFiles): DropPool[] {
  return drop.pools.flatMap(pool => {
    const families = pool.families.filter(id =>
      !strict || byFamily.get(id)!.variants.every(form => readyForRelease(form.id, files)));
    return families.length ? [{ ...pool, families, season: 'c7s3',
      specialId: !strict || readyForRelease(drop.specialId, files) ? drop.specialId : null }] : [];
  });
}

export const dropPools = makePools(release);
export const byPool = new Map(dropPools.map(pool => [pool.id, pool]));
export const inPool = (pool: DropPool, id: string) => id === pool.specialId ||
  pool.families.includes(byVariant.get(id)?.family.familyId ?? '');
export const baseIds = (pool: DropPool) => pool.families.map(id =>
  byFamily.get(id)!.variants.find(variant => variant.tier === 1)!.id);

export function radius(id: string) {
  const tier = byVariant.get(id)!.tier ?? 1;
  return drop.width * Math.min(drop.maxDiameter, drop.baseDiameter * drop.tierScale ** (tier - 1)) / 2;
}

export function reward(tier: number, final: boolean) {
  return final
    ? { points: drop.finalScore * 2 ** (tier - 1), xp: drop.clearXpFactor * tier }
    : { points: drop.createScore * 2 ** (tier - 2), xp: drop.createXpFactor * tier ** 2 };
}
