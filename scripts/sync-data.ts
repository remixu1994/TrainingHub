import "dotenv/config";

import { syncUserFromXunjiApi } from "../src/lib/xunji/online-sync";

async function main() {
  const result = await syncUserFromXunjiApi("sun", 30);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
