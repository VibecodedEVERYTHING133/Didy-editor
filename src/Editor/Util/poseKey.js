// Lip-sync helper: pick a pose (frame) of a clip at the playhead, creating a keyframe there and stepping forward.
const KEY = 'didy-lipsync-mode';

export function getLipSyncMode () {
  try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
}

export function setLipSyncMode (on) {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
}

/**
 * Sets the clip's pose at the current playhead position.
 * The clip's timeline frame is split at the playhead (new keyframe) if needed, and the
 * playhead moves forward one frame afterwards so you can tap through a line of dialogue.
 */
export function pickPoseAtPlayhead (project, clip, pose, done) {
  var frame = clip.parentFrame;
  var timeline = frame && frame.parentTimeline;
  var layer = frame && frame.parentLayer;
  if (!frame || !timeline || !layer) { return false; }

  var idx = Math.max(0, frame.clips.indexOf(clip));
  var pos = timeline.playheadPosition;

  if (frame.start < pos && frame.inPosition(pos)) {
    frame.cut();                                  // right half now starts at the playhead
    var rightHalf = layer.getFrameAtPlayheadPosition(pos);
    if (rightHalf && rightHalf.clips.length) clip = rightHalf.clips[Math.min(idx, rightHalf.clips.length - 1)];
  }

  clip.animationType = 'single';
  clip.singleFrameNumber = pose;

  // Step forward and keep the clip selected so the next pick works straight away.
  var next = layer.getFrameAtPlayheadPosition(pos + 1);
  if (next && next.clips.length) {
    timeline.playheadPosition = pos + 1;
    project.selection.clear();
    project.selection.select(next.clips[Math.min(idx, next.clips.length - 1)]);
  } else {
    project.selection.clear();
    project.selection.select(clip);
  }
  if (done) done();
  return true;
}
