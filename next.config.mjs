/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  // `tsc --noEmit` y `next build` pasan limpios (verificado 09/12/2026): un
  // error de tipos ahora frena el deploy en vez de llegar a producción.
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
