/*
 * Sprite sheet metadata exporters for FNF-compatible animation atlases.
 * Frames are packed in a deterministic grid so metadata coordinates always
 * match the generated PNG. The caller is responsible for rendering frames.
 */

const pad = (value, length = 4) => String(value).padStart(length, '0');

const safeName = (value) => String(value || 'animation')
  .trim()
  .replace(/[^a-zA-Z0-9_ .-]/g, '_')
  .replace(/\s+/g, '');

export const buildAtlasLayout = (frames, frameWidth, frameHeight, options = {}) => {
  const padding = Math.max(0, Number(options.padding) || 0);
  const maxFramesPerPage = Math.max(1, Number(options.maxFramesPerPage) || frames.length || 1);
  const columns = Math.max(1, Math.min(
    maxFramesPerPage,
    Number(options.columns) || Math.ceil(Math.sqrt(maxFramesPerPage))
  ));
  const pages = [];

  for (let start = 0; start < frames.length; start += maxFramesPerPage) {
    const pageFrames = frames.slice(start, start + maxFramesPerPage);
    const rows = Math.ceil(pageFrames.length / columns);
    pages.push({
      index: pages.length,
      width: columns * frameWidth + (columns + 1) * padding,
      height: rows * frameHeight + (rows + 1) * padding,
      frames: pageFrames.map((frame, localIndex) => ({
        src: frame.src,
        sourceIndex: start + localIndex,
        x: padding + (localIndex % columns) * (frameWidth + padding),
        y: padding + Math.floor(localIndex / columns) * (frameHeight + padding),
        width: frameWidth,
        height: frameHeight,
      })),
    });
  }

  return pages;
};

export const buildAnimationFrameNames = (animations, totalFrames) => {
  const names = new Array(totalFrames);
  (animations || []).forEach((animation) => {
    const first = Math.max(0, Number(animation.start) || 0);
    const last = Math.min(totalFrames - 1, Number(animation.end) || 0);
    for (let index = first; index <= last; index += 1) {
      const localIndex = index - first;
      names[index] = safeName(animation.prefix || animation.name) + pad(localIndex);
    }
  });
  return names.map((name, index) => name || ('frame' + pad(index)));
};

const escapeXML = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/'/g, '&apos;');

export const createSparrowXML = (page, imageName, frameNames) => {
  const entries = page.frames.map((frame) => {
    const name = escapeXML(frameNames[frame.sourceIndex]);
    return '  <SubTexture name="' + name + '" x="' + frame.x + '" y="' + frame.y +
      '" width="' + frame.width + '" height="' + frame.height +
      '" frameX="0" frameY="0" frameWidth="' + frame.width +
      '" frameHeight="' + frame.height + '"/>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<TextureAtlas imagePath="' + escapeXML(imageName) + '">\n' +
    entries.join('\n') + '\n</TextureAtlas>\n';
};

export const createPackerTXT = (page, frameNames) => page.frames.map((frame) => {
  const name = frameNames[frame.sourceIndex];
  return name + '\n' +
    '  rotate: false\n' +
    '  xy: ' + frame.x + ', ' + frame.y + '\n' +
    '  size: ' + frame.width + ', ' + frame.height + '\n' +
    '  orig: ' + frame.width + ', ' + frame.height + '\n' +
    '  offset: 0, 0\n' +
    '  index: -1';
}).join('\n\n') + '\n';

export const createAnimateJSON = (page, imageName, frameNames, frameRate = 24) => {
  const frames = {};
  page.frames.forEach((frame) => {
    frames[frameNames[frame.sourceIndex]] = {
      frame: { x: frame.x, y: frame.y, w: frame.width, h: frame.height },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: frame.width, h: frame.height },
      sourceSize: { w: frame.width, h: frame.height },
    };
  });
  return JSON.stringify({
    frames,
    meta: {
      app: 'Didy Editor',
      version: '1.0',
      image: imageName,
      format: 'RGBA8888',
      size: { w: page.width, h: page.height },
      scale: '1',
      frameRate,
    },
  }, null, 2);
};

/**
 * Paints rendered frame data URLs into atlas pages and returns named Blobs.
 * The result is a list because browsers may block multiple automatic downloads;
 * the UI can present each file as an individual download.
 */
export const renderSpriteSheetFiles = async ({
  frames, animations, width, height, format, name, padding = 2,
  maxFramesPerPage = 256, columns, frameRate = 24,
}) => {
  if (!frames || !frames.length) throw new Error('There are no frames to export.');
  const frameNames = buildAnimationFrameNames(animations, frames.length);
  const pages = buildAtlasLayout(frames, width, height, { padding, maxFramesPerPage, columns });
  const output = [];

  for (const page of pages) {
    const canvas = document.createElement('canvas');
    canvas.width = page.width;
    canvas.height = page.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create an atlas canvas.');

    for (const frame of page.frames) {
      const image = new Image();
      image.src = frame.src;
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('A rendered frame could not be loaded.'));
      });
      context.drawImage(image, frame.x, frame.y, frame.width, frame.height);
    }

    const pageSuffix = pages.length > 1 ? '_' + pad(page.index + 1, 2) : '';
    const imageName = safeName(name) + pageSuffix + '.png';
    const png = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not encode atlas PNG.')), 'image/png');
    });
    output.push({ name: imageName, blob: png });

    if (format === 'sparrow' || format === 'multi-sparrow') {
      output.push({
        name: safeName(name) + pageSuffix + '.xml',
        blob: new Blob([createSparrowXML(page, imageName, frameNames)], { type: 'application/xml' }),
      });
    } else if (format === 'packer') {
      output.push({
        name: safeName(name) + pageSuffix + '.txt',
        blob: new Blob([createPackerTXT(page, frameNames)], { type: 'text/plain' }),
      });
    } else if (format === 'animate') {
      output.push({
        name: safeName(name) + pageSuffix + '.json',
        blob: new Blob([createAnimateJSON(page, imageName, frameNames, frameRate)], { type: 'application/json' }),
      });
    }
  }

  return output;
};

export const downloadSpriteSheetFiles = (files) => {
  files.forEach((file, index) => {
    const url = URL.createObjectURL(file.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    window.setTimeout(() => {
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, index * 250);
  });
};
