// One approved canonical origin per deployment. Do not accept arbitrary URLs.
const origins = new Map([
  ['github-pages', 'https://anyminus.github.io/'],
  ['cloudflare-pages', 'https://anyminus.ru/'],
]);

export const githubPromoOrigin = origins.get('github-pages');

export function getPromoOrigin(target = process.env.ANYMINUS_PROMO_TARGET) {
  const origin = origins.get(target === undefined ? 'github-pages' : target);
  if (!origin) throw new Error('ANYMINUS_PROMO_TARGET must be github-pages or cloudflare-pages');
  return origin;
}
