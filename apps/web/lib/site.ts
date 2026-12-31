const host =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const site = {
  name: 'Darkmatter UI',
  title: 'Darkmatter UI: every screen, in light and in dark',
  description:
    'A React kit for apps people use all day. 61 controls and 14 whole blocks, drawn together so they match.',
  url: host.replace(/\/$/, ''),
}
