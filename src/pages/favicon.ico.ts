import { png, sign } from '../bommel/icon';

const SIZES = [16, 32, 48];

/** For browsers and search engines that do not take the SVG. An .ico is a list of pictures with a table in front. */
export const GET = async () => {
  const pictures = await Promise.all(SIZES.map((size) => png(sign(), size)));

  const table = new DataView(new ArrayBuffer(6 + 16 * SIZES.length));
  table.setUint16(2, 1, true); // icons, not mouse pointers
  table.setUint16(4, SIZES.length, true);
  let offset = table.byteLength;
  for (const [index, size] of SIZES.entries()) {
    const entry = 6 + 16 * index;
    const { length } = pictures[index]!;
    table.setUint8(entry, size);
    table.setUint8(entry + 1, size);
    table.setUint16(entry + 4, 1, true); // colour planes
    table.setUint16(entry + 6, 32, true); // bits per pixel
    table.setUint32(entry + 8, length, true);
    table.setUint32(entry + 12, offset, true);
    offset += length;
  }
  return new Response(new Blob([table, ...pictures]));
};
