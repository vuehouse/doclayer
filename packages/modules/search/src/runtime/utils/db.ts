/**
 * Decompresses Nuxt Content database.
 *
 * @param base64String - The base64 string to decompress.
 * @returns The decompressed string.
 */
export async function decompressData(base64String: string): Promise<string> {
  const { gunzipSync } = await import('node:zlib');
  const buffer = Buffer.from(base64String, 'base64');
  return gunzipSync(buffer).toString('utf8');
}
