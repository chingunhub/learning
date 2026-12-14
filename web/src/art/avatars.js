// Star Lake's seven mascots. Original artwork from our practice_tetris project.
// A tiny sticker stage. The ink follows the skull, the pupils look at the
// playfield and the effects ride outside the silhouette. Coordinates are
// authored in a 216-unit square around the centre of the face.
const ink = "#211839";
const white = "#fffdf2";
const pink = "#ff5f89";
const sides = [-1, 1];
const paths = new Map();
function art(ctx) {
  function paint(p, color, width = 0, edge = ink, border = false) {
    if (border) {
      ctx.strokeStyle = white;
      ctx.lineWidth = width + 6;
      ctx.stroke(p);
    }
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(p);
    }
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = edge;
      ctx.stroke(p);
    }
  }
  // Only literal outlines enter this cache. The deforming parts are
  // ellipses or transformed paths, so it stays bounded across matches.
  function path(d, ...args) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    paint(paths.get(d), ...args);
  }
  function oval(x, y, w, h, ...args) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    paint(p, ...args);
  }
  function tint(a, b, y = -40, z = 55) {
    const g = ctx.createLinearGradient(0, y, 0, z);
    g.addColorStop(0, a);
    g.addColorStop(0.73, a);
    g.addColorStop(0.74, b);
    g.addColorStop(1, b);
    return g;
  }
  function at(x, y, angle, sx, sy, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  }
  function pair(draw) {
    for (const dir of sides) at(0, 0, 0, dir, 1, () => draw(dir));
  }
  return { ctx, path, oval, tint, at, pair };
}

const cast = {
  // cheek colour, eye separation, eye height, lips, timing offset
  perfect: ["#ff94ac", 31, 2, 26, 0.3],
  speed: ["#d71752", 27, -2, 27, 1.3],
  master: ["#c474ff", 30, 4, 28, 2.4],
  counter: ["#5186ed", 28, 1, 25, 0.9],
  wide: ["#ff9d77", 36, -24, 18, 1.9],
  stacker: ["#f67738", 31, 2, 28, 2.8],
  adaptive: ["#42bfc5", 33, -13, 26, 3.3],
};
const adaptiveInk = {
  perfect: "#ffd0e3",
  speed: "#ff685c",
  master: "#b28cff",
  wide: "#b7f450",
  stacker: "#ffae40",
  counter: "#61bfff",
};

// Keep every gesture on the match clock, including the follow-through. A
// replay can land halfway into a punch without having simulated the wind-up.
function acting(state, seconds, facing, still) {
  const beat = !still && state?.beat;
  const age = beat ? seconds - beat.at : Infinity;
  const kind = age >= 0 && age < 0.85 ? beat.kind : "";
  const weight = kind ? 0.48 + 0.52 * beat.power : 0;
  const pulse = (length, delay = 0) => {
    const f = (age - delay) / length;
    return f <= 0 || f >= 1 ? 0 : weight * Math.sin(f * Math.PI) ** 2;
  };
  const hit = kind === "hit" || kind === "break";
  const guard = kind === "warning" || kind === "block";
  const small = kind === "drop" || kind === "hold";
  const attack = kind === "send" || kind === "spin" || kind === "quad";
  const big = ["win", "release", "perfect", "clutch", "zone"].includes(kind);
  const cheer = big || kind === "combo" || kind === "clear" || kind === "bank";
  const bounce = small ? pulse(0.14) : pulse(0.2);
  const spring = small ? 0 : pulse(0.28, 0.1);
  const recoil = hit ? bounce - 0.46 * spring : 0;
  const brace = guard ? pulse(0.44) : 0;
  const jab = attack ? pulse(0.23, 0.07) : 0;
  const nod = small ? bounce * 0.31 : bounce - 0.65 * spring;
  const lift = big ? pulse(0.33, 0.12) : 0;
  const cheerBeat = cheer ? pulse(0.21, 0.06) + pulse(0.21, 0.31) : 0;
  const turn = kind === "switch" ? pulse(0.47) : 0;
  const glance = kind === "hold" ? -0.78 * pulse(0.23) : 0;
  return {
    recoil,
    brace,
    jab,
    nod,
    lift,
    cheerBeat,
    turn,
    squint: hit && age < 0.12,
    swivel: kind === "spin" ? pulse(0.33, 0.04) : 0,
    flare: ["chain", "shades", "send", "release"].includes(kind)
      ? pulse(0.5)
      : 0,
    // The right seat is already mirrored by the head transform.
    look: still ? 0 : facing * (glance || state?.look || 0),
    depth: still ? 0 : (state?.depth ?? 0.45) - 0.45,
  };
}

function head(p, { id, t, stressed, specialist, joy, action }) {
  const { path, oval, at, pair, tint } = p;
  const shell = (d, color) => path(d, color, 5, ink, true);
  const shine = (x, y, w = 11) => oval(x, y, w, 3.8, "#ffffffa6");
  switch (id) {
    case "perfect": {
      // The halo falls off its axis the moment someone spoils the board.
      at(
        -10 + 13 * action.recoil + 6 * action.lift,
        (stressed ? -62 : -68) + 3 * Math.sin(t * 3) + 6 * action.nod,
        stressed
          ? -0.42 + 0.37 * action.recoil
          : 0.12 + 0.09 * Math.sin(t * 2) - 0.32 * action.cheerBeat,
        1,
        1,
        () => {
          oval(0, 0, 37, 10, null, 15, ink, true);
          oval(0, 0, 37, 10, null, 9, "#ffb22c");
          oval(0, -2, 37, 10, null, 4, "#fff67e");
        },
      );
      shell(
        "M-66 1C-64 -29 -39 -47 -14 -49Q-27 -70 -1 -53Q20 -75 16 -49C52 -46 63 -16 67 2C93 46 41 63 0 63C-55 64 -90 39 -66 1Z",
        tint("#fffdf4", "#b9e7ff"),
      );
      path("M-68 31Q0 72 70 25Q63 52 2 55Q-56 54 -68 31", "#e4f7ff");
      pair(() => {
        path("M49 26l7 -3m-5 10l8 1", null, 3, "#9d7697");
      });
      break;
    }
    case "speed": {
      pair(() => {
        shell("M30 -38Q64 -48 67 -78Q92 -29 59 -5Z", "#35224d");
        path("M57 -47L68 -65L72 -53L61 -43Z", "#ffd671");
      });
      shell(
        "M-60 -21Q-82 -30 -85 -46L-35 -39Q-37 -55 -56 -63Q-24 -66 -10 -53Q-6 -65 -15 -79Q18 -69 21 -47Q35 -55 43 -54L38 -39Q68 -27 67 -3L80 -11L66 19L77 19Q59 58 3 63Q-57 62 -74 25L-60 24L-83 -4L-63 2Z",
        tint("#ff4945", "#bd184a"),
      );
      path("M-55 -27Q-13 -47 1 -25Q15 -44 51 -26Q17 -15 2 -1Z", "#ff8137");
      const burn = action.flare + (stressed ? 0.36 : 0);
      at(0, 0, 0.093 * burn * Math.sin(t * 27), 1, 1 + 0.18 * burn, () => {
        path(
          "M-35 -40L-54 -53L-24 -47L-10 -35Q8 -35 0 -62L18 -40L6 -27Z",
          burn > 0.58 ? "#fff293" : "#ffd557",
        );
      });
      path(
        "M-52 18Q-24 31 -3 21Q20 28 50 15Q41 55 3 58Q-36 56 -52 18",
        "#ff993d",
      );
      break;
    }
    case "wide": {
      // An impossibly big chin and two independently wobbling eye stalks.
      shell(
        "M-68 0C-78 -71 -29 -74 -10 -44Q1 -46 12 -44C28 -78 80 -58 67 -3C105 52 46 66 2 65C-55 65 -100 46 -68 0Z",
        tint("#a6f451", "#36bf7e"),
      );
      oval(-1, 34, 64, 27, "#fff69f");
      pair(() => {
        oval(7, -5, 2.3, 3.5, "#34634c");
        oval(62, 11, 5.3, 4.5, "#54bd52");
        oval(53, 18, 3, 3, "#54bd52");
      });
      break;
    }
    case "master": {
      // A tiny, very serious sensei with a habit of losing his composure.
      const flick =
        0.1 * Math.sin(t * 5) + 0.53 * action.swivel + 0.17 * action.jab;
      at(-51, -28, flick, 1 - 0.26 * Math.max(0, action.recoil), 1, () => {
        path(
          "M2 13Q-34 11 -35 -24Q-19 -15 13 -14M0 2Q-34 2 -39 29L0 20",
          "#30ddd5",
          4,
          ink,
          true,
        );
      });
      shell(
        "M-65 0Q-76 -46 -63 -74Q-40 -70 -20 -43Q-10 -46 3 -45L-6 -57L21 -44Q39 -68 65 -71Q76 -40 64 -4L77 9L65 10L75 24Q54 54 15 57L0 73L-9 58Q-53 56 -75 28L-62 23L-79 12Z",
        tint("#9472ee", "#6147be"),
      );
      pair(() => {
        path("M33 -42L58 -61L58 -33Z", "#ffabcf", 3);
        path("M43 20L72 14L53 27L68 31L36 39Z", "#e4d4ff");
      });
      path(
        "M-66 -37Q0 -56 66 -35L66 -16Q0 -32 -65 -16Z",
        tint("#233667", "#111332", -42, -20),
        4,
      );
      path("M-64 -35Q0 -51 64 -33", null, 4, "#52fff5");
      oval(1, -32, 13, 13, "#ffbf43", 3);
      at(1, -32, Math.PI * 2 * action.swivel, 1, 1, () =>
        path("M-6 -4H6M0 -4V5", null, 4),
      );
      path("M-40 29Q-4 6 40 31L26 49L16 46L1 68L-8 49L-21 52Z", "#fffafd");
      break;
    }
    case "stacker": {
      pair(() => {
        oval(55, -28, 19, 20, "#ffae46", 5, ink, true);
        oval(56, -29, 11, 12, "#b85144");
      });
      shell(
        "M-64 -4Q-63 -43 0 -44Q63 -43 64 -4C107 40 56 68 4 62C-54 69 -105 41 -64 -4Z",
        tint("#ffac45", "#df6033"),
      );
      path(
        "M-72 18Q-54 35 -23 20Q0 1 23 20Q56 34 72 18C73 73 -75 73 -72 18Z",
        "#fff3c2",
      );
      const hop = Math.min(
        10,
        (joy ? (1 + Math.sin(t * 15)) * 3.7 : 0) +
          8 * action.jab +
          5 * action.nod,
      );
      at(
        -4,
        -2 - hop,
        stressed ? -0.2 + 0.18 * action.recoil : 0.04 + hop * 0.012,
        1,
        1,
        () => {
          shell(
            "M-61 -34Q-54 -73 -14 -73L-12 -79H13L16 -72Q52 -66 60 -34Q73 -34 70 -21L-70 -21Q-76 -33 -61 -34Z",
            tint("#ffda37", "#ff8a22", -60, -22),
          );
          path("M-14 -71L-11 -40M15 -70L11 -40M-60 -33H58", null, 5, "#b95323");
          path("M-43 -47Q-38 -56 -29 -58M-3 -70L-2 -55", null, 6, white);
        },
      );
      break;
    }
    case "adaptive": {
      const hue = adaptiveInk[specialist] || "#49f6cc";
      shell(
        "M-66 -8Q-92 -47 -40 -52Q-44 -72 -14 -60Q8 -85 24 -52Q42 -55 48 -39Q82 -31 69 6Q95 68 13 59Q-44 72 -66 35Q-92 21 -66 -8Z",
        tint(hue, "#2095ae"),
      );
      path("M-35 -48L-36 -57L-14 -50L3 -66L17 -47L31 -47L16 -34Z", "#4767cc");
      path("M-56 26Q-13 48 18 32Q40 23 64 25Q50 55 -9 57Z", "#ffffaa");
      at(-54, 25, action.turn * 4, 1, 1, () =>
        path(
          "M1 -12C-25 -16 -16 20 5 11C19 5 13 -10 2 -5Q-7 0 1 3",
          null,
          5,
          "#5340a3",
        ),
      );
      break;
    }
    case "counter": {
      shell(
        "M-64 -3L-81 -24L-50 -20Q-39 -38 -15 -43Q-15 -56 -40 -74Q9 -80 24 -41Q53 -39 62 -17L80 -20L67 4Q89 63 0 61Q-79 63 -64 -3Z",
        tint("#52c8ff", "#3b64d7"),
      );
      path("M-52 28Q0 -8 57 26L36 54Q5 63 -35 54Z", "#e7fbff");
      at(-29, -33, -0.37, 1, 1, () => {
        path("M-20 -6Q-25 0 -20 7H18Q24 1 19 -6Z", "#ffd29d", 3);
        path("M-5 -6V6M6 -6V6", null, 2, "#bc735a");
      });
      path("M20 -38Q35 -29 48 -32L20 -25Z", "#1e81ce");
      break;
    }
  }
  if (id === "perfect" || id === "wide" || id === "counter")
    shine(-25, id === "wide" ? -32 : -34, 8);
  if (joy && id === "perfect") oval(0, -27, 15, 4, "#fff");
}

// Every eye is posed in its own little coordinate system. Close a lid
// over the pupil, rather than flattening the whole eyeball for a squint.
function eyes(p, face) {
  const { id, mood, t, level, phase, joy, action } = face;
  const { ctx, at, oval, path } = p;
  const frog = id === "wide",
    reptile = id === "adaptive",
    angry = mood === "rage",
    scared = mood === "panic",
    smug = mood === "smug";
  const [, sep, y] = cast[id];
  const blink = (t + phase) % 3.69;
  for (const d of sides) {
    const drift = reptile
      ? 4 * Math.sin(t * 3 + d * 1.5) + action.turn * d * 7
      : frog && joy
        ? 3 * Math.sin(t * 14 + d)
        : 0;
    at(d * sep, y + drift, 0, 1, 1, () => {
      const sad = mood === "sad",
        dead = mood === "lose",
        shock = mood === "stun",
        focused = mood === "focus";
      const lazy =
        id === "master" &&
        !action.swivel &&
        !action.brace &&
        (mood === "idle" || (focused && d < 0));
      const shut =
        blink < 0.115 ||
        action.squint ||
        lazy ||
        mood === "bliss" ||
        mood === "relief" ||
        mood === "laugh" ||
        (mood === "win" && d === 1);
      const wide = shock || scared || mood === "hype";
      const r = frog || reptile ? 23 : wide ? 21 : id === "perfect" ? 16 : 18;
      if (reptile) oval(0, 0, 30, 30, "#bafafa", 5);
      if (frog) oval(0, 0, 29, 29, "#baff60", 4);
      if (dead) {
        path("M-10 -11L10 11M-10 11L10 -11", null, 8);
        return;
      }
      if (shut) {
        const happy = joy || mood === "laugh";
        path(happy ? "M-14 4Q-1 -16 14 4" : "M-14 -2Q0 11 14 -2", null, 7.3);
        if (happy && !frog && !reptile)
          path("M-9 11Q-2 6 9 11", null, 2.5, "#6f355e");
        return;
      }
      const cocky = smug || (id === "speed" && mood === "idle");
      const half = cocky || angry || focused;
      const roll = reptile && (action.turn || !half);
      const sx = wide
        ? 5.2
        : half
          ? 7.6
          : id === "perfect"
            ? 13
            : frog
              ? 9.4
              : 10;
      const dx = roll
        ? Math.sin(t * 3 + d * (1.8 + 4 * action.turn)) * 9 + action.look * 3
        : shock
          ? d * 6
          : (frog ? -d * 4 : 0) +
            2 +
            Math.sin(t * 1.4 + phase) +
            action.look * (id === "perfect" ? 3.5 : 6) +
            3 * action.jab;
      const dy = roll
        ? Math.cos(t * 2 + d * (2 + 4 * action.turn)) * 8 + 4 * action.depth
        : shock
          ? -d * 6
          : (half ? 6 : 1) +
            (wide ? 1.5 * Math.sin(t * 22) : 0) +
            7 * action.depth;
      const tilt = angry
        ? -0.48 * d
        : sad
          ? 0.36 * d
          : focused
            ? -0.24 * d
            : cocky
              ? -0.13 * d
              : 0;
      const lid = angry
        ? -1
        : smug
          ? -3 + 7 * level + (d === 1 ? -3 : 0)
          : focused
            ? -5
            : cocky
              ? -6
              : -20;
      const gleam = joy || mood === "hype";
      // Slanted upper lid. Keep a single outline around the visible sclera.
      ctx.save();
      ctx.rotate(tilt);
      const eye = new Path2D();
      const a = Math.asin(
        half ? (lid - 5 * action.brace - 4 * action.swivel) / r : -1,
      );
      eye.arc(0, 0, r, a, Math.PI - a);
      eye.closePath();
      ctx.fillStyle = white;
      ctx.fill(eye);
      ctx.save();
      ctx.clip(eye);
      ctx.rotate(-tilt);
      if (reptile && action.turn > 0.2) {
        // Both eyes reboot in opposite directions during a strategy change.
        at(0, 0, d * action.turn * 6, 1, 1, () =>
          path(
            "M-3 -18C24 -16 20 21 -4 16C-23 12 -17 -14 0 -10C13 -8 10 7 0 6Q-6 5 -3 -1",
            null,
            5,
          ),
        );
      } else {
        oval(dx, dy, sx, sx + (wide ? 1 : 3), ink);
        if (!wide || gleam)
          oval(dx - sx * 0.3, dy - sx * 0.43, 0.34 * sx, 0.34 * sx, "#fff");
        if (gleam || id === "perfect")
          oval(dx + sx * 0.4, dy + sx * 0.4, 0.24 * sx, 0.24 * sx, "#85e8ff");
      }
      if (sad) oval(0, r - 1, r, 6, "#51d9ff");
      ctx.restore();
      ctx.lineWidth = 4;
      ctx.strokeStyle = ink;
      ctx.stroke(eye);
      ctx.restore();
      const brow =
        id === "master" || angry || focused || cocky || sad || scared;
      if (brow && !frog && !reptile) {
        const h = half ? lid - 4 : -r - 4;
        at(
          0,
          h - (smug && d === 1 ? 8 : 0) - 5 * action.brace - 6 * action.swivel,
          scared ? 0.5 * d : tilt,
          d,
          1,
          () => {
            if (id === "master") {
              path(
                "M-17 2Q-20 -8 -7 -7Q11 -4 24 -11Q22 6 6 5L-6 4Z",
                white,
                3.5,
              );
            } else
              path("M-16 0Q1 2 18 -3", null, angry || id === "speed" ? 8 : 4);
          },
        );
      }
    });
  }
}

function mouth(p, face) {
  const { id, mood, level, t, joy, action } = face;
  const { ctx, oval, at, path } = p;
  const frog = id === "wide",
    speed = id === "speed",
    seal = id === "perfect",
    hamster = id === "stacker",
    shark = id === "counter";
  const y = cast[id][3];
  const dark = "#571532",
    peach = "#ff7582";
  const teeth = () => {
    if (hamster)
      path("M-11 1V12Q-10 17 0 15Q10 17 11 12V1ZM0 1V14", white, 3.2);
    if (speed || shark) path("M-20 -1L-13 10L-8 0M9 -2L15 8L21 -4", white, 3);
  };
  at(0, y, 0, 1, 1, () => {
    if (mood === "lose") {
      path("M-17 6Q0 -9 22 4", null, 5);
      path("M6 2L5 15C6 25 24 24 24 12L22 4Z", peach, 4);
      path("M14 3L13 11", null, 2.5, dark);
    } else if (mood === "stun") {
      oval(0, 7, 9, 12, ink);
    } else if (mood === "sad" || mood === "focus" || mood === "relief") {
      const d =
        mood === "sad"
          ? "M-19 12Q-5 0 0 6Q6 1 19 11"
          : mood === "relief"
            ? "M-20 2Q1 17 20 0"
            : "M-14 6L16 5";
      path(d, null, 5);
      if (hamster) at(0, 5, 0, 1, 1, teeth);
    } else if (mood === "panic" || mood === "rage") {
      const rage = mood === "rage";
      at(0, 5, 0, frog ? 1.5 : 1, 1, () => {
        path(
          "M-25 9C-27 -6 -15 -9 1 -6C20 -11 27 -4 25 9Q24 15 15 12Q6 9 -13 13Q-23 16 -25 9Z",
          rage ? white : ink,
          5,
        );
        if (rage) path("M-22 4L-13 -1L-4 6L6 -1L15 6L23 1", null, 3.2);
        else path("M-16 11Q-4 -1 13 10Z", peach);
      });
    } else if (mood === "smug" || (speed && mood === "idle")) {
      const k = mood === "smug" ? level : 0;
      at(
        5,
        1,
        -0.08 - k * 0.16,
        (frog ? 1.1 : 0.76) + k * 0.48,
        0.67 + k * 0.52,
        () => {
          path("M-29 0Q8 7 31 -10Q20 20 -5 16Q-18 15 -29 0Z", white, 4);
          path("M26 -12Q34 -12 35 -5", null, 4);
          if (speed || shark)
            path("M-19 4L-13 12L-9 4M11 1L17 6L21 -3", null, 2.5);
        },
      );
    } else if (joy || mood === "hype" || mood === "laugh") {
      const w = frog ? 1.08 + level * 0.78 : seal ? 0.74 : 1;
      const h =
        (mood === "laugh" ? 1 + 0.13 * Math.sin(t * 19) : 1) +
        (frog ? 0.43 * action.cheerBeat : 0);
      at(0, -1, 0, w, h, () => {
        const d = "M-31 -2Q-1 3 30 -3C28 35 -22 39 -31 -2Z";
        path(d, dark, 4);
        ctx.save();
        ctx.clip(paths.get(d));
        oval(6, 26, 23, 14, peach);
        oval(2, 20, 8, 3, "#ffafab");
        ctx.restore();
        path(d, null, 4);
        teeth();
      });
    } else if (frog || id === "adaptive") {
      path("M-45 -1Q-30 7 0 4Q38 4 45 -4", null, 5);
      at(
        22,
        4,
        -0.25 - 0.5 * action.cheerBeat,
        1,
        0.85 + Math.sin(t * 4) * 0.13 + action.cheerBeat,
        () => {
          path("M-10 0L-9 12C-9 27 12 27 12 11L10 -2Z", peach, 4);
          path("M1 1L1 11", null, 2.5, dark);
        },
      );
    } else if (shark) {
      path("M-24 0Q-7 8 24 -1", null, 5);
      at(0, 2, 0, 1, 1, teeth);
    } else {
      path("M-15 0Q-8 9 0 0Q8 9 15 0", null, 4.5);
      teeth();
    }
    if (seal || hamster || id === "master")
      path("M-7 -9Q-1 -13 7 -9Q1 1 -2 -3Z", ink, 2);
  });
}

function props(p, { id, mood, t, joy, level, stressed, action }) {
  const { at, path, oval, pair, tint } = p;
  if (id === "counter" || id === "perfect") {
    pair((d) => {
      const glove = id === "counter";
      // Brace with both gloves, then lead with just the board-side fist.
      // Perfect claps twice, and hides behind its flippers on impact.
      const swing = glove && d > 0 ? action.jab + 0.45 * action.flare : 0;
      const guard = Math.max(0, action.recoil, action.brace);
      const squeeze = glove ? guard * 20 : guard * 16 + action.cheerBeat * 25;
      const lift = glove
        ? stressed
          ? 14
          : joy
            ? 30
            : 7
        : joy || stressed
          ? 21
          : 0;
      at(
        (glove ? 61 : 49) - squeeze - 5 * swing,
        57 -
          lift +
          Math.sin(t * (glove ? 11 : 5) + d) * 3 -
          (glove
            ? 14 * guard + 19 * swing
            : 17 * guard - action.cheerBeat * (joy ? 30 : 6)),
        glove ? 0.4 - 0.75 * swing : -0.6 + 0.32 * action.cheerBeat,
        1 + 0.24 * swing,
        1 + 0.24 * swing,
        () => {
          if (glove) {
            path(
              "M-16 -4C-13 -32 26 -25 24 0Q24 18 10 21L-11 21Q-31 10 -21 -2Z",
              tint("#ff425b", "#a6194f", -22, 14),
              5,
              ink,
              true,
            );
            path("M-17 -3Q-8 -4 -8 7", null, 4);
            path("M-10 20H14V28H-10Z", white, 4);
            oval(7, -12, 8, 4, "#ffbfb2");
          } else {
            oval(0, 0, 14, 22, tint(white, "#b9e7ff", -20, 17), 4, ink, true);
            path("M-5 -14V-9M1 -16V-11", null, 2.8, "#9a89b6");
          }
        },
      );
    });
  }
  if (mood === "bliss" || mood === "win") {
    for (const sign of sides) {
      const tick = (0.41 + t * 0.95 + (sign === 1 ? 0.5 : 0)) % 1;
      const s = 0.57 + 0.45 * Math.sin(tick * Math.PI);
      // Keep the arc inside the sticker when the head turns mid-celebration.
      const arc =
        64 + 7 * tick - 10 * (action.swivel + Math.abs(action.recoil));
      at(sign * arc, -37 - 35 * tick, sign * 0.3, s, s, () => {
        path(
          "M0 16C-36 -4 -10 -24 0 -10C13 -24 34 -4 0 16Z",
          pink,
          4,
          ink,
          true,
        );
        oval(-8, -6, 3, 3, white);
      });
    }
  }
  if (mood === "panic" || mood === "stun") {
    at(-68, -30 + 7 * Math.sin(t * 9), -0.07, 1, 1, () => {
      path(
        "M0 -20C-5 -8 -15 1 -13 9C-10 25 13 21 13 8Q11 -3 0 -20Z",
        "#49eeff",
        4,
        ink,
        true,
      );
      oval(-5, 6, 3.6, 5, white);
    });
  }
  if (mood === "sad" || mood === "lose") {
    pair(() => {
      at(
        cast[id][1] + 5,
        cast[id][2] + (mood === "lose" ? 13 : 17),
        -0.13,
        1,
        1,
        () => {
          path("M-6 0Q-3 -6 7 -3L9 16C11 31 -9 29 -7 16Z", "#58deff", 3.5);
          oval(-1, 16, 2, 5, white);
        },
      );
    });
  }
  if (mood === "rage") {
    at(-47, -38, 0.24, 1, 1, () => {
      const d =
        "M-16 -5Q-5 -5 -5 -16M6 -16Q6 -5 16 -5M-16 6Q-5 6 -5 16M5 16Q5 5 16 5";
      path(d, null, 9, white);
      path(d, null, 5, "#f82537");
    });
    for (let i = 0; i < 3; i++) {
      const f = (i / 3 + t * 1.7) % 1;
      const r = (1 - f) * 10;
      oval(-68 - 14 * f, -8 - 48 * f, r, r, white, 2);
    }
  }
  if (mood === "smug" && level > 0.58) {
    at(41, 32, 0, 1, 1, () => path("M1 5L12 0M-1 11L9 14", null, 4, white));
  }
}

function shades({ at, pair, ctx, path }, state, seconds, still) {
  const flying = state.fling && state.mood === "rage";
  if (!flying && (state.mood !== "smug" || state.shades == null)) return;
  const u = Math.min(1, Math.max(0, seconds - state.since) / 0.48);
  if (flying && (still || u >= 1)) return;
  const drop = still
    ? 1
    : Math.min(1, Math.max(0, seconds - state.shades) / 0.34);
  const lift = flying
    ? -61 * Math.sin(u * 2.1)
    : -69 * (1 - drop) ** 3 + 7 * Math.sin(drop * Math.PI * 3) * (1 - drop);
  ctx.save();
  ctx.globalAlpha = flying ? 1 - u * u : Math.min(1, drop * 5);
  const size = flying ? 1 - u * 0.8 : 1;
  at(flying ? -45 * u : 0, 1 + lift, flying ? -u * 3.7 : 0, size, size, () => {
    path("M-62 -11H62", null, 9, ink);
    pair(() => {
      path("M6 -10H57L50 13L40 19H16L9 13Z", "#191735", 4);
      path("M16 -6H26L14 8ZM32 -6H39L23 13H17Z", "#71e8ff");
      path("M6 -11H57", null, 4, "#fff5c8");
      path("M49 10L41 15H23", null, 3, "#8c60fb");
    });
  });
  ctx.restore();
}

export function drawAvatar(
  ctx,
  id,
  state,
  nowSeconds,
  facing = 1,
  reducedMotion = false,
) {
  if (!Object.hasOwn(cast, id)) id = "master";
  const { mood = "idle", level = 0, since = 0, specialist } = state || {};
  const phase = cast[id][4] + (facing < 0 ? 0.47 : 0);
  const t = reducedMotion ? 0 : nowSeconds;
  const age = Math.max(0, nowSeconds - since);
  const joy =
    mood === "bliss" || mood === "win" || mood === "laugh" || mood === "hype";
  const stressed = ["rage", "panic", "stun", "lose", "sad"].includes(mood);
  const action = acting(state, nowSeconds, facing, reducedMotion);
  const face = {
    id,
    mood,
    t,
    phase,
    joy,
    stressed,
    level,
    specialist,
    action,
  };
  const p = art(ctx);
  const wave = Math.sin(t * (joy ? 9 : 3.5) + phase);
  const spring = reducedMotion ? 0 : Math.sin(age * 21) * Math.exp(-age * 6);
  const shake =
    mood === "rage"
      ? Math.sin(42 * t) * 2.6
      : mood === "panic"
        ? Math.sin(25 * t) * 1.8
        : 0;
  const breathe = (joy ? 0.038 : 0.015) * wave;
  const tilt =
    mood === "smug"
      ? -0.08 - level * 0.13
      : mood === "lose"
        ? 0.14
        : mood === "stun"
          ? -0.18
          : 0;
  ctx.save();
  ctx.resetTransform();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(ctx.canvas.width / 216, ctx.canvas.height / 216);
  ctx.lineCap = ctx.lineJoin = "round";
  const { jab, nod, recoil, brace, swivel, turn, lift } = action;
  const bend = Math.max(
    -0.22,
    Math.min(
      0.22,
      tilt - 0.13 * recoil + 0.12 * jab + 0.18 * swivel + 0.11 * turn,
    ),
  );
  const stretch = breathe + spring * 0.06 - 0.084 * nod - 0.075 * brace;
  p.at(
    108 + shake + (4 * jab - 6 * recoil + 1.8 * action.look) * facing,
    114 + wave * (joy ? 4 : 2) - spring * 6 + 6 * nod + 5 * brace - 5 * lift,
    (bend + shake * 0.013 + wave * (joy ? 0.055 : 0.016)) * facing,
    facing * (1 - stretch * 0.48),
    1 + stretch,
    () => {
      head(p, face);
      p.at(
        2 + Math.sin(t * 2 + phase) + 3 * action.look + 3 * jab - 3 * recoil,
        4 * action.depth + 2 * nod - lift * 3,
        0,
        1,
        1,
        () => {
          for (const d of sides)
            p.oval(
              d * 48,
              id === "wide" ? 5 : 20,
              12 + 2 * action.cheerBeat,
              6 + (id === "stacker" ? 4 * jab : 0),
              cast[id][0],
            );
          eyes(p, face);
          mouth(p, face);
          if (id === "speed" && state)
            shades(p, state, nowSeconds, reducedMotion);
        },
      );
      props(p, face);
    },
  );
  ctx.restore();
}
