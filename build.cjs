const fs = require('node:fs');

fs.mkdirSync('dist/media', { recursive: true });
for (const file of ['index.html', 'app.js', 'style.css', 'data.js', 'snapshot.js']) {
  fs.copyFileSync(file, `dist/${file}`);
}
for (const file of fs.readdirSync('media')) {
  fs.copyFileSync(`media/${file}`, `dist/media/${file}`);
}
