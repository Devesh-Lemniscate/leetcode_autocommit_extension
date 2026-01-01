import { existsSync, mkdirSync, copyFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

const filesToCopy = [
  { src: 'manifest.json', dest: 'dist/manifest.json' },
  { src: 'popup/popup.html', dest: 'dist/popup/popup.html' },
  { src: 'popup/popup.css', dest: 'dist/popup/popup.css' },
];

const dirsToCopy = [
  { src: 'assets', dest: 'dist/assets' }
];

// Ensure dist directories exist
const dirs = ['dist', 'dist/popup', 'dist/assets', 'dist/src', 'dist/src/services', 'dist/src/utils', 'dist/src/types'];
dirs.forEach(dir => {
  const fullPath = join(rootDir, dir);
  if (!existsSync(fullPath)) {
    mkdirSync(fullPath, { recursive: true });
  }
});

// Copy individual files
filesToCopy.forEach(({ src, dest }) => {
  const srcPath = join(rootDir, src);
  const destPath = join(rootDir, dest);
  if (existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`Copied ${src} -> ${dest}`);
  }
});

// Copy directories
dirsToCopy.forEach(({ src, dest }) => {
  const srcPath = join(rootDir, src);
  const destPath = join(rootDir, dest);
  if (existsSync(srcPath)) {
    readdirSync(srcPath).forEach(file => {
      copyFileSync(join(srcPath, file), join(destPath, file));
      console.log(`Copied ${join(src, file)} -> ${join(dest, file)}`);
    });
  }
});

console.log('Assets copied successfully!');
