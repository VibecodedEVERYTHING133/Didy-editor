/**
 * Imports a video file by sampling it into frames and building a Wick clip asset
 * (the same way animated GIFs are imported). Audio is not imported.
 */
var toWav = require('audiobuffer-to-wav');

const VIDEO_EXTENSIONS = ['.mp4', '.m4v', '.mov', '.webm', '.ogv'];
const MAX_FRAMES = 300;   // safety cap so phones don't run out of memory
const MAX_WIDTH = 640;    // frames are downscaled to this width
const FPS = 12;           // sampling rate (Wick projects default to 12 fps)

class VideoImport {
  static isVideoFile (file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('video/') === 0) return true;
    var name = (file.name || '').toLowerCase();
    return VIDEO_EXTENSIONS.some(ext => name.endsWith(ext));
  }

  static getExtensions () {
    return VIDEO_EXTENSIONS;
  }

  /**
   * Decodes the audio track of a video file and returns it as a WAV File,
   * or null if the video has no audio / the browser can't decode it.
   */
  static extractAudioFile (videoFile, callback) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { callback(null); return; }
    var reader = new FileReader();
    reader.onerror = () => callback(null);
    reader.onload = () => {
      var ctx = new AC();
      var finished = false;
      var done = (audioBuffer) => {
        if (finished) return;
        finished = true;
        try { ctx.close(); } catch (e) {}
        if (!audioBuffer) { callback(null); return; }
        var wav = toWav(audioBuffer);
        var base = (videoFile.name || 'video').replace(/\.[^.]+$/, '');
        callback(new File([wav], base + ' (audio).wav', {type: 'audio/wav'}));
      };
      try {
        // Callback form works on old Safari too; promise form is used where available.
        var p = ctx.decodeAudioData(reader.result, done, () => done(null));
        if (p && p.catch) p.catch(() => done(null));
      } catch (e) { done(null); }
    };
    reader.readAsArrayBuffer(videoFile);
  }

  static importVideoIntoProject (args) {
    let { videoFile, project, onProgress, onFinish, onError } = args;
    var fail = (msg) => { if (onError) onError(msg); };

    var url = URL.createObjectURL(videoFile);
    var video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;

    var cleanup = () => URL.revokeObjectURL(url);

    video.onerror = () => { cleanup(); fail('This browser cannot decode ' + videoFile.name); };

    video.onloadedmetadata = () => {
      var duration = video.duration;
      if (!isFinite(duration) || duration <= 0 || !video.videoWidth) {
        cleanup();
        fail('Could not read ' + videoFile.name);
        return;
      }

      var projectFps = (project && project.framerate) ? project.framerate : FPS;
      var fps = Math.min(projectFps, MAX_FRAMES / duration);
      if (fps < 1) fps = 1;
      var total = Math.max(1, Math.floor(duration * fps));
      var scale = Math.min(1, MAX_WIDTH / video.videoWidth);
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      var ctx = canvas.getContext('2d');

      var dataURLs = [];
      var i = 0;

      var finish = () => {
        cleanup();
        var imageAssets = dataURLs.map((dataURL, n) => {
          var imageAsset = new window.Wick.ImageAsset({
            filename: videoFile.name + '_' + n + '.png',
            src: dataURL,
          });
          project.addAsset(imageAsset);
          return imageAsset;
        });
        project.loadAssets(() => {
          window.Wick.GIFAsset.fromImages(imageAssets, project, clipAsset => {
            clipAsset.name = videoFile.name;
            clipAsset.filename = videoFile.name;
            try { clipAsset.videoFrameCount = total; } catch (e) {}
            onFinish(clipAsset, { frameCount: total, fps: fps, duration: duration });
          });
        });
      };

      video.onseeked = () => {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        dataURLs.push(canvas.toDataURL('image/jpeg', 0.85));
        i++;
        if (onProgress) onProgress(i / total);
        if (i >= total) finish(); else seekNext();
      };

      var seekNext = () => {
        // Stay just inside the clip so the last seek always fires 'seeked'
        video.currentTime = Math.min(i / fps, duration - 0.001);
      };

      seekNext();
    };
  }
}

export default VideoImport;
