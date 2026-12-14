import { createStage } from '@blockfall/stage';
import { dropDistance } from './engine/collision.js';
import { pieceCells } from './engine/pieces.js';

// A fixed view of two real 10 × 20 wells. The outer stage handles scaling and keyboard focus.
export function createLab() {
  const cell = 12;
  const left = [10, 158];
  const top = 36;
  const stage = createStage({ width: 298, height: 294, zoom: 2 });
  stage.canvas.style.background = '#0c1220';
  const summaries = [];
  stage.canvas.setAttribute('role', 'img');
  const { ctx } = stage;
  function board(index, label, grid, piece = null, ghost = false) {
    const x = left[index];
    ctx.save();
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(x - 6, 0, 133, 294);
    ctx.fillStyle = index ? '#7ce6ca' : '#b4caff';
    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui';
    ctx.fillText(label, x + 60, 20, 131);
    ctx.fillStyle = index ? '#225449' : '#2a436a';
    ctx.fillRect(x, 27, cell * 10, 1);
    function block(row, col, color) {
      const sx = x + col * cell, sy = top + row * cell;
      ctx.fillStyle = color ?? '#161f31';
      ctx.fillRect(sx, sy, cell - 1, cell - 1);
      if (color) {
        ctx.fillStyle = '#ffffff38';
        ctx.fillRect(sx, sy, cell - 1, 2);
        ctx.fillStyle = '#080e1c24';
        ctx.fillRect(sx, sy + cell - 3, cell - 1, 2);
      }
    }
    ctx.font = '9px monospace';
    ctx.fillStyle = '#8196b6';
    for (let i = 0; i < 10; i++) ctx.fillText(i, x + (i + 0.5) * cell, 287);
    const filledRows = [];
    grid.forEach((row, r) => {
      const columns = [];
      row.forEach((color, c) => {
        block(r, c, color);
        if (color !== null) columns.push(c);
      });
      if (columns.length) filledRows.push('row ' + r + ', columns ' + columns.join(' '));
    });
    const location = piece
      ? piece.type + ' at row ' + piece.row + ', column ' + piece.col + ', facing ' + piece.rotation + '. '
      : '';
    summaries[index] =
      label + '. ' + location + (filledRows.length ? filledRows.join('. ') + '.' : 'Empty well.');
    stage.canvas.setAttribute('aria-label', summaries.join(' '));
    if (piece && ghost) {
      const row = piece.row + dropDistance(grid, piece);
      ctx.globalAlpha = .35;
      for (const pos of pieceCells({ ...piece, row })) {
        if (pos.row >= 0 && pos.row < grid.length) block(pos.row, pos.col, piece.color);
      }
      ctx.globalAlpha = 1;
    }
    if (piece) {
      for (const { row, col } of pieceCells(piece)) {
        if (row >= 0 && row < grid.length && col >= 0 && col < grid[row].length) block(row, col, piece.color);
      }
    }
    ctx.restore();
  }
  // In a feature diagram, mark the cells counted as holes and the roof of each column.
  function profile(grid, heights) {
    heights.forEach((h, c) => {
      if (h <= 0 || h > grid.length) return;
      const roof = grid.length - h;
      ctx.fillStyle = '#87d9ae';
      ctx.fillRect(left[1] + c * cell + 1, top + roof * cell + 1, cell - 1, 2);
      for (let r = roof + 1; r < grid.length; r++) {
        if (grid[r][c] === null) {
          ctx.fillStyle = '#efa687';
          ctx.fillRect(left[1] + c * cell + 4, top + r * cell + 4, 5, 5);
        }
      }
    });
  }
  function cellAt(index, event) {
    const { x, y } = stage.point(event);
    const col = Math.floor((x - left[index]) / cell);
    const row = Math.floor((y - top) / cell);
    return col >= 0 && col < 10 && row >= 0 && row < 20 ? { row, col } : null;
  }
  function outlineCell(index, row, col) {
    ctx.strokeStyle = '#f5ebc1';
    ctx.lineWidth = 2;
    ctx.strokeRect(left[index] + col * cell + 1, top + row * cell + 1, cell - 2, cell - 2);
  }
  function route(index, poses) {
    if (poses.length < 2) return;
    const center = pose => {
      const cells = pieceCells(pose);
      return [left[index] + cells.reduce((n,p) => n + p.col + .5,0) / 4 * cell,
        top + cells.reduce((n,p) => n + p.row + .5,0) / 4 * cell];
    };
    ctx.save();
    ctx.strokeStyle = '#9edde1';
    ctx.lineWidth = 1.7;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    poses.forEach((p,i) => i ? ctx.lineTo(...center(p)) : ctx.moveTo(...center(p)));
    ctx.stroke();
    ctx.restore();
  }
  // A shared slider drives route inspection and replay. The label also identifies it to a screen reader.
  function slider(title, onSeek) {
    const wrap = document.createElement('label');
    wrap.style.cssText = 'display:flex;align-items:center;gap:12px;width:min(100%,360px);font-size:12px';
    wrap.textContent = title;
    const input = document.createElement('input');
    input.setAttribute('aria-label', title);
    input.type = 'range';
    input.min = 0;
    input.style.cssText = 'flex:1;min-width:0;accent-color:#71dfd0';
    input.oninput = () => onSeek(Number(input.value));
    wrap.append(input);
    document.querySelector('.stage-status').before(wrap);
    return (value, max) => {
      input.max = Math.max(1, max);
      input.value = value;
      input.disabled = max <= 0;
      wrap.style.display = max > 0 ? 'flex' : 'none';
    };
  }
  return { ...stage, board, profile, cellAt, outlineCell, route, slider,
    say: (text, tone = 'info') => stage.say(text, tone) };
}
