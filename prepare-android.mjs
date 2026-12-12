import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const webDir = path.join(rootDir, 'www');
const androidAppDir = path.join(rootDir, 'android', 'app', 'src', 'main');

// Danh sách tệp web gốc cần đóng gói vào thư mục www/
const staticFiles = [
  'index.html',
  'manifest.json',
  'service-worker.js',
  'icon-192.png',
  'icon-512.png'
];

// Danh sách quyền Android cần thiết cho thông báo nền, báo thức chuẩn giờ và rung phản hồi
const requiredPermissions = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE'
];

// 1. Tạo mới thư mục www/ và sao chép các tệp web offline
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
    } else {
      console.warn(`[Cảnh báo] Không tìm thấy ${file}, bỏ qua.`);
    }
  }
}

// 2. Gắn icon-512.png làm biểu tượng chính của ứng dụng Android
function updateAndroidIcons() {
  const iconSrc = path.join(rootDir, 'icon-512.png');
  const resDir = path.join(androidAppDir, 'res');

  if (!fs.existsSync(iconSrc) || !fs.existsSync(resDir)) {
    return;
  }

  // Xóa cấu hình adaptive icon mặc định của Capacitor để hiển thị đúng icon PNG của bạn
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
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
    const targetDir = path.join(resDir, density);
    if (fs.existsSync(targetDir)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_round.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
    }
  }

  console.log('[OK] Đã cập nhật biểu tượng Android từ icon-512.png');
}

// 3. Tự động chèn quyền Android vào AndroidManifest.xml (không chèn trùng lặp)
function patchAndroidManifest() {
  const manifestPath = path.join(androidAppDir, 'AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) {
    return;
  }

  let content = fs.readFileSync(manifestPath, 'utf8');
  const missingTags = requiredPermissions
    .filter((perm) => !content.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);

  if (missingTags.length === 0) {
    console.log('[OK] AndroidManifest.xml đã đủ các quyền cần thiết.');
    return;
  }

  const appTagMatch = content.match(/<application\b/);
  if (!appTagMatch || appTagMatch.index === undefined) {
    throw new Error('Không tìm thấy thẻ <application> trong AndroidManifest.xml');
  }

  const insertBlock = `${missingTags.join('\n')}\n\n    `;
  content =
    content.slice(0, appTagMatch.index) +
    insertBlock +
    content.slice(appTagMatch.index);

  fs.writeFileSync(manifestPath, content, 'utf8');
  console.log(`[OK] Đã thêm ${missingTags.length} quyền vào AndroidManifest.xml`);
}

// Thực thi tuần tự
try {
  prepareWebAssets();
  if (fs.existsSync(androidAppDir)) {
    updateAndroidIcons();
    patchAndroidManifest();
  } else {
    console.log('[Info] Chưa có thư mục android/, mới chuẩn bị xong www/.');
  }
} catch (error) {
  console.error('[Lỗi prepare-android]:', error.message);
  process.exit(1);
}
