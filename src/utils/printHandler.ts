export interface PrintElementOptions {
  documentTitle: string;
  onBlocked?: () => void;
  onStart?: () => void;
  onAfterPrint?: () => void;
}

const PRINT_ROOT_ID = 'isolated-print-root';

function areElementImagesComplete(el: HTMLElement): boolean {
  const imgs = Array.from(el.querySelectorAll('img'));
  return imgs.every((img) => img.complete);
}

export async function waitForElementAssets(el: HTMLElement): Promise<void> {
  // Wait for webfonts with a safe timeout
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  }

  // Wait for any images inside the printable element
  const imgs = Array.from(el.querySelectorAll('img')).filter((img) => !img.complete);
  if (imgs.length > 0) {
    await Promise.race([
      Promise.all(
        imgs.map(
          (img) =>
            new Promise<void>((resolve) => {
              const done = () => {
                img.removeEventListener('load', done);
                img.removeEventListener('error', done);
                resolve();
              };
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
            }),
        ),
      ),
      new Promise<void>((resolve) => setTimeout(resolve, 900)),
    ]);
  }

  // Let layout/paint settle for two animation frames
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function getOrCreatePrintRoot(): HTMLElement {
  let root = document.getElementById(PRINT_ROOT_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = PRINT_ROOT_ID;
    document.body.appendChild(root);
  }
  return root;
}

function runIsolatedPrint(el: HTMLElement, options: PrintElementOptions): void {
  const prevTitle = document.title;
  const printRoot = getOrCreatePrintRoot();
  printRoot.innerHTML = '';

  const clone = el.cloneNode(true) as HTMLElement;
  clone.style.margin = '0 auto';
  clone.style.boxShadow = 'none';
  clone.style.setProperty('-webkit-print-color-adjust', 'exact', 'important');
  clone.style.setProperty('print-color-adjust', 'exact', 'important');

  // Ensure cloned images stay eagerly loaded and keep original src intact
  const origImgs = Array.from(el.querySelectorAll('img'));
  const cloneImgs = Array.from(clone.querySelectorAll('img'));
  cloneImgs.forEach((cImg, idx) => {
    const oImg = origImgs[idx];
    cImg.loading = 'eager';
    if (oImg && oImg.currentSrc) {
      cImg.src = oImg.currentSrc;
    }
    if (cImg.src && !cImg.src.startsWith('data:')) {
      cImg.crossOrigin = 'anonymous';
    }
  });

  printRoot.appendChild(clone);

  document.body.classList.remove('printing-receipt');
  document.body.classList.add('printing-isolated');
  document.title = options.documentTitle;
  options.onStart?.();

  let didFireBeforePrint = false;
  let didCleanup = false;

  const cleanup = () => {
    if (didCleanup) return;
    didCleanup = true;
    document.body.classList.remove('printing-isolated');
    printRoot.innerHTML = '';
    document.title = prevTitle;
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', onAfterPrint);
    options.onAfterPrint?.();
  };

  const onBeforePrint = () => {
    didFireBeforePrint = true;
  };

  const onAfterPrint = () => {
    didFireBeforePrint = true;
    cleanup();
  };

  window.addEventListener('beforeprint', onBeforePrint);
  window.addEventListener('afterprint', onAfterPrint);

  try {
    window.print();
  } catch {
    cleanup();
    options.onBlocked?.();
    return;
  }

  // Detect blocked or no-op print calls (common in strict sandboxed frames or async triggers)
  setTimeout(() => {
    if (!didFireBeforePrint) {
      cleanup();
      options.onBlocked?.();
    }
  }, 450);

  // Safety cleanup if browser never fires afterprint
  setTimeout(cleanup, 60000);
}

/**
 * Prints an element cleanly by cloning it into a top-level `#isolated-print-root`
 * outside React flex/modal transform containers. If fonts & images are already loaded,
 * runs synchronously to preserve browser user activation.
 */
export async function printPrintableElement(
  target: HTMLElement | string | null,
  options: PrintElementOptions,
): Promise<void> {
  const el =
    typeof target === 'string'
      ? (document.querySelector(target) as HTMLElement | null)
      : target;

  if (!el) {
    options.onBlocked?.();
    return;
  }

  const fontsReady =
    typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded';
  const imagesReady = areElementImagesComplete(el);

  if (fontsReady && imagesReady) {
    runIsolatedPrint(el, options);
    return;
  }

  await waitForElementAssets(el);
  runIsolatedPrint(el, options);
}
