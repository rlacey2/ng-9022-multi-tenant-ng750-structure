 // 20250830  NOT WORKING SEE 2nd VERSION  below AS function WIP progress see app.module for current function

 /*
https://dev.to/bytebantz/angulars-17-interceptors-complete-tutorial-220k

Types of Interceptors
HttpClient supports two main types of interceptors:

· Functional Interceptors

· DI-based Interceptors

Both types of interceptors have access to the outgoing request and can modify it before it is sent. They can also intercept the response before it reaches the application code.
 */

import { HTTP_INTERCEPTORS, HttpErrorResponse, HttpEvent, HttpHandler, HttpHandlerFn, HttpInterceptor, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';

 import { inject, Injectable } from "@angular/core";
 
import { Observable, tap } from "rxjs";
import { AuthService } from '../services/auth.service';
//import { AuthService } from "../auth.service";
 


//see here both tokens appear to be on the service
//https://medium.com/@premchandrasingh/angular-4-3-interceptor-to-refresh-token-and-continue-to-old-request-6ca9b4fb9aeb

 
// 20250629 new approach replaced  requests out below
 
 /*
export function TokenInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn) {
  // Inject the current `AuthService` and use it to get an authentication token:
  const authToken = inject(AuthService).getAccessToken(); // accessToken
  //   console.log('TokenInterceptor')
  // console.log(authToken)
  // Clone the request to add the authentication header.
  // console.log('url: ' + req.url)
  const newReq = req.clone({
    // headers: req.headers.set('X-Access-Token', authToken), // 2025629 real grief cf server cors exposedHeaders
    // 20250630 https://stackoverflow.com/questions/69494662/x-auth-token-vs-x-access-token-vs-authorization-in-jwt
    headers: req.headers.set('authorization', `Bearer ${authToken}`), // 2025629 real grief cf server cors exposedHeaders

  })


  return next(newReq);
}
*/
 
 
export function TokenInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn) {
  // insert the accessToken for the secure routes
  // Inject the current `AuthService` and use it to get an authentication accessToken
  // it will be silently refreshed on an initial 418 code if the current accessToken is out of date
    // Skip for auth requests or if no token exists
  if (req.url.includes('/api/v3')) { // add the accessToken for secure routes
  let authToken = inject(AuthService).getAccessToken(); // accessToken, can be '' or expired etc
 // console.log('TokenInterceptor')
  //console.log('changed the logic here with the ifS')
  // console.log(authToken)
  // Clone the request to add the authentication header.
  // console.log('url: ' + req.url)


//console.log('adding accessToken')
    const newReq = req.clone({
      // headers: req.headers.set('X-Access-Token', authToken), // 2025629 real grief cf server cors exposedHeaders
      // 20250630 https://stackoverflow.com/questions/69494662/x-auth-token-vs-x-access-token-vs-authorization-in-jwt
      headers: req.headers.set('authorization', `Bearer ${authToken}`), // 2025629 real grief cf server cors exposedHeaders

    })
    return next(newReq);
  }

  // login  refreshToken etc
  return next(req);
}