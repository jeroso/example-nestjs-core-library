import { promisify } from 'util';
import * as zlib from 'zlib';

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

export class CompressionUtil {
  static async compress(
    data: any,
    threshold: number = 1024,
  ): Promise<{ compressed: boolean; data: string }> {
    const jsonString = JSON.stringify(data);

    if (Buffer.byteLength(jsonString) < threshold) {
      return { compressed: false, data: jsonString };
    }

    const compressed = await gzip(jsonString);
    return {
      compressed: true,
      data: compressed.toString('base64'),
    };
  }

  static async decompress(data: string, isCompressed: boolean): Promise<any> {
    if (!isCompressed) {
      return JSON.parse(data);
    }

    const buffer = Buffer.from(data, 'base64');
    const decompressed = await gunzip(buffer);
    return JSON.parse(decompressed.toString());
  }

  static calculateSize(data: any): number {
    const jsonString = JSON.stringify(data);
    return Buffer.byteLength(jsonString);
  }
}
