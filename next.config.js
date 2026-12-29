/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  basePath: "/my-portafolio",
  trailingSlash: true,
  images: { unoptimized: true },
};

module.exports = nextConfig;
