import { Injectable, inject, signal, computed, effect, Service } from '@angular/core';

import { DOCUMENT } from '@angular/common';
import { AppInitService } from '../auth/services/appinit/appinit.service';

// src/app/core/services/theme.service.ts

export interface TenantMetaConfig {
  cId: string;
  name: string;
  environment: 'development' | 'production' | 'staging';
}





// export interface TenantThemeColors {
export interface TenantColorsConfig {
   // Existing branding properties
  primary: string;
  secondary: string;

  navbarStyle: 'light' | 'dark' | 'tenant-colored';
  btnTextPrimary?: string
    accent?: string;
 
 
 
  // 1. Main application header
  headerBackground?: string;
  headerText?: string;
  headerMutedText?: string;
  headerBorder?: string;

  // 2. Header navigation links
  navText?: string;
  navHoverBackground?: string;
  navHoverText?: string;
  navActiveBackground?: string;
  navActiveText?: string;
  navActiveBorder?: string;

  // 3. Header action buttons
  actionBackground?: string;
  actionText?: string;
  actionBorder?: string;
  actionHoverBackground?: string;
  actionHoverText?: string;
  actionHoverBorder?: string;
  actionActiveBackground?: string;
  actionActiveText?: string;

  // 4. Secondary/local page navigation
  localNavBackground?: string;
  localNavText?: string;
  localNavBorder?: string;
  localNavHoverBackground?: string;
  localNavHoverText?: string;
  localNavActiveBackground?: string;
  localNavActiveText?: string;

  // 5. General interaction
  focusRing?: string;
}






export interface TenantAssetsConfig {
  logoLargeUrl?: string;
  logoSmallUrl?: string;
}

// Master interface nesting the sub-objects together safely
export interface TenantTheme {
  meta: TenantMetaConfig;
  colors: TenantColorsConfig;
  assets: TenantAssetsConfig;
}





@Service() // Angular 22 shorthand for @Injectable({ providedIn: 'root' })
export class TenantService {

  private document = inject(DOCUMENT);

  private readonly _cId = signal<string>('');  // _tenantId
  readonly cId = this._cId.asReadonly();

  private readonly _version = signal<string>('');  //  
  readonly version = this._version.asReadonly();

  private readonly _versiondb = signal<string>('');  //  
  readonly versiondb = this._versiondb.asReadonly();


  private readonly _isLiveSystem = signal<boolean>(false);
  readonly isLiveSystem = this._isLiveSystem.asReadonly();

  private readonly _isAuthenticated = signal<boolean>(false);
  readonly isAuthenticated = this._isAuthenticated.asReadonly();


  // these are setup for hot swaps, does not really happen here

  // 1. Core State Signal
  private themeState = signal<TenantTheme | null>(null);
  readonly currentTheme = this.themeState.asReadonly();

  /*
logoLargeUrl and logoSmallUrl is an external CDN ish address of the logo
from the assets object

  */

  // 2. Multi-Level Computed Asset Locators
  readonly logoLarge = computed(() => {
    const tenant = this.themeState();
    if (!tenant) return ' default-logo-large.svg';
    // Use '/tenants/...' instead of '/public/tenants/...



    return tenant.assets.logoLargeUrl || `/tenants/${tenant.meta.cId}/logo-large.jpg`;
    //  return tenant.assets.logoLargeUrl || `public/tenants/${tenant.meta.cId}/logo-large.svg`;
  });


  readonly logoSmall = computed(() => {
    const tenant = this.themeState();
    if (!tenant) return '/default-logo-small.svg';
    return tenant.assets.logoSmallUrl || `/tenants/${tenant.meta.cId}/logo-small.jpg`;
  });

 

private readonly defaultThemeColors: TenantColorsConfig = {
  primary: '#0d6efd',
  secondary: '#6c757d',

  headerBackground: '#0d6efd',
  headerText: '#ffffff',
  headerMutedText: '#e5e5e5',
  headerBorder: '#0a58ca',

  navbarStyle: 'light',

  navText: '#ffffff',
  navHoverBackground: '#084298',
  navHoverText: '#ffffff',
  navActiveBackground: '#ffffff',
  navActiveText: '#0d6efd',
  navActiveBorder: '#ffffff',

  actionBackground: '#ffffff',
  actionText: '#212529',
  actionBorder: '#dee2e6',
  actionHoverBackground: '#e9ecef',
  actionHoverText: '#212529',
  actionHoverBorder: '#adb5bd',
  actionActiveBackground: '#dee2e6',
  actionActiveText: '#212529',

  localNavBackground: '#ffffff',
  localNavText: '#212529',
  localNavBorder: '#ced4da',
  localNavHoverBackground: '#e9ecef',
  localNavHoverText: '#212529',
  localNavActiveBackground: '#0d6efd',
  localNavActiveText: '#ffffff',

  focusRing: '#0d6efd'
};



  // 3. Dynamic Property Injector

constructor() {
  effect(() => {
    const theme = this.themeState();
    const root = this.document?.documentElement;

    if (!root) return;

    const colors = {
      ...this.defaultThemeColors,
      ...(theme?.colors ?? {})
    };

    // Existing branding variables
    root.style.setProperty('--primary-color', colors.primary);
    root.style.setProperty('--secondary-color', colors.secondary);

    // 1. Application header
    root.style.setProperty('--header-bg', colors.headerBackground!);

    const headerText =  colors.headerText ?? this.getContrastText(colors.headerBackground ?? colors.primary);

    root.style.setProperty('--header-text', headerText);
    root.style.setProperty('--header-muted', colors.headerMutedText!);
    root.style.setProperty('--header-border', colors.headerBorder!);

    // 2. Header navigation
    root.style.setProperty('--nav-text', colors.navText!);
    root.style.setProperty('--nav-hover-bg', colors.navHoverBackground!);
    root.style.setProperty('--nav-hover-text', colors.navHoverText!);
    root.style.setProperty('--nav-active-bg', colors.navActiveBackground!);
    root.style.setProperty('--nav-active-text', colors.navActiveText!);
    root.style.setProperty('--nav-active-border', colors.navActiveBorder!);

    // 3. Header action buttons
    root.style.setProperty('--action-bg', colors.actionBackground!);
    root.style.setProperty('--action-text', colors.actionText!);
    root.style.setProperty('--action-border', colors.actionBorder!);
    root.style.setProperty('--action-hover-bg', colors.actionHoverBackground!);
    root.style.setProperty('--action-hover-text', colors.actionHoverText!);
    root.style.setProperty('--action-hover-border', colors.actionHoverBorder!);
    root.style.setProperty('--action-active-bg', colors.actionActiveBackground!);
    root.style.setProperty('--action-active-text', colors.actionActiveText!);

    // 4. Local page navigation
    root.style.setProperty('--local-nav-bg', colors.localNavBackground!);
    root.style.setProperty('--local-nav-text', colors.localNavText!);
    root.style.setProperty('--local-nav-border', colors.localNavBorder!);
    root.style.setProperty('--local-nav-hover-bg', colors.localNavHoverBackground!);
    root.style.setProperty('--local-nav-hover-text', colors.localNavHoverText!);
    root.style.setProperty('--local-nav-active-bg', colors.localNavActiveBackground!);
    root.style.setProperty('--local-nav-active-text', colors.localNavActiveText!);

    // 5. Accessibility
    root.style.setProperty('--theme-focus-ring', colors.focusRing!);
  });
}




  tenant: any;


  private appInitService = inject(AppInitService);

  //  initTenantTheme(): Promise<boolean> {
  async initTenantTheme(): Promise<boolean> {

    // 1. Must succeed first so cId / companyDetails are populated
    this.tenant = await this.appInitService.init();

    // 2. Apply tenant theme using the loaded data
    // await this.applyThemeForTenant(this.appInitService.appConfig);


    //this.loadMockTheme(this.tenant['cId']);
    this.loadTenantTheme(this.tenant);

    return Promise.resolve(true);
  }


  // Inside src/app/core/services/theme.service.ts

  private loadTenantTheme(tenant: any): void {

    const cId = tenant?.['cId'] ?? null;

    console.log(tenant)

    const tenants: Record<string, TenantTheme> = {
      'jmb001': {
        meta: {
          cId: cId,
          name: 'JMB LIVE',
          environment: 'production'
        },
colors: {
  primary: '#263b70',           // Swapped to navy so primary elements remain visible on white
  secondary: '#ffffff',         // Swapped to white for secondary surfaces/inverted text
  navbarStyle: 'light',         // Updated from 'tenant-colored' to reflect a white header

  // Main Header (White Background)
  headerBackground: '#ffffff',
  headerText: '#192a50',        // Deep navy (13.8:1 contrast against white)
  headerMutedText: '#475569',   // Slate gray (7.5:1 contrast against white)
  headerBorder: '#cbd5e1',      // Subtle cool gray divider

  // Primary Navigation Links
  navText: '#263b70',           // Brand navy (10.7:1 contrast against white)
  navHoverBackground: '#e5eaf4',
  navHoverText: '#192a50',
  navActiveBackground: '#263b70',
  navActiveText: '#ffffff',
  navActiveBorder: '#263b70',

  // Header Action Buttons (e.g., Login, Sign Up, CTA)
  actionBackground: '#263b70',
  actionText: '#ffffff',
  actionBorder: '#263b70',
  actionHoverBackground: '#192a50',
  actionHoverText: '#ffffff',
  actionHoverBorder: '#192a50',
  actionActiveBackground: '#405b96',
  actionActiveText: '#ffffff',

  // Secondary / Local Navigation (Slightly tinted off-white to distinguish from the white header)
  localNavBackground: '#f8fafc',
  localNavText: '#263b70',
  localNavBorder: '#cbd5e1',
  localNavHoverBackground: '#e5eaf4',
  localNavHoverText: '#192a50',
  localNavActiveBackground: '#263b70',
  localNavActiveText: '#ffffff',

  focusRing: '#2563eb'          // Retains strong contrast (4.6:1) against white
}
,
        assets: {
          // Fallback to local files if omitted, or pass explicit strings here
          logoLargeUrl: '',
          logoSmallUrl: ''
        }
      },


      'jmbtest': {
        meta: {
          cId: cId,
          name: 'JMB TEST',
          environment: 'production'
        },
colors: {
  primary: '#ffffff',           // High-contrast surface for active pills & buttons
  secondary: '#f59e0b',         // Main vibrant amber brand color
  navbarStyle: 'tenant-colored',

  // Main Header (Solid Amber Banner)
  headerBackground: '#f59e0b',  // Vibrant amber-500 banner
  headerText: '#451a03',        // Deep espresso-brown (9.5:1 contrast on amber)
  headerMutedText: '#78350f',   // Dark bronze (5.2:1 contrast on amber)
  headerBorder: '#d97706',      // Richer amber-600 bottom border

  // Primary Navigation Links
  navText: '#451a03',           // Deep espresso for crisp readability
  navHoverBackground: '#fbbf24',// Lighter amber-400 lift on hover
  navHoverText: '#451a03',
  navActiveBackground: '#ffffff',
  navActiveText: '#78350f',     // Dark bronze text inside white active pill (7.1:1)
  navActiveBorder: '#ffffff',

  // Header Action Buttons (White buttons popping off the amber banner)
  actionBackground: '#ffffff',
  actionText: '#78350f',        // Dark bronze text (7.1:1 contrast on white)
  actionBorder: '#ffffff',
  actionHoverBackground: '#fef3c7', // Warm pale cream hover
  actionHoverText: '#451a03',
  actionHoverBorder: '#fef3c7',
  actionActiveBackground: '#fde68a',
  actionActiveText: '#451a03',

  // Secondary / Local Navigation (White bar below the amber banner)
  localNavBackground: '#ffffff',
  localNavText: '#78350f',      // Dark bronze text (7.1:1 contrast on white)
  localNavBorder: '#fde68a',    // Soft warm amber divider
  localNavHoverBackground: '#fef3c7',
  localNavHoverText: '#451a03',
  localNavActiveBackground: '#b45309', // Deep amber-700 pill (5.0:1 with white text)
  localNavActiveText: '#ffffff',

  focusRing: '#451a03'          // Deep espresso ring so it's visible on both amber and white
}

,
        assets: {
          logoLargeUrl: '',
          logoSmallUrl: ''
        }
      },

      // register101
      'rlacey2': {
        meta: {
          cId: cId,
          name: 'register101',
          environment: 'production'
        },

colors: {
  primary: '#ffffff',
  secondary: '#c92d27',
  navbarStyle: 'tenant-colored',

  headerBackground: '#c92d27',
  headerText: '#ffffff',
  headerMutedText: '#f5dedd',
  headerBorder: '#a91f1a',

  navText: '#ffffff',
  navHoverBackground: '#a91f1a',
  navHoverText: '#ffffff',
  navActiveBackground: '#ffffff',
  navActiveText: '#9f201b',
  navActiveBorder: '#ffffff',

  actionBackground: '#ffffff',
  actionText: '#222222',
  actionBorder: '#d8d8d8',
  actionHoverBackground: '#f0f0f0',
  actionHoverText: '#111111',
  actionHoverBorder: '#aaaaaa',
  actionActiveBackground: '#e5e5e5',
  actionActiveText: '#111111',

  localNavBackground: '#ffffff',
  localNavText: '#263238',
  localNavBorder: '#cbd5e1',
  localNavHoverBackground: '#fce8e7',
  localNavHoverText: '#9f201b',
  localNavActiveBackground: '#c92d27',
  localNavActiveText: '#ffffff',

  focusRing: '#2563eb'
}  ,
        assets: {
          logoLargeUrl: '',
          logoSmallUrl: ''
        }
      }


    };

    console.log('setting tenant')
    this._cId.set(cId)
    this._version.set(tenant?.['version'] ?? '0.0.0') // of the package

    this._versiondb.set(tenant?.['versiondb'] ?? 'ng750') // of the db


    console.log('check this is set on login')
    let isAuthenticated = !!tenant?.['authenticatedUsername'];

    isAuthenticated = true

    this._isAuthenticated.set(isAuthenticated);

    let live = !!tenant?.['liveSystem'];

    live = true

    this._isLiveSystem.set(live);

    // Safe runtime execution fallback selector

    this.themeState.set(tenants[cId] || tenants['jmbtest']);
  }




  private getContrastText(hex: string): string {
    /*
It is quite possible that future tenants will supply colours without knowing which text colours
 work against them.

Provide an automatic contrast fallback for text colours.
    */

  const clean = hex.replace('#', '');

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '#000000';
  }

  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;

  const linear = (value: number) =>
    value <= 0.04045
      ? value / 12.92
      : Math.pow((value + 0.055) / 1.055, 2.4);

  const luminance =
    0.2126 * linear(r) +
    0.7152 * linear(g) +
    0.0722 * linear(b);

  return luminance > 0.179 ? '#000000' : '#ffffff';
}

}
