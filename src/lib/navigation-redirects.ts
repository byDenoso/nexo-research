export const translatedPaths = {
  '/autor': '/author',
  '/resultado-vivo': '/live-result',
  '/conhecimento': '/knowledge',
} as const;

export const navigationRedirects = [
  ...Object.entries(translatedPaths).flatMap(([pt, en]) => [
    {source: '/en' + pt, destination: '/en' + en, permanent: true},
    {source: '/pt' + en, destination: '/pt' + pt, permanent: true},
  ]),
  {source: '/:locale(pt|en)/resultados-abertos', destination: '/:locale/results', permanent: false},
];
