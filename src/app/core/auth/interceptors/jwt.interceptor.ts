// ALPHA

import { HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take, tap } from 'rxjs/operators';

let isRefreshing = false;
const refreshTokenSubject: BehaviorSubject<string > = new BehaviorSubject<string >('');

export const JwtInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthService);
  const token = authService.getAccessToken();

  let authReq = req;
  if (token) {
    authReq = addTokenHeader(req, token);
  }


  /*
  main interceptor log, notice it is rxjs    accessToken logic now so first fail try to refresh
  */

  // 20250831 AAAAAAAAAAAAAHHHHHHHH 2 days lost to 
  // intially done code inside a TAP and cost me two days as not processing/returning  the handleUnauthorizedAccessToken return
  return next(req).pipe(

    catchError((err: any) => {

      if (err instanceof HttpErrorResponse) {

        // console.log(HttpErrorResponse)
        //    console.log(err.status)
        //    console.log('accessToken failure, try refresh it and clone request, later check refreshToken expires')
        if (
          err.status === 418
          // 418 is specific to need to refresh the access token, of course, the refresh may fail and must not return a 418, but 401
        ) {
          // 20250829
          // try refresh the accessToken on the server

          /*
          req = req.clone({
            //  headers: req.headers.set('Authorization', `Bearer ${authToken}`),
            withCredentials: true,
          });
*/
          //        console.log(req.headers)
          // handle all http error codes
          return handleUnauthorizedAccessToken(req, next, authService)  // try to silently refresh accessToken

            .pipe(

              catchError((err: any) => {
                console.log(err)
                return throwError(() => err);
              }

              ))

          /////////


        }

        // console.log('@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@')
        if (
          err.status === 401 ||
          err.status === 403 ||
          err.status > 499 // 20211224 as 500+ rarer,  occuring on the server side and hanging the front-end 
          //  err.status === 404 rremoved 211109
        ) {
          // redirect to the login route
          // or show a modal
          // this is only relevant for admin not public
           console.log( 'JwtInterceptor error redirect to login ***'  );
          //   this.router.navigateByUrl('/');


          // 20250901 refreshToken invalid etc
          authService.logout()
          //   router.navigate(['/login']);
          //   this.store.dispatch(new ActionAuthLogout());


          //   router.navigate(['/']); // 20230519 send to public landing page if there is a serious issue
          // 20230519 public should not go to login return this.router.navigate(['/login']);
        }

      }

      return throwError(() => err);
    }),


    /*
    tap(   // DOES NOT handle returned observables into it
      {
        next:
          (event: HttpEvent<any>) => {
            if (event instanceof HttpResponse) {
              // do stuff with response if you want
              //    console.log(    'JwtInterceptor success check this later and force login if fails ********' );

            }
            //   console.log(req.headers)
            return event
          },

      } // tap
    )
    */

    
  );
};

function addTokenHeader(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
 // console.log('token =========')   
 // console.log(token)
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function handleUnauthorizedAccessToken(request: HttpRequest<unknown>, next: HttpHandlerFn, authService: AuthService): Observable<HttpEvent<unknown>> {
 
  // note does not have the 418 logic of previous so be careful to check older code if revisiting on issues later
 
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next('');

    return authService.refreshAccessToken().pipe(

      switchMap((newAccessToken) => {
        isRefreshing = false;
        if (newAccessToken) {
          refreshTokenSubject.next(newAccessToken.token);
          return next(addTokenHeader(request, newAccessToken.token));
        }
        authService.logout();
        return throwError(() => new Error('Session Expired'));
      }),
      catchError((refreshError) => {
        isRefreshing = false;
        authService.logout();
        return throwError(() => refreshError);
      })
    );
  } else {
    return refreshTokenSubject.pipe(
      filter((token) => token !== null),
      take(1),
      switchMap((token) => next(addTokenHeader(request, token as string)))
    );
  }
}


 