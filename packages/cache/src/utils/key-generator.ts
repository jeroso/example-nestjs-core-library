import * as crypto from 'crypto';

export class CacheKeyGenerator {
  static generate(
    className: string,
    methodName: string,
    args: any[],
    options?: {
      prefix?: string;
      suffix?: string;
      version?: string;
      namespace?: string;
    },
  ): string {
    const parts: string[] = [];

    if (options?.namespace) {
      parts.push(options.namespace);
    }

    if (options?.prefix) {
      parts.push(options.prefix);
    }

    parts.push(className);
    parts.push(methodName);

    if (args.length > 0) {
      const argsHash = this.hashArgs(args);
      parts.push(argsHash);
    }

    if (options?.version) {
      parts.push(`v${options.version}`);
    }

    if (options?.suffix) {
      parts.push(options.suffix);
    }

    return parts.join(':');
  }

  static hashArgs(args: any[]): string {
    const serialized = JSON.stringify(args, this.replacer);
    return crypto.createHash('md5').update(serialized).digest('hex');
  }

  private static replacer(key: string, value: any): any {
    if (value === undefined) {
      return '__undefined__';
    }
    if (value === null) {
      return '__null__';
    }
    if (typeof value === 'function') {
      return '__function__';
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (value instanceof RegExp) {
      return value.toString();
    }
    return value;
  }

  static parsePattern(pattern: string): RegExp {
    // 와일드카드를 정규표현식으로 변환
    const regexPattern = pattern
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]');

    return new RegExp(`^${regexPattern}$`);
  }
}
