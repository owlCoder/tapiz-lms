
# ResourceBookingListForRoom200ResponseInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **roomId** | **kotlin.Int** |  |  |
| **resourceId** | **kotlin.Int** |  |  |
| **bookedByUserId** | **kotlin.Int** |  |  |
| **bookedByRole** | [**inline**](#BookedByRole) |  |  |
| **startTime** | **kotlin.String** |  |  |
| **endTime** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **bookingType** | [**inline**](#BookingType) |  |  |
| **purpose** | **kotlin.String** |  |  |
| **candidateName** | **kotlin.String** |  |  |
| **mentorName** | **kotlin.String** |  |  |
| **thesisTitle** | **kotlin.String** |  |  |
| **guestName** | **kotlin.String** |  |  |
| **guestEmail** | **kotlin.String** |  |  |
| **departmentId** | **kotlin.Int** |  |  |
| **chairId** | **kotlin.Int** |  |  |
| **studyProgramId** | **kotlin.Int** |  |  |
| **contactEmail** | **kotlin.String** |  |  |
| **extraEquipment** | [**kotlin.collections.List&lt;ResourceBookingListForRoom200ResponseInnerExtraEquipmentInner&gt;**](ResourceBookingListForRoom200ResponseInnerExtraEquipmentInner.md) |  |  |
| **createdAt** | **kotlin.String** |  |  |
| **cancelledAt** | **kotlin.String** |  |  |
| **decidedAt** | **kotlin.String** |  |  |


<a id="BookedByRole"></a>
## Enum: bookedByRole
| Name | Value |
| ---- | ----- |
| bookedByRole | assistant, faculty_manager |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | pending, confirmed, rejected, cancelled |


<a id="BookingType"></a>
## Enum: bookingType
| Name | Value |
| ---- | ----- |
| bookingType | lecture, exercise, meeting, defense, other |



