import { selectProvider } from './ai/select-provider.js';
import { createApp } from './http/app.js';

const provider = selectProvider();
const port = Number(process.env.PORT ?? 3100);
createApp(provider).listen(port, () => {
  console.log(`API on http://localhost:${port}  provider=${provider.name}  model=${provider.model}`);
});
