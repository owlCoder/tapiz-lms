
# ResourceBookingListForResource200ResponseInner

## Properties
| Name | Type | Description | Notes |
| ------------ | ------------- | ------------- | ------------- |
| **id** | **kotlin.Int** |  |  |
| **resourceId** | **kotlin.Int** |  |  |
| **bookedByUserId** | **kotlin.Int** |  |  |
| **bookedByRole** | [**inline**](#BookedByRole) |  |  |
| **startTime** | **kotlin.String** |  |  |
| **endTime** | **kotlin.String** |  |  |
| **status** | [**inline**](#Status) |  |  |
| **purpose** | **kotlin.String** |  |  |
| **guestName** | **kotlin.String** |  |  |
| **guestEmail** | **kotlin.String** |  |  |
| **departmentId** | **kotlin.Int** |  |  |
| **chairId** | **kotlin.Int** |  |  |
| **studyProgramId** | **kotlin.Int** |  |  |
| **contactEmail** | **kotlin.String** |  |  |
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



