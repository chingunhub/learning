// The display alphabet comes from our Star Lake artwork. The artist supplies
// shapes and ink. A student's counter() owns the power, lift and motion.
const digits = [
  'M2 0H10V14L8 16H0V2ZM4 3V13H6V3Z',
  'M1 2L5 0H8V16H3.7V4.4L1 5.6Z',
  'M2 0H10V8L4 11V12.6H10V16H0V9L6 6V3.3H4V5H0V2Z',
  'M1.7 0H10V6L8 7.6 10 9V14L8 16H0V12.6H6V9.4H2.5V6.1H6V3.3H0V1.8Z',
  'M1.8 0H5.6L3.5 9H6V4H10V16H6V12.4H0V8Z',
  'M0 0H10V3.4H4V6H8L10 8V14L8 16H0V11.5H4V13H6V9.4H0Z',
  'M2 0H10V3.4H4V6H8L10 8V14L8 16H0V2ZM4 9V13H6V9Z',
  'M0 0H10V3L5.7 16H1L5.6 3.5H0Z',
  'M2 0H10V6L8.3 7.6 10 9V14L8 16H0V9L1.6 7.6 0 6V2ZM4 3V6H6V3ZM4 9V13H6V9Z',
  'M2 0H10V14L8 16H0V12.6H6V10H2L0 8V2ZM4 3V7H6V3Z',
];
let paths;
const flame = [
  ['#fb9d28', '#c94321', '#fff08d'],
  ['#ff5b22', '#aa1642', '#ffda58'],
  ['#fa2067', '#710741', '#ffabb4'],
  ['#df1391', '#541570', '#ffea79'],
];
const wave = [
  ['#26d7b5', '#1372a7', '#afffe7'],
  ['#33aaff', '#3a3cbf', '#a5ffff'],
  ['#8265ff', '#551cb5', '#facaff'],
  ['#9a23f2', '#3d1789', '#72ffee'],
];

export function letterCounter(ctx, n, ink, time, combo = false) {
  const { power, scale, dx, lean } = ink;
  const colours = combo ? wave : flame;
  const tier = power < 0.38 ? 0 : power < 0.6 ? 1 : power < 0.79 ? 2 : 3;
  const [hot, shade, bright] = colours[tier];
  const border = '#090d29';
  ctx.save();
  ctx.translate(dx, -power);
  ctx.rotate(lean - 0.085);
  ctx.scale(scale, scale);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.lineJoin = 'round';
  const fill = (path, body, width = 0, edge = border) => {
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = edge;
      ctx.stroke(path);
    }
    ctx.fillStyle = body;
    ctx.fill(path, 'evenodd');
  };
  if (power > 0) {
    // Vary the horizontal cuts instead of disturbing the silhouette of each digit.
    for (let side = 0; side < 2; side++) {
      ctx.save();
      if (side) ctx.rotate(Math.PI);
      const point = 31 + 5 * power;
      const tail = 3 + power * 5;
      const back = new Path2D();
      back.moveTo(-point, 11);
      back.lineTo(-27, 1);
      back.lineTo(-31, -4);
      back.lineTo(-19, -9);
      back.lineTo(-20, -15);
      back.lineTo(7, -14);
      back.lineTo(14, -19 - tail);
      back.lineTo(17, -12);
      back.lineTo(31, -15);
      back.lineTo(23, -2);
      back.lineTo(-12, 11);
      back.closePath();
      fill(back, side ? shade : hot, 4);
      ctx.restore();
    }
    const edge = Math.floor(time / 47);
    for (let i = 0; i < 4 + tier * 3; i++) {
      const dir = i % 2 === 1 ? -1 : 1;
      const z = (i * 0.37 + time * 0.0009) % 1;
      const x = dir * (15 + 18 * z);
      const y = -dir * (14 + 10 * Math.sin(i * 5 + z * 3)) + ((i % 3) - 1) * 6;
      const lift = power * (4 + 6 * Math.sin((i + 5) * 43 + edge * 0.7));
      const shard = new Path2D();
      shard.moveTo(x, y);
      shard.lineTo(x + dir * (5 + 3 * power), y - lift);
      shard.lineTo(x + dir * 2, y + 4);
      shard.closePath();
      fill(shard, i % 3 ? hot : bright, 1.6);
    }
  }
  paths ??= digits.map((d) => new Path2D(d));
  const values = String(Math.max(0, Math.floor(n)));
  const size = Math.min(1.88 + 0.23 * power, 53 / (values.length * 11.6));
  ctx.scale(size, size);
  ctx.translate(-(values.length * 11.6 - 1.6) / 2, -8);
  const paint = ctx.createLinearGradient(0, 0, 0, 16);
  paint.addColorStop(0, power ? '#fff' : '#adbbd1');
  paint.addColorStop(0.58, power ? '#fffaf0' : '#91a1bb');
  paint.addColorStop(0.6, power ? bright : '#7284a6');
  paint.addColorStop(1, power ? hot : '#657598');
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < values.length; i++) {
      const g = paths[Number(values[i])];
      if (!g) continue;
      ctx.save();
      ctx.translate(i * 11.6, pass ? 0 : 1.65);
      fill(g, pass ? paint : shade, pass ? 1.9 : 3.3);
      ctx.restore();
    }
  ctx.restore();
}
