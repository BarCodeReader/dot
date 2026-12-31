#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_NAME="Dot"
APP_BUNDLE="${SCRIPT_DIR}/${APP_NAME}.app"
CONTENTS_DIR="${APP_BUNDLE}/Contents"
MACOS_DIR="${CONTENTS_DIR}/MacOS"
RESOURCES_DIR="${CONTENTS_DIR}/Resources"
WEB_SRC_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WEB_DST_DIR="${RESOURCES_DIR}/web"
SRC="${SCRIPT_DIR}/DotApp.swift"
TMP_BUILD="${SCRIPT_DIR}/.build_tmp"

rm -rf "${APP_BUNDLE}" "${TMP_BUILD}"
mkdir -p "${MACOS_DIR}" "${RESOURCES_DIR}" "${WEB_DST_DIR}" "${TMP_BUILD}"

# Embed static web assets + mqtt.min.js + supabase sync + calendar + leaderboard + fishing-art + version.json so Dot.app works standalone
cp "${WEB_SRC_DIR}/index.html" "${WEB_SRC_DIR}/styles.css" "${WEB_SRC_DIR}/app.js" "${WEB_SRC_DIR}/fishing-art.js" "${WEB_SRC_DIR}/fish-atlas.webp" "${WEB_SRC_DIR}/ice-scene.webp" "${WEB_SRC_DIR}/themes.js" "${WEB_SRC_DIR}/special-effects.js" "${WEB_SRC_DIR}/special-event.html" "${WEB_SRC_DIR}/special-event.js" "${WEB_SRC_DIR}/special-overlay.html" "${WEB_SRC_DIR}/supabase-config.js" "${WEB_SRC_DIR}/supabase-sync.js" "${WEB_SRC_DIR}/calendar.html" "${WEB_SRC_DIR}/calendar.css" "${WEB_SRC_DIR}/calendar.js" "${WEB_SRC_DIR}/leaderboard.html" "${WEB_SRC_DIR}/leaderboard.css" "${WEB_SRC_DIR}/leaderboard.js" "${WEB_SRC_DIR}/mqtt.min.js" "${WEB_SRC_DIR}/version.json" "${WEB_DST_DIR}/"

echo "Compiling ${APP_NAME}..."
BIN_ARM64="${TMP_BUILD}/${APP_NAME}_arm64"
BIN_X86="${TMP_BUILD}/${APP_NAME}_x86_64"

swiftc -O -target arm64-apple-macos12.0 "${SRC}" -framework AppKit -framework WebKit -framework Carbon -o "${BIN_ARM64}"

if swiftc -O -target x86_64-apple-macos12.0 "${SRC}" -framework AppKit -framework WebKit -framework Carbon -o "${BIN_X86}" 2>/dev/null; then
  lipo -create "${BIN_ARM64}" "${BIN_X86}" -output "${MACOS_DIR}/${APP_NAME}"
  echo "Built Universal Binary (arm64 + x86_64)."
else
  cp "${BIN_ARM64}" "${MACOS_DIR}/${APP_NAME}"
  echo "Built native arm64 binary."
fi
chmod +x "${MACOS_DIR}/${APP_NAME}"

# Generate minimalist light-mode AppIcon.icns using pure CoreGraphics (headless-safe)
ICONSET="${TMP_BUILD}/AppIcon.iconset"
mkdir -p "${ICONSET}"
cat > "${TMP_BUILD}/gen_icon.swift" << 'EOF'
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let outDir = CommandLine.arguments[1]
let sizes: [(Int, String)] = [
    (16, "icon_16x16.png"),
    (32, "icon_16x16@2x.png"),
    (32, "icon_32x32.png"),
    (64, "icon_32x32@2x.png"),
    (128, "icon_128x128.png"),
    (256, "icon_128x128@2x.png"),
    (256, "icon_256x256.png"),
    (512, "icon_256x256@2x.png"),
    (512, "icon_512x512.png"),
    (1024, "icon_512x512@2x.png"),
]

let cs = CGColorSpaceCreateDeviceRGB()

for (px, filename) in sizes {
    let s = CGFloat(px)
    guard let ctx = CGContext(
        data: nil,
        width: px,
        height: px,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { continue }

    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)

    // Warm off-white macOS rounded squircle background
    let pad = s * 0.08
    let bgRect = CGRect(x: pad, y: pad, width: s - pad * 2, height: s - pad * 2)
    let bgPath = CGPath(roundedRect: bgRect, cornerWidth: s * 0.22, cornerHeight: s * 0.22, transform: nil)
    ctx.setFillColor(red: 0.975, green: 0.97, blue: 0.956, alpha: 1.0)
    ctx.addPath(bgPath)
    ctx.fillPath()
    ctx.setStrokeColor(red: 0.14, green: 0.13, blue: 0.12, alpha: 0.10)
    ctx.setLineWidth(max(1.0, s * 0.012))
    ctx.addPath(bgPath)
    ctx.strokePath()

    // Warm sunlit halo behind the white orb (cozy lamp aesthetic, zero red-dot anxiety)
    let haloD = s * 0.72
    let haloRect = CGRect(x: (s - haloD) / 2, y: (s - haloD) / 2, width: haloD, height: haloD)
    ctx.setFillColor(red: 0.96, green: 0.74, blue: 0.44, alpha: 0.24)
    ctx.fillEllipse(in: haloRect)

    // Soft white center orb with subtle shadow
    let orbD = s * 0.54
    let orbRect = CGRect(x: (s - orbD) / 2, y: (s - orbD) / 2, width: orbD, height: orbD)
    ctx.saveGState()
    ctx.setShadow(
        offset: CGSize(width: 0, height: -s * 0.02),
        blur: s * 0.06,
        color: CGColor(red: 0.94, green: 0.68, blue: 0.36, alpha: 0.35)
    )
    ctx.setFillColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 1.0)
    ctx.fillEllipse(in: orbRect)
    ctx.restoreGState()

    // Sage-green center dot
    let gD = s * 0.10
    let gRect = CGRect(x: (s - gD) / 2, y: (s - gD) / 2, width: gD, height: gD)
    ctx.setFillColor(red: 0.41, green: 0.71, blue: 0.49, alpha: 1.0)
    ctx.fillEllipse(in: gRect)

    // Delicate floating warm stardust particles around orb
    let sparkles: [(CGFloat, CGFloat, CGFloat)] = [
        (0.24, 0.74, 0.036),
        (0.77, 0.76, 0.044),
        (0.80, 0.30, 0.032),
        (0.22, 0.34, 0.028),
    ]
    for (fx, fy, fr) in sparkles {
        let pd = s * fr * 2
        ctx.setFillColor(red: 0.96, green: 0.70, blue: 0.38, alpha: 0.9)
        ctx.fillEllipse(in: CGRect(x: s * fx - pd / 2, y: s * fy - pd / 2, width: pd, height: pd))
    }

    if let cgImg = ctx.makeImage() {
        let url = URL(fileURLWithPath: "\(outDir)/\(filename)") as CFURL
        if let dest = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil) {
            CGImageDestinationAddImage(dest, cgImg, nil)
            CGImageDestinationFinalize(dest)
        }
    }
}
EOF

swift "${TMP_BUILD}/gen_icon.swift" "${ICONSET}"
python3 - "${ICONSET}" "${RESOURCES_DIR}/AppIcon.icns" << 'PYEOF'
import os, struct, sys

iconset, out_icns = sys.argv[1], sys.argv[2]
mapping = [
    (b'icp4', 'icon_16x16.png'),
    (b'icp5', 'icon_32x32.png'),
    (b'ic11', 'icon_16x16@2x.png'),
    (b'ic12', 'icon_32x32@2x.png'),
    (b'ic07', 'icon_128x128.png'),
    (b'ic13', 'icon_128x128@2x.png'),
    (b'ic08', 'icon_256x256.png'),
    (b'ic14', 'icon_256x256@2x.png'),
    (b'ic09', 'icon_512x512.png'),
    (b'ic10', 'icon_512x512@2x.png'),
]
chunks = []
for tag, fname in mapping:
    p = os.path.join(iconset, fname)
    if os.path.exists(p):
        data = open(p, 'rb').read()
        chunks.append(tag + struct.pack('>I', len(data) + 8) + data)
body = b''.join(chunks)
with open(out_icns, 'wb') as f:
    f.write(b'icns' + struct.pack('>I', len(body) + 8) + body)
PYEOF

cat > "${CONTENTS_DIR}/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleDisplayName</key>
  <string>Dot</string>
  <key>CFBundleExecutable</key>
  <string>Dot</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.jkcp.dot</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Dot</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.21.2</string>
  <key>CFBundleVersion</key>
  <string>52</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>LSUIElement</key>
  <true/>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsArbitraryLoads</key>
    <true/>
  </dict>
</dict>
</plist>
EOF

codesign --force --deep --sign - "${APP_BUNDLE}" >/dev/null 2>&1 || true
rm -rf "${TMP_BUILD}"

ZIP_PATH="${SCRIPT_DIR}/${APP_NAME}.zip"
rm -f "${ZIP_PATH}"
ditto -c -k --sequesterRsrc --keepParent "${APP_BUNDLE}" "${ZIP_PATH}"
cp "${ZIP_PATH}" "${WEB_SRC_DIR}/${APP_NAME}.zip"

echo "Done: ${APP_BUNDLE}"
echo "Zip : ${ZIP_PATH} (also copied to ${WEB_SRC_DIR}/${APP_NAME}.zip for GitHub Pages auto-update)"
du -sh "${APP_BUNDLE}" "${ZIP_PATH}"
