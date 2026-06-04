const http = require('http');

function startHealthServer() {
  const port = process.env.PORT || 3000;

  http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
  }).listen(port, () => {
    console.log(`🌐 헬스체크 서버 실행 중: port ${port}`);
  });
}

module.exports = { startHealthServer };
