function neck(x) {
  return 0.495 - 0.094 * Math.sin(Math.PI * x) ** 4;
}

function notch(x, y) {
  return Math.hypot(Math.max(0, 0.73 - x), Math.max(0, 0.73 - y)) - 0.235;
}

function circle(x, y) {
  return 0.495 - Math.hypot(x, y);
}

export function distance(mask, x, y) {
  switch (mask) {
    case 0:
      return -1;
    case 1:
      return circle(x, y);
    case 2:
      return circle(1 - x, y);
    case 4:
      return circle(x, 1 - y);
    case 8:
      return circle(1 - x, 1 - y);
    case 6:
      return Math.max(circle(1 - x, y), circle(x, 1 - y));
    case 9:
      return Math.max(circle(x, y), circle(1 - x, 1 - y));
    case 3:
      return neck(x) - y;
    case 12:
      return neck(x) - (1 - y);
    case 5:
      return neck(y) - x;
    case 10:
      return neck(y) - (1 - x);
    case 7:
      return notch(x, y);
    case 11:
      return notch(1 - x, y);
    case 13:
      return notch(x, 1 - y);
    case 14:
      return notch(1 - x, 1 - y);
    case 15:
      return 0.5;
  }
}
