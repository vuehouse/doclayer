const CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
/**
 * `utilUID` utility function
 *
 * Generates a random UID (short by default) string.
 *
 * @param length - Length of the UID string. Default is 6.
 * @param chars - Characters to use for generating the UID. Default is lowercase letters and digits.
 * @returns Random UUID string.
 * @example
 * ```ts
 * const uid = utilUID();
 * console.log(uid); // asd42df
 * ```
 */
export default function utilUID(length: number = 6, chars: string = CHARS): string {
  let result = '';
  // Iterate over given ID length and build the string from the provided characters
  for (let iterator = 0; iterator < length; iterator++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    result += chars[randomIndex];
  }
  return result;
}
