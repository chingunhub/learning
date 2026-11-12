// Picking the next piece. Supplied and read-only for now.
// In a later drill you'll replace this with a shuffled bag, which is fairer.

const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

// One of the seven piece letters, each as likely as the others.
export function randomType() {
  // Math.random() gives a number from 0 up to (not including) 1.
  // Times 7 and rounded down, that's a whole number from 0 to 6.
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}
