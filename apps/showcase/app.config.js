// app.json holds the settings. GitHub Pages serves the site from a folder, so its build sets KINORA_BASE to /kinora.
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, baseUrl: process.env.KINORA_BASE ?? '' } });
