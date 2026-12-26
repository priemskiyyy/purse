import type { Account } from "src/types/Account";
import type { Grant } from "src/types/Grant";

/** Writes a grant that is there already. */
export const putGrant = (account: Account, grant: Grant): Account => ({
  ...account,
  grants: account.grants.map((one) => {
    if (one.for === grant.for) {
      return grant;
    }

    return one;
  }),
});
