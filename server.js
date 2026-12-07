const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 4173;
const SITE_DIR = __dirname;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4"
};

const server = http.createServer((req, res) => {
  const reqPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const filePath = path.join(SITE_DIR, reqPath);
  if (!filePath.startsWith(SITE_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || "application/octet-stream";

    if (ext === ".mp4" && req.headers.range) {
      const parts = req.headers.range.replace(/bytes=/, "").split("-");
      const start = Math.max(0, parseInt(parts[0], 10) || 0);
      const end = parts[1] ? Math.min(stat.size - 1, parseInt(parts[1], 10)) : stat.size - 1;
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType
      });
      if (req.method === "HEAD") return res.end();
      const rs = fs.createReadStream(filePath, { start, end });
      rs.on("error", () => { if (!res.headersSent) res.writeHead(503); res.end(); });
      res.on("close", () => rs.destroy());
      return rs.pipe(res);
    }

    const headers = { "Content-Type": contentType, "Content-Length": stat.size };
    if (ext === ".mp4") headers["Accept-Ranges"] = "bytes";
    res.writeHead(200, headers);
    if (req.method === "HEAD") return res.end();
    const rs = fs.createReadStream(filePath);
    rs.on("error", () => { if (!res.headersSent) res.writeHead(503); res.end(); });
    res.on("close", () => rs.destroy());
    rs.pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`PSG Tech site running at http://localhost:${PORT}`);
});
