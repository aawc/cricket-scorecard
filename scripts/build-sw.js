import fs from 'fs';
import path from 'path';
import { resolveReleaseMetadata, injectServiceWorkerCacheName } from './release-metadata.js';

const distDir = './dist';
const swFile = path.join(distDir, 'sw.js');

function getFilesRecursively(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
            results = results.concat(getFilesRecursively(fullPath));
        } else {
            const relative = path.relative(distDir, fullPath);
            if (relative !== 'sw.js' && !relative.startsWith('.')) {
                // Use relative path with forward slashes
                results.push(relative.replace(/\\/g, '/'));
            }
        }
    });
    return results;
}

if (fs.existsSync(swFile)) {
    const assets = [
        './',
        'index.html',
        ...getFilesRecursively(distDir)
    ];
    // Remove duplicates if any
    const uniqueAssets = Array.from(new Set(assets));
    
    let swContent = fs.readFileSync(swFile, 'utf8');
    const { appVersion } = resolveReleaseMetadata({ repoDir: process.cwd() });

    const assetsString = JSON.stringify(uniqueAssets, null, 4);
    const assetsRe = /const ASSETS = \[[^]*?\];/;
    if (!assetsRe.test(swContent)) {
        throw new Error('Could not locate ASSETS anchor in dist/sw.js.');
    }
    swContent = swContent.replace(
        assetsRe,
        () => `const ASSETS = ${assetsString};`
    );
    swContent = injectServiceWorkerCacheName(swContent, appVersion);

    fs.writeFileSync(swFile, swContent);
    console.log(`Successfully injected ${uniqueAssets.length} assets and CACHE_NAME cricket-scorecard-${appVersion} into dist/sw.js`);
} else {
    console.error("dist/sw.js not found!");
    process.exit(1);
}
