import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  BANCO_SMART_BRAND_CONFIG,
  BrandConfig,
  CreditProductConfig,
  DisbursementChannelId,
} from './brand.config';

const BRAND_STORAGE_KEY = 'smart_cash_brand_config_v1';

@Injectable({ providedIn: 'root' })
export class BrandConfigService {
  private readonly _config = signal<BrandConfig>(this.loadInitialConfig());

  readonly config = this._config.asReadonly();

  updateBrandIdentity(
    patch: Partial<
      Pick<
        BrandConfig,
        'appName' | 'institutionName' | 'tagline' | 'apiBaseUrl' | 'minBiometricConfidence'
      >
    >
  ): void {
    this._config.update((current) => {
      const next = { ...current, ...patch };
      this.saveConfig(next);
      return next;
    });
  }

  toggleDisbursementChannel(channelId: DisbursementChannelId, enabled: boolean): void {
    this._config.update((current) => {
      const next = {
        ...current,
        supportedDisbursementChannels: current.supportedDisbursementChannels.map((ch) =>
          ch.id === channelId ? { ...ch, enabled } : ch
        ),
      };
      this.saveConfig(next);
      return next;
    });
  }

  updateCreditProduct(productId: string, patch: Partial<CreditProductConfig>): void {
    this._config.update((current) => {
      const next = {
        ...current,
        creditProducts: current.creditProducts.map((product) =>
          product.id === productId ? { ...product, ...patch } : product
        ),
      };
      this.saveConfig(next);
      return next;
    });
  }

  resetDefaults(): void {
    const base = structuredClone(BANCO_SMART_BRAND_CONFIG);
    base.apiBaseUrl = environment.apiBaseUrl;
    this._config.set(base);
    try {
      localStorage.removeItem(BRAND_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  private loadInitialConfig(): BrandConfig {
    const base = structuredClone(BANCO_SMART_BRAND_CONFIG);
    base.apiBaseUrl = environment.apiBaseUrl;
    try {
      const raw = localStorage.getItem(BRAND_STORAGE_KEY);
      if (raw) {
        return { ...base, ...(JSON.parse(raw) as Partial<BrandConfig>) };
      }
    } catch {
      // ignore
    }
    return base;
  }

  private saveConfig(cfg: BrandConfig): void {
    try {
      localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // ignore
    }
  }
}
