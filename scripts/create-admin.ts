/**
 * Creates the first (or any additional) Administrator from the server shell.
 *
 *   npm run admin:create
 *   npm run admin:create -- --email owner@example.com --name "Owner Name"
 *
 * The password is typed at a hidden prompt (or supplied through the
 * ADMIN_PASSWORD environment variable for automation). It is never accepted as
 * a command-line argument, so it cannot leak into shell history or process
 * listings. Access to this command requires access to the server itself,
 * which is what makes it a safe bootstrap path: there is no public admin
 * registration anywhere in the web application.
 */
import readline from "node:readline";
import { loadEnv } from "./load-env";

loadEnv();

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Suppress echo of the typed characters.
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
        if (s.includes(question)) process.stdout.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const { db } = await import("../src/lib/db");
  const { createAdminUser } = await import("../src/lib/services/accounts");
  const { passwordSchema, emailSchema } = await import("../src/lib/validation/schemas");

  const existing = await db.user.count({ where: { role: "ADMIN" } });
  console.log(existing === 0 ? "No administrator exists yet. Creating the first one.\n" : `${existing} administrator(s) already exist. Creating an additional one.\n`);

  const email = emailSchema.parse(arg("email") ?? (await ask("Admin e-mail: ")));
  const name = (arg("name") ?? (await ask("Full name: "))).trim();
  if (name.length < 2) throw new Error("Name is required.");

  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await ask("Password (min 10 chars, letters + numbers): ", true);
    const again = await ask("Repeat password: ", true);
    if (password !== again) throw new Error("Passwords do not match.");
  }
  const check = passwordSchema.safeParse(password);
  if (!check.success) throw new Error(check.error.issues[0].message);

  const admin = await createAdminUser({ email, name, password });
  console.log(`\nAdministrator created: ${admin.email}\nSign in at /login.`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error(`\nFailed: ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
