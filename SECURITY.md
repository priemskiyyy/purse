# Security

Report a vulnerability privately through [GitHub's private vulnerability reporting](https://github.com/priemskiyyy/purse/security/advisories/new), not in a public issue. Include the version, the driver, and the smallest example that shows the problem, with keys, addresses and personal data removed.

The name of a piece of work, such as `draft:42`, is stored as readable text in your database, and the log keeps it for as long as the account exists. Put the id of a thing into a name and not the thing itself, and no address, password or token at all. `purse.forget(owner)` removes an account with everything that was written about it.

Purse holds no money and knows no prices. Whoever may call `give` can make credits out of nothing, so call it only from the code that checked a purchase.
