# Third-Party Notices

This project includes software developed by third parties. This file lists the licenses and attributions for all third-party dependencies.

## Project License

This project is licensed under the **GPL-3.0-or-later** license. See [LICENSE](LICENSE) for details.

## Internal Crates (GPL-3.0-or-later)

The following crates are part of this project and are licensed under GPL-3.0-or-later:

- larp
- larp-core
- larp-deflate
- larp-formats
- larp-game
- larp-gpu
- larp-hle
- larp-loader
- larp-opus
- larp-pe
- larp-pipeline
- larp-shader
- larp-tracy
- larp-ultrawide (license not specified / N/A)

## External Dependencies

### Apache-2.0 OR MIT

The following crates are licensed under Apache-2.0 OR MIT:

- anstream
- anstyle
- anstyle-parse
- anstyle-query
- anstyle-wincon
- anyhow
- arrayvec
- cfg-if
- clap
- clap_builder
- clap_derive
- clap_lex
- colorchoice
- cpufeatures
- heck
- is_terminal_polyfill
- lazy_static
- libc
- log
- object
- once_cell
- once_cell_polyfill
- pin-project-lite
- proc-macro2
- quote
- regex-automata
- regex-syntax
- smallvec
- syn
- thiserror
- thiserror-impl
- thread_local
- utf8parse
- windows
- windows-collections
- windows-core
- windows-future
- windows-implement
- windows-interface
- windows-link
- windows-numerics
- windows-result
- windows-strings
- windows-sys
- windows-threading

### (Apache-2.0 OR MIT) AND Unicode-3.0

- unicode-ident

### Apache-2.0 OR Apache-2.0 WITH LLVM-exception OR CC0-1.0

- blake3

### Apache-2.0 OR CC0-1.0 OR MIT-0

- constant_time_eq

### Apache-2.0 OR MIT OR Zlib

- miniz_oxide

### BSD-3-Clause

- opus-pure

### MIT

- iced-x86
- libmimalloc-sys
- matchers
- mimalloc
- nu-ansi-term
- sharded-slab
- strsim
- tracing
- tracing-attributes
- tracing-core
- tracing-log
- tracing-subscriber
- valuable

### MIT OR Unlicense

- aho-corasick
- memchr
- same-file
- walkdir
- winapi-util

### Zlib

- zlib-rs

### 0BSD OR Apache-2.0 OR MIT

- adler2

## Tauri Launcher Dependencies (Frontend)

The Tauri launcher frontend (in `launcher/`) uses the following key dependencies:

### Core Framework
- @tauri-apps/api (MIT)
- @tauri-apps/plugin-dialog (MIT)
- @tauri-apps/plugin-opener (MIT)

### Build Tools
- vite (MIT)
- typescript (Apache-2.0)
- @types/node (MIT)

### UI/Styling
- None (custom CSS)

## System Dependencies

### Windows SDK
- windows-rs crates (Apache-2.0 OR MIT)
- Windows SDK headers and libraries (Microsoft EULA)

### DirectX / DXGI
- Uses Windows DirectX 12 / DXGI APIs (Microsoft EULA)

### NVIDIA Technologies (Optional)
- NVIDIA DLSS SDK (NVIDIA SDK License)
- NVIDIA Streamline SDK (NVIDIA SDK License)
- NVAPI (NVIDIA SDK License)

These are loaded dynamically at runtime if present on the system. They are not bundled.

### AMD Technologies (Optional)
- AMD FidelityFX SDK (MIT)
- AMD FSR (FidelityFX Super Resolution) (MIT)

Loaded dynamically at runtime via `amd_fidelityfx_loader_dx12.dll`.

### Intel Technologies (Optional)
- Intel XeSS SDK (Apache-2.0)
- Intel XeFG SDK (Apache-2.0)

Loaded dynamically at runtime if present.

## Attribution

### mimalloc
```
Copyright (c) Microsoft Corporation. All rights reserved.
Licensed under the MIT license.
```

### iced-x86
```
Copyright 2019-2023 iced-x86 authors
Licensed under the MIT license.
```

### opus-pure
```
Copyright (c) 2023, the opus-pure contributors
Licensed under BSD-3-Clause.
```

### zlib-rs
```
Copyright (c) 2019-2023 zlib-rs contributors
Licensed under Zlib license.
```

### blake3
```
Copyright 2020 BLAKE3 authors
Licensed under Apache-2.0 OR Apache-2.0 WITH LLVM-exception OR CC0-1.0.
```

### object
```
Copyright (c) 2018-2023 object contributors
Licensed under Apache-2.0 OR MIT.
```

### windows-rs
```
Copyright (c) Microsoft Corporation. All rights reserved.
Licensed under Apache-2.0 OR MIT.
```

### clap
```
Copyright (c) 2015-2023 clap contributors
Licensed under Apache-2.0 OR MIT.
```

### tracing
```
Copyright (c) 2019-2023 tracing contributors
Licensed under MIT.
```

### thiserror
```
Copyright (c) 2020-2023 thiserror contributors
Licensed under Apache-2.0 OR MIT.
```

### anyhow
```
Copyright (c) 2019-2023 anyhow contributors
Licensed under Apache-2.0 OR MIT.
```

### regex
```
Copyright (c) 2017-2023 regex contributors
Licensed under Apache-2.0 OR MIT.
```

### syn / quote / proc-macro2
```
Copyright (c) 2015-2023 syn/quote/proc-macro2 contributors
Licensed under Apache-2.0 OR MIT.
```

### smallvec
```
Copyright (c) 2017-2023 smallvec contributors
Licensed under Apache-2.0 OR MIT.
```

### once_cell
```
Copyright (c) 2017-2023 once_cell contributors
Licensed under Apache-2.0 OR MIT.
```

### walkdir / same-file
```
Copyright (c) 2014-2023 walkdir/same-file contributors
Licensed under MIT OR Unlicense.
```

### memchr / aho-corasick
```
Copyright (c) 2017-2023 memchr/aho-corasick contributors
Licensed under MIT OR Unlicense.
```

## License Texts

### GPL-3.0-or-later

Full text: https://www.gnu.org/licenses/gpl-3.0.html

### Apache-2.0

Full text: https://www.apache.org/licenses/LICENSE-2.0

### MIT

Full text: https://opensource.org/licenses/MIT

### BSD-3-Clause

Full text: https://opensource.org/licenses/BSD-3-Clause

### Zlib

Full text: https://opensource.org/licenses/Zlib

### Unicode-3.0

Full text: https://www.unicode.org/copyright.html

### CC0-1.0

Full text: https://creativecommons.org/publicdomain/zero/1.0/

### Apache-2.0 WITH LLVM-exception

Full text: https://llvm.org/LICENSE.txt

### MIT-0

Full text: https://opensource.org/licenses/MIT-0

### Unlicense

Full text: http://unlicense.org/

---

*This file was generated automatically. Run `cargo license --avoid-build-deps` to regenerate.*