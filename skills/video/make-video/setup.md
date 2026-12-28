# Setup

The one place for installs. Other files link here. Commands are for macOS on Apple Silicon with [Homebrew](https://brew.sh); tier 1 voices need Apple Silicon. Install only what the brief needs: the **Required** rows run every script, the rest are per feature.

## Tools

| Tool | Link | Install | Used by | Need |
|---|---|---|---|---|
| ffmpeg + ffprobe | [ffmpeg.org](https://ffmpeg.org) | `brew install ffmpeg` | every script | Required |
| Bun | [bun.sh](https://bun.sh) | `curl -fsSL https://bun.sh/install \| bash` | `scripts/*.ts` | Required |
| uv | [astral-sh/uv](https://github.com/astral-sh/uv) | `brew install uv` | `onsets.py` (via `check.ts`, `analyze.ts`), beat detection, Python tools below | Required |
| whisper.cpp | [ggml-org/whisper.cpp](https://github.com/ggml-org/whisper.cpp) | `brew install whisper-cpp`, then the model below | `tts.ts` word times, `check.ts` VO check, `analyze.ts` | Required |
| Node.js + Remotion | [Node.js](https://nodejs.org), [Remotion](https://github.com/remotion-dev/remotion) | `npx create-video@latest --yes --blank remotion` inside `video/`, then the packages below | animation and render ([render.md](render.md)) | Required |
| macOS `say` | built in | none | `tts.ts` tier 0 | macOS only |
| tiny-voca | [n4ze3m/tiny-voca](https://github.com/n4ze3m/tiny-voca) | see below | scratch VO by hand | Optional |
| mlx-audio | [Blaizzy/mlx-audio](https://github.com/Blaizzy/mlx-audio) | see below | `tts.ts` tier 1 (Kokoro, Qwen3-TTS) | Tier 1 |
| ElevenLabs key | [elevenlabs.io](https://elevenlabs.io/docs) | see below | `tts.ts` tier 2, sound effects, music | Tier 2 |
| qwen3_tts_rs | [badlogic/qwen3_tts_rs](https://github.com/badlogic/qwen3_tts_rs) | see below | Qwen3-TTS in Rust | Skip unless it builds |
| Baku | [anomalyco/baku](https://github.com/anomalyco/baku) | see [Baku](#baku) | 3D that Remotion cannot do ([3d.md](3d.md)) | Optional |
| Bloodshot | [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | see [Bloodshot](#bloodshot) | path-traced 3D and liquid shots on a Mac ([3d.md](3d.md#rung-3-bloodshot)) | Optional |
| agent-browser | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | `npm install -g agent-browser && agent-browser install` | recording real web UI ([ui-recreation.md](ui-recreation.md)) | Optional |
| Playwright | [playwright.dev](https://playwright.dev) | `npx playwright install chromium` | recording web UI from a script | Optional |
| Hex | [anomalyco/hex](https://github.com/anomalyco/hex) | DMG from the repo's Downloads table | fast text-only transcripts, `analyze.ts` `hex.json` | Optional |

## Remotion packages and agent skills

Run inside `video/remotion/`. `npx remotion add` pins each package to the project's Remotion version.

```bash
npx remotion skills add                                                  # official Remotion agent skills
npx remotion add @remotion/google-fonts @remotion/transitions @remotion/media
npm i three @react-three/fiber @remotion/three @types/three @react-three/postprocessing   # 3D only (3d.md)
```

Package docs: [@remotion/google-fonts](https://www.remotion.dev/docs/google-fonts), [@remotion/transitions](https://www.remotion.dev/docs/transitions), [@remotion/media](https://www.remotion.dev/docs/media), [@remotion/three](https://www.remotion.dev/docs/three), [react-postprocessing](https://github.com/pmndrs/react-postprocessing).

## whisper.cpp model

`tts.ts`, `check.ts` and `analyze.ts` look for `~/.cache/whisper-cpp/ggml-small.en.bin`. Override with `WHISPER_MODEL` (tts) or `--model` (check, analyze).

```bash
mkdir -p ~/.cache/whisper-cpp
curl -L -o ~/.cache/whisper-cpp/ggml-small.en.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en.bin
```

For non-English VO, download `ggml-small.bin` from the same place and pass it with `--model`.

## mlx-audio (tier 1: Kokoro, Qwen3-TTS)

Make one venv and point `tts.ts` at its Python with `MLX_AUDIO_PYTHON`:

```bash
V=~/.cache/make-video/venv-mlx
uv venv "$V" --python 3.12
uv pip install -p "$V/bin/python" mlx-audio "misaki[en]" spacy num2words
uv pip install -p "$V/bin/python" \
  "en_core_web_sm@https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
echo 'export MLX_AUDIO_PYTHON=~/.cache/make-video/venv-mlx/bin/python' >> ~/.zshrc
```

- `mlx-audio` plus [misaki](https://github.com/hexgrad/misaki) alone is not enough for Kokoro: it also needs `misaki[en]`, [spaCy](https://spacy.io) and [num2words](https://github.com/savoirfairelinux/num2words).
- Install `en_core_web_sm` up front. Without it, misaki tries to install it at run time and fails outside an active venv ("No virtual environment found").
- Without `MLX_AUDIO_PYTHON`, `tts.ts` falls back to `uv run --with mlx-audio ...`, which can hit that same spaCy error.
- Models download on first use from [Hugging Face](https://huggingface.co) into `~/.cache/huggingface`. [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (`mlx-community/Kokoro-82M-bf16`): first run 57 s, then ~6–11 s per line. [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (`mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-6bit`): first run 125 s, then ~9 s per line.

## tiny-voca (scratch voice)

```bash
D=~/.cache/make-video && mkdir -p "$D" && cd "$D"
git clone https://github.com/n4ze3m/tiny-voca
uv venv venv-tv --python 3.12
uv pip install -p venv-tv/bin/python -e "./tiny-voca[own]" huggingface_hub
venv-tv/bin/python -c "from huggingface_hub import snapshot_download; snapshot_download('n4ze3m/tiny-voca', local_dir='weights')"
```

Weights come through [huggingface_hub](https://github.com/huggingface/huggingface_hub). Install took 22 s, weights 13 s. Run command: [voice.md](voice.md#kokoro-and-tier-0-by-hand), with `venv-tv/bin/python` from this folder.

## ElevenLabs key (tier 2)

1. Create a key at ElevenLabs → Developers → API Keys. Enable Text to Speech, Sound Effects, and Speech to Text if you use Scribe.
2. Put it in the environment or in `~/.agents/.env.local`:

```bash
ELEVENLABS_API_KEY=...
```

Scripts read `ELEVENLABS_API_KEY` from the environment first, then from `~/.agents/.env.local` (`KEY=value` lines, `export` and quotes allowed). Keep the key out of the repo, `timeline.json` and chat. The free plan gives 10k chars a month and is not for commercial use: see [voice.md](voice.md#elevenlabs-account-limits).

## qwen3_tts_rs (optional, did not build)

A [Rust](https://rustup.rs) + [MLX](https://github.com/ml-explore/mlx) build of Qwen3-TTS. It needs [CMake](https://cmake.org), [Opus](https://opus-codec.org) and the [Xcode](https://developer.apple.com/xcode/) Metal toolchain. Build steps from its README:

```bash
brew install cmake pkg-config opus
xcodebuild -downloadComponent MetalToolchain
git clone https://github.com/badlogic/qwen3_tts_rs && cd qwen3_tts_rs
git submodule update --init --recursive
cargo build --release --no-default-features --features mlx --bin tts --bin voice_clone
```

With Xcode 26.5 and Metal Toolchain 27B47 the build failed in the vendored MLX Metal kernels (`steel/attn/mma.h:268 ... could not bind to an lvalue`). Its README warns about this. Use Qwen3-TTS through mlx-audio instead.

## Baku

Headless Blender 5.3 for agents. Builds exist for Linux x86_64 and macOS on Apple Silicon. It installs into `~/.local/share/baku` (~1 GB) and links `~/.local/bin/ba`; no sudo, no separate Blender.

```bash
curl -fsSL https://anoma.ly/release/baku/cli/stable/install | sh
ba --session setup session.ping      # first call starts Blender: ~3.5 s
ba --session setup session.shutdown
```

- Linux needs `zstd` and the X11 and GL client libraries, even headless: the installer names any that are missing (`apt install libx11-6 libxext6 libsm6 libice6 libgl1`).
- `session.ping` prints `gpu.enabled` and `gpu.reason`. Without a GPU only Cycles on the CPU renders ([3d.md](3d.md#rung-3-baku)).
- Baku is GPL-3.0. Your `.blend` files and renders are your own output.

## Bloodshot

Films build only inside a source checkout. The standalone CLI (`brew install anomalyco/tap/bloodshot`, or its install script) is a viewer and updater: skip it. Needs macOS 15+ on Apple Silicon with the Xcode Command Line Tools, and ~1 GB free.

```bash
B=~/.cache/make-video/bloodshot
git clone --depth 1 https://github.com/anomalyco/bloodshot "$B" && cd "$B"
./scripts/bloodshot setup                 # pinned Blood compiler into .toolchain/
./scripts/bloodshot verify copper_relay   # expect: CLEAN (150 frames, 0 findings)
```

- `setup` also puts the Open Image Denoise library in `~/.local/opt`; `--no-oidn` skips it.
- No backward compatibility before 1.0: keep one checkout per film, and write its commit (`git -C "$B" rev-parse HEAD`) in `script.md`. Pull only between films.
- Linux x86_64 needs FFmpeg 8.0+, Clang, `glslc` and wgpu-native ([its setup guide](https://github.com/anomalyco/bloodshot/blob/dev/docs/setup.md)). Debian 13 ships FFmpeg 7.1, so use Baku there.
- Bloodshot is MIT. Its bundled fonts are SIL OFL.

## Verify

```bash
ffmpeg -version | head -1
ffprobe -version | head -1
bun --version
uv --version
whisper-cli --help >/dev/null 2>&1 && echo "whisper-cli ok"
ls ~/.cache/whisper-cpp/ggml-small.en.bin
ba --version
~/.cache/make-video/bloodshot/scripts/bloodshot list --names
say -v Samantha -o /tmp/say.aiff "test" && echo "say ok"
"$MLX_AUDIO_PYTHON" -c "import mlx_audio, misaki, spacy, en_core_web_sm; print('mlx-audio ok')"
[ -n "$ELEVENLABS_API_KEY" ] || grep -q '^ELEVENLABS_API_KEY=' ~/.agents/.env.local && echo "elevenlabs key found"
```

Free end-to-end test, no API spend: write a two-line `timeline.json` with one tier 0 voice and one tier 1 voice, then run `bun scripts/tts.ts timeline.json --dry-run` and `bun scripts/tts.ts timeline.json`. Expect one `vo/<id>.wav` and one `vo/<id>.words.json` per line.

## Done when

- Every **Required** row passes the verify block.
- Each optional tool the brief needs is installed and listed in the report.
- No key or secret appears in any file inside the project.
