import { execFile, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const require = createRequire(import.meta.url);
const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const wranglerCli = join(dirname(require.resolve("wrangler/package.json")), "bin/wrangler.js");
const execFileAsync = promisify(execFile);

async function wranglerJson(args, env) {
  try {
    const { stdout } = await execFileAsync(process.execPath, [wranglerCli, ...args, "--json"], {
      cwd: projectRoot,
      env,
      windowsHide: true,
      timeout: 60_000,
      maxBuffer: 1024 * 1024
    });
    return JSON.parse(stdout);
  } catch {
    // 凭据命令的输出不写入日志，避免意外泄露 Token。
    throw new Error("无法读取 Cloudflare 登录信息，请先执行 npx.cmd wrangler login，或设置账户 ID 和 API Token。");
  }
}

async function main() {
  const env = { ...process.env };
  if (!env.CLOUDFLARE_ACCOUNT_ID) {
    const identity = await wranglerJson(["whoami"], env);
    if (identity.accounts?.length !== 1) {
      throw new Error("无法唯一确定 Cloudflare 账户，请设置 CLOUDFLARE_ACCOUNT_ID 后重试。");
    }
    env.CLOUDFLARE_ACCOUNT_ID = identity.accounts[0].id;
  }
  if (!env.CLOUDFLARE_API_TOKEN) {
    const credentials = await wranglerJson(["auth", "token"], env);
    if (!["oauth", "api_token"].includes(credentials.type) || !credentials.token) {
      throw new Error("需要 Cloudflare OAuth 或 API Token 登录。");
    }
    env.CLOUDFLARE_API_TOKEN = credentials.token;
  }

  // 仅在迁移子进程内传递凭据，不打印 Token，也不写入文件。
  const child = spawn(process.execPath, [
    require.resolve("emdash/cli"),
    "migrate",
    "--manifest", ".emdash/migrations.json",
    "--cloudflare-config", "cloudflare.config.ts",
    ...process.argv.slice(2)
  ], { cwd: projectRoot, env, stdio: "inherit", windowsHide: true });
  child.on("error", () => {
    console.error("无法启动 EmDash 迁移命令。");
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
