# AuthRegisterRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**studyProgramId** | **number** |  | [optional] [default to undefined]
**smer** | **string** |  | [optional] [default to undefined]
**indexNumber** | [**AuthRegisterRequestIndexNumber**](AuthRegisterRequestIndexNumber.md) |  | [default to undefined]
**enrollmentYear** | [**AuthRegisterRequestEnrollmentYear**](AuthRegisterRequestEnrollmentYear.md) |  | [default to undefined]
**lastName** | **string** |  | [default to undefined]
**firstName** | **string** |  | [default to undefined]
**email** | **string** |  | [default to undefined]
**password** | **string** |  | [default to undefined]
**grupa** | **number** |  | [optional] [default to undefined]
**universityId** | **number** |  | [optional] [default to undefined]
**facultyId** | **number** |  | [optional] [default to undefined]
**allowDuplicateIndex** | **boolean** |  | [optional] [default to undefined]

## Example

```typescript
import { AuthRegisterRequest } from '@tapizlabs/sdk-generated-ts';

const instance: AuthRegisterRequest = {
    studyProgramId,
    smer,
    indexNumber,
    enrollmentYear,
    lastName,
    firstName,
    email,
    password,
    grupa,
    universityId,
    facultyId,
    allowDuplicateIndex,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
