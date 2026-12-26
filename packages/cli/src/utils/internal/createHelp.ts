import { COMMANDS } from "src/commands/commands";

const WIDTH = 4;

const describe = ({ usage, about }: { usage: string; about: string }) =>
  `purse ${usage}\n${" ".repeat(WIDTH)}${about}`;

export const createHelp =
  () => `${[...COMMANDS.values()].map(describe).join("\n\n")}

--json            for a program
--config <file>   when it is not purse.config.ts
--env <file>      what your app reads from its environment, such as .env

It ends with 0, with 1 when there is something to look at, and with 2 when it could not run.
It asks with the client of your app. Beside your package.json it needs a purse.config.ts:

    import { config } from "@priemskiyyy/purse-cli";
    import { purse, sql } from "./src/purse";

    export default config({ purse, close: () => sql.end() });
`;
