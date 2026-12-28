// npm start: listen on PORT on every interface.
import { config } from './config.js';
import { createApp } from './app.js';
import { attachRealtime } from './realtime.js';

const server = createApp().listen(config.port, () =>
  console.log(`GradStudio API: http://localhost:${config.port}/api`),
);
attachRealtime(server);
