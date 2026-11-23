import { describe, expect, it } from 'bun:test';
import { companyLabel, companyOrigin } from './host';

describe('companyOrigin', () => {
  it('turns a company name into its host', () => {
    expect(companyOrigin('Acme')).toBe('https://acme.app.erp.voltrus.id');
    expect(companyOrigin(' joyodigitama ')).toBe('https://joyodigitama.app.erp.voltrus.id');
  });
  it('keeps a full host or URL, dropping any path', () => {
    expect(companyOrigin('acme.app.erp.voltrus.id')).toBe('https://acme.app.erp.voltrus.id');
    expect(companyOrigin('https://acme.app.erp.voltrus.id/approvals?x=1')).toBe('https://acme.app.erp.voltrus.id');
    expect(companyOrigin('app.erp.voltrus.id')).toBe('https://app.erp.voltrus.id');
    expect(companyOrigin('erp.example.co.id')).toBe('https://erp.example.co.id');
  });
  it('uses http for local servers', () => {
    expect(companyOrigin('10.0.2.2:8790')).toBe('http://10.0.2.2:8790');
    expect(companyOrigin('localhost:8790')).toBe('http://localhost:8790');
    expect(companyOrigin('https://localhost:8790')).toBe('https://localhost:8790');
  });
  it('refuses what cannot be a host', () => {
    expect(companyOrigin('')).toBeNull();
    expect(companyOrigin('acme corp')).toBeNull();
    expect(companyOrigin('a..b')).toBeNull();
  });
});

describe('companyLabel', () => {
  it('shows the company part of its host', () => {
    expect(companyLabel('https://acme.app.erp.voltrus.id')).toBe('acme');
    expect(companyLabel('http://10.0.2.2:8790')).toBe('10.0.2.2:8790');
  });
});
