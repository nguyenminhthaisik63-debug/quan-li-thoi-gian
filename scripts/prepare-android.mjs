import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const webDir = path.join(rootDir, 'www');

const staticFiles = [
  'index.html',
  'manifest.json',
  'service-worker.js',
  'icon-192.png',
  'icon-512.png'
];

// 1. Tạo thư mục www/ và sao chép các tệp web
fs.rmSync(webDir, { recursive: true, force: true });
fs.mkdirSync(webDir, { recursive: true });

for (const file of staticFiles) {
  const src = path.join(rootDir, file);
  const dest = path.join(webDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${file} -> www/${file}`);
  } else {
    console.warn(`Warning: ${file} not found in root directory.`);
  }
}

// 2. Cập nhật biểu tượng ứng dụng Android từ icon-512.png
const iconSrc = path.join(rootDir, 'icon-512.png');
const androidResDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');

if (fs.existsSync(iconSrc) && fs.existsSync(androidResDir)) {
  const anyDpiDir = path.join(androidResDir, 'mipmap-anydpi-v26');
  if (fs.existsSync(anyDpiDir)) {
    fs.rmSync(anyDpiDir, { recursive: true, force: true });
  }

  const densities = [
    'mipmap-mdpi',
    'mipmap-hdpi',
    'mipmap-xhdpi',
    'mipmap-xxhdpi',
    'mipmap-xxxhdpi'
  ];

  for (const density of densities) {
    const targetDir = path.join(androidResDir, density);
    if (fs.existsSync(targetDir)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_round.png'));
    }
  }
  console.log('Updated Android launcher icons from icon-512.png');
}
