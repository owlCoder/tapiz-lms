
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
| **createdAt** | **kotlin.String** |  |  |
| **cancelledAt** | **kotlin.String** |  |  |


<a id="BookedByRole"></a>
## Enum: bookedByRole
| Name | Value |
| ---- | ----- |
| bookedByRole | assistant, faculty_manager |


<a id="Status"></a>
## Enum: status
| Name | Value |
| ---- | ----- |
| status | confirmed, cancelled |



