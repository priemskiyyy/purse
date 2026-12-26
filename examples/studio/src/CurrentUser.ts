import { Context } from "effect";

export class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}
