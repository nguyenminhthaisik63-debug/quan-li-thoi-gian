import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const webDir = path.join(rootDir, 'www');
const androidAppDir = path.join(rootDir, 'android', 'app', 'src', 'main');

const staticFiles = [
  'index.html',
  'manifest.json',
  'service-worker.js',
  'icon-192.png',
  'icon-512.png'
];

const requiredPermissions = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE'
];

function prepareWebAssets() {
  const indexPath = path.join(rootDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error('Không tìm thấy index.html ở thư mục gốc dự án!');
  }
  fs.rmSync(webDir, { recursive: true, force: true });
  fs.mkdirSync(webDir, { recursive: true });
  for (const file of staticFiles) {
    const src = path.join(rootDir, file);
    const dest = path.join(webDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`[OK] Đã sao chép ${file} -> www/${file}`);
    }
  }
}

function updateAndroidIcons() {
  const iconSrc = path.join(rootDir, 'icon-512.png');
  const resDir = path.join(androidAppDir, 'res');
  if (!fs.existsSync(iconSrc) || !fs.existsSync(resDir)) return;
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  if (fs.existsSync(anyDpiDir)) fs.rmSync(anyDpiDir, { recursive: true, force: true });
  for (const density of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi']) {
    const targetDir = path.join(resDir, density);
    if (fs.existsSync(targetDir)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_round.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
    }
  }
  console.log('[OK] Đã cập nhật biểu tượng Android từ icon-512.png');
}

function patchAndroidManifest() {
  const manifestPath = path.join(androidAppDir, 'AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) return;
  let content = fs.readFileSync(manifestPath, 'utf8');
  const missingTags = requiredPermissions
    .filter((perm) => !content.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);
  if (missingTags.length === 0) return;
  const appTagMatch = content.match(/<application\b/);
  if (!appTagMatch || appTagMatch.index === undefined) {
    throw new Error('Không tìm thấy thẻ <application> trong AndroidManifest.xml');
  }
  const insertBlock = `${missingTags.join('\n')}\n\n    `;
  content = content.slice(0, appTagMatch.index) + insertBlock + content.slice(appTagMatch.index);
  fs.writeFileSync(manifestPath, content, 'utf8');
  console.log(`[OK] Đã thêm ${missingTags.length} quyền vào AndroidManifest.xml`);
}

try {
  prepareWebAssets();
  if (fs.existsSync(androidAppDir)) {
    updateAndroidIcons();
    patchAndroidManifest();
  }
} catch (error) {
  console.error('[Lỗi prepare-android]:', error.message);
  process.exit(1);
}
