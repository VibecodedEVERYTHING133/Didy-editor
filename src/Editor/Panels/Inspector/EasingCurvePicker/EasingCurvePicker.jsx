import React, { Component } from 'react';
import './_easingcurvepicker.scss';

class EasingCurvePicker extends Component {
  constructor(props) {
    super(props);
    this.canvasRef = React.createRef();
    this.dragHandle = null;
    const parsed = this.parseEasing(props.easingType, props.easingBezier);
    this.state = {
      family: parsed.family,
      direction: parsed.direction,
      bezier: parsed.bezier,
    };
  }

  componentDidMount() { this.drawCurve(); }

  componentDidUpdate(prevProps, prevState) {
    if (prevProps.easingType !== this.props.easingType) {
      const parsed = this.parseEasing(this.props.easingType, this.props.easingBezier);
      if (parsed.family !== this.state.family || parsed.direction !== this.state.direction) {
        this.setState({ family: parsed.family, direction: parsed.direction, bezier: parsed.bezier });
        return;
      }
    }
    if (
      prevState.family !== this.state.family ||
      prevState.direction !== this.state.direction ||
      prevState.bezier !== this.state.bezier
    ) {
      this.drawCurve();
    }
  }

  static FAMILIES = [
    { id: 'linear', label: 'Linear' },
    { id: 'quad', label: 'Quadratic' },
    { id: 'cubic', label: 'Cubic' },
    { id: 'quartic', label: 'Quartic' },
    { id: 'quintic', label: 'Quintic' },
    { id: 'sine', label: 'Sine' },
    { id: 'exp', label: 'Exponential' },
    { id: 'circle', label: 'Circular' },
    { id: 'back', label: 'Back' },
    { id: 'bounce', label: 'Bounce' },
    { id: 'custom', label: 'Custom' },
  ];

  static DIRECTIONS = [
    { id: 'in', label: 'Ease In' },
    { id: 'in-out', label: 'Ease In Out' },
    { id: 'out', label: 'Ease Out' },
  ];

  static PRESET_BEZIERS = {
    'none': [0.0, 0.0, 1.0, 1.0],
    'in': [0.55, 0.08, 0.68, 0.5],
    'out': [0.25, 0.46, 0.45, 0.94],
    'in-out': [0.42, 0.0, 0.58, 1.0],
    'in-cubic': [0.55, 0.06, 0.68, 0.19],
    'out-cubic': [0.22, 0.61, 0.36, 1.0],
    'in-out-cubic': [0.65, 0.0, 0.35, 1.0],
    'in-quartic': [0.9, 0.03, 0.69, 0.22],
    'out-quartic': [0.17, 0.84, 0.44, 1.0],
    'in-out-quartic': [0.77, 0.0, 0.18, 1.0],
    'in-quintic': [0.76, 0.05, 0.86, 0.06],
    'out-quintic': [0.22, 1.0, 0.36, 1.0],
    'in-out-quintic': [0.86, 0.0, 0.07, 1.0],
    'in-sine': [0.47, 0.0, 0.75, 0.72],
    'out-sine': [0.39, 0.58, 0.57, 1.0],
    'in-out-sine': [0.45, 0.05, 0.55, 0.95],
    'in-exp': [0.95, 0.05, 0.8, 0.04],
    'out-exp': [0.19, 1.0, 0.22, 1.0],
    'in-out-exp': [1.0, 0.0, 0.0, 1.0],
    'in-circle': [0.6, 0.04, 0.98, 0.34],
    'out-circle': [0.08, 0.82, 0.17, 1.0],
    'in-out-circle': [0.79, 0.14, 0.15, 0.86],
    'in-back': [0.6, -0.28, 0.74, 0.05],
    'out-back': [0.18, 0.89, 0.32, 1.28],
    'in-out-back': [0.68, -0.55, 0.27, 1.55],
    'in-bounce': [0.6, 0.0, 1.0, 0.4],
    'out-bounce': [0.0, 0.6, 0.4, 1.0],
    'in-out-bounce': [0.7, 0.0, 0.3, 1.0],
  };

  parseEasing(easingType, easingBezier) {
    const type = easingType || 'none';
    if (type === 'custom') {
      const b = Array.isArray(easingBezier) && easingBezier.length === 4
        ? easingBezier.map(Number)
        : [0.42, 0.0, 0.58, 1.0];
      return { family: 'custom', direction: 'in-out', bezier: b };
    }
    if (type === 'none') {
      return { family: 'linear', direction: 'in-out', bezier: [0, 0, 1, 1] };
    }
    const families = ['cubic', 'quartic', 'quintic', 'sine', 'exp', 'circle', 'back', 'bounce'];
    for (const f of families) {
      if (type.endsWith('-' + f)) {
        const dir = type.replace('-' + f, '');
        return {
          family: f,
          direction: ['in', 'out', 'in-out'].includes(dir) ? dir : 'in',
          bezier: EasingCurvePicker.PRESET_BEZIERS[type] || [0.42, 0, 0.58, 1],
        };
      }
    }
    if (['in', 'out', 'in-out'].includes(type)) {
      return {
        family: 'quad',
        direction: type,
        bezier: EasingCurvePicker.PRESET_BEZIERS[type] || [0.42, 0, 0.58, 1],
      };
    }
    return { family: 'linear', direction: 'in-out', bezier: [0, 0, 1, 1] };
  }

  toEasingType(family, direction) {
    if (family === 'linear') return 'none';
    if (family === 'custom') return 'custom';
    if (family === 'quad') return direction;
    return direction + '-' + family;
  }

  emitChange(family, direction, bezier) {
    const easingType = this.toEasingType(family, direction);
    if (this.props.onChange) {
      this.props.onChange({
        easingType,
        easingBezier: family === 'custom' ? bezier : null,
      });
    }
  }

  selectFamily = (family) => {
    let { direction, bezier } = this.state;
    if (family === 'linear') {
      direction = 'in-out';
      bezier = [0, 0, 1, 1];
    } else if (family === 'custom') {
      const key = this.toEasingType(this.state.family === 'custom' ? 'cubic' : this.state.family, direction);
      bezier = EasingCurvePicker.PRESET_BEZIERS[key] || [0.42, 0, 0.58, 1];
    } else {
      const key = this.toEasingType(family, direction);
      bezier = EasingCurvePicker.PRESET_BEZIERS[key] || bezier;
    }
    this.setState({ family, direction, bezier }, () => {
      this.emitChange(family, direction, bezier);
    });
  };

  selectDirection = (direction) => {
    const { family } = this.state;
    if (family === 'linear' || family === 'custom') {
      this.setState({ direction });
      return;
    }
    const key = this.toEasingType(family, direction);
    const bezier = EasingCurvePicker.PRESET_BEZIERS[key] || this.state.bezier;
    this.setState({ direction, bezier }, () => {
      this.emitChange(family, direction, bezier);
    });
  };

  sampleBezier(bezier, t) {
    const [x1, y1, x2, y2] = bezier;
    const bx = (s) => { const u = 1 - s; return 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s; };
    const by = (s) => { const u = 1 - s; return 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s; };
    let s = t;
    for (let i = 0; i < 8; i++) {
      const x = bx(s);
      const u = 1 - s;
      const dx = 3 * u * u * x1 + 6 * u * s * (x2 - x1) + 3 * s * s * (1 - x2);
      if (Math.abs(dx) < 1e-6) break;
      s -= (x - t) / dx;
      s = Math.max(0, Math.min(1, s));
    }
    return by(s);
  }

  getPreviewFn() {
    const { family, direction, bezier } = this.state;
    if (family === 'custom') return (t) => this.sampleBezier(bezier, t);
    const type = this.toEasingType(family, direction);
    try {
      if (window.Wick && window.Wick.Tween && type !== 'custom') {
        const tmp = new window.Wick.Tween({ easingType: type });
        if (tmp._getTweenFunction) {
          const fn = tmp._getTweenFunction();
          if (typeof fn === 'function') return fn;
        }
      }
    } catch (e) {}
    const b = EasingCurvePicker.PRESET_BEZIERS[type] || bezier;
    return (t) => this.sampleBezier(b, t);
  }

  drawCurve = () => {
    const canvas = this.canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 160;
    const h = canvas.clientHeight || 120;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 12;
    const gw = w - pad * 2;
    const gh = h - pad * 2;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = pad + (gw * i) / 4;
      const y = pad + (gh * i) / 4;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + gh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + gw, y); ctx.stroke();
    }
    const fn = this.getPreviewFn();
    const mapY = (yv) => pad + gh - Math.max(-0.25, Math.min(1.25, yv)) * gh * 0.8 - gh * 0.1;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      let yv = fn(t);
      if (typeof yv !== 'number' || Number.isNaN(yv)) yv = t;
      const x = pad + t * gw;
      const y = mapY(yv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const p0 = { x: pad, y: mapY(fn(0)) };
    const p1 = { x: pad + gw, y: mapY(fn(1)) };
    ctx.fillStyle = '#fff';
    [[p0.x, p0.y], [p1.x, p1.y]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
    });
    if (this.state.family === 'custom') {
      const [x1, y1, x2, y2] = this.state.bezier;
      const h1 = { x: pad + x1 * gw, y: mapY(y1) };
      const h2 = { x: pad + x2 * gw, y: mapY(y2) };
      ctx.strokeStyle = 'rgba(255,200,80,0.7)';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(h1.x, h1.y);
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(h2.x, h2.y);
      ctx.stroke();
      ctx.fillStyle = '#f5a623';
      ;[h1, h2].forEach((hp) => {
        ctx.beginPath(); ctx.arc(hp.x, hp.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
      });
    }
  };

  canvasToBezier(clientX, clientY) {
    const canvas = this.canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const pad = 12;
    const gw = rect.width - pad * 2;
    const gh = rect.height - pad * 2;
    const x = (clientX - rect.left - pad) / gw;
    const yPix = clientY - rect.top;
    const yv = ((pad + gh - gh * 0.1) - yPix) / (gh * 0.8);
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(-0.5, Math.min(1.5, yv)) };
  }

  onCanvasDown = (e) => {
    if (this.state.family !== 'custom') return;
    const canvas = this.canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const pad = 12;
    const gw = rect.width - pad * 2;
    const gh = rect.height - pad * 2;
    const [x1, y1, x2, y2] = this.state.bezier;
    const mapY = (by) => rect.top + pad + gh - Math.max(-0.25, Math.min(1.25, by)) * gh * 0.8 - gh * 0.1;
    const h1 = { x: rect.left + pad + x1 * gw, y: mapY(y1) };
    const h2 = { x: rect.left + pad + x2 * gw, y: mapY(y2) };
    const d1 = Math.hypot(e.clientX - h1.x, e.clientY - h1.y);
    const d2 = Math.hypot(e.clientX - h2.x, e.clientY - h2.y);
    if (d1 < 14 || d2 < 14) {
      this.dragHandle = d1 <= d2 ? 0 : 1;
      e.preventDefault();
      window.addEventListener('pointermove', this.onCanvasMove);
      window.addEventListener('pointerup', this.onCanvasUp);
    }
  };

  onCanvasMove = (e) => {
    if (this.dragHandle === null) return;
    const p = this.canvasToBezier(e.clientX, e.clientY);
    const bezier = this.state.bezier.slice();
    if (this.dragHandle === 0) { bezier[0] = p.x; bezier[1] = p.y; }
    else { bezier[2] = p.x; bezier[3] = p.y; }
    this.setState({ bezier }, () => this.emitChange('custom', this.state.direction, bezier));
  };

  onCanvasUp = () => {
    this.dragHandle = null;
    window.removeEventListener('pointermove', this.onCanvasMove);
    window.removeEventListener('pointerup', this.onCanvasUp);
  };

  render() {
    const { family, direction } = this.state;
    const showDirs = family !== 'linear' && family !== 'custom';
    return (
      <div className="easing-curve-picker">
        <div className="ecp-title">Easing Curve</div>
        <div className="ecp-body">
          <ul className="ecp-families">
            {EasingCurvePicker.FAMILIES.map((f) => (
              <li key={f.id}>
                <button type="button" className={family === f.id ? 'active' : ''} onClick={() => this.selectFamily(f.id)}>
                  {f.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="ecp-main">
            <canvas ref={this.canvasRef} className="ecp-canvas" onPointerDown={this.onCanvasDown} />
            {showDirs && (
              <div className="ecp-dirs">
                {EasingCurvePicker.DIRECTIONS.map((d) => (
                  <button key={d.id} type="button" className={direction === d.id ? 'active' : ''} onClick={() => this.selectDirection(d.id)}>
                    {d.label}
                  </button>
                ))}
              </div>
            )}
            {family === 'custom' && (
              <div className="ecp-custom-hint">Drag the orange handles to shape the curve</div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default EasingCurvePicker;
