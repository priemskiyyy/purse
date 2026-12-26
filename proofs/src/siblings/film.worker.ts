import { Pool } from "pg";
import { createStudio } from "src/siblings/createStudio";

// One server of the studio, a process of its own. It dies the way a server does when somebody pulls the plug.

const { DATABASE_URL: connectionString, DIES: point } = process.env;
const pool = new Pool({ connectionString, max: 4 });

const { worker } = createStudio(pool, {
  reach: (at, attempt) => {
    if (at === point && attempt === 1) {
      process.kill(process.pid, "SIGKILL");
    }
  },
});

worker.start();
