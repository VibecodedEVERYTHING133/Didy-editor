#!/usr/bin/env python3
"""Replace the plain tween easing dropdown with EasingCurvePicker."""
from pathlib import Path

p = Path('src/Editor/Panels/Inspector/Inspector.jsx')
t = p.read_text()

if 'EasingCurvePicker' in t and 'easing-curve-item' in t:
    print('Inspector already wired to EasingCurvePicker')
    raise SystemExit(0)

imp = "import InspectorFramePicker from './InspectorFramePicker/InspectorFramePicker';"
if 'EasingCurvePicker' not in t:
    if imp not in t:
        raise SystemExit('import anchor missing in Inspector.jsx')
    t = t.replace(
        imp,
        imp + "\nimport EasingCurvePicker from './EasingCurvePicker/EasingCurvePicker';",
    )

old = """  renderTweenEasingType = () => {
    let options = window.Wick.Tween.VALID_EASING_TYPES;
    let optionLabels = [];
    options.forEach((option) => {
      optionLabels.push({label: option, value: option});
    })
    return (
      <div className=\"inspector-item\">
        <InspectorSelector
          tooltip=\"Easing Type\"
          type=\"select\"
          options={optionLabels}
          value={this.getSelectionAttribute('easingType')}
          isSearchable={true}
          onChange={(val) => {this.setSelectionAttribute('easingType', val.value)}} />
      </div>
    );
  }"""

# Prefer exact match without over-escaping for the actual file content
old = '''  renderTweenEasingType = () => {
    let options = window.Wick.Tween.VALID_EASING_TYPES;
    let optionLabels = [];
    options.forEach((option) => {
      optionLabels.push({label: option, value: option});
    })
    return (
      <div className="inspector-item">
        <InspectorSelector
          tooltip="Easing Type"
          type="select"
          options={optionLabels}
          value={this.getSelectionAttribute('easingType')}
          isSearchable={true}
          onChange={(val) => {this.setSelectionAttribute('easingType', val.value)}} />
      </div>
    );
  }'''

new = '''  renderTweenEasingType = () => {
    let easingBezier = null;
    try {
      const sel = this.props.project.selection.getSelectedObject();
      if (sel && sel.easingBezier) easingBezier = sel.easingBezier;
    } catch (e) { /* ignore */ }

    return (
      <div className="inspector-item easing-curve-item">
        <EasingCurvePicker
          easingType={this.getSelectionAttribute('easingType')}
          easingBezier={easingBezier}
          onChange={({ easingType, easingBezier }) => {
            this.setSelectionAttribute('easingType', easingType);
            try {
              const sel = this.props.project.selection;
              const objs = sel.getSelectedObjects ? sel.getSelectedObjects() : [sel.getSelectedObject()];
              (objs || []).forEach((obj) => {
                if (obj && obj.classname === 'Tween' && easingBezier) {
                  obj.easingBezier = easingBezier;
                }
              });
              if (this.props.projectDidChange) {
                this.props.projectDidChange({ actionName: 'Set Tween Easing Curve' });
              }
            } catch (err) {
              console.warn(err);
            }
          }}
        />
      </div>
    );
  }'''

if old not in t:
    raise SystemExit('renderTweenEasingType block not found — Inspector.jsx layout may have changed')

p.write_text(t.replace(old, new))
print('Wired EasingCurvePicker into Inspector.jsx')
