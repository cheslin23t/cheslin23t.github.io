# Portfolio assets and sources

## Printed

The [original storefront artwork](https://github.com/cheslin23t/3D-Printing-Order-Management/blob/552917aef70032cbc19141b55f9d2d8d39fe5a55/static/embed.png) is unchanged in `printed-storefront.png` (919 × 535). The [order form](https://ches.dev/3D-Printing-Order-Management/index.html?embed=1) and [dashboard](https://ches.dev/3D-Printing-Order-Management/prints.html) are browser captures of the public project at 1248 × 726. The dashboard uses the example data shipped with the published site.

The interactive preview uses the customer markup and styles in [the published revision of Printed](https://github.com/cheslin23t/3D-Printing-Order-Management/tree/09d42915736150b60b7a4f19fe62447118f2c7fa). The files in `projects/printed/storefront/` omit login, back-office pages, analytics and remote calls. The original controls switch fields using local JavaScript. A sandbox, a content security policy and a submit handler keep the example within the page. Scrolling, focus, reduced motion and small screen handling are adapted for the viewer. The [original Flask route](https://github.com/cheslin23t/3D-Printing-Order-Management/blob/main/modules/orders/index.py) is linked for inspection.

The local order review in `projects/printed/queue.mjs` follows [Printed’s administrative routes](https://github.com/cheslin23t/3D-Printing-Order-Management/blob/main/modules/admin/index.py#L106-L216). The original screenshots remain unchanged. The queue uses illustrative requests and implements the pending, approve, deny, active and hide operations in memory. Model ID 6749943 is the example in the original customer form. No staff or customer account is involved.

The preview contains a local CSS subset of Bootstrap 5.3.3 and the original Hubot Sans Medium Wide and SemiBold Wide faces in `fonts.css`. See [Bootstrap’s license](../../projects/printed/storefront/bootstrap-LICENSE.txt) and the [Hubot Sans OFL](../../projects/printed/storefront/hubot-LICENSE.txt).

## BadAvo, CPU V2 and JB-X

Colin supplied the BadAvo Home, About and Settings screenshots on October 24, 2026. The three 942 × 2048 PNGs remain unchanged. The homepage serves half-resolution WebP copies of the same screens. Their links lead to the full originals. The interface colors stay the same in either appearance.

The CPU overview comes from the exported schematic. [CPU documentation](../../cpu/README.md) covers its checksum and the measured recordings.

The JB-X help lookup uses the seven command declarations and 21 aliases in [sys.py and values.py](https://github.com/cheslin23t/JBCL-Commandline-CLI/tree/e8ea1d90172bec3f6f390c92f8e32978f1a0d036/modules). The two declarations of `calc` point to different functions. [The Python registry](https://github.com/cheslin23t/JBCL-Commandline-CLI/blob/e8ea1d90172bec3f6f390c92f8e32978f1a0d036/util/registry.py#L31-L33) keeps the last one. The browser illustrates both import orders with local metadata.

## Portfolio interface

Manrope and IBM Plex Mono are served locally. See [Manrope’s OFL](fonts/Manrope-OFL.txt) and [IBM Plex’s license](fonts/IBM-Plex-LICENSE.txt). The site uses the original c-and-dot favicon. Interface and Quick Search glyphs use a [Lucide 0.468.0](https://www.npmjs.com/package/lucide-static/v/0.468.0) subset under the [supplied license](Lucide-LICENSE.txt).

The four opening photographs are by Colin Heslin. The Adirondack High Peaks and Gothics views were taken on August 9, 2026, and the Catskills view on February 21, 2025. Colin supplied the season and location for the sunset at Baha Mar in Nassau in summer 2023. The sunset uses the panoramic edit of his photograph. Public WebP copies omit camera metadata and coordinates. The photo viewer uses local capture times when known.

## Public data

The globe uses [Natural Earth 1:110m land](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), a [public-domain dataset](https://www.naturalearthdata.com/about/terms-of-use/). Run `python3 tests/tools/land-index.py ne_110m_land.geojson` to rebuild the quantized longitude spans in `static/desk/land.json`.

The BadAvo teaching example derives a compact index from the public file names in the [Hass avocado dataset, version 1](https://doi.org/10.17632/3xd9n945v8.1) by Pedro Xavier, Pedro Rodrigues and Cristina L. M. Silva (2024), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The index groups the 14,710 names by 478 fruit IDs, storage group and observation day. Each day has two views, and missing days retain a gap. No dataset photographs are bundled. `python3 tests/tools/hass-index.py --fetch` rebuilds the table using the public file metadata. The seeded train/test splits demonstrate overlap across samples and do not measure model accuracy or reconstruct the training run.
