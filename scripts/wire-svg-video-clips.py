#!/usr/bin/env python3
"""SVG groups -> separate layers in one clip; video+audio synced on separate layers."""
from pathlib import Path

p = Path('src/Editor/EditorCore.jsx')
t = p.read_text()
changed = False

# ---------------------------------------------------------------------------
# Helpers injected once near createImageFromAsset / placeGroupedSVG
# ---------------------------------------------------------------------------
HELPERS = r'''
  /**
   * Put each clip/path on the first frame of a parent clip onto its own named layer.
   */
  _splitClipContentsToLayers = (clip) => {
    try {
      if (!clip || !clip.timeline) return;
      var layer = clip.activeLayer;
      if (!layer) return;
      var frame = (layer.frames && layer.frames[0]) || null;
      if (!frame) return;
      var clips = (frame.clips || []).slice();
      var paths = (frame.paths || []).slice();
      var items = clips.concat(paths);
      if (items.length <= 1) {
        if (layer && !layer.name) layer.name = items[0] && (items[0].identifier || items[0].name) || 'Layer 1';
        return;
      }
      items.forEach((item, i) => {
        var name = item.identifier || item.name || ('Group_' + (i + 1));
        var L = new window.Wick.Layer({ name: name });
        var F = new window.Wick.Frame({ start: 1 });
        if (item.classname === 'Clip' || item instanceof window.Wick.Clip) {
          frame.removeClip(item);
          F.addClip(item);
        } else {
          frame.removePath(item);
          F.addPath(item);
        }
        L.addFrame(F);
        clip.timeline.addLayer(L);
      });
      // Drop the original layer if it is now empty
      var stillClips = (frame.clips || []).length;
      var stillPaths = (frame.paths || []).length;
      if (stillClips === 0 && stillPaths === 0 && clip.timeline.layers.length > 1) {
        clip.timeline.removeLayer(layer);
      }
    } catch (e) {
      console.warn('_splitClipContentsToLayers', e);
    }
  }

  /**
   * Ensure a video clip has a Video layer (frames) and an Audio layer (sound)
   * spanning the full length so picture and sound stay in sync.
   */
  _syncVideoClipAudio = (clip, soundAsset, frameCount) => {
    try {
      if (!clip || !clip.timeline) return;
      var len = frameCount || clip.timeline.length || 1;
      if (clip.activeLayer && !clip.activeLayer.name) {
        clip.activeLayer.name = 'Video';
      } else if (clip.activeLayer) {
        clip.activeLayer.name = 'Video';
      }
      // Remove any previous Audio layer we may have added
      (clip.timeline.layers || []).slice().forEach(function (L) {
        if (L.name === 'Audio' && clip.timeline.layers.length > 1) {
          clip.timeline.removeLayer(L);
        }
      });
      if (soundAsset) {
        var audioLayer = new window.Wick.Layer({ name: 'Audio' });
        var audioFrame = new window.Wick.Frame({ start: 1 });
        audioFrame.length = Math.max(1, len);
        audioFrame.sound = soundAsset;
        if (audioFrame.soundStart !== undefined) audioFrame.soundStart = 0;
        if (audioFrame.soundLoop !== undefined) audioFrame.soundLoop = false;
        audioLayer.addFrame(audioFrame);
        clip.timeline.addLayer(audioLayer);
      }
    } catch (e) {
      console.warn('_syncVideoClipAudio', e);
    }
  }

'''

if '_splitClipContentsToLayers' not in t:
    anchor = '  closeSVGGrouping = () => {'
    if anchor not in t:
        raise SystemExit('anchor closeSVGGrouping not found')
    t = t.replace(anchor, HELPERS + anchor)
    changed = True
    print('Injected layer helpers')
else:
    print('Helpers already present')

# ---------------------------------------------------------------------------
# placeGroupedSVG: keep parent clip, then split groups onto layers
# ---------------------------------------------------------------------------
old_place = '''      this.project.createSVGInstanceFromAsset(temp, x, y, svg => {
        if (svg instanceof window.Wick.Clip) {
          // Unwrap the outer clip so each group sits on the stage as its own clip.
          this.project.selection.clear();
          this.project.selection.select(svg);
          this.project.breakApartSelection();
        }
        this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
      });'''

new_place = '''      this.project.createSVGInstanceFromAsset(temp, x, y, svg => {
        // One parent clip; each SVG group becomes its own layer inside.
        if (svg) {
          try {
            var base = (asset.filename || 'SVG').replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '_') || 'SVG';
            if (svg.identifier !== undefined) svg.identifier = base;
          } catch (eName) {}
          if (!(svg instanceof window.Wick.Clip)) {
            this.project.selection.clear();
            this.project.selection.select(svg);
            this.project.createClipFromSelection({ identifier: (asset.filename || 'SVG').replace(/\.[^.]+$/, '') || 'SVG', type: 'Clip' });
            svg = this.project.selection.getSelectedObject && this.project.selection.getSelectedObject();
          }
          if (svg instanceof window.Wick.Clip) {
            this._splitClipContentsToLayers(svg);
          }
        }
        this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
      });'''

# Also match previously patched version
old_place2 = '''      this.project.createSVGInstanceFromAsset(temp, x, y, svg => {
        // Keep everything in one parent clip (SVG groups are nested clips inside).
        if (svg) {
          try {
            var base = (asset.filename || 'SVG').replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '_') || 'SVG';
            if (svg.identifier !== undefined) svg.identifier = base;
          } catch (eName) {}
          // If import returned loose paths, wrap them in a clip.
          if (!(svg instanceof window.Wick.Clip)) {
            this.project.selection.clear();
            this.project.selection.select(svg);
            this.project.createClipFromSelection({ identifier: (asset.filename || 'SVG').replace(/\.[^.]+$/, '') || 'SVG', type: 'Clip' });
          }
        }
        this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
      });'''

if old_place in t:
    t = t.replace(old_place, new_place)
    changed = True
    print('Patched placeGroupedSVG (from original)')
elif old_place2 in t:
    t = t.replace(old_place2, new_place)
    changed = True
    print('Patched placeGroupedSVG (from prior patch)')
elif '_splitClipContentsToLayers(svg)' in t:
    print('placeGroupedSVG already splits layers')
else:
    print('WARNING: placeGroupedSVG block not found')

# ---------------------------------------------------------------------------
# ClipAsset placement: synced audio on Audio layer
# ---------------------------------------------------------------------------
old_clip = '''    } else if (obj instanceof window.Wick.ClipAsset) {
      this.project.createClipInstanceFromAsset(window.Wick.ObjectCache.getObjectByUUID(uuid), dropPoint.x, dropPoint.y, clip => {
        this.projectDidChange({ actionName: "Create Clip Instance From Asset"});
      });'''

new_clip = '''    } else if (obj instanceof window.Wick.ClipAsset) {
      this.project.createClipInstanceFromAsset(window.Wick.ObjectCache.getObjectByUUID(uuid), dropPoint.x, dropPoint.y, clip => {
        try {
          var soundUUID = obj.linkedSoundUUID || (this._videoSoundByClipAsset && this._videoSoundByClipAsset[obj.uuid]);
          var frameCount = obj.videoFrameCount || (this._videoFramesByClipAsset && this._videoFramesByClipAsset[obj.uuid]);
          if (soundUUID && clip) {
            var soundAsset = window.Wick.ObjectCache.getObjectByUUID(soundUUID);
            this._syncVideoClipAudio(clip, soundAsset, frameCount);
          }
        } catch (eSound) { console.warn(eSound); }
        this.projectDidChange({ actionName: "Create Clip Instance From Asset"});
      });'''

old_clip2 = '''    } else if (obj instanceof window.Wick.ClipAsset) {
      this.project.createClipInstanceFromAsset(window.Wick.ObjectCache.getObjectByUUID(uuid), dropPoint.x, dropPoint.y, clip => {
        // If this clip came from a video import, put the audio on the clip itself.
        try {
          var soundUUID = obj.linkedSoundUUID || (this._videoSoundByClipAsset && this._videoSoundByClipAsset[obj.uuid]);
          if (soundUUID && clip) {
            var soundAsset = window.Wick.ObjectCache.getObjectByUUID(soundUUID);
            var frame = clip.activeLayer && (clip.activeLayer.getFrameAtPlayheadPosition
              ? clip.activeLayer.getFrameAtPlayheadPosition(1)
              : (clip.activeLayer.frames && clip.activeLayer.frames[0]));
            if (soundAsset && frame) {
              frame.sound = soundAsset;
              if (frame.soundStart !== undefined) frame.soundStart = 0;
            }
          }
        } catch (eSound) { console.warn(eSound); }
        this.projectDidChange({ actionName: "Create Clip Instance From Asset"});
      });'''

if old_clip in t:
    t = t.replace(old_clip, new_clip)
    changed = True
    print('Patched ClipAsset placement')
elif old_clip2 in t:
    t = t.replace(old_clip2, new_clip)
    changed = True
    print('Patched ClipAsset placement (from prior)')
elif '_syncVideoClipAudio' in t and 'Create Clip Instance From Asset' in t:
    print('ClipAsset placement already uses _syncVideoClipAudio')
else:
    print('WARNING: ClipAsset placement not found')

# ---------------------------------------------------------------------------
# Video import: link sound + frame count; place after audio ready
# ---------------------------------------------------------------------------
old_video = '''            onFinish: (clipAsset) => {
                this.project.addAsset(clipAsset);
                this.projectDidChange({ actionName: "Add Asset" });
                this.updateToast(videoToastID, {type: 'success', text: 'Imported ' + videoFile.name});
                if (options.create) {
                  this.createImageFromAsset(clipAsset.uuid, options.location.x || 0, options.location.y || 0);
                }

                // Pull the audio track out as a sound asset
                VideoImport.extractAudioFile(videoFile, (audioFile) => {
                    if (!audioFile) {
                        this.toast('No audio could be read from ' + videoFile.name, 'info');
                        return;
                    }
                    this.project.importFile(audioFile, (soundAsset) => {
                        if (!soundAsset) return;
                        this.projectDidChange({ actionName: "Import Video Audio" });
                        if (options.create) {
                            this.addSoundToActiveFrame(soundAsset);
                        } else {
                            this.toast('Video audio added to your library. Drag it onto the timeline to play it.', 'info');
                        }
                    });
                });
            },'''

# Prior patch variant
old_video2 = '''            onFinish: (clipAsset) => {
                this.project.addAsset(clipAsset);
                this.projectDidChange({ actionName: "Add Asset" });
                this.updateToast(videoToastID, {type: 'success', text: 'Imported ' + videoFile.name + ' as a clip'});

                // Pull audio and attach it to the video clip (not the main timeline).
                VideoImport.extractAudioFile(videoFile, (audioFile) => {
                    var afterAudio = () => {
                      if (options.create) {
                        this.createImageFromAsset(clipAsset.uuid, options.location.x || 0, options.location.y || 0);
                      }
                    };
                    if (!audioFile) {
                        this.toast('No audio in ' + videoFile.name + ' — video frames imported as a clip.', 'info');
                        afterAudio();
                        return;
                    }
                    this.project.importFile(audioFile, (soundAsset) => {
                        if (soundAsset) {
                          // Remember link so Add to Canvas puts audio on the clip instance
                          try {
                            clipAsset.linkedSoundUUID = soundAsset.uuid;
                            if (!this._videoSoundByClipAsset) this._videoSoundByClipAsset = {};
                            this._videoSoundByClipAsset[clipAsset.uuid] = soundAsset.uuid;
                          } catch (eLink) {}
                          this.projectDidChange({ actionName: "Import Video Audio Into Clip" });
                          this.toast('Video + audio imported as one clip.', 'success');
                        }
                        afterAudio();
                    });
                });
            },'''

new_video = '''            onFinish: (clipAsset, meta) => {
                this.project.addAsset(clipAsset);
                this.projectDidChange({ actionName: "Add Asset" });
                this.updateToast(videoToastID, {type: 'success', text: 'Imported ' + videoFile.name + ' as a clip'});

                var frameCount = (meta && meta.frameCount) || clipAsset.videoFrameCount || 0;
                if (frameCount) {
                  try {
                    clipAsset.videoFrameCount = frameCount;
                    if (!this._videoFramesByClipAsset) this._videoFramesByClipAsset = {};
                    this._videoFramesByClipAsset[clipAsset.uuid] = frameCount;
                  } catch (eFC) {}
                }

                VideoImport.extractAudioFile(videoFile, (audioFile) => {
                    var afterAudio = () => {
                      if (options.create) {
                        this.createImageFromAsset(clipAsset.uuid, options.location.x || 0, options.location.y || 0);
                      }
                    };
                    if (!audioFile) {
                        this.toast('No audio in ' + videoFile.name + ' — frames imported as a Video layer.', 'info');
                        afterAudio();
                        return;
                    }
                    this.project.importFile(audioFile, (soundAsset) => {
                        if (soundAsset) {
                          try {
                            clipAsset.linkedSoundUUID = soundAsset.uuid;
                            if (!this._videoSoundByClipAsset) this._videoSoundByClipAsset = {};
                            this._videoSoundByClipAsset[clipAsset.uuid] = soundAsset.uuid;
                          } catch (eLink) {}
                          this.projectDidChange({ actionName: "Import Video Audio Into Clip" });
                          this.toast('Video + audio on separate layers, synced.', 'success');
                        }
                        afterAudio();
                    });
                });
            },'''

if old_video in t:
    t = t.replace(old_video, new_video)
    changed = True
    print('Patched video import')
elif old_video2 in t:
    t = t.replace(old_video2, new_video)
    changed = True
    print('Patched video import (from prior)')
elif 'videoFrameCount' in t and 'onFinish: (clipAsset, meta)' in t:
    print('video import already has meta/frameCount')
else:
    print('WARNING: video import block not found')

# ---------------------------------------------------------------------------
# skipGrouping SVG: wrap + split layers
# ---------------------------------------------------------------------------
old_svg_skip = '''      if (skipGrouping) {
        this.project.createSVGInstanceFromAsset(obj, dropPoint.x, dropPoint.y, svg => {
          this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
        });'''

new_svg_skip = '''      if (skipGrouping) {
        this.project.createSVGInstanceFromAsset(obj, dropPoint.x, dropPoint.y, svg => {
          if (svg && !(svg instanceof window.Wick.Clip)) {
            try {
              this.project.selection.clear();
              this.project.selection.select(svg);
              var nm = (obj.filename || 'SVG').replace(/\.[^.]+$/, '') || 'SVG';
              this.project.createClipFromSelection({ identifier: nm, type: 'Clip' });
              svg = this.project.selection.getSelectedObject && this.project.selection.getSelectedObject();
            } catch (eWrap) {}
          } else if (svg && obj.filename) {
            try {
              var base = obj.filename.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '_') || 'SVG';
              if (svg.identifier !== undefined) svg.identifier = base;
            } catch (eId) {}
          }
          if (svg instanceof window.Wick.Clip) this._splitClipContentsToLayers(svg);
          this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
        });'''

if old_svg_skip in t:
    t = t.replace(old_svg_skip, new_svg_skip)
    changed = True
    print('Patched SVG skipGrouping')
elif 'skipGrouping' in t and '_splitClipContentsToLayers' in t[t.find('skipGrouping'):t.find('skipGrouping')+800]:
    print('SVG skipGrouping already splits layers')
else:
    print('WARNING: skipGrouping not found or already different')

if changed:
    p.write_text(t)
    print('Wrote EditorCore.jsx')
else:
    print('No EditorCore changes')

# ---------------------------------------------------------------------------
# VideoImport.js — sample at project framerate; report frameCount for sync
# ---------------------------------------------------------------------------
vp = Path('src/Editor/import/VideoImport.js')
if vp.exists():
    vt = vp.read_text()
    vchanged = False

    if 'args.fps' not in vt and 'project && project.framerate' not in vt:
        old_fps_block = '''    video.onloadedmetadata = () => {
      var duration = video.duration;
      if (!isFinite(duration) || duration <= 0 || !video.videoWidth) {
        cleanup();
        fail('Could not read ' + videoFile.name);
        return;
      }

      var fps = Math.min(FPS, MAX_FRAMES / duration);
      var total = Math.max(1, Math.floor(duration * fps));'''

        new_fps_block = '''    video.onloadedmetadata = () => {
      var duration = video.duration;
      if (!isFinite(duration) || duration <= 0 || !video.videoWidth) {
        cleanup();
        fail('Could not read ' + videoFile.name);
        return;
      }

      // Prefer the project framerate so picture and sound stay in sync when played back
      var projectFps = (project && project.framerate) ? project.framerate : FPS;
      var fps = Math.min(projectFps, MAX_FRAMES / duration);
      if (fps < 1) fps = 1;
      var total = Math.max(1, Math.floor(duration * fps));'''

        if old_fps_block in vt:
            vt = vt.replace(old_fps_block, new_fps_block)
            vchanged = True
            print('VideoImport: project framerate sampling')
        else:
            print('WARNING: VideoImport fps block not found')

    old_finish = '''          window.Wick.GIFAsset.fromImages(imageAssets, project, clipAsset => {
            clipAsset.name = videoFile.name;
            clipAsset.filename = videoFile.name;
            onFinish(clipAsset);
          });'''

    new_finish = '''          window.Wick.GIFAsset.fromImages(imageAssets, project, clipAsset => {
            clipAsset.name = videoFile.name;
            clipAsset.filename = videoFile.name;
            try { clipAsset.videoFrameCount = total; } catch (e) {}
            onFinish(clipAsset, { frameCount: total, fps: fps, duration: duration });
          });'''

    if old_finish in vt:
        vt = vt.replace(old_finish, new_finish)
        vchanged = True
        print('VideoImport: pass frameCount meta')
    elif 'videoFrameCount' in vt:
        print('VideoImport already passes frameCount')
    else:
        print('WARNING: VideoImport finish callback not found')

    if vchanged:
        vp.write_text(vt)
        print('Wrote VideoImport.js')
else:
    print('VideoImport.js missing')
