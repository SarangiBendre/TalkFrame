import 'dotenv/config';
import { createAuthApp } from './authApp.mjs';

const PORT = Number(process.env.AUTH_PORT || 4000);
const app = createAuthApp();

app.listen(PORT, '127.0.0.1', () => {
  console.info(`[MindLinks Auth Server] Listening on http://127.0.0.1:${PORT}`);
});
