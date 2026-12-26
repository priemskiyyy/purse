import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer, request } from "node:http";
import path from "node:path";
import { createInterface } from "node:readline";
import { workspace } from "./packages.mjs";
import { startPostgres } from "./startPostgres.mjs";

// The playground: a new PostgreSQL, four servers of `examples/playground` that ask it with four clients, and one door in front of them. Whatever dies comes back. It runs what is built, so build first.
//
//   pnpm playground                      opens it on http://127.0.0.1:4100
//   PLAYGROUND_PORT=0 pnpm playground    on any port, and says which

const CLIENTS = ["postgres", "pg", "kysely", "drizzle"];
const app = path.join(workspace, "examples/playground");
const postgres = await startPostgres({ isDurable: true });

/** Name of the client to the port of its server, while it is there. */
const ports = new Map();
const servers = new Map();
const children = new Set();
const state = { isOver: false, known: new WeakSet() };

const run = (file, client) => {
  const child = spawn(
    process.execPath,
    [
      "--import",
      path.join(workspace, "scripts/resolve-sources.mjs"),
      path.join(app, "src", file),
    ],
    {
      cwd: app,
      stdio: ["ignore", "pipe", "inherit"],
      env: { ...process.env, DATABASE_URL: postgres.url, CLIENT: client },
    },
  );

  children.add(child);
  child.on("exit", () => children.delete(child));

  return child;
};

const startServer = (client) => {
  const child = run("server.ts", client);

  const ready = new Promise((resolve) => {
    createInterface({ input: child.stdout }).on("line", (line) => {
      const [, port] = /^ready (\d+)$/.exec(line) ?? [];

      if (port !== undefined) {
        state.known.add(child);
        ports.set(client, Number.parseInt(port, 10));
        resolve();
      }
    });
  });

  child.on("exit", () => {
    const wasReady = state.known.has(child);

    ports.delete(client);

    if (state.isOver) {
      return;
    }

    if (!wasReady) {
      console.error(`The server with ${client} does not start.`);
      process.exit(1);
    }

    startServer(client);
  });

  servers.set(client, child);

  return ready;
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const say = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

/** What only the playground can do. */
const CONTROLS = {
  "/play/servers": () => ({ servers: [...ports.keys()] }),
  "/play/kill": () => {
    const client = pick([...ports.keys()]);

    // Without a goodbye, as when somebody pulls the plug.
    servers.get(client)?.kill("SIGKILL");
    ports.delete(client);

    return { killed: client ?? null };
  },
  "/play/crash": () => {
    postgres.crash();
    postgres.start();

    return { crashed: "PostgreSQL" };
  },
};

const door = createServer((asked, answer) => {
  const control = CONTROLS[asked.url];

  if (control !== undefined) {
    say(answer, 200, control());

    return;
  }

  const client = pick([...ports.keys()]);

  if (client === undefined) {
    say(answer, 502, { code: "NO_SERVER" });

    return;
  }

  const { method, url, headers } = asked;

  const passed = request(
    { host: "127.0.0.1", port: ports.get(client), method, path: url, headers },
    (told) => {
      answer.writeHead(told.statusCode, {
        ...told.headers,
        "x-server": client,
      });
      told.pipe(answer);
      // The server died in the middle of its answer.
      told.on("error", () => answer.destroy());
    },
  );

  passed.on("error", () => {
    if (answer.headersSent) {
      answer.destroy();

      return;
    }

    say(answer, 502, { code: "SERVER_DIED" });
  });

  // Whoever leaves in the middle leaves the server, too.
  answer.on("close", () => passed.destroy());
  asked.pipe(passed);
});

const end = () => {
  if (state.isOver) {
    return;
  }

  state.isOver = true;

  for (const child of children) {
    child.kill("SIGKILL");
  }

  postgres.stop();
};

process.once("exit", end);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, () => {
    end();
    process.exit(0);
  });
}

// A test that was killed cannot say goodbye.
process.once("disconnect", () => process.exit(0));

const [code] = await once(run("setup.ts", "postgres"), "exit");

if (code !== 0) {
  console.error("The tables could not be made. Is everything built?");
  process.exit(1);
}

await Promise.all(CLIENTS.map(startServer));

door.on("error", ({ message }) => {
  console.error(`playground: ${message}. PLAYGROUND_PORT=0 takes any port.`);
  process.exit(1);
});

const port = Number.parseInt(process.env.PLAYGROUND_PORT ?? "4100", 10);

// For this machine alone, because it believes whoever says that they are Ada.
door.listen(port, "127.0.0.1", () => {
  console.log(`playground http://127.0.0.1:${door.address().port}`);
  console.log(`database   ${postgres.url}`);
});
