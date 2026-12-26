import { BUGS } from "./bugs.mjs";
import { listLostBugs } from "./listLostBugs.mjs";

// To plant all of them takes ten minutes, and this no second.
const lost = listLostBugs(BUGS);

if (lost.length > 0) {
  console.error(lost.join("\n"));
  process.exit(1);
}

console.log(`${BUGS.length} bugs can be planted.`);
