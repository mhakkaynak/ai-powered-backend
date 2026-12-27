import { createApp } from "./app.js";
import { env } from "./config.js";

const app = await createApp();
app.enableShutdownHooks();
await app.listen(env.PORT, "127.0.0.1");
