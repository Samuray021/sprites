import { byVariant } from '../content/catalog';

const colors: Record<string, number> = {
  'c7s3:water': 0x7dcffd, 'c7s3:fire': 0xfba283, 'c7s3:earth': 0xb9dc87,
  'c7s3:air': 0xb7afee, 'c7s3:zero-point': 0xf2a9d0, 'c7s3:burnt-peanut': 0xffc175,
};
export const formColor = (id: string) => colors[byVariant.get(id)?.family.familyId ?? ''] ?? 0xffe6a8;
export const colorCss = (id: string) => '#' + formColor(id).toString(16);
