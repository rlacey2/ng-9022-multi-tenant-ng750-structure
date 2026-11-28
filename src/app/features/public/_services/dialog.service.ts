// prevent circular references putting the component here
/*
WARNING in Circular dependency detected:
src\app\shared\dialogs\json\json-dialog.component.ts ->
src\app\shared\services\json\jsonDialog.service.ts ->
src\app\shared\dialogs\json\json-dialog.component.ts
*/ 

import { Injectable, Service, inject } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
//import { OutputClipBoardComponent } from '../../authenticated/dialogs/output-clipboard/output-clipboard';
//import { JsonDialog } from '../../authenticated/dialogs/json/json-dialog';
//import { ConfirmComponent } from '../components/dialogs/confirm/confirm';
import { BLOCKING_FULL_SCREEN_DIALOG_OPTIONS } from '../../../shared/constants/constants';
 
  

@Service() // Angular 22 shorthand for @Injectable({ providedIn: 'root' })
export class DialogService {
  //
  readonly blockingFullScreenDialogOptions = BLOCKING_FULL_SCREEN_DIALOG_OPTIONS

  private matDialog = inject(MatDialog)
  constructor(

  ) { }

  outputClipboard(options: any) {
    options['minWidth'] = '75vw';
 //   this.matDialog.open(OutputClipBoardComponent, options);
  }

  jsonIO(options: any) {
    // options['minWidth'] = '75vw';
    // options['minHeight'] = '85vh';
  //  options['minWidth'] = '96%';
 //   options['minHeight'] = '96%';
    // height: '96%'
      let options2 = { ...options, ...this.blockingFullScreenDialogOptions, autoFocus: false, }
 //   this.matDialog.open(JsonDialog, options2);
  }

  jsonIOPaste(options: any) {
    //    options['minWidth'] = '75vw';
    //  options['minWidth'] = '96%';
    //   options['minHeight'] = '96%';
    // return this.dialog.open(JsonDialog, { ...options, ...this.blockingFullScreenDialogOptions});

    let options2 = { ...options, ...this.blockingFullScreenDialogOptions, autoFocus: false, }
 //   return this.matDialog.open(JsonDialog,    options2  );
  }

  confirm(dialogConfig: any) {
 //   return this.matDialog.open(ConfirmComponent, dialogConfig);
  }

  dirtyWarning() { // if a form is dirty then ask for user confirmation via a wrapper function or if canDeactivate on the component is true
    const dialogConfig = this.initaliseMatDialogConfig();
    dialogConfig.data.title = '<span class="redWarning">Unsaved data</span>';
    dialogConfig.data.message = '<span style="color:red">Are you sure, changes will be lost?</span>';
    // dialogConfig.maxHeight = '190px';
    // dialogConfig.minHeight = '190px';
    dialogConfig.minWidth = '300px';
    dialogConfig.maxWidth = '400px';
    // console.log('vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv')
  //  return this.matDialog.open(ConfirmComponent, dialogConfig);
  }

  idleWarning(options: any) {
    alert('idle warning deprecate me')
    //  const dialogConfig = new MatDialogConfig();
    const dialogConfig = this.initaliseMatDialogConfig();
    // dialogConfig.disableClose = true;
    dialogConfig.autoFocus = true;
    dialogConfig.minWidth = '80%';
    //  dialogConfig.data = {};
    dialogConfig.data.title = options.title
    dialogConfig.data.message = options.message
 //   return this.matDialog.open(IdleWarning, dialogConfig);
  }

  initaliseMatDialogConfig(): MatDialogConfig { // could refactor this to the service from all components
    const dialogConfig = new MatDialogConfig();
    dialogConfig.disableClose = true;
    dialogConfig.autoFocus = false; // no button has the focus
    dialogConfig.minWidth = '300px';
    dialogConfig.data = {};
    return dialogConfig;
  }

 



}
