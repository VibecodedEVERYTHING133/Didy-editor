#!/usr/bin/env python3
"""Keep SVG imports as one clip; attach video audio to the video clip."""
from pathlib import Path

p = Path('src/Editor/EditorCore.jsx')
t = p.read_text()
changed = False

# 1) placeGroupedSVG: do not break apart — keep outer clip with nested group clips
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
        // Keep everything in one parent clip (SVG groups are nested clips inside).
        if (svg) {
          try {
            var base = (asset.filename || 'SVG').replace(/\\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '_') || 'SVG';
            if (svg.identifier !== undefined) svg.identifier = base;
          } catch (eName) {}
          // If import returned loose paths, wrap them in a clip.
          if (!(svg instanceof window.Wick.Clip)) {
            this.project.selection.clear();
            this.project.selection.select(svg);
            this.project.createClipFromSelection({ identifier: (asset.filename || 'SVG').replace(/\\.[^.]+$/, '') || 'SVG', type: 'Clip' });
          }
        }
        this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
      });'''

if old_place in t:
    t = t.replace(old_place, new_place)
    changed = True
    print('Patched placeGroupedSVG')
elif 'Keep everything in one parent clip' in t:
    print('placeGroupedSVG already patched')
else:
    print('WARNING: placeGroupedSVG block not found')

# 2) ClipAsset placement: attach linked video sound to the clip instance
old_clip = '''    } else if (obj instanceof window.Wick.ClipAsset) {
      this.project.createClipInstanceFromAsset(window.Wick.ObjectCache.getObjectByUUID(uuid), dropPoint.x, dropPoint.y, clip => {
        this.projectDidChange({ actionName: "Create Clip Instance From Asset"});
      });'''

new_clip = '''    } else if (obj instanceof window.Wick.ClipAsset) {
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
elif 'linkedSoundUUID' in t:
    print('ClipAsset placement already patched')
else:
    print('WARNING: ClipAsset placement block not found')

# 3) Video import: link audio to the clip asset instead of dumping on the main timeline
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

new_video = '''            onFinish: (clipAsset) => {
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

if old_video in t:
    t = t.replace(old_video, new_video)
    changed = True
    print('Patched video import')
elif 'Imported ' in t and 'as a clip' in t and 'linkedSoundUUID' in t:
    print('video import already patched')
else:
    print('WARNING: video import block not found')

# 4) skipGrouping SVG path: also wrap loose results in a clip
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
              var nm = (obj.filename || 'SVG').replace(/\\.[^.]+$/, '') || 'SVG';
              this.project.createClipFromSelection({ identifier: nm, type: 'Clip' });
            } catch (eWrap) {}
          } else if (svg && obj.filename) {
            try {
              var base = obj.filename.replace(/\\.[^.]+$/, '').replace(/[^A-Za-z0-9_$]/g, '_') || 'SVG';
              if (svg.identifier !== undefined) svg.identifier = base;
            } catch (eId) {}
          }
          this.projectDidChange({ actionName: "Create SVG Instance From Asset"});
        });'''

if old_svg_skip in t:
    t = t.replace(old_svg_skip, new_svg_skip)
    changed = True
    print('Patched SVG skipGrouping wrap')
elif 'skipGrouping' in t and 'createClipFromSelection' in t[t.find('skipGrouping'):t.find('skipGrouping')+500]:
    print('SVG skipGrouping already wraps')
else:
    print('WARNING: skipGrouping block not found or already different')

if changed:
    p.write_text(t)
    print('Wrote EditorCore.jsx')
else:
    print('No changes written')
