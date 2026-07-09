/** @type {import('next').NextConfig} */
const nextConfig = {
  // Plotly is drawn imperatively in an effect; StrictMode's double-invoke
  // would render it twice, so keep it off for this app.
  reactStrictMode: false,
};

module.exports = nextConfig;
