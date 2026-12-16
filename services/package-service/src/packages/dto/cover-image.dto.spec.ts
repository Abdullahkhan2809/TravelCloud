import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdatePackageDto } from './update-package.dto.js';

const errors = (coverImageUrl: unknown) =>
  validateSync(plainToInstance(UpdatePackageDto, { coverImageUrl })).map((e) => e.property);

describe('coverImageUrl', () => {
  it('accepts an https URL', () => expect(errors('https://res.cloudinary.com/demo/image/upload/a.jpg')).toEqual([]));
  it('accepts null, which clears the cover', () => expect(errors(null)).toEqual([]));
  it('rejects http and non-URLs', () => {
    expect(errors('http://example.com/a.jpg')).toEqual(['coverImageUrl']);
    expect(errors('javascript:alert(1)')).toEqual(['coverImageUrl']);
  });
});
