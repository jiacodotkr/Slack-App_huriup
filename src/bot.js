const { App } = require('@slack/bolt');
const { registerCommands } = require('./commands');

function createApp() {
  const app = new App({
    token: process.env.SLACK_BOT_TOKEN,
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    socketMode: true,
    appToken: process.env.SLACK_APP_TOKEN,
  });

  registerCommands(app);

  return app;
}

module.exports = { createApp };
