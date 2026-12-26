import { serve } from "@hono/node-server";
import { app } from "src/app";

// One of the servers, a process of its own. It takes any port, and says which.
serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" }, ({ port }) => {
  process.stdout.write(`ready ${port}\n`);
});
