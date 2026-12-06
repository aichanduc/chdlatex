// ChdTex compiler adapter. Only the TeX runtime and package assets travel over HTTP;
// source, sidecars, the live compilation and the resulting PDF stay in the browser.
import {fileEntries, isPackPath, mergePackageFiles, usesVntex, packageDependencies} from './packs.mjs';

const SDK = new URL('../vendor/tex/siglum.mjs', import.meta.url);
const WORKER = new URL('../vendor/tex/worker.js', import.meta.url);
const RELEASE = 'tl2026-0cc2592f50103429';
const LOCAL_BASE = new URL(`../vendor/tex/releases/${RELEASE}/`,import.meta.url).href.replace(/\/$/, '');
async function selectRuntime() {
  const check = await fetch(`${LOCAL_BASE}/bundles/bundles.json`);
  if (!check.ok || !(check.headers.get('Content-Type') || '').includes('json')) {
    throw new Error('Chưa tìm thấy bộ TeX trên máy chủ này. Hãy chạy node tools/fetch-engine.mjs trước khi triển khai.');
  }
  return LOCAL_BASE;
}
const MAX_BYTES = 40 * 1024 * 1024;
const MAX_FILES = 120;
const ENGINE_LABELS = new Set(['pdflatex', 'xelatex', 'lualatex', 'auto']);
let session = null;
let active = null;

function abortError() { return new DOMException('Đã dừng biên dịch.', 'AbortError'); }
function engineError(message, log = '') { return Object.assign(new Error(message), {log}); }

export function cancelCompile() {
  if (active) active.abort();
}

function notify(fn, message) {
  if (!fn) return;
  try { fn(message); } catch { /* UI status cannot abort the engine. */ }
}

function bytes(value) {
  if (typeof value === 'string') return new TextEncoder().encode(value).byteLength;
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return value.byteLength;
  if (value instanceof Blob) return value.size;
  throw new Error('Kiểu dữ liệu tệp không được hỗ trợ.');
}

async function materialize(value) {
  if (typeof value === 'string' || value instanceof Uint8Array) return value;
  if (value instanceof Blob) return new Uint8Array(await value.arrayBuffer());
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  throw new Error('Kiểu dữ liệu tệp không được hỗ trợ.');
}

export async function compile(files, main = 'main.tex', options = {}) {
  if (active) throw new Error('Đang biên dịch. Vui lòng đợi hoặc bấm Dừng.');
  const {engine = 'auto', onStatus, signal, timeoutMs = 120_000, packageFiles} = options;
  if (!ENGINE_LABELS.has(engine)) throw new Error('Trình biên dịch không hợp lệ.');
  if (engine === 'xelatex' || engine === 'lualatex') throw new Error('Bản web này hiện chỉ hỗ trợ pdfLaTeX; chưa hỗ trợ XeLaTeX hoặc LuaLaTeX.');
  if (!isPackPath(main) || !main.toLowerCase().endsWith('.tex')) throw new Error('Hãy chọn tệp chính có đuôi .tex.');
  if (!fileEntries(files).some(([path]) => path === main)) throw new Error('Không tìm thấy tệp chính.');
  const entries = Object.entries(mergePackageFiles(files, packageFiles, main));
  if (entries.length > MAX_FILES) throw new Error('Dự án và gói kèm theo vượt giới hạn ' + MAX_FILES + ' tệp.');
  let total = 0;
  for (const [path, value] of entries) {
    total += bytes(value);
    if (total > MAX_BYTES) throw new Error('Dự án vượt giới hạn 40 MiB.');
  }
  if (signal?.aborted) throw abortError();
  if (!globalThis.WebAssembly || !globalThis.Worker) throw new Error('Trình duyệt này không hỗ trợ WebAssembly và Web Worker.');

  let rejectCancel;
  const cancelled = new Promise((_, reject) => { rejectCancel = reject; });
  const job = active = {
    stopped: false,
    abort(err = abortError()) {
      if (job.stopped) return;
      job.stopped = true;
      if (session) {
        const old = session;
        session = null;
        old.compiler.unload();
      }
      rejectCancel(err);
    }
  };
  const onAbort = () => job.abort();
  signal?.addEventListener('abort', onAbort, {once: true});
  const timer = setTimeout(() => job.abort(engineError('Biên dịch quá thời gian. Hãy thử tệp nhỏ hơn hoặc kiểm tra mạng.')), timeoutMs);
  const run = async () => {
    notify(onStatus, session ? 'Đang đọc các tệp dự án…' : 'Đang tải bộ máy TeX Live 2026…');
    const {SiglumCompiler} = await import(SDK.href);
    if (job.stopped) throw abortError();
    let source = '', additionalFiles = Object.create(null), preloadVntex = false, preloadFourier = false;
    for (const [path, value] of entries) {
      const data = await materialize(value);
      if (job.stopped) throw abortError();
      if (path === main) source = typeof data === 'string' ? data : new TextDecoder('utf-8', {fatal: true}).decode(data);
      else additionalFiles[path] = data;
      if ((!preloadVntex||!preloadFourier) && /\.(?:tex|sty|cls|cfg|def)$/i.test(path)) {
        const tex=typeof data === 'string' ? data : new TextDecoder().decode(data);
        preloadVntex ||= usesVntex(tex);
        preloadFourier ||= packageDependencies(tex).includes('fouriernc');
      }
    }
    if (!source.trim()) throw new Error('Tệp chính đang trống.');
    if (/^([^%\n]*)\\usepackage(?:\s*\[[^\]]*\])?\s*\{(?:fontspec|unicode-math)\}/m.test(source)) {
      throw new Error('Nguồn dùng fontspec hoặc unicode-math. ChdTex hiện chỉ hỗ trợ pdfLaTeX; hãy dùng cấu hình T5/VnTeX hoặc biên dịch bên ngoài bằng XeLaTeX.');
    }
    if (!session) {
      const runtime = await selectRuntime();
      if (job.stopped) throw abortError();
      const compiler = new SiglumCompiler({
        workerUrl: WORKER.href,
        wasmUrl: `${runtime}/wasm/busytex.wasm`,
        jsUrl: `${runtime}/wasm/busytex.js`,
        bundlesUrl: `${runtime}/bundles`,
        ctanProxyUrl: runtime,
        xzwasmUrl: `${runtime}/xzwasm.js`,
        enableCtan: true,
        enableLazyFS: false,
        enableDocCache: false,
      });
      session = {compiler};
    }
    const compiler = session.compiler;
    compiler.onProgress = (stage) => {
      if (!job.stopped && active === job && /compil|build|init/i.test(stage)) notify(onStatus, 'Đang biên dịch LaTeX trong trình duyệt…');
    };
    // Do not log TeX source to the user console or to remote telemetry.
    let engineMessages = [];
    compiler.onLog = (message) => {
      if (typeof message === 'string' && engineMessages.length < 60 && /failed|error|missing|404|403|could not/i.test(message)) engineMessages.push(message);
    };
    try {
      await compiler.init();
      if (job.stopped) throw abortError();
      if (preloadVntex) {
        notify(onStatus, 'Đang nạp gói font tiếng Việt VnTeX…');
        await compiler.ctanFetcher.batchFetchPackages(['vntex']);
        if (job.stopped) throw abortError();
      }
      if (preloadFourier) {
        // New Century Schoolbook font metrics are not associated with a
        // .sty file, so provision them before pdfTeX looks up TFM files.
        notify(onStatus, 'Đang nạp các font Fourier NC…');
        await compiler.ctanFetcher.batchFetchPackages(['fourier','ncntrsbk']);
        if (job.stopped) throw abortError();
      }
      notify(onStatus, 'Đang biên dịch LaTeX trong trình duyệt…');
      const result = await compiler.compile(source, {
        engine: 'pdflatex',
        mainFile: main,
        additionalFiles,
        useCache: false,
      });
      if (job.stopped) throw abortError();
      if (!result.success || !result.pdf?.length) {
        const hints = [/not found|missing|cannot find/i.test((result.error ?? '') + '\n' + (result.log ?? '')) ? 'Nếu thiếu gói riêng, hãy thêm tệp .sty và các tệp phụ thuộc vào dự án.' : '', result.error || 'TeX không tạo được PDF. Xem nhật ký biên dịch.'].filter(Boolean);
        throw engineError(hints.join(' '), [result.log, ...engineMessages].filter(Boolean).join('\n'));
      }
      return {pdf: result.pdf, log: result.log || 'Biên dịch thành công.', engine: 'pdflatex', syncTeX: result.syncTexData || null};
    } catch (error) {
      if (error.name === 'AbortError' || error.log) throw error;
      if (session?.compiler === compiler) {
        compiler.unload();
        session = null;
      }
      throw engineError(error.message, engineMessages.join('\n'));
    }
  };
  try { return await Promise.race([run(), cancelled]); }
  finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    if (active === job) active = null;
  }
}
