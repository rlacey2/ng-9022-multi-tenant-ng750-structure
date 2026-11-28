// https://codeburst.io/lazy-loading-external-javascript-libraries-in-angular-3d86ada54ec7
import { Injectable, Service, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ReplaySubject, Observable, forkJoin } from 'rxjs';

export type ResourceType = 'js' | 'css';

// see https://medium.com/@MokkappsDev/manually-lazy-load-modules-and-components-in-angular-99b845104ef9 for
// modules, I had on in downloads of e6500
// if making dynamic for modules webpack requries a static / in the import e..g import("./" + variable ) to work
@Service() // Angular 22 shorthand for @Service() // Angular 22 shorthand for @Injectable({ providedIn: 'root' })
export class LazyloadService {
  // map of lazy loaded resources
  private readonly loadedLibraries = new Map<string, ReplaySubject<void>>();
  private readonly document = inject(DOCUMENT);

  lazyLoad(type: ResourceType | string, _tag: string, url: string): Observable<void> {
    switch (type) {
      case 'css':
        return this.loadStyle(url);
      case 'js':
      default:
        return this.loadScript(url);
    }
  }

  lazyLoadQuill(): Observable<[void, void]> {
    return forkJoin([
      this.loadScript('assets/quill/quill.min.js'),
      this.loadStyle('assets/quill/quill.snow.css')
    ]);
  }

  private loadScript(url: string): Observable<void> {
    return this.loadResource(url, () => {
      const script = this.document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = url;
      // script.crossOrigin = 'anonymous'; // 20250503 removed to allow lazy load recapatch on component
      return { element: script, target: this.document.body };
    });
  }

  private loadStyle(url: string): Observable<void> {
    return this.loadResource(url, () => {
      const style = this.document.createElement('link');
      style.type = 'text/css';
      style.href = url;
      style.rel = 'stylesheet';
      return { element: style, target: this.document.head };
    });
  }

  private loadResource(
    url: string,
    createElement: () => { element: HTMLScriptElement | HTMLLinkElement; target: HTMLElement }
  ): Observable<void> {
    // check the cache and return if loaded previously, otherwise get it and cache for future use
    const cached = this.loadedLibraries.get(url);
    if (cached) {
      return cached.asObservable();
    }

    const subject = new ReplaySubject<void>(1);
    this.loadedLibraries.set(url, subject);

    const { element, target } = createElement();

    element.onload = () => {
      subject.next();
      subject.complete();
    };

    element.onerror = (error) => {
      // Remove failed resource from cache so subsequent retries can attempt loading again
      this.loadedLibraries.delete(url);
      subject.error(error);
    };

    target.appendChild(element);
    return subject.asObservable();
  }

  // a module ???
}
