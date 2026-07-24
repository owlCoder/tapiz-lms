# ResourceBookingCreateRequest


## Properties

Name | Type | Description | Notes
------------ | ------------- | ------------- | -------------
**roomId** | **number** |  | [optional] [default to undefined]
**resourceId** | **number** |  | [optional] [default to undefined]
**startTime** | **string** |  | [default to undefined]
**endTime** | **string** |  | [default to undefined]
**bookingType** | **string** |  | [default to BookingTypeEnum_lecture]
**purpose** | **string** |  | [default to '']
**candidateName** | **string** |  | [optional] [default to undefined]
**mentorName** | **string** |  | [optional] [default to undefined]
**thesisTitle** | **string** |  | [optional] [default to undefined]
**extraEquipment** | [**Array&lt;ResourceBookingCreateRequestExtraEquipmentInner&gt;**](ResourceBookingCreateRequestExtraEquipmentInner.md) |  | [default to undefined]
**departmentId** | **number** |  | [optional] [default to undefined]
**chairId** | **number** |  | [optional] [default to undefined]
**studyProgramId** | **number** |  | [optional] [default to undefined]
**guestName** | **string** |  | [optional] [default to undefined]
**guestEmail** | **string** |  | [optional] [default to undefined]
**bookedForAssistantId** | **number** |  | [optional] [default to undefined]

## Example

```typescript
import { ResourceBookingCreateRequest } from '@tapizlabs/sdk-generated-ts';

const instance: ResourceBookingCreateRequest = {
    roomId,
    resourceId,
    startTime,
    endTime,
    bookingType,
    purpose,
    candidateName,
    mentorName,
    thesisTitle,
    extraEquipment,
    departmentId,
    chairId,
    studyProgramId,
    guestName,
    guestEmail,
    bookedForAssistantId,
};
```

[[Back to Model list]](../README.md#documentation-for-models) [[Back to API list]](../README.md#documentation-for-api-endpoints) [[Back to README]](../README.md)
