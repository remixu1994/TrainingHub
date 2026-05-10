import "dotenv/config";

import { syncUserFromDirectory } from "../src/lib/xunji/importer";

async function main() {
  const result = await syncUserFromDirectory("sun");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
