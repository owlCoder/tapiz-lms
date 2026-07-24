
# ResourceBookingCreateRequest

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **startTime** | [**java.time.OffsetDateTime**](java.time.OffsetDateTime.md) |  |  |
| **endTime** | [**java.time.OffsetDateTime**](java.time.OffsetDateTime.md) |  |  |
| **bookingType** | [**inline**](#BookingType) |  |  |
| **purpose** | **kotlin.String** |  |  |
| **extraEquipment** | [**kotlin.collections.List&lt;ResourceBookingCreateRequestExtraEquipmentInner&gt;**](ResourceBookingCreateRequestExtraEquipmentInner.md) |  |  |
| **roomId** | **kotlin.Int** |  |  [optional] |
| **resourceId** | **kotlin.Int** |  |  [optional] |
| **candidateName** | **kotlin.String** |  |  [optional] |
| **mentorName** | **kotlin.String** |  |  [optional] |
| **thesisTitle** | **kotlin.String** |  |  [optional] |
| **departmentId** | **kotlin.Int** |  |  [optional] |
| **chairId** | **kotlin.Int** |  |  [optional] |
| **studyProgramId** | **kotlin.Int** |  |  [optional] |
| **guestName** | **kotlin.String** |  |  [optional] |
| **guestEmail** | **kotlin.String** |  |  [optional] |
| **bookedForAssistantId** | **kotlin.Int** |  |  [optional] |


<a id="BookingType"></a>
## Enum: bookingType
| Name | Value |
| ---- | ----- |
| bookingType | lecture, exercise, meeting, defense, other |



