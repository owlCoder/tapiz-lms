import { execFileSync } from "node:child_process";
import { chmod, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Creates a throwaway CA and a MySQL server certificate for compose.aiven-free.yaml, so the
// local API connects the way it does to Aiven: DB_SSL=true with a pinned CA and hostname
// verification (rejectUnauthorized). The server cert names 127.0.0.1, localhost and mysql.
// Exits without changes when ops/local-mysql/tls/ already holds a CA.
const directory = join(dirname(fileURLToPath(import.meta.url)), "tls");
await mkdir(directory, { recursive: true });
if ((await readdir(directory)).includes("ca.pem")) {
  console.error("ops/local-mysql/tls/ca.pem already exists; it was left unchanged.");
  process.exit(1);
}

const openssl = (...args) => execFileSync("openssl", args, { cwd: directory, stdio: ["ignore", "ignore", "inherit"] });
openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "825", "-subj", "/CN=Tapiz Local Aiven-like CA",
  "-keyout", "ca-key.pem", "-out", "ca.pem");
await writeFile(join(directory, "server.ext"),
  "basicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:127.0.0.1,DNS:localhost,DNS:mysql\n");
openssl("req", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=mysql", "-keyout", "server-key.pem", "-out", "server.csr");
openssl("x509", "-req", "-in", "server.csr", "-CA", "ca.pem", "-CAkey", "ca-key.pem", "-CAcreateserial",
  "-days", "825", "-extfile", "server.ext", "-out", "server-cert.pem");
await Promise.all(["server.csr", "server.ext", "ca.srl"].map((name) => rm(join(directory, name), { force: true })));
// The container's mysql user (uid 999) must read the key through the bind mount. The CA key
// never leaves this folder and the certificate is valid only for loopback/compose names.
await chmod(join(directory, "server-key.pem"), 0o644);
await chmod(join(directory, "ca-key.pem"), 0o600);
console.log("Created ops/local-mysql/tls/ (CA + server certificate for 127.0.0.1/localhost/mysql).");
