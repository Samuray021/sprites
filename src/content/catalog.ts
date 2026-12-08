import levels from '../../data/levels.json';
import catalog from '../../data/sprites.json';
export { default as drop } from '../../data/drop.json';

export type Route = typeof levels.routes[number];
export type Season = typeof levels.seasons[number];
export type Spirit = typeof catalog.sprites[number];
export const { seasons, routes } = levels;
export const { sprites } = catalog;
export const dropRoutes = routes.filter(route => route.season === seasons[0].id);
export const bySpirit = new Map(sprites.map(spirit => [spirit.id, spirit]));
export const byRoute = new Map(routes.map(route => [route.id, route]));
export const spiritAt = (route: Route, tier: number) => bySpirit.get(route.chain[tier - 1])!;
