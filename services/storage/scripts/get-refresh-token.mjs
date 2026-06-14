import * as http from "node:http";

const clientId     = "932244149165-l07scquk3dum8mfoo170lk393j8mdjh4.apps.googleusercontent.com";
const clientSecret = "***REMOVED***";
const redirectUri  = "http://localhost:4242";
const scope        = "https://www.googleapis.com/auth/drive";

const authUrl =
  `https://accounts.google.com/o/oauth2/v2/auth` +
  `?client_id=${encodeURIComponent(clientId)}` +
  `&redirect_uri=${encodeURIComponent(redirectUri)}` +
  `&response_type=code` +
  `&scope=${encodeURIComponent(scope)}` +
  `&access_type=offline` +
  `&prompt=consent`;

console.log("Open this URL in your browser:\n");
console.log(authUrl);
console.log("\nWaiting for Google to redirect back...");

const code = await new Promise((resolve, reject) => {
  const server = http.createServer((req, res) => {
    const url    = new URL(req.url, "http://localhost:4242");
    const code   = url.searchParams.get("code");
    const error  = url.searchParams.get("error");

    res.writeHead(200, { "Content-Type": "text/html" });
    if (code) {
      res.end("<h2>Authorization successful — you can close this tab.</h2>");
      server.close();
      resolve(code);
    } else {
      res.end(`<h2>Authorization failed: ${error}</h2>`);
      server.close();
      reject(new Error(`OAuth error: ${error}`));
    }
  });
  server.listen(4242, "localhost");
});

const res = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    code,
    client_id:     clientId,
    client_secret: clientSecret,
    redirect_uri:  redirectUri,
    grant_type:    "authorization_code",
  }).toString(),
});

const data = await res.json();

if (!res.ok) {
  console.error("Token exchange failed:", JSON.stringify(data, null, 2));
  process.exit(1);
}

console.log("\nAdd these to your .env:\n");
console.log(`GOOGLE_OAUTH_CLIENT_ID=${clientId}`);
console.log(`GOOGLE_OAUTH_CLIENT_SECRET=${clientSecret}`);
console.log(`GOOGLE_REFRESH_TOKEN=${data.refresh_token}`);
