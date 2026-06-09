const base = require('./app.json');

module.exports = {
  ...base.expo,
  extra: {
    groqApiKey: process.env.GROQ_API_KEY,
  },
};
