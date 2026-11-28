import { Service } from "@angular/core";
import { ValidatorFn, FormGroup } from "@angular/forms";

@Service()
export class AttendeeValidator {
  /* 
  20250215

  detect per attendee if two related email fields are different

  reports in the groupErrors entry for the attendee

  first for every control setting or exit, a called for every field in extras array,
  even though only checking two, due to where validator is placed
  specicially on the extras of an attendee to validate specific email field names
  https://offering.solutions/blog/articles/2020/05/03/cross-field-validation-using-angular-reactive-forms/

  */
  public emailsMatch(): ValidatorFn | any {
    return (attendeeFG: FormGroup) => {

      // formArray is an array, so need to see if the fields are in the array

      // return null if passing validation 

      let formArray:any = attendeeFG.controls['extras']

      // will fire on form creation etc, so we only want to check when live to user

      if (formArray.pristine) {
        return null
      }

      let email1 = null
      let email2 = null

      let fgEmail1 = null
      let fgEmail2 = null

      for (let hdfInputFG of formArray['controls']) {
        // ...
        const staticName = Object.keys(hdfInputFG['controls'])[0] // 
        // console.log(staticName); // Output: "static_name"

        switch (staticName) {

          case "attendeeEmail":

            fgEmail1 = hdfInputFG

            // fgEmail1.updateValueAndValidity({ emitEvent: false, onlySelf: false })

            /* none of these cause a change back on the ui
                             hdfInputFG.value['attendeeEmail'] = email1
                             hdfInputFG.value['attendeeEmail'].setValue(email1,   { emitEvent: true })
                           //  hdfInputFG['controls'][0].setValue(email1,   { emitEvent: true })
            */
            break

          case "attendeeEmailVerify":
            fgEmail2 = hdfInputFG
            /*
            email2 = hdfInputFG.value['attendeeEmailVerify'].trim()

            formArray.patchValue([{attendeeEmailVerify: email2}] ,  { emitEvent: false, onlySelf: true }) // prevent infinite cascade
         //   fgEmail2.setErrors(null)
         //   fgEmail2.updateValueAndValidity({ emitEvent: false, onlySelf: true });
            formArray.updateValueAndValidity({ emitEvent: false, onlySelf: true });
*/

            break
        }

      }

      // at this stage the two variables may be initialised to point to a control

      /*          
      // major issue over 3 days related to all of this, not resetting the FA invalid flag to false
      // after this code ran, auto recheck works on ui controls, but code call has side effect
      // goal to change field value and reset the invalid flag
      // the parentFA.invalid is set invalid by email1 = "xxx.yyyy@gail.com     2" but is not cleared to true until email2
      // clearing errors appears to be the way to go

      fgEmail1.setErrors(null)
      fgEmail2.setErrors(null)

      20250217  was hours on this

      Code would TRIM the first email email1 field in the array with a patchValue, but ignore the email2
      Eventually, made email2 the first field and it worked, but not for email1

       
When you patch an formArray, If the formArray have not enough elements this elements are not added. If less element,
only the first elements are changed.

*/
      let patchArray = []
 
      if (fgEmail1) {
        email1 = fgEmail1.value['attendeeEmail'].trim() 
        patchArray.push( { attendeeEmail: email1 }  )
        fgEmail1.markAsDirty()
        //formArray.patchValue([{ attendeeEmail: email1 }], { emitEvent: false, onlySelf: true }) // prevent infinite cascade
       // formArray.updateValueAndValidity({ emitEvent: false, onlySelf: true });
      }
 
      if (fgEmail2) {
       //console.log('fgEmail this is not resetting the value correctly if trimmed')
        email2 = fgEmail2.value['attendeeEmailVerify'].trim()
        patchArray.push( { attendeeEmailVerify: email2 } )
        fgEmail2.markAsDirty()
       // formArray.patchValue([{ attendeeEmailVerify: email2 }], { emitEvent: false, onlySelf: true }) // prevent infinite cascade
       // formArray.updateValueAndValidity({ emitEvent: false, onlySelf: true });     
      }

      if (patchArray.length > 0) {
       // console.log('patchArray.length > 0')
        formArray.patchValue( patchArray, { emitEvent: false, onlySelf: true }) // prevent infinite cascade
        formArray.updateValueAndValidity({ emitEvent: false, onlySelf: true });             
      }
    
      if (!email1 || !email2) {
        return null;
      }

 
      if (email1 !== email2) {
        const emailX = { "attendeeEmailIssue": true }  // global to the attendee section, despite the error email
        //    console.log('AttendeeValidator')
        fgEmail1.setErrors({ "attendeeEmail": 'different from attendeeEmailVerify' })
        fgEmail2.setErrors({ "attendeeEmailVerify": 'different from attendeeEmail' })
        //  fgEmail2.setErrors(emailX) // error set to the field

        return emailX; // This is our error at the groupError level, by attendee[?]
      }
      else {
        fgEmail1.setErrors(null)
        fgEmail2.setErrors(null)
      }

      //formArray.markAllAsTouched()
      return null; // passes validation
    };
  }
}

