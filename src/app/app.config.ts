// app.config.ts
import { ApplicationConfig, provideAppInitializer, inject, provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withDebugTracing, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';
import { TenantService } from './core/http/tenant.service';
import { CookieService } from './core/services/cookie.service';
import { provideSignalFormFieldOptions } from './core/services/formfieldoptions/form-field-preferences.service';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { SessionTimeoutService } from './core/auth/services/session-timeout.service';
import { TokenInterceptor } from './core/auth/interceptors/token.interceptor';
import { CacheInterceptor } from './core/interceptors/cache.interceptor';
import { JwtInterceptor } from './core/auth/interceptors/jwt.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [

    provideZonelessChangeDetection(),
    { provide: MAT_DATE_LOCALE, useValue: 'en-IE' },
    provideNativeDateAdapter(),


    provideHttpClient(),
    provideRouter(routes,  
      // withDebugTracing(),
     withComponentInputBinding(),
       withRouterConfig({ paramsInheritanceStrategy: 'always' })
    ),
    provideAppInitializer(() => {
      const tenantService = inject(TenantService);
      const cookieService = inject(CookieService);
      return tenantService.initTenantTheme(); //  // BOOT STRAP TO SERVER TO GET cId etc
    }),
 

        //   Validate stored session & start tracking if valid
    provideAppInitializer(() => {
/*
Ensure SessionTimeoutService is injected at least once at app startup 
e.g., in AppComponent or provideAppInitializer—so its constructor and effect() are initialized.)
*/
      const sessionService = inject(SessionTimeoutService);
      const isValid = sessionService.checkStoredSessionValidity();
      /* do when hitting the auth.layout 
      if (isValid) {
        sessionService.startTracking();
      }
        */
    }),

    provideSignalFormFieldOptions(),


      //   withInterceptorsFromDi(),
      // out token      // response handling 
      /*
      CacheInterceptor should be last in the list, which is the exact right placement.
      Because TokenInterceptor and JwtInterceptor run before it, your auth headers are already attached when 
      cacheInterceptor passes a cache miss to next(req).
      */


    provideHttpClient(
      withInterceptors([
        TokenInterceptor,
        JwtInterceptor,
        CacheInterceptor, // 20261511 updated to match camelCase export
        // added 20260810, should be last in the list
      ])
    ),

  
 

    /*
    there can be multiples
    provideAppInitializer(() => inject(AppInitService).Init()),
    provideAppInitializer(() => inject(TenantService).initTenantTheme()),
    */

  ]
}; 
