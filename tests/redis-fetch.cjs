if (!process.env.FLICK_TEST_REDIS_SOCKET)
  throw new Error(
    "Set FLICK_TEST_REDIS_SOCKET to an isolated test Redis socket"
  );
const { execFile } = require("node:child_process");
const original = globalThis.fetch;
globalThis.fetch = async function (input, init) {
  if (String(input) === "https://flick-test.invalid") {
    const command = JSON.parse(init.body);
    return await new Promise((resolve, reject) =>
      execFile(
        process.env.FLICK_TEST_REDIS_CLI || "redis-cli",
        [
          "-s",
          process.env.FLICK_TEST_REDIS_SOCKET,
          "--json",
          ...command.map(String),
        ],
        { maxBuffer: 1024 * 1024 },
        (error, stdout) => {
          if (error) return reject(error);
          try {
            const result = JSON.parse(stdout);
            resolve(
              new Response(JSON.stringify({ result }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
              })
            );
          } catch (cause) {
            reject(cause);
          }
        }
      )
    );
  }
  return original(input, init);
};
