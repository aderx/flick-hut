import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const username = process.argv[2];
if (!username || !/^[a-zA-Z0-9_.-]{1,32}$/.test(username)) {
  console.error(
    "用法：node scripts/create-user.mjs <账号>（1–32 位字母、数字、_、. 或 -）"
  );
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error("请在交互终端中运行，密码不会回显。");
  process.exit(1);
}
let muted = false;
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!muted) process.stdout.write(chunk, encoding);
    callback();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });
const question = rl.question("密码（至少 12 位，不会回显）：");
muted = true;
const password = await question;
muted = false;
rl.close();
process.stdout.write("\n");
if (password.length < 12 || password.length > 256) {
  console.error("密码长度需为 12–256 位。");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString(
  "hex"
)}`;
console.log(JSON.stringify({ username, passwordHash }));
