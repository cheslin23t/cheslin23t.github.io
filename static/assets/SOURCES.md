# Portfolio assets and sources

BadAvo screenshots were supplied by Colin Heslin in this chat on October 24, 2026 (New York time). Display order: Home, About, Settings. Files badavo-home.png, badavo-about.png, and badavo-settings.png preserve the attached 942 × 2048 PNG images without pixel edits. Rounding, borders, and sizing are applied in CSS. These replace the older App Store captures; the current screenshots are not described as published App Store assets. Preserve their original interface colors in either portfolio theme.

The CPU overview is generated from the actual exported schematic. See ../../cpu/README.md for source, checksum, and measured recording provenance.

Fonts: Manrope (400/500/600/700) and IBM Plex Mono (400), served locally. See fonts/Manrope-OFL.txt and fonts/IBM-Plex-LICENSE.txt. Downloaded from Google Fonts. No remote font or image requests are needed at runtime.

Printed storefront artwork: static/embed.png from cheslin23t/3D-Printing-Order-Management, deployed branch copilot/turn-website-into-github-pages at commit 552917aef70032cbc19141b55f9d2d8d39fe5a55. Saved unchanged as printed-storefront.png (919 × 535). Original source: https://github.com/cheslin23t/3D-Printing-Order-Management/blob/552917aef70032cbc19141b55f9d2d8d39fe5a55/static/embed.png . This is the project's existing storefront artwork, not an AI-generated recreation. Its original warm colors stay unchanged in either portfolio theme.

The Storefront tab on the Printed project page can load the [original GitHub Pages embed](https://ches.dev/3D-Printing-Order-Management/index.html?embed=1). The local review uses the unchanged cover artwork instead. The custom vase and sample order are separate, in-browser demonstrations. They cannot submit a real order.

The original favicon uses a vector c-and-dot mark with a 64px PNG fallback. The portfolio wordmark, app icons and control glyphs are locally authored SVGs.

## New illustrations and data

The Dawn and Dusk panoramas, Tide, Ember, Riviera and Summit wallpapers, and avocado backdrop were generated for this design. These are illustrative scenes. The BadAvo phone screens and the CPU schematic render remain separate original artifacts. The Booking artwork and the Convert sample in the services repository use the same scenes.

The globe uses [Natural Earth 1:110m land](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), a [public-domain dataset](https://www.naturalearthdata.com/about/terms-of-use/). Run `python3 tests/tools/land-index.py ne_110m_land.geojson` to rebuild the quantized longitude spans in `static/desk/land.json`.

The BadAvo teaching example derives a compact index from the public file names in the [Hass avocado dataset, version 1](https://doi.org/10.17632/3xd9n945v8.1) by Pedro Xavier, Pedro Rodrigues and Cristina L. M. Silva (2024), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The index groups the 14,710 names by 478 fruit IDs, storage group and observation day. Each day has two views, and missing days retain a gap. No dataset photographs are bundled. `python3 tests/tools/hass-index.py --fetch` rebuilds the table using the public file metadata. The seeded train/test splits demonstrate overlap across samples and do not measure model accuracy or reconstruct the training run.

The portfolio and service workspaces use [qrcode-generator 2.0.4](https://www.npmjs.com/package/qrcode-generator/v/2.0.4) by Kazuhiko Arase. The unbundled ES module and MIT notice are in `static/desk/vendor/qr.js` and `images/public/qr.js`. The services repository also includes a variable Manrope font under its supplied OFL in `images/public/manrope-LICENSE.txt`.
