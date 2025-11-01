/**
 * Extracts the first two letters from a name for avatar placeholders
 * @param name - The full name to extract initials from
 * @returns A 2-letter string with the initials in uppercase
 *
 * Examples:
 * - "John Doe" -> "JD"
 * - "Alice" -> "AL"
 * - "Bob Smith Johnson" -> "BS"
 * - "X" -> "X"
 */
export function getInitials(name: string): string {
  if (!name || name.trim().length === 0) {
    return '??';
  }

  const trimmedName = name.trim();
  const words = trimmedName.split(/\s+/);

  if (words.length >= 2) {
    // If there are multiple words, take first letter of first two words
    return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
  } else {
    // If single word, take first two letters
    const singleWord = words[0];
    if (singleWord.length >= 2) {
      return singleWord.substring(0, 2).toUpperCase();
    } else {
      // If only one character, return just that character
      return singleWord.charAt(0).toUpperCase();
    }
  }
}
