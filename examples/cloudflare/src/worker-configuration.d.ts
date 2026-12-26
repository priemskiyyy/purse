// `wrangler types` writes this for your app. `DB` is a Hyperdrive.
declare module "cloudflare:workers" {
  export const env: { DB: { connectionString: string } };
}
