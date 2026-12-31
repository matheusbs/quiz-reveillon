// O GitHub Pages serve o site em /<repositório>; o pipeline informa esse prefixo.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL ?? '' },
});
