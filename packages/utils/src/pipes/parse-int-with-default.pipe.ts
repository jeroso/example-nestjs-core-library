import { PipeTransform, Injectable } from '@nestjs/common';

@Injectable()
export class ParseIntWithDefaultPipe implements PipeTransform<string, number> {
  constructor(private readonly defaultValue: number) {}

  transform(value: string): number {
    const val = parseInt(value, 10);
    if (isNaN(val)) {
      return this.defaultValue;
    }
    return val;
  }
}
