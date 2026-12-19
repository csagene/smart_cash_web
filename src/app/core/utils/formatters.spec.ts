import {
  formatCurrencyMzn,
  formatPercent,
  isValidMozambiquePhone,
  isValidNib,
  isValidNuit,
} from './formatters';
import { roleHasPermission } from '../security/rbac.model';

describe('Formatters & Backend RBAC (Banco Smart)', () => {
  it('formats MZN currency matching smart_cash_mobile', () => {
    expect(formatCurrencyMzn(180000)).toBe('180 000,00 MT');
    expect(formatCurrencyMzn(6874.29)).toBe('6 874,29 MT');
  });

  it('formats percentages in pt-MZ style', () => {
    expect(formatPercent(0.22)).toBe('22,0%');
    expect(formatPercent(0.984, 1)).toBe('98,4%');
  });

  it('validates NUIT, NIB and Mozambique phone numbers', () => {
    expect(isValidNuit('104892371')).toBe(true);
    expect(isValidNuit('12345')).toBe(false);

    expect(isValidNib('000100000048291048211')).toBe(true);
    expect(isValidNib('00010000')).toBe(false);

    expect(isValidMozambiquePhone('84 312 8890')).toBe(true);
    expect(isValidMozambiquePhone('+258 86 710 2234')).toBe(true);
    expect(isValidMozambiquePhone('71 123 4567')).toBe(false);
  });

  it('enforces real smart_cash_api RBAC roles', () => {
    expect(roleHasPermission('ROLE_ADMIN', 'MANAGE_AGENTS')).toBe(true);
    expect(roleHasPermission('ROLE_ADMIN', 'MANAGE_DISBURSEMENTS')).toBe(true);
    expect(roleHasPermission('ROLE_SUPPORT_AGENT', 'SUBMIT_CREDITS')).toBe(true);
    expect(roleHasPermission('ROLE_SUPPORT_AGENT', 'MANAGE_DISBURSEMENTS')).toBe(false);
    expect(roleHasPermission('ROLE_FAE', 'MANAGE_RATES')).toBe(false);
  });
});
