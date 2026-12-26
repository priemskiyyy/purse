import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { workspace } from "./packages.mjs";

/** The bugs that cannot be planted any more, because the code they change was written anew. */
export const listLostBugs = (bugs) =>
  bugs.flatMap(({ name, file, find }) => {
    const target = path.join(workspace, file);

    if (!existsSync(target)) {
      return [`${file} is not there: ${name}`];
    }

    const count = readFileSync(target, "utf8").split(find).length - 1;

    if (count === 1) {
      return [];
    }

    return [
      `${file} has this ${count} times, and not once: ${find}\n          ${name}`,
    ];
  });
